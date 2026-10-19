package main

import (
	"fmt"
	"net"
	"net/http"
	"time"

	mw "github.com/plexiblinp/tacpendium/internal/api/middleware"
	"github.com/plexiblinp/tacpendium/internal/config"
)

// HTTP サーバのタイムアウト(M53-02 §4.3 / followup security-http-server-timeouts)。
// ★値と根拠は docs/progress/M53-02-completion-report.md の「タイムアウト」の節(実測)。
const (
	// serverReadHeaderTimeout は要求ヘッダを読み切るまでの上限。Slowloris(ヘッダを少しずつ送って
	// 接続を握り続ける)を切る。ブラウザ ・curl のヘッダは 1 往復で届くため短くてよい。
	serverReadHeaderTimeout = 5 * time.Second
	// serverReadTimeout は要求全体(本文を含む)を読み切るまでの上限。
	// ★取込は 1 ファイル 10 MiB ×複数を受ける。スマホから遅い回線で上げても切らない値にする。
	serverReadTimeout = 10 * time.Minute
	// serverWriteTimeout はヘッダを読み終えてから応答を書き切るまでの上限(ハンドラの処理時間を含む)。
	// ★CSV の書き出し(zip をメモリで組む)・手動バックアップ(VACUUM INTO ＋整合性検査)を切らない値にする。
	serverWriteTimeout = 10 * time.Minute
	// serverIdleTimeout は keep-alive の接続を次の要求まで待つ上限。
	serverIdleTimeout = 2 * time.Minute
)

// serverTimeouts は applyServerTimeouts が http.Server へ入れる値の組(テストで短い値を注入するため)。
type serverTimeouts struct {
	readHeader time.Duration
	read       time.Duration
	write      time.Duration
	idle       time.Duration
}

// defaultServerTimeouts は本番の値。
var defaultServerTimeouts = serverTimeouts{
	readHeader: serverReadHeaderTimeout,
	read:       serverReadTimeout,
	write:      serverWriteTimeout,
	idle:       serverIdleTimeout,
}

// applyServerTimeouts は Echo の内蔵 http.Server(e.Server)へタイムアウトを入れる(M53-02)。
// ★e.Start は e.Server の Timeout 群を書き換えない(Echo v4 の configureServer は Handler ・ErrorLog だけ)。
func applyServerTimeouts(s *http.Server, t serverTimeouts) {
	s.ReadHeaderTimeout = t.readHeader
	s.ReadTimeout = t.read
	s.WriteTimeout = t.write
	s.IdleTimeout = t.idle
}

// defaultAllowedHosts は Host の許可リストの既定(M53-02 §4.1 ・D-1129)。
// ★狭く保つ。足したい名前は config.toml の [server] allowed_hosts で足す(既定へ足さない)。
var defaultAllowedHosts = []string{"localhost", "127.0.0.1", "::1"}

// buildAllowedHosts は Host の許可リストを起動時に組む(M53-02)。
//   - 既定: localhost ・127.0.0.1 ・::1
//   - lan: 上記に加えて、起動時に見つけた私設 IPv4 の全部(0.0.0.0 で待つので副 NIC の IP でも届く。
//     開発者決定＝ListPrivateIPv4 の全部)。★起動後に IP が変わったら再起動が要る(CORS と同じ起動時確定)。
//   - 設定: [server] allowed_hosts(完全一致 ・先頭のワイルドカード)
//
// listIPs は netutil.ListPrivateIPv4 を差し替えるための引数(テスト用)。
// ★lan で IP が 1 つも無い場合は buildAllowedOrigins が先に起動を止める(本関数は空のまま進む)。
func buildAllowedHosts(mode string, cfgHosts []string, configPath string, listIPs func() ([]net.IP, error)) (mw.HostAllowlistConfig, error) {
	out := mw.HostAllowlistConfig{ConfigPath: configPath}
	out.Exact = append(out.Exact, defaultAllowedHosts...)
	if mode == "lan" {
		ips, err := listIPs()
		if err != nil {
			return mw.HostAllowlistConfig{}, fmt.Errorf("list LAN IPs: %w", err)
		}
		for _, ip := range ips {
			out.Exact = append(out.Exact, ip.String())
		}
	}
	for _, raw := range cfgHosts {
		name, wildcard, err := config.ParseAllowedHost(raw)
		if err != nil {
			// ★config.Load の validate が先に止めるため、ここへは来ない(念のため)。
			return mw.HostAllowlistConfig{}, fmt.Errorf("server.allowed_hosts %q: %w", raw, err)
		}
		if wildcard {
			out.Suffixes = append(out.Suffixes, name)
		} else {
			out.Exact = append(out.Exact, name)
		}
	}
	return out, nil
}
