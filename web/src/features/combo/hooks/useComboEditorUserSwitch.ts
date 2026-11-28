import { useEffect, useState } from "react";

import { useCurrentUser } from "@/features/user/CurrentUserProvider";

/**
 * ★★M57-01(F-03 の画面・§9.4-2 (a)): 編集フォームを開いている間に利用者が切り替わったら、
 * フォームを作り直す(入力が dirty なら確かめる)。
 *
 * ★起きる経路＝**別のタブ**で利用者を選び直したとき。セッションは Cookie で同じブラウザのタブに
 *   共有されるため、このタブへ戻ったときの取り直しで「いまの利用者」が変わる。
 *   (このタブの［選び直す］は選択の画面へ替わるため、フォームごと外れて作り直される＝ここへは来ない)
 * ★作り直さないと、フォームは前の利用者のタグ(basic.tagIds)を持ったまま、新しい利用者として保存する。
 *   サーバはそれを 400 invalid_tag_id で弾く(M57-01 F-03)が、それは最後の防壁であり、
 *   画面は「別の利用者の入力のまま保存しない」を先に守る。
 * ★作り直しは画面ごとの再読込である(DES-005 §5.7 規則 8＝競合の［読み込み直す］と同じ形)。
 *   部分的な state の作り直しにしない——初期化の経路が 2 本になる。
 * ★切り替わりに気づいた時点で dirty でなければ、確かめずに作り直す(失う入力が無い)。dirty なら確かめ、
 *   ［このまま続ける］を選んだらその利用者についてはもう聞かず、後で dirty でなくなっても黙って作り直さない
 *   (保存すればサーバが前の利用者のタグを弾く)。
 */
export function useComboEditorUserSwitch(isUnsaved: boolean) {
  const { current } = useCurrentUser();
  const currentId = current?.id ?? null;
  // フォームを開いたときの利用者(★開いたときに未定〔null〕なら、最初に決まった利用者を基準にする)。
  const [baseUserId, setBaseUserId] = useState<number | null>(currentId);
  const [keptFor, setKeptFor] = useState<number | null>(null);

  useEffect(() => {
    if (baseUserId == null && currentId != null) setBaseUserId(currentId);
  }, [baseUserId, currentId]);

  const switched = baseUserId != null && currentId != null && currentId !== baseUserId;
  // 確かめた(ダイアログを出した)利用者。★一度確かめたら、その利用者については確かめずに読み込み直さない
  // ——［このまま続ける］の後に保存や取り消しで dirty でなくなっても、黙って読み込み直さない
  // (保存の直後に画面が消える ・inline の出口の後に一覧ごと読み込み直す、を起こさない＝レビュー 中-1)。
  const [askedFor, setAskedFor] = useState<number | null>(null);

  useEffect(() => {
    if (!switched) return;
    if (isUnsaved) {
      if (askedFor !== currentId) setAskedFor(currentId);
      return;
    }
    if (askedFor !== currentId) window.location.reload();
  }, [switched, isUnsaved, askedFor, currentId]);

  return {
    /** 確かめるダイアログを出すか(切り替わった ・dirty ・まだ［このまま続ける］を選んでいない)。 */
    userSwitchConfirmOpen: switched && isUnsaved && keptFor !== currentId,
    /** 切り替わった先の利用者の名前(ダイアログの文言)。 */
    switchedUserName: current?.name ?? "",
    /** ［読み込み直す］: 画面ごと読み込み直す(入力は失われる)。 */
    reloadForUserSwitch: () => window.location.reload(),
    /** ［このまま続ける］: この利用者についてはもう聞かない。 */
    keepAfterUserSwitch: () => setKeptFor(currentId),
  };
}
