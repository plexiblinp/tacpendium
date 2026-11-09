package character

import "github.com/labstack/echo/v5"

// RegisterRoutes はキャラクター API のルートを Echo グループに登録する。
func RegisterRoutes(g *echo.Group, h *Handler) {
	g.GET("/games/:gameId/characters", h.List)
}
