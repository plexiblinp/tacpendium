package user

import "github.com/labstack/echo/v5"

// RegisterRoutes は user API のルートを登録する。
//
// ★DELETE は M61-01 で足した(M22-02 §9.2-4 は「タグ ・プリセットが CASCADE で消えるため作らない」と
// していた)。tags / presets ・player_compare_sessions(M67-01)が ON DELETE CASCADE で users を参照
// しており、消すとその人のタグ ・プリセット ・他プレイヤー比較の記録も消える(サービスが明示的に消す。
// CASCADE は二重の保険)。⇒ 何が消えるかを先に見せる口(deletion-preview)と対で置く。
// ★debug ビルドの DELETE /api/debug/users/:id(E2E の後始末)は別物であり、残してある。
func RegisterRoutes(g *echo.Group, h *Handler) {
	g.GET("/users", h.List)
	g.POST("/users", h.Create)
	g.PATCH("/users/:id", h.Update)
	g.GET("/users/:id/deletion-preview", h.DeletionPreview)
	g.DELETE("/users/:id", h.Delete)
}
