import { useMemo, useState } from "react";
import { Trans, useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";

import Header from "@/components/Header";
import PageTitle from "@/components/PageTitle";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useCharacters } from "@/features/character/hooks/useCharacters";
import CharacterSelector from "@/features/mycombo/components/CharacterSelector";
import { copyPlainText } from "@/features/combo-io/clipboard";
import { useIntakeBuildCsv, useIntakeResolve } from "@/features/intake/api";
import {
  INTAKE_EXAMPLE_AI_OUTPUT,
  INTAKE_EXAMPLE_COMBOS,
  INTAKE_EXAMPLE_RESOLVING_MOVE,
  INTAKE_EXAMPLE_UNRESOLVED_RAW,
} from "@/features/intake/examples";
import { buildIntakePrompt } from "@/features/intake/prompt";
import {
  buildCsvPayload,
  comboHasExcludedStep,
  countUnresolved,
  effectiveMoveCode,
  isStepExcluded,
  isStepResolved,
  stepKey,
  unresolvedHint,
  unresolvedKind,
  type StepExclusions,
  type StepOverrides,
} from "@/features/intake/review";
import type { IntakeResolveResponse } from "@/features/intake/types";
import { intakeUserRulesStorage } from "@/features/intake/user-rules-storage";
import { useMovesByCharacter } from "@/features/moves/api";
import { moveCategoryLabel } from "@/features/moves/types";
import { apiErrorReason } from "@/lib/api-error-message";

// 画面: 他から引っ越し(DES-005 §5.14 の突合動線の拡張・M17-04)。
//
// ★★【M24-07 で改称】画面名は「取込ヘルパー」→「引っ越し取込」。
// ★★【M38-02 で再改称(2026-09-17・D-892)】「引っ越し取込」→「他から引っ越し」。
//   ⇒ 2 度目の改名である。表示語の正本はこの h1(★M51-02b から ja.json の intake.title)と
//   ヘッダの NAV_LINKS である。★M51-02b で本画面の文言を intake.* へ移した(英語の画面)。
//   ★ただし外部の AI に貼るプロンプト(prompt.ts)と、その出力の見本(取り込める例)は日本語のまま
//     (§9.4-1 の開発者の決定)。照合へ送る貼付テキストも言語で変えない。
//   DES-005 §5.19 の見出し・画面一覧 row 19・§5.14 の連携口記述は旧名のままであり、
//   as-built 差分として設計卓へ回してある(M38-02 完了報告・設計伝達レポート §1/§6)。
// ① アプリ外プロンプト(コピー配布)→ ユーザーが AI で正規化 → ② 本画面が候補トークン列を厳密照合 →
// 未解決を人レビューで解決 → 取込 CSV を生成し既存 import プレビューへ連携する。
export default function IntakeHelperPage() {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { data: characters } = useCharacters();

  const [characterCode, setCharacterCode] = useState<string>("");
  const [text, setText] = useState<string>("");
  // (d) コンボのメモ(M17-05d)。プロンプトへ埋め込む本文。コンボ本体は永続化しない(CLAUDE.md §10.X)
  // ため、AI 出力欄(text)と同じく揮発 state で保持する(保存しない)。
  const [comboMemo, setComboMemo] = useState<string>("");
  // (c) ユーザー独自ルール(M17-05d)。localStorage から初期復元し、変更のたびに保存する。
  const [userRules, setUserRules] = useState<string>(() => intakeUserRulesStorage.load() ?? "");
  const [resolveResult, setResolveResult] = useState<IntakeResolveResponse | null>(null);
  const [overrides, setOverrides] = useState<StepOverrides>({});
  const [excluded, setExcluded] = useState<StepExclusions>({});

  const selectedCharacter = useMemo(
    () => characters?.find((c) => c.code === characterCode) ?? null,
    [characters, characterCode],
  );

  const { data: moves } = useMovesByCharacter(selectedCharacter?.id);

  const resolveM = useIntakeResolve();
  const buildCsvM = useIntakeBuildCsv();

  // 技セレクタの選択肢(value=move_code, label="技名 — code")。人レビューの直接指定に使う。
  // ★M51-02b: カテゴリと括弧は画面の言語。技名(nameJa)はデータのまま。
  const moveOptions = useMemo(() => {
    return (moves ?? []).map((m) => {
      const name = m.nameJa && m.nameJa.trim() !== "" ? m.nameJa : m.code;
      const category = moveCategoryLabel(m.category, t);
      return { code: m.code, label: t("intake.moveOption", { name, category, code: m.code }) };
    });
  }, [moves, t]);

  const unresolvedCount = useMemo(
    () => countUnresolved(resolveResult, overrides, excluded),
    [resolveResult, overrides, excluded],
  );

  const resetResults = () => {
    setResolveResult(null);
    setOverrides({});
    setExcluded({});
  };

  // (c) 自由ルールの変更を state と localStorage の両方へ反映する(保存の往復)。
  const handleUserRulesChange = (value: string) => {
    setUserRules(value);
    intakeUserRulesStorage.save(value);
  };

  const handleCopyPrompt = async () => {
    if (!selectedCharacter) return;
    // ★プロンプトは日本語のまま(§9.4-1)。キャラ名も nameJa(画面の言語で変えない)。
    const prompt = buildIntakePrompt(
      selectedCharacter.nameJa,
      moves ?? [],
      [],
      userRules,
      comboMemo,
    );
    try {
      // プレーンテキスト専用でコピーする(Web AI チャットの contenteditable へ貼るため。
      // text/html を書くと空/整形崩れになる)。
      await copyPlainText(prompt);
      toast.success(t("intake.toastCopied"));
    } catch {
      toast.error(t("intake.toastCopyFailed"));
    }
  };

  const handleResolve = () => {
    if (!characterCode || text.trim() === "") return;
    resolveM.mutate(
      { characterCode, text },
      {
        onSuccess: (data) => {
          setResolveResult(data);
          setOverrides({});
          setExcluded({});
        },
      },
    );
  };

  const handleProceed = () => {
    if (!resolveResult) return;
    const payload = buildCsvPayload(characterCode, resolveResult, overrides, excluded);
    if (payload.combos.length === 0) {
      toast.error(t("intake.noTargets"));
      return;
    }
    buildCsvM.mutate(payload, {
      onSuccess: (data) => {
        // 生成した combos.csv を既存 import プレビュー画面へ連携(検証・重複判定を再利用)。
        navigate("/import/combo", { state: { intakeCsvText: data.csvText } });
      },
    });
  };

  const setOverride = (comboIndex: number, stepOrder: number, code: string) => {
    setOverrides((prev) => ({ ...prev, [stepKey(comboIndex, stepOrder)]: code }));
  };

  const setExcludeStep = (comboIndex: number, stepOrder: number, on: boolean) => {
    setExcluded((prev) => ({ ...prev, [stepKey(comboIndex, stepOrder)]: on }));
  };

  return (
    <main className="min-h-screen bg-muted/40 text-foreground">
      <Header />
      <div className="max-w-7xl mx-auto px-4 py-6 space-y-6" data-page-width="fixed">
        <div>
          <PageTitle className="text-xl font-bold">{t("intake.title")}</PageTitle>
          <p className="text-sm text-muted-foreground mt-1 sm:mt-0">{t("intake.intro")}</p>
        </div>

        {/* ステップ1: キャラ・コンボ入力 + プロンプトのコピー(M17-05d で上から順に入力→コピーの動線へ) */}
        <section className="space-y-3">
          <h2 className="text-base font-semibold">{t("intake.step1Heading")}</h2>
          <div className="space-y-1">
            <Label>{t("intake.characterLabel")}</Label>
            {/* ★M24-02 §4.3.2: 独自の native select をやめ、共有部品へ寄せた。
                ★本画面が持つのは id ではなく code である(照合 API が code を取る)。
                  共有部品は id で扱うため、境界で id ⇄ code を変換する。
                  変換を呼び出し側に置くのは、共有部品へ code の概念を持ち込むと
                  他の 13 コントロールにも不要な分岐が生えるからである。 */}
            <CharacterSelector
              selectedCharacterId={selectedCharacter?.id ?? null}
              onChange={(characterId) => {
                const picked = characters?.find((c) => c.id === characterId);
                setCharacterCode(picked?.code ?? "");
                resetResults();
              }}
              placeholder={t("intake.characterPlaceholder")}
              ariaLabel={t("intake.characterLabel")}
              data-testid="intake-helper-character"
            />
          </div>
          {selectedCharacter && moves && moves.length === 0 && (
            <p className="text-sm text-warning" role="status">
              {t("intake.noMoves")}
            </p>
          )}

          {/* (d) コンボのメモの入力欄(M17-05d)。コピー時にプロンプト本文へ埋め込む。
              コンボ本体は永続化しない(CLAUDE.md §10.X)ため保存しない揮発入力。 */}
          <div className="space-y-1">
            <Label htmlFor="combo-memo">{t("intake.memoLabel")}</Label>
            <textarea
              id="combo-memo"
              className="w-full min-h-32 rounded border border-input bg-card text-card-foreground p-2 font-mono text-sm"
              placeholder={t("intake.memoPlaceholder")}
              value={comboMemo}
              onChange={(e) => setComboMemo(e.target.value)}
            />
            <p className="text-xs text-muted-foreground">{t("intake.memoHint")}</p>
          </div>

          {/* (c) ユーザー独自ルールの自由入力欄(M17-05d)。コピー時にプロンプト本文へ結合され、localStorage に保存される。 */}
          <div className="space-y-1">
            <Label htmlFor="user-rules">{t("intake.rulesLabel")}</Label>
            <textarea
              id="user-rules"
              className="w-full min-h-20 rounded border border-input bg-card text-card-foreground p-2 text-sm"
              placeholder={t("intake.rulesPlaceholder")}
              value={userRules}
              onChange={(e) => handleUserRulesChange(e.target.value)}
            />
            <p className="text-xs text-muted-foreground">{t("intake.rulesHint")}</p>
          </div>

          {/* (b) 入力整形のお願い 3 件(M17-05d)。プロンプト本文にも同内容が入る。画面側は折りたたみで縦伸びを抑える。 */}
          <details className="rounded border border-border bg-card text-card-foreground p-3 text-sm">
            <summary className="cursor-pointer font-medium text-foreground">
              {t("intake.tips.summary")}
            </summary>
            <ol className="mt-2 list-decimal space-y-2 pl-5 text-muted-foreground">
              {/* ★M51-02b: 利用者のメモへの助言＝画面の文言(訳す)。en の例は英語の記法。 */}
              <li>{t("intake.tips.expand")}</li>
              <li>{t("intake.tips.boundary")}</li>
              <li>
                {t("intake.tips.branch")}
                <pre className="mt-2 overflow-x-auto whitespace-pre-wrap rounded bg-muted/40 p-2 font-mono text-xs">
{t("intake.tips.branchExample")}
                </pre>
              </li>
            </ol>
          </details>

          {/* 入力(キャラ・コンボ・独自ルール)を上でそろえてからコピーする動線 */}
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Button onClick={handleCopyPrompt} disabled={!selectedCharacter}>
              {t("intake.copyPrompt")}
            </Button>
            {!selectedCharacter && (
              <p className="text-sm text-warning" role="status">
                {t("intake.selectCharacterFirst")}
              </p>
            )}
          </div>

          {/* (a) 複数の AI サービスを試す旨の明示(M17-05d)。特定モデルは単一指名しない。 */}
          <p className="text-sm text-muted-foreground" role="note">
            {t("intake.tryOtherAi")}
          </p>
        </section>

        {/* ステップ2: AI 出力の貼り付けと照合 */}
        <section className="space-y-3">
          <h2 className="text-base font-semibold">{t("intake.step2Heading")}</h2>
          <textarea
            className="w-full min-h-40 rounded border border-input bg-card text-card-foreground p-2 font-mono text-sm"
            placeholder={t("intake.pastePlaceholder")}
            value={text}
            onChange={(e) => setText(e.target.value)}
          />

          {/* 取り込める形式のヒント(M17-05d 追補)。パーサは「1 行 1 ステップ・行頭がコンボ番号・
              列はパイプ | かタブ区切り」を拾う(internal/service/intake.ParseInput)。改行が消えると
              取り込めないため、一部の AI で 1 行に潰れるケースの対処と、実サンプルの取込結果を併記する。 */}
          <details className="rounded border border-border bg-card text-card-foreground p-3 text-sm">
            <summary className="cursor-pointer font-medium text-foreground">
              {t("intake.format.summary")}
            </summary>
            <div className="mt-2 space-y-3 text-muted-foreground">
              <p>
                <Trans
                  i18nKey="intake.format.rule"
                  components={{
                    code: <code className="rounded bg-muted px-1" />,
                    strong: <strong />,
                  }}
                />
              </p>
              <p className="text-warning">
                <Trans i18nKey="intake.format.collapse" components={{ strong: <strong /> }} />
              </p>
              <p className="font-medium text-foreground">{t("intake.format.exampleTitle")}</p>
              {/* ★見本はプロンプトの出力形式の見本＝日本語のまま(§9.4-1)。E2E が名指しで除く。 */}
              <pre
                className="overflow-x-auto whitespace-pre rounded bg-muted/40 p-2 font-mono text-xs"
                data-i18n-data="intake-example"
              >
                {INTAKE_EXAMPLE_AI_OUTPUT}
              </pre>
              <p className="font-medium text-foreground">
                {t("intake.format.resultTitle", { n: INTAKE_EXAMPLE_COMBOS.length })}
              </p>
              <ul className="list-disc space-y-1 pl-5">
                {INTAKE_EXAMPLE_COMBOS.map((steps, i) => (
                  <li key={i}>
                    <Trans
                      i18nKey="intake.format.comboLine"
                      values={{ n: i + 1 }}
                      components={{ steps: <span data-i18n-data="intake-example">{steps}</span> }}
                    />
                  </li>
                ))}
              </ul>
              <p className="text-xs text-muted-foreground">
                <Trans
                  i18nKey="intake.format.note"
                  components={{
                    code: <code className="rounded bg-muted px-1" />,
                    ex1: <span data-i18n-data="intake-example">{INTAKE_EXAMPLE_UNRESOLVED_RAW}</span>,
                    ex2: <span data-i18n-data="intake-example">{INTAKE_EXAMPLE_RESOLVING_MOVE}</span>,
                  }}
                />
              </p>
            </div>
          </details>

          <div className="flex items-center gap-3">
            <Button
              onClick={handleResolve}
              data-testid="intake-resolve"
              disabled={!characterCode || text.trim() === "" || resolveM.isPending}
            >
              {resolveM.isPending ? t("intake.resolvePending") : t("intake.resolve")}
            </Button>
            {!characterCode && (
              <p className="text-sm text-warning" role="status">
                {t("intake.selectCharacterFirst")}
              </p>
            )}
          </div>
          {resolveM.isError && (
            <p className="text-sm text-destructive" role="alert">
              {t("intake.resolveFailed", { reason: apiErrorReason(resolveM.error, t) })}
            </p>
          )}
        </section>

        {/* ステップ3: 人レビュー(未解決の解決) */}
        {resolveResult && (
          <section className="space-y-3" aria-label={t("intake.resultAria")}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-base font-semibold">{t("intake.step3Heading")}</h2>
              <p className="text-sm text-muted-foreground">
                {t("intake.resultSummary", {
                  total: resolveResult.summary.totalSteps,
                  resolved: resolveResult.summary.totalSteps - unresolvedCount,
                  unresolved: unresolvedCount,
                })}
              </p>
            </div>
            {!resolveResult.movesAvailable && (
              <p className="text-sm text-warning" role="status">
                {t("intake.noMovesResult")}
              </p>
            )}

            {resolveResult.combos.map((combo) => (
              <div key={combo.comboIndex} className="space-y-1">
                <h3 className="text-sm font-semibold text-foreground">
                  {t("intake.comboHeading", { n: combo.comboIndex })}
                </h3>
                <div className="overflow-x-auto rounded border border-border bg-card text-card-foreground">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-12">#</TableHead>
                        <TableHead>{t("intake.colRawText")}</TableHead>
                        <TableHead>{t("intake.colTokens")}</TableHead>
                        <TableHead>{t("intake.colNameCandidate")}</TableHead>
                        <TableHead>{t("intake.colConfidence")}</TableHead>
                        <TableHead>{t("intake.colStatus")}</TableHead>
                        <TableHead>{t("intake.colMove")}</TableHead>
                        <TableHead className="w-16">{t("intake.colExclude")}</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {combo.steps.map((step) => {
                        const excludedFlag = isStepExcluded(combo.comboIndex, step, excluded);
                        const resolved = isStepResolved(combo.comboIndex, step, overrides);
                        const current = effectiveMoveCode(combo.comboIndex, step, overrides);
                        // 強調: 除外は灰色・解決/除外どちらでもない未解決のみ amber。
                        const rowClass = excludedFlag
                          ? "bg-muted text-muted-foreground"
                          : resolved
                            ? undefined
                            : "bg-warning-subtle";
                        return (
                          <TableRow
                            key={step.stepOrder}
                            data-resolved={resolved}
                            data-excluded={excludedFlag}
                            /* 未解決の理由(候補あり / 候補なし)。E2E がこの 2 つを
                               見分けられることを主張する(M20-07 §4.3-4・E-84)。
                               除外行は「解決不要」であり未解決ではないため付けない。 */
                            data-unresolved-kind={
                              resolved || excludedFlag ? undefined : unresolvedKind(step)
                            }
                            className={rowClass}
                          >
                            <TableCell className="text-right">{step.stepOrder}</TableCell>
                            <TableCell>{step.rawText || "—"}</TableCell>
                            <TableCell className="font-mono text-xs">
                              {step.tokens || "—"}
                            </TableCell>
                            <TableCell>{step.nameCandidate || "—"}</TableCell>
                            {/* 確信度(参考)。低/? が多い＝推測で埋めている疑い(§4.3 の観察点)。
                                備考は title でホバー参照できる。 */}
                            <TableCell className="text-xs" title={step.note || undefined}>
                              {step.confidence || "—"}
                              {step.note ? " *" : ""}
                            </TableCell>
                            <TableCell>
                              {excludedFlag ? (
                                <Badge variant="outline">{t("intake.badgeExcluded")}</Badge>
                              ) : resolved ? (
                                <Badge variant="secondary">
                                  {step.resolvedVia === "alias"
                                    ? t("intake.viaAlias")
                                    : step.resolvedVia === "token"
                                      ? t("intake.viaToken")
                                      : t("intake.viaManual")}
                                </Badge>
                              ) : (
                                /* ★「候補が複数あって決められなかった」と「そもそも 1 つも
                                   当たらなかった」を別の顔で出す(M20-07 §4.3-4・E-84)。
                                   同じ「未解決」で出すと、利用者は次に何をすべきか判断できない
                                   ——前者は選ぶ作業、後者は自分で探す作業である。 */
                                <Badge variant="destructive" title={unresolvedHint(step, t)}>
                                  {step.candidates.length > 0
                                    ? t("intake.unresolvedWithCandidates", { n: step.candidates.length })
                                    : t("intake.unresolvedNoCandidates")}
                                </Badge>
                              )}
                            </TableCell>
                            <TableCell>
                              <select
                                className="block h-8 w-full max-w-xs rounded border border-input bg-card text-card-foreground px-2 text-xs disabled:opacity-50"
                                value={current}
                                disabled={excludedFlag}
                                onChange={(e) =>
                                  setOverride(combo.comboIndex, step.stepOrder, e.target.value)
                                }
                                aria-label={t("intake.selectMoveAria", { n: step.stepOrder })}
                              >
                                <option value="">{t("intake.unresolvedOption")}</option>
                                {/* ★候補を独立したグループで先頭に置く(M20-07)。
                                    旧実装は「全技リストに含まれる code を候補から除く」形で
                                    あったため、候補は必ず全技リストに含まれる以上、
                                    このグループは常に空だった=候補があっても人に見えなかった。 */}
                                {step.candidates.length > 0 && (
                                  <optgroup label={t("intake.candidatesGroup", { n: step.candidates.length })}>
                                    {step.candidates.map((c) => (
                                      <option key={`cand-${c}`} value={c}>
                                        {moveOptions.find((o) => o.code === c)?.label ?? c}
                                      </option>
                                    ))}
                                  </optgroup>
                                )}
                                <optgroup label={t("intake.allMovesGroup")}>
                                  {moveOptions.map((o) => (
                                    <option key={o.code} value={o.code}>
                                      {o.label}
                                    </option>
                                  ))}
                                </optgroup>
                              </select>
                            </TableCell>
                            <TableCell>
                              <input
                                type="checkbox"
                                checked={excludedFlag}
                                onChange={(e) =>
                                  setExcludeStep(
                                    combo.comboIndex,
                                    step.stepOrder,
                                    e.target.checked,
                                  )
                                }
                                aria-label={t("intake.excludeAria", { n: step.stepOrder })}
                              />
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </div>
                {comboHasExcludedStep(combo, excluded) && (
                  <p className="text-xs text-warning" role="status">
                    {t("intake.excludedNote")}
                  </p>
                )}
              </div>
            ))}

            {/* ステップ4: 既存 import へ連携 */}
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Button
                onClick={handleProceed}
                disabled={unresolvedCount > 0 || buildCsvM.isPending}
              >
                {buildCsvM.isPending ? t("intake.proceedPending") : t("intake.proceed")}
              </Button>
              {unresolvedCount > 0 && (
                <p className="text-sm text-warning" role="status">
                  {t("intake.unresolvedBlock", { n: unresolvedCount })}
                </p>
              )}
              {buildCsvM.isError && (
                <p className="text-sm text-destructive" role="alert">
                  {t("intake.buildCsvFailed", { reason: apiErrorReason(buildCsvM.error, t) })}
                </p>
              )}
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
