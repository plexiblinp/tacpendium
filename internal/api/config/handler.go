package config

import (
	"net/http"
	"path/filepath"

	"github.com/labstack/echo/v5"
	appconfig "github.com/plexiblinp/tacpendium/internal/config"
	"github.com/plexiblinp/tacpendium/internal/model"
	configsvc "github.com/plexiblinp/tacpendium/internal/service/config"
)

// Handler は設定 API の HTTP ハンドラ。
type Handler struct {
	svc configsvc.Service
}

// NewHandler は Handler を生成する。
func NewHandler(svc configsvc.Service) *Handler {
	return &Handler{svc: svc}
}

// Get は GET /api/config を処理する。
// 現在の設定値と isInitialized(config.toml 存在有無)を返す。
func (h *Handler) Get(c *echo.Context) error {
	cfg, network, isInitialized, err := h.svc.Get()
	if err != nil {
		return c.JSON(http.StatusInternalServerError, model.APIErrorResponse{
			Error: model.APIError{
				Code:    "config_read_failed",
				Message: "failed to read config",
			},
		})
	}
	return c.JSON(http.StatusOK, toConfigResponse(cfg, network, isInitialized, false))
}

// Update は PUT /api/config を処理する。
// リクエストボディの設定値で部分更新し、config.toml に書き戻す。
// mode 変更時はアプリ再起動が必要なため restartRequired: true を返す。
// (mode 変更はアプリ再起動後に有効になります)
func (h *Handler) Update(c *echo.Context) error {
	var req UpdateConfigRequest
	if err := c.Bind(&req); err != nil {
		return c.JSON(http.StatusBadRequest, model.APIErrorResponse{
			Error: model.APIError{
				Code:    "invalid_request",
				Message: "invalid JSON body",
			},
		})
	}

	updated, network, issues, restart, err := h.svc.Update(req.ToServiceRequest())
	if err != nil {
		return c.JSON(http.StatusInternalServerError, model.APIErrorResponse{
			Error: model.APIError{
				Code:    "config_write_failed",
				Message: "failed to write config.toml",
			},
		})
	}
	if len(issues) > 0 {
		issueList := make([]map[string]string, len(issues))
		for i, issue := range issues {
			issueList[i] = map[string]string{
				"field":   issue.Field,
				"message": issue.Message,
			}
		}
		return c.JSON(http.StatusUnprocessableEntity, model.APIErrorResponse{
			Error: model.APIError{
				Code:    model.ErrorCodeValidationFailed,
				Message: "configuration validation failed",
				Details: map[string]any{
					"validations": map[string]any{
						"issues": issueList,
					},
				},
			},
		})
	}

	// PUT 成功後は必ず config.toml が存在する
	return c.JSON(http.StatusOK, toConfigResponse(updated, network, true, restart))
}

// toConfigResponse は *appconfig.Config を ConfigResponse に変換する。
func toConfigResponse(cfg *appconfig.Config, network configsvc.NetworkInfo, isInitialized bool, restartRequired bool) ConfigResponse {
	return ConfigResponse{
		Server: ServerDTO{
			Mode: cfg.Server.Mode,
			Port: cfg.Server.Port,
		},
		Database: DatabaseDTO{
			Path: cfg.Database.Path,
		},
		Logging: LoggingDTO{
			Level:        cfg.Logging.Level,
			File:         cfg.Logging.File,
			ResolvedFile: resolveLogFile(cfg.Logging.File),
			MaxSizeMB:    cfg.Logging.MaxSizeMB,
			MaxBackups:   cfg.Logging.MaxBackups,
			MaxAgeDays:   cfg.Logging.MaxAgeDays,
		},
		Security: SecurityDTO{
			PasswordEnabled: cfg.Security.PasswordEnabled,
		},
		Network: NetworkDTO{
			PrimaryLanIp: network.PrimaryLanIp,
			LanUrl:       network.LanUrl,
		},
		Defaults: DefaultsDTO{
			CharacterID: cfg.Defaults.CharacterID,
			PresetID:    cfg.Defaults.PresetID,
		},
		IsInitialized:   isInitialized,
		RestartRequired: restartRequired,
	}
}

// resolveLogFile はログファイルの設定値を、実際に書き込む先の絶対パスへ解決する(M48-04・CHANGE-251)。
//
// ★書き込み側(internal/infra/log の Init)と同じ appconfig.ResolveAppPath を呼ぶ。
// 別の規則で組み立て直すと、画面に出るパスと実際の書き込み先がずれるため。
//
// ★解決した値は cfg へ書き戻さない(ResolveAppPath の注記。PUT /api/config が
// config.toml へ焼き付けるため)。応答の別の欄で返すだけである。
//
// ★ログの書き込み先は起動時に一度だけ決まる。logging.file を PUT で変えた直後(再起動待ち)は、
// 本関数の結果は新しい設定の値が指す先であり、再起動までは実際の書き込み先と一致しない。
//
// 解決に失敗して絶対パスにならなかったとき(実行ファイルの置き場も作業ディレクトリも
// 取れず "." 基準になった等)は空文字を返す。画面は空のとき設定の値へ戻す。
func resolveLogFile(file string) string {
	resolved := appconfig.ResolveAppPath(file)
	if !filepath.IsAbs(resolved) {
		return ""
	}
	return resolved
}
