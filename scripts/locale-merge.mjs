#!/usr/bin/env node
// locale-merge.mjs — 中国語（簡体 ・繁体）・韓国語のロケールへ訳文を入れる道具（M51-03）。
//
// ★ロケールの JSON を直接編集しないための道具である（教訓 E-850）。書く前にすべてを確かめ、
//   1 つでも当たったら何も書かない。
//
// 使い方:
//   node scripts/locale-merge.mjs <lang> <fragment.json>... [--replace] [--partial] [--dry-run]
//
//   <lang>        zh-Hans ／ zh-Hant ／ ko のどれか（★ja ・en は受け付けない＝既存の訳文を守る）
//   <fragment>    平らな {"ns.key": "訳文"} の JSON（複数可）
//   --replace     既に在るキーの上書きを許す（訳文の差し替え）。無ければ既存のキーへの書き込みは拒否
//   --partial     書いた後のキーの集合が ja と一致しなくてもよい（途中の投入）。既定は一致を要求
//   --dry-run     確かめるだけで書かない
//
// 確かめること（書く前に）:
//   1. 断片のキーが ja の葉に在る ／ 断片どうしで重ならない ／ 既存のキーを上書きしない（--replace を除く）
//   2. 値が空でない文字列
//   3. 差し込みの名前 {{x}} の集合が基準（en。en が空なら ja）と同じ
//   4. Trans の部品 <x> ・</x> ・<x/> の集合が基準と同じ
//   5. かな（ひらがな ・カタカナ U+3040–30FF ・カタカナの拡張 U+31F0–31FF ・半角カタカナ U+FF66–FF9F）が無い
//   6. 書いた後のキーの集合が ja と同じ（--partial を除く）／ 対象のファイルに ja に無いキーが無い
// 書くときは ja のキーの順で入れ子へ戻し、2 空白の字下げ ＋ 末尾の改行で書く。

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const TARGET_LANGUAGES = ["zh-Hans", "zh-Hant", "ko"];
const KANA = /[぀-ヿㇰ-ㇿｦ-ﾟ]/;
const PLACEHOLDER = /\{\{\s*([\w.]+)\s*\}\}/g;
const TAG = /<\/?([A-Za-z][\w-]*)\s*\/?>/g;

const here = path.dirname(fileURLToPath(import.meta.url));
const localeDir = path.resolve(here, "../web/src/locales");

function flatten(obj, prefix = "", out = {}) {
  for (const [k, v] of Object.entries(obj)) {
    const key = prefix ? `${prefix}.${k}` : k;
    if (v !== null && typeof v === "object") flatten(v, key, out);
    else out[key] = v;
  }
  return out;
}

function nest(flat, order) {
  const root = {};
  for (const key of order) {
    if (!(key in flat)) continue;
    const parts = key.split(".");
    let node = root;
    for (const p of parts.slice(0, -1)) node = node[p] ??= {};
    node[parts.at(-1)] = flat[key];
  }
  return root;
}

function nameSet(value, re) {
  return [...new Set([...String(value).matchAll(re)].map((m) => m[1]))].sort().join(",");
}

function readJson(p) {
  return JSON.parse(fs.readFileSync(p, "utf8"));
}

function main(argv) {
  const flags = new Set(argv.filter((a) => a.startsWith("--")));
  const args = argv.filter((a) => !a.startsWith("--"));
  const [lang, ...fragments] = args;
  for (const f of flags) {
    if (!["--replace", "--partial", "--dry-run"].includes(f)) {
      console.error(`未知のフラグ: ${f}`);
      return 2;
    }
  }
  if (!TARGET_LANGUAGES.includes(lang) || fragments.length === 0) {
    console.error(`使い方: node scripts/locale-merge.mjs <${TARGET_LANGUAGES.join("|")}> <fragment.json>... [--replace] [--partial] [--dry-run]`);
    return 2;
  }

  const ja = flatten(readJson(path.join(localeDir, "ja.json")));
  const en = flatten(readJson(path.join(localeDir, "en.json")));
  const jaOrder = Object.keys(ja);
  const targetPath = path.join(localeDir, `${lang}.json`);
  const base = fs.existsSync(targetPath) ? flatten(readJson(targetPath)) : {};

  const errors = [];
  const incoming = {};
  for (const frag of fragments) {
    const data = readJson(frag);
    for (const [key, value] of Object.entries(data)) {
      if (!(key in ja)) errors.push(`ja に無いキー: ${key}（${frag}）`);
      else if (key in incoming) errors.push(`断片どうしで重なるキー: ${key}（${frag}）`);
      else if (key in base && !flags.has("--replace")) errors.push(`既に在るキー（--replace なしでは上書きしない）: ${key}`);
      incoming[key] = value;
    }
  }

  for (const [key, value] of Object.entries(incoming)) {
    if (!(key in ja)) continue;
    if (typeof value !== "string" || value === "") {
      errors.push(`空 ・文字列でない値: ${key}`);
      continue;
    }
    const ref = en[key] !== "" ? en[key] : ja[key];
    if (nameSet(value, PLACEHOLDER) !== nameSet(ref, PLACEHOLDER)) {
      errors.push(`差し込みの名前が基準と違う: ${key}（基準 [${nameSet(ref, PLACEHOLDER)}] ／ 訳 [${nameSet(value, PLACEHOLDER)}]）`);
    }
    if (nameSet(value, TAG) !== nameSet(ref, TAG)) {
      errors.push(`Trans の部品が基準と違う: ${key}（基準 [${nameSet(ref, TAG)}] ／ 訳 [${nameSet(value, TAG)}]）`);
    }
    if (KANA.test(value)) errors.push(`かなが混ざっている: ${key} = ${JSON.stringify(value)}`);
  }

  // ★レビュー 低-4: 対象のファイルに在って ja に無いキーは、黙って捨てずに拒否する（書くときは ja の順に戻すため、
  //   残すと消える）。ja からキーを消したときは、対象のファイルからも消してから回すこと。
  for (const key of Object.keys(base)) {
    if (!(key in ja)) errors.push(`${lang}.json に在って ja に無いキー（ja の順で書き戻すと消えるため止める）: ${key}`);
  }

  const merged = { ...base, ...incoming };
  if (!flags.has("--partial")) {
    const missing = jaOrder.filter((k) => !(k in merged));
    if (missing.length > 0) {
      errors.push(`ja に在って ${lang} に無いキー ${missing.length} 件（先頭: ${missing.slice(0, 5).join(", ")}）`);
    }
  }

  if (errors.length > 0) {
    console.error(`拒否（何も書いていない）: ${errors.length} 件`);
    for (const e of errors) console.error(`  - ${e}`);
    return 1;
  }

  const total = Object.keys(merged).length;
  if (flags.has("--dry-run")) {
    console.log(`確認のみ: ${lang} へ ${Object.keys(incoming).length} 件（書いた後の合計 ${total} ／ ja ${jaOrder.length}）`);
    return 0;
  }
  fs.writeFileSync(targetPath, `${JSON.stringify(nest(merged, jaOrder), null, 2)}\n`, "utf8");
  console.log(`書いた: ${path.relative(process.cwd(), targetPath)} へ ${Object.keys(incoming).length} 件（合計 ${total} ／ ja ${jaOrder.length}）`);
  return 0;
}

process.exit(main(process.argv.slice(2)));
