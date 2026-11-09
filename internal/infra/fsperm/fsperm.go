// Package fsperm は、アプリが作るディレクトリ・ファイルの権限を 1 か所に集める(M53-04)。
//
// ★★なぜ 0700 / 0600 なのか————————————————————————————————————————
// データの置き場には利用者の DB・スナップショット・告知・ログがある。旧来の 0755 / 0644 では、
// 共有の PC(macOS・Linux)でほかのローカル利用者が DB を読めた(followup security-datadir-permissions)。
// ★Windows では効かない(ACL で決まる)。Tighten は Windows で何もしない。
//
// ★★umask の扱い————————————————————————————————————————————————
// umask はビットを落とすだけで足さない。⇒ os.MkdirAll(dir, Dir) / os.WriteFile(path, b, File) は
// umask 022 でも弱まらないため、作った後の Chmod は要らない。
// 弱まるのは SQLite が自分で作る DB 本体だけである(既定の 0644 で open する＝SQLITE_DEFAULT_FILE_PERMISSIONS)。
// ⇒ DB を作る・書き出す箇所は、作った直後に TightenSQLite を呼ぶ。-wal / -shm は SQLite が
// 本体の mode を写して作るため、本体を 0600 にすれば以後は 0600 で作られる。
package fsperm

import (
	"errors"
	"fmt"
	"io/fs"
	"os"
	"runtime"
)

const (
	// Dir はアプリが作るディレクトリの権限(本人だけ)。
	Dir fs.FileMode = 0o700
	// File はアプリが作るファイルの権限(本人だけ)。
	File fs.FileMode = 0o600
)

// sqliteSuffixes は SQLite の DB 本体と、本体に付いて作られるファイルの接尾辞。
var sqliteSuffixes = []string{"", "-wal", "-shm"}

// chmod は権限の変更。★テストで失敗を注入するために変数にしてある。
var chmod = os.Chmod

// goos は実行中の OS 名。★テストで Windows の振る舞いを確かめるために変数にしてある。
var goos = runtime.GOOS

// MkdirAll は dir を Dir の権限で作る(在る部分の権限は変えない)。
func MkdirAll(dir string) error {
	return os.MkdirAll(dir, Dir)
}

// Tighten は path の権限から mode に無いビットを落とす(在る権限を足すことはしない)。
// 権限を変えたら changed=true を返す。
//
// ★無いパス・シンボリックリンク(辿らない)・既に mode 以下のものは何もしない。
// ★Windows では何もしない(os.Chmod は読み取り専用の属性しか動かさず、権限は ACL で決まる)。
// ★失敗はエラーで返すだけである。呼び手は警告を出して続け、起動を止めないこと(M53-04 §4.3)。
func Tighten(path string, mode fs.FileMode) (changed bool, err error) {
	if goos == "windows" {
		return false, nil
	}
	fi, err := os.Lstat(path)
	if errors.Is(err, fs.ErrNotExist) {
		return false, nil
	}
	if err != nil {
		return false, fmt.Errorf("fsperm: stat %q: %w", path, err)
	}
	if fi.Mode()&fs.ModeSymlink != 0 {
		return false, nil
	}
	cur := fi.Mode().Perm()
	want := cur & mode
	if want == cur {
		return false, nil
	}
	if err := chmod(path, want); err != nil {
		return false, fmt.Errorf("fsperm: chmod %q: %w", path, err)
	}
	return true, nil
}

// TightenSQLite は dbPath の DB 本体・-wal・-shm のうち在るものを File の権限へ寄せる。
// 失敗した分はまとめて返す(在るものはすべて試す)。
func TightenSQLite(dbPath string) error {
	var errs []error
	for _, suffix := range sqliteSuffixes {
		if _, err := Tighten(dbPath+suffix, File); err != nil {
			errs = append(errs, err)
		}
	}
	return errors.Join(errs...)
}
