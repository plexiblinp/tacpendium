package user

import (
	"errors"
	"log/slog"
	"net/http"
	"strconv"

	"github.com/labstack/echo/v5"

	mw "github.com/plexiblinp/tacpendium/internal/api/middleware"
	"github.com/plexiblinp/tacpendium/internal/model"
	backupsvc "github.com/plexiblinp/tacpendium/internal/service/backup"
	usersvc "github.com/plexiblinp/tacpendium/internal/service/user"
)

// M61-01: 利用者の完全削除の 2 経路。
//
// ★「自分自身」はサーバーで判定する＝要求のセッションの利用者(mw.RequireUserID＝usersession の
// Resolve の結果)と消す id を比べる。2 人以上でセッションが無ければ 428 current_user_required
// (利用者のスコープを持つ他の API と同じ)。

func parseUserID(c *echo.Context) (int64, bool) {
	id, err := strconv.ParseInt(c.Param("id"), 10, 64)
	if err != nil || id <= 0 {
		return 0, false
	}
	return id, true
}

// DeletionPreview は GET /api/users/:id/deletion-preview を処理する。
//
// 応答は 200 { tags, myCombos, presets, playerCompareSessions, deletable, reason }
// (playerCompareSessions は M67-01 §4.4 で足した＝その人の他プレイヤー比較の記録の件数)。reason は消せないときだけ
// "self" / "last_user" / "default_preset"(消せるときは null)。
func (h *Handler) DeletionPreview(c *echo.Context) error {
	id, ok := parseUserID(c)
	if !ok {
		return c.JSON(http.StatusBadRequest, model.NewAPIError("invalid_id", "invalid id"))
	}
	actorID, uerr := mw.RequireUserID(c)
	if uerr != nil {
		return mw.RespondUserError(c, uerr)
	}
	p, err := h.svc.DeletionPreview(c.Request().Context(), actorID, id)
	if err != nil {
		return h.writeServiceError(c, err, "user deletion preview")
	}
	return c.JSON(http.StatusOK, toDeletionPreviewResponse(p))
}

// Delete は DELETE /api/users/:id を処理する。成功は 204(本体無し)。
//
// ★消す直前にスナップショット(手動バックアップ)を取る(M61-01 §9.4-2 の決定)。
// 取れなければ消さない＝500 backup_failed。リストアの再起動待ちなら 409 restore_in_progress。
func (h *Handler) Delete(c *echo.Context) error {
	id, ok := parseUserID(c)
	if !ok {
		return c.JSON(http.StatusBadRequest, model.NewAPIError("invalid_id", "invalid id"))
	}
	actorID, uerr := mw.RequireUserID(c)
	if uerr != nil {
		return mw.RespondUserError(c, uerr)
	}
	if err := h.svc.Delete(c.Request().Context(), actorID, id); err != nil {
		return h.writeDeleteError(c, err)
	}
	return c.NoContent(http.StatusNoContent)
}

func (h *Handler) writeDeleteError(c *echo.Context, err error) error {
	switch {
	case errors.Is(err, usersvc.ErrDeleteSelf):
		return c.JSON(http.StatusConflict, model.NewAPIError(model.ErrorCodeUserDeleteSelf,
			"現在のユーザーは削除できません"))
	case errors.Is(err, usersvc.ErrDeleteLastUser):
		return c.JSON(http.StatusConflict, model.NewAPIError(model.ErrorCodeUserDeleteLastUser,
			"最後の 1 人の利用者は削除できません"))
	case errors.Is(err, usersvc.ErrDeleteDefaultPreset):
		return c.JSON(http.StatusConflict, model.NewAPIError(model.ErrorCodeUserDeleteDefaultPreset,
			"この利用者のプリセットが既定のプリセットに設定されています。設定で既定のプリセットを変えてから削除してください"))
	case errors.Is(err, backupsvc.ErrRestartPending):
		return c.JSON(http.StatusConflict, model.NewAPIError(model.ErrorCodeRestoreInProgress,
			"リストアのため再起動しています"))
	case errors.Is(err, usersvc.ErrSnapshotFailed):
		slog.ErrorContext(c.Request().Context(), "delete user snapshot", slog.String("err", err.Error()))
		return c.JSON(http.StatusInternalServerError, model.NewAPIError(model.ErrorCodeBackupFailed,
			"削除の前のバックアップを保存できなかったため、削除しませんでした"))
	default:
		return h.writeServiceError(c, err, "delete user")
	}
}

// DeletionPreviewResponse は GET /api/users/:id/deletion-preview の応答 DTO。
// ★PlayerCompareSessions は M67-01 §4.4 で足した(その人の他プレイヤー比較の記録の件数)。
type DeletionPreviewResponse struct {
	Tags                  int     `json:"tags"`
	MyCombos              int     `json:"myCombos"`
	Presets               int     `json:"presets"`
	PlayerCompareSessions int     `json:"playerCompareSessions"`
	Deletable             bool    `json:"deletable"`
	Reason                *string `json:"reason"`
}

func toDeletionPreviewResponse(p *model.UserDeletionPreview) DeletionPreviewResponse {
	return DeletionPreviewResponse{
		Tags:                  p.Tags,
		MyCombos:              p.MyCombos,
		Presets:               p.Presets,
		PlayerCompareSessions: p.PlayerCompareSessions,
		Deletable:             p.Deletable,
		Reason:                p.Reason,
	}
}
