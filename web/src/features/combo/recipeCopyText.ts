// レシピをクリップボードへ写す文字の組み立て(M68-01・開発者の決定 D-1428)。
//
// ★純粋関数である(入力＝コンボ ・セットプレイの値 ・選んだ中身 ・表記の文字 ・言語の訳 ／ 出力＝文字)。
// ★形は普通の文字だけ(HTML ・JSON ・Markdown は持たない＝指示書 §1.1 #2)。
// ★並び(§9.4-2)＝キャラ ・状況 → レシピ → 数値 → 備考。チェックの無い行は出さない。
// ★★値が空の項目は出さない(ラベルだけの行を作らない＝指示書 §4.1)。行の中身が全部空なら行ごと出さない。
//   モックで開発者が決めた細部(2026-12-04)＝相手の状態が「不問」のときは出さない ／
//   ゲージ消費(SA ・ドライブ)が 0 のときは出さない(登録の既定値が 0 のため)。ダメージ ・有利フレームは 0 でも出す。
// ★★レシピの行はサーバの文字列そのまま(`中P {目押し}`)。画面のバッジの順(`[目押し] 中P`)には直さない
//   ——ホバー ・書き出しと同じ生の文字列＝DES-005 §5.4(CHANGE-203)。表記は呼び手が渡す
//   (一覧 ・セットプレイ＝defaultRecipe ／ 詳細＝選んでいるプリセットの text)。

import { OPPONENT_STANCE_ANY } from "@/constants/combo-list";
import type { Translate } from "@/lib/translate";

import { BASIC_INFO_DETAIL_LABEL_KEYS } from "./basicInfoFields";
import type { ComboSummary } from "./types";
import {
  HIT_TYPE_LABEL_KEYS,
  OPPONENT_STANCE_LABEL_KEYS,
  POSITION_LABEL_KEYS,
  driveDamageDirectionLabel,
  formatDamage,
  formatDriveDamage,
  formatDriveGauge,
  formatKnockdownAdvantage,
  formatSAGauge,
  labelFor,
} from "./utils";

/** コピーの中身のチェック(§1.1 #1)。レシピは常に入る。 */
export interface RecipeCopyOptions {
  /** キャラ ・状況(キャラ ・始動位置 ・相手の状態 ・ヒット種別)。 */
  situation: boolean;
  /** 数値(ダメージ ・ドライブダメージ ・SA ゲージ消費 ・ドライブゲージ消費 ・有利フレーム)。 */
  numbers: boolean;
  /** 備考(コンボ＝メモ ／ セットプレイ＝説明)。 */
  memo: boolean;
}

/** 既定＝レシピ 1 行だけ(§1.1 #1)。 */
export const RECIPE_COPY_DEFAULT_OPTIONS: Readonly<RecipeCopyOptions> = Object.freeze({
  situation: false,
  numbers: false,
  memo: false,
});

/** 項目の区切り(言語ごと。ja ・zh ・ko＝「 ／ 」、en＝「 / 」)。 */
export const RECIPE_COPY_SEPARATOR_KEY = "recipeCopy.separator";

/** 文字の組み立てに使うコンボの値。 */
export type RecipeCopyCombo = Pick<
  ComboSummary,
  | "position"
  | "opponentStance"
  | "hitType"
  | "damage"
  | "driveDamage"
  | "saGaugeConsumed"
  | "driveGaugeConsumed"
  | "knockdownAdvantage"
  | "memo"
>;

/** 値が無いことを表す、整形関数 ・labelFor の戻り値。 */
const EMPTY_MARK = "-";

function isPresent(value: string | null | undefined): value is string {
  return value != null && value.trim() !== "" && value !== EMPTY_MARK;
}

function joinPresent(parts: (string | null | undefined)[], t: Translate): string | null {
  const present = parts.filter(isPresent);
  return present.length > 0 ? present.join(t(RECIPE_COPY_SEPARATOR_KEY)) : null;
}

function labeled(labelKey: string, value: string | null, t: Translate): string | null {
  return isPresent(value) ? `${t(labelKey)} ${value}` : null;
}

/** キャラ ・状況の行(値だけを並べる)。 */
function situationLine(combo: RecipeCopyCombo, characterName: string, t: Translate): string | null {
  const stance =
    combo.opponentStance === OPPONENT_STANCE_ANY
      ? null
      : labelFor(OPPONENT_STANCE_LABEL_KEYS, combo.opponentStance, t);
  return joinPresent(
    [
      characterName,
      labelFor(POSITION_LABEL_KEYS, combo.position, t),
      stance,
      labelFor(HIT_TYPE_LABEL_KEYS, combo.hitType, t),
    ],
    t,
  );
}

/** ゲージ消費は 0 を「入れていない」と同じに扱う(登録の既定値が 0 のため)。 */
function gaugeConsumed(value: number | undefined, format: (v: number | undefined) => string) {
  return value == null || value === 0 ? null : format(value);
}

function driveDamageText(value: number | undefined, t: Translate): string | null {
  if (value == null) return null;
  const direction = driveDamageDirectionLabel(value, t);
  const text = formatDriveDamage(value);
  return direction ? `${text} ${direction}` : text;
}

/** 数値の行(コンボ)。 */
function comboNumbersLine(combo: RecipeCopyCombo, t: Translate): string | null {
  return joinPresent(
    [
      labeled(BASIC_INFO_DETAIL_LABEL_KEYS.damage, formatDamage(combo.damage), t),
      labeled(BASIC_INFO_DETAIL_LABEL_KEYS.driveDamage, driveDamageText(combo.driveDamage, t), t),
      labeled(
        BASIC_INFO_DETAIL_LABEL_KEYS.saGaugeConsumed,
        gaugeConsumed(combo.saGaugeConsumed, formatSAGauge),
        t,
      ),
      labeled(
        BASIC_INFO_DETAIL_LABEL_KEYS.driveGaugeConsumed,
        gaugeConsumed(combo.driveGaugeConsumed, formatDriveGauge),
        t,
      ),
      labeled(
        BASIC_INFO_DETAIL_LABEL_KEYS.knockdownAdvantage,
        formatKnockdownAdvantage(combo.knockdownAdvantage),
        t,
      ),
    ],
    t,
  );
}

/**
 * 行を並べる。★空(空白だけ)の行だけを落とす。
 * ★isPresent(「-」も落とす)は掛けない——「-」は整形関数の「値が無い」の印だが、備考 ・説明は利用者の入力であり、
 *   ちょうど「-」1 文字の備考も写す(レビュー 低-3)。状況 ・数値の行は、空なら組む側が既に null を返している。
 */
function assemble(lines: (string | null)[]): string {
  return lines.filter((l): l is string => l != null && l.trim() !== "").join("\n");
}

/**
 * コンボのコピーの文字。レシピが空なら null(呼び手は口を押せなくする)。
 */
export function buildComboCopyText({
  combo,
  recipe,
  characterName,
  options,
  t,
}: {
  combo: RecipeCopyCombo;
  /** 画面に出ているのと同じ表記の文字列(サーバの生の文字列)。 */
  recipe: string | null | undefined;
  /** 画面の言語のキャラ名(useCharacterName)。 */
  characterName: string;
  options: RecipeCopyOptions;
  t: Translate;
}): string | null {
  if (!isPresent(recipe)) return null;
  return assemble([
    options.situation ? situationLine(combo, characterName, t) : null,
    recipe,
    options.numbers ? comboNumbersLine(combo, t) : null,
    options.memo ? combo.memo?.trim() ?? null : null,
  ]);
}

/**
 * セットプレイのコピーの文字(§9.4-4 の決定＝親のコンボから引く)。
 * キャラ ・状況＝親のコンボの値 ／ 数値＝親のコンボの有利フレームだけ ／ 備考＝セットプレイの説明。
 * ★セットプレイは「重ねたときの有利」の欄を持たない(提案の行にしか無い)。
 */
export function buildSetupCopyText({
  setup,
  parentCombo,
  characterName,
  options,
  t,
}: {
  setup: { defaultRecipe?: string | null; description?: string | null };
  /** 親のコンボ(一覧のツリーでは開いた行、詳細ではそのコンボ)。無ければ親から引く行は出さない。 */
  parentCombo: RecipeCopyCombo | null | undefined;
  characterName: string;
  options: RecipeCopyOptions;
  t: Translate;
}): string | null {
  if (!isPresent(setup.defaultRecipe)) return null;
  return assemble([
    options.situation && parentCombo ? situationLine(parentCombo, characterName, t) : null,
    setup.defaultRecipe,
    options.numbers && parentCombo
      ? labeled(
          BASIC_INFO_DETAIL_LABEL_KEYS.knockdownAdvantage,
          formatKnockdownAdvantage(parentCombo.knockdownAdvantage),
          t,
        )
      : null,
    options.memo ? setup.description?.trim() ?? null : null,
  ]);
}
