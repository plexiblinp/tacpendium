package usersession

import "github.com/labstack/echo/v4"

// RegisterRoutes は利用者のセッションのルートを登録する。
//
// ★消す API は作らない。選び直しは PUT で置き換える(同じブラウザの全タブが切り替わる)。
func RegisterRoutes(g *echo.Group, h *Handler) {
	g.GET("/session/user", h.Get)
	g.PUT("/session/user", h.Put)
}
