package usersession

import (
	"context"
	"errors"
	"log/slog"
	"net/http"

	"github.com/labstack/echo/v5"

	mw "github.com/plexiblinp/tacpendium/internal/api/middleware"
	"github.com/plexiblinp/tacpendium/internal/model"
	usersessionsvc "github.com/plexiblinp/tacpendium/internal/service/usersession"
)

// Service はハンドラが使うセッションの操作(internal/service/usersession.Service)。
type Service interface {
	Resolve(ctx context.Context, sessionID string) (int64, bool, error)
	Select(ctx context.Context, sessionID string, userID int64) (string, error)
}

// Handler は利用者のセッションのハンドラ。
type Handler struct {
	svc Service
}

// NewHandler は Handler を構築する。
func NewHandler(svc Service) *Handler {
	return &Handler{svc: svc}
}

// Get は GET /api/session/user を処理する。
//
// ★拒まない。決まらないときは userId: null を返し、画面が選択の画面を出す。
// 利用者が 1 人ならセッションが無くてもその 1 人を返す(FR502)。
func (h *Handler) Get(c *echo.Context) error {
	id, ok, err := h.svc.Resolve(c.Request().Context(), mw.UserSessionIDFrom(c))
	if err != nil {
		slog.ErrorContext(c.Request().Context(), "get session user", slog.String("err", err.Error()))
		return c.JSON(http.StatusInternalServerError,
			model.NewAPIError("internal_error", "サーバーエラーが発生しました"))
	}
	if !ok {
		return c.JSON(http.StatusOK, SessionUserResponse{})
	}
	return c.JSON(http.StatusOK, SessionUserResponse{UserID: &id})
}

// Put は PUT /api/session/user を処理する(選ぶ・選び直す)。
//
// ★既に Cookie があればそのセッションの利用者を置き換える⇒同じブラウザの全タブが
// 次の操作から切り替わる。★パスワードが無効でも Cookie を付ける(D-401 の撤回の範囲・
// M48-05 §9.4-1)。ただし付くのは利用者を明示的に選んだときだけである。
func (h *Handler) Put(c *echo.Context) error {
	var req SelectUserRequest
	if err := c.Bind(&req); err != nil {
		return c.JSON(http.StatusBadRequest,
			model.NewAPIError("invalid_request", "リクエスト形式が不正です: "+err.Error()))
	}
	if req.UserID <= 0 {
		return c.JSON(http.StatusBadRequest, model.NewAPIError("invalid_id", "invalid userId"))
	}

	sessionID, err := h.svc.Select(c.Request().Context(), mw.UserSessionIDFrom(c), req.UserID)
	if err != nil {
		if errors.Is(err, usersessionsvc.ErrUserNotFound) {
			return c.JSON(http.StatusNotFound,
				model.NewAPIError("user_not_found", "対象の利用者が見つかりません"))
		}
		slog.ErrorContext(c.Request().Context(), "select session user", slog.String("err", err.Error()))
		return c.JSON(http.StatusInternalServerError,
			model.NewAPIError("internal_error", "サーバーエラーが発生しました"))
	}
	issueUserSession(c, sessionID)
	id := req.UserID
	return c.JSON(http.StatusOK, SessionUserResponse{UserID: &id})
}
