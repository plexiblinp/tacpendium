import { describe, expect, it } from "vitest";

import ja from "@/locales/ja.json";
import en from "@/locales/en.json";
import { jaLabel } from "@/test/ja-label";
import {
  HIT_TYPE_LABEL_KEYS,
  HIT_TYPE_SHORT_LABEL_KEYS,
  DRIVE_DAMAGE_DIRECTION_VALUES,
  DRIVE_DAMAGE_DIRECTION_LABEL_KEYS,
  HIT_TYPE_VALUES,
  OPPONENT_STANCE_LABEL_KEYS,
  OPPONENT_STANCE_VALUES,
  OPPONENT_SIZE_LABEL_KEYS,
  OPPONENT_SIZE_VALUES,
  STARTER_MEATY_LABEL_KEY,
  STARTER_MEATY_LABEL_KEYS,
  STARTER_MEATY_VALUES,
  POSITION_LABEL_KEYS,
  POSITION_VALUES,
  SORT_FIELD_LABEL_KEYS,
  SORT_FIELD_VALUES,
} from "./combo-list";
import {
  GAUGE_AT_START_LABEL_KEYS,
  GAUGE_CONSUMED_LABEL_KEYS,
  HIT_TYPE_OPTIONS,
  LEGACY_UNSPECIFIED_LABEL_KEY,
  OPPONENT_SIZE_OPTIONS,
  OPPONENT_STANCE_OPTIONS,
  POSITION_OPTIONS,
  UNSPECIFIED_LABEL_KEY,
} from "@/features/combo/labels";
import {
  OKI_ATTACK_TYPES,
  OKI_ATTACK_TYPE_LABEL_KEYS,
  OKI_NO_GAUGE_LABEL_KEY,
  OKI_TECH_TYPES,
  OKI_TECH_TYPE_LABEL_KEYS,
  OKI_USES_DR_LABEL_KEY,
  okiOptionLabel,
} from "./oki";

// ★★M24-07: 表示ラベルの正典が「文字列」から「値 → i18n キーの対応表」へ移った。
//
// ★この形の壊れ方は静かである —— 存在しない i18n キーを指しても i18n は
//   キー文字列をそのまま返すため、画面には `situation.position.mid_screen` と出る。
//   型検査も lint も緑のまま通る。⇒ ここで機械的に押さえる。

function resolve(dict: unknown, key: string): string | undefined {
  let cur: unknown = dict;
  for (const part of key.split(".")) {
    if (typeof cur !== "object" || cur === null) return undefined;
    cur = (cur as Record<string, unknown>)[part];
  }
  return typeof cur === "string" ? cur : undefined;
}

const KEY_MAPS: ReadonlyArray<{
  name: string;
  values: readonly string[];
  keys: Readonly<Record<string, string>>;
}> = [
  { name: "POSITION", values: POSITION_VALUES, keys: POSITION_LABEL_KEYS },
  { name: "HIT_TYPE", values: HIT_TYPE_VALUES, keys: HIT_TYPE_LABEL_KEYS },
  // ★M27-03(P4M-021): 短縮表記も同じ値域と 1 対 1 である。
  //   ★HIT_TYPE_VALUES へ値を足したら短縮も足すこと——足し忘れると、
  //     閉じたフィルタにキー文字列がそのまま出る。
  {
    name: "HIT_TYPE_SHORT",
    values: HIT_TYPE_VALUES,
    keys: HIT_TYPE_SHORT_LABEL_KEYS,
  },
  {
    name: "OPPONENT_STANCE",
    values: OPPONENT_STANCE_VALUES,
    keys: OPPONENT_STANCE_LABEL_KEYS,
  },
  // ★M27-01 で登録した。それまで相手サイズだけ *_VALUES が無く、本表から外れていた
  //   ——「値域 ↔ キーの 1 対 1」が機械検査されない唯一の軸だった。
  {
    name: "OPPONENT_SIZE",
    values: OPPONENT_SIZE_VALUES,
    keys: OPPONENT_SIZE_LABEL_KEYS,
  },
  // ★M27-03(SD-009): ドライブダメージの符号の語。キー名を間違えると jaLabel の
  //   フォールバックでキー文字列がそのまま画面へ出る(M24-07 レビュー 高-2 の型)。
  {
    name: "DRIVE_DAMAGE_DIRECTION",
    values: DRIVE_DAMAGE_DIRECTION_VALUES,
    keys: DRIVE_DAMAGE_DIRECTION_LABEL_KEYS,
  },
  // ★M37-07: 始動技の持続当て(2 値)。「不問」を作らないため値域は yes / no だけである。
  {
    name: "STARTER_MEATY",
    values: STARTER_MEATY_VALUES,
    keys: STARTER_MEATY_LABEL_KEYS,
  },
  { name: "OKI_ATTACK_TYPE", values: OKI_ATTACK_TYPES, keys: OKI_ATTACK_TYPE_LABEL_KEYS },
  { name: "OKI_TECH_TYPE", values: OKI_TECH_TYPES, keys: OKI_TECH_TYPE_LABEL_KEYS },
];

describe("表示ラベルの i18n キー対応表", () => {
  it.each(KEY_MAPS)("$name: 値域のすべてにキーが在る", ({ values, keys }) => {
    expect(values.filter((v) => !keys[v])).toEqual([]);
  });

  it.each(KEY_MAPS)("$name: 余分なキーが無い(値域と 1 対 1)", ({ values, keys }) => {
    expect(Object.keys(keys).filter((k) => !values.includes(k))).toEqual([]);
  });

  it("★★すべてのキーが ja / en の両方で引ける(キー文字列がそのまま画面へ出ない)", () => {
    const allKeys = [
      ...KEY_MAPS.flatMap(({ keys }) => Object.values(keys)),
      OKI_USES_DR_LABEL_KEY,
      OKI_NO_GAUGE_LABEL_KEY,
      // ★M37-07: 欄そのものの語(値ではない)。ja / en の両方で引けること。
      STARTER_MEATY_LABEL_KEY,
      ...SORT_FIELD_VALUES.flatMap((f) =>
        [
          SORT_FIELD_LABEL_KEYS[f].asc,
          SORT_FIELD_LABEL_KEYS[f].desc,
          SORT_FIELD_LABEL_KEYS[f].default,
        ].filter((k): k is string => Boolean(k)),
      ),
    ];
    expect(allKeys.length).toBeGreaterThan(20); // 陽性対照
    expect(allKeys.filter((k) => resolve(ja, k) === undefined)).toEqual([]);
    expect(allKeys.filter((k) => resolve(en, k) === undefined)).toEqual([]);
  });

  // ★M51-02c: 日本語の写し(*_LABELS)は撤去した(全画面 ・書き出しが i18n を通るようになり、本番の読み手が 0)。
  //   旧「*_LABELS は ja.json から導出されている」の検査は対象が無くなったので外した。

  // ★★M28-02a で POSITION_LABEL_JA(エディタ専用の日本語の写し)を網に入れた。
  //   ★M51-02a でエディタも i18n を通るようになり、写しそのものを消した。⇒ 選択肢は
  //     *_LABEL_KEYS のキーを直接持つ。ここでは「選択肢のキーが正典のキーと同じ」ことを見る
  //     (写しを作り直して語を 2 か所に書く形へ戻さないため)。
  it.each([
    ["POSITION", POSITION_OPTIONS, POSITION_LABEL_KEYS],
    ["HIT_TYPE", HIT_TYPE_OPTIONS, HIT_TYPE_LABEL_KEYS],
    ["OPPONENT_STANCE", OPPONENT_STANCE_OPTIONS, OPPONENT_STANCE_LABEL_KEYS],
    ["OPPONENT_SIZE", OPPONENT_SIZE_OPTIONS, OPPONENT_SIZE_LABEL_KEYS],
  ] as const)("★★%s: エディタの選択肢のキーは正典(*_LABEL_KEYS)のキーである", (_n, options, keys) => {
    expect(options.length).toBe(Object.keys(keys).length);
    for (const o of options) {
      expect(o.labelKey).toBe(keys[o.value]);
    }
  });

  it("★中立の語(不問 / (未指定))は ja で今の語、en で英語", () => {
    expect(resolve(ja, UNSPECIFIED_LABEL_KEY)).toBe("不問");
    expect(resolve(ja, LEGACY_UNSPECIFIED_LABEL_KEY)).toBe("(未指定)");
    expect(resolve(en, UNSPECIFIED_LABEL_KEY)).toBe("Any");
    expect(resolve(en, LEGACY_UNSPECIFIED_LABEL_KEY)).toBe("(not set)");
  });

  // ★★M28-02a: エディタの選択肢が表示順の正本(POSITION_VALUES)に従っていること。
  //   ★着手前は POSITION_OPTIONS が独立した写しであり、一覧フィルタと エディタ で
  //     並び順が別々に定義されていた。⇒ 片方だけ直すと静かにずれる。
  it("★★POSITION_OPTIONS の並びが POSITION_VALUES と一致する", () => {
    expect(POSITION_OPTIONS.map((o) => o.value)).toEqual([...POSITION_VALUES]);
    expect(POSITION_OPTIONS.map((o) => o.labelKey)).toEqual(
      POSITION_VALUES.map((v) => POSITION_LABEL_KEYS[v]),
    );
  });

  // ★★M37-03(レビュー 中-1): エディタの選択肢が値域の正本(HIT_TYPE_VALUES)に
  //   従っていること。POSITION_OPTIONS と同じ形の検査である。
  //   ★★並びが一致していることには意味がある —— エディタの数字キーは配列の順に
  //     割り当たる(optionButtons.ts の shortcutKeyForIndex)。⇒ 並びがずれると
  //     「一覧では 5 番目なのにエディタでは 7 番目」が起き、型検査もテストも通ったまま
  //     利用者の指が別の値を選ぶ。
  //   ★着手前は HIT_TYPE_OPTIONS の並びを見る検査が無く、labels.ts のコメントが
  //     「並びは HIT_TYPE_VALUES と同じにする」と散文で頼んでいるだけであった。
  it("★★HIT_TYPE_OPTIONS の並びが HIT_TYPE_VALUES と一致する", () => {
    expect(HIT_TYPE_OPTIONS.map((o) => o.value)).toEqual([...HIT_TYPE_VALUES]);
    expect(HIT_TYPE_OPTIONS.map((o) => o.labelKey)).toEqual(
      HIT_TYPE_VALUES.map((v) => HIT_TYPE_LABEL_KEYS[v]),
    );
  });

  // ★ja の解決関数(jaLabel)を渡すと日本語を組み立てる。★M51-02c で既定引数(日本語固定)は外した
  //   ——全画面 ・書き出しが i18n を通るようになり、既定に頼る呼び手が残らないため(省略は型で止まる)。
  it("★okiOptionLabel は ja の解決関数で日本語を組み立てる", () => {
    expect(
      okiOptionLabel({ attackType: "throw_meaty", techType: "neutral_tech", usesDr: true }, jaLabel),
    ).toBe("投げ重ね(その場受け身・ドライブラッシュ)");
    expect(
      okiOptionLabel({ attackType: "shimmy", techType: "back_tech", usesDr: false }, jaLabel),
    ).toBe("シミー(後ろ受け身・ノーゲージ)");
  });

  // ★解決関数を差し替えれば別言語になる(i18n を通る画面はこちらを使う)。
  it("★okiOptionLabel は解決関数を差し替えると従う", () => {
    const enT = (key: string) => resolve(en, key) ?? key;
    expect(
      okiOptionLabel({ attackType: "shimmy", techType: "back_tech", usesDr: false }, enT),
      // ★★M24-07 レビュー(中-1): 区切りも locale から引くようにしたため、
      //   en では和文中黒ではなくスラッシュになる。★これは「たまたま現状を写して
      //   いた」側の主張であり、直すべきものだった。
    ).toBe("Shimmy(Back tech / No gauge)");
  });
});

// ★★M27-01 / M29-01 で置いていた「エディタ直書きラベルと ja.json の一致」の describe は
//   M51-02a で役目を終えた —— 直書きの表(HIT_TYPE_LABEL_JA / OPPONENT_SIZE_LABEL_JA /
//   OPPONENT_STANCE_LABEL_JA)そのものを消し、エディタも ja.json のキーを引くようになった。
//   ⇒ 「同じ値の呼び名を持つマップが 2 本ある」状態は構造から無くなった。
//   ★代わりに上の「エディタの選択肢のキーは正典のキーである」が、選択肢が正典以外の
//     語を持ち込まないことを見る。

// ★★M29-01: ゲージ欄のラベル 4 通りを網に入れた。
//
// ★★着手前、`labels.ts` の GAUGE_AT_START_LABEL_JA / GAUGE_CONSUMED_LABEL_JA と
//   ja.json の comboDetail.metadata.* / compare.row.* は**同じ語を持っているのに、
//   両者を突き合わせる検査が 1 つも無かった**。⇒ 片側だけ直しても緑のまま、
//   画面によって呼び名が違う状態が残る(E-76・上の describe と同じ理由)。
//   M29-01 で「消費 SA」「SAゲージ」等の第 3・第 4 の語幹を正典へ寄せたので、
//   戻らないようにここで固定する。
describe("ゲージ欄のラベルと ja.json の一致(M29-01)", () => {
  it.each([
    ["start.drive", GAUGE_AT_START_LABEL_KEYS.drive, "comboDetail.metadata.driveGauge"],
    ["start.sa", GAUGE_AT_START_LABEL_KEYS.sa, "comboDetail.metadata.saGauge"],
    ["consumed.drive", GAUGE_CONSUMED_LABEL_KEYS.drive, "comboDetail.metadata.driveGaugeConsumed"],
    ["consumed.sa", GAUGE_CONSUMED_LABEL_KEYS.sa, "comboDetail.metadata.saGaugeConsumed"],
  ])("%s: labels.ts のキーが正典のキーである", (_name, key, canonical) => {
    // ★M51-02c: 日本語の写し(GAUGE_*_LABEL_JA)を撤去した。⇒ キーそのものが正典のキーであることを見る。
    expect(key).toBe(canonical);
    expect(jaLabel(key)).not.toBe(key);
  });

  // ★比較画面は別キーだが同じ語である(詳細と比較で呼び名が割れない)。
  it.each([
    ["driveGauge", "comboDetail.metadata.driveGauge", "compare.row.driveAvailableAtStart"],
    ["saGauge", "comboDetail.metadata.saGauge", "compare.row.saAvailableAtStart"],
    ["driveGaugeConsumed", "comboDetail.metadata.driveGaugeConsumed", "compare.row.driveGaugeConsumed"],
    ["saGaugeConsumed", "comboDetail.metadata.saGaugeConsumed", "compare.row.saGaugeConsumed"],
  ])("%s: 詳細と比較で同じ語である", (_name, detailKey, compareKey) => {
    expect(jaLabel(detailKey)).toBe(jaLabel(compareKey));
  });

  // ★★表記の割れ(半角スペースの有無)が戻らないようにする。
  //   M29-01 で詰め形「SAゲージ」へ寄せた。★retired-words.test.ts が
  //   「SA ゲージ」を禁則語として押さえているが、あちらは web/src だけを走査する。
  //   ⇒ 辞書そのものも見る(forbidden-words.test.ts と同じ考え方)。
  it("★★ja.json に「SA ゲージ」(半角スペース入り)が無い", () => {
    const flat = (obj: Record<string, unknown>, prefix = ""): Array<[string, string]> =>
      Object.entries(obj).flatMap(([k, v]) =>
        typeof v === "object" && v !== null
          ? flat(v as Record<string, unknown>, `${prefix}${k}.`)
          : [[`${prefix}${k}`, String(v)] as [string, string]],
      );
    const all = flat(ja as Record<string, unknown>);
    expect(all.length).toBeGreaterThan(500); // 陽性対照
    expect(all.filter(([, v]) => v.includes("SA ゲージ"))).toEqual([]);
    // ★陰性対照: 採った側の語は実在する(走査が空回りしていない)。
    expect(all.filter(([, v]) => v.includes("SAゲージ")).length).toBeGreaterThan(0);
  });
});
