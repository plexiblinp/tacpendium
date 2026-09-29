import { useMemo } from "react";

import { useCharacters } from "@/features/character/hooks/useCharacters";

import type { Move } from "./types";

// ★★M48-02(CHANGE-247 h・ボードの保留 P-55 の案 iii・開発者 D-1006):
//   技の選択肢の並び順の辞書をコード側に持つ。
//   ★技は既定で moves.id 順(＝seed の CSV の行の順)に並ぶ。id の振り直し(案 i)は利用者の
//     保存データを書き換え、並び順の列(案 ii)はスキーマ変更になる。⇒ どちらも採らなかった。
//   ★★全キャラ分は作らない(開発者)。辞書の無いキャラは今の並びのまま。
//   ★★辞書の中身(キャラと順)は開発者のドメイン知識であり、製造は足さない。
//
// ★並べ替えの規則(applyMoveOrder):
//   - 辞書に載った技は、辞書の並びどおりに 1 つの塊として、載った技のうち**最初に現れる
//     位置**へ置く。
//   - 辞書に載っていない技は、互いの前後関係を変えない(載った技が抜けたぶん詰まるだけ)。
//   - 辞書に在るが、そのキャラの技に無い code は無視する(seed の改名で壊れない)。
//   ★「塊にする」理由: 載った技の元の位置が飛び飛びのとき(jamie の疾歩仙掌・[酔いレベル4]
//     流酔拳は点辰の後ろに在る)、元の位置へ 1 つずつ戻す形だと、全技の一覧(カテゴリ順 → この順)
//     で魔身の派生が 2 か所へ割れる。
//
// ★効かせる面(完了報告 §P-55 に一覧): コンボ登録・編集とセットプレイのレシピ(仮想コントローラの
//   全タブ・全技のプルダウン)、セットプレイの対象技、一覧・マイコンボの始動技の絞り込み。
//   ★効かせない面: 技データの編集グリッド(id 順が意味を持つ)・確定反撃(サーバの並び)・
//     プリセットの編集(code 順)・他から引っ越し(技の一覧をプロンプトへ貼る面)。

/** キャラの code → 技の code の並び(一部だけ)。 */
export const MOVE_ORDER_DICTIONARY: Readonly<Record<string, readonly string[]>> = {
  // ★開発者の指定(M48-02 Plan・2026-09-26・「jamie 案を採用」＋手動確認の追補):
  //   流酔拳(単発 → 2発止め → 通常) → 流酔脚(2発止め → 通常) → 疾歩仙掌 →
  //   魔身(+2 → +3 → +4 → 酔いLv4到達 ×3) → [酔いレベル4]流酔拳。
  //   ★★追補の逐語＝「[酔いLv4]版の優先度の方が正しい」。⇒ 流酔拳・流酔脚の中の順を
  //     [酔いレベル4]流酔拳(単発 → 2発止め → 通常)とそろえた(旧は 通常 → 2発止め → 単発)。
  //   ★必殺技タブでは派生の技が非派生の後ろへ回る(deriveSpecialFamilies の段 3)。
  //     その派生の中の順がこれになる(旧は魔身の派生が流酔拳・流酔脚より上だった)。
  //   ★魔身(酔い+1)は派生ではない(非派生の先頭)ため載せていない。
  jamie: [
    "freeflow_strikes_1hit_light",
    "freeflow_strikes_1hit_medium",
    "freeflow_strikes_1hit_heavy",
    "freeflow_strikes_1hit_od",
    "freeflow_strikes_2hits_light",
    "freeflow_strikes_2hits_medium",
    "freeflow_strikes_2hits_heavy",
    "freeflow_strikes_2hits_od",
    "freeflow_strikes_light",
    "freeflow_strikes_medium",
    "freeflow_strikes_heavy",
    "freeflow_strikes_od",
    "freeflow_kicks_2hit_light",
    "freeflow_kicks_2hit_medium",
    "freeflow_kicks_2hit_heavy",
    "freeflow_kicks_2hit_od",
    "freeflow_kicks_light",
    "freeflow_kicks_medium",
    "freeflow_kicks_heavy",
    "freeflow_kicks_od",
    "swagger_hermit_punch_od",
    "swagger_hermit_punch",
    "the_devil_inside_up2",
    "the_devil_inside_up3",
    "the_devil_inside_up4",
    "the_devil_inside_reach_drink_lv4",
    "the_devil_inside_up2_reach_drink_lv4",
    "the_devil_inside_up3_reach_drink_lv4",
    "drink_level_4_freeflow_strikes_1hit_light",
    "drink_level_4_freeflow_strikes_1hit_medium",
    "drink_level_4_freeflow_strikes_1hit_heavy",
    "drink_level_4_freeflow_strikes_1hit_od",
    "drink_level_4_freeflow_strikes_2hits_light",
    "drink_level_4_freeflow_strikes_2hits_medium",
    "drink_level_4_freeflow_strikes_2hits_heavy",
    "drink_level_4_freeflow_strikes_2hits_od",
    "drink_level_4_freeflow_strikes_light",
    "drink_level_4_freeflow_strikes_medium",
    "drink_level_4_freeflow_strikes_heavy",
    "drink_level_4_freeflow_strikes_od",
  ],
};

/**
 * 辞書に従って技を並べ替える(規則は本ファイル冒頭)。辞書の無いキャラ・code 不明は入力をそのまま返す。
 * ★入力の配列は書き換えない(TanStack Query のキャッシュを共有しているため)。
 */
export function applyMoveOrder(
  characterCode: string | null | undefined,
  moves: readonly Move[],
  dictionary: Readonly<Record<string, readonly string[]>> = MOVE_ORDER_DICTIONARY,
): Move[] {
  const order = characterCode ? dictionary[characterCode] : undefined;
  if (!order || order.length === 0) return [...moves];
  const rank = new Map(order.map((code, i) => [code, i]));
  const listed = moves.filter((m) => rank.has(m.code));
  if (listed.length === 0) return [...moves];
  listed.sort((a, b) => rank.get(a.code)! - rank.get(b.code)!);
  const firstIndex = moves.findIndex((m) => rank.has(m.code));
  const unlisted = moves.filter((m) => !rank.has(m.code));
  // ★最初に現れた位置より前に在った載っていない技の数 ＝ firstIndex(その前に載った技は無い)。
  return [...unlisted.slice(0, firstIndex), ...listed, ...unlisted.slice(firstIndex)];
}

/**
 * 画面側の入口。キャラの id から code を引き(キャラ一覧はキャッシュ済み)、並べ替えた技を返す。
 * ★moves が undefined の間は undefined を返す(読み込み中の判定を呼び出し側で変えないため)。
 */
export function useOrderedMoves(
  characterId: number | null | undefined,
  moves: readonly Move[] | undefined,
): Move[] | undefined {
  const { data: characters } = useCharacters();
  const code = characters?.find((c) => c.id === characterId)?.code;
  return useMemo(
    () => (moves === undefined ? undefined : applyMoveOrder(code, moves)),
    [code, moves],
  );
}
