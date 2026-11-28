# future-notes INDEX（棚卸しと正本指針）

作成: 2026-07-02（改善レーン・実整理は開発者承認済み）。
新しいファイルを置いたら本 INDEX に1行追加すること。役目を終えたら `archive/` へ。

## 正本指針（どれが「生きている正」か）

- **未決事項の正本 = `docs/handover/followup-backlog.md`**（と `docs/process/parallel-board.md` §4 保留事項）。**2026-11-10（`D-1315`）**: 旧正本 `combmgr-pending-decisions.md` は 2026-06-26 から更新されていなかったため `archive/` へ移した。
  旧 `combmgr-open-issues.html` は役割重複のため archive/ へ退避済み。
- **マイルストーン割付の正本 = `docs/instructions/phase5-overview.md`**（2026-11-10 更新。phase3-overview は `docs/instructions/phase3/phase3-overview.md` へ移っている）。
  本フォルダの計画系メモ（reorg/replan）は同書に吸収済み → archive/。
- **連携技（pressure sequence）の正本 = `combmgr-pressure-sequence-consolidated.md`**。
  派生2本（論理草案・設計プロンプト）は内容包含済みのため archive/。

## 生きているファイル

### 意思決定・バックログ

| ファイル | 役割 |
|---|---|
| `combmgr-improvement-lane-fable2-report.md` | 改善レーン第二弾（2026-07-03）の引き継ぎ報告書。B8/B9/B10 修正・M番号同期・監査コマンド新設の記録＋**未実行分の下位モデル向け実装手順書（§2）** |
| `combmgr-creator-pivot-summary.html` | 発信者中心戦略の背景（市場構造） |
| `combmgr-creator-benefits.md` | 発信者の乗り換え便益考察（🟡実機検証待ち） |

### マイルストーン設計素材（M15〜）

| ファイル | 役割 | 行き先 |
|---|---|---|
| `combmgr-pressure-sequence-consolidated.md` | 連携技の検討集約（**正本**）。**注意: phase5-overview にも割付が無い（2026-11-10 時点）=未マイルストーン化** | 未割付（要判断） |

### 配布・リリース

> **★2026-09-23: 法務の決定 3 本（framedata-legal-decision / battlelog-source-decision / license-strategy-outline）は `docs/legal/` へ移した**（future-notes に置くのは不適切＝開発者判断）。

| ファイル | 役割 |
|---|---|
| `combmgr-update-strategy.html` | アップデート戦略（版管理/ロールバック。大部分は `M42`（スナップショット ・バックアップ）・`M49`（更新通知）で実装済み。残りはコード署名） |

> リリース系の関係: friend-release-checklist ⊂ release-checklist（**2026-09-23 に両方とも archive/ へ**。v0.1.0 公開済み・正本は `docs/process/public-release-runbook.md`）。実成果物（配布 README）は
> `README.txt`（正本は `docs/usermanual/dist-readme.txt`）。
> **★2026-09-12・`M32-01`**: かつてここが指していた `docs/usermanual/combmgr-friend-readme.html` は
> `docs/usermanual/tacpendium-readme.html` へ改名し、中身を**操作説明書の器**へ差し替えた（`D-766`）。
> ⇒ 同ファイルはもう「友人向け配布 README」ではない。

### 将来機能・研究ノート

| ファイル | 役割 |
|---|---|
| `combmgr-future-features.html` | 将来機能の願望リスト（offdesk-lane の種の供給元） |
| `competitor_analysis_gpt_sol_deep_research.md` | 競合調査（2026-07-27・GPT deep research）。**2026-09-23 に INDEX へ追記**（従来未掲載） |
| `customer_needs_analysis_gpt_sol_deep_research.md` | 未充足ニーズの調査（同上） |
| `combmgr-player-comparison-design.md` | 他プレイヤー比較分析機能の設計メモ(メモ機能とは別軸の独立機能。2026-06-26 作成・2026-07-19 相談役チャットからマージ) |
| `combmgr-player-comparison-design-resolution.md` | 他プレイヤー比較分析の要設計5点を解決する差し替え資料（原メモ §9 対応） |
| `combmgr-html-export-design-memo.md` | 単一ファイル HTML エクスポートの設計メモ（容れ物＋寄稿者構造） |
| `combmgr-inline-edit-design-memo.md` | 一覧でのインライン編集の設計メモ（2026-07-03）。**残す**（2026-09-23 開発者判断）: 一覧からも最低限の項目入力だけで登録できる仕組みは作りたい。ただし新規登録・編集画面は削除しない（追加の入口） |
| `combmgr-ai-integration-design-memo.md` | AI を使う全機能の連携方式に関する横断正本（リレー先行・単一受け口・出自の扱い） |
| `combmgr-performance-strategy.html` | 性能改善方針。**当面このまま**（2026-09-23 開発者判断。そもそも性能の不満が出ていないため） |
| `combmgr-autonomous-acceptance-criteria.md` | 自律先行実装の受入判定ルーブリック。**★古い資料（2026-06-28）。フェーズ5 で参考にする可能性があるため残す**（2026-09-23 開発者判断。followup §EC `autonomous-acceptance-criteria-phase5-reference`）（2026-10-01 に `D-1084` で処理済み＝読んだ・今は取り込まない） |

> 旧「昇格候補 3 件」は 2026-09-23 に畳んだ（開発者判断）: dev-methodology は archive へ／ autonomous-acceptance-criteria はフェーズ5 の参考として残す（followup §EC）／ performance-strategy は性能の不満が出ていないため当面そのまま。

## 別プロジェクト化した構想（2026-09-23・将来この repo へ取り込む予定があるため archive とは分ける）

### recurfold/（一人 SNS メモ ＝ 別プロジェクト Recurfold）

| ファイル | 役割 |
|---|---|
| `combmgr-memo-spine-design.md` | 一人SNSメモ機能の背骨設計メモ(背骨+レンズ=AI返信/可視化。2026-06-26 作成・2026-07-19 相談役チャットからマージ。pending-decisions「確定方針：なりきり/人格プロンプト」と対) |
| `combmgr-prompt-memo-foundation-draft.md` | 一人SNS知識管理プロトの自律開発プロンプト（下書き・投入前に最終確認） |
| `combmgr-ai-feature-draft.md` | 知識管理&AI の仮設計（フェーズ4 以降・REQ とは別系統） |
| `combmgr-knowledge-mgmt-resources.html` | 知識管理メソッドの学習リソース集 |
| `combmgr-persona-analysis-frameworks.html` | ペルソナ/視点分析のリサーチノート |

### ftg_replay_autopin/（対戦動画分析 ＝ 別プロジェクト）

| ファイル | 役割 |
|---|---|
| `combmgr-vod-analysis-design-memo.md` | 対戦動画分析の設計メモ。動画/グループ/軸の三層構造、取り込み待ち、AI 統括の境界、体力検出 PoC を整理 |

## archive/（役目を終えた記録・27件）

- `combmgr-phase3-m15-replan-input.md` / `combmgr-phase3-reorg-request.md` — phase3-overview v1.0.0 に吸収済みの発信元
- `combmgr-prompt-csv-export.md` / `combmgr-prompt-csv-import.md` / `combmgr-prompt-visual-export.md` — M13 実装済みで陳腐化（冒頭に破棄記録あり）
- `combmgr-pressure-sequence-datamodel-draft.md` / `combmgr-prompt-pressure-sequence-design.md` — consolidated に内容包含
- `combmgr-open-issues.html` — pending-decisions.md に一本化
- **2026-09-23 追加（15 件）** — 正本が docs/process へ移った原版（parallel-process-decisions-report / parallel-process-playbook-v2 / m18-19-midstream-migration-instruction）／ 投入済みの改善レーン資料（fable-improvement-prompt / improvement-lane-fable-report）／ 実装済みの素材（prompt-punish-finder / punish-finder-spec-draft＝M18、friend-feedback-datamodel-issues＝M16、command-resolution-request＝M17、prompt-moves-input-tool）／ 常設化済み（resource-audit-prompt＝`/audit_resource_delta`）／ 公開済みで役目終了（friend-release-checklist / release-checklist / initial-notice-design）／ セッション限りの索引（design-memo-index）
- `combmgr-features.txt` — 実物は既に無い（D-656 で削除）。2026-09-23 に本 INDEX の行を外した
- **2026-09-23 追加（3 件）** — prompt-damage-lethal-calc（アイデアのみで失効）／ dev-methodology（昇格候補から外す）／ offdesk-lane-backlog（外出レーンの運用が終わり失効。FTS5・差し返しは pending-decisions に残る）
- `combmgr-pending-decisions.md` — **2026-11-10 追加（`D-1315`）**。2026-06-26 から更新されておらず、未決の正本は `docs/handover/followup-backlog.md` へ移っている。★🔴 `VAL-C01` は決着の記録が見つからなかった＝要確認（冒頭に注記あり）
