package tools

import (
	"context"

	"golang.org/x/sync/errgroup"
)

// maxParallelFetches bounds the requests one tool call sends to ARTEX at the same time.
const maxParallelFetches = 8

// fetchEach loads one item per finding, in the order of ids, and stops at the first error. Desktop gives a tool call
// 20 seconds, which dozens of findings fetched one after another exceed against a server that is not on this machine.
func fetchEach(ctx context.Context, ids []string, load func(context.Context, string) (map[string]any, error)) ([]map[string]any, error) {
	items := make([]map[string]any, len(ids))
	g, ctx := errgroup.WithContext(ctx)
	g.SetLimit(maxParallelFetches)
	for i, id := range ids {
		g.Go(func() (err error) {
			items[i], err = load(ctx, id)
			return err
		})
	}
	return items, g.Wait()
}
