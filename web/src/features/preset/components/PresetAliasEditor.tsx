import { useMemo } from "react";
import { useTranslation } from "react-i18next";

import {
  MOVE_CATEGORY_ORDER,
  moveCategoryLabel,
} from "@/features/moves/types";
import type { Translate } from "@/lib/translate";
import type { PresetAliasDetail } from "../types";

// ★カテゴリのラベルと表示順は技セレクタと共有する(moves/types.ts)。
// 独自定義を持つと、同じカテゴリが画面ごとに別名・別順序で出る
// (CLAUDE.md §4「マジックストリングは定数化」／.claude/rules/enum-sync.md 規則 2)。
// 新しいカテゴリが増えたとき片方だけ更新される形にもなる。

function categoryRank(category: string): number {
  const i = MOVE_CATEGORY_ORDER.indexOf(category);
  return i === -1 ? MOVE_CATEGORY_ORDER.length : i;
}

export interface AliasGroup {
  category: string;
  label: string;
  items: PresetAliasDetail[];
}

/**
 * groupByCategory はエイリアスをカテゴリ単位にまとめる。
 *
 * ★キャラ別のグループ化は画面側(キャラ選択)が担う。DES-005 §5.11 は
 * 「技ごと、キャラ別にグループ化」と定めており、キャラを選んでから
 * その中をカテゴリで束ねる形にした(1 キャラで最大 77 行あり、
 * カテゴリで束ねないと目的の技に辿り着けない)。
 * ★M51-02a: 見出しの語は translate(画面では t)で引く。★M51-02c で必須にした(旧＝省略すると日本語)。
 */
export function groupByCategory(
  details: PresetAliasDetail[],
  translate: Translate,
): AliasGroup[] {
  const byCategory = new Map<string, PresetAliasDetail[]>();
  for (const d of details) {
    const list = byCategory.get(d.moveCategory);
    if (list) list.push(d);
    else byCategory.set(d.moveCategory, [d]);
  }
  return [...byCategory.entries()]
    .sort((a, b) => categoryRank(a[0]) - categoryRank(b[0]))
    .map(([category, items]) => ({
      category,
      label: moveCategoryLabel(category, translate),
      items,
    }));
}

interface Props {
  details: PresetAliasDetail[];
  /** moveId → 編集中の値。未編集の move はキーを持たない。 */
  edits: Record<number, string>;
  onChange: (moveId: number, value: string) => void;
  readOnly?: boolean;
}

/**
 * PresetAliasEditor はエイリアス編集の表(DES-005 §5.11)。
 *
 * ★編集できるのは alias_text だけである。
 * - aliasTextEn の編集欄は作らない(生成規則が入れる列であり、編集しても
 *   次の seed 波の再適用で消える。DES-004 §5.4 / 指示書 §1.3・§4.6-4)
 * - 技の追加・削除は行わない(DES-004 §6.2)
 * - 連結子・ベースプリセット名・フォールバック挙動も編集対象外(同)
 */
export default function PresetAliasEditor({
  details,
  edits,
  onChange,
  readOnly = false,
}: Props) {
  const { t } = useTranslation();
  const groups = useMemo(() => groupByCategory(details, t), [details, t]);

  if (details.length === 0) {
    return (
      <p className="text-sm text-muted-foreground" data-testid="alias-editor-empty">
        {t("preset.aliasEditor.empty")}
      </p>
    );
  }

  return (
    <div className="space-y-6">
      {groups.map((g) => (
        <section key={g.category} data-testid={`alias-group-${g.category}`}>
          <h3 className="mb-2 text-sm font-bold text-foreground">{g.label}</h3>
          <div className="overflow-x-auto rounded border border-border bg-card">
            <table className="w-full min-w-[32rem] text-sm">
              <thead className="bg-muted/40 text-left text-xs text-muted-foreground">
                <tr>
                  <th className="px-3 py-2 font-medium">{t("preset.aliasEditor.colMove")}</th>
                  <th className="px-3 py-2 font-medium">
                    {t("preset.aliasEditor.colAlias")}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {g.items.map((d) => {
                  const value = edits[d.moveId] ?? d.aliasText;
                  const dirty = edits[d.moveId] !== undefined && edits[d.moveId] !== d.aliasText;
                  return (
                    <tr key={d.moveId} data-testid={`alias-row-${d.moveId}`}>
                      <td className="px-3 py-2 align-top">
                        <div className="text-foreground">
                          {d.officialAliasText ?? d.moveCode}
                        </div>
                        <div className="text-xs text-muted-foreground">{d.moveCode}</div>
                      </td>
                      <td className="px-3 py-2">
                        <input
                          type="text"
                          value={value}
                          readOnly={readOnly}
                          disabled={readOnly}
                          onChange={(e) => onChange(d.moveId, e.target.value)}
                          aria-label={t("preset.aliasEditor.inputAria", {
                            move: d.officialAliasText ?? d.moveCode,
                          })}
                          data-testid={`alias-input-${d.moveId}`}
                          className={[
                            "w-full rounded border px-2 py-1 text-sm",
                            dirty ? "border-info-border bg-info-subtle" : "border-input",
                            // ★M50-04: 地を書かない素の <input> は、ブラウザが color-scheme に従って描く既定の地になる
                            //   (暗い配色では灰色)。⇒ components/ui/input と同じ bg-background を明示して揃える。
                            readOnly ? "bg-muted text-muted-foreground" : dirty ? "" : "bg-background",
                          ].join(" ")}
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      ))}
    </div>
  );
}
