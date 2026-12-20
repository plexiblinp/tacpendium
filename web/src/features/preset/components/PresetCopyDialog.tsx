import { useEffect, useState } from "react";
import { Trans, useTranslation } from "react-i18next";

import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { Translate } from "@/lib/translate";
import { presetDisplayName } from "../displayName";
import type { Preset } from "../types";

/**
 * defaultCopyName はコピー時の既定名。
 *
 * 「<ベース名> のコピー」とする(指示書 M20-04 §9.2-4 の推測で進めてよい事項)。
 * ★M69-01 で一度「<ベース名> の複製」へ改めたが、手動確認を受けた開発者の決定で「コピー」へ戻した
 *   (文字コピーの口がアイコンだけになり、語で見分ける必要が無くなったため)。
 * ★M51-02a: 文面は訳のキー(`preset.copyDialog.defaultName`)から translate(画面では t)で引く。
 *   ベース名はデータであり訳さない(en は「Copy of <ベース名>」)。
 * ★同名は VAL-P03 で弾かれるため、2 つ目のコピーでは利用者が名前を変える必要がある。
 * 既定値を機械的に連番化しないのは、名前は利用者が付けるものであり
 * 「コピー 2」のような機械名を既定にすると、そのまま残りやすいためである。
 */
export function defaultCopyName(base: Preset | null, translate: Translate): string {
  if (!base) return "";
  return translate("preset.copyDialog.defaultName", { name: presetDisplayName(base, translate) });
}

interface Props {
  open: boolean;
  base: Preset | null;
  onOpenChange: (open: boolean) => void;
  onSubmit: (name: string) => void;
  isSubmitting?: boolean;
  errorMessage?: string;
}

export default function PresetCopyDialog({
  open,
  base,
  onOpenChange,
  onSubmit,
  isSubmitting,
  errorMessage,
}: Props) {
  const { t } = useTranslation();
  const [name, setName] = useState("");

  // ★既定名は今の言語で作る(M51-02a)。
  useEffect(() => {
    if (open) setName(defaultCopyName(base, t));
  }, [open, base, t]);

  const trimmed = name.trim();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("preset.copyDialog.title")}</DialogTitle>
        </DialogHeader>

        <div className="space-y-3">
          <p className="text-sm text-muted-foreground">
            <Trans
              i18nKey="preset.copyDialog.body"
              // ★名前は values ではなく子として渡す(レビュー 中-1)。values に入れると補間後の
              //   文字列が HTML として解析され、名前に含まれるタグが要素になる(escapeValue: false)。
              components={{ name: <span className="font-medium">{base ? presetDisplayName(base, t) : ""}</span> }}
            />
          </p>

          <div>
            <label
              htmlFor="preset-copy-name"
              className="block text-sm font-medium text-foreground mb-1"
            >
              {t("preset.nameLabel")}
            </label>
            <input
              id="preset-copy-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded border border-input bg-background px-3 py-2 text-sm"
              data-testid="preset-copy-name-input"
            />
          </div>

          {errorMessage && (
            <p className="text-sm text-destructive" data-testid="preset-copy-error">
              {errorMessage}
            </p>
          )}
        </div>

        <DialogFooter>
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="rounded border border-input px-3 py-1.5 text-sm"
          >
            {t("common.cancel")}
          </button>
          <button
            type="button"
            onClick={() => onSubmit(trimmed)}
            disabled={trimmed === "" || isSubmitting}
            className="rounded bg-info px-3 py-1.5 text-sm font-medium text-info-foreground hover:bg-info/90 disabled:opacity-50"
            data-testid="preset-copy-submit"
          >
            {t("preset.copyDialog.create")}
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
