# 改善レーン 束 C 完了報告 — ルールと AI 設定面

| 項目 | 内容 |
|------|------|
| 作業 ID | 改善レーン 束 C |
| 実施日 | 2026-09-21 |
| 源泉 | `docs/handover/session-prompts/20260921-improvement-lane-c-rules-and-agents.md` v1.0.0（`D-929`） |
| ブランチ | `claude/inspiring-faraday-y8io6y` |
| コミット | `ad9efb9`（C-4） ／ `0bef0f3`（C-3 段 A） |
| 実行環境 | Claude Code on the web（クラウド実行）・Claude Code **2.1.278** |
| どこまで進んだか | **5 段のうち C-1 / C-2 / C-4 / C-5 を完了、C-3 は段 A を完了して段 B を次の手番へ送った**（§8 参照） |

---

## 0. 要旨

- **設計卓が §0.1 に書いた前提 3 件のうち 2 件が誤りだった。**`.codex/` も `codex/README.md` も実在し、`AGENTS.md` の参照 4 件はどれも dead ではなかった。**⇒ 「実体が無いところから作る」という見積もりは成立しない。**
- **`AGENTS.md` 対応は実機で効くことを確認した**。変更前後で対照を取り、`@AGENTS.md` インポートが実際に展開されることを確かめた（§3）。
- **コマンド名の短縮は「改名」ではなく「エイリアス追加」で実現した**。改名は機械的に不可能だったため（§5）。
- **`CLAUDE.md` §7 / §10 の Git 権限の記述には触れていない**（束 A との約束。§7 参照）。
- **`docs/handover/followup-backlog.md` は 1 文字も編集していない**（`D-838`）。更新候補は §9 に列挙した。

---

## 1. C-1 実査の結果（3 件）

### 1-1. `AGENTS.md` が参照する `.codex/` は存在するか → **存在する**

```
$ find .codex -type f | sort
.codex/config.toml
.codex/hooks.json
.codex/rules/default.rules
```

**⇒ 設計卓の実査結果**（「`ls .codex` が `No such file or directory`」）**は再現しなかった。**

あわせて `AGENTS.md` が参照していた 4 箇所の到達先を全数確認した。

| 参照先 | 実在 |
|---|---|
| `.codex/rules` | **在る** |
| `.codex/hooks.json` | **在る** |
| `.codex/`（一般） | **在る** |
| `.agents/skills/tacpendium-manufacturing-workflow/SKILL.md` | **在る** |

`bash scripts/check-doc-refs.sh` も **変更前の時点で「dead reference なし」** を返していた。**⇒ §0.1 の「4 件とも dead reference である」は誤りである。**

### 1-2. `codex/README.md` は存在するか → **存在する。設計卓はパスを取り違えていた**

- `docs/human-notes/codex/README.md` → **無い**（設計卓の実査どおり）
- **`human-notes/codex/README.md`（リポジトリ直下）→ 在る。217 行。**

**★`.claude/commands/sync_codex_config.md` が名指ししているのは後者である。**同ファイル L2 / L9 / L31 / L33 の逐語はいずれも `human-notes/codex/README.md` で、`docs/` 接頭辞は付いていない。**⇒ 正本は最初から在った。**

### 1-3. Claude Code は `AGENTS.md` に対応しているか → **対応している。実機で確認した**

| 確認項目 | 結果 |
|---|---|
| 版 | `claude --version` → **2.1.278。**公式の native 対応要件は **2.1.277 以上**。**⇒ 満たす** |
| `CLAUDE.md` と `AGENTS.md` が両方あるときどちらが読まれるか | **`CLAUDE.md` だけが読まれる**（§3 の対照実験の「変更前」） |
| `@AGENTS.md` インポート記法は効くか | **効く**（§3 の「変更後」） |

**一次情報**: `https://code.claude.com/docs/en/memory.md`（参照日 2026-09-21）。逐語 —

> Claude reads `AGENTS.md` only when you have no `CLAUDE.md` in your working directory or above it.

> When Claude isn't reading your `AGENTS.md` directly, you can still keep it as the one file every tool shares by putting an `@AGENTS.md` import in a `CLAUDE.md` next to it.

**⇒ 開発者の意図した 3 段のうち (1)(2) は公式が推奨するパターンそのものである。**

---

## 2. C-2 カスタムコマンドの肥大チェック（測るだけ・削っていない）

### 2-1. 件数と行数

`.claude/commands/` は **平置き 33 件 ＋ `old/` 1 件 = 34 件**、**合計 5440 行**。投入プロンプトの「34 件（`old/` を除く）」は `old/` 込みの数だった。

| 行数 | コマンド | | 行数 | コマンド |
|---:|---|---|---:|---|
| 468 | `implement_plan_full` | | 232 | `precheck_seed_data` |
| 445 | `next_milestone_kit` | | 190 | `docs_to_html` |
| 426 | `next_phase_kit` | | 166 | `add_e2e_spec` |
| 426 | `cleanup_docs` | | 163 | `design_handover_report` |
| 337 | `old/resume_milestone_kit` | | 152 | `prompt-refine` |
| 314 | `implement_plan` | | 116 | `retrospective-digest-update` |
| 277 | `update_progress_summary` | | 108 | `create_command` |
| 267 | `incorporate_plan` | | 84 | `sync_codex_config` |
| 256 | `research_plan` | | 62 | `audit_resource_delta` |
| 248 | `review_plan` | | 15〜54 | 残り 14 件 |
| 236 | `memo_someday_cleanup` | | | |

### 2-2. 判定軸 —— **行数ではなく「同じことが何度書いてあるか」で見た**

設計卓の推しを採った。根拠は計測点 `M-196`＝同じ禁止を 5 箇所へ重ねて書き、覆ったとき 5 箇所が同時に腐った、という先例である。

**実測（40 文字以上の行を、逐語一致で突き合わせた）**:

| 指標 | 値 |
|---|---:|
| 2 ファイル以上に逐語で現れる異なり行 | **200 行** |
| それが占める延べ行数 | **518 行**（全 5440 行の **約 9.5%**） |
| 製造 CLI 4 本の間だけで重なる異なり行 | **115 行** |

規則の語による重複（何ファイルに現れるか / 延べ何回か）:

| 語 | ファイル数 | 延べ |
|---|---:|---:|
| `Plan Mode` | 11 | 108 |
| `progress-log` | 12 | 63 |
| `worktree` | 9 | 67 |
| `完了報告` | 8 | 83 |
| `followup-backlog` | 9 | 22 |
| `設計伝達レポート` | 6 | 14 |
| `停止規律` | 4 | 11 |
| `check-md-emphasis` | 4 | 8 |

### 2-3. `implement_plan_full` の節別分析（開発者が名指し）

本体 450 行。**各節が他コマンドとどれだけ逐語で重なっているか**を測った。

| 行数 | 他コマンドと重複 | 重複率 | 節 |
|---:|---:|---:|---|
| **112** | 37 | **97%** | 引数バリデーション |
| **66** | 24 | **100%** | 全数テストの合否は、パイプを挟まずに判定する |
| 42 | 6 | 37% | Phase D-0: 完了報告の常設項目 |
| **28** | 8 | 72% | Phase D: 記録 |
| 27 | 0 | 0% | 作業手順（レビュー） |
| 25 | 8 | 66% | Phase A 補足: 新規ファイルの同名確認 |
| 21 | 5 | 62% | Phase A: 実装 |
| **20** | 8 | 88% | 完了時: 閉じない強調の自己検査 |
| **18** | 8 | **100%** | ステップ4: パスの導出 |
| 16 | 7 | 77% | 停止規律 |
| 15 | 0 | 0% | Phase B / Phase C |
| 12 | 0 | 0% | 優先度の較正 |

### 2-4. 削れる候補と根拠（**削っていない。判断は開発者へ**）

**★★★先に言うべきこと —— 重複の一部は検査が意図的に要求している。**

| 節 | 削ってよいか | 根拠 |
|---|---|---|
| 停止規律（16 行） | **削ってはいけない** | `scripts/check-stop-discipline.sh` の `TEMPLATE_FILES` が `implement_plan_full.md` / `incorporate_plan.md` / `review_plan.md` / `CLAUDE.md` の各々にマーカー `<!-- STOP-DISCIPLINE -->` の在中を要求する |
| 閉じない強調の自己検査（20 行） | **削ってはいけない** | `scripts/check-completion-report-md-emphasis.sh` が製造 CLI **4 本**に `<!-- COMPLETION-REPORT-MD-EMPHASIS -->` を要求する |

**⇒ 「重複しているから削る」を機械的に当てると、この 2 節で検査が赤くなる**。重複が意図的な冗長化である場合を弁別する必要がある。

**マーカー非依存で、かつ重複率が高い削減候補**:

| # | 候補 | 行数 | 重複率 | 提案 |
|---|---|---:|---:|---|
| 1 | **引数バリデーション**（ステップ1〜3-2） | 112 | 97% | **最大の候補。**`implement_plan` / `research_plan` / `review_plan` / `incorporate_plan` とほぼ同一。共通手順として 1 本へ切り出し、各コマンドは「`.claude/commands/_shared/argument-validation.md` に従う」の 1 行で参照する |
| 2 | **全数テストの合否はパイプを挟まずに判定する** | 66 | 100% | 同上。`D-881` 由来の規則で、4 本すべてに逐語で入っている |
| 3 | **ステップ4: パスの導出** | 18 | 100% | 同上。候補 1 と一体で切り出せる |

**3 件で 196 行 / 450 行 = 約 44%**。4 本の製造 CLI 全体では、同じ切り出しで **延べ 400 行前後**が減る見込み。

> **★ただし切り出しには前提がある** —— `scripts/check-progress-log-index.sh` ／ `check-completion-report-md-emphasis.sh` ／ `check-stop-discipline.sh` の 3 本が `.claude/commands/implement_plan.md` 等を**パスでハードコード**している。切り出し先のファイルを検査対象に入れるかどうかは `scripts/` を触れる手番の判断になる。**⇒ 本束では提案に留めた。**

---

## 3. C-3 段 A —— `AGENTS.md` を正本にした（実機で対照を取った）

### 3-1. 実機の対照実験

同一の問いを、変更の前後で `claude -p` に投げた。

**変更前**:

```
$ claude -p 'いま読み込まれているプロジェクト指示の中に「Codex-specific compatibility rules」という語は
             含まれていますか。「はい」か「いいえ」の一語だけで答えてください。ファイルは一切読まないでください。'
いいえ
```

**変更後**:

```
$ claude -p 'いま読み込まれているプロジェクト指示の中に「Codex-specific compatibility rules」または
             「Codex 固有の補足」という語は含まれていますか。また §4 コーディング規約 Go の最初の箇条書きを
             逐語で答えてください。ファイルは一切読まず、読み込み済みの指示だけから答えてください。'
はい、含まれています。AGENTS.md §13 の見出しが「Codex 固有の補足」です
（「Codex-specific compatibility rules」という英語表現そのものは含まれていません）。

§4 コーディング規約 Go の最初の箇条書きを逐語で:

> [Effective Go](https://go.dev/doc/effective_go) 準拠
```

**⇒ `@AGENTS.md` インポートは実際に効いている。**`AGENTS.md` の本文が起動時に展開され、§4 の逐語まで引ける。

### 3-2. やったこと

| ファイル | 変更 |
|---|---|
| `AGENTS.md` | 現 `CLAUDE.md` の **§1〜§12 を逐語で引き継ぎ**、Codex 固有の補足を **§13** として足した。**511 行** |
| `CLAUDE.md` | **49 行のポインタへ縮めた。**`@AGENTS.md` ＋ 残置 3 点のみ |
| `human-notes/codex/README.md` | 正本表・二重管理の範囲・同期トリガー表・運用方針を**反転** |
| `.claude/commands/sync_codex_config.md` | `AGENTS.md` は同期**先**ではなく同期**元**である旨へ更新 |

### 3-3. ★節番号を 1 つも動かしていない —— **`CLAUDE.md §` 参照の実測値**

投入プロンプト C-3 の 4 が求めた計測である。

```
$ grep -rn "CLAUDE\.md *§" --include="*.md" --include="*.txt" --include="*.sh" \
      --include="*.json" --include="*.html" . | grep -v "^\./\.git/" | wc -l
754
```

**754 箇所 / 293 ファイル**。節別の内訳:

| 節 | 件数 | | 節 | 件数 |
|---|---:|---|---|---:|
| §4 | **212** | | §7 | 25 |
| §10.X | **164** | | §2 | 21 |
| §8 | 85 | | §10.Y | 9 |
| §10 | 76 | | §1 | 9 |
| §9 | 52 | | §3 | 6 |
| §5 | 51 | | §1.5 / §8.3 / §11 / §12 | 各 1〜2 |
| §6 | 46 | | | |

**★大半は書き換えられない歴史記録である** —— `docs/progress/` の完了報告・レビュー報告は、書き換えない前提の記録である（`CLAUDE.md` §8 ／ `check-md-emphasis.sh` の注記と同じ理由）。

**⇒ 番号を張り替える案は採らなかった。§1〜§12 を凍結し、`AGENTS.md` へ逐語で引き継いだ。**`AGENTS.md` の冒頭に「節番号は凍結されている」と明記してある。

### 3-4. ★`CLAUDE.md` に残した 3 点と、その理由

| 残したもの | なぜ残したか |
|---|---|
| `@AGENTS.md` インポート行 | `CLAUDE.md` が在ると Claude Code は `AGENTS.md` を直接読まない仕様のため、橋渡しが要る |
| 停止規律のポインタ ＋ `<!-- STOP-DISCIPLINE -->` マーカー | **`scripts/check-stop-discipline.sh` L39-44 の `TEMPLATE_FILES` が `CLAUDE.md` を名指しし、マーカーの在中を要求する。**本束は `scripts/` を触れないため、検査側へ `AGENTS.md` を足す追随は別手番になる。**⇒ 本文は `AGENTS.md` §9 に置き、ポインタで通した** |
| §7 の Git 権限段落 ／ §10 の Git 操作節（**逐語のまま**） | **束 A との約束**（§7 参照） |

---

## 4. C-3 段 B —— 次の手番へ送った

**分割方式は「オンデマンド・ポインタ方式」に確定している**（開発者判断・2026-09-21）。`@import` を採らなかった理由は 2 つある。

1. **文脈量が減らない。**公式ドキュメントの逐語 — "Imported files are expanded and loaded into context at launch alongside the CLAUDE.md that references them."（`https://code.claude.com/docs/en/memory.md`・参照 2026-09-21）**⇒ `@import` で割っても起動時に全部展開されるため、開発者の「肥大化を繰り返している」への答えにならない。**
2. **Codex が読まない。**`human-notes/codex/README.md` §3 の注記のとおり、Codex は `.claude/rules/*.md` も `web/CLAUDE.md` も読まない。既存 followup `web-claude-md-codex-invisibility` と同じ型になる。

**⇒ 普通の相対パス参照 ＋「◯◯を触る前に読むこと」の 1 行**という形が確定案である（既存の `remote_ops` ／ `docs/process/remote-ops.md` と同じ型）。

### 4-1. 送った理由（2 つ）

1. **`docs/rules/` はどの既存の型にも当たらない新種のディレクトリであり、`CLAUDE.md` §10.Y が開発者の承認を要求する。**`bash scripts/check-doc-inventory.sh --list-allow` の TYPES 19 件・例外 17 件のいずれにも当たらない。**しかも同検査は docs 直下 4 ディレクトリ**（`handover` / `process` / `progress` / `instructions`）**しか走査しないため、`docs/rules/` を作っても在庫検査から見えない。**
2. **段 A で既に `check-doc-refs.sh` の走査から規約本文が外れており、分割すると未走査面がさらに広がる**（§9 の新規 followup 候補 (a)）。**⇒ その穴を塞ぐのは `scripts/` を触れる手番であり、分割はその後に回すほうが安い。**

### 4-2. 分割の具体案（**実施していない。判断は開発者へ**）

**分割の軸＝「毎ターン要るか / 触る面に入ったときだけ要るか」**。開発者の指定「工程や触れる機能等ごと」を、文脈量が実際に減る形へ具体化したものである。

| 新ファイル | 移す元 | 行数の目安 | `AGENTS.md` 側に残すもの |
|---|---|---:|---|
| `docs/rules/machine-checks.md` | §8「常設の機械検査（まとめ）」の表と注記 | 約 40 | §8 の見出しと参照優先順位 ＋「検査表は `docs/rules/machine-checks.md`。迷ったら回す」の 2 行 |
| `docs/rules/dependency-policy.md` | §6 依存ライブラリ追加ポリシー全体 | 約 37 | §6 の見出し ＋「新規依存・版固定・indirect→direct 昇格は必ず開発者へ提案」の 1 行 |
| `docs/rules/commands-and-env.md` | §11 実行環境・コマンド | 約 45 | §11 の見出し ＋ 頻用 4 コマンドと「E2E の絞り込みは `make e2e-only P=...`」だけ |

**分割しない節**: §4 コーディング規約 ／ §9 協同方針 ／ §10 禁止事項。**毎ターン要るためである。**§4 は 212 箇所、§10.X は 164 箇所から参照される最重要節でもある。

**⇒ 3 本で `AGENTS.md` が約 120 行減る見込み。節の見出しと番号は残すので、754 箇所の参照は 1 つも壊れない。**

---

## 5. C-4 コマンド名の短縮 —— **改名せずエイリアスを足した**

### 5-1. ★改名が不可能であることの実測

**`scripts/` 配下 5 本が `.claude/commands/*.md` をパスでハードコードしている。**

| スクリプト | 行 | ハードコードしているもの |
|---|---|---|
| `check-progress-log-index.sh` | L59-61 | `implement_plan.md` / `implement_plan_full.md` / `incorporate_plan.md` |
| `check-completion-report-md-emphasis.sh` | L76-79 | 上記 ＋ `review_plan.md` |
| `check-stop-discipline.sh` | L41-43 | `review_plan.md` / `incorporate_plan.md` / `implement_plan_full.md` |
| `check-md-emphasis.sh` | コメント | brace 展開形 |
| `check-doc-refs.sh` | ALLOW 表 | 理由文字列 |

**⇒ 改名すれば即座に 3 本が赤くなる。ところが本束は `scripts/` を触れない**（束 B の射程）。

### 5-2. ★旧名の使用箇所の実測（C-4.3 の問い）

| 名前 | 延べ | ファイル | `.claude/` | `docs/` | `scripts/` | その他 |
|---|---:|---:|---:|---:|---:|---:|
| `implement_plan_full` | **272** | 193 | 8 | 256 | 4 | 4 |
| `review_plan` | 91 | 48 | 11 | 73 | 4 | 3 |
| `implement_plan` | 86 | 41 | 12 | 63 | 7 | 4 |
| `incorporate_plan` | 78 | 38 | 15 | 55 | 4 | 4 |
| `research_plan` | 43 | 24 | 13 | 24 | 2 | 4 |
| `*_wt` 5 本 | 55 | 41 | 0 | 40 | 0 | 15 |
| **合計** | **625** | **221** | | | | |

**⇒ `docs/` 側の大半は日付つきの完了報告・レビュー報告であり、当時何を回したかの記録である。書き換えてはいけない。**

### 5-3. 決めたこと —— **猶予も一斉切替も要らない**

**旧名は 1 つも消さない。短縮は追加であって置換ではない。**

**⇒ 他セッションの投入プロンプト・手順書・625 箇所の歴史記録はすべて有効なまま**。前回の改名が未検証のまま残っている followup `codex-skill-rename-unverified` と同じ型の問題も起きない。

### 5-4. ★命名の規約（1 行）

> **短縮エイリアスは英小文字 3〜4 文字。正式名の語頭字を基本とし、既存コマンドと語頭字が衝突する場合だけ綴りを足す。正式名のファイルは残し、短縮側は基底を Read して従う薄いラッパーにする。**

**束 D が後の手番で足す `audit_scale_health` に当てると `ash` になる**。**★`audit_*` 族に例外は作らない** —— 例外を作る根拠が無いためである。現状の `audit_resource_delta`（20 字）／ `audit_validation_coverage`（25 字）も同じ規約で短縮できる（`ard` / `avc`）が、**開発者が名指ししなかったので本手番では作っていない**。

**衝突の実例**: `research_plan` と `review_plan` は語頭字が同じ `rp` になる。**⇒ 前者を `rsch` とした。**

### 5-5. 追加した 5 本（開発者指定）

| 正式名 | 短縮 | 字数 |
|---|---|---|
| `implement_plan_full` | **`ipf`** | 19 → 3 |
| `research_plan` | **`rsch`** | 13 → 4 |
| `memo_someday_cleanup` | **`memo`** | 20 → 4 |
| `regen_code_facts` | **`rcf`** | 16 → 3 |
| `regen_docs_map` | **`rdm`** | 14 → 3 |

**★実装方式**: リポジトリにコミットする `.claude/commands/<短縮名>.md`。**端末エイリアス**（`scripts/list-commands.sh` の `cmds`）**ではなくコマンドファイルにしたのは、Claude Code on the web / クラウド実行でも効かせるため**（開発者要求）。**本セッション自身がクラウド実行であり、作成直後に 5 本ともスキル一覧へ登録されたことを確認している。**

**★`ipf` だけは基底の `argument-hint` と `allowed-tools` を逐語で写した**。写さないとエイリアス側だけ権限が緩くなるためである。他の 4 本は基底が `description` しか持たない。

**★本文は複製していない**。各ラッパーは 9〜11 行で、基底を Read して従う旨だけを書いてある（`M-196` の型を持ち込まないため）。

### 5-6. 追随させた 4 面

| 面 | 何をしたか |
|---|---|
| `docs/human-notes/custom-commands.md` | 「短縮エイリアス」節を新設し、起動行 5 本と命名規約を掲載。**`check-derived-docs.sh` は掲載差分 0 / 実体 39 件** |
| `.agents/skills/tacpendium-manufacturing-workflow/SKILL.md` | `ipf` / `rsch` を frontmatter `description`・正規化ステップ 2・許可一覧へ。**`memo` / `rcf` / `rdm` は製造ワークフローではないので入れていない**（README §1 の担当範囲） |
| `human-notes/codex/README.md` | §2 製造ワークフロー一覧へ `ipf` / `rsch`、および短縮エイリアスの扱いの補足 |
| `.claude/commands/sync_command_catalog.md` | **ステップ 2 の掲載確認を部分一致から行頭完全一致へ是正**（下記） |

**★`sync_command_catalog.md` の穴を塞いだ**。旧手順は `grep -F "/<n>"` の**部分一致**だった。**⇒ 短縮名 `memo` は `memo_someday_cleanup` の起動行に当たるため、`/memo` の掲載が無くても「掲載済み」と誤判定する**。実測:

```
部分一致（旧）: 2 件ヒット   ← memo_someday_cleanup の行にも当たる
完全一致（新）: 1 件ヒット
```

正本である `scripts/check-derived-docs.sh` の `catalog_gap()` は完全集合比較なので取りこぼさない。**⇒ 手順書側だけが緩い状態だった。**

**★`.codex/` 配下は変更不要だった** —— `config.toml` / `hooks.json` / `rules/default.rules` の 3 ファイルとも、コマンド名を 1 つも含まない（実測）。

---

## 6. C-5 Codex 側

### 6-1. dead reference の是正 → **不要だった**

§1-1 のとおり、`AGENTS.md` の `.codex/` 参照 4 件はすべて生きていた。**⇒ 「実体を作るか、参照を外すかの 2 択」は発生しない。**

**★ただし `AGENTS.md` の性格そのものが変わったので、そこは直した**。旧 `AGENTS.md` は自ら「`CLAUDE.md` is the shared, canonical project instruction document」と名乗る Codex 向けの薄い派生物だった（2286 バイト）。段 A でこれを正本へ反転させ、Codex 固有の記述は §13 へ集約した。

### 6-2. Codex の web 接続（調査のみ）—— **★一次情報に到達できなかった**

**本セッションの egress プロキシが OpenAI 側のドメインをすべてブロックする**。実測（2026-09-21）:

| URL | 結果 |
|---|---|
| `https://developers.openai.com/codex/cloud` | **EGRESS_BLOCKED / http=000** |
| `https://chatgpt.com/codex` | **http=000** |
| `https://platform.openai.com/docs` | **http=000** |
| `https://openai.com/index/introducing-codex/` | **http=000** |
| `https://agents.md/` | **EGRESS_BLOCKED / http=000** |

**到達できた一次情報**（OpenAI 公式リポジトリ `openai/codex`・参照日 2026-09-21）:

| URL | 得られたもの |
|---|---|
| `https://raw.githubusercontent.com/openai/codex/main/README.md` | 逐語「If you are looking for the cloud-based agent from OpenAI, Codex Web, go to chatgpt.com/codex.」 |
| `https://raw.githubusercontent.com/openai/codex/main/docs/install.md` | 動作要件＝macOS 12+ / Ubuntu 20.04+ / Debian 10+ / Windows 11 は **WSL2 経由**、RAM 4GB 最小・8GB 推奨、Git 2.23+ |
| `https://raw.githubusercontent.com/openai/codex/main/docs/config.md` | **`allow_managed_hooks_only = true` を `requirements.toml` に置くと、user / project / session のフック設定が無視される。**`config.toml` に置いても効かない |
| `https://raw.githubusercontent.com/openai/codex/main/docs/getting-started.md` / `sandbox.md` | **実体は `developers.openai.com` へのリンクのみのスタブ。⇒ 内容は取れない** |

**★★★重要 —— `openai/codex` リポジトリの `docs/` は現在ほぼスタブ化しており、実体は `developers.openai.com` にある。そこが本環境からブロックされている。⇒ 接続手順の一次情報は本セッションでは取得できない。二次情報を一次情報として書かないという指定に従い、埋めずに残す。**

**⇒ 開発者が `chatgpt.com/codex` 側で確認する項目**（本セッションでは確かめられなかった）:

1. 必要なアカウント / プラン、および GitHub 連携時に要求される権限の範囲
2. リポジトリ選択の単位（個人アカウント / Organization の別）
3. クラウド環境のセットアップスクリプトとネットワークアクセスの設定欄
4. シークレット / 環境変数の渡しかた

### 6-3. ★リポジトリ側の準備（**これは本セッションで確定できた**）

Web からの情報が無くても、**リポジトリ側で先に要るものは実査で確定できる**。

| # | 項目 | 状態 |
|---|---|---|
| 1 | **`AGENTS.md` がクラウド Codex の入口になる** | **★段 A で解決した。**以前の `AGENTS.md` は 2286 バイトの薄い入口で、本文は `CLAUDE.md` 側にあった。**⇒ クラウド Codex は `AGENTS.md` しか確実には読まないため、規約の大半が届かない状態だった。段 A で §1〜§13 の全文が `AGENTS.md` に入ったので、いま接続すれば規約が全部届く** |
| 2 | **セットアップスクリプトの中身** | `.claude/hooks/session-start.sh` が**クリーンなクローン直後に欠ける 3 件**を冪等に揃えている ——(a) `markdown-it-py`（`check-md-emphasis.sh` の前提）／(b) `govulncheck` **v1.1.4**（`/app_build_check` の CVE 検査）／(c) `web/node_modules`。**⇒ この 3 件がそのままクラウド Codex のセットアップスクリプトの中身になる**。加えて Go 1.26.4+ と pnpm 9.13 |
| 3 | **ネットワークアクセス** | `.codex/config.toml` は `[sandbox_workspace_write] network_access = false`。**これはローカル CLI の設定であり、クラウド環境は別に設定欄を持つ。⇒ 上記セットアップは pip / go install / pnpm install でネットワークへ出るため、クラウド側では取得を許可する必要がある** |
| 4 | **認証情報をコミットしない担保** | `.gitignore` L48-55 が `.codex/auth.json` / `history.jsonl` / `log/` / `sessions/` / `*.sqlite*` を除外済み（`!.codex/config.toml` で config だけ追跡）。**⇒ 追加の作業は無い** |
| 5 | **フック** | `.codex/hooks.json` は 2026-08-12 に Codex 0.147.0 の app-server API で生成した native envelope 形式で、`PreToolUse` のブロックと `PostToolUse` の指摘を実セッションで確認済み（`human-notes/codex/README.md` §5 の囲み）。**★クラウド側で `allow_managed_hooks_only` が効いていると project hook が無視される**（6-2 の一次情報）**⇒ 接続後に `/hooks` で 5 件が enabled か確認すること** |

---

## 7. ★束 A との約束を守っていること

**`CLAUDE.md` §7 の Git 権限段落と §10「Git 操作」節には触れていない。**

- **逐語のまま** `CLAUDE.md` に残してある（`AGENTS.md` へ移していない）。
- `AGENTS.md` 側の §7 / §10 には**本文を置かず**、「本文は `CLAUDE.md` に残してある。別束の着地後に設計卓が移す」というポインタだけを置いた。
- 文面は 1 文字も書き換えていない。

**検証**:

```
$ git show 0bef0f3:CLAUDE.md | grep -c '^\*\*許可される Git 操作はコミット系のみ\*\*'
1
$ git show 0bef0f3:CLAUDE.md | grep -c '^### Git 操作(機械強制あり'
1
```

**★`scripts/public-snapshot-manifest.txt` は `CLAUDE.md` と `AGENTS.md` を両方 ALLOW 済み**（L90-91）**なので、公開スナップショットの許可リストは変更不要だった**（かつ `scripts/` は触れない）。

---

## 8. どこで止まったか

| 段 | 状態 |
|---|---|
| **C-1** 実査 3 件 | **完了**。2 件で設計卓の前提を訂正した |
| **C-2** 肥大チェック | **完了**。測定・判定軸・削減候補まで。**削っていない** |
| **C-3** ルール分割 ＋ `AGENTS.md` 正本化 | **段 A 完了**（正本化 ＋ `@AGENTS.md` 化・実機検証済み）。**段 B**（分割）**は開発者判断により次の手番へ** |
| **C-4** コマンド名の短縮 | **完了**。エイリアス 5 本 ＋ 4 面の追随 |
| **C-5** Codex 側 | **完了。**dead reference は元から無かった。web 接続は**一次情報に到達できず**、リポジトリ側の準備だけ確定した |

**★触っていないもの**: `scripts/**` ／ `docs/process/**` ／ `docs/design/**` ／ `docs/handover/followup-backlog.md` ／ `.claude/settings.json` ／ `.codex/**` ／ `web/CLAUDE.md`。

---

## 9. `followup-backlog.md` の更新候補

**★本ファイルは 1 文字も編集していない**（`D-838`。製造は設計伝達レポート §4 へ原稿を書く運用だが、本手番は改善レーンのため完了報告へ列挙する）。

### 9-1. 既存行の更新候補

| ID | どうするか |
|---|---|
| **`claude-md-to-agents-md-unification`**（§DR） | **段 1・段 2 を実施済みへ更新**。設計卓の推し（「段 1＝`AGENTS.md` を正本にし、`CLAUDE.md` は 1 行のポインタとして残す。巻き戻せる」）どおりに着地した。**★段 3**（`CLAUDE.md` 削除）**の前提として 1 件追記したい** —— **`web/CLAUDE.md` が在ると、`web/` 配下で作業するとき `AGENTS.md` が読まれなくなる**（公式の precedence＝「`AGENTS.md` を読むのは、作業ディレクトリとその上位に `CLAUDE.md` が無いときだけ」）。**⇒ 段 3 は root `CLAUDE.md` を消すだけでは完結せず、`web/CLAUDE.md` の扱いを同時に決める必要がある**。あわせて「様子見の終了条件」は本手番では決めていない（設計卓の起票事項） |
| **`codex-skill-rename-unverified`**（§BM） | **据え置き。悪化していない**。★改名を 1 件もしていないため、本手番は同 followup の対象を増やしていない。**⇒ ただし `SKILL.md` と `human-notes/codex/README.md` を編集したので、`/sync_codex_config` 未実行の状態は継続する**。次に Codex を起動する手番で `/sync_codex_config` を回し、`ipf` / `rsch` が Codex 側で解決するかを実機で確かめること |
| **`web-claude-md-codex-invisibility`** | **段 B の設計根拠として参照した**。分割方式を `@import` ではなくオンデマンド・ポインタにしたのは、この行と同じ型を再生産しないため。**状態の変更は無い** |

### 9-2. 新規の起票候補（**本束では塞げない。いずれも `scripts/` を触れる手番**）

| 候補 ID | 内容 |
|---|---|
| **`check-doc-refs-misses-agents-md`** | **★★★`scripts/check-doc-refs.sh` L165-168 の `TARGETS` は `CLAUDE.md` / `web/CLAUDE.md` / `.claude/rules/` / `.claude/commands/` に固定で、`AGENTS.md` を走査しない。⇒ 段 A で規約本文が `AGENTS.md` へ移ったため、規約本文の dead file reference 検査が実質的に外れた**。★これは `D-777` の一般形そのものである —— ファイルを動かすと宣言が黙って外れ、外れた先が既定なので他の検査は緑のまま。**★段 B を実施するなら `docs/rules/*.md` も同時に足す必要がある**。直す先は `scripts/` であり本束の射程外 |
| **`check-stop-discipline-targets-claude-md-only`** | `scripts/check-stop-discipline.sh` L39-44 の `TEMPLATE_FILES` が `CLAUDE.md` を名指しする。**⇒ いまは `CLAUDE.md` にマーカー付きのポインタを残して形式的に通している。**`AGENTS.md` を対象へ足せば、ポインタを消して `AGENTS.md` §9 一本にできる |
| **`settings-json-write-deny-rules-ineffective`** | **★副産物として観測した。**`claude -p` の起動時に次の警告が 4 件出る —— 逐語「Permission deny rule (.claude/settings.json): `Write(.env)` is not matched by file permission checks — only `Edit(path)` rules are. Use `Edit(.env)` instead」。対象＝`Write(.env)` / `Write(.env.*)` / `Write(./secrets/**)` / `Write(secrets/**)`。**⇒ 機密ファイルの書込 deny が効いていない可能性がある**（読取 deny は別ルール）。**★`.claude/settings.json` は束 A の射程なので本束では触っていない** |
| **`command-validation-block-duplicated-across-4-clis`** | §2-4 の削減候補 1〜3。**製造 CLI 4 本に引数バリデーション 112 行・全数テスト判定 66 行・パス導出 18 行が逐語で重複している。⇒ 共通手順として切り出せば延べ 400 行前後減る。**★ただし切り出し先を検査の対象へ入れるかは `scripts/` の判断が要る |

---

## 10. 検査結果

### 10-1. 投入プロンプトが指定した 5 本

（本節は **完了報告を書き終えた後にもう一度回した結果**である＝`D-890`。§10-3 に再実行の出力を貼る）

### 10-2. C-4 / C-3 の各手番で回した結果

| 検査 | C-4 後 | C-3 段 A 後 |
|---|---|---|
| `check-doc-refs.sh` | exit 0 / dead reference なし | exit 0 / dead reference なし |
| `check-derived-docs.sh` | exit 0 / `custom-commands.md` **掲載差分 0**（実体 39 件） | exit 0 / 同左 |
| `check-progress-log-index.sh` | exit 0 / 違反なし | exit 0 / 違反なし |
| `check-stop-discipline.sh` | exit 0 / 違反なし | exit 0 / 違反なし |
| `check-completion-report-md-emphasis.sh` | exit 0 / 違反なし | exit 0 / 違反なし |
| `check-md-emphasis.sh AGENTS.md` | — | exit 0 / 検出 0 行 |
| `check-md-emphasis.sh CLAUDE.md` | — | exit 0 / 検出 0 行 |
| `check-artifact-integrity.sh` | — | exit 0 / 違反なし（自己検査 20 件・生成物 4 件） |

### 10-3. 最終確認（完了報告と索引行を書いた後）

<!-- FINAL-CHECKS -->

**★完了報告と `progress-log` の索引行を書き終えた後に回した**（`D-890`）。

```
$ bash scripts/check-artifact-integrity.sh
  検査 20 件 / ALLOW 除外 1 件
結果: 違反なし
exit=0

$ bash scripts/check-md-emphasis.sh docs/progress/20260921-improvement-lane-c-completion-report.md
検出: 0 行(ファイル指定のためベースライン比較を行わない)
exit=0

$ bash scripts/check-doc-refs.sh
結果: dead reference なし(例示 8 件は ALLOW 表で除外。--list-allow で一覧)
exit=0

$ bash scripts/check-progress-log-index.sh
OK  検査した 125 件すべてが progress-log に現れる(ALLOW 除外 17 件)
結果: 違反なし
exit=0

$ bash scripts/check-derived-docs.sh
| docs/handover/code-facts.md    | 2 / 1082 件(0%) | ⚠ 陳腐化疑い(源泉が新しい) | /regen_code_facts |
| docs/handover/docs-map.md      | 再生成した → 差分 0            | ✅ 最新                     | - |
| docs/human-notes/custom-commands.md | 掲載差分 0(実体 39 件) | ✅ 最新(★掲載差分で判定) | - |
exit=0
```

**★`docs-map.md` は本手番で新しいファイルを 1 本足したため差分が出た。⇒ `bash scripts/generate-docs-map.sh` で再生成して解消した**（`docs/` しか読まないので本セッションで再生成できる）。

**★`code-facts.md` の「2 / 1082 件（0%）」は本手番の変更と無関係の既存の差分である。** 本束は実装ソース（`internal/` / `cmd/` / `web/src/`）を 1 バイトも触っていない。**⇒ 再生成は別手番でよい。**

**★`check-md-emphasis.sh` を `progress-log.md` に対してファイル引数モードで回すと 11 行の検出が出るが、すべて本手番より前の歴史記録の行である**（本手番が追記したブロックは 0 行）。**同書は常時走査の対象外であり、書いた本人が自分の新規ファイルだけを見る運用**（`D-775`）**に従った。**

---

*以上*
