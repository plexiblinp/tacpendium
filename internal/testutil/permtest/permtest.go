// Package permtest はファイルの権限を確かめるテストの補助である(M53-04)。
//
// ★権限のテストは Windows では飛ばす(権限は ACL で決まり、mode のビットは意味を持たない)。
// ★umask は process 全体の設定である。Prepare(umask を 022 に固定する)を使うテストは t.Parallel() にしないこと。
package permtest

import (
	"io/fs"
	"os"
	"runtime"
	"testing"
)

// テストの期待値。★fsperm の定数を期待値に使わないこと —— 定数を 0755 / 0644 へ戻されたとき、
// 期待値も一緒に動いてテストが緑のまま通る(M53-04 §4.5 の破壊確認で実際に起きた)。
const (
	WantDir  fs.FileMode = 0o700
	WantFile fs.FileMode = 0o600
)

// Prepare は Windows ならテストを飛ばし、それ以外では umask を 022 に固定する(終わったら戻す)。
//
// ★022 は多くの環境の既定であり、旧来の 0755 / 0644 がそのまま残る値である。
// ⇒ ここで 0700 / 0600 が出れば、umask に頼らず権限が決まっていることが示せる。
func Prepare(t *testing.T) {
	t.Helper()
	if runtime.GOOS == "windows" {
		t.Skip("permissions are decided by ACL on Windows")
	}
	setUmask022(t)
}

// AssertMode は path の権限が want であることを確かめる(シンボリックリンクは辿らない)。
func AssertMode(t *testing.T, path string, want fs.FileMode) {
	t.Helper()
	fi, err := os.Lstat(path)
	if err != nil {
		t.Fatalf("stat %q: %v", path, err)
	}
	if got := fi.Mode().Perm(); got != want {
		t.Errorf("mode of %q = %#o, want %#o", path, got, want)
	}
}
