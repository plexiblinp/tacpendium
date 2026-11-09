package backup

import (
	"errors"
	"log/slog"
	"net/http"
	"path/filepath"

	"github.com/labstack/echo/v5"

	"github.com/plexiblinp/tacpendium/internal/infra/snapshot"
	"github.com/plexiblinp/tacpendium/internal/model"
	backupsvc "github.com/plexiblinp/tacpendium/internal/service/backup"
)

// 本パッケージだけが返す汎用のエラーコード(画面は判定に使わない)。
const (
	codeListFailed           = "backup_list_failed"
	codeInvalidRequest       = "invalid_request"
	codeRestoreRequestFailed = "restore_request_failed"
)

// Handler は手動バックアップ・リストアの HTTP ハンドラ。
type Handler struct {
	svc backupsvc.Service
}

// NewHandler は Handler を返す。
func NewHandler(svc backupsvc.Service) *Handler {
	return &Handler{svc: svc}
}

// List は GET /api/backups。
func (h *Handler) List(c *echo.Context) error {
	res, err := h.svc.List(c.Request().Context())
	if err != nil {
		slog.ErrorContext(c.Request().Context(), "list backups failed", slog.String("err", err.Error()))
		return c.JSON(http.StatusInternalServerError, model.NewAPIError(codeListFailed, "バックアップの一覧を読めませんでした"))
	}
	out := ListResponse{
		Backups:     make([]BackupDTO, 0, len(res.Entries)),
		Folder:      res.Folder,
		BootID:      res.BootID,
		LastRestore: toLastRestoreDTO(res.LastRestore),
	}
	for _, e := range res.Entries {
		out.Backups = append(out.Backups, toDTO(e.Info, e.Restorable, e.Reason))
	}
	return c.JSON(http.StatusOK, out)
}

// Create は POST /api/backups。取ったら 201。
// ★前回の手動バックアップから変更が無く取らなかったときは 200 で、直前の手動バックアップと
// created:false を返す(M42-06 / CHANGE-250。利用者の操作としては失敗ではないためエラーにしない)。
func (h *Handler) Create(c *echo.Context) error {
	res, err := h.svc.Create(c.Request().Context())
	if err != nil {
		if errors.Is(err, backupsvc.ErrRestartPending) {
			return c.JSON(http.StatusConflict, model.NewAPIError(model.ErrorCodeRestoreInProgress, "リストアのため再起動しています"))
		}
		return c.JSON(http.StatusInternalServerError, model.NewAPIErrorWithDetails(
			model.ErrorCodeBackupFailed, "バックアップを保存できませんでした",
			map[string]any{"cause": snapshot.CauseOf(err).String()}))
	}
	status := http.StatusCreated
	if !res.Created {
		status = http.StatusOK
	}
	return c.JSON(status, CreateResponse{
		Backup:  toDTO(res.Info, true, backupsvc.ReasonNone),
		Folder:  filepath.Dir(res.Info.Path),
		Created: res.Created,
	})
}

// Restore は POST /api/backups/restore。受け付けたら 202 を返し、その後に再起動する。
func (h *Handler) Restore(c *echo.Context) error {
	var req RestoreRequest
	if err := c.Bind(&req); err != nil || req.ID == "" {
		return c.JSON(http.StatusBadRequest, model.NewAPIError(codeInvalidRequest, "戻すバックアップを指定してください"))
	}
	info, err := h.svc.RequestRestore(c.Request().Context(), req.ID)
	var nr *backupsvc.NotRestorableError
	switch {
	case err == nil:
		return c.JSON(http.StatusAccepted, RestoreResponse{Restarting: true, Backup: toDTO(info, true, backupsvc.ReasonNone)})
	case errors.Is(err, backupsvc.ErrNotFound):
		return c.JSON(http.StatusNotFound, model.NewAPIError(model.ErrorCodeBackupNotFound, "指定のバックアップが見つかりません"))
	case errors.As(err, &nr):
		return c.JSON(http.StatusUnprocessableEntity, model.NewAPIErrorWithDetails(
			model.ErrorCodeBackupNotRestorable, "このバックアップには戻せません", map[string]any{"reason": string(nr.Reason)}))
	case errors.Is(err, backupsvc.ErrUnreadable):
		return c.JSON(http.StatusUnprocessableEntity, model.NewAPIError(model.ErrorCodeBackupUnreadable, "このバックアップは読めないため戻せません"))
	case errors.Is(err, backupsvc.ErrRestartPending):
		return c.JSON(http.StatusConflict, model.NewAPIError(model.ErrorCodeRestoreInProgress, "リストアのため再起動しています"))
	default:
		slog.ErrorContext(c.Request().Context(), "restore request failed", slog.String("err", err.Error()))
		return c.JSON(http.StatusInternalServerError, model.NewAPIError(codeRestoreRequestFailed, "リストアを始められませんでした"))
	}
}
