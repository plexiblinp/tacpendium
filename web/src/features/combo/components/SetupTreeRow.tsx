import { useNavigate } from "react-router";
import { useTranslation } from "react-i18next";
import { TableCell, TableRow } from "@/components/ui/table";
import type { SetupSummary } from "@/features/setup/types";

import type { ComboSummary } from "../types";
import { SetupRecipeCopy } from "./RecipeCopyButtons";
import RecipeText from "./RecipeText";

interface SetupTreeRowProps {
  setups: SetupSummary[];
  colSpan: number;
  onSetupClick?: (setupId: number) => void;
  /**
   * ★M68-01: 開いた行のコンボ。渡したときだけ、各項目の横にレシピを文字でコピーする口を出す
   *   (コピーの「キャラ ・状況」「数値」は親のコンボから引く＝§9.4-4 の決定)。
   */
  parentCombo?: ComboSummary;
}

export default function SetupTreeRow({ setups, colSpan, onSetupClick, parentCombo }: SetupTreeRowProps) {
  if (setups.length === 0) return null;

  return (
    <TableRow className="bg-muted/40">
      <TableCell colSpan={colSpan} className="px-4 py-2 pl-12 text-sm">
        <SetupTreeItems setups={setups} onSetupClick={onSetupClick} parentCombo={parentCombo} />
      </TableCell>
    </TableRow>
  );
}

/**
 * 紐づくセットプレイの並び(行の展開の中身)。
 *
 * ★M44-02: 幅 639px 以下のカード(ComboCard)でも同じ中身を出すため、表の行
 *   (SetupTreeRow)から切り出した。★見た目・遷移先は変えていない。
 */
export function SetupTreeItems({
  setups,
  onSetupClick,
  parentCombo,
}: Omit<SetupTreeRowProps, "colSpan">) {
  const navigate = useNavigate();
  const { t } = useTranslation();

  const handleClick = (setupId: number) => {
    if (onSetupClick) {
      onSetupClick(setupId);
    } else {
      navigate(`/setups/${setupId}`);
    }
  };

  return (
    <>
      {setups.map((setup) => {
        const displayName = setup.name ?? t("setup.candidate.fallbackName", { id: setup.id });
        return (
        // ★M68-01: 項目(押すとセットプレイへ移る role="button")と、その横のコピーの口を並べる行。
        //   ★口を項目の中に入れない(ボタンの入れ子にしない)。口は伝わりも止める(RecipeCopyMenu)。
        <div key={setup.id} className="flex items-center gap-2">
          <div
            className="flex items-center gap-2 py-1 cursor-pointer hover:underline text-foreground"
            role="button"
            tabIndex={0}
            onClick={() => handleClick(setup.id)}
            onKeyDown={(e) => e.key === "Enter" && handleClick(setup.id)}
          >
            <span className="text-muted-foreground">└</span>
            <span className="font-medium">{displayName}</span>
            {/* ★M24-05 §4.2: RecipeText を通す。★角括弧は本行固有の装飾なので
                呼び手に残す(共通部品へ持ち込むとコンボ側の面にも括弧が付く)。
                ★compact では RecipeText 自身が title に全文を入れる。 */}
            <span className="text-muted-foreground font-mono text-xs">
              [
              <RecipeText
                recipe={setup.defaultRecipe}
                fullView={false}
                className="inline-block max-w-[20rem] align-bottom"
              />
              ]
            </span>
          </div>
          {parentCombo && (
            <SetupRecipeCopy setup={setup} displayName={displayName} parentCombo={parentCombo} variant="compact" />
          )}
        </div>
        );
      })}
    </>
  );
}
