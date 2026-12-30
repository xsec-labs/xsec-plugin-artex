package tools

import (
	"context"
	"encoding/json"
	"errors"
	"strings"

	"github.com/xsec-labs/xsec-plugin-artex/sidecar/internal/artexclient"
	"github.com/xsec-labs/xsec-plugin-artex/sidecar/internal/mcpsdk"
)

func (s *Server) interceptTrafficDefs() []toolDef {
	return []toolDef{
		{
			tool: &mcpsdk.Tool{
				Name:        "artex_intercept_list",
				Description: "只读查看 ARTEX 任务级或全局拦截审批记录及当前待决列表（绝不执行审批放行或拒绝）",
				InputSchema: objSchema(map[string]any{
					"task_id":         strProp("可选 ARTEX 任务 ID；留空返回全局审批历史"),
					"page":            intProp("页码（默认 1）"),
					"size":            intProp("每页条数（默认 20）"),
					"status":          strProp("可选状态过滤"),
					"decision_source": strProp("可选裁决来源过滤（rule/judge/human）"),
					"include_pending": boolProp("是否同时附带当前待人工审批快照（只读）"),
				}),
			},
			handler: s.handleInterceptList,
		},
		{
			tool: &mcpsdk.Tool{
				Name:        "artex_intercept_detail",
				Description: "只读查看单条拦截审批的规则/Judge 裁决详情及触发时刻的会话执行快照",
				InputSchema: objSchema(map[string]any{
					"record_id":       intProp("拦截审批记录 ID"),
					"conversation_id": intProp("可选关联对话 ID"),
				}, "record_id"),
			},
			handler: s.handleInterceptDetail,
		},
		{
			tool: &mcpsdk.Tool{
				Name:        "artex_traffic_list",
				Description: "检索 ARTEX 全局代理流量录制池与域名统计",
				InputSchema: objSchema(map[string]any{
					"page":          intProp("页码（从 0 开始）"),
					"size":          intProp("每页条数（默认 50）"),
					"host":          strProp("域名过滤"),
					"method":        strProp("HTTP 方法过滤"),
					"path":          strProp("路径过滤"),
					"status":        strProp("响应状态码过滤"),
					"query":         strProp("综合关键词"),
					"body":          strProp("报文正文关键词"),
					"include_hosts": boolProp("是否同时返回已录制域名列表"),
				}),
			},
			handler: s.handleTrafficList,
		},
		{
			tool: &mcpsdk.Tool{
				Name:        "artex_traffic_detail",
				Description: "双通道查看原始 HTTP 流量详情：source=proxy 查全局代理交换，source=finding_evidence 查漏洞固化证据流量及分片正文",
				InputSchema: objSchema(map[string]any{
					"source":          map[string]any{"type": "string", "enum": []string{"proxy", "finding_evidence"}, "description": "流量来源通道"},
					"exchange_id":     strProp("source=proxy 时的全局流量交换 ID"),
					"finding_id":      strProp("source=finding_evidence 时的漏洞 ID"),
					"binding_id":      strProp("source=finding_evidence 时的流量绑定 ID"),
					"context_task_id": strProp("可选任务上下文 ID"),
					"body_side":       map[string]any{"type": "string", "enum": []string{"request", "response"}, "description": "可选：同时拉取请求或响应正文分片"},
					"body_offset":     intProp("可选：正文分片起始字节偏移（默认 0）"),
				}, "source"),
			},
			handler: s.handleTrafficDetail,
		},
		s.reportBundleDef(),
	}
}

func (s *Server) handleInterceptList(ctx context.Context, call callContext, raw json.RawMessage) (any, error) {
	var in struct {
		TaskID         string `json:"task_id"`
		Page           int    `json:"page"`
		Size           int    `json:"size"`
		Status         string `json:"status"`
		DecisionSource string `json:"decision_source"`
		IncludePending bool   `json:"include_pending"`
	}
	if err := decodeArgs(raw, &in); err != nil {
		return nil, err
	}
	records, err := call.client.ListIntercepts(ctx, artexclient.InterceptQuery{
		TaskID: in.TaskID, Page: in.Page, Size: in.Size,
		Status: in.Status, DecisionSource: in.DecisionSource,
	})
	if err != nil {
		return nil, err
	}
	out := map[string]any{"read_only": true, "records": records}
	if in.IncludePending {
		pending, err := call.client.PendingIntercepts(ctx)
		if err != nil {
			return nil, err
		}
		out["pending"] = pending
	}
	return out, nil
}

func (s *Server) handleInterceptDetail(ctx context.Context, call callContext, raw json.RawMessage) (any, error) {
	var in struct {
		RecordID       int64 `json:"record_id"`
		ConversationID int64 `json:"conversation_id"`
	}
	if err := decodeArgs(raw, &in); err != nil {
		return nil, err
	}
	detail, err := call.client.InterceptDetail(ctx, in.RecordID)
	if err != nil {
		return nil, err
	}
	execution, err := call.client.InterceptExecution(ctx, in.RecordID, in.ConversationID)
	if err != nil {
		return nil, err
	}
	return map[string]any{"read_only": true, "detail": detail, "execution": execution}, nil
}

func (s *Server) handleTrafficList(ctx context.Context, call callContext, raw json.RawMessage) (any, error) {
	var in struct {
		Page         int    `json:"page"`
		Size         int    `json:"size"`
		Host         string `json:"host"`
		Method       string `json:"method"`
		Path         string `json:"path"`
		Status       string `json:"status"`
		Query        string `json:"query"`
		Body         string `json:"body"`
		IncludeHosts bool   `json:"include_hosts"`
	}
	if err := decodeArgs(raw, &in); err != nil {
		return nil, err
	}
	list, err := call.client.ListTraffic(ctx, artexclient.TrafficListQuery{
		Page: in.Page, Size: in.Size, Host: in.Host, Method: in.Method,
		Path: in.Path, Status: in.Status, Query: in.Query, Body: in.Body,
	})
	if err != nil {
		return nil, err
	}
	out := map[string]any{"traffic": list}
	if in.IncludeHosts {
		hosts, err := call.client.TrafficHosts(ctx)
		if err != nil {
			return nil, err
		}
		out["hosts"] = hosts
	}
	return out, nil
}

type trafficDetailInput struct {
	Source        string `json:"source"`
	ExchangeID    string `json:"exchange_id"`
	FindingID     string `json:"finding_id"`
	BindingID     string `json:"binding_id"`
	ContextTaskID string `json:"context_task_id"`
	BodySide      string `json:"body_side"`
	BodyOffset    int64  `json:"body_offset"`
}

func (s *Server) handleTrafficDetail(ctx context.Context, call callContext, raw json.RawMessage) (any, error) {
	var in trafficDetailInput
	if err := decodeArgs(raw, &in); err != nil {
		return nil, err
	}
	switch strings.TrimSpace(in.Source) {
	case "proxy":
		exchange, err := call.client.TrafficExchange(ctx, in.ExchangeID)
		if err != nil {
			return nil, err
		}
		return map[string]any{"source": "proxy", "exchange": exchange}, nil
	case "finding_evidence":
		return loadFindingTrafficDetail(ctx, call.client, in)
	default:
		return nil, errors.New("source 必须为 proxy 或 finding_evidence")
	}
}

func loadFindingTrafficDetail(ctx context.Context, client *artexclient.Client, in trafficDetailInput) (any, error) {
	detail, err := client.FindingTrafficDetail(ctx, artexclient.FindingTrafficDetailQuery{
		FindingID: in.FindingID, BindingID: in.BindingID, ContextTaskID: in.ContextTaskID,
	})
	if err != nil {
		return nil, err
	}
	out := map[string]any{"source": "finding_evidence", "detail": detail}
	if in.BodySide != "" {
		body, err := client.FindingTrafficBody(ctx, artexclient.FindingTrafficBodyQuery{
			FindingID: in.FindingID, BindingID: in.BindingID, Side: in.BodySide,
			Offset: in.BodyOffset, ContextTaskID: in.ContextTaskID,
		})
		if err != nil {
			return nil, err
		}
		out["body"] = body
	}
	return out, nil
}
