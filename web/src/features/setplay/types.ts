// M19-01: セットプレイ自動提案の API DTO 型(camelCase、バックエンド internal/api/setplay と対応)。

export type SetplayStepRole = "filler" | "target" | "parent";

export interface SetplaySuggestionStep {
  moveId: number;
  code: string;
  role: SetplayStepRole;
  counted: boolean;
}

export interface SetplaySuggestion {
  steps: SetplaySuggestionStep[];
  s: number; // 第 1 active の絶対フレーム
  n: number; // 起き上がりに重なる持続フレーム番号(gap では ≥2)
  landing: number; // = KA + 1
  targetActive: number;
  alreadyAdopted: boolean;
  mode: SetplayMode; // "meaty" | "gap"(M19-02) | "filler"(M47-04)
  g: number; // gap のとき = n − targetActive(最終 active が起き上がりの g フレーム前)。meaty では 0(M19-02)
  // filler のとき、繋ぎの後に残るフレーム(＝KA − Σ繋ぎ)。他のモードでは 0(M47-04)。
  // filler の行は当てる技を持たないため n / targetActive / g / s は 0。
  remain: number;
}

export interface SetplaySuggestionsResponse {
  items: SetplaySuggestion[];
  truncated: boolean; // 安全上限到達(数え切れていない)ときのみ true。上限はエンジンの件数・繋ぎの単位の個数と長さ(M47-03)・探索の節の数(M54-03)
  totalFound: number; // ランキング対象の総解数(limit で切る前・M19-02)
  reason?: string; // 提案 0 件の理由コード(負 KA 等・M19-02)
  // 打ち切りの理由(M54-03)。探索の節の数の上限に当たったときだけ TRUNCATED_REASON_SEARCH_LIMIT。
  // 他の上限だけのときは無い(truncated は true のまま)。
  truncatedReason?: string;
}

// 提案の並び順。n: meaty=N 降順 / gap=G 昇順(既定)、target: 重ねる技順。
export type SetplaySort = "n" | "target";

// 提案モード。meaty=重ねる(既定)、gap=あえて重ねない(汚連携)(M19-02)、
// filler=繋ぎだけ(当てる技を持たず、繋ぎの後に残り {X}F を残す。M47-04)。
// ★画面のボタン名は「有利調整」(M47-04 追補・開発者の選択)。値 "filler" と計算の呼び名は変えていない。
export type SetplayMode = "meaty" | "gap" | "filler";

// M54-01: 画面のモード(4 つ)。API の mode(SetplayMode)に「安全飛び」を足したもの。
// ★"safe_jump" は画面だけの値であり、API・バックエンドの列挙値ではない。
//   計算へ渡すときだけ mode=filler&remain=<その種類の値> に写す(安全飛びの計算は有利調整と同じ)。
export const SETPLAY_UI_MODE_SAFE_JUMP = "safe_jump";
export type SetplayUiMode = SetplayMode | typeof SETPLAY_UI_MODE_SAFE_JUMP;

// 負 KA の理由コード(BE の ReasonKnockdownNegative と対応)。
export const REASON_KNOCKDOWN_NEGATIVE = "knockdown_advantage_negative";

// 繋ぎだけで残り {X}F ≥ KA のときの理由コード(BE の ReasonRemainNotBelowKnockdown と対応・M47-04)。
export const REASON_REMAIN_NOT_BELOW_KNOCKDOWN = "remain_not_below_knockdown";

// 探索の節の数の上限で打ち切ったときの理由(BE の TruncatedReasonSearchLimit と対応・M54-03)。
export const TRUNCATED_REASON_SEARCH_LIMIT = "search_limit";

// 有利調整(繋ぎだけ)の「調整後の有利 {X}F」の既定値と下限(M47-04)。
// 推測: 既定 4 は開発者の例(コンボの後 +60 で +4 を指定＝M47-overview §5-1)に揃えた。
export const FILLER_REMAIN_DEFAULT = 4;
export const FILLER_REMAIN_MIN = 0;

// gap モードの G 範囲(開発者確定・BE と同期)。
export const GAP_G_MIN = 1;
export const GAP_G_MAX = 13;

// 返却件数(「さらに表示」)。BE の defaultLimit=200 / maxLimit=3000 と同期。
export const SETPLAY_DEFAULT_LIMIT = 200;
export const SETPLAY_LIMIT_INCREMENT = 200;
export const SETPLAY_MAX_LIMIT = 3000;

// M47-03(A3): 有利フレーム(KA)がこの値以上なら、押す前に「時間がかかることがあります」を出す。
// ★画面だけの閾値である(バックエンドの列挙値ではない)。根拠＝M47-RESEARCH-01 B-1 の実測で、
//   KA 60 までは 0.2 秒未満・KA 80 から 1 秒を超える(境目がはっきりしている)。押せなくはしない。
export const SETPLAY_SLOW_KA_THRESHOLD = 80;

// 当てたい技(target)の種別。BE で category + is_projectile(+ rush は元技 category)から算出される。
export type SetplayTargetType =
  | "normal"
  | "unique"
  | "special_projectile"
  | "special"
  | "throw"
  | "normal_rush"
  | "unique_rush"
  // M54-04: 必殺技のラッシュ版(元技が special。弾 ・非弾を分けない)。
  | "special_rush";

// 既定 ON の種別(通常技・特殊技・必殺技(弾))。
export const DEFAULT_TARGET_TYPES: SetplayTargetType[] = [
  "normal",
  "unique",
  "special_projectile",
];

// UI に並べる種別(表示順)。ラッシュ版は既定 OFF。
// ★BE の種別キー(internal/service/setplay の TargetType*)と同じ集合であることを Go の
// target_type_sync_test.go が見る(check-enum-sync.sh はサービス層の値を見ない)。
export const TARGET_TYPE_ORDER: SetplayTargetType[] = [
  "normal",
  "unique",
  "special_projectile",
  "special",
  "throw",
  "normal_rush",
  "unique_rush",
  "special_rush",
];
