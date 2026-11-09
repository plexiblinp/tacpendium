# M53-08 レビュー報告書

| 項目 | 内容 |
|---|---|
| 対象指示書 | `docs/instructions/M53-08-zod-3-to-4.md` v1.0.1 |
| チェックリスト | `docs/instructions/reviews/M53-08-review-checklist.md` v1.0.1 |
| 対象差分 | `git diff 0b52aba`（`bf817e6`〜`e8cf2a8` の 7 コミット） |
| レビュー日 | 2026-10-31 |
| レビュー担当 | 品質レビュー担当（Claude Code・fresh subagent） |

## 総評

zod 3.25.76 → 4.6.7 の上げそのものは堅実である。lockfile の差分は zod と `@hookform/resolvers` の peer の解決の書き換えだけで、ほかの依存は動いていない。上げる前に zod 3 で観測した値で表（コンボ 79 行 ・タグ 12 行）を固め、zod 4 で差を測り、`.nonoptional()`・`Number.isInteger` の refine・`z.config({ customError })` の 3 つで 89 行を逐語で戻した手順は、指示書 §4.2 の趣旨どおりである。±Infinity の 2 行は撤退条件 §9.3-2 に当たり、開発者が受け入れると決めた。報告にもその旨が書かれている。
一方で、(1) 表のテストの冒頭の注記が、変わった 2 行と食い違ったまま残っている（「Infinity を通す欄がある、そのまま固めてある」）。(2) 段 (ii) の「後」の記録が揃っていない（E2E は 1 回目が起動に失敗して以降の結果が無い ・常設の検査の出力が無い ・progress-log と設計伝達レポートがまだ無い）。どちらも M53 の完了前に直す必要がある。

## 設計準拠性レビュー結果

| 観点 | 評価 | 要旨 |
|---|:-:|---|
| 依存（§1） | ◎ | 4.6.7。lockfile は zod の差だけ。`zod/v3` は使っていない |
| 検証の振る舞い（§2） | ○ | 表 ・3 系での記録 ・破壊確認は揃っている。表の冒頭の注記が失効している（高-1） |
| 除外の一覧 ・監査（§3） | ◎ | 行が外れ、検査の出力に ID が出ない。前と後の表あり |
| 全数 ・ドキュメント（§4） | △ | 段 (ii) の「後」の E2E ・常設の検査 ・progress-log ・設計伝達レポート ・PR の CI が未了（高-2 ・高-3） |

### §1 依存

| 項目 | 判定 | 根拠 |
|---|---|---|
| 勧告の一次情報（影響する版 ・修正の版）と上げた版 | OK | 報告 §2.3（`<4.6.6` ／ `>=4.6.6`、`pnpm audit --json` の値）。上げた版 4.6.7。`node_modules/zod/package.json` も 4.6.7（レビュー時に確認） |
| lockfile の差分が zod とその間接の依存だけか ・peer の範囲 | OK | `web/pnpm-lock.yaml` の差は importers の zod ・`@hookform/resolvers` の解決キー（`zod@4.6.7`）・packages ・snapshots の zod のみ（16 行）。zod 4.6.7 は依存を持たない。`@hookform/resolvers` 5.9.1 のまま（N-2）。peer `^3.25.0 \|\| ^4.0.0` を含む |
| import の入口が `zod` で `zod/v3` を使っていない | OK | `grep -rn "zod/v3" web/src` は 0 件。import は `from "zod"` だけ |
| `--frozen-lockfile` ・build ・lint | OK | 報告 §7.1 に FROZEN ・BUILD ・LINT ・TCE2E の EXIT=0 がある |

### §2 検証の振る舞い

| 項目 | 判定 | 根拠 |
|---|---|---|
| §3.3-2 の全数（受け取る側まで） | OK | 報告 §2.2。`ComboEditor.tsx` の `onSave`（`parsed.error.issues` の `path.map(String).join(".")` と `message`）を名指しし、`error.flatten` ・`error.format` が 0 件であることも書いている。レビューで `parseComboForm` ・`createTagFormSchema` を使う非テストのファイルを引き直し、`ComboEditor.tsx` ・`schema.ts` ・`useTagFormDialog.ts` の 3 本だけであることを確かめた。入口の HTML は `index.html` の 1 本だけ（`customError` を読み込まない入口は無い） |
| 表のテストが 3 系で緑 → 4 系で書き換えずに緑 | OK（注記つき） | 3 系の記録（報告 §3.2）がある。4 系で書き換えたのは開発者が受け入れた 2 行だけ（`git diff bf817e6 -- <表 3 本>` は `schema.behavior.test.ts` の 9 行足して 2 行消しただけ。レビュー時に確認）。§6「上げた後に期待を書き換えた」の重大には当たらない（§9.3-2 で開発者に問い、決定を受けたため）。**ただし冒頭の注記が失効している（高-1）** |
| §3.3-5 の境界の入力の行 | 軽微 | null ・undefined ・キー無し ・NaN ・1e20 ・小数 ・上限ちょうど ・上限 +1 は揃っている。**`-Infinity` の行が無い**のに、報告と注記は「±Infinity の 2 行」と書く（中-2） |
| §3.3-4 の既定の文言の列挙と逐語の期待 ・`{ message }` で保った規則の表 | 質問 | 列挙（報告 §2.4 の 8 種類）と逐語の期待はある。`{ message }` で保った規則は 0 件と書かれ、代わりにグローバルの `customError` で一括に保っている。指示書 §4.2 は「`{ message }` で今の文言を明示して保つ」と書いており、手段が違う。結果（文言）は同じで、手段の選び方は製造の裁量の範囲に見えるが、Plan の本文がリポジトリの外（`/root/.claude/plans/…`）にあるため、**開発者が承認した Plan にこの手段が書かれていたかをレビューでは確かめられない**（質問-1） |
| `ComboEditor` が `error.issues` を読む経路のテスト | OK | `ComboEditor.test.tsx` の `M53-08 保存時の zod の結果を ValidationDisplay へ渡す` を名指ししている（報告 §3.1）。`ValidationDisplay` のモックを、`data-issues` 属性に issue を載せる形へ変えたのも理にかなっている |
| §4.4 の破壊確認（1 か所ずつ ・戻した後の `git status --short`） | OK | 報告 §6 の a〜f。戻した後の `git status --short` は空 |

### §3 除外の一覧 ・監査

| 項目 | 判定 | 根拠 |
|---|---|---|
| GHSA-mrhx-c7xc-m3w5 の行が外れ、検査の出力に ID が出ない ・§4.4-2 | OK | `scripts/vuln-exclusions.tsv` の差は 1 行の削除だけ。報告 §4 は検査の §3 ・§4 を全部写し、`mrhx` が出ないことを示している。§6-f が §4.4-2 |
| `pnpm audit` の前と後の表 | OK | 報告 §5（6 件 → 5 件、high 1 → 0、増えた ID 0） |

### §4 全数 ・ドキュメント ・進捗ログ

| 項目 | 判定 | 根拠 |
|---|---|---|
| 段 (ii) の全数がコマンド自身の出力で貼られているか | **重大寄り（未了）** | 「前」の基準値（GO ・WEB ・E2E の EXIT=0）はある。「後」は GO ・WEB（`f40b977`）だけで、**E2E は 1 回目が起動に失敗（EXIT=2・テストは 1 本も走っていない）して以降の結果が無い**。Vitest の最終回（`3a0a283`）も未記載（呼び手の連絡どおり実行中）。**常設の検査（`check-artifact-integrity.sh` を 1 本目に全数）の出力が報告のどこにも無い**（指示書 §7.3 ・`rules-work-map` §2.2）。高-2 |
| 開発者の確認（PR の CI） | 未了 | 報告 §8「未実施」。チェックリスト §6 の「PR の CI の確認が無い」に当たるため、PR の後に記録が要る。高-3 |
| `migrations/` ・Go ・`go.mod` ・`web/src/locales/` ・`docs/design/` ・`followup-backlog.md` を変えていない | OK | 報告 §1.2 の空の `git diff --stat`。レビュー時の `git diff --stat 0b52aba` でも、差は `docs/progress/` ・`scripts/vuln-exclusions.tsv` ・`web/` だけ |
| Plan の承認の引用 ・progress-log の索引行 | 一部未了 | Plan の承認（§9.4-1 ・§9.4-2 ・版 ・§9.3-2）は報告 §0 に逐語で引用されている（OK）。**progress-log の索引行は未追記**＝レビュー時に `bash scripts/check-progress-log-index.sh` が **EXIT=1**。高-3 |

## 設計準拠性以外の指摘事項

1. **`main.tsx` の注記「スキーマより先に」は事実と違う**（`web/src/main.tsx:15`）。`main.tsx` は 7 行目で `@/App` を import しており、ES モジュールの評価順では `App` → … → `schema.ts` が `@/lib/zod-messages` より先に評価される。動作が正しいのは、zod 4 の `customError` がスキーマを作るときではなく **parse のとき**に読まれるからである。注記どおりに「順が効く」と読んだ後任が、順を守るための無用な制約を足すか、逆に「順を守れば十分」と誤解して別の設定（スキーマを作るときに効く設定）を同じ場所へ足しうる。中-1。
2. **`customError` はグローバルの設定である**。今後 `web/src` に足すすべての zod のスキーマが、黙って zod 3 の文言（の写した 4 種類）を受け継ぐ。`zod-messages.ts` の冒頭の注記には書かれているが、新しいスキーマを書く人がそのファイルを開く保証は無い。低-1。
3. コーディング規約：import 順 ・`any` 不使用 ・定数化は問題なし（`check-import-order.sh` EXIT=0）。`int()` ヘルパの名前は短いが、ファイル内に閉じた `const` で意図の注記もあり、問題としない。
4. セキュリティ：勧告を塞ぐという目的は満たしている。新しい攻撃面は増えていない。

## 推奨修正（優先度別）

- **高（M53完了前に修正必須）:**
  - **高-1 ・表のテストの冒頭の注記と describe の題が、変わった 2 行と食い違ったまま残っている**（撤回済み ・失効した記述）。
    - `web/src/features/combo/schema.behavior.test.ts:8-9`「望ましくない振る舞い(**例＝Infinity を通す欄がある**)も、そのまま固めてある」——その例はまさに本サブで変わった行（`driveGaugeConsumed Infinity` は今は落ちる＝82 行）。15-18 行で例外を足したが、8-9 行の例は直していない。同じ注記の中で矛盾している。
    - 同 128 行の describe の題「(zod 3 で観測した値)」。2 行は zod 4 の値になっている。`tagFormSchema.behavior.test.ts:36` の題は全行が zod 3 の値なので正しい。
    - 関連：`web/src/features/combo/schema.ts:79-81`「zod で範囲 ERROR を設けず…drive は数値型のチェックだけ残す」。zod 4 では `driveGaugeConsumed` が Infinity を落とすようになり、「型のチェックだけ」の範囲が変わった。1 行の注記（「★M53-08: zod 4 の `z.number()` は有限でない値も落とす（開発者の決定）」の類）を足すのが望ましい。
    - 優先度の理由：テスト ・型検査 ・lint は緑のままで、読む以外に見つける経路が無い。後任はこの表を「zod 3 の観測値」として写し、Infinity を通す欄があるという前提を次のサブへ持ち込む。
  - **高-2 ・段 (ii) の「後」の記録が揃っていない**（報告 §7.1）。(a) E2E 全数の「後」の結果（EXIT= ・passed の件数）。1 回目は起動に失敗して 0 本で、成功した回が無い。(b) Vitest 全数の最終回（`3a0a283`）の EXIT= と件数。(c) 常設の検査の全数の出力（1 本目 `check-artifact-integrity.sh`。リリース系の 5 本を除く）。参考：レビュー時に回したところ、非リリース系の `check-*.sh` は `check-progress-log-index.sh` を除いてすべて EXIT=0 だった（同スクリプトは高-3 の未追記による）。ただし報告には製造自身の実行の出力が要る。
  - **高-3 ・完了の手続きが未了**。(a) `docs/progress/progress-log.md` の索引行（`check-progress-log-index.sh` EXIT=1）。(b) 設計伝達レポート（指示書 §7.4。とくに ±Infinity の 2 行で検証の結果が変わったこと＝`DES-006` の CHANGE が要るかの判断材料を §2 に、followup を閉じる候補 2 本を §4 に）。報告 §3.3 は「設計伝達レポート §2」を参照しているが、そのレポートはまだ無い。(c) PR の CI（`security-vuln` ・`pr-checks`）の開発者の確認の記録（報告 §8）。(d) §9 ・§10 の埋め。

- **中（M54着手と並行可）:**
  - **中-1 ・`web/src/main.tsx:15` の注記「スキーマより先に」を直す**（上の「設計準拠性以外」1）。例＝「`customError` は parse のときに読まれるため、import の順に依らない。入口で 1 回読み込めばよい」。
  - **中-2 ・「±Infinity の 2 行」の記述が実際の行と合わない**。表にあるのは `damage Infinity` と `driveGaugeConsumed Infinity` で、どちらも `+Infinity` である。`-Infinity` の行は無い（報告 §0 ・§1 ・`schema.behavior.test.ts:15`）。`zodV3DefaultMessage` は `-Infinity` も zod 4 の既定に任せる分岐を持つため、`-Infinity` の行（例＝`damage -Infinity`。zod 3 では int の文言 ＋ `0以上の値を入力してください` の 2 件だったはず）を 1 行足して実測するか、記述を「+Infinity の 2 行」に直すかのどちらかが要る。
  - **中-3 ・報告 §1.1 の `git diff --stat` が古い**。13 ファイル ・397 行足した、とあるが、今の差分は完了報告そのものを含めて 14 ファイル ・735 行足した。Phase D で貼り直すこと。

- **低（将来対応）:**
  - **低-1 ・グローバルの `customError` の存在を、新しいスキーマを書く人が目にする場所へ 1 行置く**（例＝`docs/handover/code-facts.md` や `web/CLAUDE.md` の該当しそうな節。設計卓の判断）。

### 質問

- **質問-1**：指示書 §4.2 は「v4 で文言が変わったら、`{ message }` で今の文言を明示して保つ」と書く。実装はグローバルの `z.config({ customError })` で一括に保った（報告 §3.4。`{ message }` で保った規則は 0 件）。この手段は開発者が承認した Plan（`/root/.claude/plans/m53-08-peaceful-key.md`、リポジトリの外）に書かれていたか。書かれていたなら、報告 §0 にその一文を引用してほしい。不明：Plan の本文を読めないため、レビューでは判断できない。

## 良かった点

- **表の期待を「zod 3 で回した観測値」から写した**（あるべき姿で書いていない）。「Infinity を通す」「`saGaugeConsumed` の 1e20 を通す」など、望ましくない振る舞いもそのまま固めている。
- **zod 4 で何が変わったかを、直す前に 41 行（文言 35 ・issue の数 2 ・通る/落ちるの逆転 4）と分類して測った**。とくに「optional のキー無しで refine が走らない」と「`.int()` の安全な整数の上限」は、表が無ければ黙って素通りしていた振る舞いの変化であり、表の値打ちを示している。
- **`useTagFormDialog.ts:57-58` を行番号で引く記述（`DES-006` §304 ・`TagManagementPage.tsx:49`）がずれることに自分で気づき、設定の読み込みを入口へ移した**（`f40b977`）。レビュー時に 57-58 行が `|| undefined` の 2 行のままであることを確かめた。
- **破壊確認を 5 種類（a〜e）＋除外の一覧（f）で 1 か所ずつ行い、各々の失敗した行の名前まで書いた**。`zod-messages.test.ts` に「`main.tsx` が読み込んでいる」「Vitest でも効いている」を見るテストを置き、入口からの読み込みが消えたら赤になるようにしたのも良い。
- 撤退条件に当たったとき、戻せない理由（`z.number()` を捨てて書き直す必要）と画面から届かない理由（`parseOptInt` ・`parseOptFloat` が有限でない値を `null` にする。レビュー時に `ComboEditor.tsx:1808-1821` で確認）を添えて開発者に問うた。
- タグのフォームについて、表はスキーマを直接叩くが、`zodResolver` を通る経路は既存の `TagFormDialog.test.tsx`（`タグ名は必須です` ・`色は #RRGGBB 形式で…` を見る 3 本）が守っており、範囲に穴は無い。

## 制約事項

- 本レビューはコード上で判定可能な範囲のみ対象。実際の動作確認・パフォーマンス・実機テストは別途実施が必要。
- レビュー時に回したもの（読み取りのみ。作業ツリーは不変＝`git status --short` は空）：
  - `cd web && pnpm exec vitest run src/lib/zod-messages.test.ts src/features/combo/schema.behavior.test.ts src/features/tag src/features/combo/components/ComboEditor.test.tsx src/features/combo/schema.test.ts` → **EXIT=0**・Test Files 14 passed ・Tests 315 passed
  - 非リリース系の `scripts/check-*.sh` の全数 → `check-progress-log-index.sh` だけ **EXIT=1**（索引行の未追記）。ほかは EXIT=0
  - `bash scripts/check-md-emphasis.sh docs/progress/M53-08-completion-report.md` → 検出 0 行
- `make e2e` ・Vitest 全数 ・Go の全数はレビューでは回していない（指示どおり）。

## 取り込み結果（自動トリアージ）

製造（`/implement_plan_full` Phase C）が 2026-10-31 に追記。再レビューは行っていない（往復 1 回目）。

| 指摘 | 採否 | 理由 ・対応 |
|---|---|---|
| 高-1 表の冒頭の注記 ・describe の題が失効 ／ `schema.ts` の drive の注記 | **採用** | `265b7b5`。冒頭の例を「範囲の無い欄が 1e20 を通す」へ替え、「+Infinity の 2 行だけ zod 4 の値」を足した。describe の題に同じことを書いた。`schema.ts` の `driveGaugeConsumed` に「zod 4 は Infinity を落とす（開発者が受け入れた）」を足した。**表の期待は 1 つも変えていない** |
| 高-2 段 (ii) の「後」の記録が揃っていない | **採用** | E2E の成功した回（`3a0a283`・495 passed）と Vitest の最終回（3693 passed）は、レビューの実行中に完了報告 §7.1 へ記録した（`08471f0`）。常設の検査の全数の出力の表を §7.2 に足す。**取り込みでソースを変えたため、段 (ii) を `265b7b5` で回し直し、§7.1 をその結果へ差し替える** |
| 高-3 完了の手続きが未了 | **採用**（(c) を除く） | (a) progress-log の索引行 ・(b) 設計伝達レポート ・(d) §9 ・§10 は Phase D で行う。**(c) PR の CI の確認は開発者の手番**（製造は PR を作らない）。完了報告 §8 に「開発者の確認待ち」と残す |
| 中-1 `main.tsx` の「スキーマより先に」は事実と違う | **採用** | `265b7b5`。「import の順には依らない（customError は parse のときに読まれる）」へ直した |
| 中-2 「±Infinity の 2 行」は実際の行と合わない | **採用**（記述の訂正） | 表のテストの注記と完了報告を「+Infinity の 2 行」へ直した。**`-Infinity` の行は表へ足さない**——表の期待は zod 3 で観測した値でなければならず（指示書 §4.2）、今は zod 3 で観測できないため。代わりに `zodV3DefaultMessage` の単体へ `-Infinity` の行を足した（`zod-messages.test.ts`） |
| 中-3 §1.1 の `git diff --stat` が古い | **採用** | Phase D で貼り直す |
| 低-1 グローバルの `customError` を新しいスキーマを書く人が見る場所へ | **不採用**（申し送り） | 置き場が `web/CLAUDE.md` ・`code-facts.md`（生成物）・`architecture-patterns.md` のどれかであり、どれも規約 ・引き継ぎの資料で、置き場の選択は設計卓の判断（レビュアーも「設計卓の判断」と書いている）。設計伝達レポート §4 に候補として書く。`schema.ts` には読み込み先を書いてある |
| 質問-1 文言を保つ手段は承認済みの Plan に書かれていたか | **回答** | **書かれていなかった。** 承認済みの Plan の手順 4 は「型 ・既定の文言の差は、スキーマ側の `{ error }` 明示で今の文言を保つ」であった。実装はグローバルの `z.config({ customError })` で一括に保った（**Plan からの逸脱**）。理由＝既定の文言を出す規則は 8 種類 ・数十か所にわたり、各所へ `{ error }` を書くと差分が大きく、写し損ねの危険も増える。一括の 1 関数なら、表のテストと破壊確認（d）で守れる。**結果（文言）は同じ**であり、`locales` は触っていない。完了報告 §0 と設計伝達レポート §2 に逸脱として書く |

- **「高」の不採用：0 件**（高-3 (c) は製造が行えない手番であり、不採用ではなく開発者の手番として残した）。
- 未解消のまま停止した項目：なし。
