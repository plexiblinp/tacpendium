//go:build debug

package debug

import (
	"net/http"

	"github.com/labstack/echo/v5"

	punishrepo "github.com/plexiblinp/tacpendium/internal/repository/punish"
)

// seedLegacyPunishRequest は SeedLegacyPunish の要求(POST /api/combo-punishes と同じ形)。
type seedLegacyPunishRequest struct {
	ComboID        int64   `json:"comboId"`
	OpponentMoveID int64   `json:"opponentMoveId"`
	Note           *string `json:"note"`
}

// SeedLegacyPunish は「既存の通常版の採用」を 1 行入れる(M43-10)。
//
// POST /api/debug/combo-punishes/legacy
//
// ★M43-10 で POST /api/combo-punishes はパニッシュカウンター版のコンボしか採用しなくなった
// (VAL-C17)。一方で M43-10 より前に作られた通常版 ・カウンターヒット等の採用の行は DB に残り、
// マイリストの第 3 セクション(区分を判定できない反撃・変換の入力キュー)として今も扱う
// (指示書 §9.4-1 (a))。⇒ その状態を E2E から作る口が要る。
// ★hit_type を見ずに書く。SQL は採用の API と同じ repo.AddPunish を使う(行の形を揃える)。
// ★本番ビルドには存在しない(routes_noop.go が何も登録しない)。
func (h *Handler) SeedLegacyPunish(c *echo.Context) error {
	var req seedLegacyPunishRequest
	if err := c.Bind(&req); err != nil {
		return echo.NewHTTPError(http.StatusBadRequest, "invalid body")
	}
	if req.ComboID <= 0 || req.OpponentMoveID <= 0 {
		return echo.NewHTTPError(http.StatusBadRequest, "comboId / opponentMoveId must be positive")
	}
	if err := punishrepo.New(h.db).AddPunish(c.Request().Context(), req.ComboID, req.OpponentMoveID, req.Note); err != nil {
		return echo.NewHTTPError(http.StatusInternalServerError, err.Error())
	}
	return c.NoContent(http.StatusNoContent)
}
