package backup

import (
	"context"
	"errors"
	"fmt"
	"log/slog"
	"path/filepath"
	"sync"
	"time"

	"github.com/plexiblinp/tacpendium/internal/infra/migration"
	"github.com/plexiblinp/tacpendium/internal/infra/snapshot"
)

// Reason は「選べない」理由(API の notRestorableReason)。空なら選べる。
type Reason string

const (
	// ReasonNone は選べる。
	ReasonNone Reason = ""
	// ReasonNewerVersion はスキーマ版が実行ファイルの最大版より新しい(VAL-B02)。
	ReasonNewerVersion Reason = "newerVersion"
	// ReasonNoVersion は版の記録が無い DB から取ったもの(版 0)。
	// ★戻すと次の起動が「版の記録なし」の案内で止まるため選ばせない(M42-03 §3.3-8)。
	ReasonNoVersion Reason = "noVersion"
)

var (
	// ErrNotFound は指定の名前が snapshots/ の一覧に無い。
	ErrNotFound = errors.New("backup not found")
	// ErrUnreadable は SQLite として開けない・整合性検査を通らない(VAL-B01)。
	ErrUnreadable = errors.New("backup cannot be read as a database")
	// ErrRestartPending はリストア(再起動)が既に要求されている。
	ErrRestartPending = errors.New("a restore has already been requested")
)

// NotRestorableError は選べないものが指定された。
type NotRestorableError struct{ Reason Reason }

func (e *NotRestorableError) Error() string {
	return fmt.Sprintf("backup is not restorable: %s", e.Reason)
}

// Restorability は info を戻せるかを判定する。binaryMax は実行ファイルの最大版。
func Restorability(info snapshot.Info, binaryMax uint) Reason {
	switch {
	case info.SchemaVersion == 0:
		return ReasonNoVersion
	case info.SchemaVersion > binaryMax:
		return ReasonNewerVersion
	default:
		return ReasonNone
	}
}

// Entry は一覧の 1 行。
type Entry struct {
	Info       snapshot.Info
	Restorable bool
	Reason     Reason
}

// ListResult は一覧の結果。
type ListResult struct {
	Entries []Entry
	// Folder はバックアップの置き場(snapshots/)の絶対パス。
	Folder string
	// BootID は今の周回の識別子。★画面はこれが変わったことで再起動を知る。
	BootID string
	// LastRestore は今の周回の起動時に行ったリストアの結果(無ければ nil)。
	LastRestore *Outcome
}

// Outcome は再起動の周回で行ったリストアの結果。
type Outcome struct {
	// Name は戻そうとしたファイル名。
	Name string
	Info snapshot.Info
	// Succeeded は差し替えたか。
	Succeeded bool
	// PreRestoreName は戻す前の DB を退避した先のファイル名(成功時)。
	PreRestoreName string
	// Failure は失敗の種類(失敗時)。
	Failure FailureKind
	// Cause は FailureRestore のときの原因(空き容量／権限／使用中／その他)。
	Cause snapshot.Cause
}

// FailureKind は起動時のリストアの失敗の種類。
type FailureKind string

const (
	// FailureNone は失敗していない。
	FailureNone FailureKind = ""
	// FailureNotFound は選んだファイルが再起動の時点で見つからなかった。
	FailureNotFound FailureKind = "notFound"
	// FailureNotRestorable は選んだファイルが戻せないもの(新しい版・版 0)だった。
	FailureNotRestorable FailureKind = "notRestorable"
	// FailureUnreadable は選んだファイルが SQLite として開けなかった(VAL-B01。差し替えていない)。
	FailureUnreadable FailureKind = "unreadable"
	// FailureRestore は差し替えそのものに失敗し、元へ戻せた(Cause に原因。DB は元のまま)。
	FailureRestore FailureKind = "restore"
	// FailureRollbackFailed は差し替えに失敗し、退避したファイルを元へ戻すことにも失敗した
	// (snapshot.ErrRollbackFailed)。★画面は「データは元のまま」と言ってはならない(M42-02 の契約・レビュー高-2)。
	// 退避したファイルは snapshots/ に残っている。
	FailureRollbackFailed FailureKind = "rollbackFailed"
)

// Deps は Service の部品。★テストで差し替えるため関数で受ける。
type Deps struct {
	DBPath string
	// Inspect は今の DB の版と実行ファイルの最大版を返す(SELECT だけ)。
	Inspect func(ctx context.Context, dbPath string) (migration.State, error)
	// TakeManual は手動バックアップを取る(snapshot.TakeManual)。
	TakeManual func(ctx context.Context, dbPath string, schemaVersion uint) (snapshot.Info, error)
	ListAll    func(dbPath string) ([]snapshot.Info, error)
	Find       func(dbPath, name string) (snapshot.Info, bool)
	Verify     func(ctx context.Context, path string) error
	// RequestRestart は name へ戻して再起動する要求を積む(応答の後に再起動する)。
	RequestRestart func(name string) error
	BootID         string
	LastRestore    *Outcome
	// ChangeToken は DB の中身の変化を表す値を返す(dbinfra.ChangeWatcher.Token)。
	// 前回の手動バックアップを取ったときと同じ値なら、その間に書き込みは無い(M42-06 / CHANGE-250)。
	// ★nil なら比べずに毎回取る(M42-03 までの挙動)。
	ChangeToken func(ctx context.Context) (int64, error)
}

// CreateResult は手動バックアップの結果。
type CreateResult struct {
	// Info は新しく取ったもの(Created)か、変更が無いため取らなかったときの直前の手動バックアップ。
	Info snapshot.Info
	// Created は新しく取ったか。★false は「前回の手動バックアップから変更が無いため取らなかった」。
	Created bool
}

// Service は手動バックアップとリストアの操作。
type Service interface {
	List(ctx context.Context) (ListResult, error)
	// Create は手動バックアップを取る。失敗は *snapshot.Error(原因付き)。
	// ★前回の手動バックアップから DB が変わっておらず、そのファイルが一覧に残っていれば取らない
	// (Created=false。手動の世代が同じ内容の複製で押し出されないように＝M42-06)。
	Create(ctx context.Context) (CreateResult, error)
	// RequestRestore は name へ戻して再起動する要求を検査して積む。
	RequestRestore(ctx context.Context, name string) (snapshot.Info, error)
}

type service struct {
	d Deps
	// mu は取る・要求するを直列にする(同時に 2 つ取らない・取っている間に再起動しない)。
	mu        sync.Mutex
	requested bool
	// lastManual は今の周回で最後に取った手動バックアップの名前と、取る直前に読んだ ChangeToken。
	// ★メモリにだけ持つ。再起動の直後は比べる相手が無いので必ず取る。
	lastManual *manualMark
}

type manualMark struct {
	name  string
	token int64
}

// NewService は Service を返す。
func NewService(d Deps) Service {
	return &service{d: d}
}

func (s *service) binaryMax(ctx context.Context) (migration.State, error) {
	st, err := s.d.Inspect(ctx, s.d.DBPath)
	if err != nil {
		return migration.State{}, fmt.Errorf("inspect schema: %w", err)
	}
	return st, nil
}

func (s *service) List(ctx context.Context) (ListResult, error) {
	st, err := s.binaryMax(ctx)
	if err != nil {
		return ListResult{}, err
	}
	all, err := s.d.ListAll(s.d.DBPath)
	if err != nil {
		return ListResult{}, fmt.Errorf("list backups: %w", err)
	}
	entries := make([]Entry, 0, len(all))
	for _, info := range all {
		r := Restorability(info, st.SourceMax)
		entries = append(entries, Entry{Info: info, Restorable: r == ReasonNone, Reason: r})
	}
	return ListResult{
		Entries:     entries,
		Folder:      snapshot.Dir(s.d.DBPath),
		BootID:      s.d.BootID,
		LastRestore: s.d.LastRestore,
	}, nil
}

func (s *service) Create(ctx context.Context) (CreateResult, error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	if s.requested {
		return CreateResult{}, ErrRestartPending
	}
	// ★取る「前」に読む。取っている間に commit が入っても、次の比較は「変わった」になる(安全側)。
	token, tokenOK := s.changeToken(ctx)
	if tokenOK && s.lastManual != nil && s.lastManual.token == token {
		if prev, ok := s.d.Find(s.d.DBPath, s.lastManual.name); ok {
			return CreateResult{Info: prev, Created: false}, nil
		}
		// ★前回のファイルが消えている(手で消した等)なら取る。
	}
	st, err := s.binaryMax(ctx)
	if err != nil {
		return CreateResult{}, err
	}
	// ★稼働中の DB は通常「同じ」(版＝最大版)。念のため記録された版で名付ける。
	version := st.DBVersion
	info, err := s.d.TakeManual(ctx, s.d.DBPath, version)
	if err != nil {
		slog.ErrorContext(ctx, "manual backup failed",
			slog.String("cause", snapshot.CauseOf(err).String()), slog.String("err", err.Error()))
		return CreateResult{}, err
	}
	s.lastManual = nil
	if tokenOK {
		s.lastManual = &manualMark{name: filepath.Base(info.Path), token: token}
	}
	return CreateResult{Info: info, Created: true}, nil
}

// changeToken は ChangeToken を読む。★読めなければ比べない(＝取る。安全側)。
func (s *service) changeToken(ctx context.Context) (int64, bool) {
	if s.d.ChangeToken == nil {
		return 0, false
	}
	v, err := s.d.ChangeToken(ctx)
	if err != nil {
		slog.WarnContext(ctx, "manual backup: change token unavailable; taking a backup",
			slog.String("err", err.Error()))
		return 0, false
	}
	return v, true
}

func (s *service) RequestRestore(ctx context.Context, name string) (snapshot.Info, error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	if s.requested {
		return snapshot.Info{}, ErrRestartPending
	}
	info, ok := s.d.Find(s.d.DBPath, name)
	if !ok {
		return snapshot.Info{}, ErrNotFound
	}
	st, err := s.binaryMax(ctx)
	if err != nil {
		return snapshot.Info{}, err
	}
	if r := Restorability(info, st.SourceMax); r != ReasonNone {
		return snapshot.Info{}, &NotRestorableError{Reason: r}
	}
	// ★VAL-B01 —— 差し替える前に SQLite として開けることを確かめる(開けなければ再起動もしない)。
	// 再起動の周回でももう一度確かめる(ApplyRestore)。
	if verr := s.d.Verify(ctx, info.Path); verr != nil {
		slog.WarnContext(ctx, "restore target failed verification",
			slog.String("name", name), slog.String("err", verr.Error()))
		return snapshot.Info{}, fmt.Errorf("%w: %v", ErrUnreadable, verr)
	}
	if err := s.d.RequestRestart(name); err != nil {
		return snapshot.Info{}, err
	}
	s.requested = true
	return info, nil
}

// ApplyDeps は ApplyRestore の部品。
type ApplyDeps struct {
	Inspect func(ctx context.Context, dbPath string) (migration.State, error)
	Find    func(dbPath, name string) (snapshot.Info, bool)
	Verify  func(ctx context.Context, path string) error
	Restore func(ctx context.Context, dbPath string, snap snapshot.Info, currentVersion uint) (string, error)
}

// DefaultApplyDeps は本番の部品を返す。inspect は migration.Inspect を実行ファイルの
// マイグレで包んだもの(呼び手が渡す)。
func DefaultApplyDeps(inspect func(ctx context.Context, dbPath string) (migration.State, error)) ApplyDeps {
	return ApplyDeps{Inspect: inspect, Find: snapshot.Find, Verify: snapshot.Verify, Restore: snapshot.Restore}
}

// ApplyRestore は再起動の周回で、DB を開く前に name のバックアップへ戻す(M42-03 §4.2-3)。
//
// ★呼び手は DB への接続をすべて閉じてから呼ぶ(前の周回の defer で閉じている)。
// ★差し替える前に、名前・版・開けることをもう一度確かめる(VAL-B01 / VAL-B02)。
// ★戻す前の DB は snapshot.Restore が snapshots/pre-restore-* へ退避する(VAL-B03)。
// ★失敗したら Restore が退避したファイルを元へ戻す(FailureRestore＝DB は元のまま)。
// 呼び手はそのまま通常の起動を続け、結果を画面に出す。
// ★元へ戻すことにも失敗したら(snapshot.ErrRollbackFailed)FailureRollbackFailed を返す。このとき
// DB の場所は空とは限らない(3 つ組のうち一部だけ戻せた形がある)。空なら、続く prepareSchema の
// 「新規」のガードが空の DB を作らずに止まる。空でなければ起動は続き、画面は「元のまま」と言わない。
func ApplyRestore(ctx context.Context, dbPath, name string, d ApplyDeps) Outcome {
	out := Outcome{Name: name}
	info, ok := d.Find(dbPath, name)
	if !ok {
		out.Failure = FailureNotFound
		slog.ErrorContext(ctx, "in-app restore: backup not found", slog.String("name", name))
		return out
	}
	out.Info = info
	st, err := d.Inspect(ctx, dbPath)
	if err != nil {
		out.Failure, out.Cause = FailureRestore, snapshot.CauseOf(err)
		slog.ErrorContext(ctx, "in-app restore: inspect failed", slog.String("err", err.Error()))
		return out
	}
	if Restorability(info, st.SourceMax) != ReasonNone {
		out.Failure = FailureNotRestorable
		slog.ErrorContext(ctx, "in-app restore: backup is not restorable", slog.String("name", name))
		return out
	}
	if verr := d.Verify(ctx, info.Path); verr != nil {
		out.Failure = FailureUnreadable
		slog.ErrorContext(ctx, "in-app restore: backup failed verification; the db was not replaced",
			slog.String("name", name), slog.String("err", verr.Error()))
		return out
	}
	start := time.Now()
	pre, rerr := d.Restore(ctx, dbPath, info, st.DBVersion)
	if rerr != nil {
		out.Failure, out.Cause = FailureRestore, snapshot.CauseOf(rerr)
		if errors.Is(rerr, snapshot.ErrRollbackFailed) {
			out.Failure = FailureRollbackFailed
		}
		slog.ErrorContext(ctx, "in-app restore failed",
			slog.String("name", name), slog.String("cause", out.Cause.String()), slog.String("err", rerr.Error()))
		return out
	}
	out.Succeeded = true
	out.PreRestoreName = filepath.Base(pre)
	slog.InfoContext(ctx, "in-app restore done",
		slog.String("name", name), slog.String("previous_db_kept_as", out.PreRestoreName),
		slog.Int64("duration_ms", time.Since(start).Milliseconds()))
	return out
}
