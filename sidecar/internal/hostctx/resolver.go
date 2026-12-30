package hostctx

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"os"
	"strconv"
	"strings"
	"time"

	"github.com/xsec-labs/xsec-plugins/sdk/go/hostsdk"

	"github.com/xsec-labs/xsec-plugin-artex/sidecar/internal/guard"
)

const (
	EnvStandaloneBaseURL = "XSEC_ARTEX_BASE_URL"
	EnvStandaloneRemote  = "XSEC_ARTEX_ALLOW_REMOTE"
	EnvStandaloneTimeout = "XSEC_ARTEX_TIMEOUT_SECONDS"
	EnvStandaloneProject = "XSEC_ARTEX_PROJECT_ID"

	ConfigKeyBaseURL        = "artex.base_url"
	ConfigKeyAllowRemote    = "artex.allow_remote_endpoint"
	ConfigKeyTimeoutSeconds = "artex.request_timeout_seconds"

	hostCallTimeout = 15 * time.Second
)

// ResolvedCall contains the caller identity and the plugin settings in effect for this call.
type ResolvedCall struct {
	Identity hostsdk.Context
	Policy   guard.Policy
	Mode     string
}

// Resolver fetches caller context and plugin configuration from Desktop Host RPC
// when embedded, or from explicit environment variables in standalone mode.
type Resolver struct {
	host *hostsdk.Client
}

// NewFromEnv builds an embedded Host RPC resolver if Desktop passed its endpoint,
// or a standalone resolver otherwise.
func NewFromEnv() (*Resolver, error) {
	endpoint, ok := hostsdk.EndpointFromEnv()
	if !ok {
		return &Resolver{}, nil
	}
	client, err := hostsdk.New(endpoint, hostCallTimeout)
	if err != nil {
		return nil, err
	}
	return &Resolver{host: client}, nil
}

// Mode returns "embedded" when attached to XSEC Desktop Host RPC, else "standalone".
func (r *Resolver) Mode() string {
	if r != nil && r.host != nil {
		return "embedded"
	}
	return "standalone"
}

// Resolve verifies the caller and loads the latest ARTEX endpoint policy.
func (r *Resolver) Resolve(ctx context.Context, meta map[string]any, tool string) (ResolvedCall, error) {
	if r.Mode() == "standalone" {
		return resolveStandalone()
	}
	handle := hostsdk.Handle(meta)
	if handle == "" {
		return ResolvedCall{}, errors.New("hostctx: 缺少宿主上下文句柄（com.xsec.desktop/contextHandle）")
	}
	identity, err := r.host.ResolveContext(ctx, handle, tool)
	if err != nil {
		return ResolvedCall{}, err
	}
	policy, err := r.loadPolicy(ctx, handle)
	if err != nil {
		return ResolvedCall{}, err
	}
	return ResolvedCall{Identity: identity, Policy: policy, Mode: "embedded"}, nil
}

func (r *Resolver) loadPolicy(ctx context.Context, handle string) (guard.Policy, error) {
	var resp struct {
		Values map[string]json.RawMessage `json:"values"`
	}
	keys := []string{ConfigKeyBaseURL, ConfigKeyAllowRemote, ConfigKeyTimeoutSeconds}
	if err := r.host.Call(ctx, handle, "host.config.getMany", map[string]any{"keys": keys}, &resp); err != nil {
		return guard.Policy{}, err
	}
	var raw guard.Policy
	for key, target := range map[string]any{
		ConfigKeyBaseURL: &raw.BaseURL, ConfigKeyAllowRemote: &raw.AllowRemote,
		ConfigKeyTimeoutSeconds: &raw.TimeoutSeconds,
	} {
		value, ok := resp.Values[key]
		if !ok {
			continue
		}
		if err := json.Unmarshal(value, target); err != nil {
			return guard.Policy{}, fmt.Errorf("配置 %s 格式无效: %w", key, err)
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
		Identity: hostsdk.Context{PluginID: "com.xsec.artex", ProjectID: projectID, Role: "parent"},
		Policy:   policy,
		Mode:     "standalone",
	}, nil
}
