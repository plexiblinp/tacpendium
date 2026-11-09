// 確定反撃サーチ(M18-02)の列挙定数。バックエンド internal/model/punish.go と 1:1 で同期する
// (CLAUDE.md §4。新規値追加時は両側を同時更新すること)。走査規則の数値(DASH_MIN_SLACK /
// JUMP_SLACK 等)は BE 算出のため FE には持たせない(規則を FE に二重実装しない・DES-002 §4.2)。
import { type LabelKeyMap, type Translate } from "@/lib/translate";

import { type HitType } from "./combo-list";

// verdict: combo_punish_starters.verdict の許容値。
export const PUNISH_VERDICT_ADOPTED = "adopted";
export const PUNISH_VERDICT_UNREACHABLE = "unreachable";

// guard_type: 走査タブ。
export const PUNISH_GUARD_TYPE_BLOCK = "block";
export const PUNISH_GUARD_TYPE_JUST_PARRY = "just_parry";

// lane: 始動技候補の判定根拠レーン。
export const PUNISH_LANE_GROUND = "ground";
export const PUNISH_LANE_DASH = "dash";
export const PUNISH_LANE_JUMP = "jump";
/** レーンの内部値(M43-15。レシピの先頭の形からレーンを決める `recipeLeadLane` の戻り値)。 */
export type PunishLane =
  | typeof PUNISH_LANE_GROUND
  | typeof PUNISH_LANE_DASH
  | typeof PUNISH_LANE_JUMP;

// reason: 手動確認レーンへ落ちた理由。
export const PUNISH_REASON_DISTANCE_DEPENDENT = "distance_dependent";
export const PUNISH_REASON_DATA_MISSING = "data_missing";
export const PUNISH_REASON_UNKNOWN_DAMAGE = "unknown_damage";
export const PUNISH_REASON_ZERO_RECOVERY = "zero_recovery";

// 表示ラベル(i18n キー。M51-02b で日本語の直書きから locale へ移した)。「ジャストパリィ」は略さない(規約)。
export const PUNISH_GUARD_TYPE_LABEL_KEYS: LabelKeyMap = {
  [PUNISH_GUARD_TYPE_BLOCK]: "punish.guardType.block",
  [PUNISH_GUARD_TYPE_JUST_PARRY]: "punish.guardType.just_parry",
};

// labelOr は表のキーを引き、表に無い値は内部値をそのまま返す(未知の値を隠さない)。
function labelOr(keys: LabelKeyMap, value: string, t: Translate): string {
  const key = keys[value];
  return key !== undefined ? t(key) : value;
}

/** ガード種別(タブ)の表示名。未知の値は内部値のまま。 */
export function punishGuardTypeLabel(guardType: string, t: Translate): string {
  return labelOr(PUNISH_GUARD_TYPE_LABEL_KEYS, guardType, t);
}

// レーン表示名: 「その場」(密着で出す)/「前方ステップ」(前進して出す)/「ジャンプ経由」。
// 内部値(ground/dash/jump)は不変で、表示のみドメイン語に合わせる(2026-07-24 開発者確定)。
export const PUNISH_LANE_LABEL_KEYS: LabelKeyMap = {
  [PUNISH_LANE_GROUND]: "punish.lane.ground",
  [PUNISH_LANE_DASH]: "punish.lane.dash",
  [PUNISH_LANE_JUMP]: "punish.lane.jump",
};

/** レーンの表示名。未知の値は内部値のまま。 */
export function punishLaneLabel(lane: string, t: Translate): string {
  return labelOr(PUNISH_LANE_LABEL_KEYS, lane, t);
}

// ★★M24-07(SM-133)の帰属ラベル。相手の技と自分の技が同じ形で並び、太さの差しか
//   手掛かりが無かったことへの対処である。
//   ★★【M24-07 レビュー(中-6)で是正】3 面(PunishTree / PunishList / HiddenItemsPanel)へ
//     直書きしていたため、自分側だけ「自分の技」と「自分の始動技」の 2 語に割れ、
//     形もバッジとプレーンテキストに割れていた。⇒ 語を本定数へ 1 本化し、形は
//     共通部品 PunishAttributionBadge へ寄せる(E-76)。
//   ★語は「自分の始動技」に寄せた——PunishTree の第 2 階層も StarterNode(始動技)であり、
//     「自分の技」より何を指すかが狭くて正確である。
export const PUNISH_ATTRIBUTION_OPPONENT_MOVE_LABEL_KEY = "punish.attribution.opponentMove";
export const PUNISH_ATTRIBUTION_OWN_STARTER_LABEL_KEY = "punish.attribution.ownStarter";

export const PUNISH_REASON_LABEL_KEYS: LabelKeyMap = {
  [PUNISH_REASON_DISTANCE_DEPENDENT]: "punish.reason.distance_dependent",
  [PUNISH_REASON_DATA_MISSING]: "punish.reason.data_missing",
  [PUNISH_REASON_UNKNOWN_DAMAGE]: "punish.reason.unknown_damage",
  [PUNISH_REASON_ZERO_RECOVERY]: "punish.reason.zero_recovery",
};

/** 手動確認レーンへ落ちた理由の表示名。未知の理由コードは内部値のまま。 */
export function punishReasonLabel(reasonCode: string, t: Translate): string {
  return labelOr(PUNISH_REASON_LABEL_KEYS, reasonCode, t);
}

// ★M51-02c: verdict の表示名のキー表(PUNISH_VERDICT_LABEL_KEYS)を撤去した。本番の読み手が 0 だった
//   (M51-02b の着手前から。画面は採否をボタン ・レーンで示し、verdict の語を引かない)。

// ===== materialize(パニッシュカウンター版の生成・M18-03b) =====

// ガード種別から登録コンボの hit_type への写像。リテラルを再定義せず、
// combo-list.ts の正典配列を参照する(DES-006 §2.7 errata)。
//
// ★★M27-01 で **位置インデックス参照から名前参照へ是正した**。
//   旧実装は HIT_TYPE_VALUES[2] / [3] と添字で引いており、正典配列の途中へ値を
//   挿入すると写像が別の hit_type を指す。しかも型は HitType のままなので
//   **型検査もテストも緑のまま静かに壊れる**。M27-01 が 4 値を足すにあたり、
//   「末尾へ足せば安全」という運用だけに頼らない形へ変えた。
// ★実行時検査は置かない。引数の型 HitType は HIT_TYPE_VALUES からの派生なので、
//   正典配列から値が消えれば **コンパイルで落ちる**。実行時 throw は到達不能なうえ、
//   本定数はモジュールのトップレベルで評価されるため、万一発火すると import 時に
//   投げてアプリ全体が白画面になる（失敗の仕方が悪い方に倒れる）。
//   ⇒ 型注釈だけで同じ安全性が得られる。
const byName = (name: HitType): HitType => name;

// ★M43-12: タブ(ガード種別)ごとに 2 値を持つ——通常始動 ／ インパクト始動(始動技がドライブインパクト)。
//   バックエンド model.punishTabs と同じ対応であり、対応の正典は本表の 1 か所(採用 ・探す画面の
//   採用のボタン ・「登録して採用」の事前入力がここを見る)。
export const PUNISH_HIT_TYPES_BY_GUARD: Readonly<
  Partial<Record<string, { normal: HitType; driveImpact: HitType }>>
> = {
  [PUNISH_GUARD_TYPE_BLOCK]: {
    normal: byName("punish_counter"),
    driveImpact: byName("drive_impact_punish_counter"),
  },
  [PUNISH_GUARD_TYPE_JUST_PARRY]: {
    normal: byName("just_parry_punish_counter"),
    driveImpact: byName("drive_impact_just_parry_punish_counter"),
  },
};

// そのタブで作る PC 版の hit_type(M43-12)。driveImpactStarter が true ならインパクトの値。
// 未知のタブは undefined。バックエンド model.PunishHitTypeForGuardType と同じ対応。
export function punishHitTypeForGuard(
  guardType: string,
  driveImpactStarter = false,
): HitType | undefined {
  const tab = PUNISH_HIT_TYPES_BY_GUARD[guardType];
  if (tab === undefined) return undefined;
  return driveImpactStarter ? tab.driveImpact : tab.normal;
}

// タブの区分(そのタブに属する hit_type の全数＝2 値。M43-12)。未知のタブは空。
export function punishHitTypesForGuard(guardType: string): HitType[] {
  const tab = PUNISH_HIT_TYPES_BY_GUARD[guardType];
  return tab === undefined ? [] : [tab.normal, tab.driveImpact];
}

// 始動技がドライブインパクトか(M43-12)。バックエンドの判定(moves.category = drive_impact)と同じ列を見る。
// 値はバックエンド model.MoveCategoryDriveImpact と同期する。
export const MOVE_CATEGORY_DRIVE_IMPACT = "drive_impact";

// PUNISH_COUNTER_HIT_TYPES は materialize 対象外(§4.1)の hit_type 集合。
//
// ★★本集合は「対象外リスト」である —— ここに無い値は **既定で生成の対象になる**。
//   ⇒ 値を足したら、足した値がここに要るかを必ず判断すること。
//     「新しい値だから自動的に対象外」ではない。逆である。
//
// ★★M27-01 で drive_impact_punish_counter を足した(開発者確定 2026-09-02)。
//   理由＝名前上すでにパニッシュカウンターであるものに「パニッシュカウンター版を作る」
//   ボタンが出て、実際に作れてしまうため。
// ★★M43-12 で、両タブの区分(4 値)をそのまま対象外にする形へ改めた(新しい値
//   drive_impact_just_parry_punish_counter も PC 版である。足し忘れると生成の導線が開く)。
//
// ★壁やられ 2 種と stun は足していない。PC ではないため、生成できてよい。
export const PUNISH_COUNTER_HIT_TYPES: ReadonlySet<string> = new Set(
  Object.keys(PUNISH_HIT_TYPES_BY_GUARD).flatMap(punishHitTypesForGuard),
);

// ★M43-10: 新しく確定反撃に採用できる hit_type か(どちらかのタブのパニッシュカウンター版)。
//   バックエンド model.IsAdoptablePunishHitType と同じ判定(値の表は PUNISH_HIT_TYPES_BY_GUARD の 1 か所)。
//   ★M43-12: インパクト始動の 2 値を含む 4 値。
export function isAdoptablePunishHitType(
  hitType: string | null | undefined,
): boolean {
  return hitType != null && PUNISH_COUNTER_HIT_TYPES.has(hitType);
}

// ★M43-10: 「登録して採用」で区分がパニッシュカウンター版でないときに、コンボを作る前に出す文言。
export const PUNISH_REGISTRATION_REQUIRES_PC_MESSAGE_KEY = "punish.registrationRequiresPc";

// ★M43-10: 探す画面のコンボの行に出す採用のボタンの種類(指示書 §4.1)。
//   - adopt         : タブと一致するパニッシュカウンター版・未採用 →「確定反撃に採用」
//   - adopted       : タブと一致するパニッシュカウンター版・採用済み →「確定反撃に採用済み」(押すと外す)
//   - adopted_other : それ以外の区分のまま採用済み(M43-10 より前に作られた既存の行)→
//                     「確定反撃に採用済み（通常版）」等(押すと外す)。★新しく採用するボタンは出さない
//   - none          : それ以外の区分・未採用 → 採用のボタンを出さない(PC 版を作るボタンだけ)
// ★新しい採用はタブと一致する PC 版だけ(サーバも VAL-C17 で拒否する)。区分を hit_type で
//   判定できない採用は両タブに出て、どちらのタブでも変換できてしまうため(D-1155)。
// ★変換済み(PC 版を作成済み)の基底も、PC 系でなければ none である——タブと一致する PC 版は
//   同じ始動技の下に自分の行として並び、その行の「確定反撃に採用」でその PC 版を採用する
//   (開発者の Plan の回答＝基底の行にはボタンを出さない)。
export type PunishAdoptButton = "adopt" | "adopted" | "adopted_other" | "none";

// ★M43-12: 「タブと一致する」はタブの区分(2 値)に含まれること。
export function punishAdoptButton(
  hitType: string | undefined,
  guardType: string,
  adopted: boolean,
): PunishAdoptButton {
  if (
    hitType !== undefined &&
    (punishHitTypesForGuard(guardType) as string[]).includes(hitType)
  ) {
    return adopted ? "adopted" : "adopt";
  }
  return adopted ? "adopted_other" : "none";
}

// adopted_other の文言。もう一方のタブの PC 版ならそのタブ名を、それ以外は「通常版」を添える。
export function punishAdoptedOtherLabel(hitType: string | undefined, t: Translate): string {
  const otherTab = Object.keys(PUNISH_HIT_TYPES_BY_GUARD).find(
    (guard) =>
      hitType !== undefined &&
      (punishHitTypesForGuard(guard) as string[]).includes(hitType),
  );
  const note =
    otherTab !== undefined
      ? punishGuardTypeLabel(otherTab, t)
      : t("punish.adoptedOtherNormal");
  return t("punish.adoptedOther", { note });
}

// 生成元バッジのラベル(§4.8-2)。内部値(materializedFromComboId が非 NULL)と表示ラベルを分離する(L-7)。
export const MATERIALIZED_BADGE_LABEL_KEY = "punish.materialize.badge";

// MATERIALIZE_DAMAGE_JUST_PARRY_MANUAL は BE の combosvc.MaterializeDamageJustParryManual(M43-09)。
export const MATERIALIZE_DAMAGE_JUST_PARRY_MANUAL = "just_parry_manual";
// MATERIALIZE_DAMAGE_DRIVE_IMPACT_MANUAL は BE の combosvc.MaterializeDamageDriveImpactManual(M43-12)。
export const MATERIALIZE_DAMAGE_DRIVE_IMPACT_MANUAL = "drive_impact_manual";

// MATERIALIZE_DAMAGE_SKIP_LABEL_KEYS は加算しなかった理由コード → 表示文言の i18n キー(§4.3)。
// BE の combosvc.MaterializeDamage* と 1:1 で同期する
// (CLAUDE.md §4。silent に 0 加算せず理由を出す)。
export const MATERIALIZE_DAMAGE_SKIP_LABEL_KEYS: LabelKeyMap = {
  base_damage_null: "punish.materialize.skip.base_damage_null",
  starter_move_not_set: "punish.materialize.skip.starter_move_not_set",
  starter_move_damage_null: "punish.materialize.skip.starter_move_damage_null",
  starter_move_not_pc_scaled: "punish.materialize.skip.starter_move_not_pc_scaled",
  // M43-09: ジャストパリィの生成は計算しない(D-1143)。
  // ★画面のトーストはこの行を使わず、materializeDamageDescription が先に
  //   MATERIALIZE_JUST_PARRY_NOTICE_KEY を返す。本行は BE の理由コードとの 1:1 の同期のために置く。
  [MATERIALIZE_DAMAGE_JUST_PARRY_MANUAL]: "punish.materialize.skip.just_parry_manual",
  // M43-12: インパクト始動の生成も計算しない(Plan §9.4-3 (a))。トーストは MATERIALIZE_DRIVE_IMPACT_NOTICE_KEY。
  [MATERIALIZE_DAMAGE_DRIVE_IMPACT_MANUAL]: "punish.materialize.skip.drive_impact_manual",
};

// ジャストパリィの生成(M43-09)はダメージを計算せず、生成元の値をそのまま写す(D-1143)。
// ★印は付けない(開発者の Plan の回答＝説明文で伝える)。⇒ 生成後のトーストとボタンの title で伝える。
export const MATERIALIZE_JUST_PARRY_NOTICE_KEY = "punish.materialize.justParryNotice";

// インパクト始動の生成(M43-12)も同じくダメージを計算せず、生成元の値をそのまま写す。
export const MATERIALIZE_DRIVE_IMPACT_NOTICE_KEY = "punish.materialize.driveImpactNotice";

// 変換ボタンの文言(M43-09 §4.2)。★ジャストパリィだけ種別を付ける(開発者の Plan の回答)。
//   ガードの文言は M43-09 より前のまま。
export function materializeButtonLabel(guardType: string, t: Translate): string {
  return guardType === PUNISH_GUARD_TYPE_JUST_PARRY
    ? t("punish.materialize.buttonJustParry")
    : t("punish.materialize.button");
}

// ②(M48-03 では ③。M43-15 で詰めた)「PC 版が既にある」行の置き換えボタンの文言(M43-09)。上と同じくジャストパリィだけ種別を付ける。
export function materializeReplaceButtonLabel(guardType: string, t: Translate): string {
  return guardType === PUNISH_GUARD_TYPE_JUST_PARRY
    ? t("punish.materialize.replaceButtonJustParry")
    : t("punish.materialize.replaceButton");
}

// 変換ボタンの title(M43-09)。ジャストパリィのときだけ、計算しないことを添える。
// ★M43-12: 始動技がドライブインパクトなら、タブによらずインパクトの PC 版として作り、計算しないことを添える。
export function materializeButtonTitle(
  guardType: string,
  t: Translate,
  driveImpactStarter = false,
): string | undefined {
  if (driveImpactStarter) {
    return t("punish.materialize.titleDriveImpact");
  }
  return guardType === PUNISH_GUARD_TYPE_JUST_PARRY
    ? t("punish.materialize.titleJustParry")
    : undefined;
}

// 多段技の初段ダメージを moves から判別できないため、ガードの生成では結果にかかわらず常に伝える。
// ★M43-09: ジャストパリィの生成(理由コード just_parry_manual)・M43-12: インパクト始動の生成(drive_impact_manual)には付けない——計算していない値の
//   誤差の注記は誤読させるため(materializeDamageDescription)。
export const MATERIALIZE_DAMAGE_ESTIMATE_NOTICE_KEY = "punish.materialize.estimateNotice";

// 長文の生成結果は利用者が読み終えるまで残し、明示的に閉じられるようにする。
// 通常の短い toast には波及させないため、materialize 新規生成時だけ使用する。
export const MATERIALIZE_RESULT_TOAST_BEHAVIOR = {
  duration: Infinity,
  closeButton: true,
  className: "materialize-result-toast",
} as const;

// 連続生成では同種の結果を最新 1 件へ置換する。一方、加算スキップ理由は通常結果より
// 回復しにくい知識なので別 ID に残し、最大 2 件（通常／要注意）に制限する。
export const MATERIALIZE_RESULT_TOAST_ID = "materialize-result";
export const MATERIALIZE_ATTENTION_TOAST_ID =
  "materialize-result-attention";

export function materializeResultToastBehavior(
  damageSkipReason?: string,
) {
  return {
    ...MATERIALIZE_RESULT_TOAST_BEHAVIOR,
    id: damageSkipReason
      ? MATERIALIZE_ATTENTION_TOAST_ID
      : MATERIALIZE_RESULT_TOAST_ID,
  } as const;
}

export const PUNISH_SEARCH_LOCK_REASON_KEY = "punish.searchLockReason";

// materializeExistingDescription は FR301(既存の PC 版と一致)のトーストの説明文(M48-03 Q6)。
// 既存の PC 版をその相手技へ新しく採用したときは、採用したことを伝える。
export function materializeExistingDescription(adoptedExisting: boolean, t: Translate): string {
  return adoptedExisting
    ? t("punish.materialize.existingAdopted")
    : t("punish.materialize.existingOpen");
}

// ★M51-02b: 文は 1 キーずつ持ち、概算の注記(文 1 つ)と理由(文 1 つ)だけを補間で差し込む。
export function materializeDamageDescription(
  damageAdded: boolean,
  damageSkipReason: string | undefined,
  t: Translate,
): string {
  // ★M43-09: ジャストパリィは計算しない。多段の概算の注記(ESTIMATE_NOTICE)は計算した値の話なので付けない。
  if (damageSkipReason === MATERIALIZE_DAMAGE_JUST_PARRY_MANUAL) {
    return t(MATERIALIZE_JUST_PARRY_NOTICE_KEY);
  }
  // ★M43-12: インパクト始動も計算しない。同じ理由で概算の注記を付けない。
  if (damageSkipReason === MATERIALIZE_DAMAGE_DRIVE_IMPACT_MANUAL) {
    return t(MATERIALIZE_DRIVE_IMPACT_NOTICE_KEY);
  }
  const notice = t(MATERIALIZE_DAMAGE_ESTIMATE_NOTICE_KEY);
  if (damageAdded) {
    return t("punish.materialize.damageAdded", { notice });
  }
  if (damageSkipReason) {
    const skipKey = MATERIALIZE_DAMAGE_SKIP_LABEL_KEYS[damageSkipReason];
    const skip =
      skipKey !== undefined
        ? t(skipKey)
        : t("punish.materialize.unknownSkip", { code: damageSkipReason });
    return t("punish.materialize.skipped", { skip, notice });
  }
  return t("punish.materialize.counterConverted", { notice });
}
