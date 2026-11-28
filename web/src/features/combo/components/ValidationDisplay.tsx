import { AlertCircle, AlertTriangle } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { translateValidationIssue } from "@/lib/api-error-message";
import type { ValidationIssue, ValidationResult } from "../types";

interface Props {
  result?: ValidationResult | null;
  /**
   * M24-04(SM-148): issue の `field` を画面の呼び名へ写す関数(任意)。
   * ★渡さなければ従来どおり field をそのまま出す。
   * ★★`field` はデータとしては生のフィールド名のまま持つ——タブの振り分け
   *   (editorTabs.ts)が同じ値を見るため、表示のために書き換えると照合できなくなる。
   *   ⇒ 翻訳は表示のここで行う(語彙を 2 つ持たない)。
   */
  fieldLabel?: (field: string) => string;
  /**
   * ★★M56-05(§9.4-2): 誤り 1 件ごとに、本文の後ろへ添える注記(任意)。undefined なら何も添えない。
   *   その場の編集で、出していない欄の誤りに「ここでは直せません」を添えるのに使う。
   */
  issueNote?: (issue: ValidationIssue) => string | undefined;
}

export function ValidationDisplay({ result, fieldLabel, issueNote }: Props) {
  // M51-01: issue の文面はコードから訳文を引く(訳文が無いコードはサーバの message のまま)。
  const { t } = useTranslation();
  const labelOf = fieldLabel ?? ((field: string) => field);
  if (!result || result.issues.length === 0) {
    return null;
  }
  const errors = result.issues.filter((i) => i.severity === "error");
  const warnings = result.issues.filter((i) => i.severity === "warning");

  return (
    <div className="space-y-2">
      {errors.length > 0 && (
        <Card className="border-destructive-border bg-destructive-subtle">
          <CardContent className="p-3">
            <ul className="space-y-1 text-sm text-destructive-subtle-foreground">
              {errors.map((e, idx) => (
                <li key={`err-${idx}`} className="flex items-start gap-2">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-destructive" />
                  <span>
                    <Badge variant="destructive" className="mr-1 text-xs font-mono">{e.code}</Badge>
                    {e.field ? <span className="font-semibold">{labelOf(e.field)}: </span> : null}
                    {translateValidationIssue(e, t)}
                    <IssueNote note={issueNote?.(e)} />
                  </span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}
      {warnings.length > 0 && (
        <Card className="border-warning-border bg-warning-subtle">
          <CardContent className="p-3">
            <ul className="space-y-1 text-sm text-warning-subtle-foreground">
              {warnings.map((w, idx) => (
                <li key={`warn-${idx}`} className="flex items-start gap-2">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
                  <span>
                    <Badge variant="secondary" className="mr-1 text-xs font-mono bg-warning-subtle text-warning-subtle-foreground">{w.code}</Badge>
                    {w.field ? <span className="font-semibold">{labelOf(w.field)}: </span> : null}
                    {translateValidationIssue(w, t)}
                    <IssueNote note={issueNote?.(w)} />
                  </span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

/** ★M56-05: 誤り 1 件の後ろへ添える注記(無ければ何も描かない)。 */
function IssueNote({ note }: { note: string | undefined }) {
  if (!note) return null;
  return (
    <span className="ml-1 font-semibold" data-testid="validation-issue-note">
      {note}
    </span>
  );
}
