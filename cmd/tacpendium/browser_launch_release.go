//go:build !debug

package main

// browserLaunchSuppressed は起動時のブラウザの自動起動を止めるかを返す。
//
// ★本番のビルドでは常に false = 必ず開く(NFR303/304「exe 起動だけで使える」)。
// 止める口は debug ビルドにだけ在る(browser_launch_debug.go。M45-02)。
func browserLaunchSuppressed() bool { return false }
