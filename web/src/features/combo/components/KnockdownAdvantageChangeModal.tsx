import { useState } from "react";
import { useTranslation } from "react-i18next";

import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import type { SetupSummary } from "@/features/setup/types";

import type { SetupCarryOptionsInput } from "../types";

interface Props {
  open: boolean;
  linkedSetups: SetupSummary[];
  onConfirm: (options: SetupCarryOptionsInput) => void;
  onOpenChange: (open: boolean) => void;
}

export function KnockdownAdvantageChangeModal({
  open,
  linkedSetups,
  onConfirm,
  onOpenChange,
}: Props) {
  const { t } = useTranslation();
  const [mode, setMode] = useState<SetupCarryOptionsInput["mode"]>("carry_all");
  const [checkedIds, setCheckedIds] = useState<Set<number>>(
    () => new Set(linkedSetups.map((s) => s.id)),
  );

  const handleToggle = (id: number) => {
    setCheckedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const handleConfirm = () => {
    if (mode === "individual") {
      onConfirm({ mode, carrySetupIds: [...checkedIds] });
    } else {
      onConfirm({ mode });
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{t("comboEditor.knockdownCarry.title")}</DialogTitle>
          <DialogDescription>
            {t("comboEditor.knockdownCarry.description", { n: linkedSetups.length })}
          </DialogDescription>
        </DialogHeader>

        <RadioGroup
          value={mode}
          onValueChange={(v) => setMode(v as SetupCarryOptionsInput["mode"])}
          className="space-y-2"
        >
          <label className="flex items-center gap-2 text-sm">
            <RadioGroupItem value="carry_all" />
            {t("comboEditor.knockdownCarry.carryAll")}
          </label>
          <label className="flex items-center gap-2 text-sm">
            <RadioGroupItem value="unlink_all" />
            {t("comboEditor.knockdownCarry.unlinkAll")}
          </label>
          <label className="flex items-center gap-2 text-sm">
            <RadioGroupItem value="individual" />
            {t("comboEditor.knockdownCarry.individual")}
          </label>
        </RadioGroup>

        {mode === "individual" && (
          <ul className="max-h-48 space-y-1 overflow-y-auto rounded border border-border p-2">
            {linkedSetups.map((setup) => (
              <li key={setup.id}>
                <label className="flex items-center gap-2 text-sm">
                  <Checkbox
                    checked={checkedIds.has(setup.id)}
                    onCheckedChange={() => handleToggle(setup.id)}
                  />
                  <span>{setup.name ?? t("setup.candidate.fallbackName", { id: setup.id })}</span>
                  <span className="text-xs text-muted-foreground">
                    {t("setup.item.stepCount", { stepCount: setup.stepCount })}
                  </span>
                </label>
              </li>
            ))}
          </ul>
        )}

        <DialogFooter>
          <button
            type="button"
            className="rounded border border-input px-3 py-1.5 text-sm text-foreground hover:bg-muted/40"
            onClick={() => onOpenChange(false)}
          >
            {t("common.cancel")}
          </button>
          <button
            type="button"
            className="rounded bg-info px-3 py-1.5 text-sm text-info-foreground hover:bg-info/90"
            onClick={handleConfirm}
          >
            {t("comboEditor.knockdownCarry.confirm")}
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
