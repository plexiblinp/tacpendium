import { useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import CharacterSelector from "@/features/mycombo/components/CharacterSelector";
import PresetSwitcher from "@/features/combo/components/PresetSwitcher";
import { usePresets } from "@/features/preset/api";
import { useTheme } from "@/hooks/useTheme";
import {
  DEFAULT_LANGUAGE,
  LANGUAGE_META,
  normalizeLanguage,
  selectLanguage,
  SUPPORTED_LANGUAGES,
} from "@/lib/language";
import { normalizeThemePreference } from "@/lib/theme";
import { useUpdateConfig } from "./useUpdateConfig";
import type { ConfigResponse } from "./types";

interface Props {
  config: ConfigResponse;
}

export default function SettingsSectionBasic({ config }: Props) {
  const { t, i18n } = useTranslation();
  const { data: presets } = usePresets();
  const updateConfig = useUpdateConfig();
  const theme = useTheme();

  const [characterId, setCharacterId] = useState(config.defaults.characterId);
  const [presetId, setPresetId] = useState(config.defaults.presetId);

  const handleSave = () => {
    updateConfig.mutate(
      { defaults: { characterId, presetId } },
      {
        onSuccess: (data) => {
          toast.success(
            data.restartRequired
              ? t("settings.basic.restartRequired")
              : t("settings.basic.saved"),
          );
        },
        onError: () => toast.error(t("settings.validationError")),
      },
    );
  };

  return (
    <section className="bg-card text-card-foreground rounded-lg shadow p-6">
      <h2 className="text-lg font-semibold mb-4">{t("settings.basic.heading")}</h2>

      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-foreground mb-1">
            {t("settings.basic.language")}
          </label>
          {/* M51-01: 選んだ言語は保存する(selectLanguage)。表示の値は normalizeLanguage で対応する言語へ寄せる(地域つきの値や未対応の値が来ても select と合わせるための守り)。 */}
          <select
            className="border border-input rounded px-3 py-1.5 text-sm bg-card text-card-foreground"
            data-testid="settings-language-select"
            value={normalizeLanguage(i18n.resolvedLanguage ?? i18n.language) ?? DEFAULT_LANGUAGE}
            onChange={(e) => {
              const lang = normalizeLanguage(e.target.value);
              if (lang) selectLanguage(i18n, lang);
            }}
          >
            {/* ★M51-02c: 言語名は各言語の自称で出す(ja の選択肢は英語の画面でも「日本語」＝no-japanese-in-en の例外)。lang を付け、英語の見張りからは data-i18n-data で外す。
                ★M51-03: 選択肢は言語の一覧から作る(ヘッダ ・ウィザードと同じ表＝LANGUAGE_META)。 */}
            {SUPPORTED_LANGUAGES.map((lang) => (
              <option key={lang} value={lang} lang={lang} data-i18n-data="language-name">
                {t(LANGUAGE_META[lang].labelKey)}
              </option>
            ))}
          </select>
        </div>

        {/* M50-01: 配色の 3 択(明るい ／ 暗い ／ OS に従う)。言語と同じく選んだ時点で反映 ・保存する(保存ボタンを経由しない)。 */}
        <div>
          {/* ★新しく書く行なので生の色ではなく意味の色で書く(M50-01 レビュー 中-1)。暗い配色から戻る操作そのものであり、
              生の白い地のままだと文字が --foreground(明るい)を継いで白地に白になる。 */}
          <label
            htmlFor="settings-theme-select"
            className="block text-sm font-medium text-foreground mb-1"
          >
            {t("settings.basic.theme")}
          </label>
          <select
            id="settings-theme-select"
            className="border border-input rounded px-3 py-1.5 text-sm bg-background text-foreground"
            data-testid="settings-theme-select"
            value={theme.preference}
            onChange={(e) => {
              const pref = normalizeThemePreference(e.target.value);
              if (pref) theme.setPreference(pref);
            }}
          >
            <option value="light">{t("settings.basic.themeLight")}</option>
            <option value="dark">{t("settings.basic.themeDark")}</option>
            <option value="system">{t("settings.basic.themeSystem")}</option>
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-foreground mb-1">
            {t("settings.basic.defaultCharacter")}
          </label>
          <CharacterSelector selectedCharacterId={characterId} onChange={setCharacterId} />
        </div>

        <div>
          {/* M48-04 追補: 設定画面からプリセット管理への導線は置かない(開発者の判断・2026-09-27)。
              ヘッダのナビ「プリセット管理」から行けるため。 */}
          <label className="block text-sm font-medium text-foreground mb-1">
            {t("settings.basic.defaultPreset")}
          </label>
          <PresetSwitcher
            presets={presets ?? []}
            selectedId={presetId}
            onChange={setPresetId}
          />
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handleSave}
            disabled={updateConfig.isPending}
            className="px-4 py-2 bg-info text-info-foreground rounded hover:bg-info/90 disabled:opacity-50 text-sm"
          >
            {t("settings.basic.save")}
          </button>
        </div>
      </div>
    </section>
  );
}
