# 改善レーン M45 束 1 完了報告（検査のスクリプト ・`.claude/` ・`AGENTS.md` ・`remote-ops.md`）

| 項目 | 内容 |
|------|------|
| 投入プロンプト | `docs/handover/session-prompts/20261001-improvement-lane-m45-bundle-1.md` 1.1.1 |
| 着手日 | 2026-10-01 |
| 起点 | `498b158`（Merge PR #328） |
| 作業ブランチ | `claude/improvement-lane-m45-bundle-1-work` |
| コミット | `036dbc8`（F2 ・F3）／ `4fa5877`（スクリプト 1）／ `9c12558`（スクリプト 2）／ `4b8cdbf`（`AGENTS.md` ・remote-ops ・フック）／ 本報告のコミット |

## 0. ブランチ（投入プロンプト §0）

- 開始時の `git status -sb` は `## HEAD (no branch)`（detached HEAD、`498b158`）。
- `git branch claude/improvement-lane-m45-bundle-1-work` で作り、切り替えていない。名前は開発者の指定の型 `claude/<ID 小文字>-work` に投入プロンプトの ID を当てた。
- コミットのたびに別の呼び出しで `git branch -f claude/improvement-lane-m45-bundle-1-work HEAD`、push は `git push origin claude/improvement-lane-m45-bundle-1-work` の単一形だけ。
- 1 度、push をパイプと組み合わせて打ち、`pre-push-guard.sh` に止められた（単一形で打ち直した）。1 度、確認用のコマンドに git の退避系のサブコマンドを混ぜて権限で拒否された（外して打ち直した）。どちらも害は無い。

## 1. 一覧（F2 ・F3 ＋ 25 行）

### 1.1 F2 ・F3

| # | 結果 | 触ったファイル |
|---|---|---|
| F2 | 直した。4 本の古い git 規則（commit / push は開発者）を「`AGENTS.md` §7 ・§10 に従う」の 1 行へ。kit 2 本の手順中の「（commit は開発者）」計 9 か所も同節を指す形へ。`cleanup_docs` は固有の上乗せ（Stage 2 で許可されたときだけ commit）を残し、push 以下の行だけ差し替えた。ブランチの手順は書いていない（F1 保留） | `.claude/commands/next_milestone_kit.md` ・`next_phase_kit.md` ・`cleanup_docs.md` ・`memo_someday_cleanup.md` |
| F3 | 直した。`implement_plan` ・`implement_plan_full`＝「指示書が名指しした設計書の節は計画の前に必ず読む。名指しの無い設計書は読まない」／ `research_plan`＝「§3.1 が挙げた節は手順 3 の前に必ず読む」／ `update_progress_summary`＝「CHANGE 番号 ・設計書版が書かれていない行は Step 5 の資料で必ず確かめる」／ kit 2 本＝「Step 5 で副成果物が承認されていれば Step 7 も実施」 | `.claude/commands/implement_plan.md` ・`implement_plan_full.md` ・`research_plan.md` ・`update_progress_summary.md` ・`next_milestone_kit.md` ・`next_phase_kit.md` |

同期の確認（同期そのものはしていない）:

- `/sync_command_catalog`: 当たらない。コマンドの追加 ・削除 ・frontmatter の `description` の変更が無いため、`custom-commands.md` の掲載に影響しない。
- `.codex/` の同期: 当たらない。製造 Skill `tacpendium-manufacturing-workflow` は `.claude/commands/<workflow>.md` を直接読む形であり、本文の写しを持たない（`docs/human-notes/codex/README.md` §3 の表）。`post-edit-check.sh` は `.codex/hooks.json` から同じスクリプトが呼ばれるため、Codex 側にも自動で効く（下の (d) の行）。

### 1.2 (b) 検査のスクリプト 17 行

| スラッグ | 結果 | 触ったファイル ・中身 |
|---|---|---|
| `doc-version-footer-drift` | 直した（部分） | `check-instruction-format.sh` に情報提供の節 1b を足した。`docs/handover/` ・`reviews/` 直下の版を両方持つ 48 件を照合し、不一致 1 件（`session-prompts/20260907-improvement-lane-c1-c3.md` 冒頭 1.1.0 / 末尾 1.0.0）を INFO で出す。終了コードには入れない（いずれも完了後に書き換えない文書を含むため）。overview は意図的に対象外のまま（末尾は「最後に承認された版」を書く運用で、行の実例 `M14-overview` はこの型） |
| `md-emphasis-baseline-per-lane-drift` | 直した | `check-enum-sync.sh` の `BASELINE_SCATTER` の直上へ「レーンごとに測って下げない（`D-388` ・`D-335`）」の注記。`check-doc-inventory.sh` は数値のベースラインを持たない（例外表だけ）ため触っていない |
| `check-guard-cannot-see-partial-extraction` | 直した | `generate-code-facts.sh` に `need_count()` を足した。§3 ルート ・§4 Go ルート ・§10-1 マイグレーションの抽出行数を、抽出器と独立の `grep` ・`find` で取った分母と突き合わせ、下回れば生成を止める。導入時に実在の取りこぼしが見つかった（下の 1.5） |
| `check-doc-inventory-except-only-references` | 解消済み | `transport-audit-20260725.md` は例外表から外れ済み（実体は `phase3/`）。`cleanup-report-20260627.md` は例外表に残るが、`cleanup-report-20260922.md` L9 が「前回」として参照しており、例外表だけが参照する状態ではなくなった |
| `check-enum-sync-misses-size-suffix` | 直した | 接尾辞 `Size|Stance` を (3b) として抽出し、constants/ の有無（INFO）と散在（INFO）を出す。`BASELINE_SCATTER` には入れない（入れると同じツリーで 8 件増えて見える）。自己検査に対照を 1 つ足した |
| `report-class-subs-outside-index-check` | 直した | `check-progress-log-index.sh` が `M<n>-<n>[a-z]-report.md` も走査する。HEAD の該当 12 件のうち索引行が無いのは phase3 の 5 件（M16-01 ・02 ・03 ・M19-01 ・02）で、機構化以前の完了済みのため ALLOW 表へ理由つきで入れた |
| `md-emphasis-check-fenced-block-false-positive` | 直した | `check-md-emphasis.sh` がフェンス内の行を数えない |
| `md-emphasis-multiline-emphasis-false-positive` | 直した | 段落を丸ごと描画し、段落として閉じていれば `**` が奇数個の行を数えない。偶数個の行は 1 行で判定する（偶数のまま壊れる型が隣の行と組んで見逃されるのを防ぐ。自己検査に陽性対照を足した） |
| `docs-map-has-no-incomplete-tree-guard` | 直した（案 B） | `generate-docs-map.sh` の生成ヘッダに「生成ブランチ ／ `origin/main` の何コミットを含まないか」を書く。止めはしない。参照系の git だけを使う。docs-map 自体は再生成していない |
| `check-md-emphasis-is-not-portable` | 直さなかった（実測だけ） | 本環境は markdown-it-py 4.2.0 / Python 3.11.15（床の測定環境と一致）。版の固定は `AGENTS.md` §6 の提案事項のため、提案を §4 に書いた |
| `followup-backlog-detached-rows-invisible-to-checker` | 直した | `check-followup-backlog.sh` が表から切り離された `|` 行を数えて一覧に出す（フェンス内は除く）。現在の台帳は 0 行。台帳の写しの表の途中へ空行を 1 つ挿すと 5 行になった |
| `code-facts-presets-note-stale` | 直した | `generate-code-facts.sh` の直書きの注記から「`/presets` は未実装」の例を外した。code-facts の再生成はしていない |
| `work-map-marker-unchecked` | 直した | `check-completion-report-md-emphasis.sh` に節 3 を足し、製造 CLI 4 本の `<!-- WORK-MAP -->` を見る。自己検査に対照 2 つ |
| `playbook-index-body-sync-unchecked` | 直した | 新しい検査 `scripts/check-playbook-index.sh`（`M46-03` 完了報告 §6 の [2] ・[3] を基点コミットに依らない形へ）。既存の検査で足りないことは同スクリプトの冒頭に書いた。`rules-machine-checks.md` の表へ 1 行 |
| `artifact-integrity-marker-message-generic` | 直した | `#` で始まるマーカー（digest の節見出し）なら「節の見出しが欠落している」、それ以外は「生成ヘッダが欠落している」 |
| `doc-refs-check-skips-root-docs` | 直した | `collect-doc-refs.sh` の索引をルートの `*.md` 全数へ、`check-doc-refs.sh` の走査対象にルートの `*.md` を足した。新たに 1 件（`DEVELOPMENT.md` → `internal/citest_temp_test.go`）が出たが、CI 確認手順の「一時的に置いて消す」ファイルなので ALLOW 表へ理由つきで入れた |
| `check-baseline-history-comments-stale` | 直した | 経緯コメントだけ。`check-instruction-format.sh`＝78→0 ・14→0（`M43-02` ・`ab86c88`）を追記、アーカイブの件数を実測（199 件中 31 件不一致。旧記述 155 / 51）へ、ALLOW 表 9 件がすべて `phase3/` へ移って直下で当たらないことを明記。`check-md-emphasis.sh`＝149→110 と今回の判定変更と測定環境を追記。定数は動かしていない |

### 1.3 (d) `AGENTS.md` ・`remote-ops.md` ・`.claude/` 8 行

| スラッグ | 結果 | 触ったファイル ・中身 |
|---|---|---|
| `claude-md-ctx-convention-exception` | 直した | `AGENTS.md` §4 Go の 1 行に例外を足した（依存が `ctx` を取らないなら合わせてよい。godoc に逸脱と理由。`D-401`） |
| `bulk-rename-must-exclude-check-scripts` | 直した | `AGENTS.md` 冒頭の TEMPLATE NOTE の段落に 1 文（流用時の一括置換から `scripts/check-*.sh` の禁止語リストを外す） |
| `sqlite3-cli-absent-for-adhoc-db-inspection` | 直した（文書だけ） | `remote-ops.md` §5 に「`sqlite3` CLI は無い。等価手段 ・報告 ・投入プロンプトでの書き方」。本環境でも `which sqlite3` は空。ツールを入れる変更は §4 の提案だけ |
| `dev-db-absent-in-cloud-session` | 直した（案 (a)） | `remote-ops.md` §5 に dev DB が構造的に無いこと、RESEARCH 指示書テンプレート §4 の記入指針に「クラウド実行なら未実査として報告」と書き添える指示。正本は remote-ops、テンプレートはそこを指す |
| `design-desk-rotation-relax` | 直さなかった | 割付が設計卓で、先に決めること（許可リストへ取り込み系を足すか、運用で武装を解くか）が残っている。門は緩めていない |
| `messaging-bypasses-design-desk-guard` | 直さなかった | 優先度 低 ・`cross-session-messaging` の運用開始と同時に再検討（`D-945`）。塞ぐ場合の差分案を §3 に書いた |
| `discipline-to-hook-promotion` | 直した | `post-edit-check.sh`（既に PostToolUse に登録済み）が `docs/progress/*.md` の書き込みで `check-md-emphasis.sh <file>` を、完了報告なら `check-progress-log-index.sh` も回し、指摘を additionalContext で返す（非ブロック）。`settings.json` の変更は不要 |
| `docs-map-regenerated-by-both-desk-and-manufacturing` | 直した | `rules-work-map.md` §1.1 に「docs-map は製造 ・RESEARCH では再生成しない（`D-979` ・`D-981`）」の 1 段落。コマンド側は WORK-MAP 節が同書を指すので重ねていない |

### 1.4 確認（壊すと赤 ・直すと緑）

| 対象 | 確認 |
|---|---|
| `check-md-emphasis.sh` | `--self-test` 合格（対照 7 つ。フェンス ・行またぎの陰性、隣の行と組む陽性を追加）。旧版はフェンスの見本で 1 行、行またぎの見本で 2 行を検出、新版は 0 行 |
| `check-instruction-format.sh` | `--self-test` 合格。本体 EXIT=0 |
| `check-enum-sync.sh` | `--self-test` 合格（対照 F を追加） |
| `check-progress-log-index.sh` | `--self-test` 合格。ALLOW から `m16-01` を外した写しで「NG 作業 ID `m16-01` …」・違反 1 件 |
| `generate-code-facts.sh` | 写し（出力先を scratch へ）で生成 rc=0。抽出の正規表現を旧版へ戻した写しで「§4 の抽出 84 件 < 源泉の独立計数 88 件」で生成中止 rc=1。`docs/handover/code-facts.md` は書き換えていない |
| `generate-docs-map.sh` | 写しで生成し、ヘッダが「`origin/main` の内容をすべて含む」。差を 2 コミットにした写しで「`origin/main` の 2 コミットを含まない」。生成物の閉じない強調 0 行 |
| `check-artifact-integrity.sh` | `--self-test` 合格。digest 型と生成ヘッダ型の文言の出し分けを関数単体で確認 |
| `check-completion-report-md-emphasis.sh` | `--self-test` 合格。マーカー名を変えた写しで NG 4 件 |
| `check-doc-refs.sh` | `--self-test` 合格。ルートに一時ファイル（存在しない `docs/` のパスを 1 つ書いたもの）を置くと「dead reference 1 件」。一時ファイルは直後に消した |
| `check-followup-backlog.sh` | `--self-test` 合格（陰性 0 ・空行を挿した陽性 2 行）。台帳の写しに空行を挿すと 0 → 5 行 |
| `check-playbook-index.sh` | `--self-test` 合格（陰性 1 ・陽性 2）。本体 [A] 0 ・[B] 0（ポインタ 91 件） |
| `post-edit-check.sh` | `docs/progress/` に一時ファイルを置いて手で呼んだ。閉じない強調あり → 指摘、正しい形 → 出力なし、`*completion-report*.md` → 索引行の NG。一時ファイルは消した |

### 1.5 導入時に見つかった実在の取りこぼし

- `generate-code-facts.sh` の §4（Go ルート ↔ ハンドラ）は、ミドルウェア引数を伴う登録（`g.POST("/auth/login", h.Login, limit)`）を拾っておらず、`/api/auth/*` の 4 ルートが黙って落ちていた。同じ型の正規表現で §4-1「ルート未登録の公開ハンドラ」が `auth.Handler.Login` 等の 4 件を未登録と誤って出していた。どちらも同じ正規表現を直した（`h.X)` → `h.X` の後ろが `,` か `)`）。
- 現在の `docs/handover/code-facts.md` はこの誤りを含んだまま（再生成は本束の範囲外）。次に再生成する担当の手番で直る。

## 2. 下げてよいベースラインの値（下げていない）

| 定数 | 現在 | 今の値で測った結果 | 下げてよい値 | 注 |
|---|---|---|---|---|
| `check-md-emphasis.sh` `BASELINE_BROKEN` | 110 | 49 | 49 | 判定の変更による減少（減った 61 行はすべて行またぎの型、フェンス内は 0）。markdown-it-py 4.2.0 / Python 3.11.15、起点 `498b158` ＋ 本束 |
| `check-enum-sync.sh` `BASELINE_SCATTER` | 28 | 29 | なし | 起点から既に 29（本束由来ではない。`M43-02` 報告にも同じ記録）。(3b) を (3) へ畳むなら 37 前後になる見込み（下げ方向ではない） |
| `check-instruction-format.sh` | 0 ・0 | 0 ・0 | なし | |

並走が解けた手番で全部入りのツリーを測り直してから下げること（`D-335`）。

## 3. 開発者が当てる `.claude/settings.json` の差分

本束で当てる必要のあるものは無い（`discipline-to-hook-promotion` は登録済みの `post-edit-check.sh` の中で足りた）。

参考（`messaging-bypasses-design-desk-guard` を塞ぐと決めた場合の形。今は当てない）:

```json
{
  "matcher": "SendMessage",
  "hooks": [
    { "type": "command", "command": "bash \"$CLAUDE_PROJECT_DIR/.claude/hooks/design-desk-guard.sh\" --message", "timeout": 10 }
  ]
}
```

`PreToolUse` の配列へ足す。あわせて `design-desk-guard.sh` に「`--message` のときは武装中なら止める」の分岐を足す必要がある（未実装）。

## 4. 門を緩めた範囲と開く経路

- 無い。`design-desk-guard.sh` ・`git-integrate-guard.sh` は触っていない。
- 検査の側で緩めたのは `check-md-emphasis.sh` の判定（フェンス内 ・段落で閉じる奇数個の行を数えない）だけ。開く経路＝フェンス内に書いた閉じない強調は数えない（描画されないので害は無い）。段落で閉じる行またぎの強調のうち、意図と違う組み方で閉じたもの（奇数個の行どうし）は数えない。偶数個のまま壊れる型は従来どおり数える。

## 5. 提案（足さずに止めたもの）

- `markdown-it-py` の版の固定（`check-md-emphasis-is-not-portable`）: 床の値が版に依存するため、検査を回す環境で `markdown-it-py==4.2.0` を固定する案。置き場（devContainer の導入 ・`session-start.sh` の導入）と固定するかは `AGENTS.md` §6 により開発者の判断。
- `sqlite3` CLI の導入（`sqlite3-cli-absent-for-adhoc-db-inspection`）: クラウド環境の Setup script で入れる案。リポジトリからは変えられない（`remote-ops.md` §5.2）。

## 6. `followup-backlog.md` の更新の候補（設計卓が転記）

| スラッグ | 候補 | 理由 |
|---|---|---|
| `doc-version-footer-drift` | 部分 | 検出は handover ・reviews まで INFO で広がった。overview の除外は意図的。赤にするかは未決 |
| `md-emphasis-baseline-per-lane-drift` | 閉じる | enum-sync へ注記。doc-inventory は数値のベースラインを持たない |
| `check-guard-cannot-see-partial-extraction` | 閉じる | 独立の分母で 3 節を突合。残りの `need` 10 件は 1 件以上の型のまま（分母を独立に取れる節が無い） |
| `check-doc-inventory-except-only-references` | 閉じる | 2 件とも例外表だけが参照する状態ではなくなった |
| `check-enum-sync-misses-size-suffix` | 部分 | 見えるようになった（INFO）。ベースラインへ畳むのは並走が解けた手番 |
| `report-class-subs-outside-index-check` | 閉じる | |
| `md-emphasis-check-fenced-block-false-positive` | 閉じる | |
| `md-emphasis-multiline-emphasis-false-positive` | 閉じる | |
| `docs-map-has-no-incomplete-tree-guard` | 閉じる | 案 B |
| `check-md-emphasis-is-not-portable` | そのまま | 版の固定は開発者の判断待ち（§5） |
| `followup-backlog-detached-rows-invisible-to-checker` | 閉じる | |
| `code-facts-presets-note-stale` | 閉じる（生成器） | code-facts は次の再生成で直る |
| `work-map-marker-unchecked` | 閉じる | |
| `playbook-index-body-sync-unchecked` | 閉じる | |
| `artifact-integrity-marker-message-generic` | 閉じる | |
| `doc-refs-check-skips-root-docs` | 閉じる | |
| `check-baseline-history-comments-stale` | 閉じる | |
| `check-md-emphasis-baseline-stale`（代表の行） | 部分 | 偽陽性 2 型は消えた。版依存が残る |
| `claude-md-ctx-convention-exception` | 閉じる | |
| `bulk-rename-must-exclude-check-scripts` | 閉じる | |
| `sqlite3-cli-absent-for-adhoc-db-inspection` | 部分 | 文書は済み。導入は §5 の提案 |
| `dev-db-absent-in-cloud-session` | 閉じる（案 (a)） | (b) の seed 済み検証 DB は作っていない |
| `design-desk-rotation-relax` | そのまま | |
| `messaging-bypasses-design-desk-guard` | そのまま | 差分案を §3 に置いた |
| `discipline-to-hook-promotion` | 閉じる | |
| `docs-map-regenerated-by-both-desk-and-manufacturing` | 閉じる | |

## 7. 束 2 ・`M45-02` へ送ったほうがよいこと

- `internal/model/combo.go` L49 付近のコメント「`check-enum-sync.sh` は本ブロックを拾わない」が古くなった（本束で (3b) として拾うようになった）。`internal/` は本束で触らないため、次に同ファイルを触るサブで直す。
- `check-instruction-format.sh` の `VERSION_ALLOW` 9 件は、対象が `phase3/` へ移ってもう当たらない。表を消すか残すかを決める（消すのは開発者の手番）。
- `docs/handover/code-facts.md` を次に再生成すると、§4 に `/api/auth/*` の 4 行が増え、§4-1 の誤った 4 件が消える（1.5）。
- `check-doc-inventory.sh` が `docs/progress/M48-08-alias-collisions-report.md` を「型に無い」と出している（起点から在る。本束由来ではない）。
- `check-playbook-index.sh` のポインタは 91 件で、`M46-03` 時点の 99 件より少ない。索引の見出しの直後が「**本文**」で始まらない節（統合 ・退役の書き方の節）を数えていないため。必要なら書式を揃えるか、読み方を足す。

## 8. 検査の出力（完了時）

```text
check-artifact-integrity EXIT=0   結果: 違反なし（OK 41 行）
check-md-emphasis EXIT=0          現在 49 行 / ベースライン 110 行 ／ OK  ベースラインから 61 行減少。… 49 へ更新してよい。／ 結果: 違反なし
check-instruction-format EXIT=0   OK  検査した 46 件すべてで版数が一致(ALLOW 除外 0 件)
                                  INFO docs/handover/ ・reviews/ で版数を両方持つ 48 件のうち不一致 1 件
                                  禁則 現在 0 / 0 ・チェックリスト 現在 0 / 0 ／ 結果: 違反なし
check-doc-refs EXIT=0             結果: dead reference なし(例示 10 件は ALLOW 表で除外)
check-stop-discipline EXIT=0      結果: 違反なし
check-progress-log-index EXIT=0   OK  検査した 169 件すべてが progress-log に現れる(ALLOW 除外 22 件)（本報告を書く前の値）
check-doc-inventory EXIT=0        結果: 型に無いファイル 1 件（M48-08-alias-collisions-report.md。起点から在る）
check-followup-backlog EXIT=0     全表のデータ行 1004（読めた 1004 / 読めなかった 0）／ 表から切り離された行 0
check-enum-sync EXIT=0            WARN 29 件(ベースライン 28 件)（起点から。本束由来ではない）
check-playbook-index EXIT=0       [A] 0 ／ [B] ポインタ 91 件中 0 ／ 結果: 違反なし
check-completion-report-md-emphasis EXIT=0  結果: 違反なし
```

本報告と progress-log の追記の後に回し直した値は §9。

## 9. 本報告を書いた後の検査

```text
check-artifact-integrity EXIT=0   結果: 違反なし
check-md-emphasis EXIT=0          現在 49 行 / ベースライン 110 行 ／ 結果: 違反なし
check-instruction-format EXIT=0   OK  検査した 46 件すべてで版数が一致(ALLOW 除外 0 件) ／ 結果: 違反なし
check-doc-refs EXIT=0             結果: dead reference なし(例示 10 件は ALLOW 表で除外。--list-allow で一覧)
check-stop-discipline EXIT=0      結果: 違反なし
check-progress-log-index EXIT=0   OK  検査した 170 件すべてが progress-log に現れる(ALLOW 除外 22 件) ／ 結果: 違反なし
check-doc-inventory EXIT=0        結果: 型に無いファイル 1 件（§7 の M48-08。本束由来ではない）
check-followup-backlog EXIT=0     情報提供型（表から切り離された行 0 ・読めなかった行 0）
check-md-emphasis <本報告> EXIT=0 検出: 0 行
```

`check-progress-log-index.sh` は本報告の索引行を足した後に 169 → 170 件になった。本報告を書いた直後には、本束で足した `post-edit-check.sh` が索引行の未追記を additionalContext で知らせた（実地での動作確認を兼ねた）。

## 10. 申し送り（開発者の追加指示への回答・2026-10-01）

完了後に、開発者から「設計卓の想定を超えていないなら 1 前半 ・6 ・7 を実施、超えていそうならレポートで申し送り」と指示を受けた。3 件とも投入プロンプトの範囲を超えると判断し、実施せずここへ申し送る。

| # | 推奨（本セッションで開発者へ示した案） | 想定を超えると判断した理由 | 再開に要るもの |
|---|---|---|---|
| 1 前半 | `check-md-emphasis.sh` で `markdown-it-py` の版を確かめ、4.2.0 でなければ「床と比較できない」と出して赤にしない | 台帳の `check-md-emphasis-is-not-portable` の内容欄が求めるのは「製造環境の版を実測して書く」まで（§1.2-2）。赤 ・緑の振る舞いを変えるのは、検査の判定を緩める変更になる | 設計卓が判定の扱い（参考値にする ／ 未実行として exit 2 にする）を決め、版の固定（devContainer を pip の 4.2.0 へ）と同じ束に入れること。固定は `AGENTS.md` §6 の提案事項 |
| 6 | `check-instruction-format.sh` の `VERSION_ALLOW` 9 件を消す（すべて `phase3/` へ移り、直下で 1 件も当たらない） | 本束の行（`check-baseline-history-comments-stale`）は「コメントだけ」。表の削除はどの行の内容欄にも無い。「消す」は開発者の手番（`D-196` 境界条件 3）でもある | 設計卓が台帳に行を立てるか、束 2 へ入れる。消すときは自己検査の ALLOW の対照（`M19-04b-…` を引く 2 件）を合成データへ置き換える |
| 7 | `design-desk-rotation-relax`＝許可リストへ取り込み系を足さず、「取り込みが要るときは武装を解く」を `remote-ops.md` §6.3 に書く | 台帳の割付が設計卓であり、先に決めること（許可リストに足すか、運用で書くか）が設計卓の判断として残っている。V-7（`/context` の実測）も未計測 | 設計卓の判断。運用で書く案を採るなら、本束の推奨をそのまま使える |

§J 行の原稿は不要と判断した（3 件とも台帳に既存の行があるか、§6 の候補の欄で扱える）。§6 の候補表への追記: `check-md-emphasis-is-not-portable` ＝そのまま（本 §10 #1 を推奨として添える）／ `design-desk-rotation-relax` ＝そのまま（#7 を推奨として添える）／ 新しい候補 `version-allow-table-dead`（#6）。

*以上、改善レーン M45 束 1 完了報告。*
