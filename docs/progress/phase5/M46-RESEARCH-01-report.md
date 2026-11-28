# M46-RESEARCH-01 調査レポート: 規約と作業の種類の対応 ／ テストと変更の対応の実測

| 項目 | 内容 |
|------|------|
| 指示書 | `docs/instructions/M46-RESEARCH-01-rules-and-test-map.md` v1.0.0 |
| 種別 | 調査レポート（read-only・事実列挙と計測のみ。判断・提案を含めない＝指示書 §0.3） |
| 実施 | 製造担当 Claude Code（`/rsch M46`＝`research_plan`・自動モード。武装していないセッション） |
| 実施日 | 2026-09-23 |
| baseline commit | `d440b4444e00cfc5fcbb91fb3d5851fc66871eb8`（`git rev-parse HEAD`・コミット日時 2026-09-23 16:17:58 +0900） |

---

## 結論サマリ（事実のみ）

| 軸 | 主な実測値 |
|---|---|
| **A 規約の節** | playbook は **101 節**を母集団とした（フェンス外の `##` 23 ＋ §4 のフェンス外の `###` 78）。**§3.2-2 の「`### 4.` 79 行」と「§4 は 76 節」の差 3 は、§9.1 のフェンス内にある雛形の見出し 3 行（2660〜2662 行）**であり、フェンス外の `### 4.` は 76 で `phase5-overview` と一致した。playbook の節で**番号参照（厳密）が 0 件のもの 46 節**（見出し語でも 0 件は 41 節）。作業の種類 (6) レビュー・(7) 取り込み・(8) リリースに入る playbook の節は 0（`review_plan*` / `incorporate_plan*` は `playbook` の語を含まない）。`AGENTS.md` は 15 節（§1〜§13・§10.X・§10.Y）で、`§N` 形の参照は §8（271）・§9（162）・§6（63）が多い。`check-*.sh` は 20 本で、playbook の節と対応が取れたのは 9 本・取れないのは 11 本。規約強制テスト 12 本はいずれもファイル側から playbook の節を指していない。`docs/human-notes/model-allocation.md` は HEAD に無く（`archive/phase3/` に在る）、playbook の 3 か所（2520・2543・3405 行）は**残っている**。 |
| **B retrospective** | 教訓は **E-1〜E-601 の 601 件**（重複 0・欠番 0）。定義の形が 2 つ（箇条書き 322 ／ 表 279）。digest は番号を出典として添えるだけで、字面で照合すると log にあって digest に無い番号は 264 件（冒頭記録の範囲表記を展開すると 38 件）。4 つの参照元から参照される番号は 90 番号で、**参照される最大番号は E-292**（E-293〜E-601 の 309 件は 0 件）。`AGENTS.md`・`CLAUDE.md`・hooks・`.codex/` は retrospective を 0 件しか言及しない。 |
| **C テスト** | Go: テストを持つパッケージ **60**（全 69）／ Vitest: テストファイル **234**（2,974 テスト）／ E2E: spec **81**（364 テスト）。全数の壁時計＝**Go 16.9 秒**（中央値。3 回＝63.4 / 16.1 / 16.9）／ **Vitest 95.7 秒**（中央値。95.7 / 96.8 / 93.1）／ **E2E 377.1 秒**（1 回・364 passed）。Go の上位 1 パッケージ（`internal/infra/migration`）が Go のパッケージ時間合計の 26.1%、E2E の上位 1 spec（`m37-02-controller-height`）が E2E テスト時間合計の 11.5%。 |
| **D 変更→テスト** | Go の逆引きは `go list -test` の 2 方式で 60 件すべて一致。依存の広い順に `internal/model` 44・`internal/infra/db` 39・root（`migrations/*.sql` の埋め込み）30。Vitest 3.2.7 は `vitest related` と `--changed` を持つ（新規依存なし）。`src/lib/browser-storage.ts` を例にした `related` は **54 ファイル・775 テスト・33.7 秒**。E2E は 81 spec のうち画面を開くもの 76・API のみ 5。`/combos/new` を開く spec 33。既存の絞り込みの手段は Makefile の `e2e-only P=` だけで、`stop-test.sh` は Go／web の別で全数を回し、CI は PR で Go と Vitest の全数・E2E は nightly のみ。 |
| **E 製造 CLI** | 38 コマンドのうち、回すテストのコマンドを指定するのは `add_e2e_spec` の `make e2e` だけ。製造 CLI 3 本は合否の判定方法だけを書き、`review_plan` にはテストのコマンドが 0。テンプレートの §3.1 必読・§5 テスト要件は見出しと記入指針だけ。Codex の Skill と README は AGENTS.md → CLAUDE.md → コマンド本体の順に読ませ、テストの独自指定は無い。 |

---

## §0 前提

### §0.1 baseline commit と実施日

- `git rev-parse HEAD` → `d440b4444e00cfc5fcbb91fb3d5851fc66871eb8`（ブランチ `claude/practical-goldberg-rsakw1`）
- 実施日 2026-09-23。`tmp/.design-desk-armed` は無い（`ls tmp/.design-desk-armed` → No such file or directory）＝武装していないセッション。

### §0.2 走査と計測に使ったコマンド

- **軸 A・B・D・E の走査スクリプト**は、各明細（§1.6・§1.7・§2・§4・§5）の冒頭に**全文**を貼った。スクリプトはリポジトリの外の使い捨て領域（セッションの scratchpad）に置いて実行し、コミットしていない（指示書 §0.2）。**再実行するときは、各明細の冒頭のスクリプトを任意のディレクトリに保存し、変数 `S` をそのディレクトリへ書き換えて、リポジトリのルートで実行する。**
- **軸 C の計測スクリプト**（逐語。`S` は使い捨て領域）:

```bash
#!/bin/bash
# M46-RESEARCH-01 計測（リポジトリ外の使い捨て領域）
S=<使い捨て領域>/m
cd /home/user/combomgr
for i in 1 2 3; do
  s=$(date +%s.%N)
  go test -count=1 -json ./... > $S/go$i.json 2> $S/go$i.err; rc=$?
  e=$(date +%s.%N)
  echo "go run$i rc=$rc wall=$(echo "$e - $s" | bc)" >> $S/summary.txt
done
cd web
for i in 1 2 3; do
  s=$(date +%s.%N)
  pnpm exec vitest run --reporter=json --outputFile=$S/vt$i.json > $S/vt$i.out 2>&1; rc=$?
  e=$(date +%s.%N)
  echo "vitest run$i rc=$rc wall=$(echo "$e - $s" | bc)" >> $S/summary.txt
done
cd ..
s=$(date +%s.%N)
PW_EXECUTABLE_PATH=/opt/pw-browsers/chromium make e2e > $S/e2e.out 2>&1; rc=$?
e=$(date +%s.%N)
echo "e2e rc=$rc wall=$(echo "$e - $s" | bc)" >> $S/summary.txt
echo DONE >> $S/summary.txt
```

- **軸 C の集計スクリプト**（`python3 agg.py <S>/m`。逐語）:

```python
import json,re,sys,collections,statistics
M=sys.argv[1]
# Go: package Elapsed from -json (Action=pass/fail with no Test)
go=[]
for i in (1,2,3):
    d={}
    for l in open(f"{M}/go{i}.json"):
        try: e=json.loads(l)
        except: continue
        if e.get("Test") is None and e.get("Action") in("pass","fail","skip") and "Elapsed" in e:
            d[e["Package"]]=(e["Action"],e["Elapsed"])
    go.append(d)
pk=set().union(*go)
print("GO packages with result:",len(pk),"with_tests(elapsed>0 or pass):",sum(1 for p in pk if go[0].get(p,('',0))[0]=='pass'))
rows=[]
for p in pk:
    v=[g[p][1] for g in go if p in g]; rows.append((statistics.median(v),p,v,go[0][p][0]))
tot=sum(r[0] for r in rows)
print("GO sum of median Elapsed:",round(tot,2))
for r in sorted(rows,reverse=True)[:10]: print(f"| {r[1]} | {r[2]} | {r[0]:.2f} | {100*r[0]/tot:.1f}% |")
print("GO skip(no test files):",sum(1 for r in rows if r[3]=='skip'))
# Vitest
vt=[]
for i in (1,2,3):
    j=json.load(open(f"{M}/vt{i}.json"))
    d={}
    for t in j["testResults"]:
        f=t["name"].split("/web/")[-1]; d[f]=(t["endTime"]-t["startTime"])/1000
    vt.append((j["numTotalTestSuites"],j["numTotalTests"],j["numPassedTests"],j["numFailedTests"],d))
for x in vt: print("VT suites,tests,pass,fail,files:",x[:4],len(x[4]))
fs=set(vt[0][4]); rows=[]
for f in fs:
    v=[x[4][f] for x in vt]; rows.append((statistics.median(v),f,v))
tot=sum(r[0] for r in rows); print("VT sum median file time:",round(tot,2))
for r in sorted(rows,reverse=True)[:10]: print(f"| {r[1]} | {' / '.join(f'{a:.2f}' for a in r[2])} | {r[0]:.2f} | {100*r[0]/tot:.1f}% |")
# E2E list reporter
sp=collections.defaultdict(float); cnt=collections.Counter(); n=0
unit={'ms':0.001,'s':1,'m':60}
for l in open(f"{M}/e2e.out"):
    m=re.search(r'[✓✘-]\s+\d+ \[chromium\] › e2e/([^:]+):\d+:\d+ › .*\((\d+(?:\.\d+)?)(ms|s|m)\)\s*$',l)
    if m:
        n+=1; sp[m.group(1)]+=float(m.group(2))*unit[m.group(3)]; cnt[m.group(1)]+=1
tot=sum(sp.values()); print("E2E parsed tests:",n,"specs:",len(sp),"sum:",round(tot,1))
for f,v in sorted(sp.items(),key=lambda x:-x[1])[:10]: print(f"| {f} | {cnt[f]} | {v:.1f} | {100*v/tot:.1f}% |")
```

- **軸 C の在庫と D-2**（逐語）:

```bash
go list -f '{{if or .TestGoFiles .XTestGoFiles}}{{.ImportPath}}{{end}}' ./... | grep -c .   # 60
go list ./... | wc -l                                                                        # 69
find web/src -name '*.test.ts' -o -name '*.test.tsx' | grep -v node_modules | wc -l          # 234
ls web/e2e/*.spec.ts | wc -l                                                                 # 81
grep -hoE '^\s*test(\.(only|skip|fixme|fail))?\(' web/e2e/*.spec.ts | wc -l                  # 332（test( の行。実行数 364 との差は §3.1）
grep -lE 'test\.(skip|fixme)\(' web/e2e/*.spec.ts | wc -l                                    # 0
cd web && node_modules/.bin/vitest --version                                                 # vitest/3.2.7 linux-x64 node-v22.22.2
cd web && node_modules/.bin/vitest --help 2>&1 | grep -nE 'related|--changed|list'
cd web && pnpm exec vitest related src/lib/browser-storage.ts --run --reporter=json --outputFile=<S>/m/rel.json
```

### §0.3 本報告が数えた範囲

- **基準時点**: 上記 baseline commit の作業ツリー（未コミットの変更なし＝着手時の `git status --short` の出力は空）。
- **単位**: 規約は「節」（playbook は `##` と §4 の `###`、`AGENTS.md` は `##` と §10.X・§10.Y、`rules-*.md` は各ファイルの見出し、テンプレートはファイル単位）。教訓は `E-NNN` の番号。テストは Go＝パッケージ、Vitest＝テストファイル、E2E＝spec ファイル。
- **参照元の母集団**: `.claude/commands/` 直下 38 本（`old/` を除く）／ `docs/instructions/templates/` 10 本 ／ `.claude/hooks/` 8 本 ／ `scripts/` 48 本 ／ `docs/instructions/` 直下の `*.md` 176 本（「現役の指示書」。`phase1/`〜`phase3/`・`reviews/`・`templates/` は含めない。**本調査の指示書自身と `M46-overview.md`・`phase5-overview.md` も含めた**）。
- **§3.2 の前提事実との照合**（HEAD の実測）:

| # | 前提事実 | HEAD の実測 | 差 | コマンド |
|---|---|---|---|---|
| 1 | playbook 3,490 行 | 3,490 | なし | `wc -l docs/handover/design-instruction-playbook.md` |
| 2 | `### 4.` で始まる行 79（`phase5-overview` は「§4 は 76 節」） | 79。**うちコードフェンス内 3・フェンス外 76**。フェンス外 76 ＝ `4.1`〜`4.74` の 74 ＋ `###` で書かれた `4.26.1`・`4.26.2` の 2 | **差 3 はフェンス内の雛形の見出し**（2660 `### 4.1 バックエンドテスト`／2661 `### 4.2 フロントエンドテスト`／2662 `### 4.3 E2E シナリオ動作確認手順書`＝§9.1 のレビューチェックリスト雛形）。「76」はフェンス外の件数と一致する（`phase5-overview.md` 180 行はどの数え方かを書いていない） | `grep -c "^### 4\." …` ／ `awk '/^```/{f=!f} !f && /^### 4\./' docs/handover/design-instruction-playbook.md \| wc -l` → 76 |
| 3 | retrospective-log 2,665 行 ／ digest 573 行 | 2,665 ／ 573 | なし | `wc -l docs/handover/retrospective-log.md docs/handover/retrospective-digest.md` |
| 4 | `rules-*.md` 3 本・計 166 行 | 3 本（59 ／ 51 ／ 56）・166 行 | なし | `ls docs/process/rules-*.md \| xargs wc -l` |
| 5 | `.claude/commands/` 直下の `*.md` 38 本 | 38 | なし | `ls .claude/commands/*.md \| wc -l` |
| 6 | テンプレートは `docs/instructions/templates/` | 在る。10 ファイル（`*.template.md` 9 ＋ `README.md`） | なし | `ls docs/instructions/templates/ \| wc -l` |

### §0.4 計測の実行環境

- OS: Linux 6.18.44（クラウドのコンテナ・x86_64）。CPU: Intel Xeon @ 2.10GHz × **4 論理 CPU**（`lscpu`）。メモリ 15 GiB（`free -g`）。
- Go 1.26.8（`go version`）。`GOMAXPROCS` は未設定（既定＝論理 CPU 数）。`go test` はパッケージ並列の既定（`-p` 未指定）。
- Node v22.22.2 ／ Vitest 3.2.7（`environment: jsdom`・並列度は既定）／ Playwright 1.63.0（`workers: 1`・`retries: 1`・`reporter: "list"`＝`web/playwright.config.ts`）。Chromium は同梱の `/opt/pw-browsers/chromium`（`PW_EXECUTABLE_PATH` で指定。Makefile の `ENSURE_PW_CHROMIUM` の分岐で `playwright install` は走っていない＝`e2e.out` 1 行目「Using preinstalled Chromium: /opt/pw-browsers/chromium」）。
- **pnpm は 10.33.0 だった**（`pnpm --version`。`web/package.json` の `packageManager` は `pnpm@9.13.0`）。
- **★計測と並行して、軸 A・B・D・E の走査（grep・`go list`・python のテキスト処理）を別プロセスで走らせていた。** Go の 3 回・Vitest の 3 回・E2E の 1 回はいずれもこの並行走査と時間帯が重なっている（テストどうしは直列）。計測値にはこの負荷が含まれる。
- Go の 1 回目は、テストバイナリのビルドを含む（ビルドキャッシュの状態を揃えていない）。2・3 回目はビルドキャッシュが効いた状態。`-count=1` でテスト結果のキャッシュは無効。


---

## §1 軸 A: 規約の節と作業の種類の対応

**本節の読み方**: §1.1〜§1.5 は要約である。**節ごとの表・走査スクリプトの全文・正規表現は §1.6（playbook）と §1.7（`AGENTS.md` ／ `rules-*.md` ／ テンプレート ／ A-5 ／ A-6）の明細にある。** 明細は 2 つの走査で別々に取ったため、**足した作業の種類の番号が 2 つの明細で一致しない**（下の対応表を参照）。

| 出発点の 9 種 | (1) 設計卓：指示書・チェックリスト ／ (2) 設計卓：受理・台帳・ボード ／ (3) 設計卓：CHANGE と設計書の改訂 ／ (4) 製造：実装 ／ (5) 製造：RESEARCH ／ (6) レビュー ／ (7) 取り込み ／ (8) リリース ／ (9) 改善レーン |
|---|---|
| **§1.6（playbook）で足した種類** | (10) 設計卓：起動キット・引き継ぎ資料 ／ (11) 本書（playbook）と教訓の保守 ／ (12) 設計卓：製造・レビューからの質問への回答（Q&A）／ (13) 設計卓：全作業に共通の前提（通読） |
| **§1.7（playbook 以外）で足した種類** | (10) Git の取り込み（`fetch` / `pull` / `merge`）／ (11) 全作業共通（`AGENTS.md` は毎ターン全文が文脈に載る）／ (12) 資料の保守（docs 整理・派生資料） |

足した理由は各明細の「作業の種類」の節に書いた（§1.6 §2.4 ／ §1.7 §3.1）。

### §1.1 作業の種類ごとの節の数

**1 つの節が複数の種類に入るため、合計は節の数と一致しない。**

**playbook（101 節。合計 180）**（§1.6 §4 の表の再掲。コマンド＝`python3 gen_table.py`）

| 種類 | 節の数 |
|---|---|
| (1) 設計卓：指示書・チェックリスト | 71 |
| (2) 設計卓：受理・台帳・ボード | 7 |
| (3) 設計卓：CHANGE と設計書の改訂 | 19 |
| (4) 製造：実装 | 41 |
| (5) 製造：RESEARCH | 12 |
| (6) レビュー | **0** |
| (7) 取り込み | **0** |
| (8) リリース | **0** |
| (9) 改善レーン | 6 |
| (10)【§1.6 で追加】起動キット・引き継ぎ資料 | 6 |
| (11)【§1.6 で追加】playbook と教訓の保守 | 8 |
| (12)【§1.6 で追加】Q&A | 2 |
| (13)【§1.6 で追加】全作業に共通の前提 | 7 |
| 確認不能 | 1（§14） |

- (6)〜(8) が 0 の根拠＝`review_plan*` / `incorporate_plan*` からの番号参照が 0 件（両コマンドは `playbook` の語を含まない＝`grep -l -E 'playbook' .claude/commands/*.md`）。本文の「リリース」3 行・「取り込み」7 行（`grep -n -- 'リリース\|取り込み' playbook`）はいずれも節の作業の主体をレビュー・取り込み・リリースにしていない（§1.6 §2.4）。

**`AGENTS.md` 15 節 ＋ `rules-*.md` 3 本 ＋ テンプレート 10 本（計 28）**（§1.7 §3.5 の再掲）

| 種類 | 数 |
|---|---|
| (1) | 11 |
| (2) | 3 |
| (3) | 3 |
| (4) | 15 |
| (5) | 9 |
| (6) | 4 |
| (7) | 3 |
| (8) | 5 |
| (9) | 14 |
| (10)【§1.7 で追加】Git の取り込み | 2 |
| (11)【§1.7 で追加】全作業共通 | 15（`AGENTS.md` の全節） |
| (12)【§1.7 で追加】資料の保守 | 1 |
| 確認不能 | 2（テンプレート `M{N}-{NN}-data` ・ `M{N}-{NN}-data-review-checklist`） |

### §1.2 節ごとの表（A-4）

- playbook: **§1.6 §3「節ごとの表」**（101 行。列＝節 ／ 見出し ／ 開始行 ／ 行数 ／ 作業の種類 ／ 証拠 ／ 番号参照（厳密・参照元の種類別）／ 選んだ見出し語 ／ 見出し語参照 ／ 参照元ファイル）。
- `AGENTS.md` ／ `rules-*.md` ／ テンプレート: **§1.7 §3.2〜§3.4**。
- **証拠の欄が空の節は 0**（書けない節は `確認不能`＝playbook §14 ／ テンプレート data 系 2 本 ／ `rules-*.md` の小節 3 つ）。

### §1.3 参照 0 件の節

- **playbook**: **番号参照（厳密）が 0 件の節 46**。うち**見出し語の raw ヒットも 0 件の節 41**（§1.6 §5。コマンド＝`python3 zero_list.py`）。「番号参照（厳密）」は、同じ行で `§` の直前の最も近い文書名が playbook の場合だけを数えた（基準は §1.6 §2.2）。**★退役の判定はしていない。**
- **`AGENTS.md`**: 5 領域の計で 0 件の節は無い。**ただし §13 は本調査の指示書 1 件のみ**。コマンド・テンプレート・hooks・scripts の 4 領域に限ると **§1・§2・§3・§5・§11・§13 が 0 件**（指示書からのみ引かれる）（§1.7 §3.6）。
- **`rules-*.md`**: `rules-dependency-policy.md` をファイル名で引く箇所は 5 領域で 0 件。`rules-machine-checks.md` は本調査の指示書のみ（§1.7 §3.6）。
- **テンプレート**: templates/ の外から名前で引かれていないもの 7 本（ディレクトリ単位の参照だけ）。`M{N}-{NN}-data-review-checklist` は templates/ の中を含めても語「data-review-checklist」0 件（§1.7 §3.6）。

### §1.4 規約強制テスト・検査と節の対応（A-5）

- **`scripts/check-*.sh` 20 本**（`ls scripts/check-*.sh \| wc -l`）のうち、**playbook の節と対応が取れたもの 9 本・「対応する節が無い」もの 11 本**（§1.7 §4.1。対応の根拠＝スクリプト側の `playbook §N` の逐語、または playbook 本文にスクリプト名が出る行）。
- **`rules-machine-checks.md` の検査表に無い `check-*.sh` が 2 本**（`check-migration-license.sh`・`check-public-snapshot.sh`）。表に在って実在しないものは 0（§1.7 §4.2）。
- **規約強制テスト 12 本**（`web/src/locales/` 5 ／ `web/src/lib/` 2 ／ `web/src/constants/` 1 ／ `web/src/features/` 2 ／ Go 2。一覧は §1.7 §4.3）は、**いずれもファイル側から playbook の節を指していない**。playbook 側にファイル名が出るのは 4 本（`locales.test.ts`＝§4.13 ／ `no-japanese-in-en`・`composed-en`＝§4.45 ／ `retired-words`＝§4.18）（§1.7 §6-8）。

### §1.5 壊れた参照（A-6）

- `.claude/commands/`（old 除く）と `docs/instructions/templates/` が指す節番号のうち、**参照先に存在しないのは playbook の `§4.x` 4 件だけ**で、4 件ともプレースホルダ（「playbook §4.x 等」「新 §4.x 原則」）として書かれている（§1.7 §5.1。存在判定はフェンス外の `^#{2,4}` 見出しの番号）。
- テンプレート data 系 2 本の「`CLAUDE.md` §9-2」は、`AGENTS.md` §9 の項目 2 を指す番号だが、文脈の内容は項目 3 に当たる（§1.7 §6-9）。
- **`playbook-model-allocation-refs` の 3 か所（playbook L2520・L2543・L3405）は HEAD でも残っている。** `docs/human-notes/model-allocation.md` は HEAD に無く（`ls` → No such file or directory）、`docs/human-notes/archive/phase3/` に在る。旧パスを指す行はリポジトリ全体で **174 ファイル・193 行**（うち `docs/instructions/` 配下 128 ファイル＝直下 101・`reviews/` 23・`phase1/` 3・`phase2/` 1。領域別の内訳は §1.7 §5.2。`git grep -F -c` の表の合計）。


### §1.6 明細: playbook（`docs/handover/design-instruction-playbook.md`）

- 観測した commit: `d440b4444e00cfc5fcbb91fb3d5851fc66871eb8`（`git rev-parse HEAD`）／ 実施日 2026-09-23
- 対象: `docs/handover/design-instruction-playbook.md`（バージョン表記 **2.54.1**、3,490 行）
- 性格: 事実と分類だけ。判断・提案は書いていない（指示書 §0.3）。リポジトリ内のファイルは変更していない（作業後の `git status --short` の出力は空）
- 実行環境: Linux 6.18（コンテナ）、Python 3.11.15。テスト・ビルドは実行していない。走査はテキスト処理だけ

---

#### 0. 使ったコマンドとスクリプト（再実行できる形）

##### 0.1 再実行の手順

````bash
S=/tmp/claude-0/-home-user-combomgr/b3ac28b5-6663-5de8-8b15-43fd36954531/scratchpad
cd /home/user/combomgr
git rev-parse HEAD
wc -l docs/handover/design-instruction-playbook.md                 # 3490
grep -c "^### 4\." docs/handover/design-instruction-playbook.md    # 79（§3.2-2 の再現）
# フェンスの内外を付けて全見出しを列挙する（フェンス行でトグルする）
awk '/^[ \t]*(```|~~~)/{f=!f; print NR": FENCE "(f?"open":"close")": "$0; next} /^#/{print NR": "(f?"IN ":"OUT ")$0}' docs/handover/design-instruction-playbook.md
# 「### 4.」をフェンスの内外で分けて数える
awk '/^[ \t]*(```|~~~)/{f=!f;next} /^### 4\./{print (f?"IN":"OUT")}' docs/handover/design-instruction-playbook.md | sort | uniq -c   # IN 3 / OUT 76
# フェンス外の ### 4.N の重複と番号の一覧
awk '/^[ \t]*(```|~~~)/{f=!f;next} !f && /^### 4\./{print $2}' docs/handover/design-instruction-playbook.md | sort -V | uniq -d          # 出力なし＝重複なし
awk '/^[ \t]*(```|~~~)/{f=!f;next} !f && /^### 4\.[0-9]+ /{print $2}' docs/handover/design-instruction-playbook.md | sort -V | tr '\n' ' '
# フェンス内の見出しの深さ別件数
awk '/^[ \t]*(```|~~~)/{f=!f;next} f && /^#/{match($0,/^#+/); c[RLENGTH]++} END{for(k in c) print "fence-in level "k": "c[k]}' docs/handover/design-instruction-playbook.md
# 参照元のうち playbook の語を含むファイル
grep -l -E 'playbook' .claude/commands/*.md docs/instructions/templates/* .claude/hooks/*
grep -rl playbook scripts
grep -n 'model-allocation' docs/handover/design-instruction-playbook.md; ls docs/human-notes/model-allocation.md
grep -n -- 'リリース\|取り込み' docs/handover/design-instruction-playbook.md
grep -c -E '^\| \**2\.(4[3-5]|49|5[0-3])\.' docs/handover/design-instruction-playbook.md   # 0
# phase5-overview の該当記述
grep -n '76' docs/instructions/phase5-overview.md
# 母集団・参照件数・分類・0 件一覧
python3 $S/sections.py            # A-1 の母集団（節・開始行・行数）
python3 $S/count_refs.py          # A-3 の件数 → $S/refs.json
python3 $S/gen_table.py           # A-2/A-4 の表（分類の逐語は assert で本文と照合）
python3 $S/zero_list.py           # 参照 0 件の節
python3 $S/dump_hits.py <節ID...> # 検証用: ヒットした行の前後を出す（HIT＝数えた ／ no＝数えなかった）
````

フェンスの判定方法: 行頭（先頭の空白は可）が ```` ``` ```` または `~~~` の行を境に「フェンス内／外」を反転させる。playbook のフェンス行はすべて ```` ``` ```` で、開きと閉じが交互に並ぶことを上の 1 本目の `awk` の出力（`FENCE open` / `FENCE close` の交互）で確かめた。フェンス内の行（`#` で始まる bash のコメント行を含む）は見出しとして扱わない。

##### 0.2 スクリプト全文

###### `sections.py`

````python
#!/usr/bin/env python3
"""playbook の節（A-1 母集団）を列挙する。
単位: フェンス外の `## ` 見出しすべて ＋ `## 4.` 節の中のフェンス外 `### ` 見出し。
フェンス判定: 行頭（先頭空白可）が ``` または ~~~ の行でトグル（開閉を同じ記号で区別しない単純トグル。
playbook 内の開閉は全て ``` で、開閉が交互に並ぶことを別途 awk で確認済み）。
行数: 見出し行から「次のフェンス外の同位以上の見出し」の直前まで（最後の節はファイル末尾まで）。
  - `##` 単位 → 次のフェンス外 `#`/`##` まで
  - §4 の `###` 単位 → 次のフェンス外 `#`/`##`/`###` まで
  - `## 4` 自体は §4 全体の行数（節全体）と、最初の `###` までの前置き行数の 2 つを出す
"""
import re, sys, json

P = "/home/user/combomgr/docs/handover/design-instruction-playbook.md"

def parse(path=P):
    lines = open(path, encoding="utf-8").read().split("\n")
    if lines and lines[-1] == "":
        lines = lines[:-1]
    n = len(lines)
    fence = False
    heads = []  # (lineno, level, text, infence)
    for i, l in enumerate(lines, 1):
        if re.match(r"^\s*(```|~~~)", l):
            fence = not fence
            continue
        m = re.match(r"^(#{1,6}) (.*)$", l)
        if m:
            heads.append((i, len(m.group(1)), m.group(2), fence))
    outside = [h for h in heads if not h[3]]
    units = []
    cur_h2 = None
    for idx, (ln, lv, tx, _) in enumerate(outside):
        if lv == 2:
            cur_h2 = tx
            end = n + 1
            for (ln2, lv2, _, _) in outside[idx + 1:]:
                if lv2 <= 2:
                    end = ln2
                    break
            uid = sec_id(tx)
            u = dict(id=uid, level=2, heading=tx, start=ln, lines=end - ln)
            if uid == "4":
                pre_end = end
                for (ln2, lv2, _, _) in outside[idx + 1:]:
                    if lv2 <= 3:
                        pre_end = ln2
                        break
                u["preamble_lines"] = pre_end - ln
            units.append(u)
        elif lv == 3 and cur_h2 is not None and sec_id(cur_h2) == "4":
            end = n + 1
            for (ln2, lv2, _, _) in outside[idx + 1:]:
                if lv2 <= 3:
                    end = ln2
                    break
            units.append(dict(id=sec_id(tx), level=3, heading=tx, start=ln, lines=end - ln))
    return lines, heads, units

def sec_id(tx):
    m = re.match(r"^(\d+(?:\.\d+)*[A-Z]?)\.?\s", tx)
    if m:
        return m.group(1)
    return tx.strip()  # 例: 「更新履歴」

if __name__ == "__main__":
    lines, heads, units = parse()
    if len(sys.argv) > 1 and sys.argv[1] == "--json":
        json.dump(units, sys.stdout, ensure_ascii=False, indent=1)
        sys.exit(0)
    if len(sys.argv) > 1 and sys.argv[1] == "--preview":
        for u in units:
            print(f"=== {u['id']} L{u['start']} ({u['lines']}) {u['heading']}")
            body = [l for l in lines[u['start']:u['start'] - 1 + u['lines']] if l.strip()][:5]
            for b in body:
                print("   ", b[:220])
        sys.exit(0)
    print("総行数", len(lines))
    print("見出し総数", len(heads), "うちフェンス内", sum(1 for h in heads if h[3]))
    print("単位数", len(units), "(## :", sum(1 for u in units if u['level'] == 2), "/ §4 の ### :", sum(1 for u in units if u['level'] == 3), ")")
    for u in units:
        extra = f" 前置き{u['preamble_lines']}行" if 'preamble_lines' in u else ""
        print(f"{u['id']}\tL{u['start']}\t{u['lines']}{extra}\t{u['heading']}")
````

###### `count_refs.py`

````python
#!/usr/bin/env python3
"""A-3: playbook の各節が、5 種の参照元からどれだけ引かれているかを数える（決定論的）。

参照元（5 種）:
  cmd  = .claude/commands/*.md（直下のみ。old/ は含めない）
  tpl  = docs/instructions/templates/*（直下の全ファイル）
  hook = .claude/hooks/*（直下の全ファイル）
  scr  = scripts/ 配下の全ファイル（再帰。HEAD ではサブディレクトリ無し）
  inst = docs/instructions/*.md（直下のみ。phase1/ 等のサブディレクトリは含めない）

(1) 節番号での参照（厳密）
  - § トークン:  TOKEN_RE（下記）。数字の直後が [0-9A-Za-z_] なら不成立（4.17 は 4.17a / 4.170 に当たらない）。
  - 帰属規則: 同じ行の中で、§ トークンより前にある「文書アンカー」のうち最も近いものが playbook アンカーであり、
    かつ そのアンカーの末尾から § までが MAX_GAP 文字以内であり、
    かつ その間の文字列に「。」「、」が無く、表のセル境界 `|` を 2 つ以上含まないこと（gap_broken）。
      playbook アンカー = PB_RE
      他文書アンカー   = OTHER_RE（AGENTS.md / CLAUDE.md / 設計書 ID / 任意のファイル名 / 本指示書 / バッククォートで囲んだ名前 等）
    ⇒ 「playbook §4.40 / AGENTS.md §9」の §9 は AGENTS.md に帰属し playbook に数えない。
    ⇒ 行に playbook アンカーが無い裸の §N は一切数えない（AGENTS.md §1〜§13、指示書自身の §N、設計書の §N と衝突するため）。
  - 節への写像: トークンの番号を、単位 ID のうち「ドット境界で前方一致する最長のもの」へ写す
    （§4.11.4 → 4.11 ／ §4.26.1 → 4.26.1 ／ §16.4.1 → 16 ／ §4 → 4 ／ §4A → 4A）。写せないものは unresolved。
  - 数え方: (ファイル, 行, 単位) の組で 1 件（同じ行に同じ単位が 2 回出ても 1 件）。
  - 参考値 loose: 行に playbook アンカーがあれば、その行の全 § トークンを（アンカー位置・距離を見ずに）数えたもの。
(2) 見出し語での参照
  - 各節の見出しから選んだ語句 PHRASES[id] を fixed-string で探し、(ファイル, 行) で 1 件。
  - あわせて「同じ行に playbook アンカーがある」件数を別に出す。
"""
import re, os, glob, json, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sections import parse

ROOT = "/home/user/combomgr"
MAX_GAP = 60

TOKEN_RE = re.compile(r"§\s?(\d+(?:\.\d+)*)([AB])?(?:\.[A-Z](?:-\d+)?)?(?![0-9A-Za-z_])")
PB_RE = re.compile(r"(?:design-instruction-)?playbook(?:\.md)?", re.I)
OTHER_RE = re.compile(
    r"AGENTS(?:\.md)?|CLAUDE(?:\.md)?"
    r"|(?:REQ|DES|SUPP|HANDOVER|CHANGE|IMPROVE|VAL)-[0-9A-Z]+"
    r"|[A-Za-z0-9_{}\-./]*[A-Za-z0-9_{}\-]\.(?:md|html|sh|ts|tsx|go|toml|json|txt|yml|yaml)"
    r"|本指示書|指示書本体|本書|同書|本節|チェックリスト|overview|完了報告|設計伝達レポート"
    r"|retrospective|retro|digest|followup|backlog|ボード|roles-and-routing|remote-ops|parallel-ops|code-facts"
    r"|progress-summary|progress-log|architecture-patterns|docs-map|handover"
    r"|`[^`]+`"   # バッククォートで囲んだ名前（playbook を含むものは PB_RE 側と重なるので除外される）
)

PHRASES = {
    "更新履歴": "更新履歴", "0": "本書の位置付け", "1": "役割定義", "2": "指示書テンプレート",
    "3": "例外条項", "4": "設計原則集", "4A": "狭義の禁則表現", "4B": "反省の蓄積",
    "4.1": "禁則表現リスト", "4.2": "言い換えパターン", "4.3": "セルフチェック手順", "4.4": "条件付き OK",
    "4.5": "フローの素直さ", "4.6": "UI ライブラリの実態確認", "4.7": "全ハンドラ列挙", "4.8": "列挙定数の即時同期",
    "4.9": "実物確認原則", "4.10": "対応表作成原則", "4.11": "帰結明記", "4.12": "独断拡張禁止",
    "4.13": "i18n キー追加指示", "4.14": "回帰ゲート", "4.15": "裁量を認めた項目", "4.16": "導出元",
    "4.17": "破壊的マイグレの定型観点", "4.18": "全箇所」へ波及", "4.19": "マイグレ実行順序",
    "4.20": "スラッグで参照", "4.21": "設計判断・原則の書き方", "4.22": "配置指示・パッチの作り方",
    "4.23": "規律の自己適用", "4.24": "引き継ぎ資料に書いてはいけないこと", "4.25": "引き継ぎ資料を「新しく作る」",
    "4.26": "その前提を実査項目にする", "4.26.1": "機序も実査項目にする", "4.26.2": "参照する子表",
    "4.27": "実装コード内の言及も写し先", "4.28": "壊す対象と同じ層", "4.29": "API 経路の逐語",
    "4.30": "その手段でその目的が達成できるか", "4.31": "無い理由を判定する", "4.32": "何を数えるか",
    "4.33": "並べ替え・絞り込みのキー", "4.34": "要約列から確認事項を立てない", "4.35": "探す語を誤ると",
    "4.36": "同じものに依存している", "4.37": "対照実験", "4.38": "実機確認を依頼するとき",
    "4.39": "共通部品を使っている面", "4.40": "その N を数え直す", "4.41": "境界の外側で",
    "4.42": "「判断」ではなく「逸脱」", "4.43": "実装かテストを見て書く", "4.44": "起票時の見込み",
    "4.45": "3 面を別々に", "4.46": "比較しないなら採らない", "4.47": "規則化しない代わりに材料を置く",
    "4.48": "任意の 2 節が両立しない", "4.49": "紐づく観測も一緒に消える", "4.50": "設計書現行版を直す",
    "4.51": "契約を持つ節の台帳", "4.52": "完了報告へ逐語で残させる", "4.53": "速度でしか差が出ない",
    "4.54": "「そう決めた」のか", "4.55": "そこに記述が在ることを確かめる", "4.56": "並列のための条項",
    "4.57": "意味が反転していないか", "4.58": "その◯◯の実在", "4.59": "出典と実測日",
    "4.60": "製造の作業ツリーに届かない", "4.61": "ファイルの役割で書く", "4.62": "日付つき起動プロンプト",
    "4.63": "生きている参照が 0 件", "4.64": "名指ししなかった規約", "4.65": "根拠の原文をその場で開く",
    "4.66": "追随サブ", "4.67": "分量の上限は 1 系統", "4.68": "「実在」を前提にするなら",
    "4.69": "失効条件を同じ行に書く", "4.70": "理由は仕様より腐りやすい", "4.71": "に実体が在るかを実査する",
    "4.72": "同じ禁止を複数箇所へ重ねて書かない", "4.73": "余った状態の見分け方", "4.74": "渡す側が片方だけ拾った",
    "5": "行レベル参照", "6": "着手前の確認(§3.4)の運用", "7": "モデル配分", "8": "Plan Mode 必須化",
    "9": "レビューチェックリスト構造", "10": "Q&A 運用", "11": "進捗ログ統合", "12": "ツール使用パターン",
    "13": "開発者向けレポート形式", "14": "スクリーンショット運用", "15": "並列実行の方針", "16": "CHANGE 通知書",
    "17": "らしさ", "18": "本書の改訂", "19": "関連ドキュメント", "20": "用語集", "21": "並列運用ルール",
}

# アンカーと § の間に文の切れ目（。 、）があるか、表のセル境界 | を 2 つ以上またぐなら帰属させない
def gap_broken(gap):
    return ("。" in gap) or ("、" in gap) or gap.count("|") >= 2

CATS = ["cmd", "tpl", "hook", "scr", "inst"]

def sources():
    out = []
    for p in sorted(glob.glob(f"{ROOT}/.claude/commands/*.md")):
        out.append(("cmd", p))
    for p in sorted(glob.glob(f"{ROOT}/docs/instructions/templates/*")):
        if os.path.isfile(p): out.append(("tpl", p))
    for p in sorted(glob.glob(f"{ROOT}/.claude/hooks/*")):
        if os.path.isfile(p): out.append(("hook", p))
    for dp, dn, fn in os.walk(f"{ROOT}/scripts"):
        for f in sorted(fn):
            out.append(("scr", os.path.join(dp, f)))
    for p in sorted(glob.glob(f"{ROOT}/docs/instructions/*.md")):
        out.append(("inst", p))
    return out

def main():
    lines, heads, units = parse()
    uids = [u["id"] for u in units]
    uidset = set(uids)
    # フェンス外の全見出し番号（小節含む）＝実在確認用
    existing = set()
    for (ln, lv, tx, inf) in heads:
        if inf: continue
        m = re.match(r"^(\d+(?:\.\d+)*[A-Z]?)(?:[.\s]|$)", tx)
        if m: existing.add(m.group(1))
        m2 = re.match(r"^(\d+\.[A-Z](?:-\d+)?)\s", tx)
        if m2: existing.add(m2.group(1))
    for k, ph in PHRASES.items():
        h = next(u["heading"] for u in units if u["id"] == k)
        assert ph in h.replace("**", ""), (k, ph, h)
    assert set(PHRASES) == uidset, uidset ^ set(PHRASES)

    def map_unit(num, ab):
        if ab: return num + ab if (num + ab) in uidset else None
        parts = num.split(".")
        for i in range(len(parts), 0, -1):
            cand = ".".join(parts[:i])
            if cand in uidset: return cand
        return None

    num = {u: {c: set() for c in CATS} for u in uids}
    loose = {u: 0 for u in uids}
    head = {u: {c: set() for c in CATS} for u in uids}
    head_pb = {u: 0 for u in uids}
    unresolved = []   # (file, line, token)
    nonexist = []     # 単位へは写るが、その番号の見出しが playbook に無い
    srcs = sources()
    for cat, path in srcs:
        rel = os.path.relpath(path, ROOT)
        try:
            text = open(path, encoding="utf-8").read()
        except UnicodeDecodeError:
            text = open(path, encoding="utf-8", errors="replace").read()
        for li, line in enumerate(text.split("\n"), 1):
            pbs = [(m.start(), m.end()) for m in PB_RE.finditer(line)]
            anchors = [(s, e, "pb") for s, e in pbs]
            for m in OTHER_RE.finditer(line):
                if any(not (m.end() <= s or m.start() >= e) for s, e in pbs):
                    continue
                anchors.append((m.start(), m.end(), "other"))
            anchors.sort()
            for m in TOKEN_RE.finditer(line):
                n_, ab = m.group(1), m.group(2) or ""
                pre = [a for a in anchors if a[1] <= m.start()]
                is_pb = bool(pre) and pre[-1][2] == "pb" and m.start() - pre[-1][1] <= MAX_GAP \
                    and not gap_broken(line[pre[-1][1]:m.start()])
                u = map_unit(n_, ab)
                if pbs and u:
                    loose[u] += 1
                if not is_pb: continue
                if u is None:
                    unresolved.append((rel, li, m.group(0)))
                    continue
                full = n_ + ab
                if full not in existing:
                    nonexist.append((rel, li, m.group(0), u))
                num[u][cat].add((rel, li))
            for u in uids:
                if PHRASES[u] in line:
                    head[u][cat].add((rel, li))
                    if pbs: head_pb[u] += 1
    res = []
    for u in units:
        k = u["id"]
        res.append(dict(
            id=k, start=u["start"], lines=u["lines"], heading=u["heading"], phrase=PHRASES[k],
            num={c: len(num[k][c]) for c in CATS},
            num_files=sorted({f for c in CATS for (f, _) in num[k][c]}),
            num_total=sum(len(num[k][c]) for c in CATS),
            loose=loose[k],
            head={c: len(head[k][c]) for c in CATS},
            head_total=sum(len(head[k][c]) for c in CATS),
            head_pb=head_pb[k],
            head_files=sorted({f for c in CATS for (f, _) in head[k][c]}),
            preamble=u.get("preamble_lines"),
        ))
    json.dump(dict(units=res, unresolved=unresolved, nonexist=nonexist,
                   nsrc={c: sum(1 for s in srcs if s[0] == c) for c in CATS}),
              open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "refs.json"), "w"),
              ensure_ascii=False, indent=1)
    print("sources", {c: sum(1 for s in srcs if s[0] == c) for c in CATS})
    for r in res:
        print(r["id"], r["num_total"], r["num"], "loose", r["loose"], "| head", r["head_total"], "pb", r["head_pb"])
    print("unresolved", len(unresolved)); [print("  ", x) for x in unresolved]
    print("nonexist", len(nonexist)); [print("  ", x) for x in nonexist]

if __name__ == "__main__":
    main()
````

###### `gen_table.py`

````python
#!/usr/bin/env python3
"""A-2/A-4: 各節に作業の種類を付け、refs.json（count_refs.py の出力）と合わせて表を出す。

作業の種類 = 本文由来（BODY: 本文の逐語で裏づけ。逐語は ** を除いた本文の部分文字列であることを assert で確認）
           ∪ 参照元由来（REF_TYPE: 番号参照（厳密）の参照元ファイルの種類から機械的に写す）
"""
import json, os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sections import parse

HERE = os.path.dirname(os.path.abspath(__file__))
TYPES = {
    1: "設計卓：指示書・チェックリストを書く", 2: "設計卓：受理・台帳・ボード", 3: "設計卓：CHANGE と設計書の改訂",
    4: "製造：実装", 5: "製造：RESEARCH", 6: "レビュー", 7: "取り込み", 8: "リリース", 9: "改善レーン（検査・コマンドの変更）",
    10: "【追加】設計卓：起動キット・引き継ぎ資料", 11: "【追加】本書（playbook）と教訓の保守",
    12: "【追加】設計卓：製造・レビューからの質問への回答（Q&A）", 13: "【追加】設計卓：全作業に共通の前提（通読）",
}

# 本文由来の分類: id -> ([種類], [逐語...])。逐語が書けない節は種類に "確認不能" を入れる。
BODY = {
 "更新履歴": ([11], ["§4.64 を新設"]),
 "0": ([13], ["それ以外は、本書を最初に通読すること"]),
 "1": ([13], ["本プロジェクトには明確に分離された4つの役割が存在する"]),
 "2": ([1], ["節の並び（骨格）の正本はテンプレートファイルである"]),
 "3": ([1], ["本指示書はフロント変更のみのスコープ。ただし以下のバックエンド変更を許容する"]),
 "4": ([1], ["本節は元は「禁則表現と曖昧さの除去」だったが"]),
 "4A": ([1], ["4A. 狭義の禁則表現（§4.1〜§4.4）"]),
 "4B": ([1], ["4B. 設計原則（§4.5〜§4.17・反省の蓄積）"]),
 "4.1": ([1], ["以下を指示書本文・レビューチェックリストで使用しない"]),
 "4.2": ([1], ["「製造担当が Plan Mode で開発者に判断を仰ぐ」"]),
 "4.3": ([1], ["指示書・チェックリスト作成完了後、出力前に以下を実行"]),
 "4.4": ([1], ["「条件付き OK」を書くときは、条件を満たさない場合の動作も必ず明記する"]),
 "4.5": ([1], ["指示書でフロー(処理手順・遷移・分岐)を記述する際"]),
 "4.6": ([1], ["の使用を前提に書く前に、過去マイルストーンの実態 を必ず確認する"]),
 "4.7": ([1], ["指示書で新たなサービス層エラー型(`ErrXxx`)を導入する場合"]),
 "4.8": ([1], ["フロントエンド側の対応定数(`web/src/constants/`)の作成も必ず指示"]),
 "4.9": ([1, 3], ["CHANGE 通知書の §影響設計書・§2、指示書の §3.1 必読、change-report の §1 を書く前に、対象 DES の節見出しを grep する"]),
 "4.10": ([1], ["新規 UI 画面(または複数セクションを持つ画面)を含む指示書を執筆する際は"]),
 "4.11": ([1], ["決定を 重ねた 指示書では"]),
 "4.12": ([1], ["設計担当が 開発者の合意なしに独断で動かさない"]),
 "4.13": ([1], ["i18n キーの新設・追加を指示するときは"]),
 "4.14": ([1], ["指示書に「再利用・改変しない」と書くときは"]),
 "4.15": ([1], ["別の指示書で数字として固定してはならない"]),
 "4.16": ([1], ["契約に「何から導出されるか」を明記する"]),
 "4.17": ([1], ["削除は「残すものの列挙 ＋ NOT IN」で書く"]),
 "4.18": ([1], ["指示書・チェックリスト・overview を改訂したら、変更した論点のキーワードで全文走査し、旧記述の残存を潰す。"]),
 "4.19": ([1], ["指示書テンプレの着手前チェック(Plan Mode 項目)に、次を定型で置く。"]),
 "4.20": ([1, 4], ["指示書・完了報告・DES・CHANGE 通知書から当該資料を引くときは、番号ではなくスラッグで特定する。", "製造は followup の番号を根拠に判断しない。"]),
 "4.21": ([11], ["失敗事例から原則を起こすとき"]),
 "4.22": ([3], ["個別設計チャット（Web 版）が親へ渡す差分案"]),
 "4.23": ([2, 13], ["自分が作った規律を、自分の運用・自分がいま書いている文書に当て損ねる。", "ボードそのものを毎ターン全文で再発行し続けた"]),
 "4.24": ([10], ["引き継ぎ資料は「切迫してから書く」と必ず失効する。"]),
 "4.25": ([10], ["その場で作った資料は、役目を終えても誰も消さない。"]),
 "4.26": ([1], ["指示書は「いまこうなっている」という前提の上に書かれる。"]),
 "4.26.1": ([1], ["指示書へ写すときに機序として扱ってはいけない。"]),
 "4.26.2": ([1], ["同型の指示書を書くときは、最初から「参照列」で書く。"]),
 "4.27": ([1], ["分割・移送の後に出す指示書の §3.3 へ、次の実査項目を置くこと。"]),
 "4.28": ([1], ["期待欄に挙げるテストは、壊す対象の変化を実際に観測できる層に限る。"]),
 "4.29": ([1, 4], ["設計伝達レポート §1 に次を本文として書かせること。"]),
 "4.30": ([1], ["指示書 §1.3（目的）へ「⇒ こうなる」と書いたら"]),
 "4.31": ([3], ["設計書を直す前に「無い理由」を次の 2 つに判定すること。"]),
 "4.32": ([1], ["指示書 §3.3-12 は「起き攻めのラベルを組み立てている関数の全数と、その呼び元」を問うた。"]),
 "4.33": ([1], ["「どう並べるか」を書く前に、「何が画面に出ているか」を確かめること。"]),
 "4.34": ([1], ["要約は、表のセル幅に合わせて切られていることがある。"]),
 "4.35": ([4], ["製造は `COMBOMGR_CONFIG_PATH` の新設に CHANGE が不要だと判定した。"]),
 "4.36": ([1], ["「片方だけ切り替えるとずれる」と推論しないこと。"]),
 "4.37": ([9], ["「無いこと」を報告する検査を書いたら、対象を実際に置いて「有ることを検知できる」ことを先に示すこと。"]),
 "4.38": ([1], ["開発者へ実機確認を依頼する指示書・プロンプトには、次を必ず 1 行目に入れること。"]),
 "4.39": ([1], ["指示書で「N 面へ通す」と書くとき、その N は共通部品の利用者を数えて出すこと。"]),
 "4.40": ([1, 3], ["N を数え直す実査項目を立てる。", "設計卓は通知書へ「適用面＝3 経路」と断定形で書いた。"]),
 "4.41": ([1, 3], ["まで絞ってからリスクとして書くこと。", "実例（`CHANGE-136`）"]),
 "4.42": ([4], ["それは『判断』ではなく『逸脱』として報告すること。"]),
 "4.43": ([3, 4], ["反映の元は設計伝達レポートであり、そこに転記が混ざると設計書へそのまま流れ込む。"]),
 "4.44": ([3], ["『影響設計書』の欄は起票時の見込みであって全数ではない。"]),
 "4.45": ([3, 4], ["失効記述の走査は『設計書』『コメント』『利用者に見える文字列』の 3 面を別々に行うこと。"]),
 "4.46": ([1], ["指示書 §7.2 へ書いてきた「基準値は変更を入れる前に、切らずに採ること」は、無条件の要求ではない。"]),
 "4.47": ([2], ["設計卓は規則化しない点に同意した上で"]),
 "4.48": ([1], ["「この面は触らない」と「この面の振る舞いを固定するテストを書け」は、しばしば両立しない。"]),
 "4.49": ([1], ["射程から項目を落とすと、その項目を守っていたテスト・破壊確認・チェックリストの重大判定も同時に消える。"]),
 "4.50": ([3], ["反映の手番には後ろに続くものが 4 つある"]),
 "4.51": ([3], ["設計書には「契約」と自称する節がいくつかある。"]),
 "4.52": ([1, 4], ["Plan Mode 内で得た開発者判断は、完了報告に痕跡が無ければ検証できない。"]),
 "4.53": ([3], ["設計卓（`CHANGE-145` §5 のリスク 2）は「除外すべきパッケージを見落とす」だけを挙げた。"]),
 "4.54": ([3], ["しかし設計書に書くと、読み手は設計判断として読む。"]),
 "4.55": ([3], ["「詳細は `DES-005` §5.15」と書くと、読み手は「そこに書いてある」と受け取る。"]),
 "4.56": ([1], ["契約書に「触らない」と書いてあっても、それが「いつまで」「なぜ」なのかは別に書かれていることが多い。"]),
 "4.57": ([1], ["指示書は followup や ledger を要約して引く。"]),
 "4.58": ([1], ["それでも指示書は日常的に既存の機構へ仕事を投げる"]),
 "4.59": ([1], ["指示書は「◯◯箇所」「◯◯ファイル」「◯◯行」といった母数をよく書く。"]),
 "4.60": ([3, 1], ["「先行反映」＝実装の前に設計書を直すこと。"]),
 "4.61": ([1], ["しばしば「`<pkg>/` の差分 0」と書く。"]),
 "4.62": ([2, 10], ["受理は 8 手で 1 組である。", "設計卓は交代のたびに、次の担当へ「作法」を渡したくなる。"]),
 "4.63": ([1], ["意図は正しいが、本プロジェクトでは満たせない。"]),
 "4.64": ([1], ["のような規約の集積場から「この手番で当たるもの」を名指しする。"]),
 "4.65": ([2], ["要約の更新に要約を使ってはならない。"]),
 "4.66": ([1], ["「前サブの完了」と「前サブの本文執筆」は別の時点である。"]),
 "4.67": ([1], ["指示書 §2.5.3 は 3 つの上限を課した"]),
 "4.68": ([1], ["設計卓は「読んだ」つもりでいた。"]),
 "4.69": ([1], ["禁止そのものは静的なテキストだが"]),
 "4.70": ([2, 3], ["設計書へ理由を刻むのは受理の手番で、そのとき「いまもこの理由か」を確かめる"]),
 "4.71": ([1], ["指示書 §2.3-2 は「表示語は `web/src/locales/ja.json` から引く」と命じ"]),
 "4.72": ([1], ["を 5 箇所へ書いた"]),
 "4.73": ([1], ["指示書 §2.4.2 は「不問を明示的に選べるようにする。"]),
 "4.74": ([1, 4], ["枝をまたぐ運搬は人の手番であり、そこで片方だけ拾われる。"]),
 "5": ([1, 3], ["各 DTO・構造体・マイグレーション SQL に対応する設計書節を併記する。"]),
 "6": ([1, 4], ["製造担当が実装に着手する前に、現状の前提が満たされているか・既存実装の状態がどうなっているかを確認する仕組み。"]),
 "7": ([1], ["行数ではなく 関心の絡み合い で判断する。"]),
 "8": ([1, 4], ["製造担当が着手時に自分で判定する。"]),
 "9": ([1], ["レビューチェックリスト(M{N}-{NN}-review-checklist.md)は以下の節構成"]),
 "10": ([12], ["製造担当または レビュー担当 Claude Code が Plan Mode で質問してきた場合、以下のフローで対応する"]),
 "11": ([4], ["既知の制限事項は `progress-log.md` に統合記載"]),
 "12": ([13, 1], ["設計卓は実装ソースを読まない。", "セルフチェック(§12.A-1)"]),
 "13": ([1, 12], ["ファイル提示時のメッセージは以下の構成"]),
 "14": (["確認不能"], ["開発者がブラウザ実機確認時にスクリーンショットを残す方針"]),
 "15": ([2], ["共有直列リソースの競合を親チャットが一元管理する"]),
 "16": ([3], ["CHANGE 通知書のドラフトを起票する。設計担当 Claude が起票、開発者が承認"]),
 "17": ([13], ["設計担当 Claude が把握しておくと作業がスムーズになる、本プロジェクト特有の文化・嗜好"]),
 "18": ([11], ["後続の設計担当 Claude が改訂案を作成"]),
 "19": ([13], ["requirements.md(REQ-001)"]),
 "20": ([13], ["本書を読む人。指示書作成・レビューチェックリスト作成・Q&A 対応を担う"]),
 "21": ([2, 3], ["マイグレ連番・CHANGE 番号は「実行時に親チャットが 1 個ずつ払い出す」"]),
}

def ref_type(path):
    """番号参照の参照元ファイル → 作業の種類（機械的な写像）。None は写さない。"""
    b = os.path.basename(path)
    if path.startswith(".claude/commands/"):
        if b.startswith(("implement_plan", "ipf", "design_handover_report")): return 4
        if b.startswith(("research_plan", "rsch")): return 5
        if b.startswith("review_plan"): return 6
        if b.startswith("incorporate_plan"): return 7
        if b.startswith(("next_milestone_kit", "next_phase_kit")): return 10
        if b.startswith("retrospective-digest-update"): return 11
        return None
    if path.startswith("docs/instructions/templates/"):
        if b.startswith(("CHANGE-", "change-report-")): return 3
        return 1
    if path.startswith(".claude/hooks/") or path.startswith("scripts/"): return 9
    if path.startswith("docs/instructions/"):
        if "-RESEARCH-" in b: return 5
        if b.endswith("overview.md"): return 1
        if b.startswith("IMPROVE-"): return 9
        return 4
    return None

CATS = ["cmd", "tpl", "hook", "scr", "inst"]

def esc(s): return s.replace("|", "\\|")

def main():
    lines, heads, units = parse()
    d = json.load(open(os.path.join(HERE, "refs.json")))
    R = {u["id"]: u for u in d["units"]}
    assert set(BODY) == set(R), set(BODY) ^ set(R)
    text = {u["id"]: "\n".join(lines[u["start"] - 1:u["start"] - 1 + u["lines"]]).replace("**", "") for u in units}
    for k, (_, qs) in BODY.items():
        for q in qs:
            assert q in text[k], (k, q)
    rows, per_type = [], {}
    zero_num, zero_all, zero_strict = [], [], []
    for u in units:
        k = u["id"]; r = R[k]
        btypes, quotes = BODY[k]
        rt = {}
        for f in r["num_files"]:
            t = ref_type(f)
            if t: rt.setdefault(t, []).append(f)
        types = sorted(set([t for t in btypes if isinstance(t, int)]) | set(rt))
        if "確認不能" in btypes and not types: types_s = "確認不能"
        else: types_s = " ".join(f"({t})" for t in types)
        for t in types: per_type.setdefault(t, []).append(k)
        if "確認不能" in btypes and not types: per_type.setdefault("確認不能", []).append(k)
        ev = "本文「" + "」「".join(quotes) + "」→" + " ".join(f"({t})" for t in btypes if isinstance(t, int))
        if rt:
            ev += "／参照元→" + "；".join(f"({t}) " + ", ".join(os.path.basename(f) for f in fs) for t, fs in sorted(rt.items()))
        n = r["num"]; h = r["head"]
        numcell = f"{r['num_total']}（cmd {n['cmd']}／tpl {n['tpl']}／hook {n['hook']}／scr {n['scr']}／inst {n['inst']}）"
        headcell = f"{r['head_total']}（cmd {h['cmd']}／tpl {h['tpl']}／hook {h['hook']}／scr {h['scr']}／inst {h['inst']}）うち playbook 同一行 {r['head_pb']}"
        files = ", ".join(r["num_files"]) if r["num_files"] else "—"
        hf = r["head_files"]
        hfiles = (", ".join(hf) if len(hf) <= 6 else ", ".join(hf[:6]) + f" ほか {len(hf) - 6} 本") if hf else "—"
        lcount = f"{u['lines']}" + (f"（前置き {u['preamble_lines']}）" if u.get("preamble_lines") else "")
        head_disp = u["heading"].replace("**", "")
        rows.append("| " + " | ".join(esc(x) for x in [
            f"§{k}" if k != "更新履歴" else "更新履歴", head_disp[:70] + ("…" if len(head_disp) > 70 else ""),
            str(u["start"]), lcount, types_s, ev, numcell, f"`{r['phrase']}`", headcell, files, hfiles]) + " |")
        if r["num_total"] == 0:
            zero_num.append(k)
            if r["head_pb"] == 0: zero_strict.append(k)
            if r["head_total"] == 0: zero_all.append(k)
    out = []
    out.append("| 節 | 見出し（70 字で切る） | 開始行 | 行数 | 作業の種類 | 証拠 | 番号参照（厳密） | 選んだ見出し語 | 見出し語参照 | 番号参照の参照元ファイル | 見出し語の参照元ファイル |")
    out.append("|---|---|---|---|---|---|---|---|---|---|---|")
    out += rows
    out.append("")
    out.append("### 作業の種類ごとの節の数")
    out.append("")
    out.append("| 種類 | 節の数 | 節 |")
    out.append("|---|---|---|")
    for t in list(TYPES) + ["確認不能"]:
        ks = per_type.get(t, [])
        name = TYPES.get(t, "確認不能")
        lab = f"({t}) {name}" if isinstance(t, int) else name
        out.append(f"| {esc(lab)} | {len(ks)} | {esc(', '.join('§' + x if x != '更新履歴' else x for x in ks)) or '—'} |")
    out.append("")
    out.append(f"ZERO_NUM {len(zero_num)}: " + ", ".join(zero_num))
    out.append(f"ZERO_NUM_AND_HEADPB {len(zero_strict)}: " + ", ".join(zero_strict))
    out.append(f"ZERO_NUM_AND_HEADRAW {len(zero_all)}: " + ", ".join(zero_all))
    out.append(f"UNITS {len(units)} SUMTYPES {sum(len(v) for v in per_type.values())}")
    print("\n".join(out))

if __name__ == "__main__":
    main()
````

###### `zero_list.py`

````python
#!/usr/bin/env python3
# 参照 0 件の節の一覧（refs.json から）
import json, os
d = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "refs.json")))
z = [u for u in d["units"] if u["num_total"] == 0]
print("| 節 | 開始行 | 行数 | 見出し語（raw 件数 ／ playbook 同一行） | 見出し語の参照元 |")
print("|---|---|---|---|---|")
for u in z:
    k = u["id"] if u["id"] == "更新履歴" else "§" + u["id"]
    hf = ", ".join(u["head_files"][:4]) + (f" ほか {len(u['head_files'])-4} 本" if len(u["head_files"]) > 4 else "") if u["head_files"] else "—"
    hf = hf.replace("|", "\\|")
    print(f"| {k} | {u['start']} | {u['lines']} | `{u['phrase']}` {u['head_total']} ／ {u['head_pb']} | {hf} |")
print()
print(f"(a) 番号参照（厳密）0 件: {len(z)} 節")
print(f"(b) (a) かつ 見出し語参照のうち playbook 同一行も 0 件: {sum(1 for u in z if u['head_pb']==0)} 節")
print(f"(c) (a) かつ 見出し語参照（raw）も 0 件: {sum(1 for u in z if u['head_total']==0)} 節")
print(f"参考: 番号参照（loose）も 0 件: {sum(1 for u in z if u['loose']==0)} 節")
````

###### `dump_hits.py`

````python
#!/usr/bin/env python3
# 検証用: count_refs.py と同じ規則で、番号参照にヒットした行を単位ごとに出す
import re, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import count_refs as C
from sections import parse
lines, heads, units = parse()
uidset = {u["id"] for u in units}
def map_unit(num, ab):
    if ab: return num+ab if num+ab in uidset else None
    p = num.split(".")
    for i in range(len(p), 0, -1):
        c = ".".join(p[:i])
        if c in uidset: return c
want = set(sys.argv[1:])
for cat, path in C.sources():
    rel = os.path.relpath(path, C.ROOT)
    for li, line in enumerate(open(path, encoding="utf-8", errors="replace").read().split("\n"), 1):
        pbs = [(m.start(), m.end()) for m in C.PB_RE.finditer(line)]
        if not pbs: continue
        anchors = [(s, e, "pb") for s, e in pbs] + [(m.start(), m.end(), "other") for m in C.OTHER_RE.finditer(line) if all(m.end() <= s or m.start() >= e for s, e in pbs)]
        anchors.sort()
        for m in C.TOKEN_RE.finditer(line):
            pre = [a for a in anchors if a[1] <= m.start()]
            ok = bool(pre) and pre[-1][2] == "pb" and m.start() - pre[-1][1] <= C.MAX_GAP and not C.gap_broken(line[pre[-1][1]:m.start()])
            u = map_unit(m.group(1), m.group(2) or "")
            if u in want:
                s = max(0, m.start() - 70)
                print(("HIT " if ok else "no  ") + f"{u}\t{rel}:{li}\t…{line[s:m.end()+15]}…")
````

###### `build.sh`

````bash
#!/usr/bin/env bash
# axisA_playbook.md を組み立てる（各スクリプトを再実行してから連結する）
set -euo pipefail
S=/tmp/claude-0/-home-user-combomgr/b3ac28b5-6663-5de8-8b15-43fd36954531/scratchpad
OUT=$S/axisA_playbook.md
cd "$S"
python3 count_refs.py > run_final.txt
python3 gen_table.py > table.md
python3 zero_list.py > zero.md
{
  cat part1.md
  for f in sections.py count_refs.py gen_table.py zero_list.py dump_hits.py build.sh; do
    printf '\n#### `%s`\n\n````%s\n' "$f" "$([ "${f##*.}" = sh ] && echo bash || echo python)"
    cat "$f"
    printf '````\n'
  done
  cat part2.md
  sed -n '1,/^### 作業の種類ごとの節の数/p' table.md | sed '$d'
  echo
  echo '---'
  echo
  echo '## 4. 作業の種類ごとの節の数（§1.1 相当）'
  echo
  echo '1 つの節が複数の種類に入るため、下表の節の数の合計（'"$(grep '^UNITS' table.md | awk '{print $4}')"'）（確認不能の 1 節を含む）は節の数（'"$(grep '^UNITS' table.md | awk '{print $2}')"'）と一致しない。'
  sed -n '/^### 作業の種類ごとの節の数/,/^ZERO_NUM /p' table.md | sed '1d;$d'
  echo '---'
  echo
  echo '## 5. 参照 0 件の節'
  echo
  echo '「参照 0 件」は **番号参照（厳密）が 0 件** の節とした。見出し語参照の raw 件数と playbook 同一行の件数を併記する（raw は一般語のヒットを含む＝§2.3）。'
  echo
  cat zero.md
  echo
  echo '件数のコマンド: `python3 zero_list.py`（`refs.json` は `python3 count_refs.py` の出力）。'
  cat part3.md
} > "$OUT"
wc -l "$OUT"
````

---

#### 1. 節の数え方と §3.2-2 との差

##### 1.1 この報告の数え方（A-1 の母集団）

- 単位は **フェンス外の `## ` 見出しすべて（23 節。「更新履歴」を含む）** と、**`## 4.` の中にあるフェンス外の `### ` 見出しすべて（78 節）**。合計 **101 節**（`python3 sections.py` の出力「単位数 101 (## : 23 / §4 の ### : 78 )」）。
  - §4 の 78 節の内訳: `### 4.1`〜`### 4.74` の 74 節 ＋ `### 4.26.1` と `### 4.26.2`（この 2 つは `####` ではなく `###` で書かれている）＋ 区分見出しの `### 4A.` と `### 4B.`（本文は 0 行。見出しの次の行が空行で、その次がもう次の節）。
  - 冒頭の `# 詳細設計・指示書作成 Playbook`（1〜15 行のメタ表）は `##` ではないので単位に入れていない。
- 行数: 見出し行から、次に来る **フェンス外の同位以上の見出し** の直前まで。`##` 節は次の `#`/`##` まで、§4 の `###` 節は次の `#`/`##`/`###` まで。`## 4` は §4 全体の行数（2,073）と、最初の `###` までの前置きの行数（8）の両方を出した。
- 見出しは playbook 全体で 323 行。うち 64 行がフェンス内（深さ別: `#` 18 ／ `##` 20 ／ `###` 18 ／ `####` 6 ／ `#####` 2。`#` の 18 は bash のコメント行）。

##### 1.2 `grep -c "^### 4\."` = 79 と「§4 は 76 節」の差の内訳

| 項目 | 値 | コマンド |
|---|---|---|
| `grep -c "^### 4\." playbook`（HEAD） | **79**（§3.2-2 と一致） | `grep -c "^### 4\." docs/handover/design-instruction-playbook.md` |
| うちフェンス内 | **3**（2660 行 `### 4.1 バックエンドテスト`／2661 行 `### 4.2 フロントエンドテスト`／2662 行 `### 4.3 E2E シナリオ動作確認手順書`。§9.1 のレビューチェックリスト雛形〔2640〜2681 行のフェンス〕の中の見出し） | 0.1 の 3 本目の `awk` |
| うちフェンス外 | **76** ＝ `4.1`〜`4.74` の 74 ＋ `4.26.1` ＋ `4.26.2` | 同上 |
| フェンス外の番号の重複 | **0**（`sort -V \| uniq -d` の出力なし） | 0.1 の 4 本目 |
| フェンス外の欠番 | **0**（`4.1`〜`4.74` が 1 ずつすべて在る） | 0.1 の 5 本目 |
| `### 4A.` / `### 4B.` | 2（`^### 4\.` に当たらない＝数字の直後がドットではないため 79 に入っていない） | — |

**⇒ 差 3 は、§9.1 のフェンス内にある雛形の見出し 3 行である。** `phase5-overview` の「76 節」は、フェンス外の `### 4.` の件数と一致する（どの数え方で出したかは同書に書かれていない）。本報告の §4 の単位数 78 は、この 76 に区分見出し `4A` / `4B` の 2 を足したもの。

`docs/instructions/phase5-overview.md` の該当記述（180 行、逐語）:

> `  1. **playbook の作業別分冊化**（`playbook-and-retrospective-not-split` ／ `playbook-has-no-retirement-turn`〔§4 が退役しない＝`P-48` の流れ〕／ `playbook-model-allocation-refs`）。**★playbook は 3,490 行、§4 は 76 節**（2026-09-23）`

参考（同じ数え方の過去の値）: playbook の更新履歴 2.42.0 の行（25 行）は「**§4 は 61 節・1,641 行のまま。**」と書いている（2026-09-02 時点。HEAD の §4 は 2,073 行）。

---

#### 2. 参照の数え方（A-3）

##### 2.1 参照元（5 種）と本数

| 略号 | 範囲 | 本数 |
|---|---|---|
| cmd | `.claude/commands/*.md`（直下のみ。`old/` は含めない） | 38 |
| tpl | `docs/instructions/templates/*`（直下の全ファイル） | 10 |
| hook | `.claude/hooks/*`（直下の全ファイル） | 8 |
| scr | `scripts/` 配下の全ファイル（再帰。HEAD ではサブディレクトリ無し） | 48 |
| inst | `docs/instructions/*.md`（直下のみ。`phase1/` `phase2/` `phase3/` `reviews/` `templates/` は含めない） | 176 |

（本数は `count_refs.py` の出力 1 行目 `sources {'cmd': 38, 'tpl': 10, 'hook': 8, 'scr': 48, 'inst': 176}`）

- inst には、本調査そのものを定めた `M46-RESEARCH-01-rules-and-test-map.md`・`M46-overview.md`・`phase5-overview.md` も入っている（除外していない）。
- `.claude/hooks/` の 8 本はいずれも `playbook` という語を含まない（`grep -l -E 'playbook' .claude/hooks/*` の出力なし）。
- `.claude/commands/` で `playbook` を含むのは 8 本（`cleanup_docs` / `design_handover_report` / `implement_plan` / `implement_plan_full` / `next_milestone_kit` / `next_phase_kit` / `prompt-refine` / `retrospective-digest-update`）。`research_plan*` / `review_plan*` / `incorporate_plan*` は `playbook` を含まない（`grep -l -E 'playbook' .claude/commands/*.md`）。

##### 2.2 番号での参照（厳密）の基準

- § トークンの正規表現（逐語）: `§\s?(\d+(?:\.\d+)*)([AB])?(?:\.[A-Z](?:-\d+)?)?(?![0-9A-Za-z_])`
  - 番号は貪欲に取り、直後が `[0-9A-Za-z_]` なら不成立。⇒ `§4.17` は `§4.17a` にも `§4.170` にも当たらない（`§4.170` は `4.170` として取られ、該当する節が無い）。
  - `§12.A-1` のような小節は `12` として扱う。`§4.x`（文字どおりの x）は `§4` として数えた（`next_milestone_kit` / `next_phase_kit` / `retrospective-digest-update` の「playbook §4.x 等」「新 §4.x 原則」）。
- **playbook への帰属の規則**: 同じ行の中で、§ トークンより前にある「文書アンカー」のうち最も近いものが playbook アンカーであり、かつ アンカーの末尾から § までが 60 文字以内で、かつ その間に「。」「、」が無く、表のセル境界 `|` を 2 つ以上含まない場合だけ数える。
  - playbook アンカー（逐語）: `(?:design-instruction-)?playbook(?:\.md)?`（大文字小文字を区別しない。`Playbook` も当たる。`` `playbook-has-no-retirement-turn` `` のようなスラッグの中の `playbook` も当たる）
  - 他文書アンカー（逐語。`count_refs.py` の `OTHER_RE` を 1 本につないだもの。playbook アンカーと重なる一致は除く）:

    ```
    AGENTS(?:\.md)?|CLAUDE(?:\.md)?|(?:REQ|DES|SUPP|HANDOVER|CHANGE|IMPROVE|VAL)-[0-9A-Z]+|[A-Za-z0-9_{}\-./]*[A-Za-z0-9_{}\-]\.(?:md|html|sh|ts|tsx|go|toml|json|txt|yml|yaml)|本指示書|指示書本体|本書|同書|本節|チェックリスト|overview|完了報告|設計伝達レポート|retrospective|retro|digest|followup|backlog|ボード|roles-and-routing|remote-ops|parallel-ops|code-facts|progress-summary|progress-log|architecture-patterns|docs-map|handover|`[^`]+`
    ```
- **AGENTS.md の §N との衝突の扱い**: 行に playbook アンカーが無い裸の `§N` は **1 件も数えない**。AGENTS.md（§1〜§13）・指示書自身の §N・設計書の §N と区別できないため。playbook アンカーの後でも、間に `AGENTS.md` / `CLAUDE.md` 等の他文書アンカーが入れば、そちらへ帰属させて数えない（例: `scripts/check-doc-inventory.sh` 316 行「(CLAUDE.md §10 ／ playbook §4.25)」の §10 は直前のアンカーが `CLAUDE.md` なので数えず、§4.25 は数える）。
- 節への写像: 番号を、単位の ID のうちドット境界で前方一致する最長のものへ写す（`§4.11.4`→§4.11 ／ `§4.26.1`→§4.26.1 ／ `§16.4.1`→§16 ／ `§1.3`→§1 ／ `§4`→§4 ／ `§4A`→§4A）。写せなかったトークンは 0 件、写した先に同じ番号の見出しが無いものも 0 件（`count_refs.py` の `unresolved 0` / `nonexist 0`）。
- 件数の単位: (ファイル, 行, 節) の組で 1 件。同じ行に同じ節が 2 回出ても 1 件。範囲表記「§4.6〜§4.10」は両端の 2 節だけが数えられ、間の節は数えられない。
- 参考値 loose: 行に playbook アンカーがあれば、帰属の規則を掛けずにその行の § トークンをすべて数えた値（`refs.json` の `loose`）。厳密値との差は、指示書・overview 自身の §N が同じ行に並ぶことによる（例: `M14-overview.md` 6 行の「playbook §4.12〕。§3 サブ表・§4.7/§4.8 新設・§5」の §3・§4.7・§4.8・§5 は厳密値では数えない）。
- この規則で残る誤帰属の例（数えたが playbook の節を指していないと読めるもの）: `next_milestone_kit.md` 296 行「最終的な正は Playbook §2 等の運用ルール」の注記を付す。加えて **§2 プロンプト本文**」の後者の §2 は、同じ行の前者と同じ (ファイル, 行, §2) なので件数には影響しない。`dump_hits.py` で全ヒット（384 行）を目視し、件数に影響する誤帰属は見つけなかった（見たのは HIT 行のみ。no 行の取りこぼしは全数確認していない）。

##### 2.3 見出し語での参照の基準

- 各節の見出しから語句を 1 つ選び、5 種の参照元で **fixed-string**（Python の `in`）で探した。単位は (ファイル, 行)。選んだ語は表の「選んだ見出し語」列。見出しに含まれることは `count_refs.py` の `assert` で確認した。
- 同じ行に playbook アンカーがある件数を「うち playbook 同一行」として別に出した。raw の件数には playbook と無関係な一般語のヒットが入る（例: 「更新履歴」116 件は各指示書の「## 更新履歴」見出し、「例外条項」75 件・「CHANGE 通知書」45 件・「回帰ゲート」26 件も同様の一般語のヒットを含む。§4.26.2 の「参照する子表」2 件は同節の由来となった `M23-08` 指示書自身の本文、§17「らしさ」は `確からしさ` への部分一致、§18「本書の改訂」は `M23-overview.md` / `M33-overview.md` が自分自身の改訂を指す文）。

##### 2.4 作業の種類の付け方（A-2）

- **本文由来**: 節の本文（見出し行を含む。`**` を除いた文字列）の逐語を 1〜2 個引き、そこに書かれた作業の主体・対象から種類を付けた。逐語が本文の部分文字列であることは `gen_table.py` の `assert` で確かめた。
- **参照元由来**: 番号参照（厳密）の参照元ファイルの種類から機械的に写した。写像（`gen_table.py` の `ref_type`）:
  - cmd: `implement_plan*` / `ipf` / `design_handover_report` →(4)、`research_plan*` / `rsch` →(5)、`review_plan*` →(6)、`incorporate_plan*` →(7)、`next_milestone_kit` / `next_phase_kit` →(10)、`retrospective-digest-update` →(11)。それ以外のコマンドは写さない
  - tpl: `CHANGE-*` / `change-report-*` →(3)、それ以外 →(1)
  - scr / hook →(9)
  - inst: ファイル名に `-RESEARCH-` →(5)、`*overview.md` →(1)、`IMPROVE-*` →(9)、それ以外のサブ指示書 →(4)
- 付けた種類 ＝ 本文由来 ∪ 参照元由来。
- **9 種に足した種類と理由**:
  - (10) 設計卓：起動キット・引き継ぎ資料 — `next_milestone_kit.md` / `next_phase_kit.md`（マイルストーン／フェーズの起動キット生成）が §1・§2・§4 を番号で引いており、§4.24「引き継ぎ資料は「切迫してから書く」と必ず失効する。」・§4.25・§4.62「設計卓は交代のたびに、次の担当へ「作法」を渡したくなる。」が引き継ぎ資料・起動プロンプトを対象にしている。9 種のどれにも「引き継ぎ資料・起動キットを書く」作業が無い。
  - (11) 本書（playbook）と教訓の保守 — §18「本書の改訂」・更新履歴が本書自身の改訂を扱い、`retrospective-digest-update.md` が「新 §4.x 原則」の提案として §4 を引いている。9 種の (9) は「検査・コマンドの変更」であり、本書・教訓の改訂は含まれていない。
  - (12) 設計卓：製造・レビューからの質問への回答（Q&A）— §10.1「製造担当または レビュー担当 Claude Code が Plan Mode で質問してきた場合、以下のフローで対応する」。(2) 受理・台帳・ボード とは対象が違う。
  - (13) 設計卓：全作業に共通の前提（通読）— §0.3「それ以外は、本書を最初に通読すること」。§0・§1・§12.0・§17・§19・§20 は特定の作業に紐づかない前提・索引・用語である。
- (6) レビュー・(7) 取り込み・(8) リリース に入った節は 0。探したもの: 参照元由来では `review_plan*` / `incorporate_plan*` からの番号参照が 0 件（両コマンドは `playbook` の語を含まない）。本文由来では、playbook 中の「リリース」3 行（60・813・838 行。いずれも §4.17 の破壊的マイグレの前提か更新履歴）と「取り込み」7 行（`grep -n -- 'リリース\|取り込み'`）を読み、どれも節の作業の主体をレビュー・取り込み・リリースにしていなかった。§0.0 は「製造担当 Claude Code・レビュー担当 Claude Code は本書を読まない」と書いている。

---

#### 3. 節ごとの表（A-4）

列の読み方: 「番号参照（厳密）」は 2.2 の基準の件数（括弧内は参照元の種類別）。「見出し語参照」は 2.3 の raw 件数と、そのうち playbook 同一行の件数。参照元ファイルのパスは番号参照の分をすべて、見出し語の分は 6 本まで書いた（`refs.json` の `head_files` に全数がある）。

| 節 | 見出し（70 字で切る） | 開始行 | 行数 | 作業の種類 | 証拠 | 番号参照（厳密） | 選んだ見出し語 | 見出し語参照 | 番号参照の参照元ファイル | 見出し語の参照元ファイル |
|---|---|---|---|---|---|---|---|---|---|---|
| 更新履歴 | 更新履歴 | 16 | 72 | (11) | 本文「§4.64 を新設」→(11) | 0（cmd 0／tpl 0／hook 0／scr 0／inst 0） | `更新履歴` | 116（cmd 19／tpl 6／hook 0／scr 9／inst 82）うち playbook 同一行 4 | — | .claude/commands/next_milestone_kit.md, .claude/commands/next_phase_kit.md, .claude/commands/update_progress_summary.md, docs/instructions/IMPROVE-01-clean-clone-toolchain.md, docs/instructions/M14-01-schema-cleanup.md, docs/instructions/M14-02-import-pipeline-staged-removal.md ほか 86 本 |
| §0 | 0. 本書の位置付けと使い方 | 88 | 53 | (13) | 本文「それ以外は、本書を最初に通読すること」→(13) | 0（cmd 0／tpl 0／hook 0／scr 0／inst 0） | `本書の位置付け` | 0（cmd 0／tpl 0／hook 0／scr 0／inst 0）うち playbook 同一行 0 | — | — |
| §1 | 1. 役割定義 | 141 | 62 | (1) (4) (5) (10) (13) | 本文「本プロジェクトには明確に分離された4つの役割が存在する」→(13)／参照元→(1) M21-overview.md；(4) M21-01-gamepad-input-foundation.md, M21-02-simultaneous-press-and-chatter.md, M21-04-controller-complete-input.md；(5) M21-RESEARCH-01-gamepad-poc.md；(10) next_milestone_kit.md | 8（cmd 2／tpl 0／hook 0／scr 0／inst 6） | `役割定義` | 2（cmd 2／tpl 0／hook 0／scr 0／inst 0）うち playbook 同一行 1 | .claude/commands/next_milestone_kit.md, docs/instructions/M21-01-gamepad-input-foundation.md, docs/instructions/M21-02-simultaneous-press-and-chatter.md, docs/instructions/M21-04-controller-complete-input.md, docs/instructions/M21-RESEARCH-01-gamepad-poc.md, docs/instructions/M21-overview.md | .claude/commands/cleanup_docs.md, .claude/commands/next_milestone_kit.md |
| §2 | 2. 指示書テンプレート | 203 | 84 | (1) (10) | 本文「節の並び（骨格）の正本はテンプレートファイルである」→(1)／参照元→(1) M{N}-{NN}-data.template.md, M{N}-{NN}-{slug}.template.md, README.md；(10) next_milestone_kit.md, next_phase_kit.md | 9（cmd 2／tpl 7／hook 0／scr 0／inst 0） | `指示書テンプレート` | 9（cmd 2／tpl 0／hook 0／scr 7／inst 0）うち playbook 同一行 0 | .claude/commands/next_milestone_kit.md, .claude/commands/next_phase_kit.md, docs/instructions/templates/M{N}-{NN}-data.template.md, docs/instructions/templates/M{N}-{NN}-{slug}.template.md, docs/instructions/templates/README.md | .claude/commands/implement_plan.md, .claude/commands/implement_plan_full.md, scripts/check-completion-report-md-emphasis.sh, scripts/check-progress-log-index.sh |
| §3 | 3. 例外条項(§2.4)の運用パターン | 287 | 37 | (1) | 本文「本指示書はフロント変更のみのスコープ。ただし以下のバックエンド変更を許容する」→(1)／参照元→(1) M{N}-{NN}-{slug}.template.md | 1（cmd 0／tpl 1／hook 0／scr 0／inst 0） | `例外条項` | 75（cmd 0／tpl 1／hook 0／scr 0／inst 74）うち playbook 同一行 1 | docs/instructions/templates/M{N}-{NN}-{slug}.template.md | docs/instructions/M14-01-schema-cleanup.md, docs/instructions/M14-02-import-pipeline-staged-removal.md, docs/instructions/M14-03-distribution-seed.md, docs/instructions/M14-03a-e2e-recovery-backfill.md, docs/instructions/M14-03b-distribution-seed.md, docs/instructions/M14-03c-ryu-reseed.md ほか 57 本 |
| §4 | 4. 設計原則集（旧「禁則表現と曖昧さの除去」・v2.0.0 で改称） | 324 | 2073（前置き 8） | (1) (5) (10) (11) | 本文「本節は元は「禁則表現と曖昧さの除去」だったが」→(1)／参照元→(1) M46-overview.md, phase5-overview.md；(5) M46-RESEARCH-01-rules-and-test-map.md；(10) next_milestone_kit.md, next_phase_kit.md；(11) retrospective-digest-update.md | 9（cmd 5／tpl 0／hook 0／scr 0／inst 4） | `設計原則集` | 0（cmd 0／tpl 0／hook 0／scr 0／inst 0）うち playbook 同一行 0 | .claude/commands/next_milestone_kit.md, .claude/commands/next_phase_kit.md, .claude/commands/retrospective-digest-update.md, docs/instructions/M46-RESEARCH-01-rules-and-test-map.md, docs/instructions/M46-overview.md, docs/instructions/phase5-overview.md | — |
| §4A | 4A. 狭義の禁則表現（§4.1〜§4.4） | 332 | 2 | (1) | 本文「4A. 狭義の禁則表現（§4.1〜§4.4）」→(1) | 0（cmd 0／tpl 0／hook 0／scr 0／inst 0） | `狭義の禁則表現` | 0（cmd 0／tpl 0／hook 0／scr 0／inst 0）うち playbook 同一行 0 | — | — |
| §4.1 | 4.1 禁則表現リスト | 334 | 18 | (1) (3) (4) (9) | 本文「以下を指示書本文・レビューチェックリストで使用しない」→(1)／参照元→(1) M{N}-RESEARCH-{NN}-{slug}.template.md, M{N}-{NN}-data-review-checklist.template.md, M{N}-{NN}-data.template.md, M{N}-{NN}-review-checklist.template.md, M{N}-{NN}-{slug}.template.md, README.md, phase{N}-overview.template.md；(3) CHANGE-{num}-notification.template.md, change-report-{num}.template.md；(4) M14-01-schema-cleanup.md, M14-02-import-pipeline-staged-removal.md, M14-03-distribution-seed.md, M14-03b-distribution-seed.md；(9) check-instruction-format.sh | 19（cmd 0／tpl 10／hook 0／scr 5／inst 4） | `禁則表現リスト` | 1（cmd 0／tpl 0／hook 0／scr 1／inst 0）うち playbook 同一行 1 | docs/instructions/M14-01-schema-cleanup.md, docs/instructions/M14-02-import-pipeline-staged-removal.md, docs/instructions/M14-03-distribution-seed.md, docs/instructions/M14-03b-distribution-seed.md, docs/instructions/templates/CHANGE-{num}-notification.template.md, docs/instructions/templates/M{N}-RESEARCH-{NN}-{slug}.template.md, docs/instructions/templates/M{N}-{NN}-data-review-checklist.template.md, docs/instructions/templates/M{N}-{NN}-data.template.md, docs/instructions/templates/M{N}-{NN}-review-checklist.template.md, docs/instructions/templates/M{N}-{NN}-{slug}.template.md, docs/instructions/templates/README.md, docs/instructions/templates/change-report-{num}.template.md, docs/instructions/templates/phase{N}-overview.template.md, scripts/check-instruction-format.sh | scripts/check-instruction-format.sh |
| §4.2 | 4.2 言い換えパターン | 352 | 12 | (1) (9) | 本文「「製造担当が Plan Mode で開発者に判断を仰ぐ」」→(1)／参照元→(9) check-instruction-format.sh | 1（cmd 0／tpl 0／hook 0／scr 1／inst 0） | `言い換えパターン` | 1（cmd 0／tpl 0／hook 0／scr 1／inst 0）うち playbook 同一行 1 | scripts/check-instruction-format.sh | scripts/check-instruction-format.sh |
| §4.3 | 4.3 セルフチェック手順 | 364 | 12 | (1) | 本文「指示書・チェックリスト作成完了後、出力前に以下を実行」→(1) | 0（cmd 0／tpl 0／hook 0／scr 0／inst 0） | `セルフチェック手順` | 0（cmd 0／tpl 0／hook 0／scr 0／inst 0）うち playbook 同一行 0 | — | — |
| §4.4 | 4.4 条件付き OK の書き方 | 376 | 17 | (1) (4) | 本文「「条件付き OK」を書くときは、条件を満たさない場合の動作も必ず明記する」→(1)／参照元→(4) M21-07-modal-input-suppression.md | 1（cmd 0／tpl 0／hook 0／scr 0／inst 1） | `条件付き OK` | 1（cmd 1／tpl 0／hook 0／scr 0／inst 0）うち playbook 同一行 0 | docs/instructions/M21-07-modal-input-suppression.md | .claude/commands/prompt-refine.md |
| §4B | 4B. 設計原則（§4.5〜§4.17・反省の蓄積） | 393 | 2 | (1) | 本文「4B. 設計原則（§4.5〜§4.17・反省の蓄積）」→(1) | 0（cmd 0／tpl 0／hook 0／scr 0／inst 0） | `反省の蓄積` | 0（cmd 0／tpl 0／hook 0／scr 0／inst 0）うち playbook 同一行 0 | — | — |
| §4.5 | 4.5 フローの素直さ原則(M3-01 反省、v1.2.0 で追加) | 395 | 30 | (1) | 本文「指示書でフロー(処理手順・遷移・分岐)を記述する際」→(1)／参照元→(1) M23-overview.md | 1（cmd 0／tpl 0／hook 0／scr 0／inst 1） | `フローの素直さ` | 0（cmd 0／tpl 0／hook 0／scr 0／inst 0）うち playbook 同一行 0 | docs/instructions/M23-overview.md | — |
| §4.6 | 4.6 UI ライブラリの実態確認原則(M3-02 反省、v1.3.0 で追加) | 425 | 37 | (1) (11) | 本文「の使用を前提に書く前に、過去マイルストーンの実態 を必ず確認する」→(1)／参照元→(11) retrospective-digest-update.md | 1（cmd 1／tpl 0／hook 0／scr 0／inst 0） | `UI ライブラリの実態確認` | 0（cmd 0／tpl 0／hook 0／scr 0／inst 0）うち playbook 同一行 0 | .claude/commands/retrospective-digest-update.md | — |
| §4.7 | 4.7 新エラー型導入時の全ハンドラ列挙原則(M3-02 反省、v1.4.0 で追加) | 462 | 45 | (1) (5) | 本文「指示書で新たなサービス層エラー型(`ErrXxx`)を導入する場合」→(1)／参照元→(5) M14-RESEARCH-01-distribution-fix-schema-cleanup-survey.md | 1（cmd 0／tpl 0／hook 0／scr 0／inst 1） | `全ハンドラ列挙` | 1（cmd 0／tpl 0／hook 0／scr 0／inst 1）うち playbook 同一行 1 | docs/instructions/M14-RESEARCH-01-distribution-fix-schema-cleanup-survey.md | docs/instructions/M14-RESEARCH-01-distribution-fix-schema-cleanup-survey.md |
| §4.8 | 4.8 列挙定数の即時同期原則(M3-04 反省、v1.5.0 で追加) | 507 | 60 | (1) | 本文「フロントエンド側の対応定数(`web/src/constants/`)の作成も必ず指示」→(1) | 0（cmd 0／tpl 0／hook 0／scr 0／inst 0） | `列挙定数の即時同期` | 0（cmd 0／tpl 0／hook 0／scr 0／inst 0）うち playbook 同一行 0 | — | — |
| §4.9 | 4.9 実物確認原則: 既存 UI コンポーネントの 3 点セット／設計書内の節番号(M4-11 / M4-12 / M4-17 / M17… | 567 | 56 | (1) (3) | 本文「CHANGE 通知書の §影響設計書・§2、指示書の §3.1 必読、change-report の §1 を書く前に、対象 DES の節見出しを grep する」→(1) (3) | 0（cmd 0／tpl 0／hook 0／scr 0／inst 0） | `実物確認原則` | 0（cmd 0／tpl 0／hook 0／scr 0／inst 0）うち playbook 同一行 0 | — | — |
| §4.10 | 4.10 新規 UI 画面の「表示項目 ↔ 既存実装実態」対応表作成原則(M6-3〜6 反省、v1.10.0 で追加) | 623 | 35 | (1) (11) | 本文「新規 UI 画面(または複数セクションを持つ画面)を含む指示書を執筆する際は」→(1)／参照元→(11) retrospective-digest-update.md | 1（cmd 1／tpl 0／hook 0／scr 0／inst 0） | `対応表作成原則` | 0（cmd 0／tpl 0／hook 0／scr 0／inst 0）うち playbook 同一行 0 | .claude/commands/retrospective-digest-update.md | — |
| §4.11 | 4.11 「将来送り / スコープ外」決定の帰結明記原則(M9-3 反省、v1.10.0 → 本版で追加) | 658 | 30 | (1) (4) | 本文「決定を 重ねた 指示書では」→(1)／参照元→(1) M14-overview.md, M22-overview.md, M23-overview.md, M24-overview.md, M{N}-overview.template.md；(4) M21-07-modal-input-suppression.md, M22-01-auth-skeleton.md, M22-02-login-ui-and-user-select.md, M22-06-connection-qr-code.md, M22-07-alias-dictionary-enrichment.md, M23-01-trash-as-built-and-superseded-rows.md, M23-02-setup-restore-and-permanent-delete.md, M23-03-reference-side-exclusion-and-delete-contract.md, M24-09b-test-assets-and-residual-refactor.md, M40-01-attribution-and-declarations.md | 28（cmd 0／tpl 2／hook 0／scr 0／inst 26） | `帰結明記` | 0（cmd 0／tpl 0／hook 0／scr 0／inst 0）うち playbook 同一行 0 | docs/instructions/M14-overview.md, docs/instructions/M21-07-modal-input-suppression.md, docs/instructions/M22-01-auth-skeleton.md, docs/instructions/M22-02-login-ui-and-user-select.md, docs/instructions/M22-06-connection-qr-code.md, docs/instructions/M22-07-alias-dictionary-enrichment.md, docs/instructions/M22-overview.md, docs/instructions/M23-01-trash-as-built-and-superseded-rows.md, docs/instructions/M23-02-setup-restore-and-permanent-delete.md, docs/instructions/M23-03-reference-side-exclusion-and-delete-contract.md, docs/instructions/M23-overview.md, docs/instructions/M24-09b-test-assets-and-residual-refactor.md, docs/instructions/M24-overview.md, docs/instructions/M40-01-attribution-and-declarations.md, docs/instructions/templates/M{N}-overview.template.md | — |
| §4.12 | 4.12 マイルストーン構造・作業枠の独断拡張禁止原則(M9-5 反省、本版で追加) | 688 | 25 | (1) (4) (5) | 本文「設計担当が 開発者の合意なしに独断で動かさない」→(1)／参照元→(1) M14-overview.md, M20-overview.md, M21-overview.md, M22-overview.md, M24-overview.md, phase3-overview.md, M{N}-overview.template.md；(4) M14-03d-second-wave-manon.md, M14-03e-third-wave-code-quality.md, M19-04c-data-corrections.md, M19-04d-integration-catchup.md, M19-05-consumption-side.md, M20-02-alias-generation-rules.md, M22-02-login-ui-and-user-select.md, M24-09b-test-assets-and-residual-refactor.md, M40-01-attribution-and-declarations.md；(5) M19-RESEARCH-04-csv-new-column-distribution.md, M24-RESEARCH-01-someday-and-carryover-ledger.md | 37（cmd 0／tpl 3／hook 0／scr 0／inst 34） | `独断拡張禁止` | 0（cmd 0／tpl 0／hook 0／scr 0／inst 0）うち playbook 同一行 0 | docs/instructions/M14-03d-second-wave-manon.md, docs/instructions/M14-03e-third-wave-code-quality.md, docs/instructions/M14-overview.md, docs/instructions/M19-04c-data-corrections.md, docs/instructions/M19-04d-integration-catchup.md, docs/instructions/M19-05-consumption-side.md, docs/instructions/M19-RESEARCH-04-csv-new-column-distribution.md, docs/instructions/M20-02-alias-generation-rules.md, docs/instructions/M20-overview.md, docs/instructions/M21-overview.md, docs/instructions/M22-02-login-ui-and-user-select.md, docs/instructions/M22-overview.md, docs/instructions/M24-09b-test-assets-and-residual-refactor.md, docs/instructions/M24-RESEARCH-01-someday-and-carryover-ledger.md, docs/instructions/M24-overview.md, docs/instructions/M40-01-attribution-and-declarations.md, docs/instructions/phase3-overview.md, docs/instructions/templates/M{N}-overview.template.md | — |
| §4.13 | 4.13 i18n キー追加指示の書き方(M15-2 反省、本版で追加) | 713 | 30 | (1) (4) | 本文「i18n キーの新設・追加を指示するときは」→(1)／参照元→(1) M{N}-{NN}-review-checklist.template.md；(4) M19-01-setplay-suggestion-engine-and-ui.md, M22-02-login-ui-and-user-select.md, M22-04-conflict-ux.md, M22-06-connection-qr-code.md, M22-08-auth-finishing.md, M23-01-trash-as-built-and-superseded-rows.md, M23-02-setup-restore-and-permanent-delete.md, M24-01-list-navigation-and-default-character.md | 16（cmd 0／tpl 1／hook 0／scr 0／inst 15） | `i18n キー追加指示` | 0（cmd 0／tpl 0／hook 0／scr 0／inst 0）うち playbook 同一行 0 | docs/instructions/M19-01-setplay-suggestion-engine-and-ui.md, docs/instructions/M22-02-login-ui-and-user-select.md, docs/instructions/M22-04-conflict-ux.md, docs/instructions/M22-06-connection-qr-code.md, docs/instructions/M22-08-auth-finishing.md, docs/instructions/M23-01-trash-as-built-and-superseded-rows.md, docs/instructions/M23-02-setup-restore-and-permanent-delete.md, docs/instructions/M24-01-list-navigation-and-default-character.md, docs/instructions/templates/M{N}-{NN}-review-checklist.template.md | — |
| §4.14 | 4.14 「改変しない」の粒度と回帰ゲート(M17-3 反省、v1.13.0 で追加) | 743 | 27 | (1) (4) | 本文「指示書に「再利用・改変しない」と書くときは」→(1)／参照元→(1) M22-overview.md；(4) M19-02-suggestion-refinement.md, M19-03-setplay-condition-record.md | 5（cmd 0／tpl 0／hook 0／scr 0／inst 5） | `回帰ゲート` | 26（cmd 0／tpl 1／hook 0／scr 0／inst 25）うち playbook 同一行 5 | docs/instructions/M19-02-suggestion-refinement.md, docs/instructions/M19-03-setplay-condition-record.md, docs/instructions/M22-overview.md | docs/instructions/M14-03c-ryu-reseed.md, docs/instructions/M19-02-suggestion-refinement.md, docs/instructions/M19-03-setplay-condition-record.md, docs/instructions/M19-overview.md, docs/instructions/M21-01-gamepad-input-foundation.md, docs/instructions/M21-02-simultaneous-press-and-chatter.md ほか 5 本 |
| §4.15 | 4.15 裁量を認めた項目の下流を数字で固定しない(M17-4 反省、v1.13.0 で追加) | 770 | 15 | (1) (4) | 本文「別の指示書で数字として固定してはならない」→(1)／参照元→(1) M27-overview.md, M28-overview.md, M29-overview.md, M31-overview.md, M32-overview.md, phase5-overview.md, M{N}-{NN}-data.template.md；(4) M14-03d-second-wave-manon.md, M19-02-suggestion-refinement.md, M19-03-setplay-condition-record.md, M19-05-consumption-side.md, M19-06-setup-result-filter.md, M19-07-bundled-setup-verified-conditions.md | 16（cmd 0／tpl 1／hook 0／scr 0／inst 15） | `裁量を認めた項目` | 1（cmd 0／tpl 0／hook 0／scr 0／inst 1）うち playbook 同一行 1 | docs/instructions/M14-03d-second-wave-manon.md, docs/instructions/M19-02-suggestion-refinement.md, docs/instructions/M19-03-setplay-condition-record.md, docs/instructions/M19-05-consumption-side.md, docs/instructions/M19-06-setup-result-filter.md, docs/instructions/M19-07-bundled-setup-verified-conditions.md, docs/instructions/M27-overview.md, docs/instructions/M28-overview.md, docs/instructions/M29-overview.md, docs/instructions/M31-overview.md, docs/instructions/M32-overview.md, docs/instructions/phase5-overview.md, docs/instructions/templates/M{N}-{NN}-data.template.md | docs/instructions/M14-03d-second-wave-manon.md |
| §4.16 | 4.16 導出データの契約には「導出元」を書く(M17-5 反省、v1.13.0 で追加) | 785 | 18 | (1) | 本文「契約に「何から導出されるか」を明記する」→(1) | 0（cmd 0／tpl 0／hook 0／scr 0／inst 0） | `導出元` | 0（cmd 0／tpl 0／hook 0／scr 0／inst 0）うち playbook 同一行 0 | — | — |
| §4.17 | 4.17 破壊的マイグレの定型観点(M17-6 反省、v1.13.0 で追加) | 803 | 49 | (1) (4) | 本文「削除は「残すものの列挙 ＋ NOT IN」で書く」→(1)／参照元→(1) M20-overview.md, phase5-overview.md；(4) M20-01-initial-presets-three.md | 3（cmd 0／tpl 0／hook 0／scr 0／inst 3） | `破壊的マイグレの定型観点` | 0（cmd 0／tpl 0／hook 0／scr 0／inst 0）うち playbook 同一行 0 | docs/instructions/M20-01-initial-presets-three.md, docs/instructions/M20-overview.md, docs/instructions/phase5-overview.md | — |
| §4.18 | 4.18 撤回・確定した論点は「その論点が登場する全箇所」へ波及させる(M19-01 反省、v2.1.0 で追加) | 852 | 55 | (1) (4) | 本文「指示書・チェックリスト・overview を改訂したら、変更した論点のキーワードで全文走査し、旧記述の残存を潰す。」→(1)／参照元→(1) M23-overview.md；(4) M19-02-suggestion-refinement.md, M19-03-setplay-condition-record.md | 7（cmd 0／tpl 0／hook 0／scr 0／inst 7） | `全箇所」へ波及` | 0（cmd 0／tpl 0／hook 0／scr 0／inst 0）うち playbook 同一行 0 | docs/instructions/M19-02-suggestion-refinement.md, docs/instructions/M19-03-setplay-condition-record.md, docs/instructions/M23-overview.md | — |
| §4.19 | 4.19 新列・新表を参照する SQL は「マイグレ実行順序」で検証する(M18-01 反省、v2.1.0 で追加) | 907 | 19 | (1) (4) | 本文「指示書テンプレの着手前チェック(Plan Mode 項目)に、次を定型で置く。」→(1)／参照元→(4) M19-03-setplay-condition-record.md | 2（cmd 0／tpl 0／hook 0／scr 0／inst 2） | `マイグレ実行順序` | 1（cmd 0／tpl 0／hook 0／scr 0／inst 1）うち playbook 同一行 0 | docs/instructions/M19-03-setplay-condition-record.md | docs/instructions/M19-RESEARCH-04-csv-new-column-distribution.md |
| §4.20 | 4.20 自由改訂資料の項目は、番号ではなくスラッグで参照する | 926 | 15 | (1) (4) (5) | 本文「指示書・完了報告・DES・CHANGE 通知書から当該資料を引くときは、番号ではなくスラッグで特定する。」「製造は followup の番号を根拠に判断しない。」→(1) (4)／参照元→(1) M20-overview.md；(4) design_handover_report.md；(5) M24-RESEARCH-01-someday-and-carryover-ledger.md, M25-RESEARCH-01-phase4-scope-ledger.md, M41-RESEARCH-01-staleness-check.md | 6（cmd 1／tpl 0／hook 0／scr 0／inst 5） | `スラッグで参照` | 2（cmd 1／tpl 0／hook 0／scr 0／inst 1）うち playbook 同一行 2 | .claude/commands/design_handover_report.md, docs/instructions/M20-overview.md, docs/instructions/M24-RESEARCH-01-someday-and-carryover-ledger.md, docs/instructions/M25-RESEARCH-01-phase4-scope-ledger.md, docs/instructions/M41-RESEARCH-01-staleness-check.md | .claude/commands/design_handover_report.md, docs/instructions/M24-RESEARCH-01-someday-and-carryover-ledger.md |
| §4.21 | 4.21 設計判断・原則の書き方 | 941 | 50 | (4) (5) (11) | 本文「失敗事例から原則を起こすとき」→(11)／参照元→(4) implement_plan.md, implement_plan_full.md, M19-05-consumption-side.md；(5) M22-RESEARCH-01-collaboration-baseline.md | 6（cmd 2／tpl 0／hook 0／scr 0／inst 4） | `設計判断・原則の書き方` | 0（cmd 0／tpl 0／hook 0／scr 0／inst 0）うち playbook 同一行 0 | .claude/commands/implement_plan.md, .claude/commands/implement_plan_full.md, docs/instructions/M19-05-consumption-side.md, docs/instructions/M22-RESEARCH-01-collaboration-baseline.md | — |
| §4.22 | 4.22 配置指示・パッチの作り方（E-80／E-81／E-88／E-89 由来、v2.10.0 で追加） | 991 | 69 | (3) | 本文「個別設計チャット（Web 版）が親へ渡す差分案」→(3) | 0（cmd 0／tpl 0／hook 0／scr 0／inst 0） | `配置指示・パッチの作り方` | 0（cmd 0／tpl 0／hook 0／scr 0／inst 0）うち playbook 同一行 0 | — | — |
| §4.24 | 4.24 引き継ぎ資料に書いてはいけないこと（v2.13.1 で追加） | 1060 | 16 | (10) | 本文「引き継ぎ資料は「切迫してから書く」と必ず失効する。」→(10) | 0（cmd 0／tpl 0／hook 0／scr 0／inst 0） | `引き継ぎ資料に書いてはいけないこと` | 0（cmd 0／tpl 0／hook 0／scr 0／inst 0）うち playbook 同一行 0 | — | — |
| §4.25 | 4.25 引き継ぎ資料を「新しく作る」前に（開発者要求 2026-08-13、v2.14.0 で追加） | 1076 | 30 | (9) (10) | 本文「その場で作った資料は、役目を終えても誰も消さない。」→(10)／参照元→(9) check-doc-inventory.sh | 2（cmd 0／tpl 0／hook 0／scr 2／inst 0） | `引き継ぎ資料を「新しく作る」` | 0（cmd 0／tpl 0／hook 0／scr 0／inst 0）うち playbook 同一行 0 | scripts/check-doc-inventory.sh | — |
| §4.26 | 4.26 ★★指示書に「前提」を書いたら、その前提を実査項目にする（`M-70` 由来・2026-08-23 追加・v2.17.0） | 1106 | 25 | (1) (4) | 本文「指示書は「いまこうなっている」という前提の上に書かれる。」→(1)／参照元→(4) M24-01-list-navigation-and-default-character.md, M24-09b-test-assets-and-residual-refactor.md | 2（cmd 0／tpl 0／hook 0／scr 0／inst 2） | `その前提を実査項目にする` | 0（cmd 0／tpl 0／hook 0／scr 0／inst 0）うち playbook 同一行 0 | docs/instructions/M24-01-list-navigation-and-default-character.md, docs/instructions/M24-09b-test-assets-and-residual-refactor.md | — |
| §4.26.1 | 4.26.1 ★★指示書に「機序」を書いたら、機序も実査項目にする（`M-71` 由来・2026-08-23 追加・v2.18.0） | 1131 | 21 | (1) (4) | 本文「指示書へ写すときに機序として扱ってはいけない。」→(1)／参照元→(4) M24-01-list-navigation-and-default-character.md, M24-09b-test-assets-and-residual-refactor.md | 2（cmd 0／tpl 0／hook 0／scr 0／inst 2） | `機序も実査項目にする` | 0（cmd 0／tpl 0／hook 0／scr 0／inst 0）うち playbook 同一行 0 | docs/instructions/M24-01-list-navigation-and-default-character.md, docs/instructions/M24-09b-test-assets-and-residual-refactor.md | — |
| §4.26.2 | 4.26.2 ★「参照する子表」を列挙させるときは、CASCADE ではなく「参照列」で書く（`M23-08` 由来・2026-08-23 … | 1152 | 8 | (1) | 本文「同型の指示書を書くときは、最初から「参照列」で書く。」→(1) | 0（cmd 0／tpl 0／hook 0／scr 0／inst 0） | `参照する子表` | 2（cmd 0／tpl 0／hook 0／scr 0／inst 2）うち playbook 同一行 0 | — | docs/instructions/M23-08-delete-server-side-corrections.md |
| §4.27 | 4.27 ★サブの分割・移送をしたら、実装コード内の言及も写し先である（`D-521` 由来・2026-08-23 追加・v2.17.0） | 1160 | 14 | (1) (4) | 本文「分割・移送の後に出す指示書の §3.3 へ、次の実査項目を置くこと。」→(1)／参照元→(4) M23-07-trash-missing-paths.md | 2（cmd 0／tpl 0／hook 0／scr 0／inst 2） | `実装コード内の言及も写し先` | 0（cmd 0／tpl 0／hook 0／scr 0／inst 0）うち playbook 同一行 0 | docs/instructions/M23-07-trash-missing-paths.md | — |
| §4.28 | 4.28 ★★破壊確認の「期待」は、壊す対象と同じ層で書く（`M-73` 由来・2026-08-24 追加・v2.19.0） | 1174 | 20 | (1) (4) | 本文「期待欄に挙げるテストは、壊す対象の変化を実際に観測できる層に限る。」→(1)／参照元→(4) M24-01-list-navigation-and-default-character.md, M24-09b-test-assets-and-residual-refactor.md, M24-09c-e2e-suite-stabilization.md | 3（cmd 0／tpl 0／hook 0／scr 0／inst 3） | `壊す対象と同じ層` | 3（cmd 0／tpl 0／hook 0／scr 0／inst 3）うち playbook 同一行 3 | docs/instructions/M24-01-list-navigation-and-default-character.md, docs/instructions/M24-09b-test-assets-and-residual-refactor.md, docs/instructions/M24-09c-e2e-suite-stabilization.md | docs/instructions/M24-01-list-navigation-and-default-character.md, docs/instructions/M24-09b-test-assets-and-residual-refactor.md, docs/instructions/M24-09c-e2e-suite-stabilization.md |
| §4.29 | 4.29 ★★API 経路の逐語は、設計伝達レポート本文へ埋めさせる（`D-496` / `D-533` 由来・2026-08-24 追加・… | 1194 | 17 | (1) (4) | 本文「設計伝達レポート §1 に次を本文として書かせること。」→(1) (4)／参照元→(4) M24-01-list-navigation-and-default-character.md, M24-09b-test-assets-and-residual-refactor.md | 4（cmd 0／tpl 0／hook 0／scr 0／inst 4） | `API 経路の逐語` | 0（cmd 0／tpl 0／hook 0／scr 0／inst 0）うち playbook 同一行 0 | docs/instructions/M24-01-list-navigation-and-default-character.md, docs/instructions/M24-09b-test-assets-and-residual-refactor.md | — |
| §4.30 | 4.30 ★★目的を書いたら、「その手段でその目的が達成できるか」を書いた本人が確かめる（`D-518` 由来・2026-08-25 追加・… | 1211 | 32 | (1) | 本文「指示書 §1.3（目的）へ「⇒ こうなる」と書いたら」→(1) | 0（cmd 0／tpl 0／hook 0／scr 0／inst 0） | `その手段でその目的が達成できるか` | 0（cmd 0／tpl 0／hook 0／scr 0／inst 0）うち playbook 同一行 0 | — | — |
| §4.64 | 4.64 ★★★規約集の一部を名指しすると、名指ししなかった規約は「読まなくてよい」信号になる（`M30-07` / `D-852` 由来・… | 1243 | 23 | (1) | 本文「のような規約の集積場から「この手番で当たるもの」を名指しする。」→(1) | 0（cmd 0／tpl 0／hook 0／scr 0／inst 0） | `名指ししなかった規約` | 0（cmd 0／tpl 0／hook 0／scr 0／inst 0）うち playbook 同一行 0 | — | — |
| §4.63 | 4.63 ★★★改名を伴うサブの「旧名 0 件」は達成不能である。⇒ 「生きている参照が 0 件」と書く（`M32-01` / `D-847… | 1266 | 19 | (1) | 本文「意図は正しいが、本プロジェクトでは満たせない。」→(1) | 0（cmd 0／tpl 0／hook 0／scr 0／inst 0） | `生きている参照が 0 件` | 0（cmd 0／tpl 0／hook 0／scr 0／inst 0）うち playbook 同一行 0 | — | — |
| §4.62 | 4.62 ★★★設計卓が引き継ぐ作法は、日付つき起動プロンプトではなく本書へ書く（`M-166` / `D-843` 由来・2026-09-… | 1285 | 80 | (2) (10) | 本文「受理は 8 手で 1 組である。」「設計卓は交代のたびに、次の担当へ「作法」を渡したくなる。」→(2) (10) | 0（cmd 0／tpl 0／hook 0／scr 0／inst 0） | `日付つき起動プロンプト` | 0（cmd 0／tpl 0／hook 0／scr 0／inst 0）うち playbook 同一行 0 | — | — |
| §4.61 | 4.61 ★★★「`<pkg>/` の差分 0」型の完了条件は、ディレクトリではなくファイルの役割で書く（`M35-03` / `D-822… | 1365 | 34 | (1) | 本文「しばしば「`<pkg>/` の差分 0」と書く。」→(1) | 0（cmd 0／tpl 0／hook 0／scr 0／inst 0） | `ファイルの役割で書く` | 0（cmd 0／tpl 0／hook 0／scr 0／inst 0）うち playbook 同一行 0 | — | — |
| §4.60 | 4.60 ★★★先行反映した設計書は、製造の作業ツリーに届かない（`M26-05` / `D-830` 由来・2026-09-12 追加・v… | 1399 | 44 | (1) (3) (4) | 本文「「先行反映」＝実装の前に設計書を直すこと。」→(3) (1)／参照元→(4) M26-05-wizard-lan-consent-parity.md, M30-06-family-label-representative-name.md, M30-07-perfect-variant-code-suffix.md | 7（cmd 0／tpl 0／hook 0／scr 0／inst 7） | `製造の作業ツリーに届かない` | 0（cmd 0／tpl 0／hook 0／scr 0／inst 0）うち playbook 同一行 0 | docs/instructions/M26-05-wizard-lan-consent-parity.md, docs/instructions/M30-06-family-label-representative-name.md, docs/instructions/M30-07-perfect-variant-code-suffix.md | — |
| §4.59 | 4.59 ★★母数を指示書へ書くなら、出典と実測日を併記し、実査で数え直させる（`M-105` / `D-620` 由来・2026-08-3… | 1443 | 27 | (1) | 本文「指示書は「◯◯箇所」「◯◯ファイル」「◯◯行」といった母数をよく書く。」→(1) | 0（cmd 0／tpl 0／hook 0／scr 0／inst 0） | `出典と実測日` | 0（cmd 0／tpl 0／hook 0／scr 0／inst 0）うち playbook 同一行 0 | — | — |
| §4.58 | 4.58 ★★「既存の◯◯に任せる」と書いたら、その◯◯の実在を実査項目にする（`M-104` / `D-620` 由来・2026-08-3… | 1470 | 19 | (1) | 本文「それでも指示書は日常的に既存の機構へ仕事を投げる」→(1)／参照元→(1) phase4-overview.md | 1（cmd 0／tpl 0／hook 0／scr 0／inst 1） | `その◯◯の実在` | 0（cmd 0／tpl 0／hook 0／scr 0／inst 0）うち playbook 同一行 0 | docs/instructions/phase4-overview.md | — |
| §4.57 | 4.57 ★★正本を要約して指示書へ写すとき、意味が反転していないかを逐語と並べて確かめる（`M-103` / `D-618` 由来・202… | 1489 | 25 | (1) | 本文「指示書は followup や ledger を要約して引く。」→(1) | 0（cmd 0／tpl 0／hook 0／scr 0／inst 0） | `意味が反転していないか` | 0（cmd 0／tpl 0／hook 0／scr 0／inst 0）うち playbook 同一行 0 | — | — |
| §4.56 | 4.56 ★★契約は作られた目的とともに読む——並列のための条項は、並列が終われば性格が変わる（`D-614` 由来・2026-08-30 … | 1514 | 21 | (1) (4) | 本文「契約書に「触らない」と書いてあっても、それが「いつまで」「なぜ」なのかは別に書かれていることが多い。」→(1)／参照元→(4) M24-08-querykey-and-carryover.md | 1（cmd 0／tpl 0／hook 0／scr 0／inst 1） | `並列のための条項` | 0（cmd 0／tpl 0／hook 0／scr 0／inst 0）うち playbook 同一行 0 | docs/instructions/M24-08-querykey-and-carryover.md | — |
| §4.55 | 4.55 ★★参照先を書いたら、そこに記述が在ることを確かめる（`M-102` / `D-617` 由来・2026-08-30 追加・v2.… | 1535 | 19 | (3) | 本文「「詳細は `DES-005` §5.15」と書くと、読み手は「そこに書いてある」と受け取る。」→(3) | 0（cmd 0／tpl 0／hook 0／scr 0／inst 0） | `そこに記述が在ることを確かめる` | 0（cmd 0／tpl 0／hook 0／scr 0／inst 0）うち playbook 同一行 0 | — | — |
| §4.54 | 4.54 ★★as-built を書くときは「そう決めた」のか「そうなっている」のかを書き分ける（`M-102` / `D-617` 由来・… | 1554 | 23 | (3) | 本文「しかし設計書に書くと、読み手は設計判断として読む。」→(3) | 0（cmd 0／tpl 0／hook 0／scr 0／inst 0） | `「そう決めた」のか` | 0（cmd 0／tpl 0／hook 0／scr 0／inst 0）うち playbook 同一行 0 | — | — |
| §4.53 | 4.53 ★★「速度でしか差が出ない変更」を入れたら、その裏返しにも検出器が要るかを 1 度問う（`M24-09d` 由来・2026-08-… | 1577 | 20 | (3) | 本文「設計卓（`CHANGE-145` §5 のリスク 2）は「除外すべきパッケージを見落とす」だけを挙げた。」→(3) | 0（cmd 0／tpl 0／hook 0／scr 0／inst 0） | `速度でしか差が出ない` | 0（cmd 0／tpl 0／hook 0／scr 0／inst 0）うち playbook 同一行 0 | — | — |
| §4.52 | 4.52 ★★開発者判断を得たら、完了報告へ逐語で残させる（`M24-06` 由来・2026-08-30 追加・v2.38.0） | 1597 | 16 | (1) (4) | 本文「Plan Mode 内で得た開発者判断は、完了報告に痕跡が無ければ検証できない。」→(1) (4)／参照元→(4) M24-07-terminology-and-i18n.md | 1（cmd 0／tpl 0／hook 0／scr 0／inst 1） | `完了報告へ逐語で残させる` | 0（cmd 0／tpl 0／hook 0／scr 0／inst 0）うち playbook 同一行 0 | docs/instructions/M24-07-terminology-and-i18n.md | — |
| §4.51 | 4.51 ★★契約を持つ節の台帳を持ち、起票の前に当該サブの動詞で `grep` する（`M-99` / `D-606` 由来・2026-0… | 1613 | 36 | (1) (3) (4) | 本文「設計書には「契約」と自称する節がいくつかある。」→(3)／参照元→(1) M24-overview.md；(4) M24-07-terminology-and-i18n.md, M24-08-querykey-and-carryover.md | 3（cmd 0／tpl 0／hook 0／scr 0／inst 3） | `契約を持つ節の台帳` | 0（cmd 0／tpl 0／hook 0／scr 0／inst 0）うち playbook 同一行 0 | docs/instructions/M24-07-terminology-and-i18n.md, docs/instructions/M24-08-querykey-and-carryover.md, docs/instructions/M24-overview.md | — |
| §4.50 | 4.50 ★★`change-report` の締めに「ボード §2.3 の設計書現行版を直す」を入れる（`D-604` 由来・2026-0… | 1649 | 20 | (3) | 本文「反映の手番には後ろに続くものが 4 つある」→(3) | 0（cmd 0／tpl 0／hook 0／scr 0／inst 0） | `設計書現行版を直す` | 0（cmd 0／tpl 0／hook 0／scr 0／inst 0）うち playbook 同一行 0 | — | — |
| §4.49 | 4.49 ★★射程を削るときは、その項目に紐づく観測も一緒に消える（`D-604` 由来・2026-08-30 追加・v2.35.0） | 1669 | 22 | (1) | 本文「射程から項目を落とすと、その項目を守っていたテスト・破壊確認・チェックリストの重大判定も同時に消える。」→(1) | 0（cmd 0／tpl 0／hook 0／scr 0／inst 0） | `紐づく観測も一緒に消える` | 0（cmd 0／tpl 0／hook 0／scr 0／inst 0）うち playbook 同一行 0 | — | — |
| §4.48 | 4.48 ★★指示書の任意の 2 節が両立しないことがある。発行前に突き合わせる（`M-96` / `D-604` 由来・2026-08-3… | 1691 | 30 | (1) | 本文「「この面は触らない」と「この面の振る舞いを固定するテストを書け」は、しばしば両立しない。」→(1)／参照元→(1) M28-overview.md | 1（cmd 0／tpl 0／hook 0／scr 0／inst 1） | `任意の 2 節が両立しない` | 1（cmd 0／tpl 0／hook 0／scr 0／inst 1）うち playbook 同一行 1 | docs/instructions/M28-overview.md | docs/instructions/M28-overview.md |
| §4.47 | 4.47 ★★「規則化しない代わりに材料を置く」と決めたら、その材料が既にどこかで残っていないかを先に確かめる（`D-602` 由来・202… | 1721 | 21 | (2) | 本文「設計卓は規則化しない点に同意した上で」→(2) | 0（cmd 0／tpl 0／hook 0／scr 0／inst 0） | `規則化しない代わりに材料を置く` | 0（cmd 0／tpl 0／hook 0／scr 0／inst 0）うち playbook 同一行 0 | — | — |
| §4.46 | 4.46 ★★基準値は「比較のため」に採る。比較しないなら採らない（`D-594` 由来・2026-08-30 追加・v2.33.0） | 1742 | 34 | (1) | 本文「指示書 §7.2 へ書いてきた「基準値は変更を入れる前に、切らずに採ること」は、無条件の要求ではない。」→(1) | 0（cmd 0／tpl 0／hook 0／scr 0／inst 0） | `比較しないなら採らない` | 0（cmd 0／tpl 0／hook 0／scr 0／inst 0）うち playbook 同一行 0 | — | — |
| §4.45 | 4.45 ★★失効記述の走査は「設計書」「コメント」「利用者に見える文字列」の 3 面を別々に行う（`M24-13` 由来・2026-08-… | 1776 | 18 | (3) (4) | 本文「失効記述の走査は『設計書』『コメント』『利用者に見える文字列』の 3 面を別々に行うこと。」→(3) (4)／参照元→(4) M24-07-terminology-and-i18n.md, M24-08-querykey-and-carryover.md | 2（cmd 0／tpl 0／hook 0／scr 0／inst 2） | `3 面を別々に` | 0（cmd 0／tpl 0／hook 0／scr 0／inst 0）うち playbook 同一行 0 | docs/instructions/M24-07-terminology-and-i18n.md, docs/instructions/M24-08-querykey-and-carryover.md | — |
| §4.44 | 4.44 ★★「影響設計書」の欄は起票時の見込みであって全数ではない（`M-94` / `D-593` 由来・2026-08-29 追加・v… | 1794 | 19 | (3) | 本文「『影響設計書』の欄は起票時の見込みであって全数ではない。」→(3) | 0（cmd 0／tpl 0／hook 0／scr 0／inst 0） | `起票時の見込み` | 0（cmd 0／tpl 0／hook 0／scr 0／inst 0）うち playbook 同一行 0 | — | — |
| §4.43 | 4.43 ★★as-built を書く節は、指示書からの転記ではなく実装かテストを見て書く（`M24-12` 由来・2026-08-29 追… | 1813 | 16 | (3) (4) | 本文「反映の元は設計伝達レポートであり、そこに転記が混ざると設計書へそのまま流れ込む。」→(3) (4)／参照元→(4) M24-05-setup-navigation-and-link-ui.md, M24-06-import-export-ux.md, M24-07-terminology-and-i18n.md, M24-08-querykey-and-carryover.md, M24-09d-test-execution-speedup.md | 5（cmd 0／tpl 0／hook 0／scr 0／inst 5） | `実装かテストを見て書く` | 2（cmd 0／tpl 0／hook 0／scr 0／inst 2）うち playbook 同一行 2 | docs/instructions/M24-05-setup-navigation-and-link-ui.md, docs/instructions/M24-06-import-export-ux.md, docs/instructions/M24-07-terminology-and-i18n.md, docs/instructions/M24-08-querykey-and-carryover.md, docs/instructions/M24-09d-test-execution-speedup.md | docs/instructions/M24-05-setup-navigation-and-link-ui.md, docs/instructions/M24-06-import-export-ux.md |
| §4.42 | 4.42 ★★指示書の要求を実装しないと決めたら、それは「判断」ではなく「逸脱」である（`M24-12` 由来・2026-08-29 追加・… | 1829 | 16 | (4) | 本文「それは『判断』ではなく『逸脱』として報告すること。」→(4)／参照元→(4) M24-05-setup-navigation-and-link-ui.md, M24-06-import-export-ux.md | 2（cmd 0／tpl 0／hook 0／scr 0／inst 2） | `「判断」ではなく「逸脱」` | 2（cmd 0／tpl 0／hook 0／scr 0／inst 2）うち playbook 同一行 2 | docs/instructions/M24-05-setup-navigation-and-link-ui.md, docs/instructions/M24-06-import-export-ux.md | docs/instructions/M24-05-setup-navigation-and-link-ui.md, docs/instructions/M24-06-import-export-ux.md |
| §4.41 | 4.41 ★★境界の内側を数えるときは、境界の外側で境界に依存して動くものも同時に数える（`M24-11` 由来・2026-08-28 追加… | 1845 | 20 | (1) (3) | 本文「まで絞ってからリスクとして書くこと。」「実例（`CHANGE-136`）」→(1) (3) | 0（cmd 0／tpl 0／hook 0／scr 0／inst 0） | `境界の外側で` | 0（cmd 0／tpl 0／hook 0／scr 0／inst 0）うち playbook 同一行 0 | — | — |
| §4.40 | 4.40 ★★「N 個ある」と書かれた列挙は、その N を数え直す実査項目を立てる（`M-89` / `D-579` 由来・2026-08-… | 1865 | 20 | (1) (3) (4) (5) | 本文「N を数え直す実査項目を立てる。」「設計卓は通知書へ「適用面＝3 経路」と断定形で書いた。」→(1) (3)／参照元→(4) M24-05-setup-navigation-and-link-ui.md, M24-06-import-export-ux.md, M24-07-terminology-and-i18n.md, M24-08-querykey-and-carryover.md, M24-09d-test-execution-speedup.md, M24-12-editor-rebuild.md, M24-13-draft-requires-recipe-step.md, M26-01-license-inventory-and-three-layer.md；(5) M14-RESEARCH-03-seed-wave-work-inventory.md | 18（cmd 0／tpl 0／hook 0／scr 0／inst 18） | `その N を数え直す` | 15（cmd 0／tpl 0／hook 0／scr 0／inst 15）うち playbook 同一行 13 | docs/instructions/M14-RESEARCH-03-seed-wave-work-inventory.md, docs/instructions/M24-05-setup-navigation-and-link-ui.md, docs/instructions/M24-06-import-export-ux.md, docs/instructions/M24-07-terminology-and-i18n.md, docs/instructions/M24-08-querykey-and-carryover.md, docs/instructions/M24-09d-test-execution-speedup.md, docs/instructions/M24-12-editor-rebuild.md, docs/instructions/M24-13-draft-requires-recipe-step.md, docs/instructions/M26-01-license-inventory-and-three-layer.md | docs/instructions/M14-RESEARCH-03-seed-wave-work-inventory.md, docs/instructions/M24-05-setup-navigation-and-link-ui.md, docs/instructions/M24-06-import-export-ux.md, docs/instructions/M24-07-terminology-and-i18n.md, docs/instructions/M24-08-querykey-and-carryover.md, docs/instructions/M24-09d-test-execution-speedup.md ほか 2 本 |
| §4.39 | 4.39 ★★面の数え上げは「置いた面」ではなく「共通部品を使っている面」で行う（`M-86` / `D-572` 由来・2026-08-2… | 1885 | 18 | (1) (4) | 本文「指示書で「N 面へ通す」と書くとき、その N は共通部品の利用者を数えて出すこと。」→(1)／参照元→(4) M24-07-terminology-and-i18n.md | 2（cmd 0／tpl 0／hook 0／scr 0／inst 2） | `共通部品を使っている面` | 2（cmd 0／tpl 0／hook 0／scr 0／inst 2）うち playbook 同一行 2 | docs/instructions/M24-07-terminology-and-i18n.md | docs/instructions/M24-07-terminology-and-i18n.md |
| §4.38 | 4.38 ★★実機確認を依頼するときは、手順の 1 行目に「HEAD の確認」を置く（`M24-09c` 由来・2026-08-27 追加・… | 1903 | 18 | (1) (4) | 本文「開発者へ実機確認を依頼する指示書・プロンプトには、次を必ず 1 行目に入れること。」→(1)／参照元→(4) M24-11-val-c02-check-then-act-race.md | 1（cmd 0／tpl 0／hook 0／scr 0／inst 1） | `実機確認を依頼するとき` | 0（cmd 0／tpl 0／hook 0／scr 0／inst 0）うち playbook 同一行 0 | docs/instructions/M24-11-val-c02-check-then-act-race.md | — |
| §4.37 | 4.37 ★★計測器そのものを、使う前に対照実験で確かめる（`M24-09c` 由来・2026-08-27 追加・v2.27.0） | 1921 | 37 | (4) (9) | 本文「「無いこと」を報告する検査を書いたら、対象を実際に置いて「有ることを検知できる」ことを先に示すこと。」→(9)／参照元→(4) M24-04-editor-input-safety.md, M24-05-setup-navigation-and-link-ui.md, M24-06-import-export-ux.md, M24-07-terminology-and-i18n.md, M24-08-querykey-and-carryover.md, M24-09d-test-execution-speedup.md, M24-12-editor-rebuild.md, M24-13-draft-requires-recipe-step.md | 12（cmd 0／tpl 0／hook 0／scr 0／inst 12） | `対照実験` | 9（cmd 1／tpl 1／hook 0／scr 0／inst 7）うち playbook 同一行 0 | docs/instructions/M24-04-editor-input-safety.md, docs/instructions/M24-05-setup-navigation-and-link-ui.md, docs/instructions/M24-06-import-export-ux.md, docs/instructions/M24-07-terminology-and-i18n.md, docs/instructions/M24-08-querykey-and-carryover.md, docs/instructions/M24-09d-test-execution-speedup.md, docs/instructions/M24-12-editor-rebuild.md, docs/instructions/M24-13-draft-requires-recipe-step.md | .claude/commands/add_e2e_spec.md, docs/instructions/M21-06-command-motion-input.md, docs/instructions/M21-07-modal-input-suppression.md, docs/instructions/M22-02-login-ui-and-user-select.md, docs/instructions/M22-03-optimistic-locking.md, docs/instructions/M22-04-conflict-ux.md ほか 3 本 |
| §4.36 | 4.36 ★★「同じものを読んでいる」を「同じものに依存している」と読み替えない（`M-83` / `D-569` 由来・2026-08-2… | 1958 | 35 | (1) | 本文「「片方だけ切り替えるとずれる」と推論しないこと。」→(1) | 0（cmd 0／tpl 0／hook 0／scr 0／inst 0） | `同じものに依存している` | 0（cmd 0／tpl 0／hook 0／scr 0／inst 0）うち playbook 同一行 0 | — | — |
| §4.35 | 4.35 ★★「無いこと」を示す検索は、探す語を誤ると簡単に 0 件になる（`D-564` 由来・2026-08-26 追加・v2.25.0… | 1993 | 26 | (4) (5) | 本文「製造は `COMBOMGR_CONFIG_PATH` の新設に CHANGE が不要だと判定した。」→(4)／参照元→(4) M26-01-license-inventory-and-three-layer.md；(5) M14-RESEARCH-03-seed-wave-work-inventory.md | 2（cmd 0／tpl 0／hook 0／scr 0／inst 2） | `探す語を誤ると` | 1（cmd 0／tpl 0／hook 0／scr 0／inst 1）うち playbook 同一行 1 | docs/instructions/M14-RESEARCH-03-seed-wave-work-inventory.md, docs/instructions/M26-01-license-inventory-and-three-layer.md | docs/instructions/M14-RESEARCH-03-seed-wave-work-inventory.md |
| §4.34 | 4.34 ★★要約列から確認事項を立てない。原文へ当たる（`M-82` / `D-565` 由来・2026-08-26 追加・v2.25.0… | 2019 | 26 | (1) | 本文「要約は、表のセル幅に合わせて切られていることがある。」→(1) | 0（cmd 0／tpl 0／hook 0／scr 0／inst 0） | `要約列から確認事項を立てない` | 1（cmd 0／tpl 0／hook 0／scr 0／inst 1）うち playbook 同一行 0 | — | docs/instructions/M24-03-compare-detail-recipe-readability.md |
| §4.33 | 4.33 ★★並べ替え・絞り込みのキーは、画面に出している値と一致させる（`M-80` / `D-562` 由来・2026-08-26 追加… | 2045 | 33 | (1) | 本文「「どう並べるか」を書く前に、「何が画面に出ているか」を確かめること。」→(1) | 0（cmd 0／tpl 0／hook 0／scr 0／inst 0） | `並べ替え・絞り込みのキー` | 0（cmd 0／tpl 0／hook 0／scr 0／inst 0）うち playbook 同一行 0 | — | — |
| §4.32 | 4.32 ★★実査項目は「何を数えるか」まで書く——量の取り違えは、実査を課しても防げない（`M-78` / `M-79` 由来・2026-… | 2078 | 40 | (1) (4) | 本文「指示書 §3.3-12 は「起き攻めのラベルを組み立てている関数の全数と、その呼び元」を問うた。」→(1)／参照元→(4) M24-03-compare-detail-recipe-readability.md, M24-04-editor-input-safety.md, M24-05-setup-navigation-and-link-ui.md, M24-06-import-export-ux.md, M24-07-terminology-and-i18n.md, M24-08-querykey-and-carryover.md, M24-09c-e2e-suite-stabilization.md, M24-09d-test-execution-speedup.md, M24-11-val-c02-check-then-act-race.md, M24-12-editor-rebuild.md, M24-13-draft-requires-recipe-step.md | 13（cmd 0／tpl 0／hook 0／scr 0／inst 13） | `何を数えるか` | 0（cmd 0／tpl 0／hook 0／scr 0／inst 0）うち playbook 同一行 0 | docs/instructions/M24-03-compare-detail-recipe-readability.md, docs/instructions/M24-04-editor-input-safety.md, docs/instructions/M24-05-setup-navigation-and-link-ui.md, docs/instructions/M24-06-import-export-ux.md, docs/instructions/M24-07-terminology-and-i18n.md, docs/instructions/M24-08-querykey-and-carryover.md, docs/instructions/M24-09c-e2e-suite-stabilization.md, docs/instructions/M24-09d-test-execution-speedup.md, docs/instructions/M24-11-val-c02-check-then-act-race.md, docs/instructions/M24-12-editor-rebuild.md, docs/instructions/M24-13-draft-requires-recipe-step.md | — |
| §4.31 | 4.31 ★★「実装に無い」を設計書へ反映する前に、無い理由を判定する（`D-545` / `D-549` 由来・2026-08-25 追加… | 2118 | 41 | (3) | 本文「設計書を直す前に「無い理由」を次の 2 つに判定すること。」→(3) | 0（cmd 0／tpl 0／hook 0／scr 0／inst 0） | `無い理由を判定する` | 0（cmd 0／tpl 0／hook 0／scr 0／inst 0）うち playbook 同一行 0 | — | — |
| §4.23 | 4.23 規律の自己適用（E-83／E-92 由来、v2.10.0 で追加） | 2159 | 23 | (2) (13) | 本文「自分が作った規律を、自分の運用・自分がいま書いている文書に当て損ねる。」「ボードそのものを毎ターン全文で再発行し続けた」→(2) (13) | 0（cmd 0／tpl 0／hook 0／scr 0／inst 0） | `規律の自己適用` | 0（cmd 0／tpl 0／hook 0／scr 0／inst 0）うち playbook 同一行 0 | — | — |
| §4.74 | 4.74 ★★★指示書ヘッダの「上位＝overview vX.Y.Z」は、渡す側が片方だけ拾った瞬間にずれる（`M39-01` / `D-9… | 2182 | 16 | (1) (4) | 本文「枝をまたぐ運搬は人の手番であり、そこで片方だけ拾われる。」→(1) (4)／参照元→(4) M39-02-rush-variant-invariant-fix.md, M40-01-attribution-and-declarations.md, M40-02-independent-reimplementation.md | 5（cmd 0／tpl 0／hook 0／scr 0／inst 5） | `渡す側が片方だけ拾った` | 0（cmd 0／tpl 0／hook 0／scr 0／inst 0）うち playbook 同一行 0 | docs/instructions/M39-02-rush-variant-invariant-fix.md, docs/instructions/M40-01-attribution-and-declarations.md, docs/instructions/M40-02-independent-reimplementation.md | — |
| §4.73 | 4.73 ★★★UI の状態数が永続化先の状態数を超える設計は、余った状態の見分け方が設計の本体である（`M38-01` / `D-896`… | 2198 | 18 | (1) (4) | 本文「指示書 §2.4.2 は「不問を明示的に選べるようにする。」→(1)／参照元→(4) M38-01-combo-editor-required-and-domain.md | 1（cmd 0／tpl 0／hook 0／scr 0／inst 1） | `余った状態の見分け方` | 0（cmd 0／tpl 0／hook 0／scr 0／inst 0）うち playbook 同一行 0 | docs/instructions/M38-01-combo-editor-required-and-domain.md | — |
| §4.72 | 4.72 ★★★同じ禁止を複数箇所へ重ねて書かない。覆ったとき全部が同時に腐る（`M38-01` / `D-896` 由来・2026-09-… | 2216 | 20 | (1) (4) | 本文「を 5 箇所へ書いた」→(1)／参照元→(4) M38-01-combo-editor-required-and-domain.md | 1（cmd 0／tpl 0／hook 0／scr 0／inst 1） | `同じ禁止を複数箇所へ重ねて書かない` | 1（cmd 0／tpl 0／hook 0／scr 0／inst 1）うち playbook 同一行 1 | docs/instructions/M38-01-combo-editor-required-and-domain.md | docs/instructions/M38-01-combo-editor-required-and-domain.md |
| §4.71 | 4.71 ★★★「◯◯から引け」と書く前に、◯◯に実体が在るかを実査する（`M38-02` / `D-895` 由来・2026-09-18 … | 2236 | 28 | (1) | 本文「指示書 §2.3-2 は「表示語は `web/src/locales/ja.json` から引く」と命じ」→(1) | 0（cmd 0／tpl 0／hook 0／scr 0／inst 0） | `に実体が在るかを実査する` | 0（cmd 0／tpl 0／hook 0／scr 0／inst 0）うち playbook 同一行 0 | — | — |
| §4.70 | 4.70 ★★★理由は仕様より腐りやすい。設計書へ理由を刻むのは受理の手番で、そのとき「いまもこの理由か」を確かめる（`M38-02` / … | 2264 | 25 | (2) (3) | 本文「設計書へ理由を刻むのは受理の手番で、そのとき「いまもこの理由か」を確かめる」→(2) (3) | 0（cmd 0／tpl 0／hook 0／scr 0／inst 0） | `理由は仕様より腐りやすい` | 0（cmd 0／tpl 0／hook 0／scr 0／inst 0）うち playbook 同一行 0 | — | — |
| §4.69 | 4.69 ★★★「他サブの手番だから触るな」を書くなら、失効条件を同じ行に書く（`M38-02` / `D-895` 由来・2026-09-… | 2289 | 20 | (1) | 本文「禁止そのものは静的なテキストだが」→(1) | 0（cmd 0／tpl 0／hook 0／scr 0／inst 0） | `失効条件を同じ行に書く` | 0（cmd 0／tpl 0／hook 0／scr 0／inst 0）うち playbook 同一行 0 | — | — |
| §4.68 | 4.68 ★★★指示書が他のファイルの「実在」を前提にするなら、そのファイルを開く（`M32-03` / `D-889` 由来・2026-0… | 2309 | 22 | (1) | 本文「設計卓は「読んだ」つもりでいた。」→(1) | 0（cmd 0／tpl 0／hook 0／scr 0／inst 0） | `「実在」を前提にするなら` | 0（cmd 0／tpl 0／hook 0／scr 0／inst 0）うち playbook 同一行 0 | — | — |
| §4.67 | 4.67 ★★★分量の上限は 1 系統だけ課す。個数と高さを同時に課さない（`M32-03` / `D-889` 由来・2026-09-17… | 2331 | 20 | (1) | 本文「指示書 §2.5.3 は 3 つの上限を課した」→(1) | 0（cmd 0／tpl 0／hook 0／scr 0／inst 0） | `分量の上限は 1 系統` | 0（cmd 0／tpl 0／hook 0／scr 0／inst 0）うち playbook 同一行 0 | — | — |
| §4.66 | 4.66 ★★★「追随サブ」の母集団は、前サブの着地ではなく執筆を起点に引く（`M32-03` / `D-889` 由来・2026-09-1… | 2351 | 23 | (1) | 本文「「前サブの完了」と「前サブの本文執筆」は別の時点である。」→(1) | 0（cmd 0／tpl 0／hook 0／scr 0／inst 0） | `追随サブ` | 0（cmd 0／tpl 0／hook 0／scr 0／inst 0）うち playbook 同一行 0 | — | — |
| §4.65 | 4.65 ★★★現在地欄に「投入できる」と書くときは、根拠の原文をその場で開く（`M33-02` / `D-868` 由来・2026-09-… | 2374 | 23 | (2) | 本文「要約の更新に要約を使ってはならない。」→(2) | 0（cmd 0／tpl 0／hook 0／scr 0／inst 0） | `根拠の原文をその場で開く` | 0（cmd 0／tpl 0／hook 0／scr 0／inst 0）うち playbook 同一行 0 | — | — |
| §5 | 5. 設計書節への行レベル参照(retro R-01 対策) | 2397 | 54 | (1) (3) (4) | 本文「各 DTO・構造体・マイグレーション SQL に対応する設計書節を併記する。」→(1) (3)／参照元→(1) phase3-overview.md, M{N}-RESEARCH-{NN}-{slug}.template.md, M{N}-{NN}-data-review-checklist.template.md, M{N}-{NN}-data.template.md, M{N}-{NN}-review-checklist.template.md, M{N}-{NN}-{slug}.template.md, README.md, phase{N}-overview.template.md；(3) CHANGE-{num}-notification.template.md, change-report-{num}.template.md；(4) M19-02-suggestion-refinement.md, M19-03-setplay-condition-record.md | 15（cmd 0／tpl 9／hook 0／scr 0／inst 6） | `行レベル参照` | 7（cmd 0／tpl 7／hook 0／scr 0／inst 0）うち playbook 同一行 5 | docs/instructions/M19-02-suggestion-refinement.md, docs/instructions/M19-03-setplay-condition-record.md, docs/instructions/phase3-overview.md, docs/instructions/templates/CHANGE-{num}-notification.template.md, docs/instructions/templates/M{N}-RESEARCH-{NN}-{slug}.template.md, docs/instructions/templates/M{N}-{NN}-data-review-checklist.template.md, docs/instructions/templates/M{N}-{NN}-data.template.md, docs/instructions/templates/M{N}-{NN}-review-checklist.template.md, docs/instructions/templates/M{N}-{NN}-{slug}.template.md, docs/instructions/templates/README.md, docs/instructions/templates/change-report-{num}.template.md, docs/instructions/templates/phase{N}-overview.template.md | docs/instructions/templates/CHANGE-{num}-notification.template.md, docs/instructions/templates/M{N}-RESEARCH-{NN}-{slug}.template.md, docs/instructions/templates/M{N}-overview.template.md, docs/instructions/templates/M{N}-{NN}-{slug}.template.md, docs/instructions/templates/change-report-{num}.template.md, docs/instructions/templates/phase{N}-overview.template.md |
| §6 | 6. 着手前の確認(§3.4)の運用 | 2451 | 40 | (1) (4) | 本文「製造担当が実装に着手する前に、現状の前提が満たされているか・既存実装の状態がどうなっているかを確認する仕組み。」→(1) (4) | 0（cmd 0／tpl 0／hook 0／scr 0／inst 0） | `着手前の確認(§3.4)の運用` | 0（cmd 0／tpl 0／hook 0／scr 0／inst 0）うち playbook 同一行 0 | — | — |
| §7 | 7. モデル配分判断軸 | 2491 | 60 | (1) (4) (5) | 本文「行数ではなく 関心の絡み合い で判断する。」→(1)／参照元→(1) M{N}-{NN}-data.template.md, M{N}-{NN}-{slug}.template.md；(4) M21-07-modal-input-suppression.md, M22-01-auth-skeleton.md, M22-02-login-ui-and-user-select.md, M22-03-optimistic-locking.md, M22-04-conflict-ux.md, M22-05-cors-csrf-boundary.md, M22-06-connection-qr-code.md, M22-07-alias-dictionary-enrichment.md, M22-07b-sa-number-rule-based-lookup.md, M22-08-auth-finishing.md, M23-01-trash-as-built-and-superseded-rows.md, M23-02-setup-restore-and-permanent-delete.md, M23-03-reference-side-exclusion-and-delete-contract.md, M23-04-restore-validation.md, M23-05-deleted-row-duplicate-collision.md, M23-06-trash-columns-and-presentation.md, M23-07-trash-missing-paths.md, M23-08-delete-server-side-corrections.md, M23-09-pre-save-duplicate-dialog.md, M23-10-foreign-key-enforcement-root-fix.md, M24-09a-ci-distribution-and-dependency-audit.md；(5) M22-RESEARCH-01-collaboration-baseline.md | 24（cmd 0／tpl 2／hook 0／scr 0／inst 22） | `モデル配分` | 9（cmd 0／tpl 2／hook 0／scr 0／inst 7）うち playbook 同一行 0 | docs/instructions/M21-07-modal-input-suppression.md, docs/instructions/M22-01-auth-skeleton.md, docs/instructions/M22-02-login-ui-and-user-select.md, docs/instructions/M22-03-optimistic-locking.md, docs/instructions/M22-04-conflict-ux.md, docs/instructions/M22-05-cors-csrf-boundary.md, docs/instructions/M22-06-connection-qr-code.md, docs/instructions/M22-07-alias-dictionary-enrichment.md, docs/instructions/M22-07b-sa-number-rule-based-lookup.md, docs/instructions/M22-08-auth-finishing.md, docs/instructions/M22-RESEARCH-01-collaboration-baseline.md, docs/instructions/M23-01-trash-as-built-and-superseded-rows.md, docs/instructions/M23-02-setup-restore-and-permanent-delete.md, docs/instructions/M23-03-reference-side-exclusion-and-delete-contract.md, docs/instructions/M23-04-restore-validation.md, docs/instructions/M23-05-deleted-row-duplicate-collision.md, docs/instructions/M23-06-trash-columns-and-presentation.md, docs/instructions/M23-07-trash-missing-paths.md, docs/instructions/M23-08-delete-server-side-corrections.md, docs/instructions/M23-09-pre-save-duplicate-dialog.md, docs/instructions/M23-10-foreign-key-enforcement-root-fix.md, docs/instructions/M24-09a-ci-distribution-and-dependency-audit.md, docs/instructions/templates/M{N}-{NN}-data.template.md, docs/instructions/templates/M{N}-{NN}-{slug}.template.md | docs/instructions/M19-01-setplay-suggestion-engine-and-ui.md, docs/instructions/M19-02-suggestion-refinement.md, docs/instructions/M23-overview.md, docs/instructions/M24-overview.md, docs/instructions/phase3-overview.md, docs/instructions/phase5-overview.md ほか 1 本 |
| §8 | 8. Plan Mode 必須化基準 | 2551 | 83 | (1) (4) | 本文「製造担当が着手時に自分で判定する。」→(1) (4)／参照元→(1) M{N}-{NN}-{slug}.template.md | 1（cmd 0／tpl 1／hook 0／scr 0／inst 0） | `Plan Mode 必須化` | 0（cmd 0／tpl 0／hook 0／scr 0／inst 0）うち playbook 同一行 0 | docs/instructions/templates/M{N}-{NN}-{slug}.template.md | — |
| §9 | 9. レビューチェックリスト構造 | 2634 | 71 | (1) | 本文「レビューチェックリスト(M{N}-{NN}-review-checklist.md)は以下の節構成」→(1) | 0（cmd 0／tpl 0／hook 0／scr 0／inst 0） | `レビューチェックリスト構造` | 0（cmd 0／tpl 0／hook 0／scr 0／inst 0）うち playbook 同一行 0 | — | — |
| §10 | 10. Q&A 運用フロー(retro §6.8) | 2705 | 41 | (11) (12) | 本文「製造担当または レビュー担当 Claude Code が Plan Mode で質問してきた場合、以下のフローで対応する」→(12)／参照元→(11) retrospective-digest-update.md | 1（cmd 1／tpl 0／hook 0／scr 0／inst 0） | `Q&A 運用` | 0（cmd 0／tpl 0／hook 0／scr 0／inst 0）うち playbook 同一行 0 | .claude/commands/retrospective-digest-update.md | — |
| §11 | 11. 進捗ログ統合方針(progress-log.md) | 2746 | 64 | (1) (4) | 本文「既知の制限事項は `progress-log.md` に統合記載」→(4)／参照元→(1) M{N}-{NN}-{slug}.template.md；(4) M20-01-initial-presets-three.md, M20-02-alias-generation-rules.md, M20-05-recipe-cache-wiring.md, M21-04-controller-complete-input.md, M21-07-modal-input-suppression.md, M22-01-auth-skeleton.md, M22-02-login-ui-and-user-select.md, M22-03-optimistic-locking.md, M22-04-conflict-ux.md, M22-05-cors-csrf-boundary.md, M22-06-connection-qr-code.md, M22-07-alias-dictionary-enrichment.md, M22-08-auth-finishing.md, M23-01-trash-as-built-and-superseded-rows.md, M23-02-setup-restore-and-permanent-delete.md, M23-03-reference-side-exclusion-and-delete-contract.md, M24-02-filter-tag-character-selection.md, M24-03-compare-detail-recipe-readability.md, M24-04-editor-input-safety.md, M24-09a-ci-distribution-and-dependency-audit.md, M24-09c-e2e-suite-stabilization.md, M24-11-val-c02-check-then-act-race.md, M42-01-safety-net-decision-material.md, M44-01-screen-quality-mock.md | 25（cmd 0／tpl 1／hook 0／scr 0／inst 24） | `進捗ログ統合` | 0（cmd 0／tpl 0／hook 0／scr 0／inst 0）うち playbook 同一行 0 | docs/instructions/M20-01-initial-presets-three.md, docs/instructions/M20-02-alias-generation-rules.md, docs/instructions/M20-05-recipe-cache-wiring.md, docs/instructions/M21-04-controller-complete-input.md, docs/instructions/M21-07-modal-input-suppression.md, docs/instructions/M22-01-auth-skeleton.md, docs/instructions/M22-02-login-ui-and-user-select.md, docs/instructions/M22-03-optimistic-locking.md, docs/instructions/M22-04-conflict-ux.md, docs/instructions/M22-05-cors-csrf-boundary.md, docs/instructions/M22-06-connection-qr-code.md, docs/instructions/M22-07-alias-dictionary-enrichment.md, docs/instructions/M22-08-auth-finishing.md, docs/instructions/M23-01-trash-as-built-and-superseded-rows.md, docs/instructions/M23-02-setup-restore-and-permanent-delete.md, docs/instructions/M23-03-reference-side-exclusion-and-delete-contract.md, docs/instructions/M24-02-filter-tag-character-selection.md, docs/instructions/M24-03-compare-detail-recipe-readability.md, docs/instructions/M24-04-editor-input-safety.md, docs/instructions/M24-09a-ci-distribution-and-dependency-audit.md, docs/instructions/M24-09c-e2e-suite-stabilization.md, docs/instructions/M24-11-val-c02-check-then-act-race.md, docs/instructions/M42-01-safety-net-decision-material.md, docs/instructions/M44-01-screen-quality-mock.md, docs/instructions/templates/M{N}-{NN}-{slug}.template.md | — |
| §12 | 12. ツール使用パターン | 2810 | 136 | (1) (13) | 本文「設計卓は実装ソースを読まない。」「セルフチェック(§12.A-1)」→(13) (1) | 0（cmd 0／tpl 0／hook 0／scr 0／inst 0） | `ツール使用パターン` | 0（cmd 0／tpl 0／hook 0／scr 0／inst 0）うち playbook 同一行 0 | — | — |
| §13 | 13. 開発者向けレポート形式 | 2946 | 140 | (1) (5) (11) (12) | 本文「ファイル提示時のメッセージは以下の構成」→(1) (12)／参照元→(5) M14-RESEARCH-01-distribution-fix-schema-cleanup-survey.md；(11) retrospective-digest-update.md | 2（cmd 1／tpl 0／hook 0／scr 0／inst 1） | `開発者向けレポート形式` | 0（cmd 0／tpl 0／hook 0／scr 0／inst 0）うち playbook 同一行 0 | .claude/commands/retrospective-digest-update.md, docs/instructions/M14-RESEARCH-01-distribution-fix-schema-cleanup-survey.md | — |
| §14 | 14. スクリーンショット運用(M2 期間で確立) | 3086 | 14 | 確認不能 | 本文「開発者がブラウザ実機確認時にスクリーンショットを残す方針」→ | 0（cmd 0／tpl 0／hook 0／scr 0／inst 0） | `スクリーンショット運用` | 0（cmd 0／tpl 0／hook 0／scr 0／inst 0）うち playbook 同一行 0 | — | — |
| §15 | 15. 並列実行の方針(M2 で確立・v2.0.0 で限定的並列を追加) | 3100 | 54 | (2) (4) (5) | 本文「共有直列リソースの競合を親チャットが一元管理する」→(2)／参照元→(4) M19-01-setplay-suggestion-engine-and-ui.md, M19-02-suggestion-refinement.md；(5) M19-RESEARCH-01-setplay-suggestion-engine-poc.md | 3（cmd 0／tpl 0／hook 0／scr 0／inst 3） | `並列実行の方針` | 0（cmd 0／tpl 0／hook 0／scr 0／inst 0）うち playbook 同一行 0 | docs/instructions/M19-01-setplay-suggestion-engine-and-ui.md, docs/instructions/M19-02-suggestion-refinement.md, docs/instructions/M19-RESEARCH-01-setplay-suggestion-engine-poc.md | — |
| §16 | 16. CHANGE 通知書 | 3154 | 145 | (3) (9) | 本文「CHANGE 通知書のドラフトを起票する。設計担当 Claude が起票、開発者が承認」→(3)／参照元→(9) archive-resolved.sh, check-stop-discipline.sh | 5（cmd 0／tpl 0／hook 0／scr 5／inst 0） | `CHANGE 通知書` | 45（cmd 10／tpl 5／hook 0／scr 1／inst 29）うち playbook 同一行 2 | scripts/archive-resolved.sh, scripts/check-stop-discipline.sh | .claude/commands/cleanup_docs.md, .claude/commands/design_handover_report.md, .claude/commands/implement_plan_full.md, .claude/commands/next_milestone_kit.md, .claude/commands/next_phase_kit.md, .claude/commands/review_plan.md ほか 29 本 |
| §17 | 17. このプロジェクトの「らしさ」 | 3299 | 36 | (13) | 本文「設計担当 Claude が把握しておくと作業がスムーズになる、本プロジェクト特有の文化・嗜好」→(13) | 0（cmd 0／tpl 0／hook 0／scr 0／inst 0） | `らしさ` | 2（cmd 0／tpl 1／hook 0／scr 0／inst 1）うち playbook 同一行 0 | — | docs/instructions/M23-overview.md, docs/instructions/templates/M{N}-{NN}-{slug}.template.md |
| §18 | 18. 本書の改訂 | 3335 | 49 | (11) | 本文「後続の設計担当 Claude が改訂案を作成」→(11) | 0（cmd 0／tpl 0／hook 0／scr 0／inst 0） | `本書の改訂` | 2（cmd 0／tpl 0／hook 0／scr 0／inst 2）うち playbook 同一行 0 | — | docs/instructions/M23-overview.md, docs/instructions/M33-overview.md |
| §19 | 19. 関連ドキュメント | 3384 | 29 | (13) | 本文「requirements.md(REQ-001)」→(13) | 0（cmd 0／tpl 0／hook 0／scr 0／inst 0） | `関連ドキュメント` | 0（cmd 0／tpl 0／hook 0／scr 0／inst 0）うち playbook 同一行 0 | — | — |
| §20 | 20. 用語集 | 3413 | 23 | (1) (13) | 本文「本書を読む人。指示書作成・レビューチェックリスト作成・Q&A 対応を担う」→(13)／参照元→(1) M19-overview.md | 2（cmd 0／tpl 0／hook 0／scr 0／inst 2） | `用語集` | 2（cmd 0／tpl 0／hook 0／scr 0／inst 2）うち playbook 同一行 2 | docs/instructions/M19-overview.md | docs/instructions/M19-overview.md |
| §21 | 21. 並列運用ルール（連番・CHANGE 番号の一元払い出し・v2.0.0 新設） | 3436 | 55 | (2) (3) (4) (5) (9) | 本文「マイグレ連番・CHANGE 番号は「実行時に親チャットが 1 個ずつ払い出す」」→(2) (3)／参照元→(4) M19-01-setplay-suggestion-engine-and-ui.md, M19-02-suggestion-refinement.md；(5) M19-RESEARCH-01-setplay-suggestion-engine-poc.md；(9) design-desk-arm.sh | 4（cmd 0／tpl 0／hook 0／scr 1／inst 3） | `並列運用ルール` | 0（cmd 0／tpl 0／hook 0／scr 0／inst 0）うち playbook 同一行 0 | docs/instructions/M19-01-setplay-suggestion-engine-and-ui.md, docs/instructions/M19-02-suggestion-refinement.md, docs/instructions/M19-RESEARCH-01-setplay-suggestion-engine-poc.md, scripts/design-desk-arm.sh | — |


---

#### 4. 作業の種類ごとの節の数（§1.1 相当）

1 つの節が複数の種類に入るため、下表の節の数の合計（180）（確認不能の 1 節を含む）は節の数（101）と一致しない。

| 種類 | 節の数 | 節 |
|---|---|---|
| (1) 設計卓：指示書・チェックリストを書く | 71 | §1, §2, §3, §4, §4A, §4.1, §4.2, §4.3, §4.4, §4B, §4.5, §4.6, §4.7, §4.8, §4.9, §4.10, §4.11, §4.12, §4.13, §4.14, §4.15, §4.16, §4.17, §4.18, §4.19, §4.20, §4.26, §4.26.1, §4.26.2, §4.27, §4.28, §4.29, §4.30, §4.64, §4.63, §4.61, §4.60, §4.59, §4.58, §4.57, §4.56, §4.52, §4.51, §4.49, §4.48, §4.46, §4.41, §4.40, §4.39, §4.38, §4.36, §4.34, §4.33, §4.32, §4.74, §4.73, §4.72, §4.71, §4.69, §4.68, §4.67, §4.66, §5, §6, §7, §8, §9, §11, §12, §13, §20 |
| (2) 設計卓：受理・台帳・ボード | 7 | §4.62, §4.47, §4.23, §4.70, §4.65, §15, §21 |
| (3) 設計卓：CHANGE と設計書の改訂 | 19 | §4.1, §4.9, §4.22, §4.60, §4.55, §4.54, §4.53, §4.51, §4.50, §4.45, §4.44, §4.43, §4.41, §4.40, §4.31, §4.70, §5, §16, §21 |
| (4) 製造：実装 | 41 | §1, §4.1, §4.4, §4.11, §4.12, §4.13, §4.14, §4.15, §4.17, §4.18, §4.19, §4.20, §4.21, §4.26, §4.26.1, §4.27, §4.28, §4.29, §4.60, §4.56, §4.52, §4.51, §4.45, §4.43, §4.42, §4.40, §4.39, §4.38, §4.37, §4.35, §4.32, §4.74, §4.73, §4.72, §5, §6, §7, §8, §11, §15, §21 |
| (5) 製造：RESEARCH | 12 | §1, §4, §4.7, §4.12, §4.20, §4.21, §4.40, §4.35, §7, §13, §15, §21 |
| (6) レビュー | 0 | — |
| (7) 取り込み | 0 | — |
| (8) リリース | 0 | — |
| (9) 改善レーン（検査・コマンドの変更） | 6 | §4.1, §4.2, §4.25, §4.37, §16, §21 |
| (10) 【追加】設計卓：起動キット・引き継ぎ資料 | 6 | §1, §2, §4, §4.24, §4.25, §4.62 |
| (11) 【追加】本書（playbook）と教訓の保守 | 8 | 更新履歴, §4, §4.6, §4.10, §4.21, §10, §13, §18 |
| (12) 【追加】設計卓：製造・レビューからの質問への回答（Q&A） | 2 | §10, §13 |
| (13) 【追加】設計卓：全作業に共通の前提（通読） | 7 | §0, §1, §4.23, §12, §17, §19, §20 |
| 確認不能 | 1 | §14 |

---

#### 5. 参照 0 件の節

「参照 0 件」は **番号参照（厳密）が 0 件** の節とした。見出し語参照の raw 件数と playbook 同一行の件数を併記する（raw は一般語のヒットを含む＝§2.3）。

| 節 | 開始行 | 行数 | 見出し語（raw 件数 ／ playbook 同一行） | 見出し語の参照元 |
|---|---|---|---|---|
| 更新履歴 | 16 | 72 | `更新履歴` 116 ／ 4 | .claude/commands/next_milestone_kit.md, .claude/commands/next_phase_kit.md, .claude/commands/update_progress_summary.md, docs/instructions/IMPROVE-01-clean-clone-toolchain.md ほか 88 本 |
| §0 | 88 | 53 | `本書の位置付け` 0 ／ 0 | — |
| §4A | 332 | 2 | `狭義の禁則表現` 0 ／ 0 | — |
| §4.3 | 364 | 12 | `セルフチェック手順` 0 ／ 0 | — |
| §4B | 393 | 2 | `反省の蓄積` 0 ／ 0 | — |
| §4.8 | 507 | 60 | `列挙定数の即時同期` 0 ／ 0 | — |
| §4.9 | 567 | 56 | `実物確認原則` 0 ／ 0 | — |
| §4.16 | 785 | 18 | `導出元` 0 ／ 0 | — |
| §4.22 | 991 | 69 | `配置指示・パッチの作り方` 0 ／ 0 | — |
| §4.24 | 1060 | 16 | `引き継ぎ資料に書いてはいけないこと` 0 ／ 0 | — |
| §4.26.2 | 1152 | 8 | `参照する子表` 2 ／ 0 | docs/instructions/M23-08-delete-server-side-corrections.md |
| §4.30 | 1211 | 32 | `その手段でその目的が達成できるか` 0 ／ 0 | — |
| §4.64 | 1243 | 23 | `名指ししなかった規約` 0 ／ 0 | — |
| §4.63 | 1266 | 19 | `生きている参照が 0 件` 0 ／ 0 | — |
| §4.62 | 1285 | 80 | `日付つき起動プロンプト` 0 ／ 0 | — |
| §4.61 | 1365 | 34 | `ファイルの役割で書く` 0 ／ 0 | — |
| §4.59 | 1443 | 27 | `出典と実測日` 0 ／ 0 | — |
| §4.57 | 1489 | 25 | `意味が反転していないか` 0 ／ 0 | — |
| §4.55 | 1535 | 19 | `そこに記述が在ることを確かめる` 0 ／ 0 | — |
| §4.54 | 1554 | 23 | `「そう決めた」のか` 0 ／ 0 | — |
| §4.53 | 1577 | 20 | `速度でしか差が出ない` 0 ／ 0 | — |
| §4.50 | 1649 | 20 | `設計書現行版を直す` 0 ／ 0 | — |
| §4.49 | 1669 | 22 | `紐づく観測も一緒に消える` 0 ／ 0 | — |
| §4.47 | 1721 | 21 | `規則化しない代わりに材料を置く` 0 ／ 0 | — |
| §4.46 | 1742 | 34 | `比較しないなら採らない` 0 ／ 0 | — |
| §4.44 | 1794 | 19 | `起票時の見込み` 0 ／ 0 | — |
| §4.41 | 1845 | 20 | `境界の外側で` 0 ／ 0 | — |
| §4.36 | 1958 | 35 | `同じものに依存している` 0 ／ 0 | — |
| §4.34 | 2019 | 26 | `要約列から確認事項を立てない` 1 ／ 0 | docs/instructions/M24-03-compare-detail-recipe-readability.md |
| §4.33 | 2045 | 33 | `並べ替え・絞り込みのキー` 0 ／ 0 | — |
| §4.31 | 2118 | 41 | `無い理由を判定する` 0 ／ 0 | — |
| §4.23 | 2159 | 23 | `規律の自己適用` 0 ／ 0 | — |
| §4.71 | 2236 | 28 | `に実体が在るかを実査する` 0 ／ 0 | — |
| §4.70 | 2264 | 25 | `理由は仕様より腐りやすい` 0 ／ 0 | — |
| §4.69 | 2289 | 20 | `失効条件を同じ行に書く` 0 ／ 0 | — |
| §4.68 | 2309 | 22 | `「実在」を前提にするなら` 0 ／ 0 | — |
| §4.67 | 2331 | 20 | `分量の上限は 1 系統` 0 ／ 0 | — |
| §4.66 | 2351 | 23 | `追随サブ` 0 ／ 0 | — |
| §4.65 | 2374 | 23 | `根拠の原文をその場で開く` 0 ／ 0 | — |
| §6 | 2451 | 40 | `着手前の確認(§3.4)の運用` 0 ／ 0 | — |
| §9 | 2634 | 71 | `レビューチェックリスト構造` 0 ／ 0 | — |
| §12 | 2810 | 136 | `ツール使用パターン` 0 ／ 0 | — |
| §14 | 3086 | 14 | `スクリーンショット運用` 0 ／ 0 | — |
| §17 | 3299 | 36 | `らしさ` 2 ／ 0 | docs/instructions/M23-overview.md, docs/instructions/templates/M{N}-{NN}-{slug}.template.md |
| §18 | 3335 | 49 | `本書の改訂` 2 ／ 0 | docs/instructions/M23-overview.md, docs/instructions/M33-overview.md |
| §19 | 3384 | 29 | `関連ドキュメント` 0 ／ 0 | — |

(a) 番号参照（厳密）0 件: 46 節
(b) (a) かつ 見出し語参照のうち playbook 同一行も 0 件: 45 節
(c) (a) かつ 見出し語参照（raw）も 0 件: 41 節
参考: 番号参照（loose）も 0 件: 41 節

件数のコマンド: `python3 zero_list.py`（`refs.json` は `python3 count_refs.py` の出力）。

---

#### 6. 想定外の発見（事実のみ）

1. **§4 の `###` 節はファイル上で番号順に並んでいない。** ファイル順は `4.1`〜`4.22`（334〜1059 行）→ `4.24`〜`4.30`（1060〜1242 行）→ `4.64`→`4.31` の降順（1243〜2158 行）→ `4.23`（2159 行）→ `4.74`→`4.65` の降順（2182〜2396 行）。`4.23` は `4.31` の後ろに置かれている（`python3 sections.py` の出力順）。
2. **`4.26.1` と `4.26.2` だけが `###` で書かれている**（1131・1152 行）。ほかの小節（`4.4.1`・`4.11.4`・`4.17.1`・`4.38.1`・`4.62.1` 等）は `####`。これが「フェンス外の `### 4.` ＝ 76 ＝ 74 ＋ 2」の 2 である。
3. **区分見出し `### 4B.` の範囲表記が実際の範囲と違う。** 見出しは「4B. 設計原則（§4.5〜§4.17・反省の蓄積）」（393 行）だが、次の `##` までに `4.18`〜`4.74` も置かれている。`4A`〜`4B` 以外の区分見出しは無い。
4. **§4 前置きの「番号空間の注意」が HEAD の §2 と合っていない。** 前置き（330 行）は「本ファイルには埋め込みテンプレ（§2「指示書テンプレート」配下の `## 1.`〜`## 10.`、§9「レビューチェックリスト構造」配下の `## 0.`〜`## 12.`）があり」と書くが、HEAD の §2（203〜286 行）にフェンス内の見出しは 1 行も無い（0.1 の 1 本目の `awk` の出力で 203〜286 行に `IN` の行が無い）。更新履歴 2.54.1 は「§2.1 の骨格の直書きを、テンプレートファイルへのポインタに置き換えた」と書いている。§9.1 のフェンス内（2640〜2681 行）には `## 0.`〜`## 12.` が在る。
5. **更新履歴の表に無い版がある。** 表の版（64 行の `|` 行から抽出）は 2.54.1, 2.54.0, 2.48.0, 2.47.0, 2.46.0, 2.42.0, 2.41.0 … 2.4.0, 2.1.0, 1.13.0, 1.0.0, 1.1.0 … 1.9.1, 1.12.0, 1.11.0, 1.10.0。本文の見出しは `v2.49.0`（§4.65）・`v2.44.0`（§4.61）・`v2.43.0`（§4.60）を名乗るが、`^\| \**2\.(4[3-5]|49|5[0-3])\.` に当たる履歴行は 0 件（`grep -c -E '^\| \**2\.(4[3-5]|49|5[0-3])\.' playbook`）。§4.66〜§4.74 の見出しは版を書いていない。また更新履歴の範囲（16〜87 行）の 36・37・39 行は `|` ではなく `"` で始まる（表の行になっていない）。
6. **`docs/human-notes/model-allocation.md` は HEAD に無い**（`ls docs/human-notes/model-allocation.md` → No such file or directory）。playbook 中の `model-allocation` は 5 行: 67 行（更新履歴 2.5.0）・2520 行「実モデル名の正本は `docs/human-notes/model-allocation.md`。」・2543 行「正本は `docs/human-notes/model-allocation.m…`」・2898 行（§12.B-1 の表「…followup-backlog・model-allocation・templates/」）・3405 行（§19「| モデル配分 | model-allocation.md | 開発者向けリファレンス(docs/human-notes/ 配下) |」）（`grep -n 'model-allocation' playbook`）。パスを書いているのは 2520・2543・3405 行の 3 か所。
7. **§0.0 の記述と参照の実態。** §0.0 は「製造担当 Claude Code・レビュー担当 Claude Code は本書を読まない」と書く。一方、製造向けのサブ指示書（inst のうち overview でも RESEARCH でもないもの）からの番号参照を持つ節が 38 節あり（`gen_table.py` の `ref_type` が inst から (4) を返す参照元を持つ節。製造 CLI の参照も含めると 39 節。表の (4) の 41 節は、これに本文由来の (4) を足した数）、`.claude/commands/implement_plan.md` 197 行・`implement_plan_full.md` 339 行（製造 CLI）は「（playbook §4.21 (5)）」と番号で引いている。製造向けの指示書の中での引き方は「`〜こと**（playbook §4.40）**`」のように、指示の根拠として playbook の節番号を括弧で添える形が多い（`dump_hits.py` の出力）。
8. **テンプレート（tpl）から番号で引かれている節は 11 節**: §2（7 件）・§3（1）・§4.1（10）・§4.11（2）・§4.12（3）・§4.13（1）・§4.15（1）・§5（9）・§7（2）・§8（1）・§11（1）（`refs.json` の `num.tpl`）。§4.1 と §5 は、テンプレートの冒頭注記に「禁則表現排除(Playbook §4.1)・行レベル参照(§5)」の形で並んで現れることが多い（`dump_hits.py 4.1 5` の出力）。
9. **scripts から番号で引かれている節は 5 節**: §4.1（`check-instruction-format.sh` 5 行）・§4.2（同 1 行）・§4.25（`check-doc-inventory.sh` 2 行）・§16（`archive-resolved.sh` 2 行・`check-stop-discipline.sh` 3 行。いずれも §16.4.1 の「セル内 `\|` のエスケープ」を指す）・§21（`design-desk-arm.sh` 1 行＝§21.3）。`check-instruction-format.sh` 87 行は「★ここを増やすときは playbook §4.1 を正本として同期すること。」と書いている。
10. **`#` 始まりのフェンス内の行 18 行は bash のコメント**（例: 546 行 `# (1) バックエンド列挙定数の洗い出し`、2867 行 `# 禁則表現(playbook §4.1)。機械検査もある: bash scripts/check-instruction-format.sh`）。`grep "^#"` 系で見出しを数えると、これらが見出しとして数えられる。
11. **§4.18 の冒頭注記は、本節の原理の一部が `web/src/locales/retired-words.test.ts` で機械強制されていると書いている**（852 行以降）。§4.1 は `scripts/check-instruction-format.sh`、§4.8 は `scripts/check-enum-sync.sh` を「機構」として冒頭に書いている（334 行・507 行以降）。§4.8 は scripts からの番号参照が 0 件（`check-enum-sync.sh` は `playbook` の語を含まない。`grep -rl playbook scripts` の出力は `archive-resolved.sh` / `check-doc-inventory.sh` / `design-desk-arm.sh` / `check-derived-docs.sh` / `check-instruction-format.sh` / `check-stop-discipline.sh` の 6 本）。
12. **本調査を定めた文書自身が参照元に入っている。** §4 への番号参照 9 件の内訳は `next_milestone_kit.md` 2・`next_phase_kit.md` 2・`retrospective-digest-update.md` 1（いずれも「§4.x」）と、`M46-RESEARCH-01-rules-and-test-map.md` 2・`M46-overview.md` 1・`phase5-overview.md` 1（本調査の起票に関わる文書）である（`dump_hits.py 4` の HIT 行）。



### §1.7 明細: `AGENTS.md` ／ `rules-*.md` ／ テンプレート ／ A-5 ／ A-6

- 観測 commit: `d440b4444e00cfc5fcbb91fb3d5851fc66871eb8`（`git rev-parse HEAD`）・実施日 2026-09-23
- 範囲: `AGENTS.md` §1〜§13（§10.X / §10.Y は別行）／ `docs/process/rules-*.md` 3 本 ／ `docs/instructions/templates/` 10 ファイル ／ A-5 ／ A-6
- リポジトリ内のファイルは変更していない。テスト・ビルド・`scripts/check-*.sh` は実行していない（読んだだけ）。
- 判断・提案は含めない。事実と分類のみ。

---

#### 0. 使ったコマンド・スクリプト（全文）

##### 0.1 母集団の走査（シェル）

```bash
cd /home/user/combomgr
git rev-parse HEAD
wc -l AGENTS.md docs/process/rules-*.md docs/instructions/templates/*
grep -n '^##' AGENTS.md
for f in docs/process/rules-*.md; do echo "== $f"; grep -n '^#' $f; done
ls docs/process/rules-*.md docs/instructions/templates/
ls .claude/commands/ .claude/hooks/ scripts/
ls docs/instructions/*.md | wc -l
ls scripts/check-*.sh | wc -l
```

##### 0.2 参照形の事前調査（シェル）

```bash
S="$(ls .claude/commands/*.md) $(ls docs/instructions/templates/*) $(ls .claude/hooks/*) $(find scripts -type f) $(ls docs/instructions/*.md)"
grep -ohE '.{0,12}(CLAUDE|AGENTS)\.md.{0,14}§[0-9]+(\.[0-9A-Za-z]+)?' $S | sed -E 's/.*((CLAUDE|AGENTS)\.md.*)/\1/' | sort | uniq -c | sort -rn
grep -ohE '[A-Za-z0-9{}_./-]*template[A-Za-z0-9{}_./-]*' $S | sort | uniq -c | sort -rn
grep -nE '(^|[^/A-Za-z_])(CLAUDE|AGENTS)\.md' .claude/commands/*.md docs/instructions/templates/* .claude/hooks/* scripts/* 2>/dev/null | grep '§' | cut -c1-260
grep -rnoE 'rules-[a-z*-]+(\.md)?' .claude/commands/*.md docs/instructions/templates .claude/hooks scripts docs/instructions/*.md | sort | uniq -c
```

（`cut -c` は表示幅の切り詰めであり、件数はこの出力から数えていない。件数は 0.3 のスクリプトで数えた。）

##### 0.3 A-3 集計スクリプト（`scratchpad/a3.py`）

```python
#!/usr/bin/env python3
# A-3: AGENTS.md/CLAUDE.md §N, rules-*.md, templates の参照を 5 領域から数える
import re, glob, os, collections, json, sys
os.chdir('/home/user/combomgr')
AREAS = collections.OrderedDict([
  ('CMD',  sorted(glob.glob('.claude/commands/*.md'))),
  ('TPL',  sorted(glob.glob('docs/instructions/templates/*'))),
  ('HOOK', sorted(glob.glob('.claude/hooks/*'))),
  ('SCR',  sorted(p for p in glob.glob('scripts/**', recursive=True) if os.path.isfile(p))),
  ('INS',  sorted(glob.glob('docs/instructions/*.md'))),
])
def read(p):
    try: return open(p, encoding='utf-8', errors='replace').read()
    except Exception: return ''
AG_SECS = ['1','2','3','4','5','6','7','8','9','10','10.X','10.Y','11','12','13']
# (CLAUDE|AGENTS).md の直後の §N 連鎖。直前が '/' のもの（web/CLAUDE.md 等）は除外。
SEC = r'§([0-9]+(?:\.[0-9A-Za-z]+)?)(?![0-9])'
SEP = r'(?:\*\*|`|\s)*(?:[/／・、,]|〜|~)(?:\*\*|`|\s)*'
PAT = re.compile(r'(?<![/\w])(CLAUDE|AGENTS)\.md(?:\*\*|`)*\s*(?:\|\s*|の\s*)?(?:\*\*)?(' + SEC + r'(?:' + SEP + SEC + r')*)')
SECTOK = re.compile(r'(〜|~)?(?:\*\*|`|\s|[/／・、,])*§([0-9]+(?:\.[0-9A-Za-z]+)?)(?![0-9])')
ag = {s: {'CLAUDE':0,'AGENTS':0,'files':collections.defaultdict(int),'area':collections.Counter()} for s in AG_SECS}
unknown = []
for area, files in AREAS.items():
    for p in files:
        t = read(p)
        for m in PAT.finditer(t):
            kind = m.group(1)
            toks = [(x.group(1), x.group(2)) for x in SECTOK.finditer(m.group(2))]
            secs = []
            for i,(rng,s) in enumerate(toks):
                if rng and secs and secs[-1].isdigit() and s.isdigit():
                    secs += [str(k) for k in range(int(secs[-1])+1, int(s)+1)]
                else:
                    secs.append(s)
            for s in secs:
                key = s
                if key not in ag:
                    line = t.count('\n', 0, m.start())+1
                    unknown.append((p, line, kind, s, t[m.start():m.end()].replace('\n',' ')))
                    continue
                ag[key][kind] += 1
                ag[key]['files'][p] += 1
                ag[key]['area'][area] += 1
print('## AGENTS/CLAUDE §N')
for s in AG_SECS:
    d = ag[s]
    print(f"§{s}\tCLAUDE={d['CLAUDE']}\tAGENTS={d['AGENTS']}\tareas={dict(d['area'])}\tnfiles={len(d['files'])}")
    print('   ', ', '.join(f"{os.path.basename(f)}({n})" for f,n in sorted(d['files'].items())))
print('## 存在しない節番号への参照')
for u in unknown: print('   ', u)
# 見出し語（fixed string）
WORDS = {
 '1':['プロジェクト概要'], '2':['技術スタック'], '3':['ディレクトリ構成'], '4':['コーディング規約'],
 '5':['テスト規約'], '6':['依存ライブラリ追加ポリシー'], '7':['コミット規約'], '8':['設計書との関係','常設の機械検査'],
 '9':['協同方針','停止規律','Plan Mode の活用'], '10':['禁止事項'], '10.X':['ブラウザストレージの許容範囲'],
 '10.Y':['ファイル新設'], '11':['実行環境・コマンド'], '12':['参照ドキュメント'], '13':['Codex 固有の補足'],
 'rules-commands-and-env':['rules-commands-and-env','参照系コマンドの事前許可','開発時に頻用するコマンド'],
 'rules-dependency-policy':['rules-dependency-policy','許可ライセンス','禁止ライセンス'],
 'rules-machine-checks':['rules-machine-checks'],
 'T:CHANGE-notification':['CHANGE-{num}-notification'],
 'T:RESEARCH':['M{N}-RESEARCH-{NN}-{slug}'],
 'T:M-overview':['M{N}-overview.template'],
 'T:data-review-checklist':['data-review-checklist'],
 'T:data':['M{N}-{NN}-data.template'],
 'T:review-checklist':['M{N}-{NN}-review-checklist'],
 'T:slug(指示書本体)':['M{N}-{NN}-{slug}.template','指示書テンプレート'],
 'T:README':['templates/README'],
 'T:change-report':['change-report-{num}'],
 'T:phase-overview':['phase{N}-overview.template'],
 'T:(ディレクトリ)':['docs/instructions/templates'],
}
print('## 語 (fixed-string, 出現回数 / ファイル)')
for k, ws in WORDS.items():
    for w in ws:
        cnt = collections.Counter(); fl = collections.defaultdict(int)
        for area, files in AREAS.items():
            for p in files:
                n = read(p).count(w)
                if n: cnt[area]+=n; fl[p]+=n
        print(f"{k}\t「{w}」\ttotal={sum(cnt.values())}\tareas={dict(cnt)}\tnfiles={len(fl)}")
        print('   ', ', '.join(f"{os.path.basename(f)}({n})" for f,n in sorted(fl.items())))
print('## 母集団', {a:len(f) for a,f in AREAS.items()})
```

**正規表現の要点**:
- `CLAUDE.md` / `AGENTS.md` の直前が `/` または英数字のものは除外（`web/CLAUDE.md` を数えない）。
- 直後の `§N` 連鎖（区切り `/` `／` `・` `、` `,` `〜`、表のセル境界 `| `、`の `、強調 `**`・バッククォートを許容）を全部拾う。`〜` は整数の範囲として展開（`§1〜§13` → 13 件）。
- 境界: `§([0-9]+(?:\.[0-9A-Za-z]+)?)(?![0-9])`。`[0-9]+` は貪欲なので `§10` は `1` にならない。`§10.X` / `§10.Y` は §10 と別行で数え、§10 には足していない。
- **拾わないもの**: ファイル名を伴わない裸の `§N`（例 AGENTS.md 本文内の相互参照、指示書で `CLAUDE.md` を前の文で言ってから `§9` と書く形）。

##### 0.4 A-6 スクリプト（`scratchpad/a6.py`）

```python
#!/usr/bin/env python3
# A-6: commands(old 除く)/templates が指す playbook §N / web/CLAUDE.md §N の存在判定
import re, glob, os, collections
os.chdir('/home/user/combomgr')
def heads(path, levels=r'#{2,4}'):
    ids=set(); fence=False
    for l in open(path,encoding='utf-8'):
        if re.match(r'^\s*(```|~~~)', l): fence=not fence; continue
        if fence: continue
        m=re.match(r'^'+levels+r' +(§?)(\S+)', l)
        if m and m.group(2)[0].isdigit():
            ids.add(m.group(2).rstrip('.').rstrip(')'))
    return ids
PB=heads('docs/handover/design-instruction-playbook.md')
WEB=heads('web/CLAUDE.md', r'#{1,4}')
FILES=sorted(glob.glob('.claude/commands/*.md'))+sorted(glob.glob('docs/instructions/templates/*'))
TOK=r'§([0-9]+(?:\.[0-9A-Za-z]+)*)'
SEP=r'(?:\*\*|`|\s)*(?:[/／・、,]|〜|~)(?:\*\*|`|\s)*'
PATS={'playbook': re.compile(r'(?i)(?:design-instruction-playbook\.md|playbook)(?:\*\*|`)*\s*(?:の\s*|（|\()?(' + TOK + r'(?:' + SEP + TOK + r')*)'),
      'web/CLAUDE.md': re.compile(r'web/CLAUDE\.md(?:\*\*|`)*\s*(?:の\s*)?(' + TOK + r'(?:' + SEP + TOK + r')*)')}
res=collections.defaultdict(list)
for p in FILES:
    for ln,l in enumerate(open(p,encoding='utf-8',errors='replace'),1):
        for kind,pat in PATS.items():
            for m in pat.finditer(l):
                toks=[t.group(1) for t in re.finditer(TOK, m.group(1))]
                rng=re.search(r'〜|~', m.group(1))
                for t in toks:
                    ok = t in (PB if kind=='playbook' else WEB)
                    res[(kind,ok)].append((p,ln,t,m.group(0)[:60]))
for (kind,ok),v in sorted(res.items()):
    print(f'## {kind} exists={ok} count={len(v)}')
    for r in v: print('   ', r)
print('WEB heads', sorted(WEB))
```

**playbook の節番号の存在判定の方法**: `docs/handover/design-instruction-playbook.md` の各行について、行頭が ```` ``` ```` / `~~~` の行でフェンスの開閉を反転し、フェンス外の `^#{2,4} +` 見出しだけを取る。見出しテキストの先頭トークン（空白まで。先頭 `§` は除き、末尾の `.` `)` を落とす）が数字で始まるものを節 ID とする（例 `4.62.3`、`12.A-1`、`4A`）。参照側の `§N` がこの集合に在れば「存在」。`web/CLAUDE.md` は `^#{1,4}` で同じ処理（ID＝`1` `1.5` `2` `3`）。

##### 0.5 A-5 スクリプト（`scratchpad/a5.py`・`scratchpad/a5w.py`・`scratchpad/pbhead.py`）

```python
#!/usr/bin/env python3
# playbook の ^#{2,4} 見出しをコードフェンス外だけ拾い、番号を抽出する
import re, sys
P='/home/user/combomgr/docs/handover/design-instruction-playbook.md'
fence=False; out=[]
for i,l in enumerate(open(P,encoding='utf-8'),1):
    if re.match(r'^\s*(```|~~~)', l): fence=not fence; continue
    if fence: continue
    m=re.match(r'^(#{2,4}) +(.*)', l)
    if m:
        num=re.match(r'(?:§)?([0-9]+(?:\.[0-9]+)*[a-z]?)\.?(?:\s|$)', m.group(2))
        out.append((i,len(m.group(1)),num.group(1) if num else None,m.group(2).strip()))
for o in out: print(*o, sep='\t')
```

```python
#!/usr/bin/env python3
# A-5: check-*.sh / 規約強制テストの名前が playbook のどの節（直近の見出し）に現れるか、
#      および各ファイル側に playbook への節参照があるか
import re, glob, os, bisect
os.chdir('/home/user/combomgr')
PB='docs/handover/design-instruction-playbook.md'
lines=open(PB,encoding='utf-8').read().split('\n')
heads=[]; fence=False
for i,l in enumerate(lines,1):
    if re.match(r'^\s*(```|~~~)', l): fence=not fence; continue
    if fence: continue
    m=re.match(r'^(#{2,4}) +(.*)', l)
    if m: heads.append((i, m.group(2).strip()[:40]))
hl=[h[0] for h in heads]
def sec(n):
    k=bisect.bisect_right(hl,n)-1
    return heads[k] if k>=0 else (0,'(先頭〜最初の見出し前)')
TARGETS=sorted(glob.glob('scripts/check-*.sh'))+[
 'web/src/locales/locales.test.ts','web/src/locales/forbidden-words.test.ts','web/src/locales/no-japanese-in-en.test.ts',
 'web/src/locales/composed-en.test.ts','web/src/locales/retired-words.test.ts','web/src/lib/query-keys.convention.test.ts',
 'web/src/lib/query-keys.invalidation.test.ts','web/src/lib/browser-storage.test.ts','web/src/constants/label-keys.test.ts',
 'web/src/features/combo/components/MassPercentInput.convention.test.ts','web/src/features/combo/modifier-flag-labels.sync.test.ts',
 'internal/service/comboio/csvcore/enum_sync_test.go','internal/aliasnorm/import_boundary_test.go']
REF=re.compile(r'(?i)(?:design-instruction-playbook(?:\.md)?|playbook)[`*]*\s*(?:の\s*)?(§[0-9][0-9A-Za-z.]*(?:\s*(?:/|〜|・)\s*§[0-9][0-9A-Za-z.]*)*)')
for t in TARGETS:
    base=os.path.basename(t); stem=re.sub(r'\.(sh|ts|tsx|go)$','',base)
    hits=[(i,sec(i)) for i,l in enumerate(lines,1) if stem in l]
    body=open(t,encoding='utf-8').read()
    refs=sorted(set(m.group(1) for m in REF.finditer(body)))
    anypb=len(re.findall(r'(?i)playbook',body))
    print(f'### {t}')
    print('  file->playbook §refs:', refs if refs else '(なし)', f'/ "playbook" 語の出現 {anypb}')
    for i,(hi,ht) in hits: print(f'  playbook L{i} → 見出し L{hi} 「{ht}」')
    if not hits: print(f'  playbook に「{stem}」の出現なし')
```

```python
#!/usr/bin/env python3
# playbook 内で規則を表す語（fixed-string）の出現行と、その行が属する節見出し
import re, bisect
PB='/home/user/combomgr/docs/handover/design-instruction-playbook.md'
lines=open(PB,encoding='utf-8').read().split('\n')
heads=[]; fence=False
for i,l in enumerate(lines,1):
    if re.match(r'^\s*(```|~~~)', l): fence=not fence; continue
    if fence: continue
    m=re.match(r'^(#{2,4}) +(\S+)', l)
    if m: heads.append((i,m.group(2)))
hl=[h[0] for h in heads]
WORDS=['import 順','import順','閉じない強調','REUSE.toml','dist-readme','manual/images','queryKey','query-keys','localStorage','ブラウザストレージ','web/CLAUDE.md','禁則語','退けた語','旧語','ja.json','en.json','locales','public-snapshot','公開スナップショット','release-targets','配布アーカイブ','派生資料','followup-backlog.md','マイグレーション','ライセンス','enum','列挙']
for w in WORDS:
    hs=[i for i,l in enumerate(lines,1) if w in l]
    secs=sorted(set(heads[bisect.bisect_right(hl,i)-1][1] for i in hs))
    print(f'「{w}」 {len(hs)} 行 / 節: {" ".join(secs)}')
```

実行: `python3 <scratchpad>/a3.py` ／ `a6.py` ／ `pbhead.py` ／ `a5.py` ／ `a5w.py`（いずれも引数なし・出力は付録）。

##### 0.6 規約強制テストの探索（シェル）

```bash
cd /home/user/combomgr
ls web/src/locales web/src/lib
find web/src -name '*.test.ts*' | wc -l
find web/src/locales web/src/lib web/src/constants -name '*.test.ts*'
grep -lE 'import\.meta\.glob|readFileSync|readdirSync|\?raw|globSync|convention|規約|playbook|CLAUDE\.md|AGENTS\.md' $(find web/src web/e2e -name '*.test.ts*' -o -name '*.spec.ts')
grep -lE 'playbook|CLAUDE\.md|AGENTS\.md|規約|convention|filepath\.Walk|WalkDir|os\.ReadDir|web/src|locales|constants' $(git ls-files '*_test.go')
git ls-files '*_test.go' | grep -iE 'sync|boundary|convention|lint|enum|rule|invariant|catalog|registry|consisten'
git ls-files 'web/src/**/*.test.ts' 'web/src/**/*.test.tsx' | grep -iE 'sync|boundary|convention|lint|enum|roster|parity|forbidden|retired|words|keys'
# 候補ごとに先頭 30 行のコメントを読んだ（head -30 | grep コメント行）。件数は数えていない。
```

##### 0.7 A-6 model-allocation の全件 grep（シェル）

```bash
cd /home/user/combomgr
git ls-files | grep -i 'model-allocation'
for pat in 'docs/human-notes/model-allocation.md' 'human-notes/archive/phase3/model-allocation.md' 'model-allocation.md' 'model-allocation'; do
  echo "=== $pat"
  git grep -F -c "$pat" HEAD -- . | sed 's/^HEAD://' | awk -F: '{n=split($1,a,"/"); if(a[1]=="docs"&&n>2) area=a[1]"/"a[2]; else if(n>2) area=a[1]"/"a[2]; else area=a[1]; c[area]+=$2; f[area]++; T+=$2; F++} END{for(k in c) print "  "k"\t"f[k]"\t"c[k]; print "  TOTAL\t"F"\t"T}' | sort
done
git grep -F -n 'docs/human-notes/model-allocation.md' HEAD -- . ':!docs/instructions'
git grep -F -c 'docs/human-notes/model-allocation.md' HEAD -- docs/instructions | sed 's/^HEAD://' | awk -F: '{p=$1; sub(/\/[^\/]*$/,"",p); c[p]+=$2; f[p]++} END{for(k in c) print k"\t"f[k]"\t"c[k]}'
git grep -n 'model-allocation' HEAD -- .claude scripts
grep -n 'model-allocation' docs/handover/design-instruction-playbook.md
grep -n 'playbook-model-allocation-refs' docs/handover/followup-backlog.md   # 該当行のみ。全文は読んでいない
grep -rn 'model-allocation' docs/instructions/templates .claude/commands
```

---

#### 1. A-1 母集団

##### 1.1 数え方

| 対象 | 単位 | 見出しの深さ |
|---|---|---|
| `AGENTS.md`（434 行） | `##` の節 §1〜§13。**§10 の中の `### §10.X` / `### §10.Y` は別行**。§10 行は §10 全体（X・Y 込み）と、X・Y を除いた本体の両方の行数を書く | `##`（＋ §10.X / §10.Y の `###`） |
| `docs/process/rules-*.md` 3 本（59 ＋ 51 ＋ 56 ＝ 166 行。§3.2-4 と一致） | ファイル ＋ ファイル内の `###`（**コードフェンス外のみ**。`rules-commands-and-env.md` L21〜L39 の `#` はフェンス内の bash コメント）。3 本とも `##` を持たない。`rules-machine-checks.md` は `###` も持たない | `###` |
| `docs/instructions/templates/` | ファイル単位（10 ファイル。`design-templates.zip` は `.gitignore` 済みで作業ツリーに無い） | — |

##### 1.2 `AGENTS.md`

| 節 | 見出し | 開始行 | 行数 | 内部の `###` |
|---|---|---|---|---|
| （前文） | 本ファイルの位置づけ | 1 | 22 | — |
| §1 | プロジェクト概要 | 23 | 18 | 概要 L25 ／ 開発フェーズ L29 |
| §2 | 技術スタック | 41 | 34 | バックエンド L43 ／ フロントエンド L53 ／ データベース L63 ／ 配布 L67 |
| §3 | ディレクトリ構成 | 75 | 40 | 概略 L79 |
| §4 | コーディング規約 | 115 | 34 | Go L119 ／ TypeScript L130 ／ 共通 L141 |
| §5 | テスト規約 | 149 | 21 | — |
| §6 | 依存ライブラリ追加ポリシー | 170 | 9 | — |
| §7 | コミット規約 | 179 | 17 | — |
| §8 | 設計書との関係 | 196 | 34 | 参照優先順位 L200 ／ 設計書間の矛盾 L206 ／ 設計書の変更が必要な場合 L210 ／ 課題・TODO L214 ／ 常設の機械検査(まとめ) L222 |
| §9 | 協同方針 | 230 | 62 | 登場人物と宛先 L234 ／ 不明点 L240 ／ Plan Mode の活用 L251 ／ 推奨モデル L263 ／ 停止規律 L267 |
| §10 | 禁止事項 | 292 | 85（X・Y を除く本体 292〜342 は 51） | 実装関連 L296 ／ Git 操作 L307 ／ 危険なシェル操作 L319 ／ 本ルールの目的 L332 |
| §10.X | ブラウザストレージの許容範囲 | 343 | 11 | — |
| §10.Y | `docs/` へのファイル新設 | 354 | 23 | — |
| §11 | 実行環境・コマンド | 377 | 15 | — |
| §12 | 参照ドキュメント | 392 | 22 | — |
| §13 | Codex 固有の補足 | 414 | 21 | — |

（行数＝次の同格見出しの直前まで。§13 は末尾 L434 まで。）

##### 1.3 `docs/process/rules-*.md`

| ファイル | 節（`###`・フェンス外） | 開始行 | 行数 |
|---|---|---|---|
| `rules-commands-and-env.md`（59 行・`AGENTS.md` §11 の本文） | （前文＝メタ表） | 1 | 17 |
| 〃 | 開発時に頻用するコマンド | 18 | 31 |
| 〃 | マイグレーション | 49 | 4 |
| 〃 | 参照系コマンドの事前許可 | 53 | 7 |
| `rules-dependency-policy.md`（51 行・`AGENTS.md` §6 の本文） | （前文＝メタ表） | 1 | 19 |
| 〃 | 許可ライセンス | 20 | 4 |
| 〃 | 禁止ライセンス | 24 | 12 |
| 〃 | 条件付き | 36 | 4 |
| 〃 | 追加ルール | 40 | 12 |
| `rules-machine-checks.md`（56 行・`AGENTS.md` §8 の検査表） | 節なし（H1 のみ。検査表 L20〜L40 の 19 行 ＋ 注記 L42〜L52） | 1 | 56 |

##### 1.4 `docs/instructions/templates/`

| ファイル | 行数 | README の「対応する成果物」（逐語） |
|---|---|---|
| `M{N}-{NN}-{slug}.template.md` | 583 | サブマイルストーン製造指示書 |
| `M{N}-{NN}-review-checklist.template.md` | 168 | レビューチェックリスト(指示書と 1:1) |
| `M{N}-overview.template.md` | 126 | マイルストーン概要(各サブの上位) |
| `phase{N}-overview.template.md` | 90 | フェーズ概要(各 M{N}-overview の上位) |
| `M{N}-RESEARCH-{NN}-{slug}.template.md` | 176 | read-only 調査指示書(簡易/厳格 2 系統) |
| `CHANGE-{num}-notification.template.md` | 70 | 設計変更通知書(CHANGE 三点セット1枚目) |
| `change-report-{num}.template.md` | 58 | CHANGE 反映レポート(三点セット3枚目) |
| `M{N}-{NN}-data.template.md` | 314 | **README の収録表に行が無い**（README L13〜L23 を目視） |
| `M{N}-{NN}-data-review-checklist.template.md` | 227 | **README の収録表に行が無い**（同上） |
| `README.md` | 51 | （索引） |

---

#### 2. A-3 引かれ方

##### 2.1 走査した参照元（母集団）

| 領域 | 範囲 | ファイル数 |
|---|---|---|
| CMD | `.claude/commands/*.md`（`old/` を除く直下） | 38 |
| TPL | `docs/instructions/templates/*` | 10 |
| HOOK | `.claude/hooks/*` | 8 |
| SCR | `scripts/` 配下の全ファイル（再帰。サブディレクトリは無し） | 48 |
| INS | `docs/instructions/*.md`（直下のみ。**本調査の指示書 `M46-RESEARCH-01` 自身を含む**） | 176 |

件数＝`§N` トークンの出現回数（1 行に `§4 / §9` とあれば §4・§9 に 1 件ずつ）。ファイル数＝その節を 1 回以上引くファイルの数。コマンド＝0.3 の `a3.py`。

##### 2.2 `AGENTS.md` の節（節番号での参照）

| 節 | `CLAUDE.md §N` | `AGENTS.md §N` | CMD | TPL | HOOK | SCR | INS | ファイル数 | うち `M46-RESEARCH-01` 自身 | CMD・TPL・HOOK・SCR の参照元（件数） |
|---|---|---|---|---|---|---|---|---|---|---|
| §1 | 1 | 1 | 0 | 0 | 0 | 0 | 2 | 2 | 1 | —（INS: `phase4-overview.md`、`M46-RESEARCH-01`） |
| §2 | 3 | 2 | 0 | 0 | 0 | 0 | 5 | 3 | 1 | —（INS: `M28-03`(3)、`M44-01`(1)、`M46-RESEARCH-01`(1)） |
| §3 | 1 | 1 | 0 | 0 | 0 | 0 | 2 | 2 | 1 | —（INS: `M34-overview.md`、`M46-RESEARCH-01`） |
| §4 | 51 | 1 | 0 | 0 | 0 | 8 | 44 | 31 | 1 | `check-doc-refs.sh`(1) ／ `check-enum-sync.sh`(1) ／ `check-import-order.sh`(6) |
| §5 | 26 | 7 | 0 | 0 | 0 | 0 | 33 | 21 | 5 | — |
| §6 | 59 | 4 | 0 | 0 | 0 | 1 | 62 | 32 | 2 | `check-migration-license.sh`(1) |
| §7 | 15 | 7 | 8 | 0 | 4 | 1 | 9 | 16 | 1 | `cleanup_docs.md`(2) ／ `implement_plan.md`(1) ／ `implement_plan_full.md`(1) ／ `incorporate_plan.md`(1) ／ `retrospective-digest-update.md`(1) ／ `sync_codex_config.md`(2) ／ `git-integrate-guard.sh`(2) ／ `pre-push-guard.sh`(2) ／ `make-public-snapshot.sh`(1) |
| §8 | 261 | 10 | 5 | 3 | 0 | 3 | 260 | 126 | 5 | `implement_plan.md`(1) ／ `implement_plan_full.md`(2) ／ `incorporate_plan.md`(2) ／ `M{N}-RESEARCH-{NN}-{slug}.template.md`(2) ／ `M{N}-{NN}-{slug}.template.md`(1) ／ `check-dist-readme.sh`(1) ／ `check-progress-log-index.sh`(2) |
| §9 | 159 | 3 | 5 | 3 | 0 | 2 | 152 | 113 | 1 | `design_handover_report.md`(1) ／ `implement_plan_full.md`(2) ／ `incorporate_plan.md`(1) ／ `review_plan.md`(1) ／ `M{N}-{NN}-data-review-checklist.template.md`(1) ／ `M{N}-{NN}-data.template.md`(1) ／ `M{N}-{NN}-{slug}.template.md`(1) ／ `check-doc-inventory.sh`(1) ／ `check-stop-discipline.sh`(1) |
| §10 | 59 | 6 | 1 | 0 | 8 | 4 | 52 | 48 | 1 | `sync_codex_config.md`(1) ／ `git-integrate-guard.sh`(2) ／ `merge-state-check.sh`(2) ／ `post-edit-check.sh`(1) ／ `pre-push-guard.sh`(2) ／ `stop-test.sh`(1) ／ `check-doc-inventory.sh`(2) ／ `check-import-order.sh`(1) ／ `check-third-party-attribution.sh`(1) |
| §10.X | 47 | 0 | 0 | 2 | 0 | 3 | 42 | 25 | 0 | `CHANGE-{num}-notification.template.md`(2) ／ `audit-resource-scan.sh`(1) ／ `check-browser-storage-keys.sh`(2) |
| §10.Y | 11 | 1 | 0 | 0 | 0 | 2 | 10 | 9 | 0 | `check-doc-inventory.sh`(1) ／ `check-md-emphasis.sh`(1) |
| §11 | 19 | 5 | 0 | 0 | 0 | 0 | 24 | 18 | 4 | — |
| §12 | 1 | 1 | 0 | 0 | 0 | 1 | 1 | 2 | 1 | `check-doc-refs.sh`(1) |
| §13 | 0 | 1 | 0 | 0 | 0 | 0 | 1 | 1 | 1 | — |

INS の参照元ファイル名の全列挙は §8（付録 A）の `a3.py` 出力にある。

##### 2.3 `AGENTS.md` の節（見出し語での参照・fixed-string）

選んだ語と件数（5 領域・`a3.py` の `WORDS`）。**語の一致は参照とは限らない**（下の注）。

| 節 | 語 | 件数 | 参照元（件数） |
|---|---|---|---|
| §1 | 「プロジェクト概要」 | 0 | 5 領域に無し |
| §2 | 「技術スタック」 | 8 | `research_plan.md`(3) ／ `M28-03`(4) ／ `M28-overview`(1) |
| §3 | 「ディレクトリ構成」 | 2 | `M21-01`(1) ／ `M34-overview`(1) |
| §4 | 「コーディング規約」 | 4 | `cleanup_docs.md`(2) ／ `implement_plan_full.md`(1) ／ `review_plan.md`(1) |
| §5 | 「テスト規約」 | 6 | `M20-01`(1) ／ `M20-02`(1) ／ `M24-09c`(3) ／ `M24-09d`(1) |
| §6 | 「依存ライブラリ追加ポリシー」 | 2 | `M26-01`(1) ／ `M28-03`(1) |
| §7 | 「コミット規約」 | 2 | `M24-09d`(1) ／ `M28-03`(1) |
| §8 | 「設計書との関係」 | 3 | `M24-09d` ／ `M26-01` ／ `M28-01`（各 1） |
| §8 | 「常設の機械検査」 | 2 | `IMPROVE-01`(1) ／ `M38-03`(1) |
| §9 | 「協同方針」 | 0 | 5 領域に無し |
| §9 | 「停止規律」 | 26 | `design_handover_report.md`(2) ／ `implement_plan_full.md`(3) ／ `incorporate_plan.md`(3) ／ `review_plan.md`(3) ／ `check-doc-inventory.sh`(1) ／ `check-stop-discipline.sh`(9) ／ INS 4 本(5) |
| §9 | 「Plan Mode の活用」 | 0 | 5 領域に無し |
| §10 | 「禁止事項」 | 18 | CMD 10 本(12) ／ INS 5 本(6)。**CMD 側の多くは各コマンド自身の `## 禁止事項` 見出し**（例 `cleanup_docs.md` L408「## 権限境界・禁止事項」） |
| §10.X | 「ブラウザストレージの許容範囲」 | 2 | `M37-02`(1) ／ `M40-02`(1) |
| §10.Y | 「ファイル新設」 | 0 | 5 領域に無し |
| §11 | 「実行環境・コマンド」 | 1 | `M28-03`(1) |
| §12 | 「参照ドキュメント」 | 140 | INS 137 ／ TPL 2 ／ CMD 1。**INS 側は各指示書自身の「参照ドキュメント」節見出し**（例 `M46-RESEARCH-01` L259「## 7. 参照ドキュメント」） |
| §13 | 「Codex 固有の補足」 | 1 | `sync_codex_config.md` L42 |

##### 2.4 `docs/process/rules-*.md`（ファイル名・節の見出し語）

| ファイル | 語 | 件数 | 参照元 |
|---|---|---|---|
| `rules-commands-and-env.md` | 「rules-commands-and-env」 | 1 | `M44-01-screen-quality-mock.md` L91 |
| 〃 | 「開発時に頻用するコマンド」「参照系コマンドの事前許可」 | 0 / 0 | 5 領域に無し |
| `rules-dependency-policy.md` | 「rules-dependency-policy」 | 0 | 5 領域に無し |
| 〃 | 「許可ライセンス」 | 1 | `M34-overview.md` |
| 〃 | 「禁止ライセンス」 | 4 | `M22-RESEARCH-01`(1) ／ `M34-overview`(1) ／ `M40-01`(2) |
| `rules-machine-checks.md` | 「rules-machine-checks」 | 1 | `M46-RESEARCH-01` L120（本調査の指示書自身） |
| （3 本まとめ） | `rules-*.md`（glob 記法） | — | `scripts/check-doc-refs.sh` L165・L170・L177（走査対象に `find docs/process -maxdepth 1 -name 'rules-*.md'` を入れる）／ `scripts/public-snapshot-manifest.txt` L91 ／ `M46-overview.md` L19 ／ `M46-RESEARCH-01`（6 行） |

（「マイグレーション」「条件付き」「追加ルール」は一般語のため語検索に使っていない。）
各 `rules-*.md` は `AGENTS.md` の §6 / §8 / §11 から「本文」として指されている（`AGENTS.md` L175・L226・L388）。§2.2 の §6・§8・§11 の件数はこのポインタ経由の参照を含む（ファイル名を書かない参照）。

##### 2.5 `docs/instructions/templates/`（ファイル名・特徴語）

| テンプレート | 語 | 件数 | 参照元（templates/ の外） | 参照元（templates/ の中） |
|---|---|---|---|---|
| `M{N}-{NN}-{slug}` | 「M{N}-{NN}-{slug}.template」 | 4 | `check-completion-report-md-emphasis.sh` L83（`TEMPLATE_FILE=` として走査対象）／ `check-doc-refs.sh` L34（「プレースホルダ記法は検出しない」の例） | `README.md` ／ `M{N}-{NN}-data.template.md` |
| 〃 | 「指示書テンプレート」 | 9 | `implement_plan.md`(1) ／ `implement_plan_full.md`(1) ／ `check-completion-report-md-emphasis.sh`(6) ／ `check-progress-log-index.sh`(1) | — |
| `M{N}-{NN}-review-checklist` | 「M{N}-{NN}-review-checklist」 | 4 | 無し | `README.md`(3) ／ `data-review-checklist`(1) |
| `M{N}-overview` | 「M{N}-overview.template」 | 1 | 無し | `README.md` |
| `phase{N}-overview` | 「phase{N}-overview.template」 | 1 | 無し | `README.md` |
| `M{N}-RESEARCH-{NN}-{slug}` | 「M{N}-RESEARCH-{NN}-{slug}」 | 4 | `M21-RESEARCH-01-gamepad-poc.md`(1) | `README.md`(3) |
| `CHANGE-{num}-notification` | 「CHANGE-{num}-notification」 | 5 | 無し | `README.md`(3) ／ 自身(1) ／ `change-report`(1) |
| `change-report-{num}` | 「change-report-{num}」 | 4 | 無し | `README.md`(3) ／ `CHANGE-notification`(1) |
| `M{N}-{NN}-data` | 「M{N}-{NN}-data.template」 | 1 | 無し | `data-review-checklist` L5 |
| `M{N}-{NN}-data-review-checklist` | 「data-review-checklist」 | 0 | 無し | 無し |
| `README.md` | 「templates/README」 | 2 | `next_milestone_kit.md`(1) ／ `next_phase_kit.md`(1) | — |
| （ディレクトリ） | 「docs/instructions/templates」 | 40 | `next_milestone_kit.md`(12) ／ `next_phase_kit.md`(12) ／ `generate-template-zip.sh`(5) ／ `generate-docs-map.sh`(4) ／ `check-completion-report-md-emphasis.sh`(1) ／ `M26-02`(1) ／ `M46-RESEARCH-01`(4) | `README.md`(1) |

「無し」＝CMD・HOOK・SCR・INS の 4 領域を上表の語で fixed-string 検索して 0 件。

---

#### 3. A-2 / A-4 作業の種類と表

##### 3.1 作業の種類（出発点 9 種 ＋ 追加 3 種）

| # | 種類 | 追加理由 |
|---|---|---|
| 1 | 設計卓：指示書・チェックリストを書く | — |
| 2 | 設計卓：受理・台帳・ボード（起動キット生成を含む） | — |
| 3 | 設計卓：CHANGE と設計書の改訂 | — |
| 4 | 製造：実装 | — |
| 5 | 製造：RESEARCH | — |
| 6 | レビュー | — |
| 7 | 取り込み（レビュー指摘の取り込み＝`/incorporate_plan`） | — |
| 8 | リリース | — |
| 9 | 改善レーン（検査・コマンドの変更） | — |
| **10** | **Git の取り込み（`fetch` / `pull` / `merge`）** | `AGENTS.md` §7 が「取り込み系の `git fetch` / `git pull` / `git merge`」を別の許可範囲として定め、`.claude/hooks/git-integrate-guard.sh` がそれを強制する。語「取り込み」が (7) と別の意味で使われているため分けた |
| **11** | **全作業共通（毎ターン全文が載る）** | `CLAUDE.md` L10「起動時に `AGENTS.md` の全文が展開されて読み込まれる」／ `rules-machine-checks.md` L13「`AGENTS.md` は毎ターン全文が文脈に載る」。**`AGENTS.md` の全節がこの種類に入る**（下表では個別に書かない） |
| **12** | **資料の保守（docs 整理・派生資料）** | `cleanup_docs.md`・`retrospective-digest-update.md` が §7 を引いており、どちらも (1)〜(9) のどれとも名乗っていない（`cleanup_docs` の description「ドキュメント整理担当」） |

##### 3.2 `AGENTS.md`

| 節 | 行数 | 作業の種類 | 証拠（参照元 ＋ 逐語） | 参照件数（§N 形・5 領域計） |
|---|---|---|---|---|
| §1 | 18 | (1) ／ (5) | `phase4-overview.md` L414「`CLAUDE.md` §1 は「M13〜M23」と書いているが」／ `M46-RESEARCH-01` L151「`AGENTS.md` の §1〜§13」 | 2 |
| §2 | 34 | (4) ／ (1) | `M28-03` L48「\| `CLAUDE.md` §2 \| **「Go 1.26.2 以上」** \|」／ `M44-01` L106「`lucide-react`（`AGENTS.md` §2）」 | 5 |
| §3 | 40 | (1) | `M34-overview.md` L167「本プロジェクトは `internal/infra/netutil` を持つ（`CLAUDE.md` §3）」 | 2 |
| §4 | 34 | (4) ／ (6) ／ (9) | `check-import-order.sh` L5「`CLAUDE.md` §4 TypeScript が定める import の並び順」／ `check-enum-sync.sh` L4 ／ `review_plan.md` L186「（コーディング規約準拠、命名、ライブラリ選択、セキュリティ等）」／ INS 44 件（例 `M27-01`・`M37-03`） | 52 |
| §5 | 21 | (4) ／ (5) | `M24-09c` L10「`CLAUDE.md` §5（テスト規約）」・L132「E2E の専用ポート 47390 / 5273 … `CLAUDE.md` §5」／ `M14-RESEARCH-03` L195「\| CLAUDE.md \| §5 / §7 / §8 / §10 \|」 | 33 |
| §6 | 9 | (4) ／ (5) ／ (8) ／ (9) | `M36-02` L201「新しい依存を提案せずに入れること \| **`CLAUDE.md` §6**」／ `M22-RESEARCH-01`（2 件）／ `IMPROVE-01` L83「新規依存追加は開発者への提案が要る（`CLAUDE.md` §6）」／ `check-migration-license.sh` L63 | 63 |
| §7 | 17 | (4) ／ (6) ／ (7) ／ (8) ／ (9) ／ (10) ／ (12) | `implement_plan.md` L316「直接行える Git 操作は コミット系のみ … （CLAUDE.md §7）」／ `incorporate_plan.md` L269（同文）／ `git-integrate-guard.sh` L24「正本: docs/process/remote-ops.md §6.3 / AGENTS.md §7・§10」／ `make-public-snapshot.sh` L206「公開リポジトリへの反映は開発者の手番(CLAUDE.md §7」／ `sync_codex_config.md` L49「`AGENTS.md` の §7 Git・§10 危険操作」／ `cleanup_docs.md` L412「チェックポイントコミット … (`AGENTS.md` §7」／ `retrospective-digest-update.md` L20 | 22 |
| §8 | 34 | (1) ／ (4) ／ (5) ／ (7) ／ (8) ／ (9) | `implement_plan.md` L291「`progress-log.md` の末尾へ 索引行を追記する（`CLAUDE.md` §8」／ `incorporate_plan.md` L240 ／ `M{N}-RESEARCH-{NN}-{slug}.template.md` L42「progress-log.md への索引行の追記（`CLAUDE.md` §8 の常設要求）」／ `M{N}-{NN}-{slug}.template.md` L540 ／ `check-progress-log-index.sh` L44 ／ `check-dist-readme.sh` L23「CLAUDE.md §8 の常設検査の表」／ INS 260 件 | 271 |
| §9 | 62 | (1) ／ (2) ／ (4) ／ (6) ／ (7) ／ (9) | `design_handover_report.md` L133「原稿を残せば停止規律を満たす（`CLAUDE.md` §9）」／ `implement_plan_full.md` L158「CLAUDE.md §9 で Plan Mode 必須の指示書があるため」／ `review_plan.md` L234「## 停止規律（往復上限と未解消項目の扱い）」／ `M{N}-{NN}-{slug}.template.md` L88「必須化基準は Playbook §8 / CLAUDE.md §9」／ `check-stop-discipline.sh` L40「停止規律の在中は AGENTS.md §9 で見る」／ 本文 L275「\| **設計卓** \| `docs/handover/followup-backlog.md` **§J 停止時記録**へ直接書く」 | 162 |
| §10（本体） | 51（X・Y 込み 85） | (4) ／ (8) ／ (9) ／ (10) | `git-integrate-guard.sh` L167「(AGENTS.md §7/§10、docs/process/remote-ops.md §6.3)」／ `merge-state-check.sh` L8「正本: docs/process/remote-ops.md §6.3 / AGENTS.md §10」／ `pre-push-guard.sh` L13 ／ `check-doc-inventory.sh` L12「ルール本体は CLAUDE.md §10 と playbook §4.25」／ `check-third-party-attribution.sh` L50「(CLAUDE.md §10＝法務の自己判断禁止)」／ INS 52 件（例 `M26-04`・`M40-01`） | 65 |
| §10.X | 11 | (3) ／ (4) ／ (9) | `CHANGE-{num}-notification.template.md` L48「`CLAUDE.md` §10.X は「台帳に未記載の UI 状態は CHANGE 通知書経由で台帳へ追記してから使う」」／ `check-browser-storage-keys.sh` L4 ／ `audit-resource-scan.sh` L134「新キーは CLAUDE.md §10.X と突合」／ INS 42 件（例 `M24-04`・`M40-02`） | 47 |
| §10.Y | 23 | (2) ／ (4) ／ (9) | `check-doc-inventory.sh` L79「引き継ぎは docs/handover へ(AGENTS.md §10.Y)」／ `check-md-emphasis.sh` L160 ／ 本文 L362「本表への登録は設計伝達レポート §4 へ候補を書き、設計卓が畳む」／ INS 10 件（例 `M24-09a`） | 12 |
| §11 | 15 | (4) ／ (5) | `M28-02b` L255「E2E の絞り込みは `make e2e-only P=<パターン>` を使うこと … （`CLAUDE.md` §11。`D-599`）」／ `M24-09a` L135「`pnpm` を使うこと（`CLAUDE.md` §11」／ `M46-RESEARCH-01`（4 件） | 24 |
| §12 | 22 | (5) ／ (9) | `check-doc-refs.sh` L6「実例: CLAUDE.md §12 の HANDOVER-001 が …」／ `M46-RESEARCH-01`（1 件） | 2 |
| §13 | 21 | (5) ／ (9) | `M46-RESEARCH-01` L151（範囲 `§1〜§13` の展開 1 件のみ）／ 見出し語「Codex 固有の補足」が `sync_codex_config.md` L42 | 1 |

（全節に (11) が加わる。§3.1 参照。）

##### 3.3 `docs/process/rules-*.md`

| ファイル / 節 | 行数 | 作業の種類 | 証拠 | 参照件数（ファイル名） |
|---|---|---|---|---|
| `rules-commands-and-env.md`（ファイル） | 59 | (4) ／ (9) | 本文 L9「★いつ読むか \| サーバやテストを起動する前・E2E を絞り込む前 … パッケージを操作する前」／ `M44-01` L91「\| `docs/process/rules-commands-and-env.md` \| 起動・ビルドの節 \| 開発サーバの起動 \|」／ `check-doc-refs.sh` L165（走査対象） | 1（＋ §11 経由 24） |
| 〃 開発時に頻用するコマンド | 31 | (4) | 同上（節名での参照は 0 件） | 0 |
| 〃 マイグレーション | 4 | `確認不能`（節名・節番号とも参照 0 件。一般語のため語検索もしていない） | — | 0 |
| 〃 参照系コマンドの事前許可 | 7 | `確認不能`（節名・節番号とも参照 0 件） | 本文 L55「承認プロンプトが続く場合は … `/fewer-permission-prompts` スキルを実行」 | 0 |
| `rules-dependency-policy.md`（ファイル） | 51 | (4) ／ (8) | 本文 L9「依存を足す・版を固定する … 前」／ §6 経由の参照 `M36-02` L201 ／ `check-doc-refs.sh` L165（走査対象） | 0（＋ §6 経由 63） |
| 〃 許可ライセンス | 4 | (1) | `M34-overview.md` に語「許可ライセンス」1 件 | 語 1 |
| 〃 禁止ライセンス | 12 | (1) ／ (4) ／ (5) | `M22-RESEARCH-01`・`M34-overview`・`M40-01` に語「禁止ライセンス」計 4 件 | 語 4 |
| 〃 条件付き | 4 | `確認不能`（参照 0 件） | — | 0 |
| 〃 追加ルール | 12 | (4) | §6 経由（本文 L42「新規依存追加は必ず開発者に提案してから進める」と INS の「`CLAUDE.md` §6。止めて報告する」が同一規則） | 0 |
| `rules-machine-checks.md`（ファイル） | 56 | (5) ／ (9) ／ (4) | 本文 L9「検査を回す前・新しい検査を足す前」／ `M46-RESEARCH-01` L120 ／ `check-doc-refs.sh` L165（走査対象）／ §8 経由の参照 | 1（本調査の指示書のみ）（＋ §8 経由 271） |

##### 3.4 `docs/instructions/templates/`

| テンプレート | 行数 | 作業の種類 | 証拠 | 参照件数（templates/ 外） |
|---|---|---|---|---|
| `M{N}-{NN}-{slug}` | 583 | (1) ／ (4) ／ (9) | README「サブマイルストーン製造指示書」／ `implement_plan.md` L293「指示書テンプレートの記入指針（D-191）にも同じ要求はある」／ `check-completion-report-md-emphasis.sh` L83 `TEMPLATE_FILE=` | 3 ファイル（語 2 種計 13 件のうち外 11） |
| `M{N}-{NN}-review-checklist` | 168 | (1) ／ (6) | README「レビューチェックリスト(指示書と 1:1)」 | 0 |
| `M{N}-overview` | 126 | (1) | README「マイルストーン概要(各サブの上位)」 | 0 |
| `phase{N}-overview` | 90 | (1) | README「フェーズ概要」 | 0 |
| `M{N}-RESEARCH-{NN}-{slug}` | 176 | (1) ／ (5) | README「read-only 調査指示書」／ `M21-RESEARCH-01` に名前 1 件 | 1 |
| `CHANGE-{num}-notification` | 70 | (3) | README「設計変更通知書(CHANGE 三点セット1枚目)」 | 0 |
| `change-report-{num}` | 58 | (3) | README「CHANGE 反映レポート(三点セット3枚目)」 | 0 |
| `M{N}-{NN}-data` | 314 | `確認不能`（README に行が無く、外からの参照 0 件。`data-review-checklist` L5 から 1 件） | — | 0 |
| `M{N}-{NN}-data-review-checklist` | 227 | `確認不能`（README に行が無く、参照 0 件） | — | 0 |
| `README.md` | 51 | (1) ／ (2) | `next_milestone_kit.md` L296「設計テンプレ集(テンプレ実体の直読・2 箇所・必須・欠落時は復元)」／ `next_phase_kit.md` | 2 |

##### 3.5 作業の種類ごとの節の数（1 節が複数の種類に入るため合計は節数と一致しない）

対象＝§3.2 の 15 行 ＋ §3.3 の 3 ファイル ＋ §3.4 の 10 ファイル（計 28。rules の小節行は数えない）。(11) は `AGENTS.md` 15 行すべて。

| 種類 | 数 | 該当 |
|---|---|---|
| (1) | 11 | AG §1・§2・§3・§8・§9 ／ T slug・review-checklist・M-overview・phase-overview・RESEARCH・README ／ （rules なし） |
| (2) | 3 | AG §9・§10.Y ／ T README |
| (3) | 3 | AG §10.X ／ T CHANGE-notification・change-report |
| (4) | 15 | AG §2・§4・§5・§6・§7・§8・§9・§10・§10.X・§10.Y・§11 ／ R commands-and-env・dependency-policy・machine-checks ／ T slug |
| (5) | 9 | AG §1・§5・§6・§8・§11・§12・§13 ／ R machine-checks ／ T RESEARCH |
| (6) | 4 | AG §4・§7・§9 ／ T review-checklist |
| (7) | 3 | AG §7・§8・§9 |
| (8) | 5 | AG §6・§7・§8・§10 ／ R dependency-policy |
| (9) | 14 | AG §4・§6・§7・§8・§9・§10・§10.X・§10.Y・§12・§13 ／ R 3 本 ／ T slug |
| (10) | 2 | AG §7・§10 |
| (11) | 15 | AG 全 15 行 |
| (12) | 1 | AG §7 |
| `確認不能` | 2 | T data・data-review-checklist |

##### 3.6 参照 0 件の節

| 対象 | 0 件の節 | 探した場所と語 |
|---|---|---|
| `AGENTS.md`（§N 形・5 領域計） | **無し**。ただし **§13 は本調査の指示書 `M46-RESEARCH-01` の 1 件のみ**（除けば 0） | 0.3 の正規表現・CMD/TPL/HOOK/SCR/INS |
| `AGENTS.md`（CMD・TPL・HOOK・SCR の 4 領域に限る） | **§1・§2・§3・§5・§11・§13**（INS からのみ引かれる） | 同上 |
| `AGENTS.md`（見出し語） | §1「プロジェクト概要」／ §9「協同方針」「Plan Mode の活用」／ §10.Y「ファイル新設」 | 5 領域・fixed-string |
| `rules-*.md`（ファイル名） | `rules-dependency-policy.md`（0）。`rules-machine-checks.md` は本調査の指示書のみ | 5 領域・「rules-dependency-policy」「rules-machine-checks」 |
| `rules-*.md`（小節名） | 開発時に頻用するコマンド ／ 参照系コマンドの事前許可（語 0）。マイグレーション ／ 条件付き ／ 追加ルールは語検索していない | 5 領域・fixed-string |
| テンプレート（templates/ の外から） | `M{N}-{NN}-review-checklist` ／ `M{N}-overview` ／ `phase{N}-overview` ／ `CHANGE-{num}-notification` ／ `change-report-{num}` ／ `M{N}-{NN}-data` ／ `M{N}-{NN}-data-review-checklist`（7 本）。ただし 7 本とも `next_milestone_kit` / `next_phase_kit` / `generate-template-zip.sh` の**ディレクトリ単位**の参照（`docs/instructions/templates/` 計 40 件）には含まれる | CMD/HOOK/SCR/INS・§2.5 の語 |
| テンプレート（templates/ の中を含めても） | `M{N}-{NN}-data-review-checklist`（語「data-review-checklist」0 件） | 5 領域 |

---

#### 4. A-5 規約強制テスト・検査と playbook の節

根拠の型: 「F→P」＝ファイル側に playbook の節参照の逐語がある ／ 「P」＝playbook 本文にファイル名（拡張子を除く語）が出現する行（行番号 → その行が属する直近の見出し）。スクリプト＝0.5。

##### 4.1 `scripts/check-*.sh`（20 本）

| スクリプト | `rules-machine-checks.md` の表 | F→P（逐語） | P（playbook 行 → 節） | 対応する playbook の節 |
|---|---|---|---|---|
| `check-artifact-integrity.sh` | 在る | 無し（「playbook」の語 0） | L1334 → §4.62.3「常設検査は 6 本」 | §4.62.3（一覧に載るのみ） |
| `check-browser-storage-keys.sh` | 在る | 無し（0） | L1341 → §4.62.3（「標準セットへ入れない」） | §4.62.3（除外の記述のみ）。規則そのものの節は無し（playbook に「ブラウザストレージ」「localStorage」0 行） |
| `check-completion-report-md-emphasis.sh` | 在る | 無し（0） | 無し | **対応する節が無い**（playbook に「check-completion-report-md-emphasis」0 行） |
| `check-derived-docs.sh` | 在る | L19「★2026-08-11 playbook 全面監査の是正。」（節番号なし） | 無し | **対応する節が無い**（「check-derived-docs」0 行。語「派生資料」は §4.68 に 1 行） |
| `check-dist-readme.sh` | 在る | 無し（0） | 無し | **対応する節が無い**（「check-dist-readme」0 行。語「dist-readme」は §4.69 に 1 行） |
| `check-doc-inventory.sh` | 在る | L12・L316「playbook §4.25」 | L56 → 更新履歴 ／ L1089 → §4.25 内「作る前の 3 段」／ L1104 → §4.25 内「★「参照されているか」で生死を判定しない」 | **§4.25**（F→P・P 一致） |
| `check-doc-refs.sh` | 在る | 無し（0） | L1172 → §4.27 ／ L1337 → §4.62.3 ／ L1546・L1550 → §4.55「参照先を書いたら、そこに記述が在ることを確かめる」 | §4.55 ／ §4.27 ／ §4.62.3 |
| `check-enum-sync.sh` | 在る | 無し（0） | L509 → §4.8「列挙定数の即時同期原則」（「**機構**: `bash scripts/check-enum-sync.sh`」） | **§4.8** |
| `check-followup-backlog.sh` | 在る | 無し（0） | 無し | **対応する節が無い**（「check-followup-backlog」0 行） |
| `check-import-order.sh` | 在る | 無し（0。参照は `CLAUDE.md` §4 のみ） | 無し | **対応する節が無い**（「check-import-order」「import 順」「import順」0 行） |
| `check-instruction-format.sh` | 在る | L10・L51・L86・L87・L355「playbook §4.1」／ L369「playbook §4.2」 | L30・L32 → 更新履歴 ／ L336 → §4.1「禁則表現リスト」／ L1336 → §4.62.3 ／ L1683 → §4.49 ／ L2867 → §12.A-1 | **§4.1**・**§4.2**（F→P）／ §4.49 ／ §12.A-1 ／ §4.62.3 |
| `check-manual-images.sh` | 在る | 無し（0） | 無し | **対応する節が無い**（「check-manual-images」「manual/images」0 行） |
| `check-md-emphasis.sh` | 在る | 無し（0） | L1335 → §4.62.3 ／ L1345・L1353 → §4.62.4「強調記号の直後に全角括弧を置かない」 | **§4.62.4** |
| `check-migration-license.sh` | **無い** | 無し（0） | 無し | **対応する節が無い**（「check-migration-license」「ライセンス」0 行） |
| `check-progress-log-index.sh` | 在る | 無し（0） | L1339 → §4.62.3 ／ L2770 → §11.2「progress-log への索引行の構成」 | **§11.2** |
| `check-public-snapshot.sh` | **無い** | 無し（0） | 無し | **対応する節が無い**（「check-public-snapshot」「public-snapshot」「公開スナップショット」0 行） |
| `check-release-archive.sh` | 在る | 無し（0） | 無し | **対応する節が無い**（「check-release-archive」「release-targets」「配布アーカイブ」0 行） |
| `check-release-extraneous.sh` | 在る | 無し（0） | 無し | **対応する節が無い**（「check-release-extraneous」ほか同上 0 行） |
| `check-stop-discipline.sh` | 在る | L92・L159・L203「playbook §16.4.1」 | L938 → §4.20 ／ L1338 → §4.62.3 ／ L3268 → §16.4.1「修正の流れ」 | **§16.4.1**（F→P・P 一致）／ §4.20 |
| `check-third-party-attribution.sh` | 在る | 無し（0） | 無し | **対応する節が無い**（「check-third-party-attribution」「REUSE.toml」「ライセンス」0 行） |

##### 4.2 `rules-machine-checks.md` の検査表との突合

| 事実 | 内容 |
|---|---|
| 表の行数 | 19 行（L22〜L40）。うち `check-*.sh` 18 本 ＋ `generate-release-notes.sh`（生成器）1 本 |
| 表に載っているが実在しないもの | **無し**（表中の `scripts/*.sh` 20 種〔本文中の `release-targets.sh` を含む〕を `[ -f ]` で確認、全部 OK） |
| `check-*.sh` で表に載っていないもの | `check-migration-license.sh` ／ `check-public-snapshot.sh`（`grep -c "scripts/<名前>" rules-machine-checks.md` が 0） |
| 表の本数の記述 | `AGENTS.md` L226「検査表（19 本）」／ `rules-machine-checks.md` L13「検査表は 18 行あり」／ 実数 19 行 |
| playbook 側の本数 | §4.62.3 見出し「常設検査は 6 本」（L1330。artifact-integrity・md-emphasis・instruction-format・doc-refs・stop-discipline・progress-log-index） |

##### 4.3 規約強制テスト

探した語・方法は 0.6。規約（i18n キー・語の統一・queryKey・列挙の同期・import 境界・ストレージキー・import 順）を強制しているテストとして読めたもの:

| テスト | 強制している規則（ファイル先頭コメントの逐語） | F→P | P（playbook 行 → 節） | 対応する playbook の節 |
|---|---|---|---|---|
| `web/src/locales/locales.test.ts` | 「ja↔en のキー集合が一致することを検証する」 | 無し | L715 → §4.13「i18n キー追加指示の書き方」（「`web/src/locales/locales.test.ts` が ja↔en の双方向キー parity を機械強制する」） | **§4.13** |
| `web/src/locales/forbidden-words.test.ts` | 「競合まわりの文言の禁則語検査(M22-04 §4.5・CHANGE-113 §6.1)」 | 無し | 無し | **対応する節が無い**（「forbidden-words」「禁則語」0 行） |
| `web/src/locales/no-japanese-in-en.test.ts` | 「英語ロケールに日本語が残っていないこと」 | 無し | L25 → 更新履歴 ／ L1790 → §4.45「失効記述の走査は…利用者に見える文字列…」 | §4.45 |
| `web/src/locales/composed-en.test.ts` | 「合成後の文字列を英語ロケールで組み立てて走査する」 | 無し | L25 → 更新履歴 ／ L1790 → §4.45 | §4.45 |
| `web/src/locales/retired-words.test.ts` | 「統一は「一度きれいにする」ことではなく「戻らないようにする」こと」 | 無し | L25 → 更新履歴 ／ L854 → §4.18「撤回・確定した論点は「その論点が登場する全箇所」へ波及させる」 | §4.18 |
| `web/src/lib/query-keys.convention.test.ts` | 「queryKey の定義を web/src/lib/query-keys.ts の 1 本へ寄せた … 機械の網を残す」 | 無し | 無し | **対応する節が無い**（「query-keys」0 行。語「queryKey」は §4.16・§4.59・§6.2・§12.0 に計 5 行） |
| `web/src/lib/query-keys.invalidation.test.ts` | 「実物の QueryClient で実際に何に（当たるか）」 | 無し | 無し | **対応する節が無い**（同上） |
| `web/src/constants/label-keys.test.ts` | it「すべてのキーが ja / en の両方で引ける」「*_LABELS は ja.json から導出されている(語を 2 か所に書いていない)」 | 無し | 無し | **対応する節が無い**（「label-keys」0 行） |
| `web/src/features/combo/components/MassPercentInput.convention.test.ts` | 「`D-731` の不変条件 2 … 付けられない形にする」 | 無し | 無し | **対応する節が無い**（「MassPercentInput」0 行） |
| `web/src/features/combo/modifier-flag-labels.sync.test.ts` | 「flag の表示語が Go とフロントで一致していることの機械検査」「`scripts/check-enum-sync.sh` は flags を見ていない」 | 無し | 無し | **対応する節が無い**（「modifier-flag-labels」0 行） |
| `internal/service/comboio/csvcore/enum_sync_test.go` | 「CSV 取込のホワイトリストと model の列挙定数の同期を機械的に押さえる」「scripts/check-enum-sync.sh はここを見ない」 | 無し | 無し | **対応する節が無い**（「enum_sync_test」0 行。語「enum」は §4.8 に 1 行） |
| `internal/aliasnorm/import_boundary_test.go` | 「allowedImporters は internal/aliasnorm を import してよいディレクトリ」 | 無し | 無し | **対応する節が無い**（「import_boundary」0 行） |

- **ストレージキー**: 台帳との一致を強制するテストは見つからなかった（`web/src` の `*.test.ts*` を「check-browser-storage-keys」「STORAGE_KEY」「storage key」で grep → `useColumnVisibility` ／ `GamepadInputNotice` ／ `gamepad-storage` ／ `keyboardRecipeInput` ／ `modalSuppression` ／ `commandMode` ／ `user-rules-storage` の 7 本。いずれも挙動のテスト）。`web/src/lib/browser-storage.test.ts` はヘルパの単体テスト（describe「createLocalStorageHelper」）。強制は `scripts/check-browser-storage-keys.sh` のみ。
- **import 順**: 強制するテストは見つからなかった（同じ grep 語・ファイル名 grep）。強制は `scripts/check-import-order.sh` のみ。
- 規約ではなくデータ不変条件・契約を固定するテストとして名前が当たったが表に入れなかったもの: `*.roster.test.ts` 3 本（seed CSV 全数固定）／ `csv_db_sync_test.go` ／ `head_seed_invariants_test.go` ／ `rules_m1905_test.go` ／ `rush_runtime_invariant_test.go` ／ `m37_05_position_mass_invariant_test.go` ／ `middleware/boundary_test.go`（「CORS / CSRF の境界の契約テスト」）／ `keyboard/excludedKeys.test.ts` ／ `keyboard/judgmentParity.test.ts`（後 2 本は中身未読）。
- テスト 12 本のうち、ファイル側から playbook の節を参照するもの: **0 本**（各ファイルの「playbook」の語 0）。

---

#### 5. A-6 壊れた参照

##### 5.1 `.claude/commands/`（old 除く）・`docs/instructions/templates/` が指す節番号

方法は 0.4。

| 参照先 | 参照数 | 存在しない節番号 |
|---|---|---|
| playbook §N | 53（存在 49 ／ 不在 4） | `§4.x` × 4（`next_milestone_kit.md` L137・L244 ／ `next_phase_kit.md` L161・L246。いずれも「playbook §4.x 等」という**プレースホルダ**の文脈）。このほか `M{N}-{NN}-{slug}.template.md` 等の「playbook §x / arch-patterns §y」は正規表現が数字始まりのみを拾うため対象外（プレースホルダ） |
| `AGENTS.md` / `CLAUDE.md` §N | CMD 19 ＋ TPL 8（§2.2 の CMD・TPL 列の合計） | **無し**（`a3.py` の「存在しない節番号への参照」が空） |
| `web/CLAUDE.md` §N | 2（`CHANGE-{num}-notification.template.md` L47・L49、いずれも §1） | **無し**（`web/CLAUDE.md` の見出し ID＝1 ／ 1.5 ／ 2 ／ 3） |

事実として並べておくもの:
- `M{N}-{NN}-data.template.md` L296・`M{N}-{NN}-data-review-checklist.template.md` L166 は「`CLAUDE.md` §9-2」と書く（`a3.py` は §9 として数えた）。`AGENTS.md` §9「不明点が発生した場合の扱い」の番号付き項目は 1〜4 で、項目 2 は「ハード列に該当しない実装詳細は 自己判断で進めてよい」、項目 3 は「推測で進める場合は「推測:〜と仮定した」と … 明示する」。テンプレ側の文脈は「推測した箇所を設計伝達レポートに全数列挙」。
- `retrospective-digest-update.md` L104「既存 §4.6〜§4.10」「§0.1」は playbook を指す文脈で、いずれも存在する（`a6.py` の正規表現は「playbook」直後でないため拾っていない。目視）。

##### 5.2 `docs/human-notes/model-allocation.md`

| 事実 | 内容 |
|---|---|
| HEAD に在るか | **無い**。`git ls-files \| grep -i model-allocation` → `docs/human-notes/archive/phase3/model-allocation.md` の 1 件のみ（アーカイブ先） |
| 旧パス `docs/human-notes/model-allocation.md` を含む行 | **174 ファイル / 193 行**（`git grep -F -c`） |

領域別（旧パス `docs/human-notes/model-allocation.md` の fixed-string）:

| 領域 | ファイル | 行 |
|---|---|---|
| `docs/instructions/`（直下） | 101 | 111 |
| `docs/instructions/reviews/` | 23 | 25 |
| `docs/instructions/phase1/` | 3 | 3 |
| `docs/instructions/phase2/` | 1 | 1 |
| `docs/handover/` | 12 | 15 |
| `docs/human-notes/` | 21 | 21 |
| `docs/progress/` | 10 | 13 |
| `docs/change-notes/` | 1 | 1 |
| `docs/process/` | 1 | 1 |
| `scripts/` | 1 | 2 |
| `.claude/commands/` | 0 | 0 |
| `docs/instructions/templates/` | 0 | 0 |

- `scripts/generate-docs-map.sh` L219「`if [ -f docs/human-notes/model-allocation.md ]; then`」・L220。HEAD ではこのファイルが無いため条件は偽。
- `docs/process/model-upgrade-ops.md` L27 は「旧正本 `docs/human-notes/model-allocation.md` は … `docs/human-notes/archive/phase3/` へアーカイブした」と書く（アーカイブを述べる行）。
- アーカイブ先パス `human-notes/archive/phase3/model-allocation.md` を含む行: 4 ファイル / 5 行（`docs/handover` 1・`docs/human-notes` 2・`docs/process` 1 ファイル）。
- `.claude/commands/` で語「model-allocation」を含むのは `cleanup_docs.md` L264 の 1 行のみ（`docs/human-notes/` 配下の列挙の中）。

##### 5.3 `playbook-model-allocation-refs` の 3 か所（HEAD）

followup の該当行: `docs/handover/followup-backlog.md` L2726（`grep -n` で該当行のみ取得）。同行が挙げる 3 か所「§7 の L2520 付近・L2543 付近・§19 の資料一覧 L3405 付近」。

| # | followup の位置 | HEAD の行 | 逐語 | 残っているか |
|---|---|---|---|---|
| 1 | §7 L2520 付近 | L2520（§7「モデル配分判断軸」L2491〜） | 「**実モデル名の正本は `docs/human-notes/model-allocation.md`。**」 | **残っている** |
| 2 | §7 L2543 付近 | L2543 | 「**正本は `docs/human-notes/model-allocation.md`。** 役割名の対応＝…」 | **残っている** |
| 3 | §19 L3405 付近 | L3405（§19「関連ドキュメント」L3384〜） | 「\| モデル配分 \| model-allocation.md \| 開発者向けリファレンス(docs/human-notes/ 配下) \|」 | **残っている** |

- playbook で語「model-allocation」を含む行はこのほか L67（更新履歴 2.5.0）と L2898（§12.B-1 のナレッジ常設一覧「…followup-backlog・model-allocation・templates/」）の 2 行。いずれも followup の 3 か所には入っていない。
- `docs/process/20260923-phase5-sorting-first-pass.md` L842 に同スラッグの行（「`playbook-model-allocation-refs` \| EC. `/cleanup_docs` \| R \| RUQW \| 開」）。

---

#### 6. 想定外の発見（事実のみ）

1. `docs/instructions/templates/README.md` の収録表は 7 テンプレで、`M{N}-{NN}-data.template.md`・`M{N}-{NN}-data-review-checklist.template.md` の行が無い。`next_milestone_kit.md` L211 は「各 `*.template.md` + README = 8 件」と書く。実数は `*.template.md` 9 本 ＋ README ＝ 10 件。
2. `rules-machine-checks.md` L13「検査表は 18 行あり」／ `AGENTS.md` L226「検査表（19 本）」／ 実数 19 行。playbook §4.62.3 の見出しは「常設検査は 6 本」。
3. `check-*.sh` 20 本のうち `check-migration-license.sh`・`check-public-snapshot.sh` は `rules-machine-checks.md` の表に無い。
4. `AGENTS.md` 前文 L16 と `cleanup_docs.md` L239 は「節番号 §1〜§12 は凍結」と書き、`AGENTS.md` には §13 が在る。
5. `AGENTS.md` §13 を節番号で引くのは本調査の指示書 `M46-RESEARCH-01` の 1 件（範囲表記の展開）のみ。
6. `rules-dependency-policy.md` をファイル名で引く箇所は 5 領域に 0 件（`AGENTS.md` §6 のポインタ経由のみ）。`rules-machine-checks.md` をファイル名で引くのは本調査の指示書のみ。
7. `AGENTS.md` §10.X を `AGENTS.md §10.X` の形で引く箇所は 0 件（`CLAUDE.md §10.X` 形は 47 件）。
8. 規約強制テスト 12 本（§4.3）のいずれも、ファイル側から playbook の節を参照していない。playbook 側でファイル名が出現するのは `locales.test.ts`（§4.13）・`no-japanese-in-en` / `composed-en`（§4.45）・`retired-words`（§4.18）の 4 本。
9. `M{N}-{NN}-data.template.md`・`data-review-checklist.template.md` の「`CLAUDE.md` §9-2」は、`AGENTS.md` §9 の項目 2（自己判断で進めてよい）を指す番号で、文脈（推測の列挙）は項目 3 の内容（§5.1 参照）。

---

#### 付録 A. `a3.py` の出力（全文）

```text
## AGENTS/CLAUDE §N
§1	CLAUDE=1	AGENTS=1	areas={'INS': 2}	nfiles=2
    M46-RESEARCH-01-rules-and-test-map.md(1), phase4-overview.md(1)
§2	CLAUDE=3	AGENTS=2	areas={'INS': 5}	nfiles=3
    M28-03-toolchain-and-dependency-bump.md(3), M44-01-screen-quality-mock.md(1), M46-RESEARCH-01-rules-and-test-map.md(1)
§3	CLAUDE=1	AGENTS=1	areas={'INS': 2}	nfiles=2
    M34-overview.md(1), M46-RESEARCH-01-rules-and-test-map.md(1)
§4	CLAUDE=51	AGENTS=1	areas={'SCR': 8, 'INS': 44}	nfiles=31
    M14-overview.md(1), M20-01-initial-presets-three.md(2), M22-04-conflict-ux.md(1), M22-overview.md(1), M23-01-trash-as-built-and-superseded-rows.md(2), M23-02-setup-restore-and-permanent-delete.md(1), M23-03-reference-side-exclusion-and-delete-contract.md(1), M23-04-restore-validation.md(1), M23-overview.md(1), M24-07-terminology-and-i18n.md(1), M24-08-querykey-and-carryover.md(1), M27-01-hit-type-and-size-labels.md(3), M27-02a-reachability-save-path-and-selectors.md(2), M27-02b-required-fields-and-strength-display.md(1), M27-overview.md(3), M28-01-official-name-rename.md(3), M28-02a-game-update-schema-and-backend.md(1), M28-overview.md(1), M29-01-vocabulary-and-labels.md(2), M30-04-derived-variants-to-row-end.md(1), M31-02-shared-character-picker.md(1), M35-01-tag-fixes.md(3), M37-03-list-mycombo-trash-fixes.md(4), M37-06-modifier-set-and-display.md(1), M39-overview.md(1), M40-01-attribution-and-declarations.md(1), M40-02-independent-reimplementation.md(2), M46-RESEARCH-01-rules-and-test-map.md(1), check-doc-refs.sh(1), check-enum-sync.sh(1), check-import-order.sh(6)
§5	CLAUDE=26	AGENTS=7	areas={'INS': 33}	nfiles=21
    M14-03f-fourth-wave-seed.md(1), M14-RESEARCH-03-seed-wave-work-inventory.md(1), M23-01-trash-as-built-and-superseded-rows.md(1), M23-02-setup-restore-and-permanent-delete.md(1), M23-03-reference-side-exclusion-and-delete-contract.md(1), M23-04-restore-validation.md(1), M23-05-deleted-row-duplicate-collision.md(1), M23-07-trash-missing-paths.md(1), M23-09-pre-save-duplicate-dialog.md(1), M24-02-filter-tag-character-selection.md(1), M24-08-querykey-and-carryover.md(1), M24-09b-test-assets-and-residual-refactor.md(1), M24-09c-e2e-suite-stabilization.md(8), M24-09d-test-execution-speedup.md(2), M28-02a-game-update-schema-and-backend.md(1), M29-02-io-csv-backup-draft.md(1), M30-01-controller-move-surfacing.md(1), M30-02-controller-selection-and-labels.md(1), M44-overview.md(1), M46-RESEARCH-01-rules-and-test-map.md(5), M46-overview.md(1)
§6	CLAUDE=59	AGENTS=4	areas={'SCR': 1, 'INS': 62}	nfiles=32
    IMPROVE-01-clean-clone-toolchain.md(2), M22-01-auth-skeleton.md(2), M22-02-login-ui-and-user-select.md(1), M22-03-optimistic-locking.md(1), M22-04-conflict-ux.md(1), M22-05-cors-csrf-boundary.md(1), M22-06-connection-qr-code.md(4), M22-08-auth-finishing.md(2), M22-RESEARCH-01-collaboration-baseline.md(2), M22-overview.md(2), M24-02-filter-tag-character-selection.md(1), M24-03-compare-detail-recipe-readability.md(1), M24-04-editor-input-safety.md(1), M24-05-setup-navigation-and-link-ui.md(1), M24-06-import-export-ux.md(1), M24-09a-ci-distribution-and-dependency-audit.md(6), M24-09c-e2e-suite-stabilization.md(4), M24-11-val-c02-check-then-act-race.md(1), M24-12-editor-rebuild.md(1), M24-13-draft-requires-recipe-step.md(1), M26-01-license-inventory-and-three-layer.md(3), M26-overview.md(2), M28-03-toolchain-and-dependency-bump.md(3), M34-01-desktop-port-and-os-split.md(4), M34-02-tray-residency-and-no-console.md(2), M34-overview.md(2), M36-02-release-provenance-and-gate.md(4), M40-01-attribution-and-declarations.md(2), M42-01-safety-net-decision-material.md(1), M44-01-screen-quality-mock.md(1), M46-RESEARCH-01-rules-and-test-map.md(2), check-migration-license.sh(1)
§7	CLAUDE=15	AGENTS=7	areas={'CMD': 8, 'HOOK': 4, 'SCR': 1, 'INS': 9}	nfiles=16
    cleanup_docs.md(2), implement_plan.md(1), implement_plan_full.md(1), incorporate_plan.md(1), retrospective-digest-update.md(1), sync_codex_config.md(2), git-integrate-guard.sh(2), pre-push-guard.sh(2), M14-03f-fourth-wave-seed.md(1), M14-RESEARCH-03-seed-wave-work-inventory.md(1), M24-08-querykey-and-carryover.md(2), M24-09d-test-execution-speedup.md(1), M32-02-usermanual-body.md(2), M37-03-list-mycombo-trash-fixes.md(1), M46-RESEARCH-01-rules-and-test-map.md(1), make-public-snapshot.sh(1)
§8	CLAUDE=261	AGENTS=10	areas={'CMD': 5, 'TPL': 3, 'SCR': 3, 'INS': 260}	nfiles=126
    implement_plan.md(1), implement_plan_full.md(2), incorporate_plan.md(2), IMPROVE-01-clean-clone-toolchain.md(1), M14-03f-fourth-wave-seed.md(3), M14-RESEARCH-03-seed-wave-work-inventory.md(3), M19-overview.md(1), M20-01-initial-presets-three.md(2), M20-02-alias-generation-rules.md(2), M20-03-alias-uniqueness-constraint.md(2), M20-04-preset-management-ui.md(2), M20-05-recipe-cache-wiring.md(2), M20-06-naming-canonicalization.md(2), M20-07-intake-reverse-lookup.md(1), M20-RESEARCH-01-preset-data-reality.md(1), M21-01-gamepad-input-foundation.md(2), M21-02-simultaneous-press-and-chatter.md(2), M21-03-recipe-input-and-readout.md(2), M21-04-controller-complete-input.md(2), M21-05-keyboard-input.md(1), M21-06-command-motion-input.md(1), M21-07-modal-input-suppression.md(3), M21-RESEARCH-01-gamepad-poc.md(2), M22-01-auth-skeleton.md(5), M22-02-login-ui-and-user-select.md(5), M22-03-optimistic-locking.md(4), M22-04-conflict-ux.md(3), M22-05-cors-csrf-boundary.md(2), M22-06-connection-qr-code.md(3), M22-07-alias-dictionary-enrichment.md(3), M22-07b-sa-number-rule-based-lookup.md(1), M22-08-auth-finishing.md(3), M22-RESEARCH-01-collaboration-baseline.md(3), M23-01-trash-as-built-and-superseded-rows.md(3), M23-02-setup-restore-and-permanent-delete.md(2), M23-03-reference-side-exclusion-and-delete-contract.md(2), M23-04-restore-validation.md(3), M23-05-deleted-row-duplicate-collision.md(3), M23-06-trash-columns-and-presentation.md(2), M23-07-trash-missing-paths.md(2), M23-08-delete-server-side-corrections.md(2), M23-09-pre-save-duplicate-dialog.md(2), M23-10-foreign-key-enforcement-root-fix.md(2), M23-RESEARCH-01-trash-and-restore-baseline.md(3), M23-overview.md(1), M24-01-list-navigation-and-default-character.md(3), M24-02-filter-tag-character-selection.md(1), M24-03-compare-detail-recipe-readability.md(1), M24-04-editor-input-safety.md(1), M24-05-setup-navigation-and-link-ui.md(1), M24-06-import-export-ux.md(1), M24-07-terminology-and-i18n.md(2), M24-08-querykey-and-carryover.md(3), M24-09a-ci-distribution-and-dependency-audit.md(3), M24-09c-e2e-suite-stabilization.md(1), M24-09d-test-execution-speedup.md(3), M24-11-val-c02-check-then-act-race.md(1), M24-12-editor-rebuild.md(1), M24-13-draft-requires-recipe-step.md(1), M24-RESEARCH-01-someday-and-carryover-ledger.md(3), M25-RESEARCH-01-phase4-scope-ledger.md(2), M26-01-license-inventory-and-three-layer.md(3), M26-02-public-snapshot-and-license-placement.md(2), M26-03-legal-posture-recheck.md(2), M26-04-security-survey-and-prerelease-scan.md(1), M26-05-wizard-lan-consent-parity.md(2), M27-01-hit-type-and-size-labels.md(2), M27-02a-reachability-save-path-and-selectors.md(2), M27-02b-required-fields-and-strength-display.md(2), M27-03-list-and-detail.md(2), M28-01-official-name-rename.md(3), M28-02a-game-update-schema-and-backend.md(2), M28-02b-game-update-impact-screen.md(2), M28-03-toolchain-and-dependency-bump.md(3), M28-04-move-code-and-command-corrections.md(2), M29-01-vocabulary-and-labels.md(2), M29-02-io-csv-backup-draft.md(2), M30-01-controller-move-surfacing.md(2), M30-02-controller-selection-and-labels.md(2), M30-03-special-family-code-anywhere.md(2), M30-04-derived-variants-to-row-end.md(3), M30-05-family-label-strength-word.md(1), M31-01-setplay-punish-and-oki.md(2), M31-02-shared-character-picker.md(2), M31-03-combo-list-columns-and-row-link.md(1), M31-04-drive-reversal-punish.md(2), M31-05-custom-states-placement-expansion.md(2), M31-06-setup-only-input-exclusion.md(1), M32-01-usermanual-shell-and-readme.md(4), M32-02-usermanual-body.md(2), M32-03-usermanual-revision-after-m37.md(2), M33-01-freeze-and-survey.md(1), M33-02-generate-and-verify-groups.md(3), M33-03-guards-docs-and-migration-path.md(2), M34-01-desktop-port-and-os-split.md(1), M34-02-tray-residency-and-no-console.md(1), M35-01-tag-fixes.md(2), M35-02-ryu-axe-kick-code-fix.md(2), M35-03-rush-original-move-code-typo.md(1), M36-01-release-archive-and-checksums.md(4), M36-02-release-provenance-and-gate.md(3), M37-01-carry-distance-three-way-input.md(1), M37-02-virtual-controller-vertical.md(3), M37-03-list-mycombo-trash-fixes.md(2), M37-04-punish-candidate-first-hit-startup.md(2), M37-05-position-mass-null-invariant.md(3), M37-06-modifier-set-and-display.md(3), M37-07-starter-meaty-key.md(3), M37-RESEARCH-01-request-batch-survey.md(2), M38-01-combo-editor-required-and-domain.md(1), M38-02-moves-grid-hide-and-rename.md(2), M38-03-manual-images-and-macos-naming.md(10), M38-overview.md(2), M39-01-startup-basis-invariant-fix.md(2), M39-02-rush-variant-invariant-fix.md(2), M40-01-attribution-and-declarations.md(3), M40-02-independent-reimplementation.md(2), M41-RESEARCH-01-staleness-check.md(3), M42-01-safety-net-decision-material.md(1), M44-01-screen-quality-mock.md(1), M46-RESEARCH-01-rules-and-test-map.md(5), phase4-overview.md(1), M{N}-RESEARCH-{NN}-{slug}.template.md(2), M{N}-{NN}-{slug}.template.md(1), check-dist-readme.sh(1), check-progress-log-index.sh(2)
§9	CLAUDE=159	AGENTS=3	areas={'CMD': 5, 'TPL': 3, 'SCR': 2, 'INS': 152}	nfiles=113
    design_handover_report.md(1), implement_plan_full.md(2), incorporate_plan.md(1), review_plan.md(1), M14-03f-fourth-wave-seed.md(2), M19-05-consumption-side.md(1), M19-06-setup-result-filter.md(1), M19-07-bundled-setup-verified-conditions.md(1), M20-01-initial-presets-three.md(2), M20-02-alias-generation-rules.md(2), M20-03-alias-uniqueness-constraint.md(1), M20-04-preset-management-ui.md(1), M20-05-recipe-cache-wiring.md(1), M20-06-naming-canonicalization.md(2), M20-07-intake-reverse-lookup.md(2), M21-01-gamepad-input-foundation.md(1), M21-02-simultaneous-press-and-chatter.md(1), M21-03-recipe-input-and-readout.md(1), M21-04-controller-complete-input.md(1), M21-05-keyboard-input.md(2), M21-06-command-motion-input.md(2), M23-01-trash-as-built-and-superseded-rows.md(2), M23-02-setup-restore-and-permanent-delete.md(2), M23-03-reference-side-exclusion-and-delete-contract.md(2), M23-04-restore-validation.md(2), M23-05-deleted-row-duplicate-collision.md(2), M23-06-trash-columns-and-presentation.md(2), M23-07-trash-missing-paths.md(2), M23-08-delete-server-side-corrections.md(2), M23-09-pre-save-duplicate-dialog.md(2), M23-10-foreign-key-enforcement-root-fix.md(2), M24-01-list-navigation-and-default-character.md(2), M24-02-filter-tag-character-selection.md(1), M24-03-compare-detail-recipe-readability.md(1), M24-04-editor-input-safety.md(1), M24-05-setup-navigation-and-link-ui.md(1), M24-06-import-export-ux.md(1), M24-07-terminology-and-i18n.md(5), M24-08-querykey-and-carryover.md(3), M24-09a-ci-distribution-and-dependency-audit.md(2), M24-09b-test-assets-and-residual-refactor.md(2), M24-09c-e2e-suite-stabilization.md(2), M24-09d-test-execution-speedup.md(3), M24-11-val-c02-check-then-act-race.md(1), M24-12-editor-rebuild.md(1), M24-13-draft-requires-recipe-step.md(1), M26-01-license-inventory-and-three-layer.md(1), M26-02-public-snapshot-and-license-placement.md(1), M26-03-legal-posture-recheck.md(1), M26-04-security-survey-and-prerelease-scan.md(1), M26-05-wizard-lan-consent-parity.md(2), M27-01-hit-type-and-size-labels.md(1), M27-02a-reachability-save-path-and-selectors.md(1), M27-02b-required-fields-and-strength-display.md(1), M27-03-list-and-detail.md(1), M27-overview.md(2), M28-01-official-name-rename.md(2), M28-02a-game-update-schema-and-backend.md(1), M28-02b-game-update-impact-screen.md(2), M28-02c-game-update-backend-remainder.md(1), M28-03-toolchain-and-dependency-bump.md(1), M28-04-move-code-and-command-corrections.md(2), M28-05-terry-quick-burn-code-fix.md(1), M28-overview.md(1), M29-01-vocabulary-and-labels.md(1), M29-02-io-csv-backup-draft.md(1), M30-01-controller-move-surfacing.md(1), M30-02-controller-selection-and-labels.md(1), M30-03-special-family-code-anywhere.md(1), M30-04-derived-variants-to-row-end.md(1), M30-05-family-label-strength-word.md(2), M30-06-family-label-representative-name.md(3), M30-07-perfect-variant-code-suffix.md(1), M31-01-setplay-punish-and-oki.md(1), M31-02-shared-character-picker.md(2), M31-03-combo-list-columns-and-row-link.md(1), M31-04-drive-reversal-punish.md(1), M31-05-custom-states-placement-expansion.md(1), M31-06-setup-only-input-exclusion.md(2), M31-RESEARCH-01-setup-only-flag.md(1), M32-01-usermanual-shell-and-readme.md(2), M32-02-usermanual-body.md(1), M33-01-freeze-and-survey.md(1), M33-02-generate-and-verify-groups.md(1), M33-03-guards-docs-and-migration-path.md(1), M34-01-desktop-port-and-os-split.md(3), M34-02-tray-residency-and-no-console.md(1), M35-01-tag-fixes.md(1), M35-02-ryu-axe-kick-code-fix.md(1), M35-03-rush-original-move-code-typo.md(1), M36-01-release-archive-and-checksums.md(2), M36-02-release-provenance-and-gate.md(1), M37-01-carry-distance-three-way-input.md(1), M37-02-virtual-controller-vertical.md(2), M37-03-list-mycombo-trash-fixes.md(2), M37-04-punish-candidate-first-hit-startup.md(1), M37-05-position-mass-null-invariant.md(2), M37-06-modifier-set-and-display.md(2), M37-07-starter-meaty-key.md(2), M37-RESEARCH-01-request-batch-survey.md(1), M38-01-combo-editor-required-and-domain.md(1), M39-01-startup-basis-invariant-fix.md(1), M39-02-rush-variant-invariant-fix.md(1), M40-01-attribution-and-declarations.md(1), M40-02-independent-reimplementation.md(1), M41-RESEARCH-01-staleness-check.md(1), M46-RESEARCH-01-rules-and-test-map.md(1), phase4-overview.md(1), M{N}-{NN}-data-review-checklist.template.md(1), M{N}-{NN}-data.template.md(1), M{N}-{NN}-{slug}.template.md(1), check-doc-inventory.sh(1), check-stop-discipline.sh(1)
§10	CLAUDE=59	AGENTS=6	areas={'CMD': 1, 'HOOK': 8, 'SCR': 4, 'INS': 52}	nfiles=48
    sync_codex_config.md(1), git-integrate-guard.sh(2), merge-state-check.sh(2), post-edit-check.sh(1), pre-push-guard.sh(2), stop-test.sh(1), IMPROVE-01-clean-clone-toolchain.md(1), M14-03f-fourth-wave-seed.md(1), M14-RESEARCH-03-seed-wave-work-inventory.md(1), M20-01-initial-presets-three.md(1), M20-02-alias-generation-rules.md(1), M20-overview.md(1), M21-01-gamepad-input-foundation.md(1), M22-RESEARCH-01-collaboration-baseline.md(1), M22-overview.md(3), M23-04-restore-validation.md(1), M23-05-deleted-row-duplicate-collision.md(1), M23-06-trash-columns-and-presentation.md(1), M23-07-trash-missing-paths.md(1), M23-08-delete-server-side-corrections.md(3), M23-09-pre-save-duplicate-dialog.md(1), M23-10-foreign-key-enforcement-root-fix.md(2), M23-overview.md(2), M24-08-querykey-and-carryover.md(1), M24-09a-ci-distribution-and-dependency-audit.md(1), M24-09c-e2e-suite-stabilization.md(1), M24-09d-test-execution-speedup.md(1), M24-11-val-c02-check-then-act-race.md(1), M26-04-security-survey-and-prerelease-scan.md(2), M26-05-wizard-lan-consent-parity.md(1), M27-02b-required-fields-and-strength-display.md(1), M27-overview.md(1), M28-01-official-name-rename.md(1), M28-02a-game-update-schema-and-backend.md(1), M28-overview.md(3), M30-01-controller-move-surfacing.md(1), M33-overview.md(1), M34-overview.md(1), M36-01-release-archive-and-checksums.md(1), M37-05-position-mass-null-invariant.md(3), M37-07-starter-meaty-key.md(1), M40-01-attribution-and-declarations.md(3), M40-overview.md(1), M46-RESEARCH-01-rules-and-test-map.md(1), phase3-overview.md(1), check-doc-inventory.sh(2), check-import-order.sh(1), check-third-party-attribution.sh(1)
§10.X	CLAUDE=47	AGENTS=0	areas={'TPL': 2, 'SCR': 3, 'INS': 42}	nfiles=25
    M21-01-gamepad-input-foundation.md(2), M21-04-controller-complete-input.md(1), M21-05-keyboard-input.md(2), M21-06-command-motion-input.md(1), M21-07-modal-input-suppression.md(1), M21-overview.md(1), M22-overview.md(1), M23-06-trash-columns-and-presentation.md(3), M24-01-list-navigation-and-default-character.md(3), M24-02-filter-tag-character-selection.md(3), M24-03-compare-detail-recipe-readability.md(2), M24-04-editor-input-safety.md(3), M24-05-setup-navigation-and-link-ui.md(1), M24-06-import-export-ux.md(1), M24-12-editor-rebuild.md(2), M24-overview.md(1), M28-02b-game-update-impact-screen.md(2), M31-03-combo-list-columns-and-row-link.md(2), M37-02-virtual-controller-vertical.md(2), M37-03-list-mycombo-trash-fixes.md(2), M40-02-independent-reimplementation.md(5), phase3-overview.md(1), CHANGE-{num}-notification.template.md(2), audit-resource-scan.sh(1), check-browser-storage-keys.sh(2)
§10.Y	CLAUDE=11	AGENTS=1	areas={'SCR': 2, 'INS': 10}	nfiles=9
    M20-05-recipe-cache-wiring.md(2), M21-05-keyboard-input.md(1), M24-09a-ci-distribution-and-dependency-audit.md(3), M26-03-legal-posture-recheck.md(1), M26-04-security-survey-and-prerelease-scan.md(1), M39-02-rush-variant-invariant-fix.md(1), M40-02-independent-reimplementation.md(1), check-doc-inventory.sh(1), check-md-emphasis.sh(1)
§11	CLAUDE=19	AGENTS=5	areas={'INS': 24}	nfiles=18
    M24-09a-ci-distribution-and-dependency-audit.md(3), M28-02b-game-update-impact-screen.md(1), M28-03-toolchain-and-dependency-bump.md(1), M31-01-setplay-punish-and-oki.md(1), M31-02-shared-character-picker.md(1), M31-03-combo-list-columns-and-row-link.md(1), M31-04-drive-reversal-punish.md(1), M31-05-custom-states-placement-expansion.md(1), M34-overview.md(1), M35-01-tag-fixes.md(1), M35-02-ryu-axe-kick-code-fix.md(1), M36-01-release-archive-and-checksums.md(1), M37-02-virtual-controller-vertical.md(2), M37-05-position-mass-null-invariant.md(1), M37-06-modifier-set-and-display.md(1), M37-07-starter-meaty-key.md(1), M46-RESEARCH-01-rules-and-test-map.md(4), M46-overview.md(1)
§12	CLAUDE=1	AGENTS=1	areas={'SCR': 1, 'INS': 1}	nfiles=2
    M46-RESEARCH-01-rules-and-test-map.md(1), check-doc-refs.sh(1)
§13	CLAUDE=0	AGENTS=1	areas={'INS': 1}	nfiles=1
    M46-RESEARCH-01-rules-and-test-map.md(1)
## 存在しない節番号への参照
## 語 (fixed-string, 出現回数 / ファイル)
1	「プロジェクト概要」	total=0	areas={}	nfiles=0
    
2	「技術スタック」	total=8	areas={'CMD': 3, 'INS': 5}	nfiles=3
    research_plan.md(3), M28-03-toolchain-and-dependency-bump.md(4), M28-overview.md(1)
3	「ディレクトリ構成」	total=2	areas={'INS': 2}	nfiles=2
    M21-01-gamepad-input-foundation.md(1), M34-overview.md(1)
4	「コーディング規約」	total=4	areas={'CMD': 4}	nfiles=3
    cleanup_docs.md(2), implement_plan_full.md(1), review_plan.md(1)
5	「テスト規約」	total=6	areas={'INS': 6}	nfiles=4
    M20-01-initial-presets-three.md(1), M20-02-alias-generation-rules.md(1), M24-09c-e2e-suite-stabilization.md(3), M24-09d-test-execution-speedup.md(1)
6	「依存ライブラリ追加ポリシー」	total=2	areas={'INS': 2}	nfiles=2
    M26-01-license-inventory-and-three-layer.md(1), M28-03-toolchain-and-dependency-bump.md(1)
7	「コミット規約」	total=2	areas={'INS': 2}	nfiles=2
    M24-09d-test-execution-speedup.md(1), M28-03-toolchain-and-dependency-bump.md(1)
8	「設計書との関係」	total=3	areas={'INS': 3}	nfiles=3
    M24-09d-test-execution-speedup.md(1), M26-01-license-inventory-and-three-layer.md(1), M28-01-official-name-rename.md(1)
8	「常設の機械検査」	total=2	areas={'INS': 2}	nfiles=2
    IMPROVE-01-clean-clone-toolchain.md(1), M38-03-manual-images-and-macos-naming.md(1)
9	「協同方針」	total=0	areas={}	nfiles=0
    
9	「停止規律」	total=26	areas={'CMD': 11, 'SCR': 10, 'INS': 5}	nfiles=10
    design_handover_report.md(2), implement_plan_full.md(3), incorporate_plan.md(3), review_plan.md(3), M23-04-restore-validation.md(1), M28-04-move-code-and-command-corrections.md(1), M32-02-usermanual-body.md(1), M41-RESEARCH-01-staleness-check.md(2), check-doc-inventory.sh(1), check-stop-discipline.sh(9)
9	「Plan Mode の活用」	total=0	areas={}	nfiles=0
    
10	「禁止事項」	total=18	areas={'CMD': 12, 'INS': 6}	nfiles=15
    cleanup_docs.md(2), create_command.md(1), docs_to_html.md(1), memo_someday_cleanup.md(1), next_milestone_kit.md(1), next_phase_kit.md(1), precheck_seed_data.md(1), prompt-refine.md(2), remote_ops.md(1), update_progress_summary.md(1), M20-06-naming-canonicalization.md(1), M20-07-intake-reverse-lookup.md(1), M21-05-keyboard-input.md(2), M21-06-command-motion-input.md(1), M24-09d-test-execution-speedup.md(1)
10.X	「ブラウザストレージの許容範囲」	total=2	areas={'INS': 2}	nfiles=2
    M37-02-virtual-controller-vertical.md(1), M40-02-independent-reimplementation.md(1)
10.Y	「ファイル新設」	total=0	areas={}	nfiles=0
    
11	「実行環境・コマンド」	total=1	areas={'INS': 1}	nfiles=1
    M28-03-toolchain-and-dependency-bump.md(1)
12	「参照ドキュメント」	total=140	areas={'CMD': 1, 'TPL': 2, 'INS': 137}	nfiles=140
    prompt-refine.md(1), M14-01-schema-cleanup.md(1), M14-02-import-pipeline-staged-removal.md(1), M14-03-distribution-seed.md(1), M14-03a-e2e-recovery-backfill.md(1), M14-03b-distribution-seed.md(1), M14-03c-ryu-reseed.md(1), M14-03d-second-wave-manon.md(1), M14-03e-third-wave-code-quality.md(1), M14-03f-fourth-wave-seed.md(1), M14-RESEARCH-01-distribution-fix-schema-cleanup-survey.md(1), M14-RESEARCH-03-seed-wave-work-inventory.md(1), M19-01-setplay-suggestion-engine-and-ui.md(1), M19-02-suggestion-refinement.md(1), M19-03-setplay-condition-record.md(1), M19-RESEARCH-01-setplay-suggestion-engine-poc.md(1), M20-01-initial-presets-three.md(1), M20-02-alias-generation-rules.md(1), M20-03-alias-uniqueness-constraint.md(1), M20-04-preset-management-ui.md(1), M20-05-recipe-cache-wiring.md(1), M20-06-naming-canonicalization.md(1), M20-07-intake-reverse-lookup.md(1), M20-RESEARCH-01-preset-data-reality.md(1), M21-01-gamepad-input-foundation.md(1), M21-02-simultaneous-press-and-chatter.md(1), M21-03-recipe-input-and-readout.md(1), M21-04-controller-complete-input.md(1), M21-05-keyboard-input.md(1), M21-06-command-motion-input.md(1), M21-07-modal-input-suppression.md(1), M21-RESEARCH-01-gamepad-poc.md(1), M22-01-auth-skeleton.md(1), M22-02-login-ui-and-user-select.md(1), M22-03-optimistic-locking.md(1), M22-04-conflict-ux.md(1), M22-05-cors-csrf-boundary.md(1), M22-06-connection-qr-code.md(1), M22-07-alias-dictionary-enrichment.md(1), M22-08-auth-finishing.md(1), M22-RESEARCH-01-collaboration-baseline.md(1), M23-01-trash-as-built-and-superseded-rows.md(1), M23-02-setup-restore-and-permanent-delete.md(1), M23-03-reference-side-exclusion-and-delete-contract.md(1), M23-04-restore-validation.md(1), M23-05-deleted-row-duplicate-collision.md(1), M23-06-trash-columns-and-presentation.md(1), M23-07-trash-missing-paths.md(1), M23-08-delete-server-side-corrections.md(1), M23-09-pre-save-duplicate-dialog.md(1), M23-10-foreign-key-enforcement-root-fix.md(1), M23-RESEARCH-01-trash-and-restore-baseline.md(1), M24-01-list-navigation-and-default-character.md(1), M24-02-filter-tag-character-selection.md(1), M24-03-compare-detail-recipe-readability.md(1), M24-04-editor-input-safety.md(1), M24-05-setup-navigation-and-link-ui.md(1), M24-06-import-export-ux.md(1), M24-07-terminology-and-i18n.md(1), M24-08-querykey-and-carryover.md(1), M24-09a-ci-distribution-and-dependency-audit.md(1), M24-09b-test-assets-and-residual-refactor.md(1), M24-09c-e2e-suite-stabilization.md(1), M24-09d-test-execution-speedup.md(1), M24-11-val-c02-check-then-act-race.md(1), M24-12-editor-rebuild.md(1), M24-13-draft-requires-recipe-step.md(1), M24-RESEARCH-01-someday-and-carryover-ledger.md(1), M25-RESEARCH-01-phase4-scope-ledger.md(1), M26-01-license-inventory-and-three-layer.md(1), M26-03-legal-posture-recheck.md(1), M26-04-security-survey-and-prerelease-scan.md(1), M26-05-wizard-lan-consent-parity.md(1), M27-01-hit-type-and-size-labels.md(1), M28-01-official-name-rename.md(1), M28-02a-game-update-schema-and-backend.md(1), M28-02b-game-update-impact-screen.md(1), M28-02c-game-update-backend-remainder.md(1), M28-03-toolchain-and-dependency-bump.md(1), M28-04-move-code-and-command-corrections.md(1), M28-05-terry-quick-burn-code-fix.md(1), M29-01-vocabulary-and-labels.md(1), M29-02-io-csv-backup-draft.md(1), M30-01-controller-move-surfacing.md(1), M30-02-controller-selection-and-labels.md(1), M30-03-special-family-code-anywhere.md(1), M30-04-derived-variants-to-row-end.md(1), M30-05-family-label-strength-word.md(1), M30-06-family-label-representative-name.md(1), M30-07-perfect-variant-code-suffix.md(1), M31-01-setplay-punish-and-oki.md(1), M31-02-shared-character-picker.md(1), M31-03-combo-list-columns-and-row-link.md(1), M31-04-drive-reversal-punish.md(1), M31-05-custom-states-placement-expansion.md(1), M31-06-setup-only-input-exclusion.md(1), M31-RESEARCH-01-setup-only-flag.md(1), M32-01-usermanual-shell-and-readme.md(1), M32-02-usermanual-body.md(1), M32-03-usermanual-revision-after-m37.md(1), M32-overview.md(1), M33-01-freeze-and-survey.md(1), M33-02-generate-and-verify-groups.md(1), M33-03-guards-docs-and-migration-path.md(1), M33-overview.md(1), M34-01-desktop-port-and-os-split.md(1), M34-02-tray-residency-and-no-console.md(1), M34-overview.md(1), M35-01-tag-fixes.md(1), M35-02-ryu-axe-kick-code-fix.md(1), M35-03-rush-original-move-code-typo.md(1), M35-overview.md(1), M36-01-release-archive-and-checksums.md(1), M36-02-release-provenance-and-gate.md(1), M36-overview.md(1), M37-01-carry-distance-three-way-input.md(1), M37-02-virtual-controller-vertical.md(1), M37-03-list-mycombo-trash-fixes.md(1), M37-04-punish-candidate-first-hit-startup.md(1), M37-05-position-mass-null-invariant.md(1), M37-06-modifier-set-and-display.md(1), M37-07-starter-meaty-key.md(1), M37-RESEARCH-01-request-batch-survey.md(1), M37-overview.md(1), M38-01-combo-editor-required-and-domain.md(1), M38-02-moves-grid-hide-and-rename.md(1), M38-03-manual-images-and-macos-naming.md(1), M38-overview.md(1), M39-01-startup-basis-invariant-fix.md(1), M39-02-rush-variant-invariant-fix.md(1), M39-overview.md(1), M40-01-attribution-and-declarations.md(1), M40-02-independent-reimplementation.md(1), M40-overview.md(1), M41-RESEARCH-01-staleness-check.md(1), M42-01-safety-net-decision-material.md(1), M44-01-screen-quality-mock.md(1), M46-RESEARCH-01-rules-and-test-map.md(1), M{N}-RESEARCH-{NN}-{slug}.template.md(1), M{N}-{NN}-{slug}.template.md(1)
13	「Codex 固有の補足」	total=1	areas={'CMD': 1}	nfiles=1
    sync_codex_config.md(1)
rules-commands-and-env	「rules-commands-and-env」	total=1	areas={'INS': 1}	nfiles=1
    M44-01-screen-quality-mock.md(1)
rules-commands-and-env	「参照系コマンドの事前許可」	total=0	areas={}	nfiles=0
    
rules-commands-and-env	「開発時に頻用するコマンド」	total=0	areas={}	nfiles=0
    
rules-dependency-policy	「rules-dependency-policy」	total=0	areas={}	nfiles=0
    
rules-dependency-policy	「許可ライセンス」	total=1	areas={'INS': 1}	nfiles=1
    M34-overview.md(1)
rules-dependency-policy	「禁止ライセンス」	total=4	areas={'INS': 4}	nfiles=3
    M22-RESEARCH-01-collaboration-baseline.md(1), M34-overview.md(1), M40-01-attribution-and-declarations.md(2)
rules-machine-checks	「rules-machine-checks」	total=1	areas={'INS': 1}	nfiles=1
    M46-RESEARCH-01-rules-and-test-map.md(1)
T:CHANGE-notification	「CHANGE-{num}-notification」	total=5	areas={'TPL': 5}	nfiles=3
    CHANGE-{num}-notification.template.md(1), README.md(3), change-report-{num}.template.md(1)
T:RESEARCH	「M{N}-RESEARCH-{NN}-{slug}」	total=4	areas={'TPL': 3, 'INS': 1}	nfiles=2
    M21-RESEARCH-01-gamepad-poc.md(1), README.md(3)
T:M-overview	「M{N}-overview.template」	total=1	areas={'TPL': 1}	nfiles=1
    README.md(1)
T:data-review-checklist	「data-review-checklist」	total=0	areas={}	nfiles=0
    
T:data	「M{N}-{NN}-data.template」	total=1	areas={'TPL': 1}	nfiles=1
    M{N}-{NN}-data-review-checklist.template.md(1)
T:review-checklist	「M{N}-{NN}-review-checklist」	total=4	areas={'TPL': 4}	nfiles=2
    M{N}-{NN}-data-review-checklist.template.md(1), README.md(3)
T:slug(指示書本体)	「M{N}-{NN}-{slug}.template」	total=4	areas={'TPL': 2, 'SCR': 2}	nfiles=4
    M{N}-{NN}-data.template.md(1), README.md(1), check-completion-report-md-emphasis.sh(1), check-doc-refs.sh(1)
T:slug(指示書本体)	「指示書テンプレート」	total=9	areas={'CMD': 2, 'SCR': 7}	nfiles=4
    implement_plan.md(1), implement_plan_full.md(1), check-completion-report-md-emphasis.sh(6), check-progress-log-index.sh(1)
T:README	「templates/README」	total=2	areas={'CMD': 2}	nfiles=2
    next_milestone_kit.md(1), next_phase_kit.md(1)
T:change-report	「change-report-{num}」	total=4	areas={'TPL': 4}	nfiles=2
    CHANGE-{num}-notification.template.md(1), README.md(3)
T:phase-overview	「phase{N}-overview.template」	total=1	areas={'TPL': 1}	nfiles=1
    README.md(1)
T:(ディレクトリ)	「docs/instructions/templates」	total=40	areas={'CMD': 24, 'TPL': 1, 'SCR': 10, 'INS': 5}	nfiles=8
    next_milestone_kit.md(12), next_phase_kit.md(12), M26-02-public-snapshot-and-license-placement.md(1), M46-RESEARCH-01-rules-and-test-map.md(4), README.md(1), check-completion-report-md-emphasis.sh(1), generate-docs-map.sh(4), generate-template-zip.sh(5)
## 母集団 {'CMD': 38, 'TPL': 10, 'HOOK': 8, 'SCR': 48, 'INS': 176}
```

#### 付録 B. `a6.py` の出力（全文）

```text
## playbook exists=False count=4
    ('.claude/commands/next_milestone_kit.md', 137, '4.x', 'playbook §4.x')
    ('.claude/commands/next_milestone_kit.md', 244, '4.x', 'playbook §4.x')
    ('.claude/commands/next_phase_kit.md', 161, '4.x', 'playbook §4.x')
    ('.claude/commands/next_phase_kit.md', 246, '4.x', 'playbook §4.x')
## playbook exists=True count=49
    ('.claude/commands/design_handover_report.md', 121, '4.20', 'playbook §4.20')
    ('.claude/commands/implement_plan.md', 197, '4.21', 'playbook §4.21')
    ('.claude/commands/implement_plan_full.md', 339, '4.21', 'playbook §4.21')
    ('.claude/commands/next_milestone_kit.md', 296, '2', 'Playbook §2')
    ('.claude/commands/next_milestone_kit.md', 301, '1', 'playbook §1')
    ('.claude/commands/next_milestone_kit.md', 324, '1', 'playbook §1')
    ('.claude/commands/next_phase_kit.md', 287, '2', 'Playbook §2')
    ('.claude/commands/retrospective-digest-update.md', 117, '10', 'playbook §10 / §13')
    ('.claude/commands/retrospective-digest-update.md', 117, '13', 'playbook §10 / §13')
    ('docs/instructions/templates/CHANGE-{num}-notification.template.md', 8, '4.1', 'Playbook §4.1')
    ('docs/instructions/templates/M{N}-RESEARCH-{NN}-{slug}.template.md', 8, '4.1', 'Playbook §4.1')
    ('docs/instructions/templates/M{N}-overview.template.md', 7, '4.11', 'Playbook §4.11')
    ('docs/instructions/templates/M{N}-overview.template.md', 8, '4.12', 'Playbook §4.12')
    ('docs/instructions/templates/M{N}-overview.template.md', 42, '4.11', 'Playbook §4.11')
    ('docs/instructions/templates/M{N}-overview.template.md', 52, '4.12', 'Playbook §4.12')
    ('docs/instructions/templates/M{N}-overview.template.md', 126, '4.12', 'Playbook §4.12')
    ('docs/instructions/templates/M{N}-{NN}-data-review-checklist.template.md', 9, '4.1', 'Playbook §4.1')
    ('docs/instructions/templates/M{N}-{NN}-data-review-checklist.template.md', 9, '5', 'Playbook §5')
    ('docs/instructions/templates/M{N}-{NN}-data.template.md', 8, '2.1', 'Playbook §2.1')
    ('docs/instructions/templates/M{N}-{NN}-data.template.md', 8, '2.2', 'design-instruction-playbook.md` §2.2')
    ('docs/instructions/templates/M{N}-{NN}-data.template.md', 9, '4.1', 'Playbook §4.1')
    ('docs/instructions/templates/M{N}-{NN}-data.template.md', 9, '5', 'Playbook §5')
    ('docs/instructions/templates/M{N}-{NN}-data.template.md', 31, '7.1', 'playbook §7.1')
    ('docs/instructions/templates/M{N}-{NN}-data.template.md', 36, '4.15', 'Playbook §4.15')
    ('docs/instructions/templates/M{N}-{NN}-review-checklist.template.md', 8, '4.1', 'Playbook §4.1')
    ('docs/instructions/templates/M{N}-{NN}-review-checklist.template.md', 8, '5', 'Playbook §5')
    ('docs/instructions/templates/M{N}-{NN}-review-checklist.template.md', 119, '4.1', 'Playbook §4.1')
    ('docs/instructions/templates/M{N}-{NN}-review-checklist.template.md', 120, '4.13', 'Playbook §4.13')
    ('docs/instructions/templates/M{N}-{NN}-{slug}.template.md', 6, '2.1', 'Playbook §2.1')
    ('docs/instructions/templates/M{N}-{NN}-{slug}.template.md', 6, '2.1', 'Playbook §2.1')
    ('docs/instructions/templates/M{N}-{NN}-{slug}.template.md', 6, '2.2', 'design-instruction-playbook.md §2.2')
    ('docs/instructions/templates/M{N}-{NN}-{slug}.template.md', 7, '4.1', 'Playbook §4.1')
    ('docs/instructions/templates/M{N}-{NN}-{slug}.template.md', 7, '5', 'Playbook §5')
    ('docs/instructions/templates/M{N}-{NN}-{slug}.template.md', 66, '2.1', 'design-instruction-playbook.md` §2.1')
    ('docs/instructions/templates/M{N}-{NN}-{slug}.template.md', 87, '7.1', 'playbook §7.1')
    ('docs/instructions/templates/M{N}-{NN}-{slug}.template.md', 87, '7.1', 'Playbook §7.1')
    ('docs/instructions/templates/M{N}-{NN}-{slug}.template.md', 88, '8', 'Playbook §8')
    ('docs/instructions/templates/M{N}-{NN}-{slug}.template.md', 251, '2.2', 'Playbook §2.2/§3')
    ('docs/instructions/templates/M{N}-{NN}-{slug}.template.md', 251, '3', 'Playbook §2.2/§3')
    ('docs/instructions/templates/M{N}-{NN}-{slug}.template.md', 425, '2.1', 'Playbook §2.1')
    ('docs/instructions/templates/M{N}-{NN}-{slug}.template.md', 540, '11.1', 'playbook §11.1〜§11.3')
    ('docs/instructions/templates/M{N}-{NN}-{slug}.template.md', 540, '11.3', 'playbook §11.1〜§11.3')
    ('docs/instructions/templates/M{N}-{NN}-{slug}.template.md', 569, '2.2', 'Playbook §2.2')
    ('docs/instructions/templates/README.md', 9, '2.1', 'Playbook §2.1')
    ('docs/instructions/templates/README.md', 9, '2.2', 'design-instruction-playbook.md` §2.2')
    ('docs/instructions/templates/README.md', 42, '5', 'Playbook §5')
    ('docs/instructions/templates/README.md', 43, '4.1', 'Playbook §4.1')
    ('docs/instructions/templates/change-report-{num}.template.md', 8, '4.1', 'Playbook §4.1')
    ('docs/instructions/templates/phase{N}-overview.template.md', 7, '4.1', 'Playbook §4.1')
## web/CLAUDE.md exists=True count=2
    ('docs/instructions/templates/CHANGE-{num}-notification.template.md', 47, '1', 'web/CLAUDE.md` §1')
    ('docs/instructions/templates/CHANGE-{num}-notification.template.md', 49, '1', 'web/CLAUDE.md` §1')
WEB heads ['1', '1.5', '2', '3']
```

#### 付録 C. `a5.py` ・ `a5w.py` の出力（全文）

```text
### scripts/check-artifact-integrity.sh
  file->playbook §refs: (なし) / "playbook" 語の出現 0
  playbook L1334 → 見出し L1330 「4.62.3 常設検査は 6 本」
### scripts/check-browser-storage-keys.sh
  file->playbook §refs: (なし) / "playbook" 語の出現 0
  playbook L1341 → 見出し L1330 「4.62.3 常設検査は 6 本」
### scripts/check-completion-report-md-emphasis.sh
  file->playbook §refs: (なし) / "playbook" 語の出現 0
  playbook に「check-completion-report-md-emphasis」の出現なし
### scripts/check-derived-docs.sh
  file->playbook §refs: (なし) / "playbook" 語の出現 1
  playbook に「check-derived-docs」の出現なし
### scripts/check-dist-readme.sh
  file->playbook §refs: (なし) / "playbook" 語の出現 0
  playbook に「check-dist-readme」の出現なし
### scripts/check-doc-inventory.sh
  file->playbook §refs: ['§4.25'] / "playbook" 語の出現 5
  playbook L56 → 見出し L16 「更新履歴」
  playbook L1089 → 見出し L1084 「作る前の 3 段（上から順に試す）」
  playbook L1104 → 見出し L1098 「★「参照されているか」で生死を判定しない」
### scripts/check-doc-refs.sh
  file->playbook §refs: (なし) / "playbook" 語の出現 0
  playbook L1172 → 見出し L1160 「4.27 ★サブの分割・移送をしたら、実装コード内の言及も写し先である（`D-5」
  playbook L1337 → 見出し L1330 「4.62.3 常設検査は 6 本」
  playbook L1546 → 見出し L1535 「4.55 ★★参照先を書いたら、そこに記述が在ることを確かめる（`M-102` 」
  playbook L1550 → 見出し L1535 「4.55 ★★参照先を書いたら、そこに記述が在ることを確かめる（`M-102` 」
### scripts/check-enum-sync.sh
  file->playbook §refs: (なし) / "playbook" 語の出現 0
  playbook L509 → 見出し L507 「4.8 列挙定数の即時同期原則(M3-04 反省、v1.5.0 で追加)」
### scripts/check-followup-backlog.sh
  file->playbook §refs: (なし) / "playbook" 語の出現 0
  playbook に「check-followup-backlog」の出現なし
### scripts/check-import-order.sh
  file->playbook §refs: (なし) / "playbook" 語の出現 0
  playbook に「check-import-order」の出現なし
### scripts/check-instruction-format.sh
  file->playbook §refs: ['§4.1', '§4.2'] / "playbook" 語の出現 6
  playbook L30 → 見出し L16 「更新履歴」
  playbook L32 → 見出し L16 「更新履歴」
  playbook L336 → 見出し L334 「4.1 禁則表現リスト」
  playbook L1336 → 見出し L1330 「4.62.3 常設検査は 6 本」
  playbook L1683 → 見出し L1669 「4.49 ★★射程を削るときは、その項目に紐づく観測も一緒に消える（`D-604」
  playbook L2867 → 見出し L2864 「12.A-1 セルフチェック(Bash)」
### scripts/check-manual-images.sh
  file->playbook §refs: (なし) / "playbook" 語の出現 0
  playbook に「check-manual-images」の出現なし
### scripts/check-md-emphasis.sh
  file->playbook §refs: (なし) / "playbook" 語の出現 0
  playbook L1335 → 見出し L1330 「4.62.3 常設検査は 6 本」
  playbook L1345 → 見出し L1343 「4.62.4 強調記号の直後に全角括弧を置かない」
  playbook L1353 → 見出し L1343 「4.62.4 強調記号の直後に全角括弧を置かない」
### scripts/check-migration-license.sh
  file->playbook §refs: (なし) / "playbook" 語の出現 0
  playbook に「check-migration-license」の出現なし
### scripts/check-progress-log-index.sh
  file->playbook §refs: (なし) / "playbook" 語の出現 0
  playbook L1339 → 見出し L1330 「4.62.3 常設検査は 6 本」
  playbook L2770 → 見出し L2755 「`11.2 progress-log への索引行の構成(**2026-08-11 `」
### scripts/check-public-snapshot.sh
  file->playbook §refs: (なし) / "playbook" 語の出現 0
  playbook に「check-public-snapshot」の出現なし
### scripts/check-release-archive.sh
  file->playbook §refs: (なし) / "playbook" 語の出現 0
  playbook に「check-release-archive」の出現なし
### scripts/check-release-extraneous.sh
  file->playbook §refs: (なし) / "playbook" 語の出現 0
  playbook に「check-release-extraneous」の出現なし
### scripts/check-stop-discipline.sh
  file->playbook §refs: ['§16.4.1'] / "playbook" 語の出現 4
  playbook L938 → 見出し L926 「4.20 自由改訂資料の項目は、番号ではなくスラッグで参照する」
  playbook L1338 → 見出し L1330 「4.62.3 常設検査は 6 本」
  playbook L3268 → 見出し L3239 「16.4.1 修正の流れ」
### scripts/check-third-party-attribution.sh
  file->playbook §refs: (なし) / "playbook" 語の出現 0
  playbook に「check-third-party-attribution」の出現なし
### web/src/locales/locales.test.ts
  file->playbook §refs: (なし) / "playbook" 語の出現 0
  playbook L715 → 見出し L713 「4.13 i18n キー追加指示の書き方(M15-2 反省、本版で追加)」
### web/src/locales/forbidden-words.test.ts
  file->playbook §refs: (なし) / "playbook" 語の出現 0
  playbook に「forbidden-words.test」の出現なし
### web/src/locales/no-japanese-in-en.test.ts
  file->playbook §refs: (なし) / "playbook" 語の出現 0
  playbook L25 → 見出し L16 「更新履歴」
  playbook L1790 → 見出し L1776 「4.45 ★★失効記述の走査は「設計書」「コメント」「利用者に見える文字列」の 」
### web/src/locales/composed-en.test.ts
  file->playbook §refs: (なし) / "playbook" 語の出現 0
  playbook L25 → 見出し L16 「更新履歴」
  playbook L1790 → 見出し L1776 「4.45 ★★失効記述の走査は「設計書」「コメント」「利用者に見える文字列」の 」
### web/src/locales/retired-words.test.ts
  file->playbook §refs: (なし) / "playbook" 語の出現 0
  playbook L25 → 見出し L16 「更新履歴」
  playbook L854 → 見出し L852 「4.18 撤回・確定した論点は「その論点が登場する全箇所」へ波及させる(M19-」
### web/src/lib/query-keys.convention.test.ts
  file->playbook §refs: (なし) / "playbook" 語の出現 0
  playbook に「query-keys.convention.test」の出現なし
### web/src/lib/query-keys.invalidation.test.ts
  file->playbook §refs: (なし) / "playbook" 語の出現 0
  playbook に「query-keys.invalidation.test」の出現なし
### web/src/lib/browser-storage.test.ts
  file->playbook §refs: (なし) / "playbook" 語の出現 0
  playbook に「browser-storage.test」の出現なし
### web/src/constants/label-keys.test.ts
  file->playbook §refs: (なし) / "playbook" 語の出現 0
  playbook に「label-keys.test」の出現なし
### web/src/features/combo/components/MassPercentInput.convention.test.ts
  file->playbook §refs: (なし) / "playbook" 語の出現 0
  playbook に「MassPercentInput.convention.test」の出現なし
### web/src/features/combo/modifier-flag-labels.sync.test.ts
  file->playbook §refs: (なし) / "playbook" 語の出現 0
  playbook に「modifier-flag-labels.sync.test」の出現なし
### internal/service/comboio/csvcore/enum_sync_test.go
  file->playbook §refs: (なし) / "playbook" 語の出現 0
  playbook に「enum_sync_test」の出現なし
### internal/aliasnorm/import_boundary_test.go
  file->playbook §refs: (なし) / "playbook" 語の出現 0
  playbook に「import_boundary_test」の出現なし

「import 順」 0 行 / 節: 
「import順」 0 行 / 節: 
「閉じない強調」 1 行 / 節: 4.62.4
「REUSE.toml」 0 行 / 節: 
「dist-readme」 1 行 / 節: 4.69
「manual/images」 0 行 / 節: 
「queryKey」 5 行 / 節: 12.0 4.16 4.59 6.2
「query-keys」 0 行 / 節: 
「localStorage」 0 行 / 節: 
「ブラウザストレージ」 0 行 / 節: 
「web/CLAUDE.md」 1 行 / 節: 4.62.3
「禁則語」 0 行 / 節: 
「退けた語」 1 行 / 節: 4.18
「旧語」 0 行 / 節: 
「ja.json」 3 行 / 節: 4.13 4.71
「en.json」 1 行 / 節: 4.13
「locales」 7 行 / 節: 4.13 4.18 4.45 4.71 更新履歴
「public-snapshot」 0 行 / 節: 
「公開スナップショット」 0 行 / 節: 
「release-targets」 0 行 / 節: 
「配布アーカイブ」 0 行 / 節: 
「派生資料」 1 行 / 節: 4.68
「followup-backlog.md」 6 行 / 節: 16.1 4.12.2 4.20 4.62.1 4.62.2 作る前の
「マイグレーション」 5 行 / 節: 4.31 4.53 4.70 5.1 5.2
「ライセンス」 0 行 / 節: 
「enum」 1 行 / 節: 4.8
「列挙」 65 行 / 節: 0.0 10.2 16.3 16.4.1 16.4.2 21.2 4.11.3 4.11.4 4.16 4.17.1 4.17.2 4.17.4 4.21 4.23 4.26.2 4.39 4.40 4.56 4.64 4.7 4.7.1 4.7.2 4.7.3 4.7.4 4.8 4.8.2 4.8.3 5.4.1 §2 ★「参照されているか」で生死を判定しない 更新履歴
```


---

## §2 軸 B: retrospective の引かれ方

- 観測 commit: `d440b4444e00cfc5fcbb91fb3d5851fc66871eb8`（`git rev-parse HEAD`）／ 観測日 2026-09-23
- 作業ディレクトリ: `/home/user/combomgr`。リポジトリ内のファイルは一切変更していない（書き込みはこのファイルと、同じ scratchpad 配下の一時スクリプトだけ）
- 一時スクリプト（すべて `/tmp/claude-0/-home-user-combomgr/b3ac28b5-6663-5de8-8b15-43fd36954531/scratchpad/` 配下）: `b1.py`（B-1）／ `b2.py`（B-2）／ `b3.py`（B-3 の生の件数）／ `b3y.py` と `b3z.py`（B-3 で別 ID 空間の語を除いた件数と順位）
- 判断・提案は含めない（指示書 §0.3）

### 共通: `E-NNN` の境界付き正規表現

- **全出現（言及）用**: `(?<![A-Za-z0-9_-])E-([0-9]+)(?![0-9])`（PCRE ／ Python `re`）
  - 前の文字: 英数字・`_`・`-` のどれでもないこと。これで `CHANGE-`・`DE-`・`RE-`・`M17-E8`（旧形式の ID）・`SE-` などへの誤ヒットを防ぐ
  - 後の文字: 数字でないこと。これで `E-12` が `E-123` の一部に誤ヒットしない
- **件数の単位**: 断りのない限り **出現数**（1 行に 2 回出れば 2）。**行数**は別の列に書く。
- **範囲表記**（`E-266〜E-322` など）: 上の正規表現では**両端の 2 番号だけ**を出現として数える。範囲を展開した値は別に書く（範囲の正規表現 = `(?<![A-Za-z0-9_-])E-([0-9]+)`?\s*[〜~～]\s*`?E-([0-9]+)(?![0-9])`）。

---

### B-1 retrospective-log の教訓 `E-NNN`（総数・最大番号・重複・欠番）

#### 定義の形（実ファイルで確認したもの）

`docs/handover/retrospective-log.md`（2,665 行 ／ 863,103 バイト）で、教訓を**定義**している形は次の 2 つだけだった。

| 形 | 正規表現 | 行数 | 番号の範囲 | 例（逐語・行番号） |
|---|---|---|---|---|
| 箇条書き（行頭 `- **E-N（` または `- **E-N(`） | `^- \*\*E-[0-9]+[（(]` | 322 | E-1〜E-322 | L1092 `- **E-1（「指示書済＝着手可」の宣言が、…` |
| 表の行（行頭 `\| E-N \|`） | `^\| E-[0-9]+ \|` | 279 | E-323〜E-601 | L1927 `\| E-346 \| M28-02a \| マーカーと現在版の片側更新で…` |

- 表の見出し行は 6 ブロックすべて `\| ID \| サブ ID \| 教訓の要旨 \| 一般形・反映状況 \| 型 \| 出所 \|`（ブロックの行範囲は L1904–2072 ／ L2199–2212 ／ L2250–2321 ／ L2345–2362 ／ L2392–2394 ／ L2406–2408）。
- `#` で始まる見出しで `E-NNN` を定義している行は 0 件（`grep -nE '^#+ .*E-[0-9]' docs/handover/retrospective-log.md` の結果は CHANGE-018 の見出し 3 行と §6.6.20 の見出し 1 行だけで、どれも教訓の定義ではない）。
- `**E-` で始まる表の行（`^\| *\*\*E-[0-9]`）は 0 件（`grep -cE '^\| *\*\*E-[0-9]' docs/handover/retrospective-log.md` → 0）。
- 定義の形に当てはまらない、行頭付近の `E-N` は 3 行あった（事実のみ）:
  - L666 `  - **E-3(バグ、要修正)**: マイコンボの 使用中/練習中/頻度低下 カウントが…`、L667 `  - **E-2(UX、B-1 由来)**: …`。字下げした箇条書きで、M7-04 期の不具合の ID。教訓 `E-2` ／ `E-3`（L1093 ／ L1094）とは別の ID 空間。
  - L1209 `> **★E-88〜E-98 のうち 7 件は設計卓自身の誤りの記録である**…`（引用ブロック。言及であり定義ではない）

#### 実測値

| 項目 | 値 | 走査コマンド |
|---|---|---|
| 定義行の数 | **601**（箇条書き 322 ＋ 表 279） | `grep -cE '^- \*\*E-[0-9]+[（(]' docs/handover/retrospective-log.md` → 322 ／ `grep -cE '^\| E-[0-9]+ \|' docs/handover/retrospective-log.md` → 279 |
| 定義されている番号の種類 | **601** | `grep -oE '^(- \*\*E-[0-9]+[（(]\|\| E-[0-9]+ \|)' docs/handover/retrospective-log.md \| grep -oE '[0-9]+' \| sort -nu \| wc -l` |
| 最大番号 ／ 最小番号 | **E-601** ／ E-1 | `python3 …/scratchpad/b1.py`（`min` / `max` を出力） |
| 重複（同じ番号の定義が 2 回以上） | **0 件** | `grep -oE '^(- \*\*E-[0-9]+[（(]\|\| E-[0-9]+ \|)' docs/handover/retrospective-log.md \| grep -oE '[0-9]+' \| sort -n \| uniq -d \| wc -l` → 0 |
| 欠番（1〜601 のうち定義が無い番号） | **0 件** | `b1.py`（`missing 0`） |
| ファイル全体の `E-NNN` 出現数（定義＋言及） | 1,399 出現 ／ 716 行 | `grep -oP '(?<![A-Za-z0-9_-])E-[0-9]+(?![0-9])' docs/handover/retrospective-log.md \| wc -l` → 1399 ／ `grep -cP '(?<![A-Za-z0-9_-])E-[0-9]+(?![0-9])' docs/handover/retrospective-log.md` → 716 |
| そのうち本文中の言及（定義行の番号 1 つを除いた残り） | 798 出現 | 1399 − 601（`b1.py` の `occ excluding defs`） |

- **ファイル内の並び順は番号順と一致しない**（事実）。番号が連続しない切れ目は 3 か所（`b1.py` の続きで確認）: L2212 の E-505 の次が L2250 の E-524 ／ L2321 の E-595 の次が L2345 の E-506 ／ L2362 の E-523 の次が L2392 の E-596。つまり E-506〜E-523（§6.6.25）が E-524〜E-595（§6.6.24 追補）より後ろに置かれている。

---

### B-2 retrospective-digest が収めている `E-NNN`

#### digest の中での `E-NNN` の形

`docs/handover/retrospective-digest.md`（573 行 ／ 138,859 バイト）には、**教訓を番号で定義している行が無い**。log の 2 つの定義の形（`^- \*\*E-N（` ／ `^\| E-N \|`）はどちらも 0 件（`grep -cE '^- \*\*E-[0-9]+[（(]\|^\| E-[0-9]+ \|' docs/handover/retrospective-digest.md` → 0）。digest の各行は教訓を要約した文で、`E-NNN` は出典として括弧内に添えられているだけである（例 L461 `**§4.20 自由改訂資料の項目は番号でなくスラッグで参照**(…E-37) /`）。行頭の形を集計すると `- **\`E-N` が 17 行、`> ` で始まる行が 6 行（`grep -oE '^[^A-Za-z0-9]{0,12}E-[0-9]+' docs/handover/retrospective-digest.md \| sed -E 's/E-[0-9]+/E-N/' \| sort \| uniq -c`）。
⇒ 以下の表では、「収める」を **digest の本文（§0〜§8）か「機構化済み一覧」に番号が書かれていること**と読み替える。冒頭の更新記録（L1〜62。最初の `## ` 見出しより前）に出てくるだけの番号は、**言及だけ**として分けて数える。

#### 領域ごとの実測（`python3 …/scratchpad/b2.py`）

| 領域 | 行数 | 出現数 | 番号の種類 |
|---|---|---|---|
| 冒頭の更新記録（L1–62） | 20 | 65 | 62 |
| 本文 §0〜§8（L63–434） | 136 | 242 | 222 |
| 機構化済み一覧（L435–573） | 65 | 120 | 116 |
| **合計** | **221** | **427** | **337**（範囲 E-8〜E-595） |

- 全体の出現数と種類数は grep でも同じ値になる: `grep -oP '(?<![A-Za-z0-9_-])E-[0-9]+(?![0-9])' docs/handover/retrospective-digest.md \| wc -l` → 427 ／ `… \| sort -u \| wc -l` → 337 ／ `grep -cP '(?<![A-Za-z0-9_-])E-[0-9]+(?![0-9])' docs/handover/retrospective-digest.md` → 221
- **本文 ∪ 機構化済み一覧に書かれている番号: 327 種**。**冒頭の更新記録にしか出てこない番号: 10 種**（E-8, E-135, E-188, E-302, E-323, E-491, E-492, E-523, E-524, E-595。範囲の両端が大半で、E-8 は「本書の `M17-E8` は log では `E-8` 表記」という注記の中）
- digest にあって log に無い番号: 0 件

#### log にあって digest に無い番号

| 数え方 | 件数 | 一覧 |
|---|---|---|
| (a) 字面にある番号（digest 全体）と照合 | **264** | 下に記載 |
| (b) 本文 ∪ 機構化済み一覧と照合 | **274** | (a) に上の 10 種を足したもの |
| (c) (a) に、冒頭の範囲表記を展開した番号を足して照合 | **38** | E-1〜E-7, E-9〜E-13, E-15〜E-22, E-24〜E-28, E-30〜E-35, E-82, E-596〜E-601 |

(a) の 264 件: E-1〜E-7, E-9〜E-13, E-15〜E-22, E-24〜E-28, E-30〜E-35, E-82, E-138〜E-141, E-143, E-151, E-156, E-159, E-163〜E-164, E-170〜E-171, E-179, E-185〜E-186, E-190〜E-192, E-197〜E-198, E-204〜E-205, E-209〜E-210, E-213〜E-215, E-219, E-221, E-224〜E-225, E-227, E-229, E-231〜E-235, E-240〜E-241, E-244, E-252, E-255, E-264, E-271, E-298, E-301, E-304〜E-305, E-307〜E-308, E-315, E-318, E-324〜E-329, E-332〜E-333, E-335〜E-340, E-342, E-345〜E-348, E-350, E-352〜E-353, E-355〜E-357, E-361, E-363〜E-369, E-371〜E-372, E-374〜E-381, E-383, E-385〜E-388, E-391, E-393〜E-397, E-399〜E-419, E-421, E-423〜E-424, E-429〜E-434, E-438〜E-441, E-443, E-445〜E-447, E-451〜E-453, E-455〜E-461, E-464, E-466, E-469〜E-470, E-472, E-474〜E-481, E-483〜E-484, E-486〜E-490, E-493〜E-497, E-499, E-501〜E-504, E-508〜E-510, E-512, E-515, E-521〜E-522, E-526, E-528〜E-530, E-536, E-539, E-543, E-552〜E-554, E-559, E-561〜E-564, E-566〜E-567, E-569〜E-571, E-573, E-578, E-580〜E-586, E-588, E-590〜E-592, E-594, E-596〜E-601

- 冒頭の更新記録にある範囲表記（`b2.py` の `ranges`。行番号・範囲）: L7 E-99〜E-101 ／ L27 E-102〜E-123 ／ L36 E-124〜E-136 ／ L46 E-137〜E-187 ／ L48 E-188〜E-265 ／ L50 E-266〜E-322 ／ L52 E-291〜E-302 ／ L56 E-323〜E-491 ／ L58 E-492〜E-505・E-524〜E-595・E-506〜E-523。本文では L373 に E-88〜E-98 と E-102〜E-123。
- 冒頭の記録は「収載した」対象を範囲で書いているが、その範囲にも「本文へ N 件、機構化済み一覧へ M 件」の内訳が付いており、範囲の番号がすべて本文か一覧に書かれているわけではない（例 L58「計 104 件を対象…**本文へ 29 件**…」）。(a) と (c) の差の 226 件はこの「範囲には含まれるが番号は書かれていない」ものである。
- **旧形式の ID（参考）**: digest には `M17-E3`〜`M19-E35` という旧形式の ID が 31 種ある（`grep -oE 'M[0-9]+-E[0-9]+' docs/handover/retrospective-digest.md \| sort -u \| wc -l` → 31。前の文字が `-` なので、境界付き正規表現には掛からない）。digest 自身が明示している対応は `M17-E8` = log `E-8` の 1 件だけ（L18「本書の `M17-E8` は log では `E-8` 表記」）。**番号が一致するものだけを数えると**、(c) の 38 件のうち 27 件（E-3〜E-7, E-10〜E-13, E-15〜E-22, E-24, E-25, E-27, E-28, E-30〜E-35）が旧形式の番号と重なる。残りは E-1, E-2, E-9, E-26, E-82, E-596〜E-601 の 11 件。番号が一致すれば同じ教訓だとは確認していない。
- E-596〜E-601 は log §6.6.26（L2384「2026-09-23 マージ」）と §6.6.27（L2400「2026-09-23 マージ」）の定義。git の最終更新は digest が `2026-09-23 01:47 +0000 595b0ec`、log が `2026-09-23 06:05 +0000 7f6cb3e`（`git log -1 --format='%cd %h' -- <path>`）。

---

### B-3 `E-NNN` の参照元（番号ごと）

#### 走査の対象と方法

| 参照元 | 対象ファイル | 走査したファイル数 | 
|---|---|---|
| commands | `.claude/commands/*.md`（直下だけ。`old/` は含まない） | 38 |
| templates | `docs/instructions/templates/*`（10 ファイル。README.md を含む） | 10 |
| instructions | `docs/instructions/*.md`（直下だけ。`phase1/`〜`phase3/`・`reviews/`・`templates/` は含まない。M46-RESEARCH-01 自身も含む） | 176 |
| playbook | `docs/handover/design-instruction-playbook.md` | 1 |

- 使った正規表現: `(?<![A-Za-z0-9_-])E-([0-9]+)(?![0-9])`（共通の節を参照）
- 生の合計の確かめ方（出現数）: `cat .claude/commands/*.md \| grep -oP '(?<![A-Za-z0-9_-])E-[0-9]+(?![0-9])' \| wc -l` → 14 ／ `cat docs/instructions/templates/* \| grep -oP … \| wc -l` → 33 ／ `cat docs/instructions/*.md \| grep -oP … \| wc -l` → 522 ／ `grep -oP … docs/handover/design-instruction-playbook.md \| wc -l` → 74
- 番号ごとの集計: `python3 …/scratchpad/b3.py`（生の値）、`python3 …/scratchpad/b3y.py && python3 …/scratchpad/b3z.py`（別 ID 空間を除いた値）

#### 別の ID 空間との衝突（事実）

境界付き正規表現に一致しても、教訓ではない `E-N` がある。見つかったのは次の 3 種類で、どれも E-1〜E-5 である。

1. **RESEARCH 指示書の「軸 E」の小項目ラベル**（例 `docs/instructions/M22-RESEARCH-01-collaboration-baseline.md` L212 `` \| E-1 \| **`internal/api/` に登録されているミドルウェアの全数と順序** \| ``、本指示書 L186 `` - **E-1** `.claude/commands/` の各コマンド… ``）と、それを参照する行（`軸 E-1`・`報告 §E-2`・`A-1〜A-5 ／ B-1〜B-5 ／ E-1〜E-3`）
2. **followup / phase3-overview の繰越 ID**（`F12-3 / E-1`、`followup E-1（M23）`、`phase3-overview.md` L260–262 `- E-1 セットプレイ紐付け UI 統合…` / `- E-2 …` / `- E-3 …`）
3. retrospective-log L666–667 の M7-04 期の不具合 ID（B-1 に記載。B-3 の走査対象の外）

これらを除くため、次の規則を当てた（`b3y.py`）。

| 規則 | 内容 | 除いた出現数 |
|---|---|---|
| R1 | 行頭が小項目ラベル（`^\s*(- \*\*E-\d+\*\*\|\\| E-\d+ \\|)`）で、その番号自身 | instructions 35 |
| R2 | 直前 12 文字の末尾が `軸 ` ／ `§` ／ `followup ` ／ `F12-n /` | instructions 31、commands 1（`memo_someday_cleanup.md` L105 `followup F12-3/E-1`） |
| R3 | 直後が `/F12-` ／ `(F12-` ／ `（F12-` | instructions 4 |
| R4 | 軸ラベルの列挙の中（直前が `[A-DX]-n／`・`[A-D]-n〜[A-D]-n ／`、直後が `／X-n`） | instructions 3 |
| R5 | R1〜R4 の後に instructions に残った E-1〜E-3（残った 26 出現は文脈を 1 件ずつ見て、すべて上の 1. か 2. だった。一覧は `python3 …/scratchpad/b3x.py dump` の `KEEP` 行） | instructions 26 |

- 除いた後も、E-4 以上の番号の文脈は全件は見ていない（E-11 と E-20 は文脈を見て、教訓と読める文面だったので残した。playbook L70 の E-3〜E-7・E-10 は `出典＝retrospective-log §6.6.12(E-3/E-4/E-5/E-6/E-7/E-10)` なので残した）。

#### 参照元ごとの合計

| 参照元 | 生の出現数 ／ 行数 | 除外後の出現数 ／ 行数 | 除外後の番号の種類 |
|---|---|---|---|
| commands | 14 ／ 14 | 13 ／ 13 | 6 |
| templates | 33 ／ 26 | 33 ／ 33（※） | 14 |
| instructions | 522 ／ 473 | 423 ／ 422 | 63 |
| playbook | 74 ／ 46 | 74 ／ 74（※） | 39 |
| **4 つの合計** | 643 | **543** | **90**（生では 92） |

※ 除外後の「行数」は **番号ごとの行数を足した値**（1 行に別の番号が 2 つあれば 2 と数える）。生の行数は「`E-NNN` を 1 つ以上含む行」の数なので、数え方が違う。

#### 参照件数（除外後・4 つの合計・出現数）の上位

同じ件数は番号の小さい順に並べた。20 位と同じ件数（6）の番号は 19〜23 位の 5 つあり、**5 つとも載せた（全 23 行）**。

| 順位 | 番号 | 合計 | commands | templates | instructions | playbook |
|---|---|---|---|---|---|---|
| 1 | E-84 | 73 | 0 | 2 | 69 | 2 |
| 2 | E-76 | 40 | 1 | 0 | 34 | 5 |
| 3 | E-14 | 37 | 0 | 2 | 34（33 行） | 1 |
| 4 | E-125 | 36 | 0 | 4 | 31 | 1 |
| 5 | E-117 | 31 | 0 | 0 | 29 | 2 |
| 6 | E-114 | 30 | 2 | 3 | 23 | 2 |
| 7 | E-121 | 19 | 0 | 2 | 17 | 0 |
| 8 | E-93 | 18 | 0 | 0 | 18 | 0 |
| 9 | E-126 | 15 | 0 | 2 | 12 | 1 |
| 10 | E-16 | 12 | 0 | 0 | 11 | 1 |
| 10 | E-118 | 12 | 3 | 0 | 9 | 0 |
| 12 | E-225 | 10 | 4 | 0 | 5 | 1 |
| 13 | E-33 | 9 | 0 | 0 | 0 | 9 |
| 14 | E-56 | 8 | 0 | 0 | 8 | 0 |
| 14 | E-111 | 8 | 0 | 1 | 6 | 1 |
| 14 | E-236 | 8 | 0 | 4 | 2 | 2 |
| 17 | E-219 | 7 | 0 | 0 | 7 | 0 |
| 17 | E-220 | 7 | 0 | 4 | 1 | 2 |
| 19 | E-106 | 6 | 0 | 0 | 6 | 0 |
| 19 | E-123 | 6 | 0 | 0 | 6 | 0 |
| 19 | E-232 | 6 | 0 | 0 | 6 | 0 |
| 19 | E-245 | 6 | 0 | 0 | 6 | 0 |
| 19 | E-268 | 6 | 0 | 0 | 6 | 0 |

- 生の値（除外なし）で並べると、E-1（49）が 2 位、E-3（23）・E-2（22）も上位 10 に入る（`b3.py` の `TOP`）。この 3 つの生の値のほとんどは、上の「別の ID 空間」によるもの。
- 参照元ファイル名の一覧は `b3.py` の出力（`TOP` の各行の辞書）に全件ある。commands と templates の参照は全件を下に記載する。

#### どこからも参照されていない番号（除外後）

- **511 件**（601 − 90）。生の値では 509 件（除外で消える E-1・E-2 の分だけ違う）
- 参照されている 90 件: E-3〜E-7, E-10〜E-11, E-14, E-16, E-18, E-20〜E-21, E-24〜E-25, E-29, E-33, E-41, E-55〜E-56, E-75〜E-77, E-79〜E-81, E-83〜E-84, E-88〜E-89, E-92〜E-93, E-100, E-105〜E-106, E-111, E-114, E-117〜E-118, E-120〜E-121, E-123, E-125〜E-127, E-131〜E-132, E-136, E-142, E-145, E-152, E-154, E-158, E-172, E-177, E-181〜E-182, E-189, E-192〜E-193, E-205, E-208, E-210〜E-211, E-216〜E-221, E-223〜E-226, E-230, E-232, E-235〜E-237, E-242, E-245, E-250〜E-251, E-254〜E-255, E-258, E-268, E-273〜E-274, E-284, E-292
- **4 つの参照元のどこかから参照されている最大の番号は E-292。E-293〜E-601（309 件）はどこからも参照されていない**（生でも同じ。`b3z.py` の `NONZERO`）。
- 参照元ごとの種類数（除外後）: commands 6 ／ templates 14 ／ instructions 63 ／ playbook 39

#### commands と templates の参照（全件・生）

`grep -nP '(?<![A-Za-z0-9_-])E-[0-9]+(?![0-9])' .claude/commands/*.md docs/instructions/templates/*`

| ファイル | 行: 番号 |
|---|---|
| `.claude/commands/add_e2e_spec.md` | 129: E-142 ／ 152: E-217 ／ 162: E-217 |
| `.claude/commands/design_handover_report.md` | 161: E-118 |
| `.claude/commands/implement_plan.md` | 147: E-225 ／ 188: E-114 ／ 195: E-118 |
| `.claude/commands/implement_plan_full.md` | 175: E-225 ／ 234: E-225 ／ 332: E-114 ／ 337: E-118 |
| `.claude/commands/incorporate_plan.md` | 107: E-225 ／ 137: E-76 |
| `.claude/commands/memo_someday_cleanup.md` | 105: E-1（followup の ID。除外） |
| `docs/instructions/templates/M{N}-overview.template.md` | 72: E-14, E-121 ／ 75: E-14 |
| `docs/instructions/templates/M{N}-{NN}-review-checklist.template.md` | 12: E-217, E-223 ／ 19: E-220, E-236 ／ 22: E-125 ／ 83: E-154 ／ 108: E-125 ／ 110: E-217, E-223 ／ 121: E-220, E-236 ／ 135: E-121 ／ 137: E-114 |
| `docs/instructions/templates/M{N}-{NN}-{slug}.template.md` | 19: E-114 ／ 26: E-258 ／ 30: E-220, E-236 ／ 50: E-111 ／ 52: E-125 ／ 53: E-84 ／ 54: E-126 ／ 136: E-114 ／ 232: E-258 ／ 368: E-172 ／ 382: E-220, E-236 ／ 479: E-126 ／ 491: E-154 ／ 506: E-125 ／ 511: E-84 |

- 上の表にある commands の E-217（add_e2e_spec 2 出現）と E-142（1）は、上位表の範囲外なので表には出ていないが、除外後の集計には含めている（E-217 = commands 2 ＋ templates 2 = 4、E-142 = commands 1 ＋ instructions 1 = 2）。
- templates のうち `CHANGE-{num}-notification` ／ `M{N}-RESEARCH-{NN}-{slug}` ／ `M{N}-{NN}-data` ／ `M{N}-{NN}-data-review-checklist` ／ `README.md` ／ `change-report-{num}` ／ `phase{N}-overview` の 7 本は 0 件（`b3.py` の `files-with-hit` = 3 ／ 10）。
- commands 38 本のうち、`E-NNN` を 1 つ以上含むのは 6 本（`b3.py` の `files-with-hit`）。

---

### B-4 retrospective-log ／ digest を起動時に読ませている文書

#### 走査コマンドと、ヒットが 0 件だった場所

`grep -rnE 'retrospective[-_](log|digest)' <場所>` と `grep -rniE 'retrospective' <場所>` で探した。

| 場所 | `retrospective` のヒット数（`grep -rniE 'retrospective' <場所> \| wc -l`） |
|---|---|
| `AGENTS.md` | 0 |
| `CLAUDE.md` | 0 |
| `web/CLAUDE.md` | 0 |
| `.claude/hooks/` | 0 |
| `.claude/settings.json` | 0 |
| `.claude/rules/`（`enum-sync.md` の 1 本） | 0 |
| `.codex/` | 0 |
| `docs/human-notes/codex/` | 0 |
| `.agents/`（Codex のリポジトリ Skill `tacpendium-manufacturing-workflow` の置き場所） | 0 |

⇒ **AGENTS.md・CLAUDE.md・web/CLAUDE.md・hooks・settings・`.claude/rules`・`.codex`・Codex の Skill・Codex の README のどこにも、retrospective-log ／ digest を読ませる行は無い**（探した語 `retrospective`、大文字小文字を区別しない）。`digest` という語でも AGENTS.md・CLAUDE.md・web/CLAUDE.md・`.claude/hooks`・`.codex`・`.agents`・`docs/human-notes/codex` を探したが 0 件（`grep -rnE 'digest' AGENTS.md CLAUDE.md web/CLAUDE.md .claude/hooks .codex .agents docs/human-notes/codex`）。

#### `.claude/commands/`（直下）のファイル別ヒット数

`for f in .claude/commands/*.md; do echo "$(grep -cE 'retrospective-(log|digest)' "$f") $(basename $f)"; done`

retrospective-digest-update 20 ／ next_phase_kit 13 ／ next_milestone_kit 13 ／ cleanup_docs 4 ／ check_derived_docs 3 ／ review_plan 2 ／ implement_plan_full 2 ／ regen_code_facts 1 ／ design_handover_report 1 ／ **残りの 29 本は 0**（`implement_plan`・`implement_plan_wt`・`implement_plan_full_wt`・`research_plan`・`research_plan_wt`・`incorporate_plan`・`incorporate_plan_wt`・`review_plan_wt`・`ipf`・`rsch` などを含む）。

#### 分類した一覧（逐語。長い行は途中まで）

区分の意味: **読む（常時）** = 起動時・毎回読むよう指示している ／ **読む（条件付き）** = 条件に当たったとき、該当する節を読むよう指示している ／ **生成物に入れさせる** = コマンドが作るキットに「起動時必読」として入れさせる ／ **編集・更新** = 読む目的が編集・再蒸留 ／ **言及** = 読む指示ではない。

| 文書:行 | 区分 | 逐語 |
|---|---|---|
| `.claude/commands/review_plan.md:160` | 読む（条件付き）。見出し「**必要時に取りに行く（索引経由。全文を先に読まない）**」（L156）の下 | `   - \`docs/handover/retrospective-digest.md\` の**該当節**（過去に同型の事故があった領域に触れる変更のとき）` |
| `.claude/commands/review_plan.md:164` | 言及（全部読むことを禁じる注記） | ``    > **`docs/handover/` 配下の全読込はしないこと。** 実測で **87 ファイル・約 3.0MB**（`retrospective-log.md` 単体で 554KB）あり、読み切れない。… `` |
| `.claude/commands/implement_plan_full.md:225` | 読む（条件付き）。Phase B でレビュー用のサブエージェントに渡すプロンプトの中、「必要時に取りに行く（索引経由。全文を先に読まない）:」の下 | `   - docs/handover/retrospective-digest.md の該当節（過去に同型の事故があった領域に触れる変更のとき）` |
| `.claude/commands/implement_plan_full.md:230` | 言及（同じ注記） | `   （retrospective-log.md 単体で 554KB）あり読み切れない。索引から必要な節だけを取得する。` |
| `.claude/commands/next_milestone_kit.md:303` | 生成物に入れさせる | `` \| 14 \| 投入推奨資料への retrospective-digest.md 追加(必須) \| 生成するキットの**投入推奨資料に `docs/handover/retrospective-digest.md` を必ず含める**。これは設計担当が指示書執筆時に毎回読む **現役教訓の蒸留版**(設計担当ミスの再発防止)。…**`docs/handover/retrospective-log.md` は起動時の必読… `` |
| `.claude/commands/next_milestone_kit.md:129–135` | 編集・更新（Step 3-0b で digest を再蒸留） | `` **Step 3-0b(Step 3-0 の直後に実行): `retrospective-digest.md` の再蒸留。** `` ／ `` `.claude/commands/retrospective-digest-update.md` を Read し、その手順に厳密に従って実行する `` |
| `.claude/commands/next_phase_kit.md:293` | 生成物に入れさせる | `\| 13 \| retrospective-digest.md の投入(必須) \| B グループに \`docs/handover/retrospective-digest.md\`(設計担当が指示書執筆時に毎回読む **現役教訓の蒸留版**)を必須投入として加える。…**\`retrospective-log.md\` は『全期間の全量記録=アーカイブ参照』に位置づけ直し**、設計担当の必読は digest とする \|` |
| `.claude/commands/next_phase_kit.md:305` | 生成物に入れさせる | `` - **B 設計担当恒久資料**(必須): design-instruction-playbook / **retrospective-digest.md**(現役教訓の蒸留版=設計担当の必読。**投入直前に `/retrospective-digest-update` で再蒸留**)/ retrospective-log(全期間の全量記録=アーカイブ参照、毎回通読しない)/ … `` |
| `.claude/commands/next_phase_kit.md:153–159` | 編集・更新（Step 3-0b） | `` **Step 3-0b(Step 3-0 の直後に実行): `retrospective-digest.md` の再蒸留。** `` |
| `.claude/commands/retrospective-digest-update.md:17–18, 28, 32` | 編集・更新（log を源泉として読み、digest だけを編集する） | `` - **編集してよいのは `docs/handover/retrospective-digest.md` のみ。** `` ／ `` - **`retrospective-log.md` 本体と `design-instruction-playbook.md`(playbook)は読むだけ。**… `` |
| `.claude/commands/check_derived_docs.md:16, 35` | 言及（鮮度監査の対象） | `   - \`docs/handover/retrospective-digest.md\` → \`/retrospective-digest-update\`` |
| `.claude/commands/cleanup_docs.md:130, 133, 259, 269` | 言及（整理の対象から外すファイルの一覧） | `- \`docs/handover/retrospective-log.md\`(反省/教訓累積ログ)` |
| `.claude/commands/regen_code_facts.md:21` | 言及 | `retrospective-log.md §1 パターン A/C「実コード確認の省略」を防ぐため、設計工程の前に` |
| `.claude/commands/design_handover_report.md:103` | 言及（出力先として） | `- **親は本節を読まなくてよい。** 宛先は \`retrospective-log\` へのバッチ反映で、…` |
| `docs/instructions/templates/M{N}-{NN}-{slug}.template.md:260` | 読む（条件付き）。指示書の書き手に、製造が読む digest の節を指定させる記入指針 | `<!-- 記入指針: DES 節は行レベル参照。code-facts / retrospective-digest の該当節も指定し、製造が読むべき範囲を絞る -->` |
| `docs/instructions/templates/M{N}-RESEARCH-{NN}-{slug}.template.md:21` | 読む（条件付き）。ヘッダ表「主参照」の記入欄 | `\| 主参照 \| {{code-facts §… / DES-00X §… / REQ-001 FR… / followup-backlog §… / retrospective-digest §…}} \|` |
| `docs/instructions/templates/change-report-{num}.template.md:8, 45, 51` | 言及（反映先として書かせる） | `\| retrospective-log \| {{教訓の記録先 / なし}} \|` |
| `docs/instructions/templates/M{N}-{NN}-review-checklist.template.md:11, 22` ／ `M{N}-{NN}-{slug}.template.md:25, 49, 51, 315` | 言及（テンプレートの更新記録・注記） | ``   - テンプレート 1.2.0（2026-08-15）: **教訓 `E-125` を機構化**（`retrospective-log` §6.6.19 ／ M22 期の設計卓）。 `` |
| `docs/handover/design-instruction-playbook.md:122`（§0.1「二層化された引き継ぎ資料」） | 読む（指示書執筆時）。同じ節の L120 は「新セッション着手時は **両方を読む**」（playbook と handover の 2 つ） | `` 設計担当ミスの反省は二層化されている: **`retrospective-digest.md`(現役教訓のみ、指示書執筆時に必読)** と **`retrospective-log.md`(全期間の事例・経緯、アーカイブ参照用)**。… `` |
| `docs/handover/design-instruction-playbook.md:118` | 言及（§0.1 の資料一覧表の行） | `\| **retrospective-digest.md** \| 現役で意識すべき設計担当ミス教訓の蒸留版 \| 教訓の機構化状況が変わったとき \|` |
| `docs/handover/design-instruction-playbook.md:2898`（§12.B-1） | 必要になったら引く（毎回は渡さない） | `> \| **プロジェクトナレッジ常設** \| 設計書本体・playbook・digest・code-facts・docs-map・architecture-patterns・followup-backlog・model-allocation・templates/ \| **毎回渡さない。必要になったら検索して引く** \|` |
| `docs/handover/retrospective-digest.md:60–61`（digest 自身） | 読む（自己宣言） | `> **運用**: 設計担当 Claude は指示書執筆時に本書を必読とする。\`retrospective-log.md\` は` ／ `> 事例の事実関係を確認するアーカイブ参照用(毎回は読まない)。` |
| `docs/human-notes/phase-startup-kit/phase5-kickoff-startup-kit.md:142` | 読む（常時）＝起動キット | `\| 11 \| \`docs/handover/retrospective-digest.md\` \| **全文** \| **起動時必読**・指示書執筆前に毎回読む現役教訓。…` |
| `docs/human-notes/phase-startup-kit/phase5-kickoff-startup-kit.md:251` | 読む（常時）＝起動プロンプト本文 | `11. docs/handover/retrospective-digest.md(全文・起動時必読)。` |
| `docs/human-notes/phase-startup-kit/phase5-kickoff-startup-kit.md:166` | 読まない指示（log） | `\| \`docs/handover/retrospective-log.md\` \| **原則読まない**（コンテキストを圧迫する）。**更新はあなたの担当**——教訓のバッチマージのときに開く \|` |
| `docs/human-notes/milestone-startup-kit/m23-startup-kit.md:110, 212` | 読む（常時）＝起動キット（M23 向け） | `7. docs/handover/retrospective-digest.md(全文・起動時必読)。★鮮度に既知の欠落があります(タスク 2)。` |
| `docs/human-notes/milestone-startup-kit/m23-startup-kit.md:130` | 読まない指示（log） | `\| \`docs/handover/retrospective-log.md\` \| **原則読まない**(コンテキストを圧迫する)。**ただし更新はあなたの担当**…` |
| `docs/human-notes/milestone-startup-guide.md:53` | 読まない指示（log）／ digest は起動時必読 | `` > **`retrospective-log` は渡さない**(下表に残っているが、起動時の必読は **retrospective-digest**。log はマージ担当＝反映係が扱う)。… `` |
| `docs/handover/phase4-to-phase5-handover.md:215, 216` | 言及（宿題の一覧） | `` \| **6** \| **`retrospective-log` への教訓のマージ** \| **★`M40-01` §7 の 3 件 ＋ `M40-02` §7 の 4 件が未マージ。… `` |
| `docs/handover/roles-and-routing.md:123` | 言及（担当の責務） | `- 責務: マイルストーン切替・フェーズ移行時の**親（設計卓・Claude Code）**起動プロンプトの作成。docs-map・code-facts・retrospective/progressの蒸留の実施` |
| `docs/handover/session-prompts/20260912-chore-lane-derived-docs-and-retrospective.md` ／ `20260921-design-desk-handover.md` ／ `20260921-public-release-resume.md` | 編集・更新 ／ 言及（その回のセッションのタスクとして log へのマージや digest の再蒸留を指示） | 例 `20260921-design-desk-handover.md:95` `\`docs/handover/retrospective-log.md\` へ、次の 2 本の §7 に書かれた教訓をマージしてください。` |

- `docs/handover/` で起動キット・起動プロンプトにあたる名前のファイル（`find docs/handover -iname '*startup*' -o -iname '*kit*'`）は `phase3/m20-desk-startup-prompt.md` ／ `phase3/m24-desk-startup-prompt.md` ／ `phase3/M19-DESIGN-05-startup-moves-frame-model.md` の 3 本で、どれも `phase3/`（過去フェーズの置き場）にある。今のフェーズ向けの起動キットは `docs/human-notes/phase-startup-kit/phase5-kickoff-startup-kit.md` と `docs/human-notes/milestone-startup-kit/m23-startup-kit.md`（`find . -iname '*startup*'` で見つけた。それ以外は `docs/human-notes/archive/` の下）。
- **製造・レビュー・取り込み・RESEARCH の各コマンド**（`implement_plan`・`implement_plan_wt`・`implement_plan_full_wt`・`research_plan`・`research_plan_wt`・`incorporate_plan`・`incorporate_plan_wt`・`review_plan_wt`）**の本文には `retrospective` が 0 件**（上のファイル別ヒット数）。`review_plan.md` と `implement_plan_full.md`（Phase B のレビュー用プロンプト）だけが、digest の該当節を条件付きで読む指示を持つ。

---

### 想定外の発見（事実のみ）

1. `review_plan.md:164` と `implement_plan_full.md:229–230` は「`docs/handover/` は **87 ファイル・約 3.0MB**（`retrospective-log.md` 単体で **554KB**）」と書いているが、HEAD の実測は **232 ファイル・9,635,942 バイト**（`find docs/handover -type f \| wc -l` ／ `du -sb docs/handover`）、`retrospective-log.md` は **863,103 バイト**（`wc -c`）。
2. `E-N` という形の ID が少なくとも 4 つの ID 空間で使われている: retrospective の教訓 ／ RESEARCH 指示書の軸 E の小項目（`E-1`〜`E-5`）／ followup・phase3-overview の繰越 ID（`F12-3 / E-1` など）／ retrospective-log L666–667 の M7-04 期の不具合 ID（`E-2` ／ `E-3`）。境界付き正規表現だけでは区別できない。
3. digest は旧形式の ID（`M17-E3`〜`M19-E35`、31 種）で log の E-3〜E-35 付近を引いているが、digest 自身が対応を書いているのは `M17-E8` = `E-8` の 1 件だけ。
4. log の定義はファイル内で番号順に並んでいない（E-506〜E-523 が E-524〜E-595 の後ろ。B-1 に記載）。
5. log の E-596〜E-601（§6.6.26・§6.6.27、2026-09-23 マージ）は、digest には番号も範囲表記も無い。
6. 4 つの参照元（commands ／ templates ／ 現役の指示書 ／ playbook）から参照されている番号の最大は E-292。E-293〜E-601 の 309 件はどこからも参照されていない。
7. `AGENTS.md`・`CLAUDE.md`・`.codex/`・`.agents/`（Codex の Skill）には retrospective への言及が 0 件。digest を「起動時必読」としているのは、`docs/human-notes/` 配下の起動キット（phase5 ／ m23）と、キットを作るコマンド（`next_phase_kit` ／ `next_milestone_kit`）の生成規則だけ。


---

## §3 軸 C: テストの在庫と所要時間

### §3.1 在庫（C-1）

| 種類 | 単位 | 件数 | コマンド |
|---|---|---|---|
| Go | テストを持つパッケージ | **60**（全 69 パッケージ。残り 9 は `go test -json` で `skip`＝テストファイル無し） | `go list -f '{{if or .TestGoFiles .XTestGoFiles}}{{.ImportPath}}{{end}}' ./... \| grep -c .` → 60 ／ `go list ./... \| wc -l` → 69 ／ 集計スクリプトの `GO skip(no test files): 9` |
| Go | `*_test.go` ファイル | 228 | `find . -name '*_test.go' -not -path './web/node_modules/*' \| wc -l` |
| Go（`debug` タグ） | `internal/api/debug` のテスト | 既定の `go test ./...` には入らない（`//go:build debug`）。回す経路は `make test-go-debug` だけ（§4 D-1 の注） | — |
| Vitest | テストファイル | **234**（JSON レポーターの `testResults` 234 件と `find` が一致） | `find web/src -name '*.test.ts' -o -name '*.test.tsx' \| grep -v node_modules \| wc -l` |
| Vitest | テスト（`it`/`test`） | **2,974**（スイート 847）。3 回とも同数・全件 pass | 集計スクリプトの `VT suites,tests,pass,fail,files: (847, 2974, 2974, 0) 234` |
| E2E | spec ファイル | **81**（`web/e2e/support/` は除く） | `ls web/e2e/*.spec.ts \| wc -l` |
| E2E | テスト | **364**（実行時の件数。`e2e.out`「Running 364 tests using 1 worker」「364 passed (6.3m)」）。行頭 `test(` の行は 332（`grep -hoE '^\s*test(\.(only\|skip\|fixme\|fail))?\(' web/e2e/*.spec.ts \| wc -l`）。差 32 の内訳は数えていない（ループで生成する `test(` や字下げの形の違いを含みうる。**不明: 内訳は確かめていない**）。`test.skip(` / `test.fixme(` を持つ spec は 0（`grep -lE 'test\.(skip\|fixme)\(' web/e2e/*.spec.ts \| wc -l`） | 同左 |

### §3.2 全数の所要時間（C-2）

| 対象 | コマンド（逐語） | 1 回目 | 2 回目 | 3 回目 | 中央値 | 結果 |
|---|---|---|---|---|---|---|
| Go | `go test -count=1 -json ./...`（リポジトリのルート） | 63.42 秒 | 16.13 秒 | 16.86 秒 | **16.86 秒** | 3 回とも rc=0 |
| Vitest | `pnpm exec vitest run --reporter=json --outputFile=<S>/vt$i.json`（`web/`） | 95.68 秒 | 96.84 秒 | 93.08 秒 | **95.68 秒** | 3 回とも rc=0・2,974 pass |
| E2E | `PW_EXECUTABLE_PATH=/opt/pw-browsers/chromium make e2e`（ルート） | 377.07 秒 | — | — | **377.07 秒（1 回）** | rc=0・364 passed・flaky 0・failed 0 |

- 壁時計は `date +%s.%N` の差（§0.2 の計測スクリプト）。
- **Go の 1 回目の 63.4 秒はテストバイナリのビルドを含む**（1 回目の `cmd/tacpendium` のパッケージ時間が 31.49 秒、2・3 回目は 2.65 ／ 2.44 秒＝§3.3）。
- `make test-web` の逐語は `cd web && pnpm test -- --run`（Makefile 134 行付近）。本計測は JSON を出すため `pnpm exec vitest run --reporter=json …` で回した（`vitest run` と同じ対象＝`vite.config.ts` の `test.include: ["src/**/*.test.{ts,tsx}"]`）。
- E2E の 377.1 秒には、`webServer` の `pnpm build` と `go run -tags=debug ./cmd/tacpendium` の起動が含まれる（`playwright.config.ts`）。**各テストの所要時間（list レポーターの括弧内）の合計は 345.4 秒**で、壁時計との差は 31.7 秒（ビルド・起動・終了の内訳は取れていない）。
- **前提 (2)「`make e2e` が HEAD で緑」は満たされた**（指示書ヘッダの前提）。

### §3.3 単位ごとの上位 10（C-3）

**Go（パッケージ。`go test -json` の、`Test` を持たない `pass` 行の `Elapsed`。3 回の中央値。割合は 60＋9 パッケージの中央値の合計 44.02 秒に対するもの）**

| パッケージ | 3 回の値（秒） | 中央値（秒） | 割合 |
|---|---|---|---|
| `internal/infra/migration` | 18.43 / 10.89 / 11.51 | 11.51 | 26.1% |
| `internal/api/auth` | 10.43 / 6.59 / 6.81 | 6.81 | 15.5% |
| `internal/service/auth` | 7.24 / 5.18 / 5.79 | 5.79 | 13.2% |
| `internal/service/combo` | 4.70 / 4.04 / 4.00 | 4.04 | 9.2% |
| `cmd/tacpendium` | 31.49 / 2.65 / 2.44 | 2.65 | 6.0% |
| `internal/service/setup` | 1.76 / 1.34 / 1.36 | 1.36 | 3.1% |
| `internal/repository/combo` | 1.58 / 0.98 / 1.26 | 1.26 | 2.9% |
| `internal/infra/db` | 1.33 / 1.04 / 1.15 | 1.15 | 2.6% |
| `internal/service/preset` | 1.26 / 0.79 / 0.81 | 0.81 | 1.8% |
| `internal/aliasindex` | 0.81 / 0.78 / 0.80 | 0.80 | 1.8% |

- 上位 10 の合計は 36.18 秒（44.02 秒の 82.2%）。パッケージは並列に走るため、パッケージ時間の合計（44.02 秒）は壁時計（16.86 秒）と一致しない。
- パッケージ名の接頭辞 `github.com/plexiblinp/tacpendium/` は省いた。

**Vitest（テストファイル。JSON レポーターの `testResults[].endTime − startTime`。3 回の中央値。割合は 234 ファイルの中央値の合計 73.79 秒に対するもの）**

| ファイル（`web/` 起点） | 3 回の値（秒） | 中央値（秒） | 割合 |
|---|---|---|---|
| `src/features/combo/components/RecipeBuilder.test.tsx` | 5.40 / 5.24 / 5.10 | 5.24 | 7.1% |
| `src/features/combo/components/ComboEditorBasicFields.test.tsx` | 4.63 / 4.32 / 4.34 | 4.34 | 5.9% |
| `src/features/combo/components/VirtualController/VirtualController.test.tsx` | 3.12 / 3.07 / 3.20 | 3.12 | 4.2% |
| `src/features/combo/components/ModifiersEditor.test.tsx` | 3.06 / 2.65 / 3.07 | 3.06 | 4.1% |
| `src/features/combo-io/run-export.test.ts` | 2.12 / 2.12 / 2.12 | 2.12 | 2.9% |
| `src/features/combo/components/ComboListFilters.test.tsx` | 2.11 / 2.16 / 2.01 | 2.11 | 2.9% |
| `src/features/physical-input/modalSuppression.test.tsx` | 2.07 / 2.46 / 2.04 | 2.07 | 2.8% |
| `src/features/combo/components/ComboEditor.test.tsx` | 1.93 / 1.88 / 1.80 | 1.88 | 2.5% |
| `src/features/combo-io/components/ExportDialog.test.tsx` | 1.86 / 1.91 / 1.56 | 1.86 | 2.5% |
| `src/features/physical-input/commandMode.test.tsx` | 1.57 / 1.69 / 1.78 | 1.69 | 2.3% |

- 上位 10 の合計は 27.49 秒（73.79 秒の 37.3%）。ファイル時間はテストの実行区間であり、jsdom 環境の準備・モジュールの変換は含まない。ファイルは並列に走るため、合計は壁時計（95.68 秒）と一致しない。

**E2E（spec。list レポーターの各テスト行の括弧内の時間を spec ごとに合計。1 回。割合は 364 テストの合計 345.4 秒に対するもの）**

| spec | テスト数 | 合計（秒） | 割合 |
|---|---|---|---|
| `m37-02-controller-height.spec.ts` | 27 | 39.6 | 11.5% |
| `m18-03c-drainage.spec.ts` | 6 | 16.6 | 4.8% |
| `m21-06-command-motion.spec.ts` | 7 | 13.1 | 3.8% |
| `m24-04-editor-input-safety.spec.ts` | 14 | 11.2 | 3.3% |
| `m31-02-character-picker-drag.spec.ts` | 10 | 10.3 | 3.0% |
| `m27-02b-required-and-oki-states.spec.ts` | 10 | 10.0 | 2.9% |
| `m37-01-position-mass-input.spec.ts` | 9 | 8.9 | 2.6% |
| `m38-01-required-and-unspecified.spec.ts` | 12 | 8.5 | 2.5% |
| `m17-05b-export-flow.spec.ts` | 3 | 8.5 | 2.4% |
| `m22-02-login-and-user-select.spec.ts` | 15 | 8.4 | 2.4% |

- 上位 10 の合計は 135.1 秒（345.4 秒の 39.1%）。集計で拾ったテスト行は 364 件・81 spec（集計スクリプトの `E2E parsed tests: 364 specs: 81 sum: 345.4`）。

### §3.4 E2E の実行経路（C-4）

- E2E は **`make e2e` の 1 経路だけ**で回した（`PW_EXECUTABLE_PATH` を付けて。Playwright を直接叩いていない＝`D-599`）。
- `playwright.config.ts` の `reporter` は `"list"` 固定であり、Playwright の JSON 結果ファイルは `make e2e` 経由では出ない。**⇒ spec ごとの時間は list レポーターの出力（各テスト行末尾の `(1.5s)` 等）を集計して取った。** テストごとの時間は取れた。**取れなかったもの**＝spec の `beforeAll`/`afterAll` 等、テスト行に計上されない時間と、webServer のビルド・起動の内訳（list の出力にテスト以外の時刻が無いため）。


---

## §4 軸 D: 変更 → テストの対応の手がかり


### §4.0 D-2 Vitest の関連実行（本節は製造担当が HEAD で直接確かめた）

- **HEAD の Vitest の版**: `vitest/3.2.7 linux-x64 node-v22.22.2`（`cd web && node_modules/.bin/vitest --version`）。**新規依存は足していない。**
- **手段の有無**（`cd web && node_modules/.bin/vitest --help 2>&1 | grep -nE 'related|--changed|list'` の出力・逐語）:

```
8:  related [...filters]  
13:  list [...filters]     
18:  $ vitest related --help
23:  $ vitest list --help
60:  --changed [since]                                     Run tests that are affected by the changed files (default: false) 
```

  ⇒ サブコマンド `related`（引数に与えたソースファイルを import で辿って関連するテストを回す）と、オプション `--changed [since]`（Git の変更ファイルに関連するテストを回す）の両方が、HEAD の版に在る。
- **例＝`src/lib/browser-storage.ts`**（`AGENTS.md` §10.X のストレージヘルパ）:
  - コマンド（逐語）: `cd web && pnpm exec vitest related src/lib/browser-storage.ts --run --reporter=json --outputFile=<S>/m/rel.json`
  - 結果: rc=0 ／ **54 テストファイル・775 テスト** ／ 壁時計 **33.68 秒**（全数は 234 ファイル・2,974 テスト・中央値 95.68 秒＝§3.2）。
  - 同ファイルを文字列 `browser-storage` で直接 import しているソースは 14 ファイル（`grep -rl "browser-storage" web/src --include=*.ts --include=*.tsx \| wc -l`。テストファイルを含む）。`related` は推移的な import を辿るため、選ばれたテストファイル（54）はこれより多い。
  - 選ばれた 54 ファイル（JSON の `testResults[].name`・`web/` 起点・出力順）: `src/App.test.tsx` ／ `src/hooks/useSessionStorage.test.ts` ／ `src/lib/browser-storage.test.ts` ／ `src/pages/ComboDetailPage.setupDelete.test.tsx` ／ `src/pages/ComboDetailPage.test.tsx` ／ `src/pages/ComboEditorPage.character.test.tsx` ／ `src/pages/ComboListPage.banners.test.tsx` ／ `src/pages/ComparePage.character.test.tsx` ／ `src/pages/ComparePage.test.tsx` ／ `src/pages/GameUpdateCombosPage.test.tsx` ／ `src/pages/HomePage.test.tsx` ／ `src/pages/PunishPages.defaultCharacter.test.tsx` ／ `src/pages/SettingsPage.test.tsx` ／ `src/pages/SetupEditorPage.conflict.test.tsx` ／ `src/pages/SetupEditorPage.copy.test.tsx` ／ `src/pages/SetupEditorPage.preSaveDuplicate.test.tsx` ／ `src/pages/SetupEditorPage.test.tsx` ／ `src/pages/TrashPage.character.test.tsx` ／ `src/pages/TrashPage.i18n.test.tsx` ／ `src/pages/WizardPage.test.tsx` ／ `src/features/auth/PasswordForms.test.tsx` ／ `src/features/config/SettingsSectionNetwork.qr.test.tsx` ／ `src/features/config/SettingsSectionNetwork.test.tsx` ／ `src/features/config/SettingsSectionUser.logout.test.tsx` ／ `src/features/config/useUpdateConfig.test.ts` ／ `src/features/gamepad/gamepad-storage.test.ts` ／ `src/features/gamepad/gamepadRecipeInput.test.tsx` ／ `src/features/gamepad/gamepadShortcut.test.tsx` ／ `src/features/intake/user-rules-storage.test.ts` ／ `src/features/keyboard/keyboardRecipeInput.test.tsx` ／ `src/features/physical-input/commandMode.test.tsx` ／ `src/features/physical-input/modalSuppression.test.tsx` ／ `src/features/onboarding/OnboardingBanner.test.tsx` ／ `src/features/wizard/Step07Password.test.tsx` ／ `src/features/combo/hooks/useColumnVisibility.test.ts` ／ `src/features/combo/hooks/useComboListFilters.test.tsx` ／ `src/features/combo/hooks/useRecipeFullView.test.tsx` ／ `src/features/combo/components/AddComboToCompareModal.test.tsx` ／ `src/features/combo/components/ComboEditor.conflict.test.tsx` ／ `src/features/combo/components/ComboEditor.preSaveDuplicate.test.tsx` ／ `src/features/combo/components/ComboEditor.test.tsx` ／ `src/features/combo/components/ComboListFilters.test.tsx` ／ `src/features/combo/components/ComboTable.test.tsx` ／ `src/features/combo/components/ComboTableRow.test.tsx` ／ `src/features/combo/components/CompareTable.test.tsx` ／ `src/features/combo/components/RecipeBuilder.test.tsx` ／ `src/features/combo/components/SetupInputRow.test.tsx` ／ `src/features/combo/components/SetupRegistrationSection.test.tsx` ／ `src/features/gamepad/components/GamepadInputNotice.test.tsx` ／ `src/features/mycombo/components/MyComboPage.test.tsx` ／ `src/features/setplay/components/SetplayLimitationNotice.test.tsx` ／ `src/features/setplay/components/SetplaySuggestionSection.test.tsx` ／ `src/features/setup/components/SetupRecipeEditor.test.tsx` ／ `src/features/combo/components/VirtualController/VirtualController.test.tsx`
- `--changed` は本調査では実行していない（作業ツリーに変更が無いため、HEAD では対象 0 になる）。**⇒ 使えることは `--help` の出力で確かめただけである。**
- 既存のフック・Makefile・CI・コマンドで `related` / `--changed` を使っている箇所は 0（`grep -rnE 'vitest (related|.*--changed)|--changed' Makefile .claude/ .github/ .codex/ scripts/` の出力なし）。


### §4.1 明細: D-1・D-3・D-4・D-5

- 観測 commit: `d440b4444e00cfc5fcbb91fb3d5851fc66871eb8`（`git rev-parse HEAD`）／ 実施日 2026-09-23
- 実行環境: Linux 6.18.44（x86_64）・`nproc`=4・go1.26.8 linux/amd64。**テスト・ビルド・E2E・vitest は 1 本も実行していない**（使ったのは `go list`・`git`・`grep`・`find` だけ）。
- リポジトリ内の変更は 0。本ファイルと一時スクリプトは scratchpad `/tmp/claude-0/-home-user-combomgr/b3ac28b5-6663-5de8-8b15-43fd36954531/scratchpad/` にだけ置いた。
- 経緯: 先に書いた `axisDE.md` の 1〜141 行目（D の本文）が、並行作業のファイル名衝突で失われた。本ファイルは中間データ `d1_table.md`・`d3_route.md`・`d3_spec.md`・`d5_out.txt`（どれも同じセッションで生成したもの。行数は 71／26／83／83＝`grep -c '' <file>` で数え、それぞれ 69・24・81 行と 10 サブ分に一致）とスクリプト `d1.py`・`d3.py`・`d5.py` から作り直した。E は `axisDE.md` の 142 行目以降が正本。
- 判断・提案は含めない（指示書 §0.3）。D-2 は本メモの範囲外。

---

#### D-1 Go — 「このパッケージを変えたら、どのパッケージのテストが効くか」

##### 方法

1. 母集団: `go list ./... | wc -l` → **69 パッケージ**。
2. テストを持つパッケージの判定: `go list -f '{{.ImportPath}} T={{len .TestGoFiles}} X={{len .XTestGoFiles}}' ./...` を使い、**`TestGoFiles` か `XTestGoFiles` の少なくとも一方が空でない**ものを数えた＝**60 パッケージ**。残る 9 は `no test files`。★既定のビルドタグで数えている（`debug` タグでしかビルドされないテストは下の注を参照）。
3. 逆引きの元データ（2 通りで独立に求め、結果が一致することを確かめた）:
   - **方法 1（採用）**: `go list -test -f '{{.ImportPath}}|{{join .Deps " "}}' ./... > golist_test.txt` のうち、ImportPath が `.test` で終わる行（テストバイナリ 60 行）の `Deps` を使う。`Deps` はテストバイナリの推移的依存の全体で、`TestImports` と `XTestImports` 経由の依存（例: `internal/testutil/dbtest`）も含む。テスト用に再コンパイルされた版に付く `" [xxx.test]"` は剥がして同一視した。
   - **方法 2（照合用）**: `go list -f '{{.ImportPath}}|{{len .TestGoFiles}}|{{len .XTestGoFiles}}|{{join .Imports " "}}|{{join .TestImports " "}}|{{join .XTestImports " "}}|{{join .Deps " "}}' ./... > golist.txt` を使う。テストを持つ各パッケージ P について、`{P}` と、`Imports ∪ TestImports ∪ XTestImports` の各要素 i、その `Deps(i)` を合わせた集合をモジュール内に限って作る（`P_test` 自身は除く）。
   - **結果: 60 パッケージすべてで方法 1 と方法 2 の集合が一致した（不一致 0）。** `d1.py` の出力「`tested 60 m1 binaries 60` / `m1!=m2 0`」。
4. 各パッケージ Q について、Q を依存集合（自身を含む）に持つテストバイナリを数え、多い順（同数は名前順）に並べた。

`d1.py`（逐語）:

```python
import re,collections
SP='/tmp/claude-0/-home-user-combomgr/b3ac28b5-6663-5de8-8b15-43fd36954531/scratchpad/'
MOD='github.com/plexiblinp/tacpendium'
def short(p): return p[len(MOD)+1:] if p.startswith(MOD+'/') else ('(root)' if p==MOD else p)
strip=lambda s: re.sub(r' \[.*\]$','',s)
pk={}
for l in open(SP+'golist.txt'):
    ip,t,x,imp,ti,xi,deps=l.rstrip('\n').split('|')
    pk[ip]=dict(t=int(t),x=int(x),imp=imp.split(),ti=ti.split(),xi=xi.split(),deps=set(deps.split()))
mods=[p for p in pk]
tested=[p for p in pk if pk[p]['t']+pk[p]['x']>0]
# method1: .test binary deps
m1={}
for l in open(SP+'golist_test.txt'):
    ip,deps=l.rstrip('\n').split('|',1)
    if ip.endswith('.test'):
        base=ip[:-5]
        s={strip(d) for d in deps.split()}
        m1[base]={d for d in s if d==MOD or d.startswith(MOD+'/')}
        m1[base].discard(base+'_test')
        m1[base].add(base)
# method2: closure via Imports+TestImports+XTestImports
m2={}
for p in tested:
    s={p}
    for i in pk[p]['imp']+pk[p]['ti']+pk[p]['xi']:
        i=strip(i)
        if i==p+'_test': continue
        if i in pk: s.add(i); s|= {d for d in pk[i]['deps'] if d in pk}
    m2[p]=s
print('tested',len(tested),'m1 binaries',len(m1))
diff=[p for p in tested if m1.get(p)!=m2[p]]
print('m1!=m2',len(diff))
for p in diff: print(short(p), 'only m1', sorted(map(short,m1.get(p,set())-m2[p])), 'only m2', sorted(map(short,m2[p]-m1.get(p,set()))))
rev=collections.defaultdict(set)
for t,s in m1.items():
    for d in s: rev[d].add(t)
rows=sorted(mods,key=lambda p:(-len(rev[p]),short(p)))
out=[]
out.append('| # | パッケージ | 自身にテスト | 逆引きテストパッケージ数 | テストが効くパッケージ（自身を含む） |')
out.append('|---|---|---|---|---|')
for n,p in enumerate(rows,1):
    own='あり(T=%d,X=%d)'%(pk[p]['t'],pk[p]['x']) if p in m1 else 'なし'
    lst=', '.join(sorted(short(x) for x in rev[p])) if len(rev[p])<=60 else ''
    out.append('| %d | `%s` | %s | %d | %s |'%(n,short(p),own,len(rev[p]),lst))
open(SP+'d1_table.md','w').write('\n'.join(out)+'\n')
print(len(rows))
```

##### 表（69 パッケージ・逆引き件数の多い順）

`(root)` はモジュールルート `github.com/plexiblinp/tacpendium`。`embed_migrations.go` が `//go:embed migrations/*.sql` を持つ（`go list -f '{{.EmbedPatterns}}' .` → `[migrations/*.sql]`）。T/X は `TestGoFiles`/`XTestGoFiles` のファイル数。

| # | パッケージ | 自身にテスト | 逆引きテストパッケージ数 | テストが効くパッケージ（自身を含む） |
|---|---|---|---|---|
| 1 | `internal/model` | あり(T=1,X=2) | 44 | cmd/tacpendium, internal/aliasindex, internal/api/auth, internal/api/character, internal/api/combo, internal/api/comboio, internal/api/config, internal/api/inputresolve, internal/api/intake, internal/api/middleware, internal/api/move, internal/api/notice, internal/api/preset, internal/api/punish, internal/api/setplay, internal/api/setup, internal/api/tag, internal/infra/migration, internal/model, internal/recipehash, internal/repository/character, internal/repository/combo, internal/repository/move, internal/repository/preset, internal/repository/punish, internal/repository/setup, internal/repository/tag, internal/service/character, internal/service/combo, internal/service/comboio, internal/service/comboio/csvcore, internal/service/inputresolve, internal/service/intake, internal/service/move, internal/service/movewarning, internal/service/notation, internal/service/preset, internal/service/punishfinder, internal/service/punishlist, internal/service/setplay, internal/service/setup, internal/service/tag, internal/service/user, internal/service/validation |
| 2 | `internal/infra/db` | あり(T=3,X=3) | 39 | cmd/tacpendium, internal/aliasindex, internal/api/auth, internal/api/character, internal/api/combo, internal/api/comboio, internal/api/config, internal/api/inputresolve, internal/api/intake, internal/api/middleware, internal/api/move, internal/api/notice, internal/api/preset, internal/api/tag, internal/config, internal/infra/datadir, internal/infra/db, internal/infra/log, internal/infra/migration, internal/repository/character, internal/repository/combo, internal/repository/move, internal/repository/movecommand, internal/repository/preset, internal/repository/punish, internal/repository/setup, internal/repository/tag, internal/service/auth, internal/service/combo, internal/service/comboio, internal/service/config, internal/service/inputresolve, internal/service/notation, internal/service/preset, internal/service/punishfinder, internal/service/setup, internal/service/tag, internal/service/user, internal/testutil/dbtest |
| 3 | `(root)` | なし | 30 | cmd/tacpendium, internal/aliasindex, internal/api/character, internal/api/combo, internal/api/inputresolve, internal/api/intake, internal/api/move, internal/api/notice, internal/api/preset, internal/api/tag, internal/infra/db, internal/infra/migration, internal/repository/character, internal/repository/combo, internal/repository/move, internal/repository/movecommand, internal/repository/preset, internal/repository/punish, internal/repository/setup, internal/repository/tag, internal/service/combo, internal/service/comboio, internal/service/inputresolve, internal/service/notation, internal/service/preset, internal/service/punishfinder, internal/service/setup, internal/service/tag, internal/service/user, internal/testutil/dbtest |
| 4 | `internal/infra/migration` | あり(T=0,X=30) | 30 | cmd/tacpendium, internal/aliasindex, internal/api/character, internal/api/combo, internal/api/inputresolve, internal/api/intake, internal/api/move, internal/api/notice, internal/api/preset, internal/api/tag, internal/infra/db, internal/infra/migration, internal/repository/character, internal/repository/combo, internal/repository/move, internal/repository/movecommand, internal/repository/preset, internal/repository/punish, internal/repository/setup, internal/repository/tag, internal/service/combo, internal/service/comboio, internal/service/inputresolve, internal/service/notation, internal/service/preset, internal/service/punishfinder, internal/service/setup, internal/service/tag, internal/service/user, internal/testutil/dbtest |
| 5 | `internal/testutil/dbtest` | あり(T=0,X=2) | 30 | cmd/tacpendium, internal/aliasindex, internal/api/character, internal/api/combo, internal/api/inputresolve, internal/api/intake, internal/api/move, internal/api/notice, internal/api/preset, internal/api/tag, internal/infra/db, internal/infra/migration, internal/repository/character, internal/repository/combo, internal/repository/move, internal/repository/movecommand, internal/repository/preset, internal/repository/punish, internal/repository/setup, internal/repository/tag, internal/service/combo, internal/service/comboio, internal/service/inputresolve, internal/service/notation, internal/service/preset, internal/service/punishfinder, internal/service/setup, internal/service/tag, internal/service/user, internal/testutil/dbtest |
| 6 | `internal/repository/combo` | あり(T=1,X=8) | 17 | cmd/tacpendium, internal/api/combo, internal/api/comboio, internal/api/preset, internal/api/punish, internal/api/setplay, internal/api/setup, internal/infra/migration, internal/repository/combo, internal/repository/setup, internal/service/combo, internal/service/comboio, internal/service/notation, internal/service/preset, internal/service/punishfinder, internal/service/setplay, internal/service/setup |
| 7 | `internal/repository/preset` | あり(T=0,X=3) | 17 | cmd/tacpendium, internal/aliasindex, internal/api/combo, internal/api/comboio, internal/api/intake, internal/api/preset, internal/api/setplay, internal/api/setup, internal/infra/migration, internal/repository/preset, internal/repository/setup, internal/service/combo, internal/service/comboio, internal/service/notation, internal/service/preset, internal/service/setplay, internal/service/setup |
| 8 | `internal/recipehash` | あり(T=1,X=0) | 15 | cmd/tacpendium, internal/api/combo, internal/api/comboio, internal/api/preset, internal/api/setplay, internal/api/setup, internal/infra/migration, internal/recipehash, internal/repository/setup, internal/service/combo, internal/service/comboio, internal/service/notation, internal/service/preset, internal/service/setplay, internal/service/setup |
| 9 | `internal/repository/setup` | あり(T=0,X=4) | 14 | cmd/tacpendium, internal/api/combo, internal/api/comboio, internal/api/preset, internal/api/setplay, internal/api/setup, internal/infra/migration, internal/repository/setup, internal/service/combo, internal/service/comboio, internal/service/notation, internal/service/preset, internal/service/setplay, internal/service/setup |
| 10 | `internal/service/notation` | あり(T=1,X=4) | 14 | cmd/tacpendium, internal/api/combo, internal/api/comboio, internal/api/preset, internal/api/setplay, internal/api/setup, internal/infra/migration, internal/repository/setup, internal/service/combo, internal/service/comboio, internal/service/notation, internal/service/preset, internal/service/setplay, internal/service/setup |
| 11 | `internal/service/validation` | あり(T=0,X=2) | 14 | cmd/tacpendium, internal/api/combo, internal/api/comboio, internal/api/setplay, internal/api/setup, internal/infra/migration, internal/repository/setup, internal/service/combo, internal/service/comboio, internal/service/notation, internal/service/preset, internal/service/setplay, internal/service/setup, internal/service/validation |
| 12 | `internal/config` | あり(T=3,X=0) | 13 | cmd/tacpendium, internal/api/auth, internal/api/combo, internal/api/comboio, internal/api/config, internal/api/middleware, internal/api/preset, internal/api/tag, internal/config, internal/infra/log, internal/service/auth, internal/service/config, internal/service/preset |
| 13 | `internal/service/setup` | あり(T=1,X=11) | 13 | cmd/tacpendium, internal/api/combo, internal/api/comboio, internal/api/setplay, internal/api/setup, internal/infra/migration, internal/repository/setup, internal/service/combo, internal/service/comboio, internal/service/notation, internal/service/preset, internal/service/setplay, internal/service/setup |
| 14 | `internal/repository/game` | なし | 9 | cmd/tacpendium, internal/api/combo, internal/api/comboio, internal/infra/migration, internal/service/combo, internal/service/comboio, internal/service/notation, internal/service/preset, internal/service/setup |
| 15 | `internal/service/combo` | あり(T=2,X=23) | 9 | cmd/tacpendium, internal/api/combo, internal/api/comboio, internal/infra/migration, internal/service/combo, internal/service/comboio, internal/service/notation, internal/service/preset, internal/service/setup |
| 16 | `internal/moveindex` | あり(T=1,X=0) | 8 | cmd/tacpendium, internal/api/inputresolve, internal/api/intake, internal/moveindex, internal/repository/movecommand, internal/seedgen, internal/service/inputresolve, internal/service/intake |
| 17 | `internal/service/auth` | あり(T=2,X=0) | 8 | cmd/tacpendium, internal/api/auth, internal/api/combo, internal/api/comboio, internal/api/middleware, internal/api/preset, internal/api/tag, internal/service/auth |
| 18 | `internal/api/auth` | あり(T=0,X=1) | 7 | cmd/tacpendium, internal/api/auth, internal/api/combo, internal/api/comboio, internal/api/middleware, internal/api/preset, internal/api/tag |
| 19 | `internal/api/middleware` | あり(T=0,X=4) | 7 | cmd/tacpendium, internal/api/auth, internal/api/combo, internal/api/comboio, internal/api/middleware, internal/api/preset, internal/api/tag |
| 20 | `internal/sanumber` | あり(T=0,X=1) | 7 | cmd/tacpendium, internal/aliasindex, internal/api/intake, internal/sanumber, internal/seedgen, internal/service/intake, internal/service/preset |
| 21 | `internal/aliasnorm` | あり(T=0,X=2) | 6 | cmd/tacpendium, internal/aliasindex, internal/aliasnorm, internal/api/intake, internal/service/intake, internal/service/preset |
| 22 | `internal/repository/move` | あり(T=1,X=3) | 6 | cmd/tacpendium, internal/api/comboio, internal/api/move, internal/repository/move, internal/service/comboio, internal/service/move |
| 23 | `internal/repository/punish` | あり(T=0,X=2) | 6 | cmd/tacpendium, internal/api/punish, internal/infra/migration, internal/repository/punish, internal/service/punishfinder, internal/service/punishlist |
| 24 | `internal/repository/tag` | あり(T=0,X=1) | 6 | cmd/tacpendium, internal/api/tag, internal/repository/tag, internal/service/comboio, internal/service/tag, internal/service/user |
| 25 | `internal/aliasindex` | あり(T=0,X=4) | 5 | cmd/tacpendium, internal/aliasindex, internal/api/intake, internal/service/intake, internal/service/preset |
| 26 | `internal/repository/character` | あり(T=0,X=1) | 5 | cmd/tacpendium, internal/api/character, internal/repository/character, internal/service/character, internal/service/comboio |
| 27 | `internal/repository/movecommand` | あり(T=0,X=1) | 5 | cmd/tacpendium, internal/api/inputresolve, internal/api/intake, internal/repository/movecommand, internal/service/inputresolve |
| 28 | `internal/service/comboio/csvcore` | あり(T=5,X=0) | 5 | cmd/tacpendium, internal/api/comboio, internal/api/intake, internal/service/comboio, internal/service/comboio/csvcore |
| 29 | `internal/repository/setplay` | なし | 4 | cmd/tacpendium, internal/api/setplay, internal/infra/migration, internal/service/setplay |
| 30 | `internal/service/config` | あり(T=1,X=0) | 4 | cmd/tacpendium, internal/api/config, internal/service/config, internal/service/preset |
| 31 | `internal/service/punishfinder` | あり(T=5,X=0) | 4 | cmd/tacpendium, internal/api/punish, internal/infra/migration, internal/service/punishfinder |
| 32 | `internal/service/setplay` | あり(T=5,X=0) | 4 | cmd/tacpendium, internal/api/setplay, internal/infra/migration, internal/service/setplay |
| 33 | `internal/service/tag` | あり(T=0,X=1) | 4 | cmd/tacpendium, internal/api/tag, internal/service/comboio, internal/service/tag |
| 34 | `internal/api/setup` | あり(T=0,X=5) | 3 | cmd/tacpendium, internal/api/combo, internal/api/setup |
| 35 | `internal/infra/datadir` | あり(T=1,X=1) | 3 | cmd/tacpendium, internal/api/notice, internal/infra/datadir |
| 36 | `internal/service/character` | あり(T=1,X=0) | 3 | cmd/tacpendium, internal/api/character, internal/service/character |
| 37 | `internal/service/comboio` | あり(T=0,X=4) | 3 | cmd/tacpendium, internal/api/comboio, internal/service/comboio |
| 38 | `internal/service/inputresolve` | あり(T=0,X=1) | 3 | cmd/tacpendium, internal/api/inputresolve, internal/service/inputresolve |
| 39 | `internal/service/intake` | あり(T=2,X=0) | 3 | cmd/tacpendium, internal/api/intake, internal/service/intake |
| 40 | `internal/service/move` | あり(T=1,X=0) | 3 | cmd/tacpendium, internal/api/move, internal/service/move |
| 41 | `internal/service/movewarning` | あり(T=1,X=0) | 3 | cmd/tacpendium, internal/api/move, internal/service/movewarning |
| 42 | `internal/service/preset` | あり(T=0,X=4) | 3 | cmd/tacpendium, internal/api/preset, internal/service/preset |
| 43 | `internal/service/punishlist` | あり(T=2,X=0) | 3 | cmd/tacpendium, internal/api/punish, internal/service/punishlist |
| 44 | `internal/api/character` | あり(T=0,X=1) | 2 | cmd/tacpendium, internal/api/character |
| 45 | `internal/api/combo` | あり(T=1,X=13) | 2 | cmd/tacpendium, internal/api/combo |
| 46 | `internal/api/comboio` | あり(T=0,X=3) | 2 | cmd/tacpendium, internal/api/comboio |
| 47 | `internal/api/config` | あり(T=0,X=1) | 2 | cmd/tacpendium, internal/api/config |
| 48 | `internal/api/inputresolve` | あり(T=0,X=1) | 2 | cmd/tacpendium, internal/api/inputresolve |
| 49 | `internal/api/intake` | あり(T=0,X=1) | 2 | cmd/tacpendium, internal/api/intake |
| 50 | `internal/api/move` | あり(T=0,X=1) | 2 | cmd/tacpendium, internal/api/move |
| 51 | `internal/api/notice` | あり(T=0,X=2) | 2 | cmd/tacpendium, internal/api/notice |
| 52 | `internal/api/preset` | あり(T=0,X=4) | 2 | cmd/tacpendium, internal/api/preset |
| 53 | `internal/api/punish` | あり(T=0,X=1) | 2 | cmd/tacpendium, internal/api/punish |
| 54 | `internal/api/setplay` | あり(T=1,X=0) | 2 | cmd/tacpendium, internal/api/setplay |
| 55 | `internal/api/static` | あり(T=1,X=0) | 2 | cmd/tacpendium, internal/api/static |
| 56 | `internal/api/tag` | あり(T=0,X=2) | 2 | cmd/tacpendium, internal/api/tag |
| 57 | `internal/desktop` | あり(T=1,X=0) | 2 | cmd/tacpendium, internal/desktop |
| 58 | `internal/gameversion` | あり(T=1,X=0) | 2 | internal/gameversion, internal/seedgen |
| 59 | `internal/infra/log` | あり(T=1,X=0) | 2 | cmd/tacpendium, internal/infra/log |
| 60 | `internal/infra/netutil` | あり(T=2,X=0) | 2 | cmd/tacpendium, internal/infra/netutil |
| 61 | `internal/repository/user` | なし | 2 | cmd/tacpendium, internal/service/user |
| 62 | `internal/service/user` | あり(T=0,X=1) | 2 | cmd/tacpendium, internal/service/user |
| 63 | `cmd/tacpendium` | あり(T=8,X=0) | 1 | cmd/tacpendium |
| 64 | `internal/api/debug` | なし | 1 | cmd/tacpendium |
| 65 | `internal/api/health` | なし | 1 | cmd/tacpendium |
| 66 | `internal/api/user` | なし | 1 | cmd/tacpendium |
| 67 | `internal/seedgen` | あり(T=11,X=0) | 1 | internal/seedgen |
| 68 | `cmd/genicon` | なし | 0 |  |
| 69 | `cmd/seedgen` | なし | 0 |  |

集計（上の表から）:
- 逆引きが 30 件以上: `internal/model`(44) ／ `internal/infra/db`(39) ／ `(root)`＝`migrations/*.sql`(30) ／ `internal/infra/migration`(30) ／ `internal/testutil/dbtest`(30)。
- 逆引きが 0 件: `cmd/genicon` ／ `cmd/seedgen`（どちらもテストを持たず、どのテストバイナリの依存にも入らない）。
- `internal/gameversion` と `internal/seedgen` の逆引きには `cmd/tacpendium` が入らない（`cmd/tacpendium` のテストバイナリはこの 2 つを依存に持たない）。

注（ビルドタグ）:
- 既定タグで無視されるファイル（`go list -f '{{.ImportPath}} {{.IgnoredGoFiles}}' ./...`）: `(root)` の `embed_web_release.go` ／ `internal/api/debug` の `game_version.go handler.go handler_test.go routes.go` ／ `internal/desktop` の `desktop_windows.go tray_sizes_windows_amd64.go tray_windows.go`。
- `internal/api/debug/handler_test.go` は 1 行目が `//go:build debug` である。`go list -tags debug -f '{{.ImportPath}} T={{len .TestGoFiles}} X={{len .XTestGoFiles}}' ./internal/api/debug` → `T=0 X=1`。★上の表（既定タグ）では `internal/api/debug` を「テストなし」に数えている。`-tags debug` で作るテストバイナリのモジュール内の依存は `(root)`, `internal/api/debug`, `internal/gameversion`, `internal/infra/datadir`, `internal/infra/db`, `internal/infra/migration`, `internal/repository/game`, `internal/testutil/dbtest`（`go list -tags debug -test -f '{{.ImportPath}}|{{join .Deps " "}}' ./internal/api/debug` の `.test` 行から）。
- `-tags debug` でテストを回す経路は `Makefile:143-144`（`test-go-debug:` / `go test -tags=debug ./...`）だけである。`grep -rn "test-go-debug\|tags=debug\|-tags debug" .github Makefile .claude/hooks .claude/commands/*.md scripts` を掛けたところ、CI・フック・コマンドからの呼び出しは 0 件だった（ヒットは Makefile L1・L126・L137・L141・L143-144 だけ）。

---

#### D-3 E2E — spec × ルート

##### 方法

- 母集団: `ls web/e2e/*.spec.ts | wc -l` → **81 spec**。ヘルパは `web/e2e/support/*.ts` の **13 本**（`find web/e2e -name '*.ts' | wc -l` → 94 ＝ spec 81 ＋ support 13）。
- ルート定義: `web/src/router.tsx:27-58` の `<Route path="..." element={<X .../>}>` 24 行（うち `*` は catch-all）。`docs/handover/code-facts.md` §3 の表（L357-380）とは path・element とも一致した。
- 直接の遷移: spec 本文から正規表現 `\.goto\(\s*("([^"]*)"|`([^`]*)`|([A-Za-z_]\w*))` で **221 か所**を抜き出した。`grep -c "\.goto(" web/e2e/*.spec.ts` の合計 221 と一致する。複数行にまたがる 1 か所（`m18-02-punish-search.spec.ts:170` の `page.goto(\n  \`...\`\n)`）も正規表現の `\s*` で拾えている。テンプレート文字列の `${...}` はプレースホルダに置き換え、`?` 以降を落としてから `router.tsx` のパターンに照合した（`:param` は任意の 1 セグメント）。
- 識別子を渡す 5 か所の解決:
  - 同じ spec 内の `const NAME = "..."` を引いた: `PRESETS_URL = "/presets"`（`m20-04-preset-management.spec.ts:14`）の 3 か所、`WIZARD_PATH = "/wizard"`（`m26-05-wizard-lan-consent.spec.ts:37`）の 1 か所。
  - `m15-02-info-mark.spec.ts:25` の `page.goto(path)` は、同ファイル L18-21 の `for (const { name, path } of [{ ..., path: "/combos" }, { ..., path: "/mycombo" }])` から 2 ルートに解決した。
- ヘルパ経由の遷移: `web/e2e/support/` の中で `page.goto` を呼ぶのは 4 か所（`grep -n "goto(" web/e2e/support/*.ts`）。これを含む関数と、それを呼ぶ関数を次の表のとおり解決した。spec 本文での呼び出し回数は `\bNAME\(` の出現で数えた（import 行は `(` が続かないので数えない）。計 **134 回**。

| ヘルパ（定義位置） | 遷移（逐語） | ルート |
|---|---|---|
| `gotoNewComboFor`（`support/character.ts:52`） | L54 `await page.goto(\`/combos/new?character=${c.id}\`);` | `/combos/new` |
| `gotoNewComboRecipeFor`（`support/editor-input.ts:177`） | 内部で `gotoNewComboFor(page, code)` を呼ぶ | `/combos/new` |
| `gotoComboListFor`（`support/character.ts:63`） | L65 `await page.goto(\`/combos?character_id=${id}\`);` | `/combos` |
| `previewComboFile`（`support/combo-io.ts:73`） | L77 `await page.goto("/import/combo");` | `/import/combo` |
| `previewComboCsv`（`support/combo-io.ts:83`） | 内部で `previewComboFile(page, {...})` を呼ぶ | `/import/combo` |
| `saveNewComboAndOpenDetail`（`support/new-combo.ts:40`） | L45 `await page.goto(\`/combos/${id}\`);` | `/combos/:id` |

- **解決不能: 0 件**（直接の 221 か所とヘルパ経由の 134 回がすべて、いずれかのルートに当たった。`d3.py` の出力の未解決リストは `[]`）。
- **★数えていないもの**: リンクやボタンのクリックによる遷移、リダイレクト（`*` の `Navigate` など）、`page.reload()`。したがって下の表の「spec 数」は `goto`（直接・ヘルパ経由）で開いた spec の数であり、その画面に到達した spec の数ではない。
- API のみの判定: `goto` もヘルパ遷移も 0 で、spec 本文に `\brequest\.(get|post|put|patch|delete|fetch)\(`（`page.request.` を含む）がある spec を API のみとした。
  - `aa-interference-probe-a/b` は本文で `request.` を直接呼ばず、`runInterferenceProbe(request, ...)` を呼ぶ。受け手の `support/interference-probe.ts` は `request.get` / `request.post` を 7 か所で呼ぶ（`grep -c "request\.\(get\|post\|delete\|put\|patch\)\|req\.\(get\|post\|delete\)" web/e2e/support/interference-probe.ts` → 7）。このため手で「API のみ（ヘルパ経由）」に分類した。
  - 下の spec 表の request 列は spec 本文での直接の呼び出しだけを見ている（support 経由の呼び出しは「なし」と出る）。

`d3.py`（逐語）:

```python
import re,glob,os,collections
os.chdir('/home/user/combomgr')
SP='/tmp/claude-0/-home-user-combomgr/b3ac28b5-6663-5de8-8b15-43fd36954531/scratchpad/'
routes=[]
for l in open('web/src/router.tsx'):
    m=re.search(r'<Route path="([^"]+)" element=\{<(\w+)',l)
    if m: routes.append((m.group(1),m.group(2)))
def match(p):
    p=p.split('?')[0].split('#')[0]
    if p!='/' : p=p.rstrip('/')
    segs=p.split('/')
    for r,e in routes:
        if r=='*': continue
        rs=r.split('/')
        if len(rs)!=len(segs): continue
        if all(a.startswith(':') or a==b for a,b in zip(rs,segs)): return r
    return None
HELP={'gotoNewComboFor':'/combos/new','gotoNewComboRecipeFor':'/combos/new','gotoComboListFor':'/combos',
      'previewComboFile':'/import/combo','previewComboCsv':'/import/combo','saveNewComboAndOpenDetail':'/combos/:id'}
res={}; unresolved=[]; totals=collections.Counter()
for f in sorted(glob.glob('web/e2e/*.spec.ts')):
    s=open(f).read(); name=os.path.basename(f)
    direct=collections.Counter(); helper=collections.Counter()
    for m in re.finditer(r'\.goto\(\s*("([^"]*)"|`([^`]*)`|([A-Za-z_]\w*))',s):
        totals['goto']+=1
        if m.group(2) is not None or m.group(3) is not None:
            arg=m.group(2) if m.group(2) is not None else re.sub(r'\$\{[^}]*\}','X',m.group(3))
            r=match(arg)
            if r: direct[r]+=1
            else: unresolved.append((name,m.group(0))); direct['(解決不能)']+=1
        else:
            ident=m.group(4)
            c=re.search(r'const\s+%s\s*=\s*"([^"]*)"'%ident,s)
            if c: direct[match(c.group(1))]+=1; totals['const']+=1
            elif name=='m15-02-info-mark.spec.ts' and ident=='path':
                direct['/combos']+=1; direct['/mycombo']+=1; totals['loop']+=1
            else: unresolved.append((name,m.group(0))); direct['(解決不能)']+=1
    for h,r in HELP.items():
        n=len(re.findall(r'\b%s\('%h,s))
        # exclude import-line / definition occurrences (no '(' there anyway)
        if n: helper[r]+=n; totals['helper']+=n
    api=bool(re.search(r'\brequest\.(get|post|put|patch|delete|fetch)\(',s))
    res[name]=(direct,helper,api)
rows=['| spec | 直接 goto のルート（回数） | ヘルパ経由のルート（回数） | request.* 使用 | 区分 |','|---|---|---|---|---|']
per=collections.defaultdict(set); cats=collections.Counter()
for n,(d,h,api) in res.items():
    allr=set(d)|set(h)
    for r in allr: per[r].add(n)
    if not allr: cat='API のみ（画面遷移なし）' if api else '遷移なし・request なし'
    else: cat='画面'
    cats[cat]+=1
    fmt=lambda c: ', '.join('`%s`×%d'%(k,v) for k,v in sorted(c.items())) or '—'
    rows.append('| %s | %s | %s | %s | %s |'%(n,fmt(d),fmt(h),'あり' if api else 'なし',cat))
elem=dict(routes)
rows2=['| ルート | 画面（element） | spec 数 | spec |','|---|---|---|---|']
for r,e in routes:
    rows2.append('| `%s` | %s | %d | %s |'%(r,e,len(per.get(r,())),', '.join(sorted(per.get(r,()))) or '—'))
if per.get('(解決不能)'): rows2.append('| (解決不能) | — | %d | %s |'%(len(per['(解決不能)']),', '.join(sorted(per['(解決不能)']))))
open(SP+'d3_spec.md','w').write('\n'.join(rows)+'\n')
open(SP+'d3_route.md','w').write('\n'.join(rows2)+'\n')
print(len(res),totals,cats,unresolved)
```

（`aa-interference-probe-a/b` の区分と request 列、およびこの列の見出しは、`d3.py` の出力を上の理由で手で直した。）

##### 区分の件数

| 区分 | spec 数 |
|---|---|
| 画面（`goto` かヘルパ遷移が 1 以上） | 76 |
| API のみ（spec 本文で `request.` を直接呼ぶ）: `m17-02-command-index-api` ／ `m20-05-recipe-cache-wiring` ／ `m22-03-optimistic-locking` | 3 |
| API のみ（ヘルパ経由）: `aa-interference-probe-a` ／ `aa-interference-probe-b` | 2 |
| 計 | 81 |

##### ルート（画面）ごとの spec 数

| ルート | 画面（element） | spec 数 | spec |
|---|---|---|---|
| `/` | HomePage | 0 | — |
| `/combos` | ComboListPage | 20 | character-default.spec.ts, combo-csv-io.spec.ts, m15-02-info-mark.spec.ts, m17-05b-export-flow.spec.ts, m17-05c-fix-output.spec.ts, m17-05c-pdf-pagination.spec.ts, m22-01-auth-gate.spec.ts, m22-02-login-and-user-select.spec.ts, m22-08-auth-finishing.spec.ts, m24-01-character-and-list.spec.ts, m24-02-filter-tag-character.spec.ts, m24-03-recipe-readability.spec.ts, m24-04-editor-input-safety.spec.ts, m24-06-import-export-ux.spec.ts, m27-02a-reachability.spec.ts, m27-03-list-and-detail.spec.ts, m28-02c-game-update.spec.ts, m29-02-export-truncation.spec.ts, m31-02-character-picker-drag.spec.ts, m31-03-column-order-and-row-link.spec.ts |
| `/combos/new` | ComboEditorPage | 33 | character-default.spec.ts, combo-crud.spec.ts, combo-custom-states.spec.ts, m12-03-oki-starter-validation.spec.ts, m12-05-seed-cleanup-and-controller-resolve.spec.ts, m12-06-draft-promotion.spec.ts, m14-03b-custom-states-realdata.spec.ts, m15-01-metadata-testid.spec.ts, m15-03-recipe-input.spec.ts, m17-01-media-fields.spec.ts, m17-03-stage2-input.spec.ts, m17-05b-export-flow.spec.ts, m21-05-keyboard-input.spec.ts, m21-06-command-motion.spec.ts, m21-07-modal-input-suppression.spec.ts, m23-05-duplicate-collision.spec.ts, m23-09-pre-save-duplicate-dialog.spec.ts, m24-04-editor-input-safety.spec.ts, m24-12-editor-rebuild.spec.ts, m24-13-draft-requires-recipe.spec.ts, m27-02a-reachability.spec.ts, m27-02b-required-and-oki-states.spec.ts, m30-01-controller-surfacing.spec.ts, m30-02-controller-selection.spec.ts, m30-04-derived-to-row-end.spec.ts, m30-05-family-label-strength-word.spec.ts, m30-06-family-label-representative-name.spec.ts, m31-02-tag-field-drag.spec.ts, m37-01-position-mass-input.spec.ts, m37-02-controller-height.spec.ts, m37-05-position-mass-invariant.spec.ts, m37-06-modifier-height.spec.ts, m38-01-required-and-unspecified.spec.ts |
| `/combos/:id/edit` | ComboEditorPage | 7 | m12-06-presence-detection.spec.ts, m22-04-conflict-ux.spec.ts, m24-12-editor-rebuild.spec.ts, m27-02b-required-and-oki-states.spec.ts, m37-01-position-mass-input.spec.ts, m37-05-position-mass-invariant.spec.ts, m38-01-required-and-unspecified.spec.ts |
| `/combos/:comboId/setups/new` | SetupEditorPage | 3 | m19-07-setup-conditions.spec.ts, m23-09-pre-save-duplicate-dialog.spec.ts, m27-03-list-and-detail.spec.ts |
| `/combos/:id` | ComboDetailPage | 22 | character-default.spec.ts, combo-crud.spec.ts, combo-custom-states.spec.ts, m12-03-oki-starter-validation.spec.ts, m12-06-draft-promotion.spec.ts, m14-03b-custom-states-realdata.spec.ts, m17-01-media-fields.spec.ts, m17-05b-export-flow.spec.ts, m18-02-punish-search.spec.ts, m19-01-setplay-suggestion.spec.ts, m19-02-suggestion-refinement.spec.ts, m19-03-setup-results.spec.ts, m21-05-keyboard-input.spec.ts, m23-07-trash-missing-paths.spec.ts, m24-03-recipe-readability.spec.ts, m24-04-editor-input-safety.spec.ts, m24-05-setup-link-and-copy.spec.ts, m24-12-editor-rebuild.spec.ts, m27-02b-required-and-oki-states.spec.ts, m27-03-list-and-detail.spec.ts, m37-01-position-mass-input.spec.ts, m37-05-position-mass-invariant.spec.ts |
| `/setups/:setupId` | SetupEditorPage | 4 | m19-03-setup-results.spec.ts, m19-07-setup-conditions.spec.ts, m24-04-editor-input-safety.spec.ts, m24-05-setup-link-and-copy.spec.ts |
| `/trash` | TrashPage | 9 | m23-01-trash-superseded.spec.ts, m23-02-setup-restore.spec.ts, m23-03-reference-exclusion.spec.ts, m23-04-restore-validation.spec.ts, m23-05-duplicate-collision.spec.ts, m23-06-trash-columns.spec.ts, m23-07-trash-missing-paths.spec.ts, m23-09-pre-save-duplicate-dialog.spec.ts, m37-03-list-and-trash.spec.ts |
| `/trash/combos/:id` | TrashComboDetailPage | 0 | — |
| `/tags/manage` | TagManagementPageRoute | 2 | m24-02-filter-tag-character.spec.ts, m35-01-tag-management-crud.spec.ts |
| `/mycombo` | MyComboPageRoute | 3 | m15-02-info-mark.spec.ts, m17-05b-export-flow.spec.ts, m31-03-column-order-and-row-link.spec.ts |
| `/compare` | ComparePage | 4 | character-default.spec.ts, m24-03-recipe-readability.spec.ts, m27-03-list-and-detail.spec.ts, m31-02-character-picker-drag.spec.ts |
| `/health` | HealthCheckPage | 0 | — |
| `/wizard` | WizardPage | 1 | m26-05-wizard-lan-consent.spec.ts |
| `/settings` | SettingsPage | 4 | m22-02-login-and-user-select.spec.ts, m22-06-connection-qr.spec.ts, m22-08-auth-finishing.spec.ts, m24-12-editor-rebuild.spec.ts |
| `/moves/edit` | MovesEditGridPage | 4 | m14-03d-manon-seed.spec.ts, m14-03e-third-wave-seed.spec.ts, m31-02-character-picker-drag.spec.ts, moves-edit.spec.ts |
| `/import/combo` | ComboImportPage | 2 | combo-csv-io.spec.ts, m24-06-import-export-ux.spec.ts |
| `/import/combo/helper` | IntakeHelperPage | 2 | m17-04-intake-helper.spec.ts, m20-07-intake-reverse-lookup.spec.ts |
| `/punish/search` | PunishSearchPage | 3 | m18-02-punish-search.spec.ts, m18-03c-drainage.spec.ts, m31-02-character-picker-drag.spec.ts |
| `/punish/list` | PunishListPage | 3 | m18-03a-punish-mylist.spec.ts, m18-03b-materialize.spec.ts, m18-03c-drainage.spec.ts |
| `/presets` | PresetListPage | 1 | m20-04-preset-management.spec.ts |
| `/presets/:id/edit` | PresetEditPage | 1 | m20-04-preset-management.spec.ts |
| `/game-update/combos` | GameUpdateCombosPage | 2 | m28-02c-game-update.spec.ts, m31-03-column-order-and-row-link.spec.ts |
| `*` | Navigate | 0 | — |

- spec 数が 0 のルート: `/`（HomePage）・`/trash/combos/:id`（TrashComboDetailPage）・`/health`（HealthCheckPage）・`*`。どれも `goto` の直接指定・ヘルパのいずれでも 0 件（クリック遷移は数えていない）。

##### spec × ルート（81 行）

| spec | 直接 goto のルート（回数） | ヘルパ経由のルート（回数） | spec 本文での request.get/post/put/patch/delete/fetch( の直接呼び出し | 区分 |
|---|---|---|---|---|
| aa-interference-probe-a.spec.ts | — | — | なし（support/interference-probe.ts の runInterferenceProbe(request) 経由で request.get/post を使う） | API のみ（画面遷移なし・ヘルパ経由） |
| aa-interference-probe-b.spec.ts | — | — | なし（support/interference-probe.ts の runInterferenceProbe(request) 経由で request.get/post を使う） | API のみ（画面遷移なし・ヘルパ経由） |
| character-default.spec.ts | `/combos`×1, `/combos/new`×3, `/compare`×1 | `/combos/:id`×1 | あり | 画面 |
| combo-crud.spec.ts | `/combos/new`×1 | `/combos/:id`×2, `/combos/new`×1 | なし | 画面 |
| combo-csv-io.spec.ts | `/combos`×1, `/import/combo`×2 | — | あり | 画面 |
| combo-custom-states.spec.ts | — | `/combos/:id`×1, `/combos/new`×1 | なし | 画面 |
| m12-03-oki-starter-validation.spec.ts | `/combos/new`×2 | `/combos/:id`×1 | なし | 画面 |
| m12-05-seed-cleanup-and-controller-resolve.spec.ts | — | `/combos/new`×1 | あり | 画面 |
| m12-06-draft-promotion.spec.ts | — | `/combos/:id`×1, `/combos/new`×1 | あり | 画面 |
| m12-06-presence-detection.spec.ts | `/combos/:id/edit`×2 | — | あり | 画面 |
| m14-03b-custom-states-realdata.spec.ts | `/combos/new`×1 | `/combos/:id`×1 | あり | 画面 |
| m14-03d-manon-seed.spec.ts | `/moves/edit`×1 | — | あり | 画面 |
| m14-03e-third-wave-seed.spec.ts | `/moves/edit`×1 | — | あり | 画面 |
| m15-01-metadata-testid.spec.ts | `/combos/new`×1 | — | なし | 画面 |
| m15-02-info-mark.spec.ts | `/combos`×1, `/mycombo`×1 | — | なし | 画面 |
| m15-03-recipe-input.spec.ts | — | `/combos/new`×1 | なし | 画面 |
| m17-01-media-fields.spec.ts | `/combos/new`×2 | `/combos/:id`×2 | なし | 画面 |
| m17-02-command-index-api.spec.ts | — | — | あり | API のみ（画面遷移なし） |
| m17-03-stage2-input.spec.ts | `/combos/new`×2 | `/combos/new`×1 | あり | 画面 |
| m17-04-intake-helper.spec.ts | `/import/combo/helper`×2 | — | なし | 画面 |
| m17-05b-export-flow.spec.ts | `/combos`×2, `/combos/:id`×2, `/combos/new`×3, `/mycombo`×1 | `/combos`×1, `/combos/:id`×3 | あり | 画面 |
| m17-05c-fix-output.spec.ts | — | `/combos`×1 | あり | 画面 |
| m17-05c-pdf-pagination.spec.ts | — | `/combos`×3 | あり | 画面 |
| m18-02-punish-search.spec.ts | `/combos/:id`×1, `/punish/search`×1 | — | あり | 画面 |
| m18-03a-punish-mylist.spec.ts | `/punish/list`×4 | — | あり | 画面 |
| m18-03b-materialize.spec.ts | `/punish/list`×1 | — | あり | 画面 |
| m18-03c-drainage.spec.ts | `/punish/list`×6, `/punish/search`×4 | — | あり | 画面 |
| m19-01-setplay-suggestion.spec.ts | `/combos/:id`×3 | — | あり | 画面 |
| m19-02-suggestion-refinement.spec.ts | `/combos/:id`×5 | — | あり | 画面 |
| m19-03-setup-results.spec.ts | `/combos/:id`×5, `/setups/:setupId`×1 | — | あり | 画面 |
| m19-07-setup-conditions.spec.ts | `/combos/:comboId/setups/new`×2, `/setups/:setupId`×1 | — | あり | 画面 |
| m20-04-preset-management.spec.ts | `/presets`×3, `/presets/:id/edit`×1 | — | あり | 画面 |
| m20-05-recipe-cache-wiring.spec.ts | — | — | あり | API のみ（画面遷移なし） |
| m20-07-intake-reverse-lookup.spec.ts | `/import/combo/helper`×1 | — | なし | 画面 |
| m21-05-keyboard-input.spec.ts | `/combos/new`×2 | `/combos/:id`×1, `/combos/new`×5 | なし | 画面 |
| m21-06-command-motion.spec.ts | — | `/combos/new`×7 | なし | 画面 |
| m21-07-modal-input-suppression.spec.ts | — | `/combos/new`×1 | なし | 画面 |
| m22-01-auth-gate.spec.ts | `/combos`×4 | — | あり | 画面 |
| m22-02-login-and-user-select.spec.ts | `/combos`×15, `/settings`×1 | — | なし | 画面 |
| m22-03-optimistic-locking.spec.ts | — | — | あり | API のみ（画面遷移なし） |
| m22-04-conflict-ux.spec.ts | `/combos/:id/edit`×4 | — | あり | 画面 |
| m22-06-connection-qr.spec.ts | `/settings`×4 | — | なし | 画面 |
| m22-08-auth-finishing.spec.ts | `/combos`×2, `/settings`×10 | — | なし | 画面 |
| m23-01-trash-superseded.spec.ts | `/trash`×2 | — | あり | 画面 |
| m23-02-setup-restore.spec.ts | `/trash`×2 | — | あり | 画面 |
| m23-03-reference-exclusion.spec.ts | `/trash`×2 | — | あり | 画面 |
| m23-04-restore-validation.spec.ts | `/trash`×2 | — | あり | 画面 |
| m23-05-duplicate-collision.spec.ts | `/trash`×2 | `/combos/new`×1 | あり | 画面 |
| m23-06-trash-columns.spec.ts | `/trash`×4 | — | あり | 画面 |
| m23-07-trash-missing-paths.spec.ts | `/combos/:id`×1, `/trash`×2 | — | あり | 画面 |
| m23-09-pre-save-duplicate-dialog.spec.ts | `/combos/:comboId/setups/new`×1, `/trash`×1 | `/combos/new`×1 | あり | 画面 |
| m24-01-character-and-list.spec.ts | `/combos`×3 | — | あり | 画面 |
| m24-02-filter-tag-character.spec.ts | `/combos`×3, `/tags/manage`×1 | — | なし | 画面 |
| m24-03-recipe-readability.spec.ts | `/combos`×3, `/combos/:id`×2, `/compare`×2 | — | なし | 画面 |
| m24-04-editor-input-safety.spec.ts | `/combos`×5, `/combos/:id`×1, `/combos/new`×5, `/setups/:setupId`×1 | `/combos/new`×8 | なし | 画面 |
| m24-05-setup-link-and-copy.spec.ts | `/combos/:id`×4, `/setups/:setupId`×3 | — | あり | 画面 |
| m24-06-import-export-ux.spec.ts | — | `/combos`×2, `/import/combo`×3 | あり | 画面 |
| m24-12-editor-rebuild.spec.ts | `/combos/:id`×1, `/combos/:id/edit`×1, `/settings`×1 | `/combos/new`×5 | あり | 画面 |
| m24-13-draft-requires-recipe.spec.ts | — | `/combos/new`×4 | あり | 画面 |
| m26-05-wizard-lan-consent.spec.ts | `/wizard`×1 | — | あり | 画面 |
| m27-02a-reachability.spec.ts | `/combos`×1, `/combos/new`×1 | `/combos/new`×1 | あり | 画面 |
| m27-02b-required-and-oki-states.spec.ts | `/combos/:id`×3, `/combos/:id/edit`×1 | `/combos/new`×10 | あり | 画面 |
| m27-03-list-and-detail.spec.ts | `/combos`×5, `/combos/:comboId/setups/new`×1, `/combos/:id`×4, `/compare`×1 | — | あり | 画面 |
| m28-02c-game-update.spec.ts | `/combos`×2, `/game-update/combos`×1 | — | あり | 画面 |
| m29-02-export-truncation.spec.ts | `/combos`×1 | — | なし | 画面 |
| m30-01-controller-surfacing.spec.ts | — | `/combos/new`×10 | なし | 画面 |
| m30-02-controller-selection.spec.ts | — | `/combos/new`×8 | なし | 画面 |
| m30-04-derived-to-row-end.spec.ts | — | `/combos/new`×4 | なし | 画面 |
| m30-05-family-label-strength-word.spec.ts | — | `/combos/new`×7 | なし | 画面 |
| m30-06-family-label-representative-name.spec.ts | — | `/combos/new`×3 | なし | 画面 |
| m31-02-character-picker-drag.spec.ts | `/combos`×4, `/compare`×1, `/moves/edit`×1, `/punish/search`×1 | — | なし | 画面 |
| m31-02-tag-field-drag.spec.ts | `/combos/new`×1 | — | なし | 画面 |
| m31-03-column-order-and-row-link.spec.ts | `/combos`×3, `/game-update/combos`×1, `/mycombo`×1 | — | あり | 画面 |
| m35-01-tag-management-crud.spec.ts | `/tags/manage`×5 | — | あり | 画面 |
| m37-01-position-mass-input.spec.ts | `/combos/:id`×4, `/combos/:id/edit`×2 | `/combos/new`×9 | なし | 画面 |
| m37-02-controller-height.spec.ts | — | `/combos/new`×3 | なし | 画面 |
| m37-03-list-and-trash.spec.ts | `/trash`×1 | — | あり | 画面 |
| m37-05-position-mass-invariant.spec.ts | `/combos/:id`×3, `/combos/:id/edit`×1 | `/combos/new`×5 | なし | 画面 |
| m37-06-modifier-height.spec.ts | — | `/combos/new`×1 | なし | 画面 |
| m38-01-required-and-unspecified.spec.ts | `/combos/:id/edit`×1 | `/combos/new`×12 | あり | 画面 |
| moves-edit.spec.ts | `/moves/edit`×1 | — | あり | 画面 |

---

#### D-4 既存の絞り込みの手段

##### (1) `Makefile` のテスト系ターゲット（逐語・行番号付き＝`cat -n Makefile`）

```make
1	.PHONY: run-server run-server-debug run-web build build-debug build-windows build-darwin build-linux build-all check-windows test test-go test-go-debug test-web e2e e2e-only tidy ensure-web-deps release-archives
123	check-windows:
124		GOOS=windows GOARCH=amd64 CGO_ENABLED=0 go build ./...
125		GOOS=windows GOARCH=amd64 CGO_ENABLED=0 go vet ./...
126		GOOS=windows GOARCH=amd64 CGO_ENABLED=0 go build -tags=debug ./...
128	test: test-go test-web
130	test-go:
131		go test ./...
133	test-web: ensure-web-deps
134		cd web && pnpm test -- --run
143	test-go-debug:
144		go test -tags=debug ./...
197	E2E_TARGETS := e2e e2e-only
198	$(E2E_TARGETS): export PW_EXECUTABLE_PATH ?= $(wildcard $(PW_PREINSTALLED_CHROMIUM))
215	e2e: ensure-web-deps
216		@$(ENSURE_PW_CHROMIUM)
217		cd web && pnpm e2e
232	# 使い方: make e2e-only P=<playwright へそのまま渡す引数>
233	#   例) make e2e-only P=combo-crud
234	#       make e2e-only P="m24-13 -g 保存"
235	#       make e2e-only P="--repeat-each=3 aa-interference-probe-a"
237	# ★P を省略すると全数実行になってしまい「絞ったつもりで絞れていない」状態を作るため、
238	#   空のときは使い方を出して落とす。
239	e2e-only: ensure-web-deps
240		@if [ -z "$(P)" ]; then \
241			echo 'usage: make e2e-only P=<playwright へ渡す引数>' >&2; \
242			echo '  例: make e2e-only P=combo-crud' >&2; \
243			echo '      make e2e-only P="m24-13 -g 保存"' >&2; \
244			exit 1; \
245		fi
246		@$(ENSURE_PW_CHROMIUM)
247		cd web && pnpm e2e $(P)
```

- `web/package.json:11-13`: `"test": "vitest",` ／ `"lint": "tsc --noEmit",` ／ `"e2e": "playwright test"`。
- `web/playwright.config.ts`: L67 `testDir: "./e2e",` ／ L68 `fullyParallel: false,` ／ L99 `workers: 1,` ／ L100 `retries: 1,`。webServer[1] は L174 `command: \`pnpm build && pnpm exec vite preview --port ${E2E_VITE_PORT} --strictPort\`,`。
- `web/vite.config.ts:67-70`（Vitest）: `environment: "jsdom",` ／ `include: ["src/**/*.test.{ts,tsx}"],` ／ `exclude: ["node_modules", "dist", "prototypes"],`。
- Makefile で絞り込めるのは `e2e-only P=...` の 1 つだけ。Go・Vitest を絞り込むターゲットは無い。確かめ方: `grep -n "^[a-zA-Z_-]*:" Makefile` はターゲットを 17 個返す＝`ensure-web-deps run-server run-web build build-windows build-darwin build-linux build-all release-archives check-windows test test-go test-web run-server-debug build-debug test-go-debug tidy`。名前に数字を含む `e2e` / `e2e-only` はこの正規表現に当たらないので、L215・L239 を別に確認した。計 19 ターゲット。

##### (2) `.claude/settings.json` のフック登録（逐語。`python3 -c "import json;d=json.load(open('.claude/settings.json'));print(json.dumps(d.get('hooks'),ensure_ascii=False,indent=1))"` の出力の値をそのまま写した）

| イベント | matcher | command | timeout |
|---|---|---|---|
| SessionStart | `startup\|resume` | `bash "$CLAUDE_PROJECT_DIR/.claude/hooks/session-start.sh"` | 660 |
| PreToolUse | `Bash` | `bash "$CLAUDE_PROJECT_DIR/.claude/hooks/pre-push-guard.sh"` | 10 |
| PreToolUse | `Bash` | `bash "$CLAUDE_PROJECT_DIR/.claude/hooks/git-integrate-guard.sh"` | 10 |
| PreToolUse | `Bash` | `bash "$CLAUDE_PROJECT_DIR/.claude/hooks/design-desk-guard.sh"` | 10 |
| PostToolUse | `Write\|Edit\|MultiEdit` | `bash "$CLAUDE_PROJECT_DIR/.claude/hooks/post-edit-check.sh"` | 90 |
| Stop | （なし） | `bash "$CLAUDE_PROJECT_DIR/.claude/hooks/stop-test.sh"` | 300 |
| Stop | （なし） | `bash "$CLAUDE_PROJECT_DIR/.claude/hooks/notify-bell.sh"` | 5 |
| Stop | （なし） | `bash "$CLAUDE_PROJECT_DIR/.claude/hooks/merge-state-check.sh"` | 10 |
| Notification | （なし） | `bash "$CLAUDE_PROJECT_DIR/.claude/hooks/notify-bell.sh"` | 5 |

##### (3) テストや検査を回すフック（`.claude/hooks/` の 8 本＝`ls .claude/hooks/` のうち）

**`stop-test.sh`（Stop・非ブロック）**（行番号はファイル自身のもの）:

```bash
2	# Stop(応答完了時): 差分ゲート付きテスト(非ブロック)。
3	# 作業ツリーに *.go / web の .ts(x) / migrations の .sql 変更があればその側のスイートを実行。
4	# migrations 変更で test-go を回すのは、dbtest.Setup が全マイグレを適用するため
5	# go テストがマイグレーションの実質的な回帰テストになっているから(M9-1/M12-02 教訓)。
6	# 失敗しても exit 0。失敗時は systemMessage で開発者に警告。
13	[ "$(printf '%s' "$input" | jq -r '.stop_hook_active // false')" = "true" ] && exit 0
16	changed="$( { git diff --name-only HEAD; git ls-files --others --exclude-standard; } 2>/dev/null )"
17	[ -z "$changed" ] && exit 0
20	printf '%s\n' "$changed" | grep -Eq '\.go$' && go_changed=1
21	printf '%s\n' "$changed" | grep -Eq '^migrations/.*\.sql$' && go_changed=1
22	printf '%s\n' "$changed" | grep -Eq '^web/.*\.(ts|tsx)$' && web_changed=1
25	if [ "$go_changed" = 1 ]; then
26	  out="$(make test-go 2>&1)"; [ $? -ne 0 ] && summary+="go test 失敗:"$'\n'"$(printf '%s' "$out" | tail -n 30)"$'\n'
28	if [ "$web_changed" = 1 ]; then
29	  out="$(make test-web 2>&1)"; [ $? -ne 0 ] && summary+="pnpm test 失敗:"$'\n'"$(printf '%s' "$out" | tail -n 30)"$'\n'
```

- いつ: 応答が終わるたび（Stop）。ただし未コミットの変更（`git diff --name-only HEAD` ＋ 未追跡ファイル）が無ければ何もしない。コミット済みの変更は対象外。
- 何を: 変更を「Go 側（`*.go` か `migrations/*.sql`）」と「web 側（`web/**/*.ts(x)`）」の 2 つにだけ分け、該当する側の `make test-go`（＝`go test ./...` 全数）か `make test-web`（＝`pnpm test -- --run` 全数）を回す。E2E は回さない。

**`post-edit-check.sh`（PostToolUse Write|Edit|MultiEdit・非ブロック）**（行番号はファイル自身のもの）:

```bash
2	# PostToolUse(Write|Edit|MultiEdit): 変更ファイルへの高速チェック(非ブロック)。
3	# .go → gofmt -l(非書き換え)+ go vet。 .ts/.tsx → tsc --noEmit(全体型チェック)。
19	  *.go)
20	    fmt_out="$(gofmt -l "$file" 2>&1)"
22	    pkg="$(dirname "$rel")"
23	    vet_out="$(cd "$ROOT" && go vet "./$pkg" 2>&1)"
26	  */web/*.ts|*/web/*.tsx)
27	    tsc_out="$(cd "$ROOT/web" && pnpm -s exec tsc --noEmit 2>&1)"
```

- Go は、編集したファイルのディレクトリの 1 パッケージに `gofmt -l` と `go vet` をかける（テストは回さない）。TS は `tsc --noEmit` をプロジェクト全体にかける。

**その他の 6 本**はテストを回さない（`grep -n "test\|vitest\|go vet\|tsc\|check-\|pnpm\|go build"` を 3 本に掛けたヒットと、各ファイル冒頭のコメントで確認）:
- `session-start.sh`（SessionStart）: 前提を揃えるだけ。L5-7「1. markdown-it-py … 2. govulncheck … 3. web/node_modules …」、L163 `pnpm install --frozen-lockfile`。テストや検査は実行しない。
- `merge-state-check.sh`（Stop）: L5「判定: MERGE_HEAD が無ければ何もしない(exit 0)。」
- `pre-push-guard.sh` / `git-integrate-guard.sh` / `design-desk-guard.sh`（PreToolUse Bash）: Bash コマンドのガード。
- `notify-bell.sh`: 通知。

##### (4) `.codex/hooks.json`（`cat -n .codex/hooks.json`）

- L2 `description`: "Codex-native project hooks derived from .claude/settings.json (canonical). … Canonical implementations remain in .claude/hooks; PostToolUse adapts measured Codex apply_patch payloads to the canonical file_path input. No matchers are used because native tool-name matching was not independently measured; every script no-ops on irrelevant input. …"
- 登録:
  - SessionStart（L4-14）→ `session-start.sh`（660）
  - PreToolUse（L15-35）→ `pre-push-guard.sh`・`git-integrate-guard.sh`・`design-desk-guard.sh`（各 10）
  - PostToolUse（L36-46）→ `jq` で `apply_patch` の `*** Add File:` / `*** Update File:` からパスを取り出し、`post-edit-check.sh` に渡す（90）
  - Stop（L47-75）→ `stop-test.sh`（300）・`notify-bell.sh`（5）・`merge-state-check.sh`（10）
- 各 command の形（L9・L20・L25・L30・L52・L61・L70）: `CLAUDE_PROJECT_DIR=\"$(git rev-parse --show-toplevel)\" bash \"$(git rev-parse --show-toplevel)/.claude/hooks/<name>.sh\"`。
- 呼ぶスクリプトの集合は `.claude/settings.json` と同じ。違いは Notification イベントの登録が `.codex/hooks.json` に無いことだけ（キーは `SessionStart` / `PreToolUse` / `PostToolUse` / `Stop` の 4 つ）。

##### (5) CI（`.github/workflows/*.yml` の 3 本。`wc -l` で 279 / 341 / 437 行）

| ワークフロー | トリガ（逐語） | テスト・検査のコマンド（逐語） |
|---|---|---|
| `pr-checks.yml` | L25-29 `on:` / `pull_request:` / `push:` / `branches: [main]` / `workflow_dispatch:`。L18 `# ★paths / paths-ignore フィルタは意図して入れていない(検討した上で入れない判断)。` | job go-vet-build: L83 `run: go vet ./...` ／ L104-110 `UNFORMATTED="$(gofmt -l .)"` … ／ L117 `run: go build ./...` ／ L139 `run: make check-windows`。job go test: L206-208 `set -o pipefail` / `go test -count=1 ./... 2>&1 \| tee go-test.log`。job web test (Vitest): L262-264 `pnpm install --frozen-lockfile` ／ L278-280 `set -o pipefail` / `pnpm test -- --run 2>&1 \| tee vitest.log` |
| `nightly-crossbuild.yml` | L20 `on:` / L28-29 `schedule:` / `- cron: "0 18 * * *"` / L30 `workflow_dispatch:` | job crossbuild: L91 `run: make build-all`。job e2e: L213 `pnpm install --frozen-lockfile` ／ L220 `pnpm exec playwright install --with-deps chromium` ／ L225 `run: go build -o /dev/null ./cmd/tacpendium` ／ L233-235 `set -o pipefail` / `make e2e 2>&1 \| tee e2e.log`（L176 `timeout-minutes: 30`） |
| `release.yml` | L73-76 `on:` / `push:` / `tags:` / `- 'v*'`、L88 `workflow_dispatch:`、job に L133 `if: github.event.repository.private == false` | L221 `run: bash scripts/check-manual-images.sh` ／ L224 `run: bash scripts/check-dist-readme.sh` ／ L247 `make build-all` ／ L254 `run: bash scripts/build-release-archives.sh`。`go test` / `pnpm test` / `make e2e` は無い（`grep -n "go test\|pnpm test\|make e2e" .github/workflows/release.yml` → 0 件） |

- CI のどの job も、差分に応じた絞り込みはしていない（全数で回す）。
- E2E は nightly（と手動起動）だけで回る。`pr-checks.yml` に E2E の job は無い。`grep -n "e2e" .github/workflows/pr-checks.yml` のヒットは L334 のコメント `# ⇒ ★★E2E は nightly-crossbuild.yml の e2e job が回す(M24-09d / D-594)。` を含む注記だけである。
- `-tags=debug` のテストを回す job は無い（D-1 の注の grep）。

---

#### D-5 変更の実績（直近の完了報告 10 本）

##### 選び方

1. 母集団: `find docs/progress -name '*-completion-report.md' | wc -l` → **146 本**（`docs/progress/phase3/` に 80、`docs/progress/phase4/` に 66。`docs/progress/` 直下には 0 本）。
2. ★`git log --diff-filter=A --format=%ci -1 -- <file>` は、146 本すべてで `2026-09-23 02:13:31 +0000` を返した（commit `014c80e`「chore(cleanup_docs/progress): 進捗の記録 300 本を docs/progress/phase3・phase4 へ仕分ける」）。これは移動の日時なので、選別には使えない。
3. そこで元の追加日時を次のコマンドで取り、新しい順の上位 10 本を採った:
   `for f in $(find docs/progress/phase4 -name '*-completion-report.md'); do git log --follow --diff-filter=A --format='%ci %h' -- "$f" | tail -1 | sed "s|$| $f|"; done | sort -r`
   - `tail -1` は各ファイルの履歴から最古の 1 件（＝元の追加）を取るためのもので、件数を切るためではない。
   - phase3 側にも同じコマンドを掛けた。最新は `2026-09-12 17:57:00`（`429bd43`。これも移動の日時）で、phase4 の 10 位（2026-09-19 15:28:56）より古い。

| 順 | 元の追加日時（UTC） | 追加 commit | 完了報告 |
|---|---|---|---|
| 1 | 2026-09-21 15:50:25 | 42ebec0 | `docs/progress/phase4/20260921-improvement-lane-e-completion-report.md` |
| 2 | 2026-09-21 15:50:13 | bb9c267 | `docs/progress/phase4/20260921-improvement-lane-c-completion-report.md` |
| 3 | 2026-09-21 15:38:07 | 55f23c2 | `docs/progress/phase4/20260921-improvement-lane-d-completion-report.md` |
| 4 | 2026-09-21 15:30:51 | f1bd5d3 | `docs/progress/phase4/20260921-improvement-lane-b-completion-report.md` |
| 5 | 2026-09-21 15:30:17 | de0deca | `docs/progress/phase4/20260921-improvement-lane-a-completion-report.md` |
| 6 | 2026-09-20 14:48:17 | 7bfdff5 | `docs/progress/phase4/M40-02-completion-report.md` |
| 7 | 2026-09-20 14:32:22 | d660ace | `docs/progress/phase4/M40-01-completion-report.md` |
| 8 | 2026-09-19 18:53:17 | 5b82bc4 | `docs/progress/phase4/M36-02-completion-report.md` |
| 9 | 2026-09-19 18:46:36 | 57d4210 | `docs/progress/phase4/M39-02-completion-report.md` |
| 10 | 2026-09-19 15:28:56 | 46ae335 | `docs/progress/phase4/M39-01-completion-report.md` |

（11 位以下は M33-03 `919ee71` ／ M33-02 `1960328` ／ M38-03 `285688b` ／ M38-01 `01a5fe3` と続く。）

##### 触ったディレクトリの取り方

完了報告に「変更したファイル」の節を持たないもの（例: lane-c・lane-d・M40-02）があるため、`git log` から揃えて取った。
- 対象: `git log --no-merges --since=2026-09-10 --format=%x1e%h%x1f%s%x1f%b`。サブごとに下の条件でコミットを選び、`git show --name-only --format= <h>` で得た各ファイルの `dirname` を数えた（スクリプト `d5.py`、出力 `d5_out.txt`）。
  - M 系: 件名に ID を含むもの（件名のスコープに別サブの ID があるものは除く）、または件名のスコープが `M<nn>/` で始まり本文に ID を含むもの。
  - 改善レーン: 件名が次の正規表現に当たるもの。lane-e=`improvement-lane-e` ／ lane-c=`\(improve-C[/)]` ／ lane-d=`improvement-lane-d|束 D` ／ lane-b=`\((improvement|improve-B)\)` ／ lane-a=`\(improve/lane-a\)`。
  - 共通の除外（設計卓の手番のコミット）: 件名が `docs:` ／ `docs(design-desk):` ／ `docs(handover):` で始まるもの、件名に `受理|三点セット|投入プロンプト|指示書とチェックリスト|v1\.1\.0 — |束 D を 2\.` を含むもの。
- ★限界:
  - スコープを件名に持たない lane-a の settings 変更コミット `50d7b75`（件名「"【git fetch/pull/merge の解禁(2026-09-21・D-929)】…」）は拾えていない。
  - `human-notes/codex` は当時のパスである。HEAD では `docs/human-notes/codex/`（`d015fd9` で 2026-09-23 に移動）。
  - 回したテストは、各完了報告に `grep -n "go test\|pnpm test\|make test\|make e2e\|e2e-only\|vitest\|Vitest\|test-go\|test-web\|pnpm e2e\|Test Files\|passed\|全数" <報告>` を掛け、ヒットした前後を読んで逐語で写した。

| サブ | 選んだコミット（件数） | 触ったディレクトリ（ファイル数の延べ） | 回したテスト（完了報告の逐語・行番号） | 全数／絞り込み |
|---|---|---|---|---|
| lane-e | 42ebec0（1） | `docs/progress`(2), `scripts`(2) | §5.3 L197「**(a) 構文検査** — PowerShell の本物のパーサ（`[Parser]::ParseFile`）で **構文エラー 0 件**、関数定義 15 件を確認。」・L199「**(b) 関数単位の対照 34 件** — 全数合格。」／ §7 L265-271「`$ bash scripts/check-artifact-integrity.sh          → rc=0  結果: 違反なし`」「`$ bash scripts/check-public-snapshot.sh --self-test → rc=0  自己検査: 合格(陽性は赤・陰性は緑)`」「`$ bash scripts/check-doc-refs.sh                    → rc=0  結果: dead reference なし`」「`$ bash scripts/check-progress-log-index.sh          → rc=0  結果: 違反なし`」 | `go test`／`pnpm test`／`make e2e`／`vitest` の記載 0 件（`grep -c 'go test\|pnpm test\|make e2e\|vitest' <報告>` → 0） |
| lane-c | eec48e4, d9563b0, bb9c267, 0bef0f3, ad9efb9（5） | `(root)`(5), `.agents/skills/tacpendium-manufacturing-workflow`(1), `.claude/commands`(7), `docs/handover`(1), `docs/human-notes`(1), `docs/process`(3), `docs/progress`(2), `human-notes/codex`(2), `scripts`(4) | §10-2 L466-477 の表: 「`check-doc-refs.sh` \| exit 0 / dead reference なし」「`check-derived-docs.sh` \| exit 0 / `custom-commands.md` **掲載差分 0**（実体 39 件）」「`check-progress-log-index.sh` \| exit 0 / 違反なし」「`check-stop-discipline.sh` \| exit 0 / 違反なし」「`check-completion-report-md-emphasis.sh` \| exit 0 / 違反なし」「`check-md-emphasis.sh AGENTS.md` \| — \| exit 0 / 検出 0 行」「`check-md-emphasis.sh CLAUDE.md` \| — \| exit 0 / 検出 0 行」「`check-artifact-integrity.sh` \| — \| exit 0 / 違反なし（自己検査 20 件・生成物 4 件）」 | テスト実行の記載 0 件（同じ grep のヒットは 1 件で、L260 の rules 分冊案の説明文「頻用 4 コマンドと「E2E の絞り込みは `make e2e-only P=...`」だけ」） |
| lane-d | c319e07, 11cf0d9, 3f93612, 55f23c2（4） | `docs/audits`(5), `docs/handover`(1), `docs/handover/design-reports`(1), `docs/progress`(7), `scripts`(1) | §8 の見出し: L316「### 8.1 `bash scripts/check-artifact-integrity.sh`」・L361「### 8.2 `bash scripts/check-md-emphasis.sh docs/audits/scale-health-runbook.md`」・L374「### 8.3 `bash scripts/check-md-emphasis.sh docs/audits/scale-health-baseline.md`」・L387「### 8.4 `bash scripts/check-md-emphasis.sh docs/progress/20260921-improvement-lane-d-completion-report.md`」・L419「### 8.6 `bash scripts/check-doc-refs.sh`」・L432「### 8.7 `bash scripts/check-doc-inventory.sh`」・L452「### 8.8 `bash scripts/check-progress-log-index.sh`」／ L632「### 10.5 自己検査 — **陰性 3 ・陽性 5 で全数合格**」 | テスト実行の記載 0 件 |
| lane-b | 7a03789, f1bd5d3（2） | `(root)`(1), `docs/progress`(2), `scripts`(2) | §5.1 L290-295「`bash -n scripts/check-followup-backlog.sh                       EXIT=0`」「`bash -n scripts/archive-resolved.sh                             EXIT=0`」「`bash scripts/check-followup-backlog.sh --self-test             EXIT=0`」「`bash scripts/archive-resolved.sh --self-test                   EXIT=0`」「`bash scripts/check-followup-backlog.sh                         EXIT=0`」「`bash scripts/archive-resolved.sh --milestone M40               EXIT=0 (dry-run)`」／ §5.2 L310・L313・L316・L319 `bash scripts/check-artifact-integrity.sh` ／ `bash scripts/check-md-emphasis.sh docs/progress/20260921-improvement-lane-b-completion-report.md` ／ `bash scripts/check-doc-refs.sh` ／ `bash scripts/check-progress-log-index.sh` | テスト実行の記載 0 件 |
| lane-a | 47dfe46, 4c2c9cb, e7e47ea, ea1010a, 7302805, 3f39aec, f1c4960, 7cd940e（8） | `(root)`(2), `.claude/commands`(1), `.codex/rules`(1), `docs/handover`(1), `docs/handover/session-prompts`(3), `docs/process`(6), `docs/progress`(7), `human-notes/codex`(2) | §3 L250「**§6 に逐語を貼った。★`check-doc-refs.sh` と `check-progress-log-index.sh` は緑、`check-md-emphasis.sh` は本報告について緑。`check-artifact-integrity.sh` の結果も §6 に貼ってある。**」 | テスト実行の記載 0 件 |
| M40-02 | 6d4cdeb, 37c423c, 7bfdff5, ddebaaf, 0a2e78b（5） | `docs/handover/design-reports`(2), `docs/progress`(5), `scripts`(3), `web`(2), `web/src/hooks`(4) | §4.1 L205「\| `go test ./...` \| **EXIT=0** ／ `--- FAIL` **0 件** ／ `ok ` **60 パッケージ** \| …」・L206「\| `cd web && pnpm test -- --run` \| **EXIT=0** ／ Test Files **234 passed (234)** ／ Tests **2974 passed (2974)** \| …」・L207「\| `make e2e` \| **EXIT=0** ／ **363 passed** ／ **1 flaky** ／ spec ファイル **81** \| **EXIT=0** ／ **364 passed** ／ **0 flaky** ／ spec ファイル **81** \|」・L209「**★★`make e2e` は 2 回回した**——**実装コミット `0a2e78b` の後**（364 passed / 0 flaky / 6.6m）**と、レビュー取り込みコミット `ddebaaf` の後**（364 passed / 0 flaky / 6.2m）」。破壊確認 L170-174「`# web/src/hooks/useRecentCombos.ts の limit=3 → limit=30 に変えて実行`」「`MUTATION_EXIT=1`」「`Tests  1 failed \| 2 passed (3)`」（実行したコマンドは記載なし） | 全数 3 種（着手前と着手後）＋ 破壊確認は 1 ファイル（3 tests）に絞った実行 |
| M40-01 | 442c216, 61551fd, 8c6ca7f, d660ace, 96ad113, 88cb18c, ff31c66, 50ff4a2（8） | `(root)`(13), `LICENSES`(3), `docs/handover/design-reports`(2), `docs/progress`(8), `scripts`(4) | §8 L377「\| **`go test ./...`** \| **EXIT=0** ／ `grep -cE "^--- FAIL"` = **0** \|」・L378「\| **`cd web && pnpm test`** \| **EXIT=0** ／ **234 ファイル / 2974 件 passed** \|」・L383「`$ go test ./... > /tmp/gotest.txt 2>&1; echo "EXIT=$?"`」・L389「**★`make e2e` は回していない。** 本サブは `web/src/` も Go の実装も 1 行も触っておらず（E-4 の裏返し）、変更は宣言ファイルと検査スクリプトに閉じている。**⇒ 回さなかった事実と理由をここに書いておく。「緑」とは書かない。**」 | Go・Vitest は全数、E2E は実行なし |
| M36-02 | 2c39b1e, aa4ffce, c44da71, 92ae417, 3aeeeb9, a86b32c, b43d446, 5b82bc4, 479ab36, 9fe72c5, d08e66b, 57421c0, 6b6df81（13） | `(root)`(1), `.github`(1), `.github/workflows`(3), `docs/handover/design-reports`(4), `docs/progress`(6), `scripts`(7) | §5.1 L340「\| Go \| **`go test -count=1 ./...`** \| **0** \| **`--- FAIL` 0 件** ／ `^ok` **60 件** ／ **★`(cached)` 0 件** ／ `no test files` 9 件 \|」・L341「\| フロント \| `pnpm test -- --run` \| **0** \| **Test Files 234 passed (234)** ／ **Tests 2974 passed (2974)** \|」・L342「\| E2E \| `make e2e` \| **0** \| **364 passed (7.5m)** ／ **failed 0 ／ flaky 0** \|」・L344「**★`make e2e` を使っており `playwright` を直接叩いていない**」・L681「**★本追補ではコードを 1 行も触っていない**（`internal/` / `cmd/` / `web/src/` の差分 0）。**⇒ `go test` / `pnpm test` / `make e2e` は再実行していない。その理由をここに書く**」 | 全数 3 種 |
| M39-02 | 143fa00, de809b1, d981405, 2917ec2, c08d8d8, 57d4210, 2ce3bf2, 339f083, 210fe7a（9） | `.claude/commands`(1), `docs/handover`(1), `docs/handover/design-reports`(3), `docs/progress`(10), `internal/api/move`(1), `internal/infra/migration`(1), `internal/repository/move`(4), `scripts`(2) | 絞り込み: L130「`$ go test ./internal/infra/migration/ -run 'TestRun_HEAD_StartupBasis' -v -count=1`」・L295「`$ go test ./internal/repository/move/ -run 'TestInsertRushVariant' -v -count=1`」・L315「`$ go test ./internal/repository/move/ ./internal/api/move/ -run 'TestInsertRushVariant\|TestHandler_RushVariant' -v -count=1`」・L347 同じ（`-v` なし）。全数: §8 L516「\| 1 \| `go test ./... -count=1` \| **`EXIT=0`** ／ `grep -cE "^--- FAIL"` = **0** ／ `ok` パッケージ **60** \|」・L517「\| 2 \| `cd web && pnpm test -- --run` \| **`EXIT=0`** ／ **Test Files 234 passed (234)** ／ **Tests 2974 passed (2974)** \|」・L518「\| 3 \| `make e2e` \| **`EXIT=0`** ／ **362 passed (6.0m)** ／ **2 flaky** \|」。取り込み後: L710「`$ go test ./... -count=1 > gotest-after-triage.txt 2>&1; echo "EXIT=$?"`」・L739「`$ go test ./... -count=1 > r3-gotest.txt 2>&1; echo "EXIT=$?"`」。L747「**★`make e2e` は回し直していない。理由を明示する**——…差分は **`*_test.go` 2 本のコメントだけ**であり…」 | 絞り込み（`-run`）＋ 全数 3 種 |
| M39-01 | d19fb58, 3fc40d4, 2c5223f, 46ae335, a86c1a8, 23d8b21, 1cdc90a, 1e7900b（8） | `character_data`(4), `docs/handover`(1), `docs/handover/design-reports`(1), `docs/progress`(6), `internal/infra/migration`(6), `internal/repository/punish`(2), `internal/service/punishfinder`(1), `migrations`(1), `scripts`(1) | 絞り込み: L275「`go test ./internal/seedgen/... -count=1  ->  EXIT=0（全緑・golden 34 ファイルは 1 つも再生成していない）`」・L704「\| `go test ./internal/... -count=1` \| **EXIT=0 ／ `^--- FAIL` 0 件** \|」。全数: L436「`go test ./... -count=1 > gotest-after.txt 2>&1; echo "EXIT=$?"`」・L442「\| **`go test ./...`** \| **`EXIT=0`** ／ **`^--- FAIL` = 0 件** ／ `ok` = **60 パッケージ** \|」・L443「\| **`cd web && pnpm test -- --run`** \| **`EXIT=0`** ／ **Test Files 234 passed (234)** ／ **Tests 2974 passed (2974)** \|」・L444「\| **`make e2e`** \| **`EXIT=0`** ／ **364 passed (7.2m)** ／ 失敗 **0 件** \|」・L479「`make e2e > e2e.txt 2>&1; echo "E2E_EXIT=$?"   # -> E2E_EXIT=0`」・L490「本サブは DB の 1 列の値しか触っていないため影響は無い見込みであったが、**見込みで済ませず全数を回した**。」・L739「`go test ./... -count=1 > gotest-final.txt 2>&1; echo "EXIT=$?"   # -> EXIT=0`」 | 絞り込み（パッケージ指定）＋ 全数 3 種 |

集計（上の表から）:
- 改善レーンの 5 本は、完了報告に `go test` ／ `pnpm test` ／ `make e2e` ／ `vitest` を実行した記載が無い。`grep -c 'go test\|pnpm test\|make e2e\|vitest' <報告>` の結果は lane-a 0 ／ lane-b 0 ／ lane-c 1（説明文）／ lane-d 0 ／ lane-e 0。これらのサブが触ったのは `scripts/`・`docs/`・`.claude/commands/`・`.codex/rules/`・ルートのファイル（`AGENTS.md` など）である。
- M 系の 5 本はいずれも Go と Vitest を全数で回している。E2E の全数は 4 本で、M40-01 だけが回さず、その理由を報告に書いている。`go test` を絞り込んで回した記載があるのは M39-02 と M39-01 の 2 本。
- `make e2e-only` を実行した記載は 10 本とも無い。`grep -c 'e2e-only' <報告>` のヒットは lane-c の 1 件だけで、L260 の説明文である（残り 9 本は 0 件）。


---

## §5 軸 E: 製造 CLI の現況

#### E-1 `.claude/commands/` の各コマンド（`old/` を除く直下の `*.md`）

- 母集団: `ls .claude/commands/*.md | wc -l` → **38 本**（計 5199 行＝`wc -l .claude/commands/*.md`）。
- 探した語（全 38 本に同じ正規表現を掛けた）:
  - 規約（R）: `grep -nE 'AGENTS\.md|CLAUDE\.md|playbook|rules-|roles-and-routing'`
  - テスト（T）: `grep -nE 'go test|pnpm test|vitest|make e2e|e2e-only|make test|test-go|test-web|tsc --noEmit|go vet|pnpm e2e|playwright'`
  - 検査（C・参考）: `grep -n 'scripts/check-'`
- 件数（`for f in *.md; do grep -cE <R> $f; grep -cE <T> $f; grep -c 'scripts/check-' $f; done`）:

| コマンド | R | T | C | 参照先（エイリアス・_wt） |
|---|---|---|---|---|
| add_e2e_spec | 0 | 4 | 0 | |
| app_build_check | 0 | 0 | 0 | |
| ask_external_ai | 0 | 0 | 0 | |
| audit_resource_delta | 0 | 0 | 0 | |
| audit_validation_coverage | 0 | 0 | 0 | |
| check_derived_docs | 1 | 0 | 4 | |
| cleanup_docs | 5 | 0 | 2 | |
| create_command | 0 | 0 | 0 | |
| design_handover_report | 2 | 0 | 0 | |
| devcontainer_rebuild_check | 0 | 0 | 0 | |
| docs_to_html | 1 | 0 | 0 | |
| implement_plan | 4 | 9 | 3 | |
| implement_plan_full | 9 | 9 | 4 | |
| implement_plan_full_wt | 0 | 0 | 0 | → `implement_plan_full.md`（L16） |
| implement_plan_wt | 0 | 0 | 0 | → `implement_plan.md`（L16） |
| incorporate_plan | 4 | 8 | 4 | |
| incorporate_plan_wt | 0 | 0 | 0 | → `incorporate_plan.md`（L16） |
| ipf | 0 | 0 | 0 | → `implement_plan_full.md`（L9） |
| memo | 0 | 0 | 0 | → `memo_someday_cleanup.md`（L7） |
| memo_someday_cleanup | 0 | 0 | 0 | |
| next_milestone_kit | 18 | 0 | 4 | |
| next_phase_kit | 16 | 0 | 2 | |
| precheck_seed_data | 0 | 0 | 0 | |
| prompt-refine | 4 | 0 | 0 | |
| rcf | 0 | 0 | 0 | → `regen_code_facts.md`（L7） |
| rdm | 0 | 0 | 0 | → `regen_docs_map.md`（L7） |
| regen_code_facts | 0 | 0 | 0 | |
| regen_docs_map | 0 | 0 | 0 | |
| remote_ops | 0 | 0 | 1 | |
| research_plan | 1 | 0 | 0 | |
| research_plan_wt | 0 | 0 | 0 | → `research_plan.md`（L16） |
| retrospective-digest-update | 16 | 0 | 0 | |
| review_plan | 3 | 0 | 2 | |
| review_plan_wt | 0 | 0 | 0 | → `review_plan.md`（L16） |
| rsch | 0 | 0 | 0 | → `research_plan.md`（L7） |
| sync_codex_config | 7 | 0 | 0 | |
| sync_command_catalog | 0 | 0 | 1 | |
| update_progress_summary | 0 | 2 | 0 | |

##### 製造系 5 本（逐語・行番号付き）

**implement_plan.md**
- 読む規約: L124-126「1. 指示書本体（**確定した指示書パス** = `docs/instructions/{確定ファイル名}`）を読む（… `CLAUDE.md` は Claude Code が起動時に自動ロードするため、明示的に読み直す必要はない）」／ L127「2. 指示書が参照している設計書（docs/design/ 配下）を必要に応じて読む」。`AGENTS.md`・`rules-*.md`・playbook を読ませる指定は無い（R の 4 件は L126 のほか L291「`CLAUDE.md` §8」・L316「（CLAUDE.md §7）」・L182 の根拠注記）。
- 回すテスト: どのテストを回すかの指定は無い。回した場合の判定方法のみ——L201「## 全数テストの合否は、パイプを挟まずに判定する（必須）」・L205「**★★★`go test ./...` / `pnpm test` / `make e2e` の合否を、パイプ越しに判定してはならない。**」・L208 `go test ./... > /tmp/gotest.txt 2>&1; echo "EXIT=$?"`。検査: L274 `bash scripts/check-md-emphasis.sh docs/progress/<この手番で書いたファイル>.md` ／ L309 `bash scripts/check-progress-log-index.sh` ／ L310 `bash scripts/check-artifact-integrity.sh`。

**implement_plan_full.md**
- 読む規約（Phase A）: L152-153「1. 指示書本体（指示書パス）を読む（`CLAUDE.md` は Claude Code が起動時に自動ロードするため、明示的に読み直す必要はない）」／ L154「2. 指示書が参照している設計書（docs/design/ 配下）を必要に応じて読む」。
- 読む規約（Phase B・サブエージェントへ渡すレビュー指示）: L214-219「常時読む（小集合）: - 指示書パス … - チェックリストパス … - docs/handover/roles-and-routing.md（役割・裁量・宛先。約 8KB）- docs/design/supp-001-detailed-design.md の関連節のみ （CLAUDE.md は起動時に自動ロードされるため読み直し不要）」／ L221-227「必要時に取りに行く（索引経由。全文を先に読まない）: docs-map.md … code-facts.md の該当節 … architecture-patterns.md の該当節 … retrospective-digest.md の該当節（過去に同型の事故があった領域に触れる変更のとき）… change-number-registry.md の該当行 …」／ L231「指示書 §3.1 に必読資料の指定がある場合はそれを優先する。」
- 回すテスト: 指定なし（判定方法のみ。L343-352 に implement_plan と同文の「全数テストの合否は、パイプを挟まずに判定する（必須）」・L350 `go test ./... > /tmp/gotest.txt 2>&1; echo "EXIT=$?"`）。検査: L416 `check-md-emphasis.sh` ／ L450 `check-progress-log-index.sh` ／ L451 `check-artifact-integrity.sh` ／ L469 `check-stop-discipline.sh`。

**incorporate_plan.md**
- 読む規約: L88-93「## 作業手順 … 確定したレビュー結果ファイルを確認し、指摘内容を評価して…修正計画を立ててください。」——規約ファイルを読ませる指定は無い（R の 4 件は L146・L240「`CLAUDE.md` §8」・L257「`CLAUDE.md` §9」・L269「CLAUDE.md §7」の根拠注記）。
- 回すテスト: 指定なし（L150-157 に判定方法の同文）。検査: L223 `check-md-emphasis.sh` ／ L246 `check-progress-log-index.sh` ／ L247 `check-artifact-integrity.sh` ／ L265 `check-stop-discipline.sh`。

**review_plan.md**
- 読む規約: L150-154「**常時読む（小集合）** - 上記で導出した指示書パス（特にレビュー観点の節）と、チェックリストパス - `docs/handover/roles-and-routing.md`（役割・裁量・宛先。約 8KB）- `docs/design/supp-001-detailed-design.md` の**関連節のみ** （`CLAUDE.md` は Claude Code が起動時に自動ロードするため読み直し不要）」／ L156-162 必要時（docs-map・code-facts・architecture-patterns・retrospective-digest・change-number-registry・handover・CHANGE・followup）／ L164「**指示書 §3.1 に必読資料の指定がある場合はそれを優先する。**」
- 回すテスト: **指定なし**（T の正規表現 0 件）。L200「本レビューはコード上で判定可能な範囲のみ対象。実際の動作確認・パフォーマンス・実機テストは別途実施が必要。」検査: L221 `check-md-emphasis.sh` ／ L242 `check-stop-discipline.sh`。

**research_plan.md**
- 読む規約: L228-233「1. 指示書本体（導出した指示書パス）を読む。特に以下の節:（`CLAUDE.md` は Claude Code が起動時に自動ロードするため、明示的に読み直す必要はない）- §0 この指示書の特殊性 … - §3 前提条件・必読ドキュメント - §4 調査内容 …」／ L30-42「## コードベースのマップ（`code-facts.md` — 探索の出発点）」。
- 回すテスト: **指定なし**（T 0 件）。L252「**read-only 厳守**: `view` / `grep` / `find` / `ls` / `git log` / `git blame` / SQL の SELECT 等の読み取り系のみを使用する。」

**_wt 5 本 ／ エイリアス 5 本**: 独自の読む規約・テストの指定なし（R・T とも 0）。すべて基底コマンドを Read させるだけ——例 `ipf.md:9`「引数 `$ARGUMENTS` をそのまま用いて `.claude/commands/implement_plan_full.md` を Read し、その手順…」、`implement_plan_wt.md:16`「上記ガードを通過したら、引数 `$ARGUMENTS` をそのまま用いて `.claude/commands/implement_plan.md` を Read し…」。

##### その他のコマンド

| コマンド | 読む規約（逐語・行） | 回すテスト（逐語・行） |
|---|---|---|
| add_e2e_spec | 規約ファイルの指定なし（R 0）。L30「1. `docs/design/testid-convention.md` を読む」・L34「2. `web/e2e/combo-crud.spec.ts` を読む（テンプレートパターン確認）」 | L8「生成された spec は必ず `make e2e` で実行・検証し、必要に応じて手修正してください。」／ L91「前提: `make e2e` / `make e2e-only` が起動する使い捨てスタックで実行される」／ L98「Chromium はプリインストール済みで、`make e2e` で実行される。」 |
| check_derived_docs | 指定なし（R の 1 件は L17 の経緯文「CLAUDE.md の約1年の…」） | 指定なし（T 0）。検査 L30「`bash scripts/check-derived-docs.sh` を実行する」 |
| cleanup_docs | L239「\| 1 \| `AGENTS.md` \| プロジェクト指針の**正本**…」・L241「\| 3 \| `docs/handover/design-instruction-playbook.md` \| 設計担当の運用ルール集 \|」＝**編集可能ファイル一覧**（L231「#### 編集可能ファイル一覧(combomgr)」）の行であり、読ませる指定ではない。L412「(`AGENTS.md` §7 …)」 | 指定なし（T 0）。検査 L155 `bash scripts/check-followup-backlog.sh` |
| design_handover_report | L121「(playbook §4.20)」・L133「(`CLAUDE.md` §9)」の根拠参照のみ。読ませる指定なし | 指定なし（T 0） |
| docs_to_html | L37-38「対象にできるのは `docs/` 配下の `.md` / `.html`、およびリポジトリルートの `CLAUDE.md` / `README.md` / `AGENTS.md` のみ。」（入力範囲の規定） | 指定なし（T 0） |
| next_milestone_kit | L204「\| d \| `docs/handover/design-instruction-playbook.md` ヘッダ \| playbook 最新バージョン \|」・L386「`docs/handover/design-instruction-playbook.md`(ヘッダ参照のみ)」・L306「\| 17 \| CLAUDE.md の任意化(必須→任意へ降格・必須) \|」・L303「投入推奨資料への retrospective-digest.md 追加(必須)」 | 指定なし（T 0）。検査 L184 `bash scripts/check-doc-refs.sh`・L256 `bash scripts/check-doc-inventory.sh` |
| next_phase_kit | L209「\| f \| `docs/handover/design-instruction-playbook.md` ヘッダ \| playbook 最新バージョン \|」・L367「(ヘッダ参照のみ)」・L305「**B 設計担当恒久資料**(必須): design-instruction-playbook / **retrospective-digest.md**」・L308「**E プロジェクト指針**(任意): CLAUDE.md」 | 指定なし（T 0） |
| prompt-refine | L15「**家風はこのファイル本文に「テンプレートとして直接」埋め込んであります。実行時に playbook 等を読みに行きません**」・L151「家風の出典(playbook 等)を実行時に読み込まない」 | 指定なし（T 0） |
| retrospective-digest-update | L18「`retrospective-log.md` 本体と `design-instruction-playbook.md`(playbook)は読むだけ。」・L40「playbook(T 判定用・提案対象): `docs/handover/design-instruction-playbook.md`」・L83 `grep -nE '^### [0-9]' design-instruction-playbook.md` | 指定なし（T 0） |
| sync_codex_config | L31「Codex アダプタの実在を確認する: `AGENTS.md` / `.codex/rules/default.rules` / `.codex/hooks.json` / `.agents/skills/tacpendium-manufacturing-workflow/SKILL.md` / `docs/human-notes/codex/README.md`。」・L38「プロジェクト規約本文 → **`AGENTS.md` のみ**」 | 指定なし（T 0） |
| update_progress_summary | 指定なし（R 0） | L98「\| テスト件数(`vitest XXX 件` 等) \| 「テスト」記載用(節目のみ) \|」・L121「- **テスト**: <該当する場合> フロント vitest M{N+1}-YY 時点で XXX 件。」（転記の書式。実行の指定ではない） |
| remote_ops / sync_command_catalog | 指定なし（R 0） | 指定なし（T 0）。C の 1 件はどちらも説明文中の言及（remote_ops L35・sync_command_catalog L41） |
| app_build_check / ask_external_ai / audit_resource_delta / audit_validation_coverage / create_command / devcontainer_rebuild_check / memo_someday_cleanup / precheck_seed_data / regen_code_facts / regen_docs_map | **指定なし**（R・T・C の 3 正規表現すべて 0 件） | **指定なし**（同左） |

#### E-2 指示書テンプレート（`docs/instructions/templates/` 10 本。`ls` で確認）

- 探した語: `grep -nE '必読|自己テスト|テスト|go test|pnpm test|make e2e|e2e-only|vitest'`（全 10 本）と、規約: `grep -cE 'AGENTS\.md|CLAUDE\.md|rules-|playbook|retrospective-digest|code-facts'`（件数: slug 10 / RESEARCH 6 / data 3 / overview 2 / review-checklist 2 / data-review-checklist 1 / CHANGE 4 / README 1 / change-report 0 / phase-overview 0）。

**`M{N}-{NN}-{slug}.template.md`（583 行・通常の製造指示書）**
- 必読: L259「### 3.1 必読ドキュメント」／ L260「<!-- 記入指針: DES 節は行レベル参照。code-facts / retrospective-digest の該当節も指定し、製造が読むべき範囲を絞る -->」。L262-264「### 3.2 参照不要 … **★本書は自己完結している。他サブの指示書・レビューチェックリストを参照しないこと**（**D-217**）。**先行サブの実務知見が要る場合は `SUPP-001` §5.5 を引く。**」。ヘッダ L90「\| 参照してよい先行資料 \| {{名指しで限定する。既定は `SUPP-001` §5.5 のみ}}」。`AGENTS.md`・`rules-*.md` を必読に入れる定型は無い（`CLAUDE.md` の出現は L88「必須化基準は Playbook §8 / CLAUDE.md §9」・L540「`CLAUDE.md` §8・playbook §11.1〜§11.3」）。
- テスト: L417「## 5. テスト要件」／ L418「<!-- 記入指針: 5.1 必須テスト(Vitest/Go test)はファイル名+確認項目、5.2 E2E シナリオは A/B/C 形式。ケース数で確認できるよう書く -->」。
- 自己テスト: L505「### 7.2 自己テスト結果（製造担当の責任範囲）」／ L507「★**テストの成否は終了コードではなく、コマンド自身の出力（スイート名・テスト件数）で判定させる。**」／ L515-516「「**自己テストの結果は、コマンド自身の出力（スイート名・pass/fail の件数）を完了報告へ転記すること。** **終了コードだけを根拠に「緑」と書かない**——依存が未インストールでも 0 を返す経路がある。」」。★回すコマンド（全数か絞り込みか）を指定させる定型は無い（`go test` の出現は L199 の記入指針「`go test ./...` の緑では CLI のゲートは守られない」のみ）。L519「### 7.3 品質チェック」は見出しのみ（本文・記入指針なし）。

**`M{N}-{NN}-data.template.md`（314 行・データ系）**
- 必読: 「必読」の語 0 件。ヘッダ L34「\| **参照してよい先行資料** \| **`SUPP-001` §5.5 ／ `m18-m19-contract.md` §2 ／ {{DES 節}}**。」
- テスト: L210「## §4. テスト要件」／ L212「<!-- 記入指針: 下の (1)〜(6) は `SUPP-001` §5.5 の規約。サブ固有の観点を足す形で使う -->」／ L216-223 の 8 要件（比較区間を自サブに閉じる／`m.Up()` を使わない／… L223「**golden の stem 数と `seedgen -check`**」）。
- 自己テスト（完了条件）: L243「- [ ] マイグレ **{{N}} 本**が投入され、`go test ./...` が**全パッケージ green**」／ L244「- [ ] §4 の全要件が green」／ L245「- [ ] `go vet` clean ／ `gofmt -l internal/ cmd/` 出力なし」。

**`M{N}-RESEARCH-{NN}-{slug}.template.md`（176 行）**
- 必読: L129「### 3.1 必読ドキュメント」／ L130「<!-- 記入指針: code-facts の該当節・DES 行レベル参照・関連 spec を列挙 -->」。ヘッダ L21「\| 主参照 \| {{code-facts §… / DES-00X §… / REQ-001 FR… / followup-backlog §… / retrospective-digest §…}} \|」。
- テスト: 自己テストの節なし。L75「(3) **本体リポのソース／マイグレ／seed／テスト／DES・REQ 本体は 1 バイトも変更しない**」。L161-162「## 6. 完了条件 … <!-- 記入指針: §4 全項目を実値で報告した/read-only を逸脱していない/… -->」。

**`M{N}-{NN}-review-checklist.template.md`（168 行）**
- 必読: L56-57「### 0.1 レビュー前の準備 <!-- 記入指針: 必読(指示書+DES 該当節+code-facts+digest)と、Plan Mode 実査結果(指示書§3.3)が確定してから実装されているかの確認観点 -->」。
- テスト: L106「## 4. テストの妥当性（ケース数で確認。指示書 §5 ↔ §7 DoD）」／ L107「- [ ] {{テスト観点(Vitest/Go/E2E)}}」／ L108「- [ ] **★完了報告のテスト結果が、コマンド自身の出力（スイート名・pass/fail の件数）で書かれているか**（教訓 **E-125**）。」

**`M{N}-{NN}-data-review-checklist.template.md`（227 行）**
- 必読: 「必読」0 件。
- テスト: L128「## §6. テスト」／ L130-135（比較区間・HEAD スコープ・投入行の対・三点更新・`move_code` 全数リスト・終端定数）。

**`M{N}-overview.template.md` ／ `phase{N}-overview.template.md` ／ `CHANGE-{num}-notification.template.md` ／ `change-report-{num}.template.md` ／ `README.md`**
- 必読・自己テストの節: なし（上の `grep -nE '必読|自己テスト|テスト|go test|pnpm test|make e2e|e2e-only|vitest'` のヒットは `M{N}-overview.template.md:116`「★overview は起動時必読なので…」の 1 件のみ）。

#### E-3 Codex 側の導線

**リポジトリ Skill**: `find . -path ./web/node_modules -prune -o -path ./.git -prune -o -name 'SKILL.md' -print` → `./.agents/skills/tacpendium-manufacturing-workflow/SKILL.md`（28 行）の 1 本。同ディレクトリに `agents/openai.yaml`（4 行）。

- 読む規約: SKILL.md L23「5. Resolve the accepted workflow as `.claude/commands/<name>.md`, then read `AGENTS.md`, `CLAUDE.md`, and that workflow file completely before acting. If the file is missing, report the mismatch and stop rather than guessing.」／ L25「7. Treat `allowed-tools` in Claude frontmatter as documentation of intended scope, not as Codex authorization. Obey the active Codex sandbox, approvals, `.codex/rules`, and the stricter instructions in `AGENTS.md` and the selected workflow.」
- 回すテスト: SKILL.md に独自の指定なし（`grep -nE 'go test|pnpm test|vitest|make e2e|e2e-only|test'` のヒットは L3 description 中の「implementation, test, build-check …」のみ）。L28「Keep `.claude/commands` as the canonical workflow source …」＝テストの指定は選んだ `.claude/commands/<name>.md` 側に従う。
- 受け付けるワークフロー（L12-21）: `add_e2e_spec` / `app_build_check` / `audit_validation_coverage` / `implement_plan`, `implement_plan_full` (alias `ipf`), `implement_plan_wt`, `implement_plan_full_wt` / `incorporate_plan`, `incorporate_plan_wt` / `precheck_seed_data` / `research_plan` (alias `rsch`), `research_plan_wt` / `review_plan`, `review_plan_wt` / `design_handover_report`。

**`docs/human-notes/codex/README.md`（219 行）**
- 読む規約: L30-34「Skill は次の順に参照する。1. `AGENTS.md`（**★2026-09-21 以降はこれが規約の正本**）2. `CLAUDE.md`（**`@AGENTS.md` インポートの入口のみ。規約は持たない**…）3. `.claude/commands/<workflow>.md`」／ L83「> **Codex は `web/CLAUDE.md` と `.claude/rules/*.md` を読まない**（Codex が読むのは `AGENTS.md` → `CLAUDE.md` → `.claude/commands/<workflow>.md`）。」／ L75「\| **`AGENTS.md`** \| **共通プロジェクト規約、コーディング・テスト規約、Git・危険操作の方針（★正本）。** §1〜§12 が本体、§13 が Codex 固有の補足 \|」。
- 回すテスト: 直接の指定なし（`grep -nE 'go test|pnpm test|vitest|make e2e|e2e-only|make test'` 0 件）。関連: L8「Codex の主な担当は、コーディング、テスト、ビルド確認、コードレビューとする。」／ L81「\| `.claude/hooks/*.sh` \| 品質チェック、テスト、通知の実装 \|」／ L91「\| `.codex/hooks.json` \| `.claude/hooks/*.sh`をCodexのイベントから呼び出すアダプター \|」＝テストの自動実行は `.codex/hooks.json` の Stop → `stop-test.sh`（D-4 (4)）。
- `AGENTS.md` §13（参考・HEAD）: 「`.claude/hooks` のスクリプトは両者で共有する資産である。Codex は安全な品質／テストのサブセットを `.codex/hooks.json` 経由で呼ぶ。」

---

### 想定外の発見（事実のみ）

1. **`docs/handover/code-facts.md` の自己矛盾**: §3 の表（L377-378）は `/presets`・`/presets/:id/edit` を持つが、直後の注記 L382 は「上表に無い path は **router.tsx に未定義**(例: `/presets` は Header にリンクがあるが未実装)」と書く。HEAD の `web/src/router.tsx:52` は `<Route path="/presets" element={<PresetListPage />} />` を定義している。
2. **`debug` タグ下のテスト**: `internal/api/debug/handler_test.go` は `//go:build debug` で、既定の `go test ./...`（`make test-go`・`stop-test.sh`・`pr-checks.yml`）では走らない。走らせる経路は `make test-go-debug` のみで、CI・フック・コマンドからの呼び出しは 0 件（D-1 注の grep）。
3. **完了報告の追加日時**: `git log --diff-filter=A` は 146 本すべてで 2026-09-23 02:13:31（`014c80e` の移動）を返す。元の日時は `--follow` が要る（D-5）。
4. **製造 CLI 3 本の Git 権限の記述**: `implement_plan.md:316`・`implement_plan_full.md:475`・`incorporate_plan.md:269` は「Claude Code が直接行える Git 操作は **コミット系のみ**（`git status` / `git diff` / `git log` / `git add` / `git commit`）です（CLAUDE.md §7）」と書く。HEAD の `AGENTS.md` §7 は取り込み系 `git fetch` / `git pull` / `git merge` を許可に含む（2026-09-21・`D-929`）。
5. **`review_plan.md` はテストのコマンドを 1 つも名指さない**（T の正規表現 0 件）。一方、製造 CLI 3 本の本文（例 `implement_plan.md:263`）は「本件を検出したのは、レビュアーが報告を読むだけで済ませず自分で検査を回したからである」と書く。
6. **`pr-checks.yml` の行参照**: L270-271 のコメント「★着手前は本 step にだけ pipefail が無く…（go test 側 :157 と nightly の E2E には入っている）」の `:157` は、HEAD では go test の `set -o pipefail` が L207 にある（L157 ではない）。
7. **E2E で `goto` 0 件の画面**: `/`・`/health`・`/trash/combos/:id`（クリック遷移は数えていない）。
8. **`(root)` パッケージ＝`migrations/*.sql` の埋め込み**が 30 のテストバイナリの依存に入る（D-1）。`stop-test.sh:21` は `^migrations/.*\.sql$` の変更で `make test-go`（全数）を回す。
9. **CI の E2E は nightly のみ**（`nightly-crossbuild.yml` の `schedule` / `workflow_dispatch`）。`pr-checks.yml` に E2E の job は無い（`grep -n "e2e" .github/workflows/pr-checks.yml` のヒットは L334 のコメント「# ⇒ ★★E2E は nightly-crossbuild.yml の e2e job が回す(M24-09d / D-594)。」の 1 件のみ）。
10. **`.codex/hooks.json` には Notification イベントの登録が無い**（`.claude/settings.json` には `notify-bell.sh` の Notification 登録がある）。
11. lane-a・lane-c のコミットは当時 `human-notes/codex/README.md`（リポジトリ直下）を触っており、HEAD では `docs/human-notes/codex/README.md`（`d015fd9`・2026-09-23 に移動）。

---

### 本メモが使ったコマンド（再実行用・逐語）

```bash
cd /home/user/combomgr
git rev-parse HEAD
go list ./... | wc -l
go list -f '{{.ImportPath}} T={{len .TestGoFiles}} X={{len .XTestGoFiles}}' ./...
go list -test -f '{{.ImportPath}}|{{join .Deps " "}}' ./... > $SP/golist_test.txt
go list -f '{{.ImportPath}}|{{len .TestGoFiles}}|{{len .XTestGoFiles}}|{{join .Imports " "}}|{{join .TestImports " "}}|{{join .XTestImports " "}}|{{join .Deps " "}}' ./... > $SP/golist.txt
go list -f '{{.ImportPath}} {{.IgnoredGoFiles}}' ./...
go list -f '{{.ImportPath}} {{.EmbedPatterns}}' ./...
go list -tags debug -f '{{.ImportPath}} T={{len .TestGoFiles}} X={{len .XTestGoFiles}}' ./internal/api/debug
go list -tags debug -test -f '{{.ImportPath}}|{{join .Deps " "}}' ./internal/api/debug
python3 $SP/d1.py
ls web/e2e/*.spec.ts | wc -l ; find web/e2e -name '*.ts' | wc -l
grep -c "\.goto(" web/e2e/*.spec.ts
grep -n "goto(" web/e2e/support/*.ts
python3 $SP/d3.py
grep -n "^[a-zA-Z_-]*:" Makefile
cat -n .claude/hooks/stop-test.sh .claude/hooks/post-edit-check.sh
cat -n .codex/hooks.json
find docs/progress -name '*-completion-report.md' | wc -l
for f in $(find docs/progress/phase4 -name '*-completion-report.md'); do git log --follow --diff-filter=A --format='%ci %h' -- "$f" | tail -1 | sed "s|$| $f|"; done | sort -r
python3 $SP/d5.py
cd .claude/commands && for f in *.md; do echo "$f R=$(grep -cE 'AGENTS\.md|CLAUDE\.md|playbook|rules-|roles-and-routing' $f) T=$(grep -cE 'go test|pnpm test|vitest|make e2e|e2e-only|make test|test-go|test-web|tsc --noEmit|go vet|pnpm e2e|playwright' $f) C=$(grep -c 'scripts/check-' $f)"; done
```

（`$SP` = `/tmp/claude-0/-home-user-combomgr/b3ac28b5-6663-5de8-8b15-43fd36954531/scratchpad`。`d1.py` / `d3.py` / `d5.py` は同ディレクトリに置いた。）


---

## §6 想定外の発見・矛盾の事実指摘

**判断ではなく事実として並べる**（指示書 §0.3）。各項の根拠（コマンド・行番号）は括弧内の明細の節にある。

### §6.1 規約の文書（軸 A）

1. **playbook §4 の節はファイル上で番号順に並んでいない**（`4.1`〜`4.22` → `4.24`〜`4.30` → `4.64`〜`4.31` の降順 → `4.23` → `4.74`〜`4.65` の降順）。（§1.6 §6-1）
2. **区分見出し `### 4B.` の範囲表記「§4.5〜§4.17」が、実際に置かれた範囲（`4.74` まで）と合わない。**（§1.6 §6-3）
3. **§4 前置きは「§2 配下に埋め込みテンプレ（`## 1.`〜`## 10.`）がある」と書くが、HEAD の §2 にフェンス内の見出しは 0 行**（更新履歴 2.54.1 がテンプレートファイルへのポインタに置き換えた）。（§1.6 §6-4）
4. **playbook の更新履歴の表に、本文の見出しが名乗る版（2.43.0・2.44.0・2.49.0 等）の行が無い。** 36・37・39 行は表の行になっていない。（§1.6 §6-5）
5. **playbook §0.0 は「製造担当・レビュー担当は本書を読まない」と書くが、製造向けのサブ指示書から番号で引かれている節が 38 節ある**（製造 CLI `implement_plan.md` 197 行・`implement_plan_full.md` 339 行も「playbook §4.21 (5)」を番号で引く）。（§1.6 §6-7）
6. **`docs/human-notes/model-allocation.md` は HEAD に無い**（`docs/human-notes/archive/phase3/` に在る）。playbook の 2520・2543・3405 行が旧パスを指したまま。旧パスを指す行はリポジトリ全体で 174 ファイル・193 行。（§1.7 §5.2・§5.3）
7. **常設検査の本数の書き方が 3 か所で食い違う**＝`AGENTS.md`「検査表（19 本）」／ `rules-machine-checks.md` L13「検査表は 18 行」／ playbook §4.62.3 の見出し「常設検査は 6 本」。表の実数は 19 行。`scripts/check-*.sh` は 20 本で、`check-migration-license.sh`・`check-public-snapshot.sh` は同表に無い。（§1.7 §4.2・§6-2・§6-3）
8. **`AGENTS.md` 前文 L16 と `cleanup_docs.md` L239 は「節番号 §1〜§12 は凍結」と書くが、`AGENTS.md` には §13 が在る。**（§1.7 §6-4）
9. **`docs/instructions/templates/README.md` の収録表に data 系テンプレート 2 本の行が無い。** `next_milestone_kit.md` L211 は「README = 8 件」、実数は 10 件。（§1.7 §6-1）
10. **テンプレート（data 系 2 本）の「`CLAUDE.md` §9-2」は、文脈の内容が §9 の項目 3 に当たる。**（§1.7 §6-9）

### §6.2 retrospective（軸 B）

11. **log の教訓の定義の形が 2 つ**（E-1〜E-322 は箇条書き、E-323〜E-601 は表の行）。**ファイル内の並びは番号順ではない**（E-506〜E-523 が E-524〜E-595 の後ろ）。（§2 B-1）
12. **`E-N` の形の ID が少なくとも 4 つの ID 空間で使われている**（教訓 ／ RESEARCH 指示書の軸 E の小項目 ／ followup の繰越 ID ／ M7-04 期の不具合 ID）。境界付き正規表現だけでは区別できない。（§2 想定外 2）
13. **digest は旧形式の ID（`M17-E3` 等 31 種）で引いており、対応を書いているのは `M17-E8` = `E-8` の 1 件だけ。** E-596〜E-601 は digest に番号も範囲表記も無い。（§2 想定外 3・5）
14. **`review_plan.md:164` と `implement_plan_full.md:229–230` の「`docs/handover/` は 87 ファイル・約 3.0MB（log 554KB）」は、HEAD の実測（232 ファイル・9,635,942 バイト、log 863,103 バイト）と合わない。**（§2 想定外 1）

### §6.3 テスト・CI・製造 CLI（軸 C・D・E）

15. **`internal/api/debug` のテストは `//go:build debug` 付きで、既定の `go test ./...`（`make test-go`・`stop-test.sh`・`pr-checks.yml`）では走らない。** 回す経路は `make test-go-debug` だけで、CI・フック・コマンドからの呼び出しは 0 件。（§4 D-1・§5 想定外 2）
16. **CI の E2E は nightly のみ**（`nightly-crossbuild.yml`）。`pr-checks.yml` に E2E の job は無い。（§5 想定外 9）
17. **`pr-checks.yml` L270-271 のコメントの「go test 側 :157」は、HEAD では L207。**（§5 想定外 6）
18. **製造 CLI 3 本（`implement_plan.md:316`・`implement_plan_full.md:475`・`incorporate_plan.md:269`）は「直接行える Git 操作はコミット系のみ（CLAUDE.md §7）」と書くが、HEAD の `AGENTS.md` §7 は取り込み系（`fetch` / `pull` / `merge`）を許可に含む**（`D-929`）。（§5 想定外 4）
19. **`review_plan.md` はテストのコマンドを 1 つも名指さない。**（§5 E-1）
20. **`docs/handover/code-facts.md` L382 の注記「`/presets` は … 未実装」は、`web/src/router.tsx:52` の定義と合わない。**（§5 想定外 1）
21. **`.codex/hooks.json` には Notification の登録が無い**（`.claude/settings.json` には在る）。（§5 想定外 10）
22. **本セッションの pnpm は 10.33.0 だった**（`web/package.json` の `packageManager` は `pnpm@9.13.0`、`AGENTS.md` §11 のポインタ先も pnpm 9.13 を述べる）。テストの計測はこの pnpm で行った。（§0.4）
23. **E2E の行頭 `test(` は 332 行、実行されたテストは 364 件**（差 32 の内訳は確かめていない）。（§3.1）

---

## §7 設計卓への原稿（followup の状態更新・新しい起票の依頼）

**★`docs/handover/followup-backlog.md` とボードは 1 文字も編集していない**（`D-838`）。以下は**原稿**であり、登録・更新を**依頼する**ものである。重複の確認は、`followup-backlog.md` を下記スラッグと語（`コミット系のみ` ／ `test-go-debug` ／ `87 ファイル` ／ `check-public-snapshot` ／ `check-migration-license` ／ `§1〜§12` ／ `code-facts.*presets` ／ `data-review-checklist`）で `grep -n` した範囲で行った（全文は読んでいない）。

### §7.1 割り付けられた行の状態更新の原稿

| スラッグ | 状態欄への追記の原稿 |
|---|---|
| `test-map-selective-run` | **M46-RESEARCH-01 で現況を実測した（2026-09-23・HEAD `d440b44`）**。全数＝Go 16.9 秒 ／ Vitest 95.7 秒 ／ E2E 377.1 秒（§3.2）。Go は `go list -test` の逆引き表を取った（§4 D-1）。Vitest 3.2.7 は `related` / `--changed` を持ち、`browser-storage.ts` の例で 54 ファイル・775 テスト・33.7 秒（§4.0）。E2E は spec × 画面の表を取った（§4 D-3）。**既存の絞り込みの手段は `make e2e-only P=` のみ**（§4 D-4）。**⇒ 段の決定は未（`M46-02`〜）。** |
| `playbook-and-retrospective-not-split` | **現況の事実を揃えた**（2026-09-23・M46-RESEARCH-01 §1・§2）。playbook 101 節の作業の種類と参照元の表 ／ retrospective 601 件の参照の分布（参照される最大番号 E-292）。**⇒ 分冊の単位の決定は未。** |
| `playbook-has-no-retirement-turn` | **番号参照（厳密）0 件の節 46 ／ 見出し語でも 0 件の節 41 を数えた**（M46-RESEARCH-01 §1.3）。**★退役の判定はしていない**（指示書 §1.3）。 |
| `playbook-does-not-know-its-own-checks` | **`check-*.sh` 20 本のうち playbook の節と対応が取れたもの 9 ／ 取れないもの 11。規約強制テスト 12 本はいずれもファイル側から playbook の節を指していない**（playbook 側にファイル名が出るのは 4 本）（M46-RESEARCH-01 §1.4）。行の記載「7 本・言及 1 件」（`followup-backlog.md` 1105 行）は HEAD では 12 本・4 本。 |
| `playbook-model-allocation-refs` | **HEAD でも 3 か所（L2520・L2543・L3405）が残っている**（M46-RESEARCH-01 §1.5）。旧パスを指す行はリポジトリ全体で 174 ファイル・193 行（うち 128 ファイルは `docs/instructions/` 配下）。 |

### §7.2 新しい起票の依頼（§J 必須 5 フィールド）

| ID（案） | 発生元 | 未解消の理由 | 再開に必要な条件 | 記録日・状態 |
|---|---|---|---|---|
| `manufacturing-cli-git-permission-text-stale` | M46-RESEARCH-01 §6-18 | 製造 CLI 3 本の「Git はコミット系のみ」が `AGENTS.md` §7（`D-929`）と合っていない。本調査は read-only のため直していない | コマンドの文言の改訂を担う手番（改善レーン）が起こされること | 2026-09-23・起票依頼 |
| `handover-size-figures-stale-in-review-commands` | M46-RESEARCH-01 §6-14 | `review_plan.md`・`implement_plan_full.md` の `docs/handover/` の規模の記述（87 ファイル・3.0MB）が実測（232 ファイル・9.6MB）と合わない。read-only のため直していない | 同上 | 2026-09-23・起票依頼 |
| `machine-check-count-mismatch-three-places` | M46-RESEARCH-01 §6-7 | 検査の本数の記述が 3 か所で食い違い（19 本 ／ 18 行 ／ 6 本）、`check-migration-license.sh`・`check-public-snapshot.sh` が検査表に無い（`release-extraneous-check-not-listed` と同型か否かは未確認） | 検査表の保守の手番 | 2026-09-23・起票依頼 |
| `debug-tag-tests-not-in-ci` | M46-RESEARCH-01 §6-15 | `internal/api/debug` のテストは `make test-go-debug` でしか走らず、CI・フック・コマンドから呼ばれていない | テストの段（`M46-02`〜）の決定の中で扱うか否かを開発者が決めること | 2026-09-23・起票依頼 |
| `playbook-structure-drift` | M46-RESEARCH-01 §6-1〜4 | §4 の節の並び順・`4B` の範囲表記・§4 前置きの「§2 の埋め込みテンプレ」・更新履歴の欠け | playbook の分冊（`M46-02`〜）の手番 | 2026-09-23・起票依頼（分冊の行へ畳むかは設計卓の判断） |
| `templates-readme-and-kit-count-stale` | M46-RESEARCH-01 §6-9・§6-8 | テンプレート README の収録表に data 系 2 本が無く、`next_milestone_kit` の「8 件」が実数 10 件と合わない。`AGENTS.md`・`cleanup_docs` の「§1〜§12 凍結」と §13 の実在 | 文書の保守の手番 | 2026-09-23・起票依頼 |
| `code-facts-presets-note-stale` | M46-RESEARCH-01 §6-20 | `code-facts.md` L382 の注記が `router.tsx:52` と合わない（生成物の注記か手書きかは確かめていない） | `regen_code_facts` の次の実行、または生成スクリプトの注記の見直し | 2026-09-23・起票依頼 |

---

## §8 停止時の記録

**該当なし。** 軸 A〜E はすべて実値で報告した（タイムボックスによる停止は無い）。

---

## §9 教訓（`retrospective-log` 行き）

- **並行するサブエージェントに同じ使い捨て領域を渡すと、ファイル名が衝突する。** 本調査では軸 A（playbook）と軸 D・E の担当がどちらも `part1.md` / `part2.md` という名前の中間ファイルを使い、軸 D の本文が playbook の内容で上書きされた。中間データ（`d1_table.md` 等）が別名で残っていたため作り直せた。**⇒ 並行の担当には、担当ごとのサブディレクトリを渡す。**
- **テストの計測を走査と同じ時間帯に回すと、計測値に走査の負荷が混ざる**（§0.4）。本調査は 4 論理 CPU の環境で、計測と走査を並行させた。
- **E2E の `reporter: "list"` の出力は、`make e2e` の経路を守ったままテストごとの時間を取れる形をしている**（§3.4）。JSON レポーターを使うには Playwright を直接叩くか設定を変える必要があるが、本調査ではどちらも取らなかった。

---

## 付記: read-only の確認と検査の出力


### read-only の確認（`git status --short`・レポート作成と progress-log 追記の後）

```
 M docs/progress/progress-log.md
?? docs/progress/M46-RESEARCH-01-report.md
```

変更は指示書 §0.2 の 2 件（本レポートの新規作成・`progress-log.md` への索引行の追記）だけである。E2E の使い捨て DB（`web/e2e/.tmp/`）は `.gitignore` 済みで、上の出力に現れない。コミットはしていない（`research_plan` の制約）。

### `bash scripts/check-md-emphasis.sh docs/progress/M46-RESEARCH-01-report.md` の出力（逐語・rc=1）

```
# Markdown の閉じない強調の検査

対象 commit: `d440b44` / 対象 1 ファイル
判定: CommonMark 実装で 1 行ずつ描画し、コードスパンを除いた出力にリテラルの `**` が残る行

docs/progress/M46-RESEARCH-01-report.md:267
docs/progress/M46-RESEARCH-01-report.md:573
docs/progress/M46-RESEARCH-01-report.md:1236

検出: 3 行(ファイル指定のためベースライン比較を行わない)
```

- 初回は 16 行を検出した。13 行は本レポートの引用の書き方（バックスラッシュでエスケープしたバッククォートを含むコードスパン、強調記号の直後に全角括弧が続く引用）によるもので、引用の文字列は変えずにコードスパンの形だけを直した。
- **残る 3 行（267・573・1236）はいずれもコードフェンスの中の行**である（267 行＝247〜276 行の `bash` フェンス内の `grep` の正規表現 ／ 573 行＝569〜783 行の `python` フェンス内の文字列 ／ 1236 行＝1227 行から始まる `python` フェンス内の `glob` のパターン）。本検査は 1 行ずつ描画するため、フェンスの中を区別しない。スクリプトの逐語を変えないために残した。

### `bash scripts/check-progress-log-index.sh` の出力（逐語・rc=0）

```
# progress-log 索引行チェック

対象 commit: `d440b44`

## 1. 製造 CLI の索引行手順(ルールが消えていないか)

OK  .claude/commands/implement_plan.md に索引行の節がある
OK  .claude/commands/implement_plan_full.md に索引行の節がある
OK  .claude/commands/incorporate_plan.md に索引行の節がある

## 2. 完了報告 → progress-log の追記カバレッジ

OK  検査した 129 件すべてが progress-log に現れる(ALLOW 除外 17 件)

結果: 違反なし
```

---

*以上、M46-RESEARCH-01 調査レポート。*
