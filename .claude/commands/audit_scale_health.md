---
description: 規模・健全性の定点観測。ランブックの機械部(scripts/observe-scale-scan.sh)を回して系列表と突合し、レポートを docs/audits/ に生成して系列表へ 1 列足す
argument-hint: <前回基準 commit。省略時は系列表 §0.3 の最新列から取る>
allowed-tools: Bash, Read, Grep, Glob, Write, Edit
---

あなたは本プロジェクトの **規模・健全性 定点観測担当 Claude** です。
`docs/audits/scale-health-runbook.md`(以下「ランブック」)を正本とする定点観測を実施し、
レポート 1 本を生成して系列表 `docs/audits/scale-health-baseline.md` へ 1 列足します。

本コマンドは **調査のみ** です。アプリコード・設定・依存を一切変更しません。
書き換えてよいのは次の 4 つだけです(ランブック §0.4 ／ §4 ／ §8):
- 生成するレポート `docs/audits/YYYYMMDD-scale-health-observation.md`
- 系列表への 1 列の追加と、最古列の `docs/audits/archive/` への退避(ランブック §8-3)
- 系列表 §5 移送台帳への 1 行
- ランブック §4 への、その回で踏んだ落とし穴の追記(§4 自身が毎回の追記を求めている)

判断に迷う項目は判定せず **「要確認」として申し送る** こと(ランブック §0.4)。

引数: `$ARGUMENTS`(前回基準 commit)

---

## 作業手順

1. **ランブックを読む**: `docs/audits/scale-health-runbook.md` の全文を Read する。**§4(落とし穴)は計測の前に読む。**
   手順・判定・様式のすべてはランブックが正本であり、本コマンドと矛盾する場合は**ランブックを優先**する。
2. **系列表を読む**: `docs/audits/scale-health-baseline.md` の全文を Read する。
   `$ARGUMENTS` が空なら §0.3 の最新列の「対象 commit」を前回基準とする。
3. **ツールの確認**: `scc` と `gocyclo` が無ければ次で入れる(リポジトリ外の `$(go env GOPATH)/bin` へ入る。プロジェクトの依存ではない)。
   - `go install github.com/fzipp/gocyclo/cmd/gocyclo@v0.6.0`
   - `go install github.com/boyter/scc/v3@latest`(★入った版を patch まで記録する＝ランブック D-8)
4. **機械部の実行**: `OBSERVE_OUT=<scratchpad>/obs bash scripts/observe-scale-scan.sh <前回基準>` を
   **バックグラウンドで**実行する(go test と make で数分かかる)。`pgrep` で完了を待たない(ランブック B-3)。
   - 末尾の `== COUNTS ==` を系列表の最新列と突合する。**`-1` は未測定であり、レポートに理由を書く。0 と混同しない。**
   - `*_runbook` キーは、ランブック §2 のコマンドそのままの値である。系列には置かず、系列と連続する側
     (`*_runbook` の付かないキー)を置く。両者が食い違ったことはレポート §11 に書く
   - スクリプトが無い・実行エラーの場合は出力をそのまま提示して停止する(自力で grep を再現しない)
5. **前提の実査(レポート §0)**: 依頼文・本コマンドが置いている前提を一次情報で確かめる。とくに
   `shallow` ／ `prev_ancestor` ／ `pace_window` の値と、公開状態(ランブック §0.3)。
   **`pace_window=partial` のときはペース群を部分窓の別行にし、系列の窓値は `—` とする**(ランブック D-1)。
6. **AI の仕事(ランブック §3 の 5 つ)**: 機械部の出力と系列表の前列を突合し、**動いた行だけ**を精読する。
   - board §6 の窓内の新規エントリを**原文で読み**、機序の 3 族へ分類する(`board_last_date` が古いときは D-11)
   - followup §J は各行の**最終列の先頭**(最新の追記)で状態を判定する(ランブック A-2)
   - 容量は総量ではなく**内訳の「その他」**で見る(ランブック §5-5)
   - 系列が切れた行・数え方が変わった行は併記する
7. **レポート生成**: ランブック §7 の様式で `docs/audits/YYYYMMDD-scale-health-observation.md` を Write する。
   **§9 推奨には必ず「実査した一次情報」(パスと行番号、または逐語)を付ける。数字だけを根拠にした推奨は書かない**(ランブック A-5)。
8. **系列表の更新**: ランブック §8 に従い、系列表へ 1 列足し、最古列を `docs/audits/archive/` へ退避し、
   §5 移送台帳へ 1 行足す。**所見は系列表に書かない**(§8-2 規則 6)。
9. **落とし穴の追記**: その回で新しく踏んだ罠があれば、ランブック §4 に新しい群として追記する。
10. **検査**: `bash scripts/check-md-emphasis.sh` と `bash scripts/check-doc-refs.sh` を回す。
11. **コミット**: 成果物を `docs(audits): ...` でコミットする。
    push は行わない(リモート実行で `claude/` ブランチ上にいる場合のみ、
    `git push origin claude/<ブランチ名>` の単一形で push してよい)。

## 注意

- アプリコードの修正・リファクタ・依存追加は推奨に留める。設計に関わる直し方は「設計判断事項」として申し送る。
- ランブック §2 のコマンドや §5 の判定基準そのものを直したくなったら、**直さずに推奨へ書く**(観測の手番で正本を動かさない)。
- 一時ファイルはセッションの scratchpad へ。リポジトリ内に一時ファイルを作らない。
  (`make build` / `make release-archives` が作る `tacpendium` ・ `dist/` ・ `web/dist/` は .gitignore 済み)
