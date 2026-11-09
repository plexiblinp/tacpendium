// コンボの登録 ・編集の画面が使う、フォームの値の純粋な関数(初期値 ・離脱ガードのキー ・入力の有無 ・
// 保存の結果から落とす警告 ・文字列の欄の読み替え)。描画もフックも持たない。
import {
  HIT_TYPE_NORMAL,
  HIT_TYPE_VALUES,
  OPPONENT_STANCE_ANY,
  type HitType,
} from "@/constants/combo-list";
import { isAdoptablePunishHitType } from "@/constants/punish";
import { VAL_C03_STARTER_MATCHES_STEP1 } from "@/constants/api-error";
import { dirtyKey } from "@/features/navigation-guard/dirty";
import type { CreateSetupInput, SetupSummary } from "@/features/setup/types";

import type { BasicFieldsValue } from "./basicFieldsValue";
import { parseSituationCustomStates } from "./customStates";
import type { Combo, ComboDetail, Step, ValidationResult } from "./types";

// ★★M27-02b(`P4M-009`): 消費ゲージ 2 欄の既定値(開発者指示 2026-09-03)。
//
// ★フォームの state は文字列である(BasicFieldsValue は全欄 string)。⇒ "0" を置く。
// ★2 か所(新規 / 既存の NULL)で使うため定数にする(CLAUDE.md §4 マジックストリング)。
const GAUGE_CONSUMED_DEFAULT = "0";

// ★fallbackCharacterId は必須である(M24-01 §4.1-5)。定数へのフォールバックは
//   既定キャラの解決関数 1 か所へ畳んであり、ここで second source of truth を作らない。
export function initialBasic(
  initial: ComboDetail | undefined,
  fallbackCharacterId: number,
  initialHitType?: HitType,
): BasicFieldsValue {
  if (!initial) {
    return {
      characterId: fallbackCharacterId,
      isDraft: false,
      damage: "",
      position: "",
      // ★★M37-01: マス数 2 欄の既定は空である。★消費ゲージのように "0" を既定に
      //   しないこと —— 未入力(null)を表現できる必要があり(指示書 §2.2-5)、
      //   "0" を既定にすると「編集画面を開いただけ」で 0 マスが全コンボへ書かれる。
      startPositionMass: "",
      carryDistanceMass: "",
      // M24-04(SM-093): 「状態はデフォルトで不問であるべき」。新規登録の既定は
      // 未指定(空文字)ではなく「不問」(= OPPONENT_STANCE_ANY)にする。
      // ★空文字と "any" は同じ扱いではない(保存時に NULL / "any" へ分かれる)。
      //   ⇒ これは表示だけの変更ではなく、以後の新規登録の保存値が変わる。
      opponentStance: OPPONENT_STANCE_ANY,
      // ★★★M38-01(射程 5): 新規登録の既定を「通常」(= HIT_TYPE_NORMAL)にした。
      //   ★着手前の既定は空文字であり、`withUnspecifiedFirst` が足した値域外の
      //     「不問」が選ばれた状態で開いていた(SUPP-001 §3.2 の値域に「不問」は無い)。
      //   ★★これは表示だけの変更ではない —— 以後の新規登録の保存値が
      //     NULL → "normal" へ変わる。`hit_type` は重複判定キーの 1 つである。
      //   ★確定反撃サーチ経由(initialHitType あり)は従来どおりそちらが勝ち、
      //     欄は `hitTypeLockedReason` で全数 disabled になる。
      //     ★M43-12(b): ただしそれはレシピを入れるまでの初期値であり、以後はレシピの始動技で決め直す
      //     (punishDerivedHitType)。
      hitType: initialHitType ?? HIT_TYPE_NORMAL,
      opponentSize: "",
      starterMeaty: false,
      driveAvailableAtStart: "",
      saAvailableAtStart: "",
      // ★★★M38-01 追補2(射程 4): 開始残量 2 欄は**空で始まり、空のまま保存できる**。
      //   ⇒ 空欄は NULL＝「不問」であり、画面では placeholder に「不問」と薄く出る。
      //   ★★消費 2 欄が `GAUGE_CONSUMED_DEFAULT = "0"` を先入れするのとは
      //     意図的に非対称である —— 「消費 0」は実在の多数派だが、開始残量に
      //     多数派の値は無い(キャラ・状況依存)。既定を入れると嘘の値が全コンボへ入る。
      driveDamage: "",
      // ★★M27-02b(`P4M-009`・開発者指示 2026-09-03): 消費ゲージ 2 欄は既定値 0 を
      //   あらかじめ入れておく。逐語＝「初期値として0をあらかじめテキストボックスに
      //   入れて置いて欲しい」。
      //
      // ★★★M38-01(射程 3): **根拠の半分が失効した。挙動は変えていない。**
      //   ★以下は失効した記述:「この 2 欄は必須化の対象であり、既定が空だと
      //     新規登録のたびに『消費なし』を手で打つことになる」——
      //     同 2 欄は VAL-C15 の必須から外れたため、空でも保存できる。
      //   ★★★残る根拠は開発者の逐語そのものであり、そちらは必須化と独立している。
      //     ⇒ 「消費 0」は実在の多数派であり、先入れは今も利用者の手数を減らす。
      //   ★★開始残量 2 欄に同じ先入れをしないのは意図的である ——
      //     あちらに多数派の値は無く(キャラ・状況依存)、既定を入れると嘘の値が
      //     全コンボへ書かれる。⇒ 代わりに「不問」を明示的に選ばせる。
      saGaugeConsumed: GAUGE_CONSUMED_DEFAULT,
      driveGaugeConsumed: GAUGE_CONSUMED_DEFAULT,
      knockdownAdvantage: "",
      memo: "",
      link: "",
      videoPath: "",
      imagePath: "",
      tagIds: [],
      customStates: {},
      okiOptions: [],
      // ★M27-02b: 新規は未検証から始まる。チェックに触れると自動で就く。
      okiVerified: false,
    };
  }
  return {
    characterId: initial.characterId,
    isDraft: initial.isDraft,
    damage: initial.damage == null ? "" : String(initial.damage),
    position: initial.position ?? "",
    // ★M37-01: null は "" へ(既存の数値欄と同じ流儀)。
    startPositionMass:
      initial.startPositionMass == null ? "" : String(initial.startPositionMass),
    carryDistanceMass:
      initial.carryDistanceMass == null ? "" : String(initial.carryDistanceMass),
    opponentStance: initial.opponentStance ?? "",
    // ★★★M38-01(射程 5): **編集は読込値のまま**である。ここを `?? HIT_TYPE_NORMAL`
    //   にしないこと —— `hit_type` が NULL の既存行を開いて保存しただけで値が
    //   "normal" へ化け、**重複判定キーが変わる**(指示書 §4.2)。
    //   ⇒ 空のまま渡し、`hitTypeOptionsFor` が末尾へ「(未指定)」を出して見せる。
    //   ★既存行を寄せるマイグレは作らない(2026-09-17 開発者裁定)。
    hitType: initial.hitType ?? "",
    opponentSize: initial.opponentSize ?? "",
    starterMeaty: initial.starterMeaty ?? false,
    driveAvailableAtStart:
      initial.driveAvailableAtStart == null
        ? ""
        : String(initial.driveAvailableAtStart),
    saAvailableAtStart:
      initial.saAvailableAtStart == null
        ? ""
        : String(initial.saAvailableAtStart),
    // ★★★M38-01 追補2(射程 4): 既存行の NULL は**空欄**として読み込まれ、
    //   placeholder の「不問」で意味が画面に出る(指示書 §0.2-4)。
    //   ★★着手前は `driveAvailableAtStartAny` という UI 専用 flag を立てて
    //     「不問」を別状態として持っていたが、**空欄そのものが不問になったので消えた**
    //     (2026-09-18 開発者裁定。区別する意味が無くなったため)。
    driveDamage:
      initial.driveDamage == null ? "" : String(initial.driveDamage),
    // ★★M27-02b: 既存コンボでも未入力(NULL)なら 0 を入れる。
    //   ★★これは表示だけの話ではない——**開いて保存すると「消費 0」が書き込まれる**。
    //
    // ★★★M38-01(射程 3): **根拠が失効した。挙動は射程外なので変えていない。**
    //   ★以下は失効した記述:「必須化した 2 欄を空のまま開くと保存が止まるため、
    //     開発者指示の『あらかじめ 0』を既存行にも適用する」——
    //     同 2 欄は必須から外れ、空のまま開いても保存は止まらなくなった。
    //   ⇒ いま残るのは「既存行の NULL を開いて保存すると 0 が書かれる」という
    //     副作用だけであり、それを正当化していた理由は消えている。
    //   ★★戻すか残すかは開発者の判断である(本サブの射程 5 件に無く、戻すと
    //     既存の運用が変わる)。⇒ 設計伝達レポート §4 の横断課題へ回した。
    saGaugeConsumed:
      initial.saGaugeConsumed == null
        ? GAUGE_CONSUMED_DEFAULT
        : String(initial.saGaugeConsumed),
    driveGaugeConsumed:
      initial.driveGaugeConsumed == null
        ? GAUGE_CONSUMED_DEFAULT
        : String(initial.driveGaugeConsumed),
    knockdownAdvantage:
      initial.knockdownAdvantage == null
        ? ""
        : String(initial.knockdownAdvantage),
    memo: initial.memo ?? "",
    link: initial.link ?? "",
    videoPath: initial.videoPath ?? "",
    imagePath: initial.imagePath ?? "",
    tagIds: initial.tags.map((t) => t.id),
    // round-trip: 既存 situation の custom_states を付与値 state へ復元(M11-01)。
    customStates: parseSituationCustomStates(initial.situation),
    okiOptions: initial.okiOptions ?? [],
    okiVerified: initial.okiVerified ?? false,
  };
}

// ★M43-10: 確定反撃サーチから渡る区分は、パニッシュカウンター版(isAdoptablePunishHitType＝両タブの区分。
//   M43-12 でインパクト始動の 2 値を足して 4 値)だけを受ける。
//   それ以外(通常版等)は未知の値と同じく捨て、プリフィルもロックもしない(新規の既定へ落ちる)。
//   ★採用の自動化はこれでは外れない——保存の後の採用は adoptsAfterCreate(opponentMoveId と
//   検索キャラの有無)で決まり、区分を見ない。⇒ 区分が PC 版でないまま保存しようとすると、
//   onSave の保存前の判定がコンボを作る前に止める(区分を判定できない採用を作らない)。
export function parsePunishHitType(value: string | undefined): HitType | undefined {
  return value != null &&
    (HIT_TYPE_VALUES as readonly string[]).includes(value) &&
    isAdoptablePunishHitType(value)
    ? (value as HitType)
    : undefined;
}

// ★★M24-04(CO-003): 離脱ガード用の「いまの入力内容」のキー。
//   初回描画時のキーを基準値として保持し、等しくなければ「保存していない変更がある」。
//
// ★★下の isFormDirty(CHANGE-036・キャラ変更確認用)とは別物である。混ぜないこと。
//   - isFormDirty …… 「ユーザー入力が何かあるか」。★編集モードでは初期状態と比べていない
//     ため常に真に近い。キャラを変えると入力が捨てられることを警告する用途に限る。
//   - formDirtyKey … 「初期値から変わったか」。編集モードでは読み込んだコンボが初期値になる。
//
// ★characterId は入れない(呼び出し側＝useComboEditorDirtyGuard の基準値のコメントを参照)。
export function formDirtyKey(
  basic: BasicFieldsValue,
  steps: Step[],
  setupsToCreate: CreateSetupInput[],
  linkedSetups: SetupSummary[],
): string {
  const { characterId: _characterId, ...rest } = basic;
  return dirtyKey({
    basic: rest,
    steps,
    setupsToCreate,
    // ★紐付けは id の集合だけを見る。SetupSummary の他の列はサーバ由来で、
    //   再取得のたびに入れ替わりうる(それは利用者の入力ではない)。
    linkedSetupIds: [...linkedSetups.map((s) => s.id)].sort((a, b) => a - b),
  });
}

// フォームに「ユーザー入力が何かあるか」(dirty)を判定する(CHANGE-036)。
// レシピ/束ねセットプレイ/既存セットプレイ紐付けのいずれかがあれば dirty。
// 基本情報は新規初期状態(characterId を除く)との差分で判定する。
// コピーモードは initialBasic(initial) で内容が投入済みのため、初回から dirty=true となる。
export function isFormDirty(
  basic: BasicFieldsValue,
  steps: Step[],
  setupsToCreate: CreateSetupInput[],
  linkedSetups: SetupSummary[],
): boolean {
  if (steps.length > 0 || setupsToCreate.length > 0 || linkedSetups.length > 0) {
    return true;
  }
  const pristine = initialBasic(undefined, basic.characterId);
  return JSON.stringify(basic) !== JSON.stringify(pristine);
}

// ★M43-13: [移動, 始動技, …] の形で保存したとき、保存の結果から VAL-C03(始動技 ≠ 1 手目)を落とす。
//   ★落とすのは VAL-C03 だけである。他の警告は残す(未知のコードが足されたときに画面が黙らないため)。
//   ★落とさないと警告つきの保存として編集画面に留まり、確定反撃サーチへ戻らない(handleSaveSuccess)。
export function dropAnchoredStarterWarning(data: Combo, anchored: boolean): Combo {
  if (!anchored || data.validations == null) return data;
  return { ...data, validations: dropAnchoredStarterIssue(data.validations, true) };
}

export function dropAnchoredStarterIssue(
  result: ValidationResult,
  anchored: boolean,
): ValidationResult {
  if (!anchored) return result;
  return {
    ...result,
    issues: result.issues.filter((i) => i.code !== VAL_C03_STARTER_MATCHES_STEP1),
  };
}

export function nullIfEmpty(s: string | null | undefined): string | null {
  if (s == null) return null;
  const t = s.trim();
  return t.length === 0 ? null : t;
}

export function parseOptInt(s: string): number | null {
  const t = s.trim();
  if (t.length === 0) return null;
  const n = Number(t);
  return Number.isFinite(n) ? Math.trunc(n) : null;
}

// C-11: drive_damage は小数許容のため truncate しない。
export function parseOptFloat(s: string): number | null {
  const t = s.trim();
  if (t.length === 0) return null;
  const n = Number(t);
  return Number.isFinite(n) ? n : null;
}
