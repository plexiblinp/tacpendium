// テスト専用: ja.json のキーを日本語固定で引く(M51-02c で lib/ja-label.ts から移した)。
//
// ★本番コードからは import しないこと。本番は画面の言語の `t` を渡す(lib/translate.ts の Translate)。
//   旧 lib/ja-label.ts は「i18n を通らない画面へ日本語を配る」ためにあったが、M51-02a〜02c で全画面が
//   i18n を通るようになり、本番の読み手が 0 になった。
// ★テストが i18next を初期化せずに日本語の文言を確かめるために残す(i18next と同じ {{name}} の補間)。
import ja from "@/locales/ja.json";

import type { Translate } from "@/lib/translate";

/**
 * ja.json のドット区切りキーを引く。未定義ならキーをそのまま返す
 * (i18next の既定と同じ挙動。隠さない＝それ自体が手がかりになる)。
 */
export const jaLabel: Translate = (key, vars) => {
  let cur: unknown = ja;
  for (const part of key.split(".")) {
    if (typeof cur !== "object" || cur === null) return key;
    cur = (cur as Record<string, unknown>)[part];
  }
  if (typeof cur !== "string") return key;
  if (!vars) return cur;
  // i18next と同じ {{name}} 形式の補間。未指定の変数はそのまま残す(欠落を隠さない)。
  return cur.replace(/\{\{(\w+)\}\}/g, (whole, name: string) =>
    name in vars ? String(vars[name]) : whole,
  );
};
