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
	defaultIntentsLimit  = 200
	defaultHistoryLimit  = 100
	defaultSessionStream = "main"
)

// IntentsQuery paginates GET /api/exploration/intents.
type IntentsQuery struct {
	TaskID string
	Before int64
	Limit  int
}

// ActivityHistoryQuery reads GET /api/exploration/activity/history.
type ActivityHistoryQuery struct {
	TaskID  string
	Session string
	Before  int64
	Limit   int
}

// MainMessageRequest maps to POST /api/chat?task={id} (Write Action #2).
type MainMessageRequest struct {
	TaskID  string
	Message string
	Seg     *int
}

// ConversationMessagesQuery reads GET /api/conversations/{id}/messages.
type ConversationMessagesQuery struct {
	ConversationID int64
	Since          int64
	Before         int64
	Limit          int
}

// ConversationSendRequest creates (optional) and sends a message to a global ARTEX conversation (Write Action #4).
type ConversationSendRequest struct {
	ConversationID int64
	AgentKey       string
	Title          string
	LLMProfileID   *int64
	Message        string
}

// MainSessions calls GET /api/exploration/main-sessions?task={id}.
func (c *Client) MainSessions(ctx context.Context, taskID string) (json.RawMessage, error) {
	id, err := requireID("task_id", taskID)
	if err != nil {
		return nil, err
	}
	return c.getJSON(ctx, "/api/exploration/main-sessions?task="+url.QueryEscape(id))
}

// TaskChatStatus calls GET /api/tasks/{id}/chat/status.
func (c *Client) TaskChatStatus(ctx context.Context, taskID string) (json.RawMessage, error) {
	id, err := requireID("task_id", taskID)
	if err != nil {
		return nil, err
	}
	return c.getJSON(ctx, "/api/tasks/"+url.PathEscape(id)+"/chat/status")
}

// TaskIntents calls paged GET /api/exploration/intents.
func (c *Client) TaskIntents(ctx context.Context, q IntentsQuery) (json.RawMessage, error) {
	id, err := requireID("task_id", q.TaskID)
	if err != nil {
		return nil, err
	}
	params := url.Values{}
	params.Set("task", id)
	params.Set("page", "1")
	params.Set("limit", strconv.Itoa(positiveOr(q.Limit, defaultIntentsLimit)))
	params.Set("before", strconv.FormatInt(maxInt64(q.Before, 0), 10))
	return c.getJSON(ctx, "/api/exploration/intents?"+params.Encode())
}

// ActivityHistory calls GET /api/exploration/activity/history.
func (c *Client) ActivityHistory(ctx context.Context, q ActivityHistoryQuery) (json.RawMessage, error) {
	id, err := requireID("task_id", q.TaskID)
	if err != nil {
		return nil, err
	}
	session := strings.TrimSpace(q.Session)
	if session == "" {
		session = defaultSessionStream
	}
	params := url.Values{}
	params.Set("task", id)
	params.Set("session", session)
	params.Set("limit", strconv.Itoa(positiveOr(q.Limit, defaultHistoryLimit)))
	if q.Before > 0 {
		params.Set("before", strconv.FormatInt(q.Before, 10))
	}
	return c.getJSON(ctx, "/api/exploration/activity/history?"+params.Encode())
}

// ActivityDetail calls GET /api/exploration/activity/{seq}?task={id}.
func (c *Client) ActivityDetail(ctx context.Context, taskID string, seq int64) (json.RawMessage, error) {
	id, err := requireID("task_id", taskID)
	if err != nil {
		return nil, err
	}
	if seq <= 0 {
		return nil, errors.New("seq 必须为正整数")
	}
	return c.getJSON(ctx, "/api/exploration/activity/"+strconv.FormatInt(seq, 10)+"?task="+url.QueryEscape(id))
}

// SendTaskMainMessage calls POST /api/chat?task={id} to message the task's Main Agent session.
func (c *Client) SendTaskMainMessage(ctx context.Context, req MainMessageRequest) (json.RawMessage, error) {
	id, err := requireID("task_id", req.TaskID)
	if err != nil {
		return nil, err
	}
	msg := strings.TrimSpace(req.Message)
	if msg == "" {
		return nil, errors.New("发送给任务主 Agent 会话的 message 不能为空")
	}
	body := map[string]any{"message": msg}
	if req.Seg != nil {
		body["seg"] = *req.Seg
	}
	return c.postJSON(ctx, "/api/chat?task="+url.QueryEscape(id), body)
}

// ListConversations calls GET /api/conversations.
func (c *Client) ListConversations(ctx context.Context) (json.RawMessage, error) {
	return c.getJSON(ctx, "/api/conversations")
}

// ListAgents calls GET /api/agents.
func (c *Client) ListAgents(ctx context.Context) (json.RawMessage, error) {
	return c.getJSON(ctx, "/api/agents")
}

// MentionQuery filters GET /api/chat/mentions.
type MentionQuery struct {
	Kind   string
	Query  string
	Cursor string
}

// CreateConversationRequest maps to POST /api/conversations.
type CreateConversationRequest struct {
	AgentKey     string
	Title        string
	LLMProfileID *int64
}

// SearchChatMentions calls GET /api/chat/mentions.
func (c *Client) SearchChatMentions(ctx context.Context, q MentionQuery) (json.RawMessage, error) {
	params := url.Values{}
	params.Set("kind", strings.TrimSpace(q.Kind))
	params.Set("q", strings.TrimSpace(q.Query))
	if q.Cursor != "" {
		params.Set("cursor", q.Cursor)
	}
	return c.getJSON(ctx, "/api/chat/mentions?"+params.Encode())
}

// CreateConversation calls POST /api/conversations.
func (c *Client) CreateConversation(ctx context.Context, req CreateConversationRequest) (json.RawMessage, error) {
	key := strings.TrimSpace(req.AgentKey)
	if key == "" {
		return nil, errors.New("创建全局对话必须指定 agent_key")
	}
	return c.postJSON(ctx, "/api/conversations", map[string]any{
		"agent_key":      key,
		"title":          strings.TrimSpace(req.Title),
		"llm_profile_id": req.LLMProfileID,
	})
}

// ConversationMessages calls GET /api/conversations/{id}/messages.
func (c *Client) ConversationMessages(ctx context.Context, q ConversationMessagesQuery) (json.RawMessage, error) {
	if q.ConversationID <= 0 {
		return nil, errors.New("conversation_id 必须为正整数")
	}
	params := url.Values{}
	if q.Since > 0 {
		params.Set("since", strconv.FormatInt(q.Since, 10))
	} else {
		params.Set("limit", strconv.Itoa(positiveOr(q.Limit, defaultHistoryLimit)))
		if q.Before > 0 {
			params.Set("before", strconv.FormatInt(q.Before, 10))
		}
	}
	return c.getJSON(ctx, "/api/conversations/"+strconv.FormatInt(q.ConversationID, 10)+"/messages?"+params.Encode())
}

// ConversationMessageDetail calls GET /api/conversations/{id}/messages/{seq}.
func (c *Client) ConversationMessageDetail(ctx context.Context, convID, seq int64) (json.RawMessage, error) {
	if convID <= 0 || seq <= 0 {
		return nil, errors.New("conversation_id 与 seq 必须为正整数")
	}
	path := "/api/conversations/" + strconv.FormatInt(convID, 10) + "/messages/" + strconv.FormatInt(seq, 10)
	return c.getJSON(ctx, path)
}

// SendConversationMessage calls POST /api/conversations/{id}/messages.
func (c *Client) SendConversationMessage(ctx context.Context, convID int64, message string) (json.RawMessage, error) {
	if convID <= 0 {
		return nil, errors.New("conversation_id 必须为正整数")
	}
	msg := strings.TrimSpace(message)
	if msg == "" {
		return nil, errors.New("全局对话发送的 message 不能为空")
	}
	path := "/api/conversations/" + strconv.FormatInt(convID, 10) + "/messages"
	return c.postJSON(ctx, path, map[string]any{"message": msg})
}

func maxInt64(a, b int64) int64 {
	if a > b {
		return a
	}
	return b
}
