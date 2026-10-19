//go:build debug

package main

import "testing"

// M45-02: debug ビルドでは環境変数でブラウザの自動起動を止められる(E2E の embed 配信のバイナリ)。
func TestBrowserLaunchSuppressed_DebugBuildReadsEnv(t *testing.T) {
	t.Setenv(envNoBrowser, "1")
	if !browserLaunchSuppressed() {
		t.Fatal("browserLaunchSuppressed() = false, want true (TACPENDIUM_NO_BROWSER=1)")
	}
	t.Setenv(envNoBrowser, "")
	if browserLaunchSuppressed() {
		t.Fatal("browserLaunchSuppressed() = true, want false (未設定)")
	}
}
