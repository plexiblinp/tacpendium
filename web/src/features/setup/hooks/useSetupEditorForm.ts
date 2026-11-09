import { useEffect, useState } from "react";

import { dirtyKey } from "@/features/navigation-guard/dirty";
import { useUnsavedChangesGuard } from "@/features/navigation-guard/useUnsavedChangesGuard";

import type { SetupResponse, SetupResultCondition, SetupStepInput } from "../types";

/**
 * セットプレイの登録 ・編集画面の入力の状態(名前 ・説明 ・レシピ ・確認できた条件)を持つ。
 *
 * 読み込んだセットプレイ(編集)とコピー元(登録)を入力へ投入し、離脱ガードの基準値を採り直す。
 * 入力が基準値と違う間は離脱ガードを張る。保存が済んだら `markSaved` で基準値を今の入力へ合わせる。
 */
export function useSetupEditorForm(
  loaded: SetupResponse | undefined,
  copySource: SetupResponse | undefined,
) {
  const [name, setName] = useState<string | null>(null);
  const [description, setDescription] = useState<string | null>(null);
  const [steps, setSteps] = useState<SetupStepInput[]>([]);
  // M19-07 追補: 「確認できた条件」。新規登録時のみ入力でき、作成 API の
  // verifiedConditions として同一トランザクションで記録される。
  // 編集モードでは扱わない(DES-005 §5.6 = /setups/:id には置かない)。
  const [verifiedConditions, setVerifiedConditions] = useState<SetupResultCondition[]>([]);

  // ★★M24-04(CO-003): 離脱ガードの基準値。
  //   新規モードの初期値は空。編集モードは読み込んだセットプレイが初期値になるため、
  //   下の useEffect(hydrate)で採り直す——採り直さないと、読み込みが終わった瞬間に
  //   「入力が変わった」ことになり、何も触っていないのに確認が出る。
  // ★verifiedConditions を基準値では常に空にしている——同フィールドは新規登録時のみ
  //   入力でき（DES-005 §5.6 = 編集画面には置かない）、初期値も常に空だからである。
  //   ★現在値の側には含める。含めないと「成立条件だけを入れた」状態が dirty にならない。
  const [dirtyBaseline, setDirtyBaseline] = useState<string>(() =>
    setupDirtyKey(null, null, [], []),
  );

  useEffect(() => {
    if (loaded) {
      const loadedName = loaded.name ?? null;
      const loadedDescription = loaded.description ?? null;
      const loadedSteps = loaded.steps.map((s) => ({
        moveId: s.moveId ?? undefined,
        modifiers: s.modifiers ?? undefined,
      }));
      setName(loadedName);
      setDescription(loadedDescription);
      setSteps(loadedSteps);
      // ★読み込んだ値をそのまま基準値にする(編集モードの初期値)。
      setDirtyBaseline(
        setupDirtyKey(loadedName, loadedDescription, loadedSteps, []),
      );
    }
  }, [loaded]);

  // ★★M24-05(SM-011): コピー元を投入する。
  //   ★成立条件(verifiedConditions)は引き継がない——DES-005 §5.6 が
  //     「コピー時は成立条件を引き継がない(全セル未検証で開始)」と定めている。
  //     引き継ぐと、未検証のものが検証済みに見える。
  //   ★★投入したら基準値も採り直す。採らないと、読み込みが終わった瞬間に
  //     「入力が変わった」ことになり、何も触っていないのに離脱確認が出る
  //     (編集モードの hydrate と同じ罠である)。
  useEffect(() => {
    if (copySource) {
      const loadedName = copySource.name ?? null;
      const loadedDescription = copySource.description ?? null;
      const loadedSteps = copySource.steps.map((s) => ({
        moveId: s.moveId ?? undefined,
        modifiers: s.modifiers ?? undefined,
      }));
      setName(loadedName);
      setDescription(loadedDescription);
      setSteps(loadedSteps);
      setDirtyBaseline(
        setupDirtyKey(loadedName, loadedDescription, loadedSteps, []),
      );
    }
  }, [copySource]);

  const isUnsaved =
    setupDirtyKey(name, description, steps, verifiedConditions) !==
    dirtyBaseline;
  useUnsavedChangesGuard(isUnsaved);

  // ★★保存が成功したら dirty を落とす。落とさないと、保存が済んでいるのに
  //   離脱の確認が出る(そのうえ番人の履歴エントリが残るため遷移も空振りする)。
  //   ★ComboEditor 側と同じ要求である(指示書 §4.1 / CHANGE-137 判断 5)。
  const markSaved = () => {
    setDirtyBaseline(
      setupDirtyKey(name, description, steps, verifiedConditions),
    );
  };

  const handleFormChange = (
    changes: Partial<{ name: string | null; description: string | null }>,
  ) => {
    if ("name" in changes) setName(changes.name!);
    if ("description" in changes) setDescription(changes.description!);
  };

  return {
    name,
    description,
    steps,
    setSteps,
    verifiedConditions,
    setVerifiedConditions,
    markSaved,
    handleFormChange,
  };
}

// ★★M24-04(CO-003): 離脱ガード用の「いまの入力内容」のキー。
//   初回(新規)または読み込み完了時(編集)のキーを基準値として持ち、等しくなければ
//   「保存していない変更がある」。
// ★name / description は未入力を null、読み込み値を文字列で持つため、
//   空文字と null を同一視する dirtyKey に通す(そうしないと空欄を触るだけで dirty になる)。
function setupDirtyKey(
  name: string | null,
  description: string | null,
  steps: SetupStepInput[],
  verifiedConditions: SetupResultCondition[],
): string {
  return dirtyKey({ name, description, steps, verifiedConditions });
}
