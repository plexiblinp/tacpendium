# M43-04 完了報告：指示書の置き場の仕分け（フェーズ3 ・フェーズ4 をアーカイブへ移す）

| 項目 | 内容 |
|------|------|
| 指示書 | `docs/instructions/M43-04-instructions-archive-phase3-phase4.md` v1.0.0 |
| 実行 | `/ipf M43-04`（`implement_plan_full`）。Plan Mode で計画を提示し、**開発者が 2026-09-27 に承認**（§2 に逐語） |
| 着手基点 | `175cfa0`（ブランチ `claude/confident-curie-8hyhl5`） |
| 実施日 | 2026-09-27 |
| 段 | **段 (iii)**（文書だけ。§3.3-4 で `internal/` ・`web/src` ・`web/e2e` ・`cmd/` に `docs/instructions` の参照 0 件） |

---

## 1. 要約

- **292 本を移した（すべて改名 R100。中身の変更 0 行 ・削除 0 本）。** `phase3/` 91 本 ・`phase3/reviews/` 69 本 ・`phase4/`（新設）77 本 ・`phase4/reviews/`（新設）55 本。
- **直下に残るのは 41 本**（`M41`〜`M48` の 40 本 ＋ `phase5-overview.md`）、**`reviews/` 直下は 31 本**（すべて `M41` 以降）。`templates/` ・既存の `phase1/`〜`phase3/` の中身はそのまま。
- **現役の文書の参照を 3 行直した**（`AGENTS.md` ・`docs_to_html.md` ・`public-release-runbook.md`）。
- **開発者の決定により、製造コマンド 4 本の「置き場に依る記述」を直した**（X＝アーカイブの固定列挙を `phase{N}/` の形へ ／ Y＝解決結果の表に注記）。
- **歴史記録 ・`docs/design/` ・`phase5-overview.md` ・`followup-backlog.md` ・`docs-map.md` ・`scripts/` は触っていない。**

## 2. Plan の承認（指示書 §9.4 ・開発者の回答の逐語）

| 問い | 開発者の回答（逐語） |
|---|---|
| §9.4-1 移動一覧（phase3/ 91 ・phase3/reviews/ 69 ・phase4/ 77 ・phase4/reviews/ 55。規則外 0 件、`IMPROVE-01` は作成日 2026-08-18 で phase3） | 「この一覧で移す (Recommended)」 |
| 移動後に引数だけでは解決しなくなるコマンドの例示の扱い（1 回目） | 「どういう記載が問題になりますか？phase1やphase2とかはどうなっていますか？（それは例示に使われていない？）　定期的に古い資料はアーカイブ化するので、それが問題を起こす記載が残っているなら、修正が必要だとは思っていますが、まずは具体的な場所の提示と修正案をください。」 |
| 同（場所と X/Y/Z の分類 ・修正案を提示した後） | 「X と Y を直す (Recommended)」 |
| §9.4-2 行き先の同名 | 該当 0 件のため問わなかった |

- 引数 `M43-04` はステップ3-1 規則1で 1 件に解決した。解決の承認は Plan の承認で兼ねた。ステップ3-2 の実施済みチェックは 0 件。

## 3. DoD の充足（指示書 §7）

| DoD | 結果 | 根拠 |
|---|---|---|
| 7.1-1 直下と `reviews/` 直下にフェーズ3 ・4 のものが残っていない | ◎ | §4.3 |
| 7.1-2 中身が変わっていない ・消したファイルが無い | ◎ | §7（292 本すべて `R100`、`0 insertions / 0 deletions`） |
| 7.1-3 現役の参照が新パスを指す ・歴史記録を書き換えていない | ◎ | §5 ・§7（移動以外の変更は現役 7 ファイルだけ） |
| 7.2 段 (iii) の検査 | ◎ | §8 |
| 7.3 §10.Y（消さない） | ◎ | `D` 0 件 |
| 7.4 progress-log ・md-emphasis ・設計伝達レポート ・docs-map は再生成しない | ◎ | §10 |

## 4. 移動（§3.3-1 ・§3.3-2 ・§4.1）

### 4.1 分け方

- 規則＝番号 `M13`〜`M24` → フェーズ3、`M25`〜`M40` → フェーズ4、`M41` 以降は残す。`M14` は番号どおりフェーズ3。
- 番号で決まらないもの＝`IMPROVE-01` の 2 本だけ。作成日 2026-08-18（「M22 期」とヘッダにある）で **フェーズ3**。
- `phase3-overview.md` → `phase3/`、`phase4-overview.md` → `phase4/`。**どの規則にも当たらないもの 0 件。**
- 数えたコマンド（分類結果をファイルへ全量落として `wc -l`）:

```text
$ wc -l mv_p3.txt mv_p3r.txt mv_p4.txt mv_p4r.txt
  91 mv_p3.txt
  69 mv_p3r.txt
  77 mv_p4.txt
  55 mv_p4r.txt
 292 total
```

- 設計卓の下見（直下 89 ・76 ／ reviews 68 ・55）と一致した（上の数は `IMPROVE-01` と overview 2 本を含む）。

### 4.2 行き先の同名

- `phase3/` ・`phase3/reviews/` に対して移す 160 本を 1 本ずつ `[ -e ]` で照合し、**同名 0 件**。`phase4/` は着手時に存在しなかった。念のため `mv -n`（上書きしない）で移した。

### 4.3 移した後の直下

```text
$ cd docs/instructions
$ echo "top left:"; ls -p | grep -v / | wc -l; ls -p | grep -v / | grep -vE '^M(4[1-9])-|^phase5-overview' ; echo "rev left:"; ls reviews | wc -l; ls reviews | grep -vE '^M4[1-9]-'
top left:
41
rev left:
31
```

- 2 つの `grep -v` の出力が空＝直下は `M41`〜`M48` の 40 本と `phase5-overview.md` だけ、`reviews/` は `M4x` だけ。

### 4.4 移したファイルの一覧

- **`phase3/`（91）**: `M14-01-schema-cleanup`、`M14-02-import-pipeline-staged-removal`、`M14-03-distribution-seed`、`M14-03a-e2e-recovery-backfill`、`M14-03b-distribution-seed`、`M14-03c-ryu-reseed`、`M14-03d-second-wave-manon`、`M14-03e-third-wave-code-quality`、`M14-03f-fourth-wave-seed`、`M14-RESEARCH-01-distribution-fix-schema-cleanup-survey`、`M14-RESEARCH-02-findings-analysis`、`M14-RESEARCH-02-first-wave-roster`、`M14-RESEARCH-03-seed-wave-work-inventory`、`M14-overview`、`M19-01-setplay-suggestion-engine-and-ui`、`M19-02-suggestion-refinement`、`M19-03-setplay-condition-record`、`M19-04-frame-cost-columns`、`M19-04b-chain-cancel-and-derivations`、`M19-04c-data-corrections`、`M19-04d-integration-catchup`、`M19-05-consumption-side`、`M19-06-setup-result-filter`、`M19-07-bundled-setup-verified-conditions`、`M19-PHASE2-frame-cost-manual-input`、`M19-RESEARCH-01-setplay-suggestion-engine-poc`、`M19-RESEARCH-02-window-and-derived-move-survey`、`M19-RESEARCH-03-is-derived-semantics`、`M19-RESEARCH-04-addendum`、`M19-RESEARCH-04-csv-new-column-distribution`、`M19-overview`、`M20-01-initial-presets-three`、`M20-02-alias-generation-rules`、`M20-03-alias-uniqueness-constraint`、`M20-04-preset-management-ui`、`M20-05-recipe-cache-wiring`、`M20-06-naming-canonicalization`、`M20-07-intake-reverse-lookup`、`M20-RESEARCH-01-preset-data-reality`、`M20-overview`、`M21-01-gamepad-input-foundation`、`M21-02-simultaneous-press-and-chatter`、`M21-03-recipe-input-and-readout`、`M21-04-controller-complete-input`、`M21-05-keyboard-input`、`M21-06-command-motion-input`、`M21-07-modal-input-suppression`、`M21-RESEARCH-01-gamepad-poc`、`M21-overview`、`M22-01-auth-skeleton`、`M22-02-login-ui-and-user-select`、`M22-03-optimistic-locking`、`M22-04-conflict-ux`、`M22-05-cors-csrf-boundary`、`M22-06-connection-qr-code`、`M22-07-alias-dictionary-enrichment`、`M22-07b-sa-number-rule-based-lookup`、`M22-08-auth-finishing`、`M22-RESEARCH-01-collaboration-baseline`、`M22-overview`、`M23-01-trash-as-built-and-superseded-rows`、`M23-02-setup-restore-and-permanent-delete`、`M23-03-reference-side-exclusion-and-delete-contract`、`M23-04-restore-validation`、`M23-05-deleted-row-duplicate-collision`、`M23-06-trash-columns-and-presentation`、`M23-07-trash-missing-paths`、`M23-08-delete-server-side-corrections`、`M23-09-pre-save-duplicate-dialog`、`M23-10-foreign-key-enforcement-root-fix`、`M23-RESEARCH-01-trash-and-restore-baseline`、`M23-overview`、`M24-01-list-navigation-and-default-character`、`M24-02-filter-tag-character-selection`、`M24-03-compare-detail-recipe-readability`、`M24-04-editor-input-safety`、`M24-05-setup-navigation-and-link-ui`、`M24-06-import-export-ux`、`M24-07-terminology-and-i18n`、`M24-08-querykey-and-carryover`、`M24-09a-ci-distribution-and-dependency-audit`、`M24-09b-test-assets-and-residual-refactor`、`M24-09c-e2e-suite-stabilization`、`M24-09d-test-execution-speedup`、`M24-11-val-c02-check-then-act-race`、`M24-12-editor-rebuild`、`M24-13-draft-requires-recipe-step`、`M24-RESEARCH-01-someday-and-carryover-ledger`、`M24-overview`、`IMPROVE-01-clean-clone-toolchain`、`phase3-overview`
- **`phase3/reviews/`（69）**: `M14-01-review-checklist`、`M14-02-review-checklist`、`M14-03-review-checklist`、`M14-03a-review-checklist`、`M14-03b-review-checklist`、`M14-03c-review-checklist`、`M14-03d-review-checklist`、`M14-03e-review-checklist`、`M14-03f-review-checklist`、`M19-01-review-checklist`、`M19-02-review-checklist`、`M19-03-review-checklist`、`M19-04-review-checklist`、`M19-04b-review-checklist`、`M19-04c-review-checklist`、`M19-04d-review-checklist`、`M19-05-review-checklist`、`M19-06-review-checklist`、`M19-07-review-checklist`、`M19-PHASE2-review-checklist`、`M20-01-review-checklist`、`M20-02-review-checklist`、`M20-03-review-checklist`、`M20-04-review-checklist`、`M20-05-review-checklist`、`M20-06-review-checklist`、`M20-07-review-checklist`、`M21-01-review-checklist`、`M21-02-review-checklist`、`M21-03-review-checklist`、`M21-04-review-checklist`、`M21-05-review-checklist`、`M21-06-review-checklist`、`M21-07-review-checklist`、`M22-01-review-checklist`、`M22-02-review-checklist`、`M22-03-review-checklist`、`M22-04-review-checklist`、`M22-05-review-checklist`、`M22-06-review-checklist`、`M22-07-review-checklist`、`M22-07b-review-checklist`、`M22-08-review-checklist`、`M23-01-review-checklist`、`M23-02-review-checklist`、`M23-03-review-checklist`、`M23-04-review-checklist`、`M23-05-review-checklist`、`M23-06-review-checklist`、`M23-07-review-checklist`、`M23-08-review-checklist`、`M23-09-review-checklist`、`M23-10-review-checklist`、`M24-01-review-checklist`、`M24-02-review-checklist`、`M24-03-review-checklist`、`M24-04-review-checklist`、`M24-05-review-checklist`、`M24-06-review-checklist`、`M24-07-review-checklist`、`M24-08-review-checklist`、`M24-09a-review-checklist`、`M24-09b-review-checklist`、`M24-09c-review-checklist`、`M24-09d-review-checklist`、`M24-11-review-checklist`、`M24-12-review-checklist`、`M24-13-review-checklist`、`IMPROVE-01-review-checklist`
- **`phase4/`（77）**: `M25-RESEARCH-01-phase4-scope-ledger`、`M26-01-license-inventory-and-three-layer`、`M26-02-public-snapshot-and-license-placement`、`M26-03-legal-posture-recheck`、`M26-04-security-survey-and-prerelease-scan`、`M26-05-wizard-lan-consent-parity`、`M26-overview`、`M27-01-hit-type-and-size-labels`、`M27-02a-reachability-save-path-and-selectors`、`M27-02b-required-fields-and-strength-display`、`M27-03-list-and-detail`、`M27-overview`、`M28-01-official-name-rename`、`M28-02a-game-update-schema-and-backend`、`M28-02b-game-update-impact-screen`、`M28-02c-game-update-backend-remainder`、`M28-03-toolchain-and-dependency-bump`、`M28-04-move-code-and-command-corrections`、`M28-05-terry-quick-burn-code-fix`、`M28-overview`、`M29-01-vocabulary-and-labels`、`M29-02-io-csv-backup-draft`、`M29-overview`、`M30-01-controller-move-surfacing`、`M30-02-controller-selection-and-labels`、`M30-03-special-family-code-anywhere`、`M30-04-derived-variants-to-row-end`、`M30-05-family-label-strength-word`、`M30-06-family-label-representative-name`、`M30-07-perfect-variant-code-suffix`、`M30-overview`、`M31-01-setplay-punish-and-oki`、`M31-02-shared-character-picker`、`M31-03-combo-list-columns-and-row-link`、`M31-04-drive-reversal-punish`、`M31-05-custom-states-placement-expansion`、`M31-06-setup-only-input-exclusion`、`M31-RESEARCH-01-setup-only-flag`、`M31-overview`、`M32-01-usermanual-shell-and-readme`、`M32-02-usermanual-body`、`M32-03-usermanual-revision-after-m37`、`M32-overview`、`M33-01-freeze-and-survey`、`M33-02-generate-and-verify-groups`、`M33-03-guards-docs-and-migration-path`、`M33-overview`、`M34-01-desktop-port-and-os-split`、`M34-02-tray-residency-and-no-console`、`M34-overview`、`M35-01-tag-fixes`、`M35-02-ryu-axe-kick-code-fix`、`M35-03-rush-original-move-code-typo`、`M35-overview`、`M36-01-release-archive-and-checksums`、`M36-02-release-provenance-and-gate`、`M36-overview`、`M37-01-carry-distance-three-way-input`、`M37-02-virtual-controller-vertical`、`M37-03-list-mycombo-trash-fixes`、`M37-04-punish-candidate-first-hit-startup`、`M37-05-position-mass-null-invariant`、`M37-06-modifier-set-and-display`、`M37-07-starter-meaty-key`、`M37-RESEARCH-01-request-batch-survey`、`M37-overview`、`M38-01-combo-editor-required-and-domain`、`M38-02-moves-grid-hide-and-rename`、`M38-03-manual-images-and-macos-naming`、`M38-overview`、`M39-01-startup-basis-invariant-fix`、`M39-02-rush-variant-invariant-fix`、`M39-overview`、`M40-01-attribution-and-declarations`、`M40-02-independent-reimplementation`、`M40-overview`、`phase4-overview`
- **`phase4/reviews/`（55）**: `M26-01-review-checklist`、`M26-02-review-checklist`、`M26-03-review-checklist`、`M26-04-review-checklist`、`M26-05-review-checklist`、`M27-01-review-checklist`、`M27-02a-review-checklist`、`M28-01-review-checklist`、`M28-02a-review-checklist`、`M28-02b-review-checklist`、`M28-02c-review-checklist`、`M28-03-review-checklist`、`M28-04-review-checklist`、`M28-05-review-checklist`、`M29-01-review-checklist`、`M29-02-review-checklist`、`M30-01-review-checklist`、`M30-02-review-checklist`、`M30-03-review-checklist`、`M30-04-review-checklist`、`M30-05-review-checklist`、`M30-06-review-checklist`、`M30-07-review-checklist`、`M31-01-review-checklist`、`M31-02-review-checklist`、`M31-03-review-checklist`、`M31-04-review-checklist`、`M31-05-review-checklist`、`M31-06-review-checklist`、`M32-01-review-checklist`、`M32-02-review-checklist`、`M32-03-review-checklist`、`M33-01-review-checklist`、`M33-02-review-checklist`、`M33-03-review-checklist`、`M34-02-review-checklist`、`M35-01-review-checklist`、`M35-02-review-checklist`、`M35-03-review-checklist`、`M36-01-review-checklist`、`M36-02-review-checklist`、`M37-01-review-checklist`、`M37-02-review-checklist`、`M37-03-review-checklist`、`M37-04-review-checklist`、`M37-05-review-checklist`、`M37-06-review-checklist`、`M37-07-review-checklist`、`M38-01-review-checklist`、`M38-02-review-checklist`、`M38-03-review-checklist`、`M39-01-review-checklist`、`M39-02-review-checklist`、`M40-01-review-checklist`、`M40-02-review-checklist`

## 5. 参照の追随（§3.3-3 ・§4.3）

### 5.1 走査

- パターン＝`docs/instructions/(reviews/)?(M(1[3-9]|2[0-9]|3[0-9]|40)…|IMPROVE-01…|phase3-overview|phase4-overview)`。リポジトリ全体の該当は **2070 行**（大半が `parallel-board.md` ・progress ・handover の歴史記録＝直さない）。
- 現役の文書（指示書 §3.3-3 の一覧）で当たったもの:

| ファイル:行 | 扱い |
|---|---|
| `AGENTS.md:33` | **直した**（`phase3-overview.md` → `phase3/phase3-overview.md`） |
| `.claude/commands/docs_to_html.md:96` | **直した**（例示 `M19-*.md` と `phase3-overview.md` を `phase3/` 配下へ） |
| `docs/process/public-release-runbook.md:254` | **直した**（`M36-overview.md` → `phase4/M36-overview.md`） |
| `scripts/check-doc-inventory.sh:217` | **直さない**。自己検査の一時ディレクトリに作る仮置きのファイル名であり、実ファイルの参照ではない（`scripts/` は指示書 §2.2 で不変） |

- `CLAUDE.md` ・`web/CLAUDE.md` ・`.claude/rules` ・`.claude/hooks` ・`.codex` ・`.agents` ・`.github` ・`Makefile` ・`templates/` ・playbook ・`roles-and-routing.md` ・`docs/process/rules-*.md`＝**0 件**。
- **推測**: ルート直下の `DEVELOPMENT.md` ・`README*` ・`REUSE.toml` も現役とみなして走査した（一覧に無いが公開物である）。該当は `docs/instructions/` と `docs/instructions/templates/**` の置き場全体の参照だけで、移したパスは 0 件。

### 5.2 設計卓が直す分（報告のみ・指示書 §1.3）

| ファイル:行 | 古いパス |
|---|---|
| `docs/design/requirements.md:378` | `docs/instructions/phase4-overview.md` |
| `docs/instructions/phase5-overview.md:354` | `docs/instructions/phase4-overview.md` |
| `docs/instructions/phase5-overview.md:355` | `docs/instructions/phase3-overview.md` |

### 5.3 製造コマンドの記述（開発者の決定＝X と Y を直す）

| 型 | 場所 | 直し方 |
|---|---|---|
| **X** アーカイブの列挙が `phase1/`〜`phase3/` ・「M13〜M18」で固定 | `implement_plan.md` ・`implement_plan_full.md` ・`review_plan.md` の各 3 行（除外の列挙 ・過去指示書の案内 ・0 件時の案内）／ `research_plan.md` の 2 行（除外の列挙 ・0 件時の案内） | `phase{N}/`（`phase1/` 〜。フェーズ移行のたびに増える）の形へ。過去指示書の案内に例「`phase3/`＝M13〜M24、`phase4/`＝M25〜M40」 |
| **Y** 解決結果を実測として書いた表 | 上の 3 本の「引数 `M14-03` での結果」表 ／ `research_plan.md` の「引数 `M19-04` での結果」表と「省略展開の実例」の見出し | 表の直下（見出しはその中）に「直下に在った時点（フェーズ3〜4 期）の実測。`M43-04` で `phase3/` へ移したため引数だけでは 0 件、フルパスで渡す。規則の説明としては有効」 |
| **Z** 使い方の例示（`例: /implement_plan M20-01`）・由来の説明（「`M14-03a` が実在する」）・パス導出例 `M1-03` | 各コマンド | **残した**。形式の説明で結果を主張しない。`M1-03` は phase1 へ移った後も同じ扱いで残っており、`check-doc-refs.sh` の ALLOW に例示として登録済み |

- `_wt` 版 ・`incorporate_plan.md` ・`.agents` の Skill に X ・Y の型は無い（Z のみ）。
- `docs/progress/` の再帰探索を述べる「`phase1/` `phase2/` `phase3/` のアーカイブを含めて」の行（各コマンドのステップ3-2）は、`find` が再帰なので動作は正しく、progress の置き場の話でもあるため**触っていない**（開発者の決定の範囲外）。
- `AGENTS.md` の変更はパス 1 行で規則は変わらない。⇒ `sync_codex_config` は不要と判断した。
- `.claude/commands/` の 5 本の変更についても、Codex 派生物（`.agents` の製造 Skill ・`.codex/`）に同型の記述は 0 件（`grep -rnE "phase1/.{0,6}phase2/.{0,6}phase3/|M13〜M18|docs/instructions/(M19|phase3-overview|M36)" .agents .codex` の出力が空）。⇒ 同期は不要（レビュー低-2）。

## 6. 場所に依る仕組み（§3.3-4）と否定形確認（§4.4）

### 6.1 §3.3-4

| 仕組み | 移した後 |
|---|---|
| `check-instruction-format.sh` | 直下と `reviews/` 直下だけを見るため、対象が減るだけ（版数 155 → 35 件、ALLOW 除外 9 → 0）。**★ベースラインが緩む**（§6.3） |
| `check-doc-inventory.sh` | `maxdepth 1`。サブディレクトリは対象外で、`phase4/` は検出されない |
| `check-md-emphasis.sh` | `/phase[0-9]+/` を除外する。**★ベースラインが緩む**（§6.3） |
| `check-doc-refs.sh` | ルール面だけを見る。§5 の修正後 dead reference 0 件 |
| `check-progress-log-index.sh` | `docs/instructions` を読まない |
| `generate-docs-map.sh` | `phase*` を動的に拾う。§1 の逆引きは `docs` を再帰で拾うため、移したものもファイル名で引ける |
| コマンド（`implement_plan*` ・`review_plan` ・`research_plan`） | 直下だけを探す。移したものはフルパス指定が要る（phase1〜3 と同じ運用。§5.3 で案内を直した） |
| 実装 ・テスト（`internal/` ・`web/src` ・`web/e2e` ・`cmd/`） | `docs/instructions` の参照 0 件 ⇒ 段 (iii) のまま |

### 6.2 §4.4 「指示書は直下に在る」を前提にした現役の記述

| 場所 | 扱い |
|---|---|
| `AGENTS.md:409`（`docs/instructions/M××-NN-*.md`）／ `DEVELOPMENT.md:193`（`docs/instructions/`） | **残した**。現行フェーズの指示書の置き場として今も正しい |
| 製造コマンドの例示 | §5.3（X ・Y を直し Z は残した） |
| `docs/instructions/templates/M{N}-{NN}-{slug}.template.md:74-75`（更新履歴の「`docs/instructions/` 直下の現役 **14 本**」） | **残した**。日付つきの更新履歴で、当時の本数を述べる歴史的記述。テンプレート本文の規則ではない（レビュー低-1） |
| `scripts/check-md-emphasis.sh:161` のコメント（「M19〜M21 の稼働中の指示書は `docs/instructions/` 直下にあり」） | **残した**（`scripts/` は不変）。当時の事情を述べる注記。設計卓へ報告（§12） |

### 6.3 ★ベースライン固定型の検査が緩む（横断課題）

移動で走査対象から外れた分だけ現在値が下がり、ベースラインとの間に「余白」ができた。**この余白の分だけ、新しい違反が入っても赤にならない。**

| 検査 | 着手時 | 完了時 | 余白 |
|---|---|---|---|
| `check-instruction-format.sh` 禁則表現 | 78 / 78 | **0 / 78** | 78 |
| 同 チェックリストの版ずれ | 14 / 14 | **0 / 14** | 14 |
| `check-md-emphasis.sh` | 149 / 149 | **110 / 149** | 39 |

- 各検査は「ベースラインを現在値へ更新してよい」と出力している。**`scripts/` は本サブで変えない**（指示書 §1.3 ・§2.2）ため更新していない。設計卓へ回す（§12）。

## 7. 変更統計（`git diff --stat 175cfa0`）

```text
$ git diff -M --name-status 175cfa0 | cut -c1-4 | sort | uniq -c
      5 M	.c        （.claude/commands/ の 5 本）
      1 M	AG        （AGENTS.md）
      1 M	do        （docs/process/public-release-runbook.md）
    292 R100

$ git diff -M --stat 175cfa0 | grep -v "=>"
 .claude/commands/docs_to_html.md                                  | 2 +-
 .claude/commands/implement_plan.md                                | 8 +++++---
 .claude/commands/implement_plan_full.md                           | 8 +++++---
 .claude/commands/research_plan.md                                 | 8 +++++---
 .claude/commands/review_plan.md                                   | 8 +++++---
 AGENTS.md                                                         | 2 +-
 .../M14-RESEARCH-01-distribution-fix-schema-cleanup-survey.md     | 0
 .../M19-RESEARCH-02-window-and-derived-move-survey.md             | 0
 .../M23-03-reference-side-exclusion-and-delete-contract.md        | 0
 docs/process/public-release-runbook.md                            | 2 +-
 299 files changed, 23 insertions(+), 15 deletions(-)
```

- 「=>」を含まない行のうち 3 本（`| 0`）は、パスが長く `--stat` が `=>` を省いた改名である。
- **新規ファイルとして作ったものは無い**（完了報告 ・レビュー報告 ・設計伝達レポートを除く）。deletions のある新規ファイルは無い。
- E2E 全数を回さない根拠:

```text
$ git diff --stat 175cfa0 -- web/ internal/api/ internal/service/ internal/repository/ internal/model/ internal/infra/ | wc -l
0
```

## 8. 検査（段 (iii)・コマンド自身の出力）

着手時（`175cfa0`、移動前）と Phase A 後（`5e4fa16`）。出力はファイルへ全量を落とし、終了コードはパイプを挟まずに取った。実行したコマンド（`$S` は scratchpad の `before/` ・`after/`）:

```bash
for c in check-artifact-integrity check-doc-refs check-doc-inventory check-instruction-format check-progress-log-index check-md-emphasis check-stop-discipline; do bash scripts/$c.sh > $S/$c.txt 2>&1; echo "$c EXIT=$?"; done
grep -E "^(OK|NG)|現在" $S/check-instruction-format.txt; tail -2 $S/check-doc-refs.txt; grep -E "現在|OK|NG" $S/check-md-emphasis.txt | tail -3; tail -2 $S/check-doc-inventory.txt; tail -3 $S/check-progress-log-index.txt | head -1
```

下の各検査の 2 行目以降は、上の `grep` ・`tail` が出した行の逐語（改行を ／ でつないだ）である（レビュー低-3）。

```text
# 着手時
check-artifact-integrity EXIT=0
check-doc-refs EXIT=0
check-doc-inventory EXIT=0
check-instruction-format EXIT=0
check-progress-log-index EXIT=0
check-md-emphasis EXIT=0
check-stop-discipline EXIT=0
  instruction-format: OK  検査した 155 件すべてで版数が一致(ALLOW 除外 9 件) ／ 現在 78 件 / ベースライン 78 件 ／ 現在 14 件 / ベースライン 14 件(検査 142 件・判定不能 1 件)
  doc-refs:           結果: dead reference なし(例示 8 件は ALLOW 表で除外。--list-allow で一覧)
  md-emphasis:        現在 149 行 / ベースライン 149 行
  doc-inventory:      結果: 型に無いファイルなし
  progress-log-index: OK  検査した 156 件すべてが progress-log に現れる(ALLOW 除外 17 件)

# Phase A 後
check-artifact-integrity EXIT=0
check-doc-refs EXIT=0
check-doc-inventory EXIT=0
check-instruction-format EXIT=0
check-progress-log-index EXIT=0
check-md-emphasis EXIT=0
check-stop-discipline EXIT=0
  instruction-format: OK  検査した 35 件すべてで版数が一致(ALLOW 除外 0 件) ／ 現在 0 件 / ベースライン 78 件 ／ 現在 0 件 / ベースライン 14 件(検査 31 件・判定不能 0 件)
  doc-refs:           結果: dead reference なし(例示 8 件は ALLOW 表で除外。--list-allow で一覧)
  md-emphasis:        現在 110 行 / ベースライン 149 行
  doc-inventory:      結果: 型に無いファイルなし
  progress-log-index: OK  検査した 156 件すべてが progress-log に現れる(ALLOW 除外 17 件)
```

- 直したコマンド 4 本を `check-md-emphasis.sh` のファイル引数モードへ渡すと 4 行を検出する（`implement_plan.md:195` ・`implement_plan_full.md:255,256,347`）。**どれも本サブで書いた行ではない**（本サブの挿入は各ファイルの 42〜97 行の範囲で、既存行が 2 行ずれた位置）。直していない。
- 完了報告を書いた後の再実行は §10。

## 9. 変更したファイル

| ファイル | 変更 |
|---|---|
| `docs/instructions/**`（292 本） | 改名だけ |
| `AGENTS.md` | §1 のパス 1 行 |
| `.claude/commands/docs_to_html.md` | 例示のパス 1 行 |
| `docs/process/public-release-runbook.md` | §3 の表のパス 1 行 |
| `.claude/commands/{implement_plan,implement_plan_full,review_plan,research_plan}.md` | §5.3 の X ・Y |

コミット: `c7fee9b`（移動）／ `d4898f2`（現役 3 行）／ `5e4fa16`（コマンド X ・Y）

## 10. Phase D の記録と検査の結果

- `docs/progress/progress-log.md` の末尾へ `### M43-04` の索引行を**追記済み**。
- 設計伝達レポート `docs/handover/design-reports/20260927-m43-04-design-exceptions.md` を**作成済み**（`44a15f6`）。
- `docs-map.md` は再生成していない（指示書 §7.4）。

索引行を追記した後に全検査を回し、完了報告のこの節を書いた後にもう一度回した（下は 2 回目。出力の扱いは §8 と同じ）:

```text
check-artifact-integrity EXIT=0
check-doc-refs EXIT=0
check-doc-inventory EXIT=0
check-instruction-format EXIT=0
check-progress-log-index EXIT=0
check-completion-report-md-emphasis EXIT=0
check-md-emphasis EXIT=0
check-stop-discipline EXIT=0
  progress-log-index: OK  検査した 157 件すべてが progress-log に現れる(ALLOW 除外 17 件)
  doc-inventory:      結果: 型に無いファイルなし
  completion-report-md-emphasis: 結果: 違反なし
  md-emphasis:        現在 110 行 / ベースライン 149 行

$ bash scripts/check-md-emphasis.sh docs/progress/M43-04-completion-report.md docs/progress/m43-04-review.md docs/handover/design-reports/20260927-m43-04-design-exceptions.md
検出: 0 行(ファイル指定のためベースライン比較を行わない)
```

## 11. ■ 併せて更新が要るもの

- **消費した番号**: なし（CHANGE ・マイグレ ・裁定番号を消費していない）。
- **版を上げた文書**: なし（`AGENTS.md` ・runbook ・コマンドは版の記載を持たない行だけを直した。runbook のメタ表の版は変えていない）。
- **設計卓が受理の手番で行うもの**: §5.2 の 3 行 ／ `docs-map.md` の再生成（`D-979`）／ §6.3 のベースライン更新の判断 ／ followup `instructions-archive-phase3-phase4` を閉じる。
- **実施の状態**: progress-log の索引行は追記済み、設計伝達レポートは作成済み（§10）。

## 12. 報告のみ（スコープ外・本サブでは変えない）

- **§6.3 ベースライン固定型の検査の余白**（禁則 78 ・版ずれ 14 ・md-emphasis 39）。放置すると、フェーズ5 の指示書に新しい違反が入っても赤にならない。`scripts/` の変更は本サブの外。
- `scripts/check-md-emphasis.sh:161` のコメント（「M19〜M21 の稼働中の指示書は直下」）は失効した事情の記述。直すかは設計卓の判断。
- `scripts/check-instruction-format.sh:47` のコメント（「`phase1/` `phase2/` `phase3/` はアーカイブで…」）は `phase4/` を列挙しない。挙動は直下だけを見るので正しい。

## 13. レビュー結果

- レビュー報告書 `docs/progress/m43-04-review.md`（fresh subagent。重大 0）。

| # | 優先度 | 採否 | 理由 |
|---|---|---|---|
| 中-1 | 中 | **採用（報告として）** | 宛先は設計卓。`scripts/` は本サブで変えない（指示書 §1.3 ・§2.2）ため、完了報告 §6.3 ・§12 と設計伝達レポート §4 で回す |
| 中-2 | 中 | **不採用** | Plan 段階で開発者に「`docs/progress/` の再帰探索の記述」を場所つきで示し（計画の §4.4 詳細の表の「（参考）」行）、「X ・Y ＋ progress 側も揃える」の選択肢も出した。開発者は「X と Y を直す」を選んだ。⇒ 開発者の決定の範囲外。挙動は正しい（`find` は再帰）。設計伝達レポート §4 に候補として書く |
| 低-1 | 低 | **採用** | 完了報告 §6.2 に 1 行足した |
| 低-2 | 低 | **採用** | 完了報告 §5.3 に 1 行足した（`grep` の出力が空であることを確かめた） |
| 低-3 | 低 | **採用** | 完了報告 §8 に実行したコマンドを足し、各行が `grep` ・`tail` の逐語であると明記。§4.3 は注記を出力の外へ出し、コマンドを足した |
| 低-4 | 低 | **採用（報告として）** | 完了報告 §12 に報告済み。設計卓の判断 |

- 集計＝高 0 / 中 2 / 低 4 ＝ 全 6 件 ・採用 5 / 不採用 1（中）・「高」の不採用 0 件 ・再レビューの往復 0 回（上限 2）。
- 「不明」の件（中-2 を Plan で示したか）＝示した。上の中-2 の理由のとおり。

---

*以上、M43-04 完了報告。*
