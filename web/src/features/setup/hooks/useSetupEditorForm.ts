import { useEffect, useRef, useState } from "react";

import { dirtyKey } from "@/features/navigation-guard/dirty";
import { useUnsavedChangesGuard } from "@/features/navigation-guard/useUnsavedChangesGuard";

import type { SetupResponse, SetupResultCondition, SetupStepInput } from "../types";

/**
 * セットプレイの登録 ・編集画面の入力の状態(名前 ・説明 ・レシピ ・確認できた条件)を持つ。
 *
 * 読み込んだセットプレイ(編集)とコピー元(登録)を、**その id で初めて届いたときに 1 度だけ**入力へ投入し、
 * 離脱ガードの基準値を採り直す。入力が基準値と違う間は離脱ガードを張る。保存が済んだら `markSaved` で
 * 基準値を今の入力へ合わせる。編集では、送る版(`baseVersion`＝開いたときの版)もここで持つ。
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

  // ★★M66-01 §4.1(別タブ): 送る版＝**開いたときの版**。取り直し(窓へ戻ったとき等)で進めない。
  //   ★旧は useSetupSave が live の loaded.version を送っていた。別のタブで先に保存された後に窓へ戻ると、
  //     取り直しで版だけが最新へ進み、409 を経ずに相手の保存を上書きできた(コンボの編集の M57-01 と同じ穴)。
  //   ⇒ 版を固定すれば 409 ⇒ 版の不一致のモーダル(DES-005 §5.9 ＝ §5.7 の競合の規則)にそのまま乗る。
  //   ★保存が済んだら応答の版へ進める(useSetupSave)。［読み込み直す］は location.reload なので最初から作り直す。
  const [baseVersion, setBaseVersion] = useState<number | undefined>(undefined);

  // ★★M66-01 §4.1: 投入は**その id で初めて届いたときに 1 度だけ**。取り直しで入れ直さない
  //   (入れ直すと保存していない入力が黙って上書きされ、基準値も戻って離脱ガードも外れる)。
  //   ★「マウント中に 1 度」ではなく「id ごとに 1 度」である——/combos/:comboId/setups/new と
  //     /setups/:setupId は同じ位置で本画面を描くため、重複のリンクで別のセットプレイへ移っても
  //     再マウントされない(useSetupSaveRejection の注記)。移った先では入れる必要がある。
  //   推測: フック ・ref の名前は本サブで決めた(指示書 §9.2)。
  const hydratedLoadedIdRef = useRef<number | null>(null);
  const hydratedCopyIdRef = useRef<number | null>(null);

  //   ★★対象が外れたら(登録へ移った等で loaded が undefined になったら)覚えた id を捨てる。捨てないと、
  //     編集 #N →［コピー］(登録)→ 重複のリンクで #N の編集へ戻ったときに、同じ id として入れ直さず、
  //     コピーで書いた入力が #N の編集画面に残る(M45-03 の E2E が検出)。⇒ 「開くごとに 1 度」である。
  //     ★取り直しの間は data が残る(react-query は取り直し中も前の data を返す)ため、ここには当たらない。
  useEffect(() => {
    if (!loaded) {
      hydratedLoadedIdRef.current = null;
      return;
    }
    if (hydratedLoadedIdRef.current !== loaded.id) {
      hydratedLoadedIdRef.current = loaded.id;
      const loadedName = loaded.name ?? null;
      const loadedDescription = loaded.description ?? null;
      const loadedSteps = loaded.steps.map((s) => ({
        moveId: s.moveId ?? undefined,
        modifiers: s.modifiers ?? undefined,
      }));
      setName(loadedName);
      setDescription(loadedDescription);
      setSteps(loadedSteps);
      setBaseVersion(loaded.version);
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
  //   ★★M66-01(開発者の決定＝本サブで直す): コピー元も id ごとに 1 度だけ入れる。窓へ戻ったときの
  //     取り直しでコピー元が新しい参照で届くと、変えた名前 ・足したステップが黙ってコピー元へ戻っていた。
  useEffect(() => {
    if (!copySource) {
      hydratedCopyIdRef.current = null;
      return;
    }
    if (hydratedCopyIdRef.current !== copySource.id) {
      hydratedCopyIdRef.current = copySource.id;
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
    baseVersion,
    setBaseVersion,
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
