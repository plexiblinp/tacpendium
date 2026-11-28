# M52-01 完了報告：コード内の設計書の識別子の参照を検査する（分割の安全網）

| 項目 | 内容 |
|------|------|
| 指示書 | `docs/instructions/M52-01-code-doc-id-ref-check.md` v1.0.0 |
| 実行 | `/ipf M52-01`（`implement_plan_full`）。ブランチ `claude/eloquent-clarke-6g267h` |
| 着手基点 | `5bbf04b`（Merge pull request #349） |
| 作業日 | 2026-10-12 |
| 作業の種類 | `scripts/` と `docs/` だけ → 段 (iii)（`rules-work-map.md` §1.1） |

---

## 1. 要約

- 新しい検査 `scripts/check-code-doc-refs.sh` を足した。`internal/` ・`cmd/` ・`web/src/` ・`web/e2e/` の `*.go` / `*.ts` / `*.tsx` から設計書 ・設計書の節 ・CHANGE ・VAL ・サブ（`M…-NN` と `M…-RESEARCH/DESIGN-NN`）の識別子を集め、指す先が今の `docs/` に在るかを判定する。`D-` ・`E-` ・`SM-` は数だけ出す。
- ベースライン固定型。今の「指す先が無い参照」は CHANGE の 2 件（`CHANGE-008`＝欠番）だけで、ほかの種類は 0 件に固定した。意図して指す先が無い識別子 6 種（18 件）は ALLOW 表で除き、件数を出力に出す。
- 破壊確認＝コメントに `CHANGE-999` を足すと赤、設計書の見出しを 1 つ変えると赤、戻すと緑。全体の走査は 0.6 秒。
- 赤になるのは「指す先が無い識別子が増えた」ときだけである。参照を落としたこと（コメントごと運ばなかった）と、実在する別の識別子への取り違えは拾えない（レビュー H-1。スクリプトの限界と規則の文書に明記した。移す前後の参照を比べる仕組みは後続の候補）。
- `rules-machine-checks.md` に検査の行と読み方を足し、`check-doc-refs.sh` の行と冒頭に「コードは見ない」を書いた。
- アプリのコード（コメントを含む）は 1 行も変えていない（§6）。

## 2. Plan の承認（指示書 §9.4 の 3 点・2026-10-12）

Plan で実査の結果（§3）を示し、開発者が AskUserQuestion で選んだ。逐語:

| 問い | 開発者の回答 |
|---|---|
| §9.4-1 置き場 | (a) 新スクリプト (Recommended) |
| §9.4-2 今ある「指す先が無い参照」の扱い | (a) ベースライン型 (Recommended) |
| §9.4-3 今ある欠落（`CHANGE-008` ×2）をいつ直すか | (a) 分割の波で触るとき (Recommended) |

### 2.1 今の「指す先が無い参照」の一覧（指示書 §7.5。全件。`b9c4a05`）

| 種類 | ファイル:行 | 識別子 |
|---|---|---|
| CHANGE | `internal/api/combo/dto.go:149` | `CHANGE-008` |
| CHANGE | `web/src/features/combo/types.ts:338` | `CHANGE-008` |

種類ごとの件数は §4.1。全件を出すコマンド: `bash scripts/check-code-doc-refs.sh --list`

## 3. 着手前の確認（指示書 §3.3。基点 `5bbf04b`）

### 3.1 `check-doc-refs.sh` が見ているもの（§3.3-1）

- 対象＝`CLAUDE.md` ／ `AGENTS.md` ／ ルートの `*.md` ／ `docs/process/rules-*.md` ／ `web/CLAUDE.md` ／ `.claude/rules/*.md` ／ `.claude/commands/*.md`。
- 判定＝拡張子付きのファイルパスの実在だけ。ALLOW 表 10 件。終了コード 0 / 1 / 2。武装中は判定できないトップ階層を SKIP。
- コードは見ていない。

### 3.2 種類ごとの件数と判定の方法（§3.3-2・§3.3-3）

件数は検査そのものの出力（§4.1）と同じ値である。

| 種類 | 正規表現（`LC_ALL=C`・ERE） | 指す先の判定 |
|---|---|---|
| DOC | `\b(REQ\|DES\|SUPP)-[0-9]+\b` | 固定の対応表で `docs/design/` の対応するファイルが在る |
| SEC | `(REQ-001\|DES-[0-9]+\|SUPP-001) ?§[0-9]+(\.[0-9]+)*[a-z]?` | その設計書に見出し `^#{1,6} +(§ ?)?X.Y` が在る（末尾の `.` を許す） |
| CHANGE | `\bCHANGE-[0-9]+\b` | `docs/change-notes/**/` に `CHANGE-NNN-*` か `change-report-NNN*` が在る（番号は 0 埋めを外して比べる） |
| VAL | `\bVAL-[A-Z]+[0-9]+[a-z]?\b` | `DES-006`（`06-validation.md`）の本文に在る |
| SUB | `\bM[0-9]+-[0-9]+[a-z]?\b` | `docs/instructions/**/`（`phase*/` を含む。`reviews/` ・`templates/` は除く＝レビュー L-3）に同じ ID で始まる指示書が在る（大小無視） |
| SUBDOC | `\bM[0-9]+-(RESEARCH\|DESIGN)-[0-9]+\b` | `docs/instructions` ・`docs/progress` ・`docs/handover` の配下に `<ID>-*.md` か `<ID>.md` が在る（大小無視）。Plan の実査では漏れていた形で、レビュー M-1 で足した（63 件・全て指す先あり） |
| 数だけ | `D-` ・`E-` ・`SM-` ・番号の無い `VAL-ENUM` 等 | 判定しない（1 つの置き場に揃っていない。`SM-` は通知書に散っている。番号の無い VAL は実行時のコード値） |

判定しない書き方（対象外と明記した）: 節の範囲 ・列挙の 2 つ目以降（`§3.1〜§3.4` の後者 ・`§5.6/§5.7` の後者）と、ID から離れた `§`（「DES-003 の §3.4」）。

### 3.3 着手時の「指す先が無い参照」の見込みと誤検出の型（§3.3-4）

| 種類 | 判定 NG | 内訳 |
|---|---:|---|
| DOC | 0 | — |
| SEC | 0 | 811 件 ・140 種がすべて見出しに当たった |
| CHANGE | 2 | `CHANGE-008`（欠番。`change-number-registry.md` §2 が「誤用で生成された」と記録）を引く 2 件。真の欠落 |
| VAL | 14 | 全て意図的＝(i) 廃止 ・欠番の注記 `VAL-C06` ×3 ・`VAL-C07` ×2（CHANGE-019 で廃止）(ii) テストの架空の値 `VAL-R99` ×7 ・`VAL-X99` ×2 |
| SUB | 4 | 全て意図的＝(iii) 枝番へ分かれた親 `M27-02` ×3（「M27-overview §3 M27-02」と overview の項目名として引く）(iv) 「存在しない」と明記した注記 `M31-02b` ×1 |

(i)〜(iv) は識別子の単位で ALLOW 表へ入れた（§4.3）。

### 3.4 時間（§3.3-5）

全体で 0.6 秒（`time` の real。§4.1）。

## 4. 実装

### 4.1 今の時点の出力（`bash scripts/check-code-doc-refs.sh`・`b9c4a05`＝取り込みの後・逐語）

```
# コード内の設計書の識別子の参照の検査

対象 commit: `b9c4a05`
走査範囲: internal cmd web/src web/e2e の *.go / *.ts / *.tsx(テストを含む)

| 種類 | 参照(本番 / テスト) | 指す先あり | ALLOW 除外 | 指す先が無い | ベースライン |
|---|---:|---:|---:|---:|---:|
| DOC | 960 (665 / 295) | 960 | 0 | 0 | 0 |
| SEC | 811 (544 / 267) | 811 | 0 | 0 | 0 |
| CHANGE | 619 (390 / 229) | 617 | 0 | 2 | 2 |
| VAL | 1305 (627 / 678) | 1291 | 14 | 0 | 0 |
| SUB | 6655 (3602 / 3053) | 6651 | 4 | 0 | 0 |
| SUBDOC | 63 (37 / 26) | 63 | 0 | 0 | 0 |

数だけ数える種類(判定しない):
  D-         818 (本番 426 / テスト 392)
  E-         164 (本番 70 / テスト 94)
  SM-        251 (本番 118 / テスト 133)
  VAL(番号無し)    48 (本番 24 / テスト 24)

指す先が無い参照(全件):
NG  CHANGE internal/api/combo/dto.go:149  CHANGE-008
NG  CHANGE web/src/features/combo/types.ts:338  CHANGE-008

結果: OK  どの種類もベースラインから増えていない(ALLOW 表 6 件。--list-allow で一覧)
```

### 4.2 今の「指す先が無い参照」の一覧

§2.1 に置いた（指示書 §7.5 が §2 を指定しているため。レビュー L-4）。

### 4.3 ALLOW 表（`--list-allow`・逐語）

```
# 意図して指す先が無い識別子(ALLOW 表)

M27-02 :: M27-overview §3 の項目名として引いている。サブは M27-02a / M27-02b に枝分かれしており、親 ID の指示書は無い
M31-02b :: 「M31-02b というサブは存在しない」と明記した注記(web/e2e/m31-02-tag-field-drag.spec.ts)
VAL-C06 :: CHANGE-019 で廃止 ・欠番(DES-006 から行ごと消えた)。廃止の経緯を書いた注記
VAL-C07 :: 同上(VAL-C06 と対で廃止)
VAL-R99 :: テストが「未知の検証コード」として使う架空の値
VAL-X99 :: 同上(未知のコードの表示のテスト)
```

識別子の単位にした理由: ファイル単位にすると、分割の波でその行を別ファイルへ移しただけで赤になる。代わりに「ALLOW 表の識別子を別の場所で誤って引いても検出しない」をスクリプトの限界に書いた。

### 4.4 変更したファイル

| ファイル | 変更 |
|---|---|
| `scripts/check-code-doc-refs.sh` | 新規。`--list` ・`--list-allow` ・`--self-test`。武装中 ・走査ディレクトリが無いとき ・`grep` が失敗したとき ・判定した参照が 0 件のときは exit 2（未実行） |
| `docs/process/rules-machine-checks.md` | 1.2.0 → 1.3.0。検査の表に 1 行（何を見る ・ベースライン固定型 ・回す契機）／ `check-doc-refs.sh` の行に「コードは見ない」／ 読み方の注記 3 行 |
| `scripts/check-doc-refs.sh` | 冒頭のコメントに「コードのコメントは見ない（`check-code-doc-refs.sh` が見る）」を 2 行。処理は変えていない |

変更統計（`git diff --stat 5bbf04b`・コード面の確定時点。報告書 ・記録を足す前）:

```
 docs/process/rules-machine-checks.md |   9 +-
 scripts/check-code-doc-refs.sh       | 360 +++++++++++++++++++++++++++++++++++
 scripts/check-doc-refs.sh            |   2 +
 3 files changed, 369 insertions(+), 2 deletions(-)
```

取り込みの後（`git diff --stat 5bbf04b`・`b9c4a05`・逐語。報告書 2 本を含む）:

```
 docs/process/rules-machine-checks.md      |   9 +-
 docs/progress/M52-01-completion-report.md | 262 +++++++++++++++++++
 docs/progress/m52-01-review.md            |  84 +++++++
 scripts/check-code-doc-refs.sh            | 404 ++++++++++++++++++++++++++++++
 scripts/check-doc-refs.sh                 |   2 +
 5 files changed, 759 insertions(+), 2 deletions(-)
```

新規の `check-code-doc-refs.sh` ・報告書 2 本は `+` だけ（作る前に `ls` で同名が無いことを確かめた＝`E-225`）。2 deletions は `rules-machine-checks.md` の既存の 2 行（版の行 ・`check-doc-refs.sh` の行）の書き換え。

## 5. 破壊確認（指示書 §4.3・§5）

一時的な変更で行い、`sed` で戻した。出力は `grep` で該当行だけ抜いたもの（全量はファイルへ落としてから抜いた）。

```
== (a) inject CHANGE-999            # internal/model/doc.go の末尾へ `// CHANGE-999 破壊確認(M52-01・一時)` を 1 行
EXIT=1
| CHANGE | 620 (391 / 229) | 617 | 0 | 3 | 2 |
NG  CHANGE internal/model/doc.go:20  CHANGE-999
結果: NG  ベースラインから増えた種類がある
restore EXIT=0
結果: OK  どの種類もベースラインから増えていない(ALLOW 表 6 件。--list-allow で一覧)
== (b) rename heading 3.4           # docs/design/03-data-model.md:461 `### 3.4 combos` → `### 3.4x combos`
EXIT=1
| SEC | 811 (544 / 267) | 793 | 0 | 18 | 0 |
結果: NG  ベースラインから増えた種類がある
18
restore EXIT=0
結果: OK  どの種類もベースラインから増えていない(ALLOW 表 6 件。--list-allow で一覧)
```

戻した後の `git status --short`（逐語。新規のスクリプトはこの時点で未コミットだった）:

```
?? scripts/check-code-doc-refs.sh
```

(b) の 18 件は、`DES-003 §3.4` を引く参照の件数（Plan の実査値 18 と一致）。

取り込みの後にもう一度（`b9c4a05` の前の作業ツリー・SUBDOC を足した後）:

```
== (c) internal/model/doc.go の末尾へ `// M19-DESIGN-99 CHANGE-999 破壊確認(M52-01・一時)` を 1 行
EXIT=1
| CHANGE | 620 (391 / 229) | 617 | 0 | 3 | 2 |
| SUBDOC | 64 (38 / 26) | 63 | 0 | 1 | 0 |
NG  CHANGE internal/model/doc.go:20  CHANGE-999
NG  CHANGE internal/api/combo/dto.go:149  CHANGE-008
NG  CHANGE web/src/features/combo/types.ts:338  CHANGE-008
NG  SUBDOC internal/model/doc.go:20  M19-DESIGN-99
結果: NG  ベースラインから増えた種類がある
restore EXIT=0
結果: OK  どの種類もベースラインから増えていない(ALLOW 表 6 件。--list-allow で一覧)
```

戻した後の `git status --short`（逐語。取り込みの修正は未コミット、レビュー報告書は未追跡だった）:

```
 M scripts/check-code-doc-refs.sh
?? docs/progress/m52-01-review.md
```

### 5.1 自己検査（`--self-test`・`b9c4a05`・逐語）

```
## 自己検査(陽性対照 ・陰性対照)

OK  陰性対照(neg_doc.go) → 緑
OK  陰性対照(neg_change.go) → 緑
OK  陰性対照(neg_val.go) → 緑
OK  陰性対照(neg_sub.go) → 緑
OK  陰性対照(neg_subdoc.go) → 緑
OK  陰性対照(neg_range.go) → 緑
OK  陰性対照(neg_count.go) → 緑
OK  陰性対照(neg_allow.test.ts) → 緑
OK  陽性対照(pos_doc.go・DOC) → 赤
OK  陽性対照(pos_sec.go・SEC) → 赤
OK  陽性対照(pos_sec_heading.tsx・SEC) → 赤
OK  陽性対照(pos_change.go・CHANGE) → 赤
OK  陽性対照(pos_val.spec.ts・VAL) → 赤
OK  陽性対照(pos_sub.ts・SUB) → 赤
OK  陽性対照(pos_sub_review_only.ts・SUB) → 赤
OK  陽性対照(pos_subdoc.go・SUBDOC) → 赤
OK  ALLOW 表の識別子を除外し、除外として数える(テスト側)
OK  数だけの種類(D- ・E- ・SM- ・番号の無い VAL)を判定せずに数える
OK  web/e2e/ をテスト側に数える
OK  陽性対照(判定した参照が 0 件) → 未実行(exit 2 の扱い)
OK  陰性対照(判定した参照が在る) → 番兵は発動しない
OK  ベースライン超過 → 赤
OK  ベースラインと同数 → 緑

自己検査: 合格(陽性は赤・陰性は緑)
EXIT=0
```

`check-artifact-integrity.sh` が新しい検査の自己検査を拾って走らせていること（同検査の出力 15 行目・逐語）: `OK  check-code-doc-refs.sh の自己検査が通る`

## 6. アプリのコードを変えていないこと（指示書 §7.1-2）と E2E を回さない根拠

```
$ git diff --stat 5bbf04b -- web/ internal/ cmd/ | wc -l
0
```

`git diff --stat 5bbf04b -- web/ internal/api/ internal/service/ internal/repository/ internal/model/ internal/infra/` も同じく空（上のコマンドの部分集合）。

## 7. 段 (iii) の常設の検査（Phase C の後の最終値で差し替える）

Phase A の時点（`8390ba1`。完了報告を書く前）: 19 本を回し全て EXIT=0。ただしコマンドごとの `EXIT=` を貼っておらず、完了報告を書いた後は `check-progress-log-index.sh` が EXIT=1 になる（レビュー M-3）。⇒ 最終値は索引行の追記と報告の確定の後に回し直し、§11.3 にコマンドごとに貼る。

## 8. 否定形確認（指示書 §4.5）

撤回する前提＝「`check-doc-refs.sh` が参照を守っている」。`grep -rn "check-doc-refs" docs/handover/playbook-*.md docs/handover/design-instruction-playbook.md docs/process/rules-*.md AGENTS.md` で走査した。

| 箇所 | 判定 | 処置 |
|---|---|---|
| `docs/process/rules-machine-checks.md` の検査の表 | 「ルール面ファイルの dead file reference」とだけ書き、コードを見ないことが読めなかった | 直した（「コードのコメントは見ない」と次の行への導線） |
| `scripts/check-doc-refs.sh` の冒頭 | 対象範囲は正確だが、コードの参照をどこが見るかが無かった | 直した（2 行） |
| `docs/handover/playbook-writing-instructions.md:945` | 「機械検査は無い。`check-doc-refs.sh` は `docs/` を見るだけで、実装コード内のコメントは対象外」 | 直さない。`docs/handover/` は指示書 §2.2 で変更しない面。本サブの後は「指す先の実在」は機械で見えるが、同節が求める「旧サブ名の言及が失効していないか」（サブは実在するが記述が古い）は依然として機械検査が無い。⇒ 書き換えの候補として設計伝達レポートへ送る |
| 同 `:1402` ・`:1413`（§4.55） | `check-doc-refs.sh` は「ファイルの実在だけ」と正確に書いている。コードの話ではない | 変えない |
| `docs/handover/playbook-acceptance-and-ledgers.md:67` | 標準セットの列挙。前提の誤りは無い | 変えない（新しい検査を標準セットへ入れるかは設計卓の判断＝設計伝達レポートへ） |
| `AGENTS.md` | `check-doc-refs.sh` への言及なし（§8 は `rules-machine-checks.md` へのポインタ） | 変えない |

## 9. ■ 併せて更新が要るもの

- CHANGE 番号の消費: なし。
- マイグレ連番の消費: なし。
- 版を上げた文書: `docs/process/rules-machine-checks.md` 1.2.0 → 1.3.0。版を写している箇所を `grep -rn "rules-machine-checks.md.*1\.2\.0\|RULES-MACHINE-CHECKS.*1\.2" docs AGENTS.md` で探し、3 件。うち 2 件は本報告そのもの、1 件は束 3 の完了報告（歴史記録。1.2.0 へ上げた当時の記述）。現行の版を写している生きた箇所は 0 件。
- `docs-map.md`: 再生成しない（`D-979`。設計卓が行う）。
- `progress-log.md` の索引行・設計伝達レポート: 実施の状態は §11.4。

## 10. 判断したこと ・推測で進めた点

- 推測: スクリプト名 `check-code-doc-refs.sh` ・定数名 `BASELINE`（連想配列）・`ALLOW` ・種類の名前 `DOC` / `SEC` / `CHANGE` / `VAL` / `SUB`（指示書 §9.2）。
- ベースラインを種類ごとにした（案＝合計 1 つ）。理由: CHANGE 以外は 0 件のため、種類ごとにすると他の種類の 1 件の増加が CHANGE の是正と相殺されない。
- 道具は `grep -rnoE`（案＝`git grep`）。理由: 自己検査の一時ディレクトリは git の管理外であり、同じ関数で本番と自己検査を回すため。新規依存なし（bash ・grep ・awk ・sed ・find）。
- ロケールは `LC_ALL=C`。理由: `§` を含む正規表現と `\b` の挙動を環境に依らず決めるため（`§?` は C ロケールでは 2 バイト目だけに掛かるので、見出しの側は `(§ ?)?` と群にした）。
- CHANGE の判定に `change-report-NNN*` を含めた。理由: `CHANGE-006` ・`CHANGE-007` は通知書が `change-report-006-…` の名前で置かれている（`change-number-registry.md` に記録あり）。

## 11. Phase B〜D（レビュー ・取り込み ・記録）

### 11.1 Phase B（レビュー）

fresh の `general-purpose` サブエージェント（fork ではない）で実施。報告書＝`docs/progress/m52-01-review.md`。指摘は 8 件＝高 1（H-1）・中 3（M-1〜M-3）・低 4（L-1〜L-4）。チェックリストの最重要ゲート 3 点（アプリのコード差分 0 ・破壊確認 ・一覧と件数）は満たしていると判定された。

### 11.2 Phase C（取り込み ・自動トリアージ）

8 件すべて採用（「高」の不採用 0 件）。取り込みのコミット＝`b9c4a05`。採否と理由はレビュー報告書末尾の「取り込み結果（自動トリアージ）」節が正本。要点:

- H-1: 検査が拾うのは「指す先が無い識別子の増加」だけで、参照の消失と実在する別 ID への取り違えは拾えない。目的 ・限界 ・読み方の記述を実際の挙動へ合わせた。移す前後の参照を比べる仕組みは後続の候補として設計伝達レポート §4 へ送る。
- M-1: `M…-RESEARCH/DESIGN-NN` を `SUBDOC` として判定に入れた（63 件・NG 0）。
- M-2: `grep` の失敗と判定 0 件を exit 2 にした（番兵）。
- M-3: §11.3 にコマンドごとの `EXIT=` を貼る。
- L-1〜L-4: 読み方 (3) ・`REQ-001` / `SUPP-001` の明記 ・`reviews/` / `templates/` を指す先から除外 ・一覧を §2.1 へ。

再レビューは行っていない（往復 1 回。上限 2 回の内）。取り込みはソースに触れていない（`scripts/` と `docs/` だけ）ため、段は (iii) のまま。

### 11.3 段 (iii) の最終値

取り込み ・索引行の追記 ・設計伝達レポートの作成の後（作業ツリー＝`b9c4a05` ＋ 未コミットの報告 3 本 ・progress-log）。各コマンドを `bash scripts/<名前>.sh > <file> 2>&1; echo EXIT=$?` の形で回し、全量はファイルへ落とした。右の列は各出力の最後の結果行（60 文字まで）。リリース系の 5 本は除く。Go ・Vitest ・E2E は段 (iii) のため回していない（根拠は §6）。

```
bash scripts/check-artifact-integrity.sh  EXIT=0  | 結果: 違反なし
bash scripts/check-stop-discipline.sh  EXIT=0  | 結果: 違反なし
bash scripts/check-progress-log-index.sh  EXIT=0  | 結果: 違反なし
bash scripts/check-completion-report-md-emphasis.sh  EXIT=0  | 結果: 違反なし
bash scripts/check-instruction-format.sh  EXIT=0  | 結果: 違反なし
bash scripts/check-playbook-index.sh  EXIT=0  | 結果: 違反なし
bash scripts/check-doc-refs.sh  EXIT=0  | 結果: dead reference なし(例示 10 件は ALLOW 表で除外。--list-allow で一覧)
bash scripts/check-code-doc-refs.sh  EXIT=0  | 結果: OK  どの種類もベースラインから増えていない(ALLOW 表 6 件。--list-allow で一覧)
bash scripts/check-browser-storage-keys.sh  EXIT=0  | 結果: 違反なし
bash scripts/check-third-party-attribution.sh  EXIT=0  | 結果: 違反なし
bash scripts/check-enum-sync.sh  EXIT=0  | 結果: ベースラインどおり(増加なし)
bash scripts/check-import-order.sh  EXIT=0  | 結果: 違反なし
bash scripts/check-md-emphasis.sh  EXIT=0  | 結果: 違反なし
bash scripts/check-derived-docs.sh  EXIT=0  | (結果行なし・情報提供型)
bash scripts/check-doc-inventory.sh  EXIT=0  | (情報提供型。本手番の新規ファイルの検出なし)
bash scripts/check-migration-license.sh  EXIT=0  | 結果: 違反なし
bash scripts/check-go-test-count1.sh  EXIT=0  | 結果: 違反なし
bash scripts/check-public-snapshot.sh  EXIT=0  | 結果: 違反なし
bash scripts/check-followup-backlog.sh  EXIT=0  | (情報提供型)
md-emphasis(files) EXIT=0
```

失敗件数: 0（20 本すべて EXIT=0）。最後の行は、この手番で作った 3 本（本報告 ・レビュー報告 ・設計伝達レポート）をファイル引数モードで渡したもの（検出 0 行）。

完了報告を入力に取る 3 本を、本節を書き終えた後にもう一度回した（逐語）:

```
bash scripts/check-progress-log-index.sh  EXIT=0
bash scripts/check-completion-report-md-emphasis.sh  EXIT=0
bash scripts/check-doc-inventory.sh  EXIT=0
```

### 11.4 Phase D

- `docs/progress/progress-log.md` の末尾へ索引行を追記した（`### M52-01: …（2026-10-12）`）。
- 設計伝達レポート `docs/handover/design-reports/20261012-m52-01-design-exceptions.md` を作った（§1 に種類ごとの件数 ・上位 ・送り先の案、§4 に followup の原稿 2 件と playbook の書き換えの候補）。
- 停止規律の §J 原稿: なし（往復上限 ・タイムボックス ・終了指示のいずれにも達していない。未解消の指摘も無い）。
