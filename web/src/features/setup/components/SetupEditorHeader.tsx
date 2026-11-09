import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

interface Props {
  mode: "create" | "edit";
  comboId: number | null;
  setupId: number | null;
  parentComboId: number | null;
  title: string;
  onCancel: () => void;
}

/**
 * セットプレイの登録 ・編集画面の見出しの行。左に戻る導線と画面名、右にコピーの導線を置く。
 *
 * 登録では戻る導線はリンク、編集では離脱ガードを通すボタンである。コピーの導線は編集で、
 * 親コンボが分かるときだけ出す。
 */
export function SetupEditorHeader({ mode, comboId, setupId, parentComboId, title, onCancel }: Props) {
  const { t } = useTranslation();

  return (
    <>
      {/* ★★M31-01(P4M-004): 戻る導線を左端へ移した。
          逐語＝「セットプレイ編集画面で元の画面に戻るボタンが他と不統一で
          左上ではなく右上にある」(phase4-memo.txt:18)。
          ★実測した本プロジェクトの作法＝**戻るは左端・操作は右端・見出しはその下**
            (ComboDetailPage / TrashComboDetailPage が同じ形)。⇒ それに揃えた。
          ★DES-005 §5.9 は戻る導線の位置を定めていない(表示項目 7 の
            「保存 / キャンセル」はフォーム下部の話)。⇒ 契約は動かない。
          ★★モード分岐は 1 文字も変えていない——create は <Link>、edit は
            離脱ガードを通す <button> のままである(M24-04 / CO-003)。
            移したのは配置だけである。 */}
      {/* ★M44-05(CHANGE-244 c): 画面名(h1)は戻る導線と同じ行へ小さく入れた(旧＝この行の下に
          text-xl の 1 行)。共通ヘッダの無い画面で現在の画面を示しつつ、縦を 1 行ぶん減らす。 */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-3">
          {mode === "create" ? (
            <Link to={`/combos/${comboId}`} className="text-sm text-info hover:underline">
              {t("setup.editor.backCancel")}
            </Link>
          ) : (
            <button
              type="button"
              className="text-sm text-info hover:underline"
              /* ★M24-04(CO-003): リンクではないので click キャプチャに掛からない。
                 離脱ガードを通す(未保存の変更が無ければそのまま遷移する)。 */
              onClick={onCancel}
            >
              {t("setup.editor.backCancel")}
            </button>
          )}
          <h1 className="text-sm font-semibold text-foreground" data-testid="setup-editor-title">
            {title}
          </h1>
        </div>
        <div className="flex items-center gap-3">
          {/* ★★M24-05(SM-011): セットプレイ編集にもコピー。
              ★コンボ側と同じ形である——新規登録モードへ ?copyFrom= で初期値を投入する
                (ComboDetailPage の「コピー」→ /combos/new?copyFrom=N と同型)。
                新しい作法は作らない。
              ★★親コンボはコピー元の先頭の親を採り、不在なら導線を出さない。
                これは DES-005 §5.9 が「ほかの人の内容を見る」で定めた既存の規則で
                あり(この画面の parentComboId がまさにそれ)、第 2 の規則を作らない。
                VAL-S05 が親コンボ ID 必須のため、親が無いとそもそも作成できない。
              ★成立条件は引き継がない(DES-005 §5.6)。投入するのは名前・説明・レシピだけ。
              ★<Link> なので離脱ガードの click キャプチャに掛かる。 */}
          {mode === "edit" && setupId != null && parentComboId != null && (
            <Link
              to={`/combos/${parentComboId}/setups/new?copyFrom=${setupId}`}
              className="text-sm text-info hover:underline"
              data-testid="setup-editor-copy"
            >
              {t("setup.editor.copy")}
            </Link>
          )}
        </div>
      </div>
    </>
  );
}
