package tools

import (
	"context"
	"encoding/json"
	"errors"

	"github.com/xsec-labs/xsec-plugin-artex/sidecar/internal/artexclient"
	"github.com/xsec-labs/xsec-plugin-artex/sidecar/internal/mcpsdk"
)

func (s *Server) sessionDefs() []toolDef {
	return []toolDef{
		{
			tool: &mcpsdk.Tool{
				Name:        "artex_task_sessions_list",
				Description: "读取任务下的会话列表：主 Agent 分段、主会话运行状态与 Worker 意图子会话列表",
				InputSchema: objSchema(map[string]any{
					"task_id": strProp("ARTEX 任务 ID"),
					"before":  intProp("Worker 意图分页游标（0 表示最新页）"),
					"limit":   intProp("Worker 意图返回条数上限（默认 200）"),
				}, "task_id"),
			},
			handler: s.handleTaskSessionsList,
		},
		{
			tool: &mcpsdk.Tool{
				Name:        "artex_task_session_messages",
				Description: "读取任务内指定会话（main / plan / intent:<id>）的步骤历史或单步详情",
				InputSchema: objSchema(map[string]any{
					"task_id": strProp("ARTEX 任务 ID"),
					"session": strProp("会话键：main、plan 或 intent:<id>（默认 main）"),
					"before":  intProp("向前翻页游标（0 表示最新页）"),
					"limit":   intProp("返回条数（默认 100）"),
					"seq":     intProp("可选：指定单步序号，仅返回该步骤完整详情"),
				}, "task_id"),
			},
			handler: s.handleTaskSessionMessages,
		},
		{
			tool: &mcpsdk.Tool{
				Name:        "artex_task_main_message_send",
				Description: "向 ARTEX 指定任务的主 Agent 会话发送消息（仅限主 Agent，不干预子 Worker）",
				InputSchema: objSchema(map[string]any{
					"task_id": strProp("ARTEX 任务 ID"),
					"message": strProp("要发送给任务主 Agent 会话的消息内容"),
					"seg":     intProp("可选主会话分段号，省略则发往当前最新分段"),
				}, "task_id", "message"),
			},
			handler: s.handleTaskMainMessageSend,
		},
		{
			tool: &mcpsdk.Tool{
				Name:        "artex_conversations_list",
				Description: "读取 ARTEX 全局对话列表，可选包含可用 Agent 目录与 @mention 检索结果",
				InputSchema: objSchema(map[string]any{
					"include_agents": boolProp("是否同时返回可用对话 Agent 列表"),
					"mention_kind":   strProp("可选 @mention 检索类型（finding / company / asset）"),
					"mention_query":  strProp("可选 @mention 搜索关键词"),
				}),
			},
			handler: s.handleConversationsList,
		},
		{
			tool: &mcpsdk.Tool{
				Name:        "artex_conversation_messages",
				Description: "读取 ARTEX 指定全局对话的历史消息或单步详情",
				InputSchema: objSchema(map[string]any{
					"conversation_id": intProp("ARTEX 全局对话 ID"),
					"since":           intProp("可选增量游标（读取该序号之后的新消息）"),
					"before":          intProp("可选历史游标（向前翻页）"),
					"limit":           intProp("返回条数上限（默认 100）"),
					"seq":             intProp("可选：指定消息序号，仅返回单步完整详情"),
				}, "conversation_id"),
			},
			handler: s.handleConversationMessages,
		},
		{
			tool: &mcpsdk.Tool{
				Name:        "artex_conversation_send",
				Description: "向 ARTEX 全局对话发送消息（可按需创建新对话，支持通过 @mention 关联任务）",
				InputSchema: objSchema(map[string]any{
					"conversation_id": intProp("已有全局对话 ID；省略或 0 时需提供 agent_key 新建对话"),
					"agent_key":       strProp("新建对话时的 Agent key（如 auto / pentest / reporter / retester）"),
					"title":           strProp("新建对话时的可选标题"),
					"llm_profile_id":  intProp("新建对话时的可选 LLM profile ID"),
					"message":         strProp("发送的消息内容"),
				}, "message"),
			},
			handler: s.handleConversationSend,
		},
	}
}

func (s *Server) handleTaskSessionsList(ctx context.Context, call callContext, raw json.RawMessage) (any, error) {
	var in struct {
		TaskID string `json:"task_id"`
		Before int64  `json:"before"`
		Limit  int    `json:"limit"`
	}
	if err := decodeArgs(raw, &in); err != nil {
		return nil, err
	}
	mainSessions, err := call.client.MainSessions(ctx, in.TaskID)
	if err != nil {
		return nil, err
	}
	chatStatus, err := call.client.TaskChatStatus(ctx, in.TaskID)
	if err != nil {
		return nil, err
	}
	intents, err := call.client.TaskIntents(ctx, artexclient.IntentsQuery{
		TaskID: in.TaskID, Before: in.Before, Limit: in.Limit,
	})
	if err != nil {
		return nil, err
	}
	return map[string]any{
		"task_id":       in.TaskID,
		"main_sessions": mainSessions,
		"chat_status":   chatStatus,
		"intents":       intents,
	}, nil
}

func (s *Server) handleTaskSessionMessages(ctx context.Context, call callContext, raw json.RawMessage) (any, error) {
	var in struct {
		TaskID  string `json:"task_id"`
		Session string `json:"session"`
		Before  int64  `json:"before"`
		Limit   int    `json:"limit"`
		Seq     int64  `json:"seq"`
	}
	if err := decodeArgs(raw, &in); err != nil {
		return nil, err
	}
	if in.Seq > 0 {
		detail, err := call.client.ActivityDetail(ctx, in.TaskID, in.Seq)
		if err != nil {
			return nil, err
		}
		return map[string]any{"task_id": in.TaskID, "seq": in.Seq, "detail": detail}, nil
	}
	history, err := call.client.ActivityHistory(ctx, artexclient.ActivityHistoryQuery{
		TaskID: in.TaskID, Session: in.Session, Before: in.Before, Limit: in.Limit,
	})
	if err != nil {
		return nil, err
	}
	return map[string]any{"task_id": in.TaskID, "session": in.Session, "history": history}, nil
}

func (s *Server) handleTaskMainMessageSend(ctx context.Context, call callContext, raw json.RawMessage) (any, error) {
	var in struct {
		TaskID  string `json:"task_id"`
		Message string `json:"message"`
		Seg     *int   `json:"seg"`
	}
	if err := decodeArgs(raw, &in); err != nil {
		return nil, err
	}
	return call.client.SendTaskMainMessage(ctx, artexclient.MainMessageRequest{
		TaskID: in.TaskID, Message: in.Message, Seg: in.Seg,
	})
}

func (s *Server) handleConversationsList(ctx context.Context, call callContext, raw json.RawMessage) (any, error) {
	var in struct {
		IncludeAgents bool   `json:"include_agents"`
		MentionKind   string `json:"mention_kind"`
		MentionQuery  string `json:"mention_query"`
	}
	if err := decodeArgs(raw, &in); err != nil {
		return nil, err
	}
	convs, err := call.client.ListConversations(ctx)
	if err != nil {
		return nil, err
	}
	out := map[string]any{"conversations": convs}
	if in.IncludeAgents {
		agents, err := call.client.ListAgents(ctx)
		if err != nil {
			return nil, err
		}
		out["agents"] = agents
	}
	if in.MentionKind != "" {
		mentions, err := call.client.SearchChatMentions(ctx, artexclient.MentionQuery{
			Kind: in.MentionKind, Query: in.MentionQuery,
		})
		if err != nil {
			return nil, err
		}
		out["mentions"] = mentions
	}
	return out, nil
}

func (s *Server) handleConversationMessages(ctx context.Context, call callContext, raw json.RawMessage) (any, error) {
	var in struct {
		ConversationID int64 `json:"conversation_id"`
		Since          int64 `json:"since"`
		Before         int64 `json:"before"`
		Limit          int   `json:"limit"`
		Seq            int64 `json:"seq"`
	}
	if err := decodeArgs(raw, &in); err != nil {
		return nil, err
	}
	if in.Seq > 0 {
		return call.client.ConversationMessageDetail(ctx, in.ConversationID, in.Seq)
	}
	return call.client.ConversationMessages(ctx, artexclient.ConversationMessagesQuery{
		ConversationID: in.ConversationID, Since: in.Since, Before: in.Before, Limit: in.Limit,
	})
}

func (s *Server) handleConversationSend(ctx context.Context, call callContext, raw json.RawMessage) (any, error) {
	var in struct {
		ConversationID int64  `json:"conversation_id"`
		AgentKey       string `json:"agent_key"`
		Title          string `json:"title"`
		LLMProfileID   *int64 `json:"llm_profile_id"`
		Message        string `json:"message"`
	}
	if err := decodeArgs(raw, &in); err != nil {
		return nil, err
	}
	convID := in.ConversationID
	var createdConv json.RawMessage
	if convID <= 0 {
		if in.AgentKey == "" {
			return nil, errors.New("未提供 conversation_id 时必须指定 agent_key 创建新对话")
		}
		var err error
		createdConv, err = call.client.CreateConversation(ctx, artexclient.CreateConversationRequest{
			AgentKey: in.AgentKey, Title: in.Title, LLMProfileID: in.LLMProfileID,
		})
		if err != nil {
			return nil, err
		}
		var dto struct {
			ID int64 `json:"id"`
		}
		if err := json.Unmarshal(createdConv, &dto); err != nil || dto.ID <= 0 {
			return nil, errors.New("创建全局对话返回的 ID 无效")
		}
		convID = dto.ID
	}
	sent, err := call.client.SendConversationMessage(ctx, convID, in.Message)
	if err != nil {
		return nil, err
	}
	out := map[string]any{"conversation_id": convID, "result": sent}
	if len(createdConv) > 0 {
		out["conversation"] = createdConv
	}
	return out, nil
}
