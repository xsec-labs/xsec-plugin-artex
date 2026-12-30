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
	defaultInterceptPage = 1
	defaultInterceptSize = 20
	defaultTrafficSize   = 50
)

// InterceptQuery filters read-only interception approval records.
type InterceptQuery struct {
	TaskID         string
	Page           int
	Size           int
	Status         string
	DecisionSource string
}

// TrafficListQuery filters GET /api/traffic.
type TrafficListQuery struct {
	Page    int
	Size    int
	Host    string
	Method  string
	Path    string
	Status  string
	Query   string
	Body    string
	RespMin string
	RespMax string
	Sort    string
	Order   string
}

// FindingTrafficBodyQuery reads a chunked request or response body of bound finding evidence traffic.
type FindingTrafficBodyQuery struct {
	FindingID     string
	BindingID     string
	Side          string // "request" | "response"
	Offset        int64
	ContextTaskID string
}

// ListIntercepts reads task or global interception approval history (strictly read-only).
func (c *Client) ListIntercepts(ctx context.Context, q InterceptQuery) (json.RawMessage, error) {
	params := url.Values{}
	params.Set("page", strconv.Itoa(positiveOr(q.Page, defaultInterceptPage)))
	params.Set("size", strconv.Itoa(positiveOr(q.Size, defaultInterceptSize)))
	setNonAll(params, "status", q.Status)
	setNonAll(params, "decision_source", q.DecisionSource)
	if id := strings.TrimSpace(q.TaskID); id != "" {
		return c.getJSON(ctx, "/api/intercept/task/"+url.PathEscape(id)+"?"+params.Encode())
	}
	return c.getJSON(ctx, "/api/intercept/history?"+params.Encode())
}

// PendingIntercepts reads currently pending interception approvals (strictly read-only).
func (c *Client) PendingIntercepts(ctx context.Context) (json.RawMessage, error) {
	return c.getJSON(ctx, "/api/intercept/pending")
}

// InterceptDetail calls GET /api/intercept/history/{id}.
func (c *Client) InterceptDetail(ctx context.Context, recordID int64) (json.RawMessage, error) {
	if recordID <= 0 {
		return nil, errors.New("record_id 必须为正整数")
	}
	return c.getJSON(ctx, "/api/intercept/history/"+strconv.FormatInt(recordID, 10))
}

// InterceptExecution calls GET /api/intercept/history/{id}/execution.
func (c *Client) InterceptExecution(ctx context.Context, recordID, conversationID int64) (json.RawMessage, error) {
	if recordID <= 0 {
		return nil, errors.New("record_id 必须为正整数")
	}
	path := "/api/intercept/history/" + strconv.FormatInt(recordID, 10) + "/execution"
	if conversationID > 0 {
		path += "?conversation=" + strconv.FormatInt(conversationID, 10)
	}
	return c.getJSON(ctx, path)
}

// TrafficHosts calls GET /api/traffic/hosts.
func (c *Client) TrafficHosts(ctx context.Context) (json.RawMessage, error) {
	return c.getJSON(ctx, "/api/traffic/hosts")
}

// ListTraffic calls GET /api/traffic.
func (c *Client) ListTraffic(ctx context.Context, q TrafficListQuery) (json.RawMessage, error) {
	params := url.Values{}
	if q.Page > 0 {
		params.Set("page", strconv.Itoa(q.Page))
	} else {
		params.Set("page", "0")
	}
	params.Set("size", strconv.Itoa(positiveOr(q.Size, defaultTrafficSize)))
	setOptional(params, "host", q.Host)
	setNonAll(params, "method", q.Method)
	setOptional(params, "path", q.Path)
	setNonAll(params, "status", q.Status)
	setOptional(params, "q", q.Query)
	setOptional(params, "body", q.Body)
	setOptional(params, "resp_min", q.RespMin)
	setOptional(params, "resp_max", q.RespMax)
	setOptional(params, "sort", q.Sort)
	setOptional(params, "order", q.Order)
	return c.getJSON(ctx, "/api/traffic?"+params.Encode())
}

// TrafficExchange calls GET /api/traffic/exchange?id={exchangeID}.
func (c *Client) TrafficExchange(ctx context.Context, exchangeID string) (json.RawMessage, error) {
	id, err := requireID("exchange_id", exchangeID)
	if err != nil {
		return nil, err
	}
	return c.getJSON(ctx, "/api/traffic/exchange?id="+url.QueryEscape(id))
}

// FindingTraffic calls GET /api/exploration/findings/{id}/traffic.
func (c *Client) FindingTraffic(ctx context.Context, findingID, contextTaskID string) (json.RawMessage, error) {
	id, err := requireID("finding_id", findingID)
	if err != nil {
		return nil, err
	}
	return c.getJSON(ctx, findingTrafficPath(id, "", contextTaskID))
}

// FindingTrafficDetailQuery locates one bound evidence traffic snapshot.
type FindingTrafficDetailQuery struct {
	FindingID     string
	BindingID     string
	ContextTaskID string
}

// FindingTrafficDetail calls GET /api/exploration/findings/{id}/traffic/{bindingID}.
func (c *Client) FindingTrafficDetail(ctx context.Context, q FindingTrafficDetailQuery) (json.RawMessage, error) {
	fid, err := requireID("finding_id", q.FindingID)
	if err != nil {
		return nil, err
	}
	bid, err := requireID("binding_id", q.BindingID)
	if err != nil {
		return nil, err
	}
	return c.getJSON(ctx, findingTrafficPath(fid, bid, q.ContextTaskID))
}

// FindingTrafficBody calls GET /api/exploration/findings/{id}/traffic/{bindingID}/body.
func (c *Client) FindingTrafficBody(ctx context.Context, q FindingTrafficBodyQuery) (json.RawMessage, error) {
	fid, err := requireID("finding_id", q.FindingID)
	if err != nil {
		return nil, err
	}
	bid, err := requireID("binding_id", q.BindingID)
	if err != nil {
		return nil, err
	}
	if q.Side != "request" && q.Side != "response" {
		return nil, errors.New("side 必须为 request 或 response")
	}
	params := url.Values{}
	params.Set("side", q.Side)
	params.Set("offset", strconv.FormatInt(maxInt64(q.Offset, 0), 10))
	if s := strings.TrimSpace(q.ContextTaskID); s != "" {
		params.Set("context_task", s)
	}
	path := "/api/exploration/findings/" + url.PathEscape(fid) + "/traffic/" + url.PathEscape(bid) + "/body?" + params.Encode()
	return c.getJSON(ctx, path)
}

// TaskReport calls GET /api/report?task={id} (Markdown text).
func (c *Client) TaskReport(ctx context.Context, taskID string) (string, error) {
	id, err := requireID("task_id", taskID)
	if err != nil {
		return "", err
	}
	return c.getText(ctx, "/api/report?task="+url.QueryEscape(id))
}

func findingTrafficPath(findingID, bindingID, contextTaskID string) string {
	path := "/api/exploration/findings/" + url.PathEscape(findingID) + "/traffic"
	if bindingID != "" {
		path += "/" + url.PathEscape(bindingID)
	}
	if s := strings.TrimSpace(contextTaskID); s != "" {
		path += "?context_task=" + url.QueryEscape(s)
	}
	return path
}

func setOptional(params url.Values, key, val string) {
	if s := strings.TrimSpace(val); s != "" {
		params.Set(key, s)
	}
}
