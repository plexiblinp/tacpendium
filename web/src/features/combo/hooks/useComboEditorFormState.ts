import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import type { HitType } from "@/constants/combo-list";
import { useCharacters } from "@/features/character/hooks/useCharacters";
import { useMovesByCharacter } from "@/features/moves/api";
import { useOrderedMoves } from "@/features/moves/moveOrderDictionary";
import type { CreateSetupInput, SetupSummary } from "@/features/setup/types";

import type { BasicFieldsValue } from "../basicFieldsValue";
import { initialBasic } from "../comboEditorForm";
import { parseCustomStateDefs } from "../customStates";
import { applyQuickCreateCarry, type QuickCreateCarry } from "../quickCreateCarry";
import {
  resolveLockedLead,
  respectsLockedLead,
  type PunishLockedLeadState,
} from "../lockedLead";
import type { ComboDetail, Step } from "../types";
import type { NumericFieldKey } from "../unreadableNumber";
import { useMoveAliasLookup } from "./useMoveAliasLookup";
import { useResolvedCharacterId } from "./useResolvedCharacterId";

interface Params {
  mode: "new" | "edit" | "copy";
  initial?: ComboDetail;
  initialCharacterId?: number;
  punishHitType: HitType | undefined;
  punishLockedLead: PunishLockedLeadState | null;
  /**
   * ★M56-03: 新規(initial なし)で仮登録の初期値を上書きする。省略時は今の既定(`initialBasic`)。
   *   コンボ一覧の簡易登録だけが true を渡す(§9.4-2 の決定)。
   */
  initialIsDraft?: boolean;
  /**
   * ★M59-01: 簡易登録の［詳細登録］から引き継いだ値(新規だけ)。あれば基本情報とレシピの初期値に使う。
   *   ★キャラは `?character=` と同じことを受け取る側(ComboEditorPage)が確かめてある。
   */
  quickCreateCarry?: QuickCreateCarry;
}

/**
 * フォームの値(基本情報 ・レシピ ・同時に登録するセットプレイ ・既存のセットプレイの紐付け)と、
 * 選択中のキャラの技 ・キャラ固有状態の定義を持つ。レシピを変える経路は setSteps の防壁を通る。
 */
export function useComboEditorFormState({
  mode,
  initial,
  initialCharacterId,
  punishHitType,
  punishLockedLead,
  initialIsDraft,
  quickCreateCarry,
}: Params) {
  // ★M59-01: 引き継ぎは新規のときだけ効く(編集 ・コピーでは捨てる)。
  const carry = mode === "new" && initial == null ? quickCreateCarry : undefined;
  // 新規モードの初期キャラ(M24-01 §4.1-4)。段 1 = ?character= の伝播値。
  // ★遅延初期化子で読んでよいのは config までである——App.tsx が GET /api/config の完了まで
  //   描画を止めるため、初回描画時点で config はキャッシュ済みである。
  // ★★ただしキャラ一覧(GET /api/games/:id/characters)はゲートされていない。初回描画時点では
  //   未取得であり、そのあいだ段 3b の実在検査はスキップされる(検査できないことを「不在」と
  //   読まないため＝defaultCharacter.ts)。⇒ 遅延初期化子で 1 回だけ読むと、config が実在しない
  //   キャラを指しているとき段 4 へ落ちないまま固定される(M24-01 レビュー 中-2)。
  //   一覧・マイコンボは毎描画で解決し直すため自己修復するが、本画面は修復しない。
  //   ⇒ 下の useEffect で「利用者がまだキャラに触れていないあいだ」だけ解決値を採り直す。
  const resolvedCharacterId = useResolvedCharacterId({
    urlCharacterId: initialCharacterId,
  });
  const [basic, setBasic] = useState<BasicFieldsValue>(() => {
    if (carry) return applyQuickCreateCarry(carry);
    const base = initialBasic(initial, resolvedCharacterId, punishHitType);
    return initial == null && initialIsDraft !== undefined ? { ...base, isDraft: initialIsDraft } : base;
  });
  // 利用者がキャラを選び直したか。★立ったら二度と自動採用しない
  //   ——dirty 判定は characterId を除いて行うため(isFormDirty)、
  //   「キャラだけ変えた」状態は dirty にならず、それだけでは守れない。
  const characterTouchedRef = useRef(false);
  useEffect(() => {
    if (mode !== "new") return; // 編集・コピーは initial.characterId が正である
    if (characterTouchedRef.current) return;
    if (initialCharacterId != null) return; // 段 1(URL 文脈)が在るなら解決済みで動かない
    setBasic((prev) =>
      prev.characterId === resolvedCharacterId
        ? prev
        : { ...prev, characterId: resolvedCharacterId },
    );
  }, [mode, initialCharacterId, resolvedCharacterId]);
  const [steps, setStepsState] = useState<Step[]>(() => carry?.steps ?? initial?.steps ?? []);

  // 選択中キャラの moves を取得。キャラ変更で characterId が変わると自動で再取得される。
  const movesQ = useMovesByCharacter(basic.characterId);
  // ★M43-13: 固定の手(技の一覧が届くまでは null)。始動技 ・移動の行が一覧に無ければ null のまま
  //   (固定しない＝今までどおり。全 32 キャラに行が在ることは着手前に実査した)。
  const lockedLead = useMemo(
    () =>
      punishLockedLead != null && movesQ.data != null
        ? resolveLockedLead(punishLockedLead, movesQ.data)
        : null,
    [punishLockedLead, movesQ.data],
  );
  // ★★ロックの最終防壁。レシピを変える経路はすべてここを通る(RecipeBuilder の onChange ・
  //   補足の保存 ・キャラ変更)。固定の手を崩す次の並びは捨てる——部品側で 1 つ経路が漏れても破れない。
  //   ★関数形の更新は使っていない(呼び出し側はすべて並びそのものを渡す)。
  const setSteps = (next: Step[]) => {
    if (lockedLead != null && !respectsLockedLead(next, lockedLead)) return;
    setStepsState(next);
  };
  // ★M48-02(CHANGE-247 h・P-55): 技の並び順の辞書(辞書の無いキャラは今の並び)。
  //   レシピ(仮想コントローラの全タブ・全技のプルダウン)とセットプレイ登録が受け取る。
  const orderedMoves = useOrderedMoves(basic.characterId, movesQ.data);
  // ★M44-04 追補: セットプレイ行のレシピ行を既定のプリセットの表記で出すための lookup。
  //   ★行(SetupInputRow)の中で引かないのは、行の床(`SetupInputRow.test.tsx`)が fetch を全面監視し
  //     (保存経路を叩かない＝fetch 0 回)、しかも QueryClientProvider を持たないためである。
  //     ⇒ 引くのはここ 1 か所で、行へは渡すだけ。
  const aliasLookup = useMoveAliasLookup(basic.characterId) ?? undefined;

  // 選択中キャラのキャラ固有状態定義(custom_states)を useCharacters の戻りから解決する(M11-01)。
  // 既存クエリ(queryKey ["characters",{gameId}])の戻りに customStates(raw 文字列)が含まれる。
  const { data: characters } = useCharacters();
  const customStateDefs = useMemo(
    () =>
      parseCustomStateDefs(
        characters?.find((c) => c.id === basic.characterId)?.customStates,
      ),
    [characters, basic.characterId],
  );
  const [setupsToCreate, setSetupsToCreate] = useState<CreateSetupInput[]>([]);
  // ★M65-01(VAL-C27): 数として読めない中身が残っている数値欄(unreadableNumber.tsx)。
  //   ★値(basic)には持たない——読めない中身は値ではなく、離脱ガードの比較 ・本文の組み立てに混ぜないため。
  //   ★報告の関数は同一性を保つ(欄の後始末が毎回走らないように)。
  const [unreadableNumbers, setUnreadableNumbers] = useState<ReadonlySet<NumericFieldKey>>(
    () => new Set(),
  );
  const reportUnreadableNumber = useCallback((key: NumericFieldKey, unreadable: boolean) => {
    setUnreadableNumbers((prev) => {
      if (prev.has(key) === unreadable) return prev;
      const next = new Set(prev);
      if (unreadable) next.add(key);
      else next.delete(key);
      return next;
    });
  }, []);
  const [linkedSetups, setLinkedSetups] = useState<SetupSummary[]>([]);

  return {
    basic,
    setBasic,
    characterTouchedRef,
    steps,
    setStepsState,
    setSteps,
    movesQ,
    lockedLead,
    orderedMoves,
    aliasLookup,
    customStateDefs,
    unreadableNumbers,
    reportUnreadableNumber,
    setupsToCreate,
    setSetupsToCreate,
    linkedSetups,
    setLinkedSetups,
  };
}
