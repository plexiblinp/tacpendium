import { readFileSync } from "node:fs";

import { expect, test, type Page } from "@playwright/test";

// 英語の画面に「データの名前のほかに日本語が残らない」ことを見る下ごしらえ(M51-02b §4.6)。
//
// ★拾い方: テキストノード ・aria-label ・placeholder ・title。データの名前は API から集めてテキストから取り除く。
// ★★M51-02c: 英語の見張りの拾い方は本ファイル 1 本へ寄せた(`m51-02a-editors-en.spec.ts` も本ファイルを使う＝
//   followup `e2e-no-japanese-support-unify`)。**共通ヘッダの除外を外した**(ヘッダの語は M51-02c で訳のキーへ移した)。
// ★M51-02b で足したもの:
//   - **`[data-i18n-data]` の要素の中は見ない**(他から引っ越しの「取り込める例」＝日本語のプロンプトの出力の
//     見本。開発者の決定＝§9.4-1 (b) ／ 確定反撃の画面のレシピの文字列＝サーバが組むデータ)。★除いた要素の数を毎回出力に残す(見張りを空にしていない証跡)。
//   - 呼び出し側が足すデータ(貼り付けた日本語の入力 ・CSV の値など)を `extra` で受ける。
//   - textarea の中身(利用者が貼り付けた入力)は見ない。
// ★M51-02c で足したもの:
//   - **`data-i18n-data-attrs="title"` の要素は、名前のある属性を見ない**(RecipeText の title＝サーバのレシピ文字列)。
//     ★除いた属性の数も毎回出力に残す。
//   - 組み込みプリセットの DB の名前は除かない(英語では英語名が出るべきもの＝D-1240)。
//   - `apiData` で、画面が API から受けたデータ(コンボのメモ ・セットプレイの名前 ・レシピの文字列 等)を集める。
// ★`import ja from …` は使えない(Playwright は Vite を通らない)。⇒ readFileSync で読む。

export const JA = /[぀-ゟ゠-ヿ一-鿿々〆〤！-～　-〿・]/;

/**
 * KANA はかな(ひらがな ・カタカナ。長音符「ー」・中黒「・」を含む U+3040–30FF ／ カタカナの拡張 U+31F0–31FF ／
 *   半角カタカナ U+FF66–FF9F＝M51-03 レビュー 低-1)。
 * ★M51-03: 中国語 ・韓国語の画面の見張りに使う(中国語は漢字が日本語と重なるため、漢字では見ない＝指示書 §4.4)。
 */
export const KANA = /[぀-ヿㇰ-ㇿｦ-ﾟ]/;

function leafValues(v: unknown, out: Set<string>) {
  if (typeof v === "string") out.add(v.trim());
  else if (v && typeof v === "object") for (const x of Object.values(v)) leafValues(x, out);
}

/** ja.json の値(UI の語)。データの名前と同じ語は除く対象から外す(E-852)。 */
export const UI_WORDS = new Set<string>();
leafValues(JSON.parse(readFileSync(new URL("../../src/locales/ja.json", import.meta.url), "utf-8")), UI_WORDS);

/** en.json(画面の英語の文言を spec から引くため)。 */
export const EN = JSON.parse(readFileSync(new URL("../../src/locales/en.json", import.meta.url), "utf-8")) as Record<
  string,
  unknown
>;

/** enText は en.json のドット区切りのキーの値を返す(無ければ失敗させる)。 */
export function enText(key: string): string {
  let v: unknown = EN;
  for (const k of key.split(".")) v = (v as Record<string, unknown> | undefined)?.[k];
  if (typeof v !== "string") throw new Error(`en.json にキーが無い: ${key}`);
  return v;
}

const SHORT_DATA_MAX = 2;

function collectStrings(value: unknown, out: Set<string>) {
  if (typeof value === "string") {
    if (JA.test(value)) out.add(value.trim());
  } else if (Array.isArray(value)) {
    for (const v of value) collectStrings(v, out);
  } else if (value && typeof value === "object") {
    for (const v of Object.values(value)) collectStrings(v, out);
  }
}

export async function initializeConfig(page: Page) {
  const res = await page.request.put("/api/config", { data: {} });
  expect(res.ok(), `config 初期化失敗: ${res.status()} ${await res.text()}`).toBeTruthy();
}

/**
 * dataNames は画面に出うるデータの名前(日本語を含むもの)を API から集める。
 * 技の表記(全プリセットのエイリアス)・技の nameJa ・notes ・プリセット名 ・タグ名(UI の語と同じものは除く)。
 * ★コンボのレシピの文字列(サーバが組む表記。非技ステップの語「生ラッシュ」等を含む)は、確定反撃の画面では
 *   `data-i18n-data="recipe"` の要素に入れてあり、要素ごと除く(文字列で除くと UI の語と同じレシピ＝
 *   1 ステップの「生ラッシュ」等を除けない／ステップ単位で除くと UI の語を飲む＝E-852)。
 * ★キャラ名は集めない(en では英語の名前が出るべきもの)。
 */
export async function dataNames(page: Page, characterIds: number[], extra: string[] = []): Promise<string[]> {
  const out = new Set<string>();
  const presets = (await (await page.request.get("/api/presets")).json()) as
    | Array<{ id: number; name: string; isBuiltin?: boolean }>
    | { items: Array<{ id: number; name: string; isBuiltin?: boolean }> };
  const list = Array.isArray(presets) ? presets : presets.items;
  for (const p of list) {
    // ★M51-02c: 組み込みは英語名で出る(presetDisplayName)。⇒ DB の日本語名は除かない(戻ったら赤にする)。
    if (!p.isBuiltin) out.add(p.name);
    for (const characterId of characterIds) {
      const aliases = await page.request.get(`/api/presets/${p.id}/aliases?character_id=${characterId}`);
      if (aliases.ok()) {
        for (const a of (await aliases.json()) as Array<{ aliasText?: string }>) {
          if (a.aliasText) out.add(a.aliasText);
        }
      }
    }
  }
  for (const characterId of characterIds) {
    const moves = await page.request.get(`/api/moves?character_id=${characterId}`);
    if (moves.ok()) {
      for (const m of ((await moves.json()).items ?? []) as Array<{ nameJa?: string; notes?: string }>) {
        if (m.nameJa) out.add(m.nameJa);
        collectStrings(m.notes, out);
      }
    }
  }
  // ★コンボのレシピの文字列(サーバが技の表記から組む)。確定反撃の 2 画面は素の文字列で出す
  //   (RecipeText を通らない)。サーバが組む非技ステップの語(「生ラッシュ」等)も含む＝M51-02b の範囲外
  //   (指示書 §1.3。サーバの文面 ・修飾の語は後続のサブ)。★全数の E2E では他の spec が作ったコンボも出る。
  const tagNames = new Set<string>();
  const tags = await page.request.get("/api/tags");
  if (tags.ok()) collectStrings(await tags.json(), tagNames);
  let droppedTags = 0;
  for (const name of tagNames) {
    if (UI_WORDS.has(name)) droppedTags += 1;
    else out.add(name);
  }
  let droppedExtra = 0;
  for (const e of extra) {
    const t = e.trim();
    if (!t || !JA.test(t)) continue;
    if (UI_WORDS.has(t)) droppedExtra += 1;
    else out.add(t);
  }
  const kept = [...out].filter((s) => s.length > 0);
  // ★E-852(レビュー 中-1): 残した除く集合のうち UI の語(ja.json の値)と同じものを**全種類**で数えて出す。
  //   技名 ・技の表記 ・notes ・プリセット名は UI の語と重なっても除く(02a と同じ判断＝技の表記はデータとして
  //   画面に出る。例「ドライブインパクト」は技名であり moveCategory.drive_impact の語でもある)。
  //   ⇒ 重なった語が UI の語として日本語に戻っても、この spec では赤にならない。★その語の一覧を毎回残す。
  const overlap = kept.filter((s) => UI_WORDS.has(s));
  console.log(`[no-japanese] 除く集合のうち UI の語と同じもの ${overlap.length} 件: ${overlap.join(" / ")}`);
  console.log(
    `[no-japanese] データの名前 ${kept.length} 件(UI の語と同じで除外の対象から外した＝タグ名 ${droppedTags} 件 ・入力 ${droppedExtra} 件)`,
  );
  return kept.sort((a, b) => b.length - a.length);
}

/**
 * apiData は画面が API から受けたデータ(利用者の入力 ・サーバが組む文字列)のうち、日本語を含む文字列を集める
 * (M51-02c。一覧 ・詳細 ・比較 ・ゴミ箱は、他の spec が作ったコンボのメモ ・セットプレイの名前も出る)。
 * ★UI の語(ja.json の値)と同じ文字列は除く対象に入れない(E-852)。入れなかった数を出力に残す。
 */
export async function apiData(page: Page, urls: string[]): Promise<string[]> {
  const found = new Set<string>();
  for (const url of urls) {
    const res = await page.request.get(url);
    expect(res.ok(), `${url}: ${res.status()}`).toBeTruthy();
    collectStrings(await res.json(), found);
  }
  const kept = [...found].filter((s) => s.length > 0 && !UI_WORDS.has(s));
  console.log(`[no-japanese] API のデータ ${kept.length} 件(UI の語と同じで外した ${found.size - kept.length} 件): ${urls.join(" ")}`);
  return kept;
}

interface Leftover {
  where: string;
  text: string;
}

async function leftovers(
  page: Page,
  data: string[],
  pattern: RegExp = JA,
): Promise<{ left: Leftover[]; excluded: number; dataElements: number; dataAttrs: number }> {
  return page.evaluate(
    ({ data, jaSource, shortMax }) => {
      const ja = new RegExp(jaSource);
      const left: { where: string; text: string }[] = [];
      let excluded = 0;
      let dataAttrs = 0;
      const strip = (s: string) => {
        let r = s;
        const t = r.trim();
        if (data.some((d) => d.length <= shortMax && d === t)) return "";
        for (const d of data) if (d.length > shortMax && r.includes(d)) r = r.split(d).join(" ");
        return r;
      };
      const check = (where: string, raw: string | null) => {
        if (!raw || !ja.test(raw)) return;
        if (ja.test(strip(raw))) left.push({ where, text: raw.trim().slice(0, 120) });
        else excluded += 1;
      };
      // ★textarea の中身は利用者が貼り付けた入力(データ)である。⇒ 中身は見ない(placeholder ・aria-label は見る)。
      // ★M51-02c: 共通ヘッダの除外を外した(旧＝`<nav>` を持つ `<header>` を除いていた)。
      const skip = (el: Element | null) => !!el && !!el.closest("[data-i18n-data]");
      const isInput = (el: Element) => el.tagName === "TEXTAREA";
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      for (let n = walker.nextNode(); n; n = walker.nextNode()) {
        const p = n.parentElement;
        if (!p || skip(p) || isInput(p) || p.closest("script,style,noscript")) continue;
        check(`text<${p.tagName.toLowerCase()}>`, n.textContent);
      }
      for (const el of document.body.querySelectorAll("[aria-label],[placeholder],[title]")) {
        if (skip(el)) continue;
        const dataAttrNames = (el.getAttribute("data-i18n-data-attrs") ?? "").split(/\s+/);
        for (const attr of ["aria-label", "placeholder", "title"]) {
          if (dataAttrNames.includes(attr) && el.getAttribute(attr)) {
            dataAttrs += 1;
            continue;
          }
          check(`@${attr}`, el.getAttribute(attr));
        }
      }
      const dataElements = document.body.querySelectorAll("[data-i18n-data]").length;
      return { left, excluded, dataElements, dataAttrs };
    },
    { data, jaSource: pattern.source, shortMax: SHORT_DATA_MAX },
  );
}

export async function expectNoJapanese(page: Page, data: string[], label: string) {
  const { left, excluded, dataElements, dataAttrs } = await leftovers(page, data);
  const msg = `${label}: データの名前として除いた項目 ${excluded} 件 ・[data-i18n-data] の要素 ${dataElements} 個 ・データの属性 ${dataAttrs} 個 ・残り ${left.length} 件`;
  test.info().annotations.push({ type: "excluded-data", description: msg });
  console.log(`[no-japanese] ${msg}`);
  expect(left, `${label}: 英語の画面に残った日本語`).toEqual([]);
}

/**
 * expectNoKana は中国語 ・韓国語の画面に「データの名前のほかにかなが残らない」ことを見る(M51-03・指示書 §4.4)。
 * ★拾い方 ・データの除き方は expectNoJapanese と同じ(テキストノード ・aria-label ・placeholder ・title ／
 *   `[data-i18n-data]` の要素 ・`data-i18n-data-attrs` の属性 ・dataNames ／ apiData のデータの名前を除く)。違うのは文字の範囲だけ。
 */
export async function expectNoKana(page: Page, data: string[], label: string) {
  const { left, excluded, dataElements, dataAttrs } = await leftovers(page, data, KANA);
  const msg = `${label}: データの名前として除いた項目 ${excluded} 件 ・[data-i18n-data] の要素 ${dataElements} 個 ・データの属性 ${dataAttrs} 個 ・残り ${left.length} 件`;
  test.info().annotations.push({ type: "excluded-data", description: msg });
  console.log(`[no-kana] ${msg}`);
  expect(left, `${label}: 中国語 ・韓国語の画面に残ったかな`).toEqual([]);
}

/** localeText は web/src/locales/<lang>.json のドット区切りのキーの値を返す(無ければ失敗させる。M51-03)。 */
export function localeText(lang: string, key: string): string {
  let v: unknown = JSON.parse(readFileSync(new URL(`../../src/locales/${lang}.json`, import.meta.url), "utf-8"));
  for (const k of key.split(".")) v = (v as Record<string, unknown> | undefined)?.[k];
  if (typeof v !== "string") throw new Error(`${lang}.json にキーが無い: ${key}`);
  return v;
}
