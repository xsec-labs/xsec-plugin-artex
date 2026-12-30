package guard

import (
	"strings"
	"testing"
)

func TestNormalizeDefaultsToLoopback(t *testing.T) {
	p, err := Normalize(Policy{})
	if err != nil {
		t.Fatalf("Normalize default failed: %v", err)
	}
	if p.BaseURL != DefaultBaseURL {
		t.Fatalf("BaseURL = %q, want %q", p.BaseURL, DefaultBaseURL)
	}
	if p.TimeoutSeconds != DefaultTimeoutSeconds {
		t.Fatalf("TimeoutSeconds = %d, want %d", p.TimeoutSeconds, DefaultTimeoutSeconds)
	}
}

func TestNormalizeBlocksRemoteByDefault(t *testing.T) {
	for _, raw := range []string{"http://192.168.31.243:8787", "https://artex.prod.example.com"} {
		_, err := Normalize(Policy{BaseURL: raw, AllowRemote: false})
		if err == nil || !strings.Contains(err.Error(), "远端连接开关未开启") {
			t.Fatalf("Normalize(%q) = %v, want loopback guard error", raw, err)
		}
	}
}

func TestNormalizeAllowsLoopbackAndExplicitRemote(t *testing.T) {
	for _, raw := range []string{"http://127.0.0.1:8787/", "http://localhost:8787", "http://[::1]:8787"} {
		p, err := Normalize(Policy{BaseURL: raw, AllowRemote: false})
		if err != nil {
			t.Fatalf("Normalize loopback %q failed: %v", raw, err)
		}
		if strings.HasSuffix(p.BaseURL, "/") {
			t.Fatalf("trailing slash not trimmed: %q", p.BaseURL)
		}
	}
	p, err := Normalize(Policy{BaseURL: "https://artex.internal.local:8443/", AllowRemote: true, TimeoutSeconds: 45})
	if err != nil {
		t.Fatalf("Normalize explicit remote failed: %v", err)
	}
	if p.BaseURL != "https://artex.internal.local:8443" || p.TimeoutSeconds != 45 {
		t.Fatalf("unexpected policy: %+v", p)
	}
}

func TestNormalizeRejectsInvalidInputs(t *testing.T) {
	bad := []Policy{
		{BaseURL: "ftp://127.0.0.1:8787"},
		{BaseURL: "http://user:pass@127.0.0.1:8787"},
		{BaseURL: "http://127.0.0.1:8787?foo=1"},
		{BaseURL: "http://127.0.0.1:8787", TimeoutSeconds: 1},
		{BaseURL: "http://127.0.0.1:8787", TimeoutSeconds: 999},
	}
	for _, tc := range bad {
		if _, err := Normalize(tc); err == nil {
			t.Fatalf("Normalize(%+v) unexpectedly succeeded", tc)
		}
	}
}
