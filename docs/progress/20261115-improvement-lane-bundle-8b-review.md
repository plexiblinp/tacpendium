# 改善レーン 束 8b レビュー報告書

> 独立レビュー（fresh の general-purpose サブエージェント。メインの文脈を持たない。`tacpendium-reviewer` は本束で足した定義で、本セッションでは読み込まれていなかった）。報告書はサブエージェントが最後のメッセージで返した全文を、親が保存した（Phase B の新しい手順どおり）。起動の前後の作業ツリーの指紋＝`e3b0c442…b855`（前後とも clean で同じ）。対象＝`3decd02..e5f7209`。

## 総評

対象は `3decd02..e5f7209` の 4 コミット。禁止の面（board ・followup ・`docs/design/` ・`migrations/` ・`go.mod` ・`web/package.json`）は 0 行、prod はコメント 2 行だけ。ガード 5 本の `--self-test` の件数は起点と HEAD で同じ（起点の版は `git show 3decd02:… | bash -s -- --self-test`）。自己検査が `tmp/hook-fires.log` に書かないことも、ファイルの大きさが変わらないことで確かめた。#9 ・#11 ・#12 は狙いどおり（golden は単独 3 回 ・全数 `--maxWorkers=8` 1 回で 76/76）。
一方、新しい `stop-checks.sh` の打ち切りの回数は「連続」になっておらず、ターンをまたいで足し上がるため、settings を当てる前に直す必要がある（高-1）。ほかに中 8 件。

## 設計準拠性レビュー結果

| 項目 | 評価 | 根拠 |
|---|---|---|
| 1. `stop-checks.sh`（T1） | △ | 打ち切りが連続でない（高-1）。読み取り専用の担当を閉じ込める（中-5）。EXIT=2 ・武装中 ・clean/同じ HEAD/前回緑 ・merge-base の扱いは正しい。自己検査は合格 |
| 2. `fire-log.sh` と 5 本（T3） | ○ | 許す形 ・止める形は不変。自己検査は記録しない。merge-state-check の終了コードは同じ。ただし UTF-8 の破損（中-1）と source 失敗時の fail-closed（中-2） |
| 3. `tacpendium-reviewer` ・Phase B | ○ | frontmatter は妥当。指紋 → 保存の順は正しい。ただし指紋が HEAD ・ステージ済み ・未追跡の中身を見ない（中-4） |
| 4. #7 ・#8 | ○ | #7 は 4 本で揃い、ステップ3-2 は残る。`incorporate_plan` を外した理由は妥当。#8 は §9 の Plan Mode 必須の性質が残っていない（中-3） |
| 5. #9 自己検査 | ◎ | 太字の D ・v 付きの版 ・索引の強調の型の陽性 ・陰性が揃い、旧の正規表現と噛み合う |
| 6. #10 Makefile | ○ | 判定は正しい。止めるのが `ensure-web-deps` の後（低-5） |
| 7. #11 ・BASELINE | ◎ | `check-code-doc-refs.sh` ・`--self-test` とも EXIT=0。`CHANGE-008` はコードに 0 件 |
| 8. #12 時計 | ○ | 期待を変えずに緑。`unstubAllGlobals` で戻る。tsc EXIT=0（低-6） |
| 9. 完了報告 #1 の表 | ○ | 「18 本のうち 13 本」は 12 本、artifact-integrity の「検査 8」は実測 9（低-1） |
| 10. 撤回 ・失効の記述 | ○ | `stop-checks.sh:14` の「連続」が実装と食い違う（高-1 に含む） |
| 11. diff の範囲 | ◎ | 禁止の面 0 行、prod はコメント 2 行 |

## 設計準拠性以外の指摘事項

- 打ち切りの回数は緑のときしか 0 に戻らず、`stop_hook_active` ・HEAD ・session を見ない。別々のターンで赤の停止が 3 回あると、以後は緑まで差し戻さない（`tmp/` が残るので次のセッションにも持ち越す）。自己検査は false→true→true→true の 1 列しか試していない。
- `tr '\n\t\r' '⏎  '` はバイト単位で置換し（`\n` が 0xE2 の 1 バイトになる）、GNU `cut -c` もバイト単位で日本語を途中で切る。実際の `tmp/hook-fires.log` は `iconv` が 672 バイト目で失敗し、`LC_ALL=C.UTF-8 grep` が「binary file matches」を出す。
- `set -euo pipefail` のガードで `fire-log.sh` に構文エラーがあると `.` が 2 を返してフックが exit 2 で終わり、全 Bash ・全停止が止まる（`merge-state-check` は Stop で毎回 exit 2）。
- HEAD がコミット済みで赤のとき、読み取り専用のセッション（レビュー ・調査 ・設計卓）は直せないのに差し戻される。
- Phase B の指紋は HEAD の移動（レビューが編集して commit）・ステージ済みの中身 ・未追跡の中身を見ない。
- #8 の例外は `AGENTS.md` §9 の「変更の性質で Plan Mode 必須」を挙げていない。「撤退条件」はコマンド本文に定義が無い（実体は指示書）。
- §2.1 のフックの行は、記録を組み込んでいないフック（post-edit-check ・stop-test ・session-start ・notify-bell）を常に 0 件として候補に挙げてしまう。

## 推奨修正（優先度別）

- 高:
  - **高-1** `stop-checks.sh`: 打ち切りの回数を「1 つの停止の連鎖の中で連続」に（`active=false` なら加算の前に 0）。自己検査に「false で 3 回赤 → 4 回目の false も差し戻す」を足し、旧で赤を確かめる。完了報告の「開発者がやること」に添える。
- 中:
  - **中-1** `fire-log.sh` ・`stop-checks.sh`: 改行の置換を bash の置換に、切り詰めを文字単位に。自己検査に UTF-8 の検算。注記を実装に合わせる。
  - **中-2** 5 本のガード: `. "$f" 2>/dev/null || true; declare -F hook_fire_log >/dev/null || hook_fire_log() { :; }` の形に。構文エラーの対照を 1 件。
  - **中-3** `implement_plan_full.md:182` ・`implement_plan.md:155`: §9 の性質に当たる変更は「不要」でも承認を待つ。撤退条件の出どころ（指示書）を書く。
  - **中-4** Phase B の指紋を `{ git rev-parse HEAD; git status --porcelain; git diff HEAD; 未追跡の sha256; } | sha256sum` に。general-purpose のときの「報告書 1 本だけ許す」の判定方法を書く。
  - **中-5** `stop-checks.sh`: このセッションが作っていない赤（clean で HEAD が前回と同じ等）は差し戻さない形に。
  - **中-6** `progress-log.md` の索引の行（`check-progress-log-index.sh` EXIT=1）。
  - **中-7** 閉じてよい followup に `code-comment-change-008-dangling`（同じ事象）を足す。
  - **中-8** §2.1 のフックの行を「記録を組み込んだ止めるフック」に限る。
- 低:
  - **低-1** 完了報告: 13 本→12 本、「検査 8」→ 9。
  - **低-2** settings の差分を実物の書式で書き直す。
  - **低-3** `stop-checks.sh`: 全体の予算が無い。最初に「実行中」を書く、または予算を超えたら残りを未実行に。
  - **低-4** 自己検査に WEB ・MIG の選択 ・`|` のエスケープ ・打ち切り時の JSON の対照。
  - **低-5** Makefile の `|` の判定を `ensure-web-deps` より前へ（`$(error)`）。
  - **低-6** golden の時計: 別の 300ms の timer を巻き込む危険をコメントに。
  - **低-7** `implement_plan_full.md` の「唯一の入口ゲート」と手順 5 を例外の読み方に合わせる。
  - **低-8** 既存の指示書 3 本は「**不要**（read-only・judgement-free）」の形で 1 語に当たらない（安全側）。playbook への原稿に添える。
  - **低-9** `implement_plan_full_wt.md:11` の「サブエージェントの成果物（review.md）」の言い回し。
  - **低-10** archive-resolved の自己検査: 太字でない `| v2.x.x |` の対照が無い。`n_bd` の OK の見出しが「陰性対照」。

## 良かった点

- フックの判定関数（`decide`）に手を入れず、記録を止める直前の 1 行に限った。自己検査の前後の件数が全本で一致。
- `stop-checks.sh` の EXIT=2 の区別 ・武装中の除外 ・偽の検査をリポジトリの外に置く自己検査。
- #12 は原因を特定し、全シナリオを走査してから期待値を 1 バイトも変えずに決定的にした。
- #1 は「赤にならない＝要らない」と読まず、最終防壁 ・情報提供を区別して候補 0 本と結論し、§2.1 の除外にも書いた。
- #7 で `incorporate_plan` を外した理由が明確。

## 制約事項

- コード上で判定できる範囲だけ。Stop フックを settings に登録した実機の動きは確かめていない。#9 の旧の正規表現での赤は再現していない（差分と対照の噛み合いを読んだ）。
- 自分で回したもの: ガード 5 本 ＋ `stop-checks.sh` の `--self-test`（全部 EXIT=0）／ 起点の版のガード 5 本の `--self-test`（件数同じ）／ `archive-resolved.sh --self-test` EXIT=0 ／ `check-code-doc-refs.sh` ・`--self-test` EXIT=0 ／ `check-*.sh` 27 本＝23 本 EXIT=0 ・`check-progress-log-index` EXIT=1（中-6）・release 系 3 本 EXIT=2 ／ `pnpm run lint` EXIT=0 ／ golden 単独 3 回＝76 passed ／ `vitest run --maxWorkers=8`＝4730 passed ・1 failed（`ComboListPage.pagination`）／ `iconv` EXIT=1 ／ 最後の `git status --short` は空。

## 取り込み結果（自動トリアージ）

**全 19 件を採用**（「高」の不採用 0 件 ⇒ エスカレーションなし）。取り込みは `632e24c` ＋ progress-log の索引の行。

| ID | 採否 | 直し方 ・理由 |
|---|---|---|
| 高-1 | 採用 | `stop_hook_active=false` なら回数を 0 から数える。自己検査に「新しいターンの赤 4 回 → 4 回とも差し戻す」を足し、旧の版では **4 回目が 0（差し戻さない）になる**ことを確かめた（完了報告 §E.3） |
| 中-1 | 採用 | `fire-log.sh` ・`stop-checks.sh` の切り詰めを `LC_ALL=C.UTF-8` の bash の部分文字列へ、改行は bash の置換へ。`fire-log.sh --self-test` に UTF-8（`iconv`）・文字単位 120 字の対照 |
| 中-2 | 採用 | 6 本とも `. fire-log.sh 2>/dev/null \|\| true` ＋ `declare -F … \|\| hook_fire_log() { :; }`。`fire-log.sh --self-test` に「壊れた source でも `set -euo pipefail` の下で exit 0 で続く」の対照 |
| 中-3 | 採用 | 「不要」でも残るものに §9 の性質（スキーマ ・API 契約 ・データ移行 ・全体のリファクタリング）と「指示書が定める撤退条件（§9.3 等）」を明記（2 本） |
| 中-4 | 採用 | 指紋を `{ git rev-parse HEAD; git status --porcelain; git diff HEAD; 未追跡の sha256; } \| sha256sum` に。general-purpose のときは `tmp/review-before.status` との差が報告書 1 行の追加だけかを見る、と書いた |
| 中-5 | 採用 | 「手元の仕事」（dirty ／ 上流より先のコミット。上流が無ければ origin/main より先）が無い赤は差し戻さず systemMessage だけ。自己検査に陰性 ・陽性の対照 |
| 中-6 | 採用 | progress-log に索引の行を足した（`check-progress-log-index.sh` EXIT=0） |
| 中-7 | 採用 | 完了報告 §H の閉じてよい followup に `code-comment-change-008-dangling` を足した |
| 中-8 | 採用 | cadence §2.1 のフックの行を「発火の記録を組み込んだ止めるフック 6 本」に限り、組み込んでいないフックを除くと明記 |
| 低-1 | 採用 | 13 本 → 12 本（内訳を明記）、「検査 8」→ 9 |
| 低-2 | 採用 | settings の差分を実物の書式（1 要素 1 行 ・6 字下げ）で書き直した |
| 低-3 | 採用 | 全体の予算 `STOP_CHECKS_BUDGET`（150 秒）・最初に「実行中または中断」の行を書く ・時間切れ（124）は未実行 |
| 低-4 | 採用 | 自己検査に WEB ・MIG の選び方 ・`\|` のエスケープ ・打ち切りの JSON ・予算の対照（merge-base は WEB ・MIG の選び方の対照で間接に通る） |
| 低-5 | 採用 | `$(MAKECMDGOALS)` に `e2e-only` があり `P` に `\|` があれば、読み込みの段の `$(error)` で止める（前提より前）。ほかのターゲットには効かない（`make -n test-go P="a\|b"` は EXIT=0） |
| 低-6 | 採用 | golden の時計に「300ms の timer を足すときはここを見る」の注記（数を出す仕組みは足さなかった＝待つ場面で走らせない timer は golden の差として現れるため） |
| 低-7 | 採用 | 「唯一の入口ゲート…ゲートを外せるのは下の『不要』の例外だけ」・手順 5「承認後（『不要』のときは計画の提示後）」 |
| 低-8 | 採用 | playbook への原稿（完了報告 §H）に「括弧の注記を付けない」を足した |
| 低-9 | 採用 | `implement_plan_full_wt.md` の言い回しを「レビュー報告書（tacpendium-reviewer のときは親が保存 ・general-purpose のときはサブエージェントが書く）」へ |
| 低-10 | 採用 | 太字でない `\| v2.12.0 \|` の行を足し（件数 3→4）、`n_bd` の見出しを「陽性対照(太字)」へ |
