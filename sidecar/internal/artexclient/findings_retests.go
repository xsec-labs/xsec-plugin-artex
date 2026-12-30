package artexclient

import (
	"context"
	"encoding/json"
	"errors"
	"net/url"
	"strconv"
	"strings"
	"unicode/utf8"
)

const (
	defaultFindingsPage  = 1
	defaultFindingsLimit = 50
	maxRetestNotesRunes  = 4000
)

// FindingsQuery filters global or task-scoped findings endpoints.
type FindingsQuery struct {
	View       string // "flat" | "groups" | "asset_tree" | "stats"
	TaskID     string
	Severity   string
	Status     string
	VulnClass  string
	Query      string
	Sort       string
	AssetScope string
	Page       int
	Limit      int
}

// ListFindings calls /api/exploration/findings (flat/groups/asset-tree/stats).
func (c *Client) ListFindings(ctx context.Context, q FindingsQuery) (json.RawMessage, error) {
	switch strings.TrimSpace(q.View) {
	case "stats":
		return c.getJSON(ctx, "/api/exploration/findings/stats")
	case "asset_tree":
		return c.getJSON(ctx, "/api/exploration/findings/asset-tree?"+encodeFindingFilter(q, false))
	case "groups":
		return c.getJSON(ctx, "/api/exploration/findings/groups?"+encodeFindingFilter(q, true))
	case "", "flat":
		return c.getJSON(ctx, "/api/exploration/findings?"+encodeFindingFilter(q, true))
	default:
		return nil, errors.New("无效的 findings view，可选 flat | groups | asset_tree | stats")
	}
}

func encodeFindingFilter(q FindingsQuery, paged bool) string {
	params := url.Values{}
	setNonAll(params, "severity", q.Severity)
	setNonAll(params, "status", q.Status)
	setNonAll(params, "vulnclass", q.VulnClass)
	setNonAll(params, "task_id", q.TaskID)
	if s := strings.TrimSpace(q.Query); s != "" {
		params.Set("q", s)
	}
	if s := strings.TrimSpace(q.Sort); s != "" {
		params.Set("sort", s)
	}
	if s := strings.TrimSpace(q.AssetScope); s != "" {
		params.Set("asset_scope", s)
	}
	if paged {
		params.Set("page", strconv.Itoa(positiveOr(q.Page, defaultFindingsPage)))
		params.Set("limit", strconv.Itoa(positiveOr(q.Limit, defaultFindingsLimit)))
	}
	return params.Encode()
}

func setNonAll(params url.Values, key, val string) {
	trimmed := strings.TrimSpace(val)
	if trimmed != "" && trimmed != "all" {
		params.Set(key, trimmed)
	}
}

// GetFinding calls GET /api/exploration/findings/{id}.
func (c *Client) GetFinding(ctx context.Context, findingID, contextTaskID string) (json.RawMessage, error) {
	id, err := requireID("finding_id", findingID)
	if err != nil {
		return nil, err
	}
	path := "/api/exploration/findings/" + url.PathEscape(id)
	if ctxTask := strings.TrimSpace(contextTaskID); ctxTask != "" {
		path += "?context_task=" + url.QueryEscape(ctxTask)
	}
	return c.getJSON(ctx, path)
}

// FindingLineage calls GET /api/exploration/findings/{id}/lineage.
func (c *Client) FindingLineage(ctx context.Context, findingID string) (json.RawMessage, error) {
	id, err := requireID("finding_id", findingID)
	if err != nil {
		return nil, err
	}
	return c.getJSON(ctx, "/api/exploration/findings/"+url.PathEscape(id)+"/lineage")
}

// FindingRetests calls GET /api/exploration/findings/{id}/retests.
func (c *Client) FindingRetests(ctx context.Context, findingID string) (json.RawMessage, error) {
	id, err := requireID("finding_id", findingID)
	if err != nil {
		return nil, err
	}
	return c.getJSON(ctx, "/api/exploration/findings/"+url.PathEscape(id)+"/retests")
}

// ActiveFindingRetests calls GET /api/exploration/findings/retests/active.
func (c *Client) ActiveFindingRetests(ctx context.Context) (json.RawMessage, error) {
	return c.getJSON(ctx, "/api/exploration/findings/retests/active")
}

// TriggerFindingRetest calls POST /api/exploration/findings/{id}/retests (Write Action #3: Retest Button).
func (c *Client) TriggerFindingRetest(ctx context.Context, findingID, notes string) (json.RawMessage, error) {
	id, err := requireID("finding_id", findingID)
	if err != nil {
		return nil, err
	}
	trimmedNotes := strings.TrimSpace(notes)
	if utf8.RuneCountInString(trimmedNotes) > maxRetestNotesRunes {
		return nil, errors.New("复测补充说明不能超过 4000 个字符")
	}
	path := "/api/exploration/findings/" + url.PathEscape(id) + "/retests"
	return c.postJSON(ctx, path, map[string]string{"notes": trimmedNotes})
}
