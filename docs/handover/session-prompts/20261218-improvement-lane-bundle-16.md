# 投入プロンプト: 改善レーン 束 16——依存の脆弱性の対処 ・検査の後始末 ・E2E のキャラの引き方 ・古いコメント

| 項目 | 内容 |
|------|------|
| 文書種別 | セッション投入プロンプト（`docs/handover/session-prompts/` の型） |
| バージョン | 1.0.0（2026-12-18・`D-1437`） |
| 宛先 | **武装しない** Claude Code セッション（改善レーン。`main` から起こす。#1 だけ開発者が GitHub の画面の写しを渡す） |
| 題 | (1) Dependabot の high 2 ・moderate 5 の対処（次のリリースの前）／ (2) `check-code-doc-refs.sh` の ALLOW から `VAL-PC01`〜`06` を消す ／ (3) code を引数で受けてキャラの id を引く汎用のヘルパを `support/character.ts` へ ／ (4) `internal/api/debug/users.go` の古いコメント |
| 目的 | 次のリリースの前に依存の脆弱性を片づけ、`M67-01` ・束 15 の受理で残った後始末を閉じる |
| 前提 | **アプリの振る舞いは変えない**（#1 の依存の版の更新を除く。版の更新は開発者の承認の後）|
| 追跡 | 裁定 `D-1437` ・followup `code-doc-refs-allow-val-pc` ・`e2e-character-lookup-helpers-generic` ・`debug-users-comment-stale-since-m61-01` |
| 並列 | `M43-17`（CSV ・マイグレ `000019`）・`M69-01` ・`M69-02` と並列可。#1 で `web/package.json` ・lock を変えると、並列のサブは取り込みの後に数え直す。**#1 は `migrations/` ・`character_data/` に触れない** |
| 使い方 | 下の `---- ここから ----` から `---- ここまで ----` までを、新しいセッションへそのまま貼る |

## 補足（プロンプトには含めない）

- Dependabot の画面はセッションから読めない ⇒ 開発者が ID を貼る（束 15 と同じ）。直接の依存は `package.json` と lock で 2 件に数えられる（`E-1020`）。
- 依存の版の更新は `AGENTS.md` §6＝開発者に提案してから（Plan の承認で足りる）。
- `forward-compat-table-coverage-guard`（マイグレのテスト）は `M43-17` の `000019` と重なるので本束に入れない。

---

## 投入プロンプト

---- ここから ----

あなたは Tacpendium（SF6 コンボ管理アプリ）の改善レーンの担当です。束を 1 つ行います（束 16＝依存の脆弱性の対処 ・検査の後始末 ・E2E のキャラの引き方 ・古いコメント）。本リポジトリの規約（`AGENTS.md`）に従ってください。

## 最初にすること

1. **`git status -sb` を単独で打つ。** 先頭が `## main…` か `## HEAD (no branch)` なら、`git switch -c claude/improvement-lane-bundle-16` を単独で 1 回だけ打つ（`docs/process/remote-ops.md` §6.1.1）。先頭が `## claude/…` ならそのブランチを使う。**commit と push は別のコマンドで打つ。** push は `git push origin <作業ブランチ名>` の単一形だけ。
2. **前提のブランチが main に入っていることを確かめる**（当たらなければ開発者へ伝えて待つ）：設計卓＝`grep -n 'D-1437' docs/process/parallel-board.md` が 1 行以上 ／ `M67-01`＝`grep -n 'VAL-PC01' docs/design/06-validation.md` と `grep -n 'VAL-PC01' scripts/check-code-doc-refs.sh` がどちらも 1 行以上。
3. `bash scripts/check-artifact-integrity.sh` を回す。
4. 読む＝followup の追跡の 3 行（`grep -n '<スラッグ>' docs/handover/followup-backlog.md`）／ `docs/process/rules-dependency-policy.md` ／ `docs/process/dependency-pin-ops.md` ／ `scripts/vuln-exclusions.tsv` ／ 束 15 の完了報告 `docs/progress/20261130-improvement-lane-bundle-15-completion-report.md` §2（Dependabot の数え方）・§4（キャラのヘルパ）。

## 立ち位置

- **`docs/process/parallel-board.md` ・`docs/handover/followup-backlog.md` ・`docs/design/` ・playbook を編集しない。** 番号を自分で振らない。
- **触ってよいもの**＝#1 は `web/package.json` ・`web/pnpm-lock.yaml` ・`go.mod` ・`go.sum` ・`scripts/vuln-exclusions.tsv` ・`docs/process/dependency-pin-ops.md`（**Plan で開発者が承認したものだけ**）／ #2 は `scripts/check-code-doc-refs.sh` ／ #3 は `web/e2e/` ／ #4 は `internal/api/debug/users.go` の**コメントだけ** ／ `docs/process/`（記述を足すなら）。**`migrations/` ・`character_data/` ・`.github/` ・`.claude/` には触らない。** アプリのコードの振る舞いを変えない（#1 の依存の更新を除く）。
- **Plan Mode で始める。** Plan に次を並べ、開発者の承認を得てから実装に入る：(a) #1 の勧告の一覧と対処の案（下の手順）／ (b) #2 で消す 6 行 ／ (c) #3 で置き換える箇所の一覧 ／ (d) #4 の直す文。**どれも、今も在るかをまず確かめ、無ければ「既に直っていた」と書いて閉じる。**

## やること

### #1 Dependabot の high 2 ・moderate 5 の対処（次のリリースの前）

push のとき GitHub は main の依存に high 2 ・moderate 5 を表示する（2026-12-17）。束 15 の時点は moderate 4（i18next の 1 勧告を `package.json` と lock で 2 回数えて 4 ＝ 勧告は 3 つ）。

1. `bash scripts/app-build-supplychain-check.sh` と `cd web && pnpm audit --json` を回し、勧告の ID ・パッケージ（版）・経路（本番か開発用か）・直る版 ・容認の表に在るかを表にする。Go 側（govulncheck）が proxy で回らなければそう書く。
2. **開発者に、GitHub の Security → Dependabot の画面の全件（勧告の ID ・パッケージ ・manifest ・重さ）を貼ってもらう**（セッションからは読めない）。ID で突き合わせる（件数でなく＝`E-1020`）。
3. 各勧告に対処の案を並べる＝(a) 版を上げる（直る版 ・壊れうる面 ・major を跨ぐか）／ (b) 容認の表に足す（理由 ・期限＝`scripts/vuln-exclusions.tsv` の型）／ (c) そのまま（影響が無い理由）。**high は (a) を推す。major を跨ぐ更新（例＝react-router 6 → 7）は影響の範囲を書き、本束でやるか別のサブかを開発者に問う。**
4. **開発者が Plan で承認した対処だけ**を入れる。版を上げたら段 (ii) を全部回す。`docs/process/dependency-pin-ops.md` の台帳に足すなら同じ手番で。

### #2 `check-code-doc-refs.sh` の ALLOW から `VAL-PC01`〜`06` を消す（`code-doc-refs-allow-val-pc`）

`M67-01` の製造ブランチが一時の措置で足した 6 行（「DES-006 へ足したらこの行を消す」）。`CHANGE-325` で `DES-006` §15 に入ったので消す。消した後に `bash scripts/check-code-doc-refs.sh` が緑のままであることを示す。

### #3 汎用のキャラのヘルパ（`e2e-character-lookup-helpers-generic`）

code を引数で受けてキャラの id を引くヘルパが spec ごとに残る（`m55-01`〔`character`〕・`m55-04` ・`m43-13` ・`m43-14` ・`m43-15`〔`charId`〕・`m24-01`〔`characterId`〕・`m17-02` ・`m17-03`）。support にも `support/recipe-view.ts` の `characterIdByCode`（`m58-01` ・`m44-05` ・`m24-03` ・`m58-02` ・`m24-06` が使う）。**`support/character.ts` の `characterIdOf` ／ `characterIdsOf` へ置き換え**、`characterIdByCode` は呼び手を付け替えてから撤去する。**送る要求は同じ 1 本**（`GET /api/games/1/characters`）であることを示す。expect ・テストの意図は変えない。

### #4 古いコメント（`debug-users-comment-stale-since-m61-01`）

`internal/api/debug/users.go:19` の「★本番には利用者の削除が無い(tags / presets が ON DELETE CASCADE のため＝M22-02)」は、`M61-01` で本番の `DELETE /api/users/:id` が入った時点で失効している。今の事実（本番の削除の経路 ・debug の経路の役目）へ直す。**コメントだけ**（コードは変えない）。

## テスト

- `check-*.sh` の全数（`check-artifact-integrity.sh` を最初に。**終了コードは打った直後に変数へ取ってから出す**＝`E-1014`）。リリースの検査 3 本（`dist/release` が要る）は `--self-test` で代えてよい。
- **段 (ii)**＝`go test -count=1 ./...` ・`go test -count=1 -tags=debug ./...` ・`cd web && pnpm test --run` ・`make e2e`（全数。**他の検査と並べずに単独で、時間の上限を長くとる**）・`pnpm lint` ・`pnpm typecheck:e2e`。**基準値は編集を始める前に取り終える**（`E-934`）。#1 で版を上げたら `bash scripts/app-build-supplychain-check.sh` をもう一度回し、残った勧告を表にする。
- **破壊確認**＝#3 で置き換えた spec の 1 つで、`characterIdOf` に渡す code を存在しない値にすると赤になる（置き換えが効いている）。**必ず戻し、`git status --short` を貼る。**

## 完了条件

- #1〜#4 が報告にあり、Plan の承認が引用されている。#1 は勧告ごとの対処と、対処の後に残った勧告（とその理由）がはっきり書いてある。
- `check-*.sh` ・段 (ii) ・型検査が緑。
- `git diff --stat` を貼る（`docs/process/parallel-board.md` ・`docs/handover/followup-backlog.md` ・`docs/design/` ・`migrations/` ・`character_data/` ・`.github/` ・`.claude/` は 0 行のはず）。
- 申し送りは followup の原稿の形で（設計卓が畳む）。
- 完了報告＝`docs/progress/20261218-improvement-lane-bundle-16-completion-report.md`。`progress-log.md` に索引の 1 行。レビューは独立したレビューを 1 回通し `docs/progress/20261218-improvement-lane-bundle-16-review.md` に置く。
- コミットして push する（commit と push は別のコマンド）。

## やらないこと

- 開発者が承認していない版の更新 ・容認の表の変更。`migrations/` ・`character_data/` ・マイグレのテスト（`forward-compat-table-coverage-guard`）。アプリの振る舞いの変更（#1 を除く）。

---- ここまで ----

---

*以上、投入プロンプト 1.0.0。*
