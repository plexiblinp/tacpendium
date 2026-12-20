package combo

import (
	"context"
	"database/sql"
	"errors"
	"fmt"

	"github.com/plexiblinp/tacpendium/internal/model"
	setupsvc "github.com/plexiblinp/tacpendium/internal/service/setup"
	"github.com/plexiblinp/tacpendium/internal/service/validation"
)

// ---------------------------------------------------------------------------
// UpdateWithKeyChange(PUT /api/combos/:id、レシピ等の重複判定キー変更)
// ---------------------------------------------------------------------------

// HANDOVER-001 §3.1: キー変更編集は「旧コンボ論理削除 → 新コンボ作成 →
// combo_setups 引き継ぎ」をトランザクション内で実行。
func (s *service) UpdateWithKeyChange(ctx context.Context, oldID int64, version int, input CreateInput) (*model.Combo, validation.ValidationResult, error) {
	// ★M65-01(VAL-C26): 上書きは同梱のセットプレイ(input.Setups)を読まない。空でない配列は
	//   黙って捨てずに断る。★トランザクションを開く前に返す ⇒ 何も書かず、版も進めない。
	//   nil ・空の配列(len==0)は今のまま通す。
	if len(input.Setups) > 0 {
		var result validation.ValidationResult
		result.AddError(validation.CodeC26PutSetupsNotAccepted, "setups", validation.MessageC26PutSetupsNotAccepted)
		return nil, result, nil
	}
	// ★マス数と区分を整合させてから進む(重複判定より前であること)。
	normalizePositionAndMass(&input)
	combo, steps := buildComboFromInput(input)
	hash := CalcRecipeHash(steps)

	// ★★トランザクションを先に開く(M24-11 / CHANGE-136)————————————————
	// POST と同じ理由である。開始時点で write lock を取り、判定と登録の間に
	// 割り込まれない 1 つの操作にする。
	tx, err := s.db.BeginTx(ctx, nil)
	if err != nil {
		return nil, validation.ValidationResult{}, busyOr(err, "begin tx")
	}
	defer func() {
		if err != nil {
			_ = tx.Rollback()
		}
	}()

	// バリデーション(重複判定では旧コンボを除外したいが、論理削除されると候補から
	// 自然に消えるため、旧コンボを先に削除してから VAL を実行する作りでも良い。
	// ここでは VAL 後に同一トランザクションで削除→挿入する素直な実装にする)。
	//
	// ★★判定は「旧行がまだ生きている」時点で行う。この順序は変えていない———————
	// 下の論理削除より前に置くことが要である。後ろへ動かすと旧行が候補から消え、
	// 「キーを変えない PUT は自分の旧行に当たる」という既存の挙動が黙って変わる。
	// その挙動自体は本サブの射程外であり、変えない(指示書 M24-11 §1.3-3)。
	result := validation.ValidateComboForCreate(ctx, combo, steps, input.IsDraft, hash, s.txScopedDeps(tx))
	if result.HasError() {
		// 旧コンボの id と一致する候補が VAL-C02 でヒットしている可能性を後で除外する余地あり。
		// 実装簡素化のため、現状は呼出側に「oldID が候補にいる場合はクライアント側で承認」を委ねる。
		// M1-03 の curl シナリオでは PUT は本質的にレシピ変更なので問題は起きにくい。
		_ = tx.Rollback()
		return nil, result, nil
	}

	// ★M43-10: 確定反撃に採用済みのコンボの hit_type を、パニッシュカウンター版でない値へ変える
	// 保存は VAL-C18 で止める(採用を黙って外さない ・区分を判定できない採用を作らない)。
	// 下の carryKeyChangeRefsTx(MovePunishReferences)は採用を新行へそのまま付け替えるため、
	// ここで止めないと「通常版の採用」がこの経路から生まれる。
	var adoptedResult validation.ValidationResult
	if adoptedResult, err = checkAdoptedHitTypeChangeTx(ctx, tx, oldID, combo.HitType); err != nil {
		return nil, result, err
	}
	if adoptedResult.HasError() {
		_ = tx.Rollback()
		return nil, adoptedResult, nil
	}

	// ★M57-01 仮説 9(レビュー 中-2): キャラを変える PUT が紐付いたセットプレイを新行へ引き継ぐと、
	// 親と違うキャラのセットプレイが生まれる(画面の編集はキャラを固定しているため API の直叩きだけの経路)。
	var charResult validation.ValidationResult
	if charResult, err = s.checkKeyChangeCharacterCarry(ctx, oldID, combo.CharacterID, input); err != nil {
		return nil, result, err
	}
	if charResult.HasError() {
		_ = tx.Rollback()
		return nil, charResult, nil
	}

	if err = s.checkKeyChangeKACarry(ctx, oldID, input); err != nil {
		return nil, result, err
	}

	if err = s.softDeleteOldForKeyChangeTx(ctx, tx, oldID, version); err != nil {
		return nil, result, err
	}

	var newID int64
	if newID, err = s.insertSuccessorTx(ctx, tx, oldID, combo, steps); err != nil {
		return nil, result, err
	}

	if err = s.carrySetupLinksTx(ctx, tx, oldID, newID, input); err != nil {
		return nil, result, err
	}

	if err = s.carryKeyChangeRefsTx(ctx, tx, oldID, newID, input); err != nil {
		return nil, result, err
	}

	if err = tx.Commit(); err != nil {
		return nil, result, fmt.Errorf("commit: %w", err)
	}

	// ★読み直しの失敗はエラーとして返す(M52-04。PATCH＝UpdateMetadata と同じく包まずに返す)。
	//   コミットは済んでおり、戻さない(旧行は論理削除 ・新行は在る)。
	//   ★err へは入れない——コミットの後に defer の Rollback を呼ばせないため。
	saved, getErr := s.repo.FindByID(ctx, newID)
	if getErr != nil {
		return nil, result, getErr
	}
	filterTagsByUser(saved, input.UserID)
	return saved, result, nil
}

// checkAdoptedHitTypeChangeTx は、確定反撃に採用済み(combo_punishes に行がある)の旧行の hit_type を
// パニッシュカウンター版でない値へ変える PUT を VAL-C18 で止める(M43-10 §1.2-3)。
//
//   - 止めるのは「採用あり かつ hit_type が変わる かつ 新しい値が PC 系でない」だけである。
//   - ★「変わる」を条件に入れるのは、既存の通常版の採用(M43-10 より前に作られた行)を
//     区分のまま編集する保存(レシピの修正等)を止めないため。新しく区分の分からない採用を
//     作るわけではない(§9.4-1 (a)＝既存の行は今のまま)。
//   - PC 系どうし(model.AdoptablePunishHitTypes の 4 値の間。例 punish_counter ⇄ just_parry_punish_counter ・
//     punish_counter ⇄ drive_impact_punish_counter〔M43-12〕)の変更は通す(§9.4-2 (a)。
//     区分は hit_type で判定できるまま。別のタブの値へ変えたときは採用は別のタブへ移る)。
//   - 旧行が無い ・論理削除済みなら判定しない(この後の softDeleteOldForKeyChangeTx が ErrNotFound を返す)。
func checkAdoptedHitTypeChangeTx(ctx context.Context, tx *sql.Tx, oldID int64, newHitType *string) (validation.ValidationResult, error) {
	var result validation.ValidationResult
	var oldHitType sql.NullString
	var adopted bool
	err := tx.QueryRowContext(ctx,
		`SELECT c.hit_type, EXISTS(SELECT 1 FROM combo_punishes cp WHERE cp.combo_id = c.id)
		 FROM combos c WHERE c.id = ? AND c.deleted_at IS NULL`, oldID).Scan(&oldHitType, &adopted)
	if errors.Is(err, sql.ErrNoRows) {
		return result, nil
	}
	if err != nil {
		return result, fmt.Errorf("read adopted hit_type: %w", err)
	}
	if !adopted || model.IsAdoptablePunishHitType(newHitType) {
		return result, nil
	}
	var old *string
	if oldHitType.Valid {
		old = &oldHitType.String
	}
	if stringPtrEqual(old, newHitType) {
		return result, nil
	}
	result.AddError(validation.CodeC18AdoptedHitTypeChange, "hitType", validation.MessageC18AdoptedHitTypeChange)
	return result, nil
}

func stringPtrEqual(a, b *string) bool {
	if a == nil || b == nil {
		return a == nil && b == nil
	}
	return *a == *b
}

// checkKeyChangeCharacterCarry は、キャラを変える PUT が旧行の紐付いたセットプレイを引き継ぐとき
// VAL-S09(ERROR)を返す(M57-01 仮説 9)。引き継がない指定(unlink_all ・individual で
// 1 件も選ばない)なら通す。★読むのはコミット済みの旧行である(tx の外。checkKeyChangeKACarry と同じ)。
// 旧行が無いときは何も言わない(後の論理削除が ErrNotFound を返す)。
func (s *service) checkKeyChangeCharacterCarry(ctx context.Context, oldID, newCharacterID int64, input CreateInput) (validation.ValidationResult, error) {
	var r validation.ValidationResult
	oldCombo, findErr := s.repo.FindByID(ctx, oldID)
	if findErr != nil || oldCombo.CharacterID == newCharacterID {
		return r, nil
	}
	if o := input.SetupCarryOptions; o != nil &&
		(o.Mode == "unlink_all" || (o.Mode == "individual" && len(o.CarrySetupIDs) == 0)) {
		return r, nil
	}
	count, err := s.repo.CountComboSetupsByComboID(ctx, oldID)
	if err != nil {
		return r, fmt.Errorf("count combo setups: %w", err)
	}
	if count > 0 {
		r.AddError(setupsvc.CodeSParentCharacter, "characterId",
			"紐付いたセットプレイがあるため、キャラクターを変えられません(セットプレイのキャラクターが親コンボと違ってしまいます)")
	}
	return r, nil
}

// checkKeyChangeKACarry は、KA を変えるのに引き継ぎの指定が無く、旧行に紐付いたセットプレイが在る PUT を
// ErrMissingSetupCarryOptions で止める。★読むのはコミット済みの旧行である(tx の外)。
func (s *service) checkKeyChangeKACarry(ctx context.Context, oldID int64, input CreateInput) error {
	// M4-03: KA 変更 + setupCarryOptions nil + 紐付き setup ≥ 1 → エラー
	//
	// ★バリデーションより後のままである(エラーの優先順位を変えない)。読むのは
	// コミット済みの旧行であり、非 tx のままで判定は成立する。
	if input.SetupCarryOptions == nil {
		oldCombo, findErr := s.repo.FindByID(ctx, oldID)
		if findErr == nil && !intPtrEqual(oldCombo.KnockdownAdvantage, input.KnockdownAdvantage) {
			count, countErr := s.repo.CountComboSetupsByComboID(ctx, oldID)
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

// softDeleteOldForKeyChangeTx は旧行を版の照合つきで論理削除する。0 行なら ErrNotFound(行が無い)か
// ErrConflict(版の不一致)を返す。
func (s *service) softDeleteOldForKeyChangeTx(ctx context.Context, tx *sql.Tx, oldID int64, version int) error {
	// 1. 旧コンボの楽観的排他チェック(version 確認 + 論理削除を 1 文で)
	res, execErr := tx.ExecContext(ctx,
		`UPDATE combos SET deleted_at = datetime('now'), updated_at = datetime('now')
		 WHERE id = ? AND version = ? AND deleted_at IS NULL`, oldID, version)
	if execErr != nil {
		return fmt.Errorf("soft delete old: %w", execErr)
	}
	rows, raErr := res.RowsAffected()
	if raErr != nil {
		return fmt.Errorf("rows affected: %w", raErr)
	}
	if rows == 0 {
		// 存在しないか version 不一致
		var active int
		if scanErr := tx.QueryRowContext(ctx, "SELECT COUNT(*) FROM combos WHERE id = ? AND deleted_at IS NULL", oldID).Scan(&active); scanErr != nil {
			return fmt.Errorf("scan active: %w", scanErr)
		}
		if active == 0 {
			return ErrNotFound
		}
		return ErrConflict
	}
	return nil
}

// insertSuccessorTx は旧行の出所を引き継いだ新行と、そのステップを作り、旧行へ後継 id を書く。
// combo には新行の出所 ・版 ・ステップ数を書き込んでから INSERT する。
func (s *service) insertSuccessorTx(ctx context.Context, tx *sql.Tx, oldID int64, combo *model.Combo, steps []model.ComboStep) (int64, error) {
	// 1-b. 旧行の出所(materialize の生成元)を新行へ引き継ぐ(M45-03 §4.2)。
	//    新行は要求の body だけから組み立てる(buildComboFromInput)が、出所は body に
	//    載らない列である。⇒ 引き継がないと、確定反撃から作ったコンボのキーを変えただけで
	//    出所が NULL になり、ドリフト検出の対象から外れていた(followup materialize-origin-lost-on-put)。
	//    ★旧行は上の 1 で論理削除済みのため AllowDeleted で読む(同一 tx)。
	//    ★引き継ぐのは出所だけである。baseline_version ・created_at は振り直す(M45-03 Plan の決定)。
	oldRow, oldErr := s.repo.FindByIDAllowDeletedTx(ctx, tx, oldID)
	if oldErr != nil {
		return 0, fmt.Errorf("find old combo for carry: %w", oldErr)
	}
	combo.MaterializedFromComboID = oldRow.MaterializedFromComboID

	// 2. 新コンボ INSERT
	combo.Version = 1
	combo.StepCount = len(steps)

	newID, insertErr := s.repo.InsertCombo(ctx, tx, combo)
	if insertErr != nil {
		return 0, fmt.Errorf("insert new combo: %w", insertErr)
	}

	// 2-b. 旧行へ後継 id を書く(M23-01 §4.2)。
	//    上の 1 の論理削除の時点では新行 id がまだ確定していないため、1 文にまとめず
	//    id 確定後にここで書く。同一トランザクション内であることが要件であり(§4.2-5)、
	//    新行の作成が失敗した場合は本書き込みも巻き戻る。
	//    ★version は動かさない(旧行は論理削除済みで版を動かす経路が無い＝§4.2-3)。
	//    ★updated_at も触らない。上の 1 が論理削除と同時に更新済みであり、本サブで
	//      新しい規則を作らない(§4.2-4)。
	//    ★PATCH /api/combos/:id(メタデータ編集)は行を積まないため書かない(§4.2-6)。
	if _, supErr := tx.ExecContext(ctx,
		`UPDATE combos SET superseded_by_combo_id = ? WHERE id = ?`, newID, oldID); supErr != nil {
		return 0, fmt.Errorf("mark superseded: %w", supErr)
	}

	if stepErr := s.repo.InsertSteps(ctx, tx, newID, steps); stepErr != nil {
		return 0, fmt.Errorf("insert steps: %w", stepErr)
	}
	return newID, nil
}

// carrySetupLinksTx はセットプレイの紐付けを引き継ぎの指定(SetupCarryOptions)に従って旧行から新行へ移す。
func (s *service) carrySetupLinksTx(ctx context.Context, tx *sql.Tx, oldID, newID int64, input CreateInput) error {
	// 3. combo_setups の付け替え(セットプレイ引き継ぎ、HANDOVER-001 §3.1 / M4-03 拡張)
	if input.SetupCarryOptions != nil {
		switch input.SetupCarryOptions.Mode {
		case "carry_all":
			if linkErr := s.repo.UpdateSetupReferences(ctx, tx, oldID, newID); linkErr != nil {
				return fmt.Errorf("update setup refs: %w", linkErr)
			}
		case "unlink_all":
			// 生きたセットプレイの紐付けは転写しない。
			if delErr := s.repo.DeleteComboSetupsByComboID(ctx, tx, oldID); delErr != nil {
				return fmt.Errorf("unlink all setups: %w", delErr)
			}
			// ★M23-08 §4.5: 上の解除は生きたセットプレイの紐付けだけを落とす。
			//   残った「削除済みセットプレイの紐付け」を新コンボへ移す。移さないと、
			//   利用者に見えなかった紐付けが論理削除済みの旧行に取り残され、
			//   セットプレイを復元しても現役のコンボへ戻らない。
			//   ★individual 分岐が既に採っている形と同じである。
			if linkErr := s.repo.UpdateSetupReferences(ctx, tx, oldID, newID); linkErr != nil {
				return fmt.Errorf("update setup refs: %w", linkErr)
			}
		case "individual":
			if delErr := s.repo.DeleteComboSetupsByComboIDExcluding(ctx, tx, oldID, input.SetupCarryOptions.CarrySetupIDs); delErr != nil {
				return fmt.Errorf("unlink excluded setups: %w", delErr)
			}
			if linkErr := s.repo.UpdateSetupReferences(ctx, tx, oldID, newID); linkErr != nil {
				return fmt.Errorf("update setup refs: %w", linkErr)
			}
		default:
			return ErrInvalidSetupCarryMode
		}
	} else {
		if linkErr := s.repo.UpdateSetupReferences(ctx, tx, oldID, newID); linkErr != nil {
			return fmt.Errorf("update setup refs: %w", linkErr)
		}
	}
	return nil
}

// carryKeyChangeRefsTx は成立条件 ・確定反撃の採用を新行へ移し、表記キャッシュを付け替え、
// タグ ・起き攻めを新行へ書く。
func (s *service) carryKeyChangeRefsTx(ctx context.Context, tx *sql.Tx, oldID, newID int64, input CreateInput) error {
	// 3-b. セットプレイ成立条件の検証結果の引き継ぎ(M19-03 §4.2)。
	//    combo_setup_results の FK 親は combo_setups であり、上の 3 で親キー(combo_id)が
	//    UPDATE されるため、FK=ON の接続では ON UPDATE CASCADE が既に子行を追従させている
	//    (この呼び出しは 0 行更新の no-op になる)。
	//    それでも明示的に呼ぶのは、M19-03 当時 infra/db.Open が PRAGMA foreign_keys=ON を
	//    プール中の 1 接続にしか適用しておらず、FK=OFF の接続が混在する実測があったため。
	//    FK=OFF の接続がここを処理すると CASCADE が発火せず、ユーザーが実機で検証した
	//    成立条件が旧 combo_id 側に取り残されて画面から消える(データ消失)。
	//    ★M23-10 で全接続が FK=ON になり接続ごとの差は無くなったが、この明示呼び出しは
	//    二重の保険として残す(撤去は M23-10 の判断事項ではない)。
	//    必ず UpdateSetupReferences の「後」に呼ぶこと(先に呼ぶと FK=ON 下で移動先の
	//    (新 combo_id, setup_id) がまだ無く FK 違反になる)。
	//    unlink_all / individual で解除された組の結果行は、解除時に
	//    DeleteComboSetups* 側が落としているためここには残らない。
	//    ★M23-08 §4.5: 「解除された組」は生きたセットプレイの分だけになった。削除済み
	//      セットプレイの紐付けは解除されずに残るため、その結果行も本呼び出しが新
	//      combo_id へ移す(移さないと旧 combo_id 側に取り残される)。
	if resultErr := s.repo.MoveSetupResultReferences(ctx, tx, oldID, newID); resultErr != nil {
		return fmt.Errorf("move setup result references: %w", resultErr)
	}

	// 4. 確定反撃の採用引き継ぎ(M18-03b §4.6・裁定11)。
	//    combo_setups が SetupCarryOptions で新コンボへ引き継がれるのと同型に、
	//    combo_punishes / combo_punish_curations の combo_id を旧→新へ付け替える。
	//    これを行わないと識別キー変更編集で採用が全画面から silent に消える(followup §I-(b))。
	//    opponent_move_id・note は不変。同一トランザクションで実行し、片方だけ移る状態を作らない。
	if punishErr := s.repo.MovePunishReferences(ctx, tx, oldID, newID); punishErr != nil {
		return fmt.Errorf("move punish references: %w", punishErr)
	}

	if cacheErr := s.notationSvc.DeleteComboCache(ctx, tx, oldID); cacheErr != nil {
		return fmt.Errorf("delete old cache: %w", cacheErr)
	}
	if cacheErr := s.notationSvc.RecomputeComboCache(ctx, tx, newID); cacheErr != nil {
		return fmt.Errorf("recompute cache: %w", cacheErr)
	}

	if len(input.TagIDs) > 0 {
		if tagErr := s.repo.ReplaceTagAssociations(ctx, tx, newID, input.UserID, input.TagIDs); tagErr != nil {
			if isInvalidTagIDErr(tagErr) {
				return ErrInvalidTagID
			}
			return fmt.Errorf("replace tag associations: %w", tagErr)
		}
	}

	if len(input.OkiOptions) > 0 {
		if okiErr := s.repo.ReplaceOkiOptions(ctx, tx, newID, input.OkiOptions); okiErr != nil {
			return fmt.Errorf("replace oki options: %w", okiErr)
		}
	}
	return nil
}
