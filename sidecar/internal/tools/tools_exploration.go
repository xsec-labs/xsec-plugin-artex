package tools

import (
	"context"
	"encoding/json"

	"github.com/xsec-labs/xsec-plugin-artex/sidecar/internal/artexclient"
	"github.com/xsec-labs/xsec-plugin-artex/sidecar/internal/mcpsdk"
)

func (s *Server) explorationDefs() []toolDef {
	return []toolDef{
		{
			tool: &mcpsdk.Tool{
				Name:        "artex_task_exploration_graph",
				Description: "读取指定任务的探索链路拓扑图（节点、因果边与待探索前沿）",
				InputSchema: objSchema(map[string]any{"task_id": strProp("ARTEX 任务 ID")}, "task_id"),
			},
			handler: s.handleExplorationGraph,
		},
		{
			tool: &mcpsdk.Tool{
				Name:        "artex_task_broadcast_list",
				Description: "读取指定任务的探索播报板（按创建序分页节点、关联边、邻居节点与锚定资产）",
				InputSchema: objSchema(map[string]any{
					"task_id": strProp("ARTEX 任务 ID"),
					"page":    intProp("页码（默认 1）"),
					"size":    intProp("每页条数（默认 20）"),
					"kinds":   strArrProp("可选节点类型过滤（goal/intent/fact/finding/hint）"),
					"states":  strArrProp("可选状态过滤"),
					"query":   strProp("搜索关键词"),
					"order":   map[string]any{"type": "string", "enum": []string{"desc", "asc"}, "description": "排序方向"},
				}, "task_id"),
			},
			handler: s.handleBroadcastList,
		},
		{
			tool: &mcpsdk.Tool{
				Name:        "artex_assets_list",
				Description: "读取全局或指定任务的测试资产分页列表、按类型统计及意图触达资产",
				InputSchema: objSchema(map[string]any{
					"task_id":               strProp("可选 ARTEX 任务 ID；留空表示查询全局资产池"),
					"dsl":                   strProp("可选 ARTEX 资产检索 DSL"),
					"type":                  strProp("可选资产类型（root_domain/subdomain/ip/service/app/endpoint）"),
					"limit":                 intProp("返回条数（默认 50）"),
					"offset":                intProp("分页偏移（默认 0）"),
					"include_intent_assets": boolProp("传入 task_id 时是否附带意图触达资产列表"),
				}),
			},
			handler: s.handleAssetsList,
		},
		{
			tool: &mcpsdk.Tool{
				Name:        "artex_task_coverage_graph",
				Description: "读取指定任务的资产覆盖率（coverage.pct 为 0~1 比例值）、资产覆盖图，以及可选单资产节点的反查关联（意图/事实/发现）",
				InputSchema: objSchema(map[string]any{
					"task_id":  strProp("ARTEX 任务 ID"),
					"asset_id": intProp("可选资产 ID；传入时额外反查该资产关联的意图、事实与发现"),
				}, "task_id"),
			},
			handler: s.handleCoverageGraph,
		},
	}
}

func (s *Server) handleExplorationGraph(ctx context.Context, call callContext, raw json.RawMessage) (any, error) {
	var in struct {
		TaskID string `json:"task_id"`
	}
	if err := decodeArgs(raw, &in); err != nil {
		return nil, err
	}
	graph, err := call.client.ExplorationGraph(ctx, in.TaskID)
	if err != nil {
		return nil, err
	}
	frontier, err := call.client.ExplorationFrontier(ctx, in.TaskID)
	if err != nil {
		return nil, err
	}
	return map[string]any{"task_id": in.TaskID, "graph": graph, "frontier": frontier}, nil
}

func (s *Server) handleBroadcastList(ctx context.Context, call callContext, raw json.RawMessage) (any, error) {
	var in struct {
		TaskID string   `json:"task_id"`
		Page   int      `json:"page"`
		Size   int      `json:"size"`
		Kinds  []string `json:"kinds"`
		States []string `json:"states"`
		Query  string   `json:"query"`
		Order  string   `json:"order"`
	}
	if err := decodeArgs(raw, &in); err != nil {
		return nil, err
	}
	return call.client.BroadcastNodes(ctx, artexclient.BroadcastQuery{
		TaskID: in.TaskID, Page: in.Page, Size: in.Size,
		Kinds: in.Kinds, States: in.States, Query: in.Query, Order: in.Order,
	})
}

func (s *Server) handleAssetsList(ctx context.Context, call callContext, raw json.RawMessage) (any, error) {
	var in struct {
		TaskID              string `json:"task_id"`
		DSL                 string `json:"dsl"`
		Type                string `json:"type"`
		Limit               int    `json:"limit"`
		Offset              int    `json:"offset"`
		IncludeIntentAssets bool   `json:"include_intent_assets"`
	}
	if err := decodeArgs(raw, &in); err != nil {
		return nil, err
	}
	assets, err := call.client.ListAssets(ctx, artexclient.AssetsQuery{
		TaskID: in.TaskID, DSL: in.DSL, Type: in.Type, Limit: in.Limit, Offset: in.Offset,
	})
	if err != nil {
		return nil, err
	}
	counts, err := call.client.AssetCounts(ctx, in.TaskID)
	if err != nil {
		return nil, err
	}
	out := map[string]any{"assets": assets, "counts": counts}
	if in.IncludeIntentAssets && in.TaskID != "" {
		intentAssets, err := call.client.TaskIntentAssets(ctx, in.TaskID)
		if err != nil {
			return nil, err
		}
		out["intent_assets"] = intentAssets
	}
	return out, nil
}

func (s *Server) handleCoverageGraph(ctx context.Context, call callContext, raw json.RawMessage) (any, error) {
	var in struct {
		TaskID  string `json:"task_id"`
		AssetID int64  `json:"asset_id"`
	}
	if err := decodeArgs(raw, &in); err != nil {
		return nil, err
	}
	coverage, err := call.client.TaskCoverage(ctx, in.TaskID)
	if err != nil {
		return nil, err
	}
	graph, err := call.client.TaskCoverageGraph(ctx, in.TaskID)
	if err != nil {
		return nil, err
	}
	out := map[string]any{"task_id": in.TaskID, "coverage": coverage, "graph": graph}
	if in.AssetID > 0 {
		refs, err := call.client.TaskAssetRefs(ctx, in.TaskID, in.AssetID)
		if err != nil {
			return nil, err
		}
		out["asset_refs"] = refs
	}
	return out, nil
}
