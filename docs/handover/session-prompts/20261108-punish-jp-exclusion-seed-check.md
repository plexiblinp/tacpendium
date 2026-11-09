# 投入プロンプト: 確定反撃の除外の順の確かめ（seed に damage が NULL の `drive_reversal` があるか）

| 項目 | 内容 |
|------|------|
| 文書種別 | セッション投入プロンプト（`docs/handover/session-prompts/` の型） |
| バージョン | 1.0.0（2026-11-08・`D-1294`） |
| 宛先 | **武装しない** Claude Code セッション（`main` から起こす。Claude Code on the web でよい） |
| 題 | followup `punishfinder-jp-exclusion-after-null-damage` の実害の有無を、seed のデータで確かめる |
| 目的 | **ジャストパリィのタブで外すはずの `drive_reversal` が、damage が NULL のとき手動確認レーンに `unknown_damage` として出る形が、今の seed で起きるかを数える。** 起きなければ followup を閉じる材料、起きれば直すサブの材料にする |
| 性質 | **read-only**（ソース ・テスト ・seed ・設計書を変えない。書くのは報告 1 本と `progress-log.md` の索引行だけ） |
| 追跡 | followup `punishfinder-jp-exclusion-after-null-damage`（`M52-12` 設計伝達レポート §4-1） |
| 実施時期 | すぐ（走行中の作業と並列可） |
| 使い方 | 下の `---- ここから ----` から `---- ここまで ----` までを、新しいセッションへそのまま貼る |

---

## 投入プロンプト

---- ここから ----

あなたは Tacpendium（SF6 コンボ管理アプリ）の調査の担当です。read-only の確かめを 1 つ行います。本リポジトリの規約（`AGENTS.md`）に従ってください。

## 最初にすること

1. `git branch --show-current` を単独で打つ（製造 CLI の入口と同じ。`main` ／ 空なら `git switch -c claude/punish-jp-exclusion-seed-check` を単独で打ち、打ったことを報告に書く）。
2. 設計卓のブランチが main に入っていることを確かめる＝`grep -n 'D-1294' docs/process/parallel-board.md` が 1 行以上。
3. `bash scripts/check-artifact-integrity.sh` を回す。

## 立ち位置

- **read-only。** ソース ・テスト ・スクリプト ・`character_data/` ・`migrations/` ・`docs/design/` ・`followup-backlog.md` ・`parallel-board.md` を変えない。番号を振らない。
- 出力は**報告 1 本**＝`docs/progress/20261108-punish-jp-exclusion-seed-check-report.md`。`docs/progress/progress-log.md` に索引の行を 1 行足す。報告を `bash scripts/check-md-emphasis.sh <報告>` へ渡す。

## 事実（`M52-12` 設計伝達レポート §4-1 の写し）

- `internal/service/punishfinder/scan.go` の `classifyOpponentMove` で、ジャストパリィのタブで外すコード（`constants.go` の `justParryExcludedCodes`＝`drive_reversal` ほか）の判定は、b（damage が NULL）・c（飛び道具）の判定より後にある。
- ⇒ damage が NULL の `drive_reversal` は、ジャストパリィのタブでも手動確認レーンに `unknown_damage` として出る。`justParryExcludedCodes` の注記（`M31-04`）は「手動確認レーンにも出さない」と書いており、意図と食い違う可能性がある。
- golden の `TestScanGolden` は、合成の相手技（111）でこの振る舞いを凍結している。

## やること

1. **seed の全キャラで、`justParryExcludedCodes` に入るコードの技のうち、damage が NULL のものを数える**（キャラ ・技のコード ・名前 ・damage の値）。見る先＝`character_data/*.csv` と、それから作られた seed（`migrations/` の該当の SQL）。**2 つが食い違えば、両方を書く。**
2. `justParryExcludedCodes` の今の中身（コードの一覧）と、その注記の全文を写す。
3. **0 件なら**＝「今の seed では起きない」と書く。**1 件以上なら**＝そのキャラでジャストパリィのタブを開いたときに手動確認レーンへ出る、と書く（実際に画面で確かめられるなら、その手順と結果も）。
4. 新しいキャラの追従（`M43` のデータの追従）で damage が NULL の `drive_reversal` が入りうるか（今の CSV の書き方で damage を空欄にする行があるか）を事実として書く。

## 完了条件

- 報告に 1〜4 があり、数えたコマンドの出力を逐語で貼っている。
- `git diff --stat` が報告と `progress-log.md` だけ。
- コミットして push する（`git push origin <ブランチ名>` の単一形）。

## やらないこと

- 振る舞いの変更 ・テストの追加 ・seed の変更。
- 「直すべきか」の判断（設計卓が報告を読んで決める）。

---- ここまで ----

---

*以上、投入プロンプト 1.0.0。*
