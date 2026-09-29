# M46 クローズ報告（開発プロセスの作業別分冊化とテストマップ）

| 項目 | 内容 |
|------|------|
| 文書ID | M46-CLOSE-REPORT |
| 作成日 | 2026-09-26 |
| 作成者 | 設計担当 Claude（設計卓・フェーズ5 期） |
| 位置づけ | `M46-overview` §6-4 ／ `phase5-overview` §6.2 の「割り付けた行の処理」 |
| 裁定 | ボード `D-998` |

---

## 1. 結果

- **サブ**＝`M46-RESEARCH-01`（規約と作業の種類の対応 ／ テストと変更の対応の実測）／ `M46-02`（作業の種類ごとの表とテストの段）／ `M46-03`（playbook の分冊）／ `M46-04`（retrospective-digest を作業の種類で分ける）。**4 本すべて完了・受理**（`D-965` ／ `D-976` ／ `D-981` ／ `D-992`・`D-993`）。
- **CHANGE 0・スキーマ変更 0・マイグレ消費 0・新規依存 0。** `docs/design/` の差分 0。
- **成果物**＝`docs/process/rules-work-map.md`（`RULES-WORK-MAP` 1.1.1）／ `make test-web-related F=…` ／ `scripts/e2e-specs-for-route.sh` ／ playbook 3.0.0（索引 ＋ 本文 5 本）／ `docs/process/rules-verify-and-report.md` ／ `retrospective-digest.md`（索引）＋ 作業の種類ごとの 6 本。

### 1.1 完了の観点（`M46-overview` §6）

| # | 観点 | 判定 | 根拠 |
|---|---|---|---|
| 1 | 作業の種類ごとに「読む規約」と「回すテスト」が 1 か所で引ける | **満たす** | `rules-work-map.md`（`M46-02`。設計卓の行は `M46-03`、digest の名指しは `M46-04`） |
| 2 | 製造がそれに従って動いている（製造 CLI の導線から引ける） | **満たす** | 導線＝製造 CLI 3 本と `review_plan`（`M46-02`）。**実績＝`M46` の後に完了した実装サブ 2 本の完了報告が、どちらも作業の種類と段を冒頭に書いている**（`M44-05` 完了報告＝「段 (ii)（`rules-work-map.md` §1.1）」／ `M43-01` 完了報告＝Phase A は段 (iii)・`.github/` に触れた Phase C は段 (ii)）。**母集団＝`M46-02` の受理（`D-976`）より後に三点セットを発行した実装サブ 2 本**（`M44-05`＝`D-982` ／ `M43-01`＝`D-989`）。**★`D-976` より前に発行した `M42-04`（`D-973`）・`M44-04`（`D-972`）の完了報告は段を書いていない＝母集団に入れない**（発行の時点で表が無かった） |
| 3 | 全数テストを回す段が決まり、文書に在る | **満たす** | 3 段（`D-967`）＝`rules-work-map.md` §2 |
| 4 | 本報告に「割り付けた行の処理」節があり、全行に処遇が付く | **満たす** | §2 |

## 2. 割り付けた行の処理

**母集団**＝`followup-backlog.md` で割付欄に `M46` を含む行 **12 行**（2026-09-26 の抽出。`M46-overview` §2.1 の 11 行 ＋ `codex-sync-after-m46-02`）。**ボードの保留で `M46` へ割り付けたものは 0。**

| 処遇 | 件数 |
|---|---|
| **直した** | **11** |
| **やらないと決めた** | **0** |
| **次へ送った** | **1** |
| **計** | **12** |

| # | スラッグ | 処遇 | 中身・送り先 |
|---|---|---|---|
| 1 | `test-map-selective-run` | **直した** | `M46-02`（`rules-work-map.md` ／ `make test-web-related F=…` ／ `scripts/e2e-specs-for-route.sh`。`D-976`） |
| 2 | `playbook-and-retrospective-not-split` | **直した** | playbook の側＝`M46-03`（3.0.0。`D-981`）／ retrospective の側＝`M46-04`（digest を索引 ＋ 6 本へ。log は変えない。`D-992`・`D-993`） |
| 3 | `playbook-has-no-retirement-turn` | **直した** | `M46-03`（playbook §18.6「退役の手番」。`D-981`） |
| 4 | `playbook-does-not-know-its-own-checks` | **直した** | `M46-03`（機械が強制する 8 節の冒頭に検査名。対応が取れない 11 本は範囲外。`D-981`） |
| 5 | `playbook-model-allocation-refs` | **直した** | `M46-03`（3 か所。`D-981`）。**例示の 1 語の残りは別行**＝`playbook-common-12b1-model-allocation-stale`（§4） |
| 6 | `manufacturing-cli-git-permission-text-stale` | **直した** | `M46-02`（`D-976`） |
| 7 | `handover-size-figures-stale-in-review-commands` | **直した** | `M46-02`（`D-976`） |
| 8 | `machine-check-count-mismatch-three-places` | **直した** | `M46-02`（2 か所）・`M46-03`（playbook §4.62.3）。`D-976`・`D-981` |
| 9 | `debug-tag-tests-not-in-ci` | **次へ送った** | **手順の側は直した**（段 (ii) で `make test-go-debug`＝`M46-02`）。**残り＝CI に `-tags=debug` の実行を足すか。⇒ 未割付へ戻す（`M45` の候補。CI に触れるため）** |
| 10 | `playbook-structure-drift` | **直した** | `M46-03`（5 点。`D-981`） |
| 11 | `templates-readme-and-kit-count-stale` | **直した** | `M46-03`（`D-981`） |
| 12 | `codex-sync-after-m46-02` | **直した** | **開発者が前の卓の交代の直前に済ませた**（`M46-02`・`M46-03` の分＝`D-987`）。**`M46-04` の分は要らない**（同期トリガー表で「原則同期不要」。`.agents`・`.codex` に digest を名指す箇所なし＝`D-992` (4)） |

**★状態欄の更新**——設計卓が同じ手番で `followup-backlog.md` の上の 12 行へ「【2026-09-26 `M46` クローズ＝`D-998`】」の注記を足した（原稿ではなく実施）。

## 3. 開発者に確かめること

**なし。** 次へ送った 1 行（#9）の送り先は `M45` の候補であり、`M45` の RESEARCH で射程に入れるかを決める。

## 4. 残るもの（`M46` の外）

`M46` のサブが出した行。**割付欄に `M46` を持たないため母集団ではない。** いずれも followup に登録済みで、送り先は各行の割付欄のとおり。

| スラッグ | 出所 | 送り先 |
|---|---|---|
| `work-map-marker-unchecked` | `M46-02` | 改善レーン |
| `work-map-tools-not-in-allow` | `M46-02` | 開発者の判断（任意） |
| `pnpm-version-doc-vs-runtime` | `M46-02` ／ `M46-RESEARCH-01` | 開発者の判断（`AGENTS.md` §6） |
| `docs-map-regenerated-by-both-desk-and-manufacturing` | 開発者 ／ 設計卓 | 製造の読む規則へ 1 行（一部解消） |
| `playbook-index-body-sync-unchecked` | `M46-03` | 改善レーン |
| `playbook-common-12b1-model-allocation-stale` | `M46-03` | 次の playbook の改訂 |
| `data-template-dod-go-test-stale` | `M46-03` | テンプレートの次の手入れ |
| `playbook-retired-sections-still-referenced` | `M46-03` | 次の退役の手番（§18.6） |
| `playbook-digest-as-one-file` ほか §ET の playbook 改訂の提案 | `M46-04` | 設計卓（**playbook の改訂は開発者の承認が要る**） |

---

*以上、M46 クローズ報告。配置 `docs/handover/m46-close-report.md`。*
