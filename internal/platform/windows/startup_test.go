package windows

import (
	"slices"
	"testing"
	"testing/synctest"
	"time"
)

func TestFirstShowRequiresBothReadinessSignals(t *testing.T) {
	for _, first := range []string{"renderer", "native"} {
		t.Run(first, func(t *testing.T) {
			synctest.Test(t, func(t *testing.T) {
				shows := 0
				var recovery []bool
				gate := NewStartup(func() { shows++ }, func(open bool) { recovery = append(recovery, open) })
				gate.Start()
				a, b := gate.RendererReady, gate.Prepared
				if first == "native" {
					a, b = b, a
				}
				a()
				a()
				time.Sleep(14 * time.Second)
				if shows != 0 || len(recovery) != 0 || gate.Retry() {
					t.Fatal("premature show or retry")
				}
				time.Sleep(2 * time.Second)
				synctest.Wait()
				if shows != 0 || !slices.Equal(recovery, []bool{true}) {
					t.Fatal("timeout must show only protected recovery", shows, recovery)
				}
				if !gate.Reopen() {
					t.Fatal("tray could not reopen recovery")
				}
				b()
				a()
				b()
				time.Sleep(time.Minute)
				if shows != 1 || !slices.Equal(recovery, []bool{true, true, false}) || gate.Reopen() || gate.Retry() {
					t.Fatal("late completion or reload", shows, recovery)
				}
			})
		})
	}
}

func TestRetryNeedsFreshNativeAndRendererSignals(t *testing.T) {
	synctest.Test(t, func(t *testing.T) {
		shows := 0
		var recovery []bool
		gate := NewStartup(func() { shows++ }, func(open bool) { recovery = append(recovery, open) })
		gate.Start()
		gate.Prepared()
		time.Sleep(time.Minute)
		synctest.Wait()
		if !gate.Retry() || gate.Retry() {
			t.Fatal("only one navigation per retry")
		}
		gate.RendererReady()
		time.Sleep(time.Minute)
		synctest.Wait()
		if shows != 0 || !slices.Equal(recovery, []bool{true, false, true}) {
			t.Fatal("reused preparation or lost retry timeout", shows, recovery)
		}
		if !gate.Retry() {
			t.Fatal("second retry was rejected")
		}
		gate.Prepared()
		if shows != 0 {
			t.Fatal("reused old renderer")
		}
		gate.RendererReady()
		time.Sleep(time.Minute)
		if shows != 1 || !slices.Equal(recovery, []bool{true, false, true, false}) {
			t.Fatal("stale timeout", shows, recovery)
		}
	})
}

func TestStartupShutdownAndConcurrentHandshake(t *testing.T) {
	synctest.Test(t, func(t *testing.T) {
		shows := 0
		noRecovery := func(bool) { t.Error("unexpected timeout") }
		gate := NewStartup(func() { shows++ }, noRecovery)
		gate.Start()
		gate.Stop()
		gate.Prepared()
		gate.RendererReady()
		time.Sleep(time.Minute)
		if shows != 0 || gate.Retry() {
			t.Fatal("failed protection or shutdown allowed a show")
		}
		normal := NewStartup(func() { shows++ }, noRecovery)
		go normal.Start()
		for range 20 {
			go normal.Prepared()
			go normal.RendererReady()
		}
		synctest.Wait()
		time.Sleep(time.Minute)
		synctest.Wait()
		if shows != 1 {
			t.Fatalf("show count: %d", shows)
		}
	})
}
