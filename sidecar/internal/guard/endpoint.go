package guard

import (
	"errors"
	"fmt"
	"net"
	"net/url"
	"strings"
)

const (
	DefaultBaseURL        = "http://127.0.0.1:8787"
	DefaultTimeoutSeconds = 30
	MinTimeoutSeconds     = 5
	MaxTimeoutSeconds     = 120
	loopbackHostname      = "localhost"
)

// Policy controls which ARTEX server URLs the sidecar is permitted to contact.
type Policy struct {
	BaseURL        string
	AllowRemote    bool
	TimeoutSeconds int
}

// Normalize validates and canonicalizes an ARTEX endpoint policy.
// When AllowRemote is false, only loopback hosts (127.0.0.1, ::1, localhost) are accepted.
func Normalize(in Policy) (Policy, error) {
	raw := strings.TrimSpace(in.BaseURL)
	if raw == "" {
		raw = DefaultBaseURL
	}
	parsed, err := parseEndpointURL(raw)
	if err != nil {
		return Policy{}, err
	}
	if !in.AllowRemote && !IsLoopbackHost(parsed.Hostname()) {
		return Policy{}, fmt.Errorf(
			"ARTEX 远端连接开关未开启，已阻止访问非本机地址 %q（请在「设置 → 插件 → ARTEX 协同」确认切换真实环境后再开启远端开关）",
			parsed.Host,
		)
	}
	timeout, err := normalizeTimeout(in.TimeoutSeconds)
	if err != nil {
		return Policy{}, err
	}
	return Policy{
		BaseURL:        strings.TrimRight(parsed.String(), "/"),
		AllowRemote:    in.AllowRemote,
		TimeoutSeconds: timeout,
	}, nil
}

func parseEndpointURL(raw string) (*url.URL, error) {
	parsed, err := url.Parse(raw)
	if err != nil {
		return nil, fmt.Errorf("ARTEX 服务地址格式无效: %w", err)
	}
	if parsed.Scheme != "http" && parsed.Scheme != "https" {
		return nil, fmt.Errorf("ARTEX 服务地址仅支持 http 或 https 协议，当前为 %q", parsed.Scheme)
	}
	if parsed.Host == "" || parsed.Hostname() == "" {
		return nil, errors.New("ARTEX 服务地址缺少主机名")
	}
	if parsed.User != nil || parsed.RawQuery != "" || parsed.Fragment != "" {
		return nil, errors.New("ARTEX 服务地址不能包含内嵌凭据、查询参数或片段")
	}
	return parsed, nil
}

func normalizeTimeout(sec int) (int, error) {
	if sec == 0 {
		return DefaultTimeoutSeconds, nil
	}
	if sec < MinTimeoutSeconds || sec > MaxTimeoutSeconds {
		return 0, fmt.Errorf("ARTEX 请求超时必须在 %d 至 %d 秒之间", MinTimeoutSeconds, MaxTimeoutSeconds)
	}
	return sec, nil
}

// IsLoopbackHost reports whether host is localhost or a loopback IP address.
func IsLoopbackHost(host string) bool {
	trimmed := strings.ToLower(strings.TrimSpace(host))
	if trimmed == loopbackHostname {
		return true
	}
	ip := net.ParseIP(trimmed)
	return ip != nil && ip.IsLoopback()
}
