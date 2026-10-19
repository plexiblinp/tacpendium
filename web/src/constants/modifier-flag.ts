// modifiers.flags の選択肢(SUPP-001 §3.3.1 / DES-004 §2.3、固定選択式・自由入力不可)。
// M15-03: OD 組(od_lm/od_mh/od_lh)・一段目キャンセル(first_hit_cancel)・
// 垂直/前ジャンプ中(neutral_jump/forward_jump)を追加(非スキーマ・既存 flag と衝突なし)。
// OD 組は必殺技 OD 4 種フラット(inputResolution.OD_VARIANT_FLAG)から自動付与される。
//
// ★★★【M37-06】数が 2 つある。混ぜないこと(開発者が全件決めた表＝`D-873`):
//
//   選択肢 = 14 値 … MODIFIER_FLAGS_COMMON(11) + MODIFIER_OD_VARIANT_FLAGS(3)
//   引き当て = 17 件 … 上記 ＋ MODIFIER_FLAGS_RETIRED(3)
//
// ★★★選択肢から外した 3 値の**表示語は消さない**。既存行が持っており、消すと
//   ModifiersSummary のフォールバック(`?? f`)で内部コードが画面へ出る。
//   ⇒ M37-02(B04)が消した「内部識別子むき出し」が戻る(指示書 §4.1 の「最大の危険」)。
//
// ★表示語の正本は 3 か所に在る(CHANGE-199 / DES-004 §2.3):
//   ① Go の flagText(internal/service/notation/resolver.go)
//   ② 本ファイル(web/src/constants/modifier-flag.ts)
//   ③ DES-004 §2.3
//
// ★★★① ⇄ ② の一致は features/combo/modifier-flag-labels.sync.test.ts が機械検査する
//   (両向き＝コードの集合と表示語。M37-06)。
//   ★★ただし ③(DES-004 §2.3)は検査の外である。⇒ ③ だけは片側だけ直しても
//     表示は壊れないが**設計書が嘘になる**状態が、人が読む以外の経路で見つからない。
//   ★M45-04 で本定義を features/combo/labels.ts から本ファイル(web/src/constants/)へ移した
//     (followup `modifier-flag-labels-triplicated-without-check` の「定数の移設」)。
//     labels.ts は既存の import 先を壊さないため再 export だけを持つ。
//   ★check-enum-sync.sh は flags を見ない —— 同検査は internal/model の列挙定数を起点にするが、
//     flag は Go 側で model の定数ではなく notation の flagText(非公開の map)に在るため。
//     ⇒ Go との突き合わせは上記の同期テストが担う。
export interface ModifierFlagOption {
  value: string;
  label: string;
}

// ★★M30-02(SD-020): 常時出す群と OD 強度組合せ群を分けた。
//   OD 組は (a) 既定非表示・展開で出す (b) そのステップが必殺技の OD のときだけ選択可、
//   の 2 つを同時に満たす必要があり、常時出す群とは扱いが違う。
//   ⇒ 「どちらの群か」をデータで持たせないと、描画箇所ごとに条件が散る
//     (着手時点の描画箇所は RecipeBuilder と ModifiersEditor の 2 か所である)。
// ★★M37-06(D-873): 7 → 11 値。削除 3 ／ 追加 7 ／ 表示語の変更 1(low_jump)。
//   ★分類は DES-004 §2.3 に合わせてある(並び順＝分類順)。追加 7 値で「当て方・位置系」が
//     1 分類増えた。★分類の見出しは画面へ出さない —— 出すと縦が伸び、M37-02 の成果を食う。
export const MODIFIER_FLAGS_COMMON: ReadonlyArray<ModifierFlagOption> = [
  // タイミング系
  { value: "delay", label: "ディレイ" },
  // ★link は*難易度*の注記である(「特定のタイミングでぴったり押す」)。接続がキャンセルで
  //   ないことは no_cancel が表す。⇒ 別の要素であり、統合も排他化もしない(D-873)。
  { value: "link", label: "目押し" },
  // キャンセル系
  // ★キャンセルの既定は「キャンセルである」。⇒ 何も付いていないステップはキャンセルで
  //   繋いだと読む。「キャンセルした」を表す flag は作らない(M37-06 §0.4)。
  { value: "first_hit_cancel", label: "一段目キャンセル" },
  { value: "no_cancel", label: "ノーキャン" },
  { value: "late_cancel", label: "遅らせキャンセル" },
  // 空中・浮かせ系
  // ★M37-06: 表示語を「低ジャンプ」→「低空」へ(一般語から遠かった)。★コードは不変。
  { value: "low_jump", label: "低空" },
  // ★juggle_ の接頭辞は「相手の高度に対する当て方」を示す。high_hit / low_hit にしないのは
  //   *上段 / 下段*(ガード方向)と読まれるためである(開発者承認 2026-09-14)。
  { value: "juggle_high", label: "高め当て" },
  { value: "juggle_low", label: "低め当て" },
  // 当て方・位置系
  { value: "whiff", label: "空振り" },
  // ★meaty は**中途の技**向けである。始動技の持続当ては combos の列であり別サブ(M37-07)。
  { value: "meaty", label: "持続当て" },
  { value: "cross_under", label: "裏回り" },
];

/**
 * 選択肢から外したが、**表示語は残す** flag(M37-06 §2.3)。
 *
 * ★★★消さないこと。既存行がこの値を持っており、表示語が無いと ModifiersSummary の
 *   フォールバック(`?? f`)で `just` のような内部コードが画面へ出る。
 *   ⇒ M37-02(B04)が消した状態が戻る(指示書 §4.1)。
 * ★データ移行はしない。既存行の modifiers は 1 行も書き換えない ——
 *   modifiers は**重複判定キーの一部**であり(SUPP-001)、書き換えると recipe_hash が
 *   変わって重複判定と recipe_cache が同時に狂う(指示書 §4.6)。
 * ★外した理由は「使われていないから」ではない(D-857＝利用者はまだいない)。
 *   move 側と**重複している**からである:
 *     just         … 技のジャスト版は move の `perfect` 変種に在る
 *     neutral_jump … ジャンプ方向は move(jump_neutral / jump_forward / jump_back)で表す
 *     forward_jump … 同上
 */
export const MODIFIER_FLAGS_RETIRED: ReadonlyArray<ModifierFlagOption> = [
  { value: "just", label: "ジャスト" },
  { value: "neutral_jump", label: "垂直ジャンプ中" },
  { value: "forward_jump", label: "前ジャンプ中" },
];

// OD 強度組合せ(SD-020)。値は inputResolution.OD_VARIANT_FLAG と対応する。
// ★値の集合は変えない(M30-02 指示書 §4-4)。変えたのは「いつ出すか」だけである。
export const MODIFIER_OD_VARIANT_FLAGS: ReadonlyArray<ModifierFlagOption> = [
  { value: "od_lm", label: "OD(弱中)" },
  { value: "od_mh", label: "OD(中強)" },
  { value: "od_lh", label: "OD(弱強)" },
];

// ★表示名の引き当て用(ModifiersSummary / RecipeText)。**選択肢の描画には使わない**——
//   描画側は上の 2 群を別々に扱う必要がある(既定非表示と活性条件が違うため)。
// ★★★RETIRED を含めるのは引き当て側だけである。⇒ 選択肢は 14、引き当ては 17。
//   混ぜると「選択肢に外したはずの値が戻る」か「既存行が内部コードで出る」の
//   どちらかが起きる(M37-06 §2.3)。
export const MODIFIER_FLAGS: ReadonlyArray<ModifierFlagOption> = [
  ...MODIFIER_FLAGS_COMMON,
  ...MODIFIER_OD_VARIANT_FLAGS,
  ...MODIFIER_FLAGS_RETIRED,
];
