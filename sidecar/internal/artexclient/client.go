package artexclient

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"strings"
	"time"

	"github.com/xsec-labs/xsec-plugin-artex/sidecar/internal/guard"
)

const (
	maxResponseBytes  = 16 << 20
	maxErrorBodyBytes = 64 << 10
)

// Client is a strict, fail-fast HTTP client for one HZG/ARTEX server.
type Client struct {
	policy guard.Policy
	creds  Credentials
	tokens *TokenCache
	http   *http.Client
}

// Options configures a Client instance.
type Options struct {
	Policy     guard.Policy
	Creds      Credentials
	TokenCache *TokenCache
}

// New validates opts.Policy and returns a ready Client.
func New(opts Options) (*Client, error) {
	policy, err := guard.Normalize(opts.Policy)
	if err != nil {
		return nil, err
	}
	tc := opts.TokenCache
	if tc == nil {
		tc = NewTokenCache()
	}
	return &Client{
		policy: policy,
		creds:  opts.Creds,
		tokens: tc,
		http: &http.Client{
			Timeout: time.Duration(policy.TimeoutSeconds) * time.Second,
			CheckRedirect: func(*http.Request, []*http.Request) error {
				return http.ErrUseLastResponse
			},
		},
	}, nil
}

// Policy returns the active normalized endpoint policy.
func (c *Client) Policy() guard.Policy { return c.policy }

// Health calls GET /api/health (exempt from JWT auth).
func (c *Client) Health(ctx context.Context) (json.RawMessage, error) {
	return c.doRaw(ctx, requestSpec{Method: http.MethodGet, Path: "/api/health", SkipAuth: true})
}

// AuthStatus calls GET /api/auth/status (exempt from JWT auth).
func (c *Client) AuthStatus(ctx context.Context) (json.RawMessage, error) {
	return c.doRaw(ctx, requestSpec{Method: http.MethodGet, Path: "/api/auth/status", SkipAuth: true})
}

type requestSpec struct {
	Method   string
	Path     string
	Body     any
	SkipAuth bool
	RawText  bool
}

func (c *Client) getJSON(ctx context.Context, path string) (json.RawMessage, error) {
	return c.doRaw(ctx, requestSpec{Method: http.MethodGet, Path: path})
}

func (c *Client) postJSON(ctx context.Context, path string, body any) (json.RawMessage, error) {
	return c.doRaw(ctx, requestSpec{Method: http.MethodPost, Path: path, Body: body})
}

func (c *Client) getText(ctx context.Context, path string) (string, error) {
	raw, err := c.doRaw(ctx, requestSpec{Method: http.MethodGet, Path: path, RawText: true})
	if err != nil {
		return "", err
	}
	return string(raw), nil
}

func (c *Client) doRaw(ctx context.Context, spec requestSpec) (json.RawMessage, error) {
	req, err := c.buildRequest(ctx, spec)
	if err != nil {
		return nil, err
	}
	resp, err := c.http.Do(req)
	if err != nil {
		return nil, fmt.Errorf("ARTEX %s %s 请求失败: %w", spec.Method, spec.Path, err)
	}
	defer resp.Body.Close()
	return c.readResponse(spec, resp)
}

func (c *Client) buildRequest(ctx context.Context, spec requestSpec) (*http.Request, error) {
	var bodyReader io.Reader
	if spec.Body != nil {
		encoded, err := json.Marshal(spec.Body)
		if err != nil {
			return nil, fmt.Errorf("编码 ARTEX 请求体失败: %w", err)
		}
		bodyReader = bytes.NewReader(encoded)
	}
	req, err := http.NewRequestWithContext(ctx, spec.Method, c.policy.BaseURL+spec.Path, bodyReader)
	if err != nil {
		return nil, err
	}
	if spec.Body != nil {
		req.Header.Set("Content-Type", "application/json")
	}
	if !spec.SkipAuth {
		tok, err := c.tokens.Resolve(ctx, AuthConfig{HTTP: c.http, BaseURL: c.policy.BaseURL, Creds: c.creds})
		if err != nil {
			return nil, err
		}
		req.Header.Set("Authorization", "Bearer "+tok)
	}
	return req, nil
}

func (c *Client) readResponse(spec requestSpec, resp *http.Response) (json.RawMessage, error) {
	raw, err := io.ReadAll(io.LimitReader(resp.Body, maxResponseBytes+1))
	if err != nil {
		return nil, fmt.Errorf("读取 ARTEX 响应失败: %w", err)
	}
	if len(raw) > maxResponseBytes {
		return nil, fmt.Errorf("ARTEX %s 响应超过 %d 字节上限", spec.Path, maxResponseBytes)
	}
	if resp.StatusCode == http.StatusUnauthorized {
		c.tokens.Invalidate(c.policy.BaseURL)
	}
	if resp.StatusCode < http.StatusOK || resp.StatusCode >= http.StatusMultipleChoices {
		return nil, formatHTTPError(spec.Method+" "+spec.Path, resp.StatusCode, raw)
	}
	if spec.RawText {
		return raw, nil
	}
	if !json.Valid(raw) {
		return nil, fmt.Errorf("ARTEX %s 返回了非 JSON 响应", spec.Path)
	}
	return raw, nil
}

func formatHTTPError(label string, status int, raw []byte) error {
	var apiErr struct {
		Error   string `json:"error"`
		Message string `json:"message"`
	}
	if json.Unmarshal(raw, &apiErr) == nil {
		if msg := strings.TrimSpace(apiErr.Error); msg != "" {
			return fmt.Errorf("ARTEX %s 返回 HTTP %d: %s", label, status, msg)
		}
		if msg := strings.TrimSpace(apiErr.Message); msg != "" {
			return fmt.Errorf("ARTEX %s 返回 HTTP %d: %s", label, status, msg)
		}
	}
	snippet := strings.TrimSpace(string(raw))
	if snippet == "" {
		return fmt.Errorf("ARTEX %s 返回 HTTP %d", label, status)
	}
	return fmt.Errorf("ARTEX %s 返回 HTTP %d: %s", label, status, snippet)
}
