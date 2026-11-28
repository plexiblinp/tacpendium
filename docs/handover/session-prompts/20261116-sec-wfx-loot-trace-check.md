# 投入プロンプト: セキュリティ——CI 秘密情報窃取キャンペーン「wfx-loot」の痕跡をリポジトリの中で確かめる

| 項目 | 内容 |
|------|------|
| 文書種別 | セッション投入プロンプト（`docs/handover/session-prompts/` の型） |
| バージョン | 1.0.0（2026-11-16・`D-1357`） |
| 宛先 | **武装しない** Claude Code セッション（`main` から起こす。Claude Code on the web でよい） |
| 題 | 盗まれた GitHub の認証情報で不正なワークフローが push される事件（2026-11-12 公開）の痕跡が、このリポジトリに無いかを確かめる |
| 目的 | 痕跡が無いことを確かめる。在れば、秘密情報の再発行と配布物の疑いへ進めるよう、事実を開発者へ渡す（followup `sec-wfx-loot-trace-check`） |
| 前提 | (1) 開発者の依頼（2026-11-15）。出典＝`https://www.aikido.dev/blog/compromised-github-accounts-push-ci-secret-stealer-to-tens-of-thousands-of-repositories`（使っている Action 自体の侵害の報告は無い）。(2) **読むだけ。** コード ・ワークフロー ・設定を変えない。書くのは報告と progress-log の索引の 1 行だけ。(3) **GitHub の画面でしか見られないもの（PR の一覧 ・Actions の実行番号の欠番）は開発者が見る**（セッションは `gh api` ・`mcp__*` を使えない） |
| 実施時期 | **すぐ**（read-only。走行中の製造 ・改善レーンと並列可） |
| 使い方 | 下の `---- ここから ----` から `---- ここまで ----` までを、新しいセッションへそのまま貼る |

---

## 投入プロンプト

---- ここから ----

あなたは Tacpendium（SF6 コンボ管理アプリ）のセキュリティの確かめの担当です。**何も変えずに**、CI 秘密情報窃取キャンペーン「wfx-loot」の痕跡がこのリポジトリに無いかを確かめ、報告を書きます。本リポジトリの規約（`AGENTS.md`）に従ってください。

## 最初にすること

1. **`git status -sb` を単独で打つ。** 先頭が `## main…` か `## HEAD (no branch)` なら、`git switch -c claude/sec-wfx-loot-trace-check` を単独で 1 回だけ打つ（`docs/process/remote-ops.md` §6.1.1）。push は `git push origin claude/sec-wfx-loot-trace-check` の単一形だけ。
2. `git fetch origin` を単独で打つ（全ブランチの参照を取る。取り込み〔merge ・pull〕はしない）。
3. `bash scripts/check-artifact-integrity.sh` を回す。

## 見る痕跡（出典の記事の内容。開発者の依頼の逐語の要約）

| # | 痕跡 | 見方 |
|---|---|---|
| 1 | ブランチ `wfx-docs` ・`chore/<英数 8 桁>` ・`ci-check-<数字 4 桁>` | `git branch -r` の全数を出し、名前の形に当たるものを並べる（当たらなければ 0 件と書く）。**今あるリモートのブランチの数**も書く |
| 2 | コミット「ci: refresh build cache」「chore: add ci helper」「chore: add dependency audit workflow」「ci: restore」「ci: cleanup」 | `git log --all --format='%H %an <%ae> %ad %s'` から、件名がこの 5 つに一致 ・前方一致するものを並べる。**直近 60 日の、開発者 ・Claude 以外の作者のコミット**も並べる |
| 3 | `.github/workflows/build-audit-*.yml` | 全ブランチの全コミットの木で、この名前のファイルが一度でも在ったか（`git log --all --name-only --format= -- '.github/workflows/'` から拾う）。今の `main` のワークフローの一覧も書く |
| 4 | `.ci-*.sh` | 同じく全履歴で、この名前のファイルが一度でも在ったか |
| 5 | `web/package.json` への `postinstall` の追加 | `git log --all -p -- web/package.json` から `postinstall` を含む差分を拾う。今の `main` の `scripts` の欄も書く |
| 6 | ワークフローが外へ送る形 | 今の `main` の `.github/workflows/*.yml` に、知らない宛先への `curl` ・`wget` ・秘密情報（`secrets.` ・`GITHUB_TOKEN`）を外へ出す行が無いか。在れば行を逐語で |

- **当たったものは、コミットの SHA ・作者 ・日時 ・ブランチ ・中身（差分の該当の行）を逐語で並べる。** 推測で「無害」と書かない。
- **見られなかったもの**（権限 ・取得の失敗など）は、見られなかったと書く。

## 開発者に頼むこと（報告の先頭に書く）

セッションからは見られないので、開発者が GitHub の画面で見る：

1. **PR の一覧**（閉じたものも）に「docs: dependency audit notes」が無いか。
2. **Actions の実行番号の欠番**（ワークフローごとに、実行の番号が飛んでいないか。攻撃者は実行ログを消す）。
3. **リポジトリの設定**＝Deploy keys ・Webhooks ・Actions の秘密情報の一覧に、覚えの無いものが無いか。

## 見つかったとき（報告に書くだけ。セッションは動かない）

- ワークフローに届く秘密情報をすべて再発行する（開発者の手番）。
- その期間に `release.yml` が作った配布物を疑う（どのリリースが当たるかを、当たったコミットの日時から並べる）。

## 書くもの

- **報告**＝`docs/audits/20261116-sec-wfx-loot-trace-check.md`。節＝(1) 開発者に頼むこと ／ (2) 見た痕跡ごとの結果（表。件数 ・当たったものの逐語）／ (3) 見られなかったこと ／ (4) 結論（「痕跡は見つからなかった」か「当たった」か。当たったなら次の手）。
- `docs/progress/progress-log.md` に索引の 1 行（`AGENTS.md` §8）。
- 書いた報告を `bash scripts/check-md-emphasis.sh <path>` へ渡す。

## やらないこと

- コード ・ワークフロー ・設定 ・依存を変えること。ブランチを消すこと（当たっても消さない。消すのは開発者）。
- `docs/design/` ・`docs/handover/followup-backlog.md` ・`docs/process/parallel-board.md` を変えること。

## 終わったら

- 報告 ・索引の 1 行をコミットし、push する。最後の返答に結論と、開発者に頼むこと 3 つを書く。

---- ここまで ----

---

*以上、投入プロンプト 1.0.0。*
