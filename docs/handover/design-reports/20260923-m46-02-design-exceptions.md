# 設計伝達レポート（例外レポート） — `M46-02`（作業の種類ごとの「読むルール」と「回すテスト」の表）

| 項目 | 内容 |
|---|---|
| **対象** | **親チャット（設計卓）** |
| **発信** | 製造担当 Claude Code（2026-09-23。`/ipf M46-02` の同一セッション内で作成） |
| **指示書** | `docs/instructions/M46-02-work-map-and-test-stages.md` **v1.0.0** ／ 上位 `M46-overview` v1.4.0 |
| **実装コミット** | ブランチ `claude/eloquent-feynman-7drcpq` ／ 着手基点 `67fcf0c`。主なコミット＝`b6d8dcb` 本体 ／ `b5351b3` 完了報告 ／ `032814d` docs-map ／ `a3f1b53` レビューの取り込み。後続に完了報告の更新・索引行・本レポートがある。**push は単一形で行う** |
| **関連** | 完了報告 `docs/progress/M46-02-completion-report.md` ／ レビュー `docs/progress/m46-02-review.md` ／ 本体 `docs/process/rules-work-map.md` |
| **レビュー集計** | **高 1 / 中 4 / 低 5 / 質問 1 ＝ 全 11 件 ・ 採用 8 / 不採用 2（低-4・低-5）/ 設計卓へ回す 1（質問-1）・「高」の不採用 0 件・再レビュー往復 0 回（上限 2）** |
| **CHANGE / マイグレ / 依存** | **CHANGE 0 本**（`SUPP-001` §5.5 は触っていない）／ **マイグレ 0 本** ／ **新規依存 0 件** ／ ソース・`docs/design/`・playbook・retrospective・`followup-backlog.md`・`.github/` の差分は 0 行 |

本書は **①独自確定仕様 ②契約違反の独自判断 ③製造判断 ④残課題** に絞る。指示書どおりに実装した部分は割愛する。

- **★§2 は 2 件ある。** どちらも、指示書 §2.1 の成果物表に無いファイルを触ったものである。受理か差し戻しの裁定を要する。
- **★最重要は §1-1 と §4-1 である。**
  - **§1-1**: 段 (ii) の Go を `make test-go-debug` に置き換えた。あわせて `!debug` のファイルの扱いを足した。
  - **§4-1**: E2E 全数の要否が、段の定め（`D-966`）の文言からは決まらない面がある。

---

## §1 製造が独自に確定した実装仕様（DES 反映が要るもの）

**設計書（`docs/design/`）への反映は要らない。** 本サブの成果物は運用文書（`docs/process/rules-*.md`）であり、正本は `rules-work-map.md` 自身である。以下は、**設計卓が今後の指示書・playbook（`M46-03`）で前提にする確定事項**である。

### §1-1 ★段 (ii) の Go は `make test-go-debug`。ただし `!debug` のファイルを触ったら `make test-go` も回す

- **実測**（2026-09-23・HEAD）:
  - `make test-go` は 60 パッケージ、`make test-go-debug` は 61 パッケージ（差は `internal/api/debug` だけ）。どちらも EXIT=0・FAIL 0。
  - **⇒ テストの集合は上位集合である**（`M46-overview` §4.2 の論点 5 の条件を満たす）。
- **★足した限定（レビュー 中-4）**: `internal/api/debug/routes_noop.go` は `//go:build !debug` であり、debug ビルドではコンパイルされない。
  - **⇒ 「`make test-go` は要らない」とは書けない。**
  - 非 debug ビルドを見るのは、段 (i) の `make test-go`・Stop フック・PR の CI（`go test ./...`）である。
  - **⇒ `rules-work-map.md` §2.2 に「`!debug` のファイルを触ったら `make test-go` も回す」と書いた。**
- **⇒ 今後の指示書テンプレート §5（テスト要件）で段 (ii) を名指すときは、`make test-go-debug` と書いてほしい**（`M46-03` の分冊の手番で）。

### §1-2 E2E の spec はスクリプトで引く（`scripts/e2e-specs-for-route.sh`）

- 指示書 §3.3-4 の推しを採った。
- **拾い方**: spec 本文の `/` で始まる文字列リテラル（`goto`・`toHaveURL`・`href` セレクタ・定数）と、遷移ヘルパ 6 つ。
  - **`goto(` だけを見る案は採らなかった。** 81 本のうち 22 本を取りこぼす（実査）。
- **件数の性質**: `M46-RESEARCH-01` D-3 と比べて、**少なく出るルートは 0**。多く出るルートは 6 ある（`/combos/:id` は 28 本で、D-3 は 22 本など）。
  - **⇒ 取りこぼさない向きに倒した。** 突き合わせの全数は完了報告 §4-2。
- **限界**: URL を本文に書かずにクリックだけで到達する spec は拾わない。**⇒ 表に「迷ったら全数」と書いた。**
- **止まる条件**: ヘルパの名前が `web/e2e/support/` から消えたら exit 2。ルートが `web/src/router.tsx` に無くても exit 2。

### §1-3 `make test-web-related F=…` の仕様

- 中身: `cd web && pnpm exec vitest related --run --passWithNoTests=false $(patsubst web/%,%,$(F))`
- **★`--passWithNoTests=false` は必須**（レビュー 中-1 で実測）。付けないと、1 件も当たらないとき `No test files found` のまま EXIT=0 になる（偽の緑）。
- `F` が空なら usage を出して exit 1（`e2e-only` と同じ型）。先頭の `web/` は外す。

### §1-4 work-map の製造の面を、指示書 §4.1 の例示より広げた

- 指示書の例示は「サービス層 ／ API ／ マイグレ・seed ／ 画面 ／ `docs/` だけ」であった。これに次を足した（レビュー 中-2）。
  - 「Go のリポジトリ・モデル・infra」
  - 「Go のその他（`cmd/`・`internal/config/`）」
  - 「`web/` のその他（`package.json`・各 config）」
  - 「E2E spec」
  - 「依存」
  - 「`Makefile`」
- さらに「**どの行にも当たらない面を触ったら、最も近い行に倣い、迷ったら §2.2 を全部回す**」を置いた。

---

## §2 契約・設計に反する独自判断

### §2-1 `docs/process/rules-commands-and-env.md` を修正した（指示書 §2.1 の成果物表に無い）

- **何に反したか**: 指示書 §2.1 は `rules-machine-checks.md` と `AGENTS.md` §8 の修正を挙げるが、`rules-commands-and-env.md` は挙げていない（§2.2 の「変更しないもの」にも無い）。
- **なぜ**: 同書は `AGENTS.md` §11 の本文であり、「開発時に頻用するコマンド」の正本である。新しい入口 2 つ（`make test-web-related`・`e2e-specs-for-route.sh`）がそこに無いと、コマンドを引く人が見つけられない。
- **実装**: `docs/process/rules-commands-and-env.md` の「テスト」ブロックに 2 行（コメント付き）を足し、版を 1.1.0 にした。
- **⇒ 受理なら何もしなくてよい。差し戻しなら、足した行と版の行を戻せば元に戻る**（`git diff 67fcf0c -- docs/process/rules-commands-and-env.md` の範囲だけ）。

### §2-2 `docs/handover/docs-map.md` を再生成した（同上）

- **何に反したか**: 成果物表に無い。
- **なぜ**: `rules-machine-checks.md`・`rules-commands-and-env.md` の版を上げたところ、版を逐語で写しているのが `docs-map.md` の 2 行だけだった（`docs/progress/` を除いて `grep` した）。
  - **⇒ 再生成しないと、完了報告の「版の写し先を全数直した」が偽になる**（`E-118`）。
- **実装**: `bash scripts/generate-docs-map.sh`（EXIT=0）。コミット `032814d`（+22/−11）。
  - **着手前から溜まっていた他の文書の差分も同時に入った**（`M46-02` の指示書・チェックリストの行、`M46-OVERVIEW` 1.4.0 など）。
  - `check-derived-docs.sh` は着手前から「陳腐化疑い（60 / 1834 件）」を出していた。
- **⇒ 並列の `M42-02` 等も再生成すると、`docs-map.md` がマージで競合しうる。再生成し直せば解ける（生成物のため）。**

---

## §3 製造の判断

### 3-1 開発者へ確認して確定した点

| 事項 | 確定内容 |
|---|---|
| 計画全体（Plan Mode） | 計画を承認された。計画に含めた点は次のとおり。引数 `M46-02` を指示書 1 件に解決する。E2E はスクリプトで引く。ポインタは §5 に置く。`WORK-MAP` マーカーは足すが、検査は足さない。`test-go-debug` の置き換えは実測に従う |

### 3-2 推測で進めた点（指示書 §9.2 の範囲）

- **ポインタは `AGENTS.md` §5 に置いた**（§9 ではない。指示書 §4.6 は「Plan で示す」）。`AGENTS.md` の差分は +3/−1 行で、そのうちポインタが 1 行、空行が 1 行、§8 の本数の書き換えが ±1 行である。
- **`<!-- WORK-MAP -->` マーカーの存在を見る検査は足していない**（§4-4）。
- **推奨を 3 行置いた**（段の定めの外）。
  - マイグレ・seed で画面のデータを変えたら E2E 全数を回す。
  - リポジトリ・モデルで API の応答が変わるなら回す。
  - 起動・設定の読み込みを変えたら回す。
  - **いずれも表の中で「★推測で置いた推奨」と明記した。**
- **`_wt` 版 4 本は変更していない**。基底を Read する委譲だけで、該当する記述を持たないため。
- **段 (ii) の常設検査から、リリース系の 4 本を除いた**（レビュー 低-1）。

---

## §4 設計担当が未把握の残課題・申し送り

### §4-1 ★「Go のリポジトリ・モデル・infra」と「Go のその他」を触ったときの E2E 全数の要否（レビュー 質問-1）

- **何が起きるか**: `D-966` の文言は「`web/` か API（`internal/api/`・`internal/service/`）に触れたときだけ」である。ところが、`internal/repository/` の SQL や `internal/model/` の JSON タグは、`internal/api/` に触れずに API の応答を変えうる。
- **現状**: work-map には、文言どおり「段の定めでは不要」と置いた。そのうえで「応答が変わるなら回す」を推測の推奨として添えた（`docs/process/rules-work-map.md` §1.1 の該当行）。
- **⇒ 【2026-09-23 追記】開発者が (b) に決めた。反映済み。**
  - work-map §1.1「Go のリポジトリ・モデル・infra」行を「回す」にした。
  - §1 冒頭と §2.2 の E2E の条件に `internal/repository/`・`internal/model/`・`internal/infra/` を加えた。
  - E2E を回さない根拠の `git diff --stat` のパス列も同じ集合へ広げた（work-map・製造 CLI 4 本）。
  - **設計卓の裁定は不要になった。** `D-966` の文言を上書きする決定として、ボードへの記録だけお願いしたい。
  - 「Go のその他（`cmd/`・`internal/config/`）」は推奨どまりのまま据え置いた。

### §4-2 Codex の派生物の同期（`/sync_codex_config` の手番。指示書 §10）

- `.agents/skills/tacpendium-manufacturing-workflow/SKILL.md`: 製造 CLI 4 本の `WORK-MAP` 節と、Git の記述の是正を反映する。
- `docs/human-notes/codex/README.md`: `AGENTS.md` §5 の新しいポインタを、同期ルールの対象にするか。
- `.codex/rules/default.rules`: `make test-web-related`・`bash scripts/e2e-specs-for-route.sh` の許可の要否。

### §4-3 followup の状態更新（原稿。**`followup-backlog.md` は編集していない**＝`D-838`）

| スラッグ | 更新後の状態 | 根拠 |
|---|---|---|
| `test-map-selective-run` | **解消**（`M46-02`） | `docs/process/rules-work-map.md` ／ `make test-web-related` ／ `scripts/e2e-specs-for-route.sh`。完了報告 §5 に実行出力がある |
| `manufacturing-cli-git-permission-text-stale` | **解消**（`M46-02`） | 製造 CLI 3 本と `prompt-refine.md` の記述を `AGENTS.md` §7・§10 を指す形へ直した。`grep -rn "コミット系のみ" .claude/commands`（`old/` を除く）は 0 件 |
| `handover-size-figures-stale-in-review-commands` | **解消**（`M46-02`） | `review_plan.md`・`implement_plan_full.md` から、handover の規模と `change-number-registry` の 213KB を外した（数を書かない形。レビュー 高-1 を含む） |
| `machine-check-count-mismatch-three-places` | **部分解消**（3 か所のうち 2 か所） | `AGENTS.md` §8 と `rules-machine-checks.md` は本数を書かない形にし、表を 20 本へそろえた。**残りは playbook §4.62.3 の「6 本」で、`M46-03` で直す**（指示書 §2.1） |
| `debug-tag-tests-not-in-ci` | **部分解消**（手順側だけ） | 段 (ii) で `make test-go-debug` を回す形にした（§1-1）。**CI（`pr-checks.yml`）は変えていない**（指示書 §1.3）。**⇒ 残り＝CI に `-tags=debug` の実行を足すか。足す場合も、`!debug` のファイルを見るため既存の `go test ./...` は残す** |

### §4-4 新規登録の候補

| スラッグ（案） | 何が起きるか | 根拠 | 割付の候補 |
|---|---|---|---|
| `work-map-marker-unchecked` | 製造 CLI 4 本の `<!-- WORK-MAP -->` 節が消えても、どの検査も赤くならない（同型の `COMPLETION-REPORT-MD-EMPHASIS` などは検査を持つ） | `scripts/check-completion-report-md-emphasis.sh:76-79` の対象配列の型 | 改善レーン（既存の検査にマーカーを 1 つ足す） |
| `work-map-tools-not-in-allow` | `bash scripts/e2e-specs-for-route.sh` が `.claude/settings.json` の allow に無く、承認プロンプトが出る（レビュー 低-4）。**★訂正（2026-09-23）: `make test-web-related` は `Bash(make:*)` で allow 済み。既存の `bash scripts/check-*.sh` も allow に無く、扱いは同じである。⇒ 優先度は低い** | `.claude/settings.json` | 開発者の判断（任意） |
| ~~`memo-someday-git-text-check`~~ | **取り下げ**（開発者回答 2026-09-23）。`memo_someday_cleanup.md` L206 の「commit / merge 等は開発者が行う」は**意図的な制限**である（Memo_Someday は開発者の持ち物であり、許可なしに AI に触らせない） | — | **登録不要** |
| `pnpm-version-doc-vs-runtime` | 実体の pnpm は 10.33.0、`packageManager` と `rules-commands-and-env.md` は 9.13（`M46-RESEARCH-01` §0.4）。`pnpm exec` の入口は影響を受けない | `web/package.json` の `packageManager` | 開発者の判断（版を固定するか＝`AGENTS.md` §6） |

---

## §5 参考（触れていない＝不変の証跡）

- `git diff --stat 67fcf0c -- internal cmd web migrations character_data docs/design .github go.mod` は空。
- `docs/handover/design-instruction-playbook.md`・`followup-backlog.md`・`retrospective-*.md` の差分は 0。
- `Makefile` の既存ターゲットの差分は 0（`test-web-related` の追加と `.PHONY` への 1 語だけ）。
- `_wt` 版 4 本（`.claude/commands/*_wt.md`）の差分は 0。
- `AGENTS.md` は節を足していない（§5 に 1 行、§8 は 1 行の書き換え）。

---

## §6 CHANGE 起票のたたき台

**なし**（`SUPP-001` §5.5 と設計書本体には触れていない）。マイグレの新規作成も無い。

---

## §7 教訓（retrospective 行き）

**親は本節を読まなくてよい**（宛先は `retrospective-log` へのバッチ反映。実施者は設計担当）。

1. **否定形の走査を直した後、是正の説明文そのものが走査語を含んでいて、走査が赤のままになった。**
   - 例: 「写していた『コミット系のみ』は古い」と書くと、走査語「コミット系のみ」に当たる。
   - **⇒ 撤回した語を否定形の走査で消すときは、説明文で撤回した語を引用しない。**
   - `grep` を回し直して 0 件を確かめるまでが是正である。
2. **`vitest related` は、1 件も当たらないとき EXIT=0 で終わる。**
   - パスの基点（`web/` の有無）を間違えただけで偽の緑になる。
   - **⇒ 絞り込みの入口を足すときは「1 件も当たらない」入力で赤になることを確かめる。**
   - これは `e2e-only` の「P が空なら落とす」と同じ型である。
3. **ビルドタグの上位集合は、テストの集合では成り立っても、コンパイルの集合では成り立たない**（`//go:build !debug`）。
   - **⇒ 「A は B の上位集合だから B は要らない」と書く前に、否定のビルド制約を `grep` する。**
