package artexclient

import (
	"context"
	"net/http"
	"testing"
)

func TestResolveAcceptsJWTInAdminPasswordSlot(t *testing.T) {
	t.Parallel()
	const sampleJWT = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJBUlRFWCIsImV4cCI6NDEwMjQ0NDgwMH0.sig"
	tc := NewTokenCache()
	tok, err := tc.Resolve(context.Background(), AuthConfig{
		HTTP:    &http.Client{},
		BaseURL: "http://127.0.0.1:8787",
		Creds:   Credentials{AdminPassword: sampleJWT},
	})
	if err != nil {
		t.Fatalf("unexpected error for JWT in AdminPassword slot: %v", err)
	}
	if tok != sampleJWT {
		t.Fatalf("got token %q, want %q", tok, sampleJWT)
	}
}

func TestIsLikelyJWTRejectsPlainPasswords(t *testing.T) {
	t.Parallel()
	for _, pw := range []string{"admin123", "my.pass.word", "a.b", ""} {
		if isLikelyJWT(pw) {
			t.Fatalf("plain password %q misclassified as JWT", pw)
		}
	}
}
