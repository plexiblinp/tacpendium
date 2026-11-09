// 物理入力の読取表示（M21-03 §4.3・`FR106`）。
//
// ★**現在 5 区画である**（区画は増えてきた。件数を書き写す側の記述を足さないこと）——
//   (1) いま押されている入力（生の状態） (2) 確定したステップ
//   (3) 解決できなかった入力（§9.2-1 の設計卓の見込みどおりの 3 区画）
//   (4) ショートカットの前置き状態と直前の操作の結果（M21-04）
//   (5) コマンド技入力モードの状態と、モードで確定／確定できなかった入力（M21-06）。
// ★**別の表示系を新設せず本コンポーネントへ足す**（同じ情報を 2 か所へ出さない＝`E-76`）。
// ★(3) が要件である。黙って捨てると、利用者は「入力されなかった」と「解決できなかった」を
//   区別できない（`E-84` の同型）。
// ★本コンポーネントは表示だけを持つ。解決は recipeInputResolution が済ませてある。

import { useTranslation } from "react-i18next";

import type { Move } from "@/features/moves/types";

import { logicalButtonLabel } from "../logicalButtons";
import { numpadFromDirection } from "../recipeInputResolution";
import type { UnresolvedReason } from "../recipeInputResolution";
import type { MotionUnresolvedReason } from "@/features/physical-input/commandMotion";
import type {
  CommandModeState,
  HeldInput,
  ShortcutState,
} from "@/features/physical-input/PhysicalInputProvider";
import { actionLabel, shortcutFollowUpHint } from "../shortcut";
import type { PhysicalInputActionKind } from "../shortcut";
import type {
  MotionReadoutEntry,
  PhysicalInputActionOutcome,
  PhysicalInputActionResult,
  ReadoutEntry,
} from "@/features/physical-input/usePhysicalRecipeInput";

// 解決できなかった理由の説明（i18n のキー＝`gamepad.unresolved.*`）。
// ★「なぜ入らなかったか」が分かる語で書く。
const UNRESOLVED_LABEL_KEY: Record<UnresolvedReason, string> = {
  od_not_supported: "gamepad.unresolved.od_not_supported",
  mixed_strength: "gamepad.unresolved.mixed_strength",
  too_many_buttons: "gamepad.unresolved.too_many_buttons",
  unknown_combination: "gamepad.unresolved.unknown_combination",
  move_not_found: "gamepad.unresolved.move_not_found",
  rush_not_available_in_air: "gamepad.unresolved.rush_not_available_in_air",
};

// ショートカット操作の結果（M21-04 §4.5-3）。★黙って何も起きない形にしない。
// ★★M51-02a: 旧版は「操作名 ＋ 結果の助詞句」を連結して 1 文にしていた。語順は言語で変わるため、
//   **操作 × 結果ごとに 1 キー**（`gamepad.actionResult.<操作>.<結果>`）を持つ形へ改めた。
// ★成功時の修飾だけは「修飾しました」ではなく「修飾の編集を開きました」である——
//   「修飾しました」だと**何かが適用された**と読まれるが、実際に起きるのは既存の編集ダイアログを
//   開いたことだけである（値を決めるのは利用者＝`DES-003` §3.5）。この区別は ja.json の値が持つ。
const ACTION_RESULT_KEY: Record<
  PhysicalInputActionKind,
  Record<PhysicalInputActionOutcome, string>
> = {
  delete: {
    done: "gamepad.actionResult.delete.done",
    no_target: "gamepad.actionResult.delete.no_target",
    unavailable: "gamepad.actionResult.delete.unavailable",
    blocked: "gamepad.actionResult.delete.blocked",
  },
  save: {
    done: "gamepad.actionResult.save.done",
    no_target: "gamepad.actionResult.save.no_target",
    unavailable: "gamepad.actionResult.save.unavailable",
    blocked: "gamepad.actionResult.save.blocked",
  },
  modifier: {
    done: "gamepad.actionResult.modifier.done",
    no_target: "gamepad.actionResult.modifier.no_target",
    unavailable: "gamepad.actionResult.modifier.unavailable",
    blocked: "gamepad.actionResult.modifier.blocked",
  },
  command_mode: {
    done: "gamepad.actionResult.command_mode.done",
    no_target: "gamepad.actionResult.command_mode.no_target",
    unavailable: "gamepad.actionResult.command_mode.unavailable",
    blocked: "gamepad.actionResult.command_mode.blocked",
  },
};

// コマンド技入力モードで解決できなかった理由（M21-06 §4.2-7。キー＝`gamepad.motionUnresolved.*`）。
// ★「なぜ入らなかったか」が分かる語で書く。★文言は「物理入力」で書く（`DES-005` §6.4.3）。
// ★move_not_found は利用者の入力ミスではなくデータの不整合である。「一致しない」と書くと嘘になる。
const MOTION_UNRESOLVED_LABEL_KEY: Record<MotionUnresolvedReason, string> = {
  ambiguous: "gamepad.motionUnresolved.ambiguous",
  no_match: "gamepad.motionUnresolved.no_match",
  abandoned: "gamepad.motionUnresolved.abandoned",
  move_not_found: "gamepad.motionUnresolved.move_not_found",
};

interface Props {
  held: HeldInput;
  /** 確定したステップ（新しいものが先頭）。 */
  resolved: ReadoutEntry[];
  /** 解決できなかった入力（新しいものが先頭）。★上限は区画ごとに独立している。 */
  unresolved: ReadoutEntry[];
  moves: Move[];
  /** この面が物理入力の受け手か。受け手でなければその旨を出す。 */
  active: boolean;
  /** 前置き（ショートカット）の状態。 */
  shortcut: ShortcutState;
  /** 直前のショートカット操作の結果。 */
  lastAction: PhysicalInputActionResult | null;
  /** コマンド技入力モードの状態（M21-06）。 */
  commandMode: CommandModeState;
  /** モードが使えるか（＝索引を取得できているか）。★false は失敗ではなく状態である。 */
  commandModeAvailable: boolean;
  /** モードで確定した／確定できなかった入力（新しいものが先頭）。 */
  motionReadout: MotionReadoutEntry[];
}

function moveLabel(moves: Move[], moveId: number | undefined, fallback: string) {
  if (moveId == null) return fallback;
  const move = moves.find((m) => m.id === moveId);
  return move?.nameJa ?? move?.code ?? fallback;
}

export default function GamepadRecipeReadout({
  held,
  resolved: resolvedEntries,
  unresolved: unresolvedEntries,
  moves,
  active,
  shortcut,
  lastAction,
  commandMode,
  commandModeAvailable,
  motionReadout,
}: Props) {
  const { t } = useTranslation();
  const heldDirection = numpadFromDirection(held.direction);
  // ★方向とボタンをつなぐ「 ＋ 」も locale が持つ（ja は全角の ＋ ・en は半角の +）。
  const plus = t("gamepad.readout.inputSeparator");
  const buttonLabel = (button: Parameters<typeof logicalButtonLabel>[0]) =>
    logicalButtonLabel(button, t);
  const followUpHint = shortcutFollowUpHint(t);

  return (
    <div
      className="space-y-1.5 rounded border border-input bg-card p-2 text-xs"
      data-testid="recipe-gamepad-readout"
    >
      {/* (1) いま押されている入力 */}
      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
        <span className="font-medium text-foreground">{t("gamepad.readout.heldHeading")}</span>
        <span
          className="font-mono text-foreground"
          data-testid="recipe-gamepad-readout-held"
        >
          {heldDirection}
          {held.buttons.length > 0
            ? `${plus}${held.buttons.map(buttonLabel).join(plus)}`
            : ""}
        </span>
        {!active && (
          <span
            className="text-muted-foreground"
            data-testid="recipe-gamepad-readout-inactive"
          >
            {t("gamepad.readout.inactive")}
          </span>
        )}
      </div>

      {/* (2) 確定したステップ */}
      <div data-testid="recipe-gamepad-readout-resolved">
        <span className="font-medium text-foreground">{t("gamepad.readout.resolvedHeading")}</span>
        {resolvedEntries.length === 0 ? (
          <span className="ml-2 text-muted-foreground">{t("gamepad.readout.resolvedEmpty")}</span>
        ) : (
          <ol className="mt-0.5 space-y-0.5">
            {resolvedEntries.map((entry) => {
              const resolution = entry.resolution;
              if (resolution.status !== "resolved") return null;
              return (
                <li key={entry.key} className="font-mono text-foreground">
                  {moveLabel(
                    moves,
                    resolution.step.moveId,
                    resolution.step.moveCode ?? "?",
                  )}
                </li>
              );
            })}
          </ol>
        )}
      </div>

      {/* (4) ショートカット（前置き ＋ 後続）。★前置き中であることを出さないと、利用者からは
              「前置きを押したあとの入力が消えた」ように見える（M21-04 §4.2′-5 / §4.5-1′） */}
      <div data-testid="recipe-gamepad-readout-shortcut">
        <span className="font-medium text-foreground">{t("gamepad.readout.shortcutHeading")}</span>
        {shortcut.active ? (
          <span className="ml-2 font-medium text-info">
            {t("gamepad.readout.shortcutActive", { hint: followUpHint })}
          </span>
        ) : shortcut.available ? (
          <span className="ml-2 text-muted-foreground">
            {t("gamepad.readout.shortcutAvailable", { hint: followUpHint })}
          </span>
        ) : (
          /* ★「割り当てられるボタンが無い」ことを失敗ではなく状態として出す（§4.4-3）。
             ★★M37-02（B11）: 説明句〔（コントローラ設定で「ショートカット前置き」を
               登録すると使えます）〕を落とした。**状態そのものは残す** ——
               区画ごと消すと §4.4-3 の要件を破る（落とすのは説明であって状態ではない）。
               ⇒ 指示書 §2.3 の基準「*状態が変わらない*案内文」に忠実な形である。 */
          <span
            className="ml-2 text-muted-foreground"
            /* ★★M37-02 レビュー 中-4 の是正: 短縮で失われたのは「案内文」ではなく
                 **復旧手順**（どうすれば使えるようになるか）であった。⇒ 消さずに
                 `title` へ逃がす。縦は 1px も増えない。 */
            title={t("gamepad.readout.shortcutUnregisteredTitle")}
          >
            {t("gamepad.readout.shortcutUnregistered")}
          </span>
        )}
        {lastAction !== null && (
          <span
            className="ml-2 text-foreground"
            data-testid="recipe-gamepad-readout-action"
          >
            — {t(ACTION_RESULT_KEY[lastAction.action][lastAction.outcome])}
          </span>
        )}
      </div>

      {/* (5) コマンド技入力モード（M21-06 §4.1-6）。★溜まっている列を出さないと、利用者は
              何が溜まっているか分からない。★モードは時間で切れないため、表示も勝手に消えない */}
      <div data-testid="recipe-gamepad-readout-command">
        <span className="font-medium text-foreground">{t("gamepad.readout.commandHeading")}</span>
        {!commandModeAvailable ? (
          /* ★「索引を取得できていない」ことを失敗ではなく状態として出す（§4.6-6）。
             ★★M37-02（B11）: 「このキャラクターの」を落として 1 行に収まる長さにした。
               **状態そのものは残す**（上の §4.4-3 と同じ理由）。 */
          <span
            className="ml-2 text-muted-foreground"
            title={t("gamepad.readout.commandUnavailableTitle")}
          >
            {t("gamepad.readout.commandUnavailable")}
          </span>
        ) : commandMode.active ? (
          <span className="ml-2 font-medium text-info">
            {t("gamepad.readout.commandActivePrefix")}{" "}
            <span
              className="font-mono"
              data-testid="recipe-gamepad-readout-command-directions"
            >
              {commandMode.directions.length === 0
                ? t("gamepad.readout.commandNoDirectionsYet")
                : commandMode.directions.join("")}
            </span>{" "}
            {t("gamepad.readout.commandActiveSuffix")}
          </span>
        ) : (
          <span className="ml-2 text-muted-foreground">
            {t("gamepad.readout.commandToggleHint", {
              action: actionLabel("command_mode", t),
            })}
          </span>
        )}
        {motionReadout.length > 0 && (
          <ol className="mt-0.5 space-y-0.5">
            {motionReadout.map((entry) => (
              <li
                key={entry.key}
                className={
                  entry.resolution.status === "resolved"
                    ? "text-foreground"
                    : "text-warning-subtle-foreground"
                }
              >
                <span className="font-mono">
                  {entry.directions === ""
                    ? t("gamepad.readout.motionNoDirections")
                    : entry.directions}
                  {entry.button !== null
                    ? `${plus}${buttonLabel(entry.button)}`
                    : ""}
                </span>
                <span className="ml-1">
                  {entry.resolution.status === "resolved"
                    ? `— ${entry.moveLabel ?? entry.resolution.moveCode}`
                    : /* ★理由は必ず出す。モードを抜けて捨てた列も `abandoned` として
                         同じ経路で出る（§4.1-7・`E-84`） */
                      `— ${t(MOTION_UNRESOLVED_LABEL_KEY[entry.resolution.reason])}`}
                </span>
              </li>
            ))}
          </ol>
        )}
      </div>

      {/* (3) 解決できなかった入力。★黙って捨てない（§4.3-3） */}
      <div data-testid="recipe-gamepad-readout-unresolved">
        <span className="font-medium text-foreground">
          {t("gamepad.readout.unresolvedHeading")}
        </span>
        {unresolvedEntries.length === 0 ? (
          <span className="ml-2 text-muted-foreground">{t("gamepad.readout.unresolvedEmpty")}</span>
        ) : (
          <ol className="mt-0.5 space-y-0.5">
            {unresolvedEntries.map((entry) => {
              const resolution = entry.resolution;
              if (resolution.status !== "unresolved") return null;
              return (
                <li key={entry.key} className="text-warning-subtle-foreground">
                  <span className="font-mono">
                    {resolution.direction}
                    {resolution.buttons.length > 0
                      ? `${plus}${resolution.buttons.map(buttonLabel).join(plus)}`
                      : ""}
                  </span>
                  <span className="ml-1">
                    — {t(UNRESOLVED_LABEL_KEY[resolution.reason])}
                  </span>
                </li>
              );
            })}
          </ol>
        )}
      </div>
    </div>
  );
}
