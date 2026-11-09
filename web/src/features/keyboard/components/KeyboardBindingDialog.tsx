// キー登録 UI（M21-05 §4.1・§4.3）。
//
// ★**既定が無いため、この導線を通らないとキーボードでは 1 つも入力できない**（**D-370**）。
//   Gamepad は標準配置の既定があったため未登録でも動いたが、キーボードは動かない。
//
// ★中断できる／やり直せる（Gamepad 側の登録導線と同じ流儀）。全部を埋めないと使えない形にしない。
//
// ★**除外キーは理由つきで拒否する**（§4.3-2）。無反応にしない——利用者は自分の押し方が悪いと
//   思って何度も押す。**「除外」と「未登録」は別の表示にする**（§4.3-3・`E-84`）。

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
  EXCLUSION_MESSAGE_KEY,
  displayKeyLabel,
  keyExclusionReason,
} from "../excludedKeys";
import {
  cancelConflict,
  confirmOverwrite,
  currentTarget,
  dismissRejection,
  recordKey,
  registrationProgress,
  skipCurrent,
  startRegistration,
  startRetake,
} from "../keyboardRegistration";
import type { KeyboardRegistrationState } from "../keyboardRegistration";
import {
  keyboardTargetKindLabel,
  keyboardTargetLabel,
  keyboardTargetSlug,
} from "../labels";
import {
  KEYBOARD_REGISTRATION_ORDER,
  bindingOf,
  isRequiredTarget,
} from "../types";
import type { KeyboardBindings, KeyboardTarget } from "../types";

interface KeyboardBindingDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  bindings: KeyboardBindings;
  onSave: (bindings: KeyboardBindings) => boolean;
  onClear: () => void;
  /** 登録中であることを供給層へ伝える（通常の入力を止めるため）。 */
  onCapturingChange: (capturing: boolean) => void;
}

export default function KeyboardBindingDialog({
  open,
  onOpenChange,
  bindings,
  onSave,
  onClear,
  onCapturingChange,
}: KeyboardBindingDialogProps) {
  const { t } = useTranslation();
  const [state, setState] = useState<KeyboardRegistrationState | null>(null);
  const [saveFailed, setSaveFailed] = useState(false);

  // ★listener の内側から最新の state を読むための ref。張り替えると押下を取り逃す。
  const stateRef = useRef<KeyboardRegistrationState | null>(null);
  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  // ★開始時の割当も ref から読む。`bindings` を下の効果の依存に入れると、開いている最中に
  //   保存が起きたときに案内が先頭へ戻ってしまう（開始は「開いた瞬間」の 1 回だけでよい）。
  const bindingsRef = useRef(bindings);
  useEffect(() => {
    bindingsRef.current = bindings;
  }, [bindings]);

  useEffect(() => {
    if (!open) {
      setState(null);
      setSaveFailed(false);
      return;
    }
    // ★未割当の最初の対象から再開する。既に登録済みの分をもう一度押させない。
    setState(startRegistration(bindingsRef.current, true));
  }, [open]);

  // ★登録中は通常のキーボード入力を止める（§ provider の `capturing`）。
  useEffect(() => {
    onCapturingChange(open);
    return () => onCapturingChange(false);
  }, [open, onCapturingChange]);

  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      const current = stateRef.current;
      if (current === null) return;
      if (currentTarget(current) === null) return;

      const modifiers = {
        ctrlKey: event.ctrlKey,
        altKey: event.altKey,
        metaKey: event.metaKey,
      };

      // ★登録できるキーなら、**リピートでも**既定動作を止める。止めないと、案内中に
      //   矢印キーや Space を押した瞬間にダイアログの裏でページがスクロールする。
      // ★拒否されるキーでは止めない。**Esc でダイアログを閉じられ、Tab でフォーカスを
      //   移せる状態を保つ**（登録できないキーの既定動作を奪う理由が無い）。
      const registrable = keyExclusionReason(event.code, modifiers) === null;
      if (registrable) event.preventDefault();

      // ★★OS のキーリピートでは記録しない（2026-08-14 是正）。
      //   これが無いと、**押していない次の対象に対して同じキーが記録されようとし、
      //   身に覚えのない二重割当の確認が出る**——「W は『上』に割り当て済みです」。
      //   登録対象を順に登録していく導線であるため、押しっぱなしは実際に起こる。
      //   ★暴走が 2 件目で止まるのは衝突検出が次の記録を止めるためであり、
      //     **ガードが要らないという意味ではない**（利用者には確認ダイアログが見える）。
      //   拒否の表示もリピートで出し直さない。
      if (event.repeat) return;

      setState(recordKey(current, event.code, event.key, modifiers));
    };

    window.addEventListener("keydown", handleKeyDown, true);
    return () => window.removeEventListener("keydown", handleKeyDown, true);
  }, [open]);

  if (state === null) return null;

  const target = currentTarget(state);
  const progress = registrationProgress(state.bindings);
  const pct = Math.round((progress.assigned / progress.total) * 100);

  const handleSave = () => {
    const ok = onSave(state.bindings);
    setSaveFailed(!ok);
    if (ok) onOpenChange(false);
  };

  const handleRetake = (retakeTarget: KeyboardTarget) => {
    setState(startRetake(state.bindings, retakeTarget));
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="max-h-[85vh] overflow-y-auto"
        data-testid="recipe-keyboard-dialog"
      >
        <DialogHeader>
          <DialogTitle>{t("keyboard.dialog.title")}</DialogTitle>
          <DialogDescription>{t("keyboard.dialog.description")}</DialogDescription>
        </DialogHeader>

        {/* 進捗 */}
        <div>
          <p className="mb-1 text-xs text-muted-foreground" data-testid="recipe-keyboard-progress">
            {progress.assigned} / {progress.total}
          </p>
          <div className="h-2 w-full rounded-full bg-secondary">
            <div
              className="h-2 rounded-full bg-info transition-all"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>

        {/* ★除外キーの拒否（§4.3-2）。無反応にしない。 */}
        {state.rejection !== null && (
          <div
            className="rounded border border-destructive-border bg-destructive-subtle p-3 text-sm"
            data-testid="recipe-keyboard-excluded"
          >
            <p className="font-medium text-destructive-subtle-foreground">
              {t("keyboard.dialog.rejected", {
                key: displayKeyLabel(state.rejection.binding, t),
              })}
            </p>
            <p className="mt-1 text-xs text-destructive-subtle-foreground">
              {t(EXCLUSION_MESSAGE_KEY[state.rejection.reason])}
            </p>
            <button
              type="button"
              onClick={() => setState(dismissRejection(state))}
              className="mt-2 rounded border border-input bg-card px-2 py-1 text-xs font-medium hover:bg-muted"
              data-testid="recipe-keyboard-excluded-dismiss"
            >
              {t("common.close")}
            </button>
          </div>
        )}

        {/* 二重割当 */}
        {state.conflict !== null && (
          <div
            className="rounded border border-warning-border bg-warning-subtle p-3 text-sm"
            data-testid="recipe-keyboard-conflict"
          >
            <p className="font-medium text-warning-subtle-foreground">
              {t("keyboard.dialog.conflictTitle", {
                key: displayKeyLabel(state.conflict.binding, t),
                target: keyboardTargetLabel(state.conflict.existing, t),
              })}
            </p>
            <p className="mt-1 text-xs text-warning-subtle-foreground">
              {t("keyboard.dialog.conflictBody", {
                target: keyboardTargetLabel(state.conflict.existing, t),
              })}
            </p>
            <div className="mt-2 flex gap-2">
              <button
                type="button"
                onClick={() => setState(confirmOverwrite(state))}
                className="rounded bg-warning px-2 py-1 text-xs font-medium text-warning-foreground hover:bg-warning/90"
                data-testid="recipe-keyboard-conflict-confirm"
              >
                {t("keyboard.dialog.overwrite")}
              </button>
              <button
                type="button"
                onClick={() => setState(cancelConflict(state))}
                className="rounded border border-input bg-card px-2 py-1 text-xs font-medium hover:bg-muted"
                data-testid="recipe-keyboard-conflict-cancel"
              >
                {t("keyboard.dialog.cancel")}
              </button>
            </div>
          </div>
        )}

        {state.lastRetaken !== undefined && (
          <p
            className="rounded border border-info-border bg-info-subtle px-3 py-2 text-xs text-info-subtle-foreground"
            data-testid="recipe-keyboard-retaken-notice"
          >
            {t("keyboard.dialog.retakenNotice", {
              target: keyboardTargetLabel(state.lastRetaken, t),
            })}
          </p>
        )}

        {/* 案内 */}
        {target !== null ? (
          <div
            className="rounded border border-border bg-muted/40 p-4 text-center"
            data-testid={`recipe-keyboard-step-${keyboardTargetSlug(target)}`}
          >
            <p className="text-xs text-muted-foreground">
              {t("keyboard.dialog.stepHeading", {
                requirement: isRequiredTarget(target)
                  ? t("keyboard.dialog.required")
                  : t("keyboard.dialog.optional"),
                kind: keyboardTargetKindLabel(target, t),
              })}
            </p>
            <p className="mt-1 text-lg font-medium">
              {keyboardTargetLabel(target, t)}
            </p>
            {/* ★対象名と案内は別の段落である（ja は「〈対象〉に割り当てるキーを…」と続けて読む）。 */}
            <p className="mt-1 text-xs text-muted-foreground">
              {t("keyboard.dialog.pressPrompt")}
            </p>
            <button
              type="button"
              onClick={() => setState(skipCurrent(state))}
              className="mt-3 rounded border border-input bg-card px-2 py-1 text-xs font-medium hover:bg-muted"
              data-testid="recipe-keyboard-skip"
            >
              {t("keyboard.dialog.skip")}
            </button>
          </div>
        ) : (
          <p
            className="rounded border border-success-border bg-success-subtle px-3 py-2 text-sm text-success-subtle-foreground"
            data-testid="recipe-keyboard-finished"
          >
            {t("keyboard.dialog.finished")}
          </p>
        )}

        {/* 登録済み一覧（取り直しの導線） */}
        <div className="space-y-1">
          <p className="text-xs font-medium text-muted-foreground">
            {t("keyboard.dialog.assignedHeading")}
          </p>
          <ul className="space-y-0.5">
            {KEYBOARD_REGISTRATION_ORDER.map((entry) => {
              const binding = bindingOf(state.bindings, entry);
              return (
                <li
                  key={entry}
                  className="flex items-center justify-between gap-2 text-xs"
                >
                  <span className="text-foreground">
                    {keyboardTargetLabel(entry, t)}
                  </span>
                  <span className="flex items-center gap-2">
                    {/* ★「未登録」は除外の表示とは別物である（§4.3-3）。色も文言も分ける。 */}
                    <span
                      className={
                        binding === undefined
                          ? "text-muted-foreground"
                          : "font-medium text-foreground"
                      }
                      data-testid={`recipe-keyboard-assigned-${keyboardTargetSlug(entry)}`}
                      data-state={binding === undefined ? "unassigned" : "assigned"}
                    >
                      {binding === undefined
                        ? t("keyboard.dialog.unassigned")
                        : displayKeyLabel(binding, t)}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleRetake(entry)}
                      className="rounded border border-input bg-card px-1.5 py-0.5 hover:bg-muted"
                      data-testid={`recipe-keyboard-retake-${keyboardTargetSlug(entry)}`}
                    >
                      {t("keyboard.dialog.retake")}
                    </button>
                  </span>
                </li>
              );
            })}
          </ul>
        </div>

        {saveFailed && (
          <p
            className="rounded border border-destructive-border bg-destructive-subtle px-3 py-2 text-xs text-destructive-subtle-foreground"
            data-testid="recipe-keyboard-save-failed"
          >
            {t("keyboard.dialog.saveFailed")}
          </p>
        )}

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleSave}
            className="rounded bg-info px-3 py-1.5 text-sm font-medium text-info-foreground hover:bg-info/90"
            data-testid="recipe-keyboard-save"
          >
            {t("keyboard.dialog.save")}
          </button>
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="rounded border border-input bg-card px-3 py-1.5 text-sm font-medium hover:bg-muted"
            data-testid="recipe-keyboard-abort"
          >
            {t("keyboard.dialog.cancel")}
          </button>
          <button
            type="button"
            onClick={() => {
              onClear();
              onOpenChange(false);
            }}
            className="rounded border border-destructive-border bg-card px-3 py-1.5 text-sm font-medium text-destructive hover:bg-destructive-subtle"
            data-testid="recipe-keyboard-reset"
          >
            {t("keyboard.dialog.clearAll")}
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
