# 設計伝達レポート（例外レポート） — `M43-04`（指示書の置き場の仕分け）

| 項目 | 内容 |
|---|---|
| 対象 | 親チャット（設計卓） |
| 発信 | 製造担当 Claude Code（2026-09-27。`/ipf M43-04` と同じセッションの中で作成） |
| 指示書 | `docs/instructions/M43-04-instructions-archive-phase3-phase4.md` v1.0.0 |
| 実装コミット | ブランチ `claude/confident-curie-8hyhl5` ／ 着手基点 `175cfa0`。本レポートの前までのコミットは 5 本（`c7fee9b` 移動 ／ `d4898f2` 現役 3 行 ／ `5e4fa16` コマンド X ・Y ／ `47be11f` 完了報告 ／ `f8a4f5a` レビュー）。本レポートと同じ手番で `claude/` ブランチへ push する |
| 関連 | 完了報告 `docs/progress/M43-04-completion-report.md` ／ レビュー `docs/progress/m43-04-review.md` |
| レビュー集計 | 高 0 / 中 2 / 低 4 ＝ 全 6 件 ・採用 5 / 不採用 1（中-2）・「高」の不採用 0 件 ・再レビューの往復 0 回（上限 2） |
| CHANGE / マイグレ / 依存 | CHANGE 0 本 ／ マイグレ 0 本 ／ 新規依存 0 件 ／ `internal/` ・`web/` ・`docs/design/` ・`followup-backlog.md` ・`docs-map.md` ・`scripts/` の差分 0 |
| Plan の承認 | 2026-09-27。§9.4-1 は「この一覧で移す (Recommended)」。コマンドの記述は、場所と修正案を求められて提示した後に「X と Y を直す (Recommended)」（§3-1） |

本書は ①独自確定仕様 ②契約違反の独自判断 ③製造判断 ④残課題 に絞る。指示書どおりに実施した部分は割愛する。

- §2 は 0 件。
- 最重要は §4-1（ベースライン固定型の検査に余白ができた）と §4-2（設計卓が直す 3 行）。

---

## §1 製造が独自に確定した実装仕様（DES 反映が要るもの）

### §1-1 置き場の形（as-built）

- `docs/instructions/phase3/`（M13〜M24 ・`IMPROVE-01` ・`phase3-overview.md`）＋ `phase3/reviews/`。
- `docs/instructions/phase4/`（M25〜M40 ・`phase4-overview.md`）＋ `phase4/reviews/`。
- 直下は `M41` 以降 40 本 ＋ `phase5-overview.md`。`reviews/` 直下は `M41` 以降 31 本。
- 移したのは 292 本で、すべて `R100`。
- ⇒ `docs-map.md` の再生成で §2 に `phase4/` が現れる（`generate-docs-map.sh` は `phase*` を動的に拾う）。DES の変更は要らない。

### §1-2 製造コマンドのアーカイブ案内の書き方（開発者の決定）

- `implement_plan` ・`implement_plan_full` ・`review_plan` ・`research_plan` の「探索から除くサブディレクトリ」と「過去指示書はフルパスで」の案内は、`phase1/`〜`phase3/` を名指ししない書き方にした。
- 新しい書き方は `phase{N}/`（`phase1/` 〜。フェーズ移行のたびに増える）で、例として「`phase3/`＝M13〜M24、`phase4/`＝M25〜M40」を添えた。
- ⇒ 次のアーカイブでは、この案内は直さなくてよい。解決例の表（`M14-03` ・`M19-RESEARCH-04`）には「直下に在った時点の実測」という注記を付けた。

## §2 契約・設計に反する独自判断

なし。

## §3 製造の判断

### 3-1 開発者へ確認して確定した点

| 問い | 開発者の回答（逐語） | 扱い |
|---|---|---|
| §9.4-1 移動一覧（91 ・69 ・77 ・55。規則外 0 件） | 「この一覧で移す (Recommended)」 | §1-1 |
| コマンドの例示の扱い（1 回目） | 「どういう記載が問題になりますか？phase1やphase2とかはどうなっていますか？（それは例示に使われていない？）　定期的に古い資料はアーカイブ化するので、それが問題を起こす記載が残っているなら、修正が必要だとは思っていますが、まずは具体的な場所の提示と修正案をください。」 | 場所を X ・Y ・Z に分けて提示した |
| 同（2 回目） | 「X と Y を直す (Recommended)」 | §1-2。Z（使い方の例示 ・`M1-03` の導出例）は残した |

### 3-2 推測で進めた点

- ルート直下の `DEVELOPMENT.md` ・`README*` ・`REUSE.toml` も現役の文書とみなして走査した（指示書 §3.3-3 の一覧に無い）。移したパスは 0 件。
- `IMPROVE-01` の 2 本は、指示書 §3.3-1 の作成日規則（2026-08-18）でフェーズ3 とした（開発者も一覧で承認した）。

## §4 設計担当が未把握の残課題・申し送り

`followup-backlog.md` は 1 文字も編集していない（`D-838`）。

### §4-1 ★ベースライン固定型の検査に余白ができた（レビュー中-1）

- **起きること**: 移動で走査対象から外れた分だけ現在値が下がった。**余白の分だけ、フェーズ5 の指示書に新しい違反が入っても赤にならない。**

| 検査 | 着手時 | 完了時 |
|---|---|---|
| `scripts/check-instruction-format.sh` の禁則表現（`BASELINE_FORBIDDEN`） | 78 / 78 | 0 / 78 |
| 同 チェックリストの版ずれ（`BASELINE_CHECKLIST_MISMATCH`） | 14 / 14 | 0 / 14 |
| `scripts/check-md-emphasis.sh`（`BASELINE_BROKEN`） | 149 / 149 | 110 / 149 |

- 各検査は「ベースラインを現在値へ更新してよい」と出力している。
- `scripts/` は本サブで変えない（指示書 §1.3 ・§2.2）ため、更新していない。
- **割付の候補**: 受理と同じ手番の設計卓（数値を 3 つ直すだけ）。
- **followup**: 新規登録するなら `check-baselines-slack-after-instructions-archive`。

### §4-2 設計卓が直す参照（指示書 §1.3 ・§7.4）

| ファイル:行 | 古いパス → 新しいパス |
|---|---|
| `docs/design/requirements.md:378` | `docs/instructions/phase4-overview.md` → `docs/instructions/phase4/phase4-overview.md` |
| `docs/instructions/phase5-overview.md:354` | `docs/instructions/phase4-overview.md` → `docs/instructions/phase4/phase4-overview.md` |
| `docs/instructions/phase5-overview.md:355` | `docs/instructions/phase3-overview.md` → `docs/instructions/phase3/phase3-overview.md` |

- あわせて `docs-map.md` の再生成（`D-979`）と、followup `instructions-archive-phase3-phase4` を閉じること。

### §4-3 `docs/progress/` の再帰探索の記述（レビュー中-2・不採用）

- **場所**: 4 本のコマンドのステップ3-2 にある「`docs/progress/` は `phase1/` `phase2/` `phase3/` のアーカイブを含めて再帰探索する」（`implement_plan.md:96` ・`implement_plan_full.md:106` ・`review_plan.md:101` ・`research_plan.md:163`。HEAD の行番号）。
- **状況**: `docs/progress/phase4/` が既に在るため、列挙が失効している。挙動は正しい（`find` は再帰）。
- **不採用の理由**: Plan で場所つきで示し、「X ・Y ＋ progress 側も揃える」の選択肢も出したが、開発者は「X と Y を直す」を選んだ。
- **扱い**: 揃えるかは設計卓 ・開発者の判断。新規登録するなら `progress-archive-enumeration-in-commands`。

### §4-4 `scripts/` の失効したコメント（レビュー低-4）

- `scripts/check-md-emphasis.sh:161`（「M19〜M21 の稼働中の指示書は `docs/instructions/` 直下にあり」）。
- `scripts/check-instruction-format.sh:47`（「`phase1/` `phase2/` `phase3/` はアーカイブで…」。`phase4/` が無い）。
- どちらも挙動は正しく、コメントだけが古い。直すかは設計卓の判断。§4-1 と同じ手番で直せる。

## §5 参考（触れていない＝不変の証跡）

- `git diff -M --name-status 175cfa0` は `R100` 292 件 ・`M` 7 件（`AGENTS.md` ・`.claude/commands/` 5 本 ・`public-release-runbook.md`）・`A` は報告書だけ ・`D` 0 件。
- `git diff --stat 175cfa0 -- web/ internal/api/ internal/service/ internal/repository/ internal/model/ internal/infra/` は空。
- 移したファイルの中身、歴史記録（`parallel-board.md` ・progress ・handover）、`docs/design/`、`phase5-overview.md` の差分は 0。
- `.agents` ・`.codex` に同型の記述は 0 件。⇒ `sync_codex_config` は不要。

## §6 CHANGE 起票のたたき台（設計担当向けチェックリスト）

- なし（`docs/design/` を変えない。§4-2 のパスの追随は CHANGE を要しない見込み。番号を起票するときは registry で採番する）。
- マイグレは新規作成していない。

## §7 教訓（retrospective 行き）

親は本節を読まなくてよい（宛先は `retrospective-log` へのバッチ反映。実施者は設計担当）。

- ベースライン固定型の検査は、走査対象を減らす変更（アーカイブ化 ・移動）で現在値が下がり、余白ができる。**アーカイブのサブと、ベースラインの更新を同じ手番に置く**（`scripts/` を製造のスコープ外にするなら、設計卓の受理手順に入れる）。
- フェーズの置き場を列挙した文言（`phase1/` `phase2/` `phase3/`）は、アーカイブのたびに失効する。**列挙ではなく形（`phase{N}/`）で書く**（`check-md-emphasis.sh` が 2026-08-15 に除外を `/phase[0-9]+/` の形へ直したのと同型）。
