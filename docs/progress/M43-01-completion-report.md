# M43-01 完了報告 — 利用者向け README への書き直しと開発者向け文書の分離

| 項目 | 内容 |
|---|---|
| 指示書 | `docs/instructions/M43-01-readme-for-users.md` v1.1.0 |
| 実施日 | 2026-09-25 |
| ブランチ | `claude/ipf-m43-01-2bow1e` |
| 着手基点 | `77e2131` |
| 実行形態 | `/ipf M43-01`（`implement_plan_full`） |
| 作業の種類・触る面 | Phase A は **`docs`・`scripts`・ルートの文書だけ**（`rules-work-map.md` §1.1 の「`docs/`・`scripts/`・`.claude/` だけ」の行）⇒ 段 (iii)。**Phase C で `.github/workflows/` のコメント 3 行を直したため**（レビュー 高-1）、指示書 §7.2 に従って**段 (ii) の Go 全数・Vitest 全数も回した**（§5.3） |

## 1. 変更したファイル

| 区分 | ファイル | 内容 |
|---|---|---|
| 修正 | `README.md` | 利用者向けに組み替えた（§4.2 の 1〜8 の順） |
| 新規 | `DEVELOPMENT.md` | 旧 `README.md` の開発者向けの節を逐語で移設。役割分担の表を更新 |
| 新規 | `README.en.md` | 短い形の英語版（全文は §7.1） |
| 修正 | `CONTRIBUTING.md` | C-1〜C-4 を直し、端的に書き直した（99 行 → 53 行） |
| 新規 | `CONTRIBUTING.en.md` | 英語版（全文は §7.2） |
| 修正 | `scripts/public-snapshot-manifest.txt` | 新しい 3 ファイルの `ALLOW` 行を追加。`README.md` 行の説明「開発者向け README」を直した |
| 修正 | `scripts/sync-public-snapshot.ps1` | `-RequiredFile` の既定値に 3 ファイルを追加（計画時の未決事項 1。開発者が推奨案で承認）。**実行はしていない**（§5.4） |
| 修正（Phase C） | `.github/workflows/pr-checks.yml` ／ `.github/workflows/nightly-crossbuild.yml` | 旧 `README.md` の節を名指ししていたコメント 3 行の参照先を `DEVELOPMENT.md` へ直した（レビュー 高-1。§2.2 の表の 8〜10） |

### 1.1 `git diff --stat 77e2131`（Phase A 完了時点。Phase C 後の値は §9.3）

```
 CONTRIBUTING.en.md                   |  53 ++++++++
 CONTRIBUTING.md                      | 112 +++++----------
 DEVELOPMENT.md                       | 231 +++++++++++++++++++++++++++++++
 README.en.md                         |  66 +++++++++
 README.md                            | 255 +++++------------------------------
 scripts/public-snapshot-manifest.txt |   5 +-
 scripts/sync-public-snapshot.ps1     |   5 +-
 7 files changed, 428 insertions(+), 299 deletions(-)
```

- 新規のつもりの 3 ファイル（`CONTRIBUTING.en.md` ／ `DEVELOPMENT.md` ／ `README.en.md`）は `+` だけ。作る前に `ls` で存在しないことを確かめた（`E-225`）。
- `README.md` と `CONTRIBUTING.md` の deletions は組み替えと書き直しによるもの。消えた行の行き先は §3.1 と §4 に示す。
- `sync-public-snapshot.ps1` は `eol=crlf` の属性を持つ。作業コピーの改行は CRLF に戻してあり、差分は 4 行の追加と 1 行の変更だけ。

## 2. 着手前の確認（指示書 §3.3）

### 2.1 旧 `README.md` の節の割り振り（§3.3-1）

| 旧の見出し（旧行） | 行き先 |
|---|---|
| 題名・アプリの説明の 1 文（L1–3） | `README.md` §1 |
| 技術スタックの文（L5） | `DEVELOPMENT.md` 冒頭 |
| 開発者向けの注記・導線の引用（L7–11） | 導線は `README.md`「ダウンロードと使い方」へ書き直し。「開発者向けです」は `DEVELOPMENT.md` 冒頭の 1 行へ置き換え（§3.1） |
| クラシック操作の引用（L13–15・`B6`） | `README.md`（逐語） |
| 必要環境 ／ クイックスタート（開発）／ 主なコマンド ／ ビルド方法 ／ 設定 ／ CI（L17–199） | `DEVELOPMENT.md`（逐語） |
| ドキュメント ／ 役割分担の表（L201–227） | `DEVELOPMENT.md`（表は §4.3 に従って更新） |
| ライセンス（L229–249） | `README.md`（逐語） |
| ライセンスの検査コマンド（L251–257） | `DEVELOPMENT.md`「ライセンスの検査」 |

### 2.2 旧 `README.md` を名指しする参照（§3.3-2）

走査コマンド（出力はファイルへ全量を落として `wc -l` で数えた）:

```bash
grep -rn "README\.md" scripts .github .claude AGENTS.md CLAUDE.md docs/process docs/usermanual docs/design docs/handover SECURITY.md SUPPORT.md DATA-LICENSE.md NOTICE REUSE.toml Makefile .codex .agents \
  | grep -v "docs/handover/phase" | grep -v "/archive/" | grep -vE "[a-zA-Z_/-]+/README\.md"   # ⇒ 92 行（manifest を直す前に数えた。基点 77e2131 と同じ内容。HEAD では足した ALLOW 行を拾って 94 行）
```

**★この走査は拡張子の無い「README「…」」の形を拾わなかった。** レビュー 高-1 が `.github/workflows/` の 3 行を見つけたため、Phase C で次の走査を足して回し直した（18 行。新しく見つかった現役の参照は `pr-checks.yml` の 2 行だけで、残りは `docs/human-notes/codex/README.md` などの他の README、manifest で足した行、ボードの歴史記録）:

```bash
grep -rnE "README ?「|README の「|README(\.md)? ?§|README\.md の" scripts .github .claude AGENTS.md CLAUDE.md docs/process docs/usermanual docs/design Makefile .codex .agents SECURITY.md SUPPORT.md DATA-LICENSE.md NOTICE REUSE.toml | grep -v "README.txt"   # ⇒ 18 行
```

`nightly-crossbuild.yml:136`（「README は日数を書かず本欄を参照する」）は、どちらの走査にも当たらずにレビューが見つけた。

92 行のうち、ルートの `README.md` を**開発者向けの内容の置き場として**指している現役の行は次の 1〜7（Phase C で 8〜10 を足した）。残りは次のどれかにあたる：ファイル名の一般的な言及（`collect-doc-refs.sh`・`docs_to_html.md`・`check-public-snapshot.sh` の自己検査の例）、他ディレクトリの README、`.claude/commands` のテンプレート変数、ボード・`followup-backlog`・設計伝達レポートの歴史記録。

| # | 参照元 | 扱い |
|---|---|---|
| 1 | `scripts/public-snapshot-manifest.txt:73`（「開発者向け README」） | **直した** |
| 2 | `scripts/sync-public-snapshot.ps1:83`（`-RequiredFile`） | **3 ファイルを追加した**（`README.md` 行はそのまま） |
| 3 | `SUPPORT.md:50`（「開発者向けのビルド・CI → `README.md`」） | 当初は直さずに報告した（指示書 §1.3 のスコープ外）。**開発者の追加指示で直した**（§11） |
| 4 | `docs/usermanual/dist-readme.txt:6`・`:225`（「開発者向けの情報は `README.md`」） | 当初は直さずに報告した。**開発者の追加指示で直し、`README.txt` も作り直した**（§11） |
| 5 | `docs/usermanual/tacpendium-readme.html:1049`（「`README.md`：ビルド・CI・リポジトリ構成。開発者・貢献者向け」） | 当初は直さずに報告した。**開発者の追加指示で直した**（§11） |
| 6 | `docs/design/02-architecture.md:1729` ／ `docs/design/supp-001-detailed-design.md:915`（ディレクトリ図に `README.md` だけ） | **直していない**（指示どおり報告のみ。N-0 のとおり、足す対象ではない）⇒ §8 |
| 7 | `AGENTS.md:110`（ディレクトリ図に `README.md`） | 変更不要（ファイルの存在を示すだけで、中身の役割は述べていない） |
| 8 | `.github/workflows/pr-checks.yml:16`（「README「初回の受入確認」参照」） | **Phase C で直した**（→ `DEVELOPMENT.md「受入確認の手順」`） |
| 9 | `.github/workflows/pr-checks.yml:251`（「README「必要環境」は 20 以上」） | **Phase C で直した**（→ `DEVELOPMENT.md「必要環境」`） |
| 10 | `.github/workflows/nightly-crossbuild.yml:136`（「README は日数を書かず本欄を参照する」） | **Phase C で直した**（→ `DEVELOPMENT.md`） |

`README.txt` はルート（生成物）にも同じ文言がある。正本 `dist-readme.txt` を直してから `check-dist-readme.sh --write` で作り直す対象になる。

### 2.3 陰性対照（§3.3-3）

新しい 3 ファイルを `git add` し、manifest を**直す前に**回した結果：

```
$ bash scripts/check-public-snapshot.sh; echo "EXIT=$?"
NG  未判定: CONTRIBUTING.en.md (ALLOW にも DENY にも当たらない。…)
NG  未判定: DEVELOPMENT.md (ALLOW にも DENY にも当たらない。…)
NG  未判定: README.en.md (ALLOW にも DENY にも当たらない。…)
母数 3346 件 / 公開 3329 件 / 除外 14 件
結果: 違反 3 件
EXIT=1
```

manifest を直した後：

```
母数 3346 件 / 公開 3332 件 / 除外 14 件
結果: 違反なし
EXIT=0
```

## 3. テスト要件の結果（指示書 §5）

### 3.1 旧 `README.md` の内容が失われていない

旧 `README.md`（`git show 77e2131:README.md`）の非空行のうち、新しい `README.md` と `DEVELOPMENT.md` のどちらにも**同じ行として**無いものを機械的に数えた（Python で行の集合を比較。非空行 189 行中 **8 行**）。

| 旧行 | 内容 | 無い理由 |
|---|---|---|
| L7 | `> **本ファイルは開発者向けです**(ビルド・CI・リポジトリ構成)。` | 撤回した定義（§4.5）。`DEVELOPMENT.md` 冒頭の「このファイルは開発者・貢献者向けです(ビルド・CI・リポジトリ構成)」へ置き換えた |
| L8–9 | `README.txt` への導線（2 行） | `README.md`「ダウンロードと使い方」の 2 項目めへ、です・ます調の 1 行として書き直した（§4.2 の 5＝リンクと 1 行の説明） |
| L10–11 | 操作説明書への導線（2 行） | 同 3 項目めへ書き直した（「画面ごとに 1 章、全 21 章」は残した） |
| L207 | ドキュメントの箇条書き「脆弱性の報告 … / 貢献: `CONTRIBUTING.md`」 | `DEVELOPMENT.md` で行末に「(英語版 `CONTRIBUTING.en.md`)」を足したため、行が一致しなくなった |
| L211 | 「名前の似たファイルが 4 つあるため…」 | 表が 6 行になったため「6 つ」へ直した（`README.en.md`・`DEVELOPMENT.md` の行を追加） |
| L215 | 役割表の `README.md`(本ファイル) の行 | §4.3 に従い、読み手を「利用者」、内容を利用者向けに直した。旧の内容「ビルド・CI・リポジトリ構成」は新しい `DEVELOPMENT.md`(本ファイル) の行へ移した |

- 技術スタックの文（旧 L5）は `DEVELOPMENT.md` の 5 行目にある（一致した行に含まれる）。
- 旧 L5 の文頭「個人 OSS として開発中。」も同じ行にある。

### 3.2 原稿が逐語

```
$ sed -n '114,134p' docs/instructions/M43-01-readme-for-users.md > genko.txt
$ sed -n '/^## 主な機能$/,/^- UIの改善$/p' README.md > readme-genko.txt
$ diff genko.txt readme-genko.txt; echo "DIFF_EXIT=$?"
DIFF_EXIT=0
```

21 行すべて一致（差は 0 行）。括弧の全角・半角の混在も原稿のまま。

### 3.3 `CONTRIBUTING.md` の規則が失われていない

§4 の対応表を参照。英語版も同じ節構成で、15 行すべてに訳がある。

### 3.4 公開の許可リスト

§2.3 のとおり、陰性対照は EXIT=1（違反 3 件）、直した後は EXIT=0。

### 3.5 参照

`bash scripts/check-doc-refs.sh` → **EXIT=0**（§5 の表）。

### 3.6 描画

`markdown-it-py`（CommonMark ＋ table）で 5 本を**ファイル全体として**描画し、描画結果の `<li>` の数を、ソースの行頭 `- ` の数と比べた。

| ファイル | 行頭 `- ` | `<li>` | コード外のリテラル `**` |
|---|---|---|---|
| `README.md` | 23 | 23 | 0 |
| `README.en.md` | 23 | 23 | 0 |
| `CONTRIBUTING.md` | 25 | 25 | 0 |
| `CONTRIBUTING.en.md` | 25 | 25 | 0 |
| `DEVELOPMENT.md` | 17 | 27 | 2 |

- `DEVELOPMENT.md` の `<li>` が多いのは、CI 節の番号付きリスト（`1.`〜`5.`）が含まれるため。
- `DEVELOPMENT.md` のリテラル `**` 2 個は、CI 節「赤いときの扱い」の `**exit 0 のまま「実行せず緑」**` が閉じないもの（閉じ `**` の直前が約物「」」で直後が文字のため、CommonMark では閉じとして扱われない）。**旧 `README.md` を同じ方法で描画しても同じ 2 個が出る**（逐語で移したため、この手番では直していない）⇒ §8。

`bash scripts/check-md-emphasis.sh README.md README.en.md DEVELOPMENT.md CONTRIBUTING.md CONTRIBUTING.en.md` → **EXIT=1・7 行**（`README.md:70,71` ／ `DEVELOPMENT.md:100,101,111,129,130`）。**7 行すべてが旧 `README.md` から逐語で移した行である。** 旧 `README.md` を同じ検査に渡すと、同じ 7 行（旧 L110,111,121,139,140,245,246）が出る。うち 6 行は、強調が改行をまたぐため 1 行ずつの描画で偽陽性になるもの（全体の描画では閉じている）。残り 1 行（`DEVELOPMENT.md:111`）が上のリテラル `**` の行。**この手番で新しく書いた行の検出は 0 件。**

## 4. `CONTRIBUTING.md` の規則の対応表（R-1〜R-15）

**★この表は Phase A〜C の時点のものである。§14 で開発者の指示により `CONTRIBUTING.md` を簡素化し、規則の一部を外した（外した規則は §14.2）。**

| # | 旧の規則 | 新しい置き場（`CONTRIBUTING.md`） | 英語版 |
|---|---|---|---|
| R-1 | PR はいま受け付けていない（公開リポでも無効化。所有者自身も作成できない） | §0 の 1 項目め | §0 item 1 |
| R-2 | 公開の狙い＝欠陥の検出・透明性・証跡であり、共同開発ではない | §0 の 2 項目め | §0 item 2 |
| R-3 | 脆弱性の報告（`SECURITY.md` §2）と、権利者の申し出・データの由来の問い合わせ（`SECURITY.md` §5）だけを受け付ける | §0 の 3 項目め（§13 でウイルス対策ソフトの検知の連絡を足した） | §0 item 3 |
| R-4 | Issues と Discussions は閉じている（`SUPPORT.md` §3） | §0 の 4 項目め | §0 item 4 |
| R-5 | 恒久の方針ではないが時期は約束しない。以下は受け入れを開いたときの規約 | §0 の 5 項目め ＋ §0 末尾の太字の段落（C-2） | §0 item 5 ＋ closing paragraph |
| R-6 | DCO 必須（`git commit -s`）。CLA は求めない | §1 の 2 項目 | §1 |
| R-7 | inbound = outbound。三層とそのライセンス。正本は `REUSE.toml`。迷ったら先に尋ねる | §2 の 2 項目（三層は入れ子の箇条書き） | §2 |
| R-8 | 他人の動画・記事・攻略サイトの内容を書き写さない（層 B の位置づけ。`NOTICE` §2） | §3 の 1 項目め | §3 item 1 |
| R-9 | 「どう測ったか」「いつ測ったか」を書く。測定の記録は `character_data/` | §3 の 2 項目め（名指しの 2 ファイルと各キャラの再計測記録も残した） | §3 item 2 |
| R-10 | 詳細な入力手順書は公開物に無い。`SECURITY.md` §5 の窓口へ（§2 ではない） | §3 の 3 項目め | §3 item 3 |
| R-11 | データの正本は `character_data/` の CSV と測定記録（`DATA-LICENSE.md` §4）。`migrations/` を直接直さない | §4 の 1 項目め | §4 item 1 |
| R-12 | 層 B の新しいマイグレは連番の直後に `data_`。連番は開発者が払い出す。検査 `check-migration-license.sh` | §4 の 2 項目め | §4 item 2 |
| R-13 | 既存のマイグレは書き換えない。新しい連番で足す | §4 の 3 項目め | §4 item 3 |
| R-14 | 依存のライセンス（C-1）／ 重複機能を足さない ／ 2 年以上更新の無いものは原則使わない ／ 新規の依存は実装より先に提案 | §5 の 5 項目（許可 ／ 禁止 ／ 条件付き ／ 重複・2 年・提案 ／ 正本へのリンク） | §5 |
| R-15 | Go は `gofmt` / `go vet` ／ TypeScript は `strict`・`any` を使わない ／ Conventional Commits ／ 日本語可 | §6 の 2 項目 | §6 |

- **規則を消した行は 0 件。** 短くしたのは説明と理由（DCO の署名行の説明文、「進捗を外へ約束する意図は無い」、`docs/seed-data/` を外した理由、「ゲーム側のアップデートでデータは陳腐化する」の前置き）。
- **C-1**：§5 の許可・禁止・条件付きを `docs/process/rules-dependency-policy.md` の「許可ライセンス」「禁止ライセンス」「条件付き」と一語ずつ照合して合わせ、正本へのリンクを置いた。旧の「`GPLv2-only` は取り込めない」は、禁止に GPL 全般を含めたため包含される。「本体が AGPL でも取り込まない」は正本の注記（inbound の規定・禁止列は変えない）に対応する。
- **C-2**：§0 の末尾で「以下の §1〜§6 は受け入れを開いたときに適用する規約」「いま送ってよいという意味ではない」と示した。旧 §4 冒頭の「コミュニティによる更新は歓迎する」（現在形）は落とした。旧 §4 の規則（R-11〜R-13）はすべて残っている。
- **C-3**：冒頭に `DEVELOPMENT.md` へのリンク 1 行。
- **C-4**：冒頭に `English: CONTRIBUTING.en.md` の 1 行。
- **C-5**：採っていない。所有者自身の PR が作成できない事実は §0 の 1 項目めに残した。
- **文体（推測で決めた点）**：旧は である調だったが、書き直しは です・ます調に揃えた。§0 が読者に向けた案内になったため（§9.2 の「文の選び方」の範囲）。

## 5. 常設の検査（段 (iii)）

`check-artifact-integrity.sh` を 1 本目に、`rules-machine-checks.md` の表の全数を回した。リリース系 4 本（`check-release-archive.sh`・`check-release-extraneous.sh`・`check-manual-images.sh`・`check-dist-readme.sh`）は除いた。各コマンドは `bash scripts/<名前> > <ファイル> 2>&1; echo "EXIT=$?"` の形で回した。

**Phase A 完了時点（コミット `18788ed`・完了報告を書く前）:**

| 検査 | EXIT |
|---|---|
| `check-artifact-integrity.sh` | 0 |
| `check-browser-storage-keys.sh` | 0 |
| `check-completion-report-md-emphasis.sh` | 0 |
| `check-derived-docs.sh` | 0 |
| `check-doc-inventory.sh` | 0（「型に無いファイルなし」） |
| `check-doc-refs.sh` | 0 |
| `check-enum-sync.sh` | 0 |
| `check-followup-backlog.sh` | 0 |
| `check-import-order.sh` | 0 |
| `check-instruction-format.sh` | 0 |
| `check-md-emphasis.sh`（常時走査） | 0 |
| `check-migration-license.sh` | 0 |
| `check-progress-log-index.sh` | 0 |
| `check-public-snapshot.sh` | 0 |
| `check-stop-discipline.sh` | 0 |
| `check-third-party-attribution.sh` | 0 |

**完了報告と索引行を書いた後の再実行:** Phase D の後に書く（§10）。

### 5.1 E2E 全数を回さない根拠

```
$ git diff --stat 77e2131 -- web/ internal/api/ internal/service/ internal/repository/ internal/model/ internal/infra/ docs/design/ migrations/ .github/
（出力なし）
```

Phase A の時点では、実装ソース・`docs/design/`・マイグレ・`.github/` の差分は 0 で、Go・Vitest・E2E は回していない（段 (iii)・指示書 §7.2）。**Phase C で `.github/` のコメントに触れたため、Go と Vitest の全数を回した（§5.3）。E2E の条件の面の差分は Phase C 後も空である（§5.3）。**

### 5.3 段 (ii)：Go 全数・Vitest 全数（Phase C で `.github/` に触れたため）

`.github/workflows/` の変更はコメント 3 行だけ。2 本とも YAML として読めることを確かめた（`python3 -c "import yaml; …"` → `yaml ok`）。そのうえで、指示書 §7.2 に従って回した（コミット `b9dcc7c` の変更を入れた作業ツリー）。

```
$ make test-go-debug > go.txt 2>&1; echo "EXIT=$?"
EXIT=0
$ grep -cE "^--- FAIL|^FAIL" go.txt
0
$ grep -cE "^ok " go.txt
62
$ make test-web > web.txt 2>&1; echo "EXIT=$?"
EXIT=0
$ grep -E "Test Files|Tests  " web.txt
 Test Files  236 passed (236)
      Tests  3078 passed (3078)
```

- `!debug` のファイルには触れていないため、`make test-go` は別に回していない（`rules-work-map.md` §2.2）。
- **E2E 全数は回していない。** E2E の条件の面の差分は Phase C の後も空である:

```
$ git diff --stat 77e2131 -- web/ internal/api/ internal/service/ internal/repository/ internal/model/ internal/infra/
（出力なし）
```

### 5.4 `scripts/sync-public-snapshot.ps1` を実行していないこと（レビュー 中-1）

- **実行できなかった。** この環境には `pwsh` が無い（`command -v pwsh` → 無し）。devContainer に入れない決定は `D-937`。
- **代わりに確かめたこと**：変更は `-RequiredFile` の既定値の配列に 3 要素を足しただけ（`git diff` で 4 行の追加と 1 行の変更）。ファイルの `eol=crlf` の属性に合わせて、作業コピーの CRLF を保った。
- **残ること**：次回の同期で、開発者が dry-run（`-Apply` なし）で、3 ファイルが必須ファイルとして見つかることを確かめる（§8）。

### 5.2 否定形確認（指示書 §4.5）

```
$ grep -nE "開発者向けです|開発者向け README" README.md scripts/public-snapshot-manifest.txt DEVELOPMENT.md; echo "EXIT=$?"
EXIT=1   （0 件）
```

## 6. 設計判断（推測で決めた点）

- **Releases のリンク**：公開リポ `plexiblinp/tacpendium`（`sync-public-snapshot.ps1` の `$ExpectedOriginRepo` の既定値）の Releases を絶対 URL で置いた。作業リポでも公開リポでも同じ先に着く。
- **「最近の更新」の形**：`- **0.1.0**(2026-09-21) — 初回公開` の 1 行と、Releases へのリンク 1 行。中身は作っていない（§4.6）。版 `0.1.0` は `public-release-runbook.md` の D-3 行（`release.yml@refs/tags/v0.1.0`）で確かめた。
- **ライセンス節の来歴の段落**：§4.2 の 8 は「旧の『ライセンス』節から逐語」としているため、表と利用者データの段落だけでなく、来歴の段落（「三層は『何の内容か』で切る軸である…」）も `README.md` に残した。検査コマンドのブロックだけを `DEVELOPMENT.md` へ移し、1 行の導線を置いた。
- **役割分担の表への英語版の追加**：`README.en.md` の行を足した。`CONTRIBUTING.en.md` は `README` 系ではないため表には入れず、同じ節の「ドキュメント」の箇条書きに書き足した。
- **英語版の訳語（Phase C でレビュー 中-2・低-2 を受けて直した）**：R-5 は「the developer intends to start accepting pull requests」、「目押しの有無」は「whether it needs a timed link」、「設置状態」は「objects already placed」、「汚連携」は「"dirty" (tricky) set-ups」とした。「ヴィーハト」と「ブランカちゃん人形」は、**開発者の追加指示で直訳をやめ、ゲーム内の英名に合わせた**（§11）。
- **英語版の注記**：`README.txt`・操作説明書・`DEVELOPMENT.md`・依存ポリシーへのリンクに「(in Japanese)」を付けた。
- **`README.en.md` のクラシック操作の一文**：引用元の内部資料（`docs/human-notes/…` `B6`）への参照は英語の読み手には意味を持たないため、訳していない。
- **`README.en.md` のライセンス**：「要約」（§4.7）として、三層の表・利用者データ・LAN の注意だけを置き、来歴の段落は訳していない。

## 7. 英訳の全文（開発者の確認用。§11〜§15 の直しまで反映した最新版）

### 7.1 `README.en.md`

````markdown
# Tacpendium (SF6 Tactics Workbench)

> This is a short English version. **The Japanese [`README.md`](README.md) is the authoritative version.**

A tactics workbench for Street Fighter 6 (SF6): a web application for recording, organizing, comparing and sharing combos, set-ups (oki) and punishes.

## Key features

- Manage combos linked to the set-ups that follow them
- Automatically suggests set-ups from the frame advantage at the end of a combo (including deliberately non-meaty timings and "dirty" (tricky) set-ups)
- Manage combos linked to punishes (punishes are found automatically from your registered combos)
- Record detailed situations: counter hits, standing / crouching / airborne hits, opponent body size, starting position and power-up states — even what is already set up when the combo starts, such as a placed Blanka-chan Bomb or JP's Departure
- Record, for each move, whether it needs a timed link and how it is landed
- Shows which combos are affected when an SF6 update changes move properties, so they are easy to re-check
- Enter combos with a GUI or a controller
- Customize move-name notation with presets: official names, numbering, or your own shorthand such as "Hado K"
- Import combos you have collected in spreadsheets or notes by having an AI of your choice (such as ChatGPT) interpret them: the app creates the instructions for the AI, then matches the AI's answer against the move list before registering
- Export recorded combos to CSV, PDF, PNG or the clipboard (for social media posts, stream overlays, reviewing in a spreadsheet, or moving to another PC)
- The move and frame data included is not copied from official frame data or wikis; it was measured in the game's training mode and entered by hand

### Features in development
No timeline has been set.

- Automatic set-up suggestions (implemented, being improved)
- Operation from a smartphone on the same LAN (implemented, being improved)
- English support (partially available)
- Modern controls support
- UI improvements
- …and a few more features we have not announced yet

> **Classic controls are currently assumed.** Move inputs and combo recipes are recorded and displayed with Classic-control commands.
> Modern controls are planned but not yet supported.

## Download and usage

- **Download**: Get the file for your OS from the [Releases page](https://github.com/plexiblinp/tacpendium/releases). Step-by-step instructions are below.
- **Starting the app, LAN access and troubleshooting**: See the [`README.txt`](README.txt) bundled in the zip (in Japanese).
- **How to use each screen**: See the user manual [`docs/usermanual/tacpendium-readme.html`](docs/usermanual/tacpendium-readme.html) (in Japanese; one chapter per screen, 21 chapters).

### From download to first launch (Windows)

For those unfamiliar with GitHub. No installation is needed.

1. Open the [latest release page](https://github.com/plexiblinp/tacpendium/releases/latest).
2. In the "**Assets**" section near the bottom of the page, click `tacpendium-windows-amd64.zip` to download it.
   - "Source code (zip)" and "Source code (tar.gz)" in the same section are the program's source code and cannot be used as the app. You do not need them.
   - Files ending in `.sha256` are for checking that the download is not corrupted. You normally do not need them (see `README.txt` for how to check).
3. Right-click the downloaded zip, choose "**Extract All**", and extract it to a folder you can write to, such as Documents.
   - Do not launch the app from inside the zip without extracting it. The settings file and logs are created in the folder the app is launched from.
4. Double-click `tacpendium-windows-amd64.exe` in the extracted folder. Your browser opens automatically and shows the app.
   - A Tacpendium icon appears in the notification area (system tray) at the bottom right of the screen. To quit, right-click the icon and choose the quit item ("終了").
   - If the browser does not open, or if you want to connect from a smartphone, see `README.txt` in the same folder (in Japanese).
   - If a warning appears and the app does not start, see "If a warning appears" below.

When a new version is released, download and extract it in the same way.

The macOS (`tacpendium-darwin-arm64.tar.gz`) and Linux (`tacpendium-linux-amd64.tar.gz`) versions are in the same section. Both are unofficial and not guaranteed to work.

### If a warning appears

Tacpendium is developed by an individual, and its distributed files are not digitally signed. As a result, Windows SmartScreen or your antivirus software may warn about it as an unfamiliar app, or stop it from starting.

- **SmartScreen** (a blue screen saying "Windows protected your PC"): click "More info", and a "Run anyway" button appears.
- **Antivirus software**: the app may be temporarily blocked as a "suspicious app". In most cases it can be started once the antivirus software has finished analyzing it.
  - Example: in the developer's environment (Norton, `0.1.0`), the app was detected as suspicious, the file was sent for analysis, and it could be started after it was judged safe about an hour later.
- If the app still cannot be started some time after being detected, please contact `plexiblinp.contact@gmail.com`. It helps if you include the name of your antivirus software, the detection name shown, and the name of the file you downloaded.
- Adding the app to your antivirus exclusions (exceptions) is **at your own risk**. Before doing so, make sure you obtained the file from the official [Releases page](https://github.com/plexiblinp/tacpendium/releases).

## Recent updates

- **0.1.0** (2026-09-21) — First public release

For earlier updates and the details of each version, see the [Releases page](https://github.com/plexiblinp/tacpendium/releases).

## About development

Development takes place in a private repository, and changes are published here in batches with each release. As a result, commits arrive here in batches, at intervals.

- Development environment, build and CI: [`DEVELOPMENT.md`](DEVELOPMENT.md) (in Japanese)
- What we accept (pull requests are not accepted; security reports, corrections to frame data, etc.): [`CONTRIBUTING.en.md`](CONTRIBUTING.en.md)
- Reporting vulnerabilities: [`SECURITY.md`](SECURITY.md)
- Support policy: [`SUPPORT.md`](SUPPORT.md)

## License

Tacpendium uses a **three-layer license structure**. The per-path assignment is defined in `REUSE.toml`, and the license texts are in `LICENSES/`.

| Layer | Covers | License |
|---|---|---|
| A. Application | Go / React code, schema, application design artifacts | `AGPL-3.0-or-later` |
| B. Game data | Moves, frame data, commands, derivations (`character_data/` and the corresponding migrations) | `CC-BY-SA-4.0` |
| C. Development operations docs and tools | AI operation rules, `scripts/`, development handover documents | `MIT` |

Layer B is factual information measured in the game and entered by hand, organized and compiled by this project. It does not claim any rights to the game itself or to names such as move names. **If Capcom or any other rights holder requests it, the relevant data will be removed promptly** (`NOTICE` §3).

**Data that you register (combos, set-ups, tags, notes) is not covered by any of the above. It belongs to you, and this software claims no rights to it** (`DATA-LICENSE.md` §0).

> **This app is designed for use within a LAN. Do not expose it directly to the internet**
> (`SECURITY.md` §1).
````

### 7.2 `CONTRIBUTING.en.md`

````markdown
# CONTRIBUTING — Tacpendium

> This is the English version. **The Japanese [`CONTRIBUTING.md`](CONTRIBUTING.md) is the authoritative version.**

## 1. Pull requests are not accepted

- **Pull requests are not accepted.** The feature is disabled on the public repository, and even the repository owner cannot open one.
- The repository is public so that others can find critical defects, for transparency, and as an audit trail — not for collaborative development.
- Issues and Discussions are also closed (see `SUPPORT.md` §3 for the reasons).

## 2. What we welcome

| What | Where |
|---|---|
| **Reports of security problems** | Private vulnerability reporting on the public repository (`SECURITY.md` §2) |
| **Corrections to frame data** | Email `plexiblinp.contact@gmail.com` (`SECURITY.md` §5) |
| Requests from rights holders / inquiries about the origin of the data | Same as above |
| The app still cannot start some time after being detected by antivirus software | Same as above |

- **Errors in frame data are accepted as reports.** Direct changes (commits) are not accepted; the developer checks the report and makes the fix.
  - Please include **how you measured it** (steps in training mode, the characters and conditions used) and **when you measured it** (values change with game updates).
  - Do not copy content from other people's videos, articles, strategy sites or official materials. The data in this project is collected as factual information measured in the game and entered by hand (`NOTICE` §2).

## 3. License of code or data attached to reports (inbound = outbound)

If code or data attached to a report is taken in, **it is accepted under the same license that applies to the part it goes into.**

| Goes into | License |
|---|---|
| Application (layer A) | `AGPL-3.0-or-later` |
| Game data (layer B: `character_data/` and the corresponding part of `migrations/`) | `CC-BY-SA-4.0` |
| Development operations docs and tools (layer C: `scripts/` / AI operation rules / handover documents) | `MIT` |

`REUSE.toml` is authoritative for which layer applies. If you cannot send something under these terms, let us know before sending it.
````

## 8. ■ 併せて更新が要るもの

- **消費した番号**：なし（CHANGE なし・マイグレなし）。
- **版を上げた文書**：なし。**新しく作った文書**：`DEVELOPMENT.md` ／ `README.en.md` ／ `CONTRIBUTING.en.md`（ルート）、本完了報告、レビュー報告書 `docs/progress/m43-01-review.md`。**`docs/handover/docs-map.md` は再生成していない**（指示書 §7.4。設計卓が受理の手番で再生成する）。
- **スコープ外の旧参照**（§2.2 の 3〜5）：**開発者の追加指示で直した**（§11）。`docs/design/02-architecture.md:1729` ／ `docs/design/supp-001-detailed-design.md:915` のディレクトリ図は直していない。指示書ヘッダの判断（足す対象ではない）どおり。
- **§4.4 の報告だけの項目**：**データの誤りに気づいた利用者の報告先が無い**（Issues と Discussions は閉じている＝`SUPPORT.md` §3。`CONTRIBUTING.md` §0 はいま受け付けるものを脆弱性と権利者・由来の問い合わせに限っている）。**開発者が持ち帰って検討する。設計伝達レポート §4-1 に課題として載せた**（§11）。
- **§4.1 で直したくなった言い回し**：なし（括弧の全角・半角の混在は原稿のまま置いた）。
- **逐語で移した行に残る描画の崩れ**：`DEVELOPMENT.md` の CI 節「赤いときの扱い」1.（旧 `README.md` L121–122）で、`**exit 0 のまま「実行せず緑」**` が閉じずにリテラルの `**` として描画される（旧 `README.md` でも同じ）。逐語の規則を優先して直していない。直すなら次の手番で。
- **逐語で移した行に残る失効した記述・切れたリンク**（レビュー 高-2。逐語の規則〔§4.3〕を優先して直していない。**直すかは設計卓の判断を仰ぐ**）:
  - (a) `DEVELOPMENT.md` の CI 節「赤いときの扱い」3. が名指す `docs/progress/20260810-ci-baseline-measurement.md` は存在しない（実体は `docs/progress/phase3/20260810-ci-baseline-measurement.md`）。公開される文書のリンク切れ。`check-doc-refs.sh` はルートの文書を走査しないため緑のまま通る。**逐語の例外として直すのが推し。**
  - (b) `DEVELOPMENT.md` 5 行目「配布物は単一バイナリにまとまる予定」：`v0.1.0` で単一バイナリとして公開済み。
  - (c) `DEVELOPMENT.md` の「受入確認の手順」5.「両ワークフロー冒頭の `★★ 未検証 ★★` ブロックと上の表の「（予定・branch protection 未設定）」を削除し」：どちらもすでに無い（`grep` で 0 件）。
- **ルートの新しい 3 本の `REUSE.toml` の層**（レビュー 低-4）：既定の層 A のまま（`README.md`・`CONTRIBUTING.md` と同じ）。`DEVELOPMENT.md` を層 C へ寄せるかは設計卓の判断事項。
- **`sync-public-snapshot.ps1` の実行確認**：次回の同期で開発者が dry-run（`-Apply` なし）で、`-RequiredFile` の 3 ファイルが見つかることを確かめる必要がある（§5.4）。
- **リリースのたびに「最近の更新」を置く手順**を `public-release-runbook.md` へ足すかは、設計卓が受理の手番で決める（指示書 §4.6）。

## 9. レビューと取り込み

### 9.1 レビュー

- レビュー報告書：`docs/progress/m43-01-review.md`（fresh subagent。fork は使っていない）
- 指摘は計 8 件：**高 2 件**（高-1・高-2）／ 中 2 件（中-1・中-2）／ 低 4 件（低-1〜低-4。低-4 は質問）

### 9.2 取り込み（自動トリアージ）

**8 件すべて採用。不採用は 0 件で、「高」の不採用も 0 件。** 採否と理由は、レビュー報告書の末尾「取り込み結果（自動トリアージ）」にある。

| ID | 採否 | 対応 |
|---|---|---|
| 高-1 | 採用 | `.github/workflows/` のコメント 3 行の参照先を `DEVELOPMENT.md` へ直した。走査を広げて回し直した（§2.2）。段 (ii) を回した（§5.3） |
| 高-2 | 採用 | レビューの直し方どおり、逐語の本文は直さず、§8 に 3 点を列挙して設計卓の判断を仰いだ |
| 中-1 | 採用 | §5.4 と §8 |
| 中-2 | 採用 | `CONTRIBUTING.en.md` の R-5 の訳を直した |
| 低-1 | 採用 | §10 の表に結果行を添えた |
| 低-2 | 採用 | `README.en.md` の 3 か所の訳を直した。「Viehat」の綴りは開発者の確認事項（§6） |
| 低-3 | 採用 | §2.2 に数えた時点を書いた |
| 低-4 | 採用（報告のみ） | §8 |

- 再レビューは行っていない。往復は 1 回で、上限 2 回の内側に収まっている。停止規律の §J 原稿は無い（未解消のまま停止した項目なし）。

### 9.3 `git diff --stat 77e2131`（Phase C・Phase D の後）

```
 .github/workflows/nightly-crossbuild.yml  |   2 +-
 .github/workflows/pr-checks.yml           |   4 +-
 CONTRIBUTING.en.md                        |  53 ++++
 CONTRIBUTING.md                           | 112 +++-----
 DEVELOPMENT.md                            | 231 +++++++++++++++++
 README.en.md                              |  66 +++++
 README.md                                 | 255 +++----------------
 docs/progress/M43-01-completion-report.md | 410 ++++++++++++++++++++++++++++++
 docs/progress/m43-01-review.md            | 140 ++++++++++
 docs/progress/progress-log.md             |   6 +
 scripts/public-snapshot-manifest.txt      |   5 +-
 scripts/sync-public-snapshot.ps1          |   5 +-
 12 files changed, 987 insertions(+), 302 deletions(-)
```

- 新規のファイル（英語版 2 本・`DEVELOPMENT.md`・完了報告・レビュー報告書）は、どれも `+` だけ。

## 10. Phase D の記録と、完了報告を書いた後の検査の再実行

- **Phase D**：`docs/progress/progress-log.md` の末尾へ `M43-01` の索引行を追記した（コミット `b9dcc7c`）。
- **再実行**：完了報告の §1〜§9 と `progress-log` の索引行を書いた後に、常設の検査の全数をもう一度回した。各検査の最終行を添えている。

| 検査 | EXIT | 最終行 |
|---|---|---|
| `check-artifact-integrity.sh` | 0 | 結果: 違反なし |
| `check-browser-storage-keys.sh` | 0 | 結果: 違反なし |
| `check-completion-report-md-emphasis.sh` | 0 | 結果: 違反なし |
| `check-derived-docs.sh` | 0 | （情報提供型・stdout のみ） |
| `check-doc-inventory.sh` | 0 | 結果: 型に無いファイルなし |
| `check-doc-refs.sh` | 0 | 結果: dead reference なし(例示 8 件は ALLOW 表で除外) |
| `check-enum-sync.sh` | 0 | 結果: ベースラインどおり(増加なし) |
| `check-followup-backlog.sh` | 0 | （情報提供型） |
| `check-import-order.sh` | 0 | 結果: 違反なし |
| `check-instruction-format.sh` | 0 | 結果: 違反なし |
| `check-md-emphasis.sh`（常時走査） | 0 | 結果: 違反なし |
| `check-migration-license.sh` | 0 | 結果: 違反なし |
| `check-progress-log-index.sh` | 0 | 結果: 違反なし |
| `check-public-snapshot.sh` | 0 | 結果: 違反なし |
| `check-stop-discipline.sh` | 0 | 結果: 違反なし |
| `check-third-party-attribution.sh` | 0 | 結果: 違反なし |

- **この手番で `docs/progress/` に新しく作った報告書**：`bash scripts/check-md-emphasis.sh docs/progress/M43-01-completion-report.md docs/progress/m43-01-review.md` → EXIT=0・検出 0 行。
- この §10 を書いた後にも、完了報告を入力に取る 3 本（`check-progress-log-index.sh` ／ `check-completion-report-md-emphasis.sh` ／ `check-doc-inventory.sh`）と、ファイルを指定した `check-md-emphasis.sh` を回し直した。結果は同じ（コミット前の最終確認）。

## 11. 開発者の追加指示への対応（2026-09-25・完了後）

開発者から、完了報告を受けて次の 3 点の指示があった。

| # | 指示 | 対応 |
|---|---|---|
| 1 | 「ヴィーハトは英語版では Departure。ブランカちゃん人形も含め、`character_data` から引き、直訳はやめる」 | `README.en.md` の主な機能 4 行目を「such as a placed Blanka-chan Bomb or JP's Departure」へ直した。出所は `character_data/jp.csv` の `departure_*` と `character_data/blanka.csv` の `blanka_chan_bomb`。表記はシードの状態定義 `migrations/000003_data_seed_characters.up.sql` の `name_en`（「Departure」「Blanka-chan Bomb」）と一致させた。**ほかの訳語も同じ観点で見直した。「Hado K」は原稿の独自略記の例なので残した** |
| 2 | スコープ外の旧案内も直す | `SUPPORT.md` §5 の表（`README.md` → `DEVELOPMENT.md`）／ `docs/usermanual/dist-readme.txt` の 2 か所（同）／ `bash scripts/check-dist-readme.sh --write` で `README.txt` を作り直した ／ 操作説明書のフッター（「2 つの README」→ `README.txt` ／ `README.md` ／ `DEVELOPMENT.md` の 3 つ） |
| 3 | データの誤りの報告先は持ち帰って検討するので、設計伝達レポートに課題として含める | `docs/handover/design-reports/20260925-m43-01-design-exceptions.md` を作り、§4-1 にスラッグ `no-channel-for-user-data-error-reports` で載せた（指示書 §7.4 は「作らない」だったが、開発者の指示で作った）。完了報告 §8 の残り（`DEVELOPMENT.md` の古い記述、`REUSE.toml` の層、ps1 の dry-run、「最近の更新」の手順）も同じレポートの §4 に載せた |

### 11.1 確認

```
$ grep -n "README\.md" SUPPORT.md docs/usermanual/dist-readme.txt README.txt docs/usermanual/tacpendium-readme.html
docs/usermanual/tacpendium-readme.html:1049:      <li><span class="t">README.md</span>（リポジトリの入口）：主な機能・開発中の項目・ダウンロードへの案内・ライセンス。<span class="t">利用者向け</span>です。</li>
```

残る 1 件は、新しい役割（利用者向け）で `README.md` を案内する行であり、旧案内ではない。

- `bash scripts/check-dist-readme.sh --write` → EXIT=0。続けて `bash scripts/check-dist-readme.sh`（照合）→ EXIT=0。
- 触った面は `docs/`・ルートの文書・生成物 `README.txt` だけ。**段 (iii)**（Go・Vitest・E2E は回していない）。E2E の条件の面の `git diff --stat 77e2131 -- web/ internal/api/ internal/service/ internal/repository/ internal/model/ internal/infra/` は引き続き空。
- 常設の検査の再実行の結果は §11.2（この節を書いた後に回した）。


### 11.2 常設の検査の再実行（§11 を書いた後）

| 検査 | EXIT | 最終行 |
|---|---|---|
| `check-artifact-integrity.sh` | 0 | 結果: 違反なし |
| `check-browser-storage-keys.sh` | 0 | 結果: 違反なし |
| `check-completion-report-md-emphasis.sh` | 0 | 結果: 違反なし |
| `check-derived-docs.sh` | 0 | （情報提供型・stdout のみ） |
| `check-doc-inventory.sh` | 0 | 結果: 型に無いファイルなし |
| `check-doc-refs.sh` | 0 | 結果: dead reference なし(例示 8 件は ALLOW 表で除外) |
| `check-enum-sync.sh` | 0 | 結果: ベースラインどおり(増加なし) |
| `check-followup-backlog.sh` | 0 | （情報提供型） |
| `check-import-order.sh` | 0 | 結果: 違反なし |
| `check-instruction-format.sh` | 0 | 結果: 違反なし |
| `check-md-emphasis.sh`（常時走査） | 0 | 結果: 違反なし |
| `check-migration-license.sh` | 0 | 結果: 違反なし |
| `check-progress-log-index.sh` | 0 | 結果: 違反なし |
| `check-public-snapshot.sh` | 0 | 結果: 違反なし |
| `check-stop-discipline.sh` | 0 | 結果: 違反なし |
| `check-third-party-attribution.sh` | 0 | 結果: 違反なし |
| `check-dist-readme.sh`（`dist-readme.txt` を変えたため） | 0 | アーカイブ名の照合まで ✅ |
| `check-manual-images.sh`（操作説明書を変えたため） | 0 | 違反なし(説明書の図はすべて実在します) |

- `bash scripts/check-md-emphasis.sh docs/progress/M43-01-completion-report.md docs/handover/design-reports/20260925-m43-01-design-exceptions.md README.en.md SUPPORT.md` → EXIT=1・2 行（`SUPPORT.md:30,31`）。**2 行とも既存の行で、本サブが変えたのは `SUPPORT.md` の 50 行目だけ**（`git diff -U0 SUPPORT.md` の hunk は `@@ -50 +50 @@` の 1 つ）。この手番で書いた行の検出は 0 件。
- 完了報告を入力に取る 3 本は、この §11.2 を書いた後にもう一度回した（コミット前の最終確認）。

## 12. 開発者の追加指示への対応 その 2（2026-09-25・Releases からのダウンロード手順）

**指示**：「GitHub に慣れていない非エンジニア向けに、Releases からダウンロードする手順も README に記載してほしい」

**対応**：`README.md` の「ダウンロードと使い方」に、小節「ダウンロードから起動までの手順（Windows）」を足した（4 段の番号付きの手順）。`README.en.md` にも同じ内容の英訳を足した。

- 1 段目は `releases/latest` へのリンクにした。最新版のページが直接開くため、どの版を選ぶかで迷わない。
- 2 段目では、「Assets」の欄から落とすファイルを名指しした。あわせて、落とさなくてよいもの（「Source code (zip/tar.gz)」と `.sha256`）も書いた。
- 3 段目は「すべて展開」で、書き込めるフォルダへ展開する手順。展開せずに zip の中から起動しない理由（設定ファイルとログは起動したフォルダに作られる＝`dist-readme.txt`「起動方法」の注記）も添えた。
- 4 段目では、`.exe` をダブルクリックするとブラウザが開くこと、タスクトレイのアイコンから終了することを書いた。
- 手順の事実は次で確かめた。
  - ファイル名：`scripts/release-targets.sh` の `RELEASE_TARGETS`
  - 展開後の形（zip の直下に `.exe` と `README.txt` が並ぶ）：`scripts/build-release-archives.sh` の `( cd "$stage" && zip -X -q -r … . )`
  - 常駐と終了：`dist-readme.txt`「常駐と終了 (Windows)」
- 旧の「お使いの OS 向けの zip」は「ファイル」へ直した。macOS と Linux 版は `.tar.gz` であるため。
- **SmartScreen・ウイルス対策ソフトの警告への対処は書いていない。** 配布物の正本（`dist-readme.txt`）にも操作説明書にも対処の記述が無く、根拠を持って書けないため。既存の `followup-backlog` の `av-warning-chapter-dropped-from-usermanual`（`B2` の軸）が扱っている。設計伝達レポート §4-8 に載せた。

**確認**：
- `markdown-it-py` で描画した。`README.md` と `README.en.md` はどちらも `<li>` が 32 個で、行頭 `- ` の 28 行と番号付きの 4 段の合計に一致した。コード外のリテラル `**` は 0。
- `check-md-emphasis.sh README.md README.en.md` の検出は 2 行（`README.md:88,89`）。これは §3.6 で報告済みの、逐語のライセンス節の行（旧 `README.md` L245,246）が下へずれたもの。この手番で書いた行の検出は 0 件。

## 13. 開発者の追加指示への対応 その 3（2026-09-25・SmartScreen・ウイルス対策ソフトの警告の案内）

**開発者の案**：個人のプロジェクトなので、SmartScreen やウイルス対策ソフトに検知されることがある。時間をおいても改善しない場合は窓口へ連絡してもらう。除外は自己責任とする。ノートンの実測（疑わしいアプリとして検知 → 解析へ送信 → 1 時間ほどで安全と判定されれば起動できる）を例に載せる。

**開発者の決定**（AskUserQuestion）：
- 連絡先は **メール窓口（`SECURITY.md` §5）** とする。
- 置き場は **README（日英）と `README.txt`** とする。操作説明書の章は、既存の課題 `av-warning-chapter-dropped-from-usermanual` に残す。

**製造が案に足したもの**：
- 未署名であることを、警告が出る理由として書いた。
- SmartScreen は「詳細情報 → 実行」で進めることを具体に書いた。
- 除外する前に、公式の Releases から入手したファイルかを確かめるよう促した。
- 連絡のときに、ソフトの名前・検知名・ファイルの名前を添えてもらうようにした。
- ノートンの例は、開発者の環境での観測であることと版（`0.1.0`）を明記した。解析の送信先の社名（アバスト）は、利用者には要らないため公開文には書かず、「解析のためにファイルが送信され」とした。

**変更**：

| ファイル | 内容 |
|---|---|
| `README.md` ／ `README.en.md` | 小節「警告が出たとき」／「If a warning appears」を足し、手順 4 から案内する 1 行を足した |
| `docs/usermanual/dist-readme.txt` → `README.txt` | 「■ 警告が出たとき(SmartScreen・ウイルス対策ソフト)」節を「起動方法」の後に足した。`README.txt` は `check-dist-readme.sh --write` で作り直した |
| `SECURITY.md` §5 | 「この窓口で受けるもの」に「ウイルス対策ソフトに検知され、時間をおいても起動できない場合の連絡」を足した |
| `SUPPORT.md` §2 | 受け付けの表に同じ行を足した（窓口＝メール・開いている） |
| `CONTRIBUTING.md` ／ `CONTRIBUTING.en.md` §0 | 「いま受け付けているのは…だけです」に同じ連絡を足した（`SECURITY.md` §5 と食い違わないように） |

**確認**：
- `check-dist-readme.sh --write` → EXIT=0。照合 → EXIT=0。
- `markdown-it-py` で描画した。
  - `README.md` と `README.en.md` は、どちらも `<li>` 38 個（行頭 `- ` の 34 行 ＋ 番号付きの 4 段）。コード外のリテラル `**` は 0。
  - `CONTRIBUTING.md` と `CONTRIBUTING.en.md` は、どちらも `<li>` 25 個。コード外のリテラル `**` は 0。
- `check-md-emphasis.sh README.md README.en.md` の検出は `README.md:99,100` の 2 行。§3.6 で報告済みの逐語のライセンス節の行が下へずれたもので、この手番で書いた行の検出は 0 件。
- 常設の検査は §13.1。

### 13.1 常設の検査の再実行（§13 を書いた後）

| 検査 | EXIT | 最終行 |
|---|---|---|
| `check-artifact-integrity.sh` | 0 | 結果: 違反なし |
| `check-browser-storage-keys.sh` | 0 | 結果: 違反なし |
| `check-completion-report-md-emphasis.sh` | 0 | 結果: 違反なし |
| `check-derived-docs.sh` | 0 | （情報提供型・stdout のみ） |
| `check-doc-inventory.sh` | 0 | 結果: 型に無いファイルなし |
| `check-doc-refs.sh` | 0 | 結果: dead reference なし(例示 8 件は ALLOW 表で除外) |
| `check-enum-sync.sh` | 0 | 結果: ベースラインどおり(増加なし) |
| `check-followup-backlog.sh` | 0 | （情報提供型） |
| `check-import-order.sh` | 0 | 結果: 違反なし |
| `check-instruction-format.sh` | 0 | 結果: 違反なし |
| `check-md-emphasis.sh`（常時走査） | 0 | 結果: 違反なし |
| `check-migration-license.sh` | 0 | 結果: 違反なし |
| `check-progress-log-index.sh` | 0 | 結果: 違反なし |
| `check-public-snapshot.sh` | 0 | 結果: 違反なし |
| `check-stop-discipline.sh` | 0 | 結果: 違反なし |
| `check-third-party-attribution.sh` | 0 | 結果: 違反なし |
| `check-dist-readme.sh` | 0 | アーカイブ名の照合まで ✅ |
| `check-manual-images.sh` | 0 | 違反なし(説明書の図はすべて実在します) |

- 触った面は、ルートの文書・`docs/`・生成物 `README.txt` だけ。**段 (iii)**（Go・Vitest・E2E は回していない）。E2E の条件の面の差分は引き続き空。
- 完了報告を入力に取る 3 本は、この表を書いた後にもう一度回した（コミット前の最終確認）。

## 14. 開発者の追加指示への対応 その 4（2026-09-25・README の見直しと CONTRIBUTING の簡素化）

**指示**（開発者・逐語の要旨）：
- README の「外部AIとのプロンプトリレーで…」は分かりにくい。「データのエクスポート」だけでは何か分からない。
- 主な機能に、データが公式フレームデータや wiki の転載ではなく、インゲーム計測かつ手入力であることを書く（わかる人にはわかるポイントとして）。
- 見出し「開発中」を「開発中の機能」にする。
- クラシック操作の注記で開発資料を参照させない。「いまはクラシック前提、モダンは対応予定だがまだ」が伝われば充分。
- 「黒い窓は出ません。」は要らない。
- CONTRIBUTING をもっとシンプルにする（受け入れは停止しているのに紛らわしい記載がある）。PR は受けない ／ セキュリティ面の通報は歓迎 ／ 通報に添えられたコードは inbound = outbound で決める ／ 誤ったフレームデータの指摘は歓迎するが直接のコミットはさせない。
- 「ウイルス対策ソフトに検知されて起動できない場合の連絡」は「検知後に時間を空けても起動ができない」とする。
- LICENSE の層 B の説明は誤解を生む。インゲーム計測でも、カプコン等から申し出があれば削除することを書く。
- 質問：依存ライブラリの GPL / LGPL / AGPL はなぜ禁止か。本体が AGPL なら取り込めるのでは。

**開発者の決定**（AskUserQuestion）：
- フレームデータの誤りの指摘は **メール窓口（`SECURITY.md` §5）で受ける**（設計伝達レポート §4-1 は解消）。
- 依存の節は **`CONTRIBUTING.md` から外すだけ**。`rules-dependency-policy.md` は変えず、見直しは設計伝達レポート §4-9 の課題にする。

**依存ライセンスの質問への回答**（チャットで答えた内容の記録）：ご指摘のとおりで、本体が `AGPL-3.0-or-later` なら、GPL-3.0・LGPL・AGPL-3.0 の依存はライセンス上は取り込める。取り込めないのは GPL-2.0-only など。禁止列は本体のライセンスを決める前からの規則で、`D-764` で「据え置き」とされた。据え置く利点は、将来、本体をより緩いライセンスで配り直したくなったときに縛られないこと。

### 14.1 変更

| ファイル | 内容 |
|---|---|
| `README.md` ／ `README.en.md` | 主な機能の 2 行を具体にした。1 行を足した（下の表）。見出しを「開発中の機能」／「Features in development」にした。クラシック操作の注記を書き直した（開発資料への参照を外した）。手順 4 の「黒い窓は出ません。」を削除した。「開発について」の `CONTRIBUTING.md` への導線の文言を直した。ライセンス節の表の後に、層 B の注記（権利を主張しない ／ カプコンをはじめ権利者の申し出があれば速やかに削除＝`NOTICE` §3）を足した。「時間をおいても」→「検知された後、時間を空けても」 |
| `CONTRIBUTING.md` ／ `CONTRIBUTING.en.md` | 3 節に書き直した。§1 PR は受け付けない ／ §2 歓迎するもの（窓口の表 ＋ フレームデータの誤りの指摘の仕方）／ §3 通報に添えられたコードやデータのライセンス（inbound = outbound） |
| `SECURITY.md` | §5 に「同梱するフレームデータの誤りの指摘」を足した。検知の連絡の文言を直した。§4 の「通常の報告経路を使うこと」→「§5 のメールで指摘すること」 |
| `SUPPORT.md` | §2 の表に「フレームデータの誤りの指摘」の行を足した。検知の連絡の文言を直した |
| `docs/usermanual/dist-readme.txt` → `README.txt` | 検知の連絡の文言を直した（`check-dist-readme.sh --write` で作り直した） |

主な機能の直し（出所は操作説明書の取り込みの章とエクスポートダイアログの章 ch14。データの出所は `NOTICE` §2）：

| 旧 | 新 |
|---|---|
| 外部AIとのプロンプトリレーで、スプレッドシートやメモから移行 | スプレッドシートやメモに書きためたコンボを、ChatGPT などお使いの AI に読み解かせて取り込める（アプリが AI 用の指示文を作り、AI の答えをアプリが技と照合してから登録する） |
| データのエクスポート | 記録したコンボを CSV・PDF・PNG・クリップボードへ書き出せる（SNS への投稿、配信の画面、表計算での見直し、別の PC への移行に） |
| （新規） | 収録している技・フレームデータは、公式のフレームデータや wiki からの転載ではなく、ゲーム内のトレーニングモードで計測して手入力したもの |

- **データの出所の文は「転載ではない」と書いた**。参照や照合の有無までは言っていない（リポジトリには、手入力のデータを公式の配布データと突き合わせて入力ミスを探す手順〔`/precheck_seed_data`〕がある）。`NOTICE` §2 の「公式配布物の複製ではない」と同じ範囲の主張である。

### 14.2 `CONTRIBUTING.md` から外した規則（開発者の指示による）

指示書 §4.4 の「R-1〜R-15 を失わない」は、開発者の簡素化の指示で上書きされた。

| # | 扱い |
|---|---|
| R-1 PR は受け付けない（所有者も作成できない） | 残した（§1） |
| R-2 公開の狙い | 残した（§1） |
| R-3 受け付けるもの | 残し、広げた（§2 の表。フレームデータの誤りの指摘と検知の連絡を足した） |
| R-4 Issues と Discussions は閉じている | 残した（§1） |
| R-5 恒久の方針ではない ／ 時期は約束しない ／ 以下は開いたときの規約 | **外した**（受け入れを開いたときの規約そのものを外したため） |
| R-6 DCO | **外した**（PR を受けないため） |
| R-7 inbound = outbound ／ `REUSE.toml` が正本 ／ 迷ったら先に尋ねる | 残した（§3。対象を「通報や指摘に添えられたコード・データ」とした） |
| R-8 書き写さない | 残した（§2。公式資料も対象に含めた） |
| R-9 どう測ったか・いつ測ったか | 残した（§2）。**測定記録のファイル名の列挙は外した** |
| R-10 入力手順書は公開物に無い・§5 の窓口へ | **外した** |
| R-11〜R-13 データの正本・マイグレの命名・既存のマイグレを書き換えない | **外した**（直接の変更を受け付けないため。データの正本は `DATA-LICENSE.md` §4 に残っている） |
| R-14 依存ライセンス | **外した**（開発者の決定。ポリシー本体は `docs/process/rules-dependency-policy.md` のまま） |
| R-15 コードの規約 | **外した**（PR を受けないため。規約の本体は `AGENTS.md` §4・§7 にある） |

### 14.3 確認

- 旧い文言の残りを grep で探した：`README.md` ／ `README.en.md` ／ `CONTRIBUTING*.md` ／ `SECURITY.md` ／ `SUPPORT.md` ／ `dist-readme.txt` に、「時間をおいても起動」「prerelease-checklist」「黒い窓」「通常の報告経路」は 0 件。
- 旧い節番号（`CONTRIBUTING.md §N`）を名指す現役の参照は 0 件（歴史記録を除いて grep）。
- `markdown-it-py` で描画した。`README.md` と `README.en.md` はどちらも `<li>` 39 個（行頭 `- ` の 35 行 ＋ 番号付きの 4 段）。`CONTRIBUTING.md` と `CONTRIBUTING.en.md` はどちらも 6 個。いずれもコード外のリテラル `**` は 0。
- `check-md-emphasis.sh`（変えた 6 本）の検出は `README.md:101,102` ／ `SECURITY.md:71,72` ／ `SUPPORT.md:32,33` の 6 行。どれも既存の行で、この手番で書いた行の検出は 0 件。
  - `README.md` の 2 行は、逐語のライセンス節の行。
  - `SECURITY.md` と `SUPPORT.md` の行は、差分の hunk（`SECURITY.md` は `@@ -64` と `@@ -81`、`SUPPORT.md` は `@@ -19`）に含まれない。
- `check-dist-readme.sh --write` → EXIT=0。照合 → EXIT=0。

### 14.4 常設の検査の再実行（§14 を書いた後）

| 検査 | EXIT | 最終行 |
|---|---|---|
| `check-artifact-integrity.sh` | 0 | 結果: 違反なし |
| `check-browser-storage-keys.sh` | 0 | 結果: 違反なし |
| `check-completion-report-md-emphasis.sh` | 0 | 結果: 違反なし |
| `check-derived-docs.sh` | 0 | （情報提供型・stdout のみ） |
| `check-doc-inventory.sh` | 0 | 結果: 型に無いファイルなし |
| `check-doc-refs.sh` | 0 | 結果: dead reference なし(例示 8 件は ALLOW 表で除外) |
| `check-enum-sync.sh` | 0 | 結果: ベースラインどおり(増加なし) |
| `check-followup-backlog.sh` | 0 | （情報提供型） |
| `check-import-order.sh` | 0 | 結果: 違反なし |
| `check-instruction-format.sh` | 0 | 結果: 違反なし |
| `check-md-emphasis.sh`（常時走査） | 0 | 結果: 違反なし |
| `check-migration-license.sh` | 0 | 結果: 違反なし |
| `check-progress-log-index.sh` | 0 | 結果: 違反なし |
| `check-public-snapshot.sh` | 0 | 結果: 違反なし |
| `check-stop-discipline.sh` | 0 | 結果: 違反なし |
| `check-third-party-attribution.sh` | 0 | 結果: 違反なし |
| `check-dist-readme.sh` | 0 | アーカイブ名の照合まで ✅ |
| `check-manual-images.sh` | 0 | 違反なし(説明書の図はすべて実在します) |

- 触った面は、ルートの文書・`docs/`・生成物 `README.txt` だけ。**段 (iii)**（Go・Vitest・E2E は回していない）。
- 完了報告を入力に取る 3 本は、この表を書いた後にもう一度回した（コミット前の最終確認）。

## 15. 開発者の追加指示への対応 その 5（2026-09-26・非公開の機能を匂わせる）

| 指示 | 対応 |
|---|---|
| 開発中のところに、その他非公開の機能があることも匂わせる | `README.md`「開発中の機能」の末尾に「ほかにも、まだ公開していない機能をいくつか準備しています」を足した。`README.en.md` には「…and a few more features we have not announced yet」を足した |

- 描画した結果、`README.md`・`README.en.md` とも `<li>` は 39 → 40 個になった。
- `check-md-emphasis.sh README.md README.en.md` の検出は既存の 2 行（逐語のライセンス節）のままで、新しく書いた行の検出は 0 件。
- 完了報告を入力に取る 3 本と、`check-artifact-integrity.sh`・`check-doc-refs.sh` は、この節を書いた後に回して EXIT=0 だった。

## 16. 開発者の追加指示への対応 その 6（2026-09-26・Dependabot alerts の扱い）

| 指示 | 対応 |
|---|---|
| Security の部分に、Dependabot アラートは確認しているが、未使用のコードへの警告は放置している（将来の変更で範囲内に入ったときに見逃さないため）という話を書く | `SECURITY.md` §3「既知の制約」に小節「依存ライブラリの警告（Dependabot alerts）の扱い」を足した。内容は 4 点。(1) 警告は確認している ／ (2) 使っていないコード経路への警告で、現在の使い方では影響しないものは、却下せず開いたままにしている ／ (3) 理由＝将来そのコード経路を使うようになったときに見逃さないため（却下すると再び開く保証が無い）／ (4) 開いている数はそのまま影響を受ける数ではない。影響するものは対処する（時期は約束しない） |

- 事実の出所は `docs/process/public-release-runbook.md` の B-7 と、`followup-backlog` の `dependabot-alerts-kept-open-as-watch`。
- 節番号は変えていない。§1〜§5 は README・`CONTRIBUTING.md`・`SUPPORT.md` から番号で参照されているため、§3 の中の小節として足した。
- 個々の警告（GHSA の番号）は書いていない。数と中身は更新のたびに変わり、書くとすぐに古くなるため。
- `check-md-emphasis.sh SECURITY.md` の検出は `SECURITY.md:78,79` の 2 行だけだった。これは既存の 71,72 行目が、小節の 7 行を足したぶん下へずれたもの。新しく書いた行の検出は 0 件。
- 完了報告を入力に取る 3 本と、`check-artifact-integrity.sh`・`check-doc-refs.sh` は、この節を書いた後に回して EXIT=0 だった。

## 17. 開発者の追加指示への対応 その 7（2026-09-26・意図的に開けている警告の ID を明記）

**経緯**：開発者から「意図的に無視している警告は、CVE や GHSA の ID を明記すべきか。今出ている分は意図的だが、将来は普通に対応できていないものの可能性がある」と問われた。製造は「明記すべき」と答えた（外から『意図的に開けている』と『手が回っていない』を区別できるようにするため）。**§16 の「個々の警告の番号は書いていない」という判断は、これで取り消した。** 古くなる問題は、判断した日・版と見直す条件を列に持たせることで扱う。

**開発者の決定**：`SECURITY.md` に表を足す。`public-release-runbook.md` へ見直しの手順を足すかは、設計伝達レポートに載せる（§4-10）。

**変更**：`SECURITY.md` §3 の小節に、次の 3 点を足した。
- 前置きの一文：「意図的に開いたままにしている警告は次の表に載せる。表に無い開いた警告は、まだ確認・対応できていない可能性がある」
- 表 3 行。列は ID ／ パッケージ ／ 影響しないと判断した理由 ／ 判断した日・版 ／ 見直す条件。
- 「依存の更新で警告が閉じたら、その行は表から外す」の 1 行。

**出所**：3 行の理由は、`docs/process/public-release-runbook.md` の B-7 の記録（2026-09-21）から取った。
- 理由の欄は、VEX の justification（「脆弱なコードが実行経路に無い」）の言い方に寄せた。
- 見直す条件は、B-7 に書かれた「非該当の根拠」が崩れる変更として製造が書いた（**推測**）。

**確認**：
- `markdown-it-py`（CommonMark ＋ table）で `SECURITY.md` を描画した。表は 3 つ（§3 の既知の制約 ／ 本節の警告 ／ ほか）になり、本節の表は 3 行が表として出る。コード外のリテラル `**` は 0。
- `check-md-emphasis.sh SECURITY.md` の検出は `SECURITY.md:88,89` の 2 行。既存の §5 の 2 行（元は 71,72 行目）が下へずれたもので、新しく書いた行の検出は 0 件。
- この節を書いた後に次を回し、すべて EXIT=0 だった。
  - 完了報告を入力に取る 3 本（`check-progress-log-index.sh` ／ `check-completion-report-md-emphasis.sh` ／ `check-doc-inventory.sh`）
  - `check-artifact-integrity.sh` ／ `check-doc-refs.sh` ／ `check-stop-discipline.sh`

## 18. 追補 `D-996`（2026-09-26・`DEVELOPMENT.md` の 3 点と `REUSE.toml` の層）

**指示**（設計卓の追補。逐語の規則はこの 4 点に限って外してよい＝開発者の指示）と対応：

| # | 指示 | 対応 |
|---|---|---|
| 1 | CI 節「赤いときの扱い」3. のリンク切れ | `docs/progress/20260810-ci-baseline-measurement.md` → `docs/progress/phase3/20260810-ci-baseline-measurement.md`（実体を `ls` で確かめた） |
| 2 | 「配布物は単一バイナリにまとまる予定」を公開済みの事実に合わせる | 「Go の `embed` でフロントエンドの成果物を同梱し、配布物は単一バイナリにまとめている(`0.1.0` から Releases で公開)」 |
| 3 | 「受入確認の手順」5. の、すでに無いブロックと「（予定・branch protection 未設定）」の記述を整理する | 5. を「1〜4 が済んだら、job summary の実測値を `docs/progress/progress-log.md` へ追記する」へ縮めた。「初回の受入確認のときに『未検証』の注記と表の『予定』の記述は消しており、いまは無い」の注記を 1 行置いた |
| 4 | `REUSE.toml` で `DEVELOPMENT.md` を層 C（MIT）へ。英語版 2 本は日本語版と同じ層のまま | (2) 層 C の `path` に `"DEVELOPMENT.md"` を足した（理由のコメント付き）。英語版 2 本は既定の層 A のまま |

**確認**：
- 3 の前提として、`.github/` と `DEVELOPMENT.md` に `★★ 未検証 ★★` ／ `branch protection 未設定` を `grep` で探した。当たったのは `DEVELOPMENT.md` の指示文の 2 行だけで、両ワークフローには 0 件だった。
  - 消えた時期は `git log -S` で辿れなかった（クローンが浅い）ため、注記に日付は書いていない。
- 4 の解決を確かめた。REUSE 3.3 の「最後に一致した表を使う」に従い、`REUSE.toml` を Python（`tomllib`）で読んで、各ファイルに最後に一致する表を求めた（`reuse` ツールは環境に無い）。

  | ファイル | 最後に一致する表 | ライセンス |
  |---|---|---|
  | `DEVELOPMENT.md` | (2) 層 C | `MIT` |
  | `README.en.md` ／ `CONTRIBUTING.en.md` | (1) 既定 | `AGPL-3.0-or-later` |
  | `README.md` ／ `CONTRIBUTING.md` | (1) 既定 | `AGPL-3.0-or-later` |

- 常設の検査の全数（`check-artifact-integrity.sh` を 1 本目に 18 本）を回し、すべて EXIT=0 だった。
  - `REUSE.toml` を読む検査（`check-migration-license.sh` ／ `check-third-party-attribution.sh` ／ `check-public-snapshot.sh`）の最終行は、いずれも「結果: 違反なし」。
  - `check-doc-refs.sh` は「dead reference なし」。
- `check-md-emphasis.sh DEVELOPMENT.md` の検出は、§3.6 で報告済みの既存の 5 行（100,101,111,129,130 行目）だけ。本追補で書いた行の検出は 0 件。
- 触った面は、ルートの文書と `REUSE.toml` だけ。**段 (iii)**（Go・Vitest・E2E は回していない）。
- 設計伝達レポートを改訂③とした。ヘッダに改訂の行を足し、§3-1 の 12、§4-2・§4-4 を「解消」へ更新した。
- 完了報告を入力に取る 3 本は、この節を書いた後にもう一度回した（コミット前の最終確認）。
