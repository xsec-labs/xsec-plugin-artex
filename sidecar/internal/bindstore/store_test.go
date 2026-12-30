package bindstore

import (
	"context"
	"testing"
)

func TestStoreLifecycle(t *testing.T) {
	ctx := context.Background()
	st, err := Open(ctx, t.TempDir())
	if err != nil {
		t.Fatalf("Open failed: %v", err)
	}
	defer st.Close()

	saved, err := st.Upsert(ctx, Binding{
		ProjectID: "prj-1", ArtexTaskID: "12", TaskName: "Portal Audit",
		Goal: "Check IDOR", BaseURL: "http://127.0.0.1:8787",
	})
	if err != nil || saved.BoundAt == "" {
		t.Fatalf("Upsert failed: saved=%+v err=%v", saved, err)
	}
	if _, err := st.Upsert(ctx, Binding{
		ProjectID: "prj-2", ArtexTaskID: "99", TaskName: "Other",
	}); err != nil {
		t.Fatalf("Upsert prj-2 failed: %v", err)
	}

	items, err := st.ListByProject(ctx, "prj-1")
	if err != nil || len(items) != 1 || items[0].ArtexTaskID != "12" {
		t.Fatalf("ListByProject(prj-1) = %+v, err=%v", items, err)
	}

	removed, err := st.Delete(ctx, "prj-1", "12")
	if err != nil || !removed {
		t.Fatalf("Delete = (%v, %v), want (true, nil)", removed, err)
	}
	items, err = st.ListByProject(ctx, "prj-1")
	if err != nil || len(items) != 0 {
		t.Fatalf("after delete ListByProject = %+v, err=%v", items, err)
	}
}
