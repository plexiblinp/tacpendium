package notice

import (
	"context"
	"errors"
	"log/slog"
	"net/http"
	"time"

	"github.com/labstack/echo/v5"

	"github.com/plexiblinp/tacpendium/internal/model"
	"github.com/plexiblinp/tacpendium/internal/service/appupdate"
)

// AppUpdateResponse は更新通知の状態(M49-02 / CHANGE-261)。
//
// ★★常に 200 で返す(ゲーム更新の告知と同じ)。新しい版が無いことも状態の 1 つである。
// ★起動時の自動の確認の失敗は載せない(決定 #9。ログにだけ残る)。
type AppUpdateResponse struct {
	// CurrentVersion はアプリが名乗る版(GET /api/health の version と同じ)。
	CurrentVersion string `json:"currentVersion"`
	// Enabled は config.toml の [update_check] enabled。false なら画面は「オフ」と出す。
	Enabled bool `json:"enabled"`
	// LatestVersion は最後に成功した問い合わせで知った最新の版(v を外した形)。
	// ★未確認なら出ない(omitempty)。
	LatestVersion string `json:"latestVersion,omitempty"`
	// ReleaseURL は公式のリリースのページ。★LatestVersion と同時にだけ出る。
	ReleaseURL string `json:"releaseUrl,omitempty"`
	// UpdateAvailable は「最新の版が今より新しい」。★畳んでも true のまま(知らせは消さない)。
	// ★画面は本フィールドと CollapsedVersion で出し分ける(比べ方を画面に持たない)。
	UpdateAvailable bool `json:"updateAvailable"`
	// CollapsedVersion は最新の版の知らせを畳んでいる(小さく表示する)ときだけ出る。
	// ⇒ 画面は大きいバナーの代わりに灰色の小さな 1 行を出す。
	CollapsedVersion string `json:"collapsedVersion,omitempty"`
	// CheckedAt は最後に成功した問い合わせの時刻(RFC 3339)。未確認なら出ない。
	CheckedAt *time.Time `json:"checkedAt,omitempty"`
	// HighlightJa / HighlightEn は最新の版の目玉の一言(M49-03)。リリースの本文の印の行から
	// 取り出し、制御文字を除いて 60 文字までに切ったプレーンテキスト。★updateAvailable の
	// ときだけ、書かれた言語だけ出る(omitempty)。★画面は HTML ・Markdown として描かない。
	HighlightJa string `json:"highlightJa,omitempty"`
	HighlightEn string `json:"highlightEn,omitempty"`
	// CheckError は「今すぐ確かめる」が失敗した原因(unreachable / rate_limited /
	// bad_response)。★POST .../check の応答にだけ、失敗したときだけ出る。
	CheckError string `json:"checkError,omitempty"`
}

// AppUpdateService は AppUpdateHandler が使う版の確認(*appupdate.Service が満たす)。
type AppUpdateService interface {
	Status() (appupdate.Status, error)
	CheckNow(ctx context.Context) (appupdate.Status, error)
	Collapse() error
}

// AppUpdateHandler は更新通知の状態を返し、確かめ直し、「小さく表示する」(畳む)を記録する。
type AppUpdateHandler struct {
	svc AppUpdateService
}

// NewAppUpdateHandler は AppUpdateHandler を生成する。
func NewAppUpdateHandler(svc AppUpdateService) *AppUpdateHandler {
	return &AppUpdateHandler{svc: svc}
}

// Get は GET /api/notices/app-update を処理する。
//
// ★外へは問い合わせない(メモリの結果を返すだけ)。
//
//	成功                                 200
//	畳んだ記録を読めない(IO)          500 internal_error
func (h *AppUpdateHandler) Get(c *echo.Context) error {
	st, err := h.svc.Status()
	if err != nil {
		return appUpdateInternalError(c, err)
	}
	return c.JSON(http.StatusOK, toAppUpdateResponse(st))
}

// Check は POST /api/notices/app-update/check(「今すぐ確かめる」)を処理する。
//
// ★★問い合わせの失敗も 200 で返し、原因を checkError に載せる —— 失敗はこのアプリの
// 不具合ではなく外の事情であり、画面は原因ごとの手順を出す(決定 #9)。
// ★要求本文を取らない。
//
//	成功 ・問い合わせの失敗           200(失敗は checkError)
//	切られている                       409 update_check_disabled(問い合わせない)
//	畳んだ記録を読めない               500 internal_error
func (h *AppUpdateHandler) Check(c *echo.Context) error {
	st, err := h.svc.CheckNow(c.Request().Context())
	if err != nil {
		if errors.Is(err, appupdate.ErrDisabled) {
			return c.JSON(http.StatusConflict, model.NewAPIError(model.ErrorCodeUpdateCheckDisabled,
				"更新の確認はオフになっています"))
		}
		var ce *appupdate.CheckError
		if !errors.As(err, &ce) {
			return appUpdateInternalError(c, err)
		}
		res := toAppUpdateResponse(st)
		res.CheckError = string(ce.Kind)
		return c.JSON(http.StatusOK, res)
	}
	return c.JSON(http.StatusOK, toAppUpdateResponse(st))
}

// Collapse は POST /api/notices/app-update/collapse(「小さく表示する」)を処理する。
//
// ★★知らせは消さない。大きいバナーを灰色の小さな 1 行へ畳むだけである(GET の
// updateAvailable は true のまま、collapsedVersion が載る。2026-10-03 開発者決定)。
// ★★要求本文を取らない。サーバが最後の問い合わせで知った最新の版を書く
// (ゲーム更新の postpone と同型)。⇒ 任意の版を畳んだことにできない。
//
//	成功                             204
//	知らせる新しい版が無い           409 no_update_to_collapse
//	データディレクトリが未設定 ・IO   500 internal_error(★保存できないのに成功を返さない)
func (h *AppUpdateHandler) Collapse(c *echo.Context) error {
	if err := h.svc.Collapse(); err != nil {
		if errors.Is(err, appupdate.ErrNothingToCollapse) {
			return c.JSON(http.StatusConflict, model.NewAPIError(model.ErrorCodeNoUpdateToCollapse,
				"知らせる新しい版がありません"))
		}
		return appUpdateInternalError(c, err)
	}
	return c.NoContent(http.StatusNoContent)
}

func toAppUpdateResponse(st appupdate.Status) AppUpdateResponse {
	res := AppUpdateResponse{
		CurrentVersion:   st.CurrentVersion,
		Enabled:          st.Enabled,
		LatestVersion:    st.LatestVersion,
		ReleaseURL:       st.ReleaseURL,
		UpdateAvailable:  st.UpdateAvailable,
		CollapsedVersion: st.CollapsedVersion,
		HighlightJa:      st.Highlights.Ja,
		HighlightEn:      st.Highlights.En,
	}
	if !st.CheckedAt.IsZero() {
		t := st.CheckedAt
		res.CheckedAt = &t
	}
	return res
}

func appUpdateInternalError(c *echo.Context, err error) error {
	slog.ErrorContext(c.Request().Context(), "app update notice", slog.String("err", err.Error()))
	return c.JSON(http.StatusInternalServerError,
		model.NewAPIError("internal_error", "サーバーエラーが発生しました"))
}
