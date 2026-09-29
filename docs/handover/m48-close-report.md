# M48 クローズ報告（画面の分かりやすさ）

| 項目 | 内容 |
|------|------|
| 文書ID | M48-CLOSE-REPORT |
| 作成日 | 2026-09-29 |
| 作成者 | 設計担当 Claude（設計卓・フェーズ5 期） |
| 位置づけ | `M48-overview` §6 ／ `phase5-overview` §6.2 の「割り付けた行の処理」 |
| 裁定 | ボード `D-1059` |

---

## 1. 結果

- **サブ**＝`M48-01`（事実の調査と撮影）／ `M48-02`（コンボの画面の文言と配置）／ `M48-03`（確定反撃 ・ゲーム更新 ・取込 ・ゴミ箱）／ `M48-04`（設定画面の整理）／ `M48-05`（ユーザー選択をサーバのセッションに）／ `M48-06`（仮想コントローラで表記が出ない技の調査）／ `M48-RESEARCH-01`（プリセットに行が無い技の原因）／ `M48-07`（画面の小さな直し 3 件）／ `M48-08`（プリセットの表記を派生技にも ・被ったら優先の 1 つ）。**すべて受理済み。**
- **CHANGE**＝`247`（`M48-02`）・`248`（`M48-03`）・`249`（`M48-05`）・`251`（`M48-04`）・`252`（`M48-06`）・`255`（`M48-07`）・`256`（`M48-08`）。**すべて反映済み。**
- **スキーマ変更 0。マイグレ 1 本**＝`000012`（`M48-08`＝組み込みプリセットの行）。**新規依存 0。**
- **開発者の手動確認**＝`M48-02` 〜 `M48-08` の各サブ。
- **★次の公開に入る**（`D-1039`）。

### 1.1 完了の観点（`M48-overview` §6）

| # | 観点 | 判定 | 根拠 |
|---|---|---|---|
| 1 | §2 の 23 件すべてに処遇が付いている | **満たす** | §2.1 |
| 2 | 直した行について、説明書の注記 ・弁解が要らなくなったかを確かめ、要らなくなったものは外すか外す行を起こしている | **満たす（行を起こした形）** | **誤操作を招く記述は `M43-02` で直した**（6 件＝ch03 ・ch06 ・ch08 ・ch09 ・ch12 ・ch21）。**語が変わっただけの記述と画像は `usermanual-final-edition` へ送った**（`D-1038` ・`D-1039`。説明書の完成版は開発者が整形する） |
| 3 | 本報告に「割り付けた行の処理」節がある | **満たす** | §2 |

## 2. 割り付けた行の処理

**母集団**＝`M48-overview` §2 の **23 件**（22 行 ＋ `P-55`）＋ 本 MS の進行中に `M48` またはそのサブへ割り付けた **17 行**＝**40 行**（2026-09-29 の抽出。`followup-backlog.md` の割付欄に `M48` を持つ行）。

| 処遇 | 件数 |
|---|---|
| **直した** | **24** |
| **やらないと決めた** | **11** |
| **次へ送った** | **5** |
| **計** | **40** |

### 2.1 `M48-overview` §2 の 23 件

| # | スラッグ | 処遇 | 中身・送り先 |
|---|---|---|---|
| 1 | `combo-list-column-default-invisible-after-first-touch` | **直した** | `M48-02`（表示列メニューに「既定から変更しています」と「既定に戻す」） |
| 2 | `combo-list-filter-retention-scope-unreadable` | **直した** | `M48-02`（マイコンボも絞り込みを保持） |
| 3 | `setup-condition-tristate-reads-as-exclusive` | **やらないと決めた** | 開発者の裁定（語を変えると絞り込みの 1 段目が折れる＝`D-1026`） |
| 4 | `combo-detail-three-destructive-actions-indistinguishable` | **直した** | `M48-02`（ラベルだけ） |
| 5 | `import-parent-resolution-mark-contradicts-result` | **直した** | `M48-03`（3 値に） |
| 6 | `trash-mixes-two-origins-with-time-asymmetry` | **やらないと決めた** | `M48-03` で調べた結果、データから由来を見分けられない＝据え置き（`D-1028`） |
| 7 | `game-update-two-edit-entrances-behave-differently` | **直した** | `M48-03`（戻り先を引き継ぐ） |
| 8 | `punish-absent-move-has-two-different-causes` | **やらないと決めた** | 今の除外のまま（開発者＝例外はジェイミーの点辰だけ。`D-1014`）。**増えたら見直す**＝`punish-zero-damage-starter-revisit` |
| 9 | `punish-two-registration-paths-differ-in-auto-adopt` | **直した** | `M48-03`（ボタンの書き分け ・FR301 でも採用） |
| 10 | `punish-list-third-section-nesting-unreadable` | **直した** | `M48-03`（同じ段の見出し 3 つ） |
| 11 | `preset-vs-moves-grid-role-split-not-discoverable` | **やらないと決めた** | 開発者＝直さない（前提が変わった） |
| 12 | `punish-unknown-damage-fix-requires-moves-grid` | **やらないと決めた** | 手動確認の判定は変えない ・窓口の案内も出さない（開発者＝`D-1014`） |
| 13 | `password-recovery-notice-duplicated-in-two-screens` | **やらないと決めた** | 開発者＝やらない（設計書に理由あり） |
| 14 | `game-update-badge-only-on-detail` | **やらないと決めた** | 開発者＝やらない（受け入れた代償） |
| 15 | `import-screen-has-two-names` | **やらないと決めた** | 開発者＝やらない（前提が変わった） |
| 16 | `intake-japanese-export-katakana-asymmetry` | **直した** | `M48-02`（「書き出し」へそろえた） |
| 17 | `settings-screen-has-six-sections` | **直した** | `M48-04` |
| 18 | `combo-list-carries-too-many-roles` | **やらないと決めた** | 開発者＝やらない |
| 19 | `combo-editor-has-fourteen-display-items` | **やらないと決めた** | 開発者＝やらない（タブ分けで目的は達成）。**残課題＝タブの切り替えの導線は `M48-02` で直した**（#25） |
| 20 | `punish-search-has-two-kinds-of-reject` | **直した** | `M48-03`（「不採用」2 種の語） |
| 21 | `user-select-not-persisted-reads-as-bug` | **直した** | `M48-05`（サーバのセッションに持つ。`D-401` の案 α を撤回） |
| 22 | `tag-category-color-one-way-only` | **やらないと決めた** | 開発者＝直さない（「あまり親切にし過ぎるのも逆効果」＝`D-1014`） |
| P-55 | 技の並び順 | **直した** | `M48-02`（一部のキャラだけの辞書。辞書が無いキャラは今のまま） |

### 2.2 進行中に割り付けた 17 行

| # | スラッグ | 処遇 | 中身・送り先 |
|---|---|---|---|
| 23 | `combo-editor-draft-toggle-next-to-save` | **直した** | `M48-02` |
| 24 | `combo-editor-tab-scroll-button-always-shown` | **直した** | `M48-02` |
| 25 | `combo-editor-tab-switch-shortcut` | **直した** | `M48-02` |
| 26 | `materialize-fr301-drops-adoption` | **直した** | `M48-03` |
| 27 | `punish-list-already-materialized-comment-stale` | **直した** | `M48-03` |
| 28 | `des005-drive-parry-jp-tab-claim-stale` | **直した** | `M48-03`（`DES-005` §5.20 を as-built へ） |
| 29 | `user-select-multi-tab` | **直した** | `M48-05` |
| 30 | `vc-preset-label-missing-some-moves` | **直した** | `M48-06` で原因（行が無い＝データ）を確かめ、`M48-08` で派生技にも表記を付けた（行なし numeric 558 → 310） |
| 31 | `punish-search-long-move-name-wraps` | **直した** | `M48-07` |
| 32 | `punish-screens-preset-alias-label` | **直した** | `M48-08` |
| 33 | `character-search-substring-not-prefix` | **直した** | `M48-07` |
| 34 | `vc-normal-tab-direction-pad-on-mobile` | **直した** | `M48-07` |
| 35 | `m48-02-usermanual-and-lessons` | **次へ送った** | 説明書＝`usermanual-final-edition` ／ 教訓＝設計卓（log のバッチ反映） |
| 36 | `m48-03-usermanual-and-lessons` | **次へ送った** | 同上 |
| 37 | `usermanual-settings-screen-follow` | **次へ送った** | `usermanual-final-edition` |
| 38 | `m42-05-manual-screenshots` | **次へ送った** | 次の公開では撮らない（`M43-02` が「参考（以前の画面）」を添えた＝`D-1038`）。撮り直しは `usermanual-final-edition` |
| 39 | `target-combo-preset-alias-readability` | **次へ送った** | 次の公開の後（表記の形は開発者が決めた＝`D-1051`。`M43` のデータの訂正の束か画面の後続） |

**★数え直し**＝直した 24（#1 ・#2 ・#4 ・#5 ・#7 ・#9 ・#10 ・#16 ・#17 ・#20 ・#21 ・P-55 ・#23〜#34）／ やらないと決めた 11（#3 ・#6 ・#8 ・#11〜#15 ・#18 ・#19 ・#22）／ 次へ送った 5（#35〜#39）。

**★状態欄の更新**——設計卓が同じ手番で `followup-backlog.md` の上の 40 行（`P-55` はボードの保留のため除く＝39 行）へ「【2026-09-29 `M48` クローズ＝`D-1059`】」の注記を足した（原稿ではなく実施）。

## 3. 開発者に確かめること

**なし。** 次へ送った 5 行の送り先は各行のとおり。

## 4. 残るもの（`M48` の外）

`M48` のサブが出した行。**割付欄に `M48` を持たないため母集団ではない。** いずれも followup に登録済み。

| スラッグ | 出所 | 送り先 |
|---|---|---|
| `seed-alias-distinct-notation-for-collision-losers`（空中の技に `j.`） | `M48-08` | 次の公開の後（`M43` のデータの訂正の束。開発者が方向を決めた＝`D-1051`） |
| `m48-08-alias-collision-review` | `M48-08` | `M43` |
| `intake-token-stage-silent-min-id` | `M48-08` | 未割付 |
| `custom-preset-alias-length-limit` | `M48-08` | 次の公開の後（直す＝開発者） |
| `seed-progress-alias-delta-procedure` | `M48-08` | 次の seed 波の前（`M43`） |
| `usermanual-punish-screens-wider-images` | `M48-07` | `usermanual-final-edition` へ統合済み |
| `import-order-baseline-99-after-0927-merges` | `M43-03` の報告（`M48` 系の合流で増えた） | 改善レーン |
| `m48-0N-lessons-to-log` | 各サブ | 設計卓（log のバッチ反映） |

---

*以上、M48 クローズ報告。配置 `docs/handover/m48-close-report.md`。*
