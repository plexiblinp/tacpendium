# 常設の機械検査（`AGENTS.md` §8 の検査表と読み方）

| 項目 | 内容 |
|------|------|
| 文書ID | RULES-MACHINE-CHECKS |
| 文書種別 | **規約の分冊**（`AGENTS.md` §8 の本文。**正本は本書**。`AGENTS.md` §8 は見出しと 1〜2 行のポインタだけを持つ） |
| バージョン | **1.15.0**（2026-11-28。1.15.0＝`check-doc-refs.sh` ・`check-third-party-attribution.sh` が公開スナップショットの中でだけ manifest の DENY の範囲を「在らなくてよい」と読む ・判定は `check-public-snapshot.sh --snapshot-form` の 1 つ＝改善レーン 束 12・followup `public-repo-pr-checks-seed-data-red`）／ **1.14.0**（2026-11-18。1.14.0＝`check-e2e-watch.sh` を CI の「呼ばれない検査」の段（8 → 9 本）と Stop フックの `web/` の組（4 → 5 本）につないだ＝改善レーン 束 10 追補 A・followup `check-e2e-watch-not-wired`）／ **1.13.0**（2026-11-18。1.13.0＝部品 → 幅の検査の E2E の対応を見る `check-e2e-watch.sh` を足した＝改善レーン 束 10・`D-1372`）／ **1.12.0**（2026-11-18。1.12.0＝CI の「呼ばれない検査 8 本」の段と knip（情報提供）の注記を足した＝改善レーン 束 9・`D-1370`）／ **1.11.0**（2026-11-17。1.11.0＝停止のたびに回る `.claude/hooks/stop-checks.sh` の行を足した＝改善レーン 束 8b の申し送り・`D-1365`）／ **1.10.0**（2026-11-15。1.10.0＝CI の静的検査の job `lint`〔shellcheck ・actionlint ・zizmor〕の注記を足した＝改善レーン 束 8a）／ **1.9.0**（2026-11-10。1.9.0＝Actions の SHA 固定の形を見る `check-actions-sha-pin.sh` を足した＝改善レーン 束 7）／ **1.8.0**（2026-10-24。1.8.0＝ロケールの外の日本語を見張る `check-ui-japanese-literals.sh` を足した＝`M51-01`）／ **1.7.0**（2026-10-24。1.7.0＝CI の秘密情報の検査は手元で回らないため、テストに固定のパスワードを足すサブの手順を足した＝`D-1213`）／ **1.6.0**（2026-10-21。1.6.0＝改善レーン 束 4：`check-md-emphasis.sh` の版の確認（exit 3）／ `check-go-test-count1.sh` の [D] に製造 CLI 3 本と印 `# 悪い例` ／ `check-followup-backlog.sh` の完了の語「閉じた」を各行へ）／ **1.5.0**（2026-10-16。1.5.0＝改善レーン 見直し 1 回目の束：`check-change-number-sync.sh` の行を新設 ／ `check-release-extraneous.sh`（`release.yml`）と `check-go-test-count1.sh`（`pr-checks.yml`）の結線を各行へ ／ 節番号の注記の「754 箇所」を「数百箇所」へ。1.4.0＝2026-10-12・`M53-01`：`app-build-supplychain-check.sh --self-test` の行と、CI の 2 本（依存の脆弱性 ・秘密情報）の注記を足した。1.3.0＝`M52-01`：`check-code-doc-refs.sh` の行と読み方を足し、`check-doc-refs.sh` の行にコードを見ないことを書いた。1.2.0＝2026-10-11・改善レーン 束 3：`check-enum-sync.sh` が見ない値の同期の型の注記を足した。1.1.1＝2026-09-25・`M46-04`：派生資料の行の digest を「索引 ＋ 作業の種類ごとのファイル」へ。1.1.0＝2026-09-23。1.0.0＝2026-09-22） |
| 由来 | 改善レーン 束 C 完了報告 §4-2（段 B＝ルールの分冊。方式＝オンデマンド・ポインタ）／ 開発者決定 2026-09-22（置き場＝`docs/process/rules-*.md`。`docs/rules/` 新設・`AGENTS.md` 内小節・`.claude/rules/` は不採用） |
| **いつ読むか** | **検査を回す前**（1 本目は `scripts/check-artifact-integrity.sh`）・新しい検査を足す前・情報提供型の出力の読み方に迷ったとき。迷ったら回す |
| 節番号 | **`AGENTS.md` §8 の番号は凍結されている**（数百箇所の `CLAUDE.md §N` 参照を壊さないため）。本書へ移しても §8 という呼び方は変わらない |
| 改訂 | 自由改訂（CHANGE 不要の運用文書）。内容を直すときは本書を直す。`AGENTS.md` 側には書き足さない（`E-76`＝同じ情報を 2 か所に持つと必ずドリフトする） |

> **なぜ分冊したか**——`AGENTS.md` は毎ターン全文が文脈に載る。検査表は長く、どの検査を回すかを決める場面にだけ要る。
> **Codex も本書を読める**（普通の相対パス参照。`.claude/rules/` や `web/CLAUDE.md` のように Codex から見えなくなる置き場は避けた＝followup `web-claude-md-codex-invisibility` の型を再生産しない）。

---

規約の多くは機械検査を持つ。迷ったら回す。

| 検査 | 何を見るか |
|------|-----------|
| `scripts/check-artifact-integrity.sh` | 1 本目に回す。 各検査の対照が実際に走った証拠と、派生資料の生成物健全性。**他の検査が緑でも、その緑が信用できるとは限らない** |
| `scripts/check-stop-discipline.sh` | §9 停止規律。§J の必須 5 フィールドと 4 ファイルのマーカー |
| `scripts/check-progress-log-index.sh` | §8 progress-log への追記の欠落 |
| `scripts/check-completion-report-md-emphasis.sh` | 完了報告の閉じない強調チェック手順(`D-775`)が消えていないか。製造 CLI 4 本の `<!-- COMPLETION-REPORT-MD-EMPHASIS -->` ＋ 指示書テンプレート §7.4 の本文。**上 2 本と同じ「マーカーの存在を見る」型である**——`docs/progress/` は常時走査の対象外であり、手順が消えれば誰も見なくなる。テンプレートだけはマーカーを持たない(実測。**一度も入っていない**)**ため本文パターンで見る** |
| `scripts/check-instruction-format.sh` | 指示書の版数一致と禁則表現(playbook §4.1) |
| `scripts/check-playbook-index.sh` | playbook の索引(`design-instruction-playbook.md`)⇄ 本文(`playbook-*.md`)の節番号の対応。本文だけに足した節 ・指す先の無いポインタを赤にする(2026-10-01・followup `playbook-index-body-sync-unchecked`) |
| `scripts/check-doc-refs.sh` | ルール面ファイルの dead file reference。**コードのコメントは見ない**（→ 次の行）。**公開スナップショットの中**（`check-public-snapshot.sh --snapshot-form`＝追跡ファイルに manifest の DENY の当たるものが 0 件）では、DENY の範囲（`docs/seed-data/**` 等）への参照を `SKIP`（出さない範囲）にして件数を出す。開発リポは DENY の範囲を追跡しているので公開の形と判定されず、判定は変わらない（束 12） |
| `scripts/check-code-doc-refs.sh` | コードのコメント・文字列が引く設計書の識別子の指す先が在るか（`M52-01`）。`internal/` ・`cmd/` ・`web/src/` ・`web/e2e/` の `*.go` / `*.ts` / `*.tsx` から `REQ-001` ・`DES-00N` ・`SUPP-001`（ファイルの有無）・その直後の `§X.Y`（見出しの有無）・`CHANGE-NNN`（通知書 ・change-report の有無）・`VAL-…`（`DES-006` の中の有無）・`M…-NN`（指示書の有無）・`M…-RESEARCH-NN` / `M…-DESIGN-NN`（指示書 ・報告 ・引き継ぎ書の有無）を判定し、`D-` ・`E-` ・`SM-` は数だけ出す。**ベースライン固定型**（種類ごと。超えたら赤）。意図して指す先が無い識別子は ALLOW 表（`--list-allow`）。`--self-test` で対照を持つ。回す契機＝分割の波でコードを別ファイルへ移したとき ・コメントに識別子を書いたとき・設計書の見出しを付け替えたとき。**指す先の実在しか見ない**——中身がその実装を述べているか、旧いサブ名の言及が失効していないかは見ない。参照を落としたこと（コメントごと運ばなかった）と、実在する別の識別子への取り違えも見ない（「指す先あり」の件数が減る ・入れ替わるだけで赤にならない。⇒ 移す前後で `--dump`（識別子ごとの件数の TSV。並びは固定）を取り、`diff` で比べる＝`M52-03` 段 0。移すだけなら差 0 が正しく、差は 1 行ずつ理由を書く）（読み方は下の注記） |
| `scripts/check-browser-storage-keys.sh` | §10.X ブラウザストレージ台帳と実装の一致 |
| `scripts/check-third-party-attribution.sh` | **来歴の軸**（`REUSE.toml` の (6)＝第三者が著作権者であるもの）**の宣言が実態と合っているか**。三層は「何の内容か」で切る軸であり「誰の著作物か」では切らない（2026-09-20・`M40-01`）。⇒ 第三者素材は放っておくと既定の層 A へ落ち、`© plexiblinp / AGPL` と宣言される。グロブが 1 件も当たらなくなったら赤（`D-777` の一般形＝ファイルを動かすと宣言が黙って外れ、外れた先が既定なので他の検査は緑のまま）**／ `NOTICE` の帰属の逐語と件数が実態とずれたら赤**（`web/src/components/ui/` にファイルが増えたのに帰属が古い、を捕まえる）。宣言されていない第三者素材が*新しく持ち込まれた*ことは検出できない——そこに oracle は無い。⇒ 人か外部スキャン（SCANOSS）**の仕事である**。**公開スナップショットの中**（`check-public-snapshot.sh --snapshot-form` が真）では、R3 ・R8 のうち **manifest の DENY に文字列で一致するグロブ**（`docs/seed-data/**`）が 0 件に当たるのを `SKIP` にして件数を出す。DENY に無いグロブ ・開発リポでは今までどおり赤（束 12） |
| `scripts/check-enum-sync.sh` | §4 列挙定数の同期(warning・ベースライン固定型)。**`internal/model` の外の値は見ない**——その値の同期の型は下の注記 |
| `scripts/check-import-order.sh` | §4 **import 順**(React → サードパーティ → `@/` → 相対)。**区分の後退**を数える・ベースライン固定型。**`M24-08` が 27 ファイルを静かに規約外にした穴**(`import-order-unchecked`) |
| `scripts/check-ui-japanese-literals.sh` | **ロケールの外の「画面に出る日本語」**（`web/src` のテスト以外の `.ts` / `.tsx` で、コメントの外に日本語の文字がある行）を数える・**ベースライン固定型**（`M51-01`）。既存のロケールの検査（`no-japanese-in-en` 等）はロケールの中しか見ない——直書きは英語を選んでも日本語のまま出るのに、どの検査も赤くならなかった（`M51-RESEARCH-01` §4.4）。減ったときは「少ない」と知らせるだけで、床を下げよとは言わない（下げるのは並走が無い手番＝`D-388`）。画面に出ない日本語（開発用 ・照合用）だけ、行のコメントに `i18n-allow:<理由>` の印を付けて除ける。印で除いた行の件数は毎回出る。**python3 だけで走る**（`web/` の無い設計卓でも自己検査が回る）。`?raw` で読む `web/src` の `.txt` は、許可の表（`TXT_ALLOW`。今は `features/intake/*.ja.txt` の 3 本）に無いものに日本語があれば赤（2026-11-10・改善レーン 束 7） |
| `scripts/check-md-emphasis.sh` | Markdown の**閉じない強調**(`**A（B）**は` の形。**`**` の個数が偶数のまま壊れるため、偶数チェックでは検出できない**)。CommonMark 実装で 1 行ずつ描画して判定・ベースライン固定型。**`docs/progress/` は常時走査の対象外である**——完了報告・レビュー報告は歴史記録として書き換えないため、床だけが上がって誰も直せない状態になっていた。⇒ 書いた本人が、その手番で自分の新規ファイルだけをファイル引数モード(`bash scripts/check-md-emphasis.sh <file>`)で見る(2026-09-07・`D-775`。手順は製造 CLI 4 本と指示書テンプレート §7.4 の `<!-- COMPLETION-REPORT-MD-EMPHASIS -->` にある)。床の値は描画の部品 `markdown-it-py` の版に依存する。⇒ 出力の冒頭に版を出し、既定モードでは版がベースラインを測った版と違えば判定の前に「版が違うので比べられない」で exit 3 として止まる(改善レーン 束 4・2026-10-21。ファイル引数モードは止めない。2.1.0 では同じツリーが 472 行を出す＝同日実測) |
| `scripts/check-derived-docs.sh` | 派生資料(code-facts / docs-map / retrospective-digest〔索引 ＋ 作業の種類ごとのファイル〕/ custom-commands)の鮮度と**源泉の変化量**。**情報提供(常に exit 0)** |
| `scripts/check-doc-inventory.sh` | §10「既存運用の型に無いファイルの新設」。`docs/` の 7 ディレクトリ（handover ・process ・progress ・instructions ・audits ・legal ・release-notes。**正本は同スクリプトの `SCAN_DIRS`**）の直下を走査。**情報提供(常に exit 0)・ベースライン固定型** |
| `scripts/check-release-archive.sh` | 配布アーカイブ(`dist/release/`)の**中身**。正本 `scripts/release-targets.sh` から引いた実行ファイル ／ `README.txt` ／ `manual/tacpendium-readme.html`(サイズ非 0) ／ `manual/images/`(ディレクトリの存在のみ・枚数は見ない) ／ 追加同梱物(`RELEASE_EXTRA_FILES` の全件・パス保持) ／ `.sha256` 照合(在るときだけ)。**「あるべきものが在るか」で見て「それしか無いか」では見ない**。`--self-test` で陽性 6 ・陰性 5 の対照。**`make release-archives` の後に回す**(`dist/release/` が無ければ exit 2・個別の欠落は exit 1)。exe が動くか・README の文面が実態と合うかは見ない |
| `scripts/check-release-extraneous.sh` | 配布アーカイブへの**誤混入**。`check-release-archive.sh` と射程が逆である——同書が「**あるべきものが在るか**で見て**それしか無いか**では見ない」(`D-886`)と明記しているため、**「余計なものが無いか」を見る機械が 1 本も存在しなかった**。⇒ アーカイブ内の各ファイルが正本 `scripts/release-targets.sh` の 4 つ〔`RELEASE_TARGETS` の実行ファイル ／ `RELEASE_README` ／ `RELEASE_MANUAL_SRC` に実体が在る `manual/**` ／ `RELEASE_EXTRA_FILES` の全件〕から**導出できるか**で見る。**枚数でも一覧でも固定していない**——説明書の章や図が増えても緑のまま(`D-886` を壊していない)。除外指定(`RELEASE_MANUAL_EXCLUDE`)の混入と、出所に実体の無い `manual/**` も赤。`--self-test` で陰性 3 ・陽性 5 の対照。`--list` で全エントリの分類を表示。**`make release-archives` の後に回す**(`dist/release/` が無ければ exit 2・誤混入は exit 1)。**中身は見ない**——正規のパスに別物が入っていても気づかない(サイズ・ハッシュは `check-release-archive.sh` の射程)。**空ディレクトリだけの混入は検出しない**(実害が無いため意図的)。2026-10-16 から `release.yml` が配布アーカイブを組んだ直後に回す(SBOM ・attestation ・公開より前＝混入した配布物に署名しない。改善レーン 見直し 1 回目の束。それまでは `followup` の `release-extraneous-check-not-wired` のとおりどこからも呼ばれていなかった)。`make release-archives` からは今も呼ばれない ⇒ 手元で組んだら手で 1 回叩くこと |
| `scripts/check-release-version.sh` | 配布物が**名乗る版**が期待する版(タグ `vX.Y.Z` から `v` を外した `X.Y.Z`)と一致するか(`M49-01`)。linux のアーカイブを展開し、中の実行ファイルを一時の設定・DB・空きポートで起動して `GET /api/health` の `version` を読む。**版の正本はタグ**——`release.yml` がタグから `APP_VERSION` を作って `make build-all` へ渡し、本検査で照合する(SBOM ・attestation ・公開より前)。**windows / darwin は起動しない**(ubuntu で動かないため)。3 レシピが同じ `$(VERSION_LDFLAGS)` を渡していることは `cmd/tacpendium/version_ldflags_test.go` が見る。`--self-test` で陰性 2 ・陽性 5 の対照(応答を返すだけの代用の実行ファイルで、展開 → 起動 → 読む → 比べる の全経路を通す。入口の `v` 付きの期待値の門も通す)。**引数に期待する版が要る**(無ければ exit 2)。⇒ リリース系であり、段 (ii) の全数には含めない。手元では `make build-all APP_VERSION=X.Y.Z` → `bash scripts/build-release-archives.sh` の後に回す。要 `python3` ・`jq` ・`curl` |
| `scripts/check-manual-images.sh` | **リリースの門**(`M36-02`・射程 1)。配布する操作説明書の `img` の参照先が**全数実在するか**。**「PNG が 0 枚でないか」では見ない**——**1 枚でも在れば通ってしまう**(`D-890` の逐語)。⇒ **参照 1 件ごとに実体を見る**。走査は説明書ディレクトリ直下の `*.html` 全数(名前を列挙しない＝`D-886`。**クイックスタートも母集団に入る**)。参照 0 件・`<img` と `src="` の件数不一致・絶対パス・空ファイルも赤。`--self-test` で陰性 3 ・陽性 6 の対照。**`make release-archives` は塞がない**——門は `.github/workflows/release.yml` に在る(**開発中に組めなくなるのを避けるため**＝指示書 §3-2)。**図の中身が正しい画面かは見ない** |
| `scripts/check-dist-readme.sh` | 配布 `README.txt` が正本 `docs/usermanual/dist-readme.txt` から生成した内容と一致するか(既定は照合・`--write` で生成)。2026-09-19(`M36-02`・射程 7)に「`RELEASE_TARGETS` の 1 列目(アーカイブ名)が `README.txt` に全数現れる」を足した——それ以前は「正本の内容が正しいかは見ない」と自ら宣言しており、`M38-03` の改名が実際にその穴を踏んだ(`dist-readme-archive-name-unlinked`)。`--self-test` で陰性 2 ・陽性 2 の対照。**実行ファイル名(2 列目)はまだ機械で結ばれていない**(同じ型の写し。限界へ明記済み) |
| `scripts/generate-release-notes.sh` | **生成器**(`M36-02`・射程 6)。リリースページ本文を組む。SHA-256 の手順は正本 `docs/usermanual/dist-readme.txt` から*抽出*し、アーカイブ名は `scripts/release-targets.sh` から引く——**手で 2 か所に書かない**(`E-76`)。抽出が空振りしたら黙って短い本文を出さず exit 2 で止まる(検証手順の無いリリースページを出さないため)。`M43-06`（`CHANGE-258`）で本文の先頭に「変更点」を置けるようになった——`--changes <ファイル>`（空白だけ・無い・読めないなら止まる）／ `--resolve-changes <タグ>`（`docs/release-notes/<タグ>.md`、rc は本番の版へ落ちる。**名前がタグと一致するものだけを拾う**）。渡さなければ本文は従来と byte 一致。`--self-test` で陰性 9 ・陽性 7 |
| `scripts/check-migration-license.sh` | `migrations/` の**ライセンス宣言の漏れ**（ボード `D-705`）。(1) 直下より深い `.sql` が無い（在ると**黙って未適用**になる）／ (2) `migrations/*.sql` の全数が `REUSE.toml` でちょうど 1 つの層に解決する ／ (3) 凍結表との一致 ／ (4) 内容整合＝**ゲームデータ表へ書くのに `_data_` を持たないマイグレ**（既定の層 A＝AGPL へ落ちる）と、`_data_` を持つのに層 A の表へ書くマイグレを赤にする。`--self-test` で対照を持つ。**マイグレ・seed を足したら回す** |
| `scripts/check-go-test-count1.sh` | **Go のテストの呼び出しが `-count=1` を持つか**（`M45-02`・followup `ci-count1-machine-check`）。`Makefile` のレシピ ／ `.github/workflows/*.yml` ／ Stop フック（`make test-go` を呼ぶこと）／ 手順書（`AGENTS.md`・`rules-commands-and-env.md`・**製造 CLI 3 本**＝`implement_plan.md` ・`implement_plan_full.md` ・`incorporate_plan.md`。改善レーン 束 4）のコード例。**意図して置く悪い例は行末に `# 悪い例` を付けると数えない**（除いた行数は出力に出る）。**外すとキャッシュの緑が混ざり、終了コードでは区別できない**（DES-002 §11.3 の契約 1）。`--self-test` で対照を持つ（陰性 1・陽性 9）。`Makefile`・CI・フックの Go のテストを触ったら回す。2026-10-16 から PR checks（`pr-checks.yml` の `go vet + go build` job＝docs だけの PR でも回る）が毎回回す（改善レーン 見直し 1 回目の束） |
| `scripts/check-actions-sha-pin.sh` | GitHub Actions の外部の `uses:` が 40 桁の SHA ＋ `# v<版>` で固定されているか（2026-11-10・改善レーン 束 7・followup `actions-sha-pin-check-script`）。`.github/workflows/*.yml` のコメントでない `uses:` の行を見る。`./` で始まるローカルの参照は対象外（件数だけ出す）。`docker://` 等の形の外は赤。`--self-test` で対照を持つ。結線＝`pr-checks.yml` の go vet + go build の job（docs だけの PR でも回る）。**形しか見ない**——SHA がその版のタグの指す commit か ・実在するかは見ない（ネットワークを使わない）。**回す契機＝ワークフローの `uses:` を足す ・上げるとき** |
| `scripts/check-e2e-watch.sh` | **部品 → 段 (i) で回す E2E の対応が黙って外れていないか**（2026-11-18・改善レーン 束 10・followup `table-width-specs-in-stage-i`。共有の表の部品を触った `M56-02` ・`M56-05` が幅のはみ出しを段 (ii) で初めて見つけた）。本体は `scripts/e2e-specs-for-files.sh --check`。対応は spec の側の目印 `// @e2e-watch: <グループ>` と、同スクリプトのグループの表（起点の部品 ・目印の床）で持つ。赤＝[R] 起点 ・列の定義のファイルが無い ／ [F] 目印の付いた spec が床（いまは 4）を割る ／ [U] 表に無いグループ名（目印 ・exempt）／ [S] `@e2e-watch` を含むのに形が違う行（コロンが無い ・後ろに語 ・ブロックコメントの中。付けたつもりで外れるのを止める）／ [M] 目印を持つのに幅を測らない ／ [C] 目印の無い spec が表の幅を測る形（`locator("table")` ＋ `scrollWidth`）を持つ（除くなら `// @e2e-watch-exempt: <グループ> <理由>`）。**ベースライン固定型**（床を上げるのは並走の無い手番）。`--self-test` で対照を持つ（陽性 8 ・陰性 11）。監視するのは起点から import で届く `.tsx` と名指しの `.ts` 3 本（`--list`）。**届かないもの（行の中のエディタ ・表を載せるページ）とロケールの文言は見ない**。回す契機＝E2E の spec を足す ・消す ・改名するとき・表の部品を改名 ・移すとき。**結線＝CI の「呼ばれない検査 9 本」の段 ・Stop フックの `web/` が変わったときの組**（束 10 追補 A） |
| `scripts/check-public-snapshot.sh` | 公開スナップショットの**許可リスト**（ボード `D-637`・`scripts/public-snapshot-manifest.txt`）。(1) `git ls-files` の全数が manifest の ALLOW か DENY のどちらかに当たる（**どちらにも当たらない＝未判定は赤**。新種のディレクトリが黙って通らない）／ (2) `--verify-output DIR` で生成物が ALLOW だけから成り DENY を含まないこと。`--self-test` で陽性・陰性の対照。**新しいファイル・ディレクトリを追跡に入れたら回す**。中身は見ない（公開してよいかの判断は manifest の理由列が持つ）。**判定の入口 2 つ**（束 12）＝`--snapshot-form`（追跡ファイルに DENY の当たるものが 0 件なら exit 0＝公開スナップショットの形）／ `--deny-match`（標準入力のパスのうち DENY に当たるものだけを出す）。`check-doc-refs` ・`check-third-party-attribution` が公開リポで DENY の範囲を読み分けるのに使う |
| `scripts/app-build-supplychain-check.sh --self-test` | **依存の既知の脆弱性の判定**（`M53-01`）の自己検査。合成の govulncheck ・`pnpm audit` の JSON で、除外の一覧（`scripts/vuln-exclusions.tsv`）に在る ID だけ → SAFE ／ 無い high → WAIT ／ 一覧に在るが出ていない ID が並ぶ ／ CI のモードで読めない出力 → ERROR、を確かめる。**本体（引数なし）は検査ではなく道具**（`/app_build_check`）であり、CI では `security-vuln.yml` が回す（下の注記） |
| `scripts/check-followup-backlog.sh` | `followup-backlog.md` の表を**ヘッダ単位**で走査し、判定より先に母数、全表の列数・状態列位置、未解決／解決済み／判定不能、列崩れ行を出す。**情報提供型(通常 exit 0)**。`--self-test` で異形表・説明中の完了語・**「【日付 閉じた＝…】」**(改善レーン 束 4 で完了の語に「閉じた」を足した)・未エスケープ `\|` の対照を持つ(**改善レーン 束 B**・2026-09-21。**台帳は一様な表ではない**——その場で書いた走査は 3 回とも違う壊れ方をした＝計測点 `M-215`) |
| `scripts/check-change-number-sync.sh` | **CHANGE の採番の写しの一致**（2026-10-16・改善レーン 見直し 1 回目の束＝見直し報告 §2.2 の型 E。規約〔`D-277` ・`E-114`〕を足しても写しの片方だけを直す誤りが 11 件再発した）。「次に採番する CHANGE」＝registry §1 ・registry §4 更新履歴の先頭行 ・ボード【採番の現在地】・ボード §2.1 の 4 か所と、registry の版＝registry §4 の先頭行 ・ボード【採番の現在地】・ボード §2.4 の 3 か所が一致するか。**各セルは「以下は前回…」より前の最新値だけを読む**。**読めない写しも赤**（書式を変えたら本スクリプトの抽出を直す）。`--show` で読んだ値を表示。`--self-test` で対照を持つ（陰性 1 ・陽性 8）。**見るのは写しどうしの一致だけで、番号が正しいかは見ない**。**採番・版上げをした手番（設計卓）で回す** |
| `.claude/hooks/stop-checks.sh`（**Stop フック**。手で回す検査ではない） | 停止のたびに決まった検査を回し、結果を `tmp/stop-checks-result.md`（追跡しない）に書く（2026-11-16・改善レーン 束 8b・監査 T1。`.claude/settings.json` の Stop に登録済み＝開発者が当てて実機で確かめた）。回す検査は、常に 9 本（`check-artifact-integrity` ・`check-md-emphasis` ・`check-progress-log-index` ・`check-doc-refs` ・`check-code-doc-refs` ・`check-stop-discipline` ・`check-completion-report-md-emphasis` ・`check-go-test-count1` ・`check-public-snapshot`）＋ `web/` が変わったとき 5 本（`check-import-order` ・`check-enum-sync` ・`check-browser-storage-keys` ・`check-ui-japanese-literals` ・`check-e2e-watch`〔束 10 追補 A〕）＋ `migrations/` ・`REUSE.toml` が変わったとき 2 本（`check-migration-license` ・`check-third-party-attribution`）。**赤で差し戻すのは、手元の仕事がある**（作業ツリーが dirty か、上流へ送っていないコミットがある）**ときだけ**。読み取りだけのセッションは閉じ込めず知らせるだけ。**同じ停止の連鎖で連続 3 回差し戻したら打ち切る**（新しいターンでは 1 から数え直す）。EXIT=2（前提の不在）と時間切れは止めない。設計卓の武装中は回らない。⇒ 本表の検査の代わりにはならない。 成果物を作ったら、本表の検査を自分で回す。Codex の Stop には足していない（束 8b の完了報告 §H）。自己検査＝`bash .claude/hooks/stop-checks.sh --self-test` |

> `check-derived-docs.sh` は本表に載っていなかった(2026-08-11 是正)。その結果、回すきっかけが「マイルストーン境界の起動キット生成」だけになっていた——M18/M19/M14 残りを並列で進めた期間は境界が来ず、派生資料が長期間止まって設計卓が「完全に陳腐化した」と誤解し、資料を使わなくなる実害が出た。
>
> 「源泉が新しい」は資料が丸ごと無効という意味ではない。 同スクリプトは**変化量**(例 `10 / 875 件(1%)`)を出す。小さければ**変わった領域だけ実物で確認し、他の節はそのまま使う**。生成日だけを見て捨てると、`code-facts` を引かずに想定で書く状態へ逆戻りする(retrospective-log §1 パターン A/C = 最頻出ミス)。
>
> `code-facts.md` は設計卓の武装中には再生成できない(実装ソースが作業ツリーに無いため。`generate-code-facts.sh` が **exit 2 で停止し、上書きしない**)。再生成が要るときは武装していないセッション(製造・改善)か開発者へ回す。`docs-map` は `docs/` のみを読むので武装中でも再生成できる。

> **`check-doc-inventory.sh` の読み方**(2026-08-13 新設)。出力は違反の宣言ではなく「新種のファイルが増えた」通知である。 型に合っていることは「置いてよい」の証明ではない——**新種を見つけるための床**にすぎない。
>
> 例外表(EXCEPT)へ足して黙らせるのは、開発者の承認を得たときだけにすること。 検査を通すために足すと、本検査は存在しないのと同じになる。**「運用として定着した型」だけを TYPES へ昇格させる**(1 回きりの資料を型にすると、以後は何も検出しなくなる)。
>
> **orphan(参照ゼロ)検出は採らなかった**。滞留していたファイルはいずれも複数箇所から参照されており、**参照元が「これは消す予定」という行だった**。参照されている ≠ 生きている。

> CI の検査 2 本（`M53-01`・2026-10-12）。本表の `scripts/check-*.sh` とは別に、GitHub Actions が回す。
>
> | ワークフロー | いつ | 何を見るか |
> |---|---|---|
> | `.github/workflows/security-vuln.yml` | 依存の 4 ファイル（`go.mod` ・`go.sum` ・`web/package.json` ・`web/pnpm-lock.yaml`）と検査そのもの（同ファイル ・判定のスクリプト ・除外の一覧）を変える PR ／ 手動 ／ 週 1（`tacpendium` だけ。`combomgr` では skipped） ／ `release.yml` のリリース前のゲート | govulncheck ＋ `pnpm audit`。判定は `scripts/app-build-supplychain-check.sh`（`APP_CHECK_CI=1`＝検査を実行できなければ赤）。除外の一覧の読み方は `docs/process/rules-dependency-policy.md`「容認している既知の勧告」 |
> | `.github/workflows/secret-scan.yml` | **すべての PR**（docs だけの PR も）／ 手動 | betterleaks でチェックアウトしたツリー（履歴は見ない）。抑制は `.github/betterleaks.toml`（**パス ＋ 規則**。規則ごとは止めない） |
>
> **どちらも必須の check ではない**（赤でもマージは止まらない＝開発者の運用。`PR checks` の「要所でオン」〔`D-1118`〕とは独立に動く）。赤を見たら、除外 ・抑制へ足して黙らせる前に、本物かを確かめる。 足すときは理由と見直す契機を 1 行ごとに書く。
>
> **secret scan は手元で回らない**（betterleaks は devContainer に入っていない。**入れない＝開発者の決定・`D-1214`**。2026-10-24・`M53-03` の PR で赤＝`D-1213`）。⇒ テストにパスワード ・鍵の形の固定値を書いたサブは、同じ手番で `.github/betterleaks.toml` の「Go の認証のテストの固定値」のブロックへそのファイルのパスを足し、完了報告に書く。 抑制は**パス ＋ `generic-password` だけ**にする（PAT 等の別の規則は止めない）。本物の値をテストに書かない。 `generic-password` に当たる名前（`password` ・`secret` 等の変数への文字列の代入）を避けられるなら、それが一番安い。

> CI の静的検査の job `lint`（2026-11-15・改善レーン 束 8a。`D-1327` Q1 ・Q2 ／ `D-1330`）。`.github/workflows/pr-checks.yml` の 1 job ・3 step。本表の `scripts/check-*.sh` とは別に回る。
>
> | step | 何を見るか | 赤の閾値 | 除外の置き場 |
> |---|---|---|---|
> | shellcheck 0.11.0 | `git ls-files` の `scripts/*.sh`（下の階層も）・`.claude/hooks/*.sh` ・`.codex/*.sh` | **`-S warning` 以上**（info ・style は出さない）。**対象 0 本も赤** | 行の注記 `# shellcheck disable=SCxxxx` ＋ 理由（`.shellcheckrc` は置かない）。**例外＝source される定数ファイル**（`scripts/release-targets.sh`）はファイル冒頭の 1 行で SC2034 を全体に抑える |
> | actionlint 1.7.12 | `.github/workflows/*.yml` の構文 ・式 ・`run:` の中（同じ shellcheck で） | 指摘 1 件で赤 | 無し（今は 0 件） |
> | zizmor 1.32.0 | 同じワークフローのセキュリティの型（`--offline`。テンプレート注入 ・キャッシュ汚染 ・資格情報の残り 等） | 既定の persona の指摘 1 件で赤 | `.github/zizmor.yml`（1 行ごとに理由と見直す契機） |
>
> - **docs だけの PR でも走る**（`docs_only` で飛ばさない）。main の run は他の job と同じく公開リポだけ。版 ・sha256 は job の `env` が正本（選定の記録は `rules-dependency-policy.md`「開発の道具」）。
> - **手元で回すときは同じ版を一時領域に取る**（devContainer には入っていない＝followup `shellcheck-not-in-devcontainer`）。コマンドは job の `run:` をそのまま使う。
> - shellcheck は `pipefail` の下の `printf … | grep -q`（SIGPIPE）の型を拾わない（2026-11-11 の試用 §2-5）。その型はフックの `--self-test` の長い入力のケースが見る（`design-desk-guard.sh` ・`stop-test.sh`〔束 9 で `--self-test` を新設〕）。

> CI の「呼ばれない検査 9 本」の段（2026-11-18・改善レーン 束 9。followup `checks-ci-one-stage`・監査 C8・`D-1370`。9 本目の `check-e2e-watch` は束 10 追補 A で足した）。`.github/workflows/pr-checks.yml` の job `go-vet-build` の最後の 2 step（前提 ＋ 9 本。go build ・Windows の後に置き `!cancelled()` で回す＝前の step の赤と互いを隠さない）。**赤で止める**（開発者の決定）。
>
> | 項目 | 内容 |
> |---|---|
> | 対象 | `check-code-doc-refs` ・`check-doc-refs` ・`check-public-snapshot` ・`check-import-order` ・`check-browser-storage-keys` ・`check-ui-japanese-literals` ・`check-migration-license` ・`check-third-party-attribution` ・`check-e2e-watch`（本表の各行） |
> | 赤の閾値 | どれかの **EXIT が 0 でない**（**2＝前提の道具の不在＝未実行も赤**）。1 本が赤でも残りを回し、最後にまとめて落とす。job summary に 9 本の EXIT と ms |
> | 前提の道具 | python3 3.11 以上（`tomllib`）だけ。前の step で確かめる（ubuntu-24.04 は 3.12）。markdown-it-py ・reuse は 9 本のどれも要らない（`check-e2e-watch` は python3 の標準ライブラリだけ） |
> | いつ | **docs だけの PR でも走る**（`go-vet-build` は `docs_only` で飛ばない。`doc-refs` ・`code-doc-refs` は文書の参照を見る）。main の run は他の job と同じく公開リポだけ |
> | 時間 | 手元の実測で 9 本の合計 約 2.6 秒（2026-11-18・束 10 追補 A。ワークフローの `run:` を切り出して回した各本の ms の和。うち `check-e2e-watch` は 0.1 秒弱） |
>
> - **Stop フックと重なる**——9 本はすべて `.claude/hooks/stop-checks.sh` も回す（常に回す 9 本のうち 3 本＝`code-doc-refs` ・`doc-refs` ・`public-snapshot` ／ `web/` が変わったとき 4 本＝`import-order` ・`browser-storage-keys` ・`ui-japanese-literals` ・`e2e-watch` ／ `migrations/` ・`REUSE.toml` が変わったとき 2 本＝`migration-license` ・`third-party-attribution`）。⇒ 手元（停止のたび）と CI（PR ごと）の両方で回る。CI の段は、手元で回し忘れた ・Stop フックが条件で飛ばした（例＝`web/` を変えずに台帳だけを変えた）ときの受け皿である。
> - 並列のレーンは、マージの前に 9 本を手元で回す（`E-965`）。コマンドは step の `run:` の配列のとおり。

> CI の knip（情報提供。2026-11-18・改善レーン 束 9・followup `knip-continue-decision`）。`pr-checks.yml` の job `web-test` の 1 step（`pnpm install` の後）。**赤にしない**（指摘ありも緑。件数と全文は job summary ／ 回せなければ「未実行」と書いて緑）。半年ほど見て赤にするかを決める（`D-1359`）。docs だけの PR では job ごと飛ぶ。
>
> - 設定は `web/knip.json`。抑えている型＝`entry` に `public/theme-init.js`（vite のプラグインが差し込む）・`e2e/support/fake-github.mjs`（`playwright.config.ts` が文字列で起動）／ `ignoreBinaries` に `setpriv`（OS のコマンド）／ `ignoreIssues` で `src/components/ui/**`（shadcn/ui の生成物の API の面）・`e2e/support/**`（spec から使う道具の面）・`src/constants/**`（Go の同期テストが `os.ReadFile` で読む写し）の export ・型だけ（**使われないファイル ・依存は引き続き出る**。`ignore` にしないのはこのため）／ `ignoreExportsUsedInFile`（同じファイルの中では使う export。束 8a の G1）。
> - 決着の時点（束 9）の残り 12 件＝使われない再 export 9 ・どこからも呼ばれない 1（`pngToPdf`）・使われない API 型の写し 1（`MaterializeRequest`）・誤検出 1（型で主張するための export `KeyboardTargetsAreDisjoint`）。**誤検出 1/12 ≒ 8%**、2 秒弱。内訳は束 9 の完了報告。
> - 増えた行を見るときは、上の型のどれかに当たるかを先に見る。当たれば設定を直す（理由を 1 行添える）。当たらなければ本物の候補である。

> `check-code-doc-refs.sh` が赤になったときの読み方（2026-10-12・`M52-01`）。`bash scripts/check-code-doc-refs.sh --list` で増えた行を出す。
> (1) その識別子が移動元の diff で消えた行に在れば **運んだときの打ち損じ ・指す先の無い識別子への取り違え**——移した先のコメントを直す。(2) 指す先（指示書 ・見出し ・通知書）が消えた ・番号が替わったなら **指す先が消えた**——`git log -S '<識別子>' -- docs/` で行き先を確かめて参照を直す。
> (3) 意図して指す先が無い（欠番の注記 ・テストの架空の値）なら ALLOW 表へ理由付きで足す。黙らせるために足さない。 減ったら `BASELINE` を下げる。

> **`check-enum-sync.sh` が見ない値の同期**（2026-10-11 追加＝改善レーン 束 3・followup `enum-sync-rule-for-non-model-values`。**実装する側の規則**。指示書を書く側は playbook §4.8.4）。
> 同検査が拾うのは `internal/model/` の列挙的文字列定数だけである。 `internal/model` の外に在る値——**非公開の map ・数値の表 ・サービス層のコード値**——をフロント(`web/src/constants/`)へ写すときは、正本の側(Go)のテストが写しのファイルを `os.ReadFile` で読み、値を突き合わせる。
>
> - **前例**: `internal/service/appupdate/failurekind_sync_test.go`(`FailureKind` ⇄ `app-update.ts`。最初の例)／ `internal/service/validation/val_code_sync_test.go`(VAL コード ⇄ `api-error.ts`。`M45-04`)。`internal/model/position_sync_test.go`(位置の帯 ⇄ `position.ts`。`M45-04`)は `internal/model` の中に在るが、数値の表であり `check-enum-sync.sh` の対象外なので同じ型を使っている。
> - 0 件で緑にしない。 写しを正規表現で読むなら、読めた件数が正本の件数と一致することを主張する(読み方が壊れて 0 件になったときに赤になる＝`position_sync_test.go` の形)。
> - テストは正本の側に置く。 正本を直した人のテストが赤くなるため、写しの直し漏れが正本の変更と同じ手番で見つかる。
> - 本規則を `.claude/rules/enum-sync.md` だけに書かない——Codex から見えない(`AGENTS.md` §13)。正本は本注記である。

---

> **本表の行数・検査の本数を文書に書かない**（`M46-02`）。**書いた数は検査が増えるたびに古くなる**——`AGENTS.md` §8 と本書が書いていた本数・行数は、`check-migration-license.sh`・`check-public-snapshot.sh` が表から落ちたまま、当時の `scripts/check-*.sh` の実数とずれていた（followup `machine-check-count-mismatch-three-places`）。⇒ 数が要るときは `ls scripts/check-*.sh | wc -l` で数える。

> **検査の棚卸しの手番**（2026-10-04 追加＝followup `no-periodic-lesson-lint-review`）。検査は足されるばかりで、外す手番が無い。 呼ばれていない検査 ・ベースラインが実態と乖離した検査 ・例外表の滞留は、**プロセス見直しの手番で候補として挙げる**（見る先の表と契機は `docs/process/20261004-process-review-cadence.md` §1 ・§2。2026-10-05 開発者が決定）。**外す判断は開発者の手番**（`D-196`）。

*以上。配置 `docs/process/rules-machine-checks.md`。正本は本書。`AGENTS.md` §8「常設の機械検査（まとめ）」はポインタ。*
