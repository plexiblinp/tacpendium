import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

import { apiErrorReason } from "@/lib/api-error-message";

import { useCombo } from "../api";
import type { ComboDetail } from "../types";

interface Props {
  /** 取得するコンボの id(編集なら対象、コピーなら複製元)。 */
  comboId: number | string | null;
  /**
   * 読み込み中 ・取得失敗の表示(`status`)を包む。専用画面は見出しつきの枠で包む。
   * 省略時は表示をそのまま返す(一覧の中で使う形)。
   */
  renderStatus?: (status: ReactNode) => ReactNode;
  /**
   * 取得が済んだら描く(ふつうは `ComboEditor`)。★id が不正で取得しなかったときは
   *   `undefined` で呼ぶ(専用画面の今の動きのまま＝`?copyFrom=` が数でないとき)。
   */
  children: (initial: ComboDetail | undefined) => ReactNode;
}

// ★★M56-01(指示書 §1.2-3): 編集 ・コピーのときの詳細の取得と、読み込み中 ・失敗の表示。
//   旧はページ(ComboEditorPage)が持っていた。一覧の中でも同じものを使えるように部品へ出した。
//   ★表示の文言 ・class は旧のページと同じ(専用画面の DOM は変えない)。URL を読むのはページのまま。
/** id を受けて詳細を取り、読み込み中 ・失敗の表示を出してから `children` を描く。 */
export function ComboEditorLoader({
  comboId,
  renderStatus = (status) => status,
  children,
}: Props) {
  const { t } = useTranslation();
  const comboQ = useCombo(comboId);

  if (comboQ.isLoading) {
    return (
      <>
        {renderStatus(
          <p className="text-sm text-muted-foreground">{t("comboEditor.loading")}</p>,
        )}
      </>
    );
  }

  // ★★M56-05(決定 D): 裏の取り直し(窓へ戻ったときの取得)が失敗しても、前のデータがあればフォームを描き続ける
  //   (入力を消さない)。短い知らせだけを上に出す。★旧は isError を先に見ていたため、取り直しの失敗で
  //   フォームがアンマウントされ、入力が消えた。★保存の楽観排他(送る版＝開いたときの版)は変えない。
  //   ★一覧の中 ・専用画面の両方が同じ動きになる(同じ部品)。初めの取得の失敗(data が無い)は今のまま。
  const refetchFailed = comboQ.isError && comboQ.data !== undefined;

  if (comboQ.isError && !refetchFailed) {
    return (
      <>
        {renderStatus(
          <p className="text-sm text-destructive">
            {t("comboEditor.loadError", { message: apiErrorReason(comboQ.error, t) })}
          </p>,
        )}
      </>
    );
  }

  // ★★知らせの場所(1 つ目)は、出さないときも null で取っておく。⇒ children はいつも 2 つ目に在り、
  //   知らせが出入りしてもフォームがアンマウントされない(位置がずれると React は別物として作り直す)。
  return (
    <>
      {refetchFailed ? (
        <p
          role="status"
          data-testid="combo-editor-refetch-error"
          className="rounded border border-warning-border bg-warning-subtle px-3 py-2 text-xs text-warning-subtle-foreground"
        >
          {t("comboEditor.refetchError")}
        </p>
      ) : null}
      {children(comboQ.data)}
    </>
  );
}
