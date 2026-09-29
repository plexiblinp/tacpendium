package main

import (
	"errors"
	"net"
	"strconv"
	"testing"
	"time"

	"github.com/plexiblinp/tacpendium/internal/desktop"
	backupsvc "github.com/plexiblinp/tacpendium/internal/service/backup"
)

// ★★アプリ内リストアの再起動(M42-03 §3.3-3)——要求を受けると、トレイの「終了」と同じ quit で
// 今の周回を抜け、run() が次の周回へ要求を渡せる。★トレイの無い OS(Linux の E2E)でも抜けられる。
func TestRestarter_RequestStopsRunResidentAndKeepsTheRequest(t *testing.T) {
	for _, tc := range []struct {
		name string
		tray *fakeTray
	}{
		{"no tray (Linux)", newFakeTray(desktop.ErrUnsupported)},
		{"tray (Windows)", newFakeTray(nil)},
	} {
		t.Run(tc.name, func(t *testing.T) {
			srv := newFakeServer(nil)
			rs := newRestarter()
			rs.delay = time.Millisecond
			rs.setPort(47318)
			errCh := make(chan error, 1)
			go func() {
				errCh <- runResident(srv, "127.0.0.1:0", "http://localhost:47318/", tc.tray, func(string, error) {},
					func(quit func()) desktop.TrayMenu { rs.bind(quit); return desktop.TrayMenu{} })
			}()
			srv.waitStarted(t)
			if err := rs.RequestRestore("manual-v9-20261013-120000.db"); err != nil {
				t.Fatalf("RequestRestore: %v", err)
			}
			select {
			case err := <-errCh:
				if err != nil {
					t.Fatalf("runResident: %v", err)
				}
			case <-time.After(5 * time.Second):
				t.Fatal("runResident did not return after the restart request")
			}
			if srv.shutdownCount() != 1 {
				t.Errorf("shutdowns = %d, want 1", srv.shutdownCount())
			}
			req := rs.pending()
			if req == nil || req.restoreName != "manual-v9-20261013-120000.db" || req.port != 47318 {
				t.Fatalf("pending = %+v", req)
			}
		})
	}
}

// ★要求は 1 周で 1 回まで。★quit が結び付く前は受けない。
func TestRestarter_SecondRequestIsRejected(t *testing.T) {
	rs := newRestarter()
	if err := rs.RequestRestore("a"); err == nil {
		t.Fatal("request before bind: want error")
	}
	calls := 0
	rs.after = func(time.Duration, func()) { calls++ }
	rs.bind(func() {})
	if err := rs.RequestRestore("a"); err != nil {
		t.Fatalf("first: %v", err)
	}
	if err := rs.RequestRestore("b"); !errors.Is(err, backupsvc.ErrRestartPending) {
		t.Fatalf("second: %v, want ErrRestartPending", err)
	}
	if calls != 1 || rs.pending().restoreName != "a" {
		t.Fatalf("calls = %d pending = %+v", calls, rs.pending())
	}
}

// ★再起動の周回は、直前と同じポートを空くまで待って取り直す(ブラウザを迷子にしない)。
func TestListenForRestart_WaitsForTheSamePort(t *testing.T) {
	held, err := net.Listen("tcp", "127.0.0.1:0")
	if err != nil {
		t.Fatal(err)
	}
	port := held.Addr().(*net.TCPAddr).Port
	go func() {
		time.Sleep(150 * time.Millisecond)
		_ = held.Close()
	}()
	ln, got, err := listenForRestart("127.0.0.1", port, 3*time.Second, 20*time.Millisecond)
	if err != nil {
		t.Fatalf("listenForRestart: %v", err)
	}
	defer func() { _ = ln.Close() }()
	if got != port {
		t.Fatalf("port = %d, want %d", got, port)
	}

	// 空かなければ期限でエラーを返す(呼び手が通常の探索へ落とす)。
	busy, _ := net.Listen("tcp", "127.0.0.1:0")
	defer func() { _ = busy.Close() }()
	bp := busy.Addr().(*net.TCPAddr).Port
	if _, _, err := listenForRestart("127.0.0.1", bp, 60*time.Millisecond, 20*time.Millisecond); err == nil {
		t.Fatalf("port %s is busy: want error", strconv.Itoa(bp))
	}
}

func TestNewBootID_DiffersPerCall(t *testing.T) {
	if a, b := newBootID(), newBootID(); a == "" || a == b {
		t.Fatalf("boot ids %q %q", a, b)
	}
}

// ★再起動の待ちの間にトレイの「終了」が押されたら、再起動せずに終わる(レビュー低-4)。
func TestRestarter_CancelDropsTheRequest(t *testing.T) {
	rs := newRestarter()
	rs.after = func(time.Duration, func()) {}
	rs.bind(func() {})
	if err := rs.RequestRestore("a"); err != nil {
		t.Fatal(err)
	}
	rs.cancel()
	if rs.pending() != nil {
		t.Fatalf("pending = %+v, want nil", rs.pending())
	}
}
