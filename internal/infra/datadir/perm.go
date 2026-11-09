package datadir

import (
	"os"
	"path/filepath"
	"strings"

	"github.com/plexiblinp/tacpendium/internal/infra/fsperm"
)

// tighten は権限の寄せ。★テストで失敗(他人の所有 ・読み取り専用の置き場)を注入するために変数にしてある。
var tighten = fsperm.Tighten

// TightenExisting は、既にあるデータディレクトリ dir と、その直下の告知ファイルを本人だけの権限へ
// 寄せ、寄せられなかった分のエラーを返す(M53-04 §9.4-1 (b)。起動時に 1 回呼ぶ)。
//
// ★ownsDir が false のとき dir そのものは寄せない —— 利用者が database.path で指した任意のフォルダ
// (例: 書類のフォルダ)でありうるため。中の告知ファイルはアプリのものなので寄せる。
// ★寄せるのは名前の決まったアプリのファイルだけである。利用者が置いたファイルは触らない。
// ★DB ・-wal ・-shm は db.Open が、snapshots/ は snapshot.TightenExisting が寄せる(ここでは見ない)。
// ★中身 ・名前は変えない(消さない ・移さない ・作り直さない)。無いものは何もしない。
// ★呼び手は返ったエラーを警告に出して続けること(起動を止めない。M53-04 §4.3)。
func TightenExisting(dir string, ownsDir bool) []error {
	var errs []error
	if ownsDir {
		if _, err := tighten(dir, fsperm.Dir); err != nil {
			errs = append(errs, err)
		}
	}
	for _, name := range []string{noticeFileName, gameUpdateNoticeFileName, appUpdateNoticeFileName} {
		if _, err := tighten(filepath.Join(dir, name), fsperm.File); err != nil {
			errs = append(errs, err)
		}
	}
	return errs
}

// TightenLegacy は、移行前の既定データディレクトリ oldDir と、RetireOld が退避した
// <oldDir>.migrated-* を fsperm.Dir へ寄せ、寄せられなかった分のエラーを返す(M53-04 レビュー 高-3)。
//
// ★どちらも利用者の DB の完全な複製を持ちうる(退避は消さない＝D-196。新旧が両方在るときの旧は使われていない)。
// ★ディレクトリそのものだけを寄せ、中身には触らない —— ディレクトリが 0700 なら、中のファイルは
// ほかの利用者から開けない。★無いものは何もしない。シンボリックリンク ・通常ファイルは飛ばす。
func TightenLegacy(oldDir string) []error {
	var errs []error
	if _, err := tighten(oldDir, fsperm.Dir); err != nil {
		errs = append(errs, err)
	}
	parent, base := filepath.Split(filepath.Clean(oldDir))
	entries, err := os.ReadDir(filepath.Clean(parent))
	if err != nil {
		return errs // 親が読めない・無いなら退避先も無い
	}
	prefix := base + ".migrated-"
	for _, e := range entries {
		if e.IsDir() && strings.HasPrefix(e.Name(), prefix) {
			if _, err := tighten(filepath.Join(parent, e.Name()), fsperm.Dir); err != nil {
				errs = append(errs, err)
			}
		}
	}
	return errs
}
