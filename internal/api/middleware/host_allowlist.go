package middleware

import (
	"log/slog"
	"net"
	"net/http"
	"strconv"
	"strings"

	"github.com/labstack/echo/v5"

	"github.com/plexiblinp/tacpendium/internal/config"
	"github.com/plexiblinp/tacpendium/internal/model"
)

// messageHostNotAllowed は 403 host_not_allowed の本文(拒否された画面にそのまま出る＝利用者が直せる形で書く)。
const messageHostNotAllowed = "このアドレス(名前)で開くことは許可されていません。" +
	"PC では localhost か 127.0.0.1 で、LAN モードのスマホからは起動時に案内された LAN の IP で開いてください。" +
	"別の名前で開く必要があるときは、アプリを終了してから config.toml の [server] allowed_hosts に" +
	"その名前を書き、起動し直してください"

// maxLoggedHostLen は拒否ログに載せる Host の上限(引用した後の文字数)。
// ★Host は要求の送り手が自由に決める値である。⇒ 長さを切り、strconv.Quote で制御文字を潰してから載せる。
const maxLoggedHostLen = 256

// maxPortLen は Host のポート部の桁数の上限(65535 の 5 桁)。
const maxPortLen = 5

// HostAllowlistConfig は HostAllowlist の許可の一覧(M53-02)。
type HostAllowlistConfig struct {
	// Exact は完全一致で許可する名前・IP(小文字。IP は net.IP.String() の正規形)。
	Exact []string
	// Suffixes は先頭のワイルドカードで許可する名前の後ろ側("*." を除いた app.github.dev)。
	// ★前に 1 ラベル以上ある名前だけに当たる。
	Suffixes []string
	// ConfigPath は拒否ログで「どのファイルへ足すか」を示すための config.toml のパス。
	ConfigPath string
}

// HostAllowlist は、要求の Host(ポートを除いた名前)が許可の一覧に無い要求を
// 403 host_not_allowed で拒むミドルウェアを返す(M53-02 / DNS リバインディング対策)。
//
// ★なぜ要るか: 悪意あるサイトが自分の名前を 127.0.0.1 へ向け直すと、ブラウザから見て
// 「同じサイト」になり、Origin と Host が揃う。⇒ CrossOrigin(Sec-Fetch-Site ／ Origin と Host の
// 照合)は素通りする(cross_origin.go の「守れないもの」)。Host は攻撃者の名前のまま届くため、
// Host を一覧で見れば拒める。
//
// 判定:
//   - ポートは見ない(dev ・E2E では Vite のポートの Host が届く＝M53-02 §3.3-2 の実測)。
//   - 大文字小文字を区別しない。IP は正規形で比べる。
//   - 空の Host ・括弧の無い生の IPv6 ・数字でないポート ・末尾のドットは拒む。
//
// ★cmd/tacpendium/http_chain.go は e.Use で全経路に掛ける(API ・静的ファイル ・SPA の戻し ・/api/health)。
// ★CORS より前に置く(OPTIONS のプリフライトも拒む)。Logger より後に置く(拒否がアクセスログに残る)。
// ★拒んだ要求は next へ入らない。
func HostAllowlist(cfg HostAllowlistConfig) echo.MiddlewareFunc {
	exact := make(map[string]struct{}, len(cfg.Exact))
	for _, h := range cfg.Exact {
		exact[h] = struct{}{}
	}
	suffixes := make([]string, 0, len(cfg.Suffixes))
	for _, s := range cfg.Suffixes {
		suffixes = append(suffixes, "."+s)
	}
	return func(next echo.HandlerFunc) echo.HandlerFunc {
		return func(c *echo.Context) error {
			req := c.Request()
			if hostAllowed(req.Host, exact, suffixes) {
				return next(c)
			}
			slog.WarnContext(req.Context(), "http.host_rejected",
				slog.String("host", quoteForLog(req.Host)),
				slog.String("hint", "to open the app by this name, quit the app, add it to [server] allowed_hosts in config.toml, and start it again"),
				slog.String("config", cfg.ConfigPath),
				slog.String("request_id", RequestIDFromContext(c)),
			)
			return c.JSON(http.StatusForbidden,
				model.NewAPIError(model.ErrorCodeHostNotAllowed, messageHostNotAllowed))
		}
	}
}

// hostAllowed は Host ヘッダの値が許可の一覧に当たるかを返す。
func hostAllowed(rawHost string, exact map[string]struct{}, suffixes []string) bool {
	name, ok := hostnameOf(rawHost)
	if !ok {
		return false
	}
	if _, hit := exact[name]; hit {
		return true
	}
	if net.ParseIP(name) != nil {
		// ★IP にワイルドカードは当てない(".1" のような後ろ側の一致を作らない)。
		return false
	}
	for _, suf := range suffixes {
		// ★suf は "." 始まり。⇒ 「前に 1 ラベル以上あり、区切りの直後から一致」だけが当たる。
		// evilapp.github.dev.attacker.com は後ろが違うので当たらず、app.github.dev 自身は長さで外れる。
		if len(name) > len(suf) && strings.HasSuffix(name, suf) {
			return true
		}
	}
	return false
}

// hostnameOf は Host ヘッダの値からポートを除いた名前を取り出す(小文字。IP は正規形)。
// 形が正しくなければ ok=false を返す。
func hostnameOf(rawHost string) (string, bool) {
	h := strings.ToLower(rawHost)
	if h == "" {
		return "", false
	}
	if strings.HasPrefix(h, "[") {
		end := strings.IndexByte(h, ']')
		if end < 0 {
			return "", false
		}
		if rest := h[end+1:]; rest != "" && (!strings.HasPrefix(rest, ":") || !validPort(rest[1:])) {
			return "", false
		}
		ip := net.ParseIP(h[1:end])
		if ip == nil || ip.To4() != nil {
			return "", false
		}
		return ip.String(), true
	}
	name := h
	if i := strings.IndexByte(h, ':'); i >= 0 {
		if strings.Count(h, ":") > 1 {
			// 括弧の無い IPv6 は Host として不正(RFC 7230 §5.4 / RFC 3986 §3.2.2)。
			return "", false
		}
		name = h[:i]
		if !validPort(h[i+1:]) {
			return "", false
		}
	}
	if ip := net.ParseIP(name); ip != nil {
		return ip.String(), true
	}
	if !config.IsValidHostname(name) {
		return "", false
	}
	return name, true
}

// validPort はポート部が 1〜5 桁の数字かを返す(値の範囲は見ない。判定はポートを使わないため)。
func validPort(p string) bool {
	if p == "" || len(p) > maxPortLen {
		return false
	}
	for i := 0; i < len(p); i++ {
		if p[i] < '0' || p[i] > '9' {
			return false
		}
	}
	return true
}

// quoteForLog は要求由来の値をログへ載せてよい形にする(制御文字を潰し、長さを切る)。
func quoteForLog(v string) string {
	q := strconv.Quote(v)
	if len(q) > maxLoggedHostLen {
		return q[:maxLoggedHostLen] + "...(truncated)"
	}
	return q
}
