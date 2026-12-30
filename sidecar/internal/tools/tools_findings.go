package tools

import (
	"context"
	"encoding/json"
	"strconv"

	"github.com/xsec-labs/xsec-plugin-artex/sidecar/internal/artexclient"
	"github.com/xsec-labs/xsec-plugin-artex/sidecar/internal/mcpsdk"
)

const maxTaskRetestFindings = 50

func (s *Server) findingDefs() []toolDef {
	return []toolDef{
		{
			tool: &mcpsdk.Tool{
				Name:        "artex_findings_list",
				Description: "读取全局或指定任务的 ARTEX 漏洞发现（支持 flat 平铺 / groups 分组 / asset_tree 资产树 / stats 统计）",
				InputSchema: objSchema(map[string]any{
					"view":        map[string]any{"type": "string", "enum": []string{"flat", "groups", "asset_tree", "stats"}, "description": "视图类型（默认 flat）"},
					"task_id":     strProp("可选任务 ID；留空返回 ARTEX 全局发现"),
					"severity":    strProp("可选严重度过滤"),
					"status":      strProp("可选状态过滤"),
					"vulnclass":   strProp("可选漏洞类别过滤"),
					"query":       strProp("搜索关键字"),
					"sort":        strProp("排序方式"),
					"asset_scope": strProp("资产范围过滤"),
					"page":        intProp("页码（默认 1）"),
					"limit":       intProp("每页条数（默认 50）"),
				}),
			},
			handler: s.handleFindingsList,
		},
		{
			tool: &mcpsdk.Tool{
				Name:        "artex_finding_detail",
				Description: "读取单条漏洞发现的详情、探索血缘链路、已绑定证据流量清单及复测记录",
				InputSchema: objSchema(map[string]any{
					"finding_id":      strProp("漏洞发现 ID"),
					"context_task_id": strProp("可选所属任务上下文 ID"),
				}, "finding_id"),
			},
			handler: s.handleFindingDetail,
		},
		{
			tool: &mcpsdk.Tool{
				Name:        "artex_retests_list",
				Description: "读取单条漏洞、整任务下全部漏洞的复测记录以及全局正在运行的活跃复测",
				InputSchema: objSchema(map[string]any{
					"finding_id": strProp("可选漏洞 ID；传入时查询该漏洞复测历史"),
					"task_id":    strProp("可选任务 ID；传入时聚合本任务下各漏洞的复测记录"),
				}),
			},
			handler: s.handleRetestsList,
		},
		{
			tool: &mcpsdk.Tool{
				Name:        "artex_finding_retest_trigger",
				Description: "触发 ARTEX 漏洞详情中的原生「复测」按钮，由 ARTEX retester 自动执行独立复测会话",
				InputSchema: objSchema(map[string]any{
					"finding_id": strProp("要复测的漏洞 ID"),
					"notes":      strProp("可选复测补充说明（最多 4000 字）"),
				}, "finding_id"),
			},
			handler: s.handleFindingRetestTrigger,
		},
	}
}

func (s *Server) handleFindingsList(ctx context.Context, call callContext, raw json.RawMessage) (any, error) {
	var in struct {
		View       string `json:"view"`
		TaskID     string `json:"task_id"`
		Severity   string `json:"severity"`
		Status     string `json:"status"`
		VulnClass  string `json:"vulnclass"`
		Query      string `json:"query"`
		Sort       string `json:"sort"`
		AssetScope string `json:"asset_scope"`
		Page       int    `json:"page"`
		Limit      int    `json:"limit"`
	}
	if err := decodeArgs(raw, &in); err != nil {
		return nil, err
	}
	return call.client.ListFindings(ctx, artexclient.FindingsQuery{
		View: in.View, TaskID: in.TaskID, Severity: in.Severity, Status: in.Status,
		VulnClass: in.VulnClass, Query: in.Query, Sort: in.Sort, AssetScope: in.AssetScope,
		Page: in.Page, Limit: in.Limit,
	})
}

func (s *Server) handleFindingDetail(ctx context.Context, call callContext, raw json.RawMessage) (any, error) {
	var in struct {
		FindingID     string `json:"finding_id"`
		ContextTaskID string `json:"context_task_id"`
	}
	if err := decodeArgs(raw, &in); err != nil {
		return nil, err
	}
	finding, err := call.client.GetFinding(ctx, in.FindingID, in.ContextTaskID)
	if err != nil {
		return nil, err
	}
	lineage, err := call.client.FindingLineage(ctx, in.FindingID)
	if err != nil {
		return nil, err
	}
	traffic, err := call.client.FindingTraffic(ctx, in.FindingID, in.ContextTaskID)
	if err != nil {
		return nil, err
	}
	retests, err := call.client.FindingRetests(ctx, in.FindingID)
	if err != nil {
		return nil, err
	}
	return map[string]any{
		"finding": finding,
		"lineage": lineage,
		"traffic": traffic,
		"retests": retests,
	}, nil
}

func (s *Server) handleRetestsList(ctx context.Context, call callContext, raw json.RawMessage) (any, error) {
	var in struct {
		FindingID string `json:"finding_id"`
		TaskID    string `json:"task_id"`
	}
	if err := decodeArgs(raw, &in); err != nil {
		return nil, err
	}
	active, err := call.client.ActiveFindingRetests(ctx)
	if err != nil {
		return nil, err
	}
	out := map[string]any{"active": active}
	if in.FindingID != "" {
		retests, err := call.client.FindingRetests(ctx, in.FindingID)
		if err != nil {
			return nil, err
		}
		out["finding_id"] = in.FindingID
		out["retests"] = retests
		return out, nil
	}
	if in.TaskID != "" {
		byFinding, err := loadTaskRetests(ctx, call.client, in.TaskID)
		if err != nil {
			return nil, err
		}
		out["task_id"] = in.TaskID
		out["items"] = byFinding
	}
	return out, nil
}

func loadTaskRetests(ctx context.Context, client *artexclient.Client, taskID string) ([]map[string]any, error) {
	rawPage, err := client.ListFindings(ctx, artexclient.FindingsQuery{
		View: "flat", TaskID: taskID, Page: 1, Limit: maxTaskRetestFindings, Sort: "time",
	})
	if err != nil {
		return nil, err
	}
	ids, findingsMap, err := extractFindingIDs(rawPage)
	if err != nil {
		return nil, err
	}
	items := make([]map[string]any, 0, len(ids))
	for _, fid := range ids {
		retests, err := client.FindingRetests(ctx, fid)
		if err != nil {
			return nil, err
		}
		items = append(items, map[string]any{
			"finding_id": fid,
			"finding":    findingsMap[fid],
			"retests":    retests,
		})
	}
	return items, nil
}

func extractFindingIDs(raw json.RawMessage) ([]string, map[string]json.RawMessage, error) {
	var page struct {
		Items []json.RawMessage `json:"items"`
	}
	var list []json.RawMessage
	if err := json.Unmarshal(raw, &page); err == nil && page.Items != nil {
		list = page.Items
	} else if err := json.Unmarshal(raw, &list); err != nil {
		return nil, nil, err
	}
	ids := make([]string, 0, len(list))
	byID := make(map[string]json.RawMessage, len(list))
	for _, item := range list {
		fid := parseFindingID(item)
		if fid != "" {
			ids = append(ids, fid)
			byID[fid] = item
		}
	}
	return ids, byID, nil
}

func parseFindingID(item json.RawMessage) string {
	var obj struct {
		FindingID any `json:"finding_id"`
		ID        any `json:"id"`
	}
	if json.Unmarshal(item, &obj) != nil {
		return ""
	}
	for _, candidate := range []any{obj.FindingID, obj.ID} {
		switch v := candidate.(type) {
		case string:
			if v != "" {
				return v
			}
		case float64:
			if v > 0 {
				return strconv.FormatInt(int64(v), 10)
			}
		}
	}
	return ""
}

func (s *Server) handleFindingRetestTrigger(ctx context.Context, call callContext, raw json.RawMessage) (any, error) {
	var in struct {
		FindingID string `json:"finding_id"`
		Notes     string `json:"notes"`
	}
	if err := decodeArgs(raw, &in); err != nil {
		return nil, err
	}
	return call.client.TriggerFindingRetest(ctx, in.FindingID, in.Notes)
}
