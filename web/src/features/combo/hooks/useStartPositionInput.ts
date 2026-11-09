import { useState } from "react";

import { positionFromMass, representativeMassOf } from "@/constants/position";

import type { MassInputMode, PositionInputMode } from "../basicFieldsOptions";
import type { BasicFieldsValue } from "../basicFieldsValue";

/**
 * 始動位置 ・運び量の入力の手続きと、入力方式(画面のローカル状態)を持つフック。
 *
 * 値そのものは親が持つ。ここは次の値を組んで `onChange` へ渡すだけである。
 * 入力方式の state は呼び手の部品の寿命に従う(タブを切り替えても保たれる)。
 */
export function useStartPositionInput(
  value: BasicFieldsValue,
  onChange: (next: BasicFieldsValue) => void,
) {
  // ── ★★★M37-01: 始動位置の 3 方式の連動(D-730 / D-731・指示書 §2.2)────────────
  //
  // 3 方式＝区分ボタン群 / マス数 / パーセント。★どれを動かしても他の 2 つが追随する。
  // ★パーセント ⇄ マス数 は MassPercentInput の中で閉じている。ここは区分との連動だけ。
  //
  // ★★連動は「画面上の入力時」に起きる。⇒ 保存時の正規化ではない(指示書 §0.2 / §4.2)。
  //   ★buildCreatePayload / buildPatchPayload は state をそのまま送る。
  //     送信の直前に値を書き換えるコードは 1 行も無い。
  //   ★★導出の正本はサーバの normalizePositionAndMass である —— 区分とマス数が食い違って
  //     届いた場合はマス数が勝つ。⇒ UI は権威ではないので二重化にならない。
  //
  // ★★区分をまたぐマス変更で position が動くのは意図どおりである。
  //   position は重複判定キーであり、動けば hasKeyChanges が PUT へ振り分ける
  //   (DES-005 §5.7 (a))。⇒ 区分内のマス変更は PATCH に留まり、DB の position と
  //   食い違わない。★サーバの PATCH 経路は normalizePositionAndMass を呼ばないため、
  //     この振り分けが 食い違いを防ぐ唯一の仕掛けである。
  //
  // ★★★2026-09-13 追記(M37-05 / D-864)—— 上の「normalizePositionAndMass を呼ばない」は
  //   今も真だが、**サーバの PATCH 経路は「触らない」わけではなくなった。**
  //   ⇒ 同経路は fillStartPositionMassForPatch(同関数の*補完の半分*だけ)を適用し、
  //     **更新後のマス数が NULL になるとき、DB 上の区分の代表値で埋める。**
  //   ★★それでも position は 1 バイトも書かない(UpdateMetadataInput に Position 欄が無い)。
  //     ⇒ **区分をまたぐマス変更を PUT へ振り分ける必要は消えていない。**
  //       サーバが埋めるのは「空になったとき」だけであり、区分の導出は行わないためである。
  //   ★下の fillStartPositionMassOnBlur は、その補完を画面の側で先に見せるためのものである。

  /** 区分を選んだとき。★従来型＝区分を選ぶと代表値のマス数が入る(D-730)。 */
  const setPositionBand = (band: string) => {
    // ★「不問」を選んだらマス数も空にする(3 方式とも空にできる＝指示書 §2.2-5)。
    if (band === "") {
      onChange({ ...value, position: "", startPositionMass: "" });
      return;
    }
    // ★★既に入っているマス数がその区分の域内なら、代表値で潰さない。
    //   ⇒ OptionButtonGroup は同じ値を押し直しても onChange を発火する。
    //     潰すと「85 マスと入れた人が、点いている区分をもう一度押しただけで
    //     80 に戻される」——★編集モードではそのまま保存される。
    //   ★区分を*変えた*ときは従来どおり代表値が入る(D-730 の従来型)。
    const current = value.startPositionMass.trim();
    const keepsMass =
      current !== "" && positionFromMass(Number(current)) === band;
    onChange({
      ...value,
      position: band,
      startPositionMass: keepsMass
        ? value.startPositionMass
        : String(representativeMassOf(band) ?? ""),
    });
  };

  /** マス数を直接入れたとき。★区分は導出して追随させる(値域外・空なら現状維持)。 */
  const setStartPositionMass = (massText: string) =>
    onChange({
      ...value,
      startPositionMass: massText,
      position:
        massText.trim() === ""
          ? value.position
          : (positionFromMass(Number(massText)) ?? value.position),
    });

  /**
   * ★★★M37-05: マス数の欄から離れたとき、空なら区分の代表値で埋める(D-864)。
   *
   * ★★不変条件は 1 行である: `start_position_mass IS NULL` ⇔ `position = 不問`。
   *   ⇒ 区分が決まっているなら、マス数は必ず値を持つ。
   *
   * ★★★ここで埋める理由は「保存してから値が生えてくる見え方にしない」ことである
   *   (指示書 §0.6)。サーバ側(`fillStartPositionMassForPatch`)が後ろの守りとして
   *   同じ補完を行うため、埋めなくても保存結果は同じになる。★だが利用者には
   *   「消したのに生えてきた」と映る。⇒ 画面の側で先に見せる。
   *
   * ★★`onChange` ではなく blur で行う —— `onChange` は毎キーストロークで発火するため、
   *   80 を消して 12 と打ち直そうとした瞬間に 80 が戻り、打ち直せなくなる。
   *
   * ★不問(`""`)なら `representativeMassOf` が null を返し、空のままになる。
   *   ⇒ 代表値が定義されていないためであり、これが正しい状態である。
   * ★代表値の出所は `setPositionBand` と同じ `representativeMassOf` 1 本である
   *   (指示書 §4.5)。⇒ 3 本目の表を作らない。
   * ★★運び量には掛けない —— 運び量は区分を持たず代表値が存在しない
   *   (`D-731` 不変条件 2)。⇒ 描画の側(BasicInfoSection の運び量の欄)で `onBlur` を渡さないことが、その保証である。
   */
  const fillStartPositionMassOnBlur = () => {
    if (value.startPositionMass.trim() !== "") return;
    const representative = representativeMassOf(value.position);
    if (representative === null) return;
    onChange({ ...value, startPositionMass: String(representative) });
  };

  /**
   * 区分ボタン群に出す値。
   *
   * ★マス数が入っていればそれを区分へ写す。⇒ 詳細入力で入れた値が、通常入力へ
   *   切り替えたときに区分として見える(方式を変えても値は 1 本である＝`D-731`)。
   * ★★値域外のセンチネルは撤去した —— `clampNumericString` が画面段で 0〜160 へ
   *   丸めるようになり(2026-09-13 開発者裁定)、`positionFromMass` が null を返す
   *   状態が画面からは作れなくなったためである。★DB 側も CHECK で 0〜160 である。
   */
  const displayedPositionBand =
    value.startPositionMass.trim() === ""
      ? value.position
      : (positionFromMass(Number(value.startPositionMass)) ?? value.position);

  /**
   * ★★入力方式。⇒ 画面のローカル状態であり、保存もブラウザストレージへの
   *   保持もしない。
   *   ★既定は「通常入力」である(`D-731`＝「既定の入力方式は従来型のまま」)。
   *   ★保持しないのは、保持すると `web/CLAUDE.md` §1 の台帳へのキー追加になり
   *     CHANGE 通知書が要るためである(§10.X)。⇒ 要るなら別途の判断で足す。
   */
  const [positionInputMode, setPositionInputMode] =
    useState<PositionInputMode>("band");
  const [carryInputMode, setCarryInputMode] =
    useState<MassInputMode>("mass");

  return {
    setPositionBand,
    setStartPositionMass,
    fillStartPositionMassOnBlur,
    displayedPositionBand,
    positionInputMode,
    setPositionInputMode,
    carryInputMode,
    setCarryInputMode,
  };
}

/** `useStartPositionInput` が返すもの。 */
export type StartPositionInput = ReturnType<typeof useStartPositionInput>;
