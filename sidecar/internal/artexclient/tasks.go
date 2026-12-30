package artexclient

import (
	"context"
	"encoding/json"
	"errors"
	"net/url"
	"strconv"
	"strings"
)

const (
	defaultArchivePage = 1
	defaultArchiveSize = 20
)

// AssetInterceptRuleInput defines one task-level asset allow/deny rule when creating a task.
type AssetInterceptRuleInput struct {
	Enabled bool   `json:"enabled"`
	Kind    string `json:"kind"`
	Pattern string `json:"pattern"`
	Note    string `json:"note,omitempty"`
}

// CreateTaskRequest maps to POST /api/tasks in HZG/ARTEX.
type CreateTaskRequest struct {
	Name                 string                    `json:"name,omitempty"`
	CategoryID           *int64                    `json:"category_id,omitempty"`
	Description          string                    `json:"description"`
	Goal                 string                    `json:"goal"`
	LLMProfileIDs        []int64                   `json:"llm_profile_ids,omitempty"`
	SourceTaskIDs        []string                  `json:"source_task_ids,omitempty"`
	CompanyIDs           []int64                   `json:"company_ids,omitempty"`
	TimeoutSeconds       int                       `json:"timeout_seconds,omitempty"`
	SeedFirstIntent      bool                      `json:"seed_first_intent,omitempty"`
	PlanHeartbeatSeconds int                       `json:"plan_heartbeat_seconds,omitempty"`
	CoverageEnabled      *bool                     `json:"coverage_enabled,omitempty"`
	InterceptRules       []AssetInterceptRuleInput `json:"intercept_rules,omitempty"`
}

// TaskArchiveQuery filters GET /api/task-archives.
type TaskArchiveQuery struct {
	Page  int
	Size  int
	Query string
	State string
}

// ListTasks calls GET /api/tasks.
func (c *Client) ListTasks(ctx context.Context) (json.RawMessage, error) {
	return c.getJSON(ctx, "/api/tasks")
}

// GetTask calls GET /api/tasks/{id}.
func (c *Client) GetTask(ctx context.Context, taskID string) (json.RawMessage, error) {
	id, err := requireID("task_id", taskID)
	if err != nil {
		return nil, err
	}
	return c.getJSON(ctx, "/api/tasks/"+url.PathEscape(id))
}

// CreateTask calls POST /api/tasks (Write Action #1).
func (c *Client) CreateTask(ctx context.Context, req CreateTaskRequest) (json.RawMessage, error) {
	if strings.TrimSpace(req.Description) == "" && strings.TrimSpace(req.Goal) == "" {
		return nil, errors.New("创建 ARTEX 任务必须提供 description 或 goal")
	}
	if req.CoverageEnabled == nil {
		enabled := true
		req.CoverageEnabled = &enabled
	}
	return c.postJSON(ctx, "/api/tasks", req)
}

// ListTaskArchives calls GET /api/task-archives.
func (c *Client) ListTaskArchives(ctx context.Context, q TaskArchiveQuery) (json.RawMessage, error) {
	page := positiveOr(q.Page, defaultArchivePage)
	size := positiveOr(q.Size, defaultArchiveSize)
	params := url.Values{}
	params.Set("page", strconv.Itoa(page))
	params.Set("size", strconv.Itoa(size))
	if s := strings.TrimSpace(q.Query); s != "" {
		params.Set("q", s)
	}
	if s := strings.TrimSpace(q.State); s != "" {
		params.Set("state", s)
	}
	return c.getJSON(ctx, "/api/task-archives?"+params.Encode())
}

// ListCompanies calls GET /api/companies.
func (c *Client) ListCompanies(ctx context.Context) (json.RawMessage, error) {
	return c.getJSON(ctx, "/api/companies")
}

// ListTaskCategories calls GET /api/task-categories.
func (c *Client) ListTaskCategories(ctx context.Context) (json.RawMessage, error) {
	return c.getJSON(ctx, "/api/task-categories")
}

func requireID(field, raw string) (string, error) {
	trimmed := strings.TrimSpace(raw)
	if trimmed == "" {
		return "", errors.New("缺少必填参数: " + field)
	}
	return trimmed, nil
}

func positiveOr(val, fallback int) int {
	if val > 0 {
		return val
	}
	return fallback
}
