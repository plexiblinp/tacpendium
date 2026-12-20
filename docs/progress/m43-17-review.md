# M43-17 レビュー報告書

> 起動: `subagent_type: "tacpendium-reviewer"`（fresh。fork ではない）。保存は呼び手（製造）が逐語で行った。作業ツリーの指紋はレビューの前後で一致した（`ef3aaced32d39e2007e92f706f6971939772f46ca1271e79e1a20d6306f46255`）。

対象: ブランチ `claude/quirky-brown-a5cx4p` ／ 着手基点 `271683e` ／ HEAD `adde3c7b4b758d9bb334c0350bcfab1078d5c64d`（`git rev-parse HEAD` で確認。レビュー前後とも `git status --porcelain` は空）

## 総評

データの本体は正しく入っています。CSV の 64 行 98 値と足した 8 行を、`docs/progress/M43-RESEARCH-01-files/change-list.html` の A 行（87 行。取り下げの 2 行を除く）と自分で突き合わせ、不一致は 0 でした。アルジュンの円筒だけは HTML の暫定値 32/34 ではなく、指示書 §1.2 #3（`D-1438`）の 42/79 が正です。印 `2026.12.17.01` は 72 行に付いており、値の変わった行と足した行の集合にちょうど一致します。

マイグレについて:
- UPDATE は列ごとに旧値でガードしている。
- down は新値でガードし、足した行と別名を消す。
- 版は `000020` へ分けた。
- 利用者の編集を残す契約テストがあり、down で v18 の全表に戻ることも確かめている。

マイグレとテストの組み立ては丁寧です。

一方で、1 本から 2 本へ分けたこと・足した 8 行・値の正本、の 3 か所で、コメントや文書の書き換え漏れが複数残っています（以下の「高」）。手動確認 (a)〜(d)・progress-log の索引行・設計伝達レポートはまだ無く、完了条件はまだ満たしていません。

## 設計準拠性レビュー結果

| 項目 | 評価 | 所見 |
|---|---|---|
| CSV の値が承認された表と一致するか（§3.3-2 ・RESEARCH） | ◎ | HTML の A 行を解析し、`m4317Rows` ・CSV の差分 ・`m4317WantValueDiffs` と照らした。98 値すべて一致。取り下げ（マノン `on_hit` 2 行）は入っていない。D → A ・B → A（ブランカ LB 版 ・春麗 解除 ・サンフレアの硬直 ・ザンギ シベリア 4 行 ・ブレーンバスター ・ケン 踏み込み前蹴り ・バヤニ ・本田 C84/C85）は入っている。円筒は `D-1438` の 42/79（全体 48/59 ・硬直 0）。ただし「Plan の表」そのものはリポジトリに無いため、RESEARCH 側と照らした（下の 中-1） |
| 連動のラッシュ版の規則 | ◎ | 通常技 ・特殊技は +11/+4、必殺技は発生と全体だけ +11（マノン 強デガジェ・円筒 OD の発生 26）。ラッシュ版が無い技（上段二連撃 ・踏み込み前蹴り ・ワニングムーン ・SA ・TC ・投げ ・空中技）は CSV に行が無いことを `grep` で確かめた |
| 印が値の変わった行だけに付くか ・`current_data_version` | ◎ | `TestM4317_CSVHoldsNewValuesAndMarks` が集合を完全一致で見ている。000019 の印のブロックも 21 キャラ ・72 行で、C だけの技には付いていない。版は `000020` で `2026.12.17.01` に上げる（`<` のガード付き） |
| 新しい行 8（値 ・move_code ・表記 ・末尾に足したか） | ◎ | ed は 89/5/24/117（強は 89/10/19/117 ・`on_block` 空 ・`fastest_unreachable=true`）、ラッシュ版は 100/…/128。yasmine は 22/13/20/54 ・-3 ・1100、ラッシュ版は 33/65。すべて式を満たし、§9.10 ・§9.12 ・§9.6 と合う。各 CSV の末尾に足している。`command` は空、`is_derived=true`（■2 の承認どおり） |
| 000019 の旧値ガードと down の忠実さ | ○ | 1 列 1 文で `AND <列> = <旧>` を置き、down は逆順に `AND <列> = <新>`。足した行は別名 → moves の順で DELETE。印は NULL へ戻す（v18 は全行 NULL であることをテストが前提として確かめている）。戻さないもの 4 点も冒頭に書いてある。注意すべき端の場合が 2 つある（低-1） |
| 000019 / 000020 の 2 本に分けた判断 | ○ | 妥当。`check-migration-license.sh` の規則 (4a) が赤だった逐語を貼り、(a)(b)(c) の 3 案を比べている。指示書 §4.2 ・§9.4-1 は「`000020` を使うなら設計卓が払い出した扱い」と置いている。`M4317StripGamesBump` は外す箇所がちょうど 1 か所でなければ止める。v19 で `games` が動かないこともテストが見ている。Plan の承認（1 本）からの逸脱であることは §1 の表に書いてある。設計卓への申し送り: §9.4-1 の推し（1 本）は規則 (4a) と両立しなかった |
| 凍結 golden の読み戻し（`readCSVBeforeM4317`） | ◎ | 足した行を落とし、値を旧へ戻し、印を消してから RowIndex を振り直している。CSV の値が「新」でないときと、表の行が CSV に無いときは止まる。`readCSVBeforeM5404` から先に通し、000017 の行の取り出し（`m5404Rows`）も 000019 の前の CSV で読む。順序は正しい |
| 円筒の例外が 4 行だけか | ◎ | `totalFormulaExceptions` は 4 キーで、それぞれ理由（`D-1438 #3`）が書いてある。テストは件数 4 を固定し、キーを 1 つずつ外すと `(1 issue(s))` でその行だけが落ちることを主張している。一覧に無い行の検算は今のまま。持続 > 全体で壊れる所が無いことも確かめた（move の編集 ・取込に式の検算は無い＝`grep`） |
| `drive_impact` の除外がジャストパリィ（JP）タブだけに効くか | ◎ | 除外は `scan.go:211` の `case model.PunishGuardTypeJustParry` の中だけ。テストは JP タブの成立レーン ・手動確認レーンのどちらにも出ないことと、ブロックタブには出ることの両方を見ている |
| 契約テストが独立に期待値を持つか | ○ | `m4317WantValueDiffs`（98 値のリテラル）・`m4317NewMoves`、足した行の値（`TestM4317_NewRows` もリテラル）、表ごとの増減（64/72 ・1/1 ・0/8 ・0/0）を持つ。SQL や seedgen の表を写していない。ただし書いたのは製造自身で、承認された表の写しがリポジトリに無い（中-1） |
| `FR702` の判定のテスト | ○ | 基準 `2026.08.03.01` で、印の付いた ryu 立ち強P を含むコンボは影響あり、含まないコンボは影響なし、基準 `2026.12.17.01` なら影響なし。コメントに言いすぎがある（低-4） |
| 失効した記述が残っていないか | × | 高-1 ・高-2 |
| 破壊確認 3 つ ・`git status --short` | ○ | (1) と (3) は逐語の FAIL を貼っている。(2) はテストの中で行う形。戻した後の `git status` もある |
| 段 (ii)（rules-work-map §1 ・§2.4） | ○ | 下の「段 (ii) の確認」の表のとおり |
| ドキュメント ・完了条件（§7.1-4 ・§7.4 ・§7.5） | △ | 手動確認 (a)〜(d) は「未」。progress-log の索引行と設計伝達レポートはまだ無い。Plan の全行の表を引用していない（中-1 ・中-2） |
| 触ってはいけないもの（`docs/design/` ・`followup-backlog.md` ・`go.mod` ・`web/package.json` ・000001〜000018） | ◎ | `git diff --stat 271683e -- docs/` に出るのは完了報告だけ。`migrationpin` は 4 行を足しただけ |

段 (ii) の確認:

| 対象 | 完了報告の記録 | 判定 |
|---|---|---|
| Go | `make test-go-debug` EXIT=0 ・FAIL 0（`7c1de26`） | 満たす |
| Vitest | `make test-web` EXIT=0 ・342/5004（`7c1de26`） | 満たす |
| E2E 全数 | `make e2e` EXIT=0 ・674 passed（`0a9f790`） | 満たす。後の `7c1de26` は roster テスト 2 本だけで、E2E が走らせるコードに触れていない |
| 常設の検査 | 23 本とも EXIT=0（`7c1de26`）。1 本目は `check-artifact-integrity` | 満たす |
| 基準値 | 編集の前（`271683e`）に取っている | 満たす |

E2E 全数を回しているので、`git diff --stat 271683e -- web/ internal/api/ …` が空である必要は無い（実際は 9 ファイルが出る）。

その他:
- `git diff --stat 271683e`（E-225）: 新しく足したファイル（`migrate_m4317_test.go` ・`generate_m4317*.go` ・`m43_17_*_test.go` ・000019/000020 の 4 本）に deletions は付いていない。CSV の deletions は書き換えた行の数と合う。
- Stop フックの結果 `tmp/stop-checks-result.md`: 完了報告には貼られていない。ファイルの HEAD は `271683e`（着手基点）で、レビュー対象の HEAD `adde3c7` と合わない。検査の証拠としては使えない（段 (ii) の記録は上の表で別に満たしている）。

## 設計準拠性以外の指摘事項

- 規約: エラーは `%w` で wrap している。公開シンボルには godoc がある。列挙定数を足し（`MoveCodeDriveImpact` ・`MOVE_CODE_DRIVE_IMPACT`）、`check-enum-sync` は EXIT=0。新しい依存は無い。
- セキュリティ ・データ破壊: 列を削除するようなマイグレは無い。利用者の値は上書きしない。足す行の code が既に在れば up が失敗することは冒頭に書いてある。
- 生成器の作り: 既存の生成器（`GenerateWithHeader` ・`GenerateDerivedBackfill` ・`GenerateGameVersion`）の出力を組み合わせて byte 一致を固定している。未固定の扱いも固定の一覧の運用（`assertGeneratedMigration`）に乗っている。

## 推奨修正（優先度別）

- 高（M43 完了前に修正必須）:
  1. **このサブで失効したのに残っている記述**（テスト ・lint ・型検査はどれも緑のまま通る）:
     - `web/src/features/combo/moveSurfacing.roster.test.ts:53` の `it` のタイトル「32 キャラ / 3486 行である」。期待値は 3494 に直してある。
     - `web/src/features/combo/specialFamilyLabel.roster.test.ts:156` の「139 行実在する」（期待値は 142）と、`:168` の「161 行で」（期待値は 165）。
     - `internal/seedgen/generate_m4808_test.go:27-30` ・`:36` のコメント。今の内容は「000017 の生成は `readAllCharacterRowsCurrent` を使う」「`readAllCharacterRows` は 000017 の行だけを除く」「Current は 000017 が足した行を含む」。実際は、000017 の生成（`m5404Rows`）は `readCSVBeforeM4317` で読み、`readAllCharacterRows` は 000019 の分も戻し、Current を使うのは M43-17 のテストになった。
     - `internal/seedgen/generate_m4317_test.go:25-26` の `renderM4317Migration` の godoc「up ＝ … → 印 ・版」「down＝ 版 → 印 → …」。1 本だった頃の記述で、版はもう 000019 に無い。
     - `character_data/seed-progress.md` の新しい節の 1 行目「1 本のマイグレへ入れた波である」。すぐ下で「マイグレ: 2 本」と書いている。
     - `internal/seedgen/generate_m4317.go:25` の「`TestM4317_CSVHoldsNewValues` が」。実在するテスト名は `TestM4317_CSVHoldsNewValuesAndMarks`。
     - `internal/service/combo/m43_17_game_update_test.go:10` の「000019 まで適用した DB」。テストが見る `current_data_version` は 000020 が上げている。
  2. **値の正本の記述が、円筒の 4 行について事実と合わない。** 書かれている場所は次の 3 つ:
     - `migrations/000019_data_sf6_1217_balance.{up,down}.sql` の冒頭
     - `internal/seedgen/generate_m4317.go:22-23`
     - 内容は「値の正本は `M43-RESEARCH-01-report.md`（Plan で承認した全行の表と同じ）」。

     RESEARCH の HTML と §9.9 が持つ円筒の値は暫定の 32/34 で、42/79 の根拠は指示書 §1.2 #3（`D-1438`）です。完了報告 §6 は正しく両方を書いています。同じファイルの `:10` には「本表が変更の正本である」ともあり、正本が 2 つあるように読めます。あわせて、000019 の冒頭 3 行目が「印 … を付け、」で終わっている（1 本だった頃の「…版を引き上げる」の名残）のも直してください。000019 は main に入った時点で固定され、作り直せなくなります。直すならマージの前に再生成し、`applied.sha256` の 2 行を差し替える必要があります。
- 中（M44 着手と並行可）:
  1. 完了報告に、Plan で承認された全行の表を引用していない（指示書 §7.5 ・チェックリスト §2 の最後の項目）。突き合わせのスクリプト（`postcheck.py` ・`changes.py`）は scratchpad にあり、残りません。レビュー側で HTML と照らして一致は確かめましたが、承認されたものを記録として残すために、表（または `m4317WantValueDiffs` が承認された表の写しであるという明記）を完了報告に入れてください。
  2. 完了条件の残り:
     - 開発者の手動確認 (a)〜(d) が「未」。
     - `progress-log.md` の索引行が無い。HEAD で `check-progress-log-index.sh` を回すと EXIT=1（作業 ID `m43-17` が無い）。
     - 設計伝達レポート（§1 の数字 ・§6 の CHANGE 原稿 ・§4 の原稿＝`model.go:120` の失効コメント）がまだ無い。

     Phase D で埋める前提なら構いませんが、受理の前に揃っている必要があります。CHANGE 原稿には `DES-005` の 2362 行「`justParryExcludedCodes`（現在 1 件＝`drive_reversal`）」が 2 件になることも入れてください。完了報告は除外を `DES-003` の側にだけ挙げています。
  3. `.claude/commands/precheck_seed_data.md` の B 判定（`total` ≠ 式）は `totalFormulaExceptions` を知りません。次にアルジュンの CSV を precheck すると、円筒の 4 行が「疑わしい差分」に出ます。設計伝達レポート §4 で、改善レーン宛ての原稿にしてください。
- 低（将来対応）:
  1. 列ごとのガードの端の場合が 2 つあります:
     - 利用者が 1 列だけ編集した行では、ほかの列だけが新しくなり、式に合わない行が残りうる（例＝リリー しゃがみ中P の `startup` を編集してあると、`total` だけ 27 になる）。
     - down の `AND <列> = <新>` は、up の後に利用者がたまたま新しい値と同じ値を入れた行も旧へ戻してしまう。

     冒頭の「(3) 本マイグレが入れた値のままの行だけを戻す」は正確ではありません。直すなら記述の側を正確にしてください。
  2. `MOVE_CODE_DRIVE_IMPACT`（`web/src/constants/move-code.ts`）は web から 1 か所も参照されていません。ファイルの冒頭は「実装が名指しで参照するもの」「共通技タブの 13 code は本ファイルに置かない」と書いており、`drive_impact` はその 13 code の 1 つです。同期の検査のために置いた、と理由を書き添えるのがよいです。
  3. `chain-cancel-measurements.md` の「### 9. 再実測ログ」は「申し送り（設計担当向け）」の節の下にあります。記録の節として独立した方が引きやすいです。
  4. `m43_17_game_update_test.go` のコメント「変わっていない技へ立てたら赤になる」は言いすぎです。テストが見ているのは立ち弱P と弱波動拳の 2 技だけで、全体の集合は seedgen 側のテストが見ています。
  5. `M4317PrevDataVersion` の godoc「000019 より前の」は「000020 より前の」が正確です。
  6. `seed-progress.md` の「動いた件数」に web の roster テスト 2 本（3486 → 3494 ほか）が無いので、足してください。

## 良かった点

- 値の UPDATE を列ごとに旧値でガードし、利用者の編集を残すことを契約テストで実際に仕込んで確かめている（ryu 上段二連撃に -7 を入れておく）。down で v18 の全表に戻ることも見ている。
- 2 本に分けた判断を、赤だった逐語 ・3 案の比較 ・指示書の根拠と一緒に書いている。分けた境界（000019 は `games` へ書かない、000020 は `games` だけ）を生成の段のテストで先に止めている。`StripGamesBump` は外す箇所が 1 か所でなければ止まるので、生成器の出力が変わっても黙って残らない。
- 円筒の例外を、件数 4 の固定と「1 つずつ外すとその行だけが落ちる」の両方で主張している。破壊確認がテストとして残っている。
- 凍結 golden の読み戻しを既存の `readCSVBeforeM5404` の前に重ね、000017 の行の取り出しまで 000019 の前の形で読むようにしている。順序の取り違えが起きていない。
- 新しい行の値をリテラルで固定し、`is_derived` ・`startup_basis` ・`fastest_unreachable` ・`original_move_id` ・別名 8 行まで見ている。
- 本サブの範囲外の失効コメント（`model.go:120`）を見つけ、直さずに報告に回している。

## 制約事項

- 本レビューはコード上で判定可能な範囲のみ対象。実際の動作確認・パフォーマンス・実機テストは別途実施が必要。開発者の手動確認 (a)〜(d) は未実施です。
- 不明: 開発者が承認した「Plan の全行の表」そのものはリポジトリに無く、その表との一致は判断できない。代わりに RESEARCH-01 の HTML の A 行（87）・報告 §9 ・指示書 §1.2 と照らし、すべて一致した。
- 自分で回したもの（作業ツリーは変えていない。golden を更新する環境変数は未設定であることを確かめた）:
  - `go test -count=1 ./internal/seedgen/ ./internal/infra/migration/ ./internal/service/punishfinder/ ./internal/service/combo/ ./internal/aliasindex/ ./internal/migrationpin/` … EXIT=0（6 パッケージ ok）
  - `pnpm exec vitest run src/features/combo/moveSurfacing.roster.test.ts src/features/combo/specialFamilyLabel.roster.test.ts` … EXIT=0（2 files ・32 tests passed）
  - `bash scripts/check-artifact-integrity.sh` … EXIT=0
  - `bash scripts/check-migration-license.sh` … EXIT=0
  - `bash scripts/check-code-doc-refs.sh` … EXIT=0
  - `bash scripts/check-enum-sync.sh` … EXIT=0
  - `bash scripts/check-md-emphasis.sh` … EXIT=0
  - `bash scripts/check-progress-log-index.sh` … EXIT=1（違反 1 件＝`m43-17` の索引行が無い。Phase D の未了）
  - 照合: HTML の A 行を解析するスクリプト（読むだけ。scratchpad）と、`git diff -U0 271683e -- character_data/*.csv` の目視の突き合わせ

主なパス:
- `migrations/000019_data_sf6_1217_balance.up.sql` ・`.down.sql`
- `migrations/000020_games_version_20261217.up.sql` ・`.down.sql`
- `internal/seedgen/generate_m4317.go`
- `internal/seedgen/generate_m4317_test.go`
- `internal/seedgen/generate_m4317_csv_test.go`
- `internal/seedgen/generate_m4808_test.go`
- `internal/infra/migration/migrate_m4317_test.go`
- `web/src/features/combo/moveSurfacing.roster.test.ts`
- `web/src/features/combo/specialFamilyLabel.roster.test.ts`
- `character_data/seed-progress.md`
- `docs/progress/M43-17-completion-report.md`

## 取り込み結果（自動トリアージ）

全 11 件（高 2 ／ 中 3 ／ 低 6）。採用 11 ／ 不採用 0。「高」の不採用 0 件（開発者へのエスカレーションなし）。取り込みのコミット＝`1d70719`（記述の直し ・000019 の再生成と固定の一覧の 2 行の差し替え）・`a842742`（gofmt）。

| # | 指摘 | 採否 | 理由 ・対応 |
|---|---|---|---|
| 高-1 | 失効した記述 7 か所（roster テストの題 3 ・`generate_m4808_test.go` の godoc ・`renderM4317Migration` の godoc ・`seed-progress.md` の「1 本」・テスト名 ・`m43_17_game_update_test.go` の「000019 まで」） | 採用 | 2 本に分けた ・件数を直したときの書き換え漏れ。7 か所とも直した |
| 高-2 | 値の正本の記述が円筒 4 行と合わない ・000019 の冒頭 3 行目が「付け、」で終わる | 採用 | 正本を 2 つ（円筒 4 行＝指示書 §1.2 #3 ・`D-1438` ／ ほか＝RESEARCH-01）に分けて `generate_m4317.go` と 000019 の冒頭に書いた。未マージのため 000019 を再生成し、`applied.sha256` の 2 行を差し替えた |
| 中-1 | 完了報告に承認された全行の表の引用が無い | 採用 | 完了報告 §1 に全行の表を引用し、`m4317WantValueDiffs` がその写しであることを明記した |
| 中-2 | 手動確認 ・索引行 ・設計伝達レポートが無い ・`DES-005` 2362 行 | 採用 | 索引行（Phase D）と設計伝達レポート（`docs/handover/design-reports/20261219-m43-17-design-exceptions.md`。§6 に `DES-005` 2362 行を入れた）を作った。手動確認は開発者の手番のため「未」のまま、レポート §4-4 に書いた |
| 中-3 | precheck の B 判定が例外の一覧を知らない | 採用 | 設計伝達レポート §4-2 に改善レーン宛ての原稿を書いた（コマンド文書は本サブの範囲外のため直さない） |
| 低-1 | 列ごとのガードの端の場合 2 つ | 採用 | 000019 の冒頭（up ・down）に正確な記述を書いた（記述の側を直した。ガードの仕組みは変えない） |
| 低-2 | `MOVE_CODE_DRIVE_IMPACT` を置いた理由 | 採用 | JSDoc に、同期の規約のために置いた例外であることを書いた |
| 低-3 | 再実測ログを独立の節に | 採用 | `### 9.` を `## 再実測ログ` にし、参照 3 か所の「§9」を節名に直した |
| 低-4 | FR702 のテストのコメントの言いすぎ | 採用 | 見ているのは 3 技だけで、全体の集合は別のテストが見ると書き直した |
| 低-5 | `M4317PrevDataVersion` の godoc | 採用 | 「000020 より前の」に直した |
| 低-6 | `seed-progress.md` の件数に web の roster テストが無い | 採用 | 足した |

再レビュー: 行わない（採用は記述の直しと 000019 の冒頭のコメントの再生成だけで、SQL の文 ・テストの判定は変えていない。取り込みの後に段 (ii) を全数回し直した＝完了報告 §10）。
