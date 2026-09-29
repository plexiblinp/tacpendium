# M48-01 完了報告：事実の調査と今の画面の撮影（画面の分かりやすさ・見てから決める行）

| 項目 | 内容 |
|---|---|
| 指示書 | `docs/instructions/M48-01-facts-and-screens.md` v1.0.0 |
| 型 | 決定材料サブ。本番コードの差分 0。CHANGE は起票しない |
| 実行 | `/ipf M48-01`（`implement_plan_full`）／ 2026-09-26 |
| 着手基点 | `cf4a47064714f589bc452aeab773054ba2805dd0` |
| 決定材料の本体 | `docs/progress/M48-01-report.md` ／ 撮影とモック `docs/progress/M48-01-mock/`（`index.html` から全ページを開ける） |
| レビュー | `docs/progress/m48-01-review.md`（fresh subagent）。高 2 ・中 5 ・低 5＝12 件、**すべて採用**。「高」の不採用 0 件。再レビューの往復 0 回 |

> 本書は決定材料の要約と、DoD の各項目を満たした記録である。**決定材料の本体は報告とモックである。**

---

## 1. 要約（開発者の問いへの主な答え＝事実）

- **#8**：ダメージ 0 の技は seed の全 3,057 行のうち **200 件**（相手の技として条件 a に当たるのは 192 件）。ダメージ 0 の技は**相手の技としても、自分の始動技としても**画面に出ない。「当てた後に有利が付く」（`on_hit > 0`）のは **ジェイミーの点辰 `tenshin` の 1 件だけ**（`on_hit = +8`・派生なし）。除外は `M18-02`（2026-07-22 の開発者指示「ダメージのないキャラ固有 move はガード後の反撃対象にならない」）で入り、**始動になる技を意識した記述は文書に無い**（例は移動・構え系だけ）。**A-9 が点辰を意識していたかは文書からは読めない**（A-9 は HEAD の実装を正しく述べている）。
- **#12**：手動確認へ回る条件は **5 つ・4 列**（`damage` 空欄 ／ `is_projectile` ／ ガードの `on_block` 空欄 ／ JP の `recovery` 空欄と 0）。**種別（`category`）で手動確認へ回す条件は無い**（種別が効くのは移動 9 種の完全除外と、始動技の側の判定）。件数＝ガード 395 件 ／ JP 244 件（API で全 31 キャラを突き合わせて一致）。**画面にデータの誤りの窓口の案内は無い。**
- **#9**：PC 版を作る操作は、**新しく作ったときは登録＋採用が同時**（実測）。**ただし既に一致する PC 版がある場合（FR301）は同時でなく、採用が 1 件減る**——同じレシピの通常版とカウンター版を順に変換するという普通の操作で画面から届く（レビュー 高-1 の後に実測）。ツリーの「このコンボを新規登録する」は採用しない、手動確認の「手動で確定反撃を登録」は採用する（`DES-005` §5.20 どおり）。
- **#1・#10・#21・#22**：4 行とも**今でも成り立つ**（`M44-01` §3 から変わっていない）。#10 は「解決済み」ではなく、① が 0 件になると見出しの無い枠が「① に出していません」と話す形が新しく見えた。#22 は、何も変わらない保存で「タグを更新しました」と出る。
- **#17**：表示は設定ファイルの値そのまま（`logs/tacpendium.log`）。実際のログは**実行ファイルの置き場**を基準に書かれる。別の作業ディレクトリから起動した実測で、表示を作業ディレクトリ基準で読むと届かないことを確かめた。
- **開発者が決める問い＝11 件**（報告 §6 の Q1〜Q11）。
- **想定外の発見**（報告 §8）：`DES-005` §5.20 と `CHANGE-176` §2.4 の「`drive_parry` はジャストパリィタブに出続ける」が HEAD と食い違う（ダメージ 0 で除外される）／ ダルシムのヨガファイア系が `is_projectile = 0` ／ タグの API は空文字なら書ける ／ `PunishList.tsx` の注記 2 か所が失効。

---

## 2. DoD（指示書 §7.1）の充足

| # | 項目 | 充足 | 場所 |
|---|---|---|---|
| 1 | #8：除外 ／ 手動確認の条件の全列挙 ／ 全件（キャラ × 種別の件数表 ＋ 全件の一覧）／ (a)(b) の印 ／ 点辰の位置 ／ 経緯の逐語 ／ A-9 の意図 | ✅ | 報告 §1.1〜§1.6 ／ 付録 §A.1・§A.2 |
| 2 | #12：手動確認の条件の全列挙と条件ごとの件数（重なりを含む）／ 画面の案内の逐語 | ✅ | 報告 §2 ／ 付録 §A.3・§A.4 |
| 3 | #9：3 つの導線の表（保存後の採用は実測） | ✅（5 導線） | 報告 §3 ／ 付録 §A.6・§A.13 |
| 4 | #1・#10・#21・#22：場面 ／ 今の画面 ／ 今でも成り立つか ／ 案 1 つ以上 ／ 触る面。#22 は戻したくなる場面の例 | ✅（例は 3 つ・推測と明記） | 報告 §4 ／ モック |
| 5 | #17：パスの文字列 ／ 出所 ／ 相対の基準 ／ 配布物で届くか ／ バージョンの出所 | ✅ | 報告 §5 ／ 付録 §A.10 |
| 6 | §6「開発者が決める問い」が番号付き | ✅（Q1〜Q11） | 報告 §6 |
| 7 | `index.html` から全ページを開ける。PNG の合計が 5 MB 以内 | ✅（HTML 7 枚・PNG 20 枚・1.7 MB） | 下の §4 |

---

## 3. 作業の種類・触った面・回したテスト

- **触った面**＝`docs/` だけ（`docs/progress/` に報告・モック・完了報告・レビュー報告・`progress-log.md` の追記）。**段 (iii)**（`docs/process/rules-work-map.md` §1.1 の最終行・§2.3）。**Go・Vitest・E2E は回していない**（指示書 §7.2）。
- 常設の検査の結果は §5。

---

## 4. 変更統計・非破壊の確認（指示書 §7.3）

**新規のつもりのファイルが `+` だけであること**（教訓 `E-225`）——29 ファイルすべて追加だけで、deletions は 0（下の出力の最終行）。

```text
$ du -ch docs/progress/M48-01-mock/*.png | tail -1
1.7M	total
$ ls docs/progress/M48-01-mock/*.png | wc -l
20
$ git diff --stat cf4a470
 docs/progress/M48-01-mock/01-now-a-untouched.png   |  Bin 0 -> 126256 bytes
 docs/progress/M48-01-mock/01-now-b-touched.png     |  Bin 0 -> 127306 bytes
 docs/progress/M48-01-mock/01-now-c-old-saved.png   |  Bin 0 -> 134972 bytes
 .../M48-01-mock/08-now-search-no-opponent.png      |  Bin 0 -> 72042 bytes
 .../M48-01-mock/09-now-editor-both-paths.png       |  Bin 0 -> 83787 bytes
 docs/progress/M48-01-mock/09-now-fr301-toast.png   |  Bin 0 -> 116372 bytes
 .../M48-01-mock/09-now-list-materialize-toast.png  |  Bin 0 -> 134437 bytes
 .../M48-01-mock/09-now-manual-register.png         |  Bin 0 -> 19402 bytes
 docs/progress/M48-01-mock/09-now-tree-before.png   |  Bin 0 -> 315114 bytes
 docs/progress/M48-01-mock/09-now-tree-register.png |  Bin 0 -> 38430 bytes
 docs/progress/M48-01-mock/10-now-a-before.png      |  Bin 0 -> 114810 bytes
 docs/progress/M48-01-mock/10-now-b-after.png       |  Bin 0 -> 78720 bytes
 docs/progress/M48-01-mock/12-now-manual-lane.png   |  Bin 0 -> 70621 bytes
 docs/progress/M48-01-mock/17-now-details.png       |  Bin 0 -> 13047 bytes
 docs/progress/M48-01-mock/21-now-a-select.png      |  Bin 0 -> 22860 bytes
 docs/progress/M48-01-mock/21-now-b-selected.png    |  Bin 0 -> 42993 bytes
 .../progress/M48-01-mock/21-now-c-after-reload.png |  Bin 0 -> 23707 bytes
 docs/progress/M48-01-mock/22-now-a-table.png       |  Bin 0 -> 54341 bytes
 .../M48-01-mock/22-now-b-dialog-cleared.png        |  Bin 0 -> 77160 bytes
 docs/progress/M48-01-mock/22-now-c-after.png       |  Bin 0 -> 66621 bytes
 docs/progress/M48-01-mock/column-default.html      |   53 +
 docs/progress/M48-01-mock/index.html               |   38 +
 docs/progress/M48-01-mock/punish-list.html         |   54 +
 docs/progress/M48-01-mock/punish-search.html       |   74 +
 docs/progress/M48-01-mock/settings-log.html        |   47 +
 docs/progress/M48-01-mock/tag-color.html           |   55 +
 docs/progress/M48-01-mock/user-select.html         |   50 +
 docs/progress/M48-01-report.md                     | 2090 ++++++++++++++++++++
 docs/progress/m48-01-review.md                     |  194 ++
 29 files changed, 2655 insertions(+)
$ git diff --stat cf4a470 -- web/ internal/api/ internal/service/ internal/repository/ internal/model/ internal/infra/
(出力ここまで)
$ grep -c "http" docs/progress/M48-01-mock/*.html
docs/progress/M48-01-mock/column-default.html:0
docs/progress/M48-01-mock/index.html:0
docs/progress/M48-01-mock/punish-list.html:0
docs/progress/M48-01-mock/punish-search.html:0
docs/progress/M48-01-mock/settings-log.html:0
docs/progress/M48-01-mock/tag-color.html:0
docs/progress/M48-01-mock/user-select.html:0
```

- 上の `git diff --stat` は本書と `progress-log.md` の追記の前に取った。本書と `progress-log.md` は §6 の `git status --short` に出る。
- **E2E 全数を回さない根拠**：コード側の `git diff --stat`（`web/` ・ `internal/api/` ・ `internal/service/` ・ `internal/repository/` ・ `internal/model/` ・ `internal/infra/`）の出力が**空**である（上の「(出力ここまで)」の直前に何も無い）。
- **モックの HTML は外部へ通信しない**：`http` を含む行は 7 ファイルとも 0 件。CSS は各 HTML の中に書いた。
- **開発者の実 DB は開いていない。** 使い捨ての DB（scratchpad の `m48.db`）だけを使い、件数は `mode=ro` で開いて数えた。**見本のデータは公開 API と画面の操作だけで入れた**（DB を直接書き換えていない）。撮影のために書いたのは、#1 のブラウザの保存値（`combo-list-columns-v1`）だけである。
- **本番コード・テスト・i18n・マイグレ・seed・`docs/design/`・`docs/handover/`（`followup-backlog.md` を含む）・`scripts/`・`.claude/`・依存は変えていない。**
- 撮影と計測のスクリプト・DB・ログは scratchpad に置き、コミットしていない（全文は報告の付録 §A）。

---

## 5. 常設の検査（段 (iii)）

`docs/process/rules-machine-checks.md` の表の全数から、リリース系の 4 本（`check-release-archive.sh` ・ `check-release-extraneous.sh` ・ `check-manual-images.sh` ・ `check-dist-readme.sh`）を除いた 16 本。**1 本目は `check-artifact-integrity.sh`**。**本書と `progress-log.md` の索引行を書き終えた後に回した**（完了報告を入力に取る検査があるため）。出力はファイルへ全量落とし、終了コードはパイプを挟まずに取った。

```bash
for c in artifact-integrity stop-discipline progress-log-index completion-report-md-emphasis instruction-format doc-refs browser-storage-keys third-party-attribution enum-sync import-order md-emphasis derived-docs doc-inventory migration-license public-snapshot followup-backlog; do bash scripts/check-$c.sh > $O/$c.txt 2>&1; echo "check-$c.sh EXIT=$?"; done
```

| 検査 | EXIT | 結果の行（逐語） |
|---|---|---|
| `check-artifact-integrity.sh` | 0 | 結果: 違反なし |
| `check-stop-discipline.sh` | 0 | 結果: 違反なし |
| `check-progress-log-index.sh` | 0 | OK  検査した 142 件すべてが progress-log に現れる(ALLOW 除外 17 件) ／ 結果: 違反なし |
| `check-completion-report-md-emphasis.sh` | 0 | 結果: 違反なし |
| `check-instruction-format.sh` | 0 | 結果: 違反なし |
| `check-doc-refs.sh` | 0 | 結果: dead reference なし(例示 8 件は ALLOW 表で除外。--list-allow で一覧) |
| `check-browser-storage-keys.sh` | 0 | 結果: 違反なし |
| `check-third-party-attribution.sh` | 0 | 結果: 違反なし |
| `check-enum-sync.sh` | 0 | 結果: ベースラインどおり(増加なし) |
| `check-import-order.sh` | 0 | 結果: 違反なし |
| `check-md-emphasis.sh` | 0 | 結果: 違反なし |
| `check-derived-docs.sh` | 0 | 情報提供型。⚠ 陳腐化疑い 5 行（`code-facts.md` ・ `docs-map.md` ・ digest 3 本）。**本サブの着手前の予行でも同じ 5 行**だった。`docs-map.md` は本サブの新しいファイルでも源泉が進むが、再生成は設計卓の手番（`D-979`） |
| `check-doc-inventory.sh` | 0 | 結果: 型に無いファイルなし |
| `check-migration-license.sh` | 0 | 結果: 違反なし |
| `check-public-snapshot.sh` | 0 | 結果: 違反なし |
| `check-followup-backlog.sh` | 0 | 情報提供型（「未解決件数や判定不能件数では失敗させません」）。`followup-backlog.md` は編集していない |

**この手番で新しく作った報告の「閉じない強調」**（`D-761`。継続更新ファイルの `progress-log.md` は渡さない）：

```bash
bash scripts/check-md-emphasis.sh docs/progress/M48-01-report.md docs/progress/M48-01-completion-report.md docs/progress/m48-01-review.md > $O/md-files.txt 2>&1; echo "EXIT=$?"
```

```text
EXIT=0
検出: 0 行(ファイル指定のためベースライン比較を行わない)
```

`$O`＝scratchpad の `m48/final/`。

---

## 6. `git status --short`（指示書 §7.3）

本書の §5 ・ §6 を書く直前（最後のコミットの前）の状態と、着手基点からの全変更の種類：

```text
$ git status --short
 M docs/progress/progress-log.md
?? docs/progress/M48-01-completion-report.md
$ git diff --name-status cf4a470 | awk '{print $1}' | sort | uniq -c
     29 A
      1 M
$ git diff --name-status cf4a470 | grep -v '^A'
M	docs/progress/progress-log.md
```

- 追加 29 ファイルは §4 の一覧（報告・モック 27 ファイル・レビュー報告）。これに本書を足した 30 ファイルが新規である。変更は `progress-log.md` の末尾への追記 1 件だけ。**すべて指示書 §2.1 のファイル（＋ `/ipf` の Phase B が作るレビュー報告）である。**

---

## 7. ■ 併せて更新が要るもの

- **消費した番号**：なし（CHANGE を起票していない。マイグレを消費していない＝`ls migrations/` は変えていない）。
- **その番号の写し先**：なし。
- **版を上げた文書の参照元**：なし（版を上げた文書は無い）。
- **`docs-map.md`**：再生成していない（指示書 §7.4・`D-979`＝設計卓が受理の手番で行う）。新しい報告とモックは再生成で拾われる。
- **`followup-backlog.md`**：編集していない（`D-838`）。行の状態の更新と新しい起票の候補 5 件は、報告 §9 に原稿として置いた。

---

## 8. 判断したこと（複数案と選定の理由）

| # | 判断 | 採った案 | 採らなかった案と理由 |
|---|---|---|---|
| 1 | 件数の数え方 | 使い捨ての DB を `mode=ro` で開き SQL で数え、API（全 31 キャラ）で突き合わせた | `character_data/*.csv` を数える案＝移動・`*_rapid` 等のマイグレにだけ在る行を落とす。CSV は `damage = 0` の組の一致だけ確かめた |
| 2 | #1 の「既定の変更」の場面の作り方 | 実際に起きた `M24-03` の既定の変更を、ブラウザの保存値を置いて再現した | アプリの既定を書き換えた版をビルドする案＝本番コードに触れる（1 バイトも変えない＝指示書 §1.3） |
| 3 | #9 の (ii')（FR301） | 初版は API を直接呼んだ。レビュー 高-1 の後に画面から実測した | — |
| 4 | #17 の「配布物で届くか」 | ビルドした実行ファイルを別のフォルダへ置き、別の作業ディレクトリから起動した | Windows の配布物での実測＝コンテナでは動かせない。同じ `ResolveAppPath` を通るため同じになると読んだ（**推測**。報告 §5 に明記） |
| 5 | 重複した PNG | #9 の (iii) と (iv) の登録画面がバイト単位で同じだったため 1 枚にした | 2 枚残す案＝同じものが 2 枚あるだけで、差が無いことが伝わりにくい |
| 6 | 大きすぎた PNG | ツリー全体の撮影（2.1 MB）を消し、ボタンの周りだけを切り出して撮り直した | 縮小する案＝ボタンの文字が読めなくなる |

---

## 9. レビューの取り込み

レビュー報告 `docs/progress/m48-01-review.md` の末尾「取り込み結果（自動トリアージ）」に、12 件の採否と理由を記録した。

| 優先度 | 件数 | 採用 | 不採用 |
|---|---|---|---|
| 高 | 2 | 2 | 0 |
| 中 | 5 | 5 | 0 |
| 低 | 5 | 5 | 0 |

- **高-1** は推測で書いた「画面から届く経路はほぼ無い」が誤りで、§6 Q6 の優先度の根拠に入っていた。**実測して差し替えた**（報告 §3・付録 §A.13）。
- 再レビューは行っていない（往復 0 回）。取り込みは報告の記述の訂正と、実測・出力の追加だけであり、本番コードに触れていない。

---

## 10. 設計伝達レポート §4 へ回す原稿

**なし**（停止規律の上限に達していない。未解消のまま停止した項目は無い）。`followup-backlog.md` への原稿は報告 §9 にある。

---

*以上、M48-01 完了報告。配置 `docs/progress/M48-01-completion-report.md`。*
