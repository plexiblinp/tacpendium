//go:build !debug

package main

import "testing"

// M49-02: 本番のビルドでは、環境変数があっても更新通知の問い合わせ先を差し替えられない
// (差し替えの口は debug ビルドだけ = E2E が偽の GitHub へ向けるため)。
func TestUpdateCheckEndpoint_ReleaseBuildIgnoresEnv(t *testing.T) {
	t.Setenv("TACPENDIUM_UPDATE_CHECK_URL", "http://127.0.0.1:1/evil")
	if got := updateCheckEndpoint(); got != "" {
		t.Fatalf("updateCheckEndpoint() = %q, want 空(既定の公開リポ)", got)
	}
}
