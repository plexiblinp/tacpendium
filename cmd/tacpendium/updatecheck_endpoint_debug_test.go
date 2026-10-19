//go:build debug

package main

import "testing"

// M49-02: debug ビルドでは環境変数で問い合わせ先を差し替えられる(E2E の偽の GitHub)。
func TestUpdateCheckEndpoint_DebugBuildReadsEnv(t *testing.T) {
	t.Setenv(envUpdateCheckURL, "http://127.0.0.1:48390/repos/plexiblinp/tacpendium/releases/latest")
	if got := updateCheckEndpoint(); got != "http://127.0.0.1:48390/repos/plexiblinp/tacpendium/releases/latest" {
		t.Fatalf("updateCheckEndpoint() = %q", got)
	}
}
