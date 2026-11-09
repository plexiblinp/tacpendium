package middleware

import (
	"github.com/labstack/echo/v5"
)

// セキュリティヘッダの名前と値(M53-02 / 開発者決定 §9.4-2 (a) ・§9.4-3 (c))。
const (
	headerXContentTypeOptions = "X-Content-Type-Options"
	headerXFrameOptions       = "X-Frame-Options"
	headerCSP                 = "Content-Security-Policy"
	headerCSPReportOnly       = "Content-Security-Policy-Report-Only"

	// valueNoSniff はブラウザに Content-Type の推測をさせない。
	valueNoSniff = "nosniff"
	// valueFrameDeny は古いブラウザ向けのクリックジャッキング対策(どの枠にも入れさせない)。
	valueFrameDeny = "DENY"
	// valueCSPFrameAncestors は新しいブラウザ向けのクリックジャッキング対策。
	// ★Report-Only の CSP では frame-ancestors が効かないため、この 1 指令だけを強制の CSP で出す(§9.4-3 (c))。
	// ★本アプリは自分を iframe で開く画面を持たない(M53-02 §3.3-6 の実査)。
	valueCSPFrameAncestors = "frame-ancestors 'none'"
	// valueCSPReportOnly は CSP 本体。★Report-Only ＝止めずにブラウザのコンソールへ報告するだけ
	// (送り先は持たない)。強制は報告を見てから別の手番(M53-02 §1.3)。
	// 'self' を基本に、実査(§3.3-6)で要ると分かったものだけ足した:
	//   - style-src 'unsafe-inline' … sonner ・Radix(react-remove-scroll)が実行時に <style> を差し込む
	//   - img-src data: blob: ・connect-src data: blob: … 画像 ・PDF の書き出し(html-to-image)と
	//     ダウンロードの blob: URL
	//   - font-src data: … html-to-image がフォントを data: で埋め込む
	valueCSPReportOnly = "default-src 'self'; script-src 'self'; " +
		"style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; " +
		"connect-src 'self' data: blob:; font-src 'self' data:; " +
		"object-src 'none'; base-uri 'self'; form-action 'self'"
)

// SecurityHeaders は全応答に基本のセキュリティヘッダを付けるミドルウェアを返す(M53-02)。
//
//   - X-Content-Type-Options: nosniff
//   - X-Frame-Options: DENY ＋ Content-Security-Policy: frame-ancestors 'none'(両方＝§9.4-3 (c))
//   - Content-Security-Policy-Report-Only: CSP 本体(§9.4-2 (a))
//
// ★cmd/tacpendium/http_chain.go は e.Use の先頭に置く。⇒ 拒否(host_not_allowed ・cross_origin_rejected ・401)や
// エラー応答にも付く。★next の前に付ける(ハンドラが応答を書いた後ではヘッダを足せない)。
// ★新規依存を足さないため Echo の middleware.Secure は使わない(同パッケージは v4 ・v5 とも golang.org/x/time を引き込む)。
func SecurityHeaders() echo.MiddlewareFunc {
	return func(next echo.HandlerFunc) echo.HandlerFunc {
		return func(c *echo.Context) error {
			h := c.Response().Header()
			h.Set(headerXContentTypeOptions, valueNoSniff)
			h.Set(headerXFrameOptions, valueFrameDeny)
			h.Set(headerCSP, valueCSPFrameAncestors)
			h.Set(headerCSPReportOnly, valueCSPReportOnly)
			return next(c)
		}
	}
}
