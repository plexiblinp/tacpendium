# M44 クローズ報告（画面品質）

| 項目 | 内容 |
|------|------|
| 文書ID | M44-CLOSE-REPORT |
| 作成日 | 2026-09-26 |
| 作成者 | 設計担当 Claude（設計卓・フェーズ5 期） |
| 位置づけ | `M44-overview` §6-4 ／ `phase5-overview` §6.2 の「割り付けた行の処理」 |
| 裁定 | ボード `D-997` |

---

## 1. 結果

- **サブ**＝`M44-01`（モックと照合・決定材料）／ `M44-02`（`CHANGE-239`）／ `M44-03`（`CHANGE-240`）／ `M44-04`（`CHANGE-241`）／ `M44-05`（`CHANGE-244`）。**5 本すべて完了・受理・反映済み**（`D-970` ／ `D-975` ／ `D-974` ／ `D-980` ／ `D-995`）。
- **`DES-005`**＝2.125.0 → 2.129.0。**スキーマ変更 0・マイグレ消費 0・新規依存 0。**
- **セットプレイ自動提案（不満 `01`）は `M47` へ移した**（`D-991`）。

## 2. 割り付けた行の処理

**母集団**＝`followup-backlog.md` で割付欄に `M44` を含む行 **45 行**（2026-09-26 の抽出。`M44-overview` §2.1 の (a) 9 ／ (b) 5 ／ (c) 25 と、サブへ後から割り付けた 6 行）＋ ボードの保留 `P-55`。

| 処遇 | 件数 |
|---|---|
| **直した** | **11** |
| **やらないと決めた** | **3** |
| **次へ送った** | **31** |
| **計** | **45** |

| # | スラッグ | 区分 | 処遇 | 中身・送り先 |
|---|---|---|---|---|
| 1 | `screen-req-01-setplay-suggestion-usability` | (a) | **次へ送った** | `M47`（セットプレイ自動提案の改善。`D-991`） |
| 2 | `screen-req-02-vc-special-move-presets-and-icons` | (a) | **直した** | `M44-04`（`CHANGE-241`。技名の下にプリセットの表記＝案 A。アイコンはやらない＝`D-971`） |
| 3 | `screen-req-04-unnatural-line-breaks` | (a) | **直した** | `M44-02`（`CHANGE-239`。表の見出しを折り返さない） |
| 4 | `screen-req-05-choice-group-wrapping` | (a) | **直した** | `M44-03`（`CHANGE-240`。640px 未満で 2 列）・`M44-02`（一覧のフィルタ欄） |
| 5 | `screen-req-06-side-margins-too-wide` | (a) | **直した** | `M44-05`（`CHANGE-244`。表のページ 7 つは画面いっぱい） |
| 6 | `screen-req-07-list-recipe-vertical-default` | (a) | **直した** | `M44-02`（縦表示を既定・「要約表示」） |
| 7 | `screen-req-08-editor-fewer-scroll-more-tabs` | (a) | **直した** | `M44-03`（5 タブ。基本情報タブの残りは `combo-editor-basic-tab-still-long` へ） |
| 8 | `screen-req-09-page-title-header-inconsistent` | (a) | **直した** | `M44-05`（`CHANGE-244`。PC 幅で画面名を外し、ナビの現在地で示す） |
| 9 | `screen-req-10-smartphone-support` | (a) | **直した** | `M44-02`（一覧・マイコンボ・比較）・`M44-03`（登録・編集）。**★`M44-01` で崩れを実測した画面の分** |
| 10 | `G-3` | (b) | **次へ送った** | **`M44` から外し、元の割付（将来・未割付）へ戻す**（アイコンはやらない＝`D-971`。本行は据え置き） |
| 11 | `command-icon-annotation` | (b) | **次へ送った** | **`M44` から外し、未割付へ戻す**（仮想コントローラ以外にも及ぶ行。アイコンはやらない＝`D-971`） |
| 12 | `virtual-controller-move-labels-follow-preset` | (b) | **直した** | `M44-04`（`CHANGE-241`） |
| 13 | `virtual-controller-narrow-width-unverified-on-device` | (b) | **次へ送った** | **リリース後・開発者が注視**（元の割付。開発者「いったんそのまま保留」＝`D-971`） |
| 14 | `compare-table-sticky-column-on-mobile` | (b) | **直した** | `M44-02`（行見出しの列を 639px 以下で 80px・折り返し可） |
| 15 | `combo-editor-key-change-save-has-no-visible-cue` | (c) | **やらないと決めた** | **対応不要**（記録の誤り＝`M32-02` の時点で既に在った。`M44-01`・`D-970`） |
| 16 | `mycombo-status-not-switchable-on-its-own-screen` | (c) | **やらないと決めた** | **対応不要**（記録の誤り。`M44-01`・`D-970`） |
| 17 | `setup-conditions-editable-only-from-parent-combo` | (c) | **次へ送った** | **`M47` の候補**（成立条件の構造化＝`setplay-condition-structuring` と同じ面。根拠の一部は古い＝`M44-01` §3 #13） |
| 18 | `combo-list-column-default-invisible-after-first-touch` | (c) | **次へ送った** | 次の画面の MS（候補・未起票）。**★`M44-01` で画面へ当て込み済み・HEAD でも成り立つ。直すかは開発者がモックを見て決める** |
| 19 | `combo-list-filter-retention-scope-unreadable` | (c) | **次へ送った** | 次の画面の MS（候補・未起票）。**★`M44-01` で画面へ当て込み済み・HEAD でも成り立つ。直すかは開発者がモックを見て決める** |
| 20 | `setup-condition-tristate-reads-as-exclusive` | (c) | **次へ送った** | 次の画面の MS（候補・未起票）。**★`M44-01` で画面へ当て込み済み・HEAD でも成り立つ。直すかは開発者がモックを見て決める** |
| 21 | `combo-detail-three-destructive-actions-indistinguishable` | (c) | **次へ送った** | 次の画面の MS（候補・未起票）。**★`M44-01` で画面へ当て込み済み・HEAD でも成り立つ。直すかは開発者がモックを見て決める** |
| 22 | `import-parent-resolution-mark-contradicts-result` | (c) | **次へ送った** | 次の画面の MS（候補・未起票）。**★`M44-01` で画面へ当て込み済み・HEAD でも成り立つ。直すかは開発者がモックを見て決める** |
| 23 | `trash-mixes-two-origins-with-time-asymmetry` | (c) | **次へ送った** | 次の画面の MS（候補・未起票）。**★`M44-01` で画面へ当て込み済み・HEAD でも成り立つ。直すかは開発者がモックを見て決める** |
| 24 | `game-update-two-edit-entrances-behave-differently` | (c) | **次へ送った** | 次の画面の MS（候補・未起票）。**★`M44-01` で画面へ当て込み済み・HEAD でも成り立つ。直すかは開発者がモックを見て決める** |
| 25 | `punish-absent-move-has-two-different-causes` | (c) | **次へ送った** | 次の画面の MS（候補・未起票）。**★`M44-01` で画面へ当て込み済み・HEAD でも成り立つ。直すかは開発者がモックを見て決める** |
| 26 | `punish-two-registration-paths-differ-in-auto-adopt` | (c) | **次へ送った** | 次の画面の MS（候補・未起票）。**★`M44-01` で画面へ当て込み済み・HEAD でも成り立つ。直すかは開発者がモックを見て決める** |
| 27 | `punish-list-third-section-nesting-unreadable` | (c) | **次へ送った** | 次の画面の MS（候補・未起票）。**★`M44-01` で画面へ当て込み済み・HEAD でも成り立つ。直すかは開発者がモックを見て決める** |
| 28 | `preset-vs-moves-grid-role-split-not-discoverable` | (c) | **次へ送った** | 次の画面の MS（候補・未起票）。**★`M44-01` で画面へ当て込み済み・HEAD でも成り立つ。直すかは開発者がモックを見て決める** |
| 29 | `punish-unknown-damage-fix-requires-moves-grid` | (c) | **次へ送った** | 次の画面の MS（候補・未起票）。**★`M44-01` で画面へ当て込み済み・HEAD でも成り立つ。直すかは開発者がモックを見て決める** |
| 30 | `password-recovery-notice-duplicated-in-two-screens` | (c) | **次へ送った** | 次の画面の MS（候補・未起票）。**★`M44-01` で画面へ当て込み済み・HEAD でも成り立つ。直すかは開発者がモックを見て決める** |
| 31 | `game-update-badge-only-on-detail` | (c) | **次へ送った** | 次の画面の MS（候補・未起票）。**★`M44-01` で画面へ当て込み済み・HEAD でも成り立つ。直すかは開発者がモックを見て決める** |
| 32 | `import-screen-has-two-names` | (c) | **次へ送った** | 次の画面の MS（候補・未起票）。**★`M44-01` で画面へ当て込み済み・HEAD でも成り立つ。直すかは開発者がモックを見て決める** |
| 33 | `intake-japanese-export-katakana-asymmetry` | (c) | **次へ送った** | 次の画面の MS（候補・未起票）。**★`M44-01` で画面へ当て込み済み・HEAD でも成り立つ。直すかは開発者がモックを見て決める** |
| 34 | `settings-screen-has-six-sections` | (c) | **次へ送った** | 次の画面の MS（候補・未起票）。**★`M44-01` で画面へ当て込み済み・HEAD でも成り立つ。直すかは開発者がモックを見て決める** |
| 35 | `combo-list-carries-too-many-roles` | (c) | **次へ送った** | 次の画面の MS（候補・未起票）。**★`M44-01` で画面へ当て込み済み・HEAD でも成り立つ。直すかは開発者がモックを見て決める** |
| 36 | `combo-editor-has-fourteen-display-items` | (c) | **次へ送った** | 次の画面の MS（候補・未起票）。**★`M44-01` で画面へ当て込み済み・HEAD でも成り立つ。直すかは開発者がモックを見て決める** |
| 37 | `punish-search-has-two-kinds-of-reject` | (c) | **次へ送った** | 次の画面の MS（候補・未起票）。**★`M44-01` で画面へ当て込み済み・HEAD でも成り立つ。直すかは開発者がモックを見て決める** |
| 38 | `user-select-not-persisted-reads-as-bug` | (c) | **次へ送った** | 次の画面の MS（候補・未起票）。**★`M44-01` で画面へ当て込み済み・HEAD でも成り立つ。直すかは開発者がモックを見て決める** |
| 39 | `tag-category-color-one-way-only` | (c) | **次へ送った** | 次の画面の MS（候補・未起票）。**★`M44-01` で画面へ当て込み済み・HEAD でも成り立つ。直すかは開発者がモックを見て決める** |
| 40 | `mycombo-page-header-excessive` | 後から | **直した** | `M44-05`（`CHANGE-244` d。ヘッダ 3 行を撤去・総数は残さない＝`D-972`） |
| 41 | `combo-list-memo-column-overflows-actions` | 後から | **やらないと決めた** | **幅 1920 は `M44-05` で 0。幅 1280 の残り（326px ／ 334px）は許容**（`D-976`）。`DES-005` §4.4.1 |
| 42 | `combo-editor-basic-tab-still-long` | 後から | **次へ送った** | **別枠のサブ（開発者と決める）**（`D-974`「まだ割り付けない」。材料はそろった） |
| 43 | `game-update-card-copy-action-unverified` | 後から | **次へ送った** | **★照合されていない**——`M44-05` の指示書 §4.6 に足したが、同サブの設計伝達レポートに記載が無い。⇒ **`M44-05` の製造に追補で照合させるのが推し**（`M43-01` と同じ扱い＝`D-996`）。できなければ 次の画面の MS（候補・未起票）。**★【2026-09-26 追記＝`D-999`】照合済み・元から無かった**（`M44-05` 完了報告 §4 ／ レビュー 1-7。E2E を足した）。**⇒ 処遇は「直した」に数え直す**（本表の件数は書いた時点の値として残す） |
| 44 | `recipe-step-list-no-testid` | 後から | **次へ送った** | **エディタの枠が落ち着いた後の別サブ**（元の割付） |
| 45 | `setplay-suggestion-approach-step-filter` | 後から | **次へ送った** | `M47`（`D-991`） |
| — | `P-55`（技の並び順・ボードの保留） | (d) | **次へ送った** | 次の画面の MS（候補・未起票）。**★案 (ii) `display_order` 列はスキーマ変更**（`phase5-overview` §2.4） |

**★状態欄の更新**——設計卓が同じ手番で `followup-backlog.md` の上の 45 行へ「【2026-09-26 M44 クローズ＝`D-997`】」の注記を足した（原稿ではなく実施）。

## 3. 開発者に確かめること

1. **(c) の 22 行と `P-55` の送り先**——設計卓の案は「**次の画面の MS**（`phase5-overview` §3 の候補に足す・未起票）」。**`M44-01` のモックで直すかどうかを開発者が決める前提の行であり、`M44` の実装サブ 4 本はこれらを射程に入れなかった。** 別の案＝`M45`（内部品質）の RESEARCH で束ね直す。
2. **`game-update-card-copy-action-unverified`**——`M44-05` の製造がまだ残っていれば、追補で照合させるか。**★【2026-09-26 決着＝`D-999`】追補は要らない**——完了報告 §4 に照合の結果が在った（元から無い・E2E あり）。設計卓が設計伝達レポートだけを見て「照合されていない」と書いた。

## 4. 残るもの（`M44` の外）

- **`page-h1-missing-on-five-routes`**（`M44-05` §4-3）／ **`manual-follow-m44-05-layout-and-titles`**（`M42-05` の候補）／ **`import-order-baseline-lower-after-m44-05`** ／ **`code-facts-stale-after-m44-05`**——`D-995` で followup §EV に登録済み。**`M44` の母集団ではない**（割付欄に `M44` を持たない）。

---

*以上、M44 クローズ報告。配置 `docs/handover/m44-close-report.md`。*
