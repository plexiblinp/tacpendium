import { useEffect, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";

import { ComboEditor } from "@/features/combo/components/ComboEditor";
import { ComboEditorLoader } from "@/features/combo/components/ComboEditorLoader";
import type { ComboDetail } from "@/features/combo/types";
import { parseComboEditorTab } from "@/features/combo/editorTabs";
import { readQuickCreateCarry } from "@/features/combo/quickCreateCarry";

export function ComboEditorPage() {
  const { t } = useTranslation();
  const params = useParams<{ id?: string }>();
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();

  const idStr = params.id;
  const id = idStr ? Number(idStr) : null;
  const isEditMode = id != null && Number.isFinite(id) && id > 0;

  const copyFromId = searchParams.get("copyFrom");
  const isCopyMode = !isEditMode && copyFromId != null;

  const mode: "new" | "edit" | "copy" = isEditMode
    ? "edit"
    : isCopyMode
      ? "copy"
      : "new";

  // 新規モードの文脈キャラ(M10-02)。一覧などから ?character= で伝播される。
  // これは既定キャラ解決の段 1(M24-01 §4.1-2)にあたる。正の整数のみ採用し、無効値は
  // 無視する(ComboEditor 側が段 2 以降へ落とす)。
  // 編集/コピーは initial.characterId が優先のため new モードのみ渡す。
  const characterParam = searchParams.get("character");
  const parsedCharacterId =
    characterParam != null ? Number(characterParam) : NaN;
  const initialCharacterId =
    mode === "new" &&
    Number.isFinite(parsedCharacterId) &&
    parsedCharacterId > 0
      ? parsedCharacterId
      : undefined;

  // ★★M59-01(§4.2 ・§4.3): 簡易登録の［詳細登録］から引き継いだ値(遷移の state)。新規のときだけ、1 回だけ読む。
  //   ★キャラが `?character=` と違えば捨てる(readQuickCreateCarry)。
  //   ★読んだら下の effect で、同じ URL のまま state を消す(replace)⇒ 再読込 ・保存の後の「戻る」では引き継がない。
  const [quickCreateCarry] = useState(() =>
    mode === "new" ? readQuickCreateCarry(location.state, initialCharacterId) : undefined,
  );
  const hasCarry = quickCreateCarry != null;
  useEffect(() => {
    if (!hasCarry) return;
    // ★replace は同じ履歴のエントリの state だけを差し替える(idx は保つ＝DES-005 §5.7 の「戻る」の勘定を壊さない)。
    // ★★この effect は、子(ComboEditor)の effect がガードを登録した後、ガードが番人を積む前に走る
    //   (番人を積むのは provider の次の描画の effect)。⇒ 番人の目印を消さない。
    navigate(`${location.pathname}${location.search}`, { replace: true, state: null });
    // ★受け取った直後に 1 回だけ消す。依存を hasCarry だけにしているのは意図である(レビュー 低-1)
    //   ——navigate ・location を入れると、消した後の再描画で走り直す余地が生まれる。
    //   hooks の lint を入れたら、ここは抑止の理由(1 回限り)を書いて残すこと。
  }, [hasCarry]);

  // ★M58-01(§4.4): コンボ詳細の「直す」が指すタブ(`?tab=`)。知らない値は無視する(タブを指さずに開く)。
  const initialTab = parseComboEditorTab(searchParams.get("tab"));

  const title =
    mode === "edit"
      ? t("comboEditor.titleEdit")
      : mode === "copy"
        ? t("comboEditor.titleCopy", { id: copyFromId })
        : t("comboEditor.titleNew");

  // ★読み込み中・取得失敗の一時表示。見出しは見せたまま残す(下の注記)。
  //   ★M56-01: 表示の本体(文言)は ComboEditorLoader へ移した。枠と見出しはページが持つ(DOM は旧と同じ)。
  const renderStatus = (status: ReactNode) => (
    <main className="mx-auto max-w-6xl px-4 py-6">
      <h1 className="mb-4 text-xl font-semibold">
        {mode === "edit" ? t("comboEditor.titleEdit") : t("comboEditor.titleNew")}
      </h1>
      {status}
    </main>
  );

  const renderEditor = (initial: ComboDetail | undefined) => (
    <main className="mx-auto max-w-6xl px-4 py-6" data-page-width="fixed">
      {/* ★M44-05(CHANGE-244 c): 画面名は「このコンボのキャラ」欄のラベル行に出す(modeLabel)。
          見出しの行(旧 mb-4 の 1 行)は縦を使うため見た目から外し、読み上げ用に残す。
          ★この画面は共通ヘッダが無く幅によらずナビが無いため、sm: を付けず常に sr-only。
          ★読み込み中・取得失敗の一時表示(上)は欄が描かれないため、見出しを見せたまま残す。 */}
      <h1 className="sr-only">{title}</h1>
      <ComboEditor
        mode={mode}
        initial={initial}
        initialCharacterId={initialCharacterId}
        modeLabel={title}
        initialTab={initialTab}
        quickCreateCarry={quickCreateCarry}
      />
    </main>
  );

  // ★M56-01: 編集 ・コピーのときの詳細の取得は ComboEditorLoader(一覧の中でも使える部品)が持つ。
  //   URL の parameter を読むのはページのまま。
  if (mode === "new") return renderEditor(undefined);
  return (
    <ComboEditorLoader
      comboId={mode === "edit" ? id : copyFromId}
      renderStatus={renderStatus}
    >
      {renderEditor}
    </ComboEditorLoader>
  );
}
