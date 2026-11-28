package combo

import (
	"context"
	"database/sql"
	"fmt"

	"github.com/plexiblinp/tacpendium/internal/model"
	"github.com/plexiblinp/tacpendium/internal/service/validation"
)

// ---------------------------------------------------------------------------
// UpdateMetadata(PATCH /api/combos/:id)
// ---------------------------------------------------------------------------

// applyMetadataInput は current のコピーに input の Present なフィールドを適用した
// 「更新後の状態」を返す(current は変更しない)。バリデーション専用で、永続化には
// 使わない(永続化は repository.UpdateMetadata が SQL 側で同じ規則を適用する)。
// 空の current を渡すと「input の新値のみを持つ検証用プローブ」になる。
func applyMetadataInput(current *model.Combo, input UpdateMetadataInput) *model.Combo {
	merged := *current
	if input.IsDraft != nil {
		merged.IsDraft = *input.IsDraft
	}
	if input.Damage.Present {
		merged.Damage = input.Damage.Value
	}
	if input.DriveAvailableAtStart.Present {
		merged.DriveAvailableAtStart = input.DriveAvailableAtStart.Value
	}
	if input.SAAvailableAtStart.Present {
		merged.SAAvailableAtStart = input.SAAvailableAtStart.Value
	}
	if input.DriveDamage.Present {
		merged.DriveDamage = input.DriveDamage.Value
	}
	if input.SAGaugeConsumed.Present {
		merged.SAGaugeConsumed = input.SAGaugeConsumed.Value
	}
	if input.DriveGaugeConsumed.Present {
		merged.DriveGaugeConsumed = input.DriveGaugeConsumed.Value
	}
	if input.KnockdownAdvantage.Present {
		merged.KnockdownAdvantage = input.KnockdownAdvantage.Value
	}
	// ★M37-01: マス数 2 列。★検証(ValidateMetadataRanges)が新値を見るために要る。
	//   ★position は merge しない —— 区分をまたぐマス変更はフロントが PUT へ振り分ける。
	if input.StartPositionMass.Present {
		merged.StartPositionMass = input.StartPositionMass.Value
	}
	if input.CarryDistanceMass.Present {
		merged.CarryDistanceMass = input.CarryDistanceMass.Value
	}
	// ★M27-02b: NOT NULL の bool なので Value(*bool)の nil は「変更なし」ではなく
	//   present の有無で判定する。present + nil は起きない(zod / DTO とも bool を送る)。
	if input.OkiVerified.Present && input.OkiVerified.Value != nil {
		merged.OkiVerified = *input.OkiVerified.Value
	}
	if input.Memo.Present {
		merged.Memo = input.Memo.Value
	}
	if input.Situation.Present {
		merged.Situation = input.Situation.Value
	}
	// メディア 3 列(M17-01): 緩検証(VAL 非連動)だが、検証プローブの網羅性維持のため
	// memo と同様に merge しておく。
	if input.Link.Present {
		merged.Link = input.Link.Value
	}
	if input.VideoPath.Present {
		merged.VideoPath = input.VideoPath.Value
	}
	if input.ImagePath.Present {
		merged.ImagePath = input.ImagePath.Value
	}
	// 起き攻めオプション(M16-03): replace-set。nil=不変更 / 非 nil=全置換。
	// VAL-C11 は置換後の状態(merged.OkiOptions)に対して検証する。
	if input.OkiOptions != nil {
		merged.OkiOptions = *input.OkiOptions
	}
	return &merged
}

func (s *service) UpdateMetadata(ctx context.Context, id int64, version int, input UpdateMetadataInput) (*model.Combo, validation.ValidationResult, error) {
	result := validation.ValidationResult{}

	// ★★トランザクションを先に開く(M24-11 / CHANGE-136。★レビュー指摘 高-1 で追加)————
	// 本経路は VAL-C02 の 4 経路目である。仮登録→本登録の昇格(下記)は
	// 「is_draft を 0 にする」＝重複判定の母集団へ行を持ち込む操作であり、
	// POST / PUT / materialize と同型の check-then-act になる。
	//
	// ★同一識別キーの仮登録 2 件を同時に昇格させる、または昇格と POST を同時に走らせると、
	// 双方が「重複なし」を見て双方が本登録になりうる。
	//
	// ★★CHANGE-136 §2.3 の適用面は「POST / PUT / materialize の 3 経路」と書かれているが、
	// 実装の適用面は 4 経路である(設計卓は実装ソースを読めないため＝指示書 §1.1.4)。
	// ⇒ as-built は 4 経路。設計卓へ申し送る。
	//
	// ★昇格しない PATCH(メタデータのみの更新)では VAL-C02 は走らない。それでも tx を先に
	// 開くのは、経路ごとに開き方を選ぶと「次に足す経路が忘れる」ためである(§4.1.2 と同じ理由)。
	tx, err := s.db.BeginTx(ctx, nil)
	if err != nil {
		return nil, result, busyOr(err, "begin tx")
	}
	defer func() {
		if err != nil {
			_ = tx.Rollback()
		}
	}()

	// ★★本経路は「更新前の姿」を最大 4 か所で要る(昇格判定 / VAL-C15 / KA 変更 /
	//   M37-05 のマス数補完)。FindByID は attachComboChildren 経由で steps / tags /
	//   okiOptions / starterMoveCode まで読む重い呼び出しであり、そのたびに引くと
	//   PATCH 1 回あたりの往復が積み上がる。⇒ 1 回だけ引いて使い回す。
	//
	// ★★各呼び出し元のエラーの扱いは変えていない —— 本ヘルパは素の FindByID と
	//   同じ (値, エラー) を返すだけであり、握り潰し方の違い(KA 変更の分岐は
	//   findErr == nil のときだけ進む)は呼び出し側にそのまま残してある。
	// ★読むのは tx の外である(既存 3 か所と同じ)。版による楽観ロックが守る。
	var loadedCurrent *model.Combo
	currentBefore := func() (*model.Combo, error) {
		if loadedCurrent != nil {
			return loadedCurrent, nil
		}
		c, loadErr := s.repo.FindByID(ctx, id)
		if loadErr != nil {
			return nil, loadErr
		}
		loadedCurrent = c
		return c, nil
	}

	var invalid bool
	result, invalid, err = s.validateMetadataPatch(ctx, tx, input, currentBefore)
	if err != nil {
		return nil, result, err
	}
	if invalid {
		_ = tx.Rollback()
		return nil, result, nil
	}

	if err = s.checkMetadataKAChange(ctx, id, input, currentBefore); err != nil {
		return nil, result, err
	}

	// ★★★M37-05: 不変条件 start_position_mass IS NULL ⇔ position = 不問 を PATCH でも守る
	//   (D-864)。★POST / PUT は着手前から normalizePositionAndMass で成り立っており、
	//   穴は本経路 1 本だけであった(CHANGE-195 §2.3 の「持たせなかった分岐 1」)。
	//
	// ★★normalizePositionAndMass はここから呼ばない —— 同関数は導出(マス数 → position)も
	//   行い、区分をまたぐマス数が届くと position が黙って変わるためである(指示書 §0.3 / §4.1)。
	//   ⇒ 補完の半分だけを持つ fillStartPositionMassForPatch を使う。
	//
	// ★current を引くのは「キー不在(= Present == false)のときの更新後の値」が DB 側にしか
	//   無いためである。★FindByID は行が無いとき ErrNotFound を返し、直後の
	//   repo.UpdateMetadata が返す値と同一である ⇒ エラー面は変わらない。
	currentForMass, findErr := currentBefore()
	if findErr != nil {
		err = findErr
		return nil, result, err
	}
	fillStartPositionMassForPatch(currentForMass, &input)

	if _, err = s.repo.UpdateMetadata(ctx, tx, id, version, input); err != nil {
		return nil, result, err // ErrNotFound / ErrConflict は呼出側で判別
	}

	if err = s.writeMetadataChildrenTx(ctx, tx, id, input); err != nil {
		return nil, result, err
	}

	if err = tx.Commit(); err != nil {
		return nil, result, fmt.Errorf("commit: %w", err)
	}

	saved, err := s.repo.FindByID(ctx, id)
	if err != nil {
		return nil, result, err
	}
	filterTagsByUser(saved, input.UserID)
	return saved, result, nil
}

// validateMetadataPatch は PATCH の検証を行う(昇格ならフルバリデーション、そうでなければ範囲と
// 本登録の必須項目)。invalid が true なら検証エラーであり、呼び出し側が tx を戻して result を返す。
// ★tx は重複判定の読みに使うだけで、閉じるのは呼び出し側である。
func (s *service) validateMetadataPatch(ctx context.Context, tx *sql.Tx, input UpdateMetadataInput, currentBefore func() (*model.Combo, error)) (result validation.ValidationResult, invalid bool, err error) {
	// M2-02: is_draft を true→false に変更する場合（本登録昇格）、フルバリデーションを実行。
	// 検証対象は「同一リクエストの新値を反映した後の状態」(applyMetadataInput)。DB 上の旧値に
	// 対して検証すると、昇格と同時に渡された範囲外メタデータが素通りする。
	promoting := false
	if input.IsDraft != nil && !*input.IsDraft {
		current, findErr := currentBefore()
		if findErr != nil {
			return result, false, findErr
		}
		if current.IsDraft {
			promoting = true
			merged := applyMetadataInput(current, input)
			hash := CalcRecipeHash(current.Steps)
			// ★判定を同じトランザクションの内側で、その tx を使って読む。
			result = validation.ValidateComboForCreate(ctx, merged, current.Steps, false, hash, s.txScopedDeps(tx))
			if result.HasError() {
				return result, true, nil
			}
		}
	}

	// 軽量バリデーション(範囲チェックのみ。重複判定や recipe バリデーションは PUT で扱う)。
	// 値ありのときのみ範囲チェック(present+null=NULL クリアは対象外)。範囲は Create 経路と
	// 同一基準(VAL-C04/C05/C13/C19 ・位置のマス数 VAL-RANGE ・M57-02 の字数 VAL-C22/C24 = ERROR で保存中止、
	// VAL-C10 = WARNING)。PATCH はステップを運ばないため VAL-C23/C25 は無い。
	// 昇格時は上のフルバリデーションが merged に対して同じチェックを実施済みのためスキップ。
	// 注: drive_available_at_start は M16-01 で INTEGER→REAL 化済み(0.5 刻み・旧マイグレ 000019)。
	if !promoting {
		validation.ValidateMetadataRanges(&result, applyMetadataInput(&model.Combo{}, input))
		if result.HasError() {
			return result, true, nil
		}

		// ★★M27-02b(VAL-C15): 本登録の必須項目は PATCH でも守る。
		//
		// ★★ここを抜かすと、必須化を守るのがフロントの zod だけになる——
		//   **編集画面の保存は識別キーが変わらない限り PATCH である**
		//   (utils.hasKeyChanges)。⇒ PUT だけに掛けると主経路が素通りする。
		//   `DES-006` §1.1 は「BE が主たる責任者・FE は第一防衛線」と定めている。
		// ★★`UpdateMetadataInput` の 4 欄は Optional であり present+null は
		//   NULL クリアとして通る。⇒ 掛けないと **必須にしたばかりの欄を空にできる**。
		//
		// ★見るのは「更新後の姿」である。入力だけを見ると、今回触っていない欄が
		//   未入力に見えて誤って咎める。
		// ★仮登録のままなら掛けない(SUPP-001 §2.1)。本登録へ変わる場合は上の
		//   promoting 分岐がフルバリデーションを済ませているのでここへは来ない。
		current, findErr := currentBefore()
		if findErr != nil {
			return result, false, findErr
		}
		if !current.IsDraft {
			validation.ValidateRequiredForPublished(&result, applyMetadataInput(current, input))
			if result.HasError() {
				return result, true, nil
			}
		}
	}

	return result, false, nil
}

// checkMetadataKAChange は、KA を変えるのに引き継ぎの指定が無く、紐付いたセットプレイが在る PATCH を
// ErrMissingSetupCarryOptions で止める。★読むのは tx の外である(更新前の姿 ・紐付けの件数)。
func (s *service) checkMetadataKAChange(ctx context.Context, id int64, input UpdateMetadataInput, currentBefore func() (*model.Combo, error)) error {
	// M4-03: KA 変更(present。値更新・NULL クリアいずれも変更扱い)+ setupCarryOptions nil + 紐付き setup ≥ 1 → エラー
	if input.KnockdownAdvantage.Present && input.SetupCarryOptions == nil {
		current, findErr := currentBefore()
		if findErr == nil && !intPtrEqual(current.KnockdownAdvantage, input.KnockdownAdvantage.Value) {
			count, countErr := s.repo.CountComboSetupsByComboID(ctx, id)
			if countErr != nil {
				return fmt.Errorf("count combo setups: %w", countErr)
			}
			if count > 0 {
				return ErrMissingSetupCarryOptions
			}
		}
	}

	return nil
}

// writeMetadataChildrenTx は PATCH の子テーブル(タグ ・起き攻め ・セットプレイの紐付け)を tx の中で
// 置き換える。返すエラーは呼び出し側がそのまま返す(defer の Rollback の条件に載せる)。
func (s *service) writeMetadataChildrenTx(ctx context.Context, tx *sql.Tx, id int64, input UpdateMetadataInput) error {
	if input.TagIDs != nil {
		if err := s.repo.ReplaceTagAssociations(ctx, tx, id, input.UserID, *input.TagIDs); err != nil {
			if isInvalidTagIDErr(err) {
				return ErrInvalidTagID
			}
			return fmt.Errorf("replace tag associations: %w", err)
		}
	}

	// 起き攻めオプション(M16-03): replace-set。nil=不変更 / 非 nil(空含む)=全置換。
	if input.OkiOptions != nil {
		if err := s.repo.ReplaceOkiOptions(ctx, tx, id, *input.OkiOptions); err != nil {
			return fmt.Errorf("replace oki options: %w", err)
		}
	}

	// M4-03: setupCarryOptions の処理
	if input.SetupCarryOptions != nil {
		switch input.SetupCarryOptions.Mode {
		case "carry_all":
			// combo_setups は変更しない
		case "unlink_all":
			if err := s.repo.DeleteComboSetupsByComboID(ctx, tx, id); err != nil {
				return fmt.Errorf("unlink all setups: %w", err)
			}
		case "individual":
			if err := s.repo.DeleteComboSetupsByComboIDExcluding(ctx, tx, id, input.SetupCarryOptions.CarrySetupIDs); err != nil {
				return fmt.Errorf("unlink excluded setups: %w", err)
			}
		default:
			return ErrInvalidSetupCarryMode
		}
	}

	return nil
}
