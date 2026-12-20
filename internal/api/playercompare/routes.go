package playercompare

import "github.com/labstack/echo/v5"

// RegisterRoutes は他プレイヤー比較の API のルートを Echo グループに登録する(M67-01)。
//
// ★/compare ・/api/compare 系はコンボ比較が使っている。本機能は /player-compare に置く
// (M67-RESEARCH-01 §6 F1 の名前の衝突)。
func RegisterRoutes(g *echo.Group, h *Handler) {
	g.GET("/player-compare/sessions", h.List)
	g.POST("/player-compare/sessions", h.Create)
	g.GET("/player-compare/sessions/:id", h.Get)
	g.PUT("/player-compare/sessions/:id", h.Replace)
	g.DELETE("/player-compare/sessions/:id", h.Delete)
}
