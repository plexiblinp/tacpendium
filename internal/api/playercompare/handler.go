// Package playercompare は他プレイヤー比較の記録(M67-01)の HTTP ハンドラを提供する。
//
// ★どの経路も利用者スコープ(mw.RequireUserID。決まらなければ 428)。他の利用者の記録は
// 存在しない記録と同じ 404 not_found を返す(存在を漏らさない＝タグと同じ)。
package playercompare

import (
	"errors"
	"log/slog"
	"net/http"
	"strconv"

	"github.com/labstack/echo/v5"

	mw "github.com/plexiblinp/tacpendium/internal/api/middleware"
	"github.com/plexiblinp/tacpendium/internal/model"
	pcrepo "github.com/plexiblinp/tacpendium/internal/repository/playercompare"
	pcsvc "github.com/plexiblinp/tacpendium/internal/service/playercompare"
)

// MessageNotFound は 404 not_found の文言。
const MessageNotFound = "プレイヤー比較の記録が見つかりません"

// Handler は他プレイヤー比較の API のハンドラ集合。
type Handler struct {
	service pcsvc.Service
}

// NewHandler は Handler を構築する。
func NewHandler(service pcsvc.Service) *Handler {
	return &Handler{service: service}
}

// List は今の利用者の記録の一覧を新しい順で返す(GET /api/player-compare/sessions)。
// クエリ: limit ・offset ・selfCharacterId(どれも任意。正の整数でない値は無視する＝コンボの一覧と同じ)。
func (h *Handler) List(c *echo.Context) error {
	userID, uerr := mw.RequireUserID(c)
	if uerr != nil {
		return mw.RespondUserError(c, uerr)
	}
	var f pcrepo.ListFilter
	if v, err := strconv.Atoi(c.QueryParam("limit")); err == nil {
		f.Limit = v
	}
	if v, err := strconv.Atoi(c.QueryParam("offset")); err == nil {
		f.Offset = v
	}
	if v, err := strconv.ParseInt(c.QueryParam("selfCharacterId"), 10, 64); err == nil && v > 0 {
		f.SelfCharacterID = &v
	}
	list, err := h.service.List(c.Request().Context(), userID, f)
	if err != nil {
		slog.ErrorContext(c.Request().Context(), "list player compare sessions", slog.String("err", err.Error()))
		return c.JSON(http.StatusInternalServerError, model.NewAPIError("internal_error", "プレイヤー比較の記録の一覧の取得中にサーバーエラーが発生しました"))
	}
	return c.JSON(http.StatusOK, list)
}

// Get は記録 1 件の全部を返す(GET /api/player-compare/sessions/:id)。
func (h *Handler) Get(c *echo.Context) error {
	userID, uerr := mw.RequireUserID(c)
	if uerr != nil {
		return mw.RespondUserError(c, uerr)
	}
	id, err := parseID(c)
	if err != nil {
		return c.JSON(http.StatusBadRequest, model.NewAPIError("invalid_id", err.Error()))
	}
	sess, err := h.service.Get(c.Request().Context(), userID, id)
	if err != nil {
		return h.writeError(c, "get player compare session", err)
	}
	return c.JSON(http.StatusOK, sess)
}

// Create は記録を作る(POST /api/player-compare/sessions)。201 で作った記録の全部を返す。
func (h *Handler) Create(c *echo.Context) error {
	userID, uerr := mw.RequireUserID(c)
	if uerr != nil {
		return mw.RespondUserError(c, uerr)
	}
	var in model.PlayerCompareSessionInput
	if err := c.Bind(&in); err != nil {
		return c.JSON(http.StatusBadRequest, model.NewAPIError("invalid_request", "リクエスト形式が不正です: "+err.Error()))
	}
	sess, err := h.service.Create(c.Request().Context(), userID, in)
	if err != nil {
		return h.writeError(c, "create player compare session", err)
	}
	return c.JSON(http.StatusCreated, sess)
}

// Replace は記録の中身を丸ごと置き換える(PUT /api/player-compare/sessions/:id)。
// 後の保存が勝つ(版は持たない)。200 で置き換えた後の全部を返す。
func (h *Handler) Replace(c *echo.Context) error {
	userID, uerr := mw.RequireUserID(c)
	if uerr != nil {
		return mw.RespondUserError(c, uerr)
	}
	id, err := parseID(c)
	if err != nil {
		return c.JSON(http.StatusBadRequest, model.NewAPIError("invalid_id", err.Error()))
	}
	var in model.PlayerCompareSessionInput
	if err := c.Bind(&in); err != nil {
		return c.JSON(http.StatusBadRequest, model.NewAPIError("invalid_request", "リクエスト形式が不正です: "+err.Error()))
	}
	sess, err := h.service.Replace(c.Request().Context(), userID, id, in)
	if err != nil {
		return h.writeError(c, "replace player compare session", err)
	}
	return c.JSON(http.StatusOK, sess)
}

// Delete は記録を物理削除する(DELETE /api/player-compare/sessions/:id)。204。
func (h *Handler) Delete(c *echo.Context) error {
	userID, uerr := mw.RequireUserID(c)
	if uerr != nil {
		return mw.RespondUserError(c, uerr)
	}
	id, err := parseID(c)
	if err != nil {
		return c.JSON(http.StatusBadRequest, model.NewAPIError("invalid_id", err.Error()))
	}
	if err := h.service.Delete(c.Request().Context(), userID, id); err != nil {
		return h.writeError(c, "delete player compare session", err)
	}
	return c.NoContent(http.StatusNoContent)
}

func (h *Handler) writeError(c *echo.Context, what string, err error) error {
	if errors.Is(err, pcsvc.ErrNotFound) {
		return c.JSON(http.StatusNotFound, model.NewAPIError("not_found", MessageNotFound))
	}
	var vErr *pcsvc.ValidationFailedError
	if errors.As(err, &vErr) {
		return c.JSON(http.StatusBadRequest, model.NewValidationFailedError(vErr.Result))
	}
	slog.ErrorContext(c.Request().Context(), what, slog.String("err", err.Error()))
	return c.JSON(http.StatusInternalServerError, model.NewAPIError("internal_error", "プレイヤー比較の記録の処理中にサーバーエラーが発生しました"))
}

func parseID(c *echo.Context) (int64, error) {
	id, err := strconv.ParseInt(c.Param("id"), 10, 64)
	if err != nil || id <= 0 {
		return 0, errors.New("ID は正の整数で指定してください")
	}
	return id, nil
}
