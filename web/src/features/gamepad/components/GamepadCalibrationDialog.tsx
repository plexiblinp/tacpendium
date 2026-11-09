// キャリブレーション／リマップ UI（M21-01 §4.3）。
//
// ★本サブの load-bearing な部分である。開発者はアケコンを所有せず Firefox も未計測であるため、
//   我々が持っていない機体で動くための唯一の手段がこれである（D-328）。
// ★中断できる／やり直せる（§4.3-2・§4.3-3）。全部を埋めないと使えない形にしない。

import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import {
  abortCalibration,
  calibrationProgress,
  cancelConflict,
  confirmOverwrite,
  currentTarget,
  describeBinding,
  recordBinding,
  skipCurrent,
  startCalibration,
  startPartialCalibration,
  startRetake,
  assignedTargets,
} from "../calibration";
import type { CalibrationState } from "../calibration";
import {
  calibrationTargetLabel,
  calibrationTargetSlug,
  isRequiredTarget,
} from "../logicalButtons";
import { detectPressedBinding } from "../normalize";
import { OPTIONAL_TARGETS } from "../logicalButtons";
import type { GamepadConnectionStatus } from "../useGamepadPolling";
import type { ProfileSource } from "../useGamepadProfiles";
import { bindingOf, createEmptyProfile } from "../profile";
import type {
  CalibrationTarget,
  GamepadProfile,
  GamepadSnapshot,
} from "../types";
import { DEFAULT_AXIS_THRESHOLD } from "../types";

interface GamepadCalibrationDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** 接続状態。★idle（正常な初期状態）と disconnected（障害）を出し分けるために要る。 */
  status: GamepadConnectionStatus;
  /** ポーリング中のスナップショット。未接続なら null。 */
  snapshot: GamepadSnapshot | null;
  /** 各軸の静止値。押下検出を「静止値からの変位」で行うために要る。 */
  axesBaseline: readonly number[] | null;
  padId: string | null;
  browserKey: string;
  /** 既存プロファイル。未登録なら null。 */
  profile: GamepadProfile | null;
  /** profile の出どころ。既定を仮適用中なら「マクロだけ」から始める。 */
  source: ProfileSource;
  onSave: (profile: GamepadProfile) => boolean;
  /** この機体の設定を初期化する（標準配置の既定、または未設定へ戻る）。 */
  onRemove: () => boolean;
}

export default function GamepadCalibrationDialog({
  open,
  onOpenChange,
  status,
  snapshot,
  axesBaseline,
  padId,
  browserKey,
  profile,
  source,
  onSave,
  onRemove,
}: GamepadCalibrationDialogProps) {
  const { t } = useTranslation();
  const [state, setState] = useState<CalibrationState | null>(null);
  const [saveFailed, setSaveFailed] = useState(false);
  // 1 回の押下で複数の対象を埋めてしまわないよう、記録後は一旦離すまで受け付けない。
  const awaitingReleaseRef = useRef(false);

  // ★保存すると store → profile が変わるため、profile を deps に入れるとキャリブレーション状態が
  //   保存のたびにリセットされる（取り直し中なら通常モードへ戻ってしまう）。初期化に使う値は
  //   ref 経由で読み、deps は「開いたか」「機体が変わったか」だけにする。
  const profileRef = useRef(profile);
  profileRef.current = profile;
  const sourceRef = useRef(source);
  sourceRef.current = source;

  // ダイアログを開いたときに、既存プロファイルの続きから再開する（§4.3-2）。
  useEffect(() => {
    if (!open) {
      setState(null);
      setSaveFailed(false);
      awaitingReleaseRef.current = false;
      return;
    }
    if (padId === null) return;
    const base = profileRef.current ?? createEmptyProfile(browserKey, padId);
    // ★標準配置の既定が当たっている機体は、必須 10 件が既に埋まっている。
    //   その状態で全件を案内すると途中の番号から始まって分かりにくいため、
    //   任意区間だけの部分キャリブレーションから始める（全件やり直す導線は下にある）。
    // ★任意区間は M21-04 でマクロ 3 件 ＋ ショートカット前置き 1 件の計 4 件になった
    //   （`OPTIONAL_TARGETS` を見ており、ここに件数は直書きしていない）。
    setState(
      sourceRef.current === "default"
        ? startPartialCalibration(base, OPTIONAL_TARGETS)
        : startCalibration(base, true),
    );
    awaitingReleaseRef.current = true;
  }, [open, padId, browserKey]);

  // ライブのスナップショットから押下を拾う。
  useEffect(() => {
    if (!open || state === null || snapshot === null) return;
    if (state.conflict !== null) return;
    if (currentTarget(state) === null) return;

    const pressed = detectPressedBinding(
      snapshot,
      DEFAULT_AXIS_THRESHOLD,
      axesBaseline,
    );

    if (pressed === null) {
      awaitingReleaseRef.current = false;
      return;
    }
    if (awaitingReleaseRef.current) return;

    awaitingReleaseRef.current = true;
    setState((prev) => (prev === null ? prev : recordBinding(prev, pressed)));
  }, [open, snapshot, state]);

  if (state === null) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent data-testid="recipe-gamepad-dialog">
          <DialogHeader>
            <DialogTitle>{t("gamepad.calibration.title")}</DialogTitle>
            {/* ★idle（正常な初期状態）と disconnected（障害）を同じ文言にしない（指示書 §4.4-4）。
                バッジ側と同じ区別をここでも保つ。 */}
            <DialogDescription data-status={status}>
              {status === "disconnected"
                ? t("gamepad.calibration.disconnected")
                : t("gamepad.calibration.idle")}
            </DialogDescription>
          </DialogHeader>
        </DialogContent>
      </Dialog>
    );
  }

  const target = currentTarget(state);
  const progress = calibrationProgress(state);
  const pct = Math.round((progress.current / progress.total) * 100);
  const assigned = assignedTargets(state.profile);

  const handleSave = () => {
    const ok = onSave(abortCalibration(state));
    setSaveFailed(!ok);
    if (ok) onOpenChange(false);
  };

  const handleRetake = (retakeTarget: CalibrationTarget) => {
    setState(startRetake(state.profile, retakeTarget));
    awaitingReleaseRef.current = true;
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] overflow-y-auto" data-testid="recipe-gamepad-dialog">
        <DialogHeader>
          <DialogTitle>{t("gamepad.calibration.title")}</DialogTitle>
          <DialogDescription>{t("gamepad.calibration.description")}</DialogDescription>
        </DialogHeader>

        {/* 進捗 */}
        <div>
          <p className="mb-1 text-xs text-muted-foreground">
            {progress.current} / {progress.total}
            {progress.requiredRemaining > 0 && (
              <span className="ml-2 text-warning">
                {t("gamepad.calibration.requiredRemaining", {
                  n: progress.requiredRemaining,
                })}
              </span>
            )}
          </p>
          <div className="h-2 w-full rounded-full bg-secondary">
            <div
              className="h-2 rounded-full bg-info transition-all"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>

        {/* 二重割当の警告（§4.3-7）*/}
        {state.conflict !== null && (
          <div
            className="rounded border border-warning-border bg-warning-subtle p-3 text-sm"
            data-testid="recipe-gamepad-conflict"
          >
            <p className="font-medium text-warning-subtle-foreground">
              {t("gamepad.calibration.conflictTitle", {
                target: calibrationTargetLabel(state.conflict.existing, t),
              })}
            </p>
            <p className="mt-1 text-xs text-warning-subtle-foreground">
              {t("gamepad.calibration.conflictBody", {
                target: calibrationTargetLabel(state.conflict.existing, t),
              })}
            </p>
            <div className="mt-2 flex gap-2">
              <button
                type="button"
                onClick={() => setState(confirmOverwrite(state))}
                className="rounded bg-warning px-2 py-1 text-xs font-medium text-warning-foreground hover:bg-warning/90"
                data-testid="recipe-gamepad-conflict-confirm"
              >
                {t("gamepad.calibration.overwrite")}
              </button>
              <button
                type="button"
                onClick={() => setState(cancelConflict(state))}
                className="rounded border border-input bg-card px-2 py-1 text-xs font-medium hover:bg-muted"
                data-testid="recipe-gamepad-conflict-cancel"
              >
                {t("gamepad.calibration.cancelConflict")}
              </button>
            </div>
          </div>
        )}

        {/* ★取り直したあと案内へ戻ったときの通知。何を直したかが分かるようにする。 */}
        {state.lastRetaken !== undefined && (
          <p
            className="rounded border border-info-border bg-info-subtle px-3 py-2 text-xs text-info-subtle-foreground"
            data-testid="recipe-gamepad-retaken-notice"
          >
            {t("gamepad.calibration.retakenNotice", {
              target: calibrationTargetLabel(state.lastRetaken, t),
            })}
          </p>
        )}

        {/* 案内 */}
        {target !== null ? (
          <div
            className="rounded border border-border bg-muted/40 p-4 text-center"
            data-testid={`recipe-gamepad-step-${calibrationTargetSlug(target)}`}
          >
            <p className="text-xs text-muted-foreground">
              {isRequiredTarget(target)
                ? t("gamepad.calibration.required")
                : t("gamepad.calibration.optional")}
            </p>
            <p className="mt-1 text-lg font-medium">
              {calibrationTargetLabel(target, t)}
            </p>
            {/* ★対象名と案内は別の段落である（ja は「〈対象〉に対応する入力を…」と続けて読む）。 */}
            <p className="mt-1 text-xs text-muted-foreground">
              {t("gamepad.calibration.pressPrompt")}
            </p>
            <button
              type="button"
              onClick={() => {
                setState(skipCurrent(state));
                awaitingReleaseRef.current = true;
              }}
              className="mt-3 rounded border border-input bg-card px-2 py-1 text-xs font-medium hover:bg-muted"
              data-testid="recipe-gamepad-skip"
            >
              {t("gamepad.calibration.skip")}
            </button>
          </div>
        ) : (
          <p
            className="rounded border border-success-border bg-success-subtle p-4 text-center text-sm text-success-subtle-foreground"
            data-testid="recipe-gamepad-finished"
          >
            {/* ★1 件取り直しただけで「すべての案内が終わりました」と出るのは不自然であるため
                mode で出し分ける（2026-08-13 実機確認の指摘）。 */}
            {state.mode === "single"
              ? t("gamepad.calibration.finishedSingle", {
                  target: calibrationTargetLabel(state.order[0], t),
                })
              : state.mode === "partial"
                ? t("gamepad.calibration.finishedPartial")
                : t("gamepad.calibration.finishedAll")}
          </p>
        )}

        {/* 登録済み一覧とやり直し（§4.3-3）*/}
        {assigned.length > 0 && (
          <div>
            <p className="mb-1 text-xs font-medium text-muted-foreground">
              {t("gamepad.calibration.assignedHeading")}
            </p>
            <ul className="max-h-40 space-y-1 overflow-y-auto">
              {assigned.map((item) => {
                const binding = bindingOf(state.profile, item);
                return (
                  <li
                    key={item}
                    className="flex items-center justify-between gap-2 text-xs"
                  >
                    <span className="truncate">
                      {calibrationTargetLabel(item, t)}
                      <span className="ml-2 text-muted-foreground">
                        {binding ? describeBinding(binding, t) : ""}
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={() => handleRetake(item)}
                      className="shrink-0 rounded border border-input bg-card px-1.5 py-0.5 font-medium hover:bg-muted"
                      data-testid={`recipe-gamepad-retake-${calibrationTargetSlug(item)}`}
                    >
                      {t("gamepad.calibration.retake")}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        )}

        {saveFailed && (
          <p className="text-xs text-destructive" data-testid="recipe-gamepad-save-failed">
            {t("gamepad.calibration.saveFailed")}
          </p>
        )}

        <div className="flex flex-wrap items-center justify-end gap-2">
          {/* 既定を仮適用中／部分登録中でも、いつでも全件やり直せる導線を残す。 */}
          {state.mode !== "sequential" && (
            <button
              type="button"
              onClick={() => {
                setState(startCalibration(state.profile, false));
                awaitingReleaseRef.current = true;
              }}
              className="mr-auto rounded border border-input bg-card px-3 py-1 text-sm font-medium hover:bg-muted"
              data-testid="recipe-gamepad-recalibrate-all"
            >
              {t("gamepad.calibration.recalibrateAll")}
            </button>
          )}
          {/* 登録済みのときだけ出す。既定のままなら消すものが無い。 */}
          {source === "saved" && (
            <button
              type="button"
              onClick={() => {
                // 誤操作で登録が飛ぶため確認を挟む。
                if (!window.confirm(t("gamepad.calibration.resetConfirm"))) {
                  return;
                }
                onRemove();
                onOpenChange(false);
              }}
              className="rounded border border-destructive-border bg-card px-3 py-1 text-sm font-medium text-destructive hover:bg-destructive-subtle"
              data-testid="recipe-gamepad-reset"
            >
              {t("gamepad.calibration.reset")}
            </button>
          )}
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="rounded border border-input bg-card px-3 py-1 text-sm font-medium hover:bg-muted"
            data-testid="recipe-gamepad-abort"
          >
            {t("gamepad.calibration.abort")}
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="rounded bg-info px-3 py-1 text-sm font-medium text-info-foreground hover:bg-info/90"
            data-testid="recipe-gamepad-save"
          >
            {t("gamepad.calibration.save")}
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
