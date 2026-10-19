//go:build !debug

package main

import "testing"

// M45-02: 本番のビルドでは、環境変数があってもブラウザの自動起動を止められない
// (止める口は debug ビルドだけ = E2E の embed 配信のバイナリのため)。
func TestBrowserLaunchSuppressed_ReleaseBuildIgnoresEnv(t *testing.T) {
	t.Setenv("TACPENDIUM_NO_BROWSER", "1")
	if browserLaunchSuppressed() {
		t.Fatal("browserLaunchSuppressed() = true, want false(本番は必ず開く)")
	}
}
