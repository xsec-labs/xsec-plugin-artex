package tools

import (
	"encoding/json"
	"os"
	"slices"
	"testing"

	"github.com/xsec-labs/xsec-plugin-artex/sidecar/internal/artexclient"
)

// plugin.json names the sidecar's tools, credential variable and version by hand. A name that differs is refused by
// Desktop only when someone calls it.
func TestManifestMatchesTheSidecar(t *testing.T) {
	raw, err := os.ReadFile("../../../plugin.json")
	if err != nil {
		t.Fatal(err)
	}
	type binding struct {
		MCPTool string `json:"mcpTool"`
	}
	var manifest struct {
		Version    string `json:"version"`
		Extensions map[string]struct {
			CredentialSlots map[string]struct {
				Inject struct {
					Name string `json:"name"`
				} `json:"inject"`
			} `json:"credentialSlots"`
			FrontendAPI struct {
				Methods map[string]binding `json:"methods"`
			} `json:"frontendApi"`
			Contributes struct {
				AgentTools map[string]binding `json:"agentTools"`
			} `json:"contributes"`
		} `json:"extensions"`
	}
	if err := json.Unmarshal(raw, &manifest); err != nil {
		t.Fatal(err)
	}
	if manifest.Version != ServerVersion {
		t.Errorf("plugin.json is version %s, the sidecar reports %s", manifest.Version, ServerVersion)
	}
	desktop := manifest.Extensions["com.xsec.desktop"]
	for id, slot := range desktop.CredentialSlots {
		if slot.Inject.Name != artexclient.EnvAdminPassword {
			t.Errorf("slot %s is injected as %s, which the sidecar does not read", id, slot.Inject.Name)
		}
	}
	served := toolNames(NewServer(Config{}).allDefs())
	if declared := boundTools(desktop.Contributes.AgentTools, func(b binding) string { return b.MCPTool }); !slices.Equal(declared, served) {
		t.Errorf("agentTools declare %v, the sidecar serves %v", declared, served)
	}
	for method, b := range desktop.FrontendAPI.Methods {
		if b.MCPTool != "" && !slices.Contains(served, b.MCPTool) {
			t.Errorf("frontend method %s calls %s, which the sidecar does not serve", method, b.MCPTool)
		}
	}
}

func toolNames(defs []toolDef) []string {
	var names []string
	for _, def := range defs {
		names = append(names, def.tool.Name)
	}
	slices.Sort(names)
	return names
}

func boundTools[T any](bindings map[string]T, name func(T) string) []string {
	var names []string
	for _, b := range bindings {
		names = append(names, name(b))
	}
	slices.Sort(names)
	return names
}
