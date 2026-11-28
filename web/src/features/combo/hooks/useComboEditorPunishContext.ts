import { useMemo } from "react";
import { useLocation } from "react-router-dom";

import { punishHitTypesForGuard } from "@/constants/punish";

import { parsePunishHitType } from "../comboEditorForm";
import { parsePunishLockedLead } from "../lockedLead";

/**
 * 遷移の state で渡る文脈(確定反撃サーチ ・出発点の画面)を読む。
 * 新規登録でだけ効く値は、ほかのモードや未知の値では null(または undefined)に落とす。
 */
export function useComboEditorPunishContext(
  mode: "new" | "edit" | "copy",
  options: { ignoreLocationState?: boolean } = {},
) {
  const location = useLocation();
  // ★★M56-01: 一覧の中で使う形(inline)では遷移の state を読まない(null として扱う)。
  //   その画面の state はエディタ宛てではない(一覧へ戻ってきたときの state 等)。
  //   ⇒ 確定反撃サーチの文脈は、専用画面へ遷移してきたときだけ効く(今のまま)。
  //   ★推測: 指示書は inline のときの扱いを明示していないため、エディタ宛ての state は無いと仮定した。
  const rawState = options.ignoreLocationState ? null : location.state;
  const punishState = rawState as {
    punishReturn?: string;
    /**
     * 出発点の URL(M28-02c / CHANGE-162 §7)。
     *
     * ★★確定反撃サーチの punishReturn と同じ仕組みに 1 値足しただけである ——
     *   新しい戻り方を作らない。⇒ 履歴の形は 1 枚も変えていない
     *   (M24-12 (3) の「戻る 1 回で編集画面、2 回目でその前へ抜ける」契約と
     *   NavigationGuardProvider の history.go の勘定はそのまま)。
     * ★いま渡してくるのは影響コンボの専用画面だけである。
     */
    returnTo?: string;
    punishContext?: { opponentLabel: string; starterLabel?: string };
    punishSelfCharacterId?: number;
    opponentMoveId?: number;
    hitType?: string;
    /** ★M43-12: 確定反撃サーチのタブ(block ／ just_parry)。ヒット種別をレシピの始動技から決めるために使う。 */
    punishGuardType?: string;
    /**
     * ★M43-13: 成立ツリーの「このコンボを新規登録する」で選んだ始動技とレーン。
     *   レシピの先頭へ固定の手(ground＝[始動技] ／ dash ・jump＝[移動, 始動技])を入れてロックする。
     *   ★手動確認レーンの「登録して採用」は渡さない(始動技を持たない導線＝固定しない)。
     */
    punishLockedLead?: unknown;
  } | null;
  // 確定反撃サーチ(M18-02)からの遷移時に戻り先 URL が state で渡される。
  // 存在すれば保存後・キャンセル時にそこへ復帰する(無ければ従来どおり=フォールバック必須)。
  const punishReturn = punishState?.punishReturn ?? null;
  // ★出発点があればそこへ戻す。punishReturn と併存するが、渡す側が別なので競合しない。
  //   ⇒ 変えるのは「どこへ navigate するか」だけである。
  const returnTo = punishReturn ?? punishState?.returnTo ?? null;
  // 確定反撃サーチからの登録時、どの相手技/始動技向けかを保存メッセージで示すための文脈。
  const punishContext = punishState?.punishContext ?? null;
  // 新規登録導線だけで使う。未知値や不正 id は通常の新規登録へ安全にフォールバックする。
  const punishOpponentMoveId =
    mode === "new" &&
    Number.isInteger(punishState?.opponentMoveId) &&
    (punishState?.opponentMoveId ?? 0) > 0
      ? punishState!.opponentMoveId!
      : null;
  const punishSelfCharacterId =
    mode === "new" &&
    Number.isInteger(punishState?.punishSelfCharacterId) &&
    (punishState?.punishSelfCharacterId ?? 0) > 0
      ? punishState!.punishSelfCharacterId!
      : null;
  const punishHitType =
    mode === "new" && punishSelfCharacterId != null
      ? parsePunishHitType(punishState?.hitType)
      : undefined;
  const isPunishSearchContext =
    punishSelfCharacterId != null && punishHitType != null;
  // ★M43-12(開発者の選択 (b)): 確定反撃サーチのタブ。未知の値・古い state(無い)なら null
  //   ⇒ ヒット種別は state の値で固定のまま(M43-12 より前と同じ)。
  //   ★タブの検査はタブ ⇄ 値の対応の正典(punishHitTypesForGuard)で行う(タブの集合を写さない)。
  //   ★state の区分がそのタブの区分に入っていないときも null に落とす(遷移の state を信用しきらない)。
  const punishGuardType =
    isPunishSearchContext &&
    punishState?.punishGuardType != null &&
    (punishHitTypesForGuard(punishState.punishGuardType) as string[]).includes(
      punishHitType,
    )
      ? punishState.punishGuardType
      : null;
  // ★M43-10: 保存の後に確定反撃へ採用する(runCreate の onSuccess)条件。保存前の判定 ・
  //   採用の呼び出し ・保存後のトーストの 3 つがこの 1 つを見る——片方だけ条件がずれると、判定をすり抜けて
  //   コンボだけが作られ採用が 400 で失敗する半端な状態が生まれる。
  const adoptsAfterCreate =
    punishOpponentMoveId != null && punishSelfCharacterId != null;
  // ★M43-13: 固定の手の指定(確定反撃サーチの新規登録だけ)。形が違えば null＝今までどおり固定しない。
  const punishLockedLead = useMemo(
    () =>
      isPunishSearchContext ? parsePunishLockedLead(punishState?.punishLockedLead) : null,
    [isPunishSearchContext, punishState?.punishLockedLead],
  );

  return {
    punishReturn,
    returnTo,
    punishContext,
    punishOpponentMoveId,
    punishSelfCharacterId,
    punishHitType,
    isPunishSearchContext,
    punishGuardType,
    adoptsAfterCreate,
    punishLockedLead,
  };
}
