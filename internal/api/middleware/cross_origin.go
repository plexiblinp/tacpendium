package middleware

import (
	"net/http"

	"github.com/labstack/echo/v4"

	"github.com/plexiblinp/tacpendium/internal/model"
)

// messageCrossOriginRejected は 403 cross_origin_rejected の診断文(画面は code から文面を組む)。
const messageCrossOriginRejected = "他のサイトのページからの書き込みは受け付けません"

// CrossOrigin は、他のサイトのページから利用者のブラウザ経由で送られた書き込み系の要求を
// 403 cross_origin_rejected で拒むミドルウェアを返す(M42-06 / CHANGE-250)。
// ★main.go は e.Use で全経路に掛ける(/api に限らない。静的配信は GET だけなので当たらない)。
//
// 判定は標準ライブラリの net/http.CrossOriginProtection に任せる(新規依存なし):
//   - GET ・HEAD ・OPTIONS は常に通す(★GET で利用者の入力を書く経路を持たない前提。
//     ★例外: GET /api/combos/:id/recipe はキャッシュの取りこぼしで combos.recipe_cache と
//     combos.updated_at を書く＝派生キャッシュの埋め直しであり、利用者の入力は変わらない)
//   - Sec-Fetch-Site が same-origin ／ none なら通し、それ以外(cross-site ／ same-site)は拒む
//   - Sec-Fetch-Site が無ければ Origin のホストを要求の Host と照合し、違えば拒む
//   - どちらも無ければ通す(Origin を送らない curl 相当の復旧経路＝DES-002 §8.2 歯止め b、
//     Playwright の request 等)
//
// ★通るもの: 同じアプリの画面(127.0.0.1 ／ localhost)・LAN の IP で開いた画面
// (Origin と Host が同じ。IP が副 NIC でも同じ)・Vite の dev ／ preview の proxy
// (changeOrigin:false で Host と Origin が揃ったまま届く)。★許可 Origin の一覧(CORS)とは独立している。
//
// ★守れないもの: Origin も Sec-Fetch-Site も送らない古いブラウザ ／ DNS rebinding。
//
// ★拒んだ要求は next(認証 ・ハンドラ)へ入らない。⇒ 書き込みは起きない。
// ★CORS の後ろに置く(CORS が OPTIONS を 204 で早期に返すため、プリフライトはここへ来ない)。
func CrossOrigin() echo.MiddlewareFunc {
	protection := http.NewCrossOriginProtection()
	return func(next echo.HandlerFunc) echo.HandlerFunc {
		return func(c echo.Context) error {
			if err := protection.Check(c.Request()); err != nil {
				return c.JSON(http.StatusForbidden,
					model.NewAPIError(model.ErrorCodeCrossOriginRejected, messageCrossOriginRejected))
			}
			return next(c)
		}
	}
}
