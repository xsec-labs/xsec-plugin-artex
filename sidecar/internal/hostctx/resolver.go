package hostctx

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"os"
	"strconv"
	"strings"
	"sync/atomic"
	"time"

	"github.com/xsec-labs/xsec-plugin-artex/sidecar/internal/guard"
)

const (
	EnvRPCEndpoint       = "XSEC_PLUGIN_HOST_RPC_ENDPOINT"
	EnvLegacyRPCURL      = "XSEC_HOST_RPC_URL"
	EnvStandaloneBaseURL = "XSEC_ARTEX_BASE_URL"
	EnvStandaloneRemote  = "XSEC_ARTEX_ALLOW_REMOTE"
	EnvStandaloneTimeout = "XSEC_ARTEX_TIMEOUT_SECONDS"
	EnvStandaloneProject = "XSEC_ARTEX_PROJECT_ID"
	ContextHandleMetaKey = "com.xsec.desktop/contextHandle"

	ConfigKeyBaseURL        = "artex.base_url"
	ConfigKeyAllowRemote    = "artex.allow_remote_endpoint"
	ConfigKeyTimeoutSeconds = "artex.request_timeout_seconds"

	rpcPath             = "/plugin-host-rpc"
	hostCallTimeout     = 15 * time.Second
	maxHostResponseSize = 4 << 20
	maxTCPPort          = 65535
)

// CallerIdentity carries verified project/session scope for one MCP tool call.
type CallerIdentity struct {
	PluginID     string   `json:"pluginId"`
	ProjectID    string   `json:"projectId"`
	SessionID    string   `json:"sessionId"`
	AssignmentID string   `json:"assignmentId"`
	Role         string   `json:"role"`
	AllowedTools []string `json:"allowedTools"`
}

// ResolvedCall contains both caller identity and live plugin endpoint policy.
type ResolvedCall struct {
	Identity CallerIdentity
	Policy   guard.Policy
	Mode     string
}

// Resolver fetches caller context and plugin configuration from Desktop Host RPC
// when embedded, or from explicit environment variables in standalone mode.
type Resolver struct {
	endpoint string
	http     *http.Client
	nextID   atomic.Int64
}

// NewFromEnv builds an embedded Host RPC resolver if the Host endpoint env var
// is set, or a standalone resolver otherwise.
func NewFromEnv() (*Resolver, error) {
	endpoint := lookupEndpoint()
	if endpoint == "" {
		return &Resolver{}, nil
	}
	if !validHostRPCEndpoint(endpoint) {
		return nil, fmt.Errorf("hostctx: invalid Host RPC endpoint %q", endpoint)
	}
	return &Resolver{
		endpoint: endpoint,
		http: &http.Client{
			Timeout:       hostCallTimeout,
			CheckRedirect: func(*http.Request, []*http.Request) error { return http.ErrUseLastResponse },
		},
	}, nil
}

// Mode returns "embedded" when attached to XSEC Desktop Host RPC, else "standalone".
func (r *Resolver) Mode() string {
	if r != nil && r.endpoint != "" {
		return "embedded"
	}
	return "standalone"
}

// Resolve verifies the caller and loads the latest ARTEX endpoint policy.
func (r *Resolver) Resolve(ctx context.Context, meta map[string]any, tool string) (ResolvedCall, error) {
	if r.Mode() == "standalone" {
		return resolveStandalone()
	}
	handle := extractHandle(meta)
	if handle == "" {
		return ResolvedCall{}, errors.New("hostctx: 缺少宿主上下文句柄（com.xsec.desktop/contextHandle）")
	}
	identity, err := r.resolveIdentity(ctx, handle, tool)
	if err != nil {
		return ResolvedCall{}, err
	}
	policy, err := r.loadPolicy(ctx, handle)
	if err != nil {
		return ResolvedCall{}, err
	}
	return ResolvedCall{Identity: identity, Policy: policy, Mode: "embedded"}, nil
}

type rpcCall struct {
	Handle string
	Method string
	Params any
	Out    any
}

func (r *Resolver) resolveIdentity(ctx context.Context, handle, tool string) (CallerIdentity, error) {
	params := map[string]string{}
	if tool != "" {
		params["tool"] = tool
	}
	var out CallerIdentity
	if err := r.call(ctx, rpcCall{Handle: handle, Method: "host.context.resolve", Params: params, Out: &out}); err != nil {
		return CallerIdentity{}, err
	}
	return out, nil
}

func (r *Resolver) loadPolicy(ctx context.Context, handle string) (guard.Policy, error) {
	var resp struct {
		Values map[string]json.RawMessage `json:"values"`
	}
	keys := []string{ConfigKeyBaseURL, ConfigKeyAllowRemote, ConfigKeyTimeoutSeconds}
	if err := r.call(ctx, rpcCall{Handle: handle, Method: "host.config.getMany", Params: map[string]any{"keys": keys}, Out: &resp}); err != nil {
		return guard.Policy{}, err
	}
	return decodePolicy(resp.Values)
}

func decodePolicy(values map[string]json.RawMessage) (guard.Policy, error) {
	raw := guard.Policy{}
	if v, ok := values[ConfigKeyBaseURL]; ok {
		if err := json.Unmarshal(v, &raw.BaseURL); err != nil {
			return guard.Policy{}, fmt.Errorf("配置 %s 格式无效: %w", ConfigKeyBaseURL, err)
		}
	}
	if v, ok := values[ConfigKeyAllowRemote]; ok {
		if err := json.Unmarshal(v, &raw.AllowRemote); err != nil {
			return guard.Policy{}, fmt.Errorf("配置 %s 格式无效: %w", ConfigKeyAllowRemote, err)
		}
	}
	if v, ok := values[ConfigKeyTimeoutSeconds]; ok {
		if err := json.Unmarshal(v, &raw.TimeoutSeconds); err != nil {
			return guard.Policy{}, fmt.Errorf("配置 %s 格式无效: %w", ConfigKeyTimeoutSeconds, err)
		}
	}
	return guard.Normalize(raw)
}

func resolveStandalone() (ResolvedCall, error) {
	raw := guard.Policy{BaseURL: os.Getenv(EnvStandaloneBaseURL)}
	if v := strings.TrimSpace(os.Getenv(EnvStandaloneRemote)); v != "" {
		b, err := strconv.ParseBool(v)
		if err != nil {
			return ResolvedCall{}, fmt.Errorf("环境变量 %s 不是布尔值: %w", EnvStandaloneRemote, err)
		}
		raw.AllowRemote = b
	}
	if v := strings.TrimSpace(os.Getenv(EnvStandaloneTimeout)); v != "" {
		sec, err := strconv.Atoi(v)
		if err != nil {
			return ResolvedCall{}, fmt.Errorf("环境变量 %s 不是整数: %w", EnvStandaloneTimeout, err)
		}
		raw.TimeoutSeconds = sec
	}
	policy, err := guard.Normalize(raw)
	if err != nil {
		return ResolvedCall{}, err
	}
	projectID := strings.TrimSpace(os.Getenv(EnvStandaloneProject))
	if projectID == "" {
		projectID = "standalone"
	}
	return ResolvedCall{
		Identity: CallerIdentity{PluginID: "com.xsec.artex", ProjectID: projectID, Role: "parent"},
		Policy:   policy,
		Mode:     "standalone",
	}, nil
}

func (r *Resolver) call(ctx context.Context, reqSpec rpcCall) error {
	payload, err := json.Marshal(map[string]any{
		"jsonrpc": "2.0", "id": r.nextID.Add(1), "method": reqSpec.Method, "params": reqSpec.Params,
	})
	if err != nil {
		return err
	}
	req, err := http.NewRequestWithContext(ctx, http.MethodPost, r.endpoint, bytes.NewReader(payload))
	if err != nil {
		return err
	}
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("Authorization", "Bearer "+reqSpec.Handle)
	resp, err := r.http.Do(req)
	if err != nil {
		return fmt.Errorf("host RPC %s failed: %w", reqSpec.Method, err)
	}
	defer resp.Body.Close()
	return decodeHostReply(resp, reqSpec.Method, reqSpec.Out)
}

func decodeHostReply(resp *http.Response, method string, out any) error {
	raw, err := io.ReadAll(io.LimitReader(resp.Body, maxHostResponseSize+1))
	if err != nil {
		return err
	}
	if len(raw) > maxHostResponseSize {
		return fmt.Errorf("host RPC %s response exceeds limit", method)
	}
	if resp.StatusCode != http.StatusOK {
		return fmt.Errorf("host RPC %s HTTP %d: %s", method, resp.StatusCode, strings.TrimSpace(string(raw)))
	}
	var reply struct {
		Result json.RawMessage `json:"result"`
		Error  *struct {
			Code    int    `json:"code"`
			Message string `json:"message"`
		} `json:"error"`
	}
	if err := json.Unmarshal(raw, &reply); err != nil {
		return fmt.Errorf("host RPC %s invalid JSON: %w", method, err)
	}
	if reply.Error != nil {
		return fmt.Errorf("host RPC %s error %d: %s", method, reply.Error.Code, reply.Error.Message)
	}
	return json.Unmarshal(reply.Result, out)
}

func lookupEndpoint() string {
	if v := strings.TrimSpace(os.Getenv(EnvRPCEndpoint)); v != "" {
		return v
	}
	return strings.TrimSpace(os.Getenv(EnvLegacyRPCURL))
}

func extractHandle(meta map[string]any) string {
	if meta == nil {
		return ""
	}
	handle, _ := meta[ContextHandleMetaKey].(string)
	return strings.TrimSpace(handle)
}

func validHostRPCEndpoint(raw string) bool {
	u, err := url.Parse(raw)
	if err != nil {
		return false
	}
	port, err := strconv.Atoi(u.Port())
	return err == nil && port > 0 && port <= maxTCPPort && raw == "http://127.0.0.1:"+u.Port()+rpcPath
}
