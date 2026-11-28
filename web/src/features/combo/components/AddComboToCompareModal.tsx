import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import CharacterSelector from "@/features/mycombo/components/CharacterSelector";
import { useResolvedCharacterId } from "../hooks/useResolvedCharacterId";
import { useCombos } from "../api";
import { useRecipeFullView } from "../hooks/useRecipeFullView";
import { clampPage, DEFAULT_PAGE_SIZE, pageOffset } from "../pagination";
import ComboListPagination from "./ComboListPagination";
import RecipeText from "./RecipeText";
import RecipeViewToggle from "./RecipeViewToggle";
import { formatStarterStatus, formatDamage } from "../utils";

interface Props {
  open: boolean;
  currentIds: number[];
  // 既定キャラ(M10-02 文脈追従)。比較リスト先頭コンボのキャラ等を呼び出し側が渡す。
  // 不在時は既定キャラの解決順(M24-01 §4.1-2)へ落ちる。モーダル内セレクタでの手動切替は維持される。
  defaultCharacterId?: number;
  onAdd: (id: number) => void;
  onOpenChange: (open: boolean) => void;
}

export default function AddComboToCompareModal({
  open,
  currentIds,
  defaultCharacterId,
  onAdd,
  onOpenChange,
}: Props) {
  const { t } = useTranslation();
  // ★★M24-03 §4.3(SM-018): 本モーダルはクラスタ A の 4 面目である。
  //   機序は「手数が多い」ではなく「子ウィンドウが狭くてレシピが短くしか出ない」
  //   (開発者回答 2026-08-26)。実測でも候補のレシピ幅は 200px = 一覧(320px)の 62.5% しか
  //   無く、40 文字で 48% しか見えていなかった。⇒ §4.1 の規則をこの面にも通す。
  const { fullView } = useRecipeFullView(false);
  // M24-01 §4.1-5: 定数の直接参照を解決順の呼び出しへ畳む。
  // ★文脈優先のロジック(呼び出し側が渡す defaultCharacterId が最優先)は変えていない。
  const resolvedCharacterId = useResolvedCharacterId();
  const [characterId, setCharacterId] = useState<number>(
    defaultCharacterId ?? resolvedCharacterId,
  );

  // ★M59-02 §4.1(followup compare-add-modal-100-limit-silent): ページ送り。
  //   着手前は limit を送らず、BE の既定 100 件で切れて 101 件目以降が候補に出なかった。
  //   ★ページと件数はモーダルの中の状態である(URL ・ブラウザストレージに書かない＝指示書 §9.1)。
  //   ★件数の選択肢と既定は一覧と同じ(PAGE_SIZE_OPTIONS ・DEFAULT_PAGE_SIZE＝開発者の決定 §9.4-1)。
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<number>(DEFAULT_PAGE_SIZE);

  // モーダルが開いた瞬間(立ち上がりエッジ)のみ既定キャラを現在の文脈へ同期する。
  // open のまま defaultCharacterId が変化しても手動選択を上書きしない(再利用時の安全性)。
  const prevOpenRef = useRef(false);
  useEffect(() => {
    if (open && !prevOpenRef.current) {
      setCharacterId(defaultCharacterId ?? resolvedCharacterId);
      // ★開き直すと 1 ページ目(§4.1)。件数は開き直しても保つ(推測: 一覧も件数は保つため)。
      setPage(1);
    }
    prevOpenRef.current = open;
  }, [open, defaultCharacterId, resolvedCharacterId]);

  const combosQuery = useCombos(
    open
      ? { characterId, limit: pageSize, offset: pageOffset(page, pageSize) }
      : { characterId: -1 },
    // ★前のページの候補は残さない(keepPreviousPage を使わない)。残すと、キャラを変えた直後に
    //   前のキャラの候補が「読み込み中」を出さずに並ぶ(押すと別キャラのコンボを足せてしまう)。
  );

  const total = combosQuery.data?.total ?? 0;
  // ★応答の total より先のページは 1 ページ目へ寄せる。効くのは、開いている間に total が減った
  //   (よそで削除された等)場面である。件数 ・キャラの変更は先に 1 ページ目へ戻しているため当たらない。
  useEffect(() => {
    if (!combosQuery.data) return;
    const clamped = clampPage(page, total, pageSize);
    if (clamped !== page) setPage(clamped);
  }, [combosQuery.data, page, total, pageSize]);

  // ★キャラを変えると 1 ページ目(§4.1)。
  const handleCharacterChange = (id: number) => {
    setCharacterId(id);
    setPage(1);
  };

  const combos = combosQuery.data?.items ?? [];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {/* M24-03 §4.3: 器も広げる。★ただし §4.1 の規則より優先しない——
          全文表示モードで読めるようになることが第一手であり、幅はその補助である。 */}
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{t("compare.addCombo")}</DialogTitle>
          <DialogDescription className="sr-only">
            {t("compare.addCombo")}
          </DialogDescription>
        </DialogHeader>

        <div className="flex justify-end">
          <RecipeViewToggle surfaceDefault={false} />
        </div>

        <div className="flex items-center gap-2">
          <Label className="text-sm shrink-0">{t("compare.addComboCharacterLabel")}</Label>
          <CharacterSelector
            selectedCharacterId={characterId}
            onChange={handleCharacterChange}
          />
        </div>

        <div className="max-h-[60vh] overflow-y-auto">
          {combosQuery.isLoading && (
            <p className="text-sm text-muted-foreground">{t("common.loading")}</p>
          )}

          {!combosQuery.isLoading && combos.length === 0 && (
            <p className="text-sm text-muted-foreground">
              {t("comboList.empty")}
            </p>
          )}

          {combos.length > 0 && (
            <ul className="space-y-2">
              {combos.map((combo) => {
                const isSelected = currentIds.includes(combo.id);
                return (
                  // ★候補行に安定した目印を置く(M24-03)。レシピの見せ方が切り替わると
                  //   行の文字列が変わるため、文字列で行を特定すると掴めなくなる。
                  <li
                    key={combo.id}
                    data-testid="compare-candidate"
                    data-combo-id={combo.id}
                  >
                    <button
                      type="button"
                      className={`w-full rounded border px-4 py-2.5 text-left text-sm ${
                        isSelected
                          ? "border-border bg-muted/40 opacity-60 cursor-not-allowed"
                          : "border-border hover:border-info-border hover:bg-info-subtle"
                      }`}
                      onClick={() => {
                        if (!isSelected) onAdd(combo.id);
                      }}
                      disabled={isSelected}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-medium">
                          {formatStarterStatus(combo, t)}
                        </span>
                        {isSelected && (
                          <span className="text-xs bg-secondary text-muted-foreground px-1.5 py-0.5 rounded">
                            {t("compare.alreadySelected")}
                          </span>
                        )}
                      </div>
                      <div className="mt-1 text-xs text-muted-foreground">
                        <span>
                          {t("compare.row.damage")}:{" "}
                          {formatDamage(combo.damage)}
                        </span>
                      </div>
                      <div className="mt-1 text-xs text-muted-foreground">
                        <RecipeText
                          recipe={combo.defaultRecipe}
                          fullView={fullView}
                          compactClassName="sm:max-w-[380px]"
                        />
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* ★候補の下・スクロール枠の外に置く(長い一覧の末尾までスクロールしなくても送れる)。
            ★0 件 ・total の無い応答では部品が何も描かない(ComboListPagination の既存の扱い)。 */}
        <ComboListPagination
          page={page}
          pageSize={pageSize}
          total={total}
          onPageChange={setPage}
          onPageSizeChange={(n) => {
            setPageSize(n);
            setPage(1);
          }}
        />
      </DialogContent>
    </Dialog>
  );
}
