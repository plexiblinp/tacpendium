package netutil

import (
	"fmt"
	"net"
)

// DefaultPortScanRange はポート競合時に試行する連番探索の最大本数(既定ポートから +N)。
const DefaultPortScanRange = 20

// listenFunc は 1 つのアドレスで待ち受ける関数(既定は net.Listen)。
type listenFunc func(network, address string) (net.Listener, error)

// portDeps は listenAvailable が外界に触る口である(本番の待ち受けと、先客の 2 つの確かめ)。
// ★テストで差し替えて、Linux では起きない Windows の振る舞い(先客がいても bind が通る)を真似、
// 確かめを 1 つずつ外したときに対応するテストが赤になる形にするためである(M52-10 再レビュー 再中-1)。
type portDeps struct {
	// listen は本番の待ち受け(既定は net.Listen)。
	listen listenFunc
	// otherFamilyTaken は本番の待ち受けが確かめない側のファミリーを bind で確かめる(既定は portTakenOnOtherFamily)。
	otherFamilyTaken func(host string, port int) (bool, error)
	// loopbackAnswers は 127.0.0.1 ・[::1] へつないで確かめる(既定は portAnswersOnLoopback)。
	loopbackAnswers func(port int) (bool, error)
}

// defaultPortDeps は本番の口である。
func defaultPortDeps() portDeps {
	return portDeps{listen: net.Listen, otherFamilyTaken: portTakenOnOtherFamily, loopbackAnswers: portAnswersOnLoopback}
}

// ListenAvailable は host:startPort から順にポート番号を +1 しながら空きを探索し、
// 最初にリッスンできたポートの net.Listener と実際のポート番号を返す。
//
// DES-002 §3.3「起動時に当該ポートが使用中の場合は、次の空きポートを自動的に探索する」に対応する
// (持ち越し課題 L-04)。maxAttempts 回試行しても空きが見つからない場合はエラーを返す。
// 返した net.Listener は呼び出し側が利用・クローズする責務を負う。
//
// ★M52-10: 各ポートで、本番の待ち受けが確かめない側のアドレスファミリーも先に確かめ、別のプロセスが
// 握っていれば空きでないとして次のポートへ移る(LAN モードの IPv4 ・ローカルモードの [::1]。port_probe.go)。
// さらに 127.0.0.1 ・[::1] へ短くつないでみて、誰かが受け付ければ同じく次へ移る(Windows で bind の確かめが
// 見つけない先客＝特定のアドレスだけ ・排他で握る先客。port_probe.go の portAnswersOnLoopback)。
// 再起動の周回(listenForRestart)も本関数を通るため、同じ確かめを受ける。
func ListenAvailable(host string, startPort, maxAttempts int) (net.Listener, int, error) {
	return listenAvailable(host, startPort, maxAttempts, defaultPortDeps())
}

// listenAvailable は ListenAvailable の本体である。deps は外界に触る口(既定は defaultPortDeps)。
func listenAvailable(host string, startPort, maxAttempts int, deps portDeps) (net.Listener, int, error) {
	if maxAttempts < 1 {
		maxAttempts = 1
	}
	var lastErr error
	for i := 0; i < maxAttempts; i++ {
		port := startPort + i
		if port > 65535 {
			break
		}
		if taken, err := deps.otherFamilyTaken(host, port); taken || err != nil {
			lastErr = err
			continue
		}
		// ★bind の確かめが見つけない先客(Windows の特定のアドレスだけ ・排他)も、ブラウザが届く loopback で
		// つながれば避ける(port_probe.go の portAnswersOnLoopback。M52-10 の手動確認で見つかった見逃し)。
		if answers, err := deps.loopbackAnswers(port); answers {
			lastErr = err
			continue
		}
		ln, err := deps.listen("tcp", fmt.Sprintf("%s:%d", host, port))
		if err != nil {
			lastErr = err
			continue
		}
		return ln, port, nil
	}
	return nil, 0, fmt.Errorf("netutil: no available port in range %d-%d: %w", startPort, startPort+maxAttempts-1, lastErr)
}
