# M54-RESEARCH-01 調査報告: 本体と `tacpendium-setplay` の比較（画面 ・提案の計算 ・事前計算の作り ・共通にできる境目）

| 項目 | 内容 |
|------|------|
| 指示書 | `docs/instructions/M54-RESEARCH-01-setplay-twin-comparison.md` v1.0.0 |
| 種別 | 調査報告（read-only ・judgement-free） |
| 実施 | 製造担当 Claude Code（クラウドセッション ・自動モード〔開発者の選択〕・ブランチ `claude/adoring-newton-xlapw8`〔既存の claude/ ブランチ。作成はしていない〕）／ 2026-11-10 |
| 基準 commit（本体） | `94ad3ab8f8b29158676d7ffe70e009c229a8e1f7`（`Merge pull request #460`） |
| 基準 commit（`tacpendium-setplay`） | `f6336856dfc64c9849ad8868f98d6b83d30ca12b`（`Merge pull request #26`） |
| 変更したファイル | 本報告 ＋ `docs/progress/progress-log.md` への索引行の追記だけ（指示書 §0.2 の例外 2 件）。`tacpendium-setplay` は 1 バイトも変えていない（調査後の `git -C /home/user/tacpendium-setplay status --short` は空） |
| 調べ方の分担 | 4 本の読み取り専用のサブエージェント（A ・F ／ B ・D-4 ／ C ・D-1〜D-3 ／ C-4 ・E）に分けて並列に調べ、主要な事実は本セッションで再度確かめた（§1.4） |

## 0. 要旨

- **前提の誤り**：`tacpendium-setplay` は**提案をサーバで事前に計算していない**。本体の計算（Go）を WASM にして、**利用者のブラウザ（Web Worker）の中で毎回計算する**（S5 の開発者決定「計算方式 C」2026-10-11）。`cmd/precompute` が出すのは技のデータ（`manifest.json` ＋ `moves/<code>.<hash>.json`）だけ。
- **計算は同一の写し**：純関数のエンジン `setplay.go`、`refine.go`、`cancel.go` はバイト単位で同じ。違うのは入口（`SuggestForCombo(comboID)` ↔ `SuggestForKnockdown(characterCode, ka)`）、採用済みの印、票による並べ替えだけ。本体の今の `internal/` ・`migrations/` ・`character_data/` は、写しの元の公開版 `71c8d7a`（v0.4.0）とバイト単位で同じ。**本体のコードで作った正解（5376 条件）は、単体版にコミット済みの正解と `cmp` で一致し、単体版のエンジンとの突き合わせも不一致 0 件**。
- **画面は別に作り直したもの**：React 18 ＋ Tailwind ＋ TanStack Query（本体）↔ React 19、Tailwind なし（単体版）。`setplay.*` のロケールキーは共通 70 本（ja の値が違うのは 3 本）。単体版だけにある要素は、キャラと KA の入力、KA の案内（これは何？・図・お試し）、使い方、隠す、コピー、共有、グッド・バッド、重ねたときの有利、計算時間、条件のリセット、設定（言語・技の表記）。本体だけにある要素は、採用 ・採用パネル、制約の告知、選択技のクリア、N の説明と弾の注記。
- **改善の要望 4 件**：② パリィの空振りは**今の提案に出る**（全 32 キャラの `drive_parry` は全体 45F。KA 50 以上で数行）。① ・③ ・④ は計算に使えるデータが無い。ジャンプ攻撃は**繋ぎとしては出ていて**、当てる技の自動列挙では `fastest_unreachable` で外れる。構えの技を後回しにした記録は、CSV の `notes_tool` 列と `docs/seed-data/setplay-move-notes.md` にある。
- **Go module の関係**：単体版は本体の module を import しない（`replace` ・vendor なし）。import パスを書き換えたソースのコピー。両方から同じ型で呼べるのは `setplay.Suggest` ／ `SuggestContext`（DB を読まない純関数）だけ。

## 1. 調べ方

### 1.1 §3.3-0 の出力（逐語）

```
$ ls /home/user
combomgr  tacpendium-setplay
$ git -C /home/user/tacpendium-setplay log -1 --format='%H %ad %s'
f6336856dfc64c9849ad8868f98d6b83d30ca12b Tue Nov 10 01:42:25 2026 +0900 Merge pull request #26 from plexiblinp/claude/beautiful-babbage-jm17hf
$ git -C /home/user/tacpendium-setplay remote -v
origin	https://github.com/plexiblinp/tacpendium-setplay (fetch)
origin	https://github.com/plexiblinp/tacpendium-setplay (push)
```

本体（3.3-1）:

```
$ git log -1 --format='%H %ad %s'
94ad3ab8f8b29158676d7ffe70e009c229a8e1f7 Tue Nov 10 12:15:16 2026 +0900 Merge pull request #460 from plexiblinp/claude/phase5-design-desk-8-rerlgk
$ git rev-parse --is-shallow-repository
true
```

- **本体の clone は shallow である**。到達できる最古の commit は `ab891f2`（2026-11-02。親の無い graft）、`git rev-list --count HEAD` は 371。⇒ 2026-11-02 より前の履歴に頼る事実（F-1 の 30 日の数、E-4 の commit メッセージの検索）は下限でしかない。
- `tacpendium-setplay` は shallow ではない（`false`）。全 119 commit。最初の commit は `61e11ec 2026-10-18 Initial public release`。

### 1.2 3.3-2 本体の提案の在り処（実物で確かめた）

| 層 | ファイル ・関数 |
|---|---|
| API | `internal/api/setplay/routes.go`（`GET /api/combos/:comboId/setplay-suggestions`）、`handler.go`（`GetSuggestions`）、`dto.go`（`SuggestionsResponse` ・`SuggestionDTO`） |
| サービス | `internal/service/setplay/suggest_for_combo.go`（`SuggestForCombo`）、`service.go`（`NewService` ・`suggestFillerOnly` ・`rank` ・`buildFillerUnits` ほか）、`refine.go`（`refineProposals`）、`setplay.go`（`Suggest` ・`SuggestContext`）、`cancel.go` ・`rapid.go` ・`approach.go` |
| リポジトリ | `internal/repository/setplay/repository.go`（`ListCharacterMoveCandidates(ctx, characterID int64)`） |
| 画面 | `web/src/features/setplay/`（`components/SetplaySuggestionSection.tsx` ほか 8 部品、`hooks/` 4 本、`safeJump.ts` ・`suggestionInput.ts` ・`types.ts` ・`api/setplayApi.ts`）。`web/src/pages/ComboDetailPage.tsx:270-275` に置く |
| 設計書 | `docs/design/05-screen-design.md` §5.6 コンボ詳細 の項目 12（653 行〜）。`docs/design/02-architecture.md` 530 行（API の表の行） |

- **指示書の注記「見出しを `grep` で確かめる」について**：`grep -n '^#' docs/design/05-screen-design.md | grep -E '提案|setplay|セットプレイ|suggest'` が当てたのは「5.9 セットプレイ登録・編集」とその小節だけで、**「提案」を含む見出しは 0 件**だった。提案の画面の節は**見出しではなく、§5.6 の番号付きの項目 12**（`12. **セットプレイ自動提案**（新規機能・CHANGE-085・M19-01）`）。`02-architecture.md` も見出しには無く、API の表の行（530 行）にある。

### 1.3 使ったコマンド（逐語。主なもの）

```bash
# 写しの元（公開版 71c8d7a）の取得。置き場は scratchpad（どちらのリポジトリにも置かない）
bash /home/user/tacpendium-setplay/scripts/fetch-upstream.sh $S/C/up
for d in internal migrations character_data go.mod go.sum cmd; do diff -rq combomgr/$d $S/C/up/$d | wc -l; done
# ファイルごとの差
for f in setplay.go refine.go cancel.go rapid.go approach.go service.go suggest_for_combo.go; do
  diff combomgr/internal/service/setplay/$f tacpendium-setplay/internal/service/setplay/$f | grep -c '^[<>]'; done
sha256sum <両方の同名ファイル>
awk -f $S/C/funcs.awk <file>          # 関数ごとの sha256（全文は §1.5）
# マイグレの固定
diff <(sort -k2 combomgr/internal/migrationpin/applied.sha256) <(sort -k2 tacpendium-setplay/internal/migrationpin/applied.sha256)
# 計算の全件照合（本体のコピー $S/C/honke と単体版のコピー $S/C/sp の中で）
cd $S/C/honke && ORACLE_CONDITIONS=/home/user/tacpendium-setplay/engine/testdata/oracle_conditions.json \
  ORACLE_OUT=$S/C/honke_oracle_full.json go test -count=1 -timeout 90m -run '^TestStandaloneOracle$' -v ./internal/api/setplay/
cmp $S/C/honke_oracle_full.json /home/user/tacpendium-setplay/engine/testdata/upstream_oracle.json
cd $S/C/sp && go test -count=1 -v -run 'TestConformance' ./engine/
# 先頭 5 行の照合
FIRSTROWS_OUT=$S/C/first_honke.txt go test -count=1 -run '^TestZZFirstRows$' ./internal/api/setplay/   # 本体のコピー
FIRSTROWS_OUT=$S/C/first_sp.txt    go test -count=1 -run '^TestZZFirstRows$' ./engine/                 # 単体版のコピー
diff $S/C/first_honke.txt $S/C/first_sp.txt
# サービスのテスト
go test -count=1 -v ./internal/service/setplay/    # 両方のコピーで
# 単体版のエンジンを直接回す（E-2 ・E-3 ・E-4）
cd $S/E/run && GOTOOLCHAIN=go1.26.10 GOFLAGS=-mod=mod go build -o run . && ./run ryu 50 "mode=meaty&limit=3000" drive_parry
# 静的データ ・WASM の大きさ
go run ./cmd/precompute -out $S/A/site-data ; bash scripts/wasm/build.sh $S/A/wasm   # tacpendium-setplay で。出力は scratchpad
# ロケール
python3 -I $S/B/cmp.py
# 数え
grep -rh '^func Test' --include=*_test.go <dir> | wc -l
git log --since=2026-10-11 --oneline -- <path> | wc -l
```

`$S` = `/tmp/claude-0/-home-user/fbaa010d-85fb-5337-bf26-89f9ba810193/scratchpad`（作業ツリーの外）。

本報告の強調の検査（`D-761`。逐語）:

```
$ bash scripts/check-md-emphasis.sh docs/progress/M54-RESEARCH-01-report.md
ERROR: markdown-it-py が見つかりません。検査を実行できませんでした(未実行)。   ← 1 回目 EXIT=2
$ pip install --quiet --target $S/pylib markdown-it-py      # pip 24.0。scratchpad にだけ置いた（リポジトリの依存は変えていない）
$ PYTHONPATH=$S/pylib bash scripts/check-md-emphasis.sh docs/progress/M54-RESEARCH-01-report.md
描画の部品: markdown-it-py 4.2.0 / Python 3.13.18(ベースラインの測定: markdown-it-py 4.2.0)
検出: 0 行(ファイル指定のためベースライン比較を行わない)                          ← EXIT=0
```

### 1.4 本セッションでの確かめ直し（逐語）

```
setplay.go 0 / refine.go 0 / cancel.go 0 / rapid.go 2 / approach.go 4 / service.go 131 / suggest_for_combo.go 67
SAME_PIN                                     ← migrationpin の 30 行が一致
71c8d7a28432191f3542c2e9ee27edd240aca3a5 Tue Nov 10 00:00:23 2026 +0900   ← $S/C/up の HEAD
0                                            ← diff -rq combomgr/internal $S/C/up/internal | wc -l
CMP_OK                                       ← 本体で作った正解 と 単体版の upstream_oracle.json
（git status --short は両リポジトリとも空）
3151                                         ← data/moves/*.json の技の総数
```

本体のコピーで回した照合のログの末尾（逐語）:

```
    zz_standalone_oracle_test.go:227: cells: 5376
--- PASS: TestStandaloneOracle (439.12s)
PASS
ok  	github.com/plexiblinp/tacpendium/internal/api/setplay	439.159s
EXIT=0
```

### 1.5 一時のスクリプトの全文

**(1) `$S/B/cmp.py`（ロケールの比較）**

```python
import json,sys
def flat(d,p=""):
    o={}
    for k,v in d.items():
        kk=f"{p}.{k}" if p else k
        if isinstance(v,dict): o.update(flat(v,kk))
        else: o[kk]=v
    return o
A="/home/user/combomgr/web/src/locales/"
B="/home/user/tacpendium-setplay/web/src/locales/"
for lang in ["ja","en","zh-Hans","zh-Hant","ko"]:
    a=flat(json.load(open(A+lang+".json"))); b=flat(json.load(open(B+lang+".json")))
    sa={k for k in a if k.startswith("setplay.")}; sb={k for k in b if k.startswith("setplay.")}
    print(lang,"本体 total",len(a),"setplay.*",len(sa),"| setplay total",len(b),"setplay.*",len(sb),"common",len(sa&sb))
a=flat(json.load(open(A+"ja.json"))); b=flat(json.load(open(B+"ja.json")))
ae=flat(json.load(open(A+"en.json"))); be=flat(json.load(open(B+"en.json")))
sa={k for k in a if k.startswith("setplay.")}; sb={k for k in b if k.startswith("setplay.")}
print("\n== only 本体"); [print(k,"|",a[k]) for k in sorted(sa-sb)]
print("\n== only setplay"); [print(k,"|",b[k],"|en:",be.get(k)) for k in sorted(sb-sa)]
print("\n== diff ja"); 
for k in sorted(sa&sb):
    if a[k]!=b[k]: print(k,"\n  本体:",a[k],"\n  setplay:",b[k])
print("\n== diff en");
for k in sorted(sa&sb):
    if ae.get(k)!=be.get(k): print(k,"\n  本体:",ae.get(k),"\n  setplay:",be.get(k))
print("\n== setplay top-level namespaces", sorted({k.split('.')[0] for k in b}))
```

（`$S/B/common.py` は同じ `flat` で、両方の ja が同じ値の `setplay.*` キーを列挙するだけの 13 行。）

**(2) `$S/C/funcs.awk`（関数ごとの sha256）**

```awk
/^func /{ name=$0; sub(/^func (\([^)]*\) )?/,"",name); sub(/[^A-Za-z0-9_].*/,"",name); inf=1; body="" }
inf{ body=body $0 "\n" }
inf && /^}/{ inf=0; cmd="sha256sum | cut -c1-12"; printf "%s", body | cmd; close(cmd); print "@" name }
```

**(3) `$S/C/sp/engine/zz_firstrows_test.go`（先頭 5 行の書き出し。単体版のコピーの中だけに置いた）**

```go
package engine

import (
	"context"
	"fmt"
	"net/url"
	"os"
	"path/filepath"
	"strings"
	"testing"
)

// scratchpad 調査用: 同じ条件で先頭 5 行を書き出す。
func TestZZFirstRows(t *testing.T) {
	out := os.Getenv("FIRSTROWS_OUT")
	if out == "" {
		t.Skip()
	}
	var b strings.Builder
	for _, code := range []string{"ryu", "kimberly", "jp"} {
		e := New()
		data, err := os.ReadFile(filepath.Join("..", "data", "moves", code+".json"))
		if err != nil {
			t.Fatal(err)
		}
		if _, err := e.Load(data); err != nil {
			t.Fatal(err)
		}
		for _, ka := range []int{25, 43} {
			for _, q := range []string{"", "mode=gap&limit=3000", "mode=filler&remain=4&limit=3000", "approach_only=true&block_safe_only=true&limit=3000", "mode=gap&chain_cancel_only=true&limit=3000"} {
				v, _ := url.ParseQuery(q)
				pq, err := ParseQuery(v)
				if err != nil {
					t.Fatal(err)
				}
				res, err := e.Suggest(context.Background(), code, ka, pq)
				if err != nil {
					t.Fatal(err)
				}
				fmt.Fprintf(&b, "## %s KA=%d q=%q status=%d totalFound=%d items=%d truncated=%t reason=%q\n", code, ka, q, 200, res.TotalFound, len(res.Items), res.Truncated, res.Reason)
				for i, it := range res.Items {
					if i >= 5 {
						break
					}
					var st []string
					for _, s := range it.Steps {
						st = append(st, fmt.Sprintf("%s:%s:%t", s.Code, s.Role, s.Counted))
					}
					fmt.Fprintf(&b, "  %d mode=%s S=%d N=%d L=%d TA=%d G=%d R=%d %s\n", i+1, it.Mode, it.S, it.N, it.Landing, it.TargetActive, it.G, it.Remain, strings.Join(st, ","))
				}
			}
		}
	}
	if err := os.WriteFile(out, []byte(b.String()), 0o644); err != nil {
		t.Fatal(err)
	}
}
```

本体のコピー側（`$S/C/honke/internal/api/setplay/zz_firstrows_test.go`）は同じ書式で、違いは入力の取り方だけ（`package setplay`、`dbtest.Setup(t)` でマイグレを流した SQLite を作り、`SELECT id FROM characters WHERE code = ?` で ID を引き、`setplayrepo.New(db)` ＋ `setplaysvc` で回す）。

**(4) `$S/E/run/main.go`（単体版のエンジンを直接回す。`replace` で単体版の `engine` を読む使い捨ての module）**

```go
package main

import (
	"fmt"
	"os"
	"encoding/json"
	"strconv"
	"github.com/plexiblinp/tacpendium-setplay/engine"
)

// usage: run <char> <ka> <query> [grepcode]
func main() {
	ch := os.Args[1]; ka, _ := strconv.Atoi(os.Args[2]); q := os.Args[3]
	grep := ""; if len(os.Args) > 4 { grep = os.Args[4] }
	data, err := os.ReadFile("/home/user/tacpendium-setplay/data/moves/" + ch + ".json")
	if err != nil { panic(err) }
	e := engine.New()
	if _, err := e.Load(data); err != nil { panic(err) }
	out := e.SuggestJSON(ch, ka, q)
	var r engine.SuggestResult
	json.Unmarshal(out, &r)
	if r.Error != nil { fmt.Println("ERR", r.Error.Code, r.Error.Message); return }
	res := r.Result
	hit := 0
	shown := 0
	for _, it := range res.Items {
		s := ""
		has := grep == ""
		for _, st := range it.Steps { s += st.Code + "(" + st.Role[:1] + ") "; if st.Code == grep { has = true } }
		if has { hit++; if shown < 5 { fmt.Printf("  %s S=%d N=%d mode=%s G=%d remain=%d\n", s, it.S, it.N, it.Mode, it.G, it.Remain); shown++ } }
	}
	fmt.Printf("items=%d totalFound=%d truncated=%v reason=%q rows_containing[%s]=%d\n", len(res.Items), res.TotalFound, res.Truncated, res.Reason, grep, hit)
}
```

**(5) 本体のコピーで回した照合テスト**は、`tacpendium-setplay` にコミット済みの `scripts/upstream-oracle/standalone_oracle_test.go.txt` をそのまま本体のコピーへ `zz_standalone_oracle_test.go` として置いたもの（全文は同ファイル）。

## 2. A `tacpendium-setplay` の作り

### A-1 言語 ・ビルド ・構成 ・依存 ・ライセンス

- **言語**：Go（`go.mod` の `go 1.26.10`）、TypeScript（React 19 ・Vite 8 ・TypeScript 7）、補助に Python3 ・bash ・Node の mjs。**Makefile は無い**。
- **ビルド**（`web/package.json` の scripts）：`assets` = `bash scripts/prepare-assets.sh` ／ `build` = `tsc --noEmit && vite build && node scripts/check-dist-limits.mjs dist && node scripts/build-edge.mjs` ／ `test` = `vitest --run` ／ `e2e` = `playwright test` ／ `gen:locales` = `node scripts/gen-zh-hant.mjs`。`"packageManager": "pnpm@10.34.7"`、`"engines": {"node": ">=22.23.4", "pnpm": ">=10.34.7"}`。

| パス | 役割 |
|---|---|
| `cmd/precompute` | 配信用の静的データ（manifest と moves のコピー）を作る |
| `cmd/wasm` | エンジンを WASM にする（`GOOS=js GOARCH=wasm`） |
| `cmd/movesdb` | 公開版 tacpendium のチェックアウトから `data/moves/*.json` を作る取込 CLI |
| `cmd/local` | ローカル版の単一バイナリ（KA の上限 100 を外す。127.0.0.1 だけで配る） |
| `engine/` | 公開の入口（単体版だけのパッケージ）。適合性 ・golden ・canary のテストと `testdata/upstream_oracle.json` |
| `internal/service/setplay` ・`internal/repository/setplay` | 本体から移植した計算と moves の読み口 |
| `internal/seedgen` ・`moveindex` ・`sanumber` ・`gameversion` ・`migrationpin` ・`model` | 本体から移植した取込 ・表記 ・規則の部品 |
| `internal/movesdb` ・`internal/localserver` | moves DB の生成一式 ・ローカル版の静的配信 |
| `data/moves`（33 ファイル）・`data/overrides`（`name_en.json` ・`notation.json`） | 配るゲームデータ |
| `web/src` ・`web/edge` ・`web/e2e` ・`web/public` ・`web/scripts` | 画面 ・Cloudflare Worker（`/api/*`）・Playwright ・静的ファイル ・ビルド補助 |
| `scripts/` ・`upstream/` | 検査 ・`fetch-upstream.sh` ・`upstream-oracle/` ・`wasm/` 等 ／ 公開版への追従（`tacpendium.lock` ・`watch.sh`） |

- **Go の依存**：直接は `modernc.org/sqlite v1.61.1` の 1 つだけ（NOTICE:74 によれば取込 CLI だけが使い、配信物には入らない）。indirect は go-humanize ・uuid ・go-isatty ・go-strftime ・bigfft ・`x/sys v0.49.0` ・modernc の libc ・mathutil ・memory。
- **web の依存**：dependencies ＝ `i18next ^26.7.1` ・`react ^19.3.1` ・`react-dom ^19.3.1` ・`react-i18next ^17.1.11` ・`zod ^4.6.7`。devDependencies ＝ `@playwright/test ^1.64.1` ・`@testing-library/{dom,jest-dom,react,user-event}` ・`jsdom ^30.1.3` ・`vitest ^5.0.5` ・`@types/{node,react,react-dom}` ・`typescript ^7.0.2` ・`@vitejs/plugin-react ^6.2.1` ・`vite ^8.3.5` ・`opencc-js ^1.4.2` ・`wrangler ^4.156.2`。
- **ライセンス**（README の表）：アプリ本体 ＝ AGPL-3.0-or-later ／ ゲームデータと事前計算の結果 ＝ CC-BY-SA-4.0（「データ © plexiblinp and the Tacpendium contributors。改変あり」）／ 開発運用の文書 ・道具 ＝ MIT。`REUSE.toml` は 3 表（既定 `**` = AGPL ／ `CLAUDE.md` ・`AGENTS.md` ・`.claude/**` ・`.github/**` ・`scripts/**` ・`upstream/**` ・`docs/handover/**` ・`docs/progress/**` 等 = MIT ／ `data/**` ・`engine/testdata/upstream_oracle.json` = CC-BY-SA-4.0）。`DATA-LICENSE.md` は CC-BY-SA の理由を「取込元が CC-BY-SA であり継承条項がかかるため」（:28-30）とする。

### A-2 事前計算の流れ（★設計卓の前提と違う）

| 段 | 入力 | 出力 | コマンド |
|---|---|---|---|
| 1 取り込み | 公開版 tacpendium（`https://github.com/plexiblinp/tacpendium`）を lock の SHA で `--depth 1` 取得した `.upstream/tacpendium/` の CSV と migrations | `data/moves/*.json`（キャラ 32 ＋ `index.json`。合計 `du -b` 2,326,766 B。最小 terry 57,656 B ・最大 jamie 102,519 B） | `bash scripts/fetch-upstream.sh` → `go run ./cmd/movesdb -src .upstream/tacpendium`（一時 SQLite へ流して読み、上書き表を当て、違反があれば何も書かずに exit 1） |
| 2 配信データ | `data/moves` | `manifest.json` ＋ `moves/<code>.<sha256 先頭16>.json`（moves のバイト列そのまま）。**提案の結果は含まない** | `go run ./cmd/precompute -out <dir>` |
| 3 WASM | `engine` ほか | `setplay.wasm`（`globalThis.tacpendiumSetplay` に `load(movesJson)` と `suggest(character, ka, query, votes?)`） | `bash scripts/wasm/build.sh <dir>` |
| 4 サイト | 上の 2 ・3 | `web/dist` | `pnpm build`（`prepare-assets.sh` が `web/public/data` と `web/public/wasm` を置く。どちらも gitignore） |

scratchpad での実測（逐語）:

```
$ go run ./cmd/precompute -out $S/A/site-data ; echo EXIT=$?
EXIT=0
キャラ: 32
ファイル: 33(上限 20000)
最大: moves/jamie.7ba8e6e18467fa6d.json 102519 bytes(上限 26214400)
合計: 2327555 bytes / gzip 205019 bytes
$ bash scripts/wasm/build.sh $S/A/wasm
setplay.wasm: 3926564 bytes / gzip -9: 1081059 bytes
EXIT=0
```

- **計算する場所**：利用者のブラウザ（`web/src/worker/setplay.worker.ts` ・`web/src/lib/engineClient.ts` の Web Worker の中の WASM）。根拠＝`docs/progress/S5-report.md:61-63`（「計算方式 C ＋ メモリ解放…繋ぎ表（`sp/`）は配らず、ブラウザ内の WASM のエンジンだけで計算する」）。繋ぎ表の仕組みは S6 で削除（`docs/precompute.md`）。README も「サーバでは計算しません。…計算は利用者のブラウザの中（Web Worker）で行います」。
- **ただし計画書 HANDOVER の §0（:15「CI がマスタデータから全パターンを事前計算し、静的ファイルとして Cloudflare から配る」）・§3 ・D11 の文面は当初のまま残っている**。
- **公開先**：`https://tacpendium-setplay.plexiblinp.workers.dev`（`docs/progress/S9-report.md:11`）。Cloudflare Workers の静的アセット（`web/wrangler.toml` の `[assets] directory="./dist"`）。Worker（`web/edge`）はアセットに当たらない `/api/*` だけを受ける（`POST /api/beacon` ＝計測 → Analytics Engine ／ `POST /api/vote` ・`GET /api/votes` ＝票 → D1）。

| workflow | 起動 | jobs |
|---|---|---|
| `ci.yml` | PR（main 向け）、push（`main` ・`claude/**`）、手動 | `go`（Go のテスト ・本体の正解との突き合わせ ・`movesdb` の再生成と `diff -r data/moves` ・`precompute` ・WASM）／ `web`（tsc → vitest → assets → build → Playwright）／ `deploy`（main と手動だけ。`environment: production`。`wrangler deploy`） |
| `local-release.yml` | push ・PR（`paths` 絞りあり）、タグ `v*`、手動 | `build` → `smoke`（3 OS）→ `release`（タグのときだけ draft） |
| `upstream-watch.yml` | 毎日 `13 0 * * *`、手動 | `watch`（`bash upstream/watch.sh`。公開版の見張るパスが変われば赤） |
| `govulncheck.yml` | 毎週月曜、手動 | `govulncheck` |

### A-3 画面の作り

| 項目 | 本体（提案の画面） | `tacpendium-setplay` |
|---|---|---|
| フレームワーク | React 18（`web/package.json:40` `"react": "^18.3.1"`）、react-router-dom 6、Tailwind 3、TanStack Query。計算はサーバ API | React 19（`web/package.json:22` `"react": "^19.3.1"`）、i18next ・react-i18next ・zod。**Tailwind ・ルーター ・TanStack Query は無い** |
| ページ | `/combos/:id`（`src/router.tsx:32`）の `ComboDetailPage` の中の 1 セクション | 1 画面（`main.tsx` → `App`）。プライバシーポリシーだけ `#privacy` で開く |
| 部品 | `SetplaySuggestionSection` ／ `SetplayConditionPanel` ／ `SetplayRangeFields` ／ `SetplayTargetPicker` ／ `SetplaySuggestionResults` ／ `SetplaySuggestionRow` ／ `SetplayAdoptPanel` ／ `SetplayLimitationNotice`（共有部品 `VerifiedConditionsField`） | `App` ／ `CharacterSelect` ／ `ConditionsPanel` ／ `KaGuide` ／ `KaFigure` ／ `TargetPicker` ／ `Results` ／ `SettingsBar` ／ `Share` ／ `Guide` ／ `Changelog` ／ `Footer` ／ `PrivacyPolicy` ／ フック `useAppData` |
| i18n | ja ・en ・zh-Hans ・zh-Hant ・ko（`lib/i18n.ts:10-18`）。保存（localStorage `ui-language-v1`）→ ブラウザ → en | 同じ 5 言語（`lib/langs.ts:2`）。`navigator.languages` から決め既定 en。**保存しない**。zh-Hans ・zh-Hant ・ko で機械翻訳の注記（`SettingsBar.tsx:42-49`）。zh-Hant は OpenCC で生成 |
| ダークモード | `darkMode: ["class"]`。light ・dark ・system の 3 択（既定 system。`lib/theme.ts`）。setplay の部品は色トークンだけを使う | 切り替えは無い。`@media (prefers-color-scheme: dark)` で CSS 変数を差し替える（`styles.css:21-34`） |
| スマホの幅 | setplay の部品とページにブレークポイントのクラスが 0 件（`grep -rn "sm:\|md:\|lg:" src/features/setplay/components/*.tsx`）。`flex-wrap` で折り返す。ページは `max-w-7xl mx-auto px-4` | `@media` の幅指定は 0 件（色の 2 か所だけ）。`.page { max-width: 960px; padding: 16px }` と `flex-wrap`。viewport の meta あり |

### A-4 テスト（数）

| 種類 | `tacpendium-setplay` | 本体（参考） |
|---|---|---|
| Go の `func Test`（`grep -rh '^func Test' --include=*_test.go`） | 290（`internal/service/setplay` 118 ・`internal/seedgen` 93 ・`engine` 21 ・`internal/movesdb` 16 ・`internal/moveindex` 12 ・`internal/localserver` 7 ・`cmd/precompute` 6 ・`cmd/local` 4 ・`gameversion` ・`migrationpin` ・`repository/setplay` ・`sanumber` 各 3 ・`cmd/movesdb` 1） | `internal/service/setplay` 124 ・`internal/api/setplay` 25 |
| 回した結果（scratchpad のコピー） | `go test -count=1 -v ./internal/service/setplay/` → EXIT=0 ・PASS 118 ・FAIL 0 ・SKIP 0 | 同 → EXIT=0 ・PASS 124 ・FAIL 0 ・SKIP 0 |
| Vitest | 22 ファイル。行頭の `it(` ／ `test(` は 213（静的）。報告の実行値は 248（`docs/progress/2026-11-09-ux-error-no-store-report.md:56`。本調査では回していない） | — |
| Playwright | spec 6 本（boot 3 ・conformance 1〔ループ〕・headers 2 ・local 3 ・setplay 15 ・telemetry 3）。`retries: 0`。報告の実行値 35 passed（同報告 :60。回していない） | — |
| その他 | `scripts/wasm/wasm.test.mjs` の `test(` 6、Python の `def test_` 35 | — |

- 本体 124 → 単体版 118 の内訳＝単体版で削った 8 本（`service_m4305_test.go` 2 ・`suggest_for_combo_golden_test.go` の `TestSuggestForComboGolden` 1 ・`service_test.go` 3 ・`refine_test.go` の `TestRefine_AlreadyAdoptedOnReturnedOnly` 1 ・`filler_only_test.go` の `TestFillerOnly_AlreadyAdoptedByFillerRecipe` 1。どれも採用済みの判定か DB の入口に関わるもの）＋ 足した 2 本（`votes_test.go`）。

## 3. B 画面の差分

### B-1 要素の全数（本体＝`web/src/features/setplay/`、SP＝`tacpendium-setplay/web/src/`）

**条件の入力**

| 要素 | 判定 | 本体 | SP |
|---|---|---|---|
| KA | 両方(違う) | 入力欄は無い。コンボの値を props で受ける（`SetplaySuggestionSection.tsx:28`） | 入力欄 `ka-input`（`ConditionsPanel.tsx:128-145`。0〜100、ローカル版は上限なし） |
| KA の説明（これは何？・図 ・例で試す） | SP のみ | — | `ka-help`（:146-157）・`KaGuide`（:158）・`KaFigure` |
| キャラクター | 両方(違う) | 選ばない（コンボの `characterId`） | `CharacterSelect`（:116-127） |
| モードの切り替え | 両方(違う・細部) | `SetplayModeSwitch`（`SetplayConditionPanel.tsx:170-206`）。パネルの 3 番目 | `mode`（`ConditionsPanel.tsx:160-175`）。KA の直後 |
| 当てる技の種別 | 両方(違う) | `SetplayTargetTypeFields`（:100-136）。特定の技を選ぶと disabled ・半透明 | 「選び方」で種類側にいるときだけ出す（:177-225） |
| ダメージ 0 の技も含める | 両方(同じ文言・置き場が違う) | 種別の fieldset の中（:125-133） | 種別側の中（:213-221） |
| 特定の技のピッカー | 両方(違う) | 「特定の技から探す」で開閉（:139-168）＋ `SetplayTargetPicker` | 「1 つの技を指定」に切り替えると `TargetPicker`（:191-197） |
| 選択技をクリア | 本体のみ | `setplay-clear-move`（:78-88）・ピッカー内の「解除」（`SetplayTargetPicker.tsx:68-76`） | —（「種類で選ぶ」に戻すと外れる） |
| 重ねる持続の位置（N の最小 ・最大） | 両方(違う) | `SetplayNRangeFields`（`SetplayRangeFields.tsx:143-203`）。説明 `nRangeHelp` と弾の注記 `projectileNote` を出す | `n-range`（:314-342）。**説明と弾の注記を出さない** |
| 空振りの位置（G） | 両方(違う・誤りの出し方) | `SetplayGapRangeFields`（:92-140）。誤りは欄の下 | `gap-range`（:282-312）。誤りは下のまとめ |
| 調整後の有利（remain） | 両方(違う) | `SetplayFillerFields`（:18-89） | `filler-panel`（:228-280） |
| 安全飛び（5F ・6F ・真） | 両方(違う) | `SetplayRangeFields.tsx:56-86` | `ConditionsPanel.tsx:250-279` |
| 並び順 | 両方(同じ) | `SetplaySortSwitch`（:206-230）。有利調整では出さない | :344-361。有利調整では出さない |
| 件数の上限（limit） | 両方(違う) | 200 から、「さらに表示」のたびに +200（最大 3000）でサーバへ取り直す（`types.ts:57-59`・`useSetplaySuggestionSearch.ts:51-59`） | エンジンへは常に 3000 で 1 回。画面で 200 件ずつ出す（`constants.ts:170,173`） |
| 絞り込み 3 つ | 両方(同じ) | `SetplayResultFilters`（`SetplayConditionPanel.tsx:209-258`）。ガード時 0F 以上は重ねるモードだけ | `filter-fieldset`（:364-397）。同じ |
| 提案を出す | 両方(違う) | `setplay-generate`（:68-77）。欄が誤っていると押せない | `generate`（:415-423）。加えて「計算中」と「技が未選択」でも押せない |
| 条件をリセット | SP のみ | — | `reset`（:424-434） |
| 時間がかかる警告 | 両方(同じ) | KA ≥ 80（`types.ts:64`） | KA ≥ 80（`constants.ts:187`） |
| 誤りの文 | 両方(違う) | 欄ごとに直下 | `form-errors` の一覧にまとめてボタンの上。`targetTypesRequired` ・`targetMoveRequired` は SP のみ |

**結果**

| 要素 | 判定 | 本体 | SP |
|---|---|---|---|
| 検索の前 | 両方(同じ) | `notSearched`（`SetplaySuggestionResults.tsx:48`） | `Results.tsx:60-66` |
| 計算中 ・中断 | 両方(違う・動き) | `setplay-loading` ・`setplay-cancel`（:56-70）。通信を取り消し、サーバも止まる | `loading` ・`cancel`（:76-89）。Worker を terminate |
| 中断した後 | 両方(同じ文言) | `setplay-canceled` | `canceled` |
| 誤り | 両方(違う・文言) | `setplay.error` | `run-error`（誤りの code 入り）。データ読込の失敗 `app.loadError` は SP のみ |
| KA 未設定 | 本体のみ | `setplay-no-knockdown`（`SetplaySuggestionSection.tsx:66-78`） | — |
| KA が負 ・0 件（3 通り） | 両方(同じ文言) | :75-92 | :123-134 |
| 件数 | 両方(違う) | `countLabel` だけ | `countLabel` ＋「 · 」＋ 計算時間 `timing` または `cached` |
| 共有 | SP のみ | — | `Share.tsx` |
| 票の注記 ・隠した件数と「すべて表示に戻す」 | SP のみ | — | :146-158 |
| さらに表示 | 両方(違う・仕組み) | サーバへ取り直す。取得中は行を残して読み込み中と中断を出す | 表示する件数を増やすだけ |
| 打ち切り（truncated） | 両方(同じ) | :23-27 | :190-194 |
| 制約の告知 | 本体のみ | `SetplayLimitationNotice`（初回だけ自動で開く。localStorage `setplay-notice-seen-v1`） | —（`Guide` で置き換えた＝`Guide.tsx:1`） |
| 見出しと説明 | 本体のみ | `setplay.heading` ・`setplay.description` | ヘッダに `APP_NAME` と `app.title` |
| 使い方 ・注意と対策 ・レシピのルール | SP のみ | — | `Guide.tsx`（`<details>` 3 つ） |
| お試しの案内 ・URL を読めなかった通知 ・更新履歴 ・フッター ・プライバシーポリシー ・設定（言語 ・技の表記 ・機械翻訳の注記） | SP のみ（この画面として） | 言語はヘッダの全体設定 | `App.tsx` ・`Changelog` ・`Footer` ・`PrivacyPolicy` ・`SettingsBar` |

**行の中身と操作**

| 要素 | 判定 | 本体 | SP |
|---|---|---|---|
| レシピ | 両方(違う) | `nameJa ?? code` を「 > 」でつなぐ（言語に関係なく日本語の技名） | 選んだ表記（4 種）を「 > 」でつなぐ（`lib/notation.ts:25-27`） |
| フレームの表示 | 両方(同じ文言 ・分岐) | `SetplaySuggestionRow.tsx:51-62` | `Results.tsx:107-114` |
| 重ねたときの有利 | SP のみ | — | 「ガード {{block}} / ヒット {{hit}}」。重ねるモードで投げ以外。値は on_block ／ on_hit ＋ N − 1（`lib/advantage.ts`。エンジンは変えていない） |
| 採用 ・採用済み ・採用パネル | 本体のみ | `SetplaySuggestionRow.tsx:64-97`・`SetplayAdoptPanel` | — |
| 不採用 ↔ 隠す | 両方(違う) | 「不採用」。新しい検索で戻る | 「隠す」。新しい計算で戻り、件数と「すべて表示に戻す」がある |
| コピー | SP のみ | — | `"{recipe} ({frameLabel[ · advantage]})"` |
| グッド ・バッド | SP のみ | — | `vote-good` ・`vote-bad`。サイト版だけ |

### B-2 「両方に在るが違う」ものの中身

**ロケールの値が違うキー**（`python3 -I $S/B/cmp.py`。共通の `setplay.*` 70 本のうち、ja が違うのは 3 本。残り 67 本は ja ・en とも一致）

| キー | 本体の ja ／ en | SP の ja ／ en |
|---|---|---|
| `setplay.error` | 「提案の取得に失敗しました」／ "Failed to load suggestions" | 「提案の計算に失敗しました({{code}})」／ "Failed to calculate suggestions ({{code}})" |
| `setplay.fillerRemainNotBelowKnockdown` | 「調整後の有利がコンボの有利フレーム以上のため、繋ぎを置けません」 | 「調整後の有利が有利フレーム以上のため、繋ぎを置けません」 |
| `setplay.targetTypeLegend` | 「当てたい技の種別」／ "Meaty move type" | 「重ねる技」／ "Meaty move" |

| | 全キー | `setplay.*` |
|---|---|---|
| 本体（5 言語とも同数） | 1931 | 111 |
| SP（5 言語とも同数） | 211 | 93 |

- 本体だけの `setplay.*` 41 本＝adopt 系 ・`limitations.*` 系 ・heading ・description ・noKnockdown ・nRangeHelp ・projectileNote ・pickTargetToggle ・clearSelectedMove ・`picker.clear` ・safeJumpAttackLabel ・JumpOnly ・NoJumpForward ・confirmedConditions 系（confirmedConditions 系は `features/setup/components/VerifiedConditionsField.tsx:91,93` も使う）。
- SP だけの `setplay.*` 23 本＝「選び方」「種類で選ぶ」「1 つの技を指定」「技を選んでください」「重ねる技の種類を 1 つ以上選んでください」「条件をリセット」「隠す」「{{count}} 件を隠しています(次の検索で元に戻ります)。」「すべて表示に戻す」「コピー」「計算 {{ms}} ms」「計算済みの結果を表示しています」「ガード {{block}} / ヒット {{hit}}」と vote ・hide ・copy の aria 系。

**既定値**（本体＝`types.ts` ・`useSetplaySuggestionConditions.ts:26-52`、SP＝`constants.ts` ・`conditions.ts` の defaultConditions）

| 項目 | 本体 | SP |
|---|---|---|
| モード ・並び順 ・N の最小 ／ 最大 ・G ・remain ・既定の種別 ・絞り込み ・ダメージ 0 | meaty ・`"n"` ・1 ／ 空欄 ・1〜13 ・4 ・normal ＋ unique ＋ special_projectile ・すべて OFF ・OFF | **同じ** |
| KA | コンボの値 | 空欄（`formState.ts:73`） |
| limit | 200（さらに表示で +200） | 3000 を 1 回 |

**並べ方 ・操作**

- 条件パネルの並び：本体＝種別 → 特定の技 → モード → 範囲 ＋ 並び順 → 絞り込み → [提案を出す][選択技をクリア] → 時間の警告 ／ SP＝キャラ → KA → KA の説明 → モード → 重ねる技（選び方 → 種類か技）→ 範囲 → 並び順 → 絞り込み → 誤りの一覧 → [提案を出す][条件をリセット] → 時間の警告。
- 結果の並び：本体＝サーバが返した順 ／ SP＝票の good − bad が第一キー、同点 ・票なしはエンジンの順（`App.tsx:175`。SP の Go 側は `rank` の後 ・limit で切る前に `applyVotes` を安定ソートで掛ける）。
- 安全飛びのボタン：本体＝値がある種類なら計算中 ・remain の欄の誤り中でも押せる。押すと remain の欄に値が入る（`useSetplaySuggestionSearch.ts:39-49`）／ SP＝キャラと KA が正しく、計算中でないときだけ押せる。押しても欄の値は書き換わらない（`App.tsx:146-210`）。
- 計算中に「提案を出す」：本体＝押せる（前の要求を signal で取り消す）／ SP＝押せない。
- ピッカー：本体＝値は moveId（数値）、並びは `useOrderedMoves` の辞書順、区分名は `moveCategoryLabel`、技名は `nameJa ?? code` ／ SP＝値は code（文字列）、並びは moves DB の順、区分名は `category.*`、技名は `m.notation[notation]`。

### B-3 SP にだけある要素と、本体で同じ役の部品（事実）

| SP の要素 | 本体で同じ役を持つ部品 |
|---|---|
| `CharacterSelect` | `web/src/components/SearchableSelect.tsx`（SP の `CharacterSelect.tsx:1-4` が「本家の SearchableSelect と同じ動き」と書く）。提案の画面ではキャラはコンボで決まる |
| KA の入力欄 | コンボエディタの `features/combo/components/BasicInfoSection.tsx:184`（`comboEditor.field.knockdownAdvantage`）。表示は `ComboDetailMetadata.tsx:79-82` |
| `KaGuide`（これは何？・図 ・例で試す） | 確認不能（同じ役の部品は見つけていない。走査は `kaGuide` ・「これは何」の grep をしていない） |
| `Guide`（使い方 ・注意と対策 ・ルール） | `SetplayLimitationNotice`（SP の `Guide.tsx:1` が「旧『提案の制約について』を置き換えた」と書く） |
| 隠す ・すべて表示に戻す | 「不採用」（`SetplaySuggestionRow.tsx:80-90`・`useSetplaySuggestionSearch.ts:71-76`） |
| コピー | 提案の画面には無い。全体のコピーは `features/combo-io/clipboard.ts:165` の `copyPlainText` |
| `Share` | 該当なし（`navigator.share` は本体の `web/src` の *.ts ・*.tsx で 0 件） |
| グッド ・バッド ・計算時間 ・キャッシュ表示 ・条件のリセット ・重ねたときの有利 | 該当なし |
| `SettingsBar` の言語 ／ 技の表記 | `components/Header.tsx:89` の `LanguageMenu` と設定画面 ／ 確認不能（本体の提案は `nameJa ?? code` 固定） |
| `Footer` ／ `PrivacyPolicy` ／ `Changelog` | 本体の `components/Footer.tsx` ／ 確認不能 ／ 確認不能 |

## 4. C 提案の計算の差分

### C-1 対応表

**元にした版**：単体版の `upstream/tacpendium.lock` = `71c8d7a28432191f3542c2e9ee27edd240aca3a5`（公開版のタグ v0.4.0。lock の履歴は `ffdb69e`〔S3〕→ `5840f6e`〔v0.3.0〕→ `ebd2768` → `71c8d7a`）。公開版 `71c8d7a` を scratchpad に取得して本体の今のツリーと比べると、`internal` ・`migrations` ・`character_data` ・`go.mod` ・`go.sum` ・`cmd` の `diff -rq` がすべて 0 行。⇒ **写しの元は、本体の今の計算と同じもの**。本体の clone が shallow のため、本体の履歴の中で `71c8d7a` に当たる commit は**確認不能**（`git cat-file -t 71c8d7a…` は「could not get object info」）。

| ファイル（`internal/service/setplay/`） | 差の行数（`diff \| grep -c '^[<>]'`。括弧内は import パスを読み替えた後） | 状態 |
|---|---|---|
| `setplay.go` ・`refine.go` ・`cancel.go` ・`setplay_test.go` ・`suggest_for_combo_branches_test.go` | 0 | バイト同一（sha256 の先頭 12 桁 96cd4c2e7418 ／ 4aabebd9a5f2 ／ 29bfbdddf55b ／ feefae8a13ff ／ 98e60e6be156） |
| `approach.go` ・`cancel_test.go` ・`cost_test.go` ・`golden_test.go` | 4（0） | import パスだけ |
| `rapid.go` | 2（0） | import パスだけ |
| `refine_m4705_test.go` | 6（2） | `suggestAll` の引数型 `Service` → `testService` |
| `filler_only_test.go` ・`refine_test.go` | 20（16） | 採用済みのテストを 1 本ずつ削除 |
| `service.go` | 131（127） | C-2 |
| `service_test.go` | 130（126） | フェイクの差し替え ・テスト 3 本の削除 |
| `suggest_for_combo.go` | 67（65） | 入口を `SuggestForKnockdown` に替え、`findComboForSuggest` を削除 |
| `suggest_for_combo_golden_test.go` | 319（315） | SP はフィクスチャ `goldenMoves` だけ（関数は本体と同一）。`TestSuggestForComboGolden` は SP に無い |
| `service_m4305_test.go` ・`testdata/suggest_for_combo_golden.json` | — | 本体のみ |
| `votes.go` ・`votes_test.go` | — | SP のみ（票） |

**関数の単位**（7 ファイルの関数ごとの sha256。`$S/C/funcs.awk`）：同じ 43 ／ 中身が違う 5（`NewService` ・`assemble` ・`buildProposal`〔コメント 2 行の削除だけ〕・`loadSuggestMaterial` ・`suggestFillerOnly`）／ 本体のみ 3（`SuggestForCombo` ・`findComboForSuggest` ・`markAlreadyAdopted`）／ SP のみ 3（`SuggestForKnockdown` ・`RecipeKey` ・`applyVotes`）。

**SP にだけあるパッケージ `engine/`** は、本体の API 層 `internal/api/setplay` に当たる。`engine.ParseQuery`（`engine/query.go:72`）が本体の `parseSuggestParams` 群に当たり、検査の順と誤りの文言は同じ。違いは本体の `target_move_id`（正の整数。違えば 400）が SP では `target_move`（技の code。知らない code は `noSuchMoveID=0` を渡して 0 件。`engine/engine.go:102-118`）であること。応答の型 `engine.Response` ／ `Item` は本体の `SuggestionsResponse` ／ `SuggestionDTO`（`dto.go:7-33`）から `moveId` と `alreadyAdopted` を除き、`recipeKey` を足したもの（`engine/engine.go:72-99`）。

### C-2 変えたものの中身

| 対象 | 本体 | SP |
|---|---|---|
| 入口 | `func (s *service) SuggestForCombo(ctx context.Context, comboID int64, params SuggestParams) (*SuggestResult, error)`（`suggest_for_combo.go:17`） | `func (s *service) SuggestForKnockdown(ctx context.Context, characterCode string, ka int, params SuggestParams) (*SuggestResult, error)`（`:18`） |
| `NewService` | `NewService(comboReader ComboReader, moveReader MoveCandidateReader, dupChecker DuplicateChecker) Service`（`service.go:318`） | `NewService(moveReader MoveCandidateReader) Service`（`:301`） |
| `MoveCandidateReader` | `characterID int64` で引く。`CharacterCode` を持つ | `characterCode string` で引く |
| `ComboReader` ・`DuplicateChecker` ・`ErrComboNotFound` ・`ErrKnockdownNotSet` | あり | 無い（KA は必ず入力で渡る） |
| `Proposal` | `AlreadyAdopted` ・`withoutParentsHash`（M43-05）を持つ | どちらも無い |
| `recipeHash` | `setupsvc.CalcSetupRecipeHash`（sha256） | move ID 列を `,` で連結した文字列（`dedupeByRecipe` の等しさの判定だけに使う） |
| `SuggestParams` | — | `Votes map[string]int` を追加 |
| 並べ替えの後 | — | `rank` ／ `rankFillerOnly` の後、limit で切る前に `applyVotes`（安定ソート。票が空なら並びは本体と同じ） |
| 採用済みの印 | 返す分だけ `markAlreadyAdopted` | 無い |

**`M47` 以降に本体が入れた振る舞いの有無**：どれも上の「同じ 43 関数」の中にあり、**両方に在る**。

| 振る舞い | 場所 |
|---|---|
| 有利調整（`ModeFiller` ・`Remain` ・`ErrInvalidRemain`） | `service.go:67`・`suggestFillerOnly` ・`checkSuggestPreconditions` |
| 絞り込み `approach_only` ・`block_safe_only` ・`chain_cancel_only` | `refine.go:21` `refineProposals`（同一） |
| 中断（context の取り消し） | `cancel.go`（バイト同一）・`setplay.go:157` `SuggestContext`。SP の画面は Worker を terminate する |
| `truncated` の 3 つの上限（`engineSafetyCap=6000` ・`maxChainUnits=2000` ・`maxChainLen=8`）と `defaultLimit=200` ・`maxLimit=3000` | 本体 `service.go:42/637/622/50/51`、SP `:42/582/567/50/51` |
| 重複のまとめ `dedupeByRecipe` と隣り合いの並べ替え（M47-05） | `refine.go:73` ほか（同一。等しさの鍵だけが上の `recipeHash` の違い） |
| 安全飛び（5F ・6F ・真） | 計算の側には無い（両方とも `mode=filler&remain=N` で呼ぶだけ）。値の出どころは、本体＝DB の `characters.custom_states.safe_jump`（マイグレ 000010）を画面の `safeJump.ts` が読む ／ SP＝moves DB の `safeJump` を `internal/repository/setplay/repository.go:71` → `engine.SafeJump`（`engine/engine.go:60`）が読む |

- `M52-07`（`SuggestForCombo` の `suggest_for_combo.go` への切り出し）：SP は v0.3.0 の取り込み（2026-10-25）で同じファイル名 ・関数名の形へ揃えた（`docs/upstream-diff.md`）。
- `M52-08`（ハンドラ `GetSuggestions` の分割）：SP はハンドラを持たず、`engine/query.go` の `ParseQuery` 1 関数が同じ役。
- `M52-16`（`SetplaySuggestionSection.tsx` の分割）：SP の画面は別に作られていて、取り込んでいない（`docs/progress/upstream-71c8d7a-report.md`）。

### C-3 同じ入力で結果が違う例

**作れなかった。全件一致した。**

1. **全件の照合**：本体のコードで正解を作り直した（SP にコミット済みの `scripts/upstream-oracle/standalone_oracle_test.go.txt` を本体のコピーへ置き、マイグレを流した本物の SQLite DB で本体のハンドラ ・サービス ・リポジトリを通した）。条件は 32 キャラ × KA 8 個（−1 ・0 ・7 ・25 ・43 ・61 ・79 ・100）× クエリ 21 個 ＝ 5376（meaty ・gap ・filler、安全飛びの真 ・5F ・6F、絞り込み 3 つ、target_move、誤りのクエリ 7 種）。HTTP 200 のセル 3584、`truncated=true` のセル 716、行の合計 2,037,127。1 セルごとに `totalFound` ・`truncated` ・`reason` ・行数 ・行の正準形の sha256 を見る。

```
--- PASS: TestStandaloneOracle (439.12s) / cells: 5376 / EXIT=0
$ cmp $S/C/honke_oracle_full.json /home/user/tacpendium-setplay/engine/testdata/upstream_oracle.json → CMP_EXIT=0
$ go test -count=1 -v -run 'TestConformance' ./engine/        （SP のコピー）
--- PASS: TestConformance_CandidatesMatchUpstreamRepository (0.07s)
conformance_test.go:332: 突き合わせた条件: 5376(キャラ 32 ・不一致 0)
--- PASS: TestConformance_UpstreamOracle (130.80s) / EXIT=0 / FAIL 0
```

2. **先頭 5 行の照合**：ryu ・kimberly ・jp × KA 25 ・43 × クエリ 5 種の 30 条件。`diff first_honke.txt first_sp.txt` → DIFF_EXIT=0（両方 140 行）。抜粋（逐語）:

```
## ryu KA=43 q="" status=200 totalFound=479 items=200 truncated=false
## kimberly KA=43 q="mode=gap&limit=3000" totalFound=601 items=601
## ryu KA=25 q="" totalFound=33
  1 mode=meaty S=12 N=15 L=26 TA=36 G=0 R=0 hadoken_heavy:target:true
  5 mode=meaty S=22 N=5 L=26 TA=6 G=0 R=0 standing_light_punch:filler:true,crouching_heavy_punch:target:true
```

- **照合の外**：`alreadyAdopted` と `moveId`（SP に無い）、`Votes` が空でない場合（SP の並びは票で変わる）、取り消しの経路、SP の画面で足す「重ねたときの有利」（画面側の計算）。

### C-4 技のデータの差

| 項目 | 本体 | SP |
|---|---|---|
| キャラ数 | CSV 32 本（`character_data/*.csv`） | 32（`data/moves/index.json`） |
| 技数 | CSV 2,827 行 | 3,151 件（キャラごとの `moveCount` と実件数は全員一致） |
| 安全飛び | `custom_states.safe_jump`（マイグレ 000010） | 32 キャラ全員 `safeJump` あり（null 0）。既定 `{true:43,f5:42,f6:41}`、例外はダルシム 73/72/71 ・春麗 47/46/45 ・リリーと A.K.I. 45/44/43 ・ザンギエフ 44/43/42 |
| データの版 | `games.current_data_version='2026.08.03.01'`（000002 の 14 行目） | 全体 `dataVersion=71c8d7a…`（= lock）。キャラ別は 30 キャラが `ffdb69e4…`、kimberly と arjun が `ebd2768d…`。ゲーム版の文字列は持たない（`data/` と `web/src` で `2026.08.03` ・`gameVersion` が 0 件） |
| マイグレ | `migrations/` は 30 ファイル＝000001〜000015（最大 `000015_data_seed_arjun`） | `internal/migrationpin/applied.sha256` は 30 行。本体の `internal/migrationpin/applied.sha256` と並べ替えて一致（`SAME_PIN`）。本体の `migrations/` で `sha256sum -c` → OK 30 |

- **技数の差 324 の中身**：CSV に無く、本体のマイグレが入れる行。全キャラに 10 行（移動系 9 code と `drive_reversal`）で 320、残り 4 行は連打版（ダルシム `crouching_light_punch_rapid` 1 ・ザンギエフ 3）。CSV にだけある技は 0 件。⇒ 本体の DB の行と SP の JSON は同じ集合である（推測：本体の DB では数えていない。マイグレの中身の一致と、`TestConformance_CandidatesMatchUpstreamRepository` の PASS からの推測）。
- **列の値**：startup ・active ・recovery ・total ・on_hit ・on_block ・damage ・is_aerial ・is_projectile ・is_derived ・startup_basis ・chain_cancel_total ・fastest_unreachable ・category ・original_move_code の 15 列を CSV の全 2,827 行と JSON で比べ、不一致 0 件。
- **SP の取込で落ちる技**：0 件（`internal/movesdb/load.go:176-181` は `moves` を `WHERE` なしで全件読む。`build.go` の `buildCharacter` に技を除く分岐は無く、上書き表の未知のキャラ ・技 ・親はエラーで止まる。`docs/data/moves-db.md` も「CSV に無く本家 DB が seed する技（移動系 9 code ・drive_reversal ・連打版）も含む」）。

## 5. D 共通にできる境目

### D-1 依存

**本体 `internal/service/setplay`（本番コードの import）**

| ファイル | import |
|---|---|
| `service.go` | `context` ・`errors` ・`fmt` ・`sort` ・`strings`、`internal/model` ・`internal/repository/setplay` ・**`internal/service/setup`** |
| `suggest_for_combo.go` | `context` ・`errors` ・`fmt`、`internal/model` ・**`internal/repository/combo`** ・`internal/repository/setplay` |
| `setplay.go` | `context` ・`errors` ・`sort` |
| `cancel.go` | `context` |
| `rapid.go` ／ `approach.go` | `strings` ・`repository/setplay` ／ `model` ・`repository/setplay` |
| `refine.go` | なし |

- 推移的に入る自前のパッケージ（`go list -deps`）は 11 個＝`model` ・`repository/{combo,setplay,setup,preset}` ・`recipehash` ・`service/{depcheck,notation,validation,setup,setplay}`。標準では `database/sql` ・`log/slog` ・`crypto/sha256` も推移的に入る。
- API 層 `internal/api/setplay/handler.go` は `echo/v5` ・`log/slog` ・`net/http`。context は `c.Request().Context()`（`:60`）。リポジトリ層は `database/sql`（`New(db *sql.DB)`）。設定（config）は提案の計算からは参照していない（上の import に `internal/config` は無い）。

**SP**

- `internal/service/setplay` は同じ構成で、`service/setup` と `repository/combo` が無い。代わりに `service.go` が `strconv`、`votes.go` が `sort` ・`strings`。
- `engine/api.go`：`bytes` ・`context` ・`encoding/json` ・`errors` ・`fmt` ・`math` ・`net/url` ・`strconv` ／ `engine/query.go`：`fmt` ・`net/url` ・`strconv` ・`strings` ／ `engine/engine.go`：`context` ・`fmt`。
- `internal/repository/setplay`：`context` ・`encoding/json` ・`errors` ・`fmt` ・`sort`（DB は無い。読み口は JSON）。
- `engine` と `service/setplay` を合わせた推移的な自前のパッケージは 4 個（`repository/setplay` ・`model` ・`service/setplay` ・`engine`）。`database/sql` ・`log/slog` ・`crypto` は入らない。`cmd/wasm/main.go` は `engine` ・`syscall/js`。

### D-2 両方が同じ入出力の型で呼べる最小の単位

- **公開関数で入出力の型まで同じなのは、エンジン `setplay.go` だけ**（バイト同一。DB を読まず、技の配列を受けて提案の配列を返す純関数）:

```go
// 本体 ・SP とも internal/service/setplay/setplay.go:148 / :157
func Suggest(knockdownAdvantage int, moves []Move, target Target, opt Options) ([]Suggestion, error)
func SuggestContext(ctx context.Context, knockdownAdvantage int, moves []Move, target Target, opt Options) ([]Suggestion, error)
```

  `Move`（`:41`）・`Target`（`:52`）・`Suggestion`（`:63`）・`Options`（`:82`）・`DefaultOptions`（`:116`）も同一。

- 中身まで同一の非公開関数（同じパッケージの中からしか呼べない）:

```go
func refineProposals(props []Proposal, params SuggestParams, mode string) []Proposal            // refine.go:21（両方）
func rank(props []Proposal, mode SuggestSort, gap bool)                                         // 本体 service.go:991 / SP :934
func checkSuggestPreconditions(ka int, params SuggestParams) (mode string, early *SuggestResult, err error) // 本体 suggest_for_combo.go:84 / SP :57
func suggestTargets(ctx context.Context, ka, landing int, mode string, params SuggestParams, mat *suggestMaterial) ([]Proposal, bool, error) // 本体 :182 / SP :153
func buildFillerUnits(singles, cands []setplayrepo.MoveCandidate, parentsByChild map[int64][]int64, budgetCap int, probe *cancelProbe) ([]fillerUnit, bool) // 本体 service.go:694 / SP :639
```

  ただし `Proposal`（フィールドが違う）と `SuggestParams`（`Votes` の有無）は、両者で**型の定義が違う**。

- リポジトリの行の型 `MoveCandidate` ・`MoveDerivation` は構造体の定義が同一（抜き出した定義の diff が EXIT=0。本体 `repository.go:22/51`、SP `:31/60`）。違うのは読み口だけ＝本体 `ListCharacterMoveCandidates(ctx, characterID int64)`（SQL）／ SP `Store.ListCharacterMoveCandidates(ctx, characterCode string)`（JSON）。
- サービスの入口 `Service` のインタフェースは型が違う（C-2）。

### D-3 Go の module の関係

- SP の `go.mod` は `module github.com/plexiblinp/tacpendium-setplay`。require は `modernc.org/sqlite` と indirect だけで、**本体（`github.com/plexiblinp/tacpendium`）は require していない**。`replace` 行は無い。`vendor/` は無い。
- SP の `*.go` ・`go.mod` ・`go.sum` を `plexiblinp/tacpendium"` ・`plexiblinp/tacpendium/` ・`combomgr` で grep した結果、当たりはコメント 1 件だけ（`internal/service/setplay/setplay.go:4`「別リポ autopilot-combomgr/…」）。import の当たりは 0 件。
- **関係はソースのコピー**で、import パスを `tacpendium/internal` → `tacpendium-setplay/internal` へ書き換えている（`docs/upstream-diff.md`）。
- 本体の module を使うのは `scripts/upstream-oracle/standalone_oracle_test.go.txt` だけ（拡張子 `.txt` でビルドの対象外。`run.sh` が公開版のチェックアウトへ一時に写して回す）。
- SP の運用の規則（`docs/maintenance.md:120`）：「**上流由来のコード**（同じパスが公開版 tacpendium にある。…）は直さない。…直すなら本家で直して取り込む。」追従は `upstream/watch.sh`（見張るパスの例＝`internal/service/setplay` ・`internal/repository/setplay` ・`internal/api/setplay` ・`internal/model` ・`internal/seedgen` ・`moveindex` ・`sanumber`。README によればほかに UI ・文言 ・データ ・migrations）を `upstream-watch.yml` が毎日回し、赤になったら `/sync_upstream <SHA>` で取り込む。公開版は「リリース時だけ更新される」。

### D-4 画面の部品で両方に同じ形で在るもの

| 本体 | SP | 一致の具合 |
|---|---|---|
| `SetplayTargetPicker.tsx` | `TargetPicker.tsx` | 中。区分の select ＋ optgroup の技の select の作りは同じ。値の型 ・データの取り方 ・解除ボタンの有無が違う |
| `SetplayConditionPanel.tsx` ＋ `SetplayRangeFields.tsx` | `ConditionsPanel.tsx` 1 ファイル | 中。i18n キーと data-testid の語幹が共通（`setplay-n-max` ↔ `n-max` 等）。状態は本体 `cond`（フックの戻り値）／ SP `form`（FormState）＋ onChange |
| `SetplaySuggestionResults.tsx` ＋ `SetplaySuggestionRow.tsx` | `Results.tsx`（Row を中に持つ） | 低。状態の分岐（idle ・canceled ・loading ・error ・負の KA ・0 件 ・truncated）は対応。行の操作は全く違う |
| `useSetplaySuggestionConditions` | `lib/formState.ts` ＋ `lib/conditions.ts` | 欄の名前は同じ（nMinText ・nMaxText ・gMinText ・gMaxText ・remainText ・approachOnly ・blockSafeOnly ・chainCancelOnly）。`parseIntInRange` ・`selectAllOnFocus` は同じ考え方（SP のコメントに「本家と同じ」） |
| `suggestionKey` | `itemKey`（`lib/notation.ts:30-32`） | 形は同じ（`[種類:]` ＋ 技の並び ＋ `#n`）。並べるものが本体 moveId ／ SP code |

Props（逐語）:

```ts
// 本体 SetplayTargetPicker.tsx
interface Props {
  characterId: number;
  value: number | null; // 選択中の moveId
  onChange: (moveId: number | null) => void;
}
// SP TargetPicker.tsx
interface Props {
  moves: readonly Move[];
  notation: NotationKind;
  value: string | null;
  onChange: (code: string | null) => void;
}
// 本体 SetplayConditionPanel.tsx
interface Props {
  cond: SetplaySuggestionConditions;
  characterId: number;
  knockdownAdvantage: number;
  safeJumpValues: SafeJumpValues | null;
  showSlowWarning: boolean;
  onSearch: () => void;
  onSafeJump: (kind: SafeJumpKind) => void;
}
// SP ConditionsPanel.tsx
interface Props {
  form: FormState; onChange: (f: FormState) => void;
  characters: readonly ManifestCharacter[]; lang: Lang;
  moves: readonly Move[]; notation: NotationKind; running: boolean;
  onRun: (c: Conditions) => void; onReset: () => void;
  flavor: Flavor; onTrial?: () => void;
}
// 本体 SetplaySuggestionRow.tsx の RowProps
{ suggestion: SetplaySuggestion; comboId: number; characterId: number;
  displayName: (moveId: number, code: string) => string;
  safeJumpKind: SafeJumpKind | null; moves: readonly Move[];
  onAdopted: () => void; onReject: () => void; }
// SP Results.tsx の RowProps
{ recipe: string; frameLabel: string; advantage: string | null; canonical: string;
  recipeKey: string; good: number; bad: number; mine: MyVote | undefined;
  voting: boolean; onVote: (v: VoteValue) => void; onHide: () => void; }
```

本体の `SetplaySuggestionResults` の Props は 21 フィールド（`SetplaySuggestionResults.tsx:10-32`）、SP の `Results` は 7 フィールド（`run` ・`onCancel` ・`movesByCode` ・`notation` ・`myVotes` ・`onVote` ・`share`。`Results.tsx:34-44`）。**両者の React の主版が違う**（18 ↔ 19。A-3）。

## 6. E 改善の要望 4 件の今の状態

### E-1 安全飛び

**両方とも、安全飛びは独立したモード ・タブではなく、「有利調整」（`mode=filler`）の欄の中のボタン群**。押すとそのキャラの値を `remain` にして filler を回す。計算の側に安全飛び専用の引数は無い。

| | 本体 | SP |
|---|---|---|
| モードの切り替え | `SetplayConditionPanel.tsx:181-203`（重ねる ／ 汚連携 ／ 有利調整） | `ConditionsPanel.tsx:48`（`MODES`）・160-169 |
| ボタンの場所 | `SetplayRangeFields.tsx` の `SetplayFillerFields`（58-83） | `ConditionsPanel.tsx:250-279`（`isFiller` の分岐の中の `data-testid="safe-jump"`） |
| 値の出どころ | `safeJump.ts` の `parseSafeJump`（`characters.customStates.safe_jump`）・`SetplaySuggestionSection.tsx:43-48` | `lib/data.ts:7-18` の `safeJumpSchema`（JSON の `safeJump`）・`engine/engine.go:51-68` |
| 押したとき | `useSetplaySuggestionSearch.ts:39-49` `runSafeJump`＝`buildParams({mode:"filler", remain:v, approachOnly:false})` | `lib/formState.ts:144-147` `safeJumpConditions`＝`mode:"filler"` ・`remain` ・`safeJump:kind` |
| API ・クエリ | `GET /api/combos/:comboId/setplay-suggestions?mode=filler&remain=<V>`（`approach_only` は送らない） | WASM の suggest に `mode=filler&remain=<V>`（`lib/conditions.ts:87-104`。`approach_only` は `safeJump==null` のときだけ）。URL の共有キー `sj`（filler 以外では捨てる） |
| 結果の行 | `SetplaySuggestionResults.tsx:145-153`・`SetplaySuggestionRow.tsx:62-64`（`safeJumpRowLabel`）・`suggestionInput.ts:24-26`（キーの先頭に kind） | `Results.tsx:107-111,165`・`lib/notation.ts:29-31`（`itemKey`） |
| 採用 ・保存 | `SetplayAdoptPanel.tsx` ・`useSetplaySuggestionAdopt.ts` ・`safeJump.ts` の `listJumpAttackCandidates` ／ `buildSafeJumpSteps`（「繋ぎ ＞ 前ジャンプ ＞ 選んだ技」）・`adoptName.ts` | 採用は無い。ジャンプから出す技を選ぶ処理も無い（`web/src` のテスト以外で `jump_forward` ・`jumping_` ・`isAerial` が 0 件） |
| ほかに参照する所 | `SetplayLimitationNotice.tsx`、`locales/*.json` の `setplay.safeJump*` | `lib/share.ts:24-26`・`lib/telemetry.ts:73`・`lib/appRun.ts:38-44`（`withSharedSafeJump`）・`shared/api.ts:61`・`locales/*.json`・`web/e2e/setplay.spec.ts`・`web/edge/beacon-layout.json` |

- 本体は「安全飛びかどうか」を `mode` が filler かで判定している（`SetplaySuggestionSection.tsx:94`・`SetplaySuggestionResults.tsx:145,153`）。SP は URL ・計測 ・共有の 3 か所で「安全飛びは filler だけ」を前提にしている。
- 推測：別のタブにするとき、計算（Go）は filler を回すだけなので変えずに済む。

### E-2 消費 ・重ねのバリエーション

**繋ぎの選び方**（本体 `service.go:598-613` `collectFillerSingles`。SP も同一）＝ (1) `total ≥ 1` (2)「target_combo かつ is_derived」ではない (3) 単独入力不可ではない（`isSoloUnavailable`＝親あり かつ basis が standalone か unknown。:280-297）。**category では絞らない**（:594「is_derived / rush_variant / setup_only 単独では絞らない」）。当てる技の自動列挙（:801-866）では system は種別が空になって外れ、damage が 0 ／ NULL の技も既定では外れる（:860）。

| # | 今の提案に出るか | どこで落ちるか ・根拠 |
|---|---|---|
| ① ラッシュ必殺技 | 出ない | **データに無い**。rush_variant 528 行の元技は normal 388 ・unique 140 で、special は 0 件。`moveTargetType` も「元 special のラッシュ」には種別を付けない（`service.go:183-192,844` のコメント） |
| ② パリィの空振り | **出る** | 下の詳細 |
| ③ 弱攻撃の硬直をラッシュでキャンセル | 出ない | **データに無い**。rush_variant の startup は「ニュートラル起点で、ラッシュを最速キャンセルして技を出したときのラッシュ分 ＋ 技分」の通し値（ドメイン知識集成 96 行目）で、弱攻撃からキャンセルしたときの値は無い。CSV ・マイグレ ・SP の data で「キャンセルラッシュ」「cancel_rush」が 0 件 |
| ④ ラッシュから最速ジャンプ ・ステップ | 出ない | **データに無い**。rush_variant の元技は normal と unique だけで、system（ジャンプ ・ステップ）のラッシュ版は無い。`drive_rush` という code は CSV ・マイグレ ・data で 0 件 |

**② の詳細**

- データ：全 32 キャラに `drive_parry`（category=system）。値は startup 1 ・active 12 ・recovery 33 ・total 45 ・damage 0 ・standalone ・親なし（`ryu.csv` 23 行目、`data/moves/ryu.json`）。
- 選ばれ方：繋ぎのゲートを通る。当てる技としては system で種別が空になり自動列挙に入らず、target_move で直接指定しても system は常に外される（`service.go:821`・`refine_test.go:314-330`）。
- 実データでの実行（SP のエンジン。C-3 で本体と全件一致を確かめたエンジン）:

```
./run ryu 50 "mode=meaty&limit=3000" drive_parry
  drive_parry(f) standing_light_punch(t)  S=49 N=3 …
items=1190 totalFound=1190 … rows_containing[drive_parry]=5
./run ryu 60 "mode=meaty&limit=3000" drive_parry  → 例 drive_parry(f) axe_kick(t) S=55 N=7 ／ 3000 行中 4 行（totalFound=4184）
./run ryu 100 "mode=meaty&limit=3000" drive_parry → 例 standing_light_punch(f) drive_parry(f) hadoken_heavy(t) S=70 N=32 ／ 3000 行中 12 行
./run ryu 50 "mode=filler&remain=5&limit=3000" drive_parry → drive_parry(f) ／ 27 行中 1 行
./run ryu 40 "mode=meaty&limit=3000" drive_parry  → 0 行（45F が予算 KA+2−NMin−startup を超える）
```

- 推測：開発者が見かけなかったのは、パリィの行が 45F と長く一部の KA でしか出ず、出ても数行で、1 ページ目（既定の並び＝持続が深い順）に来にくいため。
- 参考：ラッシュ版（rush_variant）は繋ぎとして出る（ryu KA 60 で `rush_standing_light_punch(f) hadoken_heavy(t) S=36 N=26` など 3000 行中 158 行）。`standing_light_punch(f) rush_standing_light_punch(f) …` の形の行も出るが、これは弱 P の全体 13F にニュートラル起点の通し値を足したもので、③の「硬直のキャンセル」とは別の計算。当てる技にするには `target_types=normal_rush` が要り、既定の種別（normal ・unique ・special_projectile。`engine/query.go:56-62`）には入っていない。
- ③ ・④ に要るフレームの値（弱攻撃の硬直をラッシュでキャンセルしたときの消費 ・ラッシュからジャンプ ／ ステップしたときの消費）は、両リポジトリのデータに無い（上の検索）。followup の行（L3298）も「③④は再計測が要る」と書く。

### E-3 ジャンプ攻撃

| キャラ | code | startup | active | recovery | total | onHit | onBlock |
|---|---|---|---|---|---|---|---|
| ryu | jumping_light_punch | 4 | 10 | 33 | 46 | null | null |
| ryu | jumping_heavy_kick | 10 | 8 | 29 | 46 | null | null |
| ken | jumping_light_punch | 5 | 7 | 35 | 46 | null | null |
| ken | neutral_jumping_heavy_kick | 6 | 6 | 35 | 46 | null | null |
| chun_li | jumping_light_kick | 4 | 8 | 39 | 50 | null | null |
| chun_li | jumping_medium_punch | 7 | 15 | 29 | 50 | null | null |
| juri | jumping_heavy_punch | 12 | 6 | 29 | 46 | null | null |

- 全キャラで `category=normal` かつ `isAerial` の行は 201 行。201 行とも onHit ・onBlock が null、`fastestUnreachable` が true、親が空、code が `jumping_` を含む（CSV と JSON で同値）。ryu の `jump_forward`（system）の total は 43F、ジャンプ攻撃の total は 46F（差の理由は調べていない）。
- **どこで落ちるか**:
  - 当てる技の自動列挙：`fastest_unreachable` で外れる（`service.go:836-846`）。ドメイン知識集成 §5（97-105 行目）は、C 型（通常のジャンプ攻撃）を「target 不可（着弾可変）。filler として有効。セーフジャンプの担い手」とする。`is_aerial` はラッシュ版の自動生成から外す印で、判定には使われない（同 §7-2）。
  - **繋ぎ：出ている**（total 46F の 1 単位）。`./run ryu 60 "mode=meaty&limit=3000" jumping_light_punch` → `jumping_light_punch(f) axe_kick(t) S=56 N=6` ほか 5 行。chun_li KA 60 で `jumping_light_kick(f) yoso_kick(t)` ほか 3 行。
  - **target_move で直接指定：出る**。`./run ryu 60 "mode=meaty&target_move=jumping_heavy_kick&limit=3000"` → 265 行（例 `standing_medium_punch(f) standing_medium_punch(f) jumping_heavy_kick(t) S=54 N=8`）。直接指定では種別 ・damage ・is_derived ・is_aerial ・`fastest_unreachable` の条件が掛からない（`service.go:813-823`）。ジャンプの親は前に付かない。
  - 「ガード時 0F 以上だけ」：onBlock が null の技は常に通さない（`refine.go` の `blockSafe`）。
- **`normal-jump-attacks-have-no-parent-rationale`（followup L1112）との関係**：同行は「通常ジャンプ攻撃に `move_derivations` の親（jump_*）を付けない」という裁定に設計書の根拠が無いという指摘（状態＝未着手、宛先＝`CHANGE-154`〔DES-003 §3.3〕）。回帰ガードは `internal/infra/migration/migrate_m1403f_test.go:338` `TestRun_M1403f_JumpNormalsHaveNoParent`。データ上は 201 行とも親が空で、提案の表記にジャンプが前に付かない（上の例のとおり）。`docs/handover/archive/` で同スラッグは 0 件。

### E-4 構えの技

名前の確認：アレックス＝ブレイカー・スタンス（`prowler_stance`）、エレナ＝リンクスワール（`lynx_whirl_*`）、ヤスミン＝ムカ・ン・ランギット（`mukha_ng_langit_*`）。

| キャラ | code | su/act/rec/tot | 欠けている値 ・特徴 | 提案での扱い（SP のエンジンで実行） |
|---|---|---|---|---|
| 春麗 | `serenity_stream`（行雲流水） | 1/89/0/89 | on_hit ・on_block 空。standalone | 繋ぎに入る（KA 94 ・filler remain 5 で `serenity_stream(f)` 1 行） |
| 春麗 | 派生 6 技（orchid_palm ・snake_strike ・lotus_fist ・forward_strike ・senpu_kick ・tenku_kick） | 値あり | basis が unknown ・is_derived ・親は serenity_stream。notes_tool「構え継続した場合のフレームは複雑なので申し送り」 | 単独入力不可で、繋ぎにも自動列挙にも入らない。target_move で直接指定すると出るが、親の表記が付かない（例 `… lotus_fist(t)`） |
| 春麗 | `serenity_stream_cancel` | 1/37/0/37 | unknown ・親あり | 単独入力不可で除外 |
| アレックス | `prowler_stance` | **全部空** | unknown。notes_tool「タイミング自由で全体等の概念がない。発生もインゲームでは計測できない」 | 親として表記にだけ出る |
| アレックス | 派生 13 技（prowler_stance_cancel ・low_rush ・palm_jab ・heavy_lariat 等） | 値あり | through ・親は prowler_stance。notes_tool「即解除のフレーム。解除をしないと構えが継続するので本来はより複雑だが扱わない」。`sweep_combination` だけ standalone | 繋ぎにも当てる技にも出る（`standing_light_punch(f) prowler_stance(p) heavy_lariat(f) standing_heavy_punch(t)` ／ KA 47 filler で `prowler_stance(p) prowler_stance_cancel(f)`） |
| エレナ | `lynx_song_*` | 値あり | standalone | 繋ぎに入る |
| エレナ | `lynx_whirl_*`（7 行）と spinning_scythe の派生 6 行 | **su ・act ・rec ・tot が空**（scythe の派生は on_block だけ値あり） | unknown。notes_tool「複雑な派生を持つため、とりあえず move は用意するが、セットプレイの自動提案などには使えない状態。別途じっくり整理する必要がある」 | 全体が空で繋ぎに入らない。直接指定しても 0 件 |
| エレナ | leopard_snap ・harvest_circle ・mallet_smash（素 ・OD ・強化） | 値あり | standalone ・親あり＝単独入力不可 | 自動列挙では除外。直接指定すると 895 行 ・1631 行出るが、親の表記は付かない |
| ヤスミン | `mukha_ng_langit_*` | 1/59/0/59 | standalone | 繋ぎに入る |
| ヤスミン | `ulan_*` | 40/4/16/59 | through ・親は mukha | 繋ぎにも当てる技にも出る（`mukha_ng_langit_heavy(p) ulan_light(f) …`） |
| ヤスミン | `kulog_*` | **全部空** | unknown。notes_tool「複雑なのでいったんはコンボ一覧に出てセットプレイ自動走査にはでないようにする」 | 直接指定しても 0 件 |

**「後回しにした」記録の出所**（走査範囲＝本体の `docs/` と `character_data/` を `grep -r`）

| 検索語 | ファイル数 | 出現数 |
|---|---|---|
| 構え | 66 | 190 |
| スタンス | 94 | 197 |
| 後回し | 84 | 248 |
| 対象外 | 936 | 2354 |
| 行雲流水 ／ serenity_stream | 13 ／ 8 | 42 ／ 19 |
| ブレイカー・スタンス ／ prowler_stance | 11 ／ 20 | 26 ／ 34 |
| リンクスワール ／ lynx_whirl | 26 ／ 23 | 129 ／ 113 |
| ムカ・ン・ランギット ／ mukha_ng_langit | 9 ／ 10 | 38 ／ 56 |
| 申し送り ／ 別途じっくり整理 ／ セットプレイ自動走査 | 766 ／ 3 ／ 2 | 1933 ／ 22 ／ 5 |

出所にあたる記述:

1. **CSV の `notes_tool` 列**：`chun_li.csv` 36-41 行目（「構え継続した場合のフレームは複雑なので申し送り」）、`alex.csv` 27 ・34 ・40 ・41 行目（「本来はより複雑だが扱わない」「複雑なので今はセットプレイで取り扱わない」）、`elena.csv` 49-79 行目（「別途じっくり整理する必要がある」19 か所）、`yasmine.csv` 55-58 行目（「セットプレイ自動走査にはでないようにする」）。
2. **`docs/seed-data/setplay-move-notes.md`**（冒頭「将来対応へ申し送るための一次記録」。旧の置き場 `docs/human-notes/setplay-move.txt` から 2026-08-12 に移動）：エレナの節 15-34 行目「将来別途検討する」、春麗の節 47-70 行目「現時点ではエッジケースとして申し送る」。**アレックスとヤスミンの節は無い**。
3. **`docs/seed-data/moves-input-background.md`**（最終更新 2026-08-23）：253-257 行目＝行雲流水「構え維持の連続派生は setplay-move-notes.md の将来課題」、259 行目＝リンクスワール「フレーム空欄を許容して投入する判断が確定」。
4. ほか：`docs/seed-data/input-notes.md`（「別途じっくり整理」1 件）、`character_data/command-correction-history.md`（行雲流水 8 件 ・セットプレイ自動走査 1 件）、`docs/progress/phase4/20260902-M14-03f-manual-input-list.md`（親の付与の一覧。227-384 行目）、`docs/progress/M48-01-report.md`（861-926 行目。NULL の行の表）。

**commit メッセージ**（`git log --all --format='%h %ad %s' --date=short`。shallow で 371 commit ・2026-11-02〜11-10 の範囲）：構え ・スタンス ・後回し ・対象外 ・行雲流水 ・ブレイカー ・リンクスワール ・ムカ ・serenity ・prowler ・lynx ・mukha はすべて 0 件。「派生」は 2 件（どちらも `M52-14/seedgen` の commit で構えとは無関係）。この範囲より古い commit は確認不能。

### E 補 関係する followup の行（`docs/handover/followup-backlog.md`）

| 行 | スラッグ | 割付 | 状態（要旨） |
|---|---|---|---|
| L3297 | `setplay-safe-jump-separate-tab` | セットプレイの改善の束 | 未着手（D-1308 ・D-1309） |
| L3298 | `setplay-consumption-variations` | 同上 | 未着手。③④は再計測が要る。単体版にもまだ無い |
| L3299 | `setplay-jump-attack-active-and-dummy-advantage` | 同上 | 未着手。MS の後半（マイグレ。RESEARCH の後） |
| L3300 | `setplay-stance-special-patterns` | 同上 | 未着手（D-1198 ・D-1308）。再計測が要る |
| L2997 | `setplay-multihit-block-advantage` | 未割付 | 未着手 |
| L3000 | `setplay-approach-moves-storage` | 未割付（開発者の判断待ち） | 未着手 |
| L2862 | `safe-jump-character-specific` | 未割付（将来課題） | 未着手 |
| L2947 | `setplay-parent-prefix-jump-order` | M47 の候補（M45 でもよい） | 未着手（D-1067 で画面の後続の候補へ） |
| L3203 | `setplay-filler-only-limit-dup` | `suggestFillerOnly` を触るサブ | 未着手（D-1299） |
| L3218 | `setplay-suggest-query-edge-behaviors` | M52 の後 | 未着手（急がない。D-1299） |
| L1112 | `normal-jump-attacks-have-no-parent-rationale` | `CHANGE-154`（DES-003 §3.3。D-707） | 未着手 |

## 7. F その他

### F-1 更新の頻度

- **`tacpendium-setplay`**：最後の commit `f633685 2026-11-10 01:42:25 +0900`。`git log --since=2026-10-11 --oneline | wc -l` → 119（＝全 commit。最初の commit `61e11ec` が 2026-10-18 の公開の 1 commit で、全履歴が 30 日以内）。推測：S0〜S7 の開発の履歴は公開の 1 commit にまとめてある（SP の `AGENTS.md` §2「公開は 1 コミットにまとめる」）。
- **本体の提案の部品 ・計算**（`git log --since=2026-10-11 --oneline -- <path> | wc -l`。**shallow のため 2026-11-02 以降しか見えない**）:

| パス | 数 | 補足 |
|---|---|---|
| `internal/service/setplay` | 1 | 境界の graft `ab891f2` だけ（全ファイルを足したように見える。実際の変更とは言えない） |
| `internal/api/setplay` | 1 | 同上 |
| `internal/repository/setplay` | 1 | 同上 |
| `web/src/features/setplay` | 5 | `ab891f2` を除くと 4＝`6ad66d5`（11-06。M50-03 の色の置き換え）・`e628013` ・`90de0d4`（11-07。M52 の golden の追加）・`a83182b`（11-07。`SetplaySuggestionSection` の分割） |

**SP の公開後（2026-10-25 以降）の画面の変更**（SP の `web/src/lib/changelog.ts` ＝4 件 ＋ 報告）:

1. 10-25：重ねる提案の行に「ガード ±0 / ヒット +6」の有利（`lib/advantage.ts`。エンジン ・データは不変）・ヘッダの中央寄せ（サイト名でリセット）・画面の先頭に更新履歴（直近 10 件）。
2. 10-27：アルジュンに対応（公開版 v0.3.0）。ターゲットコンボと `j.` の表記を本家に合わせた。
3. 11-07：KA の欄に「これは何？」（測り方の説明 ・SVG の図 ・例〔リュウ、KA 32〕と「この例で試す」）。
4. 11-09：本家の対応言語の案内を 5 言語へ（公開版 v0.4.0）。
5. 11-09（更新履歴には無い）：Worker の誤りの応答を `Cache-Control: no-store` に（デプロイ直後の 404 に 1 年のキャッシュが付いた不具合）。

### F-2 SP の README ・公開の案内にある本体との関係（逐語）

- README：「**非公式**のファンメイドツール。…Tacpendium のセットプレイ自動提案機能を、単体で使えるように切り出したものです。」「サーバでは計算しません。配信は静的ファイル（画面・技データ・計算エンジンの WebAssembly）だけで、計算は利用者のブラウザの中（Web Worker）で行います。」「技・フレームデータは公開版 Tacpendium（https://github.com/plexiblinp/tacpendium）から取り込みます。」
- NOTICE:4：「本ファイルは Tacpendium-Setplay（Tacpendium のセットプレイ自動提案の単体版。以下「本サービス」）に付随する告知である。」
- NOTICE:49-50：「公開版 Tacpendium の撤退ポリシーを引き継ぎ、同プロジェクトで取り下げられたデータは本サービスからも取り下げる。」
- NOTICE:77-79：「公開版 Tacpendium（AGPL-3.0-or-later）から次のコードを移植している（同じライセンス）: internal/seedgen・internal/moveindex・internal/sanumber・internal/gameversion（S2）、internal/service/setplay・internal/repository/setplay・internal/model の一部（S3）。」
- `docs/maintenance.md:120`：「**上流由来のコード**（同じパスが公開版 tacpendium にある。…）は直さない。…直すなら本家で直して取り込む。」
- CONTRIBUTING.md:11：「**フレームデータの誤り**は、データの取込元である公開版 Tacpendium の窓口（`NOTICE` の連絡先）へお願いします。」
- 画面（`web/src/locales/ja.json`。`Guide.tsx:32-41` が表示し、リンク先は `https://github.com/plexiblinp/tacpendium`）：:12「このサイトは、SF6 のコンボ管理アプリ「Tacpendium」からセットプレイ自動提案だけを切り出した Web 版です。」／ :13「Tacpendium（PC で動く無料アプリ）では、自分のコンボを保存してセットプレイ・確定反撃と紐付けたり、カウンターや相手の体格などの状況まで記録・比較したり、CSV や画像に書き出したりできます。」／ :14「Tacpendium を見る」／ :224（footer）「技・フレームデータ © plexiblinp and the Tacpendium contributors(CC BY-SA 4.0。形式の変換・表記の追加・計算あり)」。

## 8. 想定外の発見 ・矛盾の事実

1. **`D-1309` ・`M54-overview` §2 #3 の前提と実物が違う**：「提案をサーバで事前に計算し、結果を静的に出している」は実物と合わない。実物は「技のデータと WASM のエンジンを静的に配り、利用者のブラウザで毎回計算する」（S5 の決定「計算方式 C」2026-10-11。繋ぎ表の仕組みは S6 で削除）。SP の HANDOVER §0 ・§3 ・D11 の文面には当初の構想（CI が全パターンを事前計算）が残っている。
2. **計算は今、両方で同じ**：本体の今の `internal/` ・`migrations/` ・`character_data/` は SP の lock（公開版 `71c8d7a`）とバイト単位で同じで、5376 条件の出力も一致した。⇒ 計算の側で「`tacpendium-setplay` が先を行っている」部分は無い（SP だけにあるのは票の並べ替え `applyVotes` で、計算の結果の集合は変えない）。SP の先を行く部分は画面だけ（§3）。
3. **SP は本体の計算を「直さない」規則を持つ**（`docs/maintenance.md:120`）。上流由来のコードは本家で直して取り込む。追従の仕組み（`upstream/watch.sh` ・`upstream-watch.yml` ・`/sync_upstream` ・`scripts/upstream-oracle`）が既に在る。⇒ `M54-overview` §2 #5 の候補 (b)「本体が正本 ＋ 対応表と手順」に近い形が SP 側に既に在る（事実の記録。どちらにすべきかは書かない）。
4. **SP の取込元は公開版であり、公開版は「リリース時だけ更新される」**：本体の変更が SP に届く経路は、本体 → 公開版のリリース → SP の `/sync_upstream`。
5. **② パリィの空振りは今の提案に出る**（E-2）。followup L3298 の「今の提案に出るかを先に確かめる」への答えは「出る（KA 50 以上で数行。KA 40 では出ない）」。
6. **ジャンプ攻撃は繋ぎとしては既に出ている**（E-3）。また target_move で直接指定すると `fastest_unreachable` の除外が掛からず当てる技として出る（親の表記は付かない）。
7. **設計書の節の在り処**：提案の画面の節は `05-screen-design.md` §5.6 の番号付きの項目 12 で、見出しを grep しても当たらない（§1.2）。
8. **React の主版が違う**（本体 18 ／ SP 19）。D-4 の部品を共有するなら影響しうる事実。
9. **本体の clone が shallow**：F-1 の本体の数と E-4 の commit メッセージの検索は 2026-11-02 以降に限られ、`71c8d7a` に当たる本体の commit は確認不能。
10. **SP の画面の安全飛びのボタンは欄の値を書き換えない**（本体は remain の欄に値を入れる。B-2）。同じ操作で画面の状態が両者で違う。
11. **SP の `Guide` は本体の制約の告知（9 点）を置き換えたもの**（`Guide.tsx:1`）。本体の `setplay.limitations.*` は SP に無い。

## 9. 要決定事項（開発者 ・設計卓が決めること。推奨は書かない）

1. **B の差分のうち、取り込みの対象の候補（一覧）**：SP のみの要素＝キャラ ・KA の入力（本体はコンボの値で決まる）／ KA の案内（これは何？・図 ・お試し）／ 使い方 ・注意と対策 ・レシピのルール（`Guide`。本体の制約の告知と役が重なる）／ 条件のリセット ／ 隠す ・すべて表示に戻す（本体の不採用と役が重なる）／ コピー ／ 共有 ／ グッド ・バッドと票順の並び ／ 重ねたときの有利（ガード ／ ヒット）／ 計算時間 ・キャッシュ表示 ／ 技の表記の切り替え ／ 誤りの一覧のまとめ表示 ／ 「選び方」の切り替え（種類 ↔ 1 つの技）／ ロケールの値の違う 3 本（`setplay.error` ・`fillerRemainNotBelowKnockdown` ・`targetTypeLegend`）。両方にあって違う要素＝「さらに表示」の仕組み（取り直し ↔ 画面で増やす）・安全飛びのボタンの挙動 ・計算中の「提案を出す」の可否 ・ピッカーの並びと技名 ・N の説明と弾の注記の有無。
2. **UI の取り込みと安全飛びの別タブを何本のサブにするか**：両者が触るファイルは重なる（E-1 の表の本体の列＝`SetplayRangeFields.tsx` ・`SetplayConditionPanel.tsx` ・`SetplaySuggestionResults.tsx` ・`SetplaySuggestionRow.tsx` ・`useSetplaySuggestionSearch.ts` ・`suggestionInput.ts` ・`SetplayLimitationNotice.tsx` ・ロケール）。
3. **両方へ入れやすい体制の形**を決めるための事実：(a) 共通の Go の部品 ↔ D-2（同じ型で呼べる公開関数は `setplay.Suggest` ／ `SuggestContext` だけ。サービス層は `Proposal` ・`SuggestParams` ・`Service` の型が違う）・D-3（SP は本体の module を import せず、コピー ＋ import パスの書き換え）・D-1（本体のサービスは `service/setup` ・`repository/combo` を経て `database/sql` ・`log/slog` を推移的に持ち込む。SP の推移は 4 パッケージ）。(b) 本体が正本 ＋ 対応表と手順 ↔ C の差の量（7 本の本番ファイルのうち 3 本がバイト同一、2 本が import パスだけ、差は `service.go` 127 行 ・`suggest_for_combo.go` 65 行。関数 43 同じ ／ 5 違う ／ 片方だけ 3 ＋ 3）と、SP 側に既に在る追従の仕組み（§8-3 ・§8-4）。画面は別に作られていて共通の部品は無い（D-4。React の主版も違う）。
4. **計算の結果が違うときにどちらを正にするか**：今は違う例が作れない（C-3。5376 条件で全件一致）。違いが生じうるのは、(i) SP の票による並べ替え（`Votes` が空でないとき並びが変わる）、(ii) 本体だけの採用済みの印、(iii) 今後どちらか一方へ足した変更、のとき。SP には本体のコードで正解を作り直して突き合わせる仕組み（`scripts/upstream-oracle` ・`engine/conformance_test.go`）が既に在る。
5. **改善の要望 4 件のうち、データ ・再計測が要るもの**（E）：① ラッシュ必殺技（special の rush_variant がデータに 0 件）／ ③ 弱攻撃の硬直をラッシュでキャンセル（その消費の値がデータに無い）／ ④ ラッシュから最速ジャンプ ・ステップ（同上）／ 構えの技（アレックス `prowler_stance` と ヤスミン `kulog_*` は全体が空、エレナ `lynx_whirl_*` ・scythe の派生は su ・act ・rec ・tot が空、春麗の派生は basis が unknown）／ ジャンプ攻撃（201 行とも onHit ・onBlock が null。followup L3299 の「ダミーの有利フレーム」はデータの扱いの変更）。② パリィの空振りは今のデータで出る（再計測なしで出ている）。
6. **前提の訂正の扱い**：`M54-overview` §2 #3 ・`D-1309` の「サーバで事前に計算」の記述（§8-1）をどう扱うか。
7. **安全飛びの値の出どころ**：本体は DB の `characters.custom_states.safe_jump`、SP は moves DB の `safeJump`（同じ値の由来は本体のマイグレ 000010）。別のタブにするとき、SP の URL ・計測 ・共有の 3 か所が「安全飛びは filler だけ」を前提にしている（E-1）。

---

*以上、M54-RESEARCH-01 調査報告。配置 `docs/progress/M54-RESEARCH-01-report.md`。*
