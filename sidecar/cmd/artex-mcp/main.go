package main

import (
	"context"
	"errors"
	"fmt"
	"os"
	"os/signal"
	"strings"
	"syscall"

	"github.com/xsec-labs/xsec-plugin-artex/sidecar/internal/artexclient"
	"github.com/xsec-labs/xsec-plugin-artex/sidecar/internal/bindstore"
	"github.com/xsec-labs/xsec-plugin-artex/sidecar/internal/hostctx"
	"github.com/xsec-labs/xsec-plugin-artex/sidecar/internal/mcpsdk"
	"github.com/xsec-labs/xsec-plugin-artex/sidecar/internal/tools"
)

const pluginDataEnv = "PLUGIN_DATA"

func main() {
	if err := run(); err != nil {
		fmt.Fprintf(os.Stderr, "artex_mcp.fatal err=%v\n", err)
		os.Exit(1)
	}
}

func run() error {
	dataDir, err := requirePluginDataDir()
	if err != nil {
		return err
	}
	resolver, err := hostctx.NewFromEnv()
	if err != nil {
		return err
	}
	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer stop()

	store, err := bindstore.Open(ctx, dataDir)
	if err != nil {
		return err
	}
	defer store.Close()

	creds := artexclient.CredentialsFromEnv()
	fmt.Fprintf(os.Stderr, "artex_mcp.started mode=%s credentials_configured=%t\n", resolver.Mode(), creds.HasAny())
	srv := tools.NewServer(tools.Config{
		Store:    store,
		Resolver: resolver,
		Creds:    creds,
	})
	return srv.Run(ctx, &mcpsdk.StdioTransport{})
}

func requirePluginDataDir() (string, error) {
	value, ok := os.LookupEnv(pluginDataEnv)
	if !ok || strings.TrimSpace(value) == "" {
		return "", errors.New("PLUGIN_DATA is required for artex-mcp")
	}
	return strings.TrimSpace(value), nil
}
