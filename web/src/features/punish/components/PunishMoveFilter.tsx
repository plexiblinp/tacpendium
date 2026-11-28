import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";

import { ChoiceModeButtons, type ChoiceModeOption } from "@/components/ChoiceModeButtons";
import { moveCategoryLabel } from "@/features/moves/types";

import {
  normalizePunishCategories,
  PUNISH_MOVE_CATEGORY_OTHER,
  PUNISH_MOVE_SELECTION_ALL,
  PUNISH_MOVE_SELECTION_NONE,
  PUNISH_PICK_MODE_MOVE as PICK_MODE_MOVE,
  PUNISH_PICK_MODE_TYPES as PICK_MODE_TYPES,
  punishPickCategory,
  toggleCategorySelected,
  toggleMoveSelected,
  type PunishMovePickEntry,
  type PunishMovePickStatus,
  type PunishMoveSelection,
  type PunishPickMode as PickMode,
  type PunishPickUiState,
} from "../moveFilter";
import { moveLabel } from "./punishTreeHelpers";

// 印を出す状態(候補のある技には印を出さない)。
// ★M55-04: 「候補なし」(none)の技は選び場に出さなくなったため、印も 2 種になった(決定 A)。
const STATUS_LABEL_KEYS: Partial<Record<PunishMovePickStatus, string>> = {
  pruned: "punish.filter.status.pruned",
  manual: "punish.filter.status.manual",
};

// 選び方の 2 つ(M55-04・決定 B)。
const PICK_MODE_BUTTONS: readonly ChoiceModeOption<PickMode>[] = [
  { mode: PICK_MODE_TYPES, labelKey: "punish.filter.modeTypes", testId: "punish-move-mode-types" },
  { mode: PICK_MODE_MOVE, labelKey: "punish.filter.modeMove", testId: "punish-move-mode-move" },
];

function StatusMark({ status }: { status: PunishMovePickStatus }) {
  const { t } = useTranslation();
  const key = STATUS_LABEL_KEYS[status];
  if (!key) return null;
  return (
    <span
      className="ml-1 rounded bg-muted px-1 text-[11px] font-normal text-muted-foreground"
      data-punish-move-status={status}
    >
      {t(key)}
    </span>
  );
}

interface Group {
  category: string;
  entries: PunishMovePickEntry[];
}

// 分類の並び(MOVE_CATEGORY_ORDER)で束ねる。一覧に無い ・知らない分類は「その他」として末尾。
// ★M55-04: 「種類で選ぶ」の分類と同じ束ね方にするため、分類の値は punishPickCategory で正す。
function groupByCategory(entries: readonly PunishMovePickEntry[]): Group[] {
  const map = new Map<string, PunishMovePickEntry[]>();
  for (const e of entries) {
    const c = punishPickCategory(e.category);
    const list = map.get(c) ?? [];
    list.push(e);
    map.set(c, list);
  }
  const order = normalizePunishCategories(map.keys());
  return order.map((category) => ({ category, entries: map.get(category) ?? [] }));
}

function categoryText(category: string, t: (key: string) => string): string {
  return category === PUNISH_MOVE_CATEGORY_OTHER
    ? t("punish.filter.otherCategory")
    : moveCategoryLabel(category, t);
}

/**
 * 確定反撃サーチの「相手の技を選ぶ」場(M55-01 ／ M55-04 で選び方の切り替えを足した)。
 *
 * ★M55-04: 選び方は「種類で選ぶ」(既定)／「技を指定」の切り替え(決定 B＝セットプレイ自動提案と同じ形)。
 *   選んだ側の欄だけを出す。種類＝分類のチェック ／ 技＝分類ごとの一覧から複数を選ぶ(M55-01 の形)。名前で探せる。
 *   「種類で選ぶ」へ戻すと指定した技を外し、分類のチェックは保つ。「技を指定」へ移ると空から始める(§9.4-2)。
 * ★entries は「候補なし」を外した後の行を受ける(決定 A。外すのは呼び手)。隠した技 ・自動判定できない技は印付きで並ぶ。
 * ★状態(選択)は持たない。選択は呼び手(URL の query)が持つ。選び方 ・直前の分類のチェックも呼び手が持つ(uiState。
 *   部品は走査の取り直しで作り直されるため＝M55-04 レビュー 低-1)。開閉と検索の文字だけをここで持つ。
 */
export function PunishMoveFilter({
  entries,
  loading,
  selection,
  onChange,
  droppedNames,
  uiState,
  onUiStateChange,
}: {
  entries: readonly PunishMovePickEntry[];
  loading: boolean;
  selection: PunishMoveSelection;
  onChange: (next: PunishMoveSelection) => void;
  /** タブを替えて「技を指定」の選択から外した技の名前(決定 C。§9.4-4)。空 ・未指定なら知らせを出さない。 */
  droppedNames?: readonly string[];
  /** 選び方と直前の分類のチェック(URL に持たない UI 状態)。 */
  uiState: PunishPickUiState;
  onUiStateChange: (next: PunishPickUiState) => void;
}) {
  const { t } = useTranslation();
  // まだ選んでいないときは開いて出す。選んだ状態で開いた(再読込 ・共有した URL)ときは畳んでおく。
  const [open, setOpen] = useState(selection.kind === "none");
  const [query, setQuery] = useState("");
  // 推測: 選び方そのものは URL に持たない(技を指定で何も選んでいない状態は、再読込で既定の「種類で選ぶ」へ戻る)。
  const { mode: localMode, lastCategories } = uiState;
  // ★選択の形が選び方を決めるときはそちらに従う(戻り先の目印などで URL の側から選択が変わっても、欄と食い違わない)。
  //   選択が無いときだけ、ここで持つ選び方を使う。
  const mode: PickMode =
    selection.kind === "some"
      ? PICK_MODE_MOVE
      : selection.kind === "types"
        ? PICK_MODE_TYPES
        : localMode;
  // lastCategories＝「種類で選ぶ」へ戻したときに戻す、直前の分類のチェック(決定 B「分類のチェックは保つ」)。
  const setLastCategories = (cats: string[]) => onUiStateChange({ mode, lastCategories: cats });

  const byId = useMemo(() => new Map(entries.map((e) => [e.moveId, e])), [entries]);
  const selectedIds = selection.kind === "some" ? selection.ids : [];
  const selectedSet = new Set(selectedIds);
  const selectedCategories = selection.kind === "types" ? selection.categories : [];
  const selectedCategorySet = new Set(selectedCategories);

  const groups = useMemo(() => {
    const q = query.trim().toLowerCase();
    const matched =
      q === ""
        ? entries
        : entries.filter(
            (e) =>
              moveLabel(e.nameJa, e.code).toLowerCase().includes(q) ||
              e.code.toLowerCase().includes(q),
          );
    return groupByCategory(matched);
  }, [entries, query]);
  // 「種類で選ぶ」の分類の一覧(検索の文字に左右されない)＝選び場に並ぶ技のある分類 ＋ 選んでいる分類。
  // ★選んでいる分類は、今のタブで技が 0 でも(数 0 で)出す——出さないと、そのチェックを外す手段が無くなる
  //   (タブの切り替えで 0 件になった分類＝M55-04 レビュー 低-2)。
  const selectedCategoriesKey = selectedCategories.join(",");
  const typeGroups = useMemo(() => {
    const present = groupByCategory(entries);
    const have = new Set(present.map((g) => g.category));
    const extra = (selectedCategoriesKey === "" ? [] : selectedCategoriesKey.split(","))
      .filter((c) => !have.has(c))
      .map((category) => ({ category, entries: [] as PunishMovePickEntry[] }));
    const all = [...present, ...extra];
    const order = normalizePunishCategories(all.map((g) => g.category));
    return order.map((c) => all.find((g) => g.category === c)!);
  }, [entries, selectedCategoriesKey]);

  const changeTypes = (next: PunishMoveSelection) => {
    setLastCategories(next.kind === "types" ? next.categories : []);
    onChange(next);
  };
  const changeMode = (next: PickMode) => {
    if (next === mode) return;
    onUiStateChange({ mode: next, lastCategories });
    if (next === PICK_MODE_TYPES) {
      // 指定した技を外し、直前の分類のチェックへ戻す。
      const cats = normalizePunishCategories(lastCategories);
      onChange(cats.length > 0 ? { kind: "types", categories: cats } : PUNISH_MOVE_SELECTION_NONE);
    } else {
      // 空から始める(種類で選んでいた技を持ち越さない＝§9.4-2)。
      onChange(PUNISH_MOVE_SELECTION_NONE);
    }
  };

  if (selection.kind === "all") {
    return (
      <section
        className="mb-4 flex flex-wrap items-center gap-2 rounded border border-border bg-card p-3 text-sm"
        data-punish-move-filter="all"
      >
        <span className="text-muted-foreground">{t("punish.filter.showingAll")}</span>
        <button
          type="button"
          onClick={() => {
            setOpen(true);
            onChange(PUNISH_MOVE_SELECTION_NONE);
          }}
          className="rounded border border-input px-2 py-0.5 text-xs hover:bg-muted/40"
        >
          {t("punish.filter.narrow")}
        </button>
      </section>
    );
  }

  const chosen = selection.kind === "some" || selection.kind === "types";

  return (
    <section
      className="mb-4 rounded border border-border bg-card p-3 text-sm"
      data-punish-move-filter={selection.kind}
      data-punish-move-mode={mode}
      aria-label={t("punish.filter.heading")}
    >
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="font-semibold text-foreground">{t("punish.filter.heading")}</h2>
        {chosen && (
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            className="rounded border border-input px-2 py-0.5 text-xs hover:bg-muted/40"
          >
            {open ? t("punish.filter.close") : t("punish.filter.edit")}
          </button>
        )}
        {chosen && (
          <button
            type="button"
            onClick={() => {
              setOpen(true);
              if (selection.kind === "types") setLastCategories([]);
              onChange(PUNISH_MOVE_SELECTION_NONE);
            }}
            className="rounded border border-input px-2 py-0.5 text-xs hover:bg-muted/40"
          >
            {t("punish.filter.clear")}
          </button>
        )}
        <button
          type="button"
          onClick={() => onChange(PUNISH_MOVE_SELECTION_ALL)}
          className="ml-auto rounded border border-input px-2 py-0.5 text-xs hover:bg-muted/40"
        >
          {t("punish.filter.showAll")}
        </button>
      </div>

      {droppedNames != null && droppedNames.length > 0 && (
        <p className="mt-1 text-warning" role="status" data-punish-move-dropped="">
          {t("punish.filter.droppedOnTab")}{" "}
          {droppedNames.map((name, i) => (
            <span key={`${i}-${name}`}>
              {i > 0 && ", "}
              <span data-i18n-data="move">{name}</span>
            </span>
          ))}
        </p>
      )}

      {selection.kind === "none" ? (
        <p className="mt-1 text-muted-foreground">
          {mode === PICK_MODE_TYPES ? t("punish.filter.typesLead") : t("punish.filter.lead")}
        </p>
      ) : selection.kind === "types" ? (
        <p className="mt-1 text-muted-foreground" data-punish-move-filter-selected="">
          {t("punish.filter.selectedTypes")}{" "}
          <span className="text-foreground">
            {selectedCategories.map((c) => categoryText(c, t)).join(", ")}
          </span>
        </p>
      ) : (
        <p className="mt-1 text-muted-foreground" data-punish-move-filter-selected="">
          {t("punish.filter.selected")}{" "}
          {selectedIds.map((id, i) => {
            const e = byId.get(id);
            return (
              <span key={id}>
                {i > 0 && ", "}
                <span className="text-foreground" data-i18n-data="move">
                  {e ? moveLabel(e.nameJa, e.code) : `#${id}`}
                </span>
                {e && <StatusMark status={e.status} />}
              </span>
            );
          })}
        </p>
      )}

      {open && (
        <div className="mt-2">
          <ChoiceModeButtons
            labelKey="punish.filter.modeLabel"
            options={PICK_MODE_BUTTONS}
            value={mode}
            onChange={changeMode}
            testId="punish-move-mode"
          />
          {loading ? (
            <p className="mt-2 text-muted-foreground">{t("punish.filter.loading")}</p>
          ) : mode === PICK_MODE_TYPES ? (
            typeGroups.length === 0 ? (
              <p className="mt-2 text-muted-foreground">{t("punish.filter.noMatch")}</p>
            ) : (
              <div className="flex flex-wrap gap-x-4 gap-y-1" data-punish-move-types="">
                {typeGroups.map((g) => (
                  <label
                    key={g.category}
                    className="flex items-center gap-1"
                    data-punish-move-type={g.category}
                  >
                    <input
                      type="checkbox"
                      checked={selectedCategorySet.has(g.category)}
                      onChange={() => changeTypes(toggleCategorySelected(selection, g.category))}
                    />
                    <span>{categoryText(g.category, t)}</span>
                    <span className="text-xs text-muted-foreground">({g.entries.length})</span>
                  </label>
                ))}
              </div>
            )
          ) : (
            <>
              <input
                type="search"
                aria-label={t("punish.filter.searchLabel")}
                placeholder={t("punish.filter.searchLabel")}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="w-64 max-w-full rounded border border-input bg-background px-2 py-1 text-sm"
              />
              {groups.length === 0 ? (
                <p className="mt-2 text-muted-foreground">{t("punish.filter.noMatch")}</p>
              ) : (
                <div className="mt-2 space-y-2">
                  {groups.map((g) => (
                    <fieldset key={g.category} data-punish-move-category={g.category}>
                      <legend className="text-xs font-medium text-muted-foreground">
                        {categoryText(g.category, t)}
                      </legend>
                      <div className="flex flex-wrap gap-x-4 gap-y-1">
                        {g.entries.map((e) => (
                          <label
                            key={e.moveId}
                            className="flex items-center gap-1"
                            data-punish-move-option={e.moveId}
                          >
                            <input
                              type="checkbox"
                              checked={selectedSet.has(e.moveId)}
                              onChange={() => onChange(toggleMoveSelected(selection, e.moveId))}
                            />
                            <span data-i18n-data="move">{moveLabel(e.nameJa, e.code)}</span>
                            <StatusMark status={e.status} />
                          </label>
                        ))}
                      </div>
                    </fieldset>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      )}
    </section>
  );
}
