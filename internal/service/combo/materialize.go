package combo

import (
	"context"
	"database/sql"
	"errors"
	"fmt"

	"github.com/plexiblinp/tacpendium/internal/model"
	"github.com/plexiblinp/tacpendium/internal/service/validation"
)

// ---------------------------------------------------------------------------
// Materialize(POST /api/combos/{id}/materialize、M18-03b §4.4)
// ---------------------------------------------------------------------------

// Materialize は基底コンボから確定反撃(パニッシュカウンター版)を別コンボとして生成する。
//
// 処理順(§4.4): 基底読込 → 対象判定(§4.1) → FR301(§4.5) → ダメージ計算(§4.3) →
// 生成物の検証(VAL-C19 ＝ damage の値域・M43-16 ／ VAL-C15 ＝ 本登録の必須・M31-01。エラーなら何も書かず 400) →
// combos INSERT → 子テーブル複製 → combo_punishes INSERT を単一トランザクションで行う。
// FR301 で既存が見つかった場合は生成せず既存 id を返す(AlreadyExisted=true)。
// ★M48-03 Q6: その経路でも、基底のその相手技への採用を外し、既存の PC 版をその相手技へ
// 採用する(既に採用済みなら何もしない＝AdoptedExisting=false)。2 つは同じ短い Tx で行う。
//
// ★M43-09: 生成する hit_type は input.GuardType で決まる(materializeHitType)。block / 空は
// punish_counter(M43-09 より前と同じ)、just_parry は just_parry_punish_counter であり、
// ジャストパリィではダメージを計算せず生成元の値を写す(D-1143)。
// ★M43-12: 基底の始動技がドライブインパクト(moves.category = drive_impact)なら、インパクトの値
// (block → drive_impact_punish_counter ／ just_parry → drive_impact_just_parry_punish_counter)を生成し、
// ダメージは計算せず生成元の値を写す(理由コード drive_impact_manual)。
//
// 規則は BE に一元化する(FE はダメージ計算や hit_type 決定を持たない・DES-002 §4.2)。
// steps はサーバ内で基底の Steps をそのまま複製するため recipe_hash が構造的に基底と一致する。
func (s *service) Materialize(ctx context.Context, input MaterializeInput) (*MaterializeResult, validation.ValidationResult, error) {
	var vres validation.ValidationResult

	// 0. ガード種別(M43-09)。副作用の前に確かめる(不正な種別で基底を読まない)。
	guardType, err := materializeGuardType(input.GuardType)
	if err != nil {
		return nil, vres, err
	}

	// 1. 基底読込(steps / tags / oki を含む)。
	base, err := s.repo.FindByID(ctx, input.BaseComboID)
	if err != nil {
		return nil, vres, err // ErrNotFound はハンドラで 404
	}

	// 2. 対象判定(§4.1)。NULL は normal と同じ扱い(取りこぼさない)。
	//    punish_counter 系は対象外＝BE でも弾く(FE がボタンを出さないだけでは API 直叩きで二重計上)。
	var baseHit string
	if baseHit, err = checkMaterializeEligible(base); err != nil {
		return nil, vres, err
	}

	// ★★トランザクションを先に開く(M24-11 / CHANGE-136)————————————————
	// この探索も check-then-act である——2 つの materialize が同じ基底に対して同時に
	// 走ると、双方が「既存なし」を見て双方が生成しうる(CHANGE-089・DES-006 §2.3)。
	// POST / PUT と同じ扱いにする。
	tx, err := s.db.BeginTx(ctx, nil)
	if err != nil {
		return nil, vres, busyOr(err, "materialize begin tx")
	}
	defer func() {
		if err != nil {
			_ = tx.Rollback()
		}
	}()

	// 2-a. ★M57-01 F-05: 相手の技が存在しなければ 400(検証の ERROR)。着手前は同じ
	//      トランザクションの最後の InsertPunish が FK 違反になり 500 だった。
	//      ★基底の 404 ・対象外の 400 を先に返す。★読みは moves のマスタであり、本 tx は
	//      moves を書かないため非 tx の読みで足りる(txScopedDeps の注記と同じ理由)。
	if s.validDeps.MoveRepo != nil {
		var exists bool
		if exists, err = s.validDeps.MoveRepo.MoveExists(ctx, input.OpponentMoveID); err != nil {
			err = fmt.Errorf("materialize check opponent move: %w", err)
			return nil, vres, err
		}
		if !exists {
			_ = tx.Rollback() // ★検証エラーは err に載らない ⇒ defer は発火しないため明示的に閉じる
			vres.AddError(validation.CodeMoveMissing, "opponentMoveId",
				fmt.Sprintf("相手の技 id=%d は存在しません", input.OpponentMoveID))
			return nil, vres, nil
		}
	}

	// 2-b. 生成する hit_type(M43-09 / M43-12)。基底の始動技がドライブインパクトかで決まるため、
	//      基底を読んだ後に決める。対応の正典は model 側の 1 か所(マイリスト ・探す画面と同じ)。
	//      ★tx の中で読む——失敗したら err 経由で defer の Rollback が走る(M52-04 と同じ扱い)。
	var driveImpactStarter bool
	if driveImpactStarter, err = isDriveImpactStarter(ctx, tx, base); err != nil {
		return nil, vres, err
	}
	pc, _ := model.PunishHitTypeForGuardType(guardType, driveImpactStarter)

	// 3. FR301(§4.5): 同一キー + hit_type=生成する区分(pc)の既存を探す。
	//    HTTP を往復せず、CheckDuplicate と同じく ComboDuplicateAdapter + CalcRecipeHash を直接再利用する。
	//    ★M43-09 / M43-12: hit_type だけを生成する値(ガード ／ ジャストパリィ × 通常 ／ インパクト始動)へ
	//    差し替えて探す。⇒ ガード版が在ってもジャストパリィ版とは衝突しない(別の確定反撃)。
	dupKey := validation.DuplicateKey{
		CharacterID:    base.CharacterID,
		StarterMoveID:  base.StarterMoveID,
		Position:       base.Position,
		OpponentStance: base.OpponentStance,
		HitType:        &pc,
		OpponentSize:   base.OpponentSize,
		// ★M37-07: 基底の値をそのまま引き継ぐ。生成物は基底と同じ始動であり、
		//   本探索が差し替えるのは hit_type だけである(§4.5・CHANGE-089)。
		StarterMeaty: base.StarterMeaty,
	}
	baseHash := CalcRecipeHash(base.Steps)

	var existingID int64
	var found bool
	if existingID, found, err = s.findExistingMaterialized(ctx, tx, dupKey, baseHash); err != nil {
		return nil, vres, err
	}
	if found {
		// 生成せず既存 id を返す(§4.5-3)。基底自身は hit_type が違うため衝突しない。
		// ただし入力キューは処理する(§5.3-A/§1.1): 基底の採用を解除し第3セクションから外す。
		// ★M48-03 Q6: あわせて既存の PC 版をその相手の技へ採用する(既に採用済みなら何もしない)。
		//   ⇒ 着手前は基底の採用だけを外していたため、その相手の技の採用が黙って 1 件減っていた
		//   (M48-01 報告 §3 の実測＝0 件になった)。
		//
		// ★★drainBasePunish を呼ぶ前に、必ず自分の tx を閉じること———————————
		// 同関数は自前で書き込みトランザクションを開く。BEGIN IMMEDIATE 下では
		// こちらが write lock を握ったままなので、内側で開くと自分自身のロックと
		// 衝突して busy_timeout ぶん待たされたうえで SQLITE_BUSY になる
		// (SUPP-001 §7.1.1-3 と同じ形)。ここまで 1 行も書いていないため
		// ロールバックで閉じてよい。
		if rbErr := tx.Rollback(); rbErr != nil {
			return nil, vres, fmt.Errorf("materialize rollback before drain: %w", rbErr)
		}
		adopted, drainErr := s.drainBasePunish(ctx, input.BaseComboID, existingID, input.OpponentMoveID, input.Note)
		if drainErr != nil {
			return nil, vres, drainErr
		}
		return &MaterializeResult{ComboID: existingID, AlreadyExisted: true, AdoptedExisting: adopted}, vres, nil
	}

	// 4. ダメージ計算(§4.3)。counter は不変、normal/NULL は始動技ダメージ × 0.2 を加算(ガードのとき)。
	//    縁の扱い(裁定2＝許して注記): 加算できなくても生成を止めず、理由を返す(silent 0 加算しない)。
	// ★★失敗は必ず err へ入れてから返す(M52-04)。⇒ defer の Rollback は err != nil のときだけ走る。
	//   別名の変数のまま返すと tx(と BEGIN IMMEDIATE の書き込みロック)が ctx の取り消しまで開いたままになり、
	//   その間ほかの書き込みが busy_timeout まで待たされていた。ここまで 1 行も書いていない。
	// ★M43-09: ジャストパリィは計算しない。生成元の値をそのまま写し、理由コードで伝える(D-1143)。
	//   ⇒ 始動技を読みに行かないため、ここで失敗する経路も無い。
	var (
		newDamage   *int
		damageAdded bool
		skipReason  string
	)
	// ★M43-12: インパクト始動も計算しない(今の × 0.2 の式はインパクトのパニッシュカウンターの
	//   補正の前提と違う見込みで、誤った値を作るより写して伝える＝Plan §9.4-3 (a))。
	//   ジャストパリィ ＋ インパクトもこちら(理由はインパクトとして伝える)。
	switch {
	case driveImpactStarter:
		newDamage, skipReason = base.Damage, MaterializeDamageDriveImpactManual
	case pc == model.HitTypeJustParryPunishCounter:
		newDamage, skipReason = base.Damage, MaterializeDamageJustParryManual
	default:
		var dmgErr error
		newDamage, damageAdded, skipReason, dmgErr = s.materializeDamage(ctx, base, baseHit)
		if dmgErr != nil {
			err = dmgErr
			return nil, vres, err
		}
	}

	// 5. 生成コンボの組立(コピー範囲・裁定9/10)。基底のスカラ列をコピーし、
	//    hit_type / damage / materialized_from_combo_id / 出自無関係な列を上書き/初期化する。
	gen := buildMaterializedCombo(base, newDamage, pc)

	// ★★M31-01(materialize-bypasses-required-fields): VAL-C15 を通す————————————
	// 着手前、本経路は ValidateComboForCreate を一度も呼ばず、内部で重複判定だけを
	// 行っていた。⇒ 必須 4 欄が空の【本登録】コンボが生成できた(段 1-1 の陽性対照で実測)。
	// ★★M38-01(射程 3): 当時の 4 欄の列挙は失効した(damage / knockdown_advantage /
	//   drive_gauge_consumed / sa_gauge_consumed)。⇒ 現在の必須欄(M38-01 以降は 2 欄)の正典は
	//   validation.requiredPublishedFields であり、ここでは列挙しない(写しを増やさない)。
	//
	// ★★呼ぶのは PATCH 経路と同じ 1 本である(ValidateRequiredForPublished)。
	//   条件を写した 2 本目を書かない——書くと片方だけが直って静かにずれる
	//   (DES-006 §2.1 / CHANGE-141 の作法)。
	// ★仮登録には掛からない。gen.IsDraft は基底からの複製であり、仮登録の基底から
	//   生成した物は仮登録である ⇒ 同関数の isDraft=false 前提を満たさないため、
	//   ここで明示的に分岐する(VAL-C15 は仮登録を完全スキップする・M27-02b)。
	// ★位置は「tx の内側・INSERT の前」。VAL-C02 の判定と同じ場所へ揃えてある
	//   (M24-11 / CHANGE-136)。判定と書き込みの間に隙を空けない。
	// ★VAL-C15 は値域を見ない。空かどうかだけを見る(DES-006 §2.5 は不変)。
	//
	// ★★M43-16(VAL-C19): ダメージの値域もここで当てる————————————————
	// 本経路は damage をサーバが計算して書く(基底 ＋ 始動技 ÷ 5)。⇒ 基底が上限の近くなら
	// 生成物が 99999 を超え、基底が範囲外(CSV から入った負の値など)ならそのまま複製される。
	// 着手前は値域の検証を 1 つも通っていなかった(M43-16 §9.3-2。開発者が案 A＝止めて
	// 400 を返す、を選んだ。切り詰めない——値を黙って変えない)。
	// ★仮登録の生成物にも当てる(登録 ・更新の経路と同じ＝M43-16 §9.4-1 (a))。
	// ★判定は登録 ・更新の経路と同じ 1 本(validation.ValidateDamageRange)を呼ぶ。
	validation.ValidateDamageRange(&vres, &gen)
	// ★M57-02(VAL-C22〜C25): 入力の上限もここで当てる。本経路は基底のメモ ・メディア ・ステップを
	//   そのまま複製するため、上限を超えた既存の行(CSV 取込等で入ったもの)から上限を超えた
	//   コンボが生成できる。止めて 400 を返す(値を切り詰めない＝M57-02 §9.4-2)。
	validation.ValidateComboLengths(&vres, &gen, base.Steps)
	if !gen.IsDraft {
		validation.ValidateRequiredForPublished(&vres, &gen)
	}
	if vres.HasError() {
		// ここまで 1 行も書いていないためロールバックで閉じてよい。
		// ★err へ代入しない——defer の二重ロールバックを避ける。
		if rbErr := tx.Rollback(); rbErr != nil {
			return nil, vres, fmt.Errorf("materialize rollback after validation: %w", rbErr)
		}
		return nil, vres, nil // ハンドラ側で 400 validation_failed
	}

	// ★tx は上(重複探索の直前)で開いている。判定と登録を同じトランザクションに
	// 収めるためであり、ここで開き直さない。
	var newID int64
	if newID, err = s.writeMaterializedTx(ctx, tx, base, &gen, input); err != nil {
		return nil, vres, err
	}

	if err = tx.Commit(); err != nil {
		return nil, vres, fmt.Errorf("materialize commit: %w", err)
	}

	return &MaterializeResult{
		ComboID:          newID,
		AlreadyExisted:   false,
		DamageAdded:      damageAdded,
		DamageSkipReason: skipReason,
	}, vres, nil
}

// drainBasePunish は FR301 で既存が見つかった経路(生成しない)でも、基底の採用(と同キー
// curation)を解除して入力キューから外す(§5.3-A/§1.1)。あわせて既存の PC 版をその相手の技へ
// 採用する(M48-03 Q6。既に採用済みなら何もしない)。生成経路は同一 Tx 内で InsertPunish と
// RemovePunishLink を直接呼ぶため本ヘルパは使わない。短い Tx で閉じる。
// 戻り値は既存の PC 版を新しく採用したかどうか。
// note は新しく採用するときだけ保存する(既に採用済みなら既存の note を残す)。
func (s *service) drainBasePunish(ctx context.Context, baseComboID, existingComboID, opponentMoveID int64, note *string) (adopted bool, err error) {
	// ★本関数は Materialize の「既存 id を返す」経路から、呼出元が自分の tx を閉じた直後に
	// 呼ばれる(§4.3 の入れ子回避)。⇒ 同一リクエストの中で 2 回目の write lock 取得になるため、
	// ここも混雑に当たりうる。★busyOr を通さないと、同じエンドポイントの応答が
	// 503 と 500 の 2 通りに割れる(レビュー指摘 中-1)。
	tx, err := s.db.BeginTx(ctx, nil)
	if err != nil {
		return false, busyOr(err, "materialize drain begin tx")
	}
	defer func() {
		if err != nil {
			_ = tx.Rollback()
		}
	}()
	// ★外すのと採用するのを同じ Tx に置く——片方だけ残ると、採用が減る(着手前の欠け)か
	//   同じ相手の技に基底と PC 版が並ぶ。
	if err = s.repo.RemovePunishLink(ctx, tx, baseComboID, opponentMoveID); err != nil {
		return false, fmt.Errorf("materialize drain base punish: %w", err)
	}
	if adopted, err = s.repo.InsertPunishIfAbsent(ctx, tx, existingComboID, opponentMoveID, note); err != nil {
		return false, fmt.Errorf("materialize adopt existing punish: %w", err)
	}
	if err = tx.Commit(); err != nil {
		return false, fmt.Errorf("materialize drain commit: %w", err)
	}
	return adopted, nil
}

// getMaterializeStarter は materialize のダメージ分岐に必要な始動技の damage と category を返す。
// moves は materialize では変更しない参照データのため tx 外の読み取りで十分。
func (s *service) getMaterializeStarter(ctx context.Context, moveID int64) (*int, string, error) {
	var damage sql.NullInt64
	var category string
	err := s.db.QueryRowContext(ctx, `SELECT damage, category FROM moves WHERE id = ?`, moveID).Scan(&damage, &category)
	if err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			return nil, "", ErrNotFound
		}
		return nil, "", fmt.Errorf("get materialize starter: %w", err)
	}
	if !damage.Valid {
		return nil, category, nil
	}
	d := int(damage.Int64)
	return &d, category, nil
}

// materializeGuardType はガード種別(M43-09)を確かめて返す。空は block と同じ扱い
// (要求に種別の無い M43-09 より前の呼び出しを保つ)。それ以外の値は ErrMaterializeInvalidGuardType。
// ★M43-12: 生成する hit_type は始動技にもよるため、ここでは種別の検証だけを行う。
func materializeGuardType(guardType string) (string, error) {
	if guardType == "" {
		guardType = model.PunishGuardTypeBlock
	}
	if _, ok := model.PunishHitTypeForGuardType(guardType, false); !ok {
		return "", ErrMaterializeInvalidGuardType
	}
	return guardType, nil
}

// isDriveImpactStarter は基底の始動技がドライブインパクト(moves.category = drive_impact)かを返す
// (M43-12)。始動技が未設定なら false。★確定反撃サーチもコンボを starter_move_id で始動技へ紐づける
// ため、同じ列で判定する(レシピの 1 手目は VAL-C03 が警告するだけで、始動技とずれうる)。
// ★category だけを読む(damage はダメージの分岐が読む)。tx は閉じない。
func isDriveImpactStarter(ctx context.Context, tx *sql.Tx, base *model.Combo) (bool, error) {
	if base.StarterMoveID == nil {
		return false, nil
	}
	var category string
	if err := tx.QueryRowContext(ctx, `SELECT category FROM moves WHERE id = ?`, *base.StarterMoveID).Scan(&category); err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			return false, fmt.Errorf("materialize get starter category: %w", ErrNotFound)
		}
		return false, fmt.Errorf("materialize get starter category: %w", err)
	}
	return category == model.MoveCategoryDriveImpact, nil
}

// checkMaterializeEligible は基底の hit_type を返す(NULL は空文字)。パニッシュカウンター系なら
// ErrMaterializeIneligibleHitType を返す(生成の対象外)。
func checkMaterializeEligible(base *model.Combo) (string, error) {
	baseHit := ""
	if base.HitType != nil {
		baseHit = *base.HitType
	}
	switch baseHit {
	case "", model.HitTypeNormal, model.HitTypeCounter:
		// 対象
	case model.HitTypePunishCounter, model.HitTypeJustParryPunishCounter,
		// ★M27-01: 名前上すでにパニッシュカウンターであるため生成の対象外にする
		//   (開発者確定 2026-09-02)。
		model.HitTypeDriveImpactPunishCounter,
		// ★M43-12: インパクト始動のジャストパリィ反撃も PC 版である(足さないと default へ落ちて
		//   生成できてしまう＝対象外リストの漏れ)。
		model.HitTypeDriveImpactJustParryPunishCounter:
		return "", ErrMaterializeIneligibleHitType
	default:
		// 未知値は取りこぼさず normal 相当で扱う(silent-drop 回避)。
		// ★M27-01 で足した壁やられ 2 種と stun はここへ落ちる。PC ではないため
		//   生成できてよい —— 対象外にするのは PC 系だけである。
	}
	return baseHit, nil
}

// findExistingMaterialized は同じキーで hit_type が dupKey.HitType(生成する区分。M43-09 でガード ・ジャストパリィの 2 通り、M43-12 でインパクト始動を含む 4 通り)の本登録コンボのうち、基底と
// 同じレシピのものを tx の中で探す。見つかれば (その id, true) を返す。tx は閉じない。
func (s *service) findExistingMaterialized(ctx context.Context, tx *sql.Tx, dupKey validation.DuplicateKey, baseHash string) (int64, bool, error) {
	candidates, err := s.txScopedDeps(tx).ComboRepo.FindActivePublishedDuplicates(ctx, dupKey)
	if err != nil {
		return 0, false, fmt.Errorf("materialize find duplicates: %w", err)
	}
	for _, c := range candidates {
		if c.RecipeHash == baseHash {
			return c.ID, true, nil
		}
	}
	return 0, false, nil
}

// materializeDamage は生成物の damage と、加算したか ・加算しなかった理由を返す。
// 始動技の damage と category は tx の外で読む(moves は materialize では変わらない参照データ)。
func (s *service) materializeDamage(ctx context.Context, base *model.Combo, baseHit string) (newDamage *int, damageAdded bool, skipReason string, err error) {
	newDamage = base.Damage
	if baseHit != model.HitTypeCounter {
		switch {
		case base.Damage == nil:
			skipReason = MaterializeDamageBaseNull // damage は NULL のまま
		case base.StarterMoveID == nil:
			skipReason = MaterializeDamageStarterNotSet // 基底の値のまま
		default:
			starterDamage, starterCategory, dmgErr := s.getMaterializeStarter(ctx, *base.StarterMoveID)
			if dmgErr != nil {
				return nil, false, "", fmt.Errorf("materialize get starter: %w", dmgErr)
			}
			if starterCategory == model.MoveCategorySuperArt || starterCategory == model.MoveCategoryCriticalArt {
				// Super Arts / Critical Arts はパニッシュカウンター補正が乗らない
				// (開発者インゲーム確認 2026-07-27)。damage は基底の値を維持する。
				skipReason = MaterializeDamageStarterUnscaled
			} else if starterDamage == nil {
				skipReason = MaterializeDamageStarterDmgNull // 基底の値のまま
			} else {
				// 始動技 damage × 0.2 を整数除算(/5)で加算する。丸め関数は持ち込まない(裁定1)。
				// 実測確認済(開発者インゲーム実測 2026-07-27): moves.damage が 5 の倍数でない技は
				// throw×3 / special(OD投げ)×1 / target_combo×6 の計 10 件のみで、いずれも
				// materialize の始動技(starter_move_id)になり得ない。よって × 0.2 は常に整数になり、
				// 丸め規則の適用面は存在しない(完了報告 §1・progress-log 参照)。
				added := *starterDamage / 5
				nd := *base.Damage + added
				newDamage = &nd
				damageAdded = true
			}
		}
	}
	return newDamage, damageAdded, skipReason, nil
}

// buildMaterializedCombo は基底のスカラ列を複製し、生成物として上書き ・初期化する列を書き換えた
// コンボを返す(子テーブルは含まない。書き込みは writeMaterializedTx)。
func buildMaterializedCombo(base *model.Combo, newDamage *int, pc string) model.Combo {
	gen := *base
	gen.ID = 0
	gen.Version = 1
	gen.HitType = &pc
	gen.Damage = newDamage
	gen.MaterializedFromComboID = &base.ID
	gen.RecipeCache = nil // RecomputeComboCache で再計算(基底と同一 steps のため同値)
	gen.StepCount = len(base.Steps)
	// ★★基準(FR702)は基底から引き継がない。⇒ nil にして INSERT の COALESCE に委ね、
	//   「生成した時点の最新」を入れる(M28-02a §2.3-5)。
	//   ★★`gen := *base` は構造体まるごとの複製である。⇒ combos に列が増えるたび、
	//     その列は既定で「基底の値を引き継ぐ」側に倒れる。基準は引き継いではいけない
	//     —— 基底が古い前提のまま登録されていた場合、生成物まで古い前提を名乗ってしまう。
	//   ★先例は `materialize-bypasses-required-fields`(followup)である。
	//     本経路は ValidateComboForCreate を通らないため、ここで明示しないと誰も直さない。
	//   ★★M31-01 追記: その先例そのものは呼び出し側の Materialize で、本関数の後に塞いだ(VAL-C15 を通した)。
	//     ⇒ 「ValidateComboForCreate を通らない」は今も真だが、**必須 4 欄については
	//       もう穴ではない**。★ここで言う教訓は「列が増えるたび既定で基底を引き継ぐ側へ
	//       倒れる」ことであり、そちらは今も生きている。
	gen.BaselineVersion = nil
	// ★AffectedByGameUpdate は導出値であり保存しない。複製された値は INSERT に現れない。
	gen.AffectedByGameUpdate = false
	// version / created_at / updated_at / deleted_at は新規行の初期値。knockdown_advantage・
	// 状況系・ゲージ系・drive_damage・memo・メディア 3 列・is_draft は *base のコピーで引き継がれる。
	// combo_setups は複製しない(別コンボへの紐づけは意味が変わる)。
	return gen
}

// writeMaterializedTx は生成物の行と子テーブル(ステップ ・起き攻め ・表記キャッシュ ・自分のタグ)と採用を
// tx の中で書き、基底の採用を外す。新しい行の id を返す。tx は閉じない。
func (s *service) writeMaterializedTx(ctx context.Context, tx *sql.Tx, base, gen *model.Combo, input MaterializeInput) (int64, error) {
	newID, err := s.repo.InsertCombo(ctx, tx, gen)
	if err != nil {
		return 0, fmt.Errorf("materialize insert combo: %w", err)
	}

	if err = s.repo.InsertSteps(ctx, tx, newID, base.Steps); err != nil {
		return 0, fmt.Errorf("materialize insert steps: %w", err)
	}

	if len(base.OkiOptions) > 0 {
		if err = s.repo.ReplaceOkiOptions(ctx, tx, newID, base.OkiOptions); err != nil {
			return 0, fmt.Errorf("materialize replace oki options: %w", err)
		}
	}

	if err = s.notationSvc.RecomputeComboCache(ctx, tx, newID); err != nil {
		return 0, fmt.Errorf("materialize recompute cache: %w", err)
	}

	// ★複製するのは「自分のタグの紐づけ」だけである(M22-02 §4.5-13)。
	// base は repo から無絞りで取っているため、絞らずに複製すると他人のタグ ID が
	// 混ざり、それを自分の置換集合として書き込むことになる。
	filterTagsByUser(base, input.UserID)
	if len(base.Tags) > 0 {
		tagIDs := make([]int64, len(base.Tags))
		for i, t := range base.Tags {
			tagIDs[i] = t.ID
		}
		if err = s.repo.ReplaceTagAssociations(ctx, tx, newID, input.UserID, tagIDs); err != nil {
			return 0, fmt.Errorf("materialize replace tags: %w", err)
		}
	}

	// combo_punishes を同時作成(裁定7)。materialize は必ず「この相手技への反撃」から起動される。
	if err = s.repo.InsertPunish(ctx, tx, newID, input.OpponentMoveID, input.Note); err != nil {
		return 0, fmt.Errorf("materialize insert punish: %w", err)
	}

	// 入力キューの処理(§5.3-A/§1.1・開発者裁定 2026-07-27): 基底コンボの採用(と同キー curation)を
	// 解除し、マイリスト第3セクション(区分を判定できない反撃)から外す。基底コンボ自体は残る
	// (独立フォーク)。探す画面の孫ツリーからの未採用変換では対象が無く no-op(冪等)。
	if err = s.repo.RemovePunishLink(ctx, tx, input.BaseComboID, input.OpponentMoveID); err != nil {
		return 0, fmt.Errorf("materialize drain base punish: %w", err)
	}

	return newID, nil
}
