// 物理入力の層が外へ出す型と、層の中で共有する定数。
//
// ★入口のファイル（`PhysicalInputProvider.tsx`）から export し直している。外のファイルは入口から
//   import すること（本ファイルのパスを直接指さない）。

import type { NumpadDirection } from "@/features/combo/inputResolutionStage2";
import type { PhysicalInputActionKind } from "@/features/gamepad/shortcut";
import type { StepCandidate } from "@/features/gamepad/stepDetection";
import { ATTACK_BUTTONS } from "@/features/gamepad/types";
import type {
  GamepadProfile,
  GamepadSnapshot,
  LogicalButton,
} from "@/features/gamepad/types";
import type { GamepadConnectionStatus } from "@/features/gamepad/useGamepadPolling";
import type { ProfileSource } from "@/features/gamepad/useGamepadProfiles";
import type { KeyboardBindings } from "@/features/keyboard/types";

/** いま押されている論理ボタンと方向（点灯の状態源。★確定したステップではない）。 */
export interface HeldInput {
  /** 押されている攻撃・マクロボタン。方向は含まない。 */
  buttons: LogicalButton[];
  /** 現在の方向（SOCD 解決済み）。未入力なら `direction_neutral`。 */
  direction: LogicalButton;
}

export const EMPTY_HELD: HeldInput = { buttons: [], direction: "direction_neutral" };

/**
 * コマンド技入力モードで確定した 1 件（M21-06 §4.1-5）。
 *
 * ★**判定窓を通っていない。** 溜まった方向列と、確定の契機になった攻撃ボタンだけを持つ。
 *   解決（前方一致 ＋ 最長一致）は受け手の面が行う——provider は解決を持たない
 *   （入口のファイル `PhysicalInputProvider.tsx` の冒頭の方針。`DES-005` §6.4.3 の項目 1 と同じ線）。
 */
export interface MotionCandidate {
  kind: "motion";
  /** 溜まった方向列（押された順）。 */
  directions: readonly NumpadDirection[];
  /**
   * 確定の契機になった攻撃ボタン。
   *
   * ★**モードを抜けたときに捨てた列は `null` である。** 黙って消さずに受け手へ渡し、
   *   読取表示に出すためにある（`E-84`／§4.1-7）。
   */
  button: LogicalButton | null;
  at: number;
}

/** 受け手が受け取る候補。★モードの有無で 2 形あるが、**配送チャネルは 1 本のままである**。 */
export type PhysicalInputCandidate = StepCandidate | MotionCandidate;

/** モードで確定した候補か。★`StepCandidate` は `kind` を持たない。 */
export function isMotionCandidate(
  candidate: PhysicalInputCandidate,
): candidate is MotionCandidate {
  return "kind" in candidate && candidate.kind === "motion";
}

/** 確定したステップ候補の受け取り口。★受け手の面にだけ呼ばれる。 */
export type StepCandidateHandler = (candidate: PhysicalInputCandidate) => void;

/**
 * コマンド技入力モードの状態（M21-06 §4.1）。★読取表示がそのまま出す。
 *
 * ★**時間で切れない**（§4.1-3）。本状態にタイマーを持たせないこと——持たせた瞬間に
 *   「非常にゆっくりな入力でも解決される」という要件そのものが壊れる。
 *   `ShortcutState`（前置き）は 2 秒で自動解除されるが、**あれとは別物である。**
 */
export interface CommandModeState {
  active: boolean;
  /** いま溜まっている方向列。★画面に出す（§4.1-6）。 */
  directions: readonly NumpadDirection[];
}

export const IDLE_COMMAND_MODE: CommandModeState = { active: false, directions: [] };

/**
 * 確定の契機になりうるボタン（M21-06 §4.1-5）。
 *
 * ★**攻撃 6 ボタンだけである。** マクロ（DI / DP / 投げ）と操作用の前置きは含めない——
 *   索引のコマンドは「方向列 ＋ 攻撃ボタン 1 つ」の形で持たれており、マクロで確定させても
 *   一致する候補が無い（`commandMotion.ts` の `participates` と対になる制約）。
 * ★`ATTACK_BUTTONS`（`gamepad/types.ts`）から作る。**第 2 の一覧を書かない**（`E-76`）。
 */
export const ATTACK_BUTTON_SET: ReadonlySet<string> = new Set(ATTACK_BUTTONS);

/**
 * ショートカット操作 1 件（M21-04）。★確定したステップ候補と**同じ調停**で受け手 1 面へ配送する。
 *
 * ★**operation はすべて受け手の面が実行する**（削除・保存・修飾のいずれも既存の画面側の導線）。
 *   provider は「どの操作を起こすか」を決めて配送するだけで、判定層へは効かせない。
 */
export interface PhysicalInputActionEvent {
  action: PhysicalInputActionKind;
}

/** ショートカット操作の受け取り口。★受け手の面にだけ呼ばれる。 */
export type PhysicalInputActionHandler = (event: PhysicalInputActionEvent) => void;

/** 前置き（ショートカット）の状態。★読取表示がそのまま出す。 */
export interface ShortcutState {
  /** いま前置き中か（次に押したボタンが操作になる）。 */
  active: boolean;
  /** 前置きボタンが登録されているか。false なら §4.4-3 の「割り当てが無い」状態。 */
  available: boolean;
}

export const IDLE_SHORTCUT: ShortcutState = { active: false, available: false };

/**
 * キーボード側の状態（M21-05）。
 *
 * ★**`registered` が false は「未登録」であって「異常」ではない**（§4.1-4）。キーボードは
 *   既定の割当を持たないため、登録するまで 1 つも入力できない。これは失敗ではなく状態として
 *   利用者へ出す（`KeyboardStatusControl`）。
 */
export interface KeyboardInputState {
  bindings: KeyboardBindings;
  /** 技側の割当が 1 つでもあるか。 */
  registered: boolean;
  saveBindings: (bindings: KeyboardBindings) => boolean;
  clearBindings: () => void;
  /**
   * 登録中か。★true の間、通常のキーボード入力は止まる。
   *
   * ★これが無いと、登録ダイアログでキーを押すたびに**同時に技が入る**（登録画面を開いたまま
   *   レシピにステップが積まれる）。登録は「キーを技へ写す」作業そのものであるため、
   *   その最中だけは写しを止める必要がある。
   */
  capturing: boolean;
  /**
   * 登録中であることを申告する。★**面ごとの id で申告する**（`ownerId` の調停と同じ形）。
   *
   * ★**単一の boolean にしてはならない。** 入力面は同時に複数マウントされ（レシピ節 ＋
   *   セットプレイ行ごと）、面ごとに登録ダイアログを持つ。単一 boolean だと、
   *   **ダイアログを開いている最中に別の入力面がマウントされただけで、その面の効果が
   *   `false` を書き込んで通常入力が復活する**——登録中にキーを押すたびにレシピへ
   *   ステップが積まれる（本フィールドが防ごうとしている失敗そのもの）。
   *   ⇒ 申告中の id を集合で持ち、**1 つでも残っていれば止める**。
   */
  setCapturing: (id: string, capturing: boolean) => void;
}

export interface PhysicalInputContextValue {
  status: GamepadConnectionStatus;
  snapshot: GamepadSnapshot | null;
  axesBaseline: readonly number[] | null;
  padId: string | null;
  browserKey: string;
  profile: GamepadProfile | null;
  source: ProfileSource;
  saveProfile: (profile: GamepadProfile) => boolean;
  removeProfile: () => boolean;
  /** 押されている論理ボタン（点灯用）。★受け手かどうかに関わらず同じ値。 */
  held: HeldInput;
  /** いま受け手になっている入力面の id。誰も居なければ null。 */
  ownerId: string | null;
  /** 入力面の登録（マウント中だけポーリングを回すための参照カウント）。 */
  registerSurface: (id: string) => void;
  unregisterSurface: (id: string) => void;
  /** 受け手になる（最後に触った面が受け手＝2026-08-13 開発者判断）。 */
  claimSurface: (id: string) => void;
  /** 確定したステップ候補の受け取り口を登録する。 */
  setStepHandler: (id: string, handler: StepCandidateHandler | null) => void;
  /**
   * ショートカット操作の受け取り口を登録する（M21-04）。
   * ★`setStepHandler` と同じ形にしてある。受け手の調停は 1 つであり、別の調停を作らない。
   */
  setActionHandler: (id: string, handler: PhysicalInputActionHandler | null) => void;
  /**
   * 前置きの状態。★受け手かどうかに関わらず同じ値。
   *
   * ★これは **Gamepad の前置き**（M21-04）の状態である。キーボードは前置きを持たない
   *   （操作キーを直接割り当てる＝M21-05 §4.2-2）ため、本値には現れない。
   */
  shortcut: ShortcutState;
  /**
   * コマンド技入力モードの状態（M21-06）。★受け手かどうかに関わらず同じ値。
   *
   * ★**Gamepad とキーボードで共通である**（前置きと違い、両方から同じ操作で入れる＝§4.1-9）。
   */
  commandMode: CommandModeState;
  /**
   * コマンド技入力モードの入切を申告する（M21-06 §4.1-1）。
   *
   * ★**「入れるかどうか」を決めるのは受け手の面である。** 索引（`motion-commands`）を持って
   *   いるのは面の側であり、取得できていなければモードに入れない（§4.6-6）。
   *   ⇒ provider は状態を持つだけで、可否を判断しない。
   * ★**これは配送チャネルではない**（`setStepHandler` / `setActionHandler` のような登録では
   *   なく、単なる状態の setter である）。調停もチャネルも増やしていない（§4.4-2）。
   */
  setCommandModeActive: (active: boolean) => void;
  /** キーボード側の状態（M21-05）。 */
  keyboard: KeyboardInputState;
  /** provider の外で使われている（＝物理入力が効かない）ことを示す。 */
  available: boolean;
}
