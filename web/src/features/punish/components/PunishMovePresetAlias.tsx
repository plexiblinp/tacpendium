import { useMemo } from "react";

import { useMoveAliasLookup } from "@/features/combo/hooks/useMoveAliasLookup";
import { resolveMoveLabel } from "@/features/combo/moveLabel";
import { useMovesByCharacter } from "@/features/moves/api";
import type { Move, MoveCategory } from "@/features/moves/types";

/**
 * 表記を添える技の分類(M48-08 / CHANGE-256)。
 * ★指示書 §4.5 の「特殊技・必殺技」＝`unique`・`special`。通常技や SA には添えない。
 */
const PRESET_ALIAS_CATEGORIES: ReadonlySet<MoveCategory> = new Set<MoveCategory>([
  "special",
  "unique",
]);

/**
 * 確定反撃の画面(サーチ・マイリスト)で、技名の横に既定のプリセットの表記を小さく添える(M48-08)。
 *
 * ★解決の規則は仮想コントローラの技ボタン・ステップ一覧と同じ(DES-005 §6.9 ＝ `useMoveAliasLookup`
 *   ＋ `resolveMoveLabel`)。表記が無い技・公式名と同じ表記・分類が対象外の技では何も出さない。
 * ★★既定のプリセットが公式表記(`official_ja_move`)のときは `useMoveAliasLookup` が null を返し、
 *   別名を取得しない。★技の一覧もそのときは取得しない(`useMovesByCharacter` へ id を渡さない)
 *   ⇒ 見た目・通信とも M48-08 以前と同じになる。
 * ★ノードの型は技の分類を持たないため、キャラの技の一覧を code で突き合わせて分類を得る(API は変えない)。
 *   ★キャッシュ(`queryKeys.moves.byCharacter`)は他の画面と共有する。
 */
export function PunishMovePresetAlias({
  characterId,
  code,
}: {
  characterId: number;
  code: string | null | undefined;
}) {
  const lookup = useMoveAliasLookup(characterId);
  const { data: moves } = useMovesByCharacter(lookup != null ? characterId : undefined);
  const byCode = useMemo(() => {
    const m = new Map<string, Move>();
    if (Array.isArray(moves)) for (const mv of moves) m.set(mv.code, mv);
    return m;
  }, [moves]);

  if (lookup == null || code == null) return null;
  const move = byCode.get(code);
  if (!move || !PRESET_ALIAS_CATEGORIES.has(move.category as MoveCategory)) return null;
  const { alias } = resolveMoveLabel(move, lookup);
  if (alias == null) return null;
  return (
    // ★font-normal: 親の技名(font-semibold / font-medium)の太さを継承させない(StepPresetAlias と揃える)。
    <span className="ml-2 text-xs font-normal text-muted-foreground" data-testid="punish-move-preset-alias">
      {alias}
    </span>
  );
}
