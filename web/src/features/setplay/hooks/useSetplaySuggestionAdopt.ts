import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useMutation } from "@tanstack/react-query";

import { ApiError } from "@/features/combo/api";
import type { Move } from "@/features/moves/types";
import { setupApi } from "@/features/setup/api/setupApi";
import type { CreateSetupInput, SetupResultCondition } from "@/features/setup/types";

import {
  buildAdoptedSetupName,
  buildFillerAdoptedSetupName,
  buildSafeJumpAdoptedSetupName,
} from "../adoptName";
import {
  buildSafeJumpSteps,
  findJumpForwardMoveId,
  listJumpAttackCandidates,
  type SafeJumpKind,
} from "../safeJump";
import type { SetplaySuggestion } from "../types";

interface Args {
  suggestion: SetplaySuggestion;
  comboId: number;
  characterId: number;
  displayName: (moveId: number, code: string) => string;
  safeJumpKind: SafeJumpKind | null;
  moves: readonly Move[];
  onAdopted: () => void;
}

/**
 * 提案の 1 行を「採用」する手順の状態(名前 ・ジャンプから出す技 ・確認できた条件 ・重複)と、
 * セットプレイの作成の呼び出しを持つ。
 */
export function useSetplaySuggestionAdopt({
  suggestion,
  comboId,
  characterId,
  displayName,
  safeJumpKind,
  moves,
  onAdopted,
}: Args) {
  const { t } = useTranslation();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState("");
  // M47-04: 安全飛びの採用で選ぶ「ジャンプから出す技」(null＝技を出さない)と、
  // 利用者が名前を書き換えたか(書き換えた後は技を選び直しても名前を上書きしない)。
  const [jumpAttackId, setJumpAttackId] = useState<number | null>(null);
  const [nameEdited, setNameEdited] = useState(false);
  const isSafeJump = safeJumpKind != null;
  const jumpAttackCandidates = useMemo(
    () => (isSafeJump ? listJumpAttackCandidates(moves) : []),
    [isSafeJump, moves],
  );
  const jumpForwardId = useMemo(() => findJumpForwardMoveId(moves), [moves]);
  const [duplicate, setDuplicate] = useState(false);
  // M19-03 §4.5: 「確認できた条件」。既定は全て未チェックで、チェックせずに採用できる。
  // 記録するのは成立(ok)のみ ——「使えたから登録する」動作であり、不成立の記録と note は
  // 後から項目10 側で行う。
  const [confirmed, setConfirmed] = useState<SetupResultCondition[]>([]);

  // ★★M24-05(SM-088): 規則そのものは変えていない。adoptName.ts へ切り出しただけである
  //   ——指示書 §5.1 が純粋関数テストを、§5.3 の破壊確認 3 が「止めると赤くなる」ことを
  //   求めており、インラインのままではどちらも書けなかった(＝成立が固定されない)。
  const safeJumpNameFor = (attackId: number | null) => {
    const attack = attackId == null ? undefined : moves.find((m) => m.id === attackId);
    return buildSafeJumpAdoptedSetupName(
      t(`setplay.safeJumpKind.${safeJumpKind}`),
      attack ? displayName(attack.id, attack.code) : null,
      t("setplay.safeJumpJumpOnly"),
      (vars) => t("setplay.adoptNameSafeJumpFormat", vars),
    );
  };
  // M47-04: 繋ぎだけ・安全飛びは別の書式(推測。adoptName.ts 参照)。重ね・汚連携は従来どおり。
  const generatedName = isSafeJump
    ? safeJumpNameFor(jumpAttackId)
    : suggestion.mode === "filler"
      ? buildFillerAdoptedSetupName(suggestion, displayName, (vars) =>
          t("setplay.adoptNameFillerFormat", vars),
        )
      : buildAdoptedSetupName(suggestion, displayName, (vars) =>
          t("setplay.adoptNameFormat", vars),
        );
  // 安全飛びの行は、保存するレシピ(繋ぎ ＞ 前ジャンプ ＞ 技)がサーバの採用済み判定
  // (繋ぎだけのレシピで数える)と一致しないため、採用済みの印を出さない(製造判断)。
  // 重複の保存は保存時の 409(VAL-S04)で守られる。
  const alreadyAdopted = isSafeJump ? false : suggestion.alreadyAdopted;
  const cannotSaveSafeJump = isSafeJump && jumpForwardId == null;

  const createMutation = useMutation({
    mutationFn: (input: CreateSetupInput) => setupApi.create(comboId, input),
    onSuccess: () => {
      setEditing(false);
      setDuplicate(false);
      onAdopted();
    },
    onError: (err) => {
      if (err instanceof ApiError && err.status === 409) {
        setDuplicate(true);
      }
    },
  });

  const startAdopt = () => {
    setJumpAttackId(null);
    setNameEdited(false);
    setName(isSafeJump ? safeJumpNameFor(null) : generatedName);
    setDuplicate(false);
    setConfirmed([]); // 既定は全て未チェック
    setEditing(true);
  };

  const confirmAdopt = () => {
    createMutation.mutate({
      characterId,
      name: name.trim(),
      description: null,
      // M47-04: 安全飛びは「繋ぎ ＞ 前ジャンプ ＞ 選んだ技(無ければ前ジャンプまで)」で保存する
      // (開発者の決定＝指示書 §9.4)。それ以外は提案のステップをそのまま保存する。
      steps:
        isSafeJump && jumpForwardId != null
          ? buildSafeJumpSteps(
              suggestion.steps.map((st) => st.moveId),
              jumpForwardId,
              jumpAttackId,
            )
          : suggestion.steps.map((st) => ({ moveId: st.moveId })),
      // チェックされたセルのみを成立(ok)として同送する。空配列でも採用できる。
      // 保存はセットプレイ作成(setups + setup_steps + combo_setups)と同一トランザクション
      // で行われる ——紐付けが作られる前に結果行は書かれない(§4.5)。
      // VerifiedConditionsField が SETUP_RESULT_CELLS 順で組むため並びは従来と同一。
      verifiedConditions: confirmed,
    });
  };

  const changeName = (value: string) => {
    setName(value);
    setNameEdited(true);
  };

  const changeJumpAttack = (value: string) => {
    const id = value === "" ? null : Number(value);
    setJumpAttackId(id);
    if (!nameEdited) setName(safeJumpNameFor(id));
  };

  const cancelAdopt = () => setEditing(false);

  return {
    editing,
    name,
    jumpAttackId,
    isSafeJump,
    jumpAttackCandidates,
    duplicate,
    confirmed,
    setConfirmed,
    alreadyAdopted,
    cannotSaveSafeJump,
    isPending: createMutation.isPending,
    isError: createMutation.isError,
    startAdopt,
    confirmAdopt,
    changeName,
    changeJumpAttack,
    cancelAdopt,
  };
}

/** 採用の手順のフックが返すもの(採用のパネルへそのまま渡す)。 */
export type SetplaySuggestionAdopt = ReturnType<typeof useSetplaySuggestionAdopt>;
