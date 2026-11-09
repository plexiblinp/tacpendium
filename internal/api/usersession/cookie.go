package usersession

import (
	"net/http"

	"github.com/labstack/echo/v5"

	mw "github.com/plexiblinp/tacpendium/internal/api/middleware"
)

// issueUserSession は利用者のセッション Cookie を応答へ載せる。
//
// 属性は簡易パスワードの Cookie(internal/api/auth/cookie.go)と揃える:
//   - HttpOnly: JavaScript から読めなくする(画面は Cookie を触らない)。
//   - SameSite=Strict: 外部サイト起点のリクエストで送られない(DES-002 §4.4)。
//   - Path=/: /api/* へ送る。
//   - Secure: 付けない。LAN 構成は平文 HTTP であり(DES-002 §3)、付けると保存されない。
//   - MaxAge 0: ブラウザを閉じるまで。サーバ側はメモリに持つため再起動で失効する。
func issueUserSession(c *echo.Context, sessionID string) {
	c.SetCookie(&http.Cookie{
		Name:     mw.UserSessionCookieName,
		Value:    sessionID,
		Path:     "/",
		HttpOnly: true,
		SameSite: http.SameSiteStrictMode,
	})
}
