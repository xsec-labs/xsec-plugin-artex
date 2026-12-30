package tools

import (
	"context"
	"encoding/json"

	"github.com/xsec-labs/xsec-plugin-artex/sidecar/internal/artexclient"
	"github.com/xsec-labs/xsec-plugin-artex/sidecar/internal/mcpsdk"
)

const maxBundleFindings = 30

func (s *Server) reportBundleDef() toolDef {
	return toolDef{
		tool: &mcpsdk.Tool{
			Name:        "artex_task_report_bundle",
			Description: "拉取指定 ARTEX 任务的原生报告与全量结构化核验证据包（总览、覆盖度、漏洞详情、血缘、证据流量摘要、复测结论与只读拦截记录），供 xSec 核验并生成正式报告",
			InputSchema: objSchema(map[string]any{
				"task_id":          strProp("ARTEX 任务 ID"),
				"include_evidence": boolProp("是否附带逐条漏洞的详情、血缘、证据流量与复测（默认 true；只看报告正文时传 false）"),
			}, "task_id"),
		},
		handler: s.handleTaskReportBundle,
	}
}

func (s *Server) handleTaskReportBundle(ctx context.Context, call callContext, raw json.RawMessage) (any, error) {
	var in struct {
		TaskID          string `json:"task_id"`
		IncludeEvidence *bool  `json:"include_evidence"`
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
	coverage, err := call.client.TaskCoverage(ctx, in.TaskID)
	if err != nil {
		return nil, err
	}
	reportMD, err := call.client.TaskReport(ctx, in.TaskID)
	if err != nil {
		return nil, err
	}
	intercepts, err := call.client.ListIntercepts(ctx, artexclient.InterceptQuery{TaskID: in.TaskID, Page: 1, Size: 50})
	if err != nil {
		return nil, err
	}
	out := map[string]any{
		"task_id":           in.TaskID,
		"task":              task,
		"stats":             stats,
		"coverage":          coverage,
		"artex_report_md":   reportMD,
		"intercept_summary": intercepts,
	}
	if in.IncludeEvidence == nil || *in.IncludeEvidence {
		if out["findings_evidence"], err = collectFindingEvidence(ctx, call.client, in.TaskID); err != nil {
			return nil, err
		}
	}
	return out, nil
}

func collectFindingEvidence(ctx context.Context, client *artexclient.Client, taskID string) ([]map[string]any, error) {
	rawPage, err := client.ListFindings(ctx, artexclient.FindingsQuery{
		View: "flat", TaskID: taskID, Page: 1, Limit: maxBundleFindings, Sort: "severity",
	})
	if err != nil {
		return nil, err
	}
	ids, _, err := extractFindingIDs(rawPage)
	if err != nil {
		return nil, err
	}
	return fetchEach(ctx, ids, func(ctx context.Context, fid string) (map[string]any, error) {
		return loadSingleFindingEvidence(ctx, client, fid, taskID)
	})
}

func loadSingleFindingEvidence(ctx context.Context, client *artexclient.Client, fid, taskID string) (map[string]any, error) {
	detail, err := client.GetFinding(ctx, fid, taskID)
	if err != nil {
		return nil, err
	}
	lineage, err := client.FindingLineage(ctx, fid)
	if err != nil {
		return nil, err
	}
	traffic, err := client.FindingTraffic(ctx, fid, taskID)
	if err != nil {
		return nil, err
	}
	retests, err := client.FindingRetests(ctx, fid)
	if err != nil {
		return nil, err
	}
	return map[string]any{
		"finding_id": fid, "detail": detail, "lineage": lineage,
		"traffic": traffic, "retests": retests,
	}, nil
}
