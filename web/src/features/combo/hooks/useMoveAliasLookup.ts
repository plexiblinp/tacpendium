import { useMemo } from "react";

import { useConfig } from "@/features/config/useConfig";
import { usePresetAliases, usePresets } from "@/features/preset/api";
import { BUILTIN_PRESET_CODES } from "@/features/preset/types";

import type { AliasLookup } from "../moveLabel";

/**
 * 設定の既定のプリセット(`defaults.presetId`)の表記を moveId で引く関数を返す(M44-04 / CHANGE-241)。
 * ★既定のプリセットの表記を出す面が使う(M44-04 で仮想コントローラ ・ステップ一覧 ・上部のレシピ行。
 *   その後に確定反撃サーチ ・セットプレイ自動提案〔M54-02〕ほかが加わった。今の使い手は呼び出しを grep する)。
 *
 * ★★返り値が null のときは「表記を出さない(技名だけ＝従来どおり)」を意味する。次の場合に null になる:
 *   - 既定が組み込みの `official_ja_move`(初期値)である
 *     ⇒ `nameJa` がそのまま同じ表記であり、別名の取得そのものを省く(通信も増えない)。
 *   - 設定・プリセット一覧・当該プリセットの別名のいずれかが読み込み中／取得失敗、
 *     または基のプリセットの別名が読み込み中
 *     ⇒ 表記が一瞬遅れて出るだけで、押したときに入る技は変わらない。
 *   ★基の別名の取得が失敗したときは null にせず、当該プリセットの表記だけで引く。
 * ★解決の順は DES-004 §5.3: 当該プリセット → `base_preset_code` のプリセット。
 *   その先(official_ja_move → code)は呼び出し側の `nameJa ?? code` が持つ。
 * ★queryKey は既存の `queryKeys.presets.aliases`(`usePresetAliases`)を共有する。
 *   ⇒ プリセット編集画面の保存が `presets` を前方一致で無効化すれば、ここも追随する。
 */
export function useMoveAliasLookup(characterId: number): AliasLookup | null {
  const { data: config } = useConfig();
  const { data: presetsData } = usePresets();
  // ★配列でない応答(想定外の形)は「表記なし」として扱い、画面を落とさない。
  //   ★製品の API は常に配列を返すため、利用者の画面では起きない。**テストのモックの形への防御**
  //     である —— M44-04 追補で ComboEditor もこのフックを呼ぶようになり、全 URL に同じ応答を返す
  //     既存テスト(`ComboEditor.preSaveDuplicate.test.tsx`)が配列以外を返して落ちたため足した。
  const presets = Array.isArray(presetsData) ? presetsData : undefined;
  const presetId = config?.defaults?.presetId;
  const preset = presets?.find((p) => p.id === presetId);
  const active =
    preset != null && preset.code !== BUILTIN_PRESET_CODES.officialJaMove;
  const base =
    active && preset.basePresetCode != null
      ? presets?.find((p) => p.code === preset.basePresetCode)
      : undefined;
  // ★基が official_ja_move なら取らない(`nameJa` と同じ段であり二重に引くだけになる)。
  const baseActive =
    base != null && base.code !== BUILTIN_PRESET_CODES.officialJaMove;

  const primary = usePresetAliases(active ? preset.id : undefined, characterId);
  const fallback = usePresetAliases(
    baseActive ? base.id : undefined,
    characterId,
  );

  return useMemo(() => {
    if (!active || !Array.isArray(primary.data)) return null;
    // ★基の取得を待つのは「読み込み中」の間だけ。★基の取得が**失敗**しても、当該プリセットの
    //   表記は出す(基は当該に無い技を埋めるだけの段であり、巻き添えで全部を公式名へ戻さない)。
    if (baseActive && fallback.data == null && !fallback.isError) return null;
    const map = new Map<number, string>();
    // ★当該プリセットが基より優先する(後から上書きする)。★空の表記は「無い」と同じに扱う。
    const baseRows = Array.isArray(fallback.data) ? fallback.data : [];
    for (const a of [...baseRows, ...primary.data]) {
      if (a.aliasText !== "") map.set(a.moveId, a.aliasText);
    }
    return (moveId: number) => map.get(moveId);
  }, [active, baseActive, primary.data, fallback.data, fallback.isError]);
}
