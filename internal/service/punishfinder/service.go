// Package punishfinder は確定反撃サーチ(M18-02)の走査規則を一元化するサービスである。
//
// フレーム判定・レーン分け(地上/ダッシュ経由/ジャンプ経由)・除外規則(a〜h)・手動確認レーンの
// 振り分けをすべて本パッケージに集約し、FE は結果ツリーを描くだけにする(規則を FE に二重実装しない
// ＝既存 command-index の先例・DES-002 §4.2)。read-only の走査(Scan)と、検証状態の書き込み
// (始動技 verdict / コンボ採用 / pruning)を提供する。
package punishfinder

import (
	"context"
	"errors"

	"github.com/plexiblinp/tacpendium/internal/model"
	"github.com/plexiblinp/tacpendium/internal/repository/combo"
	"github.com/plexiblinp/tacpendium/internal/repository/punish"
	"github.com/plexiblinp/tacpendium/internal/service/depcheck"
	"github.com/plexiblinp/tacpendium/internal/service/validation"
)

// ErrInvalidGuardType は guard_type が許容値でない場合に返す(handler で 400)。
var ErrInvalidGuardType = errors.New("guard_type must be 'block' or 'just_parry'")

// ErrInvalidVerdict は verdict が許容値でない場合に返す(handler で 400)。
var ErrInvalidVerdict = errors.New("verdict must be 'adopted' or 'unreachable'")

// ErrComboNotFound は採用しようとしたコンボが無い(論理削除済みを含む)場合に返す(handler で 404)。
var ErrComboNotFound = punish.ErrComboNotFound

// AdoptRejectedError は採用の判定(M43-10)で拒否したことを表す(handler で 400 validation_failed)。
// Result に VAL-C17 の issue が入る。
type AdoptRejectedError struct {
	Result validation.ValidationResult
}

func (e *AdoptRejectedError) Error() string {
	return "punish adoption rejected: combo is not a punish counter version"
}

// ScanParams は走査の入力。
type ScanParams struct {
	SelfCharacterID     int64
	OpponentCharacterID int64
	GuardType           string
}

// Tree は走査結果(BE が算出済みの 3 階層ツリー + 手動確認レーン)。JSON 契約でもある。
type Tree struct {
	SelfCharacterID     int64              `json:"selfCharacterId"`
	OpponentCharacterID int64              `json:"opponentCharacterId"`
	GuardType           string             `json:"guardType"`
	Nodes               []OpponentMoveNode `json:"nodes"`             // 成立レーン(相手技→始動技→コンボ)
	ManualReviewNodes   []ManualReviewNode `json:"manualReviewNodes"` // 手動確認レーン(除外された相手技)
}

// OpponentMoveNode は成立レーンの相手技ノード(親)。
type OpponentMoveNode struct {
	MoveID    int64         `json:"moveId"`
	Code      string        `json:"code"`
	NameJa    *string       `json:"nameJa,omitempty"`
	Advantage int           `json:"advantage"` // 有利フレーム(ガード=-(on_block) / JP=recovery)
	Starters  []StarterNode `json:"starters"`
}

// StarterNode は始動技ノード(子)。判定根拠の異なるレーンは別ノードとして出す(silent に混ぜない)。
type StarterNode struct {
	MoveID int64   `json:"moveId"`
	Code   string  `json:"code"`
	NameJa *string `json:"nameJa,omitempty"`
	Lane   string  `json:"lane"` // ground|dash|jump
	// Category は始動技の moves.category(M43-12)。drive_impact なら、この始動技の下で作る PC 版は
	// インパクトの値になる(materialize と同じ判定)。画面は「登録して採用」の事前入力と文言に使う。
	Category string      `json:"category"`
	Startup  *int        `json:"startup,omitempty"`
	Slack    *int        `json:"slack,omitempty"`   // ダッシュ経由の残り猶予(地上/ジャンプは null)
	Verdict  *string     `json:"verdict,omitempty"` // adopted|unreachable|null(未検証)
	Note     *string     `json:"note,omitempty"`
	Combos   []ComboNode `json:"combos"`
}

// ComboNode は孫コンボノード。
type ComboNode struct {
	ComboID   int64 `json:"comboId"`
	Damage    *int  `json:"damage,omitempty"`
	StepCount int   `json:"stepCount"`
	// HitType は combos.hit_type(M18-03b)。始動技 ・相手技の走査述語には関与しない。FE が 2 つの条件に使う:
	//   - 変換ボタンの表示条件(§4.8・punish_counter 系は非表示)
	//   - ★M43-10: 採用のボタンの種類(タブの PC 版だけ「確定反撃に採用」。web/src/constants/punish.ts の punishAdoptButton)
	// ★M43-15: BE も孫コンボを載せるかの条件に使う＝もう一方のタブの PC 版は、この相手技に未採用なら載せない
	//   (otherTabPunishHitTypes)。
	HitType                *string `json:"hitType,omitempty"`
	Adopted                bool    `json:"adopted"` // combo_punishes に (combo, 相手技) が登録済みか
	HasMaterializedVersion bool    `json:"hasMaterializedVersion"`
	// Recipe は既定プリセットのレシピ表示文字列(recipe_cache から抽出)。
	// id だけではどのコンボか分からないため添える(2026-07-26 開発者フィードバック 7)。
	Recipe string `json:"recipe,omitempty"`
}

// ManualReviewNode は手動確認レーンの相手技ノード(除外理由バッジ付き)。
type ManualReviewNode struct {
	MoveID     int64   `json:"moveId"`
	Code       string  `json:"code"`
	NameJa     *string `json:"nameJa,omitempty"`
	ReasonCode string  `json:"reasonCode"` // distance_dependent|data_missing|unknown_damage|zero_recovery
	// RegisteredCombos はこの相手技に登録済みの確定反撃(M18-03a §4.5)。
	//
	// フレーム判定を経ておらず、成立ツリーの候補とは由来が違う(手動で登録されたもの)。
	// 当該相手技は始動技→コンボのツリーが出ないため、これが無いと登録済みでも画面に現れない
	// (DES-005 §5.20 既知の限界 2)。BE から配信することで FE が 2 系統の API を混ぜずに済み、
	// invalidate も既存の [punish-finder] 1 本で足りる。
	RegisteredCombos []RegisteredComboNode `json:"registeredCombos"`
}

// RegisteredComboNode は手動確認レーンに出す登録済み確定反撃 1 件。
// 成立ツリーの ComboNode と型を分けるのは、adopted(採否トグルの状態)を持たず
// 「登録済みであること自体」しか意味しないため(混ぜると採否の意味が曖昧になる)。
type RegisteredComboNode struct {
	ComboID           int64   `json:"comboId"`
	Damage            *int    `json:"damage,omitempty"`
	StepCount         int     `json:"stepCount"`
	HitType           *string `json:"hitType,omitempty"`
	StarterMoveCode   *string `json:"starterMoveCode,omitempty"`
	StarterMoveNameJa *string `json:"starterMoveNameJa,omitempty"`
	Note              *string `json:"note,omitempty"`
	Recipe            string  `json:"recipe,omitempty"`
}

// ComboLister は孫コンボの逆引きに必要な最小 IF(combo リポジトリが実装)。
//
// ★M43-15: レーンの照合(comboLane)にレシピの先頭が要るため FindStepsForCombos を足した。
// List はステップを読まない。
type ComboLister interface {
	List(ctx context.Context, filter combo.ListFilter) ([]*model.Combo, error)
	FindStepsForCombos(ctx context.Context, comboIDs []int64) (map[int64][]model.ComboStep, error)
}

// Service は確定反撃サーチの走査と検証状態の書き込みを提供する。
type Service interface {
	Scan(ctx context.Context, p ScanParams) (*Tree, error)
	SetStarterVerdict(ctx context.Context, selfCharacterID, opponentMoveID, starterMoveID int64, verdict string, note *string) error
	DeleteStarterVerdict(ctx context.Context, selfCharacterID, opponentMoveID, starterMoveID int64) error
	AddPunish(ctx context.Context, comboID, opponentMoveID int64, note *string) error
	RemovePunish(ctx context.Context, comboID, opponentMoveID int64) error
	AddPruning(ctx context.Context, selfCharacterID, opponentMoveID int64, note *string) error
	RemovePruning(ctx context.Context, selfCharacterID, opponentMoveID int64) error
}

type service struct {
	repo   punish.Repository
	combos ComboLister
	// defaultPresetID は config の [defaults] preset_id の現在値を返す(M20-05・D-360)。
	//
	// ★本フィールドと下の defaultRecipe だけが M20-05 の変更範囲である
	// (契約 F-3 の diff 0 に対する明示的な例外。候補集合の算出には触れていない)。
	// 既定プリセットを表す値を model 側の固定値で持つのをやめたため、レシピ表示文字列を
	// 取り出す側が「どのプリセットで表示するか」を渡す必要がある。
	defaultPresetID func() int64
}

// New はサービスを構築する。
//
// defaultPresetID が nil の場合は「既定プリセットが未注入」として扱い、Recipe は
// 空文字になる(preset.New と同じ nil 扱い)。本番配線では必ず渡すこと。
func New(repo punish.Repository, combos ComboLister, defaultPresetID func() int64) Service {
	// ★M45-01(§9.4-1): nil のまま本番で起動したら気付けるよう、生成時に警告する(動作は不変)。
	depcheck.WarnIfNil("punishfinder", "defaultPresetID", defaultPresetID == nil)
	return &service{repo: repo, combos: combos, defaultPresetID: defaultPresetID}
}

// defaultRecipe は既定プリセットのレシピ表示文字列を取り出す(M20-05・D-360)。
func (s *service) defaultRecipe(cache *string) string {
	if s.defaultPresetID == nil {
		return ""
	}
	return model.ExtractDefaultRecipe(cache, s.defaultPresetID())
}

func (s *service) SetStarterVerdict(ctx context.Context, selfCharacterID, opponentMoveID, starterMoveID int64, verdict string, note *string) error {
	if !verdictWhitelist[verdict] {
		return ErrInvalidVerdict
	}
	// ★M57-01 F-05: 存在しない id は 400(検証の ERROR)。着手前は FK 違反で 500 だった。
	if err := punish.CheckRefs(ctx, s.repo.FirstMissingRef,
		punish.Ref{Field: "selfCharacterId", Kind: punish.RefCharacter, ID: selfCharacterID},
		punish.Ref{Field: "opponentMoveId", Kind: punish.RefMove, ID: opponentMoveID},
		punish.Ref{Field: "starterMoveId", Kind: punish.RefMove, ID: starterMoveID},
	); err != nil {
		return err
	}
	return s.repo.UpsertStarter(ctx, selfCharacterID, opponentMoveID, starterMoveID, verdict, note)
}

func (s *service) DeleteStarterVerdict(ctx context.Context, selfCharacterID, opponentMoveID, starterMoveID int64) error {
	return s.repo.DeleteStarter(ctx, selfCharacterID, opponentMoveID, starterMoveID)
}

// AddPunish はコンボを確定反撃に採用する。
//
// ★M43-10: 採用できるのは hit_type がどちらかのタブのパニッシュカウンター版
// (model.IsAdoptablePunishHitType。M43-12 でインパクト始動の 2 値を含む 4 値)のコンボだけ。
// それ以外(ノーマル ・カウンターヒット ・未設定 等)は *AdoptRejectedError(VAL-C17)。
// 区分を hit_type で判定できない採用は両タブに出て、どちらのタブでも変換できてしまうため
// (D-1152 / D-1155)。探す画面の採用と「登録して採用」の両方がここを通る。
// ★既存の通常版の採用の行には触れない(変える ・消す ・変換しない)。
// ★判定と書き込みは 1 文である(repo.AddPunishIfHitTypeIn)。別の文に分けると、その間に区分を
// 変える PUT が割り込みうる(lan モード ・複数の利用者)。書けなかったときだけ、理由
// (コンボが無い ／ 区分が違う)を見分けるために hit_type を引き直す。
func (s *service) AddPunish(ctx context.Context, comboID, opponentMoveID int64, note *string) error {
	// ★M57-01 F-05: 存在しない相手の技は 400(検証の ERROR)。着手前は FK 違反で 500 だった。
	//   ★コンボが無いときは今までどおり 404(下の GetLiveComboHitType)。ここではコンボを見ない。
	if err := punish.CheckRefs(ctx, s.repo.FirstMissingRef,
		punish.Ref{Field: "opponentMoveId", Kind: punish.RefMove, ID: opponentMoveID},
	); err != nil {
		return err
	}
	written, err := s.repo.AddPunishIfHitTypeIn(ctx, comboID, opponentMoveID, note, model.AdoptablePunishHitTypes())
	if err != nil {
		return err
	}
	if written {
		return nil
	}
	if _, err := s.repo.GetLiveComboHitType(ctx, comboID); err != nil {
		return err
	}
	var result validation.ValidationResult
	result.AddError(validation.CodeC17PunishAdoptRequiresPC, "hitType", validation.MessageC17PunishAdoptRequiresPC)
	return &AdoptRejectedError{Result: result}
}

func (s *service) RemovePunish(ctx context.Context, comboID, opponentMoveID int64) error {
	return s.repo.RemovePunish(ctx, comboID, opponentMoveID)
}

func (s *service) AddPruning(ctx context.Context, selfCharacterID, opponentMoveID int64, note *string) error {
	// ★M57-01 F-05: 存在しない id は 400(検証の ERROR)。着手前は FK 違反で 500 だった。
	if err := punish.CheckRefs(ctx, s.repo.FirstMissingRef,
		punish.Ref{Field: "selfCharacterId", Kind: punish.RefCharacter, ID: selfCharacterID},
		punish.Ref{Field: "opponentMoveId", Kind: punish.RefMove, ID: opponentMoveID},
	); err != nil {
		return err
	}
	return s.repo.AddPruning(ctx, selfCharacterID, opponentMoveID, note)
}

func (s *service) RemovePruning(ctx context.Context, selfCharacterID, opponentMoveID int64) error {
	return s.repo.RemovePruning(ctx, selfCharacterID, opponentMoveID)
}
