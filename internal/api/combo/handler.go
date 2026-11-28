// Package combo はコンボ CRUD の HTTP ハンドラを提供する。
//
// 設計参照: M1-03 指示書 §4.1(エンドポイント一覧)、§4.7(DTO)、§4.8(エラー形式)。
package combo

import (
	"errors"
	"log/slog"
	"net/http"
	"strconv"

	"github.com/labstack/echo/v5"

	mw "github.com/plexiblinp/tacpendium/internal/api/middleware"
	"github.com/plexiblinp/tacpendium/internal/model"
	combosvc "github.com/plexiblinp/tacpendium/internal/service/combo"
	"github.com/plexiblinp/tacpendium/internal/service/depcheck"
	"github.com/plexiblinp/tacpendium/internal/service/notation"
	setupsvc "github.com/plexiblinp/tacpendium/internal/service/setup"
)

// Handler はコンボ API のハンドラ集合。
type Handler struct {
	service     combosvc.Service
	notationSvc notation.Service
	setupSvc    setupsvc.Service
}

// invalidTagIDMessage は 400 invalid_tag_id の文言(POST ・PATCH ・PUT で共通)。
// ★M57-01 F-03: 他の利用者のタグも同じコードで返すようになったため「存在しない」だけの文言を改めた。
const invalidTagIDMessage = "tagIds に使えないタグ ID(存在しない ・ほかの利用者のタグ)が含まれています"

// NewHandler は Handler を構築する。notationSvc は GET /api/combos/:id/recipe で
// プリセット解決後のレシピ文字列を返すために利用する(M1-04 §4.5.3、M1-05 で実装)。
// 他のハンドラからは参照されないため、recipe エンドポイントを使わないテストでは nil 可。
// setupSvc は GET /api/combos/:id のレスポンスに setups を埋め込む(M4-02 案 B1)。nil 可(テスト用)。
func NewHandler(service combosvc.Service, notationSvc notation.Service, setupSvc setupsvc.Service) *Handler {
	// ★M45-01(§9.4-1): nil のまま本番で起動したら気付けるよう、生成時に警告する(動作は不変)。
	depcheck.WarnIfNil("combo handler", "notationSvc", notationSvc == nil)
	depcheck.WarnIfNil("combo handler", "setupSvc", setupSvc == nil)
	return &Handler{service: service, notationSvc: notationSvc, setupSvc: setupSvc}
}

// ===========================================================================
// POST /api/combos
// ===========================================================================

func (h *Handler) Create(c *echo.Context) error {
	// ★誰として操作するかを副作用より前に決める。決まらなければ 428(M48-05)。
	userID, uerr := mw.RequireUserID(c)
	if uerr != nil {
		return mw.RespondUserError(c, uerr)
	}
	var req CreateRequest
	if err := c.Bind(&req); err != nil {
		return c.JSON(http.StatusBadRequest, model.NewAPIError("invalid_request", "リクエスト形式が不正です: "+err.Error()))
	}

	combo, result, err := h.service.Create(c.Request().Context(), toServiceCreateInput(req, userID))
	if err != nil {
		if errors.Is(err, combosvc.ErrInvalidTagID) {
			return c.JSON(http.StatusBadRequest, model.NewAPIError("invalid_tag_id", invalidTagIDMessage))
		}
		// M19-07: setups[].verifiedConditions の値域外(§4-6)。
		// コード・文言は api/setup の setupResultError と同一にする(第 3 の語彙を作らない)。
		if errors.Is(err, setupsvc.ErrInvalidResultValue) {
			return c.JSON(http.StatusBadRequest,
				model.NewAPIError("invalid_setup_result", "受け身種別または検証結果の値が不正です"))
		}
		// M24-11: write lock を取れなかった。入力の誤り(400)でも版の衝突(409)でもない。
		if errors.Is(err, combosvc.ErrDatabaseBusy) {
			return c.JSON(http.StatusServiceUnavailable,
				model.NewAPIError(model.ErrorCodeDatabaseBusy,
					"データベースが混み合っています。少し時間をおいて再度お試しください"))
		}
		slog.ErrorContext(c.Request().Context(), "create combo", slog.String("err", err.Error()))
		return c.JSON(http.StatusInternalServerError, model.NewAPIError("internal_error", "コンボ作成中にサーバーエラーが発生しました"))
	}
	if result.HasError() {
		return c.JSON(http.StatusBadRequest, model.NewValidationFailedError(result))
	}

	resp := toComboResponse(combo, &result)

	// M4-04: セットプレイ同時登録時、レスポンスに setups を含める
	if h.setupSvc != nil && len(req.Setups) > 0 {
		svcSetups, sErr := h.setupSvc.ListSetupsByComboID(c.Request().Context(), combo.ID)
		if sErr != nil {
			slog.WarnContext(c.Request().Context(), "create combo: load setups failed", slog.String("err", sErr.Error()))
		} else {
			summaries := make([]SetupSummary, len(svcSetups))
			for i, sv := range svcSetups {
				summaries[i] = SetupSummary{
					ID:             sv.Setup.ID,
					CharacterID:    sv.Setup.CharacterID,
					Name:           sv.Setup.Name,
					Description:    sv.Setup.Description,
					StepCount:      sv.Setup.StepCount,
					Version:        sv.Setup.Version,
					DefaultRecipe:  sv.DefaultRecipe,
					ParentComboIds: sv.ParentComboIDs,
				}
			}
			resp.Setups = summaries
		}
	}
	if resp.Setups == nil {
		resp.Setups = []SetupSummary{}
	}

	// M23-05: VAL-C14(ゴミ箱に同じものがある)。★本経路だけで走らせる(M23-05 §4.5-1)——
	// PUT は旧行を論理削除して新行を積むため、走らせると編集のたびに自分の旧行に当たる。
	// ★警告であって登録は既に成功している。ここで 4xx へ倒さないこと(§4.1-1)。
	// ★0 件のときはキーごと出さない(M23-04 §4.3-2)。空配列を代入しないこと。
	if trashWarnings := h.service.CheckTrashDuplicate(c.Request().Context(), combo.ID); len(trashWarnings.Issues) > 0 {
		resp.Warnings = trashWarnings.Issues
	}

	return c.JSON(http.StatusCreated, resp)
}

// ===========================================================================
// GET /api/combos/:id
// ===========================================================================

func (h *Handler) Get(c *echo.Context) error {
	// ★誰として操作するかを副作用より前に決める。決まらなければ 428(M48-05)。
	userID, uerr := mw.RequireUserID(c)
	if uerr != nil {
		return mw.RespondUserError(c, uerr)
	}
	id, err := parseIDParam(c, "id")
	if err != nil {
		return c.JSON(http.StatusBadRequest, model.NewAPIError("invalid_id", err.Error()))
	}

	combo, err := h.service.Get(c.Request().Context(), id, userID)
	if err != nil {
		if errors.Is(err, combosvc.ErrNotFound) {
			return c.JSON(http.StatusNotFound, model.NewAPIError("not_found", "コンボが見つかりません"))
		}
		slog.ErrorContext(c.Request().Context(), "get combo", slog.String("err", err.Error()))
		return c.JSON(http.StatusInternalServerError, model.NewAPIError("internal_error", "サーバーエラーが発生しました"))
	}

	resp := toComboResponse(combo, nil)

	// M4-02 案 B1: setup 一覧を埋め込む
	if h.setupSvc != nil {
		svcSetups, sErr := h.setupSvc.ListSetupsByComboID(c.Request().Context(), id)
		if sErr != nil {
			slog.WarnContext(c.Request().Context(), "get combo: load setups failed", slog.String("err", sErr.Error()))
		} else {
			summaries := make([]SetupSummary, len(svcSetups))
			for i, sv := range svcSetups {
				summaries[i] = SetupSummary{
					ID:             sv.Setup.ID,
					CharacterID:    sv.Setup.CharacterID,
					Name:           sv.Setup.Name,
					Description:    sv.Setup.Description,
					StepCount:      sv.Setup.StepCount,
					Version:        sv.Setup.Version,
					DefaultRecipe:  sv.DefaultRecipe,
					ParentComboIds: sv.ParentComboIDs,
				}
			}
			// M19-03 §4.3.1 (a): 成立条件をコンボ詳細に同梱する。1 コンボ分を
			// 1 クエリでまとめて取り、setup_id で振り分ける(セットプレイごとに
			// 引くと N+1 になる)。取得失敗は表示欠落に留め、詳細自体は返す。
			attachSetupResults(c, h.setupSvc, id, summaries)
			resp.Setups = summaries
		}
	}

	return c.JSON(http.StatusOK, resp)
}

// GetDeleted は GET /api/combos/:id/deleted。ゴミ箱の行から開く読み取り専用詳細を返す
// (M23-07 §4.2-2。DES-005 §5.15「行クリック → 詳細表示(読み取り専用のコンボ詳細)」)。
//
// ★Get とは別の経路である。Get にフラグを足していない——足すと通常の詳細表示で
// 削除済みが返る事故の余地が残る(M23-06 の教訓＝求めている集合が違えば入口も別に要る)。
//
// ★応答型は ComboResponse を流用する(新しい DTO を作らない)。deletedAt は既に
// 同型が持っている(dto.go の「ゴミ箱 API 用」フィールド)。
//
// ★setups は載せない。読み取り専用詳細は復元・完全削除の判断材料であり、
// セットプレイは親コンボ経由でしか画面に出ない以上、単独の詳細という概念が無い
// (M23-07 §4.2-5)。紐付きの操作導線は読み取り専用詳細に出さない(同 §4.2-3)。
func (h *Handler) GetDeleted(c *echo.Context) error {
	// ★誰として操作するかを副作用より前に決める。決まらなければ 428(M48-05)。
	userID, uerr := mw.RequireUserID(c)
	if uerr != nil {
		return mw.RespondUserError(c, uerr)
	}
	id, err := parseIDParam(c, "id")
	if err != nil {
		return c.JSON(http.StatusBadRequest, model.NewAPIError("invalid_id", err.Error()))
	}

	combo, err := h.service.GetDeleted(c.Request().Context(), id, userID)
	if err != nil {
		if errors.Is(err, combosvc.ErrNotFound) {
			return c.JSON(http.StatusNotFound, model.NewAPIError("not_found", "コンボが見つかりません"))
		}
		slog.ErrorContext(c.Request().Context(), "get deleted combo", slog.String("err", err.Error()))
		return c.JSON(http.StatusInternalServerError, model.NewAPIError("internal_error", "サーバーエラーが発生しました"))
	}

	return c.JSON(http.StatusOK, toComboResponse(combo, nil))
}

// attachSetupResults は 1 コンボ分の成立条件を取得し、setup_id で summaries へ振り分ける。
// 結果が 0 行のセットプレイは Results が nil のままで、JSON でもキーが出ない
// (= 全 4 セル未検証。フロントは hidden-when-empty で要素自体を出さない)。
func attachSetupResults(c *echo.Context, svc setupsvc.Service, comboID int64, summaries []SetupSummary) {
	if len(summaries) == 0 {
		return
	}
	results, err := svc.ListResultsByComboID(c.Request().Context(), comboID)
	if err != nil {
		slog.WarnContext(c.Request().Context(), "get combo: load setup results failed", slog.String("err", err.Error()))
		return
	}
	if len(results) == 0 {
		return
	}
	bySetupID := make(map[int64][]model.ComboSetupResult, len(summaries))
	for _, r := range results {
		bySetupID[r.SetupID] = append(bySetupID[r.SetupID], r)
	}
	for i := range summaries {
		summaries[i].Results = bySetupID[summaries[i].ID]
	}
}

// ===========================================================================
// PATCH /api/combos/:id
// ===========================================================================

func (h *Handler) UpdateMetadata(c *echo.Context) error {
	// ★誰として操作するかを副作用より前に決める。決まらなければ 428(M48-05)。
	userID, uerr := mw.RequireUserID(c)
	if uerr != nil {
		return mw.RespondUserError(c, uerr)
	}
	id, err := parseIDParam(c, "id")
	if err != nil {
		return c.JSON(http.StatusBadRequest, model.NewAPIError("invalid_id", err.Error()))
	}

	var req UpdateMetadataRequest
	if err := c.Bind(&req); err != nil {
		return c.JSON(http.StatusBadRequest, model.NewAPIError("invalid_request", err.Error()))
	}

	combo, result, err := h.service.UpdateMetadata(c.Request().Context(), id, req.Version, toServiceUpdateMetadataInput(req, userID))
	if err != nil {
		switch {
		case errors.Is(err, combosvc.ErrNotFound):
			return c.JSON(http.StatusNotFound, model.NewAPIError("not_found", "コンボが見つかりません"))
		case errors.Is(err, combosvc.ErrConflict):
			return c.JSON(http.StatusConflict, model.NewAPIError(model.ErrorCodeVersionConflict, "このコンボは他の処理で更新されました。再取得してください"))
		case errors.Is(err, combosvc.ErrInvalidTagID):
			return c.JSON(http.StatusBadRequest, model.NewAPIError("invalid_tag_id", invalidTagIDMessage))
		case errors.Is(err, combosvc.ErrInvalidSetupCarryMode):
			return c.JSON(http.StatusBadRequest, model.NewAPIError("invalid_setup_carry_mode", "不正なセットプレイ引き継ぎモードです"))
		case errors.Is(err, combosvc.ErrMissingSetupCarryOptions):
			return c.JSON(http.StatusBadRequest, model.NewAPIError("missing_setup_carry_options", "knockdown_advantage 変更時はセットプレイ引き継ぎオプションが必要です"))
		}
		slog.ErrorContext(c.Request().Context(), "update metadata", slog.String("err", err.Error()))
		return c.JSON(http.StatusInternalServerError, model.NewAPIError("internal_error", "サーバーエラーが発生しました"))
	}
	// 本登録昇格(is_draft: false)時のフルバリデーションで ERROR があると
	// サービスは combo=nil, err=nil を返す。Create / UpdateWithKeyChange と同様に
	// 400 + validations で返す(これがないと combo=nil を toComboResponse して 500 になる)。
	if result.HasError() {
		return c.JSON(http.StatusBadRequest, model.NewValidationFailedError(result))
	}

	return c.JSON(http.StatusOK, toComboResponse(combo, &result))
}

// ===========================================================================
// PUT /api/combos/:id(キー変更編集)
// ===========================================================================

func (h *Handler) UpdateWithKeyChange(c *echo.Context) error {
	// ★誰として操作するかを副作用より前に決める。決まらなければ 428(M48-05)。
	userID, uerr := mw.RequireUserID(c)
	if uerr != nil {
		return mw.RespondUserError(c, uerr)
	}
	id, err := parseIDParam(c, "id")
	if err != nil {
		return c.JSON(http.StatusBadRequest, model.NewAPIError("invalid_id", err.Error()))
	}

	var req PutRequest
	if err := c.Bind(&req); err != nil {
		return c.JSON(http.StatusBadRequest, model.NewAPIError("invalid_request", err.Error()))
	}

	combo, result, err := h.service.UpdateWithKeyChange(c.Request().Context(), id, req.Version, toServiceCreateInput(req.CreateRequest, userID))
	if err != nil {
		switch {
		case errors.Is(err, combosvc.ErrNotFound):
			return c.JSON(http.StatusNotFound, model.NewAPIError("not_found", "コンボが見つかりません"))
		case errors.Is(err, combosvc.ErrConflict):
			return c.JSON(http.StatusConflict, model.NewAPIError(model.ErrorCodeVersionConflict, "このコンボは他の処理で更新されました。再取得してください"))
		case errors.Is(err, combosvc.ErrInvalidTagID):
			return c.JSON(http.StatusBadRequest, model.NewAPIError("invalid_tag_id", invalidTagIDMessage))
		case errors.Is(err, combosvc.ErrInvalidSetupCarryMode):
			return c.JSON(http.StatusBadRequest, model.NewAPIError("invalid_setup_carry_mode", "不正なセットプレイ引き継ぎモードです"))
		case errors.Is(err, combosvc.ErrMissingSetupCarryOptions):
			return c.JSON(http.StatusBadRequest, model.NewAPIError("missing_setup_carry_options", "knockdown_advantage 変更時はセットプレイ引き継ぎオプションが必要です"))
		}
		// M24-11: write lock を取れなかった。入力の誤り(400)でも版の衝突(409)でもない。
		if errors.Is(err, combosvc.ErrDatabaseBusy) {
			return c.JSON(http.StatusServiceUnavailable,
				model.NewAPIError(model.ErrorCodeDatabaseBusy,
					"データベースが混み合っています。少し時間をおいて再度お試しください"))
		}
		slog.ErrorContext(c.Request().Context(), "update with key change", slog.String("err", err.Error()))
		return c.JSON(http.StatusInternalServerError, model.NewAPIError("internal_error", "サーバーエラーが発生しました"))
	}
	if result.HasError() {
		return c.JSON(http.StatusBadRequest, model.NewValidationFailedError(result))
	}
	return c.JSON(http.StatusCreated, toComboResponse(combo, &result))
}

// ===========================================================================
// DELETE /api/combos/:id
// ===========================================================================

func (h *Handler) Delete(c *echo.Context) error {
	id, err := parseIDParam(c, "id")
	if err != nil {
		return c.JSON(http.StatusBadRequest, model.NewAPIError("invalid_id", err.Error()))
	}

	if err := h.service.Delete(c.Request().Context(), id); err != nil {
		if errors.Is(err, combosvc.ErrNotFound) {
			return c.JSON(http.StatusNotFound, model.NewAPIError("not_found", "コンボが見つかりません"))
		}
		slog.ErrorContext(c.Request().Context(), "delete combo", slog.String("err", err.Error()))
		return c.JSON(http.StatusInternalServerError, model.NewAPIError("internal_error", "サーバーエラーが発生しました"))
	}
	return c.NoContent(http.StatusNoContent)
}

// ===========================================================================
// POST /api/combos/:id/restore
// ===========================================================================

func (h *Handler) Restore(c *echo.Context) error {
	// ★誰として操作するかを副作用より前に決める。決まらなければ 428(M48-05)。
	userID, uerr := mw.RequireUserID(c)
	if uerr != nil {
		return mw.RespondUserError(c, uerr)
	}
	id, err := parseIDParam(c, "id")
	if err != nil {
		return c.JSON(http.StatusBadRequest, model.NewAPIError("invalid_id", err.Error()))
	}

	// ★警告が付いても復元は成功しており、200 で返す(M23-04 §4.1)。
	// warnings はエラーではない——DES-002 §4.2 のとおり 200 OK の本文に載せる。
	warnings, err := h.service.Restore(c.Request().Context(), id)
	if err != nil {
		if errors.Is(err, combosvc.ErrNotFound) {
			return c.JSON(http.StatusNotFound, model.NewAPIError("not_found", "コンボが見つかりません"))
		}
		slog.ErrorContext(c.Request().Context(), "restore combo", slog.String("err", err.Error()))
		return c.JSON(http.StatusInternalServerError, model.NewAPIError("internal_error", "サーバーエラーが発生しました"))
	}

	combo, err := h.service.Get(c.Request().Context(), id, userID)
	if err != nil {
		slog.ErrorContext(c.Request().Context(), "post-restore get", slog.String("err", err.Error()))
		return c.JSON(http.StatusInternalServerError, model.NewAPIError("internal_error", "サーバーエラーが発生しました"))
	}
	resp := toComboResponse(combo, nil)
	// ★0 件のときはキーごと出さない(§4.3-2)。空配列を代入しないこと。
	if len(warnings.Issues) > 0 {
		resp.Warnings = warnings.Issues
	}
	return c.JSON(http.StatusOK, resp)
}

// AcknowledgeGameVersion は POST /api/combos/:id/acknowledge-version。
// コンボの基準を現在のデータバージョンへ進める(FR702 の「確認した」・M28-02a §2.3-4)。
//
// ★★これは「破綻していない」の断定ではない。利用者が中身を見たという記録である
// (FR307: アプリは破綻も無事も自動で断定しない)。
// ★冪等ではない —— 版が進んだ後に再度呼べば、そのときの最新まで進む。
//
//	ただし同じ版のまま何度呼んでも結果は変わらない。
//
// ★ゴミ箱の行は対象外(リポジトリ側の deleted_at IS NULL)。⇒ 404 になる。
// ★本サブでは API まで。
// ★【2026-09-13・M37-01】旧記述「画面は M28-02b」は失効。M28-02b は実装しないまま
// 完了しており(M-137)、3 方式入力の画面は M37-01 が作った。
func (h *Handler) AcknowledgeGameVersion(c *echo.Context) error {
	// ★誰として操作するかを副作用より前に決める。決まらなければ 428(M48-05)。
	userID, uerr := mw.RequireUserID(c)
	if uerr != nil {
		return mw.RespondUserError(c, uerr)
	}
	id, err := parseIDParam(c, "id")
	if err != nil {
		return c.JSON(http.StatusBadRequest, model.NewAPIError("invalid_id", err.Error()))
	}

	if _, err = h.service.AcknowledgeGameVersion(c.Request().Context(), id); err != nil {
		if errors.Is(err, combosvc.ErrNotFound) {
			return c.JSON(http.StatusNotFound, model.NewAPIError("not_found", "コンボが見つかりません"))
		}
		if errors.Is(err, combosvc.ErrDatabaseBusy) {
			return c.JSON(http.StatusServiceUnavailable, model.NewAPIError("database_busy", "データベースが混み合っています。少し待って再試行してください"))
		}
		slog.ErrorContext(c.Request().Context(), "acknowledge game version", slog.String("err", err.Error()))
		return c.JSON(http.StatusInternalServerError, model.NewAPIError("internal_error", "サーバーエラーが発生しました"))
	}

	// ★タグを利用者スコープで載せるため、他の応答と同じく Get を通す(M22-02 §4.5-13)。
	combo, err := h.service.Get(c.Request().Context(), id, userID)
	if err != nil {
		slog.ErrorContext(c.Request().Context(), "post-acknowledge get", slog.String("err", err.Error()))
		return c.JSON(http.StatusInternalServerError, model.NewAPIError("internal_error", "サーバーエラーが発生しました"))
	}
	return c.JSON(http.StatusOK, toComboResponse(combo, nil))
}

// ===========================================================================
// GET /api/combos/:id/recipe?preset_id=X
// ===========================================================================

// GetRecipe は指定プリセットでコンボを文字列化したレシピを返す。
func (h *Handler) GetRecipe(c *echo.Context) error {
	// ★誰として操作するかを副作用より前に決める。決まらなければ 428(M48-05)。
	userID, uerr := mw.RequireUserID(c)
	if uerr != nil {
		return mw.RespondUserError(c, uerr)
	}
	id, err := parseIDParam(c, "id")
	if err != nil {
		return c.JSON(http.StatusBadRequest, model.NewAPIError("invalid_id", err.Error()))
	}

	rawPreset := c.QueryParam("preset_id")
	if rawPreset == "" {
		return c.JSON(http.StatusBadRequest, model.NewAPIError("invalid_query", "preset_id クエリパラメータが必須です"))
	}
	presetID, err := strconv.ParseInt(rawPreset, 10, 64)
	if err != nil {
		return c.JSON(http.StatusBadRequest, model.NewAPIError("invalid_query", "preset_id は整数である必要があります"))
	}

	if h.notationSvc == nil {
		return c.JSON(http.StatusInternalServerError, model.NewAPIError("internal_error", "notation service is not configured"))
	}

	if _, err := h.service.Get(c.Request().Context(), id, userID); err != nil {
		if errors.Is(err, combosvc.ErrNotFound) {
			return c.JSON(http.StatusNotFound, model.NewAPIError("not_found", "コンボが見つかりません"))
		}
		slog.ErrorContext(c.Request().Context(), "get combo for recipe", slog.String("err", err.Error()))
		return c.JSON(http.StatusInternalServerError, model.NewAPIError("internal_error", "サーバーエラーが発生しました"))
	}

	text, err := h.notationSvc.ResolveComboRecipe(c.Request().Context(), id, presetID)
	if err != nil {
		if errors.Is(err, notation.ErrPresetNotFound) {
			return c.JSON(http.StatusNotFound, model.NewAPIError("not_found", "プリセットが見つかりません"))
		}
		slog.ErrorContext(c.Request().Context(), "resolve combo recipe", slog.String("err", err.Error()))
		return c.JSON(http.StatusInternalServerError, model.NewAPIError("internal_error", "サーバーエラーが発生しました"))
	}
	return c.JSON(http.StatusOK, RecipeResponse{
		ComboID:  id,
		PresetID: presetID,
		Text:     text,
	})
}

// ===========================================================================
// 内部ヘルパ
// ===========================================================================

func parseIDParam(c *echo.Context, name string) (int64, error) {
	raw := c.Param(name)
	id, err := strconv.ParseInt(raw, 10, 64)
	if err != nil {
		return 0, errors.New(name + " は整数である必要があります")
	}
	return id, nil
}
