# M54-RESEARCH-03 調査報告: 派生元の行が無い派生技と、aki ・ダルシムのジャンプ攻撃の全体を 1 行ずつ判別する

| 項目 | 内容 |
|------|------|
| 指示書 | `docs/instructions/M54-RESEARCH-03-derived-moves-without-parent.md` v1.0.0 |
| 種別 | 調査報告（read-only ・judgement-free。判別は指示書 §0.3 が許す 3 区分だけ） |
| 実施 | 製造担当 Claude Code（クラウドセッション ・自動モード〔開発者の選択〕・ブランチ `claude/hopeful-franklin-7q0bk1`〔既存の claude/ ブランチ。作成はしていない〕）／ 2026-11-29 |
| 基準 commit | `49ffde0fbbbcab859da8da44edf340d4ce5a7b7c`（`Merge pull request #529`・2026-11-29 23:12 +0900） |
| 変更したファイル | 本報告 ＋ `docs/progress/progress-log.md` への索引行の追記だけ（指示書 §0.2 の例外 2 件） |
| 確かめた手段 | 使い捨ての DB（scratchpad。dev の DB ・E2E の DB は使っていない）でアプリを起動し（ポート 47391・全マイグレ 000001〜000016 を自動適用）、SELECT で数え、提案の API を叩いた。候補集合は常設の測定ハーネス `TestCanary_SetplayProjection` で採った（§1） |

## 0. 要旨（5 行以内）

- A-1：rush_variant ・system 以外で「`startup_basis=through` かつ親の行が無い」行は 47 行 ・13 キャラ（`M54-RESEARCH-02` と同数。指示書の「15 キャラ」は列挙が 13 キャラ）。「unknown かつ親の行が無い」行は system を除いて 39 行 ・15 キャラ（system を含めると 359 行）。
- A-2 through の 47 行＝誤り 46 ・判別できない 1 ・正しい 0。誤りのうち 37 行は付けるべき親が文書で一意、9 行は「ジャンプが親」までは文書で分かるがどのジャンプかが書かれていない（§5 で問う）。DES-003 §3.20 は「ジャンプ前提の必殺技 ・特殊技（②）は `jump_*` を親にする」と定め、既に 73 行がジャンプを親に持つ。ジャンプ起点の通し値の技を「親を持たないのが正しい」とする根拠は文書に見つからなかった。
- A-2 unknown の 39 行＝正しい 20 ・誤り 4 ・判別できない 15。値が入っていて提案に出るのは 2 行だけ（guile `sonic_break_od` ・jamie `drink_level_4_senei_kick`。どちらも繋ぎ）。
- A-3：through の誤り 46 行は、どれも単独入力不可にならず、親の行を前に付けずに提案へ出る（KA 60 ・100 の API で、46 行中 44 行が返った提案に出た。どちらの KA でも出なかったのは lily の SA2 と rashid `wall_jump` の 2 行）。B：aki 6 行の全体 46 は notes「48」と合わず、dhalsim 6 行の 74 は他キャラの「前ジャンプ ＋3」なら 76。どちらも本リポジトリでは確かめられない（公式 dist はこの環境に無い）。
- C：誤りの行を直すと赤になる常設テストが 1 本ある（`TestRun_M3007_NoResurrectedOldCode` は guile `sonic_cross_2_meter_od` の親が 0 対であることを固定している）。`M54-04` の 584 行に 47 行は 1 行も入らない。ただし親の候補 11 行は `M54-04` の対象である。

## 1. 調べ方

### 1.1 基準と環境

- 基準 commit＝`49ffde0`（上の表）。作業ツリーは調査の前後で、本報告 ・progress-log の追記以外に差分なし。
- 使い捨てのスタック：scratchpad に `go build` したバイナリと設定 ・DB を置き、ポート 47391 でバックエンドだけを起動した（`M54-RESEARCH-02` と同じ形）。画面は回していない。
- 公式データ抜粋（`combomgr-importer/dist`・`../combomgr-importer/dist`）はこの環境に無い（`ls` が失敗）。⇒ 公式の値との突き合わせは確認不能。

### 1.2 使ったコマンド（逐語。主なもの）

```bash
S=/tmp/claude-0/-home-user-combomgr/4ed13739-e90f-5f22-abd8-993f764e61b1/scratchpad
go build -o $S/tp ./cmd/tacpendium
cp config.toml.example $S/run/cfg.toml
TACPENDIUM_DB_PATH=$S/run/rs.db TACPENDIUM_CONFIG_PATH=$S/run/cfg.toml TACPENDIUM_PORT=47391 TACPENDIUM_NO_BROWSER=1 nohup $S/tp > $S/run/server.log 2>&1 &
Q="python3 -I $S/scripts/q.py $S/run/rs.db"

# A-1 数え
$Q "select c.code,count(*) from moves m join characters c on c.id=m.character_id where m.category<>'rush_variant' and m.startup_basis='through' and m.id not in (select child_move_id from move_derivations) group by 1 order by 1"
$Q "select category,count(*) from moves m where m.category<>'rush_variant' and m.startup_basis='unknown' and m.id not in (select child_move_id from move_derivations) group by 1"
$Q "select count(distinct d.child_move_id) from move_derivations d join moves p on p.id=d.parent_move_id where p.code like 'jump_%'"

# A-2 1 行ずつ ・同じ系統の行の親
python3 -I $S/scripts/a2.py $S/run/rs.db character_data through
python3 -I $S/scripts/a2.py $S/run/rs.db character_data unknown
python3 -I $S/scripts/fam.py $S/run/rs.db cammy hooligan cannon_strike fatal_leg silent_step reverse_edge   # 他キャラも同様

# A-3 候補集合（本番と同じ関数 ProjectCandidates を呼ぶ常設ハーネス。ファイルは変えない）
CANARY_SETPLAY_OUT=$S/canary.txt go test -count=1 ./internal/infra/migration/ -run TestCanary_SetplayProjection
# A-3 提案の API（13 キャラ × KA 60 ・100 で仮登録のコンボを作り、種別 4 つで叩いた）
curl -s -X POST $B/combos -H 'Content-Type: application/json' -d '{"characterId":<id>,"isDraft":true,"position":"mid_screen","memo":"rsch03","knockdownAdvantage":<KA>,"steps":[{"stepOrder":1,"modifiers":{"type":"parry_drive_rush"}}]}'
python3 -I $S/scripts/a3.py "$B/combos/<combo>/setplay-suggestions?mode=meaty&limit=3000&target_types=normal,unique,special,special_projectile" <code ...>

# C-1（ファイルは変えない）
go test -count=1 ./internal/infra/migration/ -run 'TestRun_M3007_NoResurrectedOldCode|TestRun_M4305_JumpChildrenAreClassified|TestRun_M1403f_JumpNormalsHaveNoParent|TestM1905'
go test -count=1 ./internal/service/setplay/
```

- 候補集合の射影は 4545 行、末尾 `sha256 f82d4dc8107c5d97adcc1edf593b2ecae88f4ab68bfbe6b0b23f450383bfedf9`。
- テストは 2 パッケージとも `ok`（`internal/infra/migration` 2.145s ・`internal/service/setplay` 12.550s）。

### 1.3 一時のスクリプトの全文（置き場は scratchpad。リポジトリには置いていない）

```python
### q.py
import sqlite3,sys
db=sqlite3.connect(sys.argv[1])
for row in db.execute(sys.argv[2]): print("|".join("" if v is None else str(v) for v in row))

### a2.py
# A-2: basis=argv[3] かつ move_derivations に親の行が無い行（rush_variant ・system を除く）を 1 行ずつ出す。
# 読むだけ: 使い捨て DB(argv[1]) と character_data/*.csv(argv[2])。
import sqlite3,sys,csv,glob,os,re
db=sqlite3.connect(sys.argv[1]); cdir=sys.argv[2]; basis=sys.argv[3]
C={}
for p in glob.glob(os.path.join(cdir,'*.csv')):
    for r in csv.DictReader(open(p,encoding='utf-8')): C[(r['character_code'],r['move_code'])]=r
par={};kids={}
for c,p in db.execute("select child_move_id,parent_move_id from move_derivations"):
    par.setdefault(c,[]).append(p); kids.setdefault(p,[]).append(c)
code={i:c for i,c in db.execute("select id,code from moves")}
rows=db.execute("""select m.id,c.code,m.code,m.category,m.startup,m.active,m.recovery,m.total,m.on_hit,m.on_block,m.is_derived,m.is_aerial,m.fastest_unreachable,m.character_id
 from moves m join characters c on c.id=m.character_id where m.category not in ('rush_variant','system') and m.startup_basis=? order by c.code,m.id""",(basis,)).fetchall()
f=lambda v:"" if v is None else str(v)
n=0
for r in rows:
    if r[0] in par: continue
    n+=1
    cs=C.get((r[1],r[2]),{})
    print(f"#{n}\t{r[1]}\t{r[2]}\t{cs.get('name_ja','')}\t{r[3]}\t"+"/".join(f(x) for x in r[4:8])+f"\thit={f(r[8])} blk={f(r[9])}\tder={r[10]} aer={r[11]} fu={r[12]} id={r[0]}")
    print(f"   cmd={cs.get('command','')} | cond={cs.get('condition_ja','')}")
    print(f"   NT={cs.get('notes_tool','')}")
    print(f"   N={cs.get('notes','')}")
    if r[0] in kids: print("   KIDS="+",".join(code[k] for k in kids[r[0]]))
print("count",n)

### fam.py
# 同じ系統の行（code に部分一致）と、その親 ・basis ・値を出す。読むだけ。
import sqlite3,sys
db=sqlite3.connect(sys.argv[1]); ch=sys.argv[2]; pats=sys.argv[3:]
cid=db.execute("select id from characters where code=?",(ch,)).fetchone()[0]
par={}
for c,p in db.execute("select child_move_id,parent_move_id from move_derivations"): par.setdefault(c,[]).append(p)
code={i:c for i,c in db.execute("select id,code from moves")}
f=lambda v:"" if v is None else str(v)
for r in db.execute("select id,code,category,startup,active,recovery,total,startup_basis,is_derived,on_hit,on_block from moves where character_id=? and category<>'rush_variant' order by id",(cid,)):
    if any(p in r[1] for p in pats):
        print(f"{r[1]}|{r[2]}|{'/'.join(f(x) for x in r[3:7])}|{r[7]}|der={r[8]}|h={f(r[9])} b={f(r[10])}|parents="+",".join(code[p] for p in par.get(r[0],[])))

### a3.py
# A-3: 使い捨てスタックで、対象の行が提案の繋ぎ(f) ・当てる技(t)に出るかを数え、例を 1 つ逐語で出す。読むだけ（GET）。
import json,sys,urllib.request
url=sys.argv[1]; codes=sys.argv[2:]
d=json.load(urllib.request.urlopen(url))
items=d.get('items',[])
print(f"  totalFound={d.get('totalFound')} items={len(items)} truncated={d.get('truncated')}")
for c in codes:
    for role in ('filler','target'):
        hit=[it for it in items if any(s['code']==c and s['role']==role for s in it['steps'])]
        if hit:
            ex=" ".join(f"{s['code']}({s['role'][0]})" for s in hit[0]['steps'])
            print(f"  {c} as {role}: {len(hit)} rows  e.g. {ex}")
        else:
            print(f"  {c} as {role}: 0 rows")
```

## 2. A 派生元の行が無い派生技（全数 ・1 行ずつの表）

### 2.0 判別の前提（コードと文書から読んだ事実）

- 親の行の効き方（`internal/service/setplay/service.go`）：
  - `isSoloUnavailable`（:314）は「親あり かつ basis が standalone ・unknown」のときだけ真。through の行は、親があっても無くても単独入力不可にならない。
  - `newParentResolver`（:940-983）は through の行にだけ、親（code 昇順の先頭）を「表記用の親」（role `parent`・計上 0）として前に付ける。
  - ⇒ through の行に親が無いと、提案の費用（S）は変わらず、表記から親が落ちる（「奮迅脚」「前ジャンプ」「ムカ・ン・ランギット」無しで出る）。unknown の行に親が無いと、値があれば単独の繋ぎに入る。
- 親を付ける対象の線引き（`docs/design/03-data-model.md` §3.20 の注記。`CHANGE-154`・`M43-03` as-built）：「① 通常ジャンプ攻撃は親を付けない ／ ② ジャンプ前提の必殺技 ・特殊技は `jump_*` を親にする ／ ③ キャラ固有のジャンプする技から出る技はその技を親にする」。② のどのジャンプを付けるかは notes_tool の記述により、記述が無い技は開発者が決める。
- 今の DB で `jump_*` を親に持つ子は 73 行。through で親がジャンプの行に akuma `tenmaku_blade_kick`（notes_tool「前ジャンプから。最速でも当たる」・親 `jump_forward`）・cammy `cannon_strike_*`・blanka `lightning_beast_*_aerial_rolling_attack`（親 3 ジャンプ）・lily `windclad_condor_dive`（親 垂直 ・前）がある。
- ターゲットコンボは 132 行中 127 行が親を持たない（親を持つのは jamie の酔いレベル 4 系 4 行 ・dee_jay `funky_dance` の 5 行）。command が `p_h chain p_h` の形で前段を持つ。
- 親の候補の一次の根拠として、CSV の notes_tool のほか `docs/progress/phase3/M19-04b-manual-input-list-thirdwave.md`（開発者が basis を記入した表。以下「記入表」）の備考を使った。

### 2.1 A-1 全数

| 集合 | 行数 | キャラ別 |
|---|---|---|
| through かつ親の行なし（rush_variant ・system を除く） | **47** | akuma 4 ・blanka 4 ・cammy 9 ・chun_li 6 ・dee_jay 1 ・ed 4 ・guile 1 ・ken 6 ・lily 1 ・mai 2 ・manon 4 ・rashid 4 ・yasmine 1（13 キャラ） |
| unknown かつ親の行なし（rush_variant ・system を除く） | **39** | special 27 ・target_combo 8 ・unique 4。akuma 4 ・alex 3 ・blanka 10 ・cammy 5 ・chun_li 1 ・dee_jay 2 ・elena 3 ・guile 1 ・ingrid 1 ・jamie 1 ・lily 1 ・m_bison 2 ・marisa 3 ・rashid 1 ・yasmine 1（ここまで 15 キャラ・39 行） |
| （参考）unknown かつ親なしの system | 320 | 全 32 キャラ × 10（移動 ・ドライブ系の system 行） |

- `M54-RESEARCH-02` §7-2 の 47 行 ・キャラ別の内訳と一致する。指示書 §1.1 の「15 キャラ」は、列挙が 13 キャラである。
- `DES-003` §3.20 の注記「親の登録が無い through の行＝47 行（2026-09-30）」とも数は同じ（同じ行の集合かは、当時の一覧が無く確かめていない）。

### 2.2 A-2 through の 47 行

列：値＝発生/持続/硬直/全体。「同系」＝同じ技の他の強度 ・OD ・状態版の親の有無（`fam.py`）。判別＝誤り（親の行が要る）／正しい（親を持たないのが正しい）／判別できない。

| # | キャラ | code | name_ja | category | 値 | notes_tool ／ 記入表 | 同系の親 | 判別 | 根拠 | 付けるべき親の候補 |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | akuma | `zanku_hadoken_light` | 弱斬空波動拳 | special | 25/35/0/59 | 「前ジャンプから。…」 | 同名の 4 行とも親なし。同キャラ `tenmaku_blade_kick`（notes「前ジャンプから」）は親 `jump_forward` | 誤り | DES-003 §3.20 ②。notes が前ジャンプを名指し | `jump_forward` |
| 2 | akuma | `zanku_hadoken_medium` | 中斬空波動拳 | special | 25/35/0/59 | 同上 | 同上 | 誤り | 同上 | `jump_forward` |
| 3 | akuma | `zanku_hadoken_heavy` | 強斬空波動拳 | special | 25/35/0/59 | 同上 | 同上 | 誤り | 同上 | `jump_forward` |
| 4 | akuma | `zanku_hadoken_od` | OD斬空波動拳 | special | 18/48/1/66 | 「前か垂直ジャンプから。ジャンプ種別はフレームに影響しない。…」 | 同上 | 誤り | 同上 | `jump_forward` ・`jump_neutral` |
| 5 | blanka | `aerial_rolling_attack_light` | 弱エリアルローリング | special | 22/4/17/42 | 「後方、垂直、前方ジャンプから派生。…」 | 状態版 `lightning_beast_light_aerial_rolling_attack`（同値）は親 3 ジャンプ | 誤り | DES-003 §3.20 ②。notes が 3 方向を名指し | `jump_neutral` ・`jump_forward` ・`jump_back` |
| 6 | blanka | `aerial_rolling_attack_medium` | 中エリアルローリング | special | 22/4/17/42 | 同上 | 同上 | 誤り | 同上 | 同上 |
| 7 | blanka | `aerial_rolling_attack_heavy` | 強エリアルローリング | special | 22/5/17/43 | 同上 | 同上 | 誤り | 同上 | 同上 |
| 8 | blanka | `aerial_rolling_attack_od` | ODエリアルローリング | special | 22/4/15/40 | 同上 | 同上 | 誤り | 同上 | 同上 |
| 9 | cammy | `cannon_strike_light_od_hooligan_combination_od` | ODキャノンストライク(弱ODフーリガン派生) | special | 33/9/12/53 | 「弱中同時押しフーリガンから。…」 | 無印の `cannon_strike_*_hooligan_combination` 3 行は親＝同じ強度の `hooligan_combination_*` | 誤り | notes ・name_ja が派生元を名指し。OD のフーリガンの行は `hooligan_combination_od` の 1 行だけ | `hooligan_combination_od` |
| 10 | cammy | `cannon_strike_medium_od_hooligan_combination_od` | ODキャノンストライク(中ODフーリガン派生) | special | 33/7/12/51 | 「弱強同時押しフーリガンから。…」 | 同上 | 誤り | 同上 | `hooligan_combination_od` |
| 11 | cammy | `cannon_strike_heavy_od_hooligan_combination_od` | ODキャノンストライク(強ODフーリガン派生) | special | 33/6/12/50 | 「中強同時押しフーリガンから。…」 | 同上 | 誤り | 同上 | `hooligan_combination_od` |
| 12 | cammy | `fatal_leg_twister_light_od_hooligan_combination` | フェイタルレッグツイスター(弱ODフーリガンコンビネーション派生) | special | 30/3/37/69 | （空） | 無印 `fatal_leg_twister_light` は親 `hooligan_combination_light` | 誤り | name_ja が派生元を名指し | `hooligan_combination_od` |
| 13 | cammy | `fatal_leg_twister_medium_od_hooligan_combination` | 同(中OD…派生) | special | 30/3/35/67 | （空） | 同上（medium） | 誤り | 同上 | `hooligan_combination_od` |
| 14 | cammy | `fatal_leg_twister_heavy_od_hooligan_combination` | 同(強OD…派生) | special | 30/3/32/64 | （空） | 同上（heavy） | 誤り | 同上 | `hooligan_combination_od` |
| 15 | cammy | `silent_step_light_od_hooligan_combination_od` | ODサイレントステップ(弱ODフーリガン派生) | special | 1/39/0/39 | （空） | 無印 `silent_step_*` は親＝同じ強度のフーリガン。本行は `reverse_edge_od` の親である | 誤り | name_ja が派生元を名指し | `hooligan_combination_od` |
| 16 | cammy | `silent_step_medium_od_hooligan_combination_od` | ODサイレントステップ(中ODフーリガン派生) | special | 1/38/0/38 | （空） | 同上 | 誤り | 同上 | `hooligan_combination_od` |
| 17 | cammy | `silent_step_heavy_od_hooligan_combination_od` | ODサイレントステップ(強ODフーリガン派生) | special | 1/37/0/37 | （空） | 同上 | 誤り | 同上 | `hooligan_combination_od` |
| 18 | chun_li | `yoso_kick` | 鷹爪脚 | unique | 7/11/32/49 | 「ジャンプから最速で出して当たる。…」 | — | 誤り | DES-003 §3.20 ②（ジャンプ前提の特殊技）。どのジャンプかは notes に無い | `jump_*`（方向は §5 Q1） |
| 19 | chun_li | `wall_jump` | 三角飛び | unique | 32/40/0/71 | （空。記入表にも行なし） | 同名の rashid `wall_jump` は記入表「前か後ろジャンプから」 | 判別できない | 本行の出し方の記述が見つからない。`is_derived=0`（rashid の同名行は 1） | （§5 Q10） |
| 20 | chun_li | `aerial_hundred_lightning_kicks_light` | 弱空中百裂脚 | special | 19/14/21/53 | 「ジャンプからのthrough。…」 | 同名の 4 行とも親なし | 誤り | DES-003 §3.20 ②。方向は notes に無い | `jump_*`（方向は §5 Q2） |
| 21 | chun_li | `aerial_hundred_lightning_kicks_medium` | 中空中百裂脚 | special | 21/21/23/64 | 同上 | 同上 | 誤り | 同上 | `jump_*`（§5 Q3） |
| 22 | chun_li | `aerial_hundred_lightning_kicks_heavy` | 強空中百裂脚 | special | 23/24/28/74 | 同上 | 同上 | 誤り | 同上 | `jump_*`（§5 Q4） |
| 23 | chun_li | `aerial_hundred_lightning_kicks_od` | OD空中百裂脚 | special | 15/26/20/60 | 同上 | 同上 | 誤り | 同上 | `jump_*`（§5 Q5） |
| 24 | dee_jay | `knee_shot` | ニーショット | unique | 16/23/3/41 | 「ジャンプから派生。…空中から出して即当たる系統の特殊技。豪鬼の空刃系列。」 | 名指しの akuma `tenmaku_blade_kick` は親 `jump_forward` | 誤り | DES-003 §3.20 ②。方向は notes に無い | `jump_*`（§5 Q6） |
| 25 | ed | `psycho_shoot_light` | 弱サイコシュート | special | 33/31/0/63 | 「サイコスパーク派生」 | 同名の 4 行とも親なし | 誤り | notes が派生元を名指し | `psycho_spark` |
| 26 | ed | `psycho_shoot_medium` | 中サイコシュート | special | 33/31/0/63 | 同上 | 同上 | 誤り | 同上 | `psycho_spark` |
| 27 | ed | `psycho_shoot_heavy` | 強サイコシュート | special | 33/31/0/63 | 同上 | 同上 | 誤り | 同上 | `psycho_spark` |
| 28 | ed | `psycho_shoot_od` | ODサイコシュート | special | 30/29/0/58 | 「ODサイコスパーク派生」 | 同上 | 誤り | 同上 | `psycho_spark_od` |
| 29 | guile | `sonic_cross_2_meter_od` | ODソニッククロス２ | special | 15/46/11/71 | （空）。記入表の旧 code `sonic_cross_3_meter_od` の備考「派生元がODソニックブレイドだけなのでthroughのフレームにすべき」（000063 で本 code へ改名・値を 15/46/11/71 へ） | `sonic_cross_light` ほか 4 行 ・`sonic_cross_perfect_od` は親＝弱中強ソニックブレイド。`sonic_cross_perfect_{light,medium,heavy}` は親なし | 誤り | 記入表の開発者の記入が派生元を名指し | `sonic_blade_od` |
| 30 | ken | `emergency_stop` | 急停止 | unique | 1/27/0/27 | 記入表「through, ケンのunique技、Quick Dashから最速で」 | 同じ 6 行とも親なし | 誤り | 記入表。followup `gc2-thunder-kick-parent-reference`（登録漏れとして既知） | `quick_dash` |
| 31 | ken | `thunder_kick` | 紫電カカト落とし | unique | 29/3/20/51 | 同上。ドメイン知識集成 §4 具体例 1（期待レシピ「立ち弱P＞奮迅脚＞紫電カカト落とし」） | 同上 | 誤り | 同上 | `quick_dash` |
| 32 | ken | `forward_step_kick` | 踏み込み前蹴り | unique | 21/4/20/44 | 同上 | 同上 | 誤り | 同上 | `quick_dash` |
| 33 | ken | `quick_dash_shoryuken` | [奮迅脚]昇龍拳 | special | 19/11/48/77 | 同上 | 同上 | 誤り | 同上 | `quick_dash` |
| 34 | ken | `quick_dash_tatsumaki_senpu_kyaku` | [奮迅脚]竜巻旋風脚 | special | 23/46/20/88 | 同上 | 同上 | 誤り | 同上 | `quick_dash` |
| 35 | ken | `quick_dash_dragonlash_kick` | [奮迅脚]龍尾脚 | special | 20/15/24/58 | 同上 | 同上 | 誤り | 同上 | `quick_dash` |
| 36 | lily | `windclad_sa2_soaring_thunderbird` | SA2 [風纏い]スカイサンダーバード | super_art | 15/33/57/104 | 記入表「through, ジャンプから出るsuperarts、最速で出した場合」 | 同キャラ `windclad_condor_dive(_od)` は親 垂直 ・前。風纏いでない `sa2_soaring_thunderbird`（同値 ・standalone）も親なし | 誤り | DES-003 §3.20 ②。方向は記入表に無い | `jump_*`（§5 Q9） |
| 37 | mai | `musasabi_no_mai_od` | ODムササビの舞 | special | 32/6/25/62 | 「立相手、画面端、最低空で計測。…」。記入表「through, ジャンプから出るspecial、最速で出した場合」 | 焔版 `flame_(od_)musasabi_no_mai`（standalone）も親なし | 誤り | DES-003 §3.20 ②。方向は記入表に無い | `jump_*`（§5 Q8） |
| 38 | mai | `musasabi_no_mai` | ムササビの舞 | special | 32/6/25/62 | 同上 | 同上 | 誤り | 同上 | `jump_*`（§5 Q7） |
| 39 | manon | `grand_fouette_light` | 弱グラン・フェッテ | special | 27/6/22/54 | 「強度は派生元のランヴェルセと対応。…」。記入表「弱ランヴェルセから最速」 | 同名の 4 行 ・`renverse_feint_*` 4 行とも親なし | 誤り | notes ・記入表が派生元を名指し | `renverse_light` |
| 40 | manon | `grand_fouette_medium` | 中グラン・フェッテ | special | 28/6/22/55 | 同上（記入表「中ランヴェルセから最速」） | 同上 | 誤り | 同上 | `renverse_medium` |
| 41 | manon | `grand_fouette_heavy` | 強グラン・フェッテ | special | 29/6/22/56 | 同上（「強ランヴェルセから最速」） | 同上 | 誤り | 同上 | `renverse_heavy` |
| 42 | manon | `grand_fouette_od` | ODグラン・フェッテ | special | 25/6/22/52 | 同上（「ODランヴェルセから最速」） | 同上 | 誤り | 同上 | `renverse_od` |
| 43 | rashid | `backup` | バックアップ | unique | 26/10/17/52 | 記入表「前方ステップから派生。runからも派生できるが、そちらは最速ではないので考えない。」 | `front_flip` は親 `side_flip` | 誤り | 記入表が派生元を名指し | `dash_forward` |
| 44 | rashid | `tempest_moon` | テンペスト・ムーン | unique | 34/9/21/63 | 記入表「前方ステップから派生。…」 | 同上 | 誤り | 同上 | `dash_forward` |
| 45 | rashid | `buffed_tempest_moon` | 【強化】テンペスト・ムーン | unique | 27/32/22/80 | 記入表「【強化】前方ステップから派生。…」 | 同上 | 誤り | 同上 | `buffed_dash_forward` |
| 46 | rashid | `wall_jump` | 三角飛び | unique | 35/42/0/76 | 記入表「前か後ろジャンプからだが、ジャンプは方向関係なくフレームが一定。強化版のジャンプは考えない。…」 | — | 誤り | DES-003 §3.20 ②（③ではない＝親は移動の system move）。記入表が方向を名指し | `jump_forward` ・`jump_back` |
| 47 | yasmine | `ulan_od` | ODウラン | special | 40/4/16/59 | 「弱中強ODムカ・ン・ランギットから派生。…フレームは一定。…」 | `ulan_{light,medium,heavy}` は親＝ムカ 4 本 | 誤り | notes が派生元を名指し | `mukha_ng_langit_{light,medium,heavy,od}` |

集計：誤り 46（親が文書で一意 37 ＝ #1〜17 ・#25〜35 ・#39〜47 ／ 親はジャンプだが方向が書かれていない 9 ＝ #18 ・#20〜24 ・#36〜38）・判別できない 1（#19）・正しい 0。

### 2.3 A-2 unknown の 39 行

| # | キャラ | code | name_ja | category | 値 | notes_tool（要約は逐語の抜き） | 判別 | 根拠 | 付けるべき親の候補 |
|---|---|---|---|---|---|---|---|---|---|
| U1〜U4 | akuma | `demon_raid_{light,medium,heavy,od}` | 弱〜OD百鬼襲 | special | 空 | 「単独でダメージがなく、特殊な技なので技名以外の入力なし」 | 正しい | command `d dr r plus k_*` の単独入力。自身が子 4〜8 行の親 | — |
| U5 | alex | `prowler_stance` | ブレイカー・スタンス | unique | 空 | 「…タイミング自由で全体等の概念がない。…」 | 正しい | command `d plus p p` の単独入力。自身が構えの子の親 | — |
| U6 | alex | `power_drop_od` | ODパワードロップ | special | 空 | 「ODパワーボムを特殊な当て方した場合の派生。…」 | 誤り | notes が派生元を名指し。自身は `hyper_bomb` ・`sa2_omega_wing_buster` の親 | `power_bomb_od` |
| U7 | alex | `power_drop` | パワードロップ | special | 空 | 「弱中強パワーボムを特殊な当て方した場合の派生。…」 | 誤り | 同上 | `power_bomb_{light,medium,heavy}` |
| U8 ・U9 | blanka | `blanka_chan_bomb_activated(_od)` | (OD)ブランカちゃん爆弾（起動） | special | 空 | 「フレームやコマンドの概念なし。ベガの自動爆発に近い扱い。」 | 判別できない | command `raw{-}`。設置の技からの続きか、追加入力の無い自動の現象かを文書から決められない | （§5 Q11 ・Q12） |
| U10〜U17 | blanka | `rolling_cannon`（後方斜め下）・`_down` ・`_down_forward` ・`_back` ・`_forward` ・`_up_back` ・`_up` ・`_up_forward` | ローリングキャノン（8 方向） | special | 空 | 「派生経路と方向の組み合わせが膨大で、経路ごとのフレームを一意に定義できない。…セットプレイ計算には使用しない。」 | 判別できない | `is_derived=1`・command は方向＋P だけ。派生元の技の名が文書に無い | （§5 Q13） |
| U18〜U22 | cammy | `hooligan_combination_{light,medium,heavy,holding_heavy,od}` | フーリガンコンビネーション 5 行 | special | 空 | 「単独でダメージがなく、特殊な技なので技名以外の入力なし」 | 正しい | 単独入力（`d dr r plus p_*`・ホールド版は `hold`）。自身が子の親 | — |
| U23 | chun_li | `soaring_eagle_punches` | 鷹嘴連拳 | target_combo | 空 | 「…空中ターゲットコンボ。ジャンプ強Pから派生。…フレームは入れない。」 | 正しい | ターゲットコンボ 132 行中 127 行が親なし（command `p_h chain p_h` が前段を持つ型） | — |
| U24 | dee_jay | `party_in_the_air` | フライングパーティー | target_combo | 空 | 「空中ターゲットコンボなのでフレームなし」 | 正しい | 同上 | — |
| U25 | dee_jay | `speedy_maracas` | マラカスビート | unique | 空 | 「ボタンホールド時間で全体が自由に変わる…」 | 正しい | command `d d plus p p` の単独入力 | — |
| U26 ・U27 | elena | `soaring_raid` ・`raptor_range` | ソアーレイド ・ラプターレンジ | target_combo | 空 | 「…空中ターゲットコンボと同じ扱いに…」／「空中ターゲットコンボ」 | 正しい | U23 と同じ型 | — |
| U28 | elena | `lynx_whirl_od` | ODリンクスワール | special | 空 | 「ODリンクシング、または、ODリンクスワールからの派生。何度でも派生可能。…」 | 誤り | notes が派生元を名指し。無印の `lynx_whirl_*` は親 7 行を持つ | `lynx_song_od` ・`lynx_whirl_od`（自己。§6-4） |
| U29 | guile | `sonic_break_od` | ODソニックブレイク | special | 11/25/0/35 | （空）。記入表「unknown, 扱いが難しいのでunknownでいい。」 | 判別できない | 派生元の記述が無い。無印 `sonic_break` も standalone ・親なし | （§5 Q14） |
| U30 | ingrid | `satelite_leap` | サテライトリープ | target_combo | 空 | （空） | 正しい | U23 と同じ型 | — |
| U31 | jamie | `drink_level_4_senei_kick` | [酔いレベル4]旋影脚 | unique | 16/4/19/38 | （空） | 正しい | 状態変種（command は `senei_kick` と同じ `r plus k_h`）。ドメイン知識集成 §7-1＝`is_derived` は状態変種にも true | — |
| U32 | lily | `double_arrow` | ダブルアロー | target_combo | 空 | （空。condition「（ジャンプ中に）」） | 正しい | U23 と同じ型 | — |
| U33 | m_bison | `psycho_mine_auto_detonation` | サイコマイン（自動爆発） | special | 空 | （空。command も空） | 判別できない | U8 と同じ（blanka の notes が「ベガの自動爆発に近い」と名指し） | （§5 Q15） |
| U34 | m_bison | `hell_attack` | ヘルアタック | target_combo | 7/4/空/空 | （空） | 正しい | U23 と同じ型 | — |
| U35 ・U36 | marisa | `scutum_counterattack_od` ・`scutum_counterattack` | (OD)スクトゥム(当身) | special | 空（hit 1 ・blk −3 だけ） | （空。command も空） | 判別できない | 構え `scutum(_od)` が当身を取ったときの続きか、追加入力の技かを文書から決められない | （§5 Q16 ・Q17） |
| U37 | marisa | `volare_combo` | ヴォラーレコンボ | target_combo | 空 | （空） | 正しい | U23 と同じ型 | — |
| U38 | rashid | `run` | ラン | unique | 空 | （空。command `r charge_r`・`is_derived=1`） | 判別できない | 記入表の `backup` 備考に「runからも派生できる」とあるが、run 自身の出し方の記述が無い | （§5 Q18） |
| U39 | yasmine | `kulog_od` | ODクロッグ | special | 空 | 「弱中強ODムカ・ン・ランギットから派生。…」 | 誤り | notes が派生元を名指し。`kulog_{light,medium,heavy}` は親＝ムカ 4 本 | `mukha_ng_langit_{light,medium,heavy,od}` |

集計：正しい 20（親である技 10＝U1〜U5 ・U18〜U22 ／ TC 8＝U23 ・U24 ・U26 ・U27 ・U30 ・U32 ・U34 ・U37 ／ 単独入力 1＝U25 ／ 状態変種 1＝U31）・誤り 4（U6 ・U7 ・U28 ・U39）・判別できない 15（U8〜U17 ・U29 ・U33 ・U35 ・U36 ・U38）。

### 2.4 A-3 誤りの行が今の提案に出るか

候補集合（`TestCanary_SetplayProjection`。全種別 ・ダメージ 0 は外す）：through の 47 行は 47 行とも FILLER に入る。TARGET には 40 行が入る（入らない 7 行＝cammy `silent_step_*_od…` 3 ・chun_li `wall_jump` ・ken `emergency_stop` ・rashid `wall_jump`〔どれもダメージ 0〕・lily SA2〔super_art は種別が無い〕）。unknown の誤り 4 行（U6 ・U7 ・U28 ・U39）は値が空で、FILLER にも TARGET にも 0 件。unknown で入るのは guile `sonic_break_od` ・jamie `drink_level_4_senei_kick` の FILLER 2 行だけ。

提案の API（`target_types=normal,unique,special,special_projectile`・`limit=3000`）。表の「例」は API の返した steps の逐語（`(f)` 繋ぎ ・`(t)` 当てる技 ・`(p)` 表記用の親）。どの行にも親 `(p)` は付いていない。

| キャラ | 行 | KA 60（繋ぎ ／ 当てる技の行数） | KA 100（同。truncated=true） | 例（逐語） |
|---|---|---|---|---|
| akuma | `zanku_hadoken_*` 4 | 0 ／ 30・30・30・81 | 3・3・3・1 ／ 205・186・205・386 | `standing_light_punch(f) zanku_hadoken_light(t)` ／ `zanku_hadoken_od(t)` |
| blanka | `aerial_rolling_attack_*` 4 | 12・12・12・11 ／ 0 | 12 ×4 ／ 0 | `aerial_rolling_attack_light(f) vertical_rolling_attack_od(t)` |
| cammy | `cannon_strike_*_od…_od` 3 | 0・3・4 ／ 11・10・5 | 0・1・1 ／ 0 | `lift_uppercut(f) cannon_strike_light_od_hooligan_combination_od(t)` |
| cammy | `fatal_leg_twister_*_od…` 3 | 0 ／ 0 | 1・7・2 ／ 0 | `crouching_light_punch(f) fatal_leg_twister_medium_od_hooligan_combination(f) spiral_arrow_light(t)` |
| cammy | `silent_step_*_od…_od` 3 | 5・10・13 ／ 0 | 1・3・4 ／ 0 | `silent_step_heavy_od_hooligan_combination_od(f) hooligan_combination_od(p) razors_edge_slicer_od(t)`（`(p)` は当てる技 `razors_edge_slicer_od` の親） |
| chun_li | `yoso_kick` | 1 ／ 89 | 11 ／ 0 | `hazanshu_od(f) yoso_kick(t)` |
| chun_li | `aerial_hundred_lightning_kicks_*` 4 | 0 ／ 43・44・32・94 | 4・1・0・4 ／ 0 | `crouching_light_kick(f) aerial_hundred_lightning_kicks_heavy(t)` |
| chun_li | `wall_jump` | 0 ／ 0 | 0 ／ 0 | — |
| dee_jay | `knee_shot` | 11 ／ 126 | 10 ／ 0 | `dash_back(f) knee_shot(t)` |
| ed | `psycho_shoot_*` 4 | 0 ／ 15・15・15・26 | 1 ×4 ／ 157・157・157・206 | `psycho_shoot_light(t)` ／ `jump_back(f) psycho_shoot_od(t)` |
| guile | `sonic_cross_2_meter_od` | 0 ／ 176 | 0 ／ 662 | `sa2_solid_puncher(f) sonic_cross_2_meter_od(t)` |
| ken | 奮迅脚の 6 行 | 例 `emergency_stop` 94 ／ 0、`thunder_kick` 4 ／ 0、`quick_dash_shoryuken` 0 ／ 47 | 例 `quick_dash_tatsumaki_senpu_kyaku` 0 ／ 334 | `thunder_kick(f) tatsumaki_senpu_kyaku_light(t)` ／ `crouching_light_punch(f) standing_light_kick(f) quick_dash_shoryuken(t)` |
| lily | `windclad_sa2_soaring_thunderbird` | 0 ／ 0 | 0 ／ 0 | —（super_art は当てる技の種別に無い ・`fastest_unreachable=1`。繋ぎには候補集合で入るが、返った 3000 行には無かった） |
| mai | `musasabi_no_mai(_od)` | 0 ／ 0 | 3 ／ 0（2 行とも） | `musasabi_no_mai(f) hissatsu_shinobi_bachi_light(t)` |
| manon | `grand_fouette_*` 4 | 2・4・5・8 ／ 19・19・19・16 | 10・8・8・8 ／ 0 | `renverse_feint_light(f) grand_fouette_od(t)` |
| rashid | `backup` ・`tempest_moon` ・`buffed_tempest_moon` | 0 ／ 10・2・29 | 11・2・0 ／ 0・0・146 | `rush_crouching_light_kick(f) backup(t)` |
| rashid | `wall_jump` | 0 ／ 0 | 0 ／ 0 | — |
| yasmine | `ulan_od` | 0 ／ 2 | 6 ／ 0 | `standing_light_kick(f) ulan_od(t)` ／ `crouching_light_punch(f) ulan_od(f) standing_heavy_punch(t)` |

- KA 100 は全キャラ `truncated=true`（返した 3000 行は全解の一部）。0 行は「返った 3000 行に無かった」であり、成立しないことを意味しない。
- ken の 6 行の全数（KA 60 の繋ぎ ／ 当てる技）：`emergency_stop` 94 ／ 0 ・`thunder_kick` 4 ／ 0 ・`forward_step_kick` 6 ／ 7 ・`quick_dash_shoryuken` 0 ／ 47 ・`quick_dash_tatsumaki_senpu_kyaku` 0 ／ 43 ・`quick_dash_dragonlash_kick` 0 ／ 54。

## 3. B aki ・ダルシムのジャンプ攻撃

| キャラ | 前ジャンプ（`jump_forward`）の全体 | `safe_jump`（`custom_states`） | ジャンプ攻撃（normal ・`is_aerial=1`）の行 | 全体 | 差 | notes_tool |
|---|---|---|---|---|---|---|
| aki | 45 | `{"true":45,"f5":44,"f6":43}` | `jumping_light_punch` 5/9/33 ・`jumping_light_kick` 5/6/36 ・`jumping_medium_punch` 7/4/36 ・`jumping_medium_kick` 7/6/34 ・`jumping_heavy_punch` 11/6/30 ・`jumping_heavy_kick` 8/8/31（発生/持続/硬直） | 6 行とも 46 | +1 | `jumping_light_punch`＝「通常飛びが45と他キャラクターより2多い。なので硬直が増えるジャンプ攻撃の全体も48になる。ジャンプ攻撃系は全部同じ。」（他 5 行は空） |
| dhalsim | 73 | `{"true":73,"f5":72,"f6":71}` | `jumping_light_punch` 4/4/67 ・`jumping_light_kick` 6/4/65 ・`jumping_medium_punch` 9/6/60 ・`jumping_medium_kick` 11/6/58 ・`jumping_heavy_punch` 13/4/58 ・`jumping_heavy_kick` 10/10/55 | 6 行とも 74 | +1 | `jumping_light_punch`＝「ダルシムはジャンプが73Fのキャラクター」（他 5 行は空） |
| （参考）chun_li | 47 | `{"true":47,…}` | 7 行 | 50 | +3 | 「通常飛びが47と他キャラクターより4多い。なので硬直が増えるジャンプ攻撃の全体も50になる。…」 |
| （参考）lily | 45 | `{"true":45,…}` | 6 行 | 48 | +3 | — |
| （参考）ken ・akuma | 43 | `{"true":43,…}` | 各 6〜7 行 | 46 | +3 | — |

- 6 行とも `startup + active − 1 + recovery = total` が成り立つ（硬直の列で全体を合わせている）。on_hit ・on_block は 12 行とも空、`fastest_unreachable` は 12 行とも true、親は無い（`TestRun_M1403f_JumpNormalsHaveNoParent` が固定）。
- 前ジャンプとの差が +3 でないのは、normal ・aerial の 201 行中この 12 行と zangief `jumping_heavy_kick_holding`（+20）だけ（`M54-RESEARCH-02` §4 C-1 の数え）。
- 合わない理由の手がかり（事実のみ）：
  - aki の 46 は、前ジャンプ 43 のキャラ（ken ・akuma 等）のジャンプ攻撃の全体と同じ値である。notes の「48」は前ジャンプ 45 ＋3 と一致する。推測：前ジャンプの値（45）を入れた後に、ジャンプ攻撃の硬直を 43 基準のまま残した可能性がある（裏付けの記録は見つからない）。
  - aki の notes は「他キャラクターより2多い」と書く（45−43＝2）。chun_li の notes「4多い」（47−43＝4）と同じ書き方で、chun_li は 50 でデータと合う。
  - dhalsim の notes は全体の値を書いていない。dhalsim の前ジャンプ 73 は `M43-03` で直した豪鬼（45→43）とは別で、`M47-RESEARCH-01` も 73 と数えている。
  - `docs/seed-data/input-notes.md` の A.K.I. ・ダルシムの節、`character_data/dhalsim-joint-remeasurement-2026-09-04.md` に、ジャンプ攻撃の全体の記述は無い（grep 0 件）。
  - clone は shallow で `character_data/aki.csv` の履歴は 2026-11-14 の 1 commit だけ。入力の経緯は git からは追えない。公式の値は dist が無く確認不能。
- どちらが正しいかは、ゲームで測る値として §5 Q19〜Q30 に回した。

## 4. C 他の作業との重なり

### 4.1 誤りの行を直すときに当たる常設のテスト

親の行（`move_derivations`）は seedgen が作らない表で、手書きのデータのマイグレで足す（`internal/seedgen/generate_m4305.go:536` の注記 ・DES-003 §3.20）。CSV を変えなければ seedgen の golden は動かない。

| テスト | 見ているもの | 当たるか（事実） |
|---|---|---|
| `internal/infra/migration/migrate_m3007_test.go` `TestRun_M3007_NoResurrectedOldCode`（:277） | guile `sonic_cross_2_meter_od` の `move_derivations` が 0 対（「【ジャスト】側の派生が誤って書き込まれた疑い」）。HEAD まで上げて見る | **当たる**。#29 に親を足すと赤になる |
| `internal/infra/migration/migrate_m4305_test.go` `TestRun_M4305_JumpChildrenAreClassified`（:365） | 親がジャンプの子が、seedgen の `aerialTargets` ・`aerialExcluded` ・`is_aerial` のどれかに分類されていること | ジャンプを親にする 18 行（#1〜8 ・#18 ・#20〜24 ・#36〜38 ・#46）は、今すべて分類済み（akuma `zanku_hadoken_*`・blanka ・chun_li の空中百裂脚 ・lily は `aerialTargets`、mai `musasabi_no_mai` ・chun_li `wall_jump` は `aerialExcluded`、`yoso_kick` ・`knee_shot` ・rashid `wall_jump` は `is_aerial=1`）⇒ 当たらない。mai `musasabi_no_mai_od` は 3 つのどれにも無い（`aerialExcluded` にあるのは無印と焔版 2 行）⇒ **ジャンプを親に足すと赤になる** |
| `internal/infra/migration/migrate_m1403f_test.go` `TestRun_M1403f_JumpNormalsHaveNoParent` | ① 通常ジャンプ攻撃に親が無い ・② が 0 でない ・c_viper の `high_jumping_*` | A の行は ① ではない ⇒ 当たらない |
| `internal/infra/migration/head_seed_invariants_test.go`（:155-178） | キャラごとの子 ・対の数の下限 | 足す向きでは当たらない（下限） |
| `internal/infra/migration/rules_m1905_test.go`（Gate2 ・FillerCandidateCount ・TargetGateSwitch） | 候補の数を SQL の述語で検算（数を固定しない） | through の行は親の有無でゲートが変わらない。unknown の誤り 4 行は値が空で候補外 ⇒ 当たらない見込み（`soloUnavailableSQL` が同じ述語を使う） |
| `internal/infra/migration/migrate_m4305_test.go` ・`migrate_m4308_test.go`（数の差） | 版を固定して前後を比べる（`m.Migrate(m4305Version)` 等） | 後の版のマイグレには当たらない |
| `internal/service/setplay/golden_test.go`（GC-2）・`cost_test.go` | fixture で `thunder_kick` に親 `quick_dash` を与えている | 実データに依らない ⇒ 当たらない。:28-29 の注記「実データの ken/thunder_kick には move_derivations の親参照が無い」は、直すと事実でなくなる |
| `internal/service/setplay/suggest_for_combo_golden_test.go` ・`internal/api/setplay/handler_golden_test.go` | fixture の候補 | 実データに依らない ⇒ 当たらない |
| `TestCanary_SetplayProjection`（既定スキップ） | 候補集合の全数射影（sha256） | 候補集合は変わらない見込み（through の行は親で候補が変わらない）。前後の突き合わせに使える |
| seedgen の golden（`cmd/seedgen/testdata/run_golden.json` に `musasabi_no_mai(_od)`、`run_feature_modes_golden.json` に ken の 6 行） | CSV → マイグレ | CSV を変えなければ当たらない |
| `internal/infra/migration/forward_compat_v010_test.go` ・`internal/migrationpin/applied.sha256` | 適用済みのマイグレの固定 ・利用者の行 | 新しいマイグレを足すなら固定の表に 1 行が要る（既存の 000001〜000016 は変えられない） |
| E2E（`web/e2e/`） | — | 47 行 ・39 行の code を引く spec は 0 件（grep。`backup` の一致はバックアップ機能の語で、技とは無関係） |

- 表記が変わる：through の行に親を足すと、提案の steps に `(p)` の行が前に付き、`recipeHash` が変わる。採用済みの判定は `withoutParentsHash`（`service.go:246-251`）で親行を除いて突き合わせる（`M43-05` の手当て）。

### 4.2 `M54-04`（必殺技のラッシュ版 584 行）との重なり

- `M54-04` の対象の条件（指示書 §3.3-1＝special ・`is_derived=0` ・standalone ・親なし ・発生と全体が非 NULL）で数え直すと 584 行。A の 47 行は through（special の 24 行も `is_derived=0` だが through）なので、1 行も入らない。unknown の 39 行も standalone でないので入らない。
- 親の候補のうち 11 行は 584 行に入る：ed `psycho_spark` ・`psycho_spark_od` ／ guile `sonic_blade_od` ／ manon `renverse_{light,medium,heavy,od}` ／ yasmine `mukha_ng_langit_{light,medium,heavy,od}`。`M54-04` はこれらのラッシュ版（`rush_*`）を足す。子の親は元技の行であり、ラッシュ版の行から子を出す関係は今のデータに無い（rush_variant を子 ・親に持つ `move_derivations` はどちらも 0 行）。
- `M54-04` のジャンプ攻撃の扱い（normal ・`is_aerial=1` の 201 行を当てる技の対象に）は、B の 12 行を含む。当てる技は発生を使い、全体は繋ぎの費用に使う。
- 共通のファイル：`docs/progress/progress-log.md`（末尾への追記）。マイグレの連番は `000017` が `M54-04` に払い出し済み（`D-1407`）。

## 5. 開発者に問う一覧（判別できない行。1 行 1 問 ・選択肢つき）

ジャンプの方向の問い（Q1〜Q9）は、DES-003 §3.20「記述が無い技は開発者が決める」による。

| Q | 行 | 問い | 選択肢 |
|---|---|---|---|
| Q1 | chun_li `yoso_kick` 鷹爪脚 | 鷹爪脚はどのジャンプから出せますか？ | 前 ／ 垂直 ／ 後ろ（複数可）／ 分からない |
| Q2 | chun_li `aerial_hundred_lightning_kicks_light` | 弱空中百裂脚はどのジャンプから出せますか？ | 前 ／ 垂直 ／ 後ろ（複数可）／ 分からない |
| Q3 | chun_li `aerial_hundred_lightning_kicks_medium` | 中空中百裂脚は？ | 同上 ／ Q2 と同じ |
| Q4 | chun_li `aerial_hundred_lightning_kicks_heavy` | 強空中百裂脚は？ | 同上 ／ Q2 と同じ |
| Q5 | chun_li `aerial_hundred_lightning_kicks_od` | OD空中百裂脚は？ | 同上 ／ Q2 と同じ |
| Q6 | dee_jay `knee_shot` ニーショット | ニーショットはどのジャンプから出せますか？（同じ系列と書かれた豪鬼の天魔空刃脚は前ジャンプだけ） | 前 ／ 垂直 ／ 後ろ（複数可）／ 分からない |
| Q7 | mai `musasabi_no_mai` ムササビの舞 | ムササビの舞はどのジャンプから出せますか？ | 前 ／ 垂直 ／ 後ろ（複数可）／ 分からない |
| Q8 | mai `musasabi_no_mai_od` | ODムササビの舞は？ | 同上 ／ Q7 と同じ |
| Q9 | lily `windclad_sa2_soaring_thunderbird` | SA2 [風纏い]スカイサンダーバードはどのジャンプから出せますか？（風纏いコンドルダイブは垂直 ・前） | 前 ／ 垂直 ／ 後ろ（複数可）／ 分からない |
| Q10 | chun_li `wall_jump` 三角飛び | 春麗の三角飛びはジャンプから出す技ですか？ はいなら、どのジャンプからですか？ | はい（前 ／ 垂直 ／ 後ろ）／ いいえ（単独で出せる）／ 分からない |
| Q11 | blanka `blanka_chan_bomb_activated` | ブランカちゃん爆弾（起動）は、何かの技の後にしか起きませんか？ | はい（その技：＿＿）／ いいえ（親は要らない）／ 分からない |
| Q12 | blanka `blanka_chan_bomb_activated_od` | OD版も同じですか？ | Q11 と同じ ／ 違う（＿＿） |
| Q13 | blanka `rolling_cannon` ほか 8 方向 | ローリングキャノンはどの技から派生しますか？（8 行とも同じ親でよいか） | 親の技：＿＿ ／ 親は要らない ／ 分からない |
| Q14 | guile `sonic_break_od` ODソニックブレイク | ODソニックブレイクは何かの技の後にしか出せませんか？ | はい（その技：＿＿）／ いいえ ／ 分からない |
| Q15 | m_bison `psycho_mine_auto_detonation` | サイコマイン（自動爆発）は、サイコマインを付けた後にしか起きませんか？ 親を付けますか？ | 付ける（親：＿＿）／ 付けない ／ 分からない |
| Q16 | marisa `scutum_counterattack` スクトゥム(当身) | スクトゥム(当身)はスクトゥムからしか出ませんか？ | はい（親 `scutum` ・`scutum_max_holding`）／ いいえ ／ 分からない |
| Q17 | marisa `scutum_counterattack_od` | ODスクトゥム(当身)はODスクトゥムからしか出ませんか？ | はい（親 `scutum_od` ・`scutum_max_holding_od`）／ いいえ ／ 分からない |
| Q18 | rashid `run` ラン | ランは前ステップから出す技ですか？ | はい（親 `dash_forward`）／ いいえ（単独で出せる）／ 分からない |
| Q19 | aki `jumping_light_punch` | A.K.I. のジャンプ弱P の全体は 46（今のデータ）と 48（notes）のどちらですか？ | 46 ／ 48 ／ その他（＿＿）／ 測る |
| Q20 | aki `jumping_light_kick` | ジャンプ弱K の全体は？ | 46 ／ 48 ／ その他 ／ Q19 と同じ |
| Q21 | aki `jumping_medium_punch` | ジャンプ中P の全体は？ | 同上 |
| Q22 | aki `jumping_medium_kick` | ジャンプ中K の全体は？ | 同上 |
| Q23 | aki `jumping_heavy_punch` | ジャンプ強P の全体は？ | 同上 |
| Q24 | aki `jumping_heavy_kick` | ジャンプ強K の全体は？ | 同上 |
| Q25 | dhalsim `jumping_light_punch` | ダルシムのジャンプ弱P の全体は 74（今のデータ）と 76（前ジャンプ 73 ＋3）のどちらですか？ | 74 ／ 76 ／ その他（＿＿）／ 測る |
| Q26 | dhalsim `jumping_light_kick` | ジャンプ弱K の全体は？ | 74 ／ 76 ／ その他 ／ Q25 と同じ |
| Q27 | dhalsim `jumping_medium_punch` | ジャンプ中P の全体は？ | 同上 |
| Q28 | dhalsim `jumping_medium_kick` | ジャンプ中K の全体は？ | 同上 |
| Q29 | dhalsim `jumping_heavy_punch` | ジャンプ強P の全体は？ | 同上 |
| Q30 | dhalsim `jumping_heavy_kick` | ジャンプ強K の全体は？ | 同上 |

- 補足（Q19〜Q30）：全体を変えるときに硬直と全体のどちらを動かすかは、行の式（発生 ＋ 持続 − 1 ＋ 硬直 ＝ 全体）が今は成り立っているため、両方を同時に動かすことになる。

## 6. 想定外の発見 ・矛盾の事実

1. **A 型を「親を持たないのが正しい」とする文書は見つからなかった。** 指示書 §1.1 ・`M54-RESEARCH-02` §7-2 は「ジャンプ起点の通し値の技（A 型）など、親を持たないのが正しい行も含む」と書く。しかし DES-003 §3.20 は ② を「`jump_*` を親にする」と定め、`M43-03` も同じ規則で 17 行を足した。今の 47 行のうち、ジャンプが親の候補の 18 行は、同じ型の行（akuma `tenmaku_blade_kick` ・blanka の状態版 ・cammy `cannon_strike_*`）が親を持つ。ドメイン知識集成 §6 は「無影蹴は通し値だが親（ジャンプ）はコマンド表の技でないため 1 ステップ」と書くが、jamie `luminous_dive_kick_*` は standalone で親 `jump_forward` を持つ（表記の規則と親の行の有無が別の話になっている）。
2. **`aerialTargets` に載るのにジャンプの親が無い行がある**：akuma `zanku_hadoken_*` 4 ・blanka `aerial_rolling_attack_*` 4 ・chun_li `aerial_hundred_lightning_kicks_*` 4 ・lily `windclad_sa2_soaring_thunderbird` ・`sa2_soaring_thunderbird`（standalone）など。`TestRun_M4305_JumpChildrenAreClassified` は「親がジャンプ ⇒ 分類済み」の向きだけを見ており、逆の向きの検査は無い。
3. **mai `musasabi_no_mai_od` だけ `aerialExcluded` に無い**（無印 ・焔版 2 行は「開発者決定(入れない)」で載る）。
4. **elena の無印リンクスワールは自分自身を親に持たない**：`lynx_whirl_light` の親は 7 行で、`lynx_whirl_medium` ・`_heavy` を含むが `lynx_whirl_light` を含まない（中 ・強も同じ）。`setplay-move-notes.md` は「弱・中・強リンクスワールは、さらに弱・中・強リンクスワールへ繰り返し派生できる」と書く。U28 の候補に自己（`lynx_whirl_od`）を書いたのは notes の「ODリンクスワールからの派生」による。DES-003 §3.3 は「循環 ・自己再帰も表としては表現できるが、…無限再帰しない保証が別途必要」と書く。
5. **cammy `reverse_edge_od` の親は `hooligan_combination_od` と `silent_step_light_od_hooligan_combination_od` の 2 行で、`silent_step_medium_od…` ・`silent_step_heavy_od…` を含まない。**
6. **guile の【ジャスト】ソニッククロスの親が強度で割れている**：`sonic_cross_perfect_od` は親 3 行を持つが、`sonic_cross_perfect_{light,medium,heavy}` は親 0 行（standalone ・`is_derived=1`）。
7. **standalone で親の行が無い派生の候補が同じ系統にある**（本調査の対象外の basis。親を足すと単独入力不可になり候補から外れる）：manon `renverse_feint_*` 4（notes「派生元のランヴェルセと対応」）・mai `flame_(od_)musasabi_no_mai` 2 ・lily `sa2_soaring_thunderbird`（`aerialTargets` に載る）・`windclad_od_condor_dive_follow_up` ほか。
8. **ed KA 100 の提案に `jump_back(f)` が繋ぎとして出た**（`jump_back(f) psycho_shoot_od(t)`）。`M43-03` 完了報告 :240 は「セットプレイ提案のエンジンは移動技を繋ぎの候補に入れない（canary の FILLER に `jump_*` が 1 行も無い）」と書いている。今の canary の FILLER には `jump_*` が 96 行ある（ed は 3 方向とも）。`M43-03` の時点との差は、本調査では追っていない。
9. **指示書 §1.1 のキャラ数**：「47 行 ・15 キャラ」と書くが、列挙は 13 キャラで、DB の数えも 13 キャラ。
10. **`DES-003` §3.20 の注記「ken `thunder_kick` を含む（followup `gc2-thunder-kick-parent-reference`）」**：ken の 6 行は全部親が無く、followup の名は 1 行（`thunder_kick`）だけを名指している。

## 7. 要決定事項（直すサブの範囲＝誤りの行の数 ・直し方の型の数）

推奨は書かない。

1. **直す行の数**：誤りは through 46 行 ＋ unknown 4 行＝50 行（今すぐ親が一意なのは 37 ＋ 4＝41 行。残り 9 行は §5 Q1〜Q9 の答え待ち）。判別できない行は 16 行（through 1 ・unknown 15。§5 Q10〜Q18）。B は 12 行（§5 Q19〜Q30）。
2. **直し方の型の数（データの形で分けた事実）**：
   - (a) 親が移動の system move（`jump_*` ・`dash_forward`）：akuma 4 ・blanka 4 ・rashid 3（`backup` ・`tempest_moon`〔`dash_forward`〕・`wall_jump`〔`jump_*`〕）＋ 方向待ち 9 ＝ 20 行。rashid `buffed_tempest_moon` の親 `buffed_dash_forward` は unique の行。
   - (b) 親が同じキャラの必殺技 ・特殊技の行：cammy 9 ・ed 4 ・guile 1 ・ken 6 ・manon 4 ・yasmine 1（through）＋ alex 2 ・yasmine `kulog_od`（unknown）＝28 行。
   - (c) 自己を含む循環の親：elena `lynx_whirl_od` 1 行（§6-4）。
   - (d) 値（硬直 ・全体）を変える：B の 12 行。
3. **テストの扱い**：`TestRun_M3007_NoResurrectedOldCode` の「0 対」と、`TestRun_M4305_JumpChildrenAreClassified` で mai `musasabi_no_mai_od` の分類（§4.1）。
4. **時期**：`M54-04` の `000017` との順序（親を足すマイグレは `000018` 以降）。B の 12 行は `M54-04` のジャンプ攻撃の対象と同じ行である。
5. **同じ系統の standalone の行（§6-7）を同じサブで扱うか**：本調査の集合（through ・unknown）の外である。

---

*以上、M54-RESEARCH-03 調査報告。read-only。*
