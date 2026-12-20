// Package setup はセットプレイのビジネスロジック(CRUD、VAL-S01〜S05)を集約する。
//
// 設計参照: DES-006 §3(VAL-S01〜S05)、SUPP-001 §7.5、M4-01 指示書 §4.3〜§4.4。
package setup

import (
	"context"
	"fmt"
	"strings"
	"unicode/utf8"

	"github.com/plexiblinp/tacpendium/internal/model"
	"github.com/plexiblinp/tacpendium/internal/service/validation"
)

const (
	CodeS01CharacterExists = "VAL-S01"
	CodeS02RecipeNotEmpty  = "VAL-S02"
	CodeS03MoveExists      = "VAL-S03"
	CodeS04Duplicate       = "VAL-S04"
	CodeS05ParentRequired  = "VAL-S05"
	// VAL-S06: セットプレイ名必須(C-03、ERROR)。DES-006 の正式番号は設計担当が CHANGE で確定する。
	CodeS06NameRequired = "VAL-S06"
	// CodeS07DuplicateInTrash は、登録しようとしたセットプレイと同じ親コンボに、同一レシピの
	// 論理削除済みセットプレイが在ることを表す(M23-05 §4.1・WARNING)。
	// ★POST /api/combos/:comboId/setups でのみ走る。CreateSetupInTx(コンボ同時登録)や
	//   PATCH では走らせない(M23-05 §4.5)。
	CodeS07DuplicateInTrash = "VAL-S07"
	// CodeR04DuplicateAliveSetup は、復元するセットプレイと同じ親コンボに、同一レシピの
	// 生きたセットプレイが在ることを表す(M23-05 §4.1・WARNING)。
	// ★VAL-R 系だが、判定に必要な材料(親コンボ・レシピハッシュ)が setup パッケージに
	//   閉じているため、VAL-R01 / VAL-R02 と違って本パッケージで定義している。
	CodeR04DuplicateAliveSetup = "VAL-R04"
	// CodeSMoveMissing は、レシピ中の move_id が moves に存在しないことを表す(M57-01 F-05・ERROR)。
	// 番号は DES-006 1.65.0 の VAL-S08(CHANGE-302。M57-02 で仮の名前から差し替えた)。
	// ★VAL-S03(該当キャラに無い＝他キャラの技・WARNING)とは別である。存在しない id は
	//   INSERT の FK 違反で 500 になっていたため、検証の段で 400 にする。
	CodeSMoveMissing = "VAL-S08"
	// CodeSParentCharacter は、セットプレイのキャラと親コンボのキャラが違うことを表す
	// (M57-01 仮説 9・ERROR)。番号は DES-006 1.65.0 の VAL-S09(CHANGE-302。M57-02 で差し替えた)。
	CodeSParentCharacter = "VAL-S09"
	// VAL-S10 ・S11: 入力の上限(M57-02・監査 F-06。番号は M57-02 指示書 §4.1 が振った)。
	// ★値の正本は internal/model/input_limits.go。字数はコードポイント数で数える。
	// ★S11 の対象＝名前 ・説明 ・各ステップの修飾の自由文(modifiers.notes)。
	CodeS10StepCount  = "VAL-S10"
	CodeS11TextLength = "VAL-S11"
)

// ValidationFailedError は、検証の結果を error として返す経路(戻り値に ValidationResult を
// 持たない CreateSetupLink)のための型(M57-01 仮説 9)。API は 400 validation_failed へ写す。
type ValidationFailedError struct {
	Result validation.ValidationResult
}

func (e *ValidationFailedError) Error() string {
	return "setup: validation failed"
}

// DetailsKeyExistingSetupID は VAL-S04(重複)で既存のセットプレイの id を載せる details のキー
// (M45-03 §4.4)。★API は 409 duplicate_setup の details へ同じキーで写す(api/setup)。
// ★画面は web/src/features/combo/types.ts の ComboErrorResponse の details.existingSetupId で読む(名前を揃えること)。
const DetailsKeyExistingSetupID = "existingSetupId"

// CharacterReader は VAL-S01 用のキャラ存在確認インタフェース。
type CharacterReader interface {
	ExistsByID(ctx context.Context, id int64) (bool, error)
}

// MoveReader は VAL-S03 ・VAL-S08 用の技存在確認インタフェース。
type MoveReader interface {
	ExistsForCharacter(ctx context.Context, characterID, moveID int64) (bool, error)
	// MoveExists は move_id が moves に存在するか(キャラを問わない)を返す(M57-01 F-05)。
	MoveExists(ctx context.Context, moveID int64) (bool, error)
}

// SetupDuplicateChecker は VAL-S04 用の重複判定インタフェース。
type SetupDuplicateChecker interface {
	FindDuplicateInCombo(ctx context.Context, comboID int64, characterID int64, recipeHash string, excludeSetupID *int64) (*int64, error)
}

// ValidationDeps はバリデーション関数が依存する外部リポジトリの集合。
type ValidationDeps struct {
	CharacterRepo CharacterReader
	MoveRepo      MoveReader
	SetupRepo     SetupDuplicateChecker
}

// ValidateSetupMoveExistence は VAL-S03(技存在確認)だけを単独で実行する。
//
// 復元経路(M23-04 §1.5-2)が使う。★判定内容は登録・更新経路と同一である——
// 元は ValidateSetupCreate と ValidateSetupUpdate に同じループが 2 つ書かれており、
// 復元で 3 つ目を書くと片方だけ直されて静かにずれるため、1 本へ切り出した。
//
// ★復元でこれを走らせる理由は「削除中に技が消えた」を見るためではない(moves に
// アプリ操作での削除経路が無い＝M23-04 §3.3-4 実査)。検証の緩かった経路で
// 登録時から不整合だった行に気づくためである(同 §4.5-2)。
func ValidateSetupMoveExistence(
	ctx context.Context,
	result *validation.ValidationResult,
	characterID int64,
	steps []model.SetupStep,
	deps ValidationDeps,
) {
	validateS03MoveExists(ctx, result, characterID, steps, deps, nil)
}

// validateSMoveIDsExist は、レシピ中の move_id が moves に存在するかを見る(M57-01 F-05・ERROR)。
// 存在しなかった move_id の集合を返す(VAL-S03 の WARNING を重ねないため)。
// ★復元の経路(ValidateSetupMoveExistence)では呼ばない(既存の行は FK により実在する id しか持てない)。
// ★存在の確かめに失敗したときは ERROR にしない。
func validateSMoveIDsExist(
	ctx context.Context,
	result *validation.ValidationResult,
	steps []model.SetupStep,
	deps ValidationDeps,
) map[int64]bool {
	missing := map[int64]bool{}
	if deps.MoveRepo == nil {
		return missing
	}
	for i, step := range steps {
		if step.MoveID == nil {
			continue
		}
		ok, err := deps.MoveRepo.MoveExists(ctx, *step.MoveID)
		if missing[*step.MoveID] || (err == nil && !ok) {
			missing[*step.MoveID] = true
			result.AddError(CodeSMoveMissing,
				fmt.Sprintf("steps[%d].moveId", i),
				fmt.Sprintf("ステップ %d の技 ID(%d) は存在しません", i+1, *step.MoveID))
		}
	}
	return missing
}

// validateS03MoveExists は VAL-S03 の本体(WARNING)。
// MoveRepo 未注入(テスト用の最小構成)では何もしない。
// skip は存在しないと判定済みの move_id(M57-01 F-05)。nil なら除かない。
func validateS03MoveExists(
	ctx context.Context,
	result *validation.ValidationResult,
	characterID int64,
	steps []model.SetupStep,
	deps ValidationDeps,
	skip map[int64]bool,
) {
	if deps.MoveRepo == nil {
		return
	}
	for i, step := range steps {
		if step.MoveID == nil || skip[*step.MoveID] {
			continue
		}
		exists, err := deps.MoveRepo.ExistsForCharacter(ctx, characterID, *step.MoveID)
		if err == nil && !exists {
			result.AddWarning(CodeS03MoveExists,
				fmt.Sprintf("steps[%d].moveId", i),
				fmt.Sprintf("ステップ %d の技 ID(%d) はこのキャラクターに存在しません", i+1, *step.MoveID))
		}
	}
}

// ValidateSetupCreate は新規作成時のバリデーションを実行する(VAL-S01〜S05)。
func ValidateSetupCreate(ctx context.Context, parentComboID int64, input CreateSetupInput, recipeHash string, deps ValidationDeps) validation.ValidationResult {
	var result validation.ValidationResult

	// VAL-S05: 親コンボ ID 必須（CHANGE-012、SUPP-001 §7.5.3）
	if parentComboID == 0 {
		result.AddError(CodeS05ParentRequired, "parentComboId", "親コンボ ID は必須です（セットプレイは親コンボに紐付く形でのみ作成可能）")
	}

	// VAL-S01: character_id が存在するキャラクターか
	if input.CharacterID > 0 {
		exists, err := deps.CharacterRepo.ExistsByID(ctx, input.CharacterID)
		if err == nil && !exists {
			result.AddError(CodeS01CharacterExists, "characterId", "指定されたキャラクターが存在しません")
		}
	} else {
		result.AddError(CodeS01CharacterExists, "characterId", "キャラクター ID は必須です")
	}

	// VAL-S06: セットプレイ名必須(C-03)
	if input.Name == nil || strings.TrimSpace(*input.Name) == "" {
		result.AddError(CodeS06NameRequired, "name", "セットプレイ名は必須です")
	}

	// VAL-S02: レシピが空でないか
	if len(input.Steps) == 0 {
		result.AddError(CodeS02RecipeNotEmpty, "steps", "レシピは 1 ステップ以上必要です")
	}

	// VAL-S10 ・S11(M57-02): 入力の上限
	ValidateSetupLengths(&result, input.Name, input.Description, &input.Steps)

	// M57-01 F-05: レシピ中の moveId がそもそも存在するか（ERROR）
	missing := validateSMoveIDsExist(ctx, &result, input.Steps, deps)
	// VAL-S03: レシピ中の moveId が該当キャラに存在する技か（WARNING）
	validateS03MoveExists(ctx, &result, input.CharacterID, input.Steps, deps, missing)

	// VAL-S04: 同一コンボ内の同一レシピ重複チェック
	if parentComboID != 0 && len(input.Steps) > 0 {
		existingID, err := deps.SetupRepo.FindDuplicateInCombo(ctx, parentComboID, input.CharacterID, recipeHash, nil)
		if err == nil && existingID != nil {
			// ★M45-03 §4.4: 既存のセットプレイの id を details に載せる(画面からリンクする)。
			result.AddErrorWithDetails(CodeS04Duplicate, "", "同一レシピのセットプレイが既にこのコンボに紐付いています",
				map[string]any{DetailsKeyExistingSetupID: *existingID})
		}
	}

	return result
}

// ValidateSetupUpdateName は更新の VAL-S06(セットプレイ名必須・C-03)を見る。
// Name 非 nil(変更指定)のときだけ検証し、空文字 ・空白だけへのクリアを禁止する。
// nil(名前を変更しない)は見ない。
//
// ★更新の全経路がこの 1 本を呼ぶ——レシピを送る更新(ValidateSetupUpdate)と、
// 名前 ・説明だけの更新(service.UpdateSetup の else 枝)。M65-01 の前は後者が呼んでおらず、
// 名前だけの PATCH で空の名前が保存できた(followup setup-patch-name-only-skips-val-s06)。
func ValidateSetupUpdateName(result *validation.ValidationResult, name *string) {
	if name != nil && strings.TrimSpace(*name) == "" {
		result.AddError(CodeS06NameRequired, "name", "セットプレイ名は必須です")
	}
}

// ValidateSetupUpdate は更新時のバリデーションを実行する（レシピ変更時のみ VAL-S02/S03/S04）。
func ValidateSetupUpdate(ctx context.Context, setupID int64, parentComboIDs []int64, input UpdateSetupInput, characterID int64, recipeHash string, deps ValidationDeps) validation.ValidationResult {
	var result validation.ValidationResult

	// VAL-S06: セットプレイ名必須(C-03)。レシピを送らない更新は本関数を通らないため、
	// service.UpdateSetup が同じ ValidateSetupUpdateName を直接呼ぶ(M65-01)。
	ValidateSetupUpdateName(&result, input.Name)

	if input.Steps == nil {
		return result
	}

	steps := *input.Steps

	// VAL-S02
	if len(steps) == 0 {
		result.AddError(CodeS02RecipeNotEmpty, "steps", "レシピは 1 ステップ以上必要です")
	}

	// VAL-S10 ・S11(M57-02): 入力の上限(送られた欄だけ)。
	// ★レシピを送らない更新では本関数自体が呼ばれない(service.UpdateSetup)。その経路は
	//   UpdateSetup が ValidateSetupLengths を直接呼んで名前 ・説明を見る。
	ValidateSetupLengths(&result, input.Name, input.Description, input.Steps)

	// M57-01 F-05 ・VAL-S03
	missing := validateSMoveIDsExist(ctx, &result, steps, deps)
	validateS03MoveExists(ctx, &result, characterID, steps, deps, missing)

	// VAL-S04: 各紐付きコンボで重複チェック
	if len(steps) > 0 {
		for _, comboID := range parentComboIDs {
			existingID, err := deps.SetupRepo.FindDuplicateInCombo(ctx, comboID, characterID, recipeHash, &setupID)
			if err == nil && existingID != nil {
				result.AddErrorWithDetails(CodeS04Duplicate, "", "同一レシピのセットプレイが既にこのコンボに紐付いています",
					map[string]any{DetailsKeyExistingSetupID: *existingID})
				break
			}
		}
	}

	return result
}

// ValidateSetupLengths は入力の上限 VAL-S10(ステップ数)・VAL-S11(名前 ・説明 ・ステップの修飾の
// 自由文の字数)を見る(ERROR・M57-02)。nil の引数(更新で送られなかった欄)は見ない。
//
// ★作成(ValidateSetupCreate)・更新(ValidateSetupUpdate と、レシピを送らない更新の
// service.UpdateSetup)の全経路がこの 1 本を呼ぶ(条件を写した 2 本目を書かない)。
// ★ステップの field は steps[i].modifiers.notes(i は 0 始まり＝VAL-S08 と同じ)。同梱は
// 呼び出し側が setups[k]. を前置きする。
func ValidateSetupLengths(result *validation.ValidationResult, name, description *string, steps *[]model.SetupStep) {
	for _, f := range []struct {
		field string
		value *string
		label string
	}{
		{"name", name, "セットプレイ名"},
		{"description", description, "説明"},
	} {
		if f.value == nil {
			continue
		}
		if n := utf8.RuneCountInString(*f.value); n > model.MaxSetupTextLength {
			result.AddError(CodeS11TextLength, f.field,
				fmt.Sprintf("%sは %d 字以内である必要があります(現在: %d)", f.label, model.MaxSetupTextLength, n))
		}
	}
	if steps == nil {
		return
	}
	if n := len(*steps); n > model.MaxSetupStepCount {
		result.AddError(CodeS10StepCount, "steps",
			fmt.Sprintf("レシピのステップは %d 手以内である必要があります(現在: %d)", model.MaxSetupStepCount, n))
	}
	for i, step := range *steps {
		if step.Modifiers == nil {
			continue
		}
		if n := utf8.RuneCountInString(step.Modifiers.Notes); n > model.MaxStepNotesLength {
			result.AddError(CodeS11TextLength, fmt.Sprintf("steps[%d].modifiers.notes", i),
				fmt.Sprintf("ステップ %d の補足は %d 字以内である必要があります(現在: %d)", i+1, model.MaxStepNotesLength, n))
		}
	}
}

// ---------------------------------------------------------------------------
// M23-05: 削除済み行と再登録の衝突(VAL-S07 / VAL-R04)
// ---------------------------------------------------------------------------
//
// ★★どちらも登録・復元を止めない WARNING である(M23-05 §4.1-1)。VAL-S04 の判定内容は
// 一切変えていない——あちらは ERROR で 409 duplicate_setup を返し続ける。

// ValidateS07DuplicateInTrash は VAL-S07 を判定する(M23-05 §4.1)。
//
// deleted は「同じ親コンボに紐付いており、論理削除済みで、レシピが一致する」セットプレイ。
// 母集団の絞り込みとレシピ比較はリポジトリ層が担う(FindDeletedDuplicateRefsInCombo)。
//
// ★親コンボが同じであることが条件である。異なる親への同一レシピは正当であり、
// VAL-S04 と同じ意味論を保つ(§4.1-2)。
func ValidateS07DuplicateInTrash(result *validation.ValidationResult, deleted []model.SetupRef) {
	if len(deleted) == 0 {
		return
	}
	result.AddWarningWithDetails(CodeS07DuplicateInTrash, "",
		fmt.Sprintf("同じレシピのセットプレイ %d 件が同じ親コンボのゴミ箱にもあります(登録は成功しています)", len(deleted)),
		validation.SetupRefDetails(deleted))
}

// ValidateR04DuplicateAliveSetup は VAL-R04 を判定する(M23-05 §4.1)。
//
// alive は「同じ親コンボに紐付いており、生きており、レシピが一致し、復元対象自身ではない」
// セットプレイ。★自分自身の除外はリポジトリ層(FindLiveDuplicateRefsInComboTx)が担う——
// 復元は deleted_at を NULL に戻してから検証するため、除外を落とすと必ずヒットする(§4.3)。
func ValidateR04DuplicateAliveSetup(result *validation.ValidationResult, alive []model.SetupRef) {
	if len(alive) == 0 {
		return
	}
	result.AddWarningWithDetails(CodeR04DuplicateAliveSetup, "",
		fmt.Sprintf("同じレシピのセットプレイ %d 件が既にこのコンボに紐付いています。復元したので重複して並んでいます", len(alive)),
		validation.SetupRefDetails(alive))
}
