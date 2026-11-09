import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";

import Header from "@/components/Header";
import PageTitle from "@/components/PageTitle";
import { useConfig } from "@/features/config/useConfig";
import { useUpdateConfig } from "@/features/config/useUpdateConfig";
import {
  useCreatePreset,
  useDeletePreset,
  usePresets,
} from "@/features/preset/api";
import PresetCopyDialog from "@/features/preset/components/PresetCopyDialog";
import PresetDeleteConfirmDialog from "@/features/preset/components/PresetDeleteConfirmDialog";
import PresetListTable from "@/features/preset/components/PresetListTable";
import { presetDisplayName } from "@/features/preset/displayName";
import { useCurrentUser } from "@/features/user/CurrentUserProvider";
import { useUsers } from "@/features/user/useUsers";
import { presetErrorMessage } from "@/features/preset/errorMessage";
import { PRESET_TOTAL_LIMIT, type Preset } from "@/features/preset/types";

/**
 * PresetListPage はプリセット一覧画面(DES-005 §5.10 / ルート /presets)。
 *
 * M20-04 で新設。それまで /presets は router.tsx に定義が無く、Header の
 * リンクは disabled だった。
 */
export default function PresetListPage() {
  const { t } = useTranslation();
  const presetsQuery = usePresets();
  const configQuery = useConfig();
  // ★FR013 後半: 他の利用者が作ったプリセットは「見えるが編集できない」。
  // 誰のものかを示すために現在の利用者と一覧を引く(CHANGE-113 §3.10)。
  const { current } = useCurrentUser();
  const { data: users } = useUsers();
  const createMutation = useCreatePreset();
  const deleteMutation = useDeletePreset();
  const updateConfig = useUpdateConfig();

  const [copyBase, setCopyBase] = useState<Preset | null>(null);
  const [copyError, setCopyError] = useState<string | undefined>();
  const [deleting, setDeleting] = useState<Preset | null>(null);

  const presets = useMemo(() => presetsQuery.data ?? [], [presetsQuery.data]);
  const builtins = useMemo(() => presets.filter((p) => p.isBuiltin), [presets]);
  const customs = useMemo(() => presets.filter((p) => !p.isBuiltin), [presets]);
  const limitReached = presets.length >= PRESET_TOTAL_LIMIT;

  const currentPresetId = configQuery.data?.defaults.presetId;
  const sampleCharacterId = configQuery.data?.defaults.characterId;

  const handleCopySubmit = (name: string) => {
    if (!copyBase) return;
    setCopyError(undefined);
    createMutation.mutate(
      { basePresetCode: copyBase.code, name },
      {
        onSuccess: (created) => {
          setCopyBase(null);
          toast.success(t("preset.list.toast.created", { name: presetDisplayName(created, t) }));
        },
        onError: (err) =>
          setCopyError(presetErrorMessage(err, t("preset.list.error.createFailed"))),
      },
    );
  };

  const handleDeleteConfirm = () => {
    if (!deleting) return;
    deleteMutation.mutate(deleting.id, {
      onSuccess: () => {
        toast.success(t("preset.list.toast.deleted", { name: presetDisplayName(deleting, t) }));
        setDeleting(null);
      },
      onError: (err) =>
        toast.error(presetErrorMessage(err, t("preset.list.error.deleteFailed"))),
    });
  };

  const handleUse = (preset: Preset) => {
    updateConfig.mutate(
      { defaults: { presetId: preset.id } },
      {
        onSuccess: () => toast.success(t("preset.list.toast.madeDefault", { name: presetDisplayName(preset, t) })),
        onError: () => toast.error(t("preset.list.toast.setDefaultFailed")),
      },
    );
  };

  return (
    <main className="min-h-screen bg-muted/40 text-foreground">
      <Header />
      <div className="mx-auto max-w-5xl px-4 py-6" data-page-width="fixed">
        <div className="mb-4 flex items-center justify-between">
          <PageTitle className="text-lg font-bold text-foreground">
            {t("preset.list.title")}
          </PageTitle>
          {/* ★M44-05: 見出しが sr-only になっても右寄せを保つ(ml-auto)。 */}
          <span className="ml-auto text-xs text-muted-foreground" data-testid="preset-count">
            {t("preset.list.count", { n: presets.length, limit: PRESET_TOTAL_LIMIT })}
          </span>
        </div>

        {presetsQuery.isLoading && (
          <p className="text-sm text-muted-foreground">{t("common.loading")}</p>
        )}
        {presetsQuery.isError && (
          <p className="text-sm text-destructive">{t("preset.list.loadFailed")}</p>
        )}

        {limitReached && (
          <p
            className="mb-4 rounded border border-warning-border bg-warning-subtle p-3 text-sm text-warning-subtle-foreground"
            data-testid="preset-limit-notice"
          >
            {t("preset.list.limitNotice", { limit: PRESET_TOTAL_LIMIT })}
          </p>
        )}

        {presetsQuery.data && (
          <PresetListTable
            builtins={builtins}
            customs={customs}
            sampleCharacterId={sampleCharacterId}
            currentPresetId={currentPresetId}
            limitReached={limitReached}
            onCopy={(base) => {
              setCopyError(undefined);
              setCopyBase(base);
            }}
            onDelete={setDeleting}
            onUse={handleUse}
            isApplying={updateConfig.isPending}
            currentUserId={current?.id}
            ownerName={(userId) => users?.find((u) => u.id === userId)?.name}
          />
        )}

        <PresetCopyDialog
          open={copyBase != null}
          base={copyBase}
          onOpenChange={(open) => {
            if (!open) {
              setCopyBase(null);
              setCopyError(undefined);
            }
          }}
          onSubmit={handleCopySubmit}
          isSubmitting={createMutation.isPending}
          errorMessage={copyError}
        />

        <PresetDeleteConfirmDialog
          open={deleting != null}
          preset={deleting}
          isDefaultPreset={deleting != null && deleting.id === currentPresetId}
          onOpenChange={(open) => {
            if (!open) setDeleting(null);
          }}
          onConfirm={handleDeleteConfirm}
          isDeleting={deleteMutation.isPending}
        />
      </div>
    </main>
  );
}
