import { useParams, useSearchParams } from "react-router-dom";

import { useCombo } from "@/features/combo/api";

import { useSetup } from "./useSetup";

/**
 * セットプレイの登録 ・編集画面が「何を開いているか」を URL から読み、必要な読み込みを始める。
 *
 * 返すもの＝親コンボの id ・セットプレイの id ・モード(登録 ／ 編集)・コピー元の id と、
 * 2 つの読み込み(編集対象 ・コピー元。親コンボの読み込みは中で使うだけ)、そこから決まるキャラの id ・
 * 「ほかの人の内容を見る」の親コンボの id ・読み込み中か。
 */
export function useSetupEditorTarget() {
  const { comboId: comboIdStr, setupId: setupIdStr } = useParams<{
    comboId?: string;
    setupId?: string;
  }>();

  const [searchParams] = useSearchParams();

  const comboId = comboIdStr ? Number(comboIdStr) : null;
  const setupId = setupIdStr ? Number(setupIdStr) : null;
  const mode: "create" | "edit" = setupId != null ? "edit" : "create";

  // ★★M24-05(SM-011): コピーは「create の一種」であって第 3 のモードではない。
  //   mode を 3 値にすると、この画面(ページと、そこから分けたフック ・部品)の
  //   `mode === "create"` の分岐〔キャラの引き元 / 上部キャンセルの形 / 成立条件の表示 /
  //     保存前ゴミ箱チェック / 保存経路 / 読み込み判定 ほか〕をすべて `mode !== "edit"` へ
  //   書き換えることになり、
  //   M19-07・M22-04・M23-09・M24-04 が積んだ分岐を丸ごと触ることになる。
  //   ⇒ フラグを 1 本足すだけにして、既存の分岐を 1 つも動かさない。
  //   ★コンボ側と同じ作法(query の ?copyFrom=)である。新しい作法は作っていない。
  const copyFromStr = searchParams.get("copyFrom");
  const copyFromId =
    mode === "create" && copyFromStr != null && Number(copyFromStr) > 0
      ? Number(copyFromStr)
      : null;

  const comboQ = useCombo(mode === "create" ? comboId : null);
  const setupQ = useSetup(mode === "edit" ? setupId : null);
  // コピー元。★編集モードでは引かない(自分自身を二重に読むことになる)。
  const copySourceQ = useSetup(copyFromId);

  const characterId =
    mode === "create"
      ? (comboQ.data?.characterId ?? null)
      : (setupQ.data?.characterId ?? null);

  // 「ほかの人の内容を見る」の遷移先(M22-04 §4.3-3)。編集モードでは親コンボが
  // 複数あり得るため先頭を使う。★不在なら導線を出さない(null)。
  const parentComboId =
    mode === "create" ? comboId : (setupQ.data?.parentComboIds?.[0] ?? null);

  const isLoading =
    (mode === "create" && comboQ.isLoading) ||
    (mode === "edit" && setupQ.isLoading) ||
    // ★コピー元の読み込み中に空のフォームを出さない(投入前に触られると
    //   直後の hydrate で入力が消える)。
    copySourceQ.isLoading;

  return {
    comboId,
    setupId,
    mode,
    copyFromId,
    setupQ,
    copySourceQ,
    characterId,
    parentComboId,
    isLoading,
  };
}
