# 投入プロンプト: 改善レーン——GitHub Actions の分の消費を減らす

| 項目 | 内容 |
|------|------|
| 文書種別 | セッション投入プロンプト（`docs/handover/session-prompts/` の型） |
| バージョン | 1.0.0（2026-10-18・`D-1170`） |
| 宛先 | **武装しない** Claude Code セッション（改善レーン。Claude Code on the web でよい） |
| 題 | `combomgr`（私的リポ）の Actions の分を減らす＝同じ PR の古い run を止める ・小さな job をまとめる ・Nightly の空回りを止める ・成果物の保存期間 |
| 目的 | **2026-10-17 に Actions の無料枠を使い切った**（開発者。リセットまで約 15 日・消費のほとんどは Actions Linux）。必須 check を登録した直後のため、枠が無いとマージが止まる。**検査の強さは落とさずに、同じ検査を何度も走らせる無駄だけを削る** |
| 前提 | (1) **必須 check の 4 つ（`go vet + go build` ・`go test` ・`go test (debug tag)` ・`web test (Vitest)`）の job の表示名を変えない**（Ruleset が名前で照合する）。(2) **`.github/**` は公開リポ `tacpendium` へ同期される**＝両方のリポで壊れない形にする（既存のワークフローは `github.repository` で分けている）。(3) どれかが崩れていたら、作業を始めずに報告する |
| 追跡 | followup `actions-minutes-usage-review` |
| 使い方 | 下の `---- ここから ----` から `---- ここまで ----` までを、新しいセッションへそのまま貼る |

## 補足（プロンプトには含めない）

- 開発者の実測（2026-10-17）＝使っている品目は Actions Linux ・Actions storage ・Codespaces compute 2-core ・Codespaces storage。**Windows ・macOS の runner は無い。** `claude/` への push ごとには走っていない。走るのは PR の後の追加の push（コンフリクト解消のコミットを含む）。Security - dependency vulnerabilities は導入時に数回走っただけで、定期の run はまだ無い。
- **コンフリクト解消のコミットで check を走らせないことはできない**＝必須 check は PR の最新のコミットに付くため、走らせないとマージできなくなる。⇒ 古い run を止めて、最新の 1 本だけにする（#1）。

---

## 投入プロンプト

---- ここから ----

あなたは Tacpendium（SF6 コンボ管理アプリ）の改善レーンの担当です。GitHub Actions の分の消費を減らす束を 1 つ行います。

## 最初にすること

1. **`git branch --show-current` を単独で打つ。** `main` か空（detached HEAD）なら、開発者へ「`claude/improvement-lane-actions-minutes` を作ってよいですか」と聞き、許されたら `git branch claude/improvement-lane-actions-minutes` で名前を付ける。**push の前には毎回 `git branch -f claude/improvement-lane-actions-minutes HEAD` を別の呼び出しで打つ。** push は `git push origin claude/improvement-lane-actions-minutes` の単一形だけ。
2. `bash scripts/check-artifact-integrity.sh` を回す。
3. `.github/workflows/` の全ファイルを読み、**ワークフローごとに「起動の条件（`on:`）・job の名前 ・`runs-on` ・`if:` ・`needs` ・成果物（`upload-artifact`）・キャッシュ」を表にする**（報告 §1。直す前の事実）。`DEVELOPMENT.md` の受入確認 ・`docs/process/public-release-runbook.md` の CI の節も読む。

## 立ち位置

- **武装しないこと。** **`docs/process/parallel-board.md` と `docs/handover/followup-backlog.md` を編集しないこと**（書き手は設計卓だけ）。番号を振らないこと。
- **`.claude/settings.json` ・`.claude/hooks/` を編集しない。** ファイルを消さない。
- **検査を弱めない**（skip ・`continue-on-error` の追加 ・検査の削除 ・必須 check の job の表示名の変更は禁止）。
- 出力は**完了報告 1 本**＝`docs/progress/20261018-improvement-lane-actions-minutes-completion-report.md`。`docs/progress/progress-log.md` に索引の行を 1 行足す。

## やること

| # | やること |
|---|---|
| 1 | **同じ PR ・同じブランチの古い run を止める**＝PR で走るワークフローに `concurrency:`（`group: ${{ github.workflow }}-${{ github.event.pull_request.number \|\| github.ref }}` ・`cancel-in-progress: true`）を足す。**`main` への push で走る run と、リリースのワークフローには `cancel-in-progress` を掛けない**（`main` の run を途中で止めない ・リリースを途中で止めない）。PR の後の追加の push（コンフリクト解消のコミットを含む）で、古い run が取り消されることを確かめる手順を報告に書く |
| 2 | **小さな job をまとめる**＝請求は job ごとに 1 分単位の切り上げ。判定（`changes`）の job のような数十秒の job を、他の job の最初の step へ入れる案と、そのまま残す案を比べ、**必須 check の 4 つの job の表示名と、docs だけの PR で重い job が skipped（＝成功扱い）になる今の振る舞いを保てる案**を選ぶ。保てないなら直さずに報告する |
| 3 | **Nightly の空回りを止める**＝Nightly が何を回しているかを §1 の表に書いたうえで、**前回の Nightly から `main` に新しいコミットが無い夜は重い job を走らせない**（最初の軽い判定で止める）。手動の起動（`workflow_dispatch`）は残す。頻度を毎晩から変える案（隔日 ・週 2 回）も材料として報告に書く（**変えるかは開発者**） |
| 4 | **成果物 ・キャッシュの保存**＝`upload-artifact` の `retention-days` を、使われ方に合う短い日数にする（E2E の失敗時の報告 ・スクリーンショット等。リリースの成果物は対象外）。Actions storage の今の使用量は開発者に Usage で見てもらう |
| 5 | **Codespaces**（材料だけ）＝Codespaces compute ・storage が出ている理由（`M53-02` の手動確認 (d) 等）と、使っていない codespace を消す ・アイドルの停止時間を短くする手順を報告に書く。**設定は開発者が行う** |
| 6 | **見込み**＝直す前後で、1 本の PR（コードの変更 ／ docs だけ）・追加の push 1 回 ・Nightly 1 回が使う分の見込みを表にする（job の数 × 切り上げ）|

## 完了条件

- §1 の表（直す前）と、#1〜#6 の結果がある（やらなかったものは理由）。
- 変えたワークフローが `python3 -c 'import yaml,sys;yaml.safe_load(open(sys.argv[1]))' <file>` で読める。必須 check の 4 つの job の表示名が変わっていないことを、直す前後の `name:` の一覧で示す。
- `check-artifact-integrity.sh` を最初に、`scripts/check-*.sh` の全数が緑。
- **この PR 自身の run で、#1 ・#2 の振る舞いを確かめる**（追加の push で古い run が取り消される ・docs だけの変更で重い job が skipped）。枠が無く run が走らないときは、その旨と確かめる手順を書く。
- `git diff --stat` を報告に貼る。コミットして push する（最初にすることの 1 のとおり）。

## やらないこと

- 検査を弱めること ／ 必須 check の job の表示名の変更 ／ Nightly の頻度を自分で決めること ／ GitHub の設定（予算 ・Ruleset ・Codespaces）の変更 ／ ボード ・followup ・`docs/design/` の編集 ／ 番号の自採番。

---- ここまで ----

---

*以上、投入プロンプト 1.0.0。*
