# M43-06 完了報告: リリースノートの「変更点」を CI の本文へ入れる入口

| 項目 | 内容 |
|------|------|
| 指示書 | `docs/instructions/M43-06-release-notes-changes-input.md` v1.0.0 |
| CHANGE | `CHANGE-258`（`DES-002` §11。**反映は設計卓**。as-built は §3 と設計伝達レポート §1） |
| 着手基点 | `03b13cb`（ブランチ `claude/adoring-brahmagupta-dg3m16`） |
| 実施日 | 2026-09-30 |
| 型 | `scripts/` ・`.github/workflows/` ・`docs/process/`。**実装差分 0・スキーマ変更なし・マイグレ消費 0** |

---

## 1. Plan の承認（§9.4）

Plan で置き場の候補 3 つ（(A) タグ名を含むパス ／ (B) 固定のパス ／ (C) タグの注釈）を示し、開発者の回答を得た（逐語）:

- 置き場＝「**(A) docs/release-notes/<タグ>.md (Recommended)**」。**⇒ `AGENTS.md` §10.Y の新しい置き場の承認を兼ねる**（質問文に「新しい置き場は AGENTS.md §10.Y の承認を兼ねます」と明記して尋ねた）。
- 0.2.0 のタグ＝「**打ち済み**」。**⇒ `docs/release-notes/v0.2.0.md` は作らない**（仕組みと手順だけを入れる）。

## 2. §3.3 着手前の確認（実査）

1. **スクリプトの入出力**＝引数はタグ 1 個（ほか `--self-test` ／ `--help`）。入力は `docs/usermanual/dist-readme.txt` と `scripts/release-targets.sh`。**本文の byte 一致を見るテストは無かった**（自己検査は抽出と「生成が通るか」だけ）。⇒ 手を入れる前に 4 通りの出力を基準として保存した（§5.2）。
2. **`release.yml`**＝段 6 の 1 行（`generate-release-notes.sh "${GITHUB_REF_NAME}" > ${RUNNER_TEMP}/release-notes.md`）→ 段 7 の `--notes-file`。checkout は `fetch-depth: 0` ・`fetch-tags: true` で**タグの時点のツリー全体**が見える。**★同ワークフローは公開リポジトリでだけ走る**（`if: github.event.repository.private == false`）ため、置き場は公開スナップショットに入る場所でなければならない。`docs/**` は `scripts/public-snapshot-manifest.txt` で `ALLOW`。
3. **置き場の候補**＝Plan で 3 つ示した（§1）。(A) はファイル名がタグと一致するときだけ使うため**古い原稿が構造上紛れ込まない**。(B) は 1 行目の版照合など仕組みが増える。(C) は git の既定の cleanup が行頭 `#`（Markdown の見出し）を消すため壊れやすく、開発リポでレビューもできない。
4. **見え方**＝変更点 → 空行 → `---` → 空行 → 従来の本文（`## 配布物` から）。0.2.0 の原稿（`docs/process/20260929-release-notes-draft.md` のフェンスの中身）で試した（§5.4）。

## 3. 実装（as-built）

| 面 | as-built |
|---|---|
| **置き場** | **`docs/release-notes/<タグ>.md`**（例＝`v0.3.0.md`）。**rc**（`vX.Y.Z-…`）は専用の原稿が無ければ本番の **`vX.Y.Z.md`** を使う。専用の原稿が在ればそちらが勝つ |
| **引数**（推測で決めた名前） | **`--changes <ファイル> <タグ>`**＝変更点を先頭に置く ／ **`--resolve-changes <タグ> [<置き場>]`**＝そのタグの原稿を探し、在ればパスを 1 行出す（無ければ何も出さず 0。**名前に `/`・`..`・先頭 `.` があれば探さずに 0**＝置き場の外を拾わず、`/` 入りブランチの dry-run も赤にしない〔レビュー 中-1 で改めた〕。タグが空なら 2） |
| **本文の形** | **原稿の全文 ＋（末尾に改行が無ければ改行）＋ `\n---\n\n` ＋ 従来の本文**。従来の本文は既存の `generate()` をそのまま使う |
| **止まる条件** | 原稿が無い・通常のファイルでない・読めない＝**exit 2** ／ 空白だけ＝**exit 1**。**どちらも何も出さない**（本文の生成に失敗したときも、一時ファイルに出してから成功時だけまとめて出すので、変更点だけの半端な本文は出ない） |
| **古い原稿が紛れ込まない仕組み** | **探索の規則がファイル名とタグの完全一致（＋ rc から本番の版への 1 段だけ）である**。`v0.4.0` は `v0.3.0.md` を拾わない。規則の正本は `resolve_changes()` 1 か所で、`release.yml` は写さない（`E-76`） |
| **CI**（`release.yml` 段 6） | `--resolve-changes "$TAG"` の結果が在れば `--changes` を渡す。**無ければ従来の 1 行と同じ呼び方**。タグの push で原稿が無いときだけ `::warning::` を出す（dry-run では出さない。rc なら本番の版の原稿名も案内する＝レビュー 低-4） |
| **検査** | `check-doc-inventory.sh` の走査対象に `docs/release-notes` を足し、型 `^v[0-9]+\.[0-9]+\.[0-9]+(-[0-9A-Za-z.-]+)?\.md$` を足した。**⇒ CI が拾わない名前（`next.md` 等）を置くと知らせる** |
| **手順書** | `public-release-runbook.md` 1.8.0 §3 に「タグの前に原稿を置く」4 段と、置き忘れたときに公開の後で足す 3 段（`gh release view` → 連結 → `gh release edit`）。**★`M43-06` の後の最初のリリースは §2.C（rc の実走）が要る**旨も書いた（レビュー 中-2） |

**変えていないもの**＝署名・検証手順の節（`generate()` の本体は 1 行も変えていない。§5.2 の byte 一致で確認）／ `internal/` ・`web/` ・`cmd/` ・`migrations/` ／ `docs/design/` ／ `docs/handover/`（`followup-backlog.md` を含む）／ `scripts/public-snapshot-manifest.txt`（`docs/**` の `ALLOW` で足りる）。

### 3.1 変更したファイル

```text
$ git diff --stat 03b13cb
 .github/workflows/release.yml          |  20 +++-
 docs/process/public-release-runbook.md |  29 ++++-
 docs/process/rules-machine-checks.md   |   2 +-
 scripts/check-doc-inventory.sh         |  21 +++-
 scripts/generate-release-notes.sh      | 198 ++++++++++++++++++++++++++++++++-
 5 files changed, 260 insertions(+), 10 deletions(-)
```

（完了報告・レビュー報告を足す前、Phase C の取り込み前の値。取り込み後の値は §8。）**新規ファイルは作っていない**（全部既存ファイルの編集）。deletions 10 行の内訳＝`release.yml` の旧 `run:` 1 行 ／ スクリプトの使い方 3 行・`--help` の範囲 1 行・自己検査の合格文言 1 行 ／ 手順書の版の行・末尾の行 ／ `check-doc-inventory.sh` の `SCAN_DIRS` ・`mkdir` 行 ／ `rules-machine-checks.md` の 1 行。いずれも置き換えであり、消えたテスト・対照は無い。

## 4. §4.4 否定形確認（「リリースページの本文は `generate-release-notes.sh` の生成物だけ」）

走査したコマンド（歴史記録の置き場〔`docs/progress/` ・`docs/handover/design-reports/` ・`docs/handover/archive/` ・`docs/*/phase*/`〕を除外。件数は 36 行）:

```bash
grep -rnE "リリースページ(の)?本文|リリース本文|--notes-file|入口が無い|先頭へ.*(足す|貼)" --include=*.md --include=*.sh --include=*.yml --include=*.txt --include=*.ps1 . \
  | grep -v node_modules | grep -vE "^\./docs/(progress|handover/design-reports|handover/archive|change-notes/phase|instructions/phase)" | grep -v "M43-06" | wc -l   # → 36
```

| 箇所 | 扱い | 理由 |
|---|---|---|
| `.github/workflows/release.yml` 段 6 | **直した** | 本サブの本体 |
| `scripts/generate-release-notes.sh` の冒頭 | **直した** | 使い方と変更点の節を足した |
| `docs/process/public-release-runbook.md` §3 | **直した** | 指示書 §4.3 |
| `docs/process/rules-machine-checks.md` の生成器の行 | **直した** | 引数と対照の数が変わった |
| `docs/design/02-architecture.md` L1681 ・L1740 | **残した** | 設計書は設計卓が `CHANGE-258` で反映する（指示書 §2.2）。L1681 の「検証手順の正本は 1 つ」は今も真 |
| `docs/process/20260929-release-notes-draft.md` L7〜9（「入口が無い（2026-09-29 実査）」・公開の後に足す手順） | **残した** | 同書は「次の公開のリリースページへ貼った時点で役目を終える。以後は歴史記録として残す（書き換えない）」と自ら宣言しており、0.2.0 は公開済み（開発者の回答）。「入口が無い」は日付つきの実査として書かれている |
| `docs/process/parallel-board.md` `D-1058` ／ `docs/handover/followup-backlog.md` の `release-notes-changes-input` | **残した** | 設計卓のファイル（`D-838`）。followup を閉じるのは設計卓（指示書 §10） |
| `docs/change-notes/CHANGE-258-notification.md` | **残した** | 本サブが反映される先の通知書（設計卓） |
| その他（`check-artifact-integrity.sh` のコメント・`E-61`・画面設計書 等） | 該当しない | 語が一致しただけで、前提を述べていない |

## 5. 自己テスト結果（段 (iii) ＋ 自己検査）

触った面＝`scripts/` ・`.github/` ・`docs/process/` だけ ⇒ **段 (iii)**（`docs/process/rules-work-map.md` §1.1 最下段の行と §1.2 のリリースの行）。Go ・Vitest ・E2E は回していない。

### 5.1 ソースに触れていないこと（E2E 全数を回さない根拠）

```text
$ git diff --stat 03b13cb -- web/ internal/api/ internal/service/ internal/repository/ internal/model/ internal/infra/ | wc -l
0
```

### 5.2 ファイルが無いときの本文が今と byte 一致（完了条件 1）

変更前（`03b13cb`）に保存した基準と、変更後の出力を `cmp` で比べた（4 通り＝タグ `v0.3.0` ／ rc `v0.3.0-rc.1` ／ タグなし ／ `GITHUB_REPOSITORY=owner/repo`）:

```text
BYTE-IDENTICAL v0.3.0
BYTE-IDENTICAL v0.3.0-rc.1
BYTE-IDENTICAL notag
BYTE-IDENTICAL gh
```

基準の SHA-256（変更前）: `v0.3.0`＝`cb7e4846…55d6` ／ rc＝`76fc96b3…9ce` ／ タグなし＝`6b837269…e1b7` ／ gh＝`c047e609…b493`。

### 5.3 スクリプトの自己検査

```text
$ bash scripts/generate-release-notes.sh --self-test; echo "EXIT=$?"   # ★Phase C の取り込み後
OK  self-test: 陰性対照 A = 正本から SHA-256 の節を抽出できた (18 行)
OK  self-test: 陰性対照 B = 次の節を巻き込んでいない
OK  self-test: 陰性対照 C = 抽出した節にアーカイブ名が全数在る
OK  self-test: 陽性対照 = 見出しを変えたら抽出失敗として返した (rc=1)
OK  self-test: 陽性対照 = 正本が無ければ実行エラー(rc=2)
OK  self-test: 陰性対照 D = 本文の生成が通った
OK  self-test: 陰性対照 E = 変更点が先頭に置かれ、後ろは変更点なしの本文と byte 一致
OK  self-test: 陰性対照 F = 末尾に改行の無い原稿でも区切りが独立した行になる
OK  self-test: 陽性対照 = 変更点のファイルが無ければ止まり、何も出さない (rc=2)
OK  self-test: 陽性対照 = 空白だけの変更点なら止まり、何も出さない (rc=1)
OK  self-test: 陽性対照 = ディレクトリを渡されたら止まる (rc=2)
OK  self-test: 陰性対照 G = タグと同名の原稿を拾った
OK  self-test: 陰性対照 H = rc は本番の原稿を使った
OK  self-test: 陰性対照 I = rc 専用の原稿が本番の原稿より優先された
OK  self-test: 陽性対照 = 古い原稿(v0.2.0〜v0.4.0)しか無いとき v0.5.0 は何も拾わない
OK  self-test: 陽性対照 = パスを含む名前は置き場の外を拾わず、rc=0 で何も出さない
OK  self-test: 陰性対照 J = CLI の --changes が関数と同じ本文を出した
OK  self-test: 陰性対照 K = CLI の --resolve-changes がパスを 1 行出した
OK  self-test: 陽性対照 = CLI の --changes に引数が無ければ exit 2
自己検査: 合格(陽性は赤・陰性は緑。陰性 11 / 陽性 8)
EXIT=0
```

取り込み後も §5.2 の byte 一致を回し直した（`BYTE-IDENTICAL v0.3.0` ／ `v0.3.0-rc.1` ／ `notag`）。

**破壊確認（最重要ゲート「古い原稿が紛れ込まない」の対照が本当に赤くなるか）**＝`resolve_changes()` の末尾に「置き場の最新の `v*.md` を返す」1 行を足した写しで自己検査を回した:

```text
NG  self-test: 陽性対照 = v0.5.0 が別の版の原稿を拾った (/tmp/tmp.PSIrtLp15w/release-notes/v0.4.0.md)
自己検査: 不合格 — 1 件の対照が期待と違いました
EXIT=1
```

（写しは作業後に削除した。本体は変えていない。）

`check-doc-inventory.sh --self-test`＝EXIT=0。足した 2 行:

```text
OK  陰性対照(タグの名前の変更点の原稿 2 本) → 検出しない
OK  陽性対照(タグにならない名前の変更点の原稿＝CI が拾わない) → 検出した
自己検査: 合格(陽性は検出・陰性は不検出)
```

### 5.4 CI の引数（実走はしない。段 6 の `run:` を `release.yml` から抜き出して手元で回した）

一時的に `docs/release-notes/` を作って原稿を置き、作業後に消した（リポジトリには残していない）。

```text
=== タグ・原稿なし (ref_type=tag, files: )
::warning::変更点の原稿がありません(docs/release-notes/v0.3.0.md)。本文は生成物だけになります。公開後に足す手順は public-release-runbook.md §3。
EXIT=0
→ BYTE-IDENTICAL to baseline
=== タグ・原稿あり (ref_type=tag, files: v0.3.0.md )
変更点の原稿: docs/release-notes/v0.3.0.md
EXIT=0
→ = 原稿 + 区切り + baseline
=== rc・本番原稿のみ (ref_type=tag, files: v0.3.0.md )
変更点の原稿: docs/release-notes/v0.3.0.md
EXIT=0
→ rc uses v0.3.0.md
=== 古い原稿のみ (v0.4.0) (ref_type=tag, files: v0.3.0.md )
::warning::変更点の原稿がありません(docs/release-notes/v0.4.0.md)。本文は生成物だけになります。公開後に足す手順は public-release-runbook.md §3。
EXIT=0
→ no stale draft, identical to plain
=== dry-run (branch) (ref_type=branch, files: v0.3.0.md )
EXIT=0
=== 空の原稿 (ref_type=tag, files: v0.3.0.md v0.5.0.md )
変更点の原稿: docs/release-notes/v0.5.0.md
ERROR: 変更点のファイルが空です(空白しかありません): docs/release-notes/v0.5.0.md
       ★空の節を出さないため止めます。変更点が無いなら --changes を渡さないこと。
EXIT=1
```

**Phase C の取り込み後に回し直した分**（段 6 を `bash -e`〔GitHub の既定シェル〕で実行）:

```text
=== dry-run claude/foo (bash -e)
注: パスとして使えない名前のため変更点の原稿は探しません: claude/foo
EXIT=0
→ identical to plain
=== rc・原稿なし
::warning::変更点の原稿がありません(docs/release-notes/v0.3.0-rc.1.md か docs/release-notes/v0.3.0.md)。本文は生成物だけになります。公開後に足す手順は public-release-runbook.md §3。
EXIT=0
=== タグ・原稿なし
::warning::変更点の原稿がありません(docs/release-notes/v0.3.0.md)。本文は生成物だけになります。公開後に足す手順は public-release-runbook.md §3。
EXIT=0
→ BYTE-IDENTICAL
=== rc・本番原稿
変更点の原稿: docs/release-notes/v0.3.0.md
EXIT=0
→ 原稿+区切り+baseline
```

**見え方**（0.2.0 の原稿を `v0.3.0` で試した境目の抜粋）:

```text
- あわせて、31 キャラの安全飛びの値、派生技のプリセットの表記を足しました。…（原稿の最終行）

---

## 配布物

| OS | アーカイブ | 位置づけ |
```

原稿が `##` の見出しを使い、従来の本文も `##` で始まるため、見出しの段がそろう。`---` で区切りが見える。

### 5.5 常設の検査（段 (iii)）

1 本目に `check-artifact-integrity.sh`。表の全数に加え、リリースの経路を触ったため `check-dist-readme.sh` ・`check-manual-images.sh` も回した（`check-release-archive.sh` ・`check-release-extraneous.sh` は `make release-archives` の成果物が要るため回していない。本サブはアーカイブの組み立てに触れていない）。

```bash
for c in check-artifact-integrity check-browser-storage-keys check-completion-report-md-emphasis check-derived-docs check-doc-inventory check-doc-refs check-enum-sync check-followup-backlog check-import-order check-instruction-format check-md-emphasis check-migration-license check-progress-log-index check-public-snapshot check-stop-discipline check-third-party-attribution check-dist-readme check-manual-images; do bash scripts/$c.sh > $S/$c.txt 2>&1; echo "$c EXIT=$?"; done
```

**Phase D の後（完了報告・レビュー報告・索引行を書いた後）に回し直した値で差し替える**＝§8。

- `check-artifact-integrity.sh` の走査に本スクリプトが入っていることを確認: `OK  generate-release-notes.sh の自己検査が通る` ／ `検査 24 件 / ALLOW 除外 1 件`。
- `check-enum-sync.sh` は warning 型で「ベースラインから 1 件増加」を出すが EXIT=0。本サブは `internal/` ・`web/` に触れていない（§5.1）ため、本サブの変更に由来しない。
- `shellcheck` はこの環境に無い（`which shellcheck` が失敗）。回していない。

## 6. レビュー結果とトリアージ

- **レビュー報告**: `docs/progress/m43-06-review.md`（fresh subagent。重大 0）。
- **指摘**: 高 1 ・中 2 ・低 5＝8 件。**採用 7 ・不採用 1（低-5＝BOM。任意の指摘）**。**「高」指摘の不採用は 0 件。**
- **採否と理由**: レビュー報告の末尾「取り込み結果（自動トリアージ）」節。
- **取り込みの要点**: 高-1＝`check-doc-inventory.sh` のコメントと `rules-machine-checks.md` の走査対象の記述を 7 ディレクトリへ ／ **中-1＝`/` 入りブランチからの dry-run で段 6 が赤になる退行を直した**（パスとして使えない名前は探さずに 0）／ 中-2＝次のリリースは §2.C が要ると runbook へ ／ 低-1〜4＝`--help` の範囲・CLI の対照 3 本・手動の連結の末尾改行・rc の警告文。
- **再レビューの往復**: 0 回（初回のみ）。

## 7. 設計判断

1. **探索の規則をスクリプトに置いた**（`--resolve-changes`）。`release.yml` の中に書く案もあった。スクリプトに置けば自己検査の対照で「古い原稿を拾わない」を常時確かめられ、`check-artifact-integrity.sh` が毎回回すので、こちらを選んだ。
2. **rc は本番の版の原稿へ落とす。** rc の実走（runbook §2.C）で本番の本文を事前に見られる。rc 専用の原稿を置けば上書きできる。
3. **原稿が無いときは止めずに警告**（タグのときだけ）。変更点の無いリリースもありうるため止めない。置き忘れは要約の警告と runbook の「置き忘れたとき」で拾う。**渡された原稿が空・読めないときは止める**（指示書 §4.1 の推し）。
4. **`check-doc-inventory.sh` に型を足した。** 置き場はタグの名前以外を CI が拾わないため、`next.md` のような置き方をした場合に誰も気づかない。型の検査で知らせる。
5. **0.2.0 の原稿は移さなかった**（開発者の回答「打ち済み」）。そのため `docs/release-notes/` は現時点で空であり、git 上は存在しない。最初の原稿を置いたときに現れる。

## 8. 段 (iii) の検査（Phase D の後）

完了報告・レビュー報告・`progress-log.md` の索引行を書いた後（Phase C の取り込み後）に、§5.5 と同じ 18 本を回し直した:

```text
check-artifact-integrity EXIT=0
check-browser-storage-keys EXIT=0
check-completion-report-md-emphasis EXIT=0
check-derived-docs EXIT=0
check-doc-inventory EXIT=0
check-doc-refs EXIT=0
check-enum-sync EXIT=0
check-followup-backlog EXIT=0
check-import-order EXIT=0
check-instruction-format EXIT=0
check-md-emphasis EXIT=0
check-migration-license EXIT=0
check-progress-log-index EXIT=0
check-public-snapshot EXIT=0
check-stop-discipline EXIT=0
check-third-party-attribution EXIT=0
check-dist-readme EXIT=0
check-manual-images EXIT=0
```

- `check-progress-log-index.sh` の末尾＝`結果: 違反なし`（索引行を足す前は、完了報告だけがある状態で EXIT=1 だった＝レビュアーの実測）。
- `check-md-emphasis.sh docs/progress/M43-06-completion-report.md docs/progress/m43-06-review.md`＝`検出: 0 行`。
- `check-enum-sync.sh` の「ベースラインから 1 件増加」は §5.5 と同じ（warning 型・本サブ由来ではない）。

取り込み後の変更統計:

```text
$ git diff --stat 03b13cb -- . ':!docs/progress'
 .github/workflows/release.yml          |  23 +++-
 docs/process/public-release-runbook.md |  30 ++++-
 docs/process/rules-machine-checks.md   |   4 +-
 scripts/check-doc-inventory.sh         |  24 +++-
 scripts/generate-release-notes.sh      | 231 ++++++++++++++++++++++++++++++++-
 5 files changed, 300 insertions(+), 12 deletions(-)

$ git diff --stat 03b13cb -- docs/progress
 docs/progress/M43-06-completion-report.md | 294 ++++++++++++++++++++++++++++++
 docs/progress/m43-06-review.md            |  90 +++++++++
 docs/progress/progress-log.md             |   6 +
 3 files changed, 390 insertions(+)
```

新規の 2 ファイル（完了報告・レビュー報告）は deletions 0、`progress-log.md` は追記のみ（`E-225`）。（`docs/progress` 側の数字は本節を書く直前の値。）

## ■ 併せて更新が要るもの

- **CHANGE 番号**＝自採番なし（`CHANGE-258` は設計卓が採番済み）。registry の更新は不要。
- **マイグレ連番**＝消費なし。
- **版を上げた文書**＝`public-release-runbook.md` 1.7.0 → 1.8.0。`grep` で版を写している箇所を拾った＝`docs/handover/docs-map.md`（生成物。再生成は設計卓＝`D-979`）と、ボード・followup の歴史行（設計卓のファイル）だけであり、本サブで直すものは無い。
- **`DES-002` §11**＝設計卓が `CHANGE-258` の受理の手番で反映する（as-built は本書 §3 と設計伝達レポート §1）。
- **`docs-map.md`**＝本サブでは再生成しない（`D-979`）。**★`scripts/generate-docs-map.sh` は `docs/release-notes/` を列挙しない**（`docs/legal` のように節を持たない）。最初の原稿が置かれた後に節を足すかは設計卓の判断。
- **`progress-log.md` の索引行**＝**追記済み**（Phase D。`check-progress-log-index.sh` EXIT=0＝§8）。
- **設計伝達レポート**＝`docs/handover/design-reports/20260930-m43-06-design-exceptions.md`（Phase D の後に作成）。
- **次のリリース**＝`release.yml` を変えたため runbook §2.C（rc の実走）が要る（runbook 1.8.0 §3 に記載）。
