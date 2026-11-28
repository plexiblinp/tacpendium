import type { NavigateFunction } from "react-router-dom";
import type { TFunction } from "i18next";
import { toast } from "sonner";

import {
  materializeDamageDescription,
  materializeExistingDescription,
  materializeResultToastBehavior,
  punishHitTypeForGuard,
} from "@/constants/punish";
import type { PunishLockedLeadState } from "@/features/combo/lockedLead";

import {
  useAddPruning,
  useAddPunish,
  useDeleteStarterVerdict,
  useMaterialize,
  useRemovePunish,
  useSetStarterVerdict,
} from "../api";
import type { OpponentMoveNode, PunishTree as PunishTreeData, StarterNode } from "../types";
import {
  materializeErrorMessage,
  verdictClearErrorMessage,
  verdictErrorMessage,
} from "../materializeError";
import { buildPunishReturnUrl, type PunishReturnNode } from "../returnTarget";
import { noteOrNull } from "./punishTreeHelpers";

/**
 * 結果ツリーの行から呼ぶ操作(採否 ・pruning ・採用 ・変換の要求と、新規登録への遷移)をまとめる。
 *
 * 返す mutation は行の部品がそのまま呼ぶ(押せない状態の判定にも使う)。
 */
export function usePunishTreeActions({
  tree,
  guardType,
  starterNotes,
  navigate,
  t,
  moveSelection = null,
}: {
  tree: PunishTreeData;
  guardType: string;
  starterNotes: Record<string, string>;
  navigate: NavigateFunction;
  t: TFunction;
  /** ★M55-01: 相手の技の選択(query `moves` の値)。戻り先 URL に載せる。 */
  moveSelection?: string | null;
}) {
  const setVerdict = useSetStarterVerdict();
  const deleteVerdict = useDeleteStarterVerdict();
  const addPruning = useAddPruning();
  const addPunish = useAddPunish();
  const removePunish = useRemovePunish();
  const materialize = useMaterialize();

  const self = tree.selfCharacterId;
  const opp = tree.opponentCharacterId;
  // 戻り先(URL)。登録後・キャンセル時にこの位置へ復帰する(§4.5)。
  // ★M43-14: 成立ツリーからの新規登録では、出発したノードの目印も載せる(buildPunishReturnUrl)。
  // ★M43-15: 手動確認レーンの「登録して採用」も手動確認ノードの目印を載せる。

  const goNewCombo = (
    context: {
      opponentLabel: string;
      starterLabel?: string;
    },
    registration?: { opponentMoveId: number },
    // ★M43-12: 始動技がドライブインパクトなら、タブのインパクトの値を事前入力する(変換と同じ対応)。
    //   ★事前入力はレシピを入れるまでの初期値であり、エディタはレシピの始動技で決め直す(punishGuardType を渡す)。
    driveImpactStarter = false,
    // ★M43-13: 成立ツリーで選んだ始動技とレーン。エディタはレシピの先頭へ固定の手
    //   (ground＝[始動技] ／ dash ・jump＝[移動, 始動技])を入れてロックし、保存する始動技をその始動技にする。
    //   ★手動確認レーンの「登録して採用」は渡さない(始動技を持たない＝今までどおり固定しない)。
    lockedLead?: PunishLockedLeadState,
    // ★M43-14: 戻ったときに開くノード。
    // ★M43-15: 手動確認レーンも渡す(lane=manual ・相手技だけ)。
    returnNode?: PunishReturnNode,
  ) => {
    // 遷移先は既存の /combos/new(新 route を作らない)。キャラのみ文脈追従(CHANGE-039)。
    // punishContext は保存後のメッセージで「どの相手技/始動技向けか」を示すために渡す。
    navigate(`/combos/new?character=${self}`, {
      state: {
        punishReturn: buildPunishReturnUrl(self, opp, guardType, returnNode, moveSelection),
        punishContext: context,
        // 検索文脈から一意に決まる入力値は成立/手動レーンの両方で固定する。
        // opponentMoveId だけを手動レーンに限定し、自動採用の範囲は広げない。
        punishSelfCharacterId: self,
        hitType: punishHitTypeForGuard(guardType, driveImpactStarter),
        // ★M43-12(開発者の選択 (b)): タブも渡す。⇒ エディタはレシピの始動技(保存される始動技。
        //   ★M43-13 から dash ・jump では先頭の移動ではなく 2 手目)が
        //   ドライブインパクトかで、タブの通常 ／ インパクトの値へヒット種別を合わせ続ける。
        //   手動レーン(始動技が未定のまま移る)でも、インパクト始動ならインパクトの値で採用される。
        punishGuardType: guardType,
        ...(lockedLead ? { punishLockedLead: lockedLead } : {}),
        ...(registration
          ? {
              opponentMoveId: registration.opponentMoveId,
            }
          : {}),
      },
    });
  };

  // 始動技の採否トグル。押下中の verdict を再クリックすると未検証へ戻す(解除)。
  const toggleVerdict = (
    om: OpponentMoveNode,
    st: StarterNode,
    key: string,
    verdict: string,
  ) => {
    if (st.verdict === verdict) {
      deleteVerdict.mutate(
        {
          selfCharacterId: self,
          opponentMoveId: om.moveId,
          starterMoveId: st.moveId,
        },
        // ★M55-01: 失敗を理由つきのトーストで出す(以前は黙っていた)。楽観的な更新はしていない
        //   (成功で取り直すだけ)⇒ 失敗のとき画面は押す前のまま。
        { onError: (e) => toast.error(verdictClearErrorMessage(e, t)) },
      );
      return;
    }
    const raw = starterNotes[key] ?? st.note ?? "";
    setVerdict.mutate(
      {
        selfCharacterId: self,
        opponentMoveId: om.moveId,
        starterMoveId: st.moveId,
        verdict,
        note: noteOrNull(raw),
      },
      // ★M55-01: 同上。
      { onError: (e) => toast.error(verdictErrorMessage(e, t)) },
    );
  };

  // materialize(パニッシュカウンター版の生成)。FR301 既存一致時は生成されず既存へ導く
  // (エラー扱いにしない)。加算しなかった理由は文言で伝える(silent に 0 加算しない)。
  // ★M43-09: いま表示しているタブ(guardType)の種別で生成する。
  const doMaterialize = (comboId: number, opponentMoveId: number) => {
    materialize.mutate(
      { baseComboId: comboId, opponentMoveId, guardType },
      {
        onSuccess: (data) => {
          if (data.alreadyExisted) {
            toast.info(t("punish.toast.alreadyRegistered"), {
              description: materializeExistingDescription(data.adoptedExisting, t),
              action: {
                label: t("punish.toast.open"),
                onClick: () => navigate(`/combos/${data.comboId}`),
              },
            });
            return;
          }
          toast.success(t("punish.toast.materialized"), {
            ...materializeResultToastBehavior(data.damageSkipReason),
            description: materializeDamageDescription(
              data.damageAdded,
              data.damageSkipReason,
              t,
            ),
            action: {
              label: t("punish.toast.open"),
              onClick: () => navigate(`/combos/${data.comboId}`),
            },
          });
        },
        // ★★M31-01 レビュー(高-1): 理由を捨てない(PunishList と同じ 1 本を通す)。
        onError: (e) => toast.error(materializeErrorMessage(e, t)),
      },
    );
  };

  return { goNewCombo, toggleVerdict, doMaterialize, addPruning, addPunish, removePunish, materialize };
}
