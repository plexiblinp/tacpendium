import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";

import Header from "@/components/Header";
import PageTitle from "@/components/PageTitle";
import CharacterSelector from "@/features/mycombo/components/CharacterSelector";
import { useConfig } from "@/features/config/useConfig";
import {
  useInvalidateRecipeCacheConsumers,
  usePresetAliases,
  usePresets,
  useRebuildRecipeCache,
  useUpdatePreset,
} from "@/features/preset/api";
import PresetAliasEditor from "@/features/preset/components/PresetAliasEditor";
import { presetDisplayName } from "@/features/preset/displayName";
import { presetErrorMessage } from "@/features/preset/errorMessage";

/**
 * collectDirtyAliases は「値が実際に変わった行」だけを抽出する。
 *
 * ★全件送らない。1 キャラ分でも最大 77 行あり、キャラを跨いで編集すると
 * 送信量が膨らむうえ、触っていない行まで UPDATE が走る。
 * 前後の空白は API 側でも落とすが、差分判定はここでも trim して行う
 * (空白だけの違いを「変更」と数えない)。
 */
export function collectDirtyAliases(
  edits: Record<number, string>,
  original: Map<number, string>,
): { moveId: number; aliasText: string }[] {
  const out: { moveId: number; aliasText: string }[] = [];
  for (const [key, value] of Object.entries(edits)) {
    const moveId = Number(key);
    const before = original.get(moveId);
    if (before === undefined) continue;
    if (value.trim() === before.trim()) continue;
    out.push({ moveId, aliasText: value });
  }
  return out;
}

/**
 * PresetEditPage はプリセット編集画面(DES-005 §5.11 / ルート /presets/:id/edit)。
 *
 * ★組み込みプリセットを開いた場合は読み取り専用で表示する。保護そのものは
 * サービス層が 403 で行っており(D-290)、ここは案内であって防御ではない。
 */
export default function PresetEditPage() {
  const { t } = useTranslation();
  const { id } = useParams<{ id: string }>();
  const presetId = Number(id);
  const navigate = useNavigate();

  const presetsQuery = usePresets();
  const configQuery = useConfig();
  const updateMutation = useUpdatePreset();

  const preset = useMemo(
    () => presetsQuery.data?.find((p) => p.id === presetId),
    [presetsQuery.data, presetId],
  );
  const readOnly = preset?.isBuiltin ?? false;
  const rebuildCache = useRebuildRecipeCache();
  const invalidateRecipeConsumers = useInvalidateRecipeCacheConsumers();

  const [characterId, setCharacterId] = useState<number | undefined>();
  useEffect(() => {
    if (characterId === undefined && configQuery.data) {
      setCharacterId(configQuery.data.defaults.characterId);
    }
  }, [characterId, configQuery.data]);

  const aliasesQuery = usePresetAliases(presetId, characterId);

  const [name, setName] = useState("");
  useEffect(() => {
    if (preset) setName(preset.name); // preset-name-raw: 編集の状態(利用者のプリセットの名前＝DB のまま)
  }, [preset]);

  // moveId → 編集中の値。★キャラを切り替えても保持する(キャラを跨いで
  // 編集してから 1 回で保存できるようにするため)。
  const [edits, setEdits] = useState<Record<number, string>>({});
  // moveId → 保存前の値。差分判定に使う。
  const [original, setOriginal] = useState<Map<number, string>>(new Map());

  // ★プリセットを跨いだら両方を捨てる。moveId はプリセット間で共通のため、
  // 持ち越すと別プリセットの値を baseline にして差分判定が狂う
  // (現行 UI は必ず一覧を経由するので該当遷移路は無いが、URL 直打ちで起こる)。
  useEffect(() => {
    setEdits({});
    setOriginal(new Map());
  }, [presetId]);
  useEffect(() => {
    if (!aliasesQuery.data) return;
    setOriginal((prev) => {
      const next = new Map(prev);
      for (const d of aliasesQuery.data) {
        if (!next.has(d.moveId)) next.set(d.moveId, d.aliasText);
      }
      return next;
    });
  }, [aliasesQuery.data]);

  const dirtyAliases = useMemo(
    () => collectDirtyAliases(edits, original),
    [edits, original],
  );
  const nameDirty = preset != null && name.trim() !== preset.name; // preset-name-raw: 変更の有無の照合
  const hasChanges = nameDirty || dirtyAliases.length > 0;

  const handleSave = () => {
    if (!preset) return;
    updateMutation.mutate(
      {
        id: preset.id,
        input: {
          ...(nameDirty ? { name: name.trim() } : {}),
          ...(dirtyAliases.length > 0 ? { aliases: dirtyAliases } : {}),
        },
      },
      {
        onSuccess: () => {
          // 保存できた分を「保存前の値」へ畳み、編集中の差分を消す。
          setOriginal((prev) => {
            const next = new Map(prev);
            for (const a of dirtyAliases) next.set(a.moveId, a.aliasText.trim());
            return next;
          });
          setEdits({});
          toast.success(t("preset.edit.toast.saved"));
        },
        onError: (err) =>
          toast.error(presetErrorMessage(err, t("preset.edit.error.saveFailed"))),
      },
    );
  };

  if (presetsQuery.isLoading) {
    return (
      <main className="min-h-screen bg-muted/40">
        <Header />
        <p className="p-6 text-sm text-muted-foreground">{t("common.loading")}</p>
      </main>
    );
  }

  if (!preset) {
    return (
      <main className="min-h-screen bg-muted/40">
        <Header />
        <div className="mx-auto max-w-5xl px-4 py-6">
          <p className="text-sm text-destructive">{t("preset.edit.notFound")}</p>
          <Link to="/presets" className="text-sm text-info underline">
            {t("preset.edit.backToPresetList")}
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-muted/40 text-foreground">
      <Header />
      <div className="mx-auto max-w-5xl px-4 py-6" data-page-width="fixed">
        <div className="mb-4 flex items-center justify-between">
          <PageTitle className="text-lg font-bold text-foreground">
            {t("preset.edit.title")}
          </PageTitle>
          {/* ★M44-05: 見出しが sr-only になっても右寄せを保つ(ml-auto)。 */}
          <Link to="/presets" className="ml-auto text-sm text-info underline">
            {t("preset.edit.backToList")}
          </Link>
        </div>

        {readOnly && (
          <p
            className="mb-4 rounded border border-warning-border bg-warning-subtle p-3 text-sm text-warning-subtle-foreground"
            data-testid="preset-readonly-notice"
          >
            {t("preset.edit.readOnlyNotice")}
          </p>
        )}

        {/* ★★M24-08 第 2 部 B: このプリセット 1 枚分の recipe_cache を作り直す。
            ★readOnly では抑止しない —— 組み込みこそこのボタンが要る。
              組み込みは PUT が 403 のため、エイリアス更新経由の再計算に乗せられず、
              ここを塞ぐと作り直す手段が無くなる(地上ダッシュの是正が配布後に直らない)。
            ★全プリセットをまとめて直したいときは 設定 → データ管理 のボタンを使う。 */}
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => {
              rebuildCache.mutate(preset.id, {
                onSuccess: () => {
                  invalidateRecipeConsumers();
                  toast.success(t("preset.edit.toast.rebuilt"));
                },
                onError: () => toast.error(t("preset.edit.toast.rebuildFailed")),
              });
            }}
            disabled={rebuildCache.isPending}
            data-testid="preset-cache-rebuild"
            className="rounded border border-input px-3 py-1.5 text-sm text-foreground hover:bg-muted disabled:opacity-50"
          >
            {rebuildCache.isPending ? t("preset.edit.rebuilding") : t("preset.edit.rebuild")}
          </button>
          <span className="text-xs text-muted-foreground">
            {t("preset.edit.rebuildHint")}
          </span>
        </div>

        <div className="mb-6 space-y-3 rounded border border-border bg-card p-4">
          <div>
            <label
              htmlFor="preset-name"
              className="mb-1 block text-sm font-medium text-foreground"
            >
              {t("preset.nameLabel")}
            </label>
            <input
              id="preset-name"
              type="text"
              // ★M51-02c: 組み込み(読み取り専用)だけ名前を画面の言語で出す(presetDisplayName)。
              //   編集できるのは利用者のプリセットであり、その名前は DB のまま(状態も DB の名前で持つ。
              //   言語を切り替えても編集中の名前を書き戻さない＝レビュー 中-3)。
              value={readOnly && preset ? presetDisplayName(preset, t) : name}
              readOnly={readOnly}
              disabled={readOnly}
              onChange={(e) => setName(e.target.value)}
              data-testid="preset-name-input"
              className="w-full max-w-md rounded border border-input bg-background px-3 py-2 text-sm disabled:bg-muted disabled:text-muted-foreground"
            />
          </div>
          <div>
            <span className="mb-1 block text-sm font-medium text-foreground">
              {t("preset.edit.baseLabel")}
            </span>
            <span className="text-sm text-muted-foreground" data-testid="preset-base-code">
              {preset.basePresetCode ?? "—"}
            </span>
            <p className="mt-1 text-xs text-muted-foreground">
              {t("preset.edit.baseNote")}
            </p>
          </div>
        </div>

        <div className="mb-4 flex flex-wrap items-end gap-3">
          <div>
            <span className="mb-1 block text-sm font-medium text-foreground">
              {t("preset.edit.characterLabel")}
            </span>
            <CharacterSelector
              selectedCharacterId={characterId ?? null}
              onChange={setCharacterId}
              ariaLabel={t("preset.edit.characterAria")}
            />
          </div>
          <div className="ml-auto flex items-center gap-2">
            {hasChanges && (
              <span className="text-xs text-info" data-testid="preset-dirty-count">
                {t("preset.edit.dirtyCount", { n: dirtyAliases.length + (nameDirty ? 1 : 0) })}
              </span>
            )}
            <button
              type="button"
              onClick={() => navigate("/presets")}
              className="rounded border border-input px-3 py-1.5 text-sm"
            >
              {t("common.cancel")}
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={readOnly || !hasChanges || updateMutation.isPending}
              className="rounded bg-info px-3 py-1.5 text-sm font-medium text-info-foreground hover:bg-info/90 disabled:opacity-50"
              data-testid="preset-save"
            >
              {updateMutation.isPending ? t("preset.edit.saving") : t("common.save")}
            </button>
          </div>
        </div>

        {aliasesQuery.isLoading && (
          <p className="text-sm text-muted-foreground">{t("preset.edit.aliasesLoading")}</p>
        )}
        {aliasesQuery.isError && (
          <p className="text-sm text-destructive">{t("preset.edit.aliasesFailed")}</p>
        )}
        {aliasesQuery.data && (
          <PresetAliasEditor
            details={aliasesQuery.data}
            edits={edits}
            readOnly={readOnly}
            onChange={(moveId, value) =>
              setEdits((prev) => ({ ...prev, [moveId]: value }))
            }
          />
        )}
      </div>
    </main>
  );
}
