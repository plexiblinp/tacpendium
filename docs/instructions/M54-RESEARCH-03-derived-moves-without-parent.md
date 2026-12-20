# 指示書 M54-RESEARCH-03: 派生元の行が無い派生技と、aki ・ダルシムのジャンプ攻撃の全体を 1 行ずつ判別する

| 項目 | 内容 |
|------|------|
| 文書ID | M54-RESEARCH-03 |
| バージョン | 1.0.0 |
| 種別 | 調査指示書（read-only。実装・マイグレ作成/編集・コード変更・seed 変更・ファイル移動・依存の追加を一切行わない） |
| 対象 | 製造担当 Claude Code（`/rsch` で投入） |
| モデル | 高精度実装（seed の CSV ・`move_derivations` ・notes ・ドメイン知識の文書を突き合わせる。実モデルはセッション起動時に開発者が選ぶ＝`docs/process/model-upgrade-ops.md` §0） |
| レビュー | 不要（read-only） |
| 並列性 | **走行中の作業と並列可**（read-only。`M54-04` ・`M63-01` ・`M64-01` と並列。`M54-04` は seed に行を足すが、本調査が見る派生技の行とは重ならない見込み） |
| 作成者・作成日 | 設計担当 Claude（設計卓・フェーズ5 の 10 代目）/ 2026-11-29 |
| 前提 | 上位＝`docs/instructions/M54-overview.md`。`M54-RESEARCH-02` §7-1 ・§7-2 の発見の続き。**開発者の決定（2026-11-29）＝一覧を調べて直す**（直すのは本調査の後のサブ）。番号は開発者の承認（2026-11-29） |
| 主参照 | `docs/progress/M54-RESEARCH-02-report.md` §4 C-2 ・C-3 ・§7 ／ `docs/seed-data/target-combo-and-derived-flag-rules.md` ・`moves-input-background.md` ・`setplay-move-notes.md` ／ `docs/handover/SF6セットプレイ-ドメイン知識集成.md` §5（A 型など） |

## 更新履歴

| 版 | 更新日 | 更新内容 |
|----|--------|----------|
| 1.0.0 | 2026-11-29 | 初版（`D-1407`）。上位＝`M54-overview` |

---

## 0. この指示書の特殊性

### 0.1 製造担当として起動し、調査だけを行って閉じる

§4 の行を 1 行ずつ判別し、§5 の様式でレポートを作って閉じる。**直すのは本調査の後のサブ**（設計卓が案を作り、開発者が決める）。

### 0.2 read-only 厳守

- **許可**＝view ・grep ・履歴の参照 ・find ・ls ・テストの実行（**★ファイルを変えない**）・**作業ツリーの外に置いた一時のスクリプト**・使い捨ての DB での SELECT ・提案の API を叩くこと（dev の DB は使わない）。
- **書き込みの例外は 2 つ**＝(1) §5 の調査レポート（`docs/progress/M54-RESEARCH-03-report.md`）／ (2) **`docs/progress/progress-log.md` への索引行の追記**（`AGENTS.md` §8）。
- **禁止**＝ソース ・テスト ・スクリプト ・CI ・`character_data/` ・`migrations/` ・`docs/design/` ・`docs/human-notes/` ・`followup-backlog.md` の変更 ／ 依存の追加 ／ 採番。

### 0.3 判断の範囲

**1 行ずつ「誤り（親の行が要る）／ 正しい（親を持たないのが正しい）／ 判別できない（開発者に問う）」に分ける。** 根拠（文書 ・notes ・同じ型の行）を書く。**判別できない行は推測で埋めず、開発者に問う一覧（§5 の §5）に回す**（ゲームの知識が要る行）。直し方そのもの（どの親を付けるか ・マイグレの形）は書かなくてよい（誤りの行に「付けるべき親の候補」だけを書く）。

---

## 1. 背景と目的

### 1.1 背景

- `M54-RESEARCH-02` §7-2＝yasmine `ulan_od`（`startup_basis=through`）は、notes が「弱中強ODムカ・ン・ランギットから派生」と書くのに `move_derivations` に親の行が無い ⇒ 単独入力不可にならず、**ムカ無しの繋ぎとして提案に出る**（実測）。同じく親の行が無いのは `kulog_od` ・elena `lynx_whirl_od`（全体が NULL で提案には出ない）・cammy `cannon_strike_light_od_hooligan_combination_od` ・`cannon_strike_medium_od_hooligan_combination_od`。**rush_variant 以外で「through かつ親の行が無い」行は 47 行 ・15 キャラ**（cammy 9 ・akuma 4 ・blanka 4 ・chun_li 6 ・ed 4 ・manon 4 ・rashid 4 ・ken 6 ・mai 2 ・dee_jay 1 ・guile 1 ・lily 1 ・yasmine 1）。ジャンプ起点の通し値の技（ドメイン知識集成 §5 の A 型）など、**親を持たないのが正しい行も含む**。1 行ずつの判別はしていない。
- `M54-RESEARCH-02` §7-1＝aki のジャンプ攻撃 6 行の全体は 46（前ジャンプ 45 ＋1）だが、notes は「ジャンプ攻撃の全体も48になる」。dhalsim も 74（73 ＋1）で、他キャラの ＋3 と違う。
- **開発者の決定（2026-11-29）**＝一覧を調べて直す。

### 1.2 目的

**直すサブの範囲と中身を決めるために、対象の行を 1 行ずつ判別し、判別できない行を開発者に問う一覧にする。**

### 1.3 この調査でやらないこと

- 直すこと（seed ・マイグレ ・コード）。
- 構え（春麗 ・アレックス ・エレナ ・ヤスミンの値）・③ ・④ の値（来週＝開発者）。

---

## 2. 成果物

### 2.1 作成するファイル

- `docs/progress/M54-RESEARCH-03-report.md`（§5 の様式）。

### 2.2 変更しないもの

§0.2 の禁止のとおり。

---

## 3. 前提条件

> 文書ID ⇄ 実パスの正は `docs/handover/docs-map.md`（自動生成）。

### 3.1 必読ドキュメント

| 文書 | 節 | なぜ |
|---|---|---|
| `AGENTS.md` | §5 ・§10 | 規約 |
| `docs/progress/M54-RESEARCH-02-report.md` | §4 C-2 ・C-3 ・§7 | 発見 |
| `docs/seed-data/target-combo-and-derived-flag-rules.md` | 全体 | 派生 ・`startup_basis` の規則 |
| `docs/seed-data/moves-input-background.md` ・`setplay-move-notes.md` ・`input-notes.md` | 全体 | 入力の経緯 |
| `docs/handover/SF6セットプレイ-ドメイン知識集成.md` | §4 ・§5 | 通し値 ・A 型 ・C 型 |
| `docs/design/03-data-model.md` | `moves` ・`move_derivations` | 列の意味 |

---

## 4. 調査項目

### A. 派生元の行が無い派生技

- **A-1** rush_variant 以外で「`startup_basis=through` かつ `move_derivations` に親の行が無い」行の全数を数え直す（`M54-RESEARCH-02` の 47 行と照合）。あわせて「`startup_basis=unknown` かつ親の行が無い」行（`kulog_od` ・`lynx_whirl_od` ほか）も数える。
- **A-2** 1 行ずつ＝キャラ ・code ・`name_ja` ・category ・basis ・値 ・notes（`notes_tool` ・`notes`）・同じ技の他の強度 ／ OD の親の有無 ・**判別**（誤り ／ 正しい ／ 判別できない）・根拠 ・（誤りなら）付けるべき親の候補。
- **A-3** 誤りの行が今の提案に単独の繋ぎ ・当てる技として出るか（使い捨ての DB で提案を出して確かめる。出る行は例を逐語で）。

### B. aki ・ダルシムのジャンプ攻撃の全体

- **B-1** aki ・dhalsim のジャンプ攻撃（normal ・`is_aerial=1`）の全体 ・前ジャンプの全体 ・notes を表にし、他キャラの「前ジャンプ ＋3」と合わない理由の手がかり（入力の経緯 ・公式の値 ・notes の書き間違いの可能性）を書く。**どちらが正しいかは判別できない行として開発者に問う一覧に回す**（ゲームで測る値）。

### C. 他の作業との重なり

- **C-1** 誤りの行を直すときに当たる常設の golden ・テスト（`rules_m1905_test` ・提案の golden ・seedgen の golden ほか）と、`M54-04`（必殺技のラッシュ版の行を足す）と重なる行（同じ必殺技）があるか。

---

## 5. 報告様式（`M54-RESEARCH-03-report.md`）

```
## 0. 要旨（5 行以内）
## 1. 調べ方（基準 commit ・使ったコマンドの逐語 ・一時のスクリプトの全文）
## 2. A 派生元の行が無い派生技（全数 ・1 行ずつの表）
## 3. B aki ・ダルシムのジャンプ攻撃
## 4. C 他の作業との重なり
## 5. 開発者に問う一覧（判別できない行。1 行 1 問 ・選択肢つき）
## 6. 想定外の発見 ・矛盾の事実
## 7. 要決定事項（直すサブの範囲＝誤りの行の数 ・直し方の型の数）
```

- **§5 の問いは、開発者が答えやすい形**（例＝「cammy の〈技名〉は〈親の候補〉からしか出せませんか？ はい ／ いいえ ／ 分からない」）にする。
- 本レポートを `bash scripts/check-md-emphasis.sh docs/progress/M54-RESEARCH-03-report.md` へ渡す（`D-761`）。
- `docs/progress/progress-log.md` へ索引行を追記する。
- **設計伝達レポートは要らない**（read-only の調査。レポートそのものを設計卓が読む）。

---

## 6. 判断に迷ったら

- **read-only で確かめられない**＝「確認不能」とし、確かめるのに何が要るかを書く。
- **推測で埋めない。** 推測を書くときは「推測：」と明示する。判別できない行は §5 へ。
- **数は数えたコマンドの出力から写す**（他の文書から写さない）。名指しは中身を読んで確かめる（`E-988`）。

---

*以上、M54-RESEARCH-03 調査指示書 v1.0.0。配置 `docs/instructions/M54-RESEARCH-03-derived-moves-without-parent.md`。派生元の行が無い派生技と、aki ・ダルシムのジャンプ攻撃の全体を 1 行ずつ判別する。*
