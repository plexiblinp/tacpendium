package datadir

import (
	"encoding/json"
	"errors"
	"fmt"
	"io/fs"
	"os"
	"path/filepath"
	"time"

	"github.com/plexiblinp/tacpendium/internal/infra/fsperm"
)

// appUpdateNoticeFileName は更新通知の「小さく表示する」(畳む)を残すファイル(M49-02)。
// データディレクトリ直下(= filepath.Dir(dbPath))に置く。
const appUpdateNoticeFileName = ".app-update-notice.json"

// AppUpdateNotice は「アプリの新しい版 x.y.z の知らせを小さく表示する(畳む)」という記録
// (M49-02・決定 #5。ゲーム更新の告知の「延期」= GameUpdateNotice と同じ型)。
//
// ★★知らせは消さない —— 畳むのは大きいバナーだけであり、灰色の小さな 1 行と設定画面の
// 版の横の知らせは残る(2026-10-03 開発者決定。当初の「この版は知らせない」＝その版の
// あいだ何も出さない、から改めた)。
//
// ★保存先がサーバ側のファイルである理由 —— ブラウザストレージは台帳の登録が要り
// (AGENTS.md §10.X)、DB はマイグレになる。★LAN では 1 人が畳むと全員に効く
// (決定 #5 で許容)。
type AppUpdateNotice struct {
	// CollapsedVersion は畳んだ版(先頭の v を外した形)。
	// ⇒ 最新の版がこれと一致する間だけ畳む。もっと新しい版が出たら自然に大きいバナーへ戻る。
	CollapsedVersion string    `json:"collapsedVersion"`
	At               time.Time `json:"at"`
}

func appUpdateNoticePath(dir string) string {
	return filepath.Join(dir, appUpdateNoticeFileName)
}

// WriteAppUpdateNotice は dir 直下へ畳んだ記録を保存する。
// ★書き方は .game-update-notice.json と同じ tmp → rename である。
func WriteAppUpdateNotice(dir string, n AppUpdateNotice) error {
	if err := fsperm.MkdirAll(dir); err != nil {
		return fmt.Errorf("datadir: mkdir %q: %w", dir, err)
	}
	data, err := json.MarshalIndent(n, "", "  ")
	if err != nil {
		return fmt.Errorf("datadir: encode app update notice: %w", err)
	}
	path := appUpdateNoticePath(dir)
	tmp := path + ".tmp"
	if err := os.WriteFile(tmp, data, fsperm.File); err != nil {
		return fmt.Errorf("datadir: write app update notice: %w", err)
	}
	if err := os.Rename(tmp, path); err != nil {
		_ = os.Remove(tmp)
		return fmt.Errorf("datadir: replace app update notice: %w", err)
	}
	return nil
}

// ReadAppUpdateNotice は dir 直下の記録を読む。無ければ ok=false。
//
// ★壊れた JSON でアプリを止めない —— 「畳んでいない」として扱う。
// ⇒ 大きいバナーが出るのは安全側である(ReadGameUpdateNotice と同じ向き)。
func ReadAppUpdateNotice(dir string) (AppUpdateNotice, bool, error) {
	data, err := os.ReadFile(appUpdateNoticePath(dir))
	if err != nil {
		if errors.Is(err, fs.ErrNotExist) {
			return AppUpdateNotice{}, false, nil
		}
		return AppUpdateNotice{}, false, fmt.Errorf("datadir: read app update notice: %w", err)
	}
	var n AppUpdateNotice
	if err := json.Unmarshal(data, &n); err != nil {
		return AppUpdateNotice{}, false, nil
	}
	if n.CollapsedVersion == "" {
		return AppUpdateNotice{}, false, nil
	}
	return n, true, nil
}

// CollapseAppUpdate は「この版の知らせを小さく表示する」を記録する。
//
// ★版はクライアントから受けない。呼び手(サーバ)が問い合わせで知った最新の版を渡す。
func CollapseAppUpdate(dir, version string, now time.Time) error {
	return WriteAppUpdateNotice(dir, AppUpdateNotice{CollapsedVersion: version, At: now})
}

// RemoveAppUpdateNotice は記録を消す。
//
// ★本番に「畳んだのを戻す」操作は無い(もっと新しい版が出れば自然に大きいバナーへ戻る)。
// ⇒ これはテストが共有状態を元へ戻すための口であり、呼び手は debug ビルドのハンドラだけ。
func RemoveAppUpdateNotice(dir string) error {
	if err := os.Remove(appUpdateNoticePath(dir)); err != nil && !errors.Is(err, fs.ErrNotExist) {
		return fmt.Errorf("datadir: remove app update notice: %w", err)
	}
	return nil
}
