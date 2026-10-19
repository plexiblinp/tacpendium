//go:build !debug

package main

// updateCheckEndpoint は問い合わせ先の差し替えを返す。
//
// ★本番のビルドでは常に空 = 既定(公開リポ plexiblinp/tacpendium の releases/latest)。
// 差し替えの口は debug ビルドにだけ在る(updatecheck_endpoint_debug.go)。
func updateCheckEndpoint() string { return "" }
