package tools

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"os"

	"github.com/xsec-labs/xsec-plugin-artex/sidecar/internal/artexclient"
	"github.com/xsec-labs/xsec-plugin-artex/sidecar/internal/bindstore"
	"github.com/xsec-labs/xsec-plugin-artex/sidecar/internal/hostctx"
	"github.com/xsec-labs/xsec-plugin-artex/sidecar/internal/mcpsdk"
)

const (
	ServerName    = "xsec-artex-mcp"
	ServerVersion = "0.1.2"
)

type handlerFn func(ctx context.Context, call callContext, raw json.RawMessage) (any, error)

type toolDef struct {
	tool    *mcpsdk.Tool
	handler handlerFn
}

type callContext struct {
	resolved hostctx.ResolvedCall
	client   *artexclient.Client
}

// Server serves the 25 ARTEX MCP tools over stdio.
type Server struct {
	store    *bindstore.Store
	resolver *hostctx.Resolver
	secret   string
	tokens   *artexclient.TokenCache
	handlers map[string]handlerFn
	mcp      *mcpsdk.StdioServer
}

// Config groups dependencies for NewServer.
type Config struct {
	Store    *bindstore.Store
	Resolver *hostctx.Resolver
	// Secret is the ARTEX password or token; the auth mode setting of each call says which.
	Secret string
}

// NewServer registers all ARTEX MCP tools and returns the ready stdio server.
func NewServer(cfg Config) *Server {
	s := &Server{
		store:    cfg.Store,
		resolver: cfg.Resolver,
		secret:   cfg.Secret,
		tokens:   artexclient.NewTokenCache(),
		handlers: make(map[string]handlerFn),
	}
	s.mcp = mcpsdk.NewStdioServer(
		&mcpsdk.Implementation{Name: ServerName, Version: ServerVersion},
		&mcpsdk.ServerOptions{
			Capabilities: &mcpsdk.ServerCapabilities{Tools: &mcpsdk.ToolCapabilities{}},
		},
	)
	for _, def := range s.allDefs() {
		s.handlers[def.tool.Name] = def.handler
		s.mcp.AddTool(def.tool, s.handleCall)
	}
	return s
}

// Run serves MCP requests over transport until EOF or cancellation.
func (s *Server) Run(ctx context.Context, transport mcpsdk.Transport) error {
	return s.mcp.Run(ctx, transport)
}

func (s *Server) allDefs() []toolDef {
	defs := make([]toolDef, 0, 25)
	defs = append(defs, s.taskDefs()...)
	defs = append(defs, s.sessionDefs()...)
	defs = append(defs, s.explorationDefs()...)
	defs = append(defs, s.findingDefs()...)
	defs = append(defs, s.interceptTrafficDefs()...)
	return defs
}

func (s *Server) handleCall(ctx context.Context, req *mcpsdk.CallToolRequest) (*mcpsdk.CallToolResult, error) {
	name := req.Params.Name
	fn, ok := s.handlers[name]
	if !ok {
		return toolError("未知的 ARTEX MCP 工具: " + name), nil
	}
	resolved, err := s.resolver.Resolve(ctx, req.Params.Meta, name)
	if err != nil {
		fmt.Fprintf(os.Stderr, "artex_mcp.resolve_failed tool=%s err=%v\n", name, err)
		return toolError(err.Error()), nil
	}
	client, err := artexclient.New(artexclient.Options{
		Policy:     resolved.Policy,
		Creds:      artexclient.Credentials{Mode: resolved.AuthMode, Secret: s.secret},
		TokenCache: s.tokens,
	})
	if err != nil {
		return toolError(err.Error()), nil
	}
	out, err := fn(ctx, callContext{resolved: resolved, client: client}, req.Params.Arguments)
	if err != nil {
		fmt.Fprintf(os.Stderr, "artex_mcp.tool_failed tool=%s err=%v\n", name, err)
		return toolError(err.Error()), nil
	}
	return toolResult(out)
}

func decodeArgs(raw json.RawMessage, dst any) error {
	trimmed := bytes.TrimSpace(raw)
	if len(trimmed) == 0 {
		trimmed = []byte("{}")
	}
	dec := json.NewDecoder(bytes.NewReader(trimmed))
	dec.DisallowUnknownFields()
	if err := dec.Decode(dst); err != nil {
		return fmt.Errorf("参数格式无效: %w", err)
	}
	return nil
}

func toolResult(payload any) (*mcpsdk.CallToolResult, error) {
	encoded, err := json.Marshal(payload)
	if err != nil {
		return nil, fmt.Errorf("序列化工具结果失败: %w", err)
	}
	return &mcpsdk.CallToolResult{
		Content: []mcpsdk.Content{&mcpsdk.TextContent{Text: string(encoded)}},
	}, nil
}

func toolError(msg string) *mcpsdk.CallToolResult {
	return &mcpsdk.CallToolResult{
		IsError: true,
		Content: []mcpsdk.Content{&mcpsdk.TextContent{Text: msg}},
	}
}

func objSchema(props map[string]any, required ...string) map[string]any {
	if props == nil {
		props = map[string]any{}
	}
	out := map[string]any{
		"type":                 "object",
		"properties":           props,
		"additionalProperties": false,
	}
	if len(required) > 0 {
		out["required"] = required
	}
	return out
}

func strProp(desc string) map[string]any {
	return map[string]any{"type": "string", "description": desc}
}
func intProp(desc string) map[string]any {
	return map[string]any{"type": "integer", "description": desc}
}
func boolProp(desc string) map[string]any {
	return map[string]any{"type": "boolean", "description": desc}
}
func strArrProp(desc string) map[string]any {
	return map[string]any{"type": "array", "items": map[string]any{"type": "string"}, "description": desc}
}
func intArrProp(desc string) map[string]any {
	return map[string]any{"type": "array", "items": map[string]any{"type": "integer"}, "description": desc}
}
