# 指示書 M43-04: 指示書の置き場の仕分け（フェーズ3 ・フェーズ4 をアーカイブへ移す）

| 項目 | 内容 |
|------|------|
| 文書ID | M43-04 |
| バージョン | 1.0.0 |
| 推奨モデル | 標準実装（文書の移動だけ。実モデルはセッション起動時に開発者が選ぶ＝`docs/process/model-upgrade-ops.md` §0） |
| Plan Mode | **推奨**（§3.3 の実査結果＝移すファイルの一覧と件数 ・参照を直す箇所を先に示す） |
| 型 | **文書だけ**（`docs/instructions/` の中の移動と、現役の文書の参照の追随）。**実装 ・設計書 ・スキーマの変更なし** |
| CHANGE | **なし**（`docs/design/` を変えない） |
| 機械レビュー | 必須。チェックリスト＝`docs/instructions/reviews/M43-04-review-checklist.md` |
| 参照してよい先行資料 | `docs/instructions/phase2/` ・`docs/instructions/phase3/`（**既に在る置き場の形**）／ `docs/handover/docs-map.md`（**★他サブの指示書・チェックリストは含めない**＝D-217） |
| 並列性 | **並列可**（走行中 ・投入待ちのサブはフェーズ5 の指示書しか触らない）。**★次の公開より前にマージする**（開発者の要求＝`D-1044`）。`M43-02` とは別のサブである |
| 依存 | なし |
| 想定所要時間 | 60〜120 分 |
| 作成者・作成日 | 設計担当 Claude（設計卓・フェーズ5 期）/ 2026-09-27 |

## 更新履歴

| 版 | 更新日 | 更新内容 |
|----|--------|----------|
| 1.0.0 | 2026-09-27 | 初版（`D-1046`）。上位＝`phase5-overview` §3 の `M43`。followup `instructions-archive-phase3-phase4` |

---

## 1. 背景と目的

### 1.1 背景

- **開発者の要求**（2026-09-27・`D-1044`）＝**次のリリースの時に、`docs/instructions/` の直下にはいま進めているフェーズ5 のものだけを残し、フェーズ3 ・フェーズ4 のものはアーカイブへ移す。**
- **前例**＝`phase1/` ・`phase2/` ・`phase3/` の置き場が既に在る。**マイルストーンの overview も、フェーズ全体の overview**（例＝`phase2/phase2-overview.md`）**も中に置き、チェックリストは中の `reviews/` に置く形である。** `phase3/` へはフェーズ3 の一部（`M13` ・`M15` ほか）が既に移っている。
- **規模**（設計卓が `git ls-tree` で数えた。HEAD・2026-09-27）＝直下の指示書のうちフェーズ3 相当 89 本 ・フェーズ4 相当 76 本（残すフェーズ5 は 40 本）。`reviews/` 直下のチェックリストはフェーズ3 相当 68 本 ・フェーズ4 相当 55 本。**★着手時に数え直す**（§3.3-1）。

### 1.2 目的（本サブですること）

| # | すること | 開発者の決定（`D-1046`） |
|---|---|---|
| 1 | **フェーズ3 のものを `docs/instructions/phase3/` へ寄せる**（指示書 ・overview ・`phase3-overview.md`。チェックリストは `phase3/reviews/`） | 暫定案で進める |
| 2 | **フェーズ4 のものを `docs/instructions/phase4/` へ移す**（新設。指示書 ・overview ・`phase4-overview.md`。チェックリストは `phase4/reviews/`） | 同上 |
| 3 | **現役の文書の参照だけを新しいパスへ直す**（§4.3） | 同上 |
| 4 | **歴史記録の参照は書き換えない**（完了報告 ・レビュー ・設計伝達レポート ・進捗ログ ・ボード ・followup ・`archive/` の文書 ・完了したサブの指示書） | 「完了報告等の古いパスは置き換えなくて良い」 |

### 1.3 このサブで作らないもの（スコープ外）

- **ファイルを消すこと**（`AGENTS.md` §10.Y。**★移すだけ**）。**移したファイルの中身の編集**（パスの追随も含めて行わない）。
- **フェーズ5 のもの**（`M41` 以降の指示書 ・チェックリスト ・`phase5-overview.md`）と **`templates/`** の移動。
- **`docs/design/` ・`docs/instructions/phase5-overview.md` の参照の追随**（設計卓が受理の手番で行う。§4.3 の一覧を報告に書く）。
- **`docs-map.md` の再生成**（設計卓が行う＝`D-979`）。
- **検査のスクリプトの規則の変更**（§3.3-4 で必要と分かったら、直さずに報告に書く）。

---

## 2. 成果物

### 2.1 作成・変更するファイル（見込み）

| 面 | 見込み |
|---|---|
| 移動 | `docs/instructions/` 直下 ・`reviews/` 直下 → `phase3/` ・`phase3/reviews/` ・`phase4/` ・`phase4/reviews/` |
| 参照の追随 | `AGENTS.md` §1 の 1 行（`phase3-overview.md` のパス）／ `docs/process/public-release-runbook.md` ／ `.claude/commands/docs_to_html.md` の例示（§3.3-3 で数え直す） |

### 2.2 変更しないもの（原則）

`docs/design/` ／ `docs/handover/`（**★`followup-backlog.md` は 1 文字も編集しない**＝`D-838`。`docs-map.md` も触らない）／ 実装 ・テスト ・`scripts/` ・`.claude/hooks/` ／ **移したファイルの中身** ／ 歴史記録（§1.2-4）。

### 2.3 例外条項

該当なし。

---

## 3. 前提条件

> 文書ID ⇄ 実パスの正は `docs/handover/docs-map.md`（自動生成）。

### 3.1 必読ドキュメント

| 文書 | 節 | なぜ |
|---|---|---|
| `AGENTS.md` | §10.Y（`docs/` へのファイル新設 ・「消す」は開発者の手番） | 移すだけにする理由 |
| `docs/process/rules-work-map.md` | §1.1 の製造の行 ／ §2 | 回す検査の段 |

### 3.2 参照不要

**★本書は自己完結している。他サブの指示書・レビューチェックリストを参照しないこと**（**D-217**）。

### 3.3 着手前の確認（Plan Mode 推奨）

1. **移すファイルの一覧と件数**を、置き場ごとに出す（`phase3/` ・`phase3/reviews/` ・`phase4/` ・`phase4/reviews/`）。**分け方の規則**：
   - **マイルストーンの番号で決める**＝`M13`〜`M24` はフェーズ3、`M25`〜`M40` はフェーズ4、`M41` 以降は残す。**★`M14`（フェーズ3〜4 を跨いだ独立レーン）は番号どおりフェーズ3 とする。**
   - **番号で決まらないもの**（例＝`IMPROVE-01`）は、ヘッダの作成日で決める（フェーズ4 の期間＝2026-09-02〜2026-09-21）。**★`IMPROVE-01` は `M22` 期の作成であり、フェーズ3 とする見込み。**
   - `phase3-overview.md` は `phase3/`、`phase4-overview.md` は `phase4/`。
   - **★どの規則にも当たらないファイル**は移さず、一覧にして Plan で示す。
2. **行き先に同じ名前のファイルが既に在るか**（`phase3/` には既に移ったものがある）。**★在ったら上書きしない。** 2 つの中身を比べて Plan で示す。
3. **移すパスを参照している箇所の全数**を、次の 2 つに分けて出す。
   - **現役の文書**（§4.3 で直す）＝`AGENTS.md` ・`CLAUDE.md` ・`web/CLAUDE.md` ・`.claude/`（commands ・rules ・hooks）・`.codex/` ・`scripts/` ・`Makefile` ・`.github/` ・`docs/process/` の直下のうち運用の手順書（例＝`public-release-runbook.md`。**★`parallel-board.md` は除く**＝設計卓の記録）・`docs/instructions/templates/` ・`docs/handover/design-instruction-playbook.md` ・`docs/handover/roles-and-routing.md`。
   - **歴史記録 ・設計卓の文書**（直さない）＝上以外。**★ただし `docs/design/` と `phase5-overview.md` は件数と行を報告に書く**（設計卓が直す）。
   - **設計卓の下見**（参考。数え直すこと）＝現役の文書で当たったのは `AGENTS.md` 1 行 ・`.claude/commands/docs_to_html.md` 1 行（例示）・`scripts/check-doc-inventory.sh` 1 行（自己検査の仮置きのファイル名＝直さない見込み）・`docs/process/public-release-runbook.md`。
4. **`docs/instructions/` の場所に依る仕組み**——検査のスクリプト（`check-doc-inventory.sh` ・`check-doc-refs.sh` ・`check-instruction-format.sh` ・`check-progress-log-index.sh` ・`generate-docs-map.sh` など）とコマンド（`implement_plan` などは「直下のみ」を探す）が、移した後も期待どおりに動くか。**★実装 ・テストのコードが移すパスを読んでいないか**（`internal/` ・`web/` ・`cmd/` を grep する。**当たったら、そのファイルは移さず報告に書く**）。
5. **着手時の検査の結果**（§5 の検査を移す前に回し、コマンド自身の出力を貼る）。

---

## 4. 詳細仕様

### 4.1 移し方

- **シェルの `mv` で移し、`git add` で記録する**（`git mv` ・`git rm` は使わない＝`AGENTS.md` §10 の許可の範囲）。**★Git が改名として認識していることを `git status` で確かめる。**
- **フォルダの形は前例に合わせる**＝`phase4/` の直下に指示書と overview、`phase4/reviews/` にチェックリスト。
- **ファイル名は変えない。中身も変えない。**

### 4.2 残すもの

- **`M41` 以降の指示書 ・チェックリスト ／ `phase5-overview.md` ／ `templates/` ／ 既存の `phase1/` ・`phase2/` ・`phase3/` の中身。**
- **§3.3-1 のどの規則にも当たらないもの**（Plan で開発者が決める）。

### 4.3 参照の追随

- **現役の文書（§3.3-3）だけを新しいパスへ直す。** 例示の記述（例＝`docs_to_html.md` の「M19 の指示書」）も、新しい置き場を指すように直す。
- **歴史記録は書き換えない**（開発者の決定）。**⇒ 中の古いパスはたどれなくなる。** ファイル名は変わらないため、`docs-map.md`（設計卓が再生成する）で引ける。

### 4.4 否定形確認

**撤回した定義は無い**（移動だけ）。**⇒ 本節の走査は行わない。** ただし **「指示書は `docs/instructions/` の直下に在る」を前提にした記述**を現役の文書で探し、見つかったら §4.3 に含めるか残す理由を報告に書く。

---

## 5. テスト要件

| 対象 | 確かめること |
|---|---|
| 移動 | 直下に残るのがフェーズ5 のものと §4.2 のものだけ ／ 移した件数が §3.3-1 の一覧と一致 ／ 中身が変わっていない（改名として記録されている） |
| 検査 | `check-artifact-integrity.sh` ・`check-doc-refs.sh` ・`check-doc-inventory.sh` ・`check-instruction-format.sh` ・`check-progress-log-index.sh` ・`check-md-emphasis.sh` が、着手時と同じか良い |
| 参照 | 現役の文書に、移したパスの古い形が残っていない |

- **全数**＝段 (iii)（`docs/process/rules-work-map.md` §2。文書だけ）。**★§3.3-4 で実装やテストが移すパスを読んでいると分かったら、段 (ii) に上げる。**
- **★テストの成否はコマンド自身の出力で判定し、出力を逐語で貼る**（`E-125`）。

---

## 6. レビュー観点（別ファイル参照）

機械レビューは `docs/instructions/reviews/M43-04-review-checklist.md` に従う。

---

## 7. 完了条件（Definition of Done）

### 7.1 機能要件

1. **`docs/instructions/` の直下と `reviews/` の直下に、フェーズ3 ・フェーズ4 のものが残っていない**（§4.2 で残すと決めたものを除く）。
2. **移したファイルの中身が変わっていない。消したファイルが無い。**
3. **現役の文書の参照が新しいパスを指している。歴史記録を書き換えていない。**

### 7.2 自己テスト結果（製造担当の責任範囲）

**段 (iii)**。**貼って実行するコマンドは表ではなくコードブロックへ**（`E-126`）。

### 7.3 品質チェック

- `AGENTS.md` §10.Y（消さない）。

### 7.4 ドキュメント

- **`docs/progress/progress-log.md` への追記**（`AGENTS.md` §8）。
- **本サブで `docs/progress/` へ新規に作った報告書を `bash scripts/check-md-emphasis.sh <path>...` へ渡す**（`D-761`）。
- **設計伝達レポート**（`/design_handover_report`）を作る。**★§4 に、設計卓が直す参照（`docs/design/` ・`phase5-overview.md` の行）の一覧を書く。**
- **`docs-map.md` は再生成しない**（設計卓が行う＝`D-979`）。

### 7.5 完了報告

`docs/progress/M43-04-completion-report.md`。

---

## 8. 参照ドキュメント

| 文書（実パス） | 節 | 用途 |
|------|-----|------|
| `AGENTS.md` | §10.Y | 移すだけにする |
| `docs/instructions/phase2/` ・`docs/instructions/phase3/` | — | 置き場の形の前例 |

---

## 9. 注意事項・判断に迷ったら

### 9.1 推測で進めてはいけない事項

- **どのフェーズへ移すか**（§3.3-1 の規則に当たらないものは Plan で示す）。
- **同じ名前のファイルが行き先に在るときの扱い**（上書きしない）。

### 9.2 推測で進めてよい事項（その旨を明示）

- **現役の文書か歴史記録かの線引きで、§3.3-3 の一覧に無い文書**（理由を添えて報告に書く）。**★「推測」と書く。**

### 9.3 不明事項発見時の対応

**原則は「進めて報告する」**（`roles-and-routing` 共通原則 1）。**★ただし §9.4 は開発者が決める**（Plan の承認で）。

### 9.4 ★Plan で開発者に示し、確かめてもらう点

1. **移すファイルの一覧と件数**（§3.3-1）と、**どの規則にも当たらないもの**の行き先。
2. **行き先で名前が被ったもの**の扱い（§3.3-2。在った場合だけ）。

---

## 10. 完了後の次ステップ

- **設計卓が受理し、`docs-map.md` を再生成し、`docs/design/` ・`phase5-overview.md` の参照を直す。** followup `instructions-archive-phase3-phase4` を閉じる。

---

## 11. 開発者への確認事項

**§9.4**（Plan の承認で決める）。

---

*以上、M43-04 製造指示書 v1.0.0。配置 `docs/instructions/M43-04-instructions-archive-phase3-phase4.md`。次の公開の前に、指示書の直下をフェーズ5 のものだけにする。*
