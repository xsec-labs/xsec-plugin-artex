package artexclient

import (
	"context"
	"encoding/json"
	"net/url"
	"strconv"
	"strings"
)

const (
	defaultBroadcastPage = 1
	defaultBroadcastSize = 20
)

// BroadcastQuery filters GET /api/exploration/nodes.
type BroadcastQuery struct {
	TaskID string
	Page   int
	Size   int
	Kinds  []string
	States []string
	Query  string
	Order  string
}

// TaskStats calls GET /api/stats?task={id}.
func (c *Client) TaskStats(ctx context.Context, taskID string) (json.RawMessage, error) {
	id, err := requireID("task_id", taskID)
	if err != nil {
		return nil, err
	}
	return c.getJSON(ctx, "/api/stats?task="+url.QueryEscape(id))
}

// TaskGoals calls GET /api/tasks/{id}/goals.
func (c *Client) TaskGoals(ctx context.Context, taskID string) (json.RawMessage, error) {
	id, err := requireID("task_id", taskID)
	if err != nil {
		return nil, err
	}
	return c.getJSON(ctx, "/api/tasks/"+url.PathEscape(id)+"/goals")
}

// TaskConstraints calls GET /api/tasks/{id}/constraints.
func (c *Client) TaskConstraints(ctx context.Context, taskID string) (json.RawMessage, error) {
	id, err := requireID("task_id", taskID)
	if err != nil {
		return nil, err
	}
	return c.getJSON(ctx, "/api/tasks/"+url.PathEscape(id)+"/constraints")
}

// TaskScope calls GET /api/tasks/{id}/scope.
func (c *Client) TaskScope(ctx context.Context, taskID string) (json.RawMessage, error) {
	id, err := requireID("task_id", taskID)
	if err != nil {
		return nil, err
	}
	return c.getJSON(ctx, "/api/tasks/"+url.PathEscape(id)+"/scope")
}

// TaskInterceptRules calls GET /api/tasks/{id}/intercept-rules (read-only).
func (c *Client) TaskInterceptRules(ctx context.Context, taskID string) (json.RawMessage, error) {
	id, err := requireID("task_id", taskID)
	if err != nil {
		return nil, err
	}
	return c.getJSON(ctx, "/api/tasks/"+url.PathEscape(id)+"/intercept-rules")
}

// TaskTokens calls GET /api/exploration/tokens?task={id}.
func (c *Client) TaskTokens(ctx context.Context, taskID string) (json.RawMessage, error) {
	id, err := requireID("task_id", taskID)
	if err != nil {
		return nil, err
	}
	return c.getJSON(ctx, "/api/exploration/tokens?task="+url.QueryEscape(id))
}

// TaskTokensByModel calls GET /api/llm/records/by-model?task={id}.
func (c *Client) TaskTokensByModel(ctx context.Context, taskID string) (json.RawMessage, error) {
	id, err := requireID("task_id", taskID)
	if err != nil {
		return nil, err
	}
	return c.getJSON(ctx, "/api/llm/records/by-model?task="+url.QueryEscape(id))
}

// ExplorationGraph calls GET /api/exploration/graph?task={id}.
func (c *Client) ExplorationGraph(ctx context.Context, taskID string) (json.RawMessage, error) {
	id, err := requireID("task_id", taskID)
	if err != nil {
		return nil, err
	}
	return c.getJSON(ctx, "/api/exploration/graph?task="+url.QueryEscape(id))
}

// ExplorationFrontier calls GET /api/exploration/frontier?task={id}.
func (c *Client) ExplorationFrontier(ctx context.Context, taskID string) (json.RawMessage, error) {
	id, err := requireID("task_id", taskID)
	if err != nil {
		return nil, err
	}
	return c.getJSON(ctx, "/api/exploration/frontier?task="+url.QueryEscape(id))
}

// BroadcastNodes calls GET /api/exploration/nodes.
func (c *Client) BroadcastNodes(ctx context.Context, q BroadcastQuery) (json.RawMessage, error) {
	id, err := requireID("task_id", q.TaskID)
	if err != nil {
		return nil, err
	}
	params := url.Values{}
	params.Set("task", id)
	params.Set("page", strconv.Itoa(positiveOr(q.Page, defaultBroadcastPage)))
	params.Set("size", strconv.Itoa(positiveOr(q.Size, defaultBroadcastSize)))
	if len(q.Kinds) > 0 {
		params.Set("kind", strings.Join(q.Kinds, ","))
	}
	if len(q.States) > 0 {
		params.Set("state", strings.Join(q.States, ","))
	}
	if s := strings.TrimSpace(q.Query); s != "" {
		params.Set("q", s)
	}
	if q.Order == "asc" || q.Order == "desc" {
		params.Set("order", q.Order)
	}
	return c.getJSON(ctx, "/api/exploration/nodes?"+params.Encode())
}
