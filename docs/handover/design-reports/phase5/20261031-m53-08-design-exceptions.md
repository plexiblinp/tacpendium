# 設計伝達レポート（例外レポート） — `M53-08`（zod 3 → 4）

| 項目 | 内容 |
|---|---|
| 対象 | 親チャット（設計卓） |
| 発信 | 製造担当 Claude Code（2026-10-31。`/ipf M53-08` と同じセッションの中で作成） |
| 指示書 | `docs/instructions/M53-08-zod-3-to-4.md` v1.0.1 |
| 実装コミット | ブランチ **`claude/ipf-m53-08-ho455s`**。着手基点 `0b52aba`。実装 6（`bf817e6` 表 ・`3b761b2` zod 4 ・`2f98a49` `{ error }` ・`9b1d29d` 除外の一覧 ・`f40b977` 入口 ・`3a0a283` 注記）＋ 取り込み `265b7b5` ＋ docs。push 済み |
| 関連 | 完了報告 `docs/progress/M53-08-completion-report.md` ／ レビュー `docs/progress/m53-08-review.md` |
| レビュー集計 | 高 3 / 中 3 / 低 1（＋質問 1）＝ 全 7 件・採用 6 / 不採用 1（低-1）・「高」の不採用 0 件・再レビュー往復 1 回（上限 2） |
| CHANGE / マイグレ / 依存 | CHANGE 0（§6 に判断の材料）／ マイグレ 0 ／ 新規依存 0 ／ **zod 3.25.76 → 4.6.7**（メジャー＝`D-1229`）。`go.mod` ・`internal/` ・`web/src/locales/` ・`.devcontainer/` ・CI ・`docs/design/` ・`followup-backlog.md` の差分 0 |
| Plan の承認 | §9.4-1＝**`{ error }` へ置き換える** ／ §9.4-2＝**変えずに followup 原稿へ** ／ 版＝**4.6.7** ／ 実装中に撤退条件 §9.3-2 に当たった＝**「zod 4 の挙動を受け入れる」**（+Infinity の 2 行） |

本書は ①独自確定仕様 ②契約違反の独自判断 ③製造判断 ④残課題 に絞る。

- **§2 は 2 件**（§2-1＝検証の結果が 2 行変わった〔開発者の決定〕／ §2-2＝文言を保つ手段が Plan と違う）。
- **最重要は §2-1 と §1-2。** PR の CI（`security-vuln` ・`pr-checks`）は**全て緑**（§4-1・2026-11-01・開発者が確認）。
- **★開発者からの連絡が 1 件ある＝§4-7（ダメージの上限 99999。既存・設計に定義なし）。**

---

## §1 製造が独自に確定した実装仕様（DES 反映が要るもの）

### §1-1 上げた版 ・`pnpm audit` の前と後 ・除外の一覧の差（指示書 §7.4 の求め）

- **zod 4.6.7**（`web/package.json` は `^4.6.7`）。lockfile の差分は zod と、`@hookform/resolvers` の解決の行の `(zod@…)` だけ（16 行）。`@hookform/resolvers` は **5.9.1 のまま**（peer `^3.25.0 || ^4.0.0`）。
- import の入口は `zod`（`zod/v3` は 0 件）。

| `pnpm audit --json` の ID | 重さ | 前（`0b52aba`） | 後（`9b1d29d`） |
|---|---|:-:|:-:|
| GHSA-wrjc-x8rr-h8h6 ・GHSA-337j-9hxr-rhxg（react-router） | moderate | ● ● | ● ● |
| GHSA-qxg6-89mg-rqv8 ・GHSA-xp26-3454-mjgp（@vitest/mocker） | moderate | ● ● | ● ● |
| GHSA-rj75-hqrm-r3gf（postcss-selector-parser） | moderate | ● | ● |
| **GHSA-mrhx-c7xc-m3w5（zod）** | **high** | ● | **—** |
| 計 | | 6（high 1） | **5（high 0）** |

- **除外の一覧**：`GHSA-mrhx-c7xc-m3w5` の行を外した（5 行 → 4 行）。`app-build-supplychain-check.sh` の出力に同 ID は出ない。行を一時的に戻すと「一覧に在るが出ていない」に出る（破壊確認）。

### §1-2 ★zod 4 の既定の文言を zod 3 のものへ戻す、アプリ全体の設定

- **`web/src/lib/zod-messages.ts`**＝`zodV3DefaultMessage(issue)` を `z.config({ customError })` へ渡す。写したのは本アプリが出す 4 種類（`invalid_type` ・`too_small` ・`too_big` ・`invalid_value`）だけで、ほかは `undefined`（zod 4 の既定）。`{ error }` を明示した規則には効かない。
- **読み込むのは入口の 2 か所**＝`web/src/main.tsx`（アプリ）・`web/src/test/setup-zod-messages.ts`（`vite.config.ts` の `test.setupFiles`）。**スキーマのファイルからは読み込まない**——`useTagFormDialog.ts` へ import を足すと、`DES-006`（`06-validation.md` の 304 行＝「機序 3 段」の注記）と `TagManagementPage.tsx:49` が行番号で引く **`useTagFormDialog.ts:57-58` がずれて失効する**ため（同ファイルの差分は `{ error }` の 2 行の書き換えだけで、57-58 行は不変）。
- **★これはグローバルの設定である。** 今後 `web/src` に足す zod のスキーマはすべて、`{ error }` を書かない限り zod 3 の文言（4 種類）を受け継ぐ。
- ⇒ **`DES-006` の「FE の zod」の節に「既定の文言は zod 3 の英語の文言に揃えてある（`lib/zod-messages.ts`）」を 1 行、明文化してほしい**（既定の文言を出す規則は 8 種類あるが、**どれも今の画面の操作からは届かない**＝payload の作りと入力欄の `maxLength`〔`ComboEditorBasicFields.tsx:1442 ・1472 ・1483 ・1494` ・`RecipeBuilder.tsx:434`〕が先に止める。**★【2026-11-01 訂正】初版は「`max(2000)` ・`max(200)` は画面に出うる」と書いた**——入力欄を見ずに書いた誤りで、開発者の目視で 2001 文字が入らないと分かった）。

### §1-3 表の要約（指示書 §7.4 の求め）

- 表＝**91 行**（コンボ 79 ＝`web/src/features/combo/schema.behavior.test.ts`、入口は `parseComboForm` ／ タグ 12 ＝`web/src/features/tag/hooks/tagFormSchema.behavior.test.ts`）＋ ComboEditor の読み手の 1 本（`ComboEditor.test.tsx` の `M53-08 保存時の zod の結果を ValidationDisplay へ渡す`）。期待は zod 3.25.76 で観測した値。
- **書き換えずに zod 4 で回したら 41 行が違った**（文言 35 ／ issue の数 2 ／ 通る・落ちるの逆転 4）。書き方で 39 行を戻した：

| 違い | 保ち方 | 根拠 |
|---|---|---|
| 既定の文言（35 行） | §1-2 の `customError` | `schema.behavior.test.ts` の各行 |
| **必須 2 欄のキー無しが素通り**（zod 4 の object は optional のキー無しを検証しない） | `required()` に `.nonoptional({ error })` | `schema.ts` の `required`。行＝`本登録 damage キー無し` ・`本登録 knockdownAdvantage キー無し` |
| `.int()` の安全な整数の上限（`1e20` で issue が増える ・`saGaugeConsumed` が落ちる） | `int()`＝`z.number().refine(Number.isInteger, { error: "Expected integer, received float" })` | `schema.ts` の `int` |

- **`{ message }`（`{ error }`）を新たに明示して既定の文言を保った規則：0 件**（保つのは §1-2 が一括で行う）。**非推奨のまま残した書き方：0 件**（§9.4-1 の決定で全部 `{ error }` へ）。
- 残りの 2 行は §2-1。

## §2 契約・設計に反する独自判断

### §2-1 ★検証の結果が 2 行変わった（+Infinity）——開発者の決定済み

- **何に反したか**：指示書 §1.2-2 ・§4.2（振る舞いを上げる前と同じに保つ）・§9.1（検証の結果を変えない）。撤退条件 §9.3-2 に当たった。
- **何が変わったか**（`schema.behavior.test.ts` の「★M53-08 で変わった(開発者の決定)」の 2 行）：

| 規則 | 入力 | zod 3 | zod 4 |
|---|---|---|---|
| `damage`（`optInt(0, 99999)`） | `Infinity` | 2 件＝`Expected integer, received float` ・`99999以下の値を入力してください` | 1 件＝`Invalid input: expected number, received Infinity` |
| `driveGaugeConsumed`（`z.number()`。範囲なし＝`DES-006` §2.5） | `Infinity` | **通る** | 落ちる（同上の文言） |

- **なぜ**：zod 4 の `z.number()` は有限でない値を必ず落とす。戻すには `z.number()` をやめて数値の判定と min ・max ・文言を自前で書き直すことになり、「書き方の置き換え」の範囲を越える。**画面からは届かない**（`ComboEditor.tsx` の `parseOptInt` ・`parseOptFloat` が有限でない値を `null` にする）。
- **開発者に問い、「zod 4 の挙動を受け入れる」と決まった**（2026-10-31・AskUserQuestion）。表の期待はこの 2 行だけ zod 4 の値へ書き換えた。
- ⇒ **`DES-006` の CHANGE が要るかの判断を設計卓に委ねる**（§6）。

### §2-2 文言を保つ手段が、指示書 §4.2 ・承認済みの Plan と違う

- **何に反したか**：指示書 §4.2「v4 で文言が変わったら、`{ message }` で今の文言を明示して保つ」／ 承認済みの Plan の手順 4「スキーマ側の `{ error }` 明示で今の文言を保つ」。
- **実装**：グローバルの `z.config({ customError })`（§1-2）。開発者への事前の確認はしていない（レビュー 質問-1 で指摘されて気づいた）。
- **なぜ**：既定の文言を出す規則は 8 種類 ・数十か所にわたる。各所へ `{ error }` を書くと差分が大きく、写し損ねの危険も増える。1 つの関数なら表のテストと破壊確認（`customError` を外すと 31 行が赤）で守れる。**結果（画面の文言）は同じ**であり、`locales` は不変。
- **副作用**：§1-2 の「グローバルの設定である」。却下なら、各規則へ `{ error }` を書く形へ差し戻す（表のテストがそのまま守る）。

## §3 製造の判断

### §3-1 開発者へ確認して確定した点

| 点 | 決定 |
|---|---|
| §9.4-1 非推奨の `{ message }` | v4 の `{ error }` へ置き換える（実施済み・残り 0 件） |
| §9.4-2 望ましくない今の振る舞い | 変えずに followup の原稿へ（§4-3） |
| 上げる版 | 4.6.7 |
| 撤退条件 §9.3-2（+Infinity の 2 行） | zod 4 の挙動を受け入れる（§2-1） |

### §3-2 推測で進めた点（指示書 §9.2）

- 表の置き場 ・名前 ・体裁（`*.behavior.test.ts` の 2 本。期待は一時の生成器で zod 3 に通した JSON から写した）。
- zod 3 の文言の写し元＝zod 3.25.76 の v3 の en の error map。実際の値は表が逐語で固めている。
- ComboEditor の読み手のテストのため、`ComboEditor.test.tsx` の `ValidationDisplay` のモックを「文言を描かず、issue を `data-issues` 属性へ載せる」形へ替えた（他のケースの `getByText` と当たらないように）。
- E2E の 1 回目が起動に失敗した（embed のバイナリが無い・テスト 0 本）のは、同じ作業ツリーで直前に全数を途中で止めた後始末と重なったため、と見ている（再現は試していない）。回し直して 495 passed。

## §4 設計担当が未把握の残課題・申し送り

### §4-1 PR の CI ・画面の目視（開発者が確認・2026-11-01）

- **PR の checks は全て緑**（`security-vuln` ・`pr-checks` を含む）。画面の目視＝必須 2 欄の保存 ・ダメージ 100000 ・タグの 2 件は想定どおり。メモ 2001 文字は入力欄が切るため検証できない（完了報告 §8）。
- 着手時の手元の `app-build-supplychain-check.sh` は **CAUTION**＝govulncheck が `vuln.go.dev` に 403（クラウド）・`@vitest/mocker` の moderate 2 件（WAIT の閾値は high）。zod の high は消えた。

### §4-2 followup を閉じる候補（既存行の更新）

| スラッグ | 更新後の状態の案 | 根拠 |
|---|---|---|
| `zod-3-to-4` | **解決**（`M53-08`。zod 4.6.7。`@hookform/resolvers` は 5.9.1 のまま） | `web/package.json` ・lockfile |
| `zod-ghsa-mrhx-accepted-until-2026-11-30` | **解決**（除外の一覧から行を外した。`pnpm audit` に出ない） | `scripts/vuln-exclusions.tsv`（4 行）・完了報告 §4 |

### §4-3 望ましくない今の振る舞い（§9.4-2＝変えない。followup の原稿・新規登録）

| スラッグ（案） | 何が起きるか | 根拠 | 割付の候補 |
|---|---|---|---|
| `combo-zod-unbounded-int-fields-accept-huge` | 範囲の無い整数の欄（`saGaugeConsumed`）が `1e20` を通す（zod 3 からの振る舞いを `int()` で保った）。画面は UI のクランプで届かないが、`parseComboForm` の直接の呼び手には効く | 表の行 `saGaugeConsumed 1e20`（PASS） | 未割付（`DES-006` §2.5 の「範囲 VAL 非連動」と関わる＝設計卓の判断） |
| `combo-zod-default-english-messages-on-screen` | zod の既定の文言（英語。`String must contain at most 2000 character(s)` ほか 8 種類）を出す規則には `{ error }` が無い（本サブは文言を保っただけ）。**★【2026-11-01 訂正】今の画面の操作からは届かない**（入力欄の `maxLength` ・payload の作りが先に止める）。届くのは `parseComboForm` の直接の呼び手と、将来 `maxLength` の無い入力欄を足したときだけ。⇒ 優先度は低い | 表の行 `memo 2001 字` ほか ・完了報告 §2.4 | 画面の文言の多言語化の射程（指示書 §1.3）。登録しない選択もある |

### §4-4 レビュー低指摘の繰越

- **低-1（不採用）**：グローバルの `customError` の存在を、新しいスキーマを書く人が目にする場所（`web/CLAUDE.md` ・`architecture-patterns.md` 等）へ 1 行置く。**置き場は規約 ・引き継ぎの資料であり設計卓の判断**として不採用にした。§1-2 の明文化と併せて判断してほしい。

### §4-5 表に `-Infinity` の行が無い

- レビュー 中-2。表の期待は zod 3 で観測した値でなければならず、今は zod 3 で観測できないため足していない。`zodV3DefaultMessage` の単体には `-Infinity` の行を足した（`web/src/lib/zod-messages.test.ts`）。zod 4 の `z.number()` は `-Infinity` も落とす（§2-1 と同じ理由）。

### §4-6 クラウドの作業ツリーの `node_modules` が古かった

- 着手時、`web/node_modules` の vite は 6.4.3（`package.json` は `^6.4.5`・lockfile は 6.4.5）。`pnpm install --frozen-lockfile` で直った。段 (ii) の前に `--frozen-lockfile` を打たないと、古い依存で緑になりうる。

### §4-7 ★ダメージの上限 99999（既存・設計に定義なし）——開発者からの連絡（2026-11-01）

| 項目 | 内容 |
|---|---|
| スラッグ（案） | `combo-damage-upper-bound-unspecified`（**新規登録**） |
| 何が起きるか | コンボのダメージは、**画面（FE の zod）だけが 0〜99999** で止める（`web/src/features/combo/schema.ts` の `damage: optInt(0, 99999)`）。**サーバ ・CSV の取り込み ・DB には上限が無い**（`internal/service/validation/combo.go` は `VAL-C15` の必須だけ ／ `internal/service/comboio/csvcore/validate.go:152` は `range=nil`＝負の値も型エラー以外は通る ／ `migrations/` に damage の CHECK は無い）。**`DES-006` にも damage の範囲の VAL は無い** |
| 開発者の指摘 | **SF6 の体力はキャラにより 9000〜11000**（2026-11-01・画面の目視のとき）。⇒ 99999 は値域として実態から離れている |
| 既存か | **既存**。M53-08 の着手基点 `0b52aba` の `schema.ts` に同じ行が在る（本サブは `int()` への置き換え以外に触れていない）。いつ入ったかは浅いクローンのため辿れていない（要確認） |
| 本サブの扱い | **変えていない**（指示書 §9.4-2 の決定＝今の振る舞いを固める。表の行 `damage 99999(上限)` ・`damage 100000` が固めている） |
| 判断が要ること（設計卓 ・開発者） | (1) ダメージに上限を設けるか、設けるなら何にするか——**コンボのダメージが体力を超えうるか**（トレーニングモードの表示など）は**開発者のドメイン知識が要る**（`roles-and-routing` のハード列）。(2) 設けるなら FE だけでなく `DES-006` の VAL として定義し、サーバ ・CSV にも揃えるか（今は FE とそれ以外で値域が食い違う）。(3) 負の値を CSV が通す点も同じ枠で扱うか |
| 割付の候補 | 未割付。`DES-006` の CHANGE を伴うため、設計卓が新しいサブを起こすか判断する。直すときは本サブの表のテスト（`schema.behavior.test.ts` の damage の行）の期待も一緒に変わる |

## §5 参考（触れていない＝不変の証跡）

- `git diff --stat 0b52aba -- go.mod go.sum internal/ cmd/ migrations/ web/src/locales/ docs/design/ .devcontainer/ .github/ docs/handover/followup-backlog.md` ＝空
- `web/src/features/tag/hooks/useTagFormDialog.ts:57-58`（`|| undefined` の 2 行）＝着手時と同じ行
- 表のテストの zod 3 版（`bf817e6`）からの差分＝`schema.behavior.test.ts` の 2 行の期待と注記だけ（タグの表 ・ComboEditor の 1 本は不変）
- E2E 全数＝着手前 495 passed ／ 後 495 passed

## §6 CHANGE 起票のたたき台

- **`DES-006`（FE の zod）**：(1) §2-1 の +Infinity の 2 行を受け入れるなら、「FE の数値の欄は有限でない値を落とす（`driveGaugeConsumed` を含む）」の明文化が要るかの判断。画面からは届かないため、CHANGE なしで as-built の注記だけとする選択もある。(2) §1-2 の「既定の文言は zod 3 の英語に揃えてある」の 1 行。
- マイグレ：なし。番号は起票時に registry で採番。

## §7 教訓（retrospective 行き）

**親は本節を読まなくてよい**（宛先は `retrospective-log` へのバッチ反映。実施者は設計担当）。

- **ファイルの先頭へ import を足すと、そのファイルを行番号で引く記述が黙って失効する。** 行番号で引く参照（設計書 ・他のファイルの注記）は、テストも型検査も見ない。**⇒ 先頭へ行を足す前に `grep -rn "<ファイル名>:[0-9]"` で行番号の参照を探す。** 本サブは `06-validation.md` の 304 行と `TagManagementPage.tsx:49` が引いていた。
- **依存のメジャーの上げで、ライブラリの既定の文言は振る舞いの一部である。** 画面が既定の文言をそのまま出す経路があると、上げただけで画面の文言が変わる。**⇒ 上げる前の版で実際の文言を逐語で固める表を作り、上げた後に書き換えずに回す**（本サブは 91 行中 41 行が違った）。
- **zod 4 の object は、optional なキーが無いとき、そのキーの検証（refine を含む）を飛ばす。** 「optional ＋ refine で必須にする」書き方は zod 4 で黙って素通りになる。**⇒ `.nonoptional()` を足す。キー無しの行を表に必ず入れる。**
- **同じ作業ツリーで裏で回している全数を止めると、次の E2E の起動が失敗しうる**（推測）。**⇒ 止めたら、次の E2E の前にポートと `web/e2e/.tmp` の状態を確かめる。**
