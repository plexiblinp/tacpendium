# M42-05 完了報告 — 説明書の手順（手動バックアップ ・リストア ・起動時の自動スナップショット）

| 項目 | 内容 |
|---|---|
| 指示書 | `docs/instructions/M42-05-usermanual-backup-and-restore.md` v1.0.0 |
| チェックリスト | `docs/instructions/reviews/M42-05-review-checklist.md` v1.0.0 |
| CHANGE | なし（設計書本体は触っていない。食い違いは §6 と設計伝達レポートに書いた） |
| ブランチ ／ 着手基点 | `claude/fervent-lovelace-930is0` ／ `2922c04`（取り込みは行っていない） |
| 実施日 | 2026-09-27 |
| 型 ／ 段 | 説明書の改稿 ／ **段 (iii)**（`docs/` と生成物 `README.txt` だけ。Go ・Vitest ・E2E は回さない） |
| 新規依存 ／ マイグレ消費 ／ スキーマ変更 | 0 ／ 0 ／ 0 |

---

## 0. 解決と計画の承認（§9.4 の 2 点）

- `/ipf M42-05` は接頭語の規則 1 で `M42-05-usermanual-backup-and-restore.md` の 1 件に確定した。開発者が「はい」で続行を承認した。`docs/progress/` の実施済みの証跡は 0 件だった。
- Plan で開発者へ示し、次のとおり決まった（2026-09-27。AskUserQuestion の回答の逐語）。
  - **§9.4-1（`dist-readme.txt` の形）**＝「**(a) 画面のボタンだけ（Recommended）**」。画面の「手動バックアップ」と「リストア」だけを案内し、ファイルを複製する手順は書かない。
  - **§9.4-2（起動時の案内の置き場）**＝「**説明書末尾に付録を新設（Recommended）**」。ch21 の後に章番号を持たない付録「困ったとき」を置き、目次に載せる。
- 計画の承認は ExitPlanMode で得た（2026-09-27）。

## 1. §3.3 着手前の確認（HEAD `2922c04` で実査）

### 1-1. 説明書の 3 ファイルの走査（§3.3-1）

走査の語は「バックアップ」「リストア」「復元」「スナップショット」「今後実装予定」「押せません」「tacpendium.db」「コピー」「実装予定」「準備中」「まだ使え」「snapshots」「-wal」「-shm」。出力はファイルへ全量落として数えた（28 行）。

```bash
grep -nE "バックアップ|リストア|復元|スナップショット|今後実装予定|押せません|tacpendium\.db|コピー|実装予定|準備中|まだ使え|snapshots|-wal|-shm" docs/usermanual/tacpendium-readme.html docs/usermanual/tacpendium-quickstart.html docs/usermanual/dist-readme.txt > scan.txt; wc -l scan.txt   # 28
```

| ファイル | 当たった行 | 扱い |
|---|---|---|
| `tacpendium-readme.html` | **295**（ch03 の note「「手動バックアップ」「リストア」のボタンは、いまは押せません（今後実装予定）。…当面はそのファイルを自分でコピーして備えてください。」） | **撤去して書き換えた** |
| 同 | 221・352・371・480・487・510・513・607・623・624・643・648・655・656・674・691・801・843・850・858・901・904（計 22 行） | コンボ ・セットプレイ ・プリセット ・プロンプトの「コピー」、ゴミ箱の「復元」、入力内容が「復元」されないこと、パスワード ・問題なしの「押せ」。**本サブと別の機能の語なので残した** |
| `tacpendium-quickstart.html` | **0 行** | 変更なし |
| `dist-readme.txt` | **210–215**（保存場所と「バックアップは、上記の tacpendium.db ファイルをコピーしてください。」） | **215 を書き換えた**。210–213（保存場所の一覧）は場所の説明なので残した（§5） |
| 当たらなかった章 | readme の ch01 ・ch02 ・ch04〜ch21 と目次 ・footer、quickstart の全体 | — |

### 1-2. 画面の文言の現物（§3.3-3）

- `web/src/locales/ja.json` の 673–746 行（`settings.data.*`）を、`M42-03` 付録 A の 47 キーと `M42-06` §2-4 の `backupUnchanged` の 1 キーに突き合わせた。**全部一致した。** 完了報告の後に変わった文言は無い。
- `web/src/features/config/SettingsSectionData.tsx`、`web/src/features/backup/RestoreBackupDialog.tsx`、`web/src/constants/backup.ts` に、画面に出る日本語の直書きは無い。
- 画面の節見出しは「**データ管理**」（`settings.data.heading`）である。DES-005 §5.16 の「4. データ」とは違う（§6）。説明書は画面の語「データ管理」を使った。
- 世代数（手動 5 ・自動 3）は**画面の文言に出ていない**。画面にあるのは「古い手動バックアップは自動で整理されます」だけである。説明書では `internal/infra/snapshot/snapshot.go:28,31`（`Generations = 3` ／ `ManualGenerations = 5`）と DES-002 §6.3 を出典にして補った。
- ボタンの振る舞いは `SettingsSectionData.tsx:47`（`backupLocked = backupResult?.ok === true`）と 148 行で確かめた。取れたときと取らなかったときは、節を作り直すまで押せない。失敗したときは押せるまま。

### 1-3. 起動時の案内の文面の現物（§3.3-4）

- `cmd/tacpendium/startup_schema.go` と `notify.go` を、`M42-03` 付録 B の 8 本と `M42-02` 付録 A の 23 本に突き合わせた。**全部一致した。** 両ファイルの最後のコミットは `1758f62`（M42-03 のレビュー是正）で、完了報告の後に変わっていない。
- 表示の形: Windows ではネイティブのダイアログを出す。失敗は［OK］だけ、問いは［はい］［いいえ］である（`internal/desktop/desktop_windows.go`）。非 Windows は問いを出さず、標準エラーへ書く（`desktop_other.go`、`startup_schema.go:50`）。
- トレイの項目名は `cmd/tacpendium/tray.go:35` の「ブラウザで開く」である。
- 失効記述を 1 つ見つけた。原因 other の文「原因を特定できませんでした（下の「詳細」）。」が、もう無い「詳細」欄を指している（`startup_schema.go:352-353`）。説明書にはこの括弧を写さず、「原因を特定できませんでした」だけを使った（§6）。

### 1-4. 撮り直しが要る図（§3.3-5）

§4 に置いた。

### 1-5. `check-dist-readme.sh`（着手時・§3.3-6）

```text
$ bash scripts/check-dist-readme.sh; echo "EXIT=$?"
✅ 一致: README.txt は docs/usermanual/dist-readme.txt から生成した内容と同一です

--- アーカイブ名の照合(構成の正本 scripts/release-targets.sh と突合) ---
  ✅ アーカイブ名: tacpendium-windows-amd64.zip
  ✅ アーカイブ名: tacpendium-darwin-arm64.tar.gz
  ✅ アーカイブ名: tacpendium-linux-amd64.tar.gz
EXIT=0
```

## 2. §1.2 の 7 行と当て先の対応表（Plan で承認したもの）

| # | 内容 | 当て先（実際に書いた所） |
|---|---|---|
| 1 | 手動バックアップ（取り方 ・保存先 `snapshots` ・手動 5 世代 ・変更が無ければ取らず灰色の 1 行 ・開き直すまで押せない ・失敗なら押せる ・失敗の原因ごとの手順） | readme **ch03**。「よく使う操作」に 1 項目、「つまずきどころ」に `h3`「データ管理：手動バックアップ」と原因の表（5 行）を置いた |
| 2 | リストア（2 段 ・種類 4 つ ・選べない理由 2 つ ・確認の 4 点 ・退避 ・LAN 共有中は全員 ・再起動 ・結果の表示 ・失敗の原因ごとの手順） | readme **ch03**。「よく使う操作」に 1 項目、`h3`「データ管理：リストア」（種類の表 ・選べない理由 ・「大事」枠に確認の 4 点 ・再起動後の結果 3 通り） |
| 3 | 自動スナップショット（データの形を変える前 ・3 世代）と起動時の案内（場面ごと） | readme の**付録「困ったとき」**（`id="trouble"`、ch21 の後）。目次に「付録」の行を足した |
| 4 | `M42-03` の申し送り 3 点 | (1) 語は §1-2 ・§1-3 のとおり現物から写した。(2) つながらないとき＝ch03 の caution「再起動の後につながらないとき」と付録の末尾。(3) 版の記録が無い DB の「空のデータで起動」＝付録の caution「空のデータで起動したとき」。「残っています」「今は画面から中身を取り出す方法はありません」までにとどめた |
| 5 | 「押せません（今後実装予定）」の撤去 | readme 295 の 1 箇所（全数。quickstart ・dist-readme は 0） |
| 6 | `dist-readme.txt` のバックアップの案内（§9.4-1 (a)） | 「データの保存場所と注意事項」の節。「手動バックアップ」「リストア」を画面のラベルどおりに書き、手動 5 ・自動 3 と付録への導線を足した。生成物 `README.txt` は `check-dist-readme.sh --write` で作り直した |
| 7 | 撮影の要否の判定 | §4 |

- 書き方の条件（§4.1）
  - バックアップとリストアは画面のボタンで行う形だけを書いた。フォルダを開く手順やファイルを複製する手順は書いていない。
  - 失敗の手順は原因ごとに書いた。ch03 の表 ・付録の表 2 つ ・再起動後の結果 ・脇へ移す流れの各行である。
  - 問い合わせを促す文言は足していない。
- `M48-04` が変えている部分（先頭の表示 ・プリセット管理 ・初回ガイド）には手を入れていない。
- **推測**（§9.2）として、付録の中の場面の並びと、「ふだんは［いいえ］を選びます」（新しい版のデータのとき）の言い回しは自分で決めた。

## 3. 変更したファイル

完了時の変更統計（作業ツリー）。★完了報告自身の行数（229）は、この表を貼った後の本報告の編集で増えている。ほかの行は最終の値である:

```text
$ git diff --stat 2922c04
 README.txt                                         |  10 +-
 .../20260927-m42-05-design-exceptions.md           | 110 ++++++++++
 docs/progress/M42-05-completion-report.md          | 229 +++++++++++++++++++++
 docs/progress/m42-05-review.md                     | 121 +++++++++++
 docs/progress/progress-log.md                      |   6 +
 docs/usermanual/dist-readme.txt                    |  10 +-
 docs/usermanual/tacpendium-readme.html             | 183 +++++++++++++++-
 7 files changed, 662 insertions(+), 7 deletions(-)
```

- 新規の 3 ファイル（完了報告 ・レビュー報告書 ・設計伝達レポート）は `+` だけである。deletions は無い（`E-225` の観点）。
- deletions 7 行は、既存ファイルを書き換えた分だけである。内訳は次のとおり。
  - readme: 295 行の note、ch03 冒頭の 1 文、ch03 の図の `class`、目次の「全 21 章」の行、ch07 の「データ」の 1 文
  - dist-readme と `README.txt`: 各 1 行
- `README.txt` はルートの生成物である。正本 `dist-readme.txt` を直したので、`check-dist-readme.sh` を一致させるために作り直した（`--write`）。
- `tacpendium-readme.html` の `<style>` に `li.toc-ap` の 3 行を足した。目次の付録行が章の連番（`tc`）を進めないためである。

## 4. 撮り直し ・新規の図の一覧（撮影は開発者の手番）

| 図 | 状態 | 理由 |
|---|---|---|
| `images/ch03-settings-1.png` | **撮り直しが要る**（`class="shot todo"` にした） | 今の図は、旧いボタン名「バックアップ」「リストア」が灰色で押せない状態を写している。今の画面では「手動バックアップ」「リストア」が押せる。★`M48-04` も同じ画面を変えているので、その受理の後に撮れば 1 回で済む |
| （新規）`images/ch03-settings-2.png` | **撮影を依頼する。参照はまだ置いていない** | リストアの確認の段（確認の 4 点と「戻して再起動する」）。本文が「確認の段に出る 4 点」と構造を主張しているため（SCREENSHOT-RULES §2 の例外）。★最初は `todo` 付きで参照を置いたが、ファイルが無いため `check-manual-images.sh`（リリースの門）が赤になった（レビュー中-5）。撮った手番で `<figure class="shot">` を ch03 の末尾に足す |
| 起動時の案内のダイアログ | 図なし（推測） | OS のダイアログで、撮る条件（版の記録が無い DB 等）の再現が難しい。本文の引用で足りると判断した |

- ★2026-09-27：開発者の指示により、画像の張り替えは後でまとめて行う。設計卓へ申し送った（§12）。

## 5. §4.6 否定形確認

```bash
grep -nE "押せません|今後実装予定|実装予定|準備中|まだ使え|使えません|複製|tacpendium\.db|コピーして備え" docs/usermanual/tacpendium-readme.html docs/usermanual/tacpendium-quickstart.html docs/usermanual/dist-readme.txt > neg.txt; wc -l < neg.txt   # 7
```

| 残った行 | 残す理由 |
|---|---|
| readme 227（パスワードなしで進むチェックを入れるまで確定ボタンが押せません） | ウィザードの別の話 |
| readme 802（クリップボードだけは、単独で選んだときしか使えません） | エクスポートの別の話 |
| readme 979（1 件ずつしか押せません） | ゲーム更新の影響コンボの別の話 |
| dist-readme 210–213（保存場所の一覧） | データの保存場所の説明であり、複製の手順ではない。§9.4-1 (a) は複製の手順を書かないことであって、場所を消すことではない |

- 「今後実装予定」「実装予定」「準備中」「まだ使え」「複製」「コピーして備え」は 0 件である。
- 「コピー」の語は、§1-1 の別の機能の 22 行だけが残る（バックアップに関わる「コピー」は 0）。

## 6. 設計書 ・実装との食い違い（CHANGE は起票しない＝`D-293`。設計伝達レポート §4 にも書く）

1. **DES-005 §5.16** は節を「4. データ」、項目を「DBファイルパス表示」と書いている。画面は「データ管理」と「データベースファイルパス:」である。
2. **DES-002 §6.3**（1097 行）に、旧い「世代は直近10件まで保持」が「以下は前版の記述：」の見出しの下に残っている。失効は明示されているので食い違いではないが、読み手が拾い違えうる（参考）。現行は自動 3 ・手動 5。
3. **実装の失効記述**: `cmd/tacpendium/startup_schema.go:352-353` の原因 other の文「原因を特定できませんでした（下の「詳細」）。」は、`M42-02` §11 B で撤去した「詳細」欄を指したままである。「取れない」「戻せない」「脇へ移せなかった」の 3 場面の other に出る。本サブは実装差分 0 なので直していない。
4. 世代数（手動 5 ・自動 3）と、再起動の後に「ブラウザで開く」で開き直す手順は、**画面の文言には出ていない**。説明書だけが担っている。
5. **自分でできる手順を実装が持たない場面が 3 つある**（レビュー中-1）。画面のリストアの `rollbackFailed`、起動時の「更新前のバックアップに戻す処理が途中で止まった」、「今のデータを脇へ移す途中で止まった」。どれもデータが `snapshots/` に残ることは伝えるが、利用者が画面から元へ戻す手段が無い。説明書は「残っている」「画面から元へ戻す操作はありません」までにとどめた。
6. ch07 の既存の 1 文が設定の節を「データ」と呼んでいた。画面の「データ管理」へ直した（レビュー中-6）。

## 7. 検査の実測（段 (iii)）

### 7-1. 常設の検査の全数（取り込みの後・完了報告を書き終えた後に回した）

`docs/process/rules-machine-checks.md` の表から、配布アーカイブを要る 2 本（`check-release-archive.sh` ・`check-release-extraneous.sh`）と生成器（`generate-release-notes.sh`）を除いた 16 本を回した。出力はそれぞれファイルへ全量落とした。

```bash
for c in check-artifact-integrity check-stop-discipline check-progress-log-index check-completion-report-md-emphasis check-instruction-format check-doc-refs check-browser-storage-keys check-third-party-attribution check-enum-sync check-import-order check-md-emphasis check-derived-docs check-doc-inventory check-manual-images check-dist-readme check-migration-license; do bash scripts/$c.sh > checks/$c.txt 2>&1; echo "$c EXIT=$?"; done
```

| 検査 | EXIT | 出力の結びの行（逐語） |
|---|---|---|
| `check-artifact-integrity` | 0 | 結果: 違反なし |
| `check-stop-discipline` | 0 | 結果: 違反なし |
| `check-progress-log-index` | 0 | OK  検査した 149 件すべてが progress-log に現れる(ALLOW 除外 17 件) ／ 結果: 違反なし |
| `check-completion-report-md-emphasis` | 0 | 結果: 違反なし |
| `check-instruction-format` | 0 | 結果: 違反なし |
| `check-doc-refs` | 0 | 結果: dead reference なし(例示 8 件は ALLOW 表で除外。--list-allow で一覧) |
| `check-browser-storage-keys` | 0 | OK  台帳と実装が一致(未記載キーの使用なし・状態のズレなし) ／ 結果: 違反なし |
| `check-third-party-attribution` | 0 | 結果: 違反なし |
| `check-enum-sync` | 0 | 結果: ベースラインどおり(増加なし) |
| `check-import-order` | 0 | 結果: 違反なし（「BASELINE を 97 へ下げること」の案内は既存。レーンごとに下げない規則に従い触らない） |
| `check-md-emphasis` | 0 | OK  ベースラインどおり(増加なし) ／ 結果: 違反なし |
| `check-derived-docs` | 0 | 情報提供型（stdout のみ）。`docs-map.md` は再生成しない（`D-979`） |
| `check-doc-inventory` | 0 | 結果: 型に無いファイルなし |
| `check-manual-images` | 0 | 説明書 2 本 / 図の参照 29 件を見ました ／ 違反なし(説明書の図はすべて実在します: docs/usermanual) |
| `check-dist-readme` | 0 | 下の 7-2 |
| `check-migration-license` | 0 | 結果: 違反なし |

- 失敗の件数は 16 本とも 0 である。
- ★Phase A の直後に 5 本だけを EXIT の行で書いていた。レビュー中-4 で出力が無いと指摘され、全数を回し直して本表にした。

### 7-2. `check-dist-readme.sh`（完了時）

```text
$ bash scripts/check-dist-readme.sh; echo "EXIT=$?"
✅ 一致: README.txt は docs/usermanual/dist-readme.txt から生成した内容と同一です

--- アーカイブ名の照合(構成の正本 scripts/release-targets.sh と突合) ---
  ✅ アーカイブ名: tacpendium-windows-amd64.zip
  ✅ アーカイブ名: tacpendium-darwin-arm64.tar.gz
  ✅ アーカイブ名: tacpendium-linux-amd64.tar.gz
EXIT=0
```

### 7-3. 実装差分 0 と、E2E を回さない根拠

```text
$ git diff --stat 2922c04 -- internal/ web/ cmd/ migrations/
（出力なし）
$ git diff --stat 2922c04 -- web/ internal/api/ internal/service/ internal/repository/ internal/model/ internal/infra/
（出力なし）
```

### 7-4. 説明書の HTML の点検

- `img src` の実在: 29 件すべて在る（`check-manual-images.sh`）。
- 目次と本文の `href="#…"` に対応する `id` はすべて在る（欠け 0）。確かめ方は、`grep -oE 'href="#[^"]+"'` の全件について `id="…"` を探した。
- タグの入れ子: Python の `html.parser` で開きと閉じが対になっていることを確かめた（開いたまま 0）。
- 描画: Playwright の Chromium（`/opt/pw-browsers/chromium`）で目次 ・付録 ・ch03 を撮って目視した（撮った画像はスクラッチに置き、コミットしていない）。

## 8. レビュー結果（Phase B ／ Phase C）

- レビュー報告書: `docs/progress/m42-05-review.md`（fresh な general-purpose のサブエージェントで行った。fork は使っていない）。
- 集計: 高 1 ／ 中 6 ／ 低 5 ＝ 全 12 件。採用 12 ／ 不採用 0。**「高」の不採用は 0 件**である。再レビューの往復は 0 回（上限 2）。
- 高-1 は実装の文言（`startup_schema.go:352-353`）で、本サブの範囲外である。レビューの勧めどおり、設計伝達レポート §4-1 に載せた。
- 各指摘の採否と理由は、レビュー報告書の末尾「取り込み結果（自動トリアージ）」にある。取り込みのコミットは `64988f0`。

## 9. ■ 併せて更新が要るもの

- CHANGE 番号: 消費なし。
- マイグレ連番: 消費なし。
- 版を上げた文書: なし。
- `docs-map.md`: 再生成しない（設計卓が行う＝`D-979`）。
- `progress-log.md`: 索引行を**追記済み**（コミット `8e9cce1`）。
- 設計伝達レポート: `docs/handover/design-reports/20260927-m42-05-design-exceptions.md` を**作成済み**（同じコミット）。
- 撮影（開発者）: §4 の 2 枚。★開発者が後でまとめて行い、設計卓へ申し送った（§12）。

## 10. 報告を入力に取る検査の回し直し（`D-890`）

完了報告 ・レビュー報告書 ・設計伝達レポート ・`progress-log` の索引行を書き終えた後（コミット `8e9cce1` の後）に、§7-1 の 16 本を回し直した。§7-1 の表がその結果である。完了報告を入力に取る 3 本の結果は次のとおり。

- `check-progress-log-index`: EXIT=0（149 件すべて）
- `check-completion-report-md-emphasis`: EXIT=0
- `check-doc-inventory`: EXIT=0（型に無いファイルなし）

本報告の §4 ・§6 ・§7 〜 §10 を書き換えた後にも、新規の報告書 3 本を `check-md-emphasis.sh` のファイル引数モードへ渡した。結果は EXIT=0（検出 0 行）だった。

## 11. 未解消のまま停止した項目

なし。

## 12. 開発者の指示（2026-09-27）

- 開発者の指示（逐語）：「画像の張替えは後でまとめてやるので設計卓へ申し送りしてください」
- 対応：
  - §4 の 2 枚（`ch03-settings-1.png` の撮り直し ・`ch03-settings-2.png` の新規）は、本サブでは撮影も貼り込みもしない。
  - 設計伝達レポート §4-5 を改訂①として、設計卓への申し送りの形に書き換えた（スラッグ案 `m42-05-manual-screenshots`）。
  - 書いた内容は、撮るもの、撮影の設定、撮った後の手番、配布前の注意である。
- `followup-backlog.md` は編集していない（`D-838`）。

## 13. 開発者の判断 J1〜J5（2026-09-27）

手動確認の手順と一緒に示した判断事項への回答である。J1 ・J2 は、開発者の質問（どんなときに起きるか）に調べた事実で答えた上で、AskUserQuestion で確定した。

| # | 内容 | 決定 |
|---|---|---|
| J1 | 起動時の案内の原因 other の「（下の「詳細」）」（`startup_schema.go:352-353`） | **直さない＋次に相乗り**。followup に低優先で登録する（設計伝達レポート §4-1） |
| J2 | 「途中で止まった」3 場面に画面から戻す手段が無い | **受け入れる＋followup に明記**。既存 `set-aside-unversioned-recovery` の更新の原稿に、「起きたら起動しない ・抜けるにはファイル操作」を書いた（同 §4-2） |
| J3 | 図の撮り直しの時期 | 後でまとめて行う（§12） |
| J4 | macOS ・Linux の記述 | **推測の一文だけ消す**。ch03 の「再起動の後につながらないとき」から、「macOS・Linux 版には通知領域のアイコンがありません。`logs/` 配下のログに記録される URL をブラウザで開き直してください。」を削除した。付録の「macOS・Linux 版の場合」（コードで確かめた事実）は残した |
| J5 | 製造が決めた言い回し | **そのままで良い**（開発者の逐語） |

- 開発者の質問の逐語は次のとおり。
  - J1：「その他はどんな時に起きますか？かなりのレアケースなら直さない、も検討」
  - J2：「どんな場面でこれは発生しますか？かなりのレアケースなら受け入れてもいいかと思っています」
  - J4：「macOSとLinuxは動作保証外だったと思うので消してもいいと思っているがどうか？」
- 示した事実（要約）
  - J1 は、空き容量 ・権限 ・使用中のどれでもない失敗のときだけ出る（フォルダが開けない ・控えの整合性検査が通らない ・表に無い OS のエラー）。
  - J2 は、同じフォルダ内の rename が続けて 2 回失敗したときか、その数ミリ秒の電源断 ・強制終了のときだけ起きる。ただし、リストア側で当たると次から起動しない。

