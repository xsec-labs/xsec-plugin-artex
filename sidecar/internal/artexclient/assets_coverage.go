package artexclient

import (
	"context"
	"encoding/json"
	"errors"
	"net/url"
	"strconv"
	"strings"
)

const defaultAssetsLimit = 50

// AssetsQuery filters GET /api/assets.
type AssetsQuery struct {
	TaskID string
	DSL    string
	Type   string
	Limit  int
	Offset int
}

// ListAssets calls GET /api/assets.
func (c *Client) ListAssets(ctx context.Context, q AssetsQuery) (json.RawMessage, error) {
	params := url.Values{}
	params.Set("limit", strconv.Itoa(positiveOr(q.Limit, defaultAssetsLimit)))
	if q.Offset > 0 {
		params.Set("offset", strconv.Itoa(q.Offset))
	}
	if s := strings.TrimSpace(q.TaskID); s != "" {
		params.Set("task_id", s)
	}
	if s := strings.TrimSpace(q.DSL); s != "" {
		params.Set("dsl", s)
	}
	if s := strings.TrimSpace(q.Type); s != "" && s != "all" {
		params.Set("type", s)
	}
	return c.getJSON(ctx, "/api/assets?"+params.Encode())
}

// AssetCounts calls GET /api/assets/counts.
func (c *Client) AssetCounts(ctx context.Context, taskID string) (json.RawMessage, error) {
	path := "/api/assets/counts"
	if s := strings.TrimSpace(taskID); s != "" {
		path += "?task_id=" + url.QueryEscape(s)
	}
	return c.getJSON(ctx, path)
}

// TaskIntentAssets calls GET /api/tasks/{id}/intent-assets.
func (c *Client) TaskIntentAssets(ctx context.Context, taskID string) (json.RawMessage, error) {
	id, err := requireID("task_id", taskID)
	if err != nil {
		return nil, err
	}
	return c.getJSON(ctx, "/api/tasks/"+url.PathEscape(id)+"/intent-assets")
}

// TaskCoverage calls GET /api/tasks/{id}/coverage.
func (c *Client) TaskCoverage(ctx context.Context, taskID string) (json.RawMessage, error) {
	id, err := requireID("task_id", taskID)
	if err != nil {
		return nil, err
	}
	return c.getJSON(ctx, "/api/tasks/"+url.PathEscape(id)+"/coverage")
}

// TaskCoverageGraph calls GET /api/tasks/{id}/coverage-graph.
func (c *Client) TaskCoverageGraph(ctx context.Context, taskID string) (json.RawMessage, error) {
	id, err := requireID("task_id", taskID)
	if err != nil {
		return nil, err
	}
	return c.getJSON(ctx, "/api/tasks/"+url.PathEscape(id)+"/coverage-graph")
}

// TaskAssetRefs calls GET /api/tasks/{id}/asset-refs?asset_id={assetID}.
func (c *Client) TaskAssetRefs(ctx context.Context, taskID string, assetID int64) (json.RawMessage, error) {
	id, err := requireID("task_id", taskID)
	if err != nil {
		return nil, err
	}
	if assetID <= 0 {
		return nil, errors.New("asset_id 必须为正整数")
	}
	return c.getJSON(ctx, "/api/tasks/"+url.PathEscape(id)+"/asset-refs?asset_id="+strconv.FormatInt(assetID, 10))
}
