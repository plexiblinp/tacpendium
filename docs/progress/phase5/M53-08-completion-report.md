# M53-08 完了報告 — zod 3 → 4（GHSA-mrhx-c7xc-m3w5 を塞ぐ）

| 項目 | 内容 |
|---|---|
| 指示書 | `docs/instructions/M53-08-zod-3-to-4.md` v1.0.1 |
| ブランチ | `claude/ipf-m53-08-ho455s` |
| 着手基点 | `0b52aba`（main。`M53-07` のマージ＝PR #406 を含む） |
| 実施日 | 2026-10-31 |
| 結果 | **zod 3.25.76 → 4.6.7。** 表 91 行のうち **89 行は zod 3 と逐語で同じ**。**+Infinity の 2 行だけ zod 4 の振る舞いへ**（撤退条件 §9.3-2 に当たって開発者に問い、受け入れると決まった）。除外の一覧から `GHSA-mrhx-c7xc-m3w5` を外した。`pnpm audit` は high 1 件 → 0 件 |

## 0. Plan の承認（§9.4 ・§9.3）

開発者の回答（AskUserQuestion・2026-10-31）を逐語で写す。

| 問い | 回答 |
|---|---|
| §9.4-1 非推奨の `{ message }` を置き換えるか | **「v4 の書き方へ置き換える」** |
| §9.4-2 今の振る舞いに望ましくない点が見つかったら | **「変えずに followup 原稿へ (推奨)」** |
| 上げる版 | **「4.6.7 (推奨)」** |
| **§9.3-2 の撤退条件**（実装中に当たった・下の §3.3）：+Infinity の 2 行 | **「zod 4 の挙動を受け入れる (推奨)」** |

計画は ExitPlanMode で承認された（計画の本文は `/root/.claude/plans/m53-08-peaceful-key.md`。リポジトリの外）。

**★承認済みの Plan からの逸脱が 1 つある**（レビュー 質問-1 で問われた）。Plan の手順 4 は「型 ・既定の文言の差は、**スキーマ側の `{ error }` 明示で**今の文言を保つ」であった。**実装は `z.config({ customError })` で一括に保った**（§3.4）。理由＝既定の文言を出す規則は 8 種類 ・数十か所にわたり、各所へ `{ error }` を書くと差分が大きくなり、写し損ねも起きやすい。1 つの関数にまとめれば、表のテストと破壊確認（§6 d）で守れる。**画面の文言という結果は Plan と同じ**で、`locales` は触っていない。開発者に事前の確認はしていない。設計伝達レポート §2 に書いた。

## 1. 作ったもの（§1.2）

| # | 作るもの | 結果 |
|---|---|---|
| 1 | zod を 4.6.6 以上へ | **4.6.7**（`web/package.json` の範囲は `^4.6.7`） |
| 2 | 検証の振る舞いを上げる前と後で同じに保つ | 表 91 行（コンボ 79 ・タグ 12）＋ ComboEditor の読み手の 1 本。**89 行は同じ。2 行は開発者の決定で zod 4 の振る舞いへ**（§3.3） |
| 3 | 除外の一覧の `GHSA-mrhx-c7xc-m3w5` の行を外す | 外した（§4） |
| 4 | `pnpm audit` の前と後 | §5 |
| 5 | CI の `security-vuln` ・`pr-checks` | **開発者の確認待ち**（PR はまだ無い。§8） |

### 1.1 変更統計（`E-225`）

最終（`265b7b5` の後。`docs/` は除く＝本報告 ・レビュー報告書 ・設計伝達レポート ・progress-log の 4 本で、どれも `+` だけ＝`git diff --numstat 0b52aba -- docs` で deletions 0）：

```
$ git diff --stat 0b52aba -- . ':!docs'
 scripts/vuln-exclusions.tsv                        |   1 -
 web/package.json                                   |   2 +-
 web/pnpm-lock.yaml                                 |  16 +--
 .../features/combo/components/ComboEditor.test.tsx |  34 ++++-
 web/src/features/combo/schema.behavior.test.ts     | 141 +++++++++++++++++++++
 web/src/features/combo/schema.ts                   |  44 +++++--
 .../tag/hooks/tagFormSchema.behavior.test.ts       |  45 +++++++
 web/src/features/tag/hooks/useTagFormDialog.ts     |   4 +-
 web/src/lib/zod-messages.test.ts                   |  47 +++++++
 web/src/lib/zod-messages.ts                        |  82 ++++++++++++
 web/src/main.tsx                                   |   3 +
 web/src/test/setup-zod-messages.ts                 |   7 +
 web/vite.config.ts                                 |   3 +-
 13 files changed, 402 insertions(+), 27 deletions(-)
```

- **新規のファイル 5 本**（`schema.behavior.test.ts` ・`tagFormSchema.behavior.test.ts` ・`zod-messages.ts` ・`zod-messages.test.ts` ・`setup-zod-messages.ts`）は**どれも `+` だけ**（`--numstat` で deletions 0）。作る前に `ls` で同名が無いことを確かめた。
- `ComboEditor.test.tsx` の `-1` は `ValidationDisplay` のモックの 1 行を差し替えたもの（文言は描かず、issue を `data-issues` 属性へ載せる。既存の `getByText` と当たらないように）。

### 1.2 変えていないもの（§2.2 ・§7.1-4）

```
$ git diff --stat 0b52aba -- go.mod go.sum internal/ cmd/ migrations/ web/src/locales/ docs/design/ .devcontainer/ .github/ docs/handover/followup-backlog.md
（出力なし）
```

`@hookform/resolvers` は 5.9.1 のまま（peer は `zod ^3.25.0 || ^4.0.0`。上げる版を含む）。

## 2. §3.3 の着手前の確認

### 2.1 §3.3-1

- `M53-07` は main に入っている（`ae508a1`＝PR #406 のマージ）。`web/` の中の `pnpm --version` は `10.34.8`。
- **★`node_modules` の vite は 6.4.3 だった**（`package.json` は `^6.4.5`。クラウドの作業ツリーの `node_modules` が古かった）。⇒ 最初に `pnpm install --frozen-lockfile` を打ち、6.4.5 になった（lockfile は不変）。

### 2.2 §3.3-2 zod を使う箇所の全数（受け取る側まで）

```
$ grep -rn "from \"zod\"\|from 'zod'\|zod/\|zodResolver\|@/lib/zod-messages" web/src --include=*.ts --include=*.tsx | grep -v "^\S*:\s*//"
```

着手時（`0b52aba`）は import が 2 ファイル（`schema.ts` ・`useTagFormDialog.ts`）。受け取る側は次で数えた（テストを除く。9 行）。

```
$ grep -rnE "parseComboForm|comboFormSchema(Published|Draft)|ComboFormValues(Published|Draft)|modifiersSchema|stepSchema|createTagFormSchema|useTagFormDialog|zodV3DefaultMessage" web/src --include=*.ts --include=*.tsx | grep -v "\.test\.ts" | grep -v "schema.ts\|zod-messages.ts" | wc -l
9
```

| 読み手 | 何に依るか |
|---|---|
| `ComboEditor.tsx:652-668`（`onSave`） | `parsed.error.issues` の `path.map(String).join(".")` ＝ `field` と `message`。`ValidationIssue` として `ValidationDisplay` ・`countErrorsByTab`（`editorTabs.ts`）へ渡る |
| `editorTabs.ts` | `field` の文字列だけ（zod の型に依らない） |
| `TagFormDialog.tsx`（`useTagFormDialog`） | RHF の `formState.errors`（`zodResolver` 経由）。`<FormMessage />` が `message` を出す |
| `TagManagementPage.tsx:49` | 注記で `useTagFormDialog.ts:57-58` を行番号で引く（§3.5 の判断の理由） |

`error.flatten` ・`error.format` を使う行は 0 件。2 ファイルの外で zod の結果の形に依る行は `ComboEditor.tsx` の 1 か所だけ。

### 2.3 §3.3-3 版

- 勧告（`scripts/vuln-exclusions.tsv` の行 ・`pnpm audit`）：影響する版 `<4.6.6`、修正 `>=4.6.6`（`pnpm audit --json` の `vulnerable_versions` ・`patched_versions`）。
- `npm view zod dist-tags`：latest は **4.6.7**。4.6.x は 4.6.0〜4.6.7。

### 2.4 §3.3-4 画面に出る文言の出どころ

**`{ message }` で与えた文言**＝`optInt` ・`optFloat` の min ・max（`N以上の値を入力してください` ／ `N以下の値を入力してください`）・`steps.min(1)`（`レシピを 1 ステップ以上入力してください`）・必須 2 欄の refine（`本登録では入力が必要です`）・タグの `name` ・`color`（locale の鍵）。

**zod の既定の文言が出る規則**（`{ message }` が無い規則。**表で逐語に固めた**）：

| 規則 | zod 3 の文言（例） | 画面から届くか |
|---|---|---|
| `.int()`（`optInt` ・`stepOrder` ・`moveId` ・`characterId` ・`starterMoveId` ・`saGaugeConsumed`） | `Expected integer, received float` | **届かない**（`parseOptInt` が `Math.trunc` する） |
| `z.number()` の型 | `Expected number, received string` ／ `… received nan` | 届かない |
| `.positive()` ・`.nonnegative()` | `Number must be greater than 0` ／ `… greater than or equal to 0` | 届かない（技 ・キャラの id は DB の正の値） |
| `z.string().min(1)`（`position` ・`opponentStance` ・`hitType` ・`opponentSize`） | `String must contain at least 1 character(s)` | 届かない（`nullIfEmpty`） |
| `.max(2000)`（`memo` ・`link` ・`videoPath` ・`imagePath`）・`modifiers.notes.max(200)` | `String must contain at most 2000 character(s)` | **届かない**（入力欄が `maxLength={2000}` ・`{200}` で切る＝`ComboEditorBasicFields.tsx:1442 ・1472 ・1483 ・1494` ・`RecipeBuilder.tsx:434`）。**★【2026-11-01 訂正】初版は「届きうる」と書いた**（入力欄を見ずに書いた誤り。開発者の目視〔§8〕で 2001 文字が入らないことが分かった） |
| `z.literal(false)`（`isDraft`） | `Invalid literal value, expected false` | 届かない |
| `z.boolean()` ・`z.array()` ・`z.object()` の型 | `Expected boolean, received string` ほか | 届かない |
| キー無し（`characterId` ・`steps` ・タグの `name` ・`color`） | `Required` | 届かない |

⇒ **既定の文言が画面に出る規則は、上表の 8 種類（書き方の単位）で全数である**（0 件ではない）。**ただし、どれも今の画面の操作からは届かない**（payload の作り ・入力欄の `maxLength` が先に止める。届くのは `parseComboForm` を直接呼ぶ経路だけ）。**zod 4 ではすべて文言が変わった**（§3.3）。

### 2.5 §3.3-5 v4 で振る舞いの変わる書き方（移行の手引きとの突き合わせ）

zod 4 の移行の手引き（v3 → v4）の項目のうち、本アプリが使う書き方に当たるもの。**「実測」列は表のテストを zod 4 で書き換えずに回した結果**（§3.2）。

| 手引きの項目 | 本アプリの箇所 | 実測（zod 4.6.7） | 対処 |
|---|---|---|---|
| `message` 引数は非推奨（`error` へ） | `schema.ts:20-21 ・27-28 ・98 ・112`（着手時）・`useTagFormDialog.ts:20 ・22` | 動く（文言は同じ） | **§9.4-1 の決定で `{ error }` へ置き換えた** |
| 既定の文言（error map）が変わった | §2.4 の 8 種類 | **すべて変わった**（例＝`Too big: expected string to have <=2000 characters`） | `lib/zod-messages.ts` で zod 3 の文言へ戻す（§3.1） |
| `.optional()` のキーが無いとき | 必須 2 欄（`required()` ＝ optional への refine） | **キー無しが素通り**（refine が走らない。`handlePropertyResult` が optional のキー無しを飛ばす） | `.nonoptional({ error })` を足した |
| `z.number()` が有限でない値（±Infinity）を落とす | すべての数値の欄 | 表の +Infinity の 2 行が変わった（表に -Infinity の行は無い） | **保てない**（§3.3。開発者が受け入れた） |
| `.int()` は安全な整数（±2^53-1）に限る | `.int()` の 6 か所 | `1e20` で issue が 1 つ増えた | `Number.isInteger` の refine へ置き換えた |
| `z.ZodTypeAny` | `schema.ts:111`（着手時） | 型検査は通った | `z.ZodOptional` へ（`nonoptional()` を呼ぶため） |
| nullable への `refine` に `null` | 必須 2 欄 | 同じ（`本登録では入力が必要です`） | — |
| object の未知のキー（既定で落とす） | `situation` ・`tagIds` ・`setups` | 同じ（通して結果から落とす） | — |
| `.trim()` ・`.regex()` | タグの `name` ・`color` | 同じ | — |
| issue の `path` の要素の型（`PropertyKey`） | `ComboEditor.tsx` の `map(String)` | 同じ | — |
| `.strict()` ・`.passthrough()` ・`superRefine` ・`transform` ・`default` | — | **使っていない（0 件）** | — |

### 2.6 §3.3-6 基準値

着手時（`0b52aba`）に段 (ii) の全数を前景で回した（基準値を採ってから編集に入った＝playbook §4.46 の採り方 1）。

```
make test-go-debug  → GO EXIT=0   （--- FAIL 0 件 ・ok 73 パッケージ）
make test-web       → WEB EXIT=0  （Test Files 269 passed ・Tests 3583 passed）
make e2e            → E2E EXIT=0  （495 passed (10.2m)）
```

`pnpm audit` の前は §5。

## 3. 振る舞いを比べる表（§4.2）

### 3.1 作り

- **表**：`web/src/features/combo/schema.behavior.test.ts`（**79 行**。入口は `parseComboForm`＝`ComboEditor.onSave` と同じ）・`web/src/features/tag/hooks/tagFormSchema.behavior.test.ts`（**12 行**。`createTagFormSchema(t)` に恒等の `t`）。列は「通るか ・`path`（`map(String).join(".")`）・`message`（逐語）」。境界の行＝null ・undefined ・キー無し ・Infinity ・NaN ・1e20 ・小数 ・空文字 ・上限ちょうど ・上限 +1 ・型違い ・未知のキー ・入力が null ・配列 ・複数の誤り。推測：置き場 ・名前 ・体裁は製造の判断（§9.2）。
- **期待の作り方**：一時の生成器（コミットしない）で各行を zod 3.25.76 に通して JSON を取り、それを期待へ写した（「あるべき姿」で書かない＝playbook §4.28 規約 6）。
- **ComboEditor の読み手**：`ComboEditor.test.tsx` に `M53-08 保存時の zod の結果を ValidationDisplay へ渡す` を 1 本足した（既存のテストに、zod の結果を `ValidationDisplay` へ渡すところを見るものが無かった。既存の `M43-10` の 2 本は toast だけを見ている）。必須 2 欄が空の保存で、`{ code: "CLIENT", severity: "error", field, message }` が 2 件渡ることを見る。

### 3.2 zod 3 で緑（上げる前・`bf817e6`）

```
$ pnpm exec vitest run src/features/combo/schema.behavior.test.ts src/features/tag/hooks/tagFormSchema.behavior.test.ts src/features/combo/components/ComboEditor.test.tsx
EXIT=0
 Test Files  3 passed (3)
      Tests  198 passed (198)
```

### 3.3 zod 4 で、テストを書き換えずに回した（★撤退条件 §9.3-2 に当たった）

スキーマに手を入れない状態で、一時の生成器で表の 91 行を zod 4 に通した。**zod 3 と違ったのは 41 行**＝文言だけ 35 行 ／ issue の数 2 行（`damage` の `1e20` ・`Infinity`）／ 通る・落ちるの逆転 4 行（必須 2 欄のキー無し ・`saGaugeConsumed` の `1e20` ・`driveGaugeConsumed` の `Infinity`）。書き方を直した（§3.4）後に表のテストを回すと、**残ったのは 2 行**だった：

```
$ pnpm exec vitest run （同上の 3 ファイル）
EXIT=1
     × damage Infinity
     × driveGaugeConsumed Infinity
      Tests  2 failed | 196 passed (198)
```

| 規則 | 入力 | zod 3 | zod 4 |
|---|---|---|---|
| `damage`（`optInt(0, 99999)`） | `Infinity` | 2 件＝`Expected integer, received float` ・`99999以下の値を入力してください` | 1 件＝`Invalid input: expected number, received Infinity` |
| `driveGaugeConsumed`（`z.number()`。範囲なし） | `Infinity` | **通る** | 1 件＝同上 |

- **zod 3 に戻せない理由**：zod 4 の `z.number()` は有限でない値を必ず落とす。戻すには `z.number()` をやめて数値の判定を自前で書き、min ・max ・文言も書き直すことになる（「`{ error }` の明示や書き方の置き換え」の範囲を越える）。
- **画面からは届かない**：`ComboEditor` の `parseOptInt` ・`parseOptFloat` が `Number.isFinite` でない値を `null` にする。
- ⇒ **開発者に問い、「zod 4 の挙動を受け入れる」と決まった**（§0）。**表の 2 行の期待だけを zod 4 の値へ書き換え、行に「★M53-08 で変わった(開発者の決定)」と zod 3 の値を残した**（`3b761b2`）。`DES-006` の CHANGE が要るかは設計卓が受理の手番で判断する（設計伝達レポート §2）。
- 文言は zod 4 の既定（`… received Infinity`）のまま。zod 3 にこの文言の前例が無く、写すものが無いため（`zodV3DefaultMessage` が `undefined` を返す）。

### 3.4 書き方で戻したもの（表の残り 89 行を zod 3 と同じにした）

| 違い | 規則の数 | 保ち方 |
|---|---:|---|
| 既定の文言が変わった | §2.4 の 8 種類 | **`web/src/lib/zod-messages.ts`**＝`zodV3DefaultMessage(issue)` を `z.config({ customError })` へ渡す。zod 3.25.76 の v3 の en の error map から、本アプリが出す issue の種類（`invalid_type` ・`too_small` ・`too_big` ・`invalid_value`）だけを写した。写していない種類は `undefined`＝zod 4 の既定に任せる。`{ error }` を明示した規則には効かない（zod 4 の優先順位） |
| キー無しの必須が素通り | 2（`damage` ・`knockdownAdvantage`） | `required()` に `.nonoptional({ error: requiredMessage })` を足した。issue は zod 3 と同じく 1 件 |
| `.int()` の安全な整数の上限 | 6 か所 | `int()` ヘルパ＝`z.number().refine(Number.isInteger, { error: "Expected integer, received float" })`。順（int → min → max）も zod 3 と同じ |

**`{ message }` を明示して文言を保った規則の表**（§7.1-2 が求める表）：**0 件**。保つ手段は上表の 3 つで、`{ message }` ・`{ error }` を新たに書き足して既定の文言を保った規則は無い（既定の文言は `customError` が一括で持つ）。

**★設定を読み込む場所**：入口の 2 か所＝`web/src/main.tsx`（アプリ）・`web/src/test/setup-zod-messages.ts`（Vitest の `setupFiles`・`vite.config.ts`）。**スキーマのファイルからは読み込まない**——当初は `schema.ts` ・`useTagFormDialog.ts` で読み込んでいたが、`useTagFormDialog.ts` へ 2 行足すと、**`DES-006`（`06-validation.md` の 304 行）と `TagManagementPage.tsx:49` が行番号で引く「`useTagFormDialog.ts:57-58`」がずれて失効する**と気づいた（`f40b977` で入口へ移した）。`useTagFormDialog.ts` の差分は `{ error }` の 2 行の書き換えだけで、57-58 行は着手時と同じ。`zod-messages.test.ts` が「`main.tsx` が読み込んでいる」「Vitest でも効いている」を見る。

### 3.5 §9.4-1 の置き換え（`2f98a49`）

`{ message }`（6 か所）と文字列引数（`steps.min(1, "…")` ・タグの `min(1, t(…))` ・`regex(…, t(…))`）を `{ error }` へ。**表のテストは書き換えずに緑**：

```
$ pnpm exec vitest run src/features/combo/schema.behavior.test.ts src/features/tag/hooks/tagFormSchema.behavior.test.ts src/features/combo/components/ComboEditor.test.tsx src/features/combo/schema.test.ts src/features/tag
EXIT=0
 Test Files  13 passed (13)
      Tests  299 passed (299)
```

```
$ git diff --stat 3b761b2 -- '*.test.ts' '*.test.tsx'
（出力なし）
```

**非推奨のまま残した書き方：0 件**（`grep -c "message:" web/src/features/combo/schema.ts` → 0）。

### 3.6 zod 4 での表（最終・`f40b977` の後）

```
$ pnpm exec vitest run src/lib/zod-messages.test.ts src/features/combo/schema.behavior.test.ts src/features/tag src/features/combo/components/ComboEditor.test.tsx src/features/combo/schema.test.ts
EXIT=0
 Test Files  14 passed (14)
      Tests  315 passed (315)
```

`bf817e6`（zod 3 で緑にした版）からの表のテストの差分は、§3.3 の 2 行と、その注記だけ：

```
$ git diff --stat bf817e6 -- web/src/features/combo/schema.behavior.test.ts web/src/features/tag/hooks/tagFormSchema.behavior.test.ts web/src/features/combo/components/ComboEditor.test.tsx
 web/src/features/combo/schema.behavior.test.ts | 11 +++++++++--
 1 file changed, 9 insertions(+), 2 deletions(-)
```

## 4. 除外の一覧（§4.3）

外した後（`9b1d29d`）の `bash scripts/app-build-supplychain-check.sh`（EXIT=0）の §3 ・§4（抜粋せずに該当の節を全部写す）：

```
=== 3. フロント依存 既知脆弱性 (pnpm audit) ===
  検出した ID:
    - GHSA-337j-9hxr-rhxg [moderate] react-router → 除外の一覧で容認
    - GHSA-qxg6-89mg-rqv8 [moderate] @vitest/mocker Vitest: Code injection via unauthenticated manual mock registration
    - GHSA-rj75-hqrm-r3gf [moderate] postcss-selector-parser → 除外の一覧で容認
    - GHSA-wrjc-x8rr-h8h6 [moderate] react-router → 除外の一覧で容認
    - GHSA-xp26-3454-mjgp [moderate] @vitest/mocker Vitest: Windows backslash traversal bypasses the @vitest/mocker redirect allowlist fix
  除外の一覧に無いもの: critical=0 high=0 moderate=2 low=0

=== 4. 除外の一覧 (scripts/vuln-exclusions.tsv) ===
  除外した: GHSA-337j-9hxr-rhxg (npm)
  除外した: GHSA-rj75-hqrm-r3gf (npm)
  一覧に在るが出ていない: GHSA-vfj7-8cjw-p6xm (npm) → 直った ・依存が外れた可能性。一覧の行を見直す
  除外した: GHSA-wrjc-x8rr-h8h6 (npm)

=== 総合判定 ===
CAUTION
```

- **`GHSA-mrhx-c7xc-m3w5` は「検出した」「除外した」「一覧に在るが出ていない」のどれにも出ない**（`grep -c mrhx` → 0）。
- 総合判定が CAUTION の理由は本サブの外にある：(1) govulncheck が `vuln.go.dev` に 403（クラウドのネットワーク）、(2) `@vitest/mocker` の moderate 2 件（WAIT の閾値は high）。`GHSA-vfj7`（braces）の「一覧に在るが出ていない」は `M53-07` から続くもの（手元の `pnpm audit` に出ず、CI と Dependabot には出る＝`M53-07` 横断課題 (2)）。

## 5. `pnpm audit` の前と後（§1.2-4）

`cd web && pnpm audit --json` の `advisories` の ID の全数（前＝`pnpm install --frozen-lockfile` 直後の `0b52aba` ／ 後＝`9b1d29d`）。

| ID | パッケージ | 重さ | 前 | 後 |
|---|---|---|:-:|:-:|
| GHSA-wrjc-x8rr-h8h6 | react-router | moderate | ● | ● |
| GHSA-337j-9hxr-rhxg | react-router | moderate | ● | ● |
| GHSA-qxg6-89mg-rqv8 | @vitest/mocker | moderate | ● | ● |
| GHSA-xp26-3454-mjgp | @vitest/mocker | moderate | ● | ● |
| **GHSA-mrhx-c7xc-m3w5** | **zod** | **high** | ● | **—** |
| GHSA-rj75-hqrm-r3gf | postcss-selector-parser | moderate | ● | ● |
| 計 | | | **6（high 1 ・moderate 5）** | **5（high 0 ・moderate 5）** |

増えた ID は 0。

## 6. 破壊確認（§4.4）

すべて 1 か所ずつ壊し、表のテスト（`schema.behavior.test.ts` ・`tagFormSchema.behavior.test.ts`）を回して戻した。

| # | 壊したもの | 結果 |
|---|---|---|
| a | `optInt` の `.min(min, { error })` から `{ error }` を外す | **EXIT=1**・4 failed（`damage -1` ・`仮登録 damage -1` ・`knockdownAdvantage -601` ・`startPositionMass -1`） |
| b | `required()` の refine の条件を反転（`v != null` → `v == null`） | **EXIT=1**・74 failed |
| c | `required()` から `.nonoptional(…)` を外す | **EXIT=1**・2 failed（`本登録 damage キー無し` ・`本登録 knockdownAdvantage キー無し`） |
| d | `z.config({ customError })` を外す | **EXIT=1**・31 failed |
| e | `int()` を `z.number().int()` へ戻す | **EXIT=1**・6 failed（小数 4 行 ・`damage 1e20` ・`saGaugeConsumed 1e20`） |
| f（§4.4-2） | 除外の一覧の `GHSA-mrhx` の行を一時的に戻す | 検査の出力に `一覧に在るが出ていない: GHSA-mrhx-c7xc-m3w5 (npm) → 直った ・依存が外れた可能性。一覧の行を見直す` |

戻した後：

```
$ git status --short
（出力なし）
```

## 7. テスト（段 (ii)）

触った面＝`web/` のその他（`package.json` ・`vite.config.ts`）・依存 ・画面（`web/src/`）・`scripts/`（`vuln-exclusions.tsv`）。⇒ 段 (ii) は Go debug ・Vitest 全数 ・E2E 全数 ・常設の検査。

### 7.1 後（取り込みの後＝`265b7b5`）

取り込み（§9）でソースを変えたため、段 (ii) を `265b7b5` で回し直した（`rules-work-map` §1.2 の取り込みの行）。以後のコミットは `docs/` だけ。

```
make test-go-debug             → GO EXIT=0      （--- FAIL 0 件 ・ok 73 パッケージ）
make test-web                  → WEB EXIT=0     （Test Files 272 passed ・Tests 3694 passed）
make e2e                       → E2E EXIT=0     （495 passed (10.4m)。着手前と同数）
pnpm run build                 → BUILD EXIT=0   （✓ built in 9.78s）
pnpm lint                      → LINT EXIT=0
```

取り込みの前（`3a0a283` ・`f40b977`）にも同じ全数を回している：E2E 495 passed ・Vitest 3693 passed（`3a0a283`）／ Go ok 73 ・`pnpm install --frozen-lockfile` EXIT=0 ・`pnpm typecheck:e2e` EXIT=0（`f40b977`）。`typecheck:e2e` ・`--frozen-lockfile` は取り込みで触れた面（`web/src` の注記 ・単体テスト）に依らないため回し直していない。

- Vitest の前後の差＝ファイル +3（表 2 本 ・`zod-messages.test.ts`）、テスト +111（表 91 行 ＋ 個別の 2 本 ＋ ComboEditor の 1 本 ＋ `zod-messages.test.ts` の 17 本）。
- **★E2E の 1 回目（`f40b977`）は起動に失敗した**：`[WebServer] setpriv: failed to execute web/e2e/.tmp/bin/tacpendium-e2e-embed: No such file or directory` → `Process from config.webServer was not able to start. Exit code: 127`（EXIT=2。テストは 1 本も走っていない）。直前に、同じ作業ツリーで走っていた 1 本目の全数を途中で止めている（`useTagFormDialog.ts` の行番号の件に気づき、`web/src` を直すため）。止めた E2E の後始末と次の起動が重なったと見ている（推測。再現は試していない）。⇒ ポートが空いていることを確かめて回し直した。

### 7.2 常設の検査（§7.3）

`check-artifact-integrity.sh` を 1 本目に、`scripts/check-*.sh` の全数（リリース系の 5 本＝`check-release-archive` ・`check-release-extraneous` ・`check-manual-images` ・`check-dist-readme` ・`check-release-version` を除く 21 本）。**報告を書き終えた後に回した結果は §10**。

- 実装中の 1 回目（`f40b977`）は `check-code-doc-refs.sh` だけ **EXIT=1**＝`web/src/lib/zod-messages.ts:15` の注記が、存在しないサブ番号（`M51-02`）を引いていた。`3a0a283` で直した。

## 8. 開発者の確認（§7.1-5）

**PR の CI＝`security-vuln` ・`pr-checks` を含む checks が全て緑**（2026-11-01・開発者が PR を作って確認）。

**画面の目視**（2026-11-01・開発者）：

| 操作 | 結果 |
|---|---|
| コンボの新規登録で、レシピ 1 行 ・ダメージと有利フレームを空のまま保存 | **想定どおり**＝赤い枠に 2 行（ダメージ ・有利フレーム。文言はどちらも「本登録では入力が必要です」）・基本情報タブの数字 2（開発者が見直して 2 行を確認） |
| ダメージに 100000 を入れて保存 | **想定どおり**＝「99999以下の値を入力してください」。**★上限 99999 そのものについて開発者から指摘**＝SF6 の体力はキャラにより 9000〜11000。⇒ 上限は M53-08 より前からの既存（着手基点 `0b52aba` の `schema.ts` に `damage: optInt(0, 99999)`）で、`DES-006` に damage の範囲の VAL は無く、BE ・CSV の取り込み（`csvcore/validate.go:152` の `range=nil`）・DB の CHECK にも上限が無い。**設計卓へ連絡した**（設計伝達レポート §4-7）。本サブでは変えない（§9.4-2） |
| メモに 2001 文字 | **検証できない**＝入力欄が 2000 文字で切る（`maxLength={2000}`）。§2.4 の「届きうる」の誤りを訂正した |
| タグ管理で名前を空 ／ 色に `#abc` | **想定どおり** |

## 9. レビューと取り込み（Phase B ・C）

- レビュー報告書：`docs/progress/m53-08-review.md`（fresh subagent。往復 1 回）。**高 3 ・中 3 ・低 1 ・質問 1**。チェックリスト §6 の重大は 0 件。
- 採否（報告書末尾の「取り込み結果（自動トリアージ）」が正本）：高-1 ・高-2 ・中-1 ・中-2 ・中-3 は採用。高-3 も採用したが、(c) PR の CI の確認は開発者の手番として残した。低-1 は不採用で、置き場は設計卓の判断とし設計伝達レポート §4 へ回した。質問-1 は回答した（§0 の逸脱）。
- **「高」指摘の不採用：0 件。**
- 取り込みのコミット＝`265b7b5`（注記 ・describe の題 ・`main.tsx` の注記 ・`zod-messages.test.ts` の `-Infinity`）。**表の期待は変えていない。** 取り込みでソースを変えたため、段 (ii) を `265b7b5` で回し直した（§7.1）。

## 10. 報告を書いた後の検査

本報告 ・レビュー報告書 ・設計伝達レポート ・progress-log の索引行を書き終えた後（Phase D の後）に、21 本の全数を回した：

```
check-artifact-integrity.sh EXIT=0
check-browser-storage-keys.sh EXIT=0
check-change-number-sync.sh EXIT=0
check-code-doc-refs.sh EXIT=0
check-completion-report-md-emphasis.sh EXIT=0
check-derived-docs.sh EXIT=0
check-doc-inventory.sh EXIT=0
check-doc-refs.sh EXIT=0
check-enum-sync.sh EXIT=0
check-followup-backlog.sh EXIT=0
check-go-test-count1.sh EXIT=0
check-import-order.sh EXIT=0
check-instruction-format.sh EXIT=0
check-md-emphasis.sh EXIT=0
check-migration-license.sh EXIT=0
check-playbook-index.sh EXIT=0
check-progress-log-index.sh EXIT=0
check-public-snapshot.sh EXIT=0
check-stop-discipline.sh EXIT=0
check-third-party-attribution.sh EXIT=0
check-ui-japanese-literals.sh EXIT=0
```

- `check-doc-inventory.sh`（情報提供型）＝「型に無いファイルなし」。
- 本サブで新規に作った報告 3 本を `check-md-emphasis.sh` のファイル引数モードへ渡した＝**検出 0 行**（`docs/progress/M53-08-completion-report.md` ・`docs/progress/m53-08-review.md` ・`docs/handover/design-reports/20261031-m53-08-design-exceptions.md`）。

## ■ 併せて更新が要るもの

- CHANGE 番号の消費：**なし**（`DES-006` の CHANGE が要るかは設計卓の判断＝設計伝達レポート §6）
- マイグレの連番：**なし**（`migrations/` に触れていない）
- 版を上げた文書：**なし**
- `progress-log.md` の索引行：**追記済み**（`### M53-08: zod 3 → 4（GHSA-mrhx-c7xc-m3w5 を塞ぐ）（2026-10-31）`。§10 の `check-progress-log-index.sh`）
- 設計伝達レポート：**作成済み**（`docs/handover/design-reports/20261031-m53-08-design-exceptions.md`）
- `followup-backlog.md`：**編集していない**（`D-838`。閉じる候補 2 本 ・新規の原稿 2 本は設計伝達レポート §4）
- `docs-map.md`：**再生成していない**（`D-979`）
