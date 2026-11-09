package combo

import (
	"context"
	"log/slog"
	"net/http"
	"strconv"
	"strings"

	"github.com/labstack/echo/v5"

	mw "github.com/plexiblinp/tacpendium/internal/api/middleware"
	"github.com/plexiblinp/tacpendium/internal/model"
	combosvc "github.com/plexiblinp/tacpendium/internal/service/combo"
	setupsvc "github.com/plexiblinp/tacpendium/internal/service/setup"
)

// ===========================================================================
// GET /api/combos
// ===========================================================================

func (h *Handler) List(c *echo.Context) error {
	// ★誰として操作するかを副作用より前に決める。決まらなければ 428(M48-05)。
	userID, uerr := mw.RequireUserID(c)
	if uerr != nil {
		return mw.RespondUserError(c, uerr)
	}
	filter := combosvc.ListFilter{}

	// クエリの検査は書かれた順に走り、最初に落ちた 1 つだけを 400 で返す。
	// ★呼ぶ順を入れ替えると、複数が同時に落ちたときに返る文言が変わる。
	if apiErr := parseListKeyFilters(c, &filter); apiErr != nil {
		return c.JSON(http.StatusBadRequest, apiErr)
	}
	if apiErr := parseListSituationFilters(c, &filter); apiErr != nil {
		return c.JSON(http.StatusBadRequest, apiErr)
	}
	if apiErr := parseListSetupFilters(c, &filter); apiErr != nil {
		return c.JSON(http.StatusBadRequest, apiErr)
	}
	parseListScopeAndPaging(c, &filter)

	filter.UserID = userID
	combos, err := h.service.List(c.Request().Context(), filter)
	if err != nil {
		slog.ErrorContext(c.Request().Context(), "list combos", slog.String("err", err.Error()))
		return c.JSON(http.StatusInternalServerError, model.NewAPIError("internal_error", "サーバーエラーが発生しました"))
	}

	setupsByComboID := h.loadListSetups(c.Request().Context(), combos)
	items := toListItems(combos, setupsByComboID)
	total := h.countListTotal(c.Request().Context(), filter, len(items))
	return c.JSON(http.StatusOK, ListResponse{
		Items: items,
		Count: len(items),
		Total: total,
	})
}

// parseListKeyFilters はキャラクター ・下書き ・タグ ・始動技の絞り込みを読む。
// 値が不正なら最初に落ちた 1 つの誤りを返す(返したら filter の残りは読まない)。
func parseListKeyFilters(c *echo.Context, filter *combosvc.ListFilter) *model.APIErrorResponse {
	if v := c.QueryParam("character_id"); v != "" {
		id, err := strconv.ParseInt(v, 10, 64)
		if err != nil {
			return apiErrorPtr(model.NewAPIError("invalid_query", "character_id は整数"))
		}
		filter.CharacterID = &id
	}
	if v := c.QueryParam("is_draft"); v != "" {
		b, err := strconv.ParseBool(v)
		if err != nil {
			return apiErrorPtr(model.NewAPIError("invalid_query", "is_draft は真偽値である必要があります"))
		}
		filter.IsDraft = &b
	}
	if v := c.QueryParam("tag_ids"); v != "" {
		parts := strings.Split(v, ",")
		tagIDs := make([]int64, 0, len(parts))
		for _, p := range parts {
			id, err := strconv.ParseInt(strings.TrimSpace(p), 10, 64)
			if err != nil {
				return apiErrorPtr(model.NewAPIError("invalid_query_param", "tag_ids の値が不正です"))
			}
			tagIDs = append(tagIDs, id)
		}
		filter.TagIDs = tagIDs
	}
	// ★★M27-03(P4M-022): 始動技による絞り込み。
	//
	// 開発者の逐語＝「コンボ一覧のフィルターで、始動技も指定したい。」
	//
	// ★リポジトリ層は着手前から StarterMoveIDs と `starter_move_id IN (…)` を持っており
	//   (repository.go)、確定反撃サーチだけが呼んでいた。⇒ 本経路に足りていなかったのは
	//   クエリパラメータの受け口だけである。SQL は 1 バイトも変えていない。
	// ★画面の絞り込みは 1 件だが、フィルタ側は複数値を表現できる。将来 tag_ids と同じ
	//   カンマ区切りへ広げるときは、ここだけを直せばよい形にしてある。
	if v := c.QueryParam("starter_move_id"); v != "" {
		// ★★エラーコードは既存の 2 系統へ合わせる(`DES-002` §4.2 の `GET /api/combos` 行)。
		//   パース失敗＝`invalid_query`(先例＝`character_id` / `is_draft` / `setup_in_corner`)
		//   ／ 値不正＝`invalid_query_param`(先例＝`setup_result` / `setup_tech_type`)。
		//   ★2 系統に割れていること自体は followup `combos-query-error-code-split` の射程で
		//     あり、本サブでは統一しない——**新しい 3 つ目の判断を持ち込まないことだけを守る**。
		id, err := strconv.ParseInt(v, 10, 64)
		if err != nil {
			return apiErrorPtr(model.NewAPIError("invalid_query", "starter_move_id は整数"))
		}
		// ★0 と負値は弾く。id は正の整数であり、0 を通すと「指定したのに全件」になる。
		//   ★`character_id` / `tag_ids` は弾いていないが、それに揃えて緩めることはしない
		//     (緩い側へ揃える理由が無い)。
		if id <= 0 {
			return apiErrorPtr(model.NewAPIError("invalid_query_param", "starter_move_id の値が不正です"))
		}
		filter.StarterMoveIDs = []int64{id}
	}
	return nil
}

// parseListSituationFilters は状況(位置 ・ヒット種別 ・相手の姿勢)と、
// 持続当て ・影響可能性ありの絞り込みを読む。値が不正なら最初に落ちた 1 つの誤りを返す。
func parseListSituationFilters(c *echo.Context, filter *combosvc.ListFilter) *model.APIErrorResponse {
	if v := c.QueryParam("position"); v != "" {
		filter.Position = &v
	}
	if v := c.QueryParam("hit_type"); v != "" {
		filter.HitType = &v
	}
	if v := c.QueryParam("opponent_stance"); v != "" {
		filter.OpponentStance = &v
	}
	// 始動技の持続当てによる絞り込み(M37-07・開発者裁定 2026-09-14)。
	// ★既存の真偽値の絞り込みと同じ形にする(新しい流儀を作らない)。
	// ★値域外は 400 に落とす —— 「絞り込まない」に倒すと typo が全件返却に見える
	//   (affected_by_game_update / setup_in_corner と同じ扱い)。
	if v := c.QueryParam("starter_meaty"); v != "" {
		b, err := strconv.ParseBool(v)
		if err != nil {
			return apiErrorPtr(model.NewAPIError("invalid_query_param", "starter_meaty の値が不正です"))
		}
		filter.StarterMeaty = &b
	}
	// FR702「影響可能性あり」による絞り込み(M28-02a §2.6-2)。
	// ★既存の絞り込みと同じ形にする(新しい流儀を作らない)。
	// ★値域外は 400 に落とす —— 「絞り込まない」に倒すと typo が全件返却に見える
	//   (setup_in_corner と同じ扱い)。
	if v := c.QueryParam("affected_by_game_update"); v != "" {
		b, err := strconv.ParseBool(v)
		if err != nil {
			return apiErrorPtr(model.NewAPIError("invalid_query_param", "affected_by_game_update の値が不正です"))
		}
		filter.AffectedByGameUpdate = &b
	}
	return nil
}

// parseListSetupFilters はセットプレイの成立条件の絞り込みを読む。
// 値が不正なら最初に落ちた 1 つの誤りを返す。
func parseListSetupFilters(c *echo.Context, filter *combosvc.ListFilter) *model.APIErrorResponse {
	// セットプレイ成立条件による絞り込み(M19-06)。3 項目は独立だが、
	// setup_result が無いときは軸(setup_tech_type / setup_in_corner)も効かない
	// (リポジトリ層 setupResultWhere のコメント参照)。ここでは値域だけを見る。
	if v := c.QueryParam("setup_result"); v != "" {
		if !model.IsValidSetupResultFilterValue(v) {
			return apiErrorPtr(model.NewAPIError("invalid_query_param", "setup_result の値が不正です"))
		}
		filter.SetupResult = &v
	}
	if v := c.QueryParam("setup_tech_type"); v != "" {
		if !model.IsValidOkiTechType(v) {
			return apiErrorPtr(model.NewAPIError("invalid_query_param", "setup_tech_type の値が不正です"))
		}
		filter.SetupTechType = &v
	}
	if v := c.QueryParam("setup_in_corner"); v != "" {
		b, err := strconv.ParseBool(v)
		if err != nil {
			return apiErrorPtr(model.NewAPIError("invalid_query", "setup_in_corner は真偽値である必要があります"))
		}
		filter.SetupInCorner = &b
	}
	return nil
}

// parseListScopeAndPaging は削除済みの扱い(範囲) ・並べ替え ・件数と開始位置を読む。
// ここは誤りを返さない(整数として読めない件数 ・開始位置は指定が無いものとして扱う)。
func parseListScopeAndPaging(c *echo.Context, filter *combosvc.ListFilter) {
	if c.QueryParam("only_deleted") == "true" {
		filter.OnlyDeleted = true
	} else if c.QueryParam("include_deleted") == "true" {
		filter.IncludeDeleted = true
	}
	filter.Sort = c.QueryParam("sort")
	filter.Order = c.QueryParam("order")
	if v := c.QueryParam("limit"); v != "" {
		if n, err := strconv.Atoi(v); err == nil {
			filter.Limit = n
		}
	}
	if v := c.QueryParam("offset"); v != "" {
		if n, err := strconv.Atoi(v); err == nil {
			filter.Offset = n
		}
	}
}

// apiErrorPtr は誤りの応答をポインタで返す(nil を「誤りなし」に使うため)。
func apiErrorPtr(e model.APIErrorResponse) *model.APIErrorResponse {
	return &e
}

// loadListSetups は一覧のコンボに紐づくセットプレイをまとめて取る。
// セットプレイのサービスが無い ・コンボが 0 件 ・取得に失敗したときは nil を返す
// (失敗は警告に留め、一覧そのものは返す)。
func (h *Handler) loadListSetups(ctx context.Context, combos []*model.Combo) map[int64][]*setupsvc.SetupResponse {
	// セットプレイ情報をバッチ取得（N+1 回避）
	var setupsByComboID map[int64][]*setupsvc.SetupResponse
	if h.setupSvc != nil && len(combos) > 0 {
		comboIDs := make([]int64, len(combos))
		for i, c := range combos {
			comboIDs[i] = c.ID
		}
		sMap, sErr := h.setupSvc.ListSetupsByComboIDs(ctx, comboIDs)
		if sErr != nil {
			slog.WarnContext(ctx, "list combos: load setups failed", slog.String("err", sErr.Error()))
		} else {
			setupsByComboID = sMap
		}
	}
	return setupsByComboID
}

// toListItems はコンボを応答の行へ写し、セットプレイを載せる。
// セットプレイが無い行も空配列にする(キーを null にしない)。
func toListItems(combos []*model.Combo, setupsByComboID map[int64][]*setupsvc.SetupResponse) []ComboResponse {
	items := make([]ComboResponse, len(combos))
	for i, combo := range combos {
		items[i] = toComboResponse(combo, nil)
		svcSetups := setupsByComboID[combo.ID]
		if svcSetups != nil {
			summaries := make([]SetupSummary, len(svcSetups))
			for j, sv := range svcSetups {
				summaries[j] = SetupSummary{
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
			items[i].Setups = summaries
		}
		if items[i].Setups == nil {
			items[i].Setups = []SetupSummary{}
		}
	}
	return items
}

// countListTotal は絞り込みに一致する総数を返す。数えられなかったときは警告し、
// fallback(この応答に載った件数)を返す。
func (h *Handler) countListTotal(ctx context.Context, filter combosvc.ListFilter, fallback int) int {
	// ★総数は LIMIT を掛けずに数え直す。⇒ Total > Count が「上限で切り捨てた」の
	//   観測になる(M29-02 §2.1)。数えられなかった場合も一覧は返す
	//   (数えられないことを理由に一覧そのものを落とすと、被害が広がる)。
	total := fallback
	if n, cErr := h.service.Count(ctx, filter); cErr != nil {
		slog.WarnContext(ctx, "list combos: count failed",
			slog.String("err", cErr.Error()))
	} else {
		total = n
	}
	return total
}
