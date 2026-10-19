package main

import (
	"context"
	"log/slog"
	"os"
	"os/signal"
	"sync"
	"syscall"
)

// shutdownSignals は受けたら止まるシグナルである(M45-01 §1.2-6 / §4.4)。
//
// ★Linux / macOS = Ctrl-C(SIGINT)と kill の既定(SIGTERM)。
// ★Windows = Go のランタイムがコンソールの事象を変換する。Ctrl-C ・Ctrl-Break → os.Interrupt、
// 窓を閉じる ・ログオフ ・シャットダウン → syscall.SIGTERM。★配布ビルド(-H=windowsgui)には
// コンソールが無いため、これらはどれも来ない。終了はトレイの「終了」と WM_QUIT の経路で行う
// (runResident の注記)。⇒ 本ファイルが効くのは、コンソールの在るビルド(開発時の go run 等)と
// Linux / macOS である。
var shutdownSignals = []os.Signal{os.Interrupt, syscall.SIGTERM}

// notifyShutdownSignals は shutdownSignals の捕捉を始め、受け口と捕捉をやめる関数を返す。
//
// ★やめる関数は冪等である(1 度目のシグナルを受けた時点と、周回の終わりの defer の両方から呼ぶ)。
func notifyShutdownSignals() (<-chan os.Signal, func()) {
	ch := make(chan os.Signal, 1)
	signal.Notify(ch, shutdownSignals...)
	var once sync.Once
	return ch, func() { once.Do(func() { signal.Stop(ch) }) }
}

// watchShutdownSignals は sigs にシグナルが来たら、トレイの「終了」と同じ手順(quitApp)で
// 今の周回を止める。ctx が終わったら何もせずに抜ける(M45-01 §9.4-2 の開発者決定)。
//
// ★★止め方をトレイの「終了」と揃える —— quitApp は「再起動の要求を取り消す → quit」である。
// quit は sync.Once で冪等なので、トレイの「終了」と同時に来ても二重には止まらない。
// ★確認のダイアログは出さない(シグナルを送った時点で利用者 ・OS の意思は決まっている)。
//
// ★★1 度目を受けたら、すぐに捕捉をやめる(stopNotify)。⇒ 2 度目の Ctrl-C は Go の既定に戻り、
// プロセスを即座に終わらせる。止める処理(Shutdown の待ち = shutdownTimeout)が詰まったときの
// 逃げ道である。
//
// ★ctx は周回ごとに切る。切らないと、アプリ内リストアの再起動の後に前の周回の quit を呼ぶ
// goroutine が残る。
func watchShutdownSignals(ctx context.Context, sigs <-chan os.Signal, stopNotify, quitApp func()) {
	select {
	case <-ctx.Done():
		return
	case sig := <-sigs:
		stopNotify()
		slog.Info("shutdown signal received; stopping the same way as the tray's quit",
			slog.String("signal", sig.String()))
		quitApp()
	}
}
