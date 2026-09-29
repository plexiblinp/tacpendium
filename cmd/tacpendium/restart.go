package main

import (
	"crypto/rand"
	"encoding/hex"
	"errors"
	"log/slog"
	"net"
	"sync"
	"time"

	"github.com/plexiblinp/tacpendium/internal/infra/netutil"
	backupsvc "github.com/plexiblinp/tacpendium/internal/service/backup"
)

// ─── アプリ内リストアの再起動(M42-03 §3.3-3・§3.3-4) ───────────────────────────
//
// ★★方式＝同じプロセスの中で起動し直す(開発者の決定 2026-09-26) ——————————————
// main() は run() を回すループであり、run() が「再起動の要求」を返したら、もう一度 run() を呼ぶ。
// 稼働中の周回は「どれに戻すか」をメモリ上の要求に書いて、トレイの「終了」と同じ quit
// (srv.Shutdown → tray.Stop)で抜けるだけである。run() の defer で DB のプールを閉じた後に、
// 次の周回が DB を開く前に戻す。⇒ Windows で開いているファイルを置き換えない。
//
// ★新しいプロセスを立てる形を採らなかった理由(M42-03 完了報告 §1)——
// (i) 旧プロセスは Shutdown の後も sqlDB.Close() まで DB を掴むため、新プロセスが先に戻す処理へ
// 入りうる ／ (ii) E2E のバックエンドは go run の子であり、自分で起動した孫は Playwright の管理外になる。
//
// ★印をファイルに書かない —— プロセスが強制終了されたとき、何日も後の手動起動で思いがけず
// 戻る経路を作らないため(失わない側)。

// restartDelay は再起動の要求を受けてから quit を呼ぶまでの間。
// ★HTTP の応答(202)を先に返すため。Shutdown は処理中の要求の終わりを待つが、
// ハンドラの中から同期的に呼ぶと自分自身を待ってしまう。
const restartDelay = 300 * time.Millisecond

// restartPortWait は再起動の周回で、直前と同じポートを取り直すのに待つ上限。
// ★ポートが変わるとブラウザが迷子になる(Windows では閉じた直後の再バインドが揺れうる)。
const (
	restartPortWait     = 5 * time.Second
	restartPortInterval = 200 * time.Millisecond
)

// restartRequest は次の周回へ渡す要求。
type restartRequest struct {
	// restoreName は戻すスナップショットのファイル名(snapshots/ の中。空なら戻さない)。
	restoreName string
	// port は直前の周回が実際に使ったポート(取り直しに使う)。
	port int
}

// bootState は run() の 1 周分の入力。
type bootState struct {
	// restart は再起動の周回なら非 nil(最初の起動は nil)。
	restart *restartRequest
}

// restarter は稼働中の周回から再起動を要求する口。
type restarter struct {
	mu    sync.Mutex
	quit  func()
	req   *restartRequest
	port  int
	delay time.Duration
	// after は delay の後に f を呼ぶ(テストで差し替える)。
	after func(d time.Duration, f func())
}

func newRestarter() *restarter {
	return &restarter{
		delay: restartDelay,
		after: func(d time.Duration, f func()) { time.AfterFunc(d, f) },
	}
}

// bind は runResident の quit を結び付ける。
func (r *restarter) bind(quit func()) {
	r.mu.Lock()
	defer r.mu.Unlock()
	r.quit = quit
}

// setPort は今の周回が実際に使っているポートを控える。
func (r *restarter) setPort(port int) {
	r.mu.Lock()
	defer r.mu.Unlock()
	r.port = port
}

// RequestRestore は name へ戻して再起動する要求を積み、応答を返した後に quit を呼ぶ。
// ★要求は 1 回の周回で 1 回まで(2 回目以降は backupsvc.ErrRestartPending)。
func (r *restarter) RequestRestore(name string) error {
	r.mu.Lock()
	defer r.mu.Unlock()
	if r.req != nil {
		return backupsvc.ErrRestartPending
	}
	if r.quit == nil {
		return errors.New("restart is not available yet")
	}
	r.req = &restartRequest{restoreName: name, port: r.port}
	quit := r.quit
	slog.Info("restart requested", slog.String("restore", name))
	r.after(r.delay, quit)
	return nil
}

// cancel は積まれた要求を取り消す。★トレイの「終了」が再起動の待ち(restartDelay)の間に押されたら、
// 利用者の意図どおり終了させる(レビュー低-4)。
func (r *restarter) cancel() {
	r.mu.Lock()
	defer r.mu.Unlock()
	if r.req != nil {
		slog.Info("restart request cancelled by quit", slog.String("restore", r.req.restoreName))
	}
	r.req = nil
}

// pending は積まれた要求を返す(無ければ nil)。
func (r *restarter) pending() *restartRequest {
	r.mu.Lock()
	defer r.mu.Unlock()
	return r.req
}

// newBootID は周回ごとに変わる識別子を返す。★画面は、これが変わったことで再起動を知る。
func newBootID() string {
	var b [8]byte
	if _, err := rand.Read(b[:]); err != nil {
		return time.Now().UTC().Format("20060102150405.000000000")
	}
	return hex.EncodeToString(b[:])
}

// listenForRestart は再起動の周回で、直前と同じポートを待ちながら取り直す。
// 取れなければ err を返し、呼び手は通常のポート探索へ落とす。
func listenForRestart(host string, port int, wait, interval time.Duration) (net.Listener, int, error) {
	deadline := time.Now().Add(wait)
	for {
		ln, got, err := netutil.ListenAvailable(host, port, 1)
		if err == nil {
			return ln, got, nil
		}
		if time.Now().After(deadline) {
			return nil, 0, err
		}
		time.Sleep(interval)
	}
}
