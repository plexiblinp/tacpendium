// コンボ詳細のレシピのプリセットの選択(M58-01 で ComboDetailRecipe から切り出した)。
//
// ★初期選択: official_ja_move を優先(M1-02 でエイリアス投入済み)。なければプリセットの先頭を選ぶ。
// ★★選択は保存しない(着手前と同じ。ページを開くたびに初期選択へ戻る)。

import { useEffect, useState } from "react";

import { usePresets } from "@/features/preset/api";
import { BUILTIN_PRESET_CODES } from "@/features/preset/types";

export function useDetailRecipePreset() {
  const presetsQuery = usePresets();
  const [presetId, setPresetId] = useState<number | undefined>(undefined);

  useEffect(() => {
    if (presetId !== undefined) return;
    if (!presetsQuery.data || presetsQuery.data.length === 0) return;
    const officialJa = presetsQuery.data.find(
      (p) => p.code === BUILTIN_PRESET_CODES.officialJaMove,
    );
    setPresetId(officialJa?.id ?? presetsQuery.data[0].id);
  }, [presetsQuery.data, presetId]);

  return { presetId, setPresetId };
}
