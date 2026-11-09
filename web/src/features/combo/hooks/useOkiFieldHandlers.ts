import { useState } from "react";

import { okiOptionKey } from "@/constants/oki";

import type { BasicFieldsValue, SetBasicField } from "../basicFieldsValue";
import type { OkiOption } from "../types";

/**
 * 起き攻めの欄の手続き(チェックのトグル ・「調べた」の付け外し)と、
 * 「調べた」を外すときの確認ダイアログの開閉を持つフック。
 */
export function useOkiFieldHandlers(
  value: BasicFieldsValue,
  onChange: (next: BasicFieldsValue) => void,
  set: SetBasicField,
) {
  // ★M27-02b: 「調べた」を外すときの確認ダイアログの開閉。
  const [okiVerifiedConfirmOpen, setOkiVerifiedConfirmOpen] = useState(false);

  // ★★M27-02b: 「調べた」を **外す** 操作にだけガードを掛ける。
  //
  // ★★開発者の逐語＝「一度検証済みにして、かつ、起き攻め状況でチェックを付けたものが
  //   ある時に、検証済み解除するのは操作ミスと思われるため、間違って押してしまわない
  //   ような仕組みにしてほしい」(2026-09-03)。
  // ★★トグルの無効化は採らない——**外すにはチェックを全部外す必要があるが、
  //   チェックに触れると「調べた」が自動で就く**ため循環する。
  //   ⇒ 本プロジェクトの先例(DeleteComboConfirm 等)に合わせて確認ダイアログで止める。
  // ★付ける操作と、チェックが 0 件のときの解除はダイアログを出さない(ミスではない)。
  const requestOkiVerifiedChange = (next: boolean) => {
    if (!next && value.okiOptions.length > 0) {
      setOkiVerifiedConfirmOpen(true);
      return;
    }
    set("okiVerified", next);
  };

  // 起き攻めオプションのトグル(M16-03): sparse セットへの追加/削除。
  //
  // ★★M27-02b(P4M-011): **チェックに触れたら「調べた」が自動で就く**
  //   (開発者確定 2026-09-03)。付ける／外すのどちらでも就く——どちらの操作も
  //   「起き攻めを見た」ことの証拠だからである。
  //   ★自動で外すことはしない。外すのは利用者の明示操作だけ(起き攻めの節の見出しの「調べた」トグル)。
  //
  // ★★M31-01(SD-006): **ノーゲージ版を付けたら、同じ対のドライブラッシュ版にも付く**
  //   (開発者の逐語＝「起き攻めについて、ドライブラッシュなしの方にチェックをつけたら、
  //   ドライブラッシュ版に自動でチェックがついて欲しい」＝`Memo_Someday.txt:366`)。
  //
  //   ★★連動は **片方向・付けるときだけ** である。
  //     - 逆向き(DR 版 → ノーゲージ版)は付けない。⇒ 開発者は片方向しか求めていない。
  //     - 外す操作では連動しない。⇒ 自動で付いたものを外す手段が無くなるため。
  //   ★自動で付いたチェックは、通常のトグルでそのまま外せる(下の rest フィルタが
  //     対象の 1 件だけを落とすため、対の相手は残る)。
  //
  //   ★★VAL-C11 とは向きが逆である。あちらは「DR 版だけある」を事後に咎める WARNING、
  //     こちらは入力の補助である。⇒ 本連動を入れると VAL-C11 の母集団が減る。
  //     母集団の変化は完了報告に実測で載せてある(指示書 §4.2)。**警告の重大度・文言は
  //     1 文字も変えていない。**
  const toggleOki = (spec: OkiOption, on: boolean) => {
    const key = okiOptionKey(spec);
    const rest = value.okiOptions.filter((o) => okiOptionKey(o) !== key);
    let nextOptions: OkiOption[];
    if (!on) {
      nextOptions = rest;
    } else if (spec.usesDr) {
      nextOptions = [...rest, spec];
    } else {
      // ノーゲージ版を付けた ⇒ 同じ (attackType, techType) の DR 版も付ける。
      const paired: OkiOption = { ...spec, usesDr: true };
      const pairedKey = okiOptionKey(paired);
      const already = rest.some((o) => okiOptionKey(o) === pairedKey);
      nextOptions = already ? [...rest, spec] : [...rest, spec, paired];
    }
    onChange({
      ...value,
      okiOptions: nextOptions,
      okiVerified: true,
    });
  };

  return {
    okiVerifiedConfirmOpen,
    setOkiVerifiedConfirmOpen,
    requestOkiVerifiedChange,
    toggleOki,
  };
}

/** `useOkiFieldHandlers` が返すもの。 */
export type OkiFieldHandlers = ReturnType<typeof useOkiFieldHandlers>;
