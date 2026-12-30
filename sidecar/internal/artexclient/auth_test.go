package artexclient

import (
	"context"
	"net/http"
	"net/http/httptest"
	"testing"
)

// The same secret is a password to log in with or a token to send as it is, depending on the mode only.
func TestResolveFollowsTheAuthMode(t *testing.T) {
	logins := 0
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, _ *http.Request) {
		logins++
		_, _ = w.Write([]byte(`{"token":"issued"}`))
	}))
	defer srv.Close()
	for _, tc := range []struct {
		setting, want string
		logins        int
	}{{"", "issued", 1}, {"password", "issued", 1}, {"bearer", "secret", 0}} {
		logins = 0
		mode, err := ParseAuthMode(tc.setting)
		if err != nil {
			t.Fatal(err)
		}
		got, err := NewTokenCache().Resolve(context.Background(), AuthConfig{
			HTTP: srv.Client(), BaseURL: srv.URL, Creds: Credentials{Mode: mode, Secret: "secret"},
		})
		if err != nil || got != tc.want || logins != tc.logins {
			t.Errorf("mode %q: token %q after %d logins, err %v; want %q after %d", tc.setting, got, logins, err, tc.want, tc.logins)
		}
	}
	if _, err := ParseAuthMode("jwt"); err == nil {
		t.Error("an unknown auth mode was accepted")
	}
}
