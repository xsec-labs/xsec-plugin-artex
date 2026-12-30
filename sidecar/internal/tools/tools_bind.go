package tools

import (
	"context"
	"encoding/json"
	"errors"
	"strings"

	"github.com/xsec-labs/xsec-plugin-artex/sidecar/internal/bindstore"
	"github.com/xsec-labs/xsec-plugin-artex/sidecar/internal/mcpsdk"
)

func (s *Server) diagBindDefs() []toolDef {
	return []toolDef{
		{
			tool: &mcpsdk.Tool{
				Name:        "artex_diagnostics",
				Description: "检查 ARTEX 连通性、版本、本地回环护栏与凭据配置状态",
				InputSchema: objSchema(nil),
			},
			handler: s.handleDiagnostics,
		},
		{
			tool: &mcpsdk.Tool{
				Name:        "artex_project_tasks_list",
				Description: "列出当前 xSec 项目已绑定的 ARTEX 任务列表",
				InputSchema: objSchema(nil),
			},
			handler: s.handleProjectTasksList,
		},
		{
			tool: &mcpsdk.Tool{
				Name:        "artex_project_tasks_bind",
				Description: "将指定 ARTEX task_id 绑定或解绑到当前 xSec 项目",
				InputSchema: objSchema(map[string]any{
					"task_id": strProp("ARTEX 任务 ID"),
					"action":  map[string]any{"type": "string", "enum": []string{"bind", "unbind"}, "description": "bind 或 unbind，默认 bind"},
				}, "task_id"),
			},
			handler: s.handleProjectTasksBind,
		},
	}
}

func (s *Server) handleDiagnostics(ctx context.Context, call callContext, raw json.RawMessage) (any, error) {
	var in struct{}
	if err := decodeArgs(raw, &in); err != nil {
		return nil, err
	}
	health, err := call.client.Health(ctx)
	if err != nil {
		return nil, err
	}
	authStatus, err := call.client.AuthStatus(ctx)
	if err != nil {
		return nil, err
	}
	return map[string]any{
		"mode":                   call.resolved.Mode,
		"project_id":             call.resolved.Identity.ProjectID,
		"base_url":               call.resolved.Policy.BaseURL,
		"allow_remote_endpoint":  call.resolved.Policy.AllowRemote,
		"timeout_seconds":        call.resolved.Policy.TimeoutSeconds,
		"password_configured":    s.creds.AdminPassword != "",
		"bearer_configured":      s.creds.BearerToken != "",
		"credentials_configured": s.creds.HasAny(),
		"health":                 health,
		"auth_status":            authStatus,
	}, nil
}

func (s *Server) handleProjectTasksList(ctx context.Context, call callContext, raw json.RawMessage) (any, error) {
	var in struct{}
	if err := decodeArgs(raw, &in); err != nil {
		return nil, err
	}
	projectID := call.resolved.Identity.ProjectID
	if projectID == "" {
		return nil, errors.New("当前调用缺少绑定的 xSec project_id")
	}
	bindings, err := s.store.ListByProject(ctx, projectID)
	if err != nil {
		return nil, err
	}
	return map[string]any{"project_id": projectID, "bindings": bindings}, nil
}

func (s *Server) handleProjectTasksBind(ctx context.Context, call callContext, raw json.RawMessage) (any, error) {
	var in struct {
		TaskID string `json:"task_id"`
		Action string `json:"action"`
	}
	if err := decodeArgs(raw, &in); err != nil {
		return nil, err
	}
	projectID := call.resolved.Identity.ProjectID
	if projectID == "" {
		return nil, errors.New("当前调用缺少绑定的 xSec project_id")
	}
	action := strings.TrimSpace(in.Action)
	if action == "" {
		action = "bind"
	}
	if action == "unbind" {
		removed, err := s.store.Delete(ctx, projectID, in.TaskID)
		if err != nil {
			return nil, err
		}
		return map[string]any{"project_id": projectID, "task_id": in.TaskID, "removed": removed}, nil
	}
	taskRaw, err := call.client.GetTask(ctx, in.TaskID)
	if err != nil {
		return nil, err
	}
	meta := parseTaskBrief(taskRaw, in.TaskID)
	saved, err := s.store.Upsert(ctx, bindstore.Binding{
		ProjectID: projectID, ArtexTaskID: meta.ID, TaskName: meta.Name,
		Goal: meta.Goal, BaseURL: call.resolved.Policy.BaseURL,
	})
	if err != nil {
		return nil, err
	}
	return map[string]any{"binding": saved, "task": taskRaw}, nil
}
