package tools

import (
	"context"
	"errors"
	"testing"
)

// The first loads wait for each other, so a sequential implementation would never finish; order follows the ids.
func TestFetchEachRunsTogetherAndKeepsTheOrder(t *testing.T) {
	ids := []string{"a", "b", "c"}
	second := make(chan struct{})
	items, err := fetchEach(context.Background(), ids, func(_ context.Context, id string) (map[string]any, error) {
		switch id {
		case "a":
			<-second
		case "b":
			close(second)
		}
		return map[string]any{"id": id}, nil
	})
	if err != nil {
		t.Fatal(err)
	}
	for i, id := range ids {
		if items[i]["id"] != id {
			t.Errorf("item %d is %v, want %s", i, items[i]["id"], id)
		}
	}
	boom := errors.New("boom")
	if _, err := fetchEach(context.Background(), ids, func(context.Context, string) (map[string]any, error) { return nil, boom }); !errors.Is(err, boom) {
		t.Errorf("err = %v, want the load's error", err)
	}
}
