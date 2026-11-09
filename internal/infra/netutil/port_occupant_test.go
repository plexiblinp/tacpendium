package netutil

import (
	"errors"
	"fmt"
	"net"
	"syscall"
	"testing"
	"time"
)

// M52-10 §4.1: 片方のアドレスファミリーだけでポートを握る先客を、空きと見なさない。
//
// ★★Windows では IPv4 と IPv6 の待ち受けが別々に取れる。⇒ LAN モード(0.0.0.0)の待ち受けは
// Go が IPv4 と IPv6 を 1 本で受ける口(AF_INET6 ・IPV6_V6ONLY=0)で開くが、別のプロセスが
// IPv4 だけで同じポートを握っていても bind は通り、IPv4 のクライアントは先客へ届く(M53-06 §4-9)。
// ★Linux では同じ bind が address already in use で落ちるため、本番の待ち受けのままでは再現しない。
// ⇒ 本番の待ち受けを「どのポートでも成功する」偽物に差し替えて、Windows の振る舞いを真似る
// (指示書 §3.3-4)。先客の確かめそのものは本物のソケットで行う。

// fakeListener は本番の待ち受けの偽物が返す口。開いたアドレスを覚えるだけで、何も受け付けない。
type fakeListener struct {
	addr *net.TCPAddr
}

func (l *fakeListener) Accept() (net.Conn, error) { return nil, net.ErrClosed }
func (l *fakeListener) Close() error              { return nil }
func (l *fakeListener) Addr() net.Addr            { return l.addr }

// alwaysListen は Windows の「IPv4 の先客がいても、IPv4 と IPv6 を 1 本で受ける口の bind は通る」を真似る。
func alwaysListen(_, address string) (net.Listener, error) {
	addr, err := net.ResolveTCPAddr("tcp", address)
	if err != nil {
		return nil, err
	}
	return &fakeListener{addr: addr}, nil
}

// occupyIPv4Wildcard は IPv4 だけ(tcp4 の 0.0.0.0)でポートを 1 つ握る(Windows で観測した先客＝
// python -m http.server --bind 0.0.0.0 と同じ形)。
func occupyIPv4Wildcard(t *testing.T) int {
	t.Helper()
	ln, err := net.Listen("tcp4", "0.0.0.0:0")
	if err != nil {
		t.Fatalf("occupy tcp4: %v", err)
	}
	t.Cleanup(func() { ln.Close() })
	return ln.Addr().(*net.TCPAddr).Port
}

// LAN モード(0.0.0.0)で、IPv4 だけの先客がいるポートは選ばず、次のポートへ移る。
func TestListenAvailable_LANSkipsIPv4OnlyOccupant(t *testing.T) {
	occupied := occupyIPv4Wildcard(t)

	// ★つなぐ確かめは「何も見つけない」へ差し替える(0.0.0.0 の先客は 127.0.0.1 でも受け付けるため、つなぐ確かめが
	// 先に拾ってしまい、bind の確かめを外しても緑のままになる＝M52-10 再レビュー 再中-1)。
	ln, got, err := listenAvailable("0.0.0.0", occupied, 50, portDeps{listen: alwaysListen, otherFamilyTaken: portTakenOnOtherFamily, loopbackAnswers: neverAnswers})
	if err != nil {
		t.Fatalf("listenAvailable: %v", err)
	}
	defer ln.Close()
	if got == occupied {
		t.Fatalf("port = %d: IPv4 だけの先客がいるポートを空きと見なした(IPv4 のクライアントは先客へ届く)", got)
	}
	if got < occupied {
		t.Errorf("port = %d, want >= %d(連番の探索)", got, occupied)
	}
}

// LAN モードで、確かめのために開いた IPv4 の口は本番の待ち受けの前に閉じている。
// ⇒ 閉じていなければ、本物の待ち受け(Linux では IPv4 も受ける)が自分の確かめの口とぶつかり、
// 空いているポートを飛ばす。
func TestListenAvailable_LANProbeIsClosedBeforeListening(t *testing.T) {
	free := freeIPv4Port(t)

	ln, got, err := ListenAvailable("0.0.0.0", free, 1)
	if err != nil {
		t.Fatalf("ListenAvailable: %v(確かめの口が開いたままで、本番の待ち受けとぶつかった疑い)", err)
	}
	defer ln.Close()
	if got != free {
		t.Errorf("port = %d, want %d", got, free)
	}
	// 本番の口を閉じたら、IPv4 で取り直せる(確かめの口〔tcp4〕の閉じ忘れが無い)。
	ln.Close()
	again, err := net.Listen("tcp4", fmt.Sprintf("0.0.0.0:%d", free))
	if err != nil {
		t.Fatalf("閉じた後に IPv4 で取り直せない(確かめの口が残っている疑い): %v", err)
	}
	again.Close()
}

// ローカルモード(127.0.0.1)で、IPv6 の loopback([::1])だけの先客がいるポートは選ばない。
// ★ブラウザは http://localhost:<port>/ を開く(DES-002 §3.1 (f))。⇒ localhost が ::1 を先に試すと、
// 127.0.0.1 だけで待ち受ける本アプリではなく先客へ届く。
// ★IPv6 の無い環境(この開発用コンテナ等)では先客を作れないので skip する。
func TestListenAvailable_LocalSkipsIPv6LoopbackOccupant(t *testing.T) {
	occ, err := net.Listen("tcp6", "[::1]:0")
	if err != nil {
		t.Skipf("IPv6 の loopback が使えない環境: %v", err)
	}
	defer occ.Close()
	occupied := occ.Addr().(*net.TCPAddr).Port

	ln, got, err := ListenAvailable("127.0.0.1", occupied, 50)
	if err != nil {
		t.Fatalf("ListenAvailable: %v", err)
	}
	defer ln.Close()
	if got == occupied {
		t.Fatalf("port = %d: [::1] だけの先客がいるポートを空きと見なした(localhost が先客へ届く)", got)
	}
}

// freeIPv4Port は今 IPv4 のワイルドカードで空いているポートを 1 つ返す。
func freeIPv4Port(t *testing.T) int {
	t.Helper()
	l, err := net.Listen("tcp4", "0.0.0.0:0")
	if err != nil {
		t.Fatal(err)
	}
	defer l.Close()
	return l.Addr().(*net.TCPAddr).Port
}

// 確かめる側のファミリーは、本番の待ち受けが確かめない側である。
func TestOtherFamilyProbeAddr(t *testing.T) {
	for _, tc := range []struct {
		host        string
		wantNetwork string
		wantAddr    string
		wantOK      bool
	}{
		{"0.0.0.0", "tcp4", "0.0.0.0:47318", true},
		{"127.0.0.1", "tcp6", "[::1]:47318", true},
		{"192.168.1.10", "", "", false},
		{"::", "", "", false},
		{"localhost", "", "", false},
	} {
		network, addr, ok := otherFamilyProbeAddr(tc.host, 47318)
		if network != tc.wantNetwork || addr != tc.wantAddr || ok != tc.wantOK {
			t.Errorf("otherFamilyProbeAddr(%q) = (%q, %q, %v), want (%q, %q, %v)",
				tc.host, network, addr, ok, tc.wantNetwork, tc.wantAddr, tc.wantOK)
		}
	}
}

// IPv4 だけの先客を「握られている」と返し、その確かめの口は閉じている。
func TestPortTakenOnOtherFamily_IPv4Occupant(t *testing.T) {
	occupied := occupyIPv4Wildcard(t)
	taken, err := portTakenOnOtherFamily("0.0.0.0", occupied)
	if !taken || err == nil {
		t.Fatalf("portTakenOnOtherFamily = (%v, %v), want (true, 先客のエラー)", taken, err)
	}

	free := freeIPv4Port(t)
	taken, err = portTakenOnOtherFamily("0.0.0.0", free)
	if taken || err != nil {
		t.Fatalf("空いているポートで (%v, %v), want (false, nil)", taken, err)
	}
	// 確かめの口が閉じている ⇒ 同じポートを IPv4 で取り直せる。
	again, err := net.Listen("tcp4", fmt.Sprintf("0.0.0.0:%d", free))
	if err != nil {
		t.Fatalf("確かめの口が残っている: %v", err)
	}
	again.Close()
}

// 「使われている」と見なすエラーは、アドレス使用中だけである(M52-10 レビュー 中-1＝アクセス拒否は含めない)。
// ⇒ IPv6 の無い環境のエラー(このコンテナの [::1] 等)で、空いているポートを飛ばさない(撤退条件 1 の誤判定を作らない)。
func TestIsPortTakenErr(t *testing.T) {
	occupied := occupyIPv4Wildcard(t)
	_, inUse := net.Listen("tcp4", fmt.Sprintf("0.0.0.0:%d", occupied))
	if inUse == nil {
		t.Fatal("先客がいるのに取れた")
	}
	if !isPortTakenErr(inUse) {
		t.Errorf("isPortTakenErr(%v) = false, want true", inUse)
	}
	if isPortTakenErr(fmt.Errorf("listen: %w", errors.New("socket: address family not supported by protocol"))) {
		t.Error("ファミリーが使えないだけのエラーを「使えない」と見なした")
	}
	if isPortTakenErr(fmt.Errorf("listen: %w", syscall.EACCES)) {
		t.Error("アクセス拒否(確かめる側だけの理由で起きうる)を先客と見なした")
	}
	if isPortTakenErr(nil) {
		t.Error("nil を「使えない」と見なした")
	}
}

// neverTaken は bind の確かめが何も見つけない(Windows で、特定のアドレスだけを握る先客〔127.0.0.1 だけ ・
// [::1] だけ。VS Code のポート転送もこの形〕や、排他〔SO_EXCLUSIVEADDRUSE〕で握る先客がいるときに起きる)を真似る。
func neverTaken(string, int) (bool, error) { return false, nil }

// neverAnswers はつなぐ確かめが何も見つけないことを真似る(bind の確かめだけを見るテストで使う)。
func neverAnswers(int) (bool, error) { return false, nil }

// occupyIPv4Loopback は 127.0.0.1 だけでポートを 1 つ握る(受け付けはしない＝backlog に溜まる)。
func occupyIPv4Loopback(t *testing.T) int {
	t.Helper()
	ln, err := net.Listen("tcp4", "127.0.0.1:0")
	if err != nil {
		t.Fatalf("occupy 127.0.0.1: %v", err)
	}
	t.Cleanup(func() { ln.Close() })
	return ln.Addr().(*net.TCPAddr).Port
}

// M52-10 手動確認(2026-11-03・Windows)で見つかった見逃し: bind の確かめが何も見つけなくても、
// loopback でつながる先客がいるポートは選ばない(ブラウザの localhost ・127.0.0.1 が先客へ届くため)。
// ★Windows では、ワイルドカードの bind が特定のアドレスの先客や排他の先客を越えて通る。Linux では同じ形を
// 作れないので、bind の確かめと本番の待ち受けの両方を「何も見つけない ・必ず通る」偽物に差し替えて真似る。
func TestListenAvailable_SkipsPortThatAnswersOnLoopback(t *testing.T) {
	occupied := occupyIPv4Loopback(t)
	deps := portDeps{listen: alwaysListen, otherFamilyTaken: neverTaken, loopbackAnswers: portAnswersOnLoopback}

	for _, host := range []string{"0.0.0.0", "127.0.0.1"} {
		t.Run(host, func(t *testing.T) {
			ln, got, err := listenAvailable(host, occupied, 50, deps)
			if err != nil {
				t.Fatalf("listenAvailable: %v", err)
			}
			defer ln.Close()
			if got == occupied {
				t.Fatalf("port = %d: 127.0.0.1 でつながる先客がいるポートを選んだ(ブラウザが先客へ届く)", got)
			}
		})
	}
}

// loopback でつながる先客を「いる」と返し、空いているポート(誰も受け付けない)では「いない」を返す。
// ★空きの判定が上限(loopbackDialTimeout)を大きく越えて待たないことも見る(止まり続けないことの見張り。
// Linux は拒否が即座に返るため、2 つを並行につないでいるかどうかまでは見分けられない＝再低-1)。
func TestPortAnswersOnLoopback(t *testing.T) {
	occupied := occupyIPv4Loopback(t)
	if answers, err := portAnswersOnLoopback(occupied); !answers || err == nil {
		t.Fatalf("portAnswersOnLoopback(occupied) = (%v, %v), want (true, どこでつながったかのエラー)", answers, err)
	}

	free := freeIPv4Port(t)
	start := time.Now()
	answers, err := portAnswersOnLoopback(free)
	if answers || err != nil {
		t.Fatalf("portAnswersOnLoopback(free) = (%v, %v), want (false, nil)", answers, err)
	}
	if elapsed := time.Since(start); elapsed > 3*loopbackDialTimeout {
		t.Errorf("空きの判定に %v かかった(上限 %v の 2 つを並行につなぐはず)", elapsed, loopbackDialTimeout)
	}
}

// M52-10 手動確認(Windows)で実際に起きた形: LAN モードで [::1] だけを握る先客は、bind の確かめ(tcp4 0.0.0.0)では
// 見つからないが、つなぐ確かめが拾って避ける(M52-10 再レビュー 再中-2)。
// ★IPv6 の loopback が無い環境(この開発用コンテナ等)では先客を作れないので skip する。
func TestListenAvailable_LANSkipsIPv6LoopbackOccupantByDial(t *testing.T) {
	occ, err := net.Listen("tcp6", "[::1]:0")
	if err != nil {
		t.Skipf("IPv6 の loopback が使えない環境: %v", err)
	}
	defer occ.Close()
	occupied := occ.Addr().(*net.TCPAddr).Port

	if answers, err := portAnswersOnLoopback(occupied); !answers || err == nil {
		t.Fatalf("portAnswersOnLoopback([::1] の先客) = (%v, %v), want (true, …)", answers, err)
	}
	deps := portDeps{listen: alwaysListen, otherFamilyTaken: neverTaken, loopbackAnswers: portAnswersOnLoopback}
	ln, got, err := listenAvailable("0.0.0.0", occupied, 50, deps)
	if err != nil {
		t.Fatalf("listenAvailable: %v", err)
	}
	defer ln.Close()
	if got == occupied {
		t.Fatalf("port = %d: [::1] だけの先客がいるポートを選んだ(localhost が先客へ届く)", got)
	}
}
