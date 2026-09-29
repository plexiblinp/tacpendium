package backup

import "github.com/labstack/echo/v4"

// RegisterRoutes は Echo の /api グループに手動バックアップ・リストアのルートを登録する。
func RegisterRoutes(g *echo.Group, h *Handler) {
	g.GET("/backups", h.List)
	g.POST("/backups", h.Create)
	g.POST("/backups/restore", h.Restore)
}
