import { useTranslation } from "react-i18next";

import { useCharacterName } from "@/features/character/hooks/useCharacters";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

interface Props {
  characterId: number;
  name: string | null;
  description: string | null;
  onChange: (changes: Partial<{ name: string | null; description: string | null }>) => void;
}

export function SetupBasicInfoForm({ characterId, name, description, onChange }: Props) {
  const { t } = useTranslation();
  const characterName = useCharacterName(characterId);

  return (
    <fieldset className="space-y-3 rounded-lg border border-input p-4">
      <legend className="px-2 text-sm font-semibold">{t("setup.basicInfo.legend")}</legend>

      <div className="space-y-1">
        <Label>{t("setup.basicInfo.character")}</Label>
        <p className="rounded border border-border bg-muted/40 px-3 py-1.5 text-sm text-foreground">
          {characterName || t("setup.basicInfo.characterUnselected")}
        </p>
      </div>

      <div className="space-y-1">
        {/* C-03: セットプレイ名を必須化(VAL-S06)。 */}
        <Label>
          {t("setup.basicInfo.name")}{" "}
          <span className="font-normal text-destructive">{t("setup.basicInfo.required")}</span>
        </Label>
        <Input
          type="text"
          value={name ?? ""}
          onChange={(e) => onChange({ name: e.target.value || null })}
          placeholder={t("setup.basicInfo.namePlaceholder")}
          required
          aria-required="true"
        />
        {(name == null || name.trim() === "") && (
          <p className="text-xs text-destructive">{t("setup.basicInfo.nameRequired")}</p>
        )}
      </div>

      <div className="space-y-1">
        <Label>
          {t("setup.basicInfo.description")}{" "}
          <span className="font-normal text-muted-foreground">{t("setup.basicInfo.optional")}</span>
        </Label>
        <Textarea
          rows={3}
          value={description ?? ""}
          onChange={(e) => onChange({ description: e.target.value || null })}
          placeholder={t("setup.basicInfo.descriptionPlaceholder")}
        />
      </div>
    </fieldset>
  );
}
