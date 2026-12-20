//go:build debug

package debug

import (
	"net/http"
	"strconv"

	"github.com/labstack/echo/v5"
)

// firstUserID は migrations が入れる既定の利用者('default')。消させない。
const firstUserID = 1

// DeleteUser は利用者を 1 人消す(M48-05)。
//
// DELETE /api/debug/users/:id
//
// ★本番の利用者の削除は DELETE /api/users/:id(M61-01＝internal/api/user/delete.go)にある。
// あちらは自分自身 ・最後の 1 人 ・config の既定のプリセットがその人のカスタムプリセットを指す人を拒み、
// 消す前にスナップショットを取り、子を明示的に消す(recipe_cache のキーの掃除も含む)。
// 本経路はそれらを通さず users の行だけを消す、E2E の後始末の口である。外部キーの子は ON DELETE CASCADE が
// 消すが、recipe_cache のキーは掃除しない(改善レーン 束 16＝followup `debug-users-comment-stale-since-m61-01`)。
// E2E は users が spec の間で共有されるため、2 人目を作った spec が後始末に使う。
// あわせて「選んでいた利用者が DB から消えた」(リストアの後)状態を作るのにも使う。
// ★本番ビルドには存在しない(routes_noop.go が何も登録しない)。
// ★既定の利用者(id=1)は消させない。他の spec の前提(1 人)が崩れるため。
func (h *Handler) DeleteUser(c *echo.Context) error {
	id, err := strconv.ParseInt(c.Param("id"), 10, 64)
	if err != nil || id <= 0 {
		return echo.NewHTTPError(http.StatusBadRequest, "invalid id")
	}
	if id == firstUserID {
		return echo.NewHTTPError(http.StatusBadRequest, "the default user cannot be deleted")
	}
	res, err := h.db.ExecContext(c.Request().Context(), `DELETE FROM users WHERE id = ?`, id)
	if err != nil {
		return echo.NewHTTPError(http.StatusInternalServerError, err.Error())
	}
	if n, err := res.RowsAffected(); err == nil && n == 0 {
		return echo.NewHTTPError(http.StatusNotFound, "user not found")
	}
	return c.NoContent(http.StatusNoContent)
}
