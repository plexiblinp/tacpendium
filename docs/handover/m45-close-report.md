# M45 クローズ報告（内部品質 ・検査 ・設計書の整合）

| 項目 | 内容 |
|------|------|
| 文書ID | M45-CLOSE-REPORT |
| 作成日 | 2026-10-12 |
| 作成者 | 設計担当 Claude（設計卓・フェーズ5 期） |
| 位置づけ | `M45-overview` §5 ／ `phase5-overview` §6.2 の「割り付けた行の処理」 |
| 裁定 | ボード `D-1126`（改善レーン 束 3 の受理＝`D-1125` の直後）／ `D-1127`（クローズの後に `pr-checks-skip-docs-only` を閉じ、件数を 81 ・6 ・7 へ） |

---

## 1. 結果

- **サブ**＝`M45-01`（起動 ・配線 ・終了）／ `M45-02`（テスト基盤 ・CI）／ `M45-03`（コンボの保存と検証）／ `M45-04`（定数の二重持ち）／ `M45-05`（依存の更新）。**すべて受理済み**（`D-1093` ・`D-1116` ・`D-1106` ・`D-1117` ・`D-1124`）。
- **改善レーン**＝束 1（検査 ・`.claude/` ・`AGENTS.md` ・`remote-ops.md`＝`D-1094`）／ 束 2（文書＝`D-1110`）／ 束 3（E2E ・CI ・文書＝`D-1125`）。**すべて受理済み。**
- **台帳の掃除（設計卓）**＝失効 70 行 ・同じ論点の組 7 ・ボード §4 の保留 5 件（`D-1065`）／ 軸の付け直し 26 行の送り先 ・前の卓のクローズの印 19 行（`D-1067`）／ 6 行（`D-1084`）。
- **CHANGE**＝`262`（`M45-03`）・`263`（`M45-01`）・`264`（`M45-02`）・`265`（`M45-04`）・`266`（`M45-05`）。**すべて反映済み。**
- **スキーマ変更 0。マイグレ 0 本。新規依存 0**（`M45-05` は版の更新のみ＝vitest 3 → 4 ・toolchain go1.26.9 ・`golang.org/x/net` v0.60.0 ほか。開発者の承認つき）。
- **開発者の確認**＝`M45-05` の govulncheck（開発者の環境で「affected by 0 vulnerabilities」）／ 束 3 の devContainer の `make e2e` 全数（463 passed ・flaky 0）／ PR #347 の CI 全緑。
- **★次の公開に入る**（利用者に見える変化は小さい＝起動と終了の作法 ・取込と書き出しの上限の揃え ・重複の警告からの導線ほか）。

### 1.1 完了の観点（`M45-overview` §5）

| # | 観点 | 判定 | 根拠 |
|---|---|---|---|
| 1 | §3 の束に割り付けた行が、すべて「直した ／ やらないと決めた ／ 次へ送った」のどれかになっている | **満たす** | §2 |

## 2. 割り付けた行の処理

**母集団**＝各サブの指示書と改善レーンの投入プロンプト 3 本が名指しした followup の行（2026-10-12 の抽出。台帳の行の最後の状態の注記で判定）。延べ **101 行**、重なり 7 行を除いて **94 行**。**台帳の掃除（設計卓）の行は §1 の手番で処遇が済んでいるため、ここでは数えない。**

| 処遇 | 件数 |
|---|---|
| **直した** | **81** |
| **やらないと決めた** | **6** |
| **次へ送った** | **7** |
| **計** | **94** |

### 2.1 束ごとの内訳（延べ）

| 束 | 名指しした行 | 直した | やらないと決めた | 次へ送った |
|---|---:|---:|---:|---:|
| `M45-01` | 6 | 6 | 0 | 0 |
| `M45-02` | 10 | 9 | 1 | 0 |
| `M45-03` | 14 | 14 | 0 | 0 |
| `M45-04` | 8 | 7 | 1 | 0 |
| `M45-05` | 6 | 3 | 1 | 2 |
| 改善レーン 束 1 | 29 | 22 | 3 | 4 |
| 改善レーン 束 2 | 18 | 16 | 0 | 2 |
| 改善レーン 束 3 | 10 | 10 | 0 | 0 |

**重なりの 7 行**＝`di-injection-missing-detection` ・`val-dup-adapter-wiring-unobserved`（`M45-01` ・`M45-03`）／ `zip-entry-name-constants-duplicated`（`M45-03` ・`M45-04`）／ `stop-test-hook-lacks-count-1` ・`ci-count1-machine-check`（束 1 ・`M45-02`）／ `e2e-specs-not-type-checked`（`M45-02` ・`M45-05`）／ `deps-upstream-stale-5`（束 2 ・`M45-05`）。

### 2.2 直さなかった 13 行（＋ クローズの後に閉じた 1 行）

| # | スラッグ | 処遇 | 中身・送り先 |
|---|---|---|---|
| 1 | `cloud-e2e-browser-mismatch` | **やらないと決めた** | `M45-02` の発行の手番で本 MS から外した（`D-1085`。クラウドの環境の問題） |
| 2 | `recipe-step-list-no-testid` | **やらないと決めた** | `M45-04` の対象外と明記（E2E の `data-testid` の整備は別の手番） |
| 3 | `x-crypto-openpgp-permanent-vuln-finding` | **やらないと決めた** | 恒久の指摘であり追わない（`M45-05` 指示書） |
| 4 | `check-md-emphasis-is-not-portable` | **やらないと決めた** | 束 1 で据え置き（`D-1094`）。行は台帳に残す |
| 5 | `design-desk-rotation-relax` | **やらないと決めた** | 門は緩めない（`D-1094`）。行は台帳に残す |
| 6 | `messaging-bypasses-design-desk-guard` | **やらないと決めた** | `SendMessage` の運用の開始待ちで据え置き（`D-1094`）。行は台帳に残す |
| 7 | `pnpm-audit-wait-frontend-deps` | **次へ送った** | 9 → 4 件。残り 4 件は容認。react-router 7 系は `react-router-v7-major-bump`（`D-1108`） |
| 8 | `deps-upstream-stale-5` | **次へ送った** | 確認日 ・容認の表を `rules-dependency-policy.md` へ＝`dependency-policy-accepted-advisories-text`（次の改善レーン） |
| 9 | `check-enum-sync-misses-size-suffix` | **次へ送った** | 束 1 で部分解消。残りは台帳の行のまま |
| 10 | `sqlite3-cli-absent-for-adhoc-db-inspection` | **次へ送った** | 束 1 で部分解消。残りは台帳の行のまま |
| 11 | `code-facts-stale-after-m44-05` | **次へ送った** | 束 2 で部分解消。残り＝生成器が `web/src/lib/` の関数を抽出しない（`scripts/` の改修） |
| 12 | `pr-checks-skip-docs-only` | **直した**（**★2026-10-12 クローズの後に確認＝`D-1127`**） | 束 3。PR #348（docs だけ）の run `38198500149`で 3 job が skipped（skipped になったこと自体が API の成功を示す）。行の残り 3 項目は据え置き |
| 13 | `manufacturing-branch-base-lags-design-desk` | **次へ送った** | ブランチまわりの保留（`D-1082`）を解いて通常の行へ戻した（`D-1118`） |
| 14 | `design-desk-armed-cannot-integrate` | **次へ送った** | 同上（`D-1118`） |

**直した 81 行**は台帳の各行の注記（`D-1093` ・`D-1094` ・`D-1106` ・`D-1110` ・`D-1116` ・`D-1117` ・`D-1124` ・`D-1125`）を正本とし、本報告では一覧を写さない。

### 2.3 本 MS の進行中に起こした行

各受理の手番で起こした行（教訓の行 ・束 3 の候補 8 行ほか）は、**本 MS の割付ではなく次の作業の候補**として台帳に置いた（§4）。

## 3. 開発者に確かめること

1. **【2026-10-12 済み＝PR #348（docs だけ）の run `38198500149`・`D-1127`】** **束 3 のマージの後に出る docs だけの PR**（設計卓の PR で足りる）で、`go test` ・`go test (debug tag)` ・`web test (Vitest)` の 3 job が **skipped** になり、必須 check が pending で止まらずにマージできるか。あわせて `changed files` の job の要約の「変更ファイル数」が**数字**か（API が通った）`?` か（通らなかった）。⇒ 結果を設計卓に伝えれば `pr-checks-skip-docs-only` の (a) ・(b) を閉じる。
2. **道具の判断 3 件**（どれも急がない）＝devContainer の firewall の refresh（`devcontainer-firewall-refresh-not-running`）／ 日本語のフォント（`devcontainer-japanese-font`）／ debug タグの job を必須 check に入れるか。

## 4. 残るもの

- **次の改善レーンの束の候補**＝`dependency-policy-accepted-advisories-text` ・`stale-integration-deny-statements` ・`bundle3-stale-docs-claude-md-and-development-md` ・`password-lan-line-en-and-usermanual` ・`count1-check-d-covers-cli-commands` ・`enum-sync-rule-pointer-in-claude-rules` ・`codex-posttooluse-relative-path`（Codex の実機で測ってから）。
- **マージの後の手番**＝docs-map の再生成 ／ `rules-work-map` の版の上げ（束 2 ・`M45-02` ・束 3 が規則の文書を触った）／ code-facts の再生成（武装していないセッションで）。
- **教訓のバッチ反映**＝`M45-02` 〜 `M45-05` ・束 3 の教訓の行（`*-lessons-to-log`）を retrospective-log へ（設計卓）。
- **プロセスの見直し 1 回目**（`docs/process/20261004-process-review-cadence.md`）＝本クローズの直後に置く。

---

*以上、M45 クローズ報告。配置 `docs/handover/m45-close-report.md`。*
