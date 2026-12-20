// 他プレイヤー比較の API の型(M67-01)。
// バックエンド internal/model/player_compare.go の JSON タグ(camelCase)と対応する手書きの型。
// ★画面は後続の画面のサブ(M67 の overview)で作る。本ファイルは型だけを先に置く。
import type { PlayerCompareGroupKind, PlayerCompareTier } from "@/constants/player-compare";

/** 書き込みの本文(POST ・PUT ＝丸ごと保存)。子は配列の順がそのまま並びになる。 */
export interface PlayerCompareSessionInput {
  title?: string | null;
  selfCharacterId?: number | null;
  opponentCharacterId?: number | null;
  opponentCategory?: string | null;
  selfState?: string | null;
  targets: PlayerCompareTargetInput[];
  axes: PlayerCompareAxisInput[];
}

export interface PlayerCompareTargetInput {
  tier: PlayerCompareTier;
  name?: string | null;
  externalId?: string | null;
  state?: string | null;
  items: PlayerCompareItemInput[];
}

export interface PlayerCompareItemInput {
  groupKind: PlayerCompareGroupKind;
  text: string;
}

export interface PlayerCompareAxisInput {
  name: string;
  values: PlayerCompareAxisValueInput[];
}

/** targetIndex は同じ本文の targets の添字(0 始まり ・必須)。text が空なら行を持たない。 */
export interface PlayerCompareAxisValueInput {
  targetIndex: number;
  text?: string | null;
}

/**
 * 記録 1 件の全部(GET ・POST ・PUT の応答)。
 * 書き込みの本文と同じ形に id ・時刻を足したもの(受け取った中身をそのまま PUT へ送れる)。
 * 相手は Tier の並び → position の順。評価の targetIndex はその並びでの添字。
 */
export interface PlayerCompareSession {
  id: number;
  title: string | null;
  selfCharacterId: number | null;
  opponentCharacterId: number | null;
  opponentCategory: string | null;
  selfState: string | null;
  createdAt: string;
  updatedAt: string;
  targets: PlayerCompareTarget[];
  axes: PlayerCompareAxis[];
}

export interface PlayerCompareTarget {
  id: number;
  tier: PlayerCompareTier;
  name: string | null;
  externalId: string | null;
  state: string | null;
  /** 同じ Tier の中の並び(0 始まり)。 */
  position: number;
  items: PlayerCompareItem[];
}

export interface PlayerCompareItem {
  id: number;
  groupKind: PlayerCompareGroupKind;
  text: string;
  position: number;
}

export interface PlayerCompareAxis {
  id: number;
  name: string;
  position: number;
  /** 行の在る評価だけ(疎)。 */
  values: PlayerCompareAxisValue[];
}

export interface PlayerCompareAxisValue {
  targetIndex: number;
  targetId: number;
  text: string | null;
}

/** 一覧の 1 行(主題部 ＋ 相手の数)。 */
export interface PlayerCompareSessionSummary {
  id: number;
  title: string | null;
  selfCharacterId: number | null;
  opponentCharacterId: number | null;
  opponentCategory: string | null;
  selfState: string | null;
  targetCount: number;
  createdAt: string;
  updatedAt: string;
}

/** 一覧の応答(GET /api/player-compare/sessions)。count はこのページの件数、total は全件数。 */
export interface PlayerCompareSessionList {
  items: PlayerCompareSessionSummary[];
  count: number;
  total: number;
}
