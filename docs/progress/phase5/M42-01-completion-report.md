# M42-01 完了報告：安全網の方式を決める材料

| 項目 | 内容 |
|---|---|
| 指示書 | `docs/instructions/M42-01-safety-net-decision-material.md` v1.0.0 |
| 型 | 決定材料サブ（実装差分 0・CHANGE 起票なし） |
| 実行 | `/ipf M42-01`（`implement_plan_full`：Phase A → B → C → D-0 → D） |
| baseline | `7dead848bd4e0c1403801f743cdf383cf2355a30` |
| 実施日 | 2026-09-23 |
| 決定材料の本体 | `docs/progress/M42-01-report.md` |

## 1. 要約

- 安全網の 4 論点（マイグレ前の自動バックアップ ／ ロールバック ／ 設定画面の 2 ボタン ／ `v0.1.0` の DB からの前進を守る検査）について、選択肢の表・触る面・利用者から見た振る舞い・失敗時・計測値を並べ、開発者が決める問いを 8 つ立てた（報告 §5）。
- 主な事実：
  - バックアップ 3 手段（VACUUM INTO ／ チェックポイント＋複製 ／ modernc のオンラインバックアップ API）を 4 段階（利用者コンボ 0 ／ 100 ／ 1,000 ／ 10,000 件）× 5 回で実測した。c10000（12.3 MB）で VACUUM INTO の中央値は 81.3 ms（Linux）。全 60 回の複製で `integrity_check` は ok。
  - 「未適用のマイグレがあるか」「DB が実行ファイルより新しいか」は、新規依存なしに `m.Up()` の前に判別できる（実測）。
  - 古い exe へ戻したときのエラーを、HEAD の実バイナリで逐語で再現した（`fatal: migration: migration: up: no migration found for version 10: …`）。
  - down マイグレは、利用者が作った users・tags・presets を消す（新系列で実測）。
- 食い違い：指示書 §3.3-2 の `git log --oneline 3b6ecb8a..HEAD -- migrations/` は本リポで成立しない（`3b6ecb8a` は公開リポ側の commit）。代わりの事実と、開発者が sha256 で照合する手順を報告 §0.2-2 に書いた。

## 2. DoD の充足

| DoD | 状態 | 根拠 |
|---|---|---|
| 7.1-1 論点 1〜4 すべてに選択肢の表があり、各選択肢に触る面・振る舞い・失敗時 | 満たす | 報告 §1.2〜§1.6 ／ §2.3 ／ §3.1 ／ §4.1・§4.4 |
| 7.1-2 論点 1 の計測値が 3 段階以上（中央値 3 回以上・サイズ・環境）、Windows は `確認不能`＋手順 | 満たす | 報告 §1.1（4 段階 × 3 手段 × 5 回、環境は §0.3、Windows 手順は §1.1 末尾） |
| 7.1-3 4.2-1 が再現され、メッセージが逐語 | 満たす | 報告 §2.1（`Run()` 同経路と実バイナリの 2 通り） |
| 7.1-4 §5 が番号付き | 満たす | 報告 §5（問 1〜8） |
| 7.1-5 §3.3 の 6 項目すべてに実査結果 | 満たす | 報告 §0.2（§3.3-2 は「コマンド成立せず」＋代替の事実＋照合手順） |
| 7.2 計測のコマンドと出力を逐語で貼る | 満たす | 報告 §1.1・§2.1・§2.2・§0.2-3、再現材料は §A |
| 7.3 read-only・実 DB 非接触 | 満たす | 本書 §6 の `git status --short`。計測はすべて scratchpad の使い捨て DB。実バイナリは `HOME` ／ `XDG_DATA_HOME` ／ `TACPENDIUM_DB_PATH` を scratchpad へ向けて起動 |
| 7.4 progress-log 索引行 ／ md-emphasis 検査 ／ CHANGE 要否 ／ 併せて更新 | 本書 §5・§7 | — |

## 3. 変更したファイル

`git diff --stat 7dead84`（未追跡を含めるため `git status --short` と併せて見る）：新規ファイルのみ。既存ファイルの削除行は 0。

| ファイル | 種別 |
|---|---|
| `docs/progress/M42-01-report.md` | 新規（決定材料の本体） |
| `docs/progress/M42-01-completion-report.md` | 新規（本書） |
| `docs/progress/m42-01-review.md` | 新規（Phase B のレビュー報告書。`implement_plan_full` の手順上必ず生まれる。指示書 §2.1 の 3 ファイルの外であることを明記しておく） |
| `docs/progress/progress-log.md` | 追記（Phase D の索引行） |

計測に使ったプログラム・DB・実バイナリは scratchpad（リポジトリ外）に置き、コミットしていない（全ソースは報告 §A）。

## 4. 設計判断とその理由

- 計測プログラムは本リポの `internal/` を import できない（Go の `internal` 規則）。⇒ `Run()` の手順をそのまま写した独立 module を使い、実バイナリでの再現を別に取って、両者のエラー文面が一致することを確かめた（報告 §2.1）。
- 依存の版は本リポの `go.mod` と揃えた（`modernc.org/libc` は `go mod tidy` が v1.75.6 を選んだため v1.75.7 へ上げてから計測をやり直した）。
- 母数の段階（0 ／ 100 ／ 1,000 ／ 10,000 件）は推測で置いた（報告 §0.3）。

## 5. レビュー結果

- レビュー報告書：`docs/progress/m42-01-review.md`（Phase B・fresh subagent・fork 不使用）。
- 指摘 8 件＝高 1 ／ 中 2 ／ 低 5。**8 件すべて採用・不採用 0 件**（「高」の不採用 0 件）。再レビューの往復 0 回。
- 採否と理由は同報告書末尾「取り込み結果（自動トリアージ）」。要点：
  - 高-1：Yes/No ダイアログ `desktop.Confirm` が HEAD に既に在った。報告 §1.5 (c) と §5 問 4 を直した（決定材料の事実誤り）。
  - 中-1：公開候補 `51915cf9`（runbook A-1・`D-925`）から HEAD まで `migrations/` の変化 0 を実測で足した（報告 §0.2-2）。
  - 中-2：Windows 計測手順で依存の版が揃わない点を直した（報告 §1.1・§A）。
  - 低 5 件：在処 2 件・走査の場所と語・逐語の差し替え・`dist-readme` と `DES-002` §6.3 の食い違いの追記・欠けたコマンド行。

## 6. 変更統計と `git status --short`

`git diff --stat 7dead84`（Phase D の索引行を追記し、本節を書く直前の作業ツリー）：

```
 docs/progress/M42-01-completion-report.md |  89 +++
 docs/progress/M42-01-report.md            | 914 ++++++++++++++++++++++++++++++
 docs/progress/m42-01-review.md            | 144 +++++
 docs/progress/progress-log.md             |   6 +
 4 files changed, 1153 insertions(+)
```

⇒ deletions は 0。新規 3 ファイルは `+` だけで、既存の `progress-log.md` は追記 6 行だけ（E-225 の観点で読んだ）。本節を足した分だけ完了報告の行数は上の値より増える。

`git status --short`（同時点。最終コミットの直前）：

```
M  docs/progress/M42-01-completion-report.md
M  docs/progress/progress-log.md
```

⇒ 本手番で変えたファイルは、指示書 §2.1 の 3 ファイル（`M42-01-report.md` ／ `M42-01-completion-report.md` ／ `progress-log.md`）と、`implement_plan_full` Phase B が生むレビュー報告 `m42-01-review.md` の計 4 つだけ。ソース・マイグレ・seed・テスト・`docs/design/`・`docs/handover/`（`followup-backlog.md` を含む）・`scripts/`・`.claude/`・`.github/` は変えていない。

## 7. ■ 併せて更新が要るもの

- CHANGE 番号：消費なし（本サブでは起票しない。要る見込みは報告 §6）。
- マイグレ連番：消費なし。
- 版を上げた文書：なし。
- `progress-log.md` の索引行：Phase D で追記する（実施の状態は本書 §8 に Phase D の後で書く）。
- 並列サブとの競合：`progress-log.md` の末尾への追記は、並列に走りうる `M44-01` ／ `M46-RESEARCH-01` の追記とマージで競合しうる。両方を残して解く（`E-245`）。

## 8. Phase D の記録と検査の結果

- `progress-log.md` の末尾へ索引行「M42-01: 安全網の方式を決める材料…（2026-09-23）」を追記済み。
- 検査（本書を書き終えた後に再実行した結果。出力は全量をファイルへ落として末尾を読んだ）：

| 検査 | EXIT | 結果行 |
|---|---|---|
| `bash scripts/check-artifact-integrity.sh` | 0 | 結果: 違反なし |
| `bash scripts/check-progress-log-index.sh` | 0 | OK 検査した 130 件すべてが progress-log に現れる(ALLOW 除外 17 件) ／ 結果: 違反なし |
| `bash scripts/check-doc-inventory.sh` | 0 | 結果: 型に無いファイルなし |
| `bash scripts/check-stop-discipline.sh` | 0 | 結果: 違反なし |
| `bash scripts/check-md-emphasis.sh docs/progress/M42-01-report.md docs/progress/M42-01-completion-report.md docs/progress/m42-01-review.md` | 0 | 検出: 0 行 |

- 停止規律：未解消のまま停止した項目は無い（§J 行の原稿は不要）。followup の状態更新・起票候補は報告 §8 の原稿として置いた。
