# ドキュメント整理レポート(/cleanup_docs)— 2026-09-22

| 項目 | 内容 |
|------|------|
| 文書ID | CLEANUP-REPORT-20260922 |
| 実行コマンド | `/cleanup_docs`(3 回目。引数=下記 §0 の開発者回答。**コマンド自己改善は行わない**)|
| 対象読者 | 開発者、後続の整理工程担当 |
| 位置づけ | `/cleanup_docs` の **Stage 1(重複検出 + 再構成計画)・Stage 2(実施記録)・Stage 3(検証)**。§0〜§9 と「■ 未決事項」は Stage 1 時点の原文。**開発者回答と実施は §10、検証は §11** |
| 前回 | `cleanup-report-20260627.md`(2026-06-27、フェーズ2 完了時。コマンド自己改善 + 重複ほぼ無しで結論)|
| 実測基準 | branch `chore/phase5start` @ `08ccc725`(clean) |

---

## 0. スコープ前提(開発者回答の逐語転記)

2026-09-22、前回 Stage 0 の中断要請に対する回答:

1. 前回クリーンアップ日: 「クリーンアップはしばらくしていないので分からない」→ **実測で 2026-06-27**(`cleanup-report-20260627.md`、commit `b83530ad`)
2. 追加で完了したマイルストーン: 「わからない」→ 実測で **M13〜M35・M38・M39 他がクローズ、M36・M37 は全サブ受理・M40 は途中**(progress-summary 未反映分は §1.4)
3. 現行 handover = `phase4-to-phase5-handover.md`: 「はい」
4. 完了扱いの範囲: 「phase4 に属する範囲。ただし phase3 もひょっとしたらクリーンアップされていない可能性がある。その場合は phase3 も。」→ **前回が 6/27(フェーズ2 完了時)なので phase3・phase4 の両方を対象とする**
5. CHANGE 範囲: 「把握していない」
6. 新規設計書: 「把握していない」→ 実測で **DES-007 以降の新設は無し**(`docs/design/` は 9 ファイルで不変)
7. AGENTS.md を編集可能に追加するか: 「いまのところは変えなくていい」→ **コマンドの一覧は変えない**。AGENTS.md は **読み取りのみ**、所見は「承認が要る候補」として §5 に分離
8. 「整理するだけ」→ **自己改善(コマンドファイル編集)なし**。コマンドの失効記述は §6 に所見として記録のみ

**重点範囲**: 6/27 以降にほぼ 3 倍へ肥大した 4 ファイル(playbook / supp-001 / progress-log / progress-summary)の **構造崩れ・失効・内部重複**。対象 4 ファイルへの 6/27 以降のコミットは 675 件。

---

## 1. 現状の実測

### 1.1 編集可能ファイルの規模

| # | ファイル | 行 | サイズ | 6/27 比 | 主な肥大源 |
|---|---|---|---|---|---|
| 1 | `CLAUDE.md` | 19 | — | 縮小 | 9/21 に `@AGENTS.md` インポートのみへ(規約 0 行)|
| 2 | `.claude/settings.json` | 265 | — | — | 冗長エントリ(§2 D11)|
| 3 | `design-instruction-playbook.md` | 3,546 | 362KB | — | §4 設計原則集 204KB(56%)・更新履歴 57KB(16%)|
| 4 | `phase4-to-phase5-handover.md` | 313 | 27KB | 新規 | 概ね差分型。失効 3 点 |
| 5 | `supp-001-detailed-design.md` | 2,425 | 305KB | 約 3 倍(101KB→)| ステータス欄 1 セル約 20KB・更新履歴約 47KB・§5.5.4 約 46KB |
| 6 | `progress-log.md` | 6,531 | **1,542KB** | — | phase3 697KB(45%)・phase4 587KB(38%)|
| 7 | `progress-summary.md` | 733 | 124KB | 約 2.2 倍(334 行→)| 更新履歴 17KB |
| 計 | | 約 15,800 | **約 2.4MB** | | |

> 参考(読み取りのみ): `AGENTS.md` 433 行・38KB。

### 1.2 機械検査(読み取りのみ・実行済み)

- `check-artifact-integrity.sh`: EXIT 0・違反なし
- `check-doc-inventory.sh`: 型に無いファイル 1 件＝`docs/progress/M26-04-scanoss-followup-report.md`。例外リストに **実在しない `m19-desk-status.md`** が残る
- `check-progress-log-index.sh`: 違反なし(129 件・ALLOW 17)
- `check-derived-docs.sh`: **code-facts / docs-map / retrospective-digest が陳腐化疑い** → §4 routing

### 1.3 最も大きい発見(要旨)

1. **progress-log は索引化(2026-08-11 裁定④)後のほうが 6 倍大きい。** M20-01 以降の 146 件は平均 7.5KB。`★横断課題` が完了報告・設計伝達レポートを 60〜85% 再掲している(語の照合による実測)。また **L4026 `## M19 Phase 2` 以降の約 150 件が `###` で書かれ、目次上すべて M19 Phase 2 の子になっている。**
2. **playbook §4 の並び順が崩れている**(4.1–4.30 昇順 → 4.64→4.31 降順 → 4.23 → 4.74→4.65 降順)。**同じ原理が別番号で 6〜7 回繰り返される族が 9 つある。**
3. **supp-001 の更新履歴表は 1.54.0 で止まっている**(本書は 1.77.0)。1.55〜1.77 は表頭ステータス欄に「以下は前版の記述：」で約 23 段連結されている。
4. **progress-summary に M32・M33・M36〜M40 と v0.1.0 公開(9/21)が無い。**

### 1.4 progress-summary 未反映のマイルストーン(実測)

M32(クローズ・D-889)／M33(D-907)／M38(D-901)／M39(D-916)／M36(全サブ受理・未クローズ D-914)／M37(8 サブ受理 D-881)／M40(進行中)。**⇒ 反映は `/update_progress_summary` の手番**(§4)。

---

## 2. 重複対応表

種別: 完全=完全一致 / 類似=類似記述 / 概念=概念重複。処置: **P**=ポインタ化 / **K**=敢えて残す / **F**=失効是正 / **R**=他オーナーへ

### 2.1 ファイル間

| ID | 箇所 | 種別 | 処置 | 根拠 |
|---|---|---|---|---|
| D1 | AGENTS §5 ⇔ supp-001 §5.5.1(L1073-1083)| 類似 | **K** + F | 前回判断を維持。ただし L1080「下書きシリアライザ」(FR603 は CHANGE-016 で廃止)・L1082「E2E で補完(フェーズ3)」の 2 語は失効 |
| D2 | AGENTS §6 → `rules-dependency-policy.md` → supp-001 §5.7(L1874-1927)| 類似・**循環** | P(supp 側の規則部)| rules 側は「正本は本書」と名乗りつつ L20 で supp §5.7 へ戻している。supp 側は D-764(版固定・indirect→direct 昇格)が無く「メジャー以外は先に提案」と**現行と食い違う**。supp にだけある「推奨ライブラリ表(ライセンス列)」は残す |
| D3 | playbook §11.2(L2811-2826)⇔ AGENTS §8 progress-log 索引 | ほぼ完全 | P(playbook 側)| M19-04b/c/d の由来まで同じ文面 |
| D4 | playbook §1.1(L142-151)・§20 用語集(L3469-3488)⇔ `roles-and-routing.md` | 概念・内容も古い | P | 役割の正本は roles-and-routing。§20 反映係の行(約 2KB)は D-196 全文を抱えており、v2.8.0 の「条文を二重に持たない」に反する |
| D5 | playbook §4.25(L1132-1160)⇔ AGENTS §10.Y | 類似 | P + 経緯は残す | orphan 検出を棄却した経緯(L1154-1158)は playbook にしか無い |
| D6 | playbook §4.62.3「常設検査 6 本」⇔ `rules-machine-checks.md`(19 本)| 概念 | **K** + ポインタ 1 行 | 設計卓が回す部分集合としては意味がある |
| D7 | playbook §8 Plan Mode ⇔ AGENTS §9 | 概念 | **K** | 対応表で正本を分けている |
| D8 | playbook §4.8 列挙定数 ⇔ AGENTS §4 / architecture-patterns §4 | 概念 | **K** | 役割分担を本文で明記済み(前回 D3)|
| D9 | supp-001 §5.5 ⇔ retrospective-digest | 概念(軽)| **K** | digest が「T: SUPP-001 §5.5 に組込済」として指す行き先。正本と派生の関係は正しい |
| D10 | progress-log `★横断課題`(M20-01 以降 146 件)⇔ 各完了報告・`design-reports/*` | 類似(語の 60〜85%)| **要裁定**(§3.3 案 C)| 裁定④「完了報告に書けないものだけ」に反する実態。ただし同裁定は「過去節は遡及改訂しない」とも定める |
| D11 | `settings.json` 内部 | 完全(包含)| 整理候補 | `Bash(pnpm:*)` が pnpm 系 15 行を包含／引数なし形と `:*` 形の二重(git status・branch・reset・rm・sudo)／chmod・mkfs・`.env` 系の表記ゆれ。**害はない**(→ 未決 Q6)|
| D12 | AGENTS §7 git 段落(L189-192)⇔ §10「Git 操作」(L307-317)⇔ `remote-ops.md` §6.3 | 類似・一部逐語 | **承認が要る候補**(AGENTS は編集対象外)| 合計約 5.8KB(AGENTS の 15%)。武装中の禁止(L191 と L317)はほぼ逐語。「正史 main へは反映されない」は 3 回出る。安全規則の二重化の域を超えている |
| D13 | AGENTS §9 ⇔ §10.Y 表 ⇔ roles-and-routing:116(D-838 記録先)| 類似 | 承認が要る候補 | §10.Y 側はポインタに縮められる |
| — | 現行 handover §5.3 運用ルール 9 件 ⇔ AGENTS §8〜§10 | 類似 | **K** | 前任と同じ形。:279「キットが一覧だけになると規律が落ちる」が意図を明示 |
| — | settings.json ⇔ AGENTS §10 | 文脈差 | 重複でない | 機械強制とお願い(前回と同じ判断)|

### 2.2 ファイル内部

| ID | ファイル | 内容 | 処置 |
|---|---|---|---|
| I1 | playbook §4 | 同じ原理の族が 9 つ: 実在の確認(§4.9/4.22(2)/4.26/4.55/4.58/4.68/4.71)、母数(§4.21(3)/4.32/4.39/4.40/4.41/4.59/4.66)、原文引用(§4.34/4.57/4.65)、as-built(§4.43/4.54)、両立しない条件(§4.48/4.61/4.67)、破壊確認(§4.28/4.32)、二重保持のずれ(§4.18/4.47/4.50/4.72)、時点依存(§4.11.4/4.56/4.69)、grep 例(§4.3/1.4.4/5.3/12.A-1/12.B-4)| **番号は凍結**。族ごとに「関連: §4.x」の 1 行を足す。実例ブロックの短縮は未決 Q3 |
| I2 | supp-001 | §5.5.4 見出しが 2 つ(L1178 と L1815)。L1178 は「(6)〜(9)」と書くが中身は (25) まで。規約 (10) が 2 回(L1229・L1300)| **規約番号は外部 72 ファイルが参照しているため付け替えない**。見出し文言だけ直す |
| I3 | supp-001 | 更新履歴表は 1.54.0 止まり・順不同(1.20・1.27 が欠)。1.55〜1.77 はステータス欄 L8 に約 23 段連結 | ステータス欄を最新 1 段にし、1.55〜1.77 を表へ 1 行ずつ移す(情報は動かすだけで消さない)|
| I4 | playbook | 更新履歴(L16-84)が逆順・割れ行(L35/36/38 は行頭の `"` で表が崩れる)。**2.2.0/2.3.0 の本文が EOF L3546 に孤立**(`*以上*` の後)| 割れ行を修復し、孤立行を表へ戻す(followup `playbook-revision-history-gap` の一部を満たす)|
| I5 | progress-summary | 節の並びが §1-18 → §21-36 → §19 → §20。更新履歴も順不同 | 物理順を §19/§20 の後へ直すか、節番号は凍結して並びだけ直すか(未決 Q5)|
| I6 | progress-log | 見出し階層が崩れている(L4026 以降の約 150 件が `###`)。順序の逆転 5 か所(M9-03/02、M26-05/04、M37-06/05、M40-02/01、冒頭 M3→M2→M1)| **check スクリプトが見出しを照合する**ため、昇格はスクリプトの正規表現を確認してから(未決 Q2)|

---

## 3. 失効記述と圧縮候補

### 3.1 失効(事実と食い違う)— 是正は低リスク

| ID | 箇所 | 失効内容 | 正 |
|---|---|---|---|
| F1 | handover:45 | 「`git fetch` は settings.json の deny」| D-929(9/21)で allow。**本書は 9/21 以降の起草なので「書いた時点で既に失効」**。注記で直す(時点の事実として残すか)|
| F2 | handover:216 §4-2 #6 | retrospective への合流が未了 | `retrospective-log.md:2345-2346,2366` に E-506・E-507・M-215 が載っている |
| F3 | handover:203 §4-1 | ubuntu-26 移行が未対応 | 546e9187 で release・pr-checks は固定済み。nightly は `ubuntu-latest` のまま(→ followup の同期は §4 へ routing)|
| F4 | playbook §4.60(L1466)・§4.69(L2351)| 製造は fetch/pull/merge も deny | D-929 で allow |
| F5 | playbook §17.2(L3372-3376)・§4.6.4(L516)| shadcn/ui・React Hook Form が未導入 | M7-01/02 で導入済み(architecture-patterns §1.2・§8)|
| F6 | playbook §11.1・§11.4 冒頭・§19(L3463)| progress-log は全量記録 | §11.2 で索引化済み。**同じ文書内で矛盾している** |
| F7 | playbook §15.5-15.7・§21(L3184-3542)| 反映係・「親は設計書を直接編集しない」| 2026-08-11 に反映係を廃止。§4.62.1 受理 8 手と矛盾。本文自身が「M18/M19 の残タスクまで」と寿命を宣言している |
| F8 | playbook §16.4.1-16.4.3 | `/mnt/user-data/outputs/` 前提・git 操作は行わない | §4.62.1 受理 8 手(commit/push を含む)|
| F9 | playbook 切れた参照 | `archive/handover_1.md`(L3452。実体は `phase1/`)・`m9-03-followup-backlog.md`(L755)・`docs/postmortem/`(L3457)・「§6.5 DoD」(L322)・「§12.1」(L2485。現 §12.B-1)| 実パス・実節へ直す |
| F10 | playbook §2.1 テンプレ骨格(L208-273)| `docs/instructions/templates/M{N}-{NN}-{slug}.template.md` と節の構成がずれている。**テンプレ側は「矛盾時は Playbook を正」と宣言している** | どちらへ寄せるかは設計卓の判断(→ 未決 Q4)|
| F11 | supp-001 §7.2(L2257-2264)| `internal/service/combo/{create,update_recipe,...}.go` など 8 パス | **どれも実在しない**(実体は `service.go` ほか)。外部から 17 回参照されている節 |
| F12 | supp-001 §6.2・§6.4・§6.5・§8・L671・L1348・§1 L96 | Plan Mode「M0/M1 全指示書」(AGENTS §9 と矛盾)・「CLAUDE.md が正本」・完了済みの作業リスト・不在パス | 注記またはポインタ |
| F13 | progress-summary §19 | B-1〜3・E-3・F-2 は解消済み。旧マイグレ番号は M33 で畳まれて存在しない | 節の冒頭に「M17 時点で凍結・正本は followup-backlog」と明記する |

### 3.2 圧縮候補(推定)

| ID | 対象 | 内容 | 推定減 | 情報の扱い |
|---|---|---|---|---|
| C1 | playbook 更新履歴 v2.21.0 以前 + §18.4 v2.0.0 記録 | `docs/handover/phase3/` へ切り出し、ポインタ 1 行を残す | 約 60 行・38KB | 移すだけ |
| C2 | playbook §15.5-15.7・§21 | phase3 へ切り出してスタブを残す(§21.3 の一般則 3 項は本体に残す)| 約 110 行・15KB | 移すだけ |
| C3 | playbook §16.2 起票実績(CHANGE-012 止まり)| registry へのポインタにする | 約 18 行 | registry に在る |
| C4 | playbook §1.1・§20 反映係 | roles-and-routing へのポインタにする(D4)| 約 2KB | 正本に在る |
| C5 | playbook §4.31-4.74 実例ブロック | 族ごとに要旨 1〜2 行 + D-/M- 番号へ畳む | 350〜450 行(30〜40%)| **要旨は残す**。一般則の一次源は playbook にしか無い(未決 Q3)|
| C6 | playbook §4 の物理順 | 番号昇順へ並べ替える(番号は変えない)| 0 | 探しやすさのため |
| C7 | supp-001 ステータス欄 + 更新履歴 | I3 の正規化。1.0〜1.34 を要約行に畳む | 15〜40KB | 1.55〜1.77 は移すだけ。畳む分は git に残る |
| C8 | supp-001 §8・§6.1・§6.2 | 1 行の歴史ポインタにする | 約 5KB | §6.1 のモデル名は記録として残すか(D-274 に準ずる)|
| C9 | supp-001 §5.7 規則部 | rules-dependency-policy へ寄せる(D2)| 約 1.5KB | 推奨ライブラリ表・inbound/outbound の注記は残す |
| C10 | supp-001 表頭 L12-22 CHANGE-166 実測 | §5.5 へ移す | 0 | 移すだけ |
| C11 | progress-summary §19 | 凍結宣言 + ポインタにし、表は `docs/progress/phase3/` へ | 約 7KB | 移すだけ |
| C12 | progress-summary §20 更新履歴 | 要約する | 約 10KB | — |

### 3.3 progress-log の選択肢(最大の論点・**裁定が要る**)

| 案 | 内容 | 削減 | 支障 |
|---|---|---|---|
| **A** | フェーズ1・2(L12-3182、3,171 行)を既存の `docs/progress/phase1/`・`phase2/` へ**書き換えずに**移し、各サブ 1 行の索引(約 44 行)を残す | 約 247KB(16%)| この時代は完了報告が無いため check は壊れない。ただし `progress-log.md:NNN` 形式の行番号参照 30 箇所(L1615〜L6004 を指す)がずれる |
| B | A に加え M13〜M19 前半(L3183-4025)を `phase3/` へ | 計 約 23% | `check-progress-log-index.sh:55` が単一パス固定のため、約 20 件が NG になる → スクリプトの改修が要る(本コマンドのスコープ外)|
| C | 裁定④以降の 146 件の `★横断課題` を 1 項目 1 行へ圧縮する | **約 0.9〜1.0MB(60〜65%)** | **遡及改訂であり裁定④・D-535 と衝突する**。§J へ転記済みかの突合が 1 件ずつ要る |
| D | フェーズ5 開始を機に現ファイルを丸ごと凍結し、新しい progress-log を始める | 現役は約 2KB | check・製造 CLI 3 本・update_progress_summary・next_milestone_kit・next_phase_kit が単一パス前提。スクリプトの複数ファイル化が必須 |

**推奨**: **本クリーンアップでは progress-log 本文を動かさない**。行うのは I6(見出し階層)の是正可否を決めることだけ。A〜D は裁定④・D-535 の再判断と check スクリプトの改修を伴うため、**設計卓の案件として routing する**(§4)。A だけを今回やるなら、行番号参照 30 箇所の対応表を移送先の冒頭に置く。

---

## 4. 本コマンドのスコープ外への routing

| 項目 | routing 先 | 根拠 |
|---|---|---|
| progress-summary への M32・M33・M36〜M40・v0.1.0 公開の反映 | `/update_progress_summary`(M 単位)| 同コマンドの管轄 |
| code-facts / docs-map / retrospective-digest の陳腐化 | `/regen_code_facts`・`/regen_docs_map`・`/retrospective-digest-update` | 自動生成・コマンド管理(Q/R)。docs-map は `.html` を拾わない(`codex-sandbox-rebuild-checklist.html` が未掲載)|
| `followup-backlog.md:2578` の runner 状態(nightly は未固定)| 設計卓(§J)| T:設計卓だけが書く(D-838)|
| handover §6.2「実機 exe で初めて出た 2 件」(マイグレ停止・ウィザードの飛び)が retrospective-log・architecture-patterns に見当たらない | 設計卓 → retrospective-log 追記候補 | F〜H はコマンド管理(キーワード grep のみの判定。別の表現で入っている可能性あり)|
| progress-log 案 A〜D・check スクリプトの複数ファイル化 | 設計卓(裁定④・D-535 の再判断)| §3.3 |
| docs/handover 直下の完了済みファイル(phase2-to-phase3 / phase3-to-phase4 / m19-to-m20 / m21-to-m22 / m19・m22〜m24-close-report / M19-DESIGN-01〜09 / 20260909-claude-feature-autonomy-report / codex-sandbox-rebuild-checklist.html)を `phase3/`・`phase4/` へ移す | 開発者 + 設計卓 | 編集禁止 J(凍結)。`check-doc-inventory.sh`(P)の EXCEPT 行・TYPES の同期が要る。参照数は 3〜33 ファイル。`SF6セットプレイ-ドメイン知識集成.md` は恒久資料なので移さない |
| `check-doc-inventory.sh` の失効 EXCEPT(`m19-desk-status.md`)・型外の `M26-04-scanoss-followup-report.md` | 設計卓 | scripts/ は P |
| AGENTS.md D12/D13・`AGENTS.md:226`「検査表 19 本」(実数 20、`check-migration-license.sh`・`check-public-snapshot.sh` が未掲載)・AGENTS §1「現在フェーズ3」| 開発者承認(一覧外)| §0-7 |
| `rules-dependency-policy.md` L20 の supp への逆参照(D2 の循環の片側)| 設計卓 | docs/process は P |
| cleanup_docs 自身の失効(§6)| 次回「自己改善」指定時 | §0-8 |

---

## 5. 役割別参照分離(既存設計を維持)

| 役割 | 主資料 | 読まない資料 |
|---|---|---|
| 設計卓(Claude Code・設計担当) | playbook / roles-and-routing / SUPP-001 / 設計書本体 / docs-map / 現行 handover / followup-backlog / retrospective-digest / parallel-board | 製造のレビューチェックリスト |
| 製造担当(Claude Code / Codex) | AGENTS.md / 指示書 / SUPP-001 / code-facts / docs/process/rules-* | playbook |
| レビュー担当 | AGENTS.md / 指示書 + レビューチェックリスト / SUPP-001 | playbook |
| 開発者 | 全資料 + human-notes | — |

- 役割明示ヘッダはどの編集可能ファイルにも在る。**追加の編集は不要**。
- **ただし playbook ヘッダ L8-10 の対象読者・更新者が「M5 以降」「M2–M4 担当」のまま**である。
- また playbook §1.1 の「設計担当 Claude(チャット形式)」は、Claude Code の設計卓になった実態とずれている(F 扱い、C4 に含める)。

---

## 6. 本コマンド自身の失効(所見のみ・今回は直さない)

- `.claude/commands/cleanup_docs.md` の編集可能 #4 が「本実行の現行 = phase2-to-phase3」のままである。
- 編集可能 #1 が `CLAUDE.md` である(正本は 9/21 から AGENTS.md)。
- 編集禁止 M の `docs/postmortem/` は存在しない。直下の `human-notes/` が一覧に無い(P で禁止扱い)。
- 権限境界に「commit は開発者」とあるが、AGENTS §7 は commit を許可している(→ 未決 Q7)。

---

## 7. 「絶対に欠落させない情報」の保全保証

| 情報 | 現所在 | 整理後の所在 |
|---|---|---|
| playbook §4.31-4.74 の一般則とその由来(M-78〜M-105・D-594〜D-911・M-166・D-852 他)。**digest・retrospective-log にほぼ無い** | playbook §4 | 同じ場所・同じ番号(C5 でも要旨と ID は残す)|
| §4.17 破壊的マイグレの定型(D-926)・§4.22 非対称・§12.0 読込原則(M-107)・§4.62.1-5 設計卓の作法・§16.1/16.3/16.4.1・§4.25 orphan 棄却理由・§4.28 捏造禁止(D-532)・§4.60 先行反映 4 手順・§4.46(D-600)| playbook | 不変 |
| playbook 更新履歴の全版と孤立行(2.2.0/2.3.0)| playbook L16-84・L3546 | C1 採用時は `docs/handover/phase3/` の切り出し先 + ポインタ。孤立行は表へ戻す |
| §7.2/§7.4 の実モデル名(D-274 により書き換えない)| playbook | 不変 |
| supp-001 §5.5.2〜§5.5.9 の規約番号 (1)〜(25)・(a)〜(i)・CHANGE-193 例外条項 | supp-001 §5.5 | **番号・本文とも不変**(見出し文言のみ是正)|
| supp-001 §2.7 の欠番・ライセンス層 B・次番号 `000010`/§3.2 の 4 軸「不問」(CHANGE-219)/§2.2/§5.9/§7.1.1/§7.3/§7.5/§5.5.1 の workers・retries の根拠 | supp-001 | 不変 |
| supp-001 1.55〜1.77 の改訂と CHANGE/D/M の対応(**ステータス欄にしか無い**)| supp-001 L8 | 更新履歴表へ 1 行ずつ移す(I3)|
| supp-001 §5.7 の推奨ライブラリ表・inbound/outbound の区別 | supp-001 §5.7 | 同じ場所に残す(C9 は規則部だけ)|
| progress-log M1〜M13 の全記録(**完了報告が無く唯一の源泉**)・M1 既知制限・M14-01/02/03a・M15-02/05/06・M16-04/07・CVE・Codex sandbox・M11-01 事後修正・M19 Phase 2 のマイグレ消費 000064-000068 | progress-log | **不変**(案 A 採用時は phase1/・phase2/ へ書き換えずに移し、索引を残す)|
| progress-log M32・M33・M36〜M40・改善レーン束 A〜E(summary 未反映)・未転記の `★横断課題` | progress-log L5943-6531 他 | 不変 |
| progress-log の各見出し ID(check の照合対象)と、`progress-log.md:NNN` 参照 30 箇所が指す行 | progress-log | I6 を是正する場合も ID 文字列は不変 |
| progress-summary の CHANGE 範囲・消費マイグレ・主要決定・§36 の M14 第四波・§19 の旧 ID 名前空間と解消記録 | progress-summary | 不変(C11 採用時は §19 の表を phase3/ へ移してポインタ)|
| 現行 handover の §1〜§6 | handover | 不変(F1〜F3 は注記を足すだけ。原文は消さない)|

---

## 8. 推定削減量

| シナリオ | 対象 | 推定減 | 総量比 |
|---|---|---|---|
| 最小(失効是正 F + 構造 I + C3/C4/C6/C10)| playbook・supp・summary・handover | 約 10KB | <1% |
| 標準(最小 + C1/C2/C7/C8/C9/C11/C12)| 同上 | 約 90〜120KB | playbook 約 −15%・supp 約 −15%・summary 約 −15% |
| 標準 + C5 | 同上 | さらに 350〜450 行(約 60〜80KB)| playbook 約 −35% |
| progress-log 案 A / C | progress-log | 247KB / 0.9〜1.0MB | 総量 −10% / −40% |

**役割別の実効読み取り量**: 設計卓の主資料(playbook + supp)は標準で約 667KB → 約 560KB(C5 込みなら約 490KB)。製造の主資料(AGENTS + supp)は supp の分だけ減る。

---

## 9. Stage 2 コミット粒度(提案)

| # | 内容 | 対象 | 性質 |
|---|---|---|---|
| S1 | 失効是正(F1〜F9・F11〜F13)| handover / playbook / supp / summary | 小さな事実修正。注記方式 |
| S2 | 構造是正(I2〜I5・C6 の並べ替え)| playbook / supp / summary | **移動のみ・内容不変**(レビューしやすさのため単独コミット)|
| S3 | 族の横断参照 1 行(I1)+ ポインタ化(D2・D3・D4・D5・C3・C4・C9)| playbook / supp | 重複削除 |
| S4 | 切り出し(C1・C2・C11)| playbook / summary → `docs/handover/phase3/`・`docs/progress/phase3/` | 移動 + スタブ |
| S5 | 履歴の正規化(C7・C8・C12)| supp / summary | — |
| S6(任意)| C5 実例の短縮 | playbook | Q3 次第 |
| S7(任意)| settings.json の冗長整理(D11)| settings.json | Q6 次第 |
| — | progress-log | — | 今回は触らない(Q1 次第)|

---

## ■ 未決事項(要回答)

> **重要な未決(Q1・Q2・Q3・Q4)が残っているため、Stage 2 には進んでいない。**

**Q1【重要】progress-log をどう扱うか**
- (a) 未決: §3.3 の案 A〜D のどれを採るか。本文を触らないか。
- (b) 推奨: **今回は触らない**(I6 の見出しも据え置く)。A〜D は設計卓で裁定④・D-535 を再判断してから行う。今回 A をやるなら、書き換えずに移し、行番号の対応表を付ける。
- (c) 回答が無いと: 総量 2.4MB の 64% を占めるファイルが未整理のまま残る。無断で進めると裁定④に違反する。

**Q2【重要】supp-001(設計書)を本コマンドで編集してよいか**
- (a) 未決: 本コマンドは supp-001 を編集可能に挙げている。一方 AGENTS §8 は「設計書本体は Claude Code が直接編集しない(設計担当が対応)」と定める。**矛盾があるときは止める**(§9 注記)ため確認する。
- (b) 推奨: 設計卓 = 本セッションの役割とみなし、**F11・F12 と I2・I3・C7〜C10 は許可**してもらう。規約番号と本文は不変とする。
- (c) 回答が無いと: S1・S2・S5 の supp 部分を保留する。

**Q3【重要】playbook §4.31-4.74 の実例ブロックを短縮するか(C5)**
- (a) 未決: 30〜40% 減るが、一般則の一次源は playbook にしか無い。
- (b) 推奨: **今回は見送る**。I1 の「関連 §4.x」1 行と C6 の並べ替えだけにする。
- (c) 回答が無いと: S6 を行わない(見送りが既定)。

**Q4【重要】playbook §2.1 テンプレ骨格と `templates/*.template.md` のずれ(F10)**
- (a) 未決: どちらを正とするか。テンプレは「矛盾時は Playbook が正」と言うが、実際にはテンプレの方が新しい。
- (b) 推奨: playbook §2.1 を「骨格の正本はテンプレファイル」というポインタに変える(テンプレ側の宣言も合わせて直すため、設計卓で判断)。
- (c) 回答が無いと: F10 は保留し、他は進める。

**Q5【軽微】progress-summary の節の物理順(I5)**
- 推奨: 番号は変えず、§19・§20 を末尾に置いたまま §36 だけを §18 と §21 の間へ移す。**あるいは据え置く**。回答が無ければ据え置く。

**Q6【軽微】settings.json の冗長整理(D11)**
- 推奨: 権限設定なので**今回は触らない**。コメント 2 点だけ直す(L8「CLAUDE.md(§10)」→ AGENTS.md、L11 の「merge」を deny 側から外す)。回答が無ければ、コメント修正も含めて触らない。

**Q7【軽微】コミットは誰が切るか**
- 本コマンドは「commit は開発者」、AGENTS §7 はチェックポイントコミットを許可している。
- 推奨: 本コマンドの規定に従い、**Claude は編集までとし、コミットは開発者が行う**。

**Q8【軽微】handover の F1〜F3 の書き方**
- 推奨: 原文は残し、「〔2026-09-22 cleanup 注記: 失効〕」を足す。

---

*以上。Stage 2 は上記の回答・承認を待つ。*

---

## 10. 開発者回答(2026-09-22・逐語)と Stage 2 の実施記録

> 「今回はコミットを許可する。1.古い期間をphase1, phase2, phase3へ移す。phase4についてはまだ残しておく 2.OK。現在は設計卓はいないのであなたが直して良い 3.見送り。playbookはphase5で作業ごとに分類する予定だったはず。そこで改善する見込みなので今は何もやらない 4.推奨案採用　範囲外作業のうちhandover直下の完了済みファイルの移動は実施してもらえますか？design-reportsも内部にフェーズごとのフォルダ（phase{N}）を切って移動してください。」
> 「コミットを許可するが巻き戻しができるようにチェックポイントごとにコミットしてください。」

Q5〜Q8 は回答が無かったため既定(推奨)どおり: Q5 据え置き／Q6 settings.json は触らない／Q7 は上記で「コミット許可」に上書き／Q8 注記方式。

| # | commit | 内容 | 対応 |
|---|---|---|---|
| 1 | `998de030` | Stage 1 レポート(本書)| — |
| 2 | `eddaa213` | SUPP-001 1.77.1: ステータス欄の過去版 23 段を原文のまま小節へ移設・CHANGE-166 ブロックを §5.5.4 (10) へ・§5.5.4 見出し・§5.5.1 失効 2 語・§5.7 規則部のポインタ化・§7.2 実在メソッド化・§1/§6 の失効注記 | Q2 / I2 / I3 / C9 / C10 / F11 / F12 / D1 / D2 |
| 3 | `5e475b70` | progress-summary §19 凍結宣言・切れた参照 2 本 | F13 |
| 4 | `d4af4d55` | 現行 handover の失効 3 点に注記 | F1〜F3 / Q8 |
| 5 | `389409f3` | playbook 2.54.1 §2.1 → テンプレートへのポインタ(テンプレ 2 本 + README の宣言も)| Q4 / F10 |
| 6 | `653e75b6` | progress-log のフェーズ1〜3 を `docs/progress/phase{1,2,3}/progress-log-phase{N}.md` へ無改変で移設・行番号の換算式・`check-progress-log-index.sh` を移設先も走査するよう拡張 | Q1(案 A+B)|
| 7 | `694833c8` | `docs/handover/` 直下の完了済み 19 本を phase2/3/4 へ(rename 100%)・`check-doc-inventory.sh` の EXCEPT 3 行 | 追加依頼 |
| 8 | `a88e9fe1` | design-reports 135 本を `design-reports/phase3/`(70)・`phase4/`(65)へ・`design_handover_report` の置き場規則 | 追加依頼 |
| 9 | `ab6b0a13` | docs-map 再生成(`LC_ALL=C.UTF-8`)| §4 routing の一部 |

**やらなかったこと**: playbook の §2.1 以外(Q3。F4〜F9・I1・I4・C1〜C6 はフェーズ5 の作業別分類で扱う)／C7 の 1.0〜1.34 の畳み込み・C8・C11・C12(圧縮系は承認範囲外と判断)／settings.json(Q6)／AGENTS.md(一覧外)／歴史記録中の旧パス(下記)。

---

## 11. Stage 3 検証結果(2026-09-22・HEAD `ab6b0a13`)

### 11.1 総量(整理前 `998de030` → 後)

| ファイル | 前 | 後 | 備考 |
|---|---|---|---|
| `progress-log.md` | 1,542KB / 6,532 行 | **590KB / 1,321 行(−62%)** | 移設分は phase1 193KB・phase2 66KB・phase3 698KB。**連結すると移設前と行単位で完全一致**を検算済み |
| `supp-001` | 305.0KB | 307.2KB | 移設のみで削除なし(注記・表の増分)。**表頭 1 セル 19KB → 約 0.6KB** |
| `progress-summary` | 124.4KB | 125.2KB | 注記のみ |
| playbook | 362.0KB | 362.0KB | §2.1 の骨格 68 行 → ポインタ 11 行(注記が長いぶん容量は横ばい)|
| `docs/handover/` 直下 | 33 項目 | **14 項目** | 完了済み 19 本を phase2/3/4 へ |
| `design-reports/` 直下 | 130 本 | **0 本**(phase3/ 70・phase4/ 65)| 以後の新規はフェーズ5 分として直下に積む |

**役割別の実効読み取り量**: 製造が完了時に開く `progress-log.md` は 1/2.6 になった。設計卓の主資料は横ばい(playbook はフェーズ5 で扱う)。

### 11.2 検査(すべて HEAD で実行)

| 検査 | 結果 |
|---|---|
| `check-artifact-integrity.sh` | 違反なし |
| `check-progress-log-index.sh`(+ `--self-test`)| 違反なし(129 件・ALLOW 17 = 移設前と同じ)／自己検査 合格(アーカイブ用の陰性/陽性対照を追加)|
| `check-doc-inventory.sh`(+ `--self-test`)| 型に無いファイル 1 件＝既知の `M26-04-scanoss-followup-report.md`(着手前から)／自己検査 合格 |
| `check-stop-discipline.sh` / `check-followup-backlog.sh` | 違反なし |
| `check-md-emphasis.sh` | 809 → **692 行**(移設分が `phase[0-9]+/` として走査外へ)。ベースライン 246 超の NG は着手前から。**今回書いた行による増加は 0**(ファイル別に前後比較: supp 13→13・playbook 29→29・テンプレ 2→2 / 3→3・handover 0・本書 0)|
| `check-derived-docs.sh` | docs-map は最新。code-facts / retrospective-digest の陳腐化疑いは着手前から(§4 routing のまま)|

### 11.3 編集禁止ファイルの非改変確認

`git diff --name-status -M 998de030..HEAD` の rename 以外の変更は次の 15 本だけであり、いずれも承認の範囲内:

- 編集可能一覧: supp-001・progress-log・progress-summary・現行 handover
- Q4 で承認: playbook・テンプレ 3 本
- 移設に付随する導線: `check-progress-log-index.sh`・`check-doc-inventory.sh`・`design_handover_report.md`
- 再生成: docs-map
- 新設: `progress-log-phase{1,2,3}.md`

設計書本体(REQ / DES)・change-notes・followup-backlog・retrospective-*・registry・human-notes・settings.json・AGENTS.md は **未変更**。

### 11.4 「絶対に欠落させない情報」の最終所在

- §7 の表のとおり。**削除した情報は 0**である(移設と注記のみ)。
- 例外は SUPP-001 §5.7 の許可／禁止表と追加ルール、playbook §2.1 の旧骨格の 2 つだけである。どちらも正本(`rules-dependency-policy.md`・テンプレート)に同じ内容かそれより新しい内容があり、旧版は git 履歴に残る。

### 11.5 残した旧パス参照(設計卓の手番)

先例 D-57・`e208e15c` と同じ扱いにした。

- **当時の記録は当時のパスのまま残した。** ファイル名は変えていないので、名前で引ける。
- 旧パスが残っている主な場所:
  - handover 移設分: parallel-board 19・followup-backlog 3・progress 系の完了報告とレビュー・human-notes の各キット
  - design-reports 移設分: retrospective-log 169・progress-log 19・board / backlog / registry の出所行
- **progress-log の行番号参照** (`progress-log.md:NNN`) は各ファイル冒頭の換算式で引ける。

**生きた導線で直したもの**:

- phase4-to-phase5 handover
- progress-summary
- 検査スクリプト 2 本
- `design_handover_report`
- docs-map

### 11.6 次の手番(routing・§4 から更新)

1. `/update_progress_summary`(M32・M33・M36〜M40・v0.1.0 公開)
2. `/regen_code_facts`・`/retrospective-digest-update`
3. 設計卓: `followup-backlog` の runner 状態(nightly 未固定)と handover §6.2 の実機 2 件を retrospective へ回すかどうか。**parallel-board / backlog の旧パスを張り替えるか**(本書の方針は「張り替えない」)
4. フェーズ5 の playbook 作業別分類で、F4〜F9・I1・I4・C1〜C6 を扱う
5. 次回 `/cleanup_docs` を「自己改善」付きで実行する(§6 のコマンドの失効)。**直下の現行 handover を phase4-to-phase5 に、progress-log の移設先を編集禁止 N 相当に**

---

## 12. 追加の仕分け(2026-09-23)

### 12.1 開発者の指示(逐語)

> 「上記のフォルダについても移動をしてほしいです。…他のフォルダは前と同じように古いフェーズのマイルストーン資料をアーカイブして欲しいです。」
> 「C2について、内容を確認して、進捗ログとコマンドやフックに参照されている部分が共存していないかチェックしてください。共存が疑われる場合は、元ファイルはアーカイブ。processには必要な部分だけ移動して、コマンドとフック修正。DとEは追って連絡します。」

上の「DとE」は、human-notes の移動と tmp の移動・削除のこと。**どちらも未実施で、開発者の連絡を待っている。** 計画では確信度別の一覧と削除コマンドを提示済み。

### 12.2 実施(チェックポイントごとにコミット)

| commit | 内容 |
|---|---|
| `ef9d866e` | `docs/change-notes/` を仕分けた。CHANGE-050〜148 を `phase3/`(192 本)へ、150〜236 を `phase4/`(86 本)へ移し、直下は 0 本になった |
| `64c807ba` | `docs/process/` にあった M18〜M22 期の契約ファイル 4 本、移行指示、提案書の計 6 本を既存の `archive/` へ移した(計画では 7 本と書いたが、数え違いだった) |
| `794c1174` | **前回(9/22)の design-reports 移設で、参照切れを 2 件直し漏らしていた**ので是正した。対象は `web/CLAUDE.md` と `design_handover_report.md`。前回は `check-doc-refs.sh` を検証に入れていなかった |
| `014c80ea` | `docs/progress/` の進捗の記録 300 本を `phase3/`(160 本)と `phase4/`(140 本)へ移した。生きた導線のパスを直し、`check-doc-inventory` の EXCEPT 行を整理した |
| `2b13240c` | 進捗の記録ではない 15 本を節単位で判定した。**記録と現役部分の共存は 1 本だけだった**(下記 12.3) |
| `c7877832` | 再発防止の規則と検査を入れた。規則は `AGENTS.md` §10.Y に 1 項目を足し、検査は `check-doc-inventory` の progress の型を狭めて process の型を足した(下記 12.4) |
| `b091dc5c` | docs-map を再生成した |

### 12.3 共存していた 1 本と、その扱い

**対象**: `20260811-design-desk-surface-study.md`。

- **抜き出し**: 今も効いている部分(§3.4〜§3.7、§9 #3/#3′、§9.1 の末尾)を、原文のまま `docs/process/design-desk-isolation.md` へ抜き出した。
  - **節番号は原本のまま残した**。フックの「§3.6」と武装スクリプトの「§3」をそのまま引けるようにするためである。
  - フックの実体(12 verb)が表と一致することも確かめた。
- **原本**: `docs/progress/phase3/` へアーカイブした。冒頭には「正本は抜き出し先」という注記を 1 つだけ足した。
- **参照の直し先は、何を指しているかで分けた**。
  - 武装機構を指す参照は新しいファイルへ向けた。対象はフック、スクリプト、`settings.json` の `_hooks_comment` の文字列、playbook §12.0、parallel-ops である。
  - 「面」を指す参照は、既存の `roles-and-routing.md` の設計卓の項へ向けた。
  - 経緯を指す参照は、アーカイブ先へ向けた。
- **残りの 14 本は純粋な記録だった**。移した先は次のとおり。
  - `docs/progress/phase3/`: 10 本
  - `docs/progress/phase4/`: 2 本
  - `docs/handover/phase3/`: 引き継ぎ書 2 本
- **計画からの変更**: 監査 4 本は `docs/audits/` ではなく `phase3/` へ移した。一回きりの工程改善の記録だからである。

### 12.4 再発防止

- **規則(`AGENTS.md` §10.Y)**: 置き場は種類で決める。`docs/progress/` は進捗の記録だけを置く場所とし、次のものは別の場所へ置く。
  - 裁定・調査・実験 → `docs/process/`
  - 監査・計測 → `docs/audits/`
  - 引き継ぎ書 → `docs/handover/`
- **検査(`check-doc-inventory.sh`)**: progress の日付つき資料は、語尾が `-completion-report` / `-review` / `-report` のものだけを通すようにした。自己検査には、progress に `-study` を置くと検出する陽性対照を足した。

### 12.5 検査の結果(HEAD)

- `check-doc-refs`: 0 件
- `check-doc-inventory`: 型に無いファイル 0 件(自己検査も合格)
- `check-artifact-integrity` / `check-progress-log-index` / `check-migration-license` / `check-stop-discipline`: いずれも違反なし
- `design-desk-guard` と `design-desk-arm` の自己検査: 合格

### 12.6 残したもの(設計卓または開発者の手番)

- **旧パスが残っている箇所**: `followup-backlog` の出所行 7 箇所と、parallel-board の履歴行。
  - 当時の記録であり、D-57 と同じ型として扱った。
  - ただし followup の `codex-hook-firing-unverified` は未決の行で、原本 §7-A2 を指している。張り替えるかどうかは設計卓が判断する。
- **D(human-notes)と E(tmp)**: 開発者の連絡を待っている。
- **E に含む削除**: scratch-claude の DB と tmp の削除候補(約 287MB)については、計画で示したコマンドを開発者が実行する。
