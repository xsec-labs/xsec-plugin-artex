package tools

import (
	"context"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"

	sdk "github.com/modelcontextprotocol/go-sdk/mcp"
	"github.com/xsec-labs/xsec-plugins/sdk/go/hostsdk"

	"github.com/xsec-labs/xsec-plugin-artex/sidecar/internal/artexclient"
	"github.com/xsec-labs/xsec-plugin-artex/sidecar/internal/bindstore"
	"github.com/xsec-labs/xsec-plugin-artex/sidecar/internal/hostctx"
)

func TestFailFastAuthAndLoopbackGuard(t *testing.T) {
	srv, _ := newArtexContractServer(t, "real-secret-password")
	t.Setenv(hostctx.EnvStandaloneBaseURL, srv.URL)
	ctx := context.Background()
	st, err := bindstore.Open(ctx, t.TempDir())
	if err != nil {
		t.Fatalf("bindstore.Open: %v", err)
	}
	defer st.Close()
	resolver, _ := hostctx.NewFromEnv()

	mcpSrv := NewServer(Config{
		Store:    st,
		Resolver: resolver,
		Secret:   "wrong-password",
	})
	clientT, serverT := sdk.NewInMemoryTransports()
	go func() { _ = mcpSrv.Run(ctx, serverT) }()
	session, err := sdk.NewClient(&sdk.Implementation{Name: "t", Version: "1"}, nil).Connect(ctx, clientT, nil)
	if err != nil {
		t.Fatalf("connect: %v", err)
	}
	defer session.Close()

	res, err := session.CallTool(ctx, &sdk.CallToolParams{Name: "artex_tasks_list", Arguments: map[string]any{}})
	if err != nil {
		t.Fatalf("unexpected transport err: %v", err)
	}
	if !res.IsError {
		t.Fatalf("expected IsError=true on wrong password, got success: %+v", res)
	}

	t.Setenv(hostctx.EnvStandaloneBaseURL, "http://192.168.31.243:8787")
	t.Setenv(hostctx.EnvStandaloneRemote, "false")
	res2, err := session.CallTool(ctx, &sdk.CallToolParams{Name: "artex_diagnostics", Arguments: map[string]any{}})
	if err != nil || !res2.IsError {
		t.Fatalf("expected loopback guard error, got err=%v res=%+v", err, res2)
	}
}

func TestEmbeddedHostRPCResolution(t *testing.T) {
	artexSrv, _ := newArtexContractServer(t, "embedded-secret")
	hostRPC := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.URL.Path != "/plugin-host-rpc" || r.Header.Get("Authorization") != "Bearer ctx-handle-1" {
			http.Error(w, "unauthorized", http.StatusUnauthorized)
			return
		}
		var req struct {
			ID     any    `json:"id"`
			Method string `json:"method"`
		}
		_ = json.NewDecoder(r.Body).Decode(&req)
		switch req.Method {
		case "host.context.resolve":
			writeTestJSON(w, 200, map[string]any{
				"jsonrpc": "2.0", "id": req.ID,
				"result": map[string]any{"pluginId": "com.xsec.artex", "projectId": "prj-embedded", "role": "parent"},
			})
		case "host.config.getMany":
			writeTestJSON(w, 200, map[string]any{
				"jsonrpc": "2.0", "id": req.ID,
				"result": map[string]any{"values": map[string]any{
					hostctx.ConfigKeyBaseURL:        artexSrv.URL,
					hostctx.ConfigKeyAllowRemote:    false,
					hostctx.ConfigKeyTimeoutSeconds: 20,
					hostctx.ConfigKeyAuthMode:       "bearer",
				}},
			})
		default:
			writeTestJSON(w, 200, map[string]any{"jsonrpc": "2.0", "id": req.ID, "error": map[string]any{"code": -32601, "message": "unsupported"}})
		}
	}))
	defer hostRPC.Close()

	t.Setenv(hostsdk.EndpointEnv, hostRPC.URL+"/plugin-host-rpc")
	ctx := context.Background()
	st, err := bindstore.Open(ctx, t.TempDir())
	if err != nil {
		t.Fatalf("bindstore.Open: %v", err)
	}
	defer st.Close()
	resolver, err := hostctx.NewFromEnv()
	if err != nil {
		t.Fatalf("NewFromEnv: %v", err)
	}
	resolved, err := resolver.Resolve(ctx, map[string]any{hostsdk.ContextHandleMetaKey: "ctx-handle-1"}, "artex_diagnostics")
	if err != nil {
		t.Fatalf("Resolve embedded failed: %v", err)
	}
	if resolved.Identity.ProjectID != "prj-embedded" || resolved.Policy.BaseURL != artexSrv.URL || resolved.AuthMode != artexclient.AuthBearer {
		t.Fatalf("unexpected resolved call: %+v", resolved)
	}
}
