package artexclient

import (
	"bytes"
	"context"
	"encoding/base64"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"os"
	"strings"
	"sync"
	"time"
)

const (
	EnvAdminPassword = "XSEC_ARTEX_ADMIN_PASSWORD"
	EnvBearerToken   = "XSEC_ARTEX_BEARER_TOKEN"
	artexUsername    = "ARTEX"
	tokenExpirySkew  = 5 * time.Minute
)

// Credentials holds the injected ARTEX secrets from XSec Secret Vault.
type Credentials struct {
	AdminPassword string
	BearerToken   string
}

// CredentialsFromEnv reads injected ARTEX credentials from process environment.
func CredentialsFromEnv() Credentials {
	return Credentials{
		AdminPassword: strings.TrimSpace(os.Getenv(EnvAdminPassword)),
		BearerToken:   strings.TrimSpace(os.Getenv(EnvBearerToken)),
	}
}

// HasAny reports whether either Bearer token or admin password is configured.
func (c Credentials) HasAny() bool {
	return c.BearerToken != "" || c.AdminPassword != ""
}

// TokenCache caches an in-memory JWT obtained from POST /api/auth/login per base URL.
type TokenCache struct {
	mu      sync.Mutex
	entries map[string]cachedToken
}

type cachedToken struct {
	token     string
	expiresAt time.Time
}

// NewTokenCache returns an empty in-memory JWT cache.
func NewTokenCache() *TokenCache {
	return &TokenCache{entries: make(map[string]cachedToken)}
}

// Resolve returns a valid Bearer JWT for baseURL, logging in once if needed.
// Authentication failures propagate immediately (fail-fast).
func (tc *TokenCache) Resolve(ctx context.Context, cfg AuthConfig) (string, error) {
	if cfg.Creds.BearerToken != "" {
		return cfg.Creds.BearerToken, nil
	}
	if cfg.Creds.AdminPassword == "" {
		return "", errors.New("未配置 ARTEX 凭据：请在「设置 → 插件 → ARTEX 协同」配置管理员密码或 Bearer Token")
	}
	if isLikelyJWT(cfg.Creds.AdminPassword) {
		return cfg.Creds.AdminPassword, nil
	}
	if tok, ok := tc.getValid(cfg.BaseURL); ok {
		return tok, nil
	}
	tok, exp, err := loginJWT(ctx, cfg)
	if err != nil {
		return "", err
	}
	tc.put(cfg.BaseURL, tok, exp)
	return tok, nil
}

// AuthConfig bundles HTTP client, target base URL, and credentials for JWT resolution.
type AuthConfig struct {
	HTTP    *http.Client
	BaseURL string
	Creds   Credentials
}

// Invalidate drops a cached token for baseURL after an explicit 401 response.
func (tc *TokenCache) Invalidate(baseURL string) {
	tc.mu.Lock()
	defer tc.mu.Unlock()
	delete(tc.entries, baseURL)
}

func (tc *TokenCache) getValid(baseURL string) (string, bool) {
	tc.mu.Lock()
	defer tc.mu.Unlock()
	item, ok := tc.entries[baseURL]
	if !ok || item.token == "" {
		return "", false
	}
	if !item.expiresAt.IsZero() && time.Now().Add(tokenExpirySkew).After(item.expiresAt) {
		delete(tc.entries, baseURL)
		return "", false
	}
	return item.token, true
}

func (tc *TokenCache) put(baseURL, token string, expiresAt time.Time) {
	tc.mu.Lock()
	defer tc.mu.Unlock()
	tc.entries[baseURL] = cachedToken{token: token, expiresAt: expiresAt}
}

func loginJWT(ctx context.Context, cfg AuthConfig) (string, time.Time, error) {
	body, err := json.Marshal(map[string]string{"username": artexUsername, "password": cfg.Creds.AdminPassword})
	if err != nil {
		return "", time.Time{}, err
	}
	req, err := http.NewRequestWithContext(ctx, http.MethodPost, cfg.BaseURL+"/api/auth/login", bytes.NewReader(body))
	if err != nil {
		return "", time.Time{}, err
	}
	req.Header.Set("Content-Type", "application/json")
	resp, err := cfg.HTTP.Do(req)
	if err != nil {
		return "", time.Time{}, fmt.Errorf("ARTEX 登录请求失败: %w", err)
	}
	defer resp.Body.Close()
	raw, err := io.ReadAll(io.LimitReader(resp.Body, maxErrorBodyBytes))
	if err != nil {
		return "", time.Time{}, fmt.Errorf("读取 ARTEX 登录响应失败: %w", err)
	}
	if resp.StatusCode != http.StatusOK {
		return "", time.Time{}, formatHTTPError("POST /api/auth/login", resp.StatusCode, raw)
	}
	var out struct {
		Token string `json:"token"`
	}
	if err := json.Unmarshal(raw, &out); err != nil || strings.TrimSpace(out.Token) == "" {
		return "", time.Time{}, errors.New("ARTEX 登录响应缺少有效 token")
	}
	return out.Token, parseJWTExpiry(out.Token), nil
}

func isLikelyJWT(value string) bool {
	parts := strings.Split(value, ".")
	if len(parts) != 3 || parts[0] == "" || parts[1] == "" || parts[2] == "" {
		return false
	}
	headerRaw, err := base64.RawURLEncoding.DecodeString(parts[0])
	if err != nil {
		return false
	}
	var hdr map[string]any
	if err := json.Unmarshal(headerRaw, &hdr); err != nil {
		return false
	}
	alg, ok := hdr["alg"].(string)
	return ok && alg != ""
}

func parseJWTExpiry(token string) time.Time {
	parts := strings.Split(token, ".")
	if len(parts) != 3 {
		return time.Time{}
	}
	payload, err := base64.RawURLEncoding.DecodeString(parts[1])
	if err != nil {
		return time.Time{}
	}
	var claims struct {
		Exp int64 `json:"exp"`
	}
	if err := json.Unmarshal(payload, &claims); err != nil || claims.Exp <= 0 {
		return time.Time{}
	}
	return time.Unix(claims.Exp, 0)
}
