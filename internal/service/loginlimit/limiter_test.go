package loginlimit_test

import (
	"fmt"
	"sync"
	"testing"
	"time"

	"github.com/plexiblinp/tacpendium/internal/service/loginlimit"
)

// fakeClock は差し替える時計(テストで待たない)。
type fakeClock struct{ t time.Time }

func (c *fakeClock) Now() time.Time          { return c.t }
func (c *fakeClock) Advance(d time.Duration) { c.t = c.t.Add(d) }

func newLimiter(maxEntries int) (*loginlimit.Limiter, *fakeClock) {
	clk := &fakeClock{t: time.Date(2026, 10, 21, 12, 0, 0, 0, time.UTC)}
	return loginlimit.New(loginlimit.Options{Now: clk.Now, MaxEntries: maxEntries}), clk
}

const lanIP = "192.168.1.20"

// attempt は 1 回の照合(Begin → Finish)である。Begin で断られたら false。
func attempt(l *loginlimit.Limiter, ip string, outcome loginlimit.Outcome) bool {
	if _, ok := l.Begin(ip); !ok {
		return false
	}
	l.Finish(ip, outcome)
	return true
}

func failN(t *testing.T, l *loginlimit.Limiter, ip string, n int) {
	t.Helper()
	for i := 0; i < n; i++ {
		if !attempt(l, ip, loginlimit.Failed) {
			t.Fatalf("failure #%d of %s was refused", i+1, ip)
		}
	}
}

// mustAllow は照合を始めてよいことを確かめる(★確かめた後に NotVerified で閉じ、数を変えない)。
func mustAllow(t *testing.T, l *loginlimit.Limiter, ip string) {
	t.Helper()
	wait, ok := l.Begin(ip)
	if !ok {
		t.Fatalf("Begin(%q) = (%v, false), want allowed", ip, wait)
	}
	l.Finish(ip, loginlimit.NotVerified)
}

func mustBlock(t *testing.T, l *loginlimit.Limiter, ip string, want time.Duration) {
	t.Helper()
	wait, ok := l.Begin(ip)
	if ok {
		t.Fatalf("Begin(%q) = allowed, want blocked for %v", ip, want)
	}
	if wait != want {
		t.Fatalf("Begin(%q) wait = %v, want %v", ip, wait, want)
	}
}

func TestBegin_BelowThreshold_StillAllowed(t *testing.T) {
	l, _ := newLimiter(0)
	failN(t, l, lanIP, loginlimit.Threshold-1)
	mustAllow(t, l, lanIP)
}

func TestBegin_ThresholdFailures_BlocksForBaseLockout(t *testing.T) {
	l, clk := newLimiter(0)
	failN(t, l, lanIP, loginlimit.Threshold)
	mustBlock(t, l, lanIP, 30*time.Second)

	clk.Advance(10 * time.Second)
	mustBlock(t, l, lanIP, 20*time.Second)
}

func TestBegin_UnlocksAfterLockout(t *testing.T) {
	l, clk := newLimiter(0)
	failN(t, l, lanIP, loginlimit.Threshold)
	clk.Advance(loginlimit.BaseLockout)
	mustAllow(t, l, lanIP)
}

// 待ちが明けた後も失敗が続けば 2 倍ずつ延び、上限 5 分で頭打ちになる(§9.4-1 の決定)。
func TestFinish_AfterUnlock_DoublesUpToMax(t *testing.T) {
	l, clk := newLimiter(0)
	failN(t, l, lanIP, loginlimit.Threshold-1)
	want := []time.Duration{
		30 * time.Second, 60 * time.Second, 120 * time.Second,
		240 * time.Second, 300 * time.Second, 300 * time.Second,
	}
	for _, w := range want {
		if _, ok := l.Begin(lanIP); !ok {
			t.Fatalf("Begin refused before failure that should lock for %v", w)
		}
		if got := l.Finish(lanIP, loginlimit.Failed); got != w {
			t.Fatalf("Finish lockedFor = %v, want %v", got, w)
		}
		mustBlock(t, l, lanIP, w)
		clk.Advance(w)
	}
	if loginlimit.MaxLockout != 5*time.Minute {
		t.Fatalf("MaxLockout = %v, want 5m", loginlimit.MaxLockout)
	}
}

func TestFinish_BelowThreshold_ReturnsNoLockout(t *testing.T) {
	l, _ := newLimiter(0)
	l.Begin(lanIP)
	if got := l.Finish(lanIP, loginlimit.Failed); got != 0 {
		t.Fatalf("lockedFor = %v, want 0", got)
	}
}

func TestSucceeded_ResetsCount(t *testing.T) {
	l, _ := newLimiter(0)
	failN(t, l, lanIP, loginlimit.Threshold-1)
	attempt(l, lanIP, loginlimit.Succeeded)
	failN(t, l, lanIP, loginlimit.Threshold-1)
	mustAllow(t, l, lanIP)
}

// 照合まで行かなかった要求(新しい値の規則違反等)は数えない。
func TestNotVerified_IsNotCounted(t *testing.T) {
	l, _ := newLimiter(0)
	for i := 0; i < loginlimit.Threshold*2; i++ {
		attempt(l, lanIP, loginlimit.NotVerified)
	}
	failN(t, l, lanIP, loginlimit.Threshold-1)
	mustAllow(t, l, lanIP)
}

func TestFinish_CountsPerIP(t *testing.T) {
	l, _ := newLimiter(0)
	failN(t, l, lanIP, loginlimit.Threshold)
	mustBlock(t, l, lanIP, loginlimit.BaseLockout)
	mustAllow(t, l, "192.168.1.21")
}

// ★IPv6 は /64 で束ねる(同じ /64 の中でアドレスを回し替えても逃れられない。レビュー 中-2)。
func TestFinish_IPv6IsGroupedBy64(t *testing.T) {
	l, _ := newLimiter(0)
	for i := 1; i <= loginlimit.Threshold; i++ {
		ip := fmt.Sprintf("2001:db8:1:2::%x", i)
		if !attempt(l, ip, loginlimit.Failed) {
			t.Fatalf("failure #%d refused", i)
		}
	}
	mustBlock(t, l, "2001:db8:1:2:ffff::1", loginlimit.BaseLockout)
	mustAllow(t, l, "2001:db8:1:3::1")
}

// ループバックは数えない(§9.4-2 の決定 (a))。
func TestFinish_LoopbackIsNotCounted(t *testing.T) {
	for _, ip := range []string{"127.0.0.1", "127.0.0.53", "::1", "::ffff:127.0.0.1"} {
		t.Run(ip, func(t *testing.T) {
			l, _ := newLimiter(0)
			failN(t, l, ip, loginlimit.Threshold*3)
			mustAllow(t, l, ip)
		})
	}
}

// ★同時に送られた照合は、閾値までに残っている回数しか始められない(レビュー 高-1)。
func TestBegin_ConcurrentAttemptsAreCappedByRemainingBudget(t *testing.T) {
	l, _ := newLimiter(0)
	failN(t, l, lanIP, 2)

	allowed := 0
	for i := 0; i < 100; i++ {
		if _, ok := l.Begin(lanIP); ok {
			allowed++
		}
	}
	if want := loginlimit.Threshold - 2; allowed != want {
		t.Fatalf("concurrent Begin allowed %d, want %d", allowed, want)
	}
	wait, ok := l.Begin(lanIP)
	if ok || wait != loginlimit.BusyRetry {
		t.Fatalf("Begin while budget is used = (%v, %v), want (%v, false)", wait, ok, loginlimit.BusyRetry)
	}
	for i := 0; i < allowed; i++ {
		l.Finish(lanIP, loginlimit.Failed)
	}
	mustBlock(t, l, lanIP, loginlimit.BaseLockout)
}

// ★待ちが明けた直後は 1 件ずつしか照合へ入れない。
func TestBegin_AfterUnlock_OneAtATime(t *testing.T) {
	l, clk := newLimiter(0)
	failN(t, l, lanIP, loginlimit.Threshold)
	clk.Advance(loginlimit.BaseLockout)

	if _, ok := l.Begin(lanIP); !ok {
		t.Fatal("first Begin after unlock was refused")
	}
	if wait, ok := l.Begin(lanIP); ok || wait != loginlimit.BusyRetry {
		t.Fatalf("second Begin after unlock = (%v, %v), want busy", wait, ok)
	}
}

// ★goroutine から同時に叩いても、照合に入れた数は閾値を超えない(-race でも回す)。
func TestBegin_ParallelGoroutines(t *testing.T) {
	l, _ := newLimiter(0)
	var mu sync.Mutex
	allowed := 0
	var wg sync.WaitGroup
	start := make(chan struct{})
	for i := 0; i < 200; i++ {
		wg.Add(1)
		go func() {
			defer wg.Done()
			<-start
			if _, ok := l.Begin(lanIP); ok {
				mu.Lock()
				allowed++
				mu.Unlock()
				time.Sleep(time.Millisecond) // 照合の時間の代わり
				l.Finish(lanIP, loginlimit.Failed)
			}
		}()
	}
	close(start)
	wg.Wait()
	if allowed > loginlimit.Threshold {
		t.Fatalf("allowed %d verifications in parallel, want <= %d", allowed, loginlimit.Threshold)
	}
}

// 最後の失敗から ForgetAfter が経てば記録が消え、数え直しになる。
func TestFinish_ForgetsAfterQuietPeriod(t *testing.T) {
	l, clk := newLimiter(0)
	failN(t, l, lanIP, loginlimit.Threshold-1)
	clk.Advance(loginlimit.ForgetAfter)
	failN(t, l, lanIP, loginlimit.Threshold-1) // 数え直しなので、まだ締め出されない
	mustAllow(t, l, lanIP)
}

// 上限に達したら、締め出し中でない記録のうち最も古いものから捨てる(締め出し中の記録は後回し)。
func TestBegin_EvictsUnlockedBeforeLocked(t *testing.T) {
	const max = 3
	l, clk := newLimiter(max)

	failN(t, l, "10.0.0.1", loginlimit.Threshold) // 最も古いが締め出し中
	clk.Advance(time.Second)
	failN(t, l, "10.0.0.2", 1)
	clk.Advance(time.Second)
	failN(t, l, "10.0.0.3", 1)
	clk.Advance(time.Second)
	failN(t, l, "10.0.0.4", loginlimit.Threshold-1) // 上限 → 10.0.0.2 が捨てられる

	mustBlock(t, l, "10.0.0.1", loginlimit.BaseLockout-3*time.Second)
	// 10.0.0.4 は捨てられていない(あと 1 回で締め出し)。
	failN(t, l, "10.0.0.4", 1)
	mustBlock(t, l, "10.0.0.4", loginlimit.BaseLockout)
}

func TestBegin_EvictsLockedWhenNothingElse(t *testing.T) {
	const max = 2
	l, clk := newLimiter(max)

	failN(t, l, "10.0.0.1", loginlimit.Threshold)
	clk.Advance(time.Second)
	failN(t, l, "10.0.0.2", loginlimit.Threshold)
	clk.Advance(time.Second)
	failN(t, l, "10.0.0.3", 1) // 上限 → 最も古い締め出し中の 10.0.0.1 が捨てられる

	mustAllow(t, l, "10.0.0.1")
	mustBlock(t, l, "10.0.0.2", loginlimit.BaseLockout-time.Second)
}

// 捨ててよい記録(ForgetAfter が経った)は先に捨てる。
func TestBegin_EvictsForgettableFirst(t *testing.T) {
	const max = 2
	l, clk := newLimiter(max)

	failN(t, l, "10.0.0.1", 1)
	clk.Advance(loginlimit.ForgetAfter)
	failN(t, l, "10.0.0.2", loginlimit.Threshold) // 新しい方は締め出し中
	failN(t, l, "10.0.0.3", 1)                    // 上限 → 捨ててよい 10.0.0.1 だけが捨てられる

	mustBlock(t, l, "10.0.0.2", loginlimit.BaseLockout)
}
