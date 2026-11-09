import { useRef, useState } from "react";
import { X, ChevronDown } from "lucide-react";
import { useTranslation } from "react-i18next";

import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Input } from "@/components/ui/input";
import { useListboxKeyNav } from "@/hooks/useListboxKeyNav";
import { handleTextDragPointerDown } from "@/lib/text-drag-capture";
import type { Tag } from "@/types/tag";
import { useTagsForSelector } from "@/features/tag/hooks/useTagsForSelector";
import { tagDisplayName } from "@/features/tag/displayName";
import { UNSET_TAG_COLOR_FALLBACK } from "@/features/tag/constants/tagColorPalette";
import { TagBadgeList } from "./TagBadgeList";

interface TagSelectorProps {
  selectedTagIds: number[];
  onChange: (tagIds: number[]) => void;
  excludeCategories?: string[];
  disabled?: boolean;
  onCreateTag?: (name: string) => Promise<number | null>;
  creating?: boolean;
}

export function TagSelector({
  selectedTagIds,
  onChange,
  excludeCategories,
  disabled = false,
  onCreateTag,
  creating = false,
}: TagSelectorProps) {
  // ★M51-02a: 本部品の利用者はコンボ登録・編集エディタ 1 面だけであり、同面が i18n を通るように
  //   なったため、語(tag.selector.*)も画面の言語で引く(M24-07 では同面が直書きの日本語だったため
  //   jaLabel で日本語に固定していた)。★利用者のタグ名はデータであり訳さない。
  //   ★M51-02c: システムタグ(マイコンボの状態)だけは状態の語で出す(tagDisplayName)。
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  // ★★M27-02a(tag-field-keyboard-unreachable): 候補の矢印キー移動。
  //   実体は SearchableSelect と共有している(useListboxKeyNav)。
  //   ★本部品は SearchableSelect を使っていない別実装だが、キーボード操作だけは
  //     同じものを通す。⇒ 「キャラ選択では ↓ で候補へ入れるのにタグ欄では入れない」
  //     という同一画面内の非対称を作らない。
  const { listRef, handleListKeyDown } = useListboxKeyNav<HTMLUListElement>();
  const searchRef = useRef<HTMLInputElement>(null);

  const { filteredTags } = useTagsForSelector({ excludeCategories });

  const lowerSearch = search.toLowerCase();
  // ★M51-02c: 表示の名前(システムタグは状態の語)でも当たるようにする。新規作成の要否は DB の名前で見る(下)。
  const matchingTags = filteredTags.filter(
    (tag) =>
      tag.name.toLowerCase().includes(lowerSearch) ||
      tagDisplayName(tag, t).toLowerCase().includes(lowerSearch),
  );
  const showCreateOption =
    onCreateTag &&
    search.trim().length > 0 &&
    !filteredTags.some((tag) => tag.name.toLowerCase() === lowerSearch);

  function toggle(tag: Tag) {
    if (selectedTagIds.includes(tag.id)) {
      onChange(selectedTagIds.filter((id) => id !== tag.id));
    } else {
      onChange([...selectedTagIds, tag.id]);
    }
  }

  function remove(tagId: number) {
    onChange(selectedTagIds.filter((id) => id !== tagId));
  }

  async function handleCreate() {
    if (!onCreateTag) return;
    const name = search.trim();
    const newTagId = await onCreateTag(name);
    if (newTagId != null) {
      onChange([...selectedTagIds, newTagId]);
      setSearch("");
      // ★★作成すると showCreateOption が false になり、フォーカスが載っていた
      //   「新規登録」ボタンが unmount される。React はフォーカスを親へ戻さないので
      //   document.body へ落ち、以後 ↓ も Enter も候補へ届かなくなる。
      //   ⇒ 検索欄へ戻し、キーボードだけで続けて選べる状態を保つ。
      searchRef.current?.focus();
    }
  }

  const selectedTagObjects = filteredTags.filter((tag) =>
    selectedTagIds.includes(tag.id),
  );

  return (
    <div>
      <Popover open={open} onOpenChange={(o) => { setOpen(o); if (!o) setSearch(""); }}>
        <PopoverTrigger asChild>
          <button
            type="button"
            disabled={disabled}
            className="flex min-h-[2.25rem] w-full flex-wrap items-center gap-1 rounded border border-input bg-card px-2 py-1 text-left text-sm hover:border-muted-foreground disabled:cursor-not-allowed disabled:bg-muted/40"
          >
            {selectedTagObjects.length === 0 ? (
              <span className="text-muted-foreground">{t("tag.selector.placeholder")}</span>
            ) : (
              <TagBadgeList tags={selectedTagObjects} size="sm" />
            )}
            <ChevronDown className="ml-auto h-4 w-4 shrink-0 text-muted-foreground" />
          </button>
        </PopoverTrigger>
        <PopoverContent className="w-[var(--radix-popover-trigger-width)] p-0" align="start">
          <div className="border-b border-border p-2">
            <Input
              autoFocus
              type="text"
              placeholder={t("tag.selector.searchPlaceholder")}
              ref={searchRef}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={handleListKeyDown}
              // ★★M31-02 追補: 検索欄で始めたドラッグの文字選択が枠外で消える件の回避。
              //   実体は SearchableSelect と共有している(lib/text-drag-capture)。
              //   ★開発者が実機で確認して残っていた最後の 1 件である(2026-09-08)。
              onPointerDown={handleTextDragPointerDown}
            />
          </div>

          <ul
            ref={listRef}
            role="listbox"
            aria-multiselectable="true"
            onKeyDown={handleListKeyDown}
            className="max-h-48 overflow-y-auto"
          >
            {matchingTags.map((tag) => {
              const selected = selectedTagIds.includes(tag.id);
              return (
                <li key={tag.id}>
                  <button
                    type="button"
                    role="option"
                    aria-selected={selected}
                    onClick={() => toggle(tag)}
                    className={`flex w-full items-center gap-2 px-3 py-2 text-sm hover:bg-muted/40 ${
                      selected ? "font-semibold" : ""
                    }`}
                  >
                    <span
                      className="inline-block h-3 w-3 shrink-0 rounded-full"
                      style={{ backgroundColor: tag.color || UNSET_TAG_COLOR_FALLBACK }}
                    />
                    <span className="flex-1 text-left">{tagDisplayName(tag, t)}</span>
                    {selected && <span className="text-info">✓</span>}
                  </button>
                </li>
              );
            })}

            {matchingTags.length === 0 && !showCreateOption && (
              <li className="px-3 py-2 text-sm text-muted-foreground">
                {t("tag.selector.notFound")}
              </li>
            )}

            {showCreateOption && (
              <li>
                <button
                  type="button"
                  // ★「新規登録」行も候補列に含める——含めないと、検索して 0 件に
                  //   なったとき ↓ の行き先が無くなり、そこだけマウスが要る。
                  //   ★選べる対象ではないので aria-selected は常に false。
                  // ★★ただし作成中は候補列から外す。disabled な <button> は
                  //   フォーカスを受け取れないため、role="option" のまま残すと
                  //   「候補列に居るのに、進んでも何も起きない」場所になる
                  //   (この行が唯一の候補のとき ↓ が完全に無反応になる)。
                  role={creating ? undefined : "option"}
                  aria-selected={creating ? undefined : false}
                  disabled={creating}
                  onClick={handleCreate}
                  className="flex w-full items-center gap-2 px-3 py-2 text-sm text-info hover:bg-info-subtle disabled:text-muted-foreground"
                >
                  {creating
                    ? t("tag.selector.creating", { name: search.trim() })
                    : t("tag.selector.createNew", { name: search.trim() })}
                </button>
              </li>
            )}
          </ul>
        </PopoverContent>
      </Popover>

      {selectedTagObjects.length > 0 && !disabled && (
        <div className="mt-1 flex flex-wrap gap-1">
          {selectedTagObjects.map((tag) => (
            <button
              key={tag.id}
              type="button"
              onClick={() => remove(tag.id)}
              className="flex items-center gap-0.5 rounded bg-muted px-1.5 py-0.5 text-xs text-foreground hover:bg-secondary"
            >
              {tagDisplayName(tag, t)}
              <X className="h-3 w-3" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
