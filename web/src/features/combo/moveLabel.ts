import type { TFunction } from "i18next";

import type { Move } from "@/features/moves/types";

import type { SpecialFamily, SpecialStrength } from "./inputResolution";

// 技名とプリセット表記の解決(M44-04 / CHANGE-241)。
//
// ★★【M44-04 追補・2026-09-23 開発者の実機確認】見せ方は「公式の技名 ＋ 既定のプリセットの表記」
//   である(案 C＝表記で置き換える、から案 A＝技名に表記を添える、へ切り替えた)。M44-04 で決めた面は:
//     仮想コントローラの技ボタン(技名の下に小さく) ／ ステップ一覧(技名の横に小さく) ／
//     上部のレシピ行(表記だけ。無ければ技名)。
//   ★その後に使う面が増えた(確定反撃サーチ＝M48-08 ・セットプレイ自動提案＝M54-02 ほか)。
//     今の使い手は `useMoveAliasLookup` ・`recipeWord` の呼び出しを grep して数えること(数はここに書かない)。
// ★★表記は「設定の既定のプリセット」の表記である。解決の順は DES-004 §5.3 と
//   バックエンドの `notation/resolver.go` に揃える:
//     当該プリセット → base_preset_code のプリセット → official_ja_move(＝`nameJa`) → `code`
//   ⇒ 前 2 段は `AliasLookup` が持ち、後 2 段は `move.nameJa ?? move.code` が持つ。
// ★★変えるのは**見える名前だけ**である。押したときに入る move id は呼び出し側が
//   従来どおり `move.id` から決める(本ファイルは id を返さない)。

/** moveId → 既定プリセットの表記(当該 → 基 の順で引いた結果)。無ければ undefined。 */
export type AliasLookup = (moveId: number) => string | undefined;

/**
 * 1 技(または 1 系統)の見せ方の材料。★名前の「Label」は M44-04 初版(案 C)の名残である。
 *   ⇒ 追補(案 A)以降、ボタンの 1 段目・ステップ一覧の主表示は**常に `official`** であり、
 *     `alias` は添える側(技ボタンの 2 段目・一覧の横・上部レシピ行の 1 語)にだけ使う。
 */
export interface MoveLabel {
  /** 公式の日本語名(`nameJa ?? code`＝M44-04 以前のラベル)。 */
  official: string;
  /**
   * 既定のプリセットの表記。★無い・空・公式名と同じなら null(＝添えるものが無い)。
   */
  alias: string | null;
}

function toLabel(alias: string | undefined, official: string): MoveLabel {
  if (alias == null || alias === "" || alias === official) {
    return { official, alias: null };
  }
  return { official, alias };
}

/** 1 技の名前と表記。表記が無い技は `alias: null`。 */
export function resolveMoveLabel(move: Move, lookup: AliasLookup): MoveLabel {
  return toLabel(lookup(move.id), move.nameJa ?? move.code);
}

// 系統ボタンが代表する強度(通常変種の、OD を除く 4 つ)。
const FAMILY_STRENGTHS: readonly SpecialStrength[] = [
  "none",
  "light",
  "medium",
  "heavy",
];

// 強度トークン(LP/MP/HP/LK/MK/HK)。★`P`/`K` 単独や `P+P`(OD)は強度を持たないため触らない。
const STRENGTH_TOKEN = /[LMH]([PK])/g;

/**
 * 表記から強度トークンを畳む(`236LP` → `236P`、`[2]8HK` → `[2]8K`)。
 *
 * @internal テスト用に公開している。
 */
export function collapseStrengthToken(alias: string): string {
  return alias.replace(STRENGTH_TOKEN, "$1");
}

/**
 * 必殺技タブの系統ボタンに添える表記(2026-09-23 開発者の選択)。
 * ★返り値の `official` は系統の公式名(ボタンの 1 段目)、`alias` はその下に添える表記である。
 *
 * ★★系統は技ごとの表記を持たない。⇒ 通常変種の なし／弱／中／強 の表記から導く:
 *   - 1 つでも表記が無ければ `alias: null`(系統の公式名だけ)。
 *   - 在るのが 1 技だけなら、その表記を**畳まずに**そのまま出す
 *     (terry のラウンドウェイブ＝強度なしの 1 技 → `236HP`。開発者の逐語)。
 *   - 2 技以上なら強度トークンを畳み、1 つに揃えばそれ(`236LP/MP/HP` → `236P`)、
 *     揃わなければ `alias: null`。
 * ★同じタブに同じ表記が並ぶ場合(`214K` が地上版と空中版の 2 つ等)も、そのまま出す
 *   (開発者の選択。案 A では技名が見えているため区別は付く)。
 */
export function resolveFamilyLabel(
  family: SpecialFamily,
  lookup: AliasLookup,
): MoveLabel {
  const official = family.nameJa ?? family.family;
  const plain = family.byVariant.plain ?? {};
  const ids = FAMILY_STRENGTHS.map((s) => plain[s]).filter(
    (id): id is number => id != null,
  );
  if (ids.length === 0) return toLabel(undefined, official);
  const aliases = ids.map((id) => lookup(id));
  if (aliases.some((a) => a == null || a === "")) {
    return toLabel(undefined, official);
  }
  if (aliases.length === 1) return toLabel(aliases[0], official);
  const collapsed = new Set(aliases.map((a) => collapseStrengthToken(a!)));
  if (collapsed.size !== 1) return toLabel(undefined, official);
  return toLabel([...collapsed][0], official);
}

/**
 * 読み上げ名(aria-label)。★見える順と同じ「公式名 表記」にする(label-in-name)。
 *   表記が無ければ従来どおり公式名だけ。
 */
export function labelAria(l: MoveLabel, t: TFunction): string {
  return l.alias != null
    ? t("controller.presetLabelAria", { official: l.official, alias: l.alias })
    : l.official;
}

/** 上部のレシピ行に出す 1 語(表記だけ。無ければ公式名)。 */
export function recipeWord(l: MoveLabel): string {
  return l.alias ?? l.official;
}

/** 表記を持たない(既定が公式表記のとき等)場合の解決。いまのラベルと同一になる。 */
export const NO_ALIAS: AliasLookup = () => undefined;
