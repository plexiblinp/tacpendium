# 開発プロセス監査 A — combomgr

- 調査日: 2026-11-10。読み取り専用で実施（リポジトリは何も変えていない。ビルド・テストは回していない）。
- 目的: 開発者の手番を減らす／過剰になった規約・hook・検査・文書の削除候補を出す／足すとよい仕組みを出す。コードの不具合は対象外。
- 数字は実際に数えたものだけ。コマンドは §7。「推定」と書いたものは推定。
- 注意: 調べた clone は浅く、git の数字は 2026-11-02〜11-10 の 9 日分（371 コミット）。長期の傾向は `docs/progress/20261012-process-review-1-completion-report.md` の数字に頼った。
- **消す判断は開発者**。本書は候補と根拠まで。

---

## 1. 要約: やるとよいこと（効果の大きい順）

1. **小さいサブの文書を減らす**: 設計伝達レポートと「指示書の確定＝はい」の問いをやめ、完了報告の先頭に「開発者がやること／設計卓へ渡すこと」を置く（手間: 判断 1 回＋コマンド 3 本の修正）。
   M52-18（振る舞いを変えない分割 1 件）で、プロセス文書 5 本・1,005 行・約 10.9 万字、コミット 8 本中 5 本が docs。
2. **AGENTS.md から経緯を外し、§7 と §10 の Git の重複を 1 か所に**（手間: 1 セッション。節番号は変えない）。
   448 行・43,312 字で公式の目安（200 行未満）の 2 倍強。★ 47 個・太字 156 か所。
3. **呼ばれていない検査 17 本を CI の 1 段にまとめて回す**（手間: workflow に 1 段）。消すかどうかは、回した結果を見て次の見直しで決める。
4. **`pre-push-guard.sh` の抜け道を直す**（手間: 小）。複数行のコマンドに許可形の行が 1 行あれば、他の行の push も通る形になっている（コードを読んで確認。実行はしていない）。main の守りは GitHub 側のブランチ保護・ルールセットに置くのが公式の推奨。
5. **プロセス見直し 1 回目の黄信号 (b)(c) への対処を決める**。10 月に「検査 +100%・製品 +16.5%」「改善レーン 57 項目中 56 がプロセス」と出ており、その後も 9 日間のコミットの 54%（200/371）が `docs:`。

---

## 2. やめてよいこと（削除・統合の候補）

推奨度: 高（すぐ）／中（次の見直しで）／低（余裕があれば）。

| # | 対象 | 根拠 | 消すリスク | 推奨度 |
|---|---|---|---|---|
| C1 | 小さいサブの**設計伝達レポート**（`docs/handover/design-reports/`。直下 94 本＋phase3 70・phase4 65） | M52-18 の例: 完了報告 442 行と同じ数字（scc・golden・件数）を 118 行で再掲。§2「契約違反」は 0 件。完了報告 §9「設計伝達レポートへ渡すもの」と二重 | 設計卓が完了報告の全文を読むことになる。⇒ 完了報告の先頭に「設計卓へ: 独自確定・逸脱・残課題」の 3 項を置けば代替できる。例外の多い大きなサブだけ残す手もある | 高 |
| C2 | **「指示書の確定＝はい」の問い**（`/ipf` 冒頭の AskUserQuestion） | M52-18 完了報告 §1.1:「引数が前方一致で 1 件に当たった」のに確認している。情報量 0 の手番 | 引数の打ち間違いで別の指示書に着手する。⇒ 0 件・複数件のときだけ問えば足りる | 高 |
| C3 | **AGENTS.md §7 と §10 の Git の重複** | §7 が 4,270 字、§10 の Git が 4,197 字（全体の約 20%）。`git-integrate-guard`・`git-switch-guard`・`design-desk-guard`・「武装中」・`D-929`・`D-1272` がそれぞれ 3 行に出る。取り込みの 5 形は両方に全文 | 片方だけ読む人が規則を落とす。⇒ §10 を「禁止の一覧＋§7 を見よ」に縮める（節番号は残る） | 高 |
| C4 | **AGENTS.md の経緯の段落**（§9「なぜ一本化したか」D-838・D-828、§7 の D-929 の実害の説明、冒頭の CLAUDE.md 3 段の説明） | 日付入りの行 23、D 番号 16 回。§9 の引用は「当時の deny を前提にした回避策が成立しなかった」話で、本文自身が「取り込み系は 09-21 に allow へ移った」と注記している＝いまの行動を決めない歴史。AGENTS.md は毎ターン全文が載り、`@AGENTS.md` の取り込みは文脈を節約しない（出典 D） | 規則の理由が見えなくなり、同じ議論を蒸し返す。⇒ 経緯は `docs/process/` の分冊へ移し、規則 1 行とポインタだけ残す（rules-*.md で既に採っている方式。Codex からも読める） | 高 |
| C5 | **★・太字・「必ず」の密度**（AGENTS.md・rules-*.md・コマンド） | AGENTS.md: ★ 47、太字 156 か所、禁止 17。`rules-machine-checks.md` は 92 行で、検査表のほぼ全行に ★ と経緯。公式: 強い言い回しは新しいモデルで過剰適用を招く／強調を足し続けるなら、その行は hook にすべき印（出典 P・B） | 強調を外すと落とせない規則が埋もれる、という心配は、いま既に「全部が強調」で起きている。⇒ 機械で守れないが落とせない 5 件ほどにだけ残す | 高 |
| C6 | **使われていないコマンド**: `old/` の 2 本（785 行）、`*_wt` 5 本（76 行） | 見直し 1 回目 §1.4: `*_wt` は 09 月以降の使用記録 0、キットは m23 が最後 | `docs/human-notes/codex/README.md` と Codex の Skill が `*_wt` を名前で引く（C7 と合わせて決める） | 中 |
| C7 | **Codex 向けの「製造」の部分**（`.agents/skills/tacpendium-manufacturing-workflow/`、`/sync_codex_config` のうち製造 Skill への反映、AGENTS.md §13 の製造ワークフローの行） | 開発者の回答（2026-11-10）: Codex は抜き打ちレビューと雑務が主で、最近は実装させていない。取得できた 371 コミットで件名に codex を含むものは 1 本 | また Codex に実装させるときに作り直しになる。**`.codex/`（規則・hook）と「AGENTS.md を Codex も読む」前提は残す**（レビューに要る）。削れるのは製造 Skill とその同期だけ | 低（開発者の運用次第） |
| C8 | **CI・Makefile・hook のどこからも呼ばれない検査 17 本** | `scripts/check-*` 26 本・8,939 行のうち、workflow から呼ばれるのは 6 本、hook から 5 本（重なりあり）。`check-browser-storage-keys`・`check-enum-sync`・`check-import-order`・`check-instruction-format`・`check-playbook-index`・`check-third-party-attribution`・`check-migration-license`・`check-public-snapshot`・`check-ui-japanese-literals`・`check-code-doc-refs`・`check-change-number-sync` などは「文書の指示でだけ回る型」（見直し 1 回目 §1.5 も同じ認識）。回したかは AI の自己申告に依る | 消すと、守っていた規約（import 順・列挙の同期・台帳）が無検査になる。⇒ **消すより先に CI の 1 段で全部回す**。3 か月赤にならないものを次の見直しで消す。import 順は lint へ置き換えられる（§4 Q3） | 中 |
| C9 | **検査の検査**（`check-artifact-integrity.sh` 333 行、`check-completion-report-md-emphasis.sh` 288 行、`check-stop-discipline.sh` 289 行、`check-progress-log-index.sh` 398 行のうち「コマンド文書にマーカーが在るか」を見る部分） | 規約どおりに書かせる文章 → その文章が消えていないかの検査 → その検査が走った証拠の検査、の 3 段。事故を止めた記録として確認できたのは `check-progress-log-index` の 1 件（M52-18 §11.3「索引行を足す前は赤」） | コマンド文書の編集で手順が落ちても気づかない。⇒ 手順を文章でなく Stop hook にすれば（§4 T1）マーカーの検査は要らなくなる | 中 |
| C10 | **phase1〜4 の退避文書**（docs の md 2,422 本・97MB のうち約 1,400 本・約 40MB） | 現役の面（AGENTS/CLAUDE、.claude、.codex、scripts、.github、コード、docs の現行文書など 1,862 ファイル）から名前で引かれない md が **1,112 本**（progress 529・instructions 197・change-notes 193・handover 131・human-notes 61）。どこからも引かれないものは 179 本 | 「いつ・なぜ決めたか」をたどりにくくなる（git 履歴には残る）。⇒ 別リポジトリか別ブランチへ出せば、clone・検索・`docs-map` 生成が軽くなる | 中 |
| C11 | **台帳の肥大**: `followup-backlog.md` 3,625 行（開いている 507・判定不能 154・解決済み 53）、`parallel-board.md` 1,962 行・約 169 万字、D 番号は D-1317、教訓は E-930 | `check-followup-backlog.sh` の出力と grep。未解決 507 件は 1 人で処理できる量ではなく、実質読まれない記録 | 古い未解決を閉じると、要るものを落とす。⇒ 90 日動いていない行を一括で「凍結」へ移し、拾いたいものだけ戻す | 中 |
| C12 | **見直し 1 回目 §6 の未処理の推し 10 件**（settings の allow の重複、死んだ例外 9 件、ベースラインの乖離など） | 同報告 §6。いまの settings の allow に npm/yarn/npx は 1 件残る | 無し（直すだけ） | 低 |

**重さの根拠**（見直し 1 回目 §4 の実測）: 製造サブ 7 本のプロセス行数は 552〜1,167 行、製品＋テストに対する比は 0.27〜3.09。常設検査の本数は +100%、製品コードは +16.5%。

---

## 3. 開発者の手番を減らす提案

**現状の手番（1 サブ）**: 指示書の確定の問い → Plan の承認 → 製造 PR のマージ → 手動確認 → 設計卓の受理セッションの起動 → 設計卓 PR のマージ（→ コンフリクト解消）。
**量**: 9 日間で PR マージ 51 本（最大 17 本/日）、`docs(desk)` コミット 68、「受理」を含むコミット 28、開発者名義のコミット 79。

| # | 現状 | 提案 | 減る手間の見積もり |
|---|---|---|---|
| H1 | 報告を後ろまで読んで自分の手番を探す | 完了報告テンプレートの先頭を固定 4 項にする: ①開発者がやること（番号つき）②決めてほしいこと（選択肢・推し）③検査の結果 1 行 ④範囲外にしたこと。本文は「証拠」として下に置く | M52-18 の 3 文書（完了報告・レビュー・設計伝達レポート）は約 9.2 万字。毎分 600 字として全読で約 150 分、設計伝達レポートだけで約 28 分（推定）。先頭 4 項なら 2〜3 分 |
| H2 | 製造 PR と設計卓 PR を別々にマージ | 小さいサブ（振る舞い不変の分割・文書だけ）は、受理の記録を製造 PR に含めて 1 PR にする。`followup-backlog.md` の衝突が分けている理由なら、台帳を「1 項目 1 ファイル」にすれば衝突しない（D-838 の一本化も要らなくなる） | PR マージが最大で半分。コンフリクト解消の手番も減る |
| H3 | Plan の承認を毎サブで待つ | AGENTS.md §9 の条件（複雑ロジック・全体リファクタ・スキーマ/API）に当たらないサブは Plan Mode を外す。M52 の「分割」は同じ型の繰り返し | 1 サブあたり待ち 1 回 |
| H4 | 手元で回した `EXIT=` の貼り付けを AI に頼み、検査で貼り忘れを見張る | §4 T1（Stop hook が検査を回して結果ファイルを書く） | 報告の該当節と、それを見張る検査（C9） |
| H5 | PR のレビュー指摘・CI の赤に気づいてセッションへ伝える | Claude Code on the web の PR の自動修正（PR の活動を購読して CI の赤とレビューコメントに対応。コンフリクトには反応しない。出典 I） | 伝言の往復 |
| H6 | プロセスの見直しは「開発者が指定する手番で 1 回」、消すのは開発者 | 「3 か月赤にならなかった検査」「90 日動かない台帳の行」のように、**条件を満たしたら自動で候補から退避まで進む**規則を 1 つ決める（消すのでなく `archive/` へ移すだけなら AI の手番でよい＝§10.Y） | 見直しのたびの個別の判断 |

---

## 4. 足すとよいツール・仕組み

既存の Makefile・workflow（pr-checks・secret-scan〔betterleaks〕・security-vuln〔govulncheck＋pnpm audit〕・release・nightly-crossbuild）と重ならないものだけ。版は 2026-11-10 時点。「未再確認」のライセンスは導入前に LICENSE を見ること。**依存の追加は AGENTS.md §6 のとおり開発者へ提案してから**。

### 4.1 仕組み（Claude Code の機能）

| # | 仕組み | 防げる問題 | 導入の手間 | 出典 |
|---|---|---|---|---|
| T1 | **Stop hook が検査を回し、結果をファイルに書く**（コマンド・終了コード・件数・HEAD の SHA）。赤なら exit 2 で差し戻す（連続 8 回で打ち切り）。報告はそのファイルを貼るだけ | 「緑」の自己申告。「報告を書いた後にもう一度回す」規則も不要になる | 既存の `stop-test.sh` の拡張 | A |
| T2 | **レビュー役をサブエージェント定義にする**（`.claude/agents/`。`tools` を読み取りだけに、新しい文脈で起動） | 「レビューはコードを変えない」を文章でなく道具の制限で守る | 1 ファイル。`review_plan.md`（285 行）の規則の一部が不要に | C |
| T3 | **hook の発火を記録する**（ブロックした hook が 1 行追記。または `--debug-file` のログ） | 「この hook は事故を止めているか」を次の見直しで数えられる。いまは発火の記録が無く、今回も文書の言及からしか判断できなかった | 各 guard に 1 行 | A |
| T4 | **サンドボックス＋GitHub 側の保護**を主の守りにし、deny（69 件）を減らす | 文字列一致の抜け道。公式: deny は安全の境界ではない／クラウドの GitHub プロキシは push 先のブランチを制限しないので、ブランチ保護かルールセットを使え | 中。非公開リポジトリのブランチ保護は Pro が要る | B・G・H・M |
| T5 | コマンドの frontmatter に `disable-model-invocation`・`context: fork` | 長いコマンド（`/ipf` 521 行など）の誤起動と文脈の汚れ。コマンドは skill に統合済みで、本文は呼ばれたときだけ載る | 小 | E |
| T6 | `/doctor prompt-audit` で指示ファイルを点検 | 長すぎ・矛盾する指示 | 1 コマンド（実際の出力は未確認） | D |

パス別の規則（`.claude/rules/` の `paths:`）は、Codex がレビューで AGENTS.md を読む運用が続くあいだは採らない（Codex から見えなくなる）。

### 4.2 ツール

| # | ツール（版・日付） | 防げる問題 | 導入の手間 | ライセンス | 出典 |
|---|---|---|---|---|---|
| Q1 | **zizmor** v1.32.0（2026-11） | Actions のテンプレート注入・権限の過剰・未固定（workflow 5 本） | CI に 1 段 | MIT（未再確認） | https://github.com/zizmorcore/zizmor/releases |
| Q2 | **actionlint** v1.7.12（2026-03。直近 6 か月のリリースなし） | workflow の構文・式・埋め込みシェルの誤り | CI に 1 段 | MIT（未再確認） | https://github.com/rhysd/actionlint/releases |
| Q3 | **Biome** v2.6.6（2026-11）か ESLint の import 順の規則 | 自作の `check-import-order.sh`（326 行・ベースライン 98）を置き換え、直すところまで自動化 | 設定＋初回の整形コミット | MIT/Apache-2.0（未再確認） | https://github.com/biomejs/biome/releases |
| Q4 | **knip** 6.44.2（2026-11） | 使われないファイル・export・依存（M52 のような分割の後に残りやすい） | 最初は情報提供で | ISC（未再確認） | https://github.com/webpro-nl/knip/releases |
| Q5 | **shellcheck** を hook・scripts に | 守りの側のシェル（check 26 本・8,939 行、hook 1,110 行）の誤り | CI に 1 段。初回は指摘が多いはず | GPL-3.0（未再確認。開発時の道具でリンクしない。§6 のポリシー上は一言の判断が要る） | 今回は版を調べていない |
| Q6 | **StrykerJS** v10.1.1（2026-10。Vitest ランナーは公式） | 「テストは在るが効かない」。手作業の破壊確認を、純粋ロジックに限って機械化 | 中。1 ディレクトリだけ・手動か週 1 | Apache-2.0（未再確認） | https://stryker-mutator.io/docs/stryker-js/vitest-runner/ |

Go の lint（golangci-lint 等）が既に在るかは今回確かめていない。

---

## 5. 所見（まとめ）

規約・検査・台帳が、自分自身を維持するための作業を生んでいる。自己観測（見直し 1 回目）は正しく黄信号を出しているが、「消すのは開発者」「見直しは指定の手番で 1 回」のため、減らす側が進まない。規則だけで再発が止まらないと検査を足す、という循環も記録に出ている（`check-change-number-sync.sh` は「規約を足しても 11 件再発した」ため追加）。効くのは、小さいサブの文書を 5 本から 2 本にすること、AGENTS.md から経緯と強調を外すこと、呼ばれない検査を CI に結線してから間引くこと。

---

## 6. 未調査・限界

- 浅い clone のため、git の数字は 9 日分。
- hook・検査が「実際に事故を止めたか」は、発火の記録が無いため文書の言及（grep）からの判断。「記録なし」は「止めていない」の証明ではない。
- push ガードの抜け道はコードを読んでの確認で、実行して試してはいない。
- playbook（5 分冊）・retrospective-digest・コマンド 40 本の本文は、行数と見出しまで（規約＋playbook＋digest＋分冊で 5,786 行）。中身の重複は精査していない。
- 開発者の実際の所要時間・トークン使用量はリポジトリに無い。読み時間は文字数 ÷ 毎分 600 字の推定。
- GitHub 側の設定（ブランチ保護・必須 check）、公開スナップショットから退避文書が外れているかは未確認。
- ツールのライセンスは「未再確認」のものは記憶に基づく。

---

## 7. 数えたコマンドと出典

```bash
git rev-list --count HEAD; git rev-parse --is-shallow-repository
git log --format=%s | sed -E 's/^([a-zA-Z]+)[(:!].*/\1/; t; s/.*/OTHER/' | sort | uniq -c      # docs 200 / 371
wc -l AGENTS.md; wc -m AGENTS.md; grep -o '★' AGENTS.md | wc -l; grep -o '\*\*' AGENTS.md | wc -l   # 太字は ÷2
awk '/^## 7\./,/^## 8\./' AGENTS.md | wc -m; awk '/^### Git 操作/,/^### 危険な/' AGENTS.md | wc -m
git ls-files 'docs/*.md' 'docs/**/*.md' | sort -u | wc -l; du -sh docs
jq '.permissions.allow|length, .permissions.deny|length' .claude/settings.json                 # 69 / 69
# 検査の呼び手
for f in scripts/check-*; do b=$(basename $f); grep -l -- "$b" .github/workflows/* | wc -l; grep -c -- "$b" Makefile; grep -l -- "$b" .claude/hooks/* .claude/settings.json | wc -l; done
# 現役の面から名前で引かれない docs の md（1,112 / 2,422）:
#  現役の面 = AGENTS.md CLAUDE.md web/CLAUDE.md README.md Makefile .claude .codex scripts .github internal cmd web/src web/e2e
#            ＋ docs/{process,handover,design,audits,legal,usermanual} 直下の md ＋ phase5-overview.md ＋ progress-summary.md
#  そこから '[…]+\.md' を抜き出して集合にし、docs の md の basename が集合に無いものを数えた（全ファイルを対象にすると 179）
bash scripts/check-followup-backlog.sh                         # 開いている 507 / 解決済み 53 / 判定不能 154
git log --merges --format=%s | grep -c 'Merge pull request'    # 51
git log --format=%s | grep -c '^docs(desk'                     # 68
git ls-files | grep -i 'm52-18' | xargs wc -l                  # 5 本・1,005 行
```

| 記号 | 内容 | URL |
|---|---|---|
| A | hook のイベント・種類、Stop の差し戻し、デバッグログ | https://code.claude.com/docs/en/hooks |
| B | 権限の順と Bash の規則の限界。「強制する規則は少なく」「強調を足し続けるなら hook に」 | https://code.claude.com/docs/en/permissions ・ https://code.claude.com/docs/en/best-practices |
| C | サブエージェント | https://code.claude.com/docs/en/sub-agents |
| D | AGENTS.md と CLAUDE.md の読まれ方、`@AGENTS.md` の取り込み（文脈は節約しない）、200 行未満の目安 | https://code.claude.com/docs/en/memory |
| E | コマンドは skill に統合 | https://code.claude.com/docs/en/skills |
| G | サンドボックス | https://code.claude.com/docs/en/sandboxing |
| H | クラウド環境、GitHub プロキシは push 先を制限しない | https://code.claude.com/docs/en/cloud-environments |
| I | PR の自動修正 | https://code.claude.com/docs/en/claude-code-on-the-web#auto-fix-pull-requests |
| M | GitHub のプランごとの機能 | https://docs.github.com/en/get-started/learning-about-github/githubs-plans |
| P | 強い言い回しは過剰適用を招く | https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices |
