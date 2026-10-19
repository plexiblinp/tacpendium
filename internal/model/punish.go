package model

// 確定反撃サーチ(M18-02)の列挙的文字列定数。
//
// リテラル文字列を実装各所に散在させず本パッケージへ集約する(CLAUDE.md §4)。
// フロントエンド側の対応定数は web/src/constants/punish.ts に同期する
// (バックエンドとの表記揺れ防止。新規値追加時は両側を同時更新すること)。

// PunishVerdict は combo_punish_starters.verdict の許容値(CHANGE-083)。
// DB CHECK は新設せず、サービス層の whitelist で担保する(CHANGE-082 方針)。
const (
	PunishVerdictAdopted     = "adopted"     // 検証済み・採用(この始動技で反撃できる)
	PunishVerdictUnreachable = "unreachable" // 検証済み・到達不能(距離的に届かない)
)

// PunishGuardType は走査タブ(有利フレームの算出根拠)を表す。
//   - block     : ガード後。有利フレーム = -(opponent_move.on_block)
//   - just_parry : ジャストパリィ後。有利フレーム = opponent_move.recovery
const (
	PunishGuardTypeBlock     = "block"
	PunishGuardTypeJustParry = "just_parry"
)

// punishTabHitTypes はタブ(ガード種別)1 つに属する確定反撃の hit_type の組(M43-12)。
//   - normal      : 始動技がドライブインパクトでない反撃
//   - driveImpact : 始動技がドライブインパクト(moves.category = drive_impact)の反撃
type punishTabHitTypes struct {
	normal      string
	driveImpact string
}

// punishTabs はタブ ⇄ hit_type の対応の正典である。
//
// ★M43-09: 対応の正典はここ 1 か所である。マイリスト(punishlist)・探す画面(punishfinder)・
// materialize(service/combo)・採用(VAL-C17 / VAL-C18)が同じ対応を使う——写しを持つと
// 片方だけ直って静かにずれる。
// ★M43-12: 1 タブ 1 値から 1 タブ 2 値(通常始動 ／ インパクト始動)へ広げた。
// combo_punishes はガード種別を持たず、タブの判別は常に combos.hit_type で行う(DES-003 §3.15)。
var punishTabs = []struct {
	guardType string
	hitTypes  punishTabHitTypes
}{
	{PunishGuardTypeBlock, punishTabHitTypes{normal: HitTypePunishCounter, driveImpact: HitTypeDriveImpactPunishCounter}},
	{PunishGuardTypeJustParry, punishTabHitTypes{normal: HitTypeJustParryPunishCounter, driveImpact: HitTypeDriveImpactJustParryPunishCounter}},
}

func punishTab(guardType string) (punishTabHitTypes, bool) {
	for _, t := range punishTabs {
		if t.guardType == guardType {
			return t.hitTypes, true
		}
	}
	return punishTabHitTypes{}, false
}

// PunishHitTypeForGuardType は、そのタブで作る確定反撃(パニッシュカウンター版)の hit_type を返す。
// driveImpactStarter が true(始動技がドライブインパクト)ならインパクトの値、そうでなければ通常の値。
// 許容値でなければ ok=false。
func PunishHitTypeForGuardType(guardType string, driveImpactStarter bool) (hitType string, ok bool) {
	t, ok := punishTab(guardType)
	if !ok {
		return "", false
	}
	if driveImpactStarter {
		return t.driveImpact, true
	}
	return t.normal, true
}

// PunishHitTypesForGuardType はタブの区分(そのタブに属する hit_type の全数＝2 値)を返す(M43-12)。
// 許容値でなければ nil。マイリストの振り分け・「作成済み」の判定・探す画面の採用のボタンがこの集合を見る。
func PunishHitTypesForGuardType(guardType string) []string {
	t, ok := punishTab(guardType)
	if !ok {
		return nil
	}
	return []string{t.normal, t.driveImpact}
}

// IsAdoptablePunishHitType は、hit_type がどちらかのタブに属する確定反撃(パニッシュカウンター版)か
// を返す(M43-10)。新しい採用はこの値のコンボだけに許す——区分(タブ)を hit_type で判定できない
// 採用を作らないため。nil(未設定)は false。
//
// ★値の表を写さず punishTabs から引く(対応の正典は 1 か所)。
// ★M43-12 で drive_impact_punish_counter はガードのタブに属するようになり true である。
func IsAdoptablePunishHitType(hitType *string) bool {
	if hitType == nil {
		return false
	}
	for _, pc := range AdoptablePunishHitTypes() {
		if pc == *hitType {
			return true
		}
	}
	return false
}

// AdoptablePunishHitTypes は新しく確定反撃に採用できる hit_type の一覧(両タブの区分の和＝4 値)
// を返す(M43-10 / M43-12)。★採用の書き込みの SQL へ条件として渡す(判定と書き込みを 1 文にするため)。
func AdoptablePunishHitTypes() []string {
	out := make([]string, 0, 2*len(punishTabs))
	for _, t := range punishTabs {
		out = append(out, PunishHitTypesForGuardType(t.guardType)...)
	}
	return out
}

// PunishLane は始動技候補の判定根拠レーン(§4.3.3)。判定基準が異なるため
// 画面上でも別レーン/別バッジとして区別する(silent に混ぜない)。
const (
	PunishLaneGround = "ground" // 地上: startup <= 有利フレーム
	PunishLaneDash   = "dash"   // ダッシュ経由: 残り猶予 = 有利 - dash_forward.total
	PunishLaneJump   = "jump"   // ジャンプ経由: 有利 >= jump_forward.total - JUMP_SLACK
)

// PunishReason は相手技が手動確認レーンへ落ちた理由(§4.3.2 b〜f)。
// 除外された技は消さず、理由バッジ付きで手動確認レーンに表示する。
const (
	PunishReasonDistanceDependent = "distance_dependent" // c: is_projectile=1(距離依存)
	PunishReasonDataMissing       = "data_missing"       // d/e: on_block/recovery が NULL(有利フレーム算出不能)
	PunishReasonUnknownDamage     = "unknown_damage"     // b: damage IS NULL(0 と NULL は意味が違う)
	PunishReasonZeroRecovery      = "zero_recovery"      // f: recovery=0 かつ is_projectile=0(JP タブ)
)
