# M54-RESEARCH-02 調査報告: セットプレイの続きの前の棚卸し（消費 ・重ねのバリエーション ・ジャンプ攻撃 ・構えのデータと、再計測の値の一覧の材料）

| 項目 | 内容 |
|------|------|
| 指示書 | `docs/instructions/M54-RESEARCH-02-setplay-remaining-data-inventory.md` v1.0.0 |
| 種別 | 調査報告（read-only ・judgement-free） |
| 実施 | 製造担当 Claude Code（クラウドセッション ・自動モード〔開発者の選択〕・ブランチ `claude/fervent-tesla-fi0g9s`〔既存の claude/ ブランチ。作成はしていない〕）／ 2026-11-29 |
| 基準 commit | `bbbd1076f89ee36050347b0d6c747fdd4c0a6707`（`Merge pull request #524`・2026-11-29 13:37 +0900） |
| 変更したファイル | 本報告 ＋ `docs/progress/progress-log.md` への索引行の追記だけ（指示書 §0.2 の例外 2 件） |
| 確かめた手段 | 使い捨ての DB（scratchpad に置いた。dev の DB ・E2E の DB は使っていない）でアプリを起動し（ポート 47391）、全マイグレを当てた DB を SELECT で数え、提案の API を叩いた（§1） |

## 0. 要旨

- **① ラッシュ必殺技**は今の提案に出ない。**データに行が無い**（rush_variant 528 行の元技は normal 388 ・unique 140 で special 0）。計算側も、元が special のラッシュ版は当てる技の種別を "" にして外す（`service.go:189-214`）。繋ぎの側は category で絞らないため、行が在れば繋ぎには入る。**② パリィの空振り**は今の HEAD でも提案に出る（KA 50 ・60 ・100 で数行、KA 40 では 0 行。§2）。
- **③ ・④**に要る値（弱攻撃からラッシュへキャンセルできるフレーム、キャンセルラッシュのラッシュ分、ラッシュからジャンプ ・ステップしたときの全体）は、seed ・`moves` ・`raw_data` のどこにも無い。今あるラッシュ版の値は、どれも「生ラッシュ」の一律の加算である（発生 ・全体が +11F で 527 行 ・+10F で 1 行、ガード時の有利が +4F で 504 行）。
- **ジャンプ攻撃**（normal ・aerial の 201 行）は、on_hit ・on_block が 201 行とも空で、`fastest_unreachable` も 201 行とも true。値を入れる列（`active` ・`on_block`）は既に在るので、列を足さずに値を書き換える形もとれる。ただし、適用済みのマイグレ 000001〜000016 は sha256 で固定されている。値を変えるなら、新しいデータのマイグレが要る。着地の硬直の列は無い。
- **構え**は、手を付ける候補が 4 キャラ・空の値が 163 個ある（アレックス `prowler_stance`、エレナ `lynx_whirl_*` 10 行、ヤスミン `kulog_*` 4 行、春麗の構え継続 6 行、アレックスの構え継続 3 行）。C-3 では、ほかに構え ・派生を持ち、値が空か `startup_basis=unknown` で派生元を持つ技が 9 キャラにある（§4.3）。
- **D-1 の測る値は 528 行**（① 1 ・③ 192 ・④ 160 ・ジャンプ攻撃 12 ・構え 163。§5）。今ある入口のうち値をそのまま受けられるのは、seed の CSV の既存の列（発生 ・持続 ・硬直 ・全体 ・有利）と `chain_cancel_total` の実測表の型だけである。キャンセルのフレーム ・ラッシュ分 ・着地の硬直を入れる列はどの入口にも無い（D-2）。

## 1. 調べ方

### 1.1 基準と環境

- 基準 commit＝`bbbd107`（上の表）。clone は shallow で、最古の commit は `56222b6`（2026-11-12）。`M54-RESEARCH-01` の基準 `94ad3ab` はこの clone に無い（`git cat-file -t` が失敗した）。そのため、前回との差は commit の差では比べず、今の HEAD で数え直した。
- 提案の確認は、E2E と同じ形の独立スタックで行った。使い捨ての DB を scratchpad に置き、E2E 帯のポート 47391 でバックエンドだけを起動した。画面（Playwright）は回していない。表示の確かめは、コードを読むことで行った（§2 A-2）。

### 1.2 使ったコマンド（逐語。主なもの）

```bash
# バイナリを scratchpad に作り、使い捨ての DB ・設定で起動（マイグレは起動時に自動適用）
S=/tmp/claude-0/-home-user-combomgr/9670e05e-69b8-5c53-be28-b6a7adfbbe4d/scratchpad
go build -o $S/tp ./cmd/tacpendium
cp config.toml.example $S/run/cfg.toml
TACPENDIUM_DB_PATH=$S/run/rs.db TACPENDIUM_CONFIG_PATH=$S/run/cfg.toml TACPENDIUM_PORT=47391 TACPENDIUM_NO_BROWSER=1 nohup $S/tp > $S/run/server.log 2>&1 &

# 提案を出すためのコンボ（仮登録 ・KA だけを入れる）
curl -s -X POST $B/combos -H 'Content-Type: application/json' -d '{"characterId":1,"isDraft":true,"position":"mid_screen","memo":"rsch ka50","knockdownAdvantage":50,"steps":[{"stepOrder":1,"modifiers":{"type":"parry_drive_rush"}}]}'
#   作ったコンボ: id 1〜4＝ryu KA 40/50/60/100 ／ 5,6＝chun_li KA 60/94 ／ 7＝alex 60 ／ 8＝elena 60 ／ 9＝yasmine 60 ／ 10＝yasmine 100

# 提案（B=http://127.0.0.1:47391/api）
python3 -I $S/scripts/sp.py "$B/combos/2/setplay-suggestions?mode=meaty&limit=3000" drive_parry
python3 -I $S/scripts/rank.py "$B/combos/2/setplay-suggestions?mode=meaty&limit=3000" drive_parry
python3 -I $S/scripts/codes.py "$B/combos/7/setplay-suggestions?mode=meaty&limit=3000" prowler_stance heavy_lariat palm_jab

# DB の数え（例）
python3 -I $S/scripts/q.py $S/run/rs.db "select o.category,count(*) from moves r join moves o on r.original_move_id=o.id where r.category='rush_variant' group by o.category"
python3 -I $S/scripts/q.py $S/run/rs.db "select r.startup-o.startup, count(*) from moves r join moves o on r.original_move_id=o.id where r.category='rush_variant' group by 1"
python3 -I $S/scripts/stance.py $S/run/rs.db yasmine mukha_ng_langit ulan kulog
python3 -I $S/scripts/d1.py $S/run/rs.db /home/user/combomgr/character_data > $S/d1.md

# seed の grep（C-3）
for w in 構え 複雑 可変 扱わない 申し送り 不定 自動提案 自動走査 タイミング自由 スタンス; do printf "%s\t" "$w"; grep -c -- "$w" character_data/*.csv | grep -v ':0$' | sed 's#character_data/##;s#\.csv##' | tr '\n' ' '; echo; done

# テストの基準（E-1。ファイルは変えない）
go test -count=1 ./internal/service/setplay/ ./internal/api/setplay/
go test -count=1 ./internal/infra/migration/ -run 'TestM1905|TestRun_M1403f_JumpNormalsHaveNoParent|TestCanary'
```

テストの結果は 3 パッケージとも `ok` だった（`internal/service/setplay` 10.362s ・`internal/api/setplay` 0.006s ・`internal/infra/migration` 1.953s）。調査の後の `git status --short` は、本報告と progress-log 以外に空である。

### 1.3 一時のスクリプトの全文（置き場は scratchpad。リポジトリには置いていない）

```python
### q.py
import sqlite3,sys
db=sqlite3.connect(sys.argv[1]);
for row in db.execute(sys.argv[2]): print("|".join("" if v is None else str(v) for v in row))
### sp.py
import json,sys,urllib.request
url=sys.argv[1]; code=sys.argv[2]
d=json.load(urllib.request.urlopen(url))
items=d.get('items',[])
hit=[it for it in items if any(s.get('code')==code for s in it.get('steps',[]))]
print(f"status=ok totalFound={d.get('totalFound')} items={len(items)} truncated={d.get('truncated')} rows_with[{code}]={len(hit)}")
for it in hit[:3]:
    print("  ", " ".join(f"{s['code']}({s.get('role','')[:1]})" for s in it['steps']), {k:it.get(k) for k in ('s','n','g','remain','mode')})
### rank.py
import json,sys,urllib.request
d=json.load(urllib.request.urlopen(sys.argv[1])); code=sys.argv[2]
idx=[i+1 for i,it in enumerate(d['items']) if any(s['code']==code for s in it['steps'])]
print(f"totalFound={d['totalFound']} returned={len(d['items'])} ranks={idx[:15]}")
### codes.py
import json,sys,urllib.request,collections
d=json.load(urllib.request.urlopen(sys.argv[1])); pats=sys.argv[2:]
c=collections.Counter(); ex={}
for it in d['items']:
    seen=set()
    for s in it['steps']:
        for p in pats:
            if p in s['code']: seen.add(p)
    for p in seen:
        c[p]+=1; ex.setdefault(p," ".join(f"{s['code']}({s['role'][0]})" for s in it['steps']))
print(f"totalFound={d['totalFound']} items={len(d['items'])} truncated={d['truncated']}", dict(c))
for p,e in ex.items(): print("   e.g.",p,":",e)
### stance.py
import sqlite3,sys,json
db=sqlite3.connect(sys.argv[1]); ch=sys.argv[2]; pats=sys.argv[3:]
cid=db.execute("select id from characters where code=?",(ch,)).fetchone()[0]
rows=db.execute("select id,code,category,startup,active,recovery,total,on_hit,on_block,damage,startup_basis,is_derived,fastest_unreachable,raw_data from moves where character_id=? order by id",(cid,)).fetchall()
par={}
for c,p in db.execute("select child_move_id,parent_move_id from move_derivations"): par.setdefault(c,[]).append(p)
code={r[0]:r[1] for r in rows}
sel=[r for r in rows if any(p in r[1] for p in pats)]
ids={r[0] for r in sel}
# add children of selected
for r in rows:
    if r[0] not in ids and any(p in ids for p in par.get(r[0],[])): sel.append(r); ids.add(r[0])
sel.sort(key=lambda r:r[0])
f=lambda v:"" if v is None else str(v)
for r in sel:
    nt=json.loads(r[13]).get('notes_tool','') if r[13] else ''
    print("|".join([r[1],r[2],"/".join(f(x) for x in r[3:7]),f(r[7]),f(r[8]),f(r[9]),r[10],str(r[11]),str(r[12]),",".join(code.get(p,str(p)) for p in par.get(r[0],[])),nt[:70]]))
### keys.py
import sqlite3,sys,json,collections
db=sqlite3.connect(sys.argv[1]); c=collections.Counter()
for (r,) in db.execute("select raw_data from moves where raw_data is not null"):
    try: c.update(json.loads(r).keys())
    except Exception as e: c['<bad>']+=1
print(c.most_common())
```

`d1.py`（§5 の付表を作ったもの）は付録 B に全文を置いた。

## 2. A 消費 ・重ね ① ・②

### A-1 ① ラッシュ必殺技

**今の提案に出ない。落ちる所はデータ（行が無い）**。

| 観点 | 事実 |
|---|---|
| データ | `rush_variant` は 528 行で、`original_move_id` は全部が非 NULL。元技の category は normal 388 ・unique 140 で、**special は 0 件**。`drive_rush` という code の行は無い（system の行は 11 種＝`micro_forward` ・`micro_back` ・`jump_neutral` ・`jump_forward` ・`jump_back` ・`forward` ・`back` ・`dash_forward` ・`dash_back` ・`drive_parry` ・`drive_reversal`、各 32 行） |
| 技の分類（当てる技） | `moveTargetType`（`internal/service/setplay/service.go:189-214`）は、rush_variant の元技が normal なら `normal_rush`、unique なら `unique_rush` を返し、**それ以外は ""** を返す（コメント「元 special 等のラッシュは提供しない」）。当てる技の自動列挙（`collectTargets`・:830-）は "" を「選択された種別以外」として外す。種別キーは 7 つで（:113-122）、special のラッシュの種別は無い |
| 繋ぎ | `collectFillerSingles`（:627-643）は category で絞らない（total ≥ 1 ・target_combo かつ is_derived でない ・単独入力不可でない、の 3 つだけ）。⇒ 元が special の rush_variant の行が在れば、繋ぎには入る（推測：rush_variant は `startup_basis=through` で、親の行〔`move_derivations`〕を持たないため、単独入力不可にならない。今の rush_variant 528 行はすべて through で、親の行は 0） |
| 枝刈り | `M54-03` の節数の上限（`engineNodeCap`）は種別を見ない。① に固有の枝刈りは無い |
| 行を作る経路 | (1) seed の CSV に、手入力ツール（外部のリポジトリ）が作った行がそのまま入る。seedgen はラッシュ版を作らない（`internal/seedgen/model.go:18`「target_combo・rush_variant 行は無改変で通過投入」）。元技の category も検査しない（`validCategories` だけ）。(2) 実行時の API `POST /api/moves/:id/rush-variant` は `category ∈ {normal, unique} かつ !is_aerial` だけを受ける（`internal/service/move/service.go:89-117`）。値は元技を**加算せずに写す**（`internal/repository/move/rush.go:102-106`） |
| 要るフレーム | 今ある rush_variant は、元技から一律に加算した値である。発生は +11F（528 行）。全体は +11F（527 行）で、+10F が 1 行（aki `rush_chi_wen` 50 ↔ 元技 40）。ガード時の有利は +4F（504 行）、0（9 行）、+3（1 行）、どちらかが NULL（14 行）。ヒット時の有利は +4F（442 行）、0（6 行）、NULL（80 行）。`docs/seed-data/input-notes.md:314`＝「手入力ツールが全ラッシュ行へ一律 +4F を乗せており」（12 行は開発者の判断で元技の値へ戻した）。必殺技の発生 ・全体は special 1060 行のうち、発生が非 NULL 1021 行・全体が非 NULL 1013 行。そのうち「is_derived=0 ・standalone ・親なし ・発生と全体が非 NULL」は 584 行 |
| 開発者の見立て（followup の逐語） | 「一律で発生と全体が増えるだけ。通常技 ・特殊技と違い、有利フレームは変わらない」（`followup-backlog.md` L3299） |

**不明**：必殺技をラッシュから出したときの加算が、通常技 ・特殊技のラッシュ版と同じ 11F かは、データ ・文書から確かめられない（seed にも文書にも記録が無い。`ドライブラッシュ` を含むファイルは 159 本あるが、必殺技に一律の加算を書いたものは見つけていない）。確かめるには、ゲームで測るか、開発者が確かめる必要がある。

### A-2 ② パリィの空振り（独立スタックで提案を出して確かめた）

**今の HEAD でも提案に出る**（`M54-RESEARCH-01` E-2 の結果と同じ）。

| コンボ（ryu） | クエリ | totalFound | 返った行 | `drive_parry` を含む行 | 並びでの位置（既定 `sort=n`）｜（`sort=target`） |
|---|---|---|---|---|---|
| KA 40 | `mode=meaty&limit=3000` | 321 | 321 | 0 | — |
| KA 50 | 同上 | 1190 | 1190 | 5 | 515 ・611 ・768 ・982 ・1151 ｜ 199 ・404 ・904 ・967 ・1134 |
| KA 60 | 同上 | 4184 | 3000 | 4 | 509 ・821 ・887 ・1671 ｜ 96 ・1616 ・1950 ・2150 ・2417 |
| KA 100 | 同上 | 55347（truncated=true） | 3000 | 12 | 254 ・382 ・602 ・628 ・713 ・… ｜ 2095 ・2207 ・… |
| KA 50 | `mode=filler&remain=5` | 27 | 27 | 1（`drive_parry(f)` 単独） | — |
| KA 60 | `mode=gap` | 4094 | 3000 | 9 | — |
| KA 100 | `mode=gap` | 45156（truncated=true） | 3000 | 1 | — |

- 例（逐語）：KA 50 ＝`drive_parry(f) standing_light_punch(t) {'s': 49, 'n': 3}`。KA 60＝`drive_parry(f) axe_kick(t) {'s': 55, 'n': 7}`。KA 100＝`standing_light_punch(f) drive_parry(f) hadoken_heavy(t) {'s': 70, 'n': 32}`。KA 60 の gap＝`drive_parry(f) standing_heavy_kick(t) {'s': 57, 'n': 5, 'g': 1}`。
- 「含む行」は、返った行（上限 3000）の中で数えた。KA 60 ・100 は totalFound が 3000 を超え、3001 行目以降は数えていない。
- **出る条件**：繋ぎとして出る（全体 45F の 1 単位。`collectFillerSingles` のゲートを通る）。当てる技にはならない＝system は種別が ""（自動列挙に入らない）で、直接指定でも `collectTargets` が system を常に外す（`service.go:848-855`）。damage は 0 である。
- **表示**：行の表記は `SetplaySuggestionRow.tsx:64-66` が各ステップの `displayName(moveId, code)` を ` > ` でつなぐ。`drive_parry` の別名は、`official_ja_move`＝「ドライブパリィ」、`numeric` ・`srk`＝「MP+MK」。表示の部品に、パリィ専用の分岐は無い。`M54-02` の「重ねたときの有利」（`setplay-meaty-advantage`）は当てる技の値から出す。そのため、パリィの行でも当てる技に有利の値があれば出る。

### A-3 ① ・② を作るのに、データの追加が要るか

| | データ | 計算 ・画面 |
|---|---|---|
| ① | **行の追加が要る**（元が special の rush_variant が 0 行）。列の追加は要らない（rush_variant は既存の列で表せる。`original_move_id` で元技を指す）。値の出所は、A-1 の「不明」の 1 点（加算が 11F か） | 繋ぎだけでよいなら、計算は変えずに入る（A-1）。当てる技にもするなら、`moveTargetType` が "" を返すのを変え、種別のキー ・画面の種別の選択肢 ・制約の告知（`setplay.limitations.outOfScope`。マーカー `M19-LIMITATION-NOTICE (b)` が同時の更新を求める）が要る。DES-005 §5.6 項目 12 の「当てたい技の種別フィルタ」の列挙にも special のラッシュは無い |
| ② | 要らない（今のデータで出ている） | 出ている。`M54-overview` §2.3 #13 で「このままで閉じる」と決まっている |

## 3. B 消費 ・重ね ③ ・④

### B-1 計算に要る値と、今の在り処

調べた所＝`moves` の全列（スキーマ `migrations/000001_init_schema.up.sql:49-80`）・`raw_data`（JSON。キーは `notes_tool` 357 行 ・`notes` 4 行だけ）・`characters.custom_states`（キーは `states` と `safe_jump` だけ）・seed の CSV 25 列（＋任意の 26 列目 `feature_ja`）・`character_data/*.md`。

| # | 要る値 | 状態 | 事実 |
|---|---|---|---|
| ③(1) | 弱攻撃からラッシュへ**キャンセルできる最も早いフレーム**（または、キャンセルしたときの弱攻撃側の消費） | **無い** | キャンセルの窓を表す列は無い。`cancel_rush` ・`キャンセルラッシュ` は CSV ・マイグレに 0 件。`キャンセルラッシュ` はコンボの修飾（`modifiers.type`＝`cancel_drive_rush`。`internal/model/combo.go:92`・DES-004 §2.3）にだけある。これは技の行ではなく、フレームを持たない |
| ③(1') | 弱攻撃どうしの連打キャンセルの全体（参考） | 在る | `chain_cancel_total` 96 行 ・32 キャラ（normal 95 ・unique 1。連打版の 4 行を含む）。正本は `character_data/chain-cancel-measurements.md`（手順 M19-OPS-01 の実測）。**ラッシュへのキャンセルとは別の値** |
| ③(2) | **キャンセルラッシュのラッシュ分**（キャンセルから次の技を出せるまで） | **無い** | 今あるラッシュ版の値は「ニュートラル起点で、ラッシュを最速キャンセルして技を出したとき」（`docs/handover/SF6セットプレイ-ドメイン知識集成.md` §4 末尾）の通し値で、ラッシュ分は一律 +11F（A-1）。キャンセルラッシュの起点の値は無い |
| ③(3) | **キャンセルラッシュから出した技の有利**（ガード ・ヒット） | **無い** | 生ラッシュ版の有利は一律 +4F（A-1）。キャンセルラッシュの値は無い |
| ③(4) | 弱攻撃の発生 ・持続 ・硬直 ・全体 | 在る | 地上の `standing_light_*` ・`crouching_light_*` は 132 行 ・32 キャラ |
| ③(5) | 重ねる技の発生 ・持続 ・有利 | 在る（技による） | 当てる技の列挙の条件は今と同じ（§2 A-1） |
| ④(1) | **ラッシュの始動から、最速でジャンプ ・ステップを入力できるまで**（ラッシュ分） | **無い** | ラッシュそのものの行（`drive_rush`）が無い。system のラッシュ版も無い（rush_variant の元技は normal ・unique だけ） |
| ④(2) | ラッシュの後に出したジャンプ ・ステップの全体 | **在るが、ラッシュの後も同じかは不明** | 単独の全体は在る。`jump_neutral` ・`jump_forward` ・`jump_back` は全キャラ同じ値で、43F が 27 キャラ、aki ・lily 45、chun_li 47、zangief 44、dhalsim 73。`dash_forward` は 18〜25F、`dash_back` は 23〜25F（キャラ別の値は §4 の付記）。ラッシュの後も同じ値かを書いた記録は見つけていない |
| ④(3) | 起点のパリィ（生ラッシュの元） | 在る | `drive_parry` 全 32 キャラで 1/12/33/45（発生 ・持続 ・硬直 ・全体） |
| ①(再掲) | 必殺技のラッシュ分 | 不明 | A-1 |

**今あるラッシュの値の出所**：rush_variant の値は手入力ツール（外部）が一律に加算して作った（`docs/seed-data/input-notes.md:314`）。+11F の加算そのものの出所（実測の記録）は、本体のリポジトリでは見つけていない。⇒「在るが出所が不確か」に当たる。

## 4. C ジャンプ攻撃 ・構え

### C-1 ジャンプ攻撃

**今のデータ**（`category=normal かつ is_aerial=1` の 201 行。CSV と DB で同じ）:

| 列 | 201 行の状態 |
|---|---|
| `startup` ・`active` ・`recovery` ・`total` | 201 行とも非 NULL。`startup + active + recovery − total = 1` が 201 行とも成り立つ（DES-003 §3.3 の算出式 `startup + active − 1 + recovery`） |
| `total` − そのキャラの `jump_forward.total` | **+3F が 188 行**、+1F が 12 行（aki 6 ・dhalsim 6）、+20F が 1 行（zangief `jumping_heavy_kick_holding`） |
| `on_hit` ・`on_block` | **201 行とも NULL** |
| `fastest_unreachable` | 201 行とも true |
| `move_derivations` の親 | 201 行とも無い（回帰ガード `internal/infra/migration/migrate_m1403f_test.go:338` `TestRun_M1403f_JumpNormalsHaveNoParent`） |
| 着地の硬直 | **列が無い**。DES-003 ・DES-005 に `landing` ・「着地の硬直」の列は無い。DES-005 :2443 は「空中技の着地硬直等が本 DB に未整備」と書く |
| `notes_tool` | aki＝「通常飛びが45と他キャラクターより2多い。なので硬直が増えるジャンプ攻撃の全体も48になる」（データは 46。§7）／ chun_li＝「通常飛びが47…ジャンプ攻撃の全体も50になる」（データは 50）／ dhalsim＝「ダルシムはジャンプが73Fのキャラクター」（データは 74） |

- 同じ code の型（`jumping_`）は unique にも 7 行ある（c_viper `high_jumping_*`）。全体は 49F で、7 行とも on_hit ・on_block が NULL、`fastest_unreachable` が true。target_combo にも 2 行ある。
- **提案での今の扱い**（ryu KA 60 で確かめた）：繋ぎとしては出る（返った 3000 行中 30 行。例 `jumping_heavy_kick(f) axe_kick(t)`）。当てる技の自動列挙では `fastest_unreachable` で外れる（`service.go:871`）。直接指定すると出る（`target_move_id`＝jumping_heavy_kick で 265 行。例 `denjin_charge_hashogeki(f) jumping_heavy_kick(t)`）。直接指定に「ガード時 0F 以上だけ」を掛けると **0 行**（on_block が NULL の行は通さない＝`refine.go` の `blockSafe`）。`M54-02` の「重ねたときの有利」も、on_block ・on_hit が NULL なので出ない（`web/src/features/setplay/advantage.ts`）。
- **ジャンプ攻撃の値を読むほかの所**：確定反撃のサーチは、ジャンプ経由のレーンで `jumping_heavy_` の行を始動技に使う。判定に使うのはキャラの `jump_forward.total` で、ジャンプ攻撃の持続 ・有利ではない（`internal/service/punishfinder/scan.go:396-407`）。安全飛びの採用で技を選ぶ一覧は、normal ・aerial と unique の全部である（`web/src/features/setplay/safeJump.ts:60-64`。値は読まない）。技の編集の表（`web/src/features/moves/MoveEditGrid.tsx`）は値を表示する。公開版のデータは `tacpendium-setplay` が取り込む（`M54-RESEARCH-01` §8-4）。

**スキーマの変更が要るか（事実）**:

| followup の中身 | 入れる列 | 事実 |
|---|---|---|
| 「硬直の間は持続扱い」 | `active`（と `recovery`）は在る | 列を足さずに値を書き換える形も成り立つ。そのときは、今の `active`（公式の単発値）は失われる。技の編集の表と、公開版を取り込む `tacpendium-setplay` で見える値が変わる。元の値を残すなら、列か表を足す形になる |
| 「ダミーのプラスフレームをガードに」 | `on_block` は在る（今は 201 行とも NULL） | 列は足さずに入る。今は NULL なので、書いても既存の非 NULL の値は上書きしない。DES-003 §3.3 は on_block を「公式『硬直差／ガード』」と定義している |
| 当てる技にする | — | `fastest_unreachable`＝true（201 行）が自動列挙の除外の印である。データ（印）か、計算の規則（`service.go:864-873`）のどちらかを変える必要がある。ドメイン知識集成 §5 は C 型を「target 不可（着弾可変）」とする |
| マイグレ | — | `internal/migrationpin/applied.sha256` に 32 行（000001〜000016 の up ・down）がある。値を変えると新しいデータのマイグレ（000017 以降）が要る。`M54-overview` §4 の「`M43` レーンとはマイグレの連番と seed で重なる」に当たる |

### C-2 構え（キャラごと）

表の列＝code ｜ category ｜ 発生/持続/硬直/全体 ｜ ヒット ｜ ガード ｜ basis ｜ 派生元（`move_derivations`）｜ `notes_tool`（要旨）。「—」は空。

**春麗（`chun_li`）行雲流水**

| code | cat | su/act/rec/tot | hit | block | basis | 派生元 | notes_tool |
|---|---|---|---|---|---|---|---|
| `serenity_stream` | unique | 1/89/0/89 | — | — | standalone | — | — |
| `serenity_stream_cancel` | unique | 1/37/0/37 | — | — | unknown | serenity_stream | 上入力で最速解除時 |
| `orchid_palm` | unique | 19/5/36/59 | −22 | −23 | unknown | serenity_stream | 「行雲流水から最初に出して、その技で打ち切った場合」の通し値。構え継続した場合のフレームは複雑なので申し送り |
| `snake_strike` | unique | 20/12/32/63 | — | −28 | unknown | serenity_stream | 同上 |
| `lotus_fist` | unique | 37/10/19/65 | 2 | 1 | unknown | serenity_stream | 同上 |
| `forward_strike` | unique | 22/5/36/62 | −23 | −27 | unknown | serenity_stream | 同上 |
| `senpu_kick` | unique | 24/5/46/74 | −27 | −33 | unknown | serenity_stream | 同上 |
| `tenku_kick` | unique | 22/5/24/50 | — | −9 | unknown | serenity_stream | 同上 |

提案（chun_li KA 60 ・94）：`serenity_stream` は KA 94 の filler remain 5 で繋ぎに 1 行出る。派生の 6 技は自動では出ない（単独入力不可＝派生元あり ・unknown）。直接指定すると出る（KA 60 で `lotus_fist` 15 行・`orchid_palm` 80 行。例 `crouching_light_kick(f) lotus_fist(t)`）が、親の表記は付かない。※ `codes.py` の `lotus_fist` の部分一致は、別の技 `water_lotus_fist` を拾った（自動の列挙で出た 17 ・19 ・30 行は `water_lotus_fist`）。

**アレックス（`alex`）ブレイカー・スタンス**

| code | cat | su/act/rec/tot | hit | block | basis | 派生元 | notes_tool |
|---|---|---|---|---|---|---|---|
| `prowler_stance` | unique | —/—/—/— | — | — | unknown | — | 「タイミング自由で全体等の概念がない。発生もインゲームでは計測できない。派生技は全て構えてからの最速行動で計測」 |
| `prowler_stance_cancel` | unique | 1/42/0/42 | — | — | through | prowler_stance | — |
| `low_rush` ・`low_retreat` | unique | 1/38/0/38 ・1/49/0/49 | — | — | through | prowler_stance | ステップイン ／ アウトから最速で計測（`low_rush` は「タクティカルリープとエアスタンピートを最速で出す場合だけ total35」） |
| `light/medium/heavy_slashing_elbow` | unique | 30〜36/4/18/51〜57 | 3 | −1 | through | prowler_stance | — |
| `palm_jab` | unique | 22/3/33/57 | −17 | −23 | through | prowler_stance | 「技を出して即ブレイカー・スタンス解除のフレーム。解除をしないと構えが継続するので本来はより複雑だが扱わない。連続キャンセルが出来る技だが、複雑なので今はセットプレイで取り扱わない」 |
| `shoulder_launcher` ・`heavy_lariat` ・`heavy_lariat_holding` ・`tactical_hop` ・`air_stampede` ・`hyper_takedown` ・`dangerous_armbar` | unique | 値あり | 一部 | 一部 | through | prowler_stance | — |
| `sweep_combination_1hit` | unique | 29/3/54/85 | — | −41 | through | prowler_stance | 「即ブレイカー・スタンス解除のフレーム。解除をしないと構えが継続する…扱わない」 |
| `sweep_combination` | unique | 11/3/57/70 | — | −44 | standalone | — | 同上 ＋「空振りで出せないターゲットコンボに近い必殺技」 |
| `rush_prowler_stance_cancel` 等のラッシュ版 | rush_variant | 値あり | | | through | — | 「これは特殊な技なのでヒット、ガードのフレームは増えない…直していない」（`rush_palm_jab` ・`rush_tactical_hop` ・`rush_sweep_combination_1hit`） |

提案（alex KA 60 meaty）：返った 1442 行中、`prowler_stance` を含む行は 159 行（例 `illegal_knees(f) prowler_stance(p) shoulder_launcher(t)`。`(p)`＝表記用の親）、`heavy_lariat` は 17 行、`palm_jab` は 24 行。

**エレナ（`elena`）リンクスワール**

| code | cat | su/act/rec/tot | hit | block | basis | 派生元 | notes_tool |
|---|---|---|---|---|---|---|---|
| `lynx_song_light/medium/heavy/od` | special | 値あり | — | — | standalone | — | — |
| `lynx_whirl_light/medium/heavy` | special | **—/—/—/—** | — | — | unknown | lynx_song 弱中強 ・ほかの強度の lynx_whirl ・lynx_whirl_spinning_scythe 弱中強（8 本） | 「リンクシング、または、任意強度のリンクスワール（スピンサイズ派生版含む）からの派生。何度でも派生可能。複雑な派生を持つため、とりあえず move は用意するが、セットプレイの自動提案などには使えない状態。別途じっくり整理する必要がある」 |
| `lynx_whirl_od` | special | **—/—/—/—** | — | — | unknown | **無い** | 「ODリンクシング、または、ODリンクスワールからの派生。何度でも派生可能…」 |
| `spinning_scythe_light/medium/heavy/od` | special | 値あり（全体 90〜103） | — | −10〜−14 | standalone | — | 「ヒット時のみスピンサイズに派生可能でフレームやダメージが変わるが今回は取り扱わない」 |
| `lynx_whirl_spinning_scythe_light/medium/heavy` | special | **—/—/—/—** | — | −12 ・−20 ・−22 | unknown | spinning_scythe 4 本 | 「弱中強スピンサイズからの派生…別途じっくり整理する必要がある」 |
| `lynx_whirl_od_spinning_scythe_light/medium/heavy` | special | **—/—/—/—** | — | −10 ・−18 ・−20 | unknown | spinning_scythe_od | 同上 ＋「確定反撃を調べる需要があるため分けた」 |
| `leopard_snap` ・`harvest_circle` ・`mallet_smash` | special | 値あり | 一部 | 値あり | standalone | lynx_song 4 本 | 「リンクシングからの派生…使えない状態」 |
| `buffed_*`（3 技） | special | 値あり | 一部 | 値あり | standalone | lynx_whirl 弱中強 ・lynx_whirl_spinning_scythe 弱中強 | 同上 |
| `*_od`（3 技） | special | 値あり | 一部 | 値あり | standalone | lynx_whirl_od | 同上 |

提案（elena KA 60）：`lynx_song` は繋ぎに出る（meaty 174 行 ・filler remain 5 で 5 行）。`lynx_whirl_light` は直接指定しても 0 行。`leopard_snap` ・`buffed_leopard_snap` は、直接指定すると 95 行 ・186 行出る。親の表記は付かない（例 `rush_round_arch(f) leopard_snap(t)`）。

**ヤスミン（`yasmine`）ムカ・ン・ランギット**

| code | cat | su/act/rec/tot | hit | block | basis | 派生元 | notes_tool |
|---|---|---|---|---|---|---|---|
| `mukha_ng_langit_light/medium/heavy/od` | special | 1/59/0/59（4 行とも） | — | — | standalone | — | od の行だけに「弱中強ODの概念がある技だが、フレームは変化しないので1行のみ。派生版は組み合わせによりフレームが変わる事がある」（行は 4 行在る。§7） |
| `ulan_light/medium/heavy` | special | 40/4/16/59 | 5 | −3 | through | mukha 4 本 | 「こちらは派生元との組み合わせに関わらずフレームは一定。将来的にはKulogと同じ不定系にする必要があるかも」 |
| `ulan_od` | special | 40/4/16/59 | 7 | 0 | through | **無い** | 同上（「弱中強ODムカ・ン・ランギットから派生」） |
| `kulog_light/medium/heavy` | special | **—/—/—/—** | — | — | unknown | mukha 4 本 | 「ウランと異なり、派生元によりフレーム可変。複雑なのでいったんはコンボ一覧に出てセットプレイ自動走査にはでないようにする。（ベガのシャドウライズやエレナのリンクスワールと同系統）」 |
| `kulog_od` | special | **—/—/—/—** | — | — | unknown | **無い** | 同上 |

提案（yasmine）：KA 60 では、既定の種別で mukha ・ulan ・kulog のどれも出なかった（返った行 2992 ・88 行で 0）。KA 100 で種別に special を足すと、mukha を含む行が 42、ulan を含む行が 24 ある（例 `crouching_light_punch(f) ulan_od(f) standing_heavy_punch(t)`。**`ulan_od` が mukha 無しで繋ぎに出る**。§7）。`ulan_light` を直接指定すると 587 行出て、表記用の親が付く（例 `… mukha_ng_langit_heavy(p) ulan_light(t)`）。`kulog_light` を直接指定すると 0 行（`truncated=true`）。

**後回しにした記録の出所**：`M54-RESEARCH-01` E-4 の 4 つと同じである。すなわち、CSV の `notes_tool` 列・`docs/seed-data/setplay-move-notes.md`（エレナ ・春麗の節。アレックス ・ヤスミンの節は無い）・`docs/seed-data/moves-input-background.md` 253-259 行目・`character_data/command-correction-history.md`。今回は notes_tool の全文を上の表に写した。progress-log ・完了報告 ・followup で、4 キャラの構えを「後回し」と書いた行は、followup L3301 の開発者の補足（2026-10-22。「どこでも拾っていないことは事実」）のほかに見つけていない。

### C-3 ほかに構え ・派生を持ち、同じく不完全な技（seed を数えた）

**seed の CSV の `grep -c`**（行の数）:

| 語 | ヒットしたキャラ（行数） |
|---|---|
| 構え | alex 4 ・chun_li 6 |
| 複雑 | alex 3 ・chun_li 6 ・elena 19 ・yasmine 4 |
| 可変 ／ 不定 ／ 自動走査 | yasmine 4 ／ 4 ／ 4 |
| 扱わない | alex 3 ・blanka 1 ・elena 4 |
| 申し送り | chun_li 6 |
| 自動提案 | elena 19 |
| タイミング自由 | alex 1 |
| スタンス | alex 6 |

ほかの 28 キャラは、上の語がどれも 0 件である。

**DB での数え**：

- 派生元（`move_derivations` の子）を持つ行は 297 行。basis の内訳は through 170 ・standalone 99 ・unknown 28 で、全体が NULL の行は unknown の 16 行だけ。
- 派生元を持つ unknown の 28 行は、alex 2（`hyper_bomb` ・`sa2_omega_wing_buster`、親 `power_drop_od`、全体 NULL）・chun_li 7・dee_jay 2（`sa2_climactic_strike` ・`sa2_encore_beat`、全体 NULL）・elena 9（全体 NULL）・ken 3（`gorai_axe_kick` ・`kazekama_shin_kick` ・`senka_snap_kick`、親 jinrai_kick 3 本、値あり）・m_bison 2（`head_press_od` ・`devil_reverse_od`、親 shadow_rise 4 本、値あり）・yasmine 3（kulog 弱中強、全体 NULL）。
- 子を持つのに全体が NULL の親は 18 行ある。akuma `demon_raid_*` 4・alex `power_drop_od` ・`prowler_stance`・cammy `hooligan_combination_*` 5・elena `lynx_whirl_*` 4 ・`lynx_whirl_spinning_scythe_*` 3。akuma ・cammy の子は through で値を持ち（例 `demon_guillotine` 34/7/9/49 ・`razors_edge_slicer` 50/9/13/71）、親の notes_tool は「単独でダメージがなく、特殊な技なので技名以外の入力なし」。
- category が system 以外で全体が NULL の行は 62 行 ・22 キャラ。構え ・派生以外の例は、blanka `rolling_cannon*` 9（「派生経路と方向の組み合わせが膨大で、経路ごとのフレームを一意に定義できない」）・dee_jay `speedy_maracas`（「ボタンホールド時間で全体が自由に変わる」）・marisa `scutum_counterattack(_od)`・rashid `run`・m_bison `psycho_mine_auto_detonation`・blanka `blanka_chan_bomb_activated(_od)`・arjun `divine_pillar_projectile_*` 8（発生 ・持続はあり、硬直が空）・空中のターゲットコンボ。
- kulog の notes_tool が「同系統」と名指す m_bison のシャドウライズ（`shadow_rise_*`）は、4 行とも値がある（1/53〜63/0/53〜63）。子の `head_press_od` ・`devil_reverse_od` は unknown で値あり、`head_press` ・`devil_reverse` は through で値ありである。

**構えで手を付ける範囲の数**：指示書が挙げた 4 キャラ（春麗 ・アレックス ・エレナ ・ヤスミン）。C-3 で「派生元を持つ unknown」または「子を持つのに全体が NULL」に当たるキャラは、ほかに 5 キャラ（akuma ・cammy ・dee_jay ・ken ・m_bison）。合わせて 9 キャラ。

### 付記 キャラ別の前ステップ ・後ろステップの全体（④(2)）

19 ・23 以外の値を持つキャラ（`dash_forward` ／ `dash_back`）：alex 22/23 ・arjun 22/25 ・c_viper 21/23 ・cammy 18/23 ・chun_li 19/25 ・dhalsim 25/23 ・elena 20/23 ・guile 21/23 ・ingrid 20/23 ・jp 22/23 ・juri 22/23 ・kimberly 18/23 ・lily 21/24 ・mai 18/23 ・manon 21/25 ・marisa 22/25 ・rashid 18/25 ・sagat 23/23 ・zangief 22/25。ほかの 13 キャラは 19/23。

## 5. D 開発者が測る値の一覧の材料（表）

### D-1 一覧（要約。全行は付録 A＝1 行 1 値・528 行）

| 群 | 何の値か | 行の数 | 数え方 |
|---|---|---|---|
| ① | 必殺技をラッシュから出したときの加算（11F か） | 1 | 全キャラ共通の 1 値として数えた（キャラ ・技ごとに測るかは §8） |
| ③-1 | 弱攻撃からラッシュへキャンセルできる最も早いフレーム | 96 | 「弱攻撃」＝`chain_cancel_total` を持つ行（`chain-cancel-measurements.md` の 96 件と同じ集合。連打版 4 ・unique 1 を含む） |
| ③-2 | キャンセルラッシュのラッシュ分 | 32 | キャラごと 1 値 |
| ③-3 | キャンセルラッシュから出した技の有利の加算 | 64 | キャラ × ガード ・ヒット |
| ④ | ラッシュの始動から最速で前 ・垂直 ・後ろジャンプ ／ 前 ・後ろステップを出して終わるまでの全体 | 160 | キャラ × system の 5 動作（`jump_forward` ・`jump_neutral` ・`jump_back` ・`dash_forward` ・`dash_back`） |
| C-1 | 出所が不確かなジャンプ攻撃の全体 | 12 | 前ジャンプとの差が +3F でない行（aki 6 ・dhalsim 6。zangief のホールド 1 行は除いた） |
| C-2 | 構えの空の値 ・構え継続の値 | 163 | アレックス `prowler_stance` 4／エレナ `lynx_whirl_*` 4 行 × 6 値 ＋ `lynx_whirl_(od_)spinning_scythe_*` 6 行 × 5 値＝54／ヤスミン `kulog_*` 4 技 × 派生元 4 × 6 値＝96（`kulog_od` は派生元の行が無いので mukha 4 本で数えた）／春麗の構え継続の全体 6／アレックスの構え継続の全体 3 |
| **計** | | **528** | |

- 技の id は、今の HEAD の seed の id である（`migrations/000004` が固定の id で入れる）。表記は CSV の `name_ja`。
- 行の粒度（例：③-1 を弱攻撃ごとに測るか、キャラごとに 1 つか ／ ④ をラッシュ分と全体に分けるか ／ kulog を派生元ごとに測るか）は、データと notes_tool から機械的に作った。どの粒度で測るかは §8 で決めること。

### D-2 値の受け渡しの入口が D-1 の値を受けられるか（事実）

| 入口 | 形 | D-1 の値をそのまま受けられるか |
|---|---|---|
| **seed の CSV**（`character_data/<キャラ>.csv`。25 列 ＋ 任意の 26 列目 `feature_ja`。`internal/seedgen/csv.go:14-82` がヘッダを厳密に照合する） | 1 行 1 技 | **既存の技の、既存の列の値は受けられる**（C-1 の全体、C-2 の発生 ・持続 ・硬直 ・全体 ・ヒット ・ガード＝`lynx_whirl_*` ・`prowler_stance`）。①（新しい rush_variant の行）は行を足せば入る。**受けられないもの**は次の 4 つ。(a) ③-1 キャンセルのフレーム、③-2 ラッシュ分、④ ラッシュの後の全体（列が無い）。(b) kulog の「派生元ごとの値」（1 技 1 行で、派生元ごとに値を持つ形が無い）。(c) 構え継続の全体（列が無い）。(d) ヘッダは 25 ／ 26 列の厳密一致で、列を足すと `checkHeader` が止める。ここまでの CSV は、マイグレを生成する元である（固定済みのマイグレの外へ新しいマイグレを出す） |
| **既存の外部の技の入力ツール**（別のリポジトリ。本セッションからは見えない） | 出力は seed の CSV（`docs/handover/session-prompts/20261110-move-feature-tool-requests.md` の「確かめること」1 は開発者が埋める欄で、本リポジトリからは確定できない） | **確認不能**（ツールの中身を読めない）。分かっている事実は 2 つ。rush_variant の値を一律に加算して出している（`input-notes.md:314`）。`feature_ja` の列を足す依頼が通った（同 session-prompt §D〜§F） |
| **`feature_ja` の差分 CSV**（`M55-02`。`internal/seedgen/feature_merge.go`） | ヘッダは `move_code,feature_ja` の 2 列で固定。値は文字列。差分の `move_code` が元の CSV に無ければ止める（:85-108）。1〜25 列目は 1 バイトも変えない | **受けられない**（文字列の 1 列だけで、数値の列 ・新しい技の行を受けない。1〜25 列目を書き換えない作り） |
| （参考）**`chain_cancel_total` の実測表**（`character_data/chain-cancel-measurements.md`＝値の正本 → CSV の列） | キャラ ・技 ・単発値 ・測った値 ・確定根拠 ・確定日の表。手順は `docs/seed-data/M19-OPS-01-chain-measurement-manual.md` | 測った値を md の表に置き、CSV の列へ写す前例である。③-1 と同じ「弱攻撃 × 1 値」の形をしている。列は CSV に別に要る |
| （参考）**`characters.custom_states`**（JSON。今のキーは `states` ・`safe_jump`） | キャラごとの値（安全飛びは `{"true":43,"f5":42,"f6":41}`） | キャラごとに 1 値の群（③-2 ・③-3 ・④）の形には合う。ただし今は `safe_jump` 以外の数値のキーを持たず、入口は `migrations/000010_data_seed_safe_jump` のようなマイグレである |

## 6. E テスト ・他の作業との重なり

### E-1 当たりうる常設の golden ・テスト

| テスト | 見るもの | A ・B ・C の変更が当たりうる点 |
|---|---|---|
| `internal/service/setplay/golden_test.go`（GC-1〜GC-5） | 実 seed（`character_data/*.csv`）で 5 つのレシピの N ・着弾 | ryu ・ken ・juri ・terry ・guile の行を変えたとき（① の行を足す ・ジャンプ攻撃の値を変える ・ラッシュの行を足す） |
| `internal/service/setplay/suggest_for_combo_golden_test.go` ＋ `testdata/suggest_for_combo_golden.json` | fixture（`drive_rush_standing_medium_punch` ・`drive_parry` 等を持つ手書きの候補）での `SuggestForCombo` の出力全体 | 計算（種別 ・ゲート ・並び）を変えたとき。fixture の `drive_parry` は category が normal（:107。seed は system） |
| `internal/api/setplay/handler_golden_test.go` ＋ `testdata/get_suggestions_golden.json` | ハンドラの状態 ・本文 ・渡した引数 ・ログ | 種別のキー（`target_types`）・クエリを足したとき |
| `internal/service/setplay/refine_test.go:314-330` ほか `service_test.go` ・`refine_m4705_test.go` | system の除外 ・ブロックの安全 ・型 B の重複 | 当てる技の規則 ・on_block を入れたとき |
| `internal/infra/migration/rules_m1905_test.go`（`TestM1905_FillerCandidateCount` ・`TestM1905_TargetGateSwitch` ・`Gate2_SoloUnavailable` ほか） | 実 seed の候補の数 ・ゲート | 行を足す ・basis ・親を変えたとき |
| `internal/infra/migration/canary_setplay_projection_test.go`（既定でスキップ。`CANARY_SETPLAY_OUT`） | 候補集合の全数射影（sha256） | 変更の前後の突き合わせの道具 |
| `internal/infra/migration/migrate_m1403f_test.go:338` `TestRun_M1403f_JumpNormalsHaveNoParent` | 通常のジャンプ攻撃に親が無い | ジャンプ攻撃に親を付けたとき |
| `internal/migrationpin/applied.sha256` ・`internal/infra/migration/forward_compat_v010_test.go` | 適用済みのマイグレの固定 ・利用者の行（rush_variant を含む）を前進で守る | データのマイグレを足すとき |
| `internal/seedgen/generate_m2002_golden_test.go` ほか seedgen の golden | CSV → マイグレの生成 | CSV の行 ・列を変えたとき |
| `web/src/features/setplay/components/SetplaySuggestionSection.golden.test.tsx` ＋ `testdata/setplay-suggestion-section.golden.json` | 画面の出力全体（fixture に `jumping_heavy_kick` ・`jumping_medium_punch` がある） | 種別の選択肢 ・表示を変えたとき |
| `web/src/features/setplay/components/SetplayLimitationNotice.test.tsx` ・ロケール 5 言語の `setplay.limitations.*` | 制約の告知 | 列挙規則を変えたとき（`M19-LIMITATION-NOTICE` のマーカー） |
| E2E `web/e2e/m19-01` ・`m19-02` ・`m19-03` ・`m19-07` ・`m47-03` ・`m47-04`（`jumping_heavy_kick` を引く＝:138）・`m47-05` ・`m54-01` ・`m54-02` | 提案の画面 | 画面 ・計算を変えたとき |

### E-2 走行中の作業との重なり

| 作業 | 触るファイル（指示書の見込み） | 本件の面との重なり |
|---|---|---|
| `M63-01`（一覧の表の幅） | `ComboTable` ・`ComboTableRow` ・`constants/combo-list.ts`・E2E `m56-05-inline-edit-compact.spec.ts` | 提案の面（`web/src/features/setplay/` ・`internal/service/setplay/` ・`character_data/` ・`migrations/`）とは重ならない |
| `M64-01`（ゴミ箱のページ送り ・セットプレイの保存の文面） | `TrashPage` ・`useTrashCombos` ・`TrashList`・`web/src/features/setup/errors.ts` ・`hooks/useSetupSaveRejection.ts`・`setup-editor-page.golden.json`・**ロケール（足すなら 5 言語）** | 提案の面とは重ならない（`features/setup` は保存の側）。**ロケールの 5 ファイル**は、提案の変更が `setplay.*` を足すなら同じファイルになる |
| 改善レーン 束 13 | `recipe_cache` の孤児のキーの確かめ・公開スナップショットの検査（`check-doc-refs.sh` ・`check-third-party-attribution.sh`）・`web/e2e/support/combo-api.ts`（m37-03 の `createCombo`） | 提案の面とは重ならない。`combo-api.ts` は E2E の下ごしらえで、提案の spec がこれを使うなら同じファイルになる |
| 共通 | `docs/progress/progress-log.md` | 索引行の追記は 4 本とも同じファイル（末尾への追記） |

## 7. 想定外の発見 ・矛盾の事実

1. **aki のジャンプ攻撃の全体が notes_tool と合わない**：aki `jumping_light_punch` の notes_tool は「ジャンプ攻撃の全体も48になる。ジャンプ攻撃系は全部同じ」と書く。しかし、aki のジャンプ攻撃 6 行の全体は 46 で、前ジャンプ 45 との差は +1F である。同じ形の notes を持つ chun_li は 50（47 ＋ 3）で、notes と合う。dhalsim も 74（73 ＋ 1）で、他キャラの +3 と違う（notes は「ジャンプが73F」だけ）。
2. **派生元の行を持たない派生技が提案に単独で出る**：yasmine `ulan_od`（through）は notes_tool が「弱中強ODムカ・ン・ランギットから派生」と書くのに、`move_derivations` に親の行が無い。そのため、単独入力不可にならず、**mukha 無しの繋ぎとして提案に出る**（KA 100 ・special を足して `crouching_light_punch(f) ulan_od(f) standing_heavy_punch(t)`）。弱中強の `ulan_*` は親 4 本を持つ。同じく親の行が無いのは `kulog_od` ・elena `lynx_whirl_od`（どちらも全体が NULL で、提案には出ない）。cammy の `cannon_strike_light_od_hooligan_combination_od` ・`cannon_strike_medium_od_hooligan_combination_od` も through で親の行が無い（C-3 の `stance.py` の出力）。参考：rush_variant 以外で「through かつ親の行が無い」行は 47 行・15 キャラある（cammy 9 ・akuma 4 ・blanka 4 ・chun_li 6 ・ed 4 ・manon 4 ・rashid 4 ・ken 6 ・mai 2 ・dee_jay 1 ・guile 1 ・lily 1 ・yasmine 1）。ジャンプ起点の通し値の技（ドメイン知識集成 §5 の A 型）など、親を持たないのが正しい行も含む。本調査では 1 行ずつの判別はしていない。
3. **`mukha_ng_langit_od` の notes_tool と行の数**：「フレームは変化しないので1行のみ」と書くが、行は弱 ・中 ・強 ・OD の 4 行ある（4 行とも同じ値）。
4. **アレックス `sweep_combination` の basis**：`M54-RESEARCH-01` E-4 は「`sweep_combination` だけ standalone」と書いた。今の HEAD では、`sweep_combination`（standalone ・親なし）と `sweep_combination_1hit`（through ・親 prowler_stance）の 2 行がある。
5. **DES-003 に「事前計算の表」は無い**：指示書の主参照「`03-data-model.md` の `moves` と事前計算の表」について、`03-data-model.md` で「事前計算」を grep すると 0 件だった。設計書全体では `supp-001-detailed-design.md:2396`（`recipe_cache`）の 1 件だけである。提案の計算は事前計算を持たない（`M54-RESEARCH-01` §8-1・`M54-overview` §2 #3 の訂正）。
6. **aki `rush_chi_wen` だけ全体の加算が +10F**（他の 527 行は +11F）。notes は無い。
7. **truncated=true で 0 件**：yasmine KA 100 で `kulog_light` を直接指定すると、`totalFound=0` ・`truncated=true` が返る（繋ぎの単位の上限 ＝`maxChainUnits` ・`maxChainLen` に KA 100 で届く。`service.go:648-669` のコメント「KA 100 で 28 キャラ」）。当てる技の候補が 0 でも、打ち切りの印が立つ。
8. **② パリィの行は並びの後ろに来る**：KA 50 の 1190 行中、最初のパリィの行は既定の並びで 515 行目（`sort=target` で 199 行目）。画面の既定の件数 200 では 1 ページ目に出ない（`M54-RESEARCH-01` E-2 の推測と合う）。
9. **clone が shallow**（最古 2026-11-12）。前回の基準 `94ad3ab` からの差は commit では追えず、今の HEAD で数え直した。

## 8. 要決定事項（開発者 ・設計卓が決めること。推奨は書かない）

1. **① ・② を再計測なしで先に作れるか**（A-3）：② は今の提案に出ており、`D-1320` #13 で閉じている。① は行の追加が要る（元が special の rush_variant が 0 行）。加算が 11F かは本リポジトリでは確かめられない（A-1 の不明）。決めることは 3 つ。(a) 加算の値の確かめ方（ゲームで測る ／ 開発者が確かめる ／ 生ラッシュ版の +11F を前提にする）。(b) 繋ぎだけにするか、当てる技にもするか（当てる技にするなら、種別のキー ・画面の選択肢 ・制約の告知が要る）。(c) 行を作る経路（外部の入力ツール ／ seedgen ／ 手で CSV）と、対象の必殺技の範囲（標準の 584 行 ・弾を含むか ・OD を含むか）。
2. **ジャンプ攻撃にスキーマの変更が要るか**（C-1）：列は `active` ・`on_block` が既に在る。決めることは 4 つ。(a) 公式の単発値を書き換えるか、残すか（残すなら列か表を足す）。(b) `fastest_unreachable` の印を変えるか、計算の規則を変えるか。(c) ダミーの有利の値（測る値ではなく、決める値）。(d) 新しいデータのマイグレ（000017 以降）と、`M43` レーンとの時期の重なり。
3. **構えで手を付ける範囲**（C-2 ・C-3）：指示書の 4 キャラ（春麗 ・アレックス ・エレナ ・ヤスミン）／ ほかに当たる 5 キャラ（akuma ・cammy ・dee_jay ・ken ・m_bison）／ 構え ・派生以外の全体 NULL（blanka `rolling_cannon` 9 ・dee_jay `speedy_maracas` 等）を含めるか。あわせて、派生元の行が無い 3 行（`ulan_od` ・`kulog_od` ・`lynx_whirl_od`）と cammy の 2 行（§7-2）をどう扱うか。
4. **測る値の数と受け渡しの形**（D-1 ・D-2）：D-1 は 528 行（① 1 ・③ 192 ・④ 160 ・C-1 12 ・C-2 163）。決めることは 2 つ。(a) 粒度（③-1 を弱攻撃ごと〔96〕かキャラごと〔32〕か。③-3 を測るか。④ をラッシュ分と全体に分けるか。④ のラッシュは生かキャンセルか。kulog を派生元ごと〔96〕に測るか）。(b) 受け渡しの形。seed の CSV の既存の列で受けられるのは C-1 ・C-2 の空の値だけである。③ ・④ ・構え継続 ・kulog の派生元ごとの値は、受ける列 ・表が無い。前例は `chain-cancel-measurements.md`（md の表 → CSV の列）と `characters.custom_states`（キャラごとの値）。外部の入力ツールの形は確認不能。
5. **② の行の見つけやすさ**（§7-8）：② は閉じたが、既定の並びで 200 行目より後にしか来ない KA がある。これを課題とするか。
6. **aki ・dhalsim のジャンプ攻撃の全体**（§7-1）：notes ・他キャラと合わない 12 行を、D-1 の C-1 として測り直すか。

---

## 付録 A D-1 の全行（1 行 1 値）

`d1.py` の出力をそのまま置いた。「技の id」は今の HEAD の seed の id、「表記」は CSV の `name_ja`。「（技の行なし）」はキャラごとの値で、対応する技の行が無いものである。

| # | 群 | キャラ | 技（表記 ・code） | 技の id | 測る項目 | 今の状態 | 根拠 |
|---|---|---|---|---|---|---|---|
| 1 | ① | （全キャラ共通） | （技の行なし） |  | 必殺技をラッシュから出したときの発生 ・全体の加算（通常技 ・特殊技のラッシュ版の +11F と同じか） | 無い（special 起点の rush_variant 0 行） | A-1 |
| 2 | ③-1 | aki | 立ち弱P（`standing_light_punch`） | 1941 | ラッシュへキャンセルできる最も早いフレーム（技の始動から数える） | 無い | B-1 ③(1) |
| 3 | ③-1 | aki | しゃがみ弱P（`crouching_light_punch`） | 1947 | ラッシュへキャンセルできる最も早いフレーム（技の始動から数える） | 無い | B-1 ③(1) |
| 4 | ③-1 | aki | しゃがみ弱K（`crouching_light_kick`） | 1948 | ラッシュへキャンセルできる最も早いフレーム（技の始動から数える） | 無い | B-1 ③(1) |
| 5 | ③-1 | akuma | 立ち弱P（`standing_light_punch`） | 2013 | ラッシュへキャンセルできる最も早いフレーム（技の始動から数える） | 無い | B-1 ③(1) |
| 6 | ③-1 | akuma | しゃがみ弱P（`crouching_light_punch`） | 2019 | ラッシュへキャンセルできる最も早いフレーム（技の始動から数える） | 無い | B-1 ③(1) |
| 7 | ③-1 | akuma | しゃがみ弱K（`crouching_light_kick`） | 2020 | ラッシュへキャンセルできる最も早いフレーム（技の始動から数える） | 無い | B-1 ③(1) |
| 8 | ③-1 | alex | 立ち弱P（`standing_light_punch`） | 2120 | ラッシュへキャンセルできる最も早いフレーム（技の始動から数える） | 無い | B-1 ③(1) |
| 9 | ③-1 | alex | しゃがみ弱P（`crouching_light_punch`） | 2128 | ラッシュへキャンセルできる最も早いフレーム（技の始動から数える） | 無い | B-1 ③(1) |
| 10 | ③-1 | alex | しゃがみ弱K（`crouching_light_kick`） | 2129 | ラッシュへキャンセルできる最も早いフレーム（技の始動から数える） | 無い | B-1 ③(1) |
| 11 | ③-1 | arjun | 立ち弱P（`standing_light_punch`） | 3237 | ラッシュへキャンセルできる最も早いフレーム（技の始動から数える） | 無い | B-1 ③(1) |
| 12 | ③-1 | arjun | しゃがみ弱P（`crouching_light_punch`） | 3243 | ラッシュへキャンセルできる最も早いフレーム（技の始動から数える） | 無い | B-1 ③(1) |
| 13 | ③-1 | arjun | しゃがみ弱K（`crouching_light_kick`） | 3244 | ラッシュへキャンセルできる最も早いフレーム（技の始動から数える） | 無い | B-1 ③(1) |
| 14 | ③-1 | blanka | 立ち弱K（`standing_light_kick`） | 2219 | ラッシュへキャンセルできる最も早いフレーム（技の始動から数える） | 無い | B-1 ③(1) |
| 15 | ③-1 | blanka | しゃがみ弱P（`crouching_light_punch`） | 2224 | ラッシュへキャンセルできる最も早いフレーム（技の始動から数える） | 無い | B-1 ③(1) |
| 16 | ③-1 | blanka | しゃがみ弱K（`crouching_light_kick`） | 2225 | ラッシュへキャンセルできる最も早いフレーム（技の始動から数える） | 無い | B-1 ③(1) |
| 17 | ③-1 | c_viper | 立ち弱P（`standing_light_punch`） | 3019 | ラッシュへキャンセルできる最も早いフレーム（技の始動から数える） | 無い | B-1 ③(1) |
| 18 | ③-1 | c_viper | しゃがみ弱P（`crouching_light_punch`） | 3025 | ラッシュへキャンセルできる最も早いフレーム（技の始動から数える） | 無い | B-1 ③(1) |
| 19 | ③-1 | c_viper | しゃがみ弱K（`crouching_light_kick`） | 3026 | ラッシュへキャンセルできる最も早いフレーム（技の始動から数える） | 無い | B-1 ③(1) |
| 20 | ③-1 | cammy | 立ち弱P（`standing_light_punch`） | 2336 | ラッシュへキャンセルできる最も早いフレーム（技の始動から数える） | 無い | B-1 ③(1) |
| 21 | ③-1 | cammy | しゃがみ弱P（`crouching_light_punch`） | 2342 | ラッシュへキャンセルできる最も早いフレーム（技の始動から数える） | 無い | B-1 ③(1) |
| 22 | ③-1 | cammy | しゃがみ弱K（`crouching_light_kick`） | 2343 | ラッシュへキャンセルできる最も早いフレーム（技の始動から数える） | 無い | B-1 ③(1) |
| 23 | ③-1 | chun_li | 立ち弱P（`standing_light_punch`） | 2435 | ラッシュへキャンセルできる最も早いフレーム（技の始動から数える） | 無い | B-1 ③(1) |
| 24 | ③-1 | chun_li | しゃがみ弱P（`crouching_light_punch`） | 2441 | ラッシュへキャンセルできる最も早いフレーム（技の始動から数える） | 無い | B-1 ③(1) |
| 25 | ③-1 | chun_li | しゃがみ弱K（`crouching_light_kick`） | 2442 | ラッシュへキャンセルできる最も早いフレーム（技の始動から数える） | 無い | B-1 ③(1) |
| 26 | ③-1 | dee_jay | 立ち弱P（`standing_light_punch`） | 2522 | ラッシュへキャンセルできる最も早いフレーム（技の始動から数える） | 無い | B-1 ③(1) |
| 27 | ③-1 | dee_jay | しゃがみ弱P（`crouching_light_punch`） | 2528 | ラッシュへキャンセルできる最も早いフレーム（技の始動から数える） | 無い | B-1 ③(1) |
| 28 | ③-1 | dee_jay | しゃがみ弱K（`crouching_light_kick`） | 2529 | ラッシュへキャンセルできる最も早いフレーム（技の始動から数える） | 無い | B-1 ③(1) |
| 29 | ③-1 | dhalsim | 立ち弱P（`standing_light_punch`） | 3108 | ラッシュへキャンセルできる最も早いフレーム（技の始動から数える） | 無い | B-1 ③(1) |
| 30 | ③-1 | dhalsim | しゃがみ弱P（`crouching_light_punch`） | 3114 | ラッシュへキャンセルできる最も早いフレーム（技の始動から数える） | 無い | B-1 ③(1) |
| 31 | ③-1 | dhalsim | アジャイルキック（`agile_kick`） | 3134 | ラッシュへキャンセルできる最も早いフレーム（技の始動から数える） | 無い | B-1 ③(1) |
| 32 | ③-1 | dhalsim | （`crouching_light_punch_rapid`） | 3205 | ラッシュへキャンセルできる最も早いフレーム（技の始動から数える） | 無い | B-1 ③(1) |
| 33 | ③-1 | e_honda | しゃがみ弱P（`crouching_light_punch`） | 2612 | ラッシュへキャンセルできる最も早いフレーム（技の始動から数える） | 無い | B-1 ③(1) |
| 34 | ③-1 | e_honda | しゃがみ弱K（`crouching_light_kick`） | 2613 | ラッシュへキャンセルできる最も早いフレーム（技の始動から数える） | 無い | B-1 ③(1) |
| 35 | ③-1 | ed | 立ち弱P（`standing_light_punch`） | 2684 | ラッシュへキャンセルできる最も早いフレーム（技の始動から数える） | 無い | B-1 ③(1) |
| 36 | ③-1 | ed | しゃがみ弱P（`crouching_light_punch`） | 2690 | ラッシュへキャンセルできる最も早いフレーム（技の始動から数える） | 無い | B-1 ③(1) |
| 37 | ③-1 | elena | しゃがみ弱P（`crouching_light_punch`） | 2765 | ラッシュへキャンセルできる最も早いフレーム（技の始動から数える） | 無い | B-1 ③(1) |
| 38 | ③-1 | elena | しゃがみ弱K（`crouching_light_kick`） | 2766 | ラッシュへキャンセルできる最も早いフレーム（技の始動から数える） | 無い | B-1 ③(1) |
| 39 | ③-1 | guile | 立ち弱P（`standing_light_punch`） | 358 | ラッシュへキャンセルできる最も早いフレーム（技の始動から数える） | 無い | B-1 ③(1) |
| 40 | ③-1 | guile | しゃがみ弱P（`crouching_light_punch`） | 364 | ラッシュへキャンセルできる最も早いフレーム（技の始動から数える） | 無い | B-1 ③(1) |
| 41 | ③-1 | guile | しゃがみ弱K（`crouching_light_kick`） | 365 | ラッシュへキャンセルできる最も早いフレーム（技の始動から数える） | 無い | B-1 ③(1) |
| 42 | ③-1 | ingrid | 立ち弱P（`standing_light_punch`） | 527 | ラッシュへキャンセルできる最も早いフレーム（技の始動から数える） | 無い | B-1 ③(1) |
| 43 | ③-1 | ingrid | しゃがみ弱P（`crouching_light_punch`） | 533 | ラッシュへキャンセルできる最も早いフレーム（技の始動から数える） | 無い | B-1 ③(1) |
| 44 | ③-1 | ingrid | しゃがみ弱K（`crouching_light_kick`） | 534 | ラッシュへキャンセルできる最も早いフレーム（技の始動から数える） | 無い | B-1 ③(1) |
| 45 | ③-1 | jamie | 立ち弱K（`standing_light_kick`） | 1442 | ラッシュへキャンセルできる最も早いフレーム（技の始動から数える） | 無い | B-1 ③(1) |
| 46 | ③-1 | jamie | しゃがみ弱P（`crouching_light_punch`） | 1447 | ラッシュへキャンセルできる最も早いフレーム（技の始動から数える） | 無い | B-1 ③(1) |
| 47 | ③-1 | jamie | しゃがみ弱K（`crouching_light_kick`） | 1448 | ラッシュへキャンセルできる最も早いフレーム（技の始動から数える） | 無い | B-1 ③(1) |
| 48 | ③-1 | jp | 立ち弱P（`standing_light_punch`） | 1758 | ラッシュへキャンセルできる最も早いフレーム（技の始動から数える） | 無い | B-1 ③(1) |
| 49 | ③-1 | jp | しゃがみ弱P（`crouching_light_punch`） | 1764 | ラッシュへキャンセルできる最も早いフレーム（技の始動から数える） | 無い | B-1 ③(1) |
| 50 | ③-1 | jp | しゃがみ弱K（`crouching_light_kick`） | 1765 | ラッシュへキャンセルできる最も早いフレーム（技の始動から数える） | 無い | B-1 ③(1) |
| 51 | ③-1 | juri | 立ち弱P（`standing_light_punch`） | 713 | ラッシュへキャンセルできる最も早いフレーム（技の始動から数える） | 無い | B-1 ③(1) |
| 52 | ③-1 | juri | しゃがみ弱P（`crouching_light_punch`） | 719 | ラッシュへキャンセルできる最も早いフレーム（技の始動から数える） | 無い | B-1 ③(1) |
| 53 | ③-1 | juri | しゃがみ弱K（`crouching_light_kick`） | 720 | ラッシュへキャンセルできる最も早いフレーム（技の始動から数える） | 無い | B-1 ③(1) |
| 54 | ③-1 | ken | 立ち弱P（`standing_light_punch`） | 786 | ラッシュへキャンセルできる最も早いフレーム（技の始動から数える） | 無い | B-1 ③(1) |
| 55 | ③-1 | ken | しゃがみ弱P（`crouching_light_punch`） | 792 | ラッシュへキャンセルできる最も早いフレーム（技の始動から数える） | 無い | B-1 ③(1) |
| 56 | ③-1 | ken | しゃがみ弱K（`crouching_light_kick`） | 793 | ラッシュへキャンセルできる最も早いフレーム（技の始動から数える） | 無い | B-1 ③(1) |
| 57 | ③-1 | kimberly | 立ち弱P（`standing_light_punch`） | 618 | ラッシュへキャンセルできる最も早いフレーム（技の始動から数える） | 無い | B-1 ③(1) |
| 58 | ③-1 | kimberly | しゃがみ弱P（`crouching_light_punch`） | 624 | ラッシュへキャンセルできる最も早いフレーム（技の始動から数える） | 無い | B-1 ③(1) |
| 59 | ③-1 | kimberly | しゃがみ弱K（`crouching_light_kick`） | 625 | ラッシュへキャンセルできる最も早いフレーム（技の始動から数える） | 無い | B-1 ③(1) |
| 60 | ③-1 | lily | 立ち弱P（`standing_light_punch`） | 446 | ラッシュへキャンセルできる最も早いフレーム（技の始動から数える） | 無い | B-1 ③(1) |
| 61 | ③-1 | lily | 立ち弱K（`standing_light_kick`） | 447 | ラッシュへキャンセルできる最も早いフレーム（技の始動から数える） | 無い | B-1 ③(1) |
| 62 | ③-1 | lily | しゃがみ弱P（`crouching_light_punch`） | 452 | ラッシュへキャンセルできる最も早いフレーム（技の始動から数える） | 無い | B-1 ③(1) |
| 63 | ③-1 | lily | しゃがみ弱K（`crouching_light_kick`） | 453 | ラッシュへキャンセルできる最も早いフレーム（技の始動から数える） | 無い | B-1 ③(1) |
| 64 | ③-1 | luke | しゃがみ弱P（`crouching_light_punch`） | 1573 | ラッシュへキャンセルできる最も早いフレーム（技の始動から数える） | 無い | B-1 ③(1) |
| 65 | ③-1 | luke | しゃがみ弱K（`crouching_light_kick`） | 1574 | ラッシュへキャンセルできる最も早いフレーム（技の始動から数える） | 無い | B-1 ③(1) |
| 66 | ③-1 | m_bison | 立ち弱P（`standing_light_punch`） | 1262 | ラッシュへキャンセルできる最も早いフレーム（技の始動から数える） | 無い | B-1 ③(1) |
| 67 | ③-1 | m_bison | しゃがみ弱P（`crouching_light_punch`） | 1268 | ラッシュへキャンセルできる最も早いフレーム（技の始動から数える） | 無い | B-1 ③(1) |
| 68 | ③-1 | m_bison | しゃがみ弱K（`crouching_light_kick`） | 1269 | ラッシュへキャンセルできる最も早いフレーム（技の始動から数える） | 無い | B-1 ③(1) |
| 69 | ③-1 | mai | 立ち弱P（`standing_light_punch`） | 866 | ラッシュへキャンセルできる最も早いフレーム（技の始動から数える） | 無い | B-1 ③(1) |
| 70 | ③-1 | mai | しゃがみ弱P（`crouching_light_punch`） | 872 | ラッシュへキャンセルできる最も早いフレーム（技の始動から数える） | 無い | B-1 ③(1) |
| 71 | ③-1 | mai | しゃがみ弱K（`crouching_light_kick`） | 873 | ラッシュへキャンセルできる最も早いフレーム（技の始動から数える） | 無い | B-1 ③(1) |
| 72 | ③-1 | manon | 立ち弱P（`standing_light_punch`） | 1133 | ラッシュへキャンセルできる最も早いフレーム（技の始動から数える） | 無い | B-1 ③(1) |
| 73 | ③-1 | manon | しゃがみ弱P（`crouching_light_punch`） | 1139 | ラッシュへキャンセルできる最も早いフレーム（技の始動から数える） | 無い | B-1 ③(1) |
| 74 | ③-1 | manon | しゃがみ弱K（`crouching_light_kick`） | 1140 | ラッシュへキャンセルできる最も早いフレーム（技の始動から数える） | 無い | B-1 ③(1) |
| 75 | ③-1 | marisa | しゃがみ弱P（`crouching_light_punch`） | 1658 | ラッシュへキャンセルできる最も早いフレーム（技の始動から数える） | 無い | B-1 ③(1) |
| 76 | ③-1 | marisa | しゃがみ弱K（`crouching_light_kick`） | 1659 | ラッシュへキャンセルできる最も早いフレーム（技の始動から数える） | 無い | B-1 ③(1) |
| 77 | ③-1 | rashid | 立ち弱P（`standing_light_punch`） | 1341 | ラッシュへキャンセルできる最も早いフレーム（技の始動から数える） | 無い | B-1 ③(1) |
| 78 | ③-1 | rashid | しゃがみ弱P（`crouching_light_punch`） | 1347 | ラッシュへキャンセルできる最も早いフレーム（技の始動から数える） | 無い | B-1 ③(1) |
| 79 | ③-1 | rashid | しゃがみ弱K（`crouching_light_kick`） | 1348 | ラッシュへキャンセルできる最も早いフレーム（技の始動から数える） | 無い | B-1 ③(1) |
| 80 | ③-1 | ryu | 立ち弱P（`standing_light_punch`） | 1040 | ラッシュへキャンセルできる最も早いフレーム（技の始動から数える） | 無い | B-1 ③(1) |
| 81 | ③-1 | ryu | しゃがみ弱P（`crouching_light_punch`） | 1046 | ラッシュへキャンセルできる最も早いフレーム（技の始動から数える） | 無い | B-1 ③(1) |
| 82 | ③-1 | ryu | しゃがみ弱K（`crouching_light_kick`） | 1047 | ラッシュへキャンセルできる最も早いフレーム（技の始動から数える） | 無い | B-1 ③(1) |
| 83 | ③-1 | sagat | 立ち弱P（`standing_light_punch`） | 2858 | ラッシュへキャンセルできる最も早いフレーム（技の始動から数える） | 無い | B-1 ③(1) |
| 84 | ③-1 | sagat | しゃがみ弱P（`crouching_light_punch`） | 2864 | ラッシュへキャンセルできる最も早いフレーム（技の始動から数える） | 無い | B-1 ③(1) |
| 85 | ③-1 | sagat | しゃがみ弱K（`crouching_light_kick`） | 2865 | ラッシュへキャンセルできる最も早いフレーム（技の始動から数える） | 無い | B-1 ③(1) |
| 86 | ③-1 | terry | 立ち弱P（`standing_light_punch`） | 288 | ラッシュへキャンセルできる最も早いフレーム（技の始動から数える） | 無い | B-1 ③(1) |
| 87 | ③-1 | terry | しゃがみ弱P（`crouching_light_punch`） | 294 | ラッシュへキャンセルできる最も早いフレーム（技の始動から数える） | 無い | B-1 ③(1) |
| 88 | ③-1 | terry | しゃがみ弱K（`crouching_light_kick`） | 295 | ラッシュへキャンセルできる最も早いフレーム（技の始動から数える） | 無い | B-1 ③(1) |
| 89 | ③-1 | yasmine | 立ち弱P（`standing_light_punch`） | 2935 | ラッシュへキャンセルできる最も早いフレーム（技の始動から数える） | 無い | B-1 ③(1) |
| 90 | ③-1 | yasmine | しゃがみ弱P（`crouching_light_punch`） | 2941 | ラッシュへキャンセルできる最も早いフレーム（技の始動から数える） | 無い | B-1 ③(1) |
| 91 | ③-1 | yasmine | しゃがみ弱K（`crouching_light_kick`） | 2942 | ラッシュへキャンセルできる最も早いフレーム（技の始動から数える） | 無い | B-1 ③(1) |
| 92 | ③-1 | zangief | 立ち弱P（`standing_light_punch`） | 962 | ラッシュへキャンセルできる最も早いフレーム（技の始動から数える） | 無い | B-1 ③(1) |
| 93 | ③-1 | zangief | しゃがみ弱P（`crouching_light_punch`） | 969 | ラッシュへキャンセルできる最も早いフレーム（技の始動から数える） | 無い | B-1 ③(1) |
| 94 | ③-1 | zangief | しゃがみ弱K（`crouching_light_kick`） | 970 | ラッシュへキャンセルできる最も早いフレーム（技の始動から数える） | 無い | B-1 ③(1) |
| 95 | ③-1 | zangief | （`standing_light_punch_rapid`） | 1205 | ラッシュへキャンセルできる最も早いフレーム（技の始動から数える） | 無い | B-1 ③(1) |
| 96 | ③-1 | zangief | （`crouching_light_punch_rapid`） | 1206 | ラッシュへキャンセルできる最も早いフレーム（技の始動から数える） | 無い | B-1 ③(1) |
| 97 | ③-1 | zangief | （`crouching_light_kick_rapid`） | 1207 | ラッシュへキャンセルできる最も早いフレーム（技の始動から数える） | 無い | B-1 ③(1) |
| 98 | ③-2 | aki | （技の行なし） |  | キャンセルラッシュの始動から、次の技を最速で入力できるまでのフレーム（ラッシュ分） | 無い（生ラッシュ分は一律 +11F で在る＝別の起点） | B-1 ③(2) |
| 99 | ③-2 | akuma | （技の行なし） |  | キャンセルラッシュの始動から、次の技を最速で入力できるまでのフレーム（ラッシュ分） | 無い（生ラッシュ分は一律 +11F で在る＝別の起点） | B-1 ③(2) |
| 100 | ③-2 | alex | （技の行なし） |  | キャンセルラッシュの始動から、次の技を最速で入力できるまでのフレーム（ラッシュ分） | 無い（生ラッシュ分は一律 +11F で在る＝別の起点） | B-1 ③(2) |
| 101 | ③-2 | arjun | （技の行なし） |  | キャンセルラッシュの始動から、次の技を最速で入力できるまでのフレーム（ラッシュ分） | 無い（生ラッシュ分は一律 +11F で在る＝別の起点） | B-1 ③(2) |
| 102 | ③-2 | blanka | （技の行なし） |  | キャンセルラッシュの始動から、次の技を最速で入力できるまでのフレーム（ラッシュ分） | 無い（生ラッシュ分は一律 +11F で在る＝別の起点） | B-1 ③(2) |
| 103 | ③-2 | c_viper | （技の行なし） |  | キャンセルラッシュの始動から、次の技を最速で入力できるまでのフレーム（ラッシュ分） | 無い（生ラッシュ分は一律 +11F で在る＝別の起点） | B-1 ③(2) |
| 104 | ③-2 | cammy | （技の行なし） |  | キャンセルラッシュの始動から、次の技を最速で入力できるまでのフレーム（ラッシュ分） | 無い（生ラッシュ分は一律 +11F で在る＝別の起点） | B-1 ③(2) |
| 105 | ③-2 | chun_li | （技の行なし） |  | キャンセルラッシュの始動から、次の技を最速で入力できるまでのフレーム（ラッシュ分） | 無い（生ラッシュ分は一律 +11F で在る＝別の起点） | B-1 ③(2) |
| 106 | ③-2 | dee_jay | （技の行なし） |  | キャンセルラッシュの始動から、次の技を最速で入力できるまでのフレーム（ラッシュ分） | 無い（生ラッシュ分は一律 +11F で在る＝別の起点） | B-1 ③(2) |
| 107 | ③-2 | dhalsim | （技の行なし） |  | キャンセルラッシュの始動から、次の技を最速で入力できるまでのフレーム（ラッシュ分） | 無い（生ラッシュ分は一律 +11F で在る＝別の起点） | B-1 ③(2) |
| 108 | ③-2 | e_honda | （技の行なし） |  | キャンセルラッシュの始動から、次の技を最速で入力できるまでのフレーム（ラッシュ分） | 無い（生ラッシュ分は一律 +11F で在る＝別の起点） | B-1 ③(2) |
| 109 | ③-2 | ed | （技の行なし） |  | キャンセルラッシュの始動から、次の技を最速で入力できるまでのフレーム（ラッシュ分） | 無い（生ラッシュ分は一律 +11F で在る＝別の起点） | B-1 ③(2) |
| 110 | ③-2 | elena | （技の行なし） |  | キャンセルラッシュの始動から、次の技を最速で入力できるまでのフレーム（ラッシュ分） | 無い（生ラッシュ分は一律 +11F で在る＝別の起点） | B-1 ③(2) |
| 111 | ③-2 | guile | （技の行なし） |  | キャンセルラッシュの始動から、次の技を最速で入力できるまでのフレーム（ラッシュ分） | 無い（生ラッシュ分は一律 +11F で在る＝別の起点） | B-1 ③(2) |
| 112 | ③-2 | ingrid | （技の行なし） |  | キャンセルラッシュの始動から、次の技を最速で入力できるまでのフレーム（ラッシュ分） | 無い（生ラッシュ分は一律 +11F で在る＝別の起点） | B-1 ③(2) |
| 113 | ③-2 | jamie | （技の行なし） |  | キャンセルラッシュの始動から、次の技を最速で入力できるまでのフレーム（ラッシュ分） | 無い（生ラッシュ分は一律 +11F で在る＝別の起点） | B-1 ③(2) |
| 114 | ③-2 | jp | （技の行なし） |  | キャンセルラッシュの始動から、次の技を最速で入力できるまでのフレーム（ラッシュ分） | 無い（生ラッシュ分は一律 +11F で在る＝別の起点） | B-1 ③(2) |
| 115 | ③-2 | juri | （技の行なし） |  | キャンセルラッシュの始動から、次の技を最速で入力できるまでのフレーム（ラッシュ分） | 無い（生ラッシュ分は一律 +11F で在る＝別の起点） | B-1 ③(2) |
| 116 | ③-2 | ken | （技の行なし） |  | キャンセルラッシュの始動から、次の技を最速で入力できるまでのフレーム（ラッシュ分） | 無い（生ラッシュ分は一律 +11F で在る＝別の起点） | B-1 ③(2) |
| 117 | ③-2 | kimberly | （技の行なし） |  | キャンセルラッシュの始動から、次の技を最速で入力できるまでのフレーム（ラッシュ分） | 無い（生ラッシュ分は一律 +11F で在る＝別の起点） | B-1 ③(2) |
| 118 | ③-2 | lily | （技の行なし） |  | キャンセルラッシュの始動から、次の技を最速で入力できるまでのフレーム（ラッシュ分） | 無い（生ラッシュ分は一律 +11F で在る＝別の起点） | B-1 ③(2) |
| 119 | ③-2 | luke | （技の行なし） |  | キャンセルラッシュの始動から、次の技を最速で入力できるまでのフレーム（ラッシュ分） | 無い（生ラッシュ分は一律 +11F で在る＝別の起点） | B-1 ③(2) |
| 120 | ③-2 | m_bison | （技の行なし） |  | キャンセルラッシュの始動から、次の技を最速で入力できるまでのフレーム（ラッシュ分） | 無い（生ラッシュ分は一律 +11F で在る＝別の起点） | B-1 ③(2) |
| 121 | ③-2 | mai | （技の行なし） |  | キャンセルラッシュの始動から、次の技を最速で入力できるまでのフレーム（ラッシュ分） | 無い（生ラッシュ分は一律 +11F で在る＝別の起点） | B-1 ③(2) |
| 122 | ③-2 | manon | （技の行なし） |  | キャンセルラッシュの始動から、次の技を最速で入力できるまでのフレーム（ラッシュ分） | 無い（生ラッシュ分は一律 +11F で在る＝別の起点） | B-1 ③(2) |
| 123 | ③-2 | marisa | （技の行なし） |  | キャンセルラッシュの始動から、次の技を最速で入力できるまでのフレーム（ラッシュ分） | 無い（生ラッシュ分は一律 +11F で在る＝別の起点） | B-1 ③(2) |
| 124 | ③-2 | rashid | （技の行なし） |  | キャンセルラッシュの始動から、次の技を最速で入力できるまでのフレーム（ラッシュ分） | 無い（生ラッシュ分は一律 +11F で在る＝別の起点） | B-1 ③(2) |
| 125 | ③-2 | ryu | （技の行なし） |  | キャンセルラッシュの始動から、次の技を最速で入力できるまでのフレーム（ラッシュ分） | 無い（生ラッシュ分は一律 +11F で在る＝別の起点） | B-1 ③(2) |
| 126 | ③-2 | sagat | （技の行なし） |  | キャンセルラッシュの始動から、次の技を最速で入力できるまでのフレーム（ラッシュ分） | 無い（生ラッシュ分は一律 +11F で在る＝別の起点） | B-1 ③(2) |
| 127 | ③-2 | terry | （技の行なし） |  | キャンセルラッシュの始動から、次の技を最速で入力できるまでのフレーム（ラッシュ分） | 無い（生ラッシュ分は一律 +11F で在る＝別の起点） | B-1 ③(2) |
| 128 | ③-2 | yasmine | （技の行なし） |  | キャンセルラッシュの始動から、次の技を最速で入力できるまでのフレーム（ラッシュ分） | 無い（生ラッシュ分は一律 +11F で在る＝別の起点） | B-1 ③(2) |
| 129 | ③-2 | zangief | （技の行なし） |  | キャンセルラッシュの始動から、次の技を最速で入力できるまでのフレーム（ラッシュ分） | 無い（生ラッシュ分は一律 +11F で在る＝別の起点） | B-1 ③(2) |
| 130 | ③-3 | aki | （技の行なし） |  | キャンセルラッシュから出した技の有利の加算（ガード） | 無い（生ラッシュ版は一律 +4F で在る） | B-1 ③(3) |
| 131 | ③-3 | aki | （技の行なし） |  | キャンセルラッシュから出した技の有利の加算（ヒット） | 無い（生ラッシュ版は一律 +4F で在る） | B-1 ③(3) |
| 132 | ③-3 | akuma | （技の行なし） |  | キャンセルラッシュから出した技の有利の加算（ガード） | 無い（生ラッシュ版は一律 +4F で在る） | B-1 ③(3) |
| 133 | ③-3 | akuma | （技の行なし） |  | キャンセルラッシュから出した技の有利の加算（ヒット） | 無い（生ラッシュ版は一律 +4F で在る） | B-1 ③(3) |
| 134 | ③-3 | alex | （技の行なし） |  | キャンセルラッシュから出した技の有利の加算（ガード） | 無い（生ラッシュ版は一律 +4F で在る） | B-1 ③(3) |
| 135 | ③-3 | alex | （技の行なし） |  | キャンセルラッシュから出した技の有利の加算（ヒット） | 無い（生ラッシュ版は一律 +4F で在る） | B-1 ③(3) |
| 136 | ③-3 | arjun | （技の行なし） |  | キャンセルラッシュから出した技の有利の加算（ガード） | 無い（生ラッシュ版は一律 +4F で在る） | B-1 ③(3) |
| 137 | ③-3 | arjun | （技の行なし） |  | キャンセルラッシュから出した技の有利の加算（ヒット） | 無い（生ラッシュ版は一律 +4F で在る） | B-1 ③(3) |
| 138 | ③-3 | blanka | （技の行なし） |  | キャンセルラッシュから出した技の有利の加算（ガード） | 無い（生ラッシュ版は一律 +4F で在る） | B-1 ③(3) |
| 139 | ③-3 | blanka | （技の行なし） |  | キャンセルラッシュから出した技の有利の加算（ヒット） | 無い（生ラッシュ版は一律 +4F で在る） | B-1 ③(3) |
| 140 | ③-3 | c_viper | （技の行なし） |  | キャンセルラッシュから出した技の有利の加算（ガード） | 無い（生ラッシュ版は一律 +4F で在る） | B-1 ③(3) |
| 141 | ③-3 | c_viper | （技の行なし） |  | キャンセルラッシュから出した技の有利の加算（ヒット） | 無い（生ラッシュ版は一律 +4F で在る） | B-1 ③(3) |
| 142 | ③-3 | cammy | （技の行なし） |  | キャンセルラッシュから出した技の有利の加算（ガード） | 無い（生ラッシュ版は一律 +4F で在る） | B-1 ③(3) |
| 143 | ③-3 | cammy | （技の行なし） |  | キャンセルラッシュから出した技の有利の加算（ヒット） | 無い（生ラッシュ版は一律 +4F で在る） | B-1 ③(3) |
| 144 | ③-3 | chun_li | （技の行なし） |  | キャンセルラッシュから出した技の有利の加算（ガード） | 無い（生ラッシュ版は一律 +4F で在る） | B-1 ③(3) |
| 145 | ③-3 | chun_li | （技の行なし） |  | キャンセルラッシュから出した技の有利の加算（ヒット） | 無い（生ラッシュ版は一律 +4F で在る） | B-1 ③(3) |
| 146 | ③-3 | dee_jay | （技の行なし） |  | キャンセルラッシュから出した技の有利の加算（ガード） | 無い（生ラッシュ版は一律 +4F で在る） | B-1 ③(3) |
| 147 | ③-3 | dee_jay | （技の行なし） |  | キャンセルラッシュから出した技の有利の加算（ヒット） | 無い（生ラッシュ版は一律 +4F で在る） | B-1 ③(3) |
| 148 | ③-3 | dhalsim | （技の行なし） |  | キャンセルラッシュから出した技の有利の加算（ガード） | 無い（生ラッシュ版は一律 +4F で在る） | B-1 ③(3) |
| 149 | ③-3 | dhalsim | （技の行なし） |  | キャンセルラッシュから出した技の有利の加算（ヒット） | 無い（生ラッシュ版は一律 +4F で在る） | B-1 ③(3) |
| 150 | ③-3 | e_honda | （技の行なし） |  | キャンセルラッシュから出した技の有利の加算（ガード） | 無い（生ラッシュ版は一律 +4F で在る） | B-1 ③(3) |
| 151 | ③-3 | e_honda | （技の行なし） |  | キャンセルラッシュから出した技の有利の加算（ヒット） | 無い（生ラッシュ版は一律 +4F で在る） | B-1 ③(3) |
| 152 | ③-3 | ed | （技の行なし） |  | キャンセルラッシュから出した技の有利の加算（ガード） | 無い（生ラッシュ版は一律 +4F で在る） | B-1 ③(3) |
| 153 | ③-3 | ed | （技の行なし） |  | キャンセルラッシュから出した技の有利の加算（ヒット） | 無い（生ラッシュ版は一律 +4F で在る） | B-1 ③(3) |
| 154 | ③-3 | elena | （技の行なし） |  | キャンセルラッシュから出した技の有利の加算（ガード） | 無い（生ラッシュ版は一律 +4F で在る） | B-1 ③(3) |
| 155 | ③-3 | elena | （技の行なし） |  | キャンセルラッシュから出した技の有利の加算（ヒット） | 無い（生ラッシュ版は一律 +4F で在る） | B-1 ③(3) |
| 156 | ③-3 | guile | （技の行なし） |  | キャンセルラッシュから出した技の有利の加算（ガード） | 無い（生ラッシュ版は一律 +4F で在る） | B-1 ③(3) |
| 157 | ③-3 | guile | （技の行なし） |  | キャンセルラッシュから出した技の有利の加算（ヒット） | 無い（生ラッシュ版は一律 +4F で在る） | B-1 ③(3) |
| 158 | ③-3 | ingrid | （技の行なし） |  | キャンセルラッシュから出した技の有利の加算（ガード） | 無い（生ラッシュ版は一律 +4F で在る） | B-1 ③(3) |
| 159 | ③-3 | ingrid | （技の行なし） |  | キャンセルラッシュから出した技の有利の加算（ヒット） | 無い（生ラッシュ版は一律 +4F で在る） | B-1 ③(3) |
| 160 | ③-3 | jamie | （技の行なし） |  | キャンセルラッシュから出した技の有利の加算（ガード） | 無い（生ラッシュ版は一律 +4F で在る） | B-1 ③(3) |
| 161 | ③-3 | jamie | （技の行なし） |  | キャンセルラッシュから出した技の有利の加算（ヒット） | 無い（生ラッシュ版は一律 +4F で在る） | B-1 ③(3) |
| 162 | ③-3 | jp | （技の行なし） |  | キャンセルラッシュから出した技の有利の加算（ガード） | 無い（生ラッシュ版は一律 +4F で在る） | B-1 ③(3) |
| 163 | ③-3 | jp | （技の行なし） |  | キャンセルラッシュから出した技の有利の加算（ヒット） | 無い（生ラッシュ版は一律 +4F で在る） | B-1 ③(3) |
| 164 | ③-3 | juri | （技の行なし） |  | キャンセルラッシュから出した技の有利の加算（ガード） | 無い（生ラッシュ版は一律 +4F で在る） | B-1 ③(3) |
| 165 | ③-3 | juri | （技の行なし） |  | キャンセルラッシュから出した技の有利の加算（ヒット） | 無い（生ラッシュ版は一律 +4F で在る） | B-1 ③(3) |
| 166 | ③-3 | ken | （技の行なし） |  | キャンセルラッシュから出した技の有利の加算（ガード） | 無い（生ラッシュ版は一律 +4F で在る） | B-1 ③(3) |
| 167 | ③-3 | ken | （技の行なし） |  | キャンセルラッシュから出した技の有利の加算（ヒット） | 無い（生ラッシュ版は一律 +4F で在る） | B-1 ③(3) |
| 168 | ③-3 | kimberly | （技の行なし） |  | キャンセルラッシュから出した技の有利の加算（ガード） | 無い（生ラッシュ版は一律 +4F で在る） | B-1 ③(3) |
| 169 | ③-3 | kimberly | （技の行なし） |  | キャンセルラッシュから出した技の有利の加算（ヒット） | 無い（生ラッシュ版は一律 +4F で在る） | B-1 ③(3) |
| 170 | ③-3 | lily | （技の行なし） |  | キャンセルラッシュから出した技の有利の加算（ガード） | 無い（生ラッシュ版は一律 +4F で在る） | B-1 ③(3) |
| 171 | ③-3 | lily | （技の行なし） |  | キャンセルラッシュから出した技の有利の加算（ヒット） | 無い（生ラッシュ版は一律 +4F で在る） | B-1 ③(3) |
| 172 | ③-3 | luke | （技の行なし） |  | キャンセルラッシュから出した技の有利の加算（ガード） | 無い（生ラッシュ版は一律 +4F で在る） | B-1 ③(3) |
| 173 | ③-3 | luke | （技の行なし） |  | キャンセルラッシュから出した技の有利の加算（ヒット） | 無い（生ラッシュ版は一律 +4F で在る） | B-1 ③(3) |
| 174 | ③-3 | m_bison | （技の行なし） |  | キャンセルラッシュから出した技の有利の加算（ガード） | 無い（生ラッシュ版は一律 +4F で在る） | B-1 ③(3) |
| 175 | ③-3 | m_bison | （技の行なし） |  | キャンセルラッシュから出した技の有利の加算（ヒット） | 無い（生ラッシュ版は一律 +4F で在る） | B-1 ③(3) |
| 176 | ③-3 | mai | （技の行なし） |  | キャンセルラッシュから出した技の有利の加算（ガード） | 無い（生ラッシュ版は一律 +4F で在る） | B-1 ③(3) |
| 177 | ③-3 | mai | （技の行なし） |  | キャンセルラッシュから出した技の有利の加算（ヒット） | 無い（生ラッシュ版は一律 +4F で在る） | B-1 ③(3) |
| 178 | ③-3 | manon | （技の行なし） |  | キャンセルラッシュから出した技の有利の加算（ガード） | 無い（生ラッシュ版は一律 +4F で在る） | B-1 ③(3) |
| 179 | ③-3 | manon | （技の行なし） |  | キャンセルラッシュから出した技の有利の加算（ヒット） | 無い（生ラッシュ版は一律 +4F で在る） | B-1 ③(3) |
| 180 | ③-3 | marisa | （技の行なし） |  | キャンセルラッシュから出した技の有利の加算（ガード） | 無い（生ラッシュ版は一律 +4F で在る） | B-1 ③(3) |
| 181 | ③-3 | marisa | （技の行なし） |  | キャンセルラッシュから出した技の有利の加算（ヒット） | 無い（生ラッシュ版は一律 +4F で在る） | B-1 ③(3) |
| 182 | ③-3 | rashid | （技の行なし） |  | キャンセルラッシュから出した技の有利の加算（ガード） | 無い（生ラッシュ版は一律 +4F で在る） | B-1 ③(3) |
| 183 | ③-3 | rashid | （技の行なし） |  | キャンセルラッシュから出した技の有利の加算（ヒット） | 無い（生ラッシュ版は一律 +4F で在る） | B-1 ③(3) |
| 184 | ③-3 | ryu | （技の行なし） |  | キャンセルラッシュから出した技の有利の加算（ガード） | 無い（生ラッシュ版は一律 +4F で在る） | B-1 ③(3) |
| 185 | ③-3 | ryu | （技の行なし） |  | キャンセルラッシュから出した技の有利の加算（ヒット） | 無い（生ラッシュ版は一律 +4F で在る） | B-1 ③(3) |
| 186 | ③-3 | sagat | （技の行なし） |  | キャンセルラッシュから出した技の有利の加算（ガード） | 無い（生ラッシュ版は一律 +4F で在る） | B-1 ③(3) |
| 187 | ③-3 | sagat | （技の行なし） |  | キャンセルラッシュから出した技の有利の加算（ヒット） | 無い（生ラッシュ版は一律 +4F で在る） | B-1 ③(3) |
| 188 | ③-3 | terry | （技の行なし） |  | キャンセルラッシュから出した技の有利の加算（ガード） | 無い（生ラッシュ版は一律 +4F で在る） | B-1 ③(3) |
| 189 | ③-3 | terry | （技の行なし） |  | キャンセルラッシュから出した技の有利の加算（ヒット） | 無い（生ラッシュ版は一律 +4F で在る） | B-1 ③(3) |
| 190 | ③-3 | yasmine | （技の行なし） |  | キャンセルラッシュから出した技の有利の加算（ガード） | 無い（生ラッシュ版は一律 +4F で在る） | B-1 ③(3) |
| 191 | ③-3 | yasmine | （技の行なし） |  | キャンセルラッシュから出した技の有利の加算（ヒット） | 無い（生ラッシュ版は一律 +4F で在る） | B-1 ③(3) |
| 192 | ③-3 | zangief | （技の行なし） |  | キャンセルラッシュから出した技の有利の加算（ガード） | 無い（生ラッシュ版は一律 +4F で在る） | B-1 ③(3) |
| 193 | ③-3 | zangief | （技の行なし） |  | キャンセルラッシュから出した技の有利の加算（ヒット） | 無い（生ラッシュ版は一律 +4F で在る） | B-1 ③(3) |
| 194 | ④ | aki | （`jump_forward`） | 1840 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 195 | ④ | aki | （`jump_neutral`） | 1839 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 196 | ④ | aki | （`jump_back`） | 1841 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 197 | ④ | aki | （`dash_forward`） | 1837 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 198 | ④ | aki | （`dash_back`） | 1838 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 199 | ④ | akuma | （`jump_forward`） | 1849 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 200 | ④ | akuma | （`jump_neutral`） | 1848 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 201 | ④ | akuma | （`jump_back`） | 1850 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 202 | ④ | akuma | （`dash_forward`） | 1846 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 203 | ④ | akuma | （`dash_back`） | 1847 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 204 | ④ | alex | （`jump_forward`） | 1858 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 205 | ④ | alex | （`jump_neutral`） | 1857 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 206 | ④ | alex | （`jump_back`） | 1859 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 207 | ④ | alex | （`dash_forward`） | 1855 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 208 | ④ | alex | （`dash_back`） | 1856 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 209 | ④ | arjun | （`jump_forward`） | 3328 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 210 | ④ | arjun | （`jump_neutral`） | 3327 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 211 | ④ | arjun | （`jump_back`） | 3329 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 212 | ④ | arjun | （`dash_forward`） | 3325 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 213 | ④ | arjun | （`dash_back`） | 3326 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 214 | ④ | blanka | （`jump_forward`） | 1867 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 215 | ④ | blanka | （`jump_neutral`） | 1866 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 216 | ④ | blanka | （`jump_back`） | 1868 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 217 | ④ | blanka | （`dash_forward`） | 1864 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 218 | ④ | blanka | （`dash_back`） | 1865 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 219 | ④ | c_viper | （`jump_forward`） | 194 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 220 | ④ | c_viper | （`jump_neutral`） | 193 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 221 | ④ | c_viper | （`jump_back`） | 195 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 222 | ④ | c_viper | （`dash_forward`） | 191 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 223 | ④ | c_viper | （`dash_back`） | 192 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 224 | ④ | cammy | （`jump_forward`） | 1876 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 225 | ④ | cammy | （`jump_neutral`） | 1875 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 226 | ④ | cammy | （`jump_back`） | 1877 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 227 | ④ | cammy | （`dash_forward`） | 1873 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 228 | ④ | cammy | （`dash_back`） | 1874 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 229 | ④ | chun_li | （`jump_forward`） | 1885 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 230 | ④ | chun_li | （`jump_neutral`） | 1884 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 231 | ④ | chun_li | （`jump_back`） | 1886 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 232 | ④ | chun_li | （`dash_forward`） | 1882 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 233 | ④ | chun_li | （`dash_back`） | 1883 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 234 | ④ | dee_jay | （`jump_forward`） | 1894 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 235 | ④ | dee_jay | （`jump_neutral`） | 1893 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 236 | ④ | dee_jay | （`jump_back`） | 1895 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 237 | ④ | dee_jay | （`dash_forward`） | 1891 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 238 | ④ | dee_jay | （`dash_back`） | 1892 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 239 | ④ | dhalsim | （`jump_forward`） | 203 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 240 | ④ | dhalsim | （`jump_neutral`） | 202 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 241 | ④ | dhalsim | （`jump_back`） | 204 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 242 | ④ | dhalsim | （`dash_forward`） | 200 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 243 | ④ | dhalsim | （`dash_back`） | 201 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 244 | ④ | e_honda | （`jump_forward`） | 1903 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 245 | ④ | e_honda | （`jump_neutral`） | 1902 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 246 | ④ | e_honda | （`jump_back`） | 1904 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 247 | ④ | e_honda | （`dash_forward`） | 1900 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 248 | ④ | e_honda | （`dash_back`） | 1901 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 249 | ④ | ed | （`jump_forward`） | 1912 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 250 | ④ | ed | （`jump_neutral`） | 1911 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 251 | ④ | ed | （`jump_back`） | 1913 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 252 | ④ | ed | （`dash_forward`） | 1909 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 253 | ④ | ed | （`dash_back`） | 1910 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 254 | ④ | elena | （`jump_forward`） | 1921 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 255 | ④ | elena | （`jump_neutral`） | 1920 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 256 | ④ | elena | （`jump_back`） | 1922 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 257 | ④ | elena | （`dash_forward`） | 1918 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 258 | ④ | elena | （`dash_back`） | 1919 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 259 | ④ | guile | （`jump_forward`） | 212 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 260 | ④ | guile | （`jump_neutral`） | 211 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 261 | ④ | guile | （`jump_back`） | 213 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 262 | ④ | guile | （`dash_forward`） | 209 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 263 | ④ | guile | （`dash_back`） | 210 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 264 | ④ | ingrid | （`jump_forward`） | 221 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 265 | ④ | ingrid | （`jump_neutral`） | 220 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 266 | ④ | ingrid | （`jump_back`） | 222 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 267 | ④ | ingrid | （`dash_forward`） | 218 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 268 | ④ | ingrid | （`dash_back`） | 219 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 269 | ④ | jamie | （`jump_forward`） | 1215 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 270 | ④ | jamie | （`jump_neutral`） | 1214 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 271 | ④ | jamie | （`jump_back`） | 1216 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 272 | ④ | jamie | （`dash_forward`） | 1212 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 273 | ④ | jamie | （`dash_back`） | 1213 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 274 | ④ | jp | （`jump_forward`） | 1224 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 275 | ④ | jp | （`jump_neutral`） | 1223 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 276 | ④ | jp | （`jump_back`） | 1225 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 277 | ④ | jp | （`dash_forward`） | 1221 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 278 | ④ | jp | （`dash_back`） | 1222 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 279 | ④ | juri | （`jump_forward`） | 230 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 280 | ④ | juri | （`jump_neutral`） | 229 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 281 | ④ | juri | （`jump_back`） | 231 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 282 | ④ | juri | （`dash_forward`） | 227 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 283 | ④ | juri | （`dash_back`） | 228 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 284 | ④ | ken | （`jump_forward`） | 239 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 285 | ④ | ken | （`jump_neutral`） | 238 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 286 | ④ | ken | （`jump_back`） | 240 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 287 | ④ | ken | （`dash_forward`） | 236 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 288 | ④ | ken | （`dash_back`） | 237 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 289 | ④ | kimberly | （`jump_forward`） | 248 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 290 | ④ | kimberly | （`jump_neutral`） | 247 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 291 | ④ | kimberly | （`jump_back`） | 249 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 292 | ④ | kimberly | （`dash_forward`） | 245 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 293 | ④ | kimberly | （`dash_back`） | 246 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 294 | ④ | lily | （`jump_forward`） | 257 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 295 | ④ | lily | （`jump_neutral`） | 256 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 296 | ④ | lily | （`jump_back`） | 258 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 297 | ④ | lily | （`dash_forward`） | 254 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 298 | ④ | lily | （`dash_back`） | 255 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 299 | ④ | luke | （`jump_forward`） | 1233 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 300 | ④ | luke | （`jump_neutral`） | 1232 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 301 | ④ | luke | （`jump_back`） | 1234 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 302 | ④ | luke | （`dash_forward`） | 1230 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 303 | ④ | luke | （`dash_back`） | 1231 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 304 | ④ | m_bison | （`jump_forward`） | 1242 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 305 | ④ | m_bison | （`jump_neutral`） | 1241 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 306 | ④ | m_bison | （`jump_back`） | 1243 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 307 | ④ | m_bison | （`dash_forward`） | 1239 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 308 | ④ | m_bison | （`dash_back`） | 1240 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 309 | ④ | mai | （`jump_forward`） | 266 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 310 | ④ | mai | （`jump_neutral`） | 265 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 311 | ④ | mai | （`jump_back`） | 267 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 312 | ④ | mai | （`dash_forward`） | 263 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 313 | ④ | mai | （`dash_back`） | 264 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 314 | ④ | manon | （`jump_forward`） | 1131 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 315 | ④ | manon | （`jump_neutral`） | 1130 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 316 | ④ | manon | （`jump_back`） | 1132 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 317 | ④ | manon | （`dash_forward`） | 1128 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 318 | ④ | manon | （`dash_back`） | 1129 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 319 | ④ | marisa | （`jump_forward`） | 1251 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 320 | ④ | marisa | （`jump_neutral`） | 1250 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 321 | ④ | marisa | （`jump_back`） | 1252 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 322 | ④ | marisa | （`dash_forward`） | 1248 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 323 | ④ | marisa | （`dash_back`） | 1249 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 324 | ④ | rashid | （`jump_forward`） | 1260 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 325 | ④ | rashid | （`jump_neutral`） | 1259 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 326 | ④ | rashid | （`jump_back`） | 1261 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 327 | ④ | rashid | （`dash_forward`） | 1257 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 328 | ④ | rashid | （`dash_back`） | 1258 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 329 | ④ | ryu | （`jump_forward`） | 47 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 330 | ④ | ryu | （`jump_neutral`） | 46 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 331 | ④ | ryu | （`jump_back`） | 48 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 332 | ④ | ryu | （`dash_forward`） | 44 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 333 | ④ | ryu | （`dash_back`） | 45 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 334 | ④ | sagat | （`jump_forward`） | 1930 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 335 | ④ | sagat | （`jump_neutral`） | 1929 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 336 | ④ | sagat | （`jump_back`） | 1931 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 337 | ④ | sagat | （`dash_forward`） | 1927 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 338 | ④ | sagat | （`dash_back`） | 1928 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 339 | ④ | terry | （`jump_forward`） | 277 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 340 | ④ | terry | （`jump_neutral`） | 276 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 341 | ④ | terry | （`jump_back`） | 278 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 342 | ④ | terry | （`dash_forward`） | 274 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 343 | ④ | terry | （`dash_back`） | 275 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 344 | ④ | yasmine | （`jump_forward`） | 1939 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 345 | ④ | yasmine | （`jump_neutral`） | 1938 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 346 | ④ | yasmine | （`jump_back`） | 1940 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 347 | ④ | yasmine | （`dash_forward`） | 1936 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 348 | ④ | yasmine | （`dash_back`） | 1937 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 349 | ④ | zangief | （`jump_forward`） | 286 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 350 | ④ | zangief | （`jump_neutral`） | 285 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 351 | ④ | zangief | （`jump_back`） | 287 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 352 | ④ | zangief | （`dash_forward`） | 283 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 353 | ④ | zangief | （`dash_back`） | 284 | ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体 | 無い（動作単独の全体は在る） | B-1 ④(1)(2) |
| 354 | C-1 | aki | ジャンプ弱P（`jumping_light_punch`） | 1953 | 全体（今の値 46F・前ジャンプ 45F との差 1F） | 出所が不確か（他キャラは差 +3F） | C-1 |
| 355 | C-1 | aki | ジャンプ弱K（`jumping_light_kick`） | 1954 | 全体（今の値 46F・前ジャンプ 45F との差 1F） | 出所が不確か（他キャラは差 +3F） | C-1 |
| 356 | C-1 | aki | ジャンプ中P（`jumping_medium_punch`） | 1955 | 全体（今の値 46F・前ジャンプ 45F との差 1F） | 出所が不確か（他キャラは差 +3F） | C-1 |
| 357 | C-1 | aki | ジャンプ中K（`jumping_medium_kick`） | 1956 | 全体（今の値 46F・前ジャンプ 45F との差 1F） | 出所が不確か（他キャラは差 +3F） | C-1 |
| 358 | C-1 | aki | ジャンプ強P（`jumping_heavy_punch`） | 1957 | 全体（今の値 46F・前ジャンプ 45F との差 1F） | 出所が不確か（他キャラは差 +3F） | C-1 |
| 359 | C-1 | aki | ジャンプ強K（`jumping_heavy_kick`） | 1958 | 全体（今の値 46F・前ジャンプ 45F との差 1F） | 出所が不確か（他キャラは差 +3F） | C-1 |
| 360 | C-1 | dhalsim | ジャンプ弱P（`jumping_light_punch`） | 3120 | 全体（今の値 74F・前ジャンプ 73F との差 1F） | 出所が不確か（他キャラは差 +3F） | C-1 |
| 361 | C-1 | dhalsim | ジャンプ弱K（`jumping_light_kick`） | 3121 | 全体（今の値 74F・前ジャンプ 73F との差 1F） | 出所が不確か（他キャラは差 +3F） | C-1 |
| 362 | C-1 | dhalsim | ジャンプ中P（`jumping_medium_punch`） | 3122 | 全体（今の値 74F・前ジャンプ 73F との差 1F） | 出所が不確か（他キャラは差 +3F） | C-1 |
| 363 | C-1 | dhalsim | ジャンプ中K（`jumping_medium_kick`） | 3123 | 全体（今の値 74F・前ジャンプ 73F との差 1F） | 出所が不確か（他キャラは差 +3F） | C-1 |
| 364 | C-1 | dhalsim | ジャンプ強P（`jumping_heavy_punch`） | 3124 | 全体（今の値 74F・前ジャンプ 73F との差 1F） | 出所が不確か（他キャラは差 +3F） | C-1 |
| 365 | C-1 | dhalsim | ジャンプ強K（`jumping_heavy_kick`） | 3125 | 全体（今の値 74F・前ジャンプ 73F との差 1F） | 出所が不確か（他キャラは差 +3F） | C-1 |
| 366 | C-2 | alex | ブレイカー・スタンス（`prowler_stance`） | 2145 | 発生 | 無い（notes_tool＝全体等の概念がない・発生も計測できない） | C-2 |
| 367 | C-2 | alex | ブレイカー・スタンス（`prowler_stance`） | 2145 | 持続 | 無い（notes_tool＝全体等の概念がない・発生も計測できない） | C-2 |
| 368 | C-2 | alex | ブレイカー・スタンス（`prowler_stance`） | 2145 | 硬直 | 無い（notes_tool＝全体等の概念がない・発生も計測できない） | C-2 |
| 369 | C-2 | alex | ブレイカー・スタンス（`prowler_stance`） | 2145 | 全体 | 無い（notes_tool＝全体等の概念がない・発生も計測できない） | C-2 |
| 370 | C-2 | elena | 弱リンクスワール（`lynx_whirl_light`） | 2816 | 発生 | 無い | C-2 |
| 371 | C-2 | elena | 弱リンクスワール（`lynx_whirl_light`） | 2816 | 持続 | 無い | C-2 |
| 372 | C-2 | elena | 弱リンクスワール（`lynx_whirl_light`） | 2816 | 硬直 | 無い | C-2 |
| 373 | C-2 | elena | 弱リンクスワール（`lynx_whirl_light`） | 2816 | 全体 | 無い | C-2 |
| 374 | C-2 | elena | 弱リンクスワール（`lynx_whirl_light`） | 2816 | ヒット時の有利 | 無い | C-2 |
| 375 | C-2 | elena | 弱リンクスワール（`lynx_whirl_light`） | 2816 | ガード時の有利 | 無い | C-2 |
| 376 | C-2 | elena | 中リンクスワール（`lynx_whirl_medium`） | 2817 | 発生 | 無い | C-2 |
| 377 | C-2 | elena | 中リンクスワール（`lynx_whirl_medium`） | 2817 | 持続 | 無い | C-2 |
| 378 | C-2 | elena | 中リンクスワール（`lynx_whirl_medium`） | 2817 | 硬直 | 無い | C-2 |
| 379 | C-2 | elena | 中リンクスワール（`lynx_whirl_medium`） | 2817 | 全体 | 無い | C-2 |
| 380 | C-2 | elena | 中リンクスワール（`lynx_whirl_medium`） | 2817 | ヒット時の有利 | 無い | C-2 |
| 381 | C-2 | elena | 中リンクスワール（`lynx_whirl_medium`） | 2817 | ガード時の有利 | 無い | C-2 |
| 382 | C-2 | elena | 強リンクスワール（`lynx_whirl_heavy`） | 2818 | 発生 | 無い | C-2 |
| 383 | C-2 | elena | 強リンクスワール（`lynx_whirl_heavy`） | 2818 | 持続 | 無い | C-2 |
| 384 | C-2 | elena | 強リンクスワール（`lynx_whirl_heavy`） | 2818 | 硬直 | 無い | C-2 |
| 385 | C-2 | elena | 強リンクスワール（`lynx_whirl_heavy`） | 2818 | 全体 | 無い | C-2 |
| 386 | C-2 | elena | 強リンクスワール（`lynx_whirl_heavy`） | 2818 | ヒット時の有利 | 無い | C-2 |
| 387 | C-2 | elena | 強リンクスワール（`lynx_whirl_heavy`） | 2818 | ガード時の有利 | 無い | C-2 |
| 388 | C-2 | elena | ODリンクスワール（`lynx_whirl_od`） | 2815 | 発生 | 無い | C-2 |
| 389 | C-2 | elena | ODリンクスワール（`lynx_whirl_od`） | 2815 | 持続 | 無い | C-2 |
| 390 | C-2 | elena | ODリンクスワール（`lynx_whirl_od`） | 2815 | 硬直 | 無い | C-2 |
| 391 | C-2 | elena | ODリンクスワール（`lynx_whirl_od`） | 2815 | 全体 | 無い | C-2 |
| 392 | C-2 | elena | ODリンクスワール（`lynx_whirl_od`） | 2815 | ヒット時の有利 | 無い | C-2 |
| 393 | C-2 | elena | ODリンクスワール（`lynx_whirl_od`） | 2815 | ガード時の有利 | 無い | C-2 |
| 394 | C-2 | elena | 弱リンクスワール(スピンサイズ派生)（`lynx_whirl_spinning_scythe_light`） | 2831 | 発生 | 無い | C-2 |
| 395 | C-2 | elena | 弱リンクスワール(スピンサイズ派生)（`lynx_whirl_spinning_scythe_light`） | 2831 | 持続 | 無い | C-2 |
| 396 | C-2 | elena | 弱リンクスワール(スピンサイズ派生)（`lynx_whirl_spinning_scythe_light`） | 2831 | 硬直 | 無い | C-2 |
| 397 | C-2 | elena | 弱リンクスワール(スピンサイズ派生)（`lynx_whirl_spinning_scythe_light`） | 2831 | 全体 | 無い | C-2 |
| 398 | C-2 | elena | 弱リンクスワール(スピンサイズ派生)（`lynx_whirl_spinning_scythe_light`） | 2831 | ヒット時の有利 | 無い | C-2 |
| 399 | C-2 | elena | 中リンクスワール(スピンサイズ派生)（`lynx_whirl_spinning_scythe_medium`） | 2832 | 発生 | 無い | C-2 |
| 400 | C-2 | elena | 中リンクスワール(スピンサイズ派生)（`lynx_whirl_spinning_scythe_medium`） | 2832 | 持続 | 無い | C-2 |
| 401 | C-2 | elena | 中リンクスワール(スピンサイズ派生)（`lynx_whirl_spinning_scythe_medium`） | 2832 | 硬直 | 無い | C-2 |
| 402 | C-2 | elena | 中リンクスワール(スピンサイズ派生)（`lynx_whirl_spinning_scythe_medium`） | 2832 | 全体 | 無い | C-2 |
| 403 | C-2 | elena | 中リンクスワール(スピンサイズ派生)（`lynx_whirl_spinning_scythe_medium`） | 2832 | ヒット時の有利 | 無い | C-2 |
| 404 | C-2 | elena | 強リンクスワール(スピンサイズ派生)（`lynx_whirl_spinning_scythe_heavy`） | 2833 | 発生 | 無い | C-2 |
| 405 | C-2 | elena | 強リンクスワール(スピンサイズ派生)（`lynx_whirl_spinning_scythe_heavy`） | 2833 | 持続 | 無い | C-2 |
| 406 | C-2 | elena | 強リンクスワール(スピンサイズ派生)（`lynx_whirl_spinning_scythe_heavy`） | 2833 | 硬直 | 無い | C-2 |
| 407 | C-2 | elena | 強リンクスワール(スピンサイズ派生)（`lynx_whirl_spinning_scythe_heavy`） | 2833 | 全体 | 無い | C-2 |
| 408 | C-2 | elena | 強リンクスワール(スピンサイズ派生)（`lynx_whirl_spinning_scythe_heavy`） | 2833 | ヒット時の有利 | 無い | C-2 |
| 409 | C-2 | elena | 弱リンクスワール(ODスピンサイズ派生)（`lynx_whirl_od_spinning_scythe_light`） | 2834 | 発生 | 無い | C-2 |
| 410 | C-2 | elena | 弱リンクスワール(ODスピンサイズ派生)（`lynx_whirl_od_spinning_scythe_light`） | 2834 | 持続 | 無い | C-2 |
| 411 | C-2 | elena | 弱リンクスワール(ODスピンサイズ派生)（`lynx_whirl_od_spinning_scythe_light`） | 2834 | 硬直 | 無い | C-2 |
| 412 | C-2 | elena | 弱リンクスワール(ODスピンサイズ派生)（`lynx_whirl_od_spinning_scythe_light`） | 2834 | 全体 | 無い | C-2 |
| 413 | C-2 | elena | 弱リンクスワール(ODスピンサイズ派生)（`lynx_whirl_od_spinning_scythe_light`） | 2834 | ヒット時の有利 | 無い | C-2 |
| 414 | C-2 | elena | 中リンクスワール(ODスピンサイズ派生)（`lynx_whirl_od_spinning_scythe_medium`） | 2835 | 発生 | 無い | C-2 |
| 415 | C-2 | elena | 中リンクスワール(ODスピンサイズ派生)（`lynx_whirl_od_spinning_scythe_medium`） | 2835 | 持続 | 無い | C-2 |
| 416 | C-2 | elena | 中リンクスワール(ODスピンサイズ派生)（`lynx_whirl_od_spinning_scythe_medium`） | 2835 | 硬直 | 無い | C-2 |
| 417 | C-2 | elena | 中リンクスワール(ODスピンサイズ派生)（`lynx_whirl_od_spinning_scythe_medium`） | 2835 | 全体 | 無い | C-2 |
| 418 | C-2 | elena | 中リンクスワール(ODスピンサイズ派生)（`lynx_whirl_od_spinning_scythe_medium`） | 2835 | ヒット時の有利 | 無い | C-2 |
| 419 | C-2 | elena | 強リンクスワール(ODスピンサイズ派生)（`lynx_whirl_od_spinning_scythe_heavy`） | 2836 | 発生 | 無い | C-2 |
| 420 | C-2 | elena | 強リンクスワール(ODスピンサイズ派生)（`lynx_whirl_od_spinning_scythe_heavy`） | 2836 | 持続 | 無い | C-2 |
| 421 | C-2 | elena | 強リンクスワール(ODスピンサイズ派生)（`lynx_whirl_od_spinning_scythe_heavy`） | 2836 | 硬直 | 無い | C-2 |
| 422 | C-2 | elena | 強リンクスワール(ODスピンサイズ派生)（`lynx_whirl_od_spinning_scythe_heavy`） | 2836 | 全体 | 無い | C-2 |
| 423 | C-2 | elena | 強リンクスワール(ODスピンサイズ派生)（`lynx_whirl_od_spinning_scythe_heavy`） | 2836 | ヒット時の有利 | 無い | C-2 |
| 424 | C-2 | yasmine | 弱クロッグ（`kulog_light`） | 2988 | 発生（派生元 `mukha_ng_langit_light`） | 無い（notes_tool＝派生元によりフレーム可変） | C-2 |
| 425 | C-2 | yasmine | 弱クロッグ（`kulog_light`） | 2988 | 持続（派生元 `mukha_ng_langit_light`） | 無い（notes_tool＝派生元によりフレーム可変） | C-2 |
| 426 | C-2 | yasmine | 弱クロッグ（`kulog_light`） | 2988 | 硬直（派生元 `mukha_ng_langit_light`） | 無い（notes_tool＝派生元によりフレーム可変） | C-2 |
| 427 | C-2 | yasmine | 弱クロッグ（`kulog_light`） | 2988 | 全体（派生元 `mukha_ng_langit_light`） | 無い（notes_tool＝派生元によりフレーム可変） | C-2 |
| 428 | C-2 | yasmine | 弱クロッグ（`kulog_light`） | 2988 | ヒット時の有利（派生元 `mukha_ng_langit_light`） | 無い（notes_tool＝派生元によりフレーム可変） | C-2 |
| 429 | C-2 | yasmine | 弱クロッグ（`kulog_light`） | 2988 | ガード時の有利（派生元 `mukha_ng_langit_light`） | 無い（notes_tool＝派生元によりフレーム可変） | C-2 |
| 430 | C-2 | yasmine | 弱クロッグ（`kulog_light`） | 2988 | 発生（派生元 `mukha_ng_langit_medium`） | 無い（notes_tool＝派生元によりフレーム可変） | C-2 |
| 431 | C-2 | yasmine | 弱クロッグ（`kulog_light`） | 2988 | 持続（派生元 `mukha_ng_langit_medium`） | 無い（notes_tool＝派生元によりフレーム可変） | C-2 |
| 432 | C-2 | yasmine | 弱クロッグ（`kulog_light`） | 2988 | 硬直（派生元 `mukha_ng_langit_medium`） | 無い（notes_tool＝派生元によりフレーム可変） | C-2 |
| 433 | C-2 | yasmine | 弱クロッグ（`kulog_light`） | 2988 | 全体（派生元 `mukha_ng_langit_medium`） | 無い（notes_tool＝派生元によりフレーム可変） | C-2 |
| 434 | C-2 | yasmine | 弱クロッグ（`kulog_light`） | 2988 | ヒット時の有利（派生元 `mukha_ng_langit_medium`） | 無い（notes_tool＝派生元によりフレーム可変） | C-2 |
| 435 | C-2 | yasmine | 弱クロッグ（`kulog_light`） | 2988 | ガード時の有利（派生元 `mukha_ng_langit_medium`） | 無い（notes_tool＝派生元によりフレーム可変） | C-2 |
| 436 | C-2 | yasmine | 弱クロッグ（`kulog_light`） | 2988 | 発生（派生元 `mukha_ng_langit_heavy`） | 無い（notes_tool＝派生元によりフレーム可変） | C-2 |
| 437 | C-2 | yasmine | 弱クロッグ（`kulog_light`） | 2988 | 持続（派生元 `mukha_ng_langit_heavy`） | 無い（notes_tool＝派生元によりフレーム可変） | C-2 |
| 438 | C-2 | yasmine | 弱クロッグ（`kulog_light`） | 2988 | 硬直（派生元 `mukha_ng_langit_heavy`） | 無い（notes_tool＝派生元によりフレーム可変） | C-2 |
| 439 | C-2 | yasmine | 弱クロッグ（`kulog_light`） | 2988 | 全体（派生元 `mukha_ng_langit_heavy`） | 無い（notes_tool＝派生元によりフレーム可変） | C-2 |
| 440 | C-2 | yasmine | 弱クロッグ（`kulog_light`） | 2988 | ヒット時の有利（派生元 `mukha_ng_langit_heavy`） | 無い（notes_tool＝派生元によりフレーム可変） | C-2 |
| 441 | C-2 | yasmine | 弱クロッグ（`kulog_light`） | 2988 | ガード時の有利（派生元 `mukha_ng_langit_heavy`） | 無い（notes_tool＝派生元によりフレーム可変） | C-2 |
| 442 | C-2 | yasmine | 弱クロッグ（`kulog_light`） | 2988 | 発生（派生元 `mukha_ng_langit_od`） | 無い（notes_tool＝派生元によりフレーム可変） | C-2 |
| 443 | C-2 | yasmine | 弱クロッグ（`kulog_light`） | 2988 | 持続（派生元 `mukha_ng_langit_od`） | 無い（notes_tool＝派生元によりフレーム可変） | C-2 |
| 444 | C-2 | yasmine | 弱クロッグ（`kulog_light`） | 2988 | 硬直（派生元 `mukha_ng_langit_od`） | 無い（notes_tool＝派生元によりフレーム可変） | C-2 |
| 445 | C-2 | yasmine | 弱クロッグ（`kulog_light`） | 2988 | 全体（派生元 `mukha_ng_langit_od`） | 無い（notes_tool＝派生元によりフレーム可変） | C-2 |
| 446 | C-2 | yasmine | 弱クロッグ（`kulog_light`） | 2988 | ヒット時の有利（派生元 `mukha_ng_langit_od`） | 無い（notes_tool＝派生元によりフレーム可変） | C-2 |
| 447 | C-2 | yasmine | 弱クロッグ（`kulog_light`） | 2988 | ガード時の有利（派生元 `mukha_ng_langit_od`） | 無い（notes_tool＝派生元によりフレーム可変） | C-2 |
| 448 | C-2 | yasmine | 中クロッグ（`kulog_medium`） | 2989 | 発生（派生元 `mukha_ng_langit_light`） | 無い（notes_tool＝派生元によりフレーム可変） | C-2 |
| 449 | C-2 | yasmine | 中クロッグ（`kulog_medium`） | 2989 | 持続（派生元 `mukha_ng_langit_light`） | 無い（notes_tool＝派生元によりフレーム可変） | C-2 |
| 450 | C-2 | yasmine | 中クロッグ（`kulog_medium`） | 2989 | 硬直（派生元 `mukha_ng_langit_light`） | 無い（notes_tool＝派生元によりフレーム可変） | C-2 |
| 451 | C-2 | yasmine | 中クロッグ（`kulog_medium`） | 2989 | 全体（派生元 `mukha_ng_langit_light`） | 無い（notes_tool＝派生元によりフレーム可変） | C-2 |
| 452 | C-2 | yasmine | 中クロッグ（`kulog_medium`） | 2989 | ヒット時の有利（派生元 `mukha_ng_langit_light`） | 無い（notes_tool＝派生元によりフレーム可変） | C-2 |
| 453 | C-2 | yasmine | 中クロッグ（`kulog_medium`） | 2989 | ガード時の有利（派生元 `mukha_ng_langit_light`） | 無い（notes_tool＝派生元によりフレーム可変） | C-2 |
| 454 | C-2 | yasmine | 中クロッグ（`kulog_medium`） | 2989 | 発生（派生元 `mukha_ng_langit_medium`） | 無い（notes_tool＝派生元によりフレーム可変） | C-2 |
| 455 | C-2 | yasmine | 中クロッグ（`kulog_medium`） | 2989 | 持続（派生元 `mukha_ng_langit_medium`） | 無い（notes_tool＝派生元によりフレーム可変） | C-2 |
| 456 | C-2 | yasmine | 中クロッグ（`kulog_medium`） | 2989 | 硬直（派生元 `mukha_ng_langit_medium`） | 無い（notes_tool＝派生元によりフレーム可変） | C-2 |
| 457 | C-2 | yasmine | 中クロッグ（`kulog_medium`） | 2989 | 全体（派生元 `mukha_ng_langit_medium`） | 無い（notes_tool＝派生元によりフレーム可変） | C-2 |
| 458 | C-2 | yasmine | 中クロッグ（`kulog_medium`） | 2989 | ヒット時の有利（派生元 `mukha_ng_langit_medium`） | 無い（notes_tool＝派生元によりフレーム可変） | C-2 |
| 459 | C-2 | yasmine | 中クロッグ（`kulog_medium`） | 2989 | ガード時の有利（派生元 `mukha_ng_langit_medium`） | 無い（notes_tool＝派生元によりフレーム可変） | C-2 |
| 460 | C-2 | yasmine | 中クロッグ（`kulog_medium`） | 2989 | 発生（派生元 `mukha_ng_langit_heavy`） | 無い（notes_tool＝派生元によりフレーム可変） | C-2 |
| 461 | C-2 | yasmine | 中クロッグ（`kulog_medium`） | 2989 | 持続（派生元 `mukha_ng_langit_heavy`） | 無い（notes_tool＝派生元によりフレーム可変） | C-2 |
| 462 | C-2 | yasmine | 中クロッグ（`kulog_medium`） | 2989 | 硬直（派生元 `mukha_ng_langit_heavy`） | 無い（notes_tool＝派生元によりフレーム可変） | C-2 |
| 463 | C-2 | yasmine | 中クロッグ（`kulog_medium`） | 2989 | 全体（派生元 `mukha_ng_langit_heavy`） | 無い（notes_tool＝派生元によりフレーム可変） | C-2 |
| 464 | C-2 | yasmine | 中クロッグ（`kulog_medium`） | 2989 | ヒット時の有利（派生元 `mukha_ng_langit_heavy`） | 無い（notes_tool＝派生元によりフレーム可変） | C-2 |
| 465 | C-2 | yasmine | 中クロッグ（`kulog_medium`） | 2989 | ガード時の有利（派生元 `mukha_ng_langit_heavy`） | 無い（notes_tool＝派生元によりフレーム可変） | C-2 |
| 466 | C-2 | yasmine | 中クロッグ（`kulog_medium`） | 2989 | 発生（派生元 `mukha_ng_langit_od`） | 無い（notes_tool＝派生元によりフレーム可変） | C-2 |
| 467 | C-2 | yasmine | 中クロッグ（`kulog_medium`） | 2989 | 持続（派生元 `mukha_ng_langit_od`） | 無い（notes_tool＝派生元によりフレーム可変） | C-2 |
| 468 | C-2 | yasmine | 中クロッグ（`kulog_medium`） | 2989 | 硬直（派生元 `mukha_ng_langit_od`） | 無い（notes_tool＝派生元によりフレーム可変） | C-2 |
| 469 | C-2 | yasmine | 中クロッグ（`kulog_medium`） | 2989 | 全体（派生元 `mukha_ng_langit_od`） | 無い（notes_tool＝派生元によりフレーム可変） | C-2 |
| 470 | C-2 | yasmine | 中クロッグ（`kulog_medium`） | 2989 | ヒット時の有利（派生元 `mukha_ng_langit_od`） | 無い（notes_tool＝派生元によりフレーム可変） | C-2 |
| 471 | C-2 | yasmine | 中クロッグ（`kulog_medium`） | 2989 | ガード時の有利（派生元 `mukha_ng_langit_od`） | 無い（notes_tool＝派生元によりフレーム可変） | C-2 |
| 472 | C-2 | yasmine | 強クロッグ（`kulog_heavy`） | 2990 | 発生（派生元 `mukha_ng_langit_light`） | 無い（notes_tool＝派生元によりフレーム可変） | C-2 |
| 473 | C-2 | yasmine | 強クロッグ（`kulog_heavy`） | 2990 | 持続（派生元 `mukha_ng_langit_light`） | 無い（notes_tool＝派生元によりフレーム可変） | C-2 |
| 474 | C-2 | yasmine | 強クロッグ（`kulog_heavy`） | 2990 | 硬直（派生元 `mukha_ng_langit_light`） | 無い（notes_tool＝派生元によりフレーム可変） | C-2 |
| 475 | C-2 | yasmine | 強クロッグ（`kulog_heavy`） | 2990 | 全体（派生元 `mukha_ng_langit_light`） | 無い（notes_tool＝派生元によりフレーム可変） | C-2 |
| 476 | C-2 | yasmine | 強クロッグ（`kulog_heavy`） | 2990 | ヒット時の有利（派生元 `mukha_ng_langit_light`） | 無い（notes_tool＝派生元によりフレーム可変） | C-2 |
| 477 | C-2 | yasmine | 強クロッグ（`kulog_heavy`） | 2990 | ガード時の有利（派生元 `mukha_ng_langit_light`） | 無い（notes_tool＝派生元によりフレーム可変） | C-2 |
| 478 | C-2 | yasmine | 強クロッグ（`kulog_heavy`） | 2990 | 発生（派生元 `mukha_ng_langit_medium`） | 無い（notes_tool＝派生元によりフレーム可変） | C-2 |
| 479 | C-2 | yasmine | 強クロッグ（`kulog_heavy`） | 2990 | 持続（派生元 `mukha_ng_langit_medium`） | 無い（notes_tool＝派生元によりフレーム可変） | C-2 |
| 480 | C-2 | yasmine | 強クロッグ（`kulog_heavy`） | 2990 | 硬直（派生元 `mukha_ng_langit_medium`） | 無い（notes_tool＝派生元によりフレーム可変） | C-2 |
| 481 | C-2 | yasmine | 強クロッグ（`kulog_heavy`） | 2990 | 全体（派生元 `mukha_ng_langit_medium`） | 無い（notes_tool＝派生元によりフレーム可変） | C-2 |
| 482 | C-2 | yasmine | 強クロッグ（`kulog_heavy`） | 2990 | ヒット時の有利（派生元 `mukha_ng_langit_medium`） | 無い（notes_tool＝派生元によりフレーム可変） | C-2 |
| 483 | C-2 | yasmine | 強クロッグ（`kulog_heavy`） | 2990 | ガード時の有利（派生元 `mukha_ng_langit_medium`） | 無い（notes_tool＝派生元によりフレーム可変） | C-2 |
| 484 | C-2 | yasmine | 強クロッグ（`kulog_heavy`） | 2990 | 発生（派生元 `mukha_ng_langit_heavy`） | 無い（notes_tool＝派生元によりフレーム可変） | C-2 |
| 485 | C-2 | yasmine | 強クロッグ（`kulog_heavy`） | 2990 | 持続（派生元 `mukha_ng_langit_heavy`） | 無い（notes_tool＝派生元によりフレーム可変） | C-2 |
| 486 | C-2 | yasmine | 強クロッグ（`kulog_heavy`） | 2990 | 硬直（派生元 `mukha_ng_langit_heavy`） | 無い（notes_tool＝派生元によりフレーム可変） | C-2 |
| 487 | C-2 | yasmine | 強クロッグ（`kulog_heavy`） | 2990 | 全体（派生元 `mukha_ng_langit_heavy`） | 無い（notes_tool＝派生元によりフレーム可変） | C-2 |
| 488 | C-2 | yasmine | 強クロッグ（`kulog_heavy`） | 2990 | ヒット時の有利（派生元 `mukha_ng_langit_heavy`） | 無い（notes_tool＝派生元によりフレーム可変） | C-2 |
| 489 | C-2 | yasmine | 強クロッグ（`kulog_heavy`） | 2990 | ガード時の有利（派生元 `mukha_ng_langit_heavy`） | 無い（notes_tool＝派生元によりフレーム可変） | C-2 |
| 490 | C-2 | yasmine | 強クロッグ（`kulog_heavy`） | 2990 | 発生（派生元 `mukha_ng_langit_od`） | 無い（notes_tool＝派生元によりフレーム可変） | C-2 |
| 491 | C-2 | yasmine | 強クロッグ（`kulog_heavy`） | 2990 | 持続（派生元 `mukha_ng_langit_od`） | 無い（notes_tool＝派生元によりフレーム可変） | C-2 |
| 492 | C-2 | yasmine | 強クロッグ（`kulog_heavy`） | 2990 | 硬直（派生元 `mukha_ng_langit_od`） | 無い（notes_tool＝派生元によりフレーム可変） | C-2 |
| 493 | C-2 | yasmine | 強クロッグ（`kulog_heavy`） | 2990 | 全体（派生元 `mukha_ng_langit_od`） | 無い（notes_tool＝派生元によりフレーム可変） | C-2 |
| 494 | C-2 | yasmine | 強クロッグ（`kulog_heavy`） | 2990 | ヒット時の有利（派生元 `mukha_ng_langit_od`） | 無い（notes_tool＝派生元によりフレーム可変） | C-2 |
| 495 | C-2 | yasmine | 強クロッグ（`kulog_heavy`） | 2990 | ガード時の有利（派生元 `mukha_ng_langit_od`） | 無い（notes_tool＝派生元によりフレーム可変） | C-2 |
| 496 | C-2 | yasmine | ODクロッグ（`kulog_od`） | 2991 | 発生（派生元 `mukha_ng_langit_light`） | 無い（notes_tool＝派生元によりフレーム可変） | C-2 |
| 497 | C-2 | yasmine | ODクロッグ（`kulog_od`） | 2991 | 持続（派生元 `mukha_ng_langit_light`） | 無い（notes_tool＝派生元によりフレーム可変） | C-2 |
| 498 | C-2 | yasmine | ODクロッグ（`kulog_od`） | 2991 | 硬直（派生元 `mukha_ng_langit_light`） | 無い（notes_tool＝派生元によりフレーム可変） | C-2 |
| 499 | C-2 | yasmine | ODクロッグ（`kulog_od`） | 2991 | 全体（派生元 `mukha_ng_langit_light`） | 無い（notes_tool＝派生元によりフレーム可変） | C-2 |
| 500 | C-2 | yasmine | ODクロッグ（`kulog_od`） | 2991 | ヒット時の有利（派生元 `mukha_ng_langit_light`） | 無い（notes_tool＝派生元によりフレーム可変） | C-2 |
| 501 | C-2 | yasmine | ODクロッグ（`kulog_od`） | 2991 | ガード時の有利（派生元 `mukha_ng_langit_light`） | 無い（notes_tool＝派生元によりフレーム可変） | C-2 |
| 502 | C-2 | yasmine | ODクロッグ（`kulog_od`） | 2991 | 発生（派生元 `mukha_ng_langit_medium`） | 無い（notes_tool＝派生元によりフレーム可変） | C-2 |
| 503 | C-2 | yasmine | ODクロッグ（`kulog_od`） | 2991 | 持続（派生元 `mukha_ng_langit_medium`） | 無い（notes_tool＝派生元によりフレーム可変） | C-2 |
| 504 | C-2 | yasmine | ODクロッグ（`kulog_od`） | 2991 | 硬直（派生元 `mukha_ng_langit_medium`） | 無い（notes_tool＝派生元によりフレーム可変） | C-2 |
| 505 | C-2 | yasmine | ODクロッグ（`kulog_od`） | 2991 | 全体（派生元 `mukha_ng_langit_medium`） | 無い（notes_tool＝派生元によりフレーム可変） | C-2 |
| 506 | C-2 | yasmine | ODクロッグ（`kulog_od`） | 2991 | ヒット時の有利（派生元 `mukha_ng_langit_medium`） | 無い（notes_tool＝派生元によりフレーム可変） | C-2 |
| 507 | C-2 | yasmine | ODクロッグ（`kulog_od`） | 2991 | ガード時の有利（派生元 `mukha_ng_langit_medium`） | 無い（notes_tool＝派生元によりフレーム可変） | C-2 |
| 508 | C-2 | yasmine | ODクロッグ（`kulog_od`） | 2991 | 発生（派生元 `mukha_ng_langit_heavy`） | 無い（notes_tool＝派生元によりフレーム可変） | C-2 |
| 509 | C-2 | yasmine | ODクロッグ（`kulog_od`） | 2991 | 持続（派生元 `mukha_ng_langit_heavy`） | 無い（notes_tool＝派生元によりフレーム可変） | C-2 |
| 510 | C-2 | yasmine | ODクロッグ（`kulog_od`） | 2991 | 硬直（派生元 `mukha_ng_langit_heavy`） | 無い（notes_tool＝派生元によりフレーム可変） | C-2 |
| 511 | C-2 | yasmine | ODクロッグ（`kulog_od`） | 2991 | 全体（派生元 `mukha_ng_langit_heavy`） | 無い（notes_tool＝派生元によりフレーム可変） | C-2 |
| 512 | C-2 | yasmine | ODクロッグ（`kulog_od`） | 2991 | ヒット時の有利（派生元 `mukha_ng_langit_heavy`） | 無い（notes_tool＝派生元によりフレーム可変） | C-2 |
| 513 | C-2 | yasmine | ODクロッグ（`kulog_od`） | 2991 | ガード時の有利（派生元 `mukha_ng_langit_heavy`） | 無い（notes_tool＝派生元によりフレーム可変） | C-2 |
| 514 | C-2 | yasmine | ODクロッグ（`kulog_od`） | 2991 | 発生（派生元 `mukha_ng_langit_od`） | 無い（notes_tool＝派生元によりフレーム可変） | C-2 |
| 515 | C-2 | yasmine | ODクロッグ（`kulog_od`） | 2991 | 持続（派生元 `mukha_ng_langit_od`） | 無い（notes_tool＝派生元によりフレーム可変） | C-2 |
| 516 | C-2 | yasmine | ODクロッグ（`kulog_od`） | 2991 | 硬直（派生元 `mukha_ng_langit_od`） | 無い（notes_tool＝派生元によりフレーム可変） | C-2 |
| 517 | C-2 | yasmine | ODクロッグ（`kulog_od`） | 2991 | 全体（派生元 `mukha_ng_langit_od`） | 無い（notes_tool＝派生元によりフレーム可変） | C-2 |
| 518 | C-2 | yasmine | ODクロッグ（`kulog_od`） | 2991 | ヒット時の有利（派生元 `mukha_ng_langit_od`） | 無い（notes_tool＝派生元によりフレーム可変） | C-2 |
| 519 | C-2 | yasmine | ODクロッグ（`kulog_od`） | 2991 | ガード時の有利（派生元 `mukha_ng_langit_od`） | 無い（notes_tool＝派生元によりフレーム可変） | C-2 |
| 520 | C-2 | chun_li | 蘭華（`orchid_palm`） | 2469 | 全体（構えを継続した場合） | 無い（notes_tool＝構え継続した場合のフレームは複雑なので申し送り） | C-2 |
| 521 | C-2 | chun_li | 這蛇突（`snake_strike`） | 2470 | 全体（構えを継続した場合） | 無い（notes_tool＝構え継続した場合のフレームは複雑なので申し送り） | C-2 |
| 522 | C-2 | chun_li | 蓮掌（`lotus_fist`） | 2471 | 全体（構えを継続した場合） | 無い（notes_tool＝構え継続した場合のフレームは複雑なので申し送り） | C-2 |
| 523 | C-2 | chun_li | 前突（`forward_strike`） | 2472 | 全体（構えを継続した場合） | 無い（notes_tool＝構え継続した場合のフレームは複雑なので申し送り） | C-2 |
| 524 | C-2 | chun_li | 仙風（`senpu_kick`） | 2473 | 全体（構えを継続した場合） | 無い（notes_tool＝構え継続した場合のフレームは複雑なので申し送り） | C-2 |
| 525 | C-2 | chun_li | 天空脚（`tenku_kick`） | 2474 | 全体（構えを継続した場合） | 無い（notes_tool＝構え継続した場合のフレームは複雑なので申し送り） | C-2 |
| 526 | C-2 | alex | パームコンタクト（`palm_jab`） | 2152 | 全体（ブレイカー・スタンスを解除しない場合） | 無い（notes_tool＝解除をしないと構えが継続するので本来はより複雑だが扱わない） | C-2 |
| 527 | C-2 | alex | スイープコンビネーション(単発)（`sweep_combination_1hit`） | 2158 | 全体（ブレイカー・スタンスを解除しない場合） | 無い（notes_tool＝解除をしないと構えが継続するので本来はより複雑だが扱わない） | C-2 |
| 528 | C-2 | alex | スイープコンビネーション（`sweep_combination`） | 2159 | 全体（ブレイカー・スタンスを解除しない場合） | 無い（notes_tool＝解除をしないと構えが継続するので本来はより複雑だが扱わない） | C-2 |

## 付録 B `d1.py` の全文

```python
# D-1 の表(1 行 1 値)を作る。読むだけ: 使い捨て DB(argv[1]) と character_data/*.csv(argv[2])。
import sqlite3,sys,csv,glob,os,json,collections
db=sqlite3.connect(sys.argv[1]); cd=sys.argv[2]
name={}
for f in sorted(glob.glob(os.path.join(cd,'*.csv'))):
    for r in csv.DictReader(open(f,encoding='utf-8')): name[(r['character_code'],r['move_code'])]=r['name_ja']
chars=[r[0] for r in db.execute("select code from characters order by code")]
mv={}
for cid,ch,mid,code,cat in db.execute("select c.id,c.code,m.id,m.code,m.category from moves m join characters c on c.id=m.character_id"):
    mv[(ch,code)]=mid
par=collections.defaultdict(list)
for c,p in db.execute("select child_move_id,parent_move_id from move_derivations"): par[c].append(p)
idcode={v:k[1] for k,v in mv.items()}
rows=[]
def add(g,ch,code,item,state,src):
    mid=mv.get((ch,code),'') if code else ''
    nm=name.get((ch,code),'') if code else ''
    rows.append((g,ch,(f"{nm}（`{code}`）" if code else "（技の行なし）"),str(mid),item,state,src))
# ① 1 行
add("①","（全キャラ共通）",None,"必殺技をラッシュから出したときの発生 ・全体の加算（通常技 ・特殊技のラッシュ版の +11F と同じか）","無い（special 起点の rush_variant 0 行）","A-1")
# ③-1 弱攻撃 = chain_cancel_total 非 NULL の行
for ch,code in db.execute("select c.code,m.code from moves m join characters c on c.id=m.character_id where m.chain_cancel_total is not null order by c.code,m.id"):
    add("③-1",ch,code,"ラッシュへキャンセルできる最も早いフレーム（技の始動から数える）","無い","B-1 ③(1)")
for ch in chars:
    add("③-2",ch,None,"キャンセルラッシュの始動から、次の技を最速で入力できるまでのフレーム（ラッシュ分）","無い（生ラッシュ分は一律 +11F で在る＝別の起点）","B-1 ③(2)")
for ch in chars:
    for side in ("ガード","ヒット"):
        add("③-3",ch,None,f"キャンセルラッシュから出した技の有利の加算（{side}）","無い（生ラッシュ版は一律 +4F で在る）","B-1 ③(3)")
for ch in chars:
    for code in ("jump_forward","jump_neutral","jump_back","dash_forward","dash_back"):
        add("④",ch,code,"ラッシュの始動から最速でこの動作を出し、動作が終わるまでの全体","無い（動作単独の全体は在る）","B-1 ④(1)(2)")
# C-1 出所が不確かなジャンプ攻撃の全体
for ch,code,tot,jt in db.execute("select c.code,m.code,m.total,j.total from moves m join characters c on c.id=m.character_id join moves j on j.character_id=m.character_id and j.code='jump_forward' where m.category='normal' and m.is_aerial=1 and m.total-j.total!=3 and m.code not like '%holding%' order by c.code,m.id"):
    add("C-1",ch,code,f"全体（今の値 {tot}F・前ジャンプ {jt}F との差 {tot-jt}F）","出所が不確か（他キャラは差 +3F）","C-1")
# C-2
def blank_cols(ch,code):
    r=db.execute("select startup,active,recovery,total,on_hit,on_block from moves where id=?",(mv[(ch,code)],)).fetchone()
    return [n for n,v in zip(("発生","持続","硬直","全体","ヒット時の有利","ガード時の有利"),r) if v is None]
for code in ("prowler_stance",):
    for c in blank_cols("alex",code)[:4]: add("C-2","alex",code,c,"無い（notes_tool＝全体等の概念がない・発生も計測できない）","C-2")
for code in ("lynx_whirl_light","lynx_whirl_medium","lynx_whirl_heavy","lynx_whirl_od","lynx_whirl_spinning_scythe_light","lynx_whirl_spinning_scythe_medium","lynx_whirl_spinning_scythe_heavy","lynx_whirl_od_spinning_scythe_light","lynx_whirl_od_spinning_scythe_medium","lynx_whirl_od_spinning_scythe_heavy"):
    for c in blank_cols("elena",code): add("C-2","elena",code,c,"無い","C-2")
mukha=["mukha_ng_langit_light","mukha_ng_langit_medium","mukha_ng_langit_heavy","mukha_ng_langit_od"]
for code in ("kulog_light","kulog_medium","kulog_heavy","kulog_od"):
    ps=[idcode[p] for p in par[mv[("yasmine",code)]]] or mukha
    for p in ps:
        for c in blank_cols("yasmine",code): add("C-2","yasmine",code,f"{c}（派生元 `{p}`）","無い（notes_tool＝派生元によりフレーム可変）","C-2")
for code in ("orchid_palm","snake_strike","lotus_fist","forward_strike","senpu_kick","tenku_kick"):
    add("C-2","chun_li",code,"全体（構えを継続した場合）","無い（notes_tool＝構え継続した場合のフレームは複雑なので申し送り）","C-2")
for code in ("palm_jab","sweep_combination_1hit","sweep_combination"):
    add("C-2","alex",code,"全体（ブレイカー・スタンスを解除しない場合）","無い（notes_tool＝解除をしないと構えが継続するので本来はより複雑だが扱わない）","C-2")
cnt=collections.Counter(r[0] for r in rows)
print("<!-- counts", dict(cnt), "total", len(rows), "-->")
print("| # | 群 | キャラ | 技（表記 ・code） | 技の id | 測る項目 | 今の状態 | 根拠 |")
print("|---|---|---|---|---|---|---|---|")
for i,r in enumerate(rows,1): print(f"| {i} | "+" | ".join(r)+" |")
```

---

*以上、M54-RESEARCH-02 調査報告。配置 `docs/progress/M54-RESEARCH-02-report.md`。*
