package loginlimit

import (
	"net"
	"sync"
	"time"
)

// 数え方の値(M53-03 §9.4-1 の開発者の決定。2026-10-21)。
const (
	// Threshold は受け付けなくなるまでの、続けた失敗の回数。
	Threshold = 5
	// BaseLockout は Threshold 回目の失敗で受け付けない時間。
	// 待ちが明けた後も失敗が続けば、失敗 1 回ごとに 2 倍にする。
	BaseLockout = 30 * time.Second
	// MaxLockout は受け付けない時間の上限(30→60→120→240→300 秒で頭打ち)。
	// ★セルフホストのアプリであり、打ち間違えた本人が長く待たされないよう狭くしてある。
	MaxLockout = 5 * time.Minute
	// BusyRetry は照合の枠が埋まっている(同じ相手からの照合が同時に走っている)ときの待ち時間。
	BusyRetry = time.Second
)

// 記録の持ち方の値(製造判断＝M53-03 指示書 §4.2「上限 ・捨て方は製造が示す」)。
const (
	// ForgetAfter は記録を捨てるまでの時間。最後の失敗からこれだけ経ち、待ちも明けていれば
	// 記録を捨てる(＝数え直しになる)。★上限の待ち(5 分)より十分長くし、待ち明けの直後に
	// 数え直しにならないようにした。
	ForgetAfter = 15 * time.Minute
	// MaxEntries は持つ記録(相手)の数の上限。超えたら古いものから捨てる。
	// ★LAN の端末の数より十分大きく、1 件数十バイトなので 4096 件でも数百 KB に収まる。
	MaxEntries = 4096
	// ipv6PrefixBits は IPv6 の相手を束ねる長さ。★LAN の端末は自分の /64 の中でアドレスを
	// 自由に増やせるため、アドレスごとに数えると回し替えで逃れられる(M53-03 レビュー 中-2)。
	ipv6PrefixBits = 64
)

// Outcome は照合の結果(Finish へ渡す)。
type Outcome int

const (
	// Failed はパスワードが違った(数える)。
	Failed Outcome = iota
	// Succeeded はパスワードが合った(数を 0 に戻す)。
	Succeeded
	// NotVerified は照合まで行かなかった(新しい値の規則違反 ・保存の失敗等。数えない)。
	NotVerified
)

// Options は Limiter の生成時の口。
type Options struct {
	// Now は時刻の口(テスト用)。nil なら time.Now。
	Now func() time.Time
	// MaxEntries は記録の数の上限(テスト用)。0 なら MaxEntries。
	MaxEntries int
}

// entry は 1 つの相手の記録。
type entry struct {
	failures    int
	inflight    int
	lastFailure time.Time
	lockedUntil time.Time
}

// Limiter は照合の失敗を相手(IPv4 はアドレス、IPv6 は /64)ごとに数える。並行に呼んでよい。
//
// ★照合は Begin と Finish で挟む。Begin は「照合を始めてよいか」を、走っている照合の数も
// 含めて判定する(M53-03 レビュー 高-1)。⇒ 待ちが明けた瞬間に同じ相手から大量に同時に送っても、
// 照合に入れるのは「閾値までに残っている回数」だけである(待ち明けの後は 1 件ずつ)。
//
// ★goroutine を持たない。古い記録は記録を足すときに捨てる(Close が要らず、テストで待たない)。
type Limiter struct {
	now        func() time.Time
	maxEntries int

	mu      sync.Mutex
	entries map[string]*entry
}

// New は Limiter を生成する。
func New(opts Options) *Limiter {
	l := &Limiter{
		now:        opts.Now,
		maxEntries: opts.MaxEntries,
		entries:    make(map[string]*entry),
	}
	if l.now == nil {
		l.now = time.Now
	}
	if l.maxEntries <= 0 {
		l.maxEntries = MaxEntries
	}
	return l
}

// Begin は ip からの照合を今始めてよいかを返す。始めてよくないなら、待つ時間も返す。
//
// ★ok が true なら、呼び手は照合の後に必ず Finish を 1 回呼ぶこと(走っている照合の数を戻すため)。
// ★ok が false なら照合をしてはならない(正しいパスワードでも照合すると、応答の違いで正解が分かる)。
// Finish も呼ばない。
func (l *Limiter) Begin(ip string) (wait time.Duration, ok bool) {
	if isLoopback(ip) {
		return 0, true
	}
	key := keyOf(ip)
	l.mu.Lock()
	defer l.mu.Unlock()
	now := l.now()

	e, found := l.entries[key]
	if found && l.forgettable(e, now) {
		delete(l.entries, key)
		found = false
	}
	if found {
		if now.Before(e.lockedUntil) {
			return e.lockedUntil.Sub(now), false
		}
		if e.inflight >= budget(e.failures) {
			return BusyRetry, false
		}
	} else {
		if len(l.entries) >= l.maxEntries {
			l.evict(now)
		}
		e = &entry{}
		l.entries[key] = e
	}
	e.inflight++
	return 0, true
}

// Finish は Begin で始めた照合の結果を記録する。Failed が Threshold 回続いたら受け付けない時間を設け、
// その長さを返す(設けなかったら 0。呼び手がログへ残すため)。
func (l *Limiter) Finish(ip string, outcome Outcome) (lockedFor time.Duration) {
	if isLoopback(ip) {
		return 0
	}
	key := keyOf(ip)
	l.mu.Lock()
	defer l.mu.Unlock()

	e, found := l.entries[key]
	if !found {
		// Begin で作った記録は inflight > 0 の間は捨てない。ここへ来るのは Succeeded で消えた後だけである。
		if outcome != Failed {
			return 0
		}
		e = &entry{inflight: 1}
		l.entries[key] = e
	}
	if e.inflight > 0 {
		e.inflight--
	}

	switch outcome {
	case Succeeded:
		delete(l.entries, key)
	case Failed:
		now := l.now()
		e.failures++
		e.lastFailure = now
		if e.failures >= Threshold {
			lockedFor = lockout(e.failures)
			e.lockedUntil = now.Add(lockedFor)
		}
	case NotVerified:
		if e.failures == 0 && e.inflight == 0 {
			delete(l.entries, key)
		}
	}
	return lockedFor
}

// budget は、待ちが明けているときに同時に照合へ入れる数である。
// 閾値までに残っている回数。閾値に達した後(待ち明け)は 1 件ずつ。
func budget(failures int) int {
	if failures < Threshold {
		return Threshold - failures
	}
	return 1
}

// forgettable は e を捨ててよいか(照合が走っておらず、最後の失敗から ForgetAfter が経ち、待ちも明けている)。
func (l *Limiter) forgettable(e *entry, now time.Time) bool {
	return e.inflight == 0 &&
		!now.Before(e.lastFailure.Add(ForgetAfter)) &&
		!now.Before(e.lockedUntil)
}

// evict は記録の数を上限より 1 つ少なくする。呼び手が mu を持つ。
//
// 捨てる順＝(1) 捨ててよい記録 → (2) 締め出し中でない記録のうち最後の失敗が最も古いもの →
// (3) 締め出し中の記録のうち最も古いもの。★照合が走っている記録は捨てない(全部が走っているなら
// 上限を一時的に超えるのを許す)。
func (l *Limiter) evict(now time.Time) {
	for key, e := range l.entries {
		if l.forgettable(e, now) {
			delete(l.entries, key)
		}
	}
	for len(l.entries) >= l.maxEntries {
		key, ok := l.oldest(now, false)
		if !ok {
			key, ok = l.oldest(now, true)
		}
		if !ok {
			return
		}
		delete(l.entries, key)
	}
}

// oldest は捨てる候補(照合が走っていない記録のうち、最後の失敗が最も古いもの)を返す。
// locked が false なら締め出し中でない記録だけ、true なら締め出し中の記録だけを見る。
func (l *Limiter) oldest(now time.Time, locked bool) (string, bool) {
	var oldestKey string
	var oldest time.Time
	found := false
	for key, e := range l.entries {
		if e.inflight > 0 || now.Before(e.lockedUntil) != locked {
			continue
		}
		if !found || e.lastFailure.Before(oldest) {
			oldestKey, oldest, found = key, e.lastFailure, true
		}
	}
	return oldestKey, found
}

// lockout は failures 回目(Threshold 以上)の失敗で受け付けない時間を返す。
func lockout(failures int) time.Duration {
	d := BaseLockout
	for i := Threshold; i < failures && d < MaxLockout; i++ {
		d *= 2
	}
	if d > MaxLockout {
		return MaxLockout
	}
	return d
}

// keyOf は数える単位を返す。IPv4 はアドレスそのもの、IPv6 は /64 で束ねる。読めない値はそのまま。
func keyOf(ip string) string {
	parsed := net.ParseIP(ip)
	if parsed == nil {
		return ip
	}
	if v4 := parsed.To4(); v4 != nil {
		return v4.String()
	}
	return parsed.Mask(net.CIDRMask(ipv6PrefixBits, 128)).String() + "/64"
}

// isLoopback は ip がループバック(127.0.0.0/8 ・::1)かを返す。読めない値はループバックとしない。
func isLoopback(ip string) bool {
	parsed := net.ParseIP(ip)
	return parsed != nil && parsed.IsLoopback()
}
