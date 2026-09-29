package db

import (
	"context"
	"database/sql"
	"fmt"
	"sync"
)

// ChangeWatcher は「DB の中身が前回から変わったか」を安く知るための専用の接続である
// (M42-06 / CHANGE-250。手動バックアップの連打で同じ内容の世代が並ばないようにする)。
//
// ★SQLite の PRAGMA data_version は、同じ接続の 2 回の呼び出しの間に「他の接続」が
// commit すると値が変わる(接続ごとの値であり、DB に保存される値ではない)。
// ⇒ 書き込みに使われないよう、プールから 1 本を借りたまま保持し、PRAGMA だけを流す。
// ★アプリの書き込みはすべてプールの別の接続から来るため、どの経路の commit でも値が変わる。
//
// ★ファイルの更新日時を使わない理由——WAL モードでは commit は -wal へ入り、本体の更新日時は
// checkpoint でしか動かない。
//
// ★値は checkpoint(TRUNCATE)でも変わる(実測。change_watcher_test.go)。⇒「変わった」と誤るのは
// 取る側(安全側)であり、変更を取りこぼす側には誤らない。
//
// ★プロセスを跨いだ比較はできない(再起動で接続が変わり、値の意味が失われる)。
type ChangeWatcher struct {
	mu   sync.Mutex
	conn *sql.Conn
}

// NewChangeWatcher は db から 1 本の接続を借りて保持する ChangeWatcher を返す。
// ★使い終わったら Close すること(借りた接続を返さないと db.Close がその接続を閉じられない)。
func NewChangeWatcher(ctx context.Context, db *sql.DB) (*ChangeWatcher, error) {
	conn, err := db.Conn(ctx)
	if err != nil {
		return nil, fmt.Errorf("change watcher: acquire conn: %w", err)
	}
	w := &ChangeWatcher{conn: conn}
	// ★基準値を 1 度読んでおく(読めない接続なら起動時に分かるように)。
	if _, err := w.Token(ctx); err != nil {
		_ = conn.Close()
		return nil, err
	}
	return w, nil
}

// Token は今の PRAGMA data_version を返す。★前回と同じ値なら、その間に他の接続の commit は無い。
func (w *ChangeWatcher) Token(ctx context.Context) (int64, error) {
	w.mu.Lock()
	defer w.mu.Unlock()
	var v int64
	if err := w.conn.QueryRowContext(ctx, "PRAGMA data_version").Scan(&v); err != nil {
		return 0, fmt.Errorf("change watcher: data_version: %w", err)
	}
	return v, nil
}

// Close は借りた接続をプールへ返す。
func (w *ChangeWatcher) Close() error {
	w.mu.Lock()
	defer w.mu.Unlock()
	if err := w.conn.Close(); err != nil {
		return fmt.Errorf("change watcher: close: %w", err)
	}
	return nil
}
