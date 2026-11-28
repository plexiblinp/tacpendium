# 投入プロンプト: 試用——shellcheck と StrykerJS を CI に組まずに単独で回し、様子をレポートにする

| 項目 | 内容 |
|------|------|
| 文書種別 | セッション投入プロンプト（`docs/handover/session-prompts/` の型） |
| バージョン | 1.0.0（2026-11-11・`D-1329`） |
| 宛先 | **武装しない** Claude Code セッション（`main` から起こす。Claude Code on the web でよい） |
| 題 | shellcheck（シェルの静的検査）と StrykerJS（ミューテーションテスト）を一時領域で回し、導入を決めるための材料を出す |
| 目的 | 開発者が「CI に組むか」を、実際の出力 ・時間 ・指摘の中身を見て決められるようにする（独立監査の Q5 ・Q6・`D-1328` ・`D-1329`） |
| 前提 | **リポジトリに道具 ・依存 ・設定を足さない。** 作業ツリーのファイルを変えない（書くのはレポートと progress-log の索引の 1 行だけ） |
| 実施時期 | いつでも（read-only。走行中の製造と並列可） |
| 使い方 | 下の `---- ここから ----` から `---- ここまで ----` までを、新しいセッションへそのまま貼る |

---

## 投入プロンプト

---- ここから ----

あなたは Tacpendium（SF6 コンボ管理アプリ）の試用の担当です。2 つの道具を、**リポジトリに何も足さずに**一時領域で回し、結果をレポートにします。本リポジトリの規約（`AGENTS.md`）に従ってください。

## 最初にすること

1. **`git status -sb` を単独で打つ。** 先頭が `## main…` か `## HEAD (no branch)` なら、`git switch -c claude/trial-shellcheck-stryker` を単独で 1 回だけ打つ（`docs/process/remote-ops.md` §6.1.1）。push は `git push origin claude/trial-shellcheck-stryker` の単一形だけ。
2. `bash scripts/check-artifact-integrity.sh` を回す。

## 立ち位置

- **道具はセッションの一時領域（scratchpad）に置く。** `web/package.json` ・lockfile ・`go.mod` ・`.github/` ・`scripts/` ・`Makefile` を変えない。**`pnpm add` ・`pnpm install <pkg>` を打たない。**
- **作業ツリーを汚さない**＝道具が作る一時のファイル ・レポート（Stryker の `.stryker-tmp` ・`reports/` ほか）は一時領域へ出す設定にする。最後に `git status --short` が「レポートと progress-log の 1 行」だけであることを示す。
- **指摘を直さない。** 出すのは事実と数だけ（直す ・CI に組むは開発者が決める）。
- **新しい道具を入れること自体が `AGENTS.md` §6 の提案の前段**である。版 ・ライセンス ・取得元の URL ・チェックサム（在れば）をレポートに書く。
- 出力は **1 本**＝`docs/audits/20261111-trial-shellcheck-stryker.md`。`docs/progress/progress-log.md` に索引の行を 1 行足す。

## やること

### #1 shellcheck

1. 一時領域へ shellcheck の公式の配布物（GitHub の releases）を取得し、版 ・チェックサムを確かめる（取得できなければ、何が止めたかを書いて #2 へ進む）。
2. 対象＝`scripts/*.sh` ・`.claude/hooks/*.sh`（ほかに `.sh` が在れば一覧に書く）。**本数と行数**を数える。
3. 3 通りで回す＝(a) 既定 ／ (b) `-S warning` ／ (c) `-S error`。それぞれ**指摘の総数 ・重さごとの数 ・規則（SCxxxx）ごとの上位 10 ・ファイルごとの上位 10 ・かかった時間**を表にする。
4. **重さ「error」の全件**と、**「warning」の上位の規則ごとに代表を 2〜3 件**、該当の行の逐語と shellcheck の説明を貼る。各々に「実際に誤動作しうるか」の見立てを付ける（推測は「推測：」と書く）。束 7 で直した「`pipefail` の下の `printf … | grep -q`」の型を拾えたか（`design-desk-guard.sh` に残っている）も書く。
5. 誤検出に見えるもの（意図した書き方）を例で示し、抑える方法（行の注記 ・`.shellcheckrc`）を書く。**抑えの設定はリポジトリに置かない。**

### #2 StrykerJS

1. 一時領域で Stryker を動かす（例＝`pnpm dlx` ・一時のディレクトリに `@stryker-mutator/core` と `@stryker-mutator/vitest-runner` を入れて、リポジトリの `web/` を対象にする）。**`web/package.json` ・lockfile を変えない。** 動かせなければ、何が止めたかを書く。
2. 対象は**純粋な関数のファイルを 2〜3 本**に絞る。候補＝`web/src/features/punish/moveFilter.ts` ・`web/src/features/setplay/` の純粋な関数（`suggestionInput.ts` ほか）・`web/src/lib/` の小さなもの。**選んだ理由と、そのファイルのテスト（ファイル ・本数）**を書く。
3. 結果＝**変異の総数 ・殺された（テストが赤になった）・生き残った ・時間切れ ・テストが触れない（no coverage）の数 ・変異スコア ・かかった時間（全体 ・1 変異あたり）**。
4. **生き残った変異を全件**（10 件を超えるなら代表 10 件）逐語で貼り、「テストが確かめていない振る舞い」が何かを 1 行ずつ書く。
5. **CI の時間への影響の材料**＝同じファイルの Vitest を普通に回したときの時間と、Stryker の時間を並べる。**Stryker がテストを減らす手がかりを出すか**（重複したテスト ・要らないテストの判定）を、出力の事実で書く（出さないなら「出さない」と書く）。

## レポートの様式（`docs/audits/20261111-trial-shellcheck-stryker.md`）

```
## 0. 要旨（5 行以内）
## 1. 道具（版 ・取得元 ・チェックサム ・ライセンス ・入れ方の逐語）
## 2. shellcheck（対象 ・3 通りの結果の表 ・error の全件 ・warning の代表 ・誤検出の例 ・抑え方）
## 3. StrykerJS（対象と理由 ・結果の表 ・生き残った変異 ・時間の比較）
## 4. CI に組むとしたら（事実だけ。かかる時間 ・初回に直す量の見込み ・抑えの設定の量）
## 5. 想定外の発見
```

- レポートを `bash scripts/check-md-emphasis.sh docs/audits/20261111-trial-shellcheck-stryker.md` へ渡す。
- 推奨は書かない（決めるのは開発者）。

## 完了条件

- レポートがあり、§1〜§4 が埋まっている（動かせなかった道具は、止めた理由が書いてある）。
- `git status --short` がレポートと progress-log の 1 行だけ。**`web/package.json` ・lockfile ・`go.mod` ・`.github/` ・`scripts/` は 0 行。**
- コミットして push する（最初にすることの 1 のとおり）。

## やらないこと

- 道具 ・依存 ・設定をリポジトリに足すこと。指摘を直すこと。CI を変えること。

---- ここまで ----

---

*以上、投入プロンプト 1.0.0。*
