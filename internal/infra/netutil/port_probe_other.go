//go:build !windows

package netutil

import "syscall"

// portTakenErrnos は「別の口がそのポートを握っている」を表すエラー番号(Unix)。
// ★EACCES(特権ポート等)は含めない —— 確かめる側のファミリーだけの理由で落ちうるため、先客の印にしない
// (M52-10 レビュー 中-1。誤って「使われている」と返すと既定のポートで開けなくなる＝指示書 §9.3 撤退条件 1)。
var portTakenErrnos = []error{syscall.EADDRINUSE}
