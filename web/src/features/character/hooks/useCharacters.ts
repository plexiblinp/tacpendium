import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";

import { characterDisplayName } from "@/lib/character-sort";
import { queryKeys } from "@/lib/query-keys";

import { characterApi, type Character } from "../api/characterApi";

export type { Character };

export const DEFAULT_GAME_ID = 1;

export function useCharacters(gameId: number = DEFAULT_GAME_ID) {
  return useQuery({
    queryKey: queryKeys.characters.list(gameId),
    queryFn: () => characterApi.list(gameId),
  });
}

/**
 * キャラの表示名を今の画面の言語で返す(M51-02a・`D-1208` #8)。
 * `en` は `name_en`(空なら `name_ja`)、それ以外は `name_ja`。
 * ★名前を選ぶ規則は `characterDisplayName`(`lib/character-sort.ts`)の 1 つだけ。ここで別の規則を書かない。
 * ★着手前は `nameJa` 固定だった(エディタ ・セットプレイ ・詳細のヘッダ ・一覧のアバターの 4 面が読む)。
 */
export function useCharacterName(
  characterId: number | null | undefined,
): string {
  const { data: characters } = useCharacters();
  const { i18n } = useTranslation();
  if (!characterId || !characters) return "";
  const character = characters.find((c) => c.id === characterId);
  return character ? characterDisplayName(character, i18n.language) : "";
}
