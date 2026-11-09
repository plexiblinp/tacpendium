import { useTranslation } from "react-i18next";
import { useParams, useSearchParams } from "react-router-dom";

import { useCombo } from "@/features/combo/api";
import { ComboEditor } from "@/features/combo/components/ComboEditor";
import { apiErrorReason } from "@/lib/api-error-message";

export function ComboEditorPage() {
  const { t } = useTranslation();
  const params = useParams<{ id?: string }>();
  const [searchParams] = useSearchParams();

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

  const comboQ = useCombo(isEditMode ? id : null);
  const copyFromQ = useCombo(isCopyMode ? copyFromId : null);

  const activeQ = isEditMode ? comboQ : isCopyMode ? copyFromQ : null;

  if (activeQ?.isLoading) {
    return (
      <main className="mx-auto max-w-6xl px-4 py-6">
        <h1 className="mb-4 text-xl font-semibold">
          {mode === "edit" ? t("comboEditor.titleEdit") : t("comboEditor.titleNew")}
        </h1>
        <p className="text-sm text-muted-foreground">{t("comboEditor.loading")}</p>
      </main>
    );
  }

  if (activeQ?.isError) {
    return (
      <main className="mx-auto max-w-6xl px-4 py-6">
        <h1 className="mb-4 text-xl font-semibold">
          {mode === "edit" ? t("comboEditor.titleEdit") : t("comboEditor.titleNew")}
        </h1>
        <p className="text-sm text-destructive">
          {t("comboEditor.loadError", { message: apiErrorReason(activeQ.error, t) })}
        </p>
      </main>
    );
  }

  const title =
    mode === "edit"
      ? t("comboEditor.titleEdit")
      : mode === "copy"
        ? t("comboEditor.titleCopy", { id: copyFromId })
        : t("comboEditor.titleNew");

  const initial =
    mode === "edit"
      ? comboQ.data
      : mode === "copy"
        ? copyFromQ.data
        : undefined;

  return (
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
      />
    </main>
  );
}
