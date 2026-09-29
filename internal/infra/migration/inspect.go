package migration

import (
	"context"
	"database/sql"
	"embed"
	"errors"
	"fmt"
	"io/fs"
	"os"

	sqlitemig "github.com/golang-migrate/migrate/v4/database/sqlite"
	"github.com/golang-migrate/migrate/v4/source"
	"github.com/golang-migrate/migrate/v4/source/iofs"
)

// StateKind は起動時に DB のスキーマ版を見て下す判定である(M42-02 §4.1 / CHANGE-238 §2a)。
type StateKind int

const (
	// StateFresh は DB がまだ無い(版が無い)。スナップショットを取らずにマイグレする。
	StateFresh StateKind = iota
	// StateUpToDate は DB の版が同梱の最大版と等しく、dirty でない。何もしない。
	StateUpToDate
	// StatePending は未適用のマイグレがある。スナップショットを取ってからマイグレする。
	StatePending
	// StateNewer は DB の版が同梱の最大版より大きい(新しい版の実行ファイルで使われた)。
	// マイグレしない。
	StateNewer
	// StateDirty は前回のマイグレが途中で失敗していた。マイグレしない。
	StateDirty
	// StateUnversioned は版の記録(schema_migrations の行)が無いのに利用者の表が在る(M42-03 §3.3-8)。
	// ★マイグレしない —— 000001 の CREATE TABLE が既存の表と衝突して必ず失敗し、
	// M42-02 の「その場で戻す」と合わさって起動のたびに同じ失敗を繰り返していた(D-986)。
	StateUnversioned
)

// String はログ用の名前を返す。
func (k StateKind) String() string {
	switch k {
	case StateFresh:
		return "fresh"
	case StateUpToDate:
		return "up_to_date"
	case StatePending:
		return "pending"
	case StateNewer:
		return "newer"
	case StateDirty:
		return "dirty"
	case StateUnversioned:
		return "unversioned"
	default:
		return fmt.Sprintf("unknown(%d)", int(k))
	}
}

// State は Inspect の結果。
type State struct {
	Kind StateKind
	// DBVersion は DB に記録された版(StateFresh / StateUnversioned では 0)。
	DBVersion uint
	// SourceMax は実行ファイルに同梱したマイグレの最大版。
	SourceMax uint
}

// Inspect は m.Up() を呼ぶ前に、DB のスキーマ版・dirty・同梱マイグレの最大版を読み、
// State を返す(M42-02 §4.1)。
//
// ★★DB へは SELECT しか発行しない(版の表・版の行・利用者の表のいずれも作らず、変えない) ———
// golang-migrate の sqlite ドライバ(WithInstance)は開いた時点で ensureVersionTable が
// schema_migrations を CREATE する。スナップショットより前に利用者の DB へ書かないため、
// 本関数はドライバを通さず、版の表を直接読む。
// ★WAL の DB では、接続を閉じたときの自動チェックポイントで -wal が本体へ畳まれうる。
// これは SQLite の保守動作であり、論理的な内容は変わらない。
//
// ★★Run() とは分けてある ——————————————————————————————————————————————
// Run() は「実行」だけを担い、振る舞いを変えていない。⇒ テストの足場
// (internal/testutil/dbtest 等)の既存の呼び出しは、従来どおり Run() だけを呼べばよい。
// 判定が要るのは本番の起動(cmd/tacpendium)だけである。
//
// ★ファイルが無い(または 0 バイト)なら、開かずに StateFresh を返す ——
// sql.Open は、無いファイルを作ってしまうため。
//
// ★★版が無いのに利用者の表が在る DB は StateFresh にしない ————————————————
// そのまま Fresh とすると、中身の在る DB をスナップショット無しでマイグレしうる。
// ⇒ StateUnversioned を返す(M42-03 §3.3-8。M42-02 では StatePending(DBVersion=0) だった)。
// 呼び手はこの DB へマイグレを当てない。
// ★版の表を読めないとき(行が無い以外の失敗)は、「版なし」に倒さずエラーを返す。
func Inspect(ctx context.Context, dbPath string, fsys embed.FS) (State, error) {
	src, err := iofs.New(fsys, "migrations")
	if err != nil {
		return State{}, fmt.Errorf("migration: build iofs source: %w", err)
	}
	sourceMax, err := maxSourceVersion(src)
	_ = src.Close()
	if err != nil {
		return State{}, err
	}

	info, statErr := os.Stat(dbPath)
	switch {
	case errors.Is(statErr, fs.ErrNotExist):
		return State{Kind: StateFresh, SourceMax: sourceMax}, nil
	case statErr != nil:
		return State{}, fmt.Errorf("migration: stat db %q: %w", dbPath, statErr)
	case info.Size() == 0:
		return State{Kind: StateFresh, SourceMax: sourceMax}, nil
	}

	db, err := sql.Open("sqlite", dbPath)
	if err != nil {
		return State{}, fmt.Errorf("migration: open db %q: %w", dbPath, err)
	}
	defer func() { _ = db.Close() }()

	version, dirty, hasVersion, err := readVersionRow(ctx, db)
	if err != nil {
		return State{}, err
	}
	if !hasVersion {
		hasTables, tblErr := hasUserTables(ctx, db)
		if tblErr != nil {
			return State{}, tblErr
		}
		if hasTables {
			return State{Kind: StateUnversioned, SourceMax: sourceMax}, nil
		}
		return State{Kind: StateFresh, SourceMax: sourceMax}, nil
	}

	st := State{DBVersion: version, SourceMax: sourceMax}
	switch {
	case dirty:
		st.Kind = StateDirty
	case version > sourceMax:
		st.Kind = StateNewer
	case version < sourceMax:
		st.Kind = StatePending
	default:
		st.Kind = StateUpToDate
	}
	return st, nil
}

// maxSourceVersion は同梱マイグレの最大版を返す(First → Next を os.ErrNotExist まで辿る)。
func maxSourceVersion(src source.Driver) (uint, error) {
	v, err := src.First()
	if err != nil {
		return 0, fmt.Errorf("migration: first source version: %w", err)
	}
	for {
		next, nextErr := src.Next(v)
		if errors.Is(nextErr, os.ErrNotExist) {
			return v, nil
		}
		if nextErr != nil {
			return 0, fmt.Errorf("migration: next source version after %d: %w", v, nextErr)
		}
		v = next
	}
}

// readVersionRow は schema_migrations の 1 行を読む(golang-migrate の sqlite ドライバと同じ表・列)。
// 表が無い・行が無い・版が負(golang-migrate の NilVersion)のときは hasVersion=false を返す。
func readVersionRow(ctx context.Context, db *sql.DB) (version uint, dirty bool, hasVersion bool, err error) {
	var n int
	if err := db.QueryRowContext(ctx,
		`SELECT count(*) FROM sqlite_master WHERE type = 'table' AND name = ?`,
		sqlitemig.DefaultMigrationsTable,
	).Scan(&n); err != nil {
		return 0, false, false, fmt.Errorf("migration: look up version table: %w", err)
	}
	if n == 0 {
		return 0, false, false, nil
	}
	var v int64
	err = db.QueryRowContext(ctx,
		`SELECT version, dirty FROM `+sqlitemig.DefaultMigrationsTable+` LIMIT 1`,
	).Scan(&v, &dirty)
	switch {
	case errors.Is(err, sql.ErrNoRows):
		return 0, false, false, nil
	case err != nil:
		return 0, false, false, fmt.Errorf("migration: read version: %w", err)
	case v < 0:
		return 0, false, false, nil
	}
	return uint(v), dirty, true, nil
}

// hasUserTables は schema_migrations と SQLite 内部の表を除く表が 1 つでも在るかを返す。
func hasUserTables(ctx context.Context, db *sql.DB) (bool, error) {
	var n int
	err := db.QueryRowContext(ctx,
		`SELECT count(*) FROM sqlite_master
		  WHERE type = 'table'
		    AND name <> ?
		    AND name NOT LIKE 'sqlite\_%' ESCAPE '\'`,
		sqlitemig.DefaultMigrationsTable,
	).Scan(&n)
	if err != nil {
		return false, fmt.Errorf("migration: count tables: %w", err)
	}
	return n > 0, nil
}
