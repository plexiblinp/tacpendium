package main

import (
	"context"
	"os"
	"sync/atomic"
	"testing"
	"time"
)

// M45-01 §5「シグナル」(単体): 受けたら止める手順(quitApp)を 1 度だけ呼び、捕捉をやめる。
func TestWatchShutdownSignals_QuitsOnceAndStopsCatching(t *testing.T) {
	sigs := make(chan os.Signal, 2)
	var quits, stops atomic.Int32
	done := make(chan struct{})
	go func() {
		defer close(done)
		watchShutdownSignals(context.Background(), sigs,
			func() { stops.Add(1) },
			func() { quits.Add(1) })
	}()

	sigs <- os.Interrupt
	sigs <- os.Interrupt // 2 度目は見ない(捕捉をやめた後は Go の既定＝即時終了になる)
	select {
	case <-done:
	case <-time.After(5 * time.Second):
		t.Fatal("シグナルを受けても抜けない")
	}
	if got := quits.Load(); got != 1 {
		t.Errorf("quitApp が %d 回呼ばれた, want 1", got)
	}
	if got := stops.Load(); got != 1 {
		t.Errorf("捕捉をやめる関数が %d 回呼ばれた, want 1(2 度目の Ctrl-C を既定へ戻すため)", got)
	}
}

// 周回が終わったら(ctx が切れたら)、シグナルが来ていなくても抜け、何も止めない。
// ★抜けないと、アプリ内リストアの再起動の後に前の周回の quit を呼ぶ goroutine が残る。
func TestWatchShutdownSignals_ReturnsWhenRunEnds(t *testing.T) {
	sigs := make(chan os.Signal, 1)
	ctx, cancel := context.WithCancel(context.Background())
	var quits atomic.Int32
	done := make(chan struct{})
	go func() {
		defer close(done)
		watchShutdownSignals(ctx, sigs, func() {}, func() { quits.Add(1) })
	}()

	cancel()
	select {
	case <-done:
	case <-time.After(5 * time.Second):
		t.Fatal("周回が終わっても抜けない")
	}
	if got := quits.Load(); got != 0 {
		t.Errorf("シグナル無しで quitApp が %d 回呼ばれた, want 0", got)
	}
}
