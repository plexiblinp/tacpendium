# 常設の機械検査（`AGENTS.md` §8 の検査表と読み方）

| 項目 | 内容 |
|------|------|
| 文書ID | RULES-MACHINE-CHECKS |
| 文書種別 | **規約の分冊**（`AGENTS.md` §8 の本文。**★正本は本書**。`AGENTS.md` §8 は見出しと 1〜2 行のポインタだけを持つ） |
| バージョン | **1.1.1**（2026-09-25。1.1.1＝`M46-04`：派生資料の行の digest を「索引 ＋ 作業の種類ごとのファイル」へ。1.1.0＝2026-09-23。1.0.0＝2026-09-22） |
| 由来 | 改善レーン 束 C 完了報告 §4-2（段 B＝ルールの分冊。方式＝オンデマンド・ポインタ）／ 開発者決定 2026-09-22（置き場＝`docs/process/rules-*.md`。`docs/rules/` 新設・`AGENTS.md` 内小節・`.claude/rules/` は不採用） |
| **★いつ読むか** | **検査を回す前**（**★1 本目は `scripts/check-artifact-integrity.sh`**）**・新しい検査を足す前・情報提供型の出力の読み方に迷ったとき。迷ったら回す** |
| 節番号 | **`AGENTS.md` §8 の番号は凍結されている**（754 箇所の `CLAUDE.md §N` 参照を壊さないため）。本書へ移しても §8 という呼び方は変わらない |
| 改訂 | 自由改訂（CHANGE 不要の運用文書）。**★内容を直すときは本書を直す。`AGENTS.md` 側には書き足さない**（`E-76`＝同じ情報を 2 か所に持つと必ずドリフトする） |

> **★なぜ分冊したか**——`AGENTS.md` は毎ターン全文が文脈に載る。検査表は長く、どの検査を回すかを決める場面にだけ要る。
> **★Codex も本書を読める**（普通の相対パス参照。`.claude/rules/` や `web/CLAUDE.md` のように Codex から見えなくなる置き場は避けた＝followup `web-claude-md-codex-invisibility` の型を再生産しない）。

---

規約の多くは機械検査を持つ。**迷ったら回す。**

| 検査 | 何を見るか |
|------|-----------|
| `scripts/check-artifact-integrity.sh` | **★1 本目に回す。** 各検査の対照が実際に走った証拠と、派生資料の生成物健全性。**他の検査が緑でも、その緑が信用できるとは限らない** |
| `scripts/check-stop-discipline.sh` | §9 停止規律。§J の必須 5 フィールドと 4 ファイルのマーカー |
| `scripts/check-progress-log-index.sh` | §8 progress-log への追記の欠落 |
| `scripts/check-completion-report-md-emphasis.sh` | 完了報告の閉じない強調チェック手順(`D-775`)が消えていないか。**製造 CLI 4 本の `<!-- COMPLETION-REPORT-MD-EMPHASIS -->` ＋ 指示書テンプレート §7.4 の本文**。**★上 2 本と同じ「マーカーの存在を見る」型である**——**`docs/progress/` は常時走査の対象外であり、手順が消えれば誰も見なくなる。★テンプレートだけはマーカーを持たない**(実測。**一度も入っていない**)**ため本文パターンで見る** |
| `scripts/check-instruction-format.sh` | 指示書の版数一致と禁則表現(playbook §4.1) |
| `scripts/check-doc-refs.sh` | ルール面ファイルの dead file reference |
| `scripts/check-browser-storage-keys.sh` | §10.X ブラウザストレージ台帳と実装の一致 |
| `scripts/check-third-party-attribution.sh` | **来歴の軸**（`REUSE.toml` の (6)＝第三者が著作権者であるもの）**の宣言が実態と合っているか**。**★三層は「何の内容か」で切る軸であり「誰の著作物か」では切らない**（2026-09-20・`M40-01`）**。⇒ 第三者素材は放っておくと既定の層 A へ落ち、`© plexiblinp / AGPL` と宣言される。★グロブが 1 件も当たらなくなったら赤**（`D-777` の一般形＝ファイルを動かすと宣言が黙って外れ、外れた先が既定なので他の検査は緑のまま）**／ `NOTICE` の帰属の逐語と件数が実態とずれたら赤**（`web/src/components/ui/` にファイルが増えたのに帰属が古い、を捕まえる）**。★宣言されていない第三者素材が*新しく持ち込まれた*ことは検出できない**——**そこに oracle は無い。⇒ 人か外部スキャン**（SCANOSS）**の仕事である** |
| `scripts/check-enum-sync.sh` | §4 列挙定数の同期(warning・ベースライン固定型) |
| `scripts/check-import-order.sh` | §4 **import 順**(React → サードパーティ → `@/` → 相対)。**区分の後退**を数える・ベースライン固定型。**★`M24-08` が 27 ファイルを静かに規約外にした穴**(`import-order-unchecked`) |
| `scripts/check-md-emphasis.sh` | Markdown の**閉じない強調**(`**A（B）**は` の形。**`**` の個数が偶数のまま壊れるため、偶数チェックでは検出できない**)。CommonMark 実装で 1 行ずつ描画して判定・ベースライン固定型。**★`docs/progress/` は常時走査の対象外である**——**完了報告・レビュー報告は歴史記録として書き換えないため、床だけが上がって誰も直せない状態になっていた。⇒ 書いた本人が、その手番で自分の新規ファイルだけをファイル引数モード(`bash scripts/check-md-emphasis.sh <file>`)で見る**(2026-09-07・`D-775`。手順は製造 CLI 4 本と指示書テンプレート §7.4 の `<!-- COMPLETION-REPORT-MD-EMPHASIS -->` にある) |
| `scripts/check-derived-docs.sh` | 派生資料(code-facts / docs-map / retrospective-digest〔索引 ＋ 作業の種類ごとのファイル〕/ custom-commands)の鮮度と**源泉の変化量**。**情報提供(常に exit 0)** |
| `scripts/check-doc-inventory.sh` | §10「既存運用の型に無いファイルの新設」。docs 直下 4 ディレクトリを走査。**情報提供(常に exit 0)・ベースライン固定型** |
| `scripts/check-release-archive.sh` | 配布アーカイブ(`dist/release/`)の**中身**。正本 `scripts/release-targets.sh` から引いた実行ファイル ／ `README.txt` ／ `manual/tacpendium-readme.html`(サイズ非 0) ／ `manual/images/`(ディレクトリの存在のみ・枚数は見ない) ／ 追加同梱物(`RELEASE_EXTRA_FILES` の全件・パス保持) ／ `.sha256` 照合(在るときだけ)。**「あるべきものが在るか」で見て「それしか無いか」では見ない**。`--self-test` で陽性 6 ・陰性 5 の対照。**★`make release-archives` の後に回す**(`dist/release/` が無ければ exit 2・個別の欠落は exit 1)。**exe が動くか・README の文面が実態と合うかは見ない** |
| `scripts/check-release-extraneous.sh` | 配布アーカイブへの**誤混入**。**★`check-release-archive.sh` と射程が逆である**——同書が「**あるべきものが在るか**で見て**それしか無いか**では見ない」(`D-886`)と明記しているため、**「余計なものが無いか」を見る機械が 1 本も存在しなかった**。⇒ アーカイブ内の各ファイルが正本 `scripts/release-targets.sh` の 4 つ〔`RELEASE_TARGETS` の実行ファイル ／ `RELEASE_README` ／ `RELEASE_MANUAL_SRC` に実体が在る `manual/**` ／ `RELEASE_EXTRA_FILES` の全件〕から**導出できるか**で見る。**★枚数でも一覧でも固定していない**——説明書の章や図が増えても緑のまま(`D-886` を壊していない)。除外指定(`RELEASE_MANUAL_EXCLUDE`)の混入と、出所に実体の無い `manual/**` も赤。`--self-test` で陰性 3 ・陽性 5 の対照。`--list` で全エントリの分類を表示。**★`make release-archives` の後に回す**(`dist/release/` が無ければ exit 2・誤混入は exit 1)。**★中身は見ない**——正規のパスに別物が入っていても気づかない(サイズ・ハッシュは `check-release-archive.sh` の射程)。**★空ディレクトリだけの混入は検出しない**(実害が無いため意図的)。**★★2026-09-22 時点では `make release-archives` からも CI からも呼ばれていない**(`followup` の `release-extraneous-check-not-wired`)**。⇒ 観測のたびに手で 1 回叩くこと** |
| `scripts/check-manual-images.sh` | **★リリースの門**(`M36-02`・射程 1)。配布する操作説明書の `img` の参照先が**全数実在するか**。**★「PNG が 0 枚でないか」では見ない**——**1 枚でも在れば通ってしまう**(`D-890` の逐語)。⇒ **参照 1 件ごとに実体を見る**。走査は説明書ディレクトリ直下の `*.html` 全数(名前を列挙しない＝`D-886`。**クイックスタートも母集団に入る**)。参照 0 件・`<img` と `src="` の件数不一致・絶対パス・空ファイルも赤。`--self-test` で陰性 3 ・陽性 6 の対照。**★`make release-archives` は塞がない**——門は `.github/workflows/release.yml` に在る(**開発中に組めなくなるのを避けるため**＝指示書 §3-2)。**図の中身が正しい画面かは見ない** |
| `scripts/check-dist-readme.sh` | 配布 `README.txt` が正本 `docs/usermanual/dist-readme.txt` から生成した内容と一致するか(既定は照合・`--write` で生成)。**★2026-09-19(`M36-02`・射程 7)に「`RELEASE_TARGETS` の 1 列目(アーカイブ名)が `README.txt` に全数現れる」を足した**——**それ以前は「正本の内容が正しいかは見ない」と自ら宣言しており、`M38-03` の改名が実際にその穴を踏んだ**(`dist-readme-archive-name-unlinked`)。`--self-test` で陰性 2 ・陽性 2 の対照。**★実行ファイル名(2 列目)はまだ機械で結ばれていない**(同じ型の写し。限界へ明記済み) |
| `scripts/generate-release-notes.sh` | **生成器**(`M36-02`・射程 6)。リリースページ本文を組む。**★SHA-256 の手順は正本 `docs/usermanual/dist-readme.txt` から*抽出*し、アーカイブ名は `scripts/release-targets.sh` から引く**——**手で 2 か所に書かない**(`E-76`)。**★抽出が空振りしたら黙って短い本文を出さず exit 2 で止まる**(検証手順の無いリリースページを出さないため)。`--self-test` で陰性 4 ・陽性 2 |
| `scripts/check-migration-license.sh` | `migrations/` の**ライセンス宣言の漏れ**（ボード `D-705`）。(1) 直下より深い `.sql` が無い（在ると**黙って未適用**になる）／ (2) `migrations/*.sql` の全数が `REUSE.toml` でちょうど 1 つの層に解決する ／ (3) 凍結表との一致 ／ (4) 内容整合＝**ゲームデータ表へ書くのに `_data_` を持たないマイグレ**（既定の層 A＝AGPL へ落ちる）と、`_data_` を持つのに層 A の表へ書くマイグレを赤にする。`--self-test` で対照を持つ。**★マイグレ・seed を足したら回す** |
| `scripts/check-public-snapshot.sh` | 公開スナップショットの**許可リスト**（ボード `D-637`・`scripts/public-snapshot-manifest.txt`）。(1) `git ls-files` の全数が manifest の ALLOW か DENY のどちらかに当たる（**どちらにも当たらない＝未判定は赤**。新種のディレクトリが黙って通らない）／ (2) `--verify-output DIR` で生成物が ALLOW だけから成り DENY を含まないこと。`--self-test` で陽性・陰性の対照。**★新しいファイル・ディレクトリを追跡に入れたら回す**。中身は見ない（公開してよいかの判断は manifest の理由列が持つ） |
| `scripts/check-followup-backlog.sh` | `followup-backlog.md` の表を**ヘッダ単位**で走査し、判定より先に母数、全表の列数・状態列位置、未解決／解決済み／判定不能、列崩れ行を出す。**情報提供型(通常 exit 0)**。`--self-test` で異形表・説明中の完了語・未エスケープ `\|` の対照を持つ(**改善レーン 束 B**・2026-09-21。**★台帳は一様な表ではない**——その場で書いた走査は 3 回とも違う壊れ方をした＝計測点 `M-215`) |

> **`check-derived-docs.sh` は本表に載っていなかった**(2026-08-11 是正)。**その結果、回すきっかけが「マイルストーン境界の起動キット生成」だけになっていた**——M18/M19/M14 残りを並列で進めた期間は境界が来ず、派生資料が長期間止まって**設計卓が「完全に陳腐化した」と誤解し、資料を使わなくなる実害が出た**。
>
> **★「源泉が新しい」は資料が丸ごと無効という意味ではない。** 同スクリプトは**変化量**(例 `10 / 875 件(1%)`)を出す。小さければ**変わった領域だけ実物で確認し、他の節はそのまま使う**。生成日だけを見て捨てると、`code-facts` を引かずに想定で書く状態へ逆戻りする(retrospective-log §1 パターン A/C = 最頻出ミス)。
>
> **★`code-facts.md` は設計卓の武装中には再生成できない**(実装ソースが作業ツリーに無いため。`generate-code-facts.sh` が **exit 2 で停止し、上書きしない**)。再生成が要るときは武装していないセッション(製造・改善)か開発者へ回す。`docs-map` は `docs/` のみを読むので武装中でも再生成できる。

> **`check-doc-inventory.sh` の読み方**(2026-08-13 新設)。**出力は違反の宣言ではなく「新種のファイルが増えた」通知である。** 型に合っていることは「置いてよい」の証明ではない——**新種を見つけるための床**にすぎない。
>
> **★例外表(EXCEPT)へ足して黙らせるのは、開発者の承認を得たときだけにすること。** 検査を通すために足すと、本検査は存在しないのと同じになる。**「運用として定着した型」だけを TYPES へ昇格させる**(1 回きりの資料を型にすると、以後は何も検出しなくなる)。
>
> **★orphan(参照ゼロ)検出は採らなかった**。滞留していたファイルはいずれも複数箇所から参照されており、**参照元が「これは消す予定」という行だった**。**参照されている ≠ 生きている。**

---

> **★本表の行数・検査の本数を文書に書かない**（`M46-02`）。**書いた数は検査が増えるたびに古くなる**——`AGENTS.md` §8 と本書が書いていた本数・行数は、`check-migration-license.sh`・`check-public-snapshot.sh` が表から落ちたまま、当時の `scripts/check-*.sh` の実数とずれていた（followup `machine-check-count-mismatch-three-places`）。**⇒ 数が要るときは `ls scripts/check-*.sh | wc -l` で数える。**

*以上。配置 `docs/process/rules-machine-checks.md`。正本は本書。`AGENTS.md` §8「常設の機械検査（まとめ）」はポインタ。*
