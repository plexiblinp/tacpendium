import { describe, it, expect } from "vitest";

// M51-02b: 前置きの文を locale から引くため、実物の i18n(ja)を読む。
import "@/lib/i18n";

import { adoptErrorMessage, materializeErrorMessage } from "./materializeError";

// ★★M31-01 レビュー(高-1): materialize の失敗理由を画面へ届ける。
//   着手前は理由を捨てており、利用者は「なぜ作れないのか」を知る手段が無かった。
describe("materializeErrorMessage", () => {
  it("★VAL-C15 の検証エラーは、各 issue の message を並べて出す", () => {
    const body = JSON.stringify({
      error: {
        code: "validation_failed",
        details: {
          validations: {
            issues: [
              { code: "VAL-C15", severity: "error", field: "damage", message: "ダメージは本登録では必須です" },
              { code: "VAL-C15", severity: "error", field: "saGaugeConsumed", message: "SAゲージ消費は本登録では必須です" },
            ],
          },
        },
      },
    });
    const msg = materializeErrorMessage(new Error(`HTTP 400: ${body}`));
    expect(msg).toContain("ダメージは本登録では必須です");
    expect(msg).toContain("SAゲージ消費は本登録では必須です");
  });

  // ★警告は理由にならない。⇒ error だけを拾う。
  it("★warning は出さない", () => {
    const body = JSON.stringify({
      error: {
        details: {
          validations: {
            issues: [{ code: "VAL-C11", severity: "warning", field: "okiOptions", message: "ノーゲージ版がありません" }],
          },
        },
      },
    });
    const msg = materializeErrorMessage(new Error(`HTTP 400: ${body}`));
    expect(msg).not.toContain("ノーゲージ版がありません");
  });

  // ★JSON でない失敗(通信エラー等)でも握り潰さない。
  it("★JSON でない Error は元の message を残す", () => {
    const msg = materializeErrorMessage(new Error("Failed to fetch"));
    expect(msg).toContain("Failed to fetch");
  });

  it("★Error ですらない値でも文言を返す(落ちない)", () => {
    expect(materializeErrorMessage(undefined)).toContain("生成に失敗しました");
  });
});

// ★M43-10: 採用の拒否(VAL-C17)の理由を捨てない。
describe("adoptErrorMessage", () => {
  it("VAL-C17 の message を採用の失敗として出す", () => {
    const body = JSON.stringify({
      error: {
        code: "validation_failed",
        message: "バリデーションエラーがあります",
        details: {
          validations: {
            issues: [
              // ★M51-01: VAL-C17 は訳文を持つ(errors.val)。⇒ 本文はサーバの実際の文面(MessageC17PunishAdoptRequiresPC)にする。
              { code: "VAL-C17", severity: "error", field: "hitType", message: "確定反撃に採用できるのはパニッシュカウンター版のコンボだけです。パニッシュカウンター版を作ってから採用してください" },
            ],
          },
        },
      },
    });
    const msg = adoptErrorMessage(new Error(`HTTP 400: ${body}`));
    expect(msg).toBe(
      "確定反撃に採用できませんでした: 確定反撃に採用できるのはパニッシュカウンター版のコンボだけです。パニッシュカウンター版を作ってから採用してください",
    );
  });

  it("Error でない値でも文言を返す", () => {
    expect(adoptErrorMessage(42)).toBe("確定反撃に採用できませんでした");
  });
});
