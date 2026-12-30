package bindstore

import (
	"context"
	"database/sql"
	"errors"
	"fmt"
	"os"
	"path/filepath"
	"strings"
	"time"

	_ "modernc.org/sqlite"
)

const (
	dbFilename  = "store.sqlite"
	dirPerm     = 0o700
	busyTimeout = 5000
)

const schemaSQL = `
CREATE TABLE IF NOT EXISTS project_task_bindings (
	project_id TEXT NOT NULL,
	artex_task_id TEXT NOT NULL,
	task_name TEXT NOT NULL DEFAULT '',
	goal TEXT NOT NULL DEFAULT '',
	base_url TEXT NOT NULL DEFAULT '',
	bound_at TEXT NOT NULL,
	PRIMARY KEY (project_id, artex_task_id)
);
CREATE INDEX IF NOT EXISTS idx_project_task_bindings_project
	ON project_task_bindings (project_id, bound_at DESC);
`

// Binding records one association between an xSec project and an ARTEX task.
type Binding struct {
	ProjectID   string `json:"project_id"`
	ArtexTaskID string `json:"artex_task_id"`
	TaskName    string `json:"task_name"`
	Goal        string `json:"goal"`
	BaseURL     string `json:"base_url"`
	BoundAt     string `json:"bound_at"`
}

// Store persists project-to-ARTEX-task associations in PLUGIN_DATA/store.sqlite.
type Store struct {
	db *sql.DB
}

// Open initializes store.sqlite under dataDir.
func Open(ctx context.Context, dataDir string) (*Store, error) {
	if strings.TrimSpace(dataDir) == "" {
		return nil, errors.New("bindstore: data directory is required")
	}
	if err := os.MkdirAll(dataDir, dirPerm); err != nil {
		return nil, fmt.Errorf("bindstore: create data dir: %w", err)
	}
	path := filepath.Join(dataDir, dbFilename)
	dsn := fmt.Sprintf("file:%s?_pragma=busy_timeout(%d)&_pragma=journal_mode(WAL)", filepath.ToSlash(path), busyTimeout)
	db, err := sql.Open("sqlite", dsn)
	if err != nil {
		return nil, fmt.Errorf("bindstore: open sqlite: %w", err)
	}
	db.SetMaxOpenConns(1)
	if _, err := db.ExecContext(ctx, schemaSQL); err != nil {
		_ = db.Close()
		return nil, fmt.Errorf("bindstore: init schema: %w", err)
	}
	return &Store{db: db}, nil
}

// Close closes the underlying SQLite connection.
func (s *Store) Close() error {
	if s == nil || s.db == nil {
		return nil
	}
	return s.db.Close()
}

// Upsert inserts or updates a project <-> ARTEX task binding.
func (s *Store) Upsert(ctx context.Context, in Binding) (Binding, error) {
	if strings.TrimSpace(in.ProjectID) == "" || strings.TrimSpace(in.ArtexTaskID) == "" {
		return Binding{}, errors.New("bindstore: project_id and artex_task_id are required")
	}
	in.BoundAt = time.Now().UTC().Format(time.RFC3339)
	const q = `
INSERT INTO project_task_bindings (project_id, artex_task_id, task_name, goal, base_url, bound_at)
VALUES (?, ?, ?, ?, ?, ?)
ON CONFLICT(project_id, artex_task_id) DO UPDATE SET
	task_name = excluded.task_name,
	goal = excluded.goal,
	base_url = excluded.base_url,
	bound_at = excluded.bound_at`
	_, err := s.db.ExecContext(ctx, q, in.ProjectID, in.ArtexTaskID, in.TaskName, in.Goal, in.BaseURL, in.BoundAt)
	if err != nil {
		return Binding{}, fmt.Errorf("bindstore: upsert binding: %w", err)
	}
	return in, nil
}

// Delete removes one project <-> ARTEX task binding.
func (s *Store) Delete(ctx context.Context, projectID, artexTaskID string) (bool, error) {
	if strings.TrimSpace(projectID) == "" || strings.TrimSpace(artexTaskID) == "" {
		return false, errors.New("bindstore: project_id and artex_task_id are required")
	}
	res, err := s.db.ExecContext(ctx,
		`DELETE FROM project_task_bindings WHERE project_id = ? AND artex_task_id = ?`,
		projectID, artexTaskID,
	)
	if err != nil {
		return false, fmt.Errorf("bindstore: delete binding: %w", err)
	}
	affected, err := res.RowsAffected()
	if err != nil {
		return false, err
	}
	return affected > 0, nil
}

// ListByProject lists all ARTEX task bindings for a project, newest first.
func (s *Store) ListByProject(ctx context.Context, projectID string) ([]Binding, error) {
	if strings.TrimSpace(projectID) == "" {
		return nil, errors.New("bindstore: project_id is required")
	}
	rows, err := s.db.QueryContext(ctx,
		`SELECT project_id, artex_task_id, task_name, goal, base_url, bound_at
		 FROM project_task_bindings WHERE project_id = ? ORDER BY bound_at DESC`,
		projectID,
	)
	if err != nil {
		return nil, fmt.Errorf("bindstore: query bindings: %w", err)
	}
	defer rows.Close()
	out := make([]Binding, 0)
	for rows.Next() {
		var b Binding
		if err := rows.Scan(&b.ProjectID, &b.ArtexTaskID, &b.TaskName, &b.Goal, &b.BaseURL, &b.BoundAt); err != nil {
			return nil, fmt.Errorf("bindstore: scan binding: %w", err)
		}
		out = append(out, b)
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}
	return out, nil
}
