import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { ValidationDisplay } from "@/features/combo/components/ValidationDisplay";
import { ApiError } from "@/features/combo/api";
import { classifySaveError } from "@/features/combo/saveError";
import { materializeErrorMessage } from "@/features/punish/materializeError";
import i18n from "@/lib/i18n";
import en from "@/locales/en.json";
import ja from "@/locales/ja.json";
import { apiErrorReason, translateApiErrorCode, translateValidationIssue, unreachableMessage } from "./api-error-message";

// M51-01: エラーのコードから訳文を引く(訳文が無いコードはサーバの message)。

afterEach(async () => {
  await i18n.changeLanguage("ja");
});

const SERVER_JA_C09 = "レシピが空です。少なくとも 1 ステップ必要です";

describe("translateValidationIssue", () => {
  it("訳文の在るコードは、選んだ言語の訳文を出す", async () => {
    const issue = { code: "VAL-C09", message: SERVER_JA_C09 };
    expect(translateValidationIssue(issue)).toBe(SERVER_JA_C09);
    await i18n.changeLanguage("en");
    expect(translateValidationIssue(issue)).toBe("The recipe is empty. At least 1 step is required");
  });

  it("訳文の無いコードは、サーバの message をそのまま出す(文面を消さない)", async () => {
    await i18n.changeLanguage("en");
    const issue = { code: "VAL-I05", message: "recipe JSON: unexpected end" };
    expect(translateValidationIssue(issue)).toBe(issue.message);
    expect(translateValidationIssue({ code: "", message: "生の文面" })).toBe("生の文面");
  });
});

// M51-02a: 値を埋め込む ・文面が 2 つの VAL-*。ja はサーバの文面のまま、en は値を差し込んだ訳文。
describe("値を埋め込む VAL-*(M51-02a)", () => {
  const C04 = { code: "VAL-C04", message: "ドライブゲージの開始残量は 0〜6 の範囲である必要があります(現在: 7.5)" };
  // ★M43-16: VAL-C19 の文面はサーバ(internal/service/combo/m43_16_damage_range_test.go が逐語で固定)と同じ。
  const C19 = { code: "VAL-C19", field: "damage", message: "ダメージは 0〜99999 の範囲である必要があります(現在: -1)" };
  const RANGE = {
    code: "VAL-RANGE",
    field: "carryDistanceMass",
    message: "運び量は 0〜160 マスの範囲である必要があります(現在: 200)",
  };
  const C15 = { code: "VAL-C15", field: "damage", message: "ダメージは本登録では必須です" };
  const C08 = { code: "VAL-C08", message: "技 id=12 は character_id=3 に存在しません" };
  const C08_FAIL = { code: "VAL-C08", message: "技の存在確認に失敗しました: db closed" };
  const C11 = {
    code: "VAL-C11",
    message: "起き攻め(throw_meaty / back_tech)のドライブラッシュ版がありますが、ノーゲージ版がありません。ノーゲージ版も設定してください",
  };
  const C12a = { code: "VAL-C12", message: "ラッシュ版 move id=40 の元技 id=4 は character_id=2 に存在しません" };
  const C12b = { code: "VAL-C12", message: "ラッシュ版 move id=40 に対応する元技が見つかりません" };
  const S03 = { code: "VAL-S03", message: "ステップ 2 の技 ID(77) はこのキャラクターに存在しません" };
  const C14 = { code: "VAL-C14", message: "同じ内容のコンボ 3 件がゴミ箱にもあります(登録は成功しています)" };
  const all = [C04, C19, RANGE, C15, C08, C08_FAIL, C11, C12a, C12b, S03, C14];

  it("ja はサーバの文面をそのまま出す(1 字も変えない)", () => {
    for (const issue of all) expect(translateValidationIssue(issue)).toBe(issue.message);
  });

  it("en は値を差し込んだ訳文", async () => {
    await i18n.changeLanguage("en");
    expect(translateValidationIssue(C04)).toBe("The starting Drive gauge must be between 0 and 6 (current: 7.5)");
    expect(translateValidationIssue(C19)).toBe("Damage must be between 0 and 99999 (current: -1)");
    expect(translateValidationIssue(RANGE)).toBe("Carry distance must be between 0 and 160 squares (current: 200)");
    expect(translateValidationIssue(C15)).toBe("Damage is required for final registration");
    expect(translateValidationIssue(C08)).toBe("Move id=12 does not exist for character_id=3");
    expect(translateValidationIssue(C08_FAIL)).toBe("Could not check that the move exists");
    expect(translateValidationIssue(C11)).toContain("(throw_meaty / back_tech)");
    expect(translateValidationIssue(C12a)).toBe(
      "The original move id=4 of Drive Rush move id=40 does not exist for character_id=2",
    );
    expect(translateValidationIssue(C12b)).toBe("No original move was found for Drive Rush move id=40");
    expect(translateValidationIssue(S03)).toBe("The move (ID 77) in step 2 does not exist for this character");
    expect(translateValidationIssue(C14)).toBe(
      "3 combo(s) with the same content are also in the trash (registration succeeded)",
    );
  });

  it("文面が 2 つ: VAL-C02 は details で分ける ・VAL-C01 / S01 は 1 つの文面", async () => {
    await i18n.changeLanguage("en");
    const dup = {
      code: "VAL-C02",
      message: "同一キャラ・同一レシピ・同一状況のコンボが既に存在します(id=9)",
      details: { existingComboId: 9 },
    };
    const fail = { code: "VAL-C02", message: "重複判定に失敗しました: x" };
    expect(translateValidationIssue(dup)).toBe(
      "A combo with the same character, recipe and situation already exists (id=9)",
    );
    expect(translateValidationIssue(fail)).toBe("Could not check for duplicate combos");
    expect(translateValidationIssue({ code: "VAL-C01", message: "character_id=5 のキャラクターが存在しません" })).toBe(
      "The character does not exist or could not be checked",
    );
    expect(translateValidationIssue({ code: "VAL-S01", message: "キャラクター ID は必須です" })).toBe(
      "The character does not exist or was not specified",
    );
    await i18n.changeLanguage("ja");
    expect(translateValidationIssue(dup)).toBe(dup.message);
    expect(translateValidationIssue(fail)).toBe(fail.message);
  });
});

describe("translateApiErrorCode", () => {
  it("訳文の在るコードは訳文 ・無いコード ・空のコードはサーバの message", async () => {
    await i18n.changeLanguage("en");
    expect(translateApiErrorCode("tag_name_duplicate", "同名のタグが既に存在します")).toBe(
      "A tag with the same name already exists",
    );
    expect(translateApiErrorCode("alias_conflict", "表記「x」は既に使われています")).toBe(
      "表記「x」は既に使われています",
    );
    expect(translateApiErrorCode(null, "x")).toBe("x");
    expect(translateApiErrorCode(undefined, "y")).toBe("y");
  });
});

describe("1 つのコードに複数の文面がある API のエラー(M51-02a ・D-1231)", () => {
  it("en はコードごとの汎用の訳文 ・ja はサーバの文面", async () => {
    expect(translateApiErrorCode("internal_error", "コンボの保存に失敗しました")).toBe("コンボの保存に失敗しました");
    expect(translateApiErrorCode("not_found", "プリセットが見つかりません")).toBe("プリセットが見つかりません");
    await i18n.changeLanguage("en");
    expect(translateApiErrorCode("internal_error", "コンボの保存に失敗しました")).toBe("A server error occurred");
    expect(translateApiErrorCode("version_conflict", "他で更新されました")).toBe(
      "This item was updated elsewhere. Reload and try again",
    );
  });

  it("12 コードとも ja は空文字(＝サーバの文面)・en は日本語を含まない訳文", () => {
    const codes = [
      "internal_error", "not_found", "invalid_id", "invalid_request", "invalid_query",
      "invalid_query_parameter", "invalid_query_param", "invalid_character_id", "invalid_game_id",
      "database_busy", "version_conflict", "validation_failed",
    ] as const;
    for (const c of codes) {
      expect(ja.errors.api[c]).toBe("");
      expect(en.errors.api[c]).not.toBe("");
    }
  });
});

describe("ja の訳文はサーバの文面と同じ(日本語の利用者の見え方を変えない)", () => {
  it("代表: VAL-C09 ・duplicate_setup ・current_user_required", () => {
    expect(ja.errors.val["VAL-C09"]).toBe(SERVER_JA_C09);
    expect(ja.errors.api.duplicate_setup).toBe("同一レシピのセットプレイが既にこのコンボに紐付いています");
    expect(ja.errors.api.current_user_required).toBe("操作する利用者を選んでください");
  });
});

describe("適用した経路", () => {
  it("ValidationDisplay は英語を選ぶと訳文で描く", async () => {
    await i18n.changeLanguage("en");
    render(
      <ValidationDisplay
        result={{ issues: [{ code: "VAL-C09", severity: "error", field: "steps", message: SERVER_JA_C09 }] }}
      />,
    );
    expect(screen.getByText(/The recipe is empty/)).toBeTruthy();
    expect(screen.queryByText(/レシピが空です/)).toBeNull();
  });

  it("classifySaveError の message は訳文(訳文が無いコードはサーバの message)", async () => {
    await i18n.changeLanguage("en");
    const dup = new ApiError(
      409,
      { error: { code: "duplicate_setup", message: "同一レシピのセットプレイが既にこのコンボに紐付いています" } },
      "同一レシピのセットプレイが既にこのコンボに紐付いています",
    );
    expect(classifySaveError(dup).message).toBe("A setplay with the same recipe is already linked to this combo");
    const internal = new ApiError(500, { error: { code: "internal_error", message: "サーバーエラーが発生しました" } }, "サーバーエラーが発生しました");
    expect(classifySaveError(internal).message).toBe("A server error occurred");
  });

  it("materializeErrorMessage の理由は訳文", async () => {
    await i18n.changeLanguage("en");
    const body = {
      error: {
        code: "validation_failed",
        message: "バリデーションエラーがあります",
        details: {
          validations: {
            issues: [{ code: "VAL-C17", severity: "error", message: ja.errors.val["VAL-C17"] }],
          },
        },
      },
    };
    const msg = materializeErrorMessage(new Error(`HTTP 400: ${JSON.stringify(body)}`));
    expect(msg).toContain("Only Punish Counter versions of combos can be adopted");
    const apiBody = { error: { code: "hit_type_not_materializable", message: ja.errors.api.hit_type_not_materializable } };
    expect(materializeErrorMessage(new Error(`HTTP 400: ${JSON.stringify(apiBody)}`))).toContain(
      "already a Punish Counter version",
    );
  });
});

// M51-02b: 生の `HTTP 400: {json}` を画面へ出していた経路の共通関数。
describe("apiErrorReason", () => {
  const body = JSON.stringify({ error: { code: "internal_error", message: "内部エラーが発生しました" } });

  it("ja: 本文の JSON からサーバの message を取り出す(生の JSON を出さない)", () => {
    expect(apiErrorReason(new Error(`HTTP 500: ${body}`))).toBe("内部エラーが発生しました");
  });

  it("en: コードの汎用の訳文", async () => {
    await i18n.changeLanguage("en");
    expect(apiErrorReason(new Error(`HTTP 500: ${body}`))).toBe(en.errors.api.internal_error);
  });

  it("JSON でない ・message が無いときは元の message を捨てない", () => {
    // ★TypeError でない Error は fetch の失敗とみなさない(M59-02 追補 A。コードの不具合を「届かない」と言わない)。
    expect(apiErrorReason(new Error("Failed to fetch"))).toBe("Failed to fetch");
    expect(apiErrorReason(new Error('HTTP 502: {"x":1}'))).toBe('HTTP 502: {"x":1}');
  });
});

// ★M59-02 追補 A(D-1386): サーバに届かない失敗(本文の無い 5xx ・fetch の失敗)。
describe("apiErrorReason(サーバに届かない・M59-02 追補 A)", () => {
  // ★M60-01: 入口の文と同じ文へ揃えた(開発者の決定 1 ・2)。
  const JA = "サーバーに接続できません。アプリが停止している可能性があります。";

  it("本文の無い 5xx(fetchJSON の形)は届かない旨と状態の数", () => {
    expect(apiErrorReason(new Error("HTTP 500: "))).toBe(`${JA}（HTTP 500）`);
    expect(apiErrorReason(new Error("HTTP 502:   "))).toBe(`${JA}（HTTP 502）`);
    // ★空の「:」で終わる旧の表示が出ないこと(followup combo-list-fetch-error-empty-message)。
    expect(apiErrorReason(new Error("HTTP 500: "))).not.toMatch(/:\s*$/);
  });

  it("本文の無い 5xx(ApiError の形＝本文に error が無い)も同じ", () => {
    expect(apiErrorReason(new ApiError(503, null, "HTTP 503"))).toBe(`${JA}（HTTP 503）`);
    expect(apiErrorReason(new ApiError(500, {} as never, "HTTP 500"))).toBe(`${JA}（HTTP 500）`);
  });

  it("fetch の失敗(TypeError)は状態の数を付けない", () => {
    expect(apiErrorReason(new TypeError("Failed to fetch"))).toBe(JA);
    expect(apiErrorReason(new TypeError("NetworkError when attempting to fetch resource."))).toBe(JA);
    expect(apiErrorReason(new TypeError("Load failed"))).toBe(JA);
    // ★Firefox の句点なしの形 ・Node(undici)の文面も(レビュー 低-4)。
    expect(apiErrorReason(new TypeError("NetworkError when attempting to fetch resource"))).toBe(JA);
    expect(apiErrorReason(new TypeError("fetch failed"))).toBe(JA);
  });

  it("コードの不具合の TypeError ・本文の無い 4xx は変えない", () => {
    expect(apiErrorReason(new TypeError("x is undefined"))).toBe("x is undefined");
    expect(apiErrorReason(new Error("HTTP 404: "))).toBe("HTTP 404: ");
  });

  it("本文のある誤りは今のまま(JSON ・JSON でない本文 ・構造で持つ本文)", () => {
    const body = JSON.stringify({ error: { code: "internal_error", message: "内部エラーが発生しました" } });
    expect(apiErrorReason(new Error(`HTTP 500: ${body}`))).toBe("内部エラーが発生しました");
    expect(apiErrorReason(new Error("HTTP 500: upstream broke"))).toBe("HTTP 500: upstream broke");
    expect(
      apiErrorReason(new ApiError(500, { error: { code: "internal_error", message: "内部エラーです" } }, "内部エラーです")),
    ).toBe("内部エラーです");
  });

  it("en ・zh-Hans ・zh-Hant ・ko は訳文、ja も空文字ではない", async () => {
    expect(ja.errors.unreachable).toBe(JA);
    for (const lng of ["en", "zh-Hans", "zh-Hant", "ko"]) {
      await i18n.changeLanguage(lng);
      const text = apiErrorReason(new Error("HTTP 500: "));
      expect(text).toContain("HTTP 500");
      expect(text).not.toBe("HTTP 500: ");
      expect(text).not.toContain("サーバ");
    }
    await i18n.changeLanguage("en");
    expect(apiErrorReason(new TypeError("Failed to fetch"))).toBe(en.errors.unreachable);
  });
});

// ★M60-01: 保存の失敗の経路が使う unreachableMessage(判定は apiErrorReason と同じ)。
describe("unreachableMessage(M60-01)", () => {
  const JA = "サーバーに接続できません。アプリが停止している可能性があります。";

  it("届かない失敗だけ文を返す(fetch の失敗 ・本文の無い 5xx)", () => {
    expect(unreachableMessage(new TypeError("Failed to fetch"))).toBe(JA);
    expect(unreachableMessage(new ApiError(500, null, "HTTP 500"))).toBe(`${JA}（HTTP 500）`);
    expect(unreachableMessage(new Error("HTTP 502: "))).toBe(`${JA}（HTTP 502）`);
  });

  it("それ以外は null(本文のある誤り ・本文の無い 4xx ・コードの不具合 ・Error でないもの)", () => {
    expect(unreachableMessage(new Error('HTTP 500: {"error":{"code":"internal_error","message":"x"}}'))).toBeNull();
    expect(unreachableMessage(new Error("HTTP 404: "))).toBeNull();
    expect(unreachableMessage(new TypeError("x is undefined"))).toBeNull();
    expect(unreachableMessage("Failed to fetch")).toBeNull();
  });
});

// ★M51-02c: 本文を構造で持つエラー(ApiError ・TagApiError)も読む。ゴミ箱の復元 ・完全削除 ・タグの経路。
describe("apiErrorReason(本文を構造で持つエラー・M51-02c)", () => {
  afterEach(async () => {
    await i18n.changeLanguage("ja");
  });

  const notFound = new ApiError(404, { error: { code: "not_found", message: "コンボが見つかりません" } }, "コンボが見つかりません");
  const notInTrash = new ApiError(
    409,
    { error: { code: "combo_not_in_trash", message: "permanent delete requires the combo to be soft-deleted first" } },
    "permanent delete requires the combo to be soft-deleted first",
  );

  // ★M65-01 §4.4: combo_not_in_trash の ja は空(＝サーバの英語の文を出す)だった。訳文を持たせた。
  //   not_found は空のまま(サーバの文面)。
  it("ja: not_found はサーバの文面 ・combo_not_in_trash は訳文", () => {
    expect(apiErrorReason(notFound)).toBe("コンボが見つかりません");
    expect(apiErrorReason(notInTrash)).toBe("完全に削除できるのはゴミ箱にあるコンボだけです。");
  });

  it("en: コードの訳文", async () => {
    await i18n.changeLanguage("en");
    expect(apiErrorReason(notFound)).toBe(en.errors.api.not_found);
    expect(apiErrorReason(notInTrash)).toBe(en.errors.api.combo_not_in_trash);
  });
});
