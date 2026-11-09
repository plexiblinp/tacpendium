import { useTranslation } from "react-i18next";

interface Props {
  /** 待ちが明けるまでの残り秒(useRetryCountdown)。0 なら秒を出さない。 */
  remaining: number;
  /** 既存の失敗の表示と同じ testid を渡す(失敗は入力欄のすぐ下の 1 か所に出す)。 */
  testId: string;
}

/**
 * TooManyAttemptsMessage は 429(照合を一時的に受け付けない。M53-03)の表示である。
 *
 * ★残り秒が分かる間は「あと N 秒」を出す。数え終わった後・待ち時間が分からないときは秒を出さない。
 * 文言は推測(指示書 §9.2)。
 */
export default function TooManyAttemptsMessage({ remaining, testId }: Props) {
  const { t } = useTranslation();
  return (
    <p className="text-sm text-destructive" role="alert" data-testid={testId}>
      {remaining > 0
        ? t("auth.tooManyAttempts.wait", { seconds: remaining })
        : t("auth.tooManyAttempts.unknown")}
    </p>
  );
}
