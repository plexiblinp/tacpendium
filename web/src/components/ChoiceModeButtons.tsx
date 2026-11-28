import { useTranslation } from "react-i18next";

/** 切り替えの 1 つ。labelKey は i18n のキー。 */
export interface ChoiceModeOption<T extends string> {
  mode: T;
  labelKey: string;
  testId: string;
}

/**
 * 「選び方」の切り替えボタン列(M55-04 でセットプレイ自動提案から共有の部品へ出した)。
 *
 * 使う面＝セットプレイ自動提案の「種類で選ぶ ／ 1 つの技を指定」(M54-02・`CHANGE-304`)と、
 * 確定反撃サーチの相手の技の選び場の「種類で選ぶ ／ 技を指定」(M55-04)。
 * ★DOM ・class ・testId はセットプレイの元の形のまま(セットプレイの golden を差 0 に保つ)。
 * ★状態は持たない。選んでいる値は呼び手が持つ。
 */
export function ChoiceModeButtons<T extends string>({
  labelKey,
  options,
  value,
  onChange,
  testId,
}: {
  /** 先頭のラベル(例「選び方」)の i18n のキー。 */
  labelKey: string;
  options: readonly ChoiceModeOption<T>[];
  value: T;
  onChange: (mode: T) => void;
  /** ボタン列を包む要素の testId。 */
  testId: string;
}) {
  const { t } = useTranslation();
  return (
    <div className="mb-2 flex items-center gap-1" data-testid={testId}>
      <span className="text-muted-foreground">{t(labelKey)}</span>
      {options.map((b) => (
        <button
          key={b.mode}
          type="button"
          onClick={() => onChange(b.mode)}
          aria-pressed={value === b.mode}
          data-testid={b.testId}
          className={`rounded px-2 py-1 ${value === b.mode ? "bg-info text-info-foreground" : "border border-input text-foreground"}`}
        >
          {t(b.labelKey)}
        </button>
      ))}
    </div>
  );
}
