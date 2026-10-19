//go:build debug

package main

import "os"

// envUpdateCheckURL は更新通知(M49-02)の問い合わせ先を差し替える環境変数。
//
// ★★debug ビルドにだけ在る —— E2E が偽の GitHub(web/e2e/support/fake-github.mjs)へ
// 向けるための口であり、本番のバイナリからは問い合わせ先を変えられない
// (updatecheck_endpoint_release.go は常に空を返す)。
const envUpdateCheckURL = "TACPENDIUM_UPDATE_CHECK_URL"

// updateCheckEndpoint は問い合わせ先の差し替えを返す。空なら既定(公開リポの releases/latest)。
func updateCheckEndpoint() string { return os.Getenv(envUpdateCheckURL) }
