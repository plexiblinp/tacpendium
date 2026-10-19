//go:build debug

package main

import "os"

// envNoBrowser は起動時のブラウザの自動起動(launchBrowser)を止める環境変数。
//
// ★★debug ビルドにだけ在る —— E2E が embed 配信のバイナリ(-tags=debug,embed_web)を
// 起こすときに、開発者の画面へブラウザの窓を開かせないための口である(M45-02)。
// 本番のバイナリからは止められない(browser_launch_release.go は常に false を返す)。
// ★形は updatecheck_endpoint_debug.go(M49-02)に倣った。
const envNoBrowser = "TACPENDIUM_NO_BROWSER"

// browserLaunchSuppressed は起動時のブラウザの自動起動を止めるかを返す。値が "1" のときだけ止める。
func browserLaunchSuppressed() bool { return os.Getenv(envNoBrowser) == "1" }
