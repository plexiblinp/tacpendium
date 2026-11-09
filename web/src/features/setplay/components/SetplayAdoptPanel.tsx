import { useTranslation } from "react-i18next";

// M19-03 §4.5: 採用時の「確認できた条件」。M19-07 追補で、項目10 と同じ 2×2 グリッドを
// 描く共有コンポーネントへ寄せた(語彙・セルの組・i18n キーはそちらが正典を参照する)。
import { VerifiedConditionsField } from "@/features/setup/components/VerifiedConditionsField";

import type { SetplaySuggestionAdopt } from "../hooks/useSetplaySuggestionAdopt";

interface Props {
  adopt: SetplaySuggestionAdopt;
  displayName: (moveId: number, code: string) => string;
}

/** 提案の 1 行を採用するときの入力(名前 ・ジャンプから出す技 ・確認できた条件)と保存 ／ 取消。 */
export function SetplayAdoptPanel({ adopt, displayName }: Props) {
  const { t } = useTranslation();
  const {
    name,
    changeName,
    isSafeJump,
    jumpAttackId,
    changeJumpAttack,
    jumpAttackCandidates,
    cannotSaveSafeJump,
    confirmed,
    setConfirmed,
    duplicate,
    isError,
    isPending,
    confirmAdopt,
    cancelAdopt,
  } = adopt;
  return (
    <div className="mt-2 space-y-1">
      <label className="block text-xs text-muted-foreground">
        {t("setplay.adoptNameLabel")}
        <input
          type="text"
          value={name}
          onChange={(e) => changeName(e.target.value)}
          className="mt-1 w-full rounded border border-input px-2 py-1 text-sm"
          aria-label={t("setplay.adoptNameLabel")}
        />
      </label>
      {/* M47-04(A5): 安全飛びの採用ではジャンプから出す技を選ぶ(「技を出さない」も可)。 */}
      {isSafeJump && (
        <label className="block text-xs text-muted-foreground">
          {t("setplay.safeJumpAttackLabel")}
          <select
            value={jumpAttackId ?? ""}
            onChange={(e) => changeJumpAttack(e.target.value)}
            className="mt-1 w-full rounded border border-input px-2 py-1 text-sm"
            aria-label={t("setplay.safeJumpAttackLabel")}
            data-testid="setplay-safe-jump-attack"
          >
            <option value="">{t("setplay.safeJumpJumpOnly")}</option>
            {jumpAttackCandidates.map((m) => (
              <option key={m.id} value={m.id}>
                {displayName(m.id, m.code)}
              </option>
            ))}
          </select>
        </label>
      )}
      {cannotSaveSafeJump && (
        <p className="text-xs text-destructive" data-testid="setplay-safe-jump-no-jump-forward">
          {t("setplay.safeJumpNoJumpForward")}
        </p>
      )}
      {/* M19-03 §4.5: 「確認できた条件」。既定は全て未チェックで、チェックせずに
          採用できる。成立(ok)のみを記録し、不成立と note はここでは扱わない。
          M19-07 追補: 項目10(コンボ詳細の「成立条件を編集」)と同じ 2×2 グリッドへ
          統一した。fieldset の testid は既存契約のため据え置く。 */}
      <VerifiedConditionsField
        value={confirmed}
        onChange={setConfirmed}
        testIdPrefix="setplay-confirmed"
        fieldsetTestId="setplay-confirmed-conditions"
      />
      {duplicate && (
        <p className="text-xs text-destructive">{t("setplay.adoptDuplicate")}</p>
      )}
      {isError && !duplicate && (
        <p className="text-xs text-destructive">{t("setplay.adoptError")}</p>
      )}
      <div className="flex gap-2">
        <button
          type="button"
          onClick={confirmAdopt}
          disabled={isPending || name.trim() === "" || cannotSaveSafeJump}
          data-testid="setplay-adopt-save"
          className="rounded bg-info px-2 py-1 text-xs text-info-foreground hover:bg-info/90 disabled:opacity-50"
        >
          {t("setplay.adoptSave")}
        </button>
        <button
          type="button"
          onClick={cancelAdopt}
          className="rounded border border-input px-2 py-1 text-xs text-foreground"
        >
          {t("setplay.adoptCancel")}
        </button>
      </div>
    </div>
  );
}
