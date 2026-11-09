//go:build windows

package netutil

import "syscall"

// wsaeaddrinuse は Winsock の WSAEADDRINUSE(winerror.h の 10048)。★Windows の syscall.EADDRINUSE は Go が
// 作った値で、Winsock のエラーとは errors.Is で一致しない。⇒ 番号で持つ(golang.org/x/sys/windows を直に
// import すると indirect → direct の昇格になる＝AGENTS.md §6)。
const wsaeaddrinuse syscall.Errno = 10048

// portTakenErrnos は「別の口がそのポートを握っている」を表すエラー番号(Windows)。
//
// ★★WSAEACCES(10013)は含めない(M52-10 レビュー 中-1) —— 除外されたポートの範囲(netsh int ipv4/ipv6 show
// excludedportrange)はファミリーごとに別の表であり、確かめる側だけが除外されていると、先客がいないのに
// 既定のポートを飛ばす(利用者の URL が変わる＝指示書 §9.3 撤退条件 1)。
// ★先客が SO_EXCLUSIVEADDRUSE で握っている場合(bind は WSAEACCES になる)、この bind の確かめでは見つけない。
// ⇒ その先客が loopback(127.0.0.1 ・[::1])で受け付けるなら、portAnswersOnLoopback(つなぐ確かめ)が拾う
// (M52-10 再レビュー 再高-1)。loopback で受け付けない排他の先客(特定の LAN の IP だけ等)は見逃す。
var portTakenErrnos = []error{wsaeaddrinuse}
