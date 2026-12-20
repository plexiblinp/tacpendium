// Package setplay(api) はセットプレイ自動提案エンドポイント(M19-01)のハンドラを提供する。
package setplay

import (
	"context"
	"errors"
	"log/slog"
	"net/http"
	"strconv"
	"strings"

	"github.com/labstack/echo/v5"

	"github.com/plexiblinp/tacpendium/internal/model"
	setplaysvc "github.com/plexiblinp/tacpendium/internal/service/setplay"
)

// Handler はセットプレイ提案 API のハンドラ。
type Handler struct {
	service setplaysvc.Service
}

// NewHandler は Handler を構築する。
func NewHandler(service setplaysvc.Service) *Handler {
	return &Handler{service: service}
}

// GetSuggestions は GET /api/combos/:comboId/setplay-suggestions を処理する。
//
//	?n_min=1              // 省略時 1(gap モードでは無視)
//	&n_max=5              // 任意。meaty のみ。N の上限(持続の長い技で深い N を除外)
//	&sort=n|target        // 省略時 n(meaty=N 降順 / gap=G 昇順)
//	&target_move_id=123   // 任意。指定時はその技のみを target とする(M69-02: 汚連携のジャンプ攻撃 ・垂直ジャンプの技は名指しでも 0 件)
//	&mode=meaty|gap|filler // 省略時 meaty(既存挙動・後方互換)。filler は繋ぎだけ(M47-04)
//	&remain=4             // filler のとき必須。繋ぎの後に残るフレーム(0 以上の整数)
//	&g_min=1&g_max=13     // gap のときのみ。省略時 1〜13。範囲外は丸める
//	&limit=200            // 返却件数の上限。省略時既定・上限超過は丸める
//	&approach_only=true      // 任意(M47-05)。接近の手を含む提案だけ
//	&block_safe_only=true    // 任意(M47-05)。ガード時 0F 以上(on_block+N−1≥0)だけ。meaty のときだけ効く(他のモードでは無視)。当てる技がジャンプ攻撃の行は通す(M54-04)
//	&chain_cancel_only=true  // 任意(M47-05)。連打キャンセルを含む提案だけ
//
// 絞り込みの 3 つは省略時 false。true のものを AND で掛け、totalFound は絞った後の総数になる。
//
// 副作用なし(非永続)。KA が NULL のコンボは 400 系(code=knockdown_advantage_required)。
// KA が負のコンボは 200 + reason=knockdown_advantage_negative + items 空(§4.2)。
// mode=filler で remain ≥ KA のときは 200 + reason=remain_not_below_knockdown + items 空(M47-04)。
// 利用者が要求を取り消したら、サーバは計算を途中で止め、499 を返して INFO で記録する
// (500 ＋ ERROR にしない＝M47-03)。
func (h *Handler) GetSuggestions(c *echo.Context) error {
	comboID, err := parseIDParam(c, "comboId")
	if err != nil {
		return c.JSON(http.StatusBadRequest, model.NewAPIError("invalid_combo_id", "コンボ ID が不正です"))
	}

	params, err := parseSuggestParams(c)
	if err != nil {
		return c.JSON(http.StatusBadRequest, model.NewAPIError("invalid_query_parameter", err.Error()))
	}

	res, err := h.service.SuggestForCombo(c.Request().Context(), comboID, params)
	if err != nil {
		return writeSuggestError(c, err)
	}

	return c.JSON(http.StatusOK, toResponse(res))
}

// parseSuggestParams はクエリを提案の条件へ読む。最初に読めなかったクエリの文言を error で返す
// (呼び手は文言をそのまま 400 の message にする)。読む順は返る文言を決めるため変えない。
// 解析の関数が返す error は包まないこと(包むと文言がそのまま応答に出る)。
func parseSuggestParams(c *echo.Context) (setplaysvc.SuggestParams, error) {
	var params setplaysvc.SuggestParams
	for _, parse := range []func(*echo.Context, *setplaysvc.SuggestParams) error{
		parseBaseParams,
		parseRefineFilters,
		parseTargetMoveID,
		parseModeAndRemain,
		parseIntLimits,
	} {
		if err := parse(c, &params); err != nil {
			return setplaysvc.SuggestParams{}, err
		}
	}
	return params, nil
}

// parseBaseParams は持続番号の下限 ・並べ替え ・対象の種別 ・ダメージ 0 の技を含めるかを読む。
func parseBaseParams(c *echo.Context, params *setplaysvc.SuggestParams) error {
	if v := c.QueryParam("n_min"); v != "" {
		n, err := strconv.Atoi(v)
		if err != nil {
			return errors.New("n_min は整数")
		}
		params.NMin = n
	}

	switch setplaysvc.SuggestSort(c.QueryParam("sort")) {
	case "", setplaysvc.SortByN:
		params.Sort = setplaysvc.SortByN
	case setplaysvc.SortByTarget:
		params.Sort = setplaysvc.SortByTarget
	default:
		return errors.New("sort は n または target")
	}

	// target_types: カンマ区切り。省略時は既定(通常技・特殊技・必殺技(弾))。
	if v := c.QueryParam("target_types"); v != "" {
		params.TargetTypes = splitCSV(v)
	} else {
		params.TargetTypes = defaultTargetTypes()
	}

	if v := c.QueryParam("include_zero_damage"); v != "" {
		b, err := strconv.ParseBool(v)
		if err != nil {
			return errors.New("include_zero_damage は真偽値")
		}
		params.IncludeZeroDamage = b
	}
	return nil
}

// parseRefineFilters は結果の行の絞り込みの真偽値を読む。
func parseRefineFilters(c *echo.Context, params *setplaysvc.SuggestParams) error {
	// 結果の行の絞り込み(M47-05・CHANGE-254)。真偽値のみ受ける。
	for _, p := range []struct {
		key string
		dst *bool
	}{
		{"approach_only", &params.ApproachOnly},
		{"block_safe_only", &params.BlockSafeOnly},
		{"chain_cancel_only", &params.ChainCancelOnly},
	} {
		if v := c.QueryParam(p.key); v != "" {
			b, err := strconv.ParseBool(v)
			if err != nil {
				return errors.New(p.key + " は真偽値")
			}
			*p.dst = b
		}
	}
	return nil
}

// parseTargetMoveID は当てる技の明示の指定を読む。
func parseTargetMoveID(c *echo.Context, params *setplaysvc.SuggestParams) error {
	if v := c.QueryParam("target_move_id"); v != "" {
		id, err := strconv.ParseInt(v, 10, 64)
		if err != nil || id <= 0 {
			return errors.New("target_move_id は正の整数")
		}
		params.TargetMoveID = &id
	}
	return nil
}

// parseModeAndRemain は提案のモードと、繋ぎだけのモードのときの残りのフレームを読む。
func parseModeAndRemain(c *echo.Context, params *setplaysvc.SuggestParams) error {
	// mode: 省略時 meaty(後方互換)。それ以外の未知値は 400。
	switch v := c.QueryParam("mode"); v {
	case "", setplaysvc.ModeMeaty:
		params.Mode = setplaysvc.ModeMeaty
	case setplaysvc.ModeGap:
		params.Mode = setplaysvc.ModeGap
	case setplaysvc.ModeFiller:
		params.Mode = setplaysvc.ModeFiller
	default:
		return errors.New("mode は meaty / gap / filler のいずれか")
	}

	// remain: filler のとき必須・0 以上の整数(M47-04)。他のモードでは読まない。
	if params.Mode == setplaysvc.ModeFiller {
		v := c.QueryParam("remain")
		n, err := strconv.Atoi(v)
		if v == "" || err != nil || n < 0 {
			return errors.New("remain は 0 以上の整数(mode=filler のとき必須)")
		}
		params.Remain = n
	}
	return nil
}

// parseIntLimits は持続番号の上限 ・gap の範囲 ・返却件数の上限を読む。
func parseIntLimits(c *echo.Context, params *setplaysvc.SuggestParams) error {
	// n_max / g_min / g_max / limit: 整数のみ検査し、範囲丸めはサービス側(絞り込み設定＝不正入力ではない)。
	for _, p := range []struct {
		key string
		dst *int
	}{
		{"n_max", &params.NMax},
		{"g_min", &params.GMin},
		{"g_max", &params.GMax},
		{"limit", &params.Limit},
	} {
		if v := c.QueryParam(p.key); v != "" {
			n, err := strconv.Atoi(v)
			if err != nil {
				return errors.New(p.key + " は整数")
			}
			*p.dst = n
		}
	}
	return nil
}

// writeSuggestError はサービスのエラーを応答へ写す。
func writeSuggestError(c *echo.Context, err error) error {
	switch {
	case errors.Is(err, setplaysvc.ErrComboNotFound):
		return c.JSON(http.StatusNotFound, model.NewAPIError("not_found", "コンボが見つかりません"))
	case errors.Is(err, setplaysvc.ErrInvalidRemain):
		return c.JSON(http.StatusBadRequest, model.NewAPIError("invalid_query_parameter", "remain は 0 以上の整数"))
	case errors.Is(err, setplaysvc.ErrKnockdownNotSet):
		// UI はこの code を見て「有利フレーム未入力のため提案できません」と表示する。
		return c.JSON(http.StatusBadRequest, model.NewAPIError("knockdown_advantage_required", "有利フレーム未入力のため提案できません"))
	case errors.Is(err, context.Canceled) && c.Request().Context().Err() != nil:
		// 利用者が要求を取り消した(M47-03・CHANGE-253 d)。サーバの誤りではないため
		// ERROR を出さず 500 にもしない。アクセスログが 499 を INFO で 1 行残す。
		// ★要求自身の ctx が取り消されていることも確かめる——計算の内部から
		//   context.Canceled が来ただけで利用者の取り消しと取り違えないため。
		return c.NoContent(model.StatusClientClosedRequest)
	default:
		slog.ErrorContext(c.Request().Context(), "get setplay suggestions", slog.String("err", err.Error()))
		return c.JSON(http.StatusInternalServerError, model.NewAPIError("internal_error", "提案取得中にサーバーエラーが発生しました"))
	}
}

// defaultTargetTypes は target_types 省略時の既定(通常技・特殊技・必殺技(弾))。
func defaultTargetTypes() []string {
	return []string{
		setplaysvc.TargetTypeNormal,
		setplaysvc.TargetTypeUnique,
		setplaysvc.TargetTypeSpecialProjectile,
	}
}

// splitCSV はカンマ区切り文字列を trim 済み・空要素除去のスライスにする。
func splitCSV(s string) []string {
	parts := strings.Split(s, ",")
	out := make([]string, 0, len(parts))
	for _, p := range parts {
		p = strings.TrimSpace(p)
		if p != "" {
			out = append(out, p)
		}
	}
	return out
}

func parseIDParam(c *echo.Context, name string) (int64, error) {
	s := c.Param(name)
	if s == "" {
		return 0, errors.New("param is empty")
	}
	id, err := strconv.ParseInt(s, 10, 64)
	if err != nil || id <= 0 {
		return 0, errors.New("invalid id")
	}
	return id, nil
}
