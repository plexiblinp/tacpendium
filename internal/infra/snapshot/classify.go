package snapshot

import (
	"errors"
	"io/fs"
	"syscall"

	"modernc.org/sqlite"
	sqlite3 "modernc.org/sqlite/lib"

	dbinfra "github.com/plexiblinp/tacpendium/internal/infra/db"
)

// Cause はスナップショット(または戻す操作)が失敗した原因の分類である(M42-02 §3.3-2)。
// ★利用者へ出す手順を選ぶためだけにある。見分けられないものは CauseOther に倒す
// (推測で分類しない)。
type Cause int

const (
	// CauseOther は下の 3 つのどれとも言えない失敗。
	CauseOther Cause = iota
	// CauseDiskFull は空き容量が足りない。
	CauseDiskFull
	// CausePermission は書き込み権限が無い。
	CausePermission
	// CauseInUse は他のプログラムがファイルを使っている。
	CauseInUse
)

// String はログ用の名前を返す。
func (c Cause) String() string {
	switch c {
	case CauseDiskFull:
		return "disk_full"
	case CausePermission:
		return "permission"
	case CauseInUse:
		return "in_use"
	default:
		return "other"
	}
}

// Error はスナップショット関連の失敗。Op は何をしていたか(ログ用)、Cause は分類。
type Error struct {
	Op    string
	Cause Cause
	Err   error
}

func (e *Error) Error() string { return "snapshot: " + e.Op + ": " + e.Err.Error() }
func (e *Error) Unwrap() error { return e.Err }

// wrapErr は err を分類して *Error に包む(nil はそのまま)。
func wrapErr(op string, err error) error {
	if err == nil {
		return nil
	}
	return &Error{Op: op, Cause: Classify(err), Err: err}
}

// CauseOf は err の連鎖に *Error があればその Cause を、無ければ Classify(err) を返す。
func CauseOf(err error) Cause {
	var e *Error
	if errors.As(err, &e) {
		return e.Cause
	}
	return Classify(err)
}

// OS のエラー番号(Windows は winerror.h、Unix は errno.h。Unix の 4 つは Linux と macOS で同値)。
// ★syscall の定数は OS ごとのビルドにしか無いため、両 OS の表を単体テストで示せるよう数値で持つ。
const (
	winErrorAccessDenied     syscall.Errno = 5
	winErrorSharingViolation syscall.Errno = 32
	winErrorLockViolation    syscall.Errno = 33
	winErrorHandleDiskFull   syscall.Errno = 39
	winErrorDiskFull         syscall.Errno = 112
	unixEPERM                syscall.Errno = 1
	unixEACCES               syscall.Errno = 13
	unixENOSPC               syscall.Errno = 28 // Linux / macOS 共通
	unixEROFS                syscall.Errno = 30
)

const (
	// sqliteCodeMask は拡張結果コードから基本コードを取り出すマスク。
	sqliteCodeMask = 0xff
	windowsGOOS    = "windows"
)

// Classify は err を原因ごとに分ける(M42-02 §3.3-2)。
//
// 見る順：
//  1. SQLite の結果コード(下位 8 bit。拡張コードを取りこぼさないため＝dbinfra.IsBusy と同じ)。
//     SQLITE_FULL → 空き容量 ／ SQLITE_READONLY・SQLITE_PERM → 権限 ／ BUSY・LOCKED → 使用中。
//     ★SQLITE_CANTOPEN は「権限が無い」と「置き場が無い」を区別できないため CauseOther。
//     権限は VACUUM INTO の前の書き込み試験(OS エラー)で見分ける。
//  2. OS のエラー番号(OS ごとの表＝classifyErrno)。
//  3. どれでもなければ CauseOther。
func Classify(err error) Cause {
	return classifyFor(currentGOOS, err)
}

// classifyFor は Classify の本体。GOOS を引数に取るのは、両 OS の表を 1 つの OS 上の
// 単体テストで示すためである。
func classifyFor(goos string, err error) Cause {
	if err == nil {
		return CauseOther
	}
	var se *sqlite.Error
	if errors.As(err, &se) {
		switch se.Code() & sqliteCodeMask {
		case sqlite3.SQLITE_FULL:
			return CauseDiskFull
		case sqlite3.SQLITE_READONLY, sqlite3.SQLITE_PERM:
			return CausePermission
		}
		if dbinfra.IsBusy(err) {
			return CauseInUse
		}
		return CauseOther
	}
	var errno syscall.Errno
	if errors.As(err, &errno) {
		return classifyErrno(goos, errno)
	}
	// syscall.Errno を伴わない権限エラー(fs.ErrPermission を直接 wrap したもの)。
	if errors.Is(err, fs.ErrPermission) {
		return CausePermission
	}
	return CauseOther
}

// classifyErrno は OS のエラー番号を分類する。★Windows と Unix で番号の意味が違う。
func classifyErrno(goos string, errno syscall.Errno) Cause {
	if goos == windowsGOOS {
		switch errno {
		case winErrorDiskFull, winErrorHandleDiskFull:
			return CauseDiskFull
		case winErrorAccessDenied:
			return CausePermission
		case winErrorSharingViolation, winErrorLockViolation:
			return CauseInUse
		}
		return CauseOther
	}
	switch errno {
	case unixENOSPC:
		return CauseDiskFull
	case unixEACCES, unixEPERM, unixEROFS:
		return CausePermission
	}
	return CauseOther
}
