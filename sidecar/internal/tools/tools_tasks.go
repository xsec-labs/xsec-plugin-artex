package tools

import (
	"context"
	"encoding/json"
	"strings"

	"github.com/xsec-labs/xsec-plugin-artex/sidecar/internal/artexclient"
	"github.com/xsec-labs/xsec-plugin-artex/sidecar/internal/bindstore"
	"github.com/xsec-labs/xsec-plugin-artex/sidecar/internal/mcpsdk"
)

func (s *Server) taskDefs() []toolDef {
	defs := append([]toolDef{}, s.diagBindDefs()...)
	return append(defs,
		toolDef{
			tool: &mcpsdk.Tool{
				Name:        "artex_tasks_list",
				Description: "读取 ARTEX 全局任务列表，可选包含归档任务、企业与分类字典",
				InputSchema: objSchema(map[string]any{
					"include_archives": boolProp("是否附带归档任务分页"),
					"include_meta":     boolProp("是否附带企业与任务分类字典"),
					"archive_page":     intProp("归档页码（默认 1）"),
					"archive_size":     intProp("归档页大小（默认 20）"),
					"archive_query":    strProp("归档搜索关键字"),
				}),
			},
			handler: s.handleTasksList,
		},
		toolDef{
			tool: &mcpsdk.Tool{
				Name:        "artex_task_create",
				Description: "由 xSec 向 ARTEX 下发新测试任务，并自动绑定当前 xSec 项目",
				InputSchema: objSchema(map[string]any{
					"name":                   strProp("任务名称"),
					"description":            strProp("任务背景与授权范围描述"),
					"goal":                   strProp("测试目标"),
					"category_id":            intProp("可选任务分类 ID"),
					"company_ids":            intArrProp("可选关联企业 ID 列表"),
					"source_task_ids":        strArrProp("可选继承来源任务 ID 列表"),
					"llm_profile_ids":        intArrProp("可选 LLM 配置链 ID 列表"),
					"timeout_seconds":        intProp("任务超时秒数（0 表示默认）"),
					"seed_first_intent":      boolProp("是否直接注入首个探索意图"),
					"plan_heartbeat_seconds": intProp("规划器心跳间隔秒数"),
					"coverage_enabled":       boolProp("是否开启资产覆盖度统计（默认 true）"),
					"intercept_rules":        map[string]any{"type": "array", "description": "任务级资产拦截/允许规则列表"},
				}, "description", "goal"),
			},
			handler: s.handleTaskCreate,
		},
		toolDef{
			tool: &mcpsdk.Tool{
				Name:        "artex_task_overview",
				Description: "读取指定 ARTEX 任务的总览：元数据、统计、目标、操作约束、范围、资产规则与 Token 消耗",
				InputSchema: objSchema(map[string]any{"task_id": strProp("ARTEX 任务 ID")}, "task_id"),
			},
			handler: s.handleTaskOverview,
		},
	)
}

func (s *Server) handleTasksList(ctx context.Context, call callContext, raw json.RawMessage) (any, error) {
	var in struct {
		IncludeArchives bool   `json:"include_archives"`
		IncludeMeta     bool   `json:"include_meta"`
		ArchivePage     int    `json:"archive_page"`
		ArchiveSize     int    `json:"archive_size"`
		ArchiveQuery    string `json:"archive_query"`
	}
	if err := decodeArgs(raw, &in); err != nil {
		return nil, err
	}
	tasksRaw, err := call.client.ListTasks(ctx)
	if err != nil {
		return nil, err
	}
	out := map[string]any{"active_tasks": tasksRaw}
	if call.resolved.Identity.ProjectID != "" {
		bindings, err := s.store.ListByProject(ctx, call.resolved.Identity.ProjectID)
		if err != nil {
			return nil, err
		}
		out["project_bindings"] = bindings
	}
	if in.IncludeArchives {
		archives, err := call.client.ListTaskArchives(ctx, artexclient.TaskArchiveQuery{
			Page: in.ArchivePage, Size: in.ArchiveSize, Query: in.ArchiveQuery,
		})
		if err != nil {
			return nil, err
		}
		out["archives"] = archives
	}
	if in.IncludeMeta {
		companies, err := call.client.ListCompanies(ctx)
		if err != nil {
			return nil, err
		}
		categories, err := call.client.ListTaskCategories(ctx)
		if err != nil {
			return nil, err
		}
		out["companies"] = companies
		out["categories"] = categories
	}
	return out, nil
}

func (s *Server) handleTaskCreate(ctx context.Context, call callContext, raw json.RawMessage) (any, error) {
	var req artexclient.CreateTaskRequest
	if err := decodeArgs(raw, &req); err != nil {
		return nil, err
	}
	created, err := call.client.CreateTask(ctx, req)
	if err != nil {
		return nil, err
	}
	out := map[string]any{"task": created}
	if projectID := call.resolved.Identity.ProjectID; projectID != "" {
		meta := parseTaskBrief(created, "")
		if meta.ID != "" {
			saved, err := s.store.Upsert(ctx, bindstore.Binding{
				ProjectID: projectID, ArtexTaskID: meta.ID, TaskName: meta.Name,
				Goal: meta.Goal, BaseURL: call.resolved.Policy.BaseURL,
			})
			if err != nil {
				return nil, err
			}
			out["binding"] = saved
		}
	}
	return out, nil
}

func (s *Server) handleTaskOverview(ctx context.Context, call callContext, raw json.RawMessage) (any, error) {
	var in struct {
		TaskID string `json:"task_id"`
	}
	if err := decodeArgs(raw, &in); err != nil {
		return nil, err
	}
	task, err := call.client.GetTask(ctx, in.TaskID)
	if err != nil {
		return nil, err
	}
	stats, err := call.client.TaskStats(ctx, in.TaskID)
	if err != nil {
		return nil, err
	}
	goals, err := call.client.TaskGoals(ctx, in.TaskID)
	if err != nil {
		return nil, err
	}
	constraints, err := call.client.TaskConstraints(ctx, in.TaskID)
	if err != nil {
		return nil, err
	}
	scope, err := call.client.TaskScope(ctx, in.TaskID)
	if err != nil {
		return nil, err
	}
	rules, err := call.client.TaskInterceptRules(ctx, in.TaskID)
	if err != nil {
		return nil, err
	}
	tokens, err := call.client.TaskTokens(ctx, in.TaskID)
	if err != nil {
		return nil, err
	}
	byModel, err := call.client.TaskTokensByModel(ctx, in.TaskID)
	if err != nil {
		return nil, err
	}
	return map[string]any{
		"task": task, "stats": stats, "goals": goals, "constraints": constraints,
		"scope": scope, "intercept_rules": rules, "tokens": tokens, "tokens_by_model": byModel,
	}, nil
}

type taskBrief struct {
	ID   string
	Name string
	Goal string
}

func parseTaskBrief(raw json.RawMessage, fallbackID string) taskBrief {
	var dto struct {
		ID          string `json:"id"`
		Name        string `json:"name"`
		Description string `json:"description"`
		Goal        string `json:"goal"`
	}
	_ = json.Unmarshal(raw, &dto)
	id := strings.TrimSpace(dto.ID)
	if id == "" {
		id = strings.TrimSpace(fallbackID)
	}
	name := strings.TrimSpace(dto.Name)
	if name == "" {
		name = strings.TrimSpace(dto.Description)
	}
	return taskBrief{ID: id, Name: name, Goal: strings.TrimSpace(dto.Goal)}
}
