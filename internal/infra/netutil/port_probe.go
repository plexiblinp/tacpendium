package netutil

import (
	"errors"
	"fmt"
	"net"
	"time"
)

// ─── 片方のアドレスファミリーだけの先客を確かめる(M52-10 §4.1。開発者決定 D-1228) ─────────────
//
// ★★なぜ要るか —— 本番の待ち受け(net.Listen("tcp", host:port))は、片方のファミリーしか確かめない:
//   - LAN モード(0.0.0.0): Go は IPv4 と IPv6 を 1 本で受ける口(AF_INET6 ・IPV6_V6ONLY=0)を開く
//     ($GOROOT/src/net/ipsock_posix.go の favoriteAddrFamily)。★Windows では IPv4 と IPv6 の待ち受けが
//     別々に取れるため、別のプロセスが IPv4 だけで同じポートを握っていても bind が通り、IPv4 の
//     クライアント(LAN の他端末)は先客へ届く(M53-06 §4-9 の手動確認で観測)。★Linux は同じ bind が
//     address already in use で落ちるため、確かめは重なるだけで害は無い。
//   - ローカルモード(127.0.0.1): IPv4 の口だけを開く。★ブラウザは http://localhost:<port>/ を開く
//     (DES-002 §3.1 (f))ため、localhost が ::1 を先に試すと、[::1] だけで握る先客へ届く。
// ⇒ 本番の待ち受けが見ない側を、先に試しに開いて確かめる。★IPv6 で待ち受ける今の形は変えない(D-1228)。
//
// ★★確かめのために開いた口は、確かめた直後に閉じる(本番の待ち受けより前)。
// ★確かめと本番の待ち受けの間の隙(閉じてから bind するまで)は残る。その間に別のプロセスが確かめた側を
// 取ると、着手前と同じ失敗の出方になる(本アプリは片方だけで待ち受け、もう片方のクライアントは先客へ届く)。
// 塞ぐには待ち受けの形を変える必要がある(指示書 §9.3-2)。
//
// ★「使われている」と見なすのは、アドレス使用中のエラーだけ(isPortTakenErr)。
// ⇒ IPv6 の無い環境(socket: address family not supported 等)・確かめる側だけの拒否(Windows の除外された
// ポートの範囲＝WSAEACCES 等)では確かめを飛ばし、空きと見なす(誤って既定のポートを飛ばさない側へ倒す。M52-10 レビュー 中-1)。

// otherFamilyProbeAddr は、host での本番の待ち受けが確かめない側のファミリーのアドレスを返す。
// 確かめが要らない host なら ok=false。
func otherFamilyProbeAddr(host string, port int) (network, address string, ok bool) {
	ip := net.ParseIP(host)
	switch {
	case ip == nil:
		return "", "", false
	case ip.To4() != nil && ip.IsUnspecified():
		// 0.0.0.0 ＝IPv4 と IPv6 を 1 本で受ける口。IPv6 側は本番の bind が確かめる。⇒ IPv4 側を確かめる。
		return "tcp4", fmt.Sprintf("0.0.0.0:%d", port), true
	case ip.To4() != nil && ip.IsLoopback():
		// 127.0.0.1 ＝IPv4 の口だけ。⇒ localhost の IPv6 側([::1])を確かめる。
		return "tcp6", fmt.Sprintf("[::1]:%d", port), true
	default:
		return "", "", false
	}
}

// portTakenOnOtherFamily は、host:port の本番の待ち受けが確かめない側のファミリーで、
// 別のプロセスがそのポートを握っているかを返す。確かめに使った口は返る前に閉じる。
//
// 握られているときは、確かめのエラー(どのアドレスで何が起きたか)を併せて返す。
func portTakenOnOtherFamily(host string, port int) (bool, error) {
	network, address, ok := otherFamilyProbeAddr(host, port)
	if !ok {
		return false, nil
	}
	ln, err := net.Listen(network, address)
	if err == nil {
		if cerr := ln.Close(); cerr != nil {
			return false, fmt.Errorf("netutil: close probe %s %s: %w", network, address, cerr)
		}
		return false, nil
	}
	if isPortTakenErr(err) {
		return true, fmt.Errorf("netutil: port %d is held on %s by another process: %w", port, network, err)
	}
	// ★それ以外(このファミリーが使えない等)は、先客の印ではない。
	return false, nil
}

// isPortTakenErr は err が「そのポートは別の口が握っている」(アドレス使用中)を表すかを返す。
func isPortTakenErr(err error) bool {
	for _, target := range portTakenErrnos {
		if errors.Is(err, target) {
			return true
		}
	}
	return false
}

// ─── 2 つの確かめが拾う先客(M52-10 再レビュー 再低-2 ・再低-3) ──────────────────────────────
//
// | 先客の形                                   | bind の確かめ(上)        | つなぐ確かめ(下)             |
// |--------------------------------------------|--------------------------|------------------------------|
// | IPv4 全体(0.0.0.0)・非排他                 | 拾う(LAN)                | 拾う(127.0.0.1 で受け付ける) |
// | [::1] だけ ・非排他                         | 拾う(ローカル)。LAN は拾わない | 拾う                    |
// | 127.0.0.1 だけ(VS Code のポート転送等)     | Linux は拾う。Windows は拾わない | 拾う                  |
// | 排他(SO_EXCLUSIVEADDRUSE)・loopback で受け付ける | 拾わない(WSAEACCES は数えない) | 拾う                |
// | loopback 以外の特定のアドレスだけ(192.168.x.x 等) | Linux は拾う。Windows は拾わない | 拾わない           |
// | 待ち受けるが接続を受け付けない(backlog が満杯等) | 形による               | 拾わない(上限切れ＝空き)     |
//
// ★2 つは重なるが、どちらも外さないこと —— bind の確かめは「待ち受けているが loopback で受け付けない」形を、
// つなぐ確かめは「bind が越えてしまう」形を拾う。★各々を外すとテストが赤になる(port_occupant_test.go)。
// ★残る形 —— LAN モードで loopback 以外の特定のアドレスだけを握る先客(Windows)。LAN の他端末はその先客へ届く。
// ★確かめと本番の待ち受けの間の隙は、2 つの確かめのどちらにもある。

// ─── loopback でつながる先客を確かめる(M52-10 の開発者の手動確認〔2026-11-03・Windows〕で見つかった見逃し) ──
//
// ★★なぜ bind の確かめだけでは足りないか —— Windows では、別のプロセスが
//   - 特定のアドレスだけ(127.0.0.1 だけ ・[::1] だけ。VS Code のポート転送もこの形)で握っている、または
//   - 排他(SO_EXCLUSIVEADDRUSE。.NET の TcpListener の Windows での既定)で握っている
// とき、ワイルドカードの bind(本番の待ち受け ・確かめの 0.0.0.0)が通る、または確かめが「アクセス拒否」になり
// 先客と見分けられない。⇒ ブラウザの localhost ・127.0.0.1 は、より特定的な先客へ届く(無限ロード ・別の画面)。
// ⇒ ブラウザが実際に届く先(127.0.0.1 と [::1])へ、短い上限でつないでみる。つながれば先客がいる。
// ★つながらない(拒否 ・上限切れ ・IPv6 が無い)は空きと見なす。⇒ 除外されたポートの範囲(誰も待ち受けていない)で
// 既定のポートを飛ばさない(レビュー 中-1 の懸念を作らない)。
// ★代償 —— Windows は loopback でも拒否の応答が遅い(SYN を送り直す)とされ、そうなら空いているポートでも
// 1 ポートあたり最大 loopbackDialTimeout だけ起動が遅れる(2 つのアドレスは並行につなぐ)。普段は既定のポート
// 1 つだけである。★Windows での実際の拒否の速さは未計測(M52-10 再レビュー 再低-4)。
// ★確かめの接続はすぐ閉じる(先客には空の接続が 1 本届く)。

// loopbackDialTimeout は loopback の先客を確かめる接続の上限。★loopback の待ち受けは ms 未満で受け付ける。
const loopbackDialTimeout = 200 * time.Millisecond

// portAnswersOnLoopback は 127.0.0.1:port か [::1]:port で誰かが接続を受け付けるかを返す。
// 受け付けたときは、どのアドレスでつながったかを併せて返す。
func portAnswersOnLoopback(port int) (bool, error) {
	targets := []struct{ network, address string }{
		{"tcp4", fmt.Sprintf("127.0.0.1:%d", port)},
		{"tcp6", fmt.Sprintf("[::1]:%d", port)},
	}
	answered := make(chan string, len(targets))
	for _, tg := range targets {
		go func(network, address string) {
			conn, err := net.DialTimeout(network, address, loopbackDialTimeout)
			if err != nil {
				answered <- ""
				return
			}
			_ = conn.Close()
			answered <- address
		}(tg.network, tg.address)
	}
	var hit string
	for range targets {
		if a := <-answered; a != "" && hit == "" {
			hit = a
		}
	}
	if hit == "" {
		return false, nil
	}
	return true, fmt.Errorf("netutil: port %d already answers on %s (another process is listening)", port, hit)
}
