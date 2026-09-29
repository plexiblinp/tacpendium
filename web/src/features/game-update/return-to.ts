// 影響コンボの専用画面(DES-005 §5.19b)へ戻すための出発点の受け渡し(M28-02c / M48-03 #7)。
//
// ★仕組みは location.state の returnTo だけである(既存の punishReturn と同じ)。履歴の形は変えない。
//   ComboEditor は returnTo を読み、保存後にそこへ遷移する。
// ★★M48-03 #7: ［詳細］→ 編集 で保存したときも専用画面へ戻す(表示ではなく動きを揃える)。
//   ⇒ 専用画面から詳細へ入るリンクにも同じ state を付け、詳細画面はそれを編集のリンクへ引き継ぐ。
//   ★専用画面を経由しない詳細 → 編集は今のまま(state を持たない＝コンボ詳細へ戻る)。

/** 影響コンボの専用画面のパス(router.tsx の Route と同じ)。 */
export const GAME_UPDATE_COMBOS_PATH = "/game-update/combos";

export interface GameUpdateReturnState {
  returnTo: typeof GAME_UPDATE_COMBOS_PATH;
}

/** 専用画面から開いたときだけ、戻り先の state を返す。 */
export function gameUpdateReturnState(
  fromGameUpdate: boolean,
): GameUpdateReturnState | undefined {
  return fromGameUpdate ? { returnTo: GAME_UPDATE_COMBOS_PATH } : undefined;
}

/**
 * 詳細画面が受け取った location.state から、編集へ引き継ぐ戻り先を取り出す。
 * ★専用画面のパスだけを通す(任意の文字列を編集画面の遷移先へ流さない)。
 */
export function readGameUpdateReturnState(state: unknown): GameUpdateReturnState | undefined {
  const returnTo = (state as { returnTo?: unknown } | null)?.returnTo;
  return returnTo === GAME_UPDATE_COMBOS_PATH ? { returnTo } : undefined;
}
