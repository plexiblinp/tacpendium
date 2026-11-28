import i18next, { type TFunction } from "i18next";

// API のエラーを、画面がエラーのコードから訳文を引いて出す(M51-01・D-1208)。
//
// ★規則は 1 つだけ: **コードに訳のキーが在れば訳文、無ければサーバの message をそのまま出す。**
//   ⇒ 訳文の無いコードで文面が消えることは無い(サーバの文面は変えていない)。
// ★キーの置き場
//   - 検証の issue(`VAL-*`): `errors.val.<code>`
//   - API のエラー(`error.code`): `errors.api.<code>`
// ★`ja` で訳文を持つコードの値はサーバの文面と同じ文字列にしてある(日本語の利用者の見え方を変えない)。
// ★★M51-02a で広げた(M51-01 の時点では「1 コード 1 文面」のものだけに持たせていた)。
//   - 1 つのコードに複数の文面がある API のエラー(`internal_error` ・`not_found` ・`invalid_request` ・
//     `version_conflict` 等 12 コード)は、`ja` 以外の言語(en ・M51-03 で足した zh-Hans ・zh-Hant ・ko)が
//     コードごとの汎用の訳文を持ち、`ja` の値だけが空文字＝サーバの message をそのまま出す
//     (`D-1231`。詳しい文面を日本語の利用者から奪わない)。
//   - 値(現在値 ・件数 ・id)を埋め込む `VAL-*` ・文面が 2 つの `VAL-*` は、`ja` 以外の言語の訳文へサーバの
//     文面から取り出した値を差し込む(下の VAL_PATTERNS)。`ja` の値は空文字＝サーバの message。
//   ★M51-03: 中国語 ・韓国語に `ja` の空文字を写すと日本語のサーバの文面が出るため、全キーに訳文を持たせた
//     (空文字の無いことは locales.test.ts が見る)。
//
// ★適用してある画面の経路:
//   検証の表示(ValidationDisplay ・DuplicateWarning)・確定反撃の生成 ／ 採用の失敗(materializeError)・
//   コンボ ／ セットプレイの保存の失敗(classifySaveError)(以上 M51-01)・
//   プリセットの保存 ／ 削除の失敗(presetErrorMessage)・技の編集の保存の失敗(M51-02a)・
//   確定反撃の採用解除 ・非表示 ・解除 ・走査 ・取得の失敗、取込のプレビュー ・実行の失敗、
//   他から引っ越しの照合 ・CSV 生成の失敗(apiErrorReason・M51-02b)。
//   タグの保存の失敗(tagApiErrorReason)・fetchJSON の読み込みの失敗(一覧 ・マイコンボ ・詳細 ・詳細のレシピ ・
//   設定 ・エディタ ・ヘルスチェック)・ゴミ箱の復元 ・完全削除の失敗(以上 M51-02c)。
//   ★backup ・auth はコード ・status から訳のキーを引いており、サーバの文面を出していない(M51-02c の実査)。
//   選択ゼロの書き出しダイアログの全件の取得の失敗(M59-02 ②で足した 16 面目)。
//   ★M60-01: アプリの入口(App)の設定の取得の失敗(ConfigUnreachableScreen に出す文)。
//   ★★M59-02 追補 A: **サーバに届かない失敗**(本文の無い 5xx ・fetch の失敗)は、apiErrorReason が
//     `errors.unreachable` ／ `errors.unreachableWithStatus` の文面にする(下の unreachableReason)。
//     ★本文のある誤りは変えない。fetchJSON が投げる message の形(`HTTP <status>: <body>`)も変えない
//       (http-interceptor.ts が `HTTP 401` ・`HTTP 428` の前方一致を見ている)。

/** 訳文を引くのに要る issue の形(ValidationIssue が満たす)。 */
export interface IssueLike {
  code: string;
  message: string;
  /** 欄の名前(DTO の camelCase)。VAL-C15 ・VAL-RANGE の欄の呼び名を引くのに使う。 */
  field?: string;
  /** VAL-C02 の重複(existingComboId)と判定の失敗を分けるのに使う。 */
  details?: { existingComboId?: number } | null;
}

// 部品の外(classifySaveError 等の純関数)からは、アプリの i18n の今の言語で引く。
// ★`@/lib/i18n` を import しない——同モジュールは react-i18next の initReactI18next を読むため、
//   react-i18next をモックするテストへ本モジュールの import が届くと、モックに無い export で落ちる
//   (M51-01 の段 (ii) で実際に踏んだ)。⇒ `@/lib/i18n` が初期化する i18next の既定のインスタンスを直に使う。
//   ★初期化されていないとき(i18n を読まないテスト)は t がキーを返し、lookup の判定でサーバの message へ落ちる。
function defaultT(): TFunction {
  return i18next.t.bind(i18next) as TFunction;
}

type Vars = Record<string, string | number>;

function lookup(key: string, t: TFunction, vars?: Vars): string {
  // ★defaultValue を空にして「キーが無い」を空文字で受ける(combo-io/formatIssue.ts と同じ形)。
  const text = t(key, { ...vars, defaultValue: "" });
  // ★キーそのものが返ったとき(未初期化 ・キーを返すモックの t)も「訳文が無い」として扱う。
  // ★★値が空文字のキーも「訳文が無い」＝サーバの message を出す(M51-02a)。`ja` で使う——
  //   1 つのコードに複数の文面がある ・値を埋め込むコードは、日本語の利用者が今読めている
  //   詳しい文面(サーバの message)を失わないため、`ja.json` の値を "" にしてある(`D-1231`)。
  //   ★空文字を持つのは `ja` だけである(en ・中国語 ・韓国語は訳文を持つ＝M51-03)。
  return typeof text === "string" && text !== key ? text : "";
}

// ★値を埋め込む ・文面が複数ある `VAL-*` の `ja` 以外の言語(英語 ・中国語 ・韓国語)の訳文は、サーバの文面から値を取り出して差し込む(M51-02a)。
//   ★正規表現は ASCII の部分(数 ・`id=` ・括弧 ・コロン)だけを見る。日本語の語には依らない
//     (サーバの日本語の言い回しが変わっても値の取り出しは崩れにくい)。
//   ★取り出せないとき(文面が変わった等)は `errors.val.<code>` の汎用の訳文へ、それも無ければサーバの message へ落ちる。
//   ★キー: `errors.valDetail.<code>.<variant>`(値を差し込む形)／ `errors.val.<code>`(汎用)。
//     どちらも `ja` の値は ""(＝サーバの message)。
interface ValPattern {
  variant: string;
  match: (issue: IssueLike) => Vars | null;
}

const num = String.raw`(-?[\d.]+)`;

function re(pattern: string, names: readonly string[]): ValPattern["match"] {
  const r = new RegExp(pattern);
  return (issue) => {
    const m = r.exec(issue.message);
    if (!m) return null;
    return Object.fromEntries(names.map((n, i) => [n, m[i + 1]]));
  };
}

// 末尾の「(…: <値>)」を取る(C04 ・C05 ・C10 ・C13 ・C19 ・RANGE)。
const CURRENT_AT_END = String.raw`:\s*` + num + String.raw`\)$`;

const VAL_PATTERNS: Readonly<Record<string, readonly ValPattern[]>> = {
  "VAL-C02": [
    {
      variant: "duplicate",
      match: (i) => (i.details?.existingComboId != null ? { id: i.details.existingComboId } : null),
    },
  ],
  "VAL-C04": [{ variant: "current", match: re(CURRENT_AT_END, ["current"]) }],
  "VAL-C05": [{ variant: "current", match: re(CURRENT_AT_END, ["current"]) }],
  "VAL-C10": [{ variant: "current", match: re(CURRENT_AT_END, ["current"]) }],
  "VAL-C13": [{ variant: "current", match: re(CURRENT_AT_END, ["current"]) }],
  "VAL-C19": [{ variant: "current", match: re(CURRENT_AT_END, ["current"]) }],
  "VAL-RANGE": [
    {
      variant: "current",
      match: (i) => {
        const m = new RegExp(String.raw`\d\D(\d+)\D[\s\S]*` + CURRENT_AT_END).exec(i.message);
        return m ? { max: m[1], current: m[2] } : null;
      },
    },
  ],
  "VAL-C08": [{ variant: "notFound", match: re(String.raw`id=(\d+)\D+character_id=(\d+)`, ["moveId", "characterId"]) }],
  "VAL-C12": [
    {
      variant: "originNotFound",
      match: re(String.raw`move id=(\d+)\D+id=(\d+)\D+character_id=(\d+)`, ["moveId", "originId", "characterId"]),
    },
    { variant: "noOrigin", match: re(String.raw`move id=(\d+)`, ["moveId"]) },
  ],
  "VAL-C11": [
    {
      variant: "missingNoGauge",
      match: re(String.raw`\(([a-z_]+) / ([a-z_]+)\)`, ["attackType", "techType"]),
    },
  ],
  "VAL-S03": [{ variant: "notFound", match: re(String.raw`(\d+)\D+\((\d+)\)`, ["step", "moveId"]) }],
  "VAL-C14": [{ variant: "count", match: re(String.raw`(\d+)`, ["n"]) }],
  "VAL-S07": [{ variant: "count", match: re(String.raw`(\d+)`, ["n"]) }],
};

/** VAL_DETAIL_KEYS は値を差し込む訳文のキーの全数(参照キーの検査が全ロケール〔5 言語＝M51-03〕に在るかを見る)。 */
export const VAL_DETAIL_KEYS: readonly string[] = Object.entries(VAL_PATTERNS).flatMap(([code, ps]) =>
  ps.map((p) => `errors.valDetail.${code}.${p.variant}`),
);

// 欄の呼び名を差し込むコード(field から `errors.field.<field>` を引く)。
const FIELD_LABEL_CODES: ReadonlySet<string> = new Set(["VAL-C15", "VAL-RANGE"]);

/**
 * translateValidationIssue は検証の issue の文面を返す。
 * (1) 値を差し込む訳文(`errors.valDetail.<code>.<variant>`)→ (2) `errors.val.<code>` → (3) サーバの message。
 * ★`ja` は (1) (2) の値が空文字のコードではサーバの message をそのまま出す。
 */
export function translateValidationIssue(issue: IssueLike, t?: TFunction): string {
  if (!issue.code) return issue.message;
  const tt = t ?? defaultT();
  const base: Vars = {};
  if (FIELD_LABEL_CODES.has(issue.code) && issue.field) {
    base.field = lookup(`errors.field.${issue.field}`, tt) || issue.field;
  }
  for (const p of VAL_PATTERNS[issue.code] ?? []) {
    const vars = p.match(issue);
    if (!vars) continue;
    const text = lookup(`errors.valDetail.${issue.code}.${p.variant}`, tt, { ...base, ...vars });
    if (text) return text;
    break;
  }
  return lookup(`errors.val.${issue.code}`, tt, base) || issue.message;
}

/**
 * translateApiErrorCode は API のエラーの文面を返す。
 * `errors.api.<code>` に訳文が在れば訳文、無ければサーバの message(serverMessage)。
 * ★1 つのコードに複数の文面があるコード(`internal_error` 等)は、`ja` 以外の言語(en ・中国語 ・韓国語)が
 *   汎用の訳文を持ち、`ja` の値だけが空文字＝サーバの message をそのまま出す(M51-02a ・`D-1231` ・M51-03)。
 */
export function translateApiErrorCode(
  code: string | null | undefined,
  serverMessage: string,
  t?: TFunction,
): string {
  if (!code) return serverMessage;
  return lookup(`errors.api.${code}`, t ?? defaultT()) || serverMessage;
}

// fetchJSON ・postMultipart は失敗時に `HTTP <status>: <body>` の Error を投げる(web/src/lib/api-client.ts)。
const HTTP_ERROR_PREFIX = /^HTTP \d+: /;

// ★M59-02 追補 A(D-1386): 本文の無い 5xx。
//   - fetchJSON の形＝`HTTP 500: `(本文が空。空白だけも空とみなす)
//   - ApiError の形(features/combo/api.ts ・setup ・ゴミ箱の復元 ・完全削除)＝本文に error が無いときの message `HTTP 500`
//     ★この形は「本文が JSON でない 5xx(HTML の 502 等)」とも区別できない(ApiError が本文を null ・{} に畳むため)。
//       ⇒ ApiError の経路では、JSON でない本文の 5xx も「届かない」になる(fetchJSON の経路では本文が残るため今のまま)。
//   ★開発用の Vite の proxy は、上流(Go のサーバ)に繋がらないと本文の無い 500 を返す(Vite 6.4.5 の
//     proxy の誤りの処理。サーバを止めて実物で確かめた＝M59-02 完了報告 追補 A)。
//   ★4xx は対象にしない(サーバに届いて断られている)。
const HTTP_5XX_EMPTY_BODY = /^HTTP (5\d\d)(?::\s*)?$/;

// ★fetch の失敗(サーバに届かない ・接続が切れた)。fetch はブラウザごとに文面の違う TypeError を投げる。
//   推測: 主要なブラウザ ・Node の文面を並べた(Chromium "Failed to fetch" ／ Firefox "NetworkError when
//   attempting to fetch resource." ／ Safari "Load failed" ／ Node(undici) "fetch failed")。
//   ★TypeError だけを見る——コードの不具合の TypeError(`x is undefined` 等)を「届かない」と言わない。
const FETCH_FAILURE_MESSAGE = /^(Failed to fetch|NetworkError when attempting to fetch resource\.?|Load failed|fetch failed)$/;

/**
 * unreachableMessage は、サーバに届かない失敗のときだけ「届かない」の文面を返す(それ以外は null)。
 * ★`ja` も訳文を持つ(空文字にしない)。`errors.*` の空文字は「サーバの文面を出す」の意味だが、
 *   ここにはそのサーバの文面が無い(D-1386 ・DES-006 §11.3)。
 * ★キーが引けないとき(i18n を読まないテスト)は null＝元の message へ落ちる(情報を捨てない)。
 * ★M60-01: export した。保存の失敗(classifySaveError を通る経路＝コンボ ・セットプレイの編集)が、
 *   届かないときだけこの文面を出すのに使う。**共有するのは「届かない」の判定だけ**である
 *   (apiErrorReason と違い、本文を構造で持つ誤り〔body.error.message〕を先に除かない。呼び手は
 *   エラーコードの無い失敗にだけ呼ぶ)。判定の中身は M59-02 追補 A のまま。
 *   入口(App)の失敗の表示は apiErrorReason を通る。
 */
export function unreachableMessage(err: unknown, t?: TFunction): string | null {
  if (!(err instanceof Error)) return null;
  return unreachableReason(err, t ?? defaultT());
}

function unreachableReason(err: Error, t: TFunction): string | null {
  if (err instanceof TypeError && FETCH_FAILURE_MESSAGE.test(err.message)) {
    return lookup("errors.unreachable", t) || null;
  }
  const m = HTTP_5XX_EMPTY_BODY.exec(err.message.trimEnd());
  if (m) return lookup("errors.unreachableWithStatus", t, { status: m[1] }) || null;
  return null;
}

/**
 * apiErrorReason は、失敗した API 呼び出しの Error を利用者向けの「理由」の文にする(M51-02b)。
 * 本文が API のエラー(`{ error: { code, message } }`)なら translateApiErrorCode(コードに訳文が
 * 在れば訳文、無ければサーバの message)。★本文の無い 5xx ・fetch の失敗(サーバに届かない)は
 * `errors.unreachable*` の文面(M59-02 追補 A)。★それ以外で JSON でない ・message が無いときは
 * 元の message をそのまま返す(情報を捨てない)。
 * ★着手前、確定反撃 ・取込 ・他から引っ越しの失敗の表示は生の `HTTP 400: {json}` を出していた。
 *   日本語ではサーバの文面へ変わる(開発者の決定＝M51-02b の Plan 案 A。02a の moveErrorReason と同じ形)。
 */
export function apiErrorReason(err: unknown, t?: TFunction): string {
  if (!(err instanceof Error)) return String(err);
  // ★M51-02c: 本文を構造で持つエラー(features/combo/api.ts の ApiError ・TagApiError 等。`body.error`)も読む。
  //   ゴミ箱の復元 ・完全削除はこの形で投げる(message はサーバの message のまま＝ja の見え方は変わらない)。
  const structured = (err as { body?: { error?: { code?: string; message?: string } } | null }).body?.error;
  if (structured?.message) return translateApiErrorCode(structured.code, structured.message, t);
  // ★M59-02 追補 A: 本文の無い 5xx ・fetch の失敗は「サーバに届かない」の文面。本文のある誤りは上と下の経路のまま。
  const unreachable = unreachableReason(err, t ?? defaultT());
  if (unreachable) return unreachable;
  try {
    const body = JSON.parse(err.message.replace(HTTP_ERROR_PREFIX, "")) as {
      error?: { code?: string; message?: string };
    } | null;
    const msg = body?.error?.message;
    if (msg) return translateApiErrorCode(body?.error?.code, msg, t);
  } catch {
    // JSON でない。下で元の message を出す。
  }
  return err.message;
}
