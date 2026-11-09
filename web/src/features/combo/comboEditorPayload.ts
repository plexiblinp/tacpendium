// 保存の本文(POST ・PUT ・PATCH)と、重複検知(保存前 ・リアルタイム)の入力を、フォームの今の値から組む。
// 描画もフックも持たない(呼び手が毎回の描画の値を渡す)。
import type { CreateSetupInput } from "@/features/setup/types";

import type { BasicFieldsValue } from "./basicFieldsValue";
import { nullIfEmpty, parseOptFloat, parseOptInt } from "./comboEditorForm";
import { buildSituation, type CustomStateDef } from "./customStates";
import type { CheckDuplicateInput } from "./hooks/useCheckDuplicate";
import type {
  ComboDetail,
  CreateComboRequest,
  Step,
  UpdateMetadataRequest,
} from "./types";
import { isFormReadyForDuplicateCheck } from "./utils";

/** 保存の本文 ・重複検知の入力を組むときに読む、フォームの今の値。 */
export interface ComboEditorPayloadSource {
  mode: "new" | "edit" | "copy";
  initial?: ComboDetail;
  basic: BasicFieldsValue;
  steps: Step[];
  effectiveStarterMoveId: number | null;
  customStateDefs: CustomStateDef[];
  setupsToCreate: CreateSetupInput[];
}

/** 入力のたびに叩くリアルタイムの重複検知の入力。判定に要る欄がそろうまでは null(叩かない)。 */
export function buildRealtimeCheckInput(
  src: ComboEditorPayloadSource,
): CheckDuplicateInput | null {
  const { basic, effectiveStarterMoveId, steps, mode, initial } = src;
  if (
    !isFormReadyForDuplicateCheck({
      characterId: basic.characterId,
      starterMoveId: effectiveStarterMoveId,
      position: nullIfEmpty(basic.position),
      opponentStance: nullIfEmpty(basic.opponentStance),
      hitType: nullIfEmpty(basic.hitType),
      opponentSize: nullIfEmpty(basic.opponentSize),
      steps,
    })
  ) {
    return null;
  }
  return {
    characterId: basic.characterId,
    starterMoveId: effectiveStarterMoveId,
    position: nullIfEmpty(basic.position),
    opponentStance: nullIfEmpty(basic.opponentStance),
    hitType: nullIfEmpty(basic.hitType),
    opponentSize: nullIfEmpty(basic.opponentSize),
    starterMeaty: basic.starterMeaty,
    steps: steps.map((s, i) => ({
      stepOrder: i + 1,
      moveId: s.moveId ?? null,
      modifiers: s.modifiers,
    })),
    excludeComboId: mode === "edit" ? initial?.id : undefined,
  };
}

// ★★保存前チェック(M23-09)の入力は checkInput を流用しない。
//   checkInput は isFormReadyForDuplicateCheck で絞られており、状況 4 項が 1 つでも
//   空だと null になる——あれは「入力のたびに叩く」リアルタイム検知が未完成のフォームで
//   API を打たないための門であり、保存時の判定条件ではない。
//   ★流用すると、状況を空のまま保存したコンボでダイアログが出ないのに VAL-C14 だけが
//     保存後に出る(NULL 同士は一致するため)。⇒ 保存前と保存後で見えるものがずれる。
export function buildCheckDuplicateInput(
  src: ComboEditorPayloadSource,
): CheckDuplicateInput {
  const { basic, effectiveStarterMoveId, steps } = src;
  return {
    characterId: basic.characterId,
    starterMoveId: effectiveStarterMoveId,
    position: nullIfEmpty(basic.position),
    opponentStance: nullIfEmpty(basic.opponentStance),
    hitType: nullIfEmpty(basic.hitType),
    opponentSize: nullIfEmpty(basic.opponentSize),
    starterMeaty: basic.starterMeaty,
    steps: steps.map((s, i) => ({
      stepOrder: i + 1,
      moveId: s.moveId ?? null,
      modifiers: s.modifiers,
    })),
  };
}

export function buildCreatePayload(src: ComboEditorPayloadSource): CreateComboRequest {
  const { basic, effectiveStarterMoveId, steps, initial, customStateDefs, setupsToCreate } = src;
  return {
    characterId: basic.characterId,
    isDraft: basic.isDraft,
    damage: parseOptInt(basic.damage),
    starterMoveId: effectiveStarterMoveId,
    position: nullIfEmpty(basic.position),
    // ★★M37-01: 利用者が入れた値をそのまま送る。★ここで導出しない ——
    //   区分とマス数が食い違って届いた場合はサーバの normalizePositionAndMass が
    //   マス数を優先して position を導出し直す(指示書 §0.2)。
    startPositionMass: parseOptInt(basic.startPositionMass),
    carryDistanceMass: parseOptInt(basic.carryDistanceMass),
    opponentStance: nullIfEmpty(basic.opponentStance),
    hitType: nullIfEmpty(basic.hitType),
    opponentSize: nullIfEmpty(basic.opponentSize),
    // ★M37-07: 重複判定キーであるため POST / PUT にだけ載る。
    //   buildPatchPayload には**足さない**(識別キーを変える編集は PUT へ行く)。
    starterMeaty: basic.starterMeaty,
    driveAvailableAtStart: parseOptFloat(basic.driveAvailableAtStart),
    saAvailableAtStart: parseOptInt(basic.saAvailableAtStart),
    driveDamage: parseOptFloat(basic.driveDamage),
    saGaugeConsumed: parseOptInt(basic.saGaugeConsumed),
    driveGaugeConsumed: parseOptFloat(basic.driveGaugeConsumed),
    knockdownAdvantage: parseOptInt(basic.knockdownAdvantage),
    memo: nullIfEmpty(basic.memo),
    // M17-01: メディア 3 フィールド(空入力=null=クリア)。
    link: nullIfEmpty(basic.link),
    videoPath: nullIfEmpty(basic.videoPath),
    imagePath: nullIfEmpty(basic.imagePath),
    situation: buildSituation(initial?.situation, basic.customStates, customStateDefs) ?? null,
    okiOptions: basic.okiOptions,
    okiVerified: basic.okiVerified,
    tagIds: basic.tagIds,
    steps: steps.map((s, i) => ({
      stepOrder: i + 1,
      moveId: s.moveId ?? null,
      modifiers: s.modifiers,
    })),
    setups: setupsToCreate.length > 0 ? setupsToCreate : undefined,
  };
}

// 対象コンボを引数で受け取る。★既定値を置かない(M22-03 §4.4)。
//
// 旧実装は version: initial?.version ?? 0 だったが、combos.version は
// NOT NULL DEFAULT 1 であり 0 の行は生成経路が無い。⇒ 0 を送れば必ず版不一致になる。
// 既定値を 1 等へ差し替えるのは「必ず失敗する」を「静かに他人の編集を上書きしうる」
// に変えるため採らない。呼び出し側(proceedSave)が initial の存在を確かめた位置から
// 渡すことで、既定値そのものを不要にする。
export function buildPatchPayload(
  target: ComboDetail,
  src: ComboEditorPayloadSource,
): UpdateMetadataRequest {
  const { basic, customStateDefs } = src;
  return {
    version: target.version,
    // ★★M29-02 §2.4: 仮登録フラグを送る。
    //
    //   着手前はここに isDraft が無く、hasKeyChanges も isDraft を見ていなかった
    //   (= PUT にも回らない)。サーバは IsDraft == nil を「不変更」として扱うため、
    //   ★編集モードでトグルを切り替えて保存すると「保存しました」が出て詳細画面へ
    //   遷移するのに is_draft は 1 ビットも変わらなかった。
    //   ⇒ これは §0.1 の「成功の自動断定」そのものである。
    //
    //   ★トグルを消す案は採らない —— M24-12 / D-582 が編集モードにも置くと決めている
    //   (置き場は M48-02 で最上部から保存ボタンの行へ移った)。
    //   在る操作を消すのではなく、在る操作が効くようにする。
    //
    //   ★昇格(仮→本)はサーバ側の promoting 分岐が全検証を再実行するため、
    //   VAL-C15(本登録の必須欄)を正しく通る。
    isDraft: basic.isDraft,
    damage: parseOptInt(basic.damage),
    driveAvailableAtStart: parseOptFloat(basic.driveAvailableAtStart),
    saAvailableAtStart: parseOptInt(basic.saAvailableAtStart),
    driveDamage: parseOptFloat(basic.driveDamage),
    saGaugeConsumed: parseOptInt(basic.saGaugeConsumed),
    driveGaugeConsumed: parseOptFloat(basic.driveGaugeConsumed),
    knockdownAdvantage: parseOptInt(basic.knockdownAdvantage),
    // ★★M37-01: PATCH でもマス数 2 欄を送る(2026-09-13 開発者裁定で契約を拡張した)。
    //   ★これが無いと、編集モードでマス数・運び量だけを直したときに値が黙って落ちる。
    //   ★キーは常に送るため、null は「NULL クリア」の意味になる(CHANGE-043 と同じ)。
    startPositionMass: parseOptInt(basic.startPositionMass),
    carryDistanceMass: parseOptInt(basic.carryDistanceMass),
    memo: nullIfEmpty(basic.memo),
    // M17-01: メディア 3 フィールド。memo と同じく空入力=null 送信=NULL クリア(CHANGE-043 トライステート)。
    link: nullIfEmpty(basic.link),
    videoPath: nullIfEmpty(basic.videoPath),
    imagePath: nullIfEmpty(basic.imagePath),
    // CHANGE-043: presence-detection 下では null=NULL クリアが効く(キーは常に送るため不在にはならない)。
    // custom_states を全 off にすると buildSituation が undefined → null 送信で旧値がクリアされる。
    situation: buildSituation(target.situation, basic.customStates, customStateDefs) ?? null,
    okiOptions: basic.okiOptions,
    okiVerified: basic.okiVerified,
    tagIds: basic.tagIds,
  };
}
