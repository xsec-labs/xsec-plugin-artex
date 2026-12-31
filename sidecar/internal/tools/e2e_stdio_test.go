package tools

import (
	"context"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"strings"
	"sync"
	"testing"

	sdk "github.com/modelcontextprotocol/go-sdk/mcp"

	"github.com/xsec-labs/xsec-plugin-artex/sidecar/internal/artexclient"
	"github.com/xsec-labs/xsec-plugin-artex/sidecar/internal/bindstore"
	"github.com/xsec-labs/xsec-plugin-artex/sidecar/internal/hostctx"
)

type artexContractServer struct {
	mu           sync.Mutex
	token        string
	password     string
	mainMsgs     []string
	convMsgs     []string
	retestNotes  []string
	createdTasks int
}

func newArtexContractServer(t *testing.T, password string) (*httptest.Server, *artexContractServer) {
	t.Helper()
	st := &artexContractServer{token: "eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJBUlRFWCIsImV4cCI6NDEwMjQ0NDgwMH0.sig", password: password}
	mux := http.NewServeMux()
	mux.HandleFunc("GET /api/health", func(w http.ResponseWriter, _ *http.Request) {
		writeTestJSON(w, 200, map[string]any{"ok": true, "service": "artex", "version": "0.3.16"})
	})
	mux.HandleFunc("GET /api/auth/status", func(w http.ResponseWriter, _ *http.Request) {
		writeTestJSON(w, 200, map[string]any{"initialized": true})
	})
	mux.HandleFunc("POST /api/auth/login", st.handleLogin)
	st.registerProtectedRoutes(mux)
	srv := httptest.NewServer(st.authMiddleware(mux))
	t.Cleanup(srv.Close)
	return srv, st
}

func (a *artexContractServer) authMiddleware(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.URL.Path == "/api/health" || strings.HasPrefix(r.URL.Path, "/api/auth/") {
			next.ServeHTTP(w, r)
			return
		}
		if r.Header.Get("Authorization") != "Bearer "+a.token {
			writeTestJSON(w, 401, map[string]any{"error": "未授权"})
			return
		}
		next.ServeHTTP(w, r)
	})
}

func (a *artexContractServer) handleLogin(w http.ResponseWriter, r *http.Request) {
	var body struct {
		Username string `json:"username"`
		Password string `json:"password"`
	}
	if err := json.NewDecoder(r.Body).Decode(&body); err != nil || body.Username != "ARTEX" || body.Password != a.password {
		writeTestJSON(w, 401, map[string]any{"error": "用户名或密码错误"})
		return
	}
	writeTestJSON(w, 200, map[string]any{"token": a.token})
}

func (a *artexContractServer) registerProtectedRoutes(mux *http.ServeMux) {
	mux.HandleFunc("GET /api/tasks", func(w http.ResponseWriter, _ *http.Request) {
		writeTestJSON(w, 200, map[string]any{"tasks": []any{map[string]any{"id": "12", "name": "Portal", "status": "done"}}, "active": "12"})
	})
	mux.HandleFunc("POST /api/tasks", func(w http.ResponseWriter, r *http.Request) {
		a.mu.Lock()
		a.createdTasks++
		a.mu.Unlock()
		writeTestJSON(w, 201, map[string]any{"id": "13", "name": "New Task", "goal": "Verify auth", "status": "running"})
	})
	mux.HandleFunc("GET /api/tasks/{id}", func(w http.ResponseWriter, r *http.Request) {
		writeTestJSON(w, 200, map[string]any{"id": r.PathValue("id"), "name": "Portal", "goal": "Verify auth", "status": "done"})
	})
	mux.HandleFunc("GET /api/task-archives", func(w http.ResponseWriter, _ *http.Request) {
		writeTestJSON(w, 200, map[string]any{"items": []any{}, "total": 0})
	})
	mux.HandleFunc("GET /api/companies", func(w http.ResponseWriter, _ *http.Request) { writeTestJSON(w, 200, []any{}) })
	mux.HandleFunc("GET /api/task-categories", func(w http.ResponseWriter, _ *http.Request) {
		writeTestJSON(w, 200, map[string]any{"categories": []any{}})
	})
	mux.HandleFunc("GET /api/stats", func(w http.ResponseWriter, _ *http.Request) {
		writeTestJSON(w, 200, map[string]any{"findings_confirmed": 1, "assets": 4, "engine_mode": "idle"})
	})
	mux.HandleFunc("GET /api/tasks/{id}/goals", func(w http.ResponseWriter, _ *http.Request) { writeTestJSON(w, 200, map[string]any{"goals": []any{}}) })
	mux.HandleFunc("GET /api/tasks/{id}/constraints", func(w http.ResponseWriter, _ *http.Request) {
		writeTestJSON(w, 200, map[string]any{"constraints": []any{}})
	})
	mux.HandleFunc("GET /api/tasks/{id}/scope", func(w http.ResponseWriter, _ *http.Request) { writeTestJSON(w, 200, map[string]any{"scope": []any{}}) })
	mux.HandleFunc("GET /api/tasks/{id}/intercept-rules", func(w http.ResponseWriter, _ *http.Request) { writeTestJSON(w, 200, map[string]any{"rules": []any{}}) })
	mux.HandleFunc("GET /api/exploration/tokens", func(w http.ResponseWriter, _ *http.Request) {
		writeTestJSON(w, 200, map[string]any{"total": map[string]any{"input_tokens": 100, "output_tokens": 40}})
	})
	mux.HandleFunc("GET /api/llm/records/by-model", func(w http.ResponseWriter, _ *http.Request) { writeTestJSON(w, 200, map[string]any{"models": []any{}}) })
	mux.HandleFunc("GET /api/exploration/main-sessions", func(w http.ResponseWriter, _ *http.Request) {
		writeTestJSON(w, 200, map[string]any{"sessions": []any{}, "current": 0})
	})
	mux.HandleFunc("GET /api/tasks/{id}/chat/status", func(w http.ResponseWriter, _ *http.Request) { writeTestJSON(w, 200, map[string]any{"running": false}) })
	mux.HandleFunc("GET /api/exploration/intents", func(w http.ResponseWriter, _ *http.Request) {
		writeTestJSON(w, 200, map[string]any{"items": []any{}, "has_more": false})
	})
	mux.HandleFunc("GET /api/exploration/activity/history", func(w http.ResponseWriter, _ *http.Request) {
		writeTestJSON(w, 200, map[string]any{"items": []any{}, "snapshot_cursor": 5})
	})
	mux.HandleFunc("GET /api/exploration/activity/{seq}", func(w http.ResponseWriter, _ *http.Request) {
		writeTestJSON(w, 200, map[string]any{"detail": "step ok"})
	})
	mux.HandleFunc("POST /api/chat", func(w http.ResponseWriter, r *http.Request) {
		var body struct {
			Message string `json:"message"`
		}
		_ = json.NewDecoder(r.Body).Decode(&body)
		a.mu.Lock()
		a.mainMsgs = append(a.mainMsgs, body.Message)
		a.mu.Unlock()
		writeTestJSON(w, 202, map[string]any{"status": "accepted", "mode": "llm"})
	})
	a.registerGraphAndEvidenceRoutes(mux)
}

func (a *artexContractServer) registerGraphAndEvidenceRoutes(mux *http.ServeMux) {
	mux.HandleFunc("GET /api/exploration/graph", func(w http.ResponseWriter, _ *http.Request) {
		writeTestJSON(w, 200, map[string]any{"nodes": []any{}, "edges": []any{}})
	})
	mux.HandleFunc("GET /api/exploration/frontier", func(w http.ResponseWriter, _ *http.Request) { writeTestJSON(w, 200, []any{}) })
	mux.HandleFunc("GET /api/exploration/nodes", func(w http.ResponseWriter, _ *http.Request) {
		writeTestJSON(w, 200, map[string]any{"items": []any{}, "total": 0})
	})
	mux.HandleFunc("GET /api/exploration/findings", func(w http.ResponseWriter, _ *http.Request) {
		writeTestJSON(w, 200, map[string]any{"items": []any{map[string]any{"finding_id": "101", "name": "IDOR", "severity": "high"}}, "total": 1})
	})
	mux.HandleFunc("GET /api/exploration/findings/stats", func(w http.ResponseWriter, _ *http.Request) { writeTestJSON(w, 200, map[string]any{"total": 1}) })
	mux.HandleFunc("GET /api/exploration/findings/{id}", func(w http.ResponseWriter, r *http.Request) {
		writeTestJSON(w, 200, map[string]any{"finding_id": r.PathValue("id"), "name": "IDOR", "severity": "high"})
	})
	mux.HandleFunc("GET /api/exploration/findings/{id}/lineage", func(w http.ResponseWriter, _ *http.Request) {
		writeTestJSON(w, 200, map[string]any{"nodes": []any{}, "edges": []any{}})
	})
	mux.HandleFunc("GET /api/exploration/findings/{id}/retests", func(w http.ResponseWriter, _ *http.Request) {
		writeTestJSON(w, 200, map[string]any{"retests": []any{}})
	})
	mux.HandleFunc("GET /api/exploration/findings/retests/active", func(w http.ResponseWriter, _ *http.Request) {
		writeTestJSON(w, 200, map[string]any{"retests": []any{}})
	})
	mux.HandleFunc("POST /api/exploration/findings/{id}/retests", func(w http.ResponseWriter, r *http.Request) {
		var body struct {
			Notes string `json:"notes"`
		}
		_ = json.NewDecoder(r.Body).Decode(&body)
		a.mu.Lock()
		a.retestNotes = append(a.retestNotes, body.Notes)
		a.mu.Unlock()
		writeTestJSON(w, 202, map[string]any{"retest": map[string]any{"id": 7, "status": "running"}, "created": true})
	})
	mux.HandleFunc("GET /api/exploration/findings/{id}/traffic", func(w http.ResponseWriter, _ *http.Request) {
		writeTestJSON(w, 200, map[string]any{"bindings": []any{}})
	})
	mux.HandleFunc("GET /api/exploration/findings/{id}/traffic/{bid}", func(w http.ResponseWriter, _ *http.Request) {
		writeTestJSON(w, 200, map[string]any{
			"binding":  map[string]any{"id": "b1", "snapshot": map[string]any{"req_head": "GET /api/order/1 HTTP/1.1", "resp_head": "HTTP/1.1 200 OK"}},
			"request":  map[string]any{"content": "", "total": 0, "truncated": false},
			"response": map[string]any{"content": "{\"order\":1}", "total": 11, "truncated": false},
		})
	})
	mux.HandleFunc("GET /api/exploration/findings/{id}/traffic/{bid}/body", func(w http.ResponseWriter, _ *http.Request) {
		writeTestJSON(w, 200, map[string]any{"content": "{\"order\":1}", "offset": 0, "total": 11, "next_offset": 11, "truncated": false, "binary": false})
	})
	mux.HandleFunc("GET /api/assets", func(w http.ResponseWriter, _ *http.Request) {
		writeTestJSON(w, 200, map[string]any{"assets": []any{}, "total": 0})
	})
	mux.HandleFunc("GET /api/assets/counts", func(w http.ResponseWriter, _ *http.Request) { writeTestJSON(w, 200, map[string]any{"subdomain": 2}) })
	mux.HandleFunc("GET /api/tasks/{id}/intent-assets", func(w http.ResponseWriter, _ *http.Request) { writeTestJSON(w, 200, map[string]any{"assets": []any{}}) })
	mux.HandleFunc("GET /api/tasks/{id}/coverage", func(w http.ResponseWriter, _ *http.Request) {
		writeTestJSON(w, 200, map[string]any{"enabled": true, "pct": 0.75, "tested": 3, "denominator": 4})
	})
	mux.HandleFunc("GET /api/tasks/{id}/coverage-graph", func(w http.ResponseWriter, _ *http.Request) {
		writeTestJSON(w, 200, map[string]any{"nodes": []any{}, "edges": []any{}})
	})
	mux.HandleFunc("GET /api/tasks/{id}/asset-refs", func(w http.ResponseWriter, _ *http.Request) {
		writeTestJSON(w, 200, map[string]any{"intents": []any{}, "findings": []any{}})
	})
	mux.HandleFunc("GET /api/intercept/task/{id}", func(w http.ResponseWriter, _ *http.Request) {
		writeTestJSON(w, 200, map[string]any{"items": []any{}, "total": 0})
	})
	mux.HandleFunc("GET /api/intercept/pending", func(w http.ResponseWriter, _ *http.Request) {
		writeTestJSON(w, 200, map[string]any{"pending": []any{}})
	})
	mux.HandleFunc("GET /api/intercept/history/{id}", func(w http.ResponseWriter, _ *http.Request) {
		writeTestJSON(w, 200, map[string]any{"id": 1, "action": "ask"})
	})
	mux.HandleFunc("GET /api/intercept/history/{id}/execution", func(w http.ResponseWriter, _ *http.Request) { writeTestJSON(w, 200, map[string]any{"steps": []any{}}) })
	mux.HandleFunc("GET /api/conversations", func(w http.ResponseWriter, _ *http.Request) {
		writeTestJSON(w, 200, map[string]any{"conversations": []any{}})
	})
	mux.HandleFunc("POST /api/conversations", func(w http.ResponseWriter, _ *http.Request) {
		writeTestJSON(w, 200, map[string]any{"id": 55, "agent_key": "auto"})
	})
	mux.HandleFunc("GET /api/conversations/{id}/messages", func(w http.ResponseWriter, _ *http.Request) {
		writeTestJSON(w, 200, map[string]any{"items": []any{}, "cursor": 1})
	})
	mux.HandleFunc("POST /api/conversations/{id}/messages", func(w http.ResponseWriter, r *http.Request) {
		var body struct {
			Message string `json:"message"`
		}
		_ = json.NewDecoder(r.Body).Decode(&body)
		a.mu.Lock()
		a.convMsgs = append(a.convMsgs, body.Message)
		a.mu.Unlock()
		writeTestJSON(w, 202, map[string]any{"status": "accepted"})
	})
	mux.HandleFunc("GET /api/traffic/hosts", func(w http.ResponseWriter, _ *http.Request) { writeTestJSON(w, 200, map[string]any{"hosts": []any{}}) })
	mux.HandleFunc("GET /api/traffic", func(w http.ResponseWriter, _ *http.Request) {
		writeTestJSON(w, 200, map[string]any{"items": []any{}, "total": 0})
	})
	mux.HandleFunc("GET /api/traffic/exchange", func(w http.ResponseWriter, _ *http.Request) {
		writeTestJSON(w, 200, map[string]any{"id": "ex-1", "req_headers": "GET / HTTP/1.1"})
	})
	mux.HandleFunc("GET /api/report", func(w http.ResponseWriter, _ *http.Request) {
		w.Header().Set("Content-Type", "text/markdown")
		_, _ = w.Write([]byte("# ARTEX Report"))
	})
}

func writeTestJSON(w http.ResponseWriter, code int, v any) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(code)
	_ = json.NewEncoder(w).Encode(v)
}

func TestMCPAll25ToolsAndSecurityBoundaries(t *testing.T) {
	srv, state := newArtexContractServer(t, "test-admin-pass-123")
	t.Setenv(hostctx.EnvStandaloneBaseURL, srv.URL)
	t.Setenv(hostctx.EnvStandaloneProject, "prj-alpha")

	ctx := context.Background()
	st, err := bindstore.Open(ctx, t.TempDir())
	if err != nil {
		t.Fatalf("bindstore.Open: %v", err)
	}
	defer st.Close()

	resolver, err := hostctx.NewFromEnv()
	if err != nil {
		t.Fatalf("hostctx.NewFromEnv: %v", err)
	}
	mcpSrv := NewServer(Config{
		Store:    st,
		Resolver: resolver,
		Creds:    artexclient.Credentials{AdminPassword: "test-admin-pass-123"},
	})
	clientT, serverT := sdk.NewInMemoryTransports()
	go func() { _ = mcpSrv.Run(ctx, serverT) }()

	client := sdk.NewClient(&sdk.Implementation{Name: "test-client", Version: "0.1.0"}, nil)
	session, err := client.Connect(ctx, clientT, nil)
	if err != nil {
		t.Fatalf("MCP client connect: %v", err)
	}
	defer session.Close()

	listed, err := session.ListTools(ctx, &sdk.ListToolsParams{})
	if err != nil {
		t.Fatalf("ListTools: %v", err)
	}
	if len(listed.Tools) != 25 {
		t.Fatalf("tools count = %d, want 25", len(listed.Tools))
	}
	for _, tool := range listed.Tools {
		if strings.Contains(tool.Name, "decide") || strings.Contains(tool.Name, "intent_control") {
			t.Fatalf("forbidden intervention tool exposed: %s", tool.Name)
		}
	}

	calls := []struct {
		name string
		args map[string]any
	}{
		{"artex_diagnostics", map[string]any{}},
		{"artex_task_create", map[string]any{"name": "New Task", "description": "Scope 127.0.0.1", "goal": "Verify auth"}},
		{"artex_project_tasks_list", map[string]any{}},
		{"artex_project_tasks_bind", map[string]any{"task_id": "12", "action": "bind"}},
		{"artex_tasks_list", map[string]any{"include_archives": true, "include_meta": true}},
		{"artex_task_overview", map[string]any{"task_id": "12"}},
		{"artex_task_sessions_list", map[string]any{"task_id": "12"}},
		{"artex_task_session_messages", map[string]any{"task_id": "12", "session": "main"}},
		{"artex_task_main_message_send", map[string]any{"task_id": "12", "message": "Focus on /api/order"}},
		{"artex_task_exploration_graph", map[string]any{"task_id": "12"}},
		{"artex_task_broadcast_list", map[string]any{"task_id": "12"}},
		{"artex_findings_list", map[string]any{"task_id": "12"}},
		{"artex_finding_detail", map[string]any{"finding_id": "101", "context_task_id": "12"}},
		{"artex_retests_list", map[string]any{"task_id": "12"}},
		{"artex_finding_retest_trigger", map[string]any{"finding_id": "101", "notes": "Verify patch"}},
		{"artex_assets_list", map[string]any{"task_id": "12", "include_intent_assets": true}},
		{"artex_task_coverage_graph", map[string]any{"task_id": "12", "asset_id": 5}},
		{"artex_intercept_list", map[string]any{"task_id": "12", "include_pending": true}},
		{"artex_intercept_detail", map[string]any{"record_id": 1}},
		{"artex_conversations_list", map[string]any{}},
		{"artex_conversation_send", map[string]any{"agent_key": "chat", "message": "Summarize @task:12"}},
		{"artex_conversation_messages", map[string]any{"conversation_id": 55}},
		{"artex_traffic_list", map[string]any{"include_hosts": true}},
		{"artex_traffic_detail", map[string]any{"source": "proxy", "exchange_id": "ex-1"}},
		{"artex_traffic_detail", map[string]any{"source": "finding_evidence", "finding_id": "101", "binding_id": "b1", "body_side": "response"}},
	}
	for _, tc := range calls {
		res, err := session.CallTool(ctx, &sdk.CallToolParams{Name: tc.name, Arguments: tc.args})
		if err != nil || res.IsError {
			t.Fatalf("CallTool(%s) failed: err=%v res=%+v", tc.name, err, res)
		}
	}
	for _, include := range []bool{true, false} {
		res, err := session.CallTool(ctx, &sdk.CallToolParams{Name: "artex_task_report_bundle", Arguments: map[string]any{"task_id": "12", "include_evidence": include}})
		if err != nil || res.IsError {
			t.Fatalf("report bundle: err=%v res=%+v", err, res)
		}
		text := res.Content[0].(*sdk.TextContent).Text
		if strings.Contains(text, `"findings_evidence"`) != include || !strings.Contains(text, `"artex_report_md"`) {
			t.Errorf("include_evidence=%t returned %s", include, text)
		}
	}
	if state.createdTasks != 1 || len(state.mainMsgs) != 1 || len(state.retestNotes) != 1 || len(state.convMsgs) != 1 {
		t.Fatalf("unexpected write counts: created=%d main=%d retest=%d conv=%d",
			state.createdTasks, len(state.mainMsgs), len(state.retestNotes), len(state.convMsgs))
	}
}
