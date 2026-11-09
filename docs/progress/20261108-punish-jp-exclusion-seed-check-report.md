# 調査報告: ジャストパリィのタブで外す技に damage が NULL のものが seed にあるか（2026-11-08）

- **種別**: read-only の確かめ（調査の担当）。源泉＝M52-12 設計伝達レポート §4-1
- **ブランチ**: `claude/elegant-knuth-mr9q1n`（`git branch --show-current` の結果。main ／ 空ではないため `git switch -c` は打っていない）
- **前提の確認**: `grep -n 'D-1294' docs/process/parallel-board.md` ＝ 4 行（1 行以上）。`bash scripts/check-artifact-integrity.sh` ＝ exit 0・「結果: 違反なし」
- **変えたもの**: 本報告と `docs/progress/progress-log.md` の索引 1 項だけ。ソース ・テスト ・seed ・設計書は変えていない
- **「直すべきか」の判断はしない**（設計卓の手番）

---

## 結論

**今の seed では起きない。** `justParryExcludedCodes` に入るコードは `drive_reversal` の 1 つだけで、seed の全 32 キャラが持つ `drive_reversal` の 32 行は、すべて damage＝500 である（NULL は 0 件）。`character_data/*.csv` には `drive_reversal` の行が無い（CSV と seed は食い違っていない。CSV は持たず、seed は手書きの分で入れている）。

---

## 1. seed の全キャラで数えた結果

### 1-1. `character_data/*.csv`

`drive_reversal` の行は **0 件**。CSV が持つ `system` の code は `drive_parry` だけである。

```
$ python3 -I -c "
import csv,glob
tot=0;null=0
for f in sorted(glob.glob('character_data/*.csv')):
  for r in csv.DictReader(open(f,encoding='utf-8')):
    if r['move_code']=='drive_reversal':
      tot+=1
      d=r['damage']
      if d.strip()=='' : null+=1
      print(r['character_code'],r['move_code'],r['name_ja'],repr(d),'recovery='+repr(r['recovery']))
print('total',tot,'damage_empty',null)
"
total 0 damage_empty 0
```

```
system/reversal codes in csv [('system', 'drive_parry')]
```

### 1-2. `migrations/` の seed

`drive_reversal` を持つ SQL は 2 本＝`000004_data_seed_moves.up.sql`（31 行）と `000015_data_seed_arjun.up.sql`（アルジュンの 1 行）。

```
$ grep -c 'drive_reversal' migrations/000004_data_seed_moves.up.sql migrations/000015_data_seed_arjun.up.sql
migrations/000004_data_seed_moves.up.sql:31
migrations/000015_data_seed_arjun.up.sql:4
```

（`000015` の 4 は、コメント 2 行 ・moves の 1 行 ・別名の 1 行。moves の行は `UNION ALL SELECT 'drive_reversal', 500, NULL, -6, 27`＝damage 500 ・total NULL ・on_block -6 ・recovery 27）

`000004` の列順は `(id, character_id, code, category, original_move_id, damage, ..., on_block, ..., recovery, ...)`。31 行の damage 列を抜き出した結果（character_id ・code ・damage ・on_block ・recovery）:

```
23 'drive_reversal' damage=500 on_block=-6 recovery=27
24 'drive_reversal' damage=500 on_block=-6 recovery=27
25 'drive_reversal' damage=500 on_block=-6 recovery=27
26 'drive_reversal' damage=500 on_block=-6 recovery=27
7 'drive_reversal' damage=500 on_block=-6 recovery=27
27 'drive_reversal' damage=500 on_block=-6 recovery=27
28 'drive_reversal' damage=500 on_block=-6 recovery=27
29 'drive_reversal' damage=500 on_block=-6 recovery=27
8 'drive_reversal' damage=500 on_block=-6 recovery=27
30 'drive_reversal' damage=500 on_block=-6 recovery=27
31 'drive_reversal' damage=500 on_block=-6 recovery=27
32 'drive_reversal' damage=500 on_block=-6 recovery=27
10 'drive_reversal' damage=500 on_block=-6 recovery=27
6 'drive_reversal' damage=500 on_block=-6 recovery=27
19 'drive_reversal' damage=500 on_block=-6 recovery=27
22 'drive_reversal' damage=500 on_block=-6 recovery=27
13 'drive_reversal' damage=500 on_block=-6 recovery=27
5 'drive_reversal' damage=500 on_block=-6 recovery=27
12 'drive_reversal' damage=500 on_block=-6 recovery=27
11 'drive_reversal' damage=500 on_block=-6 recovery=27
20 'drive_reversal' damage=500 on_block=-6 recovery=27
17 'drive_reversal' damage=500 on_block=-6 recovery=27
14 'drive_reversal' damage=500 on_block=-6 recovery=27
16 'drive_reversal' damage=500 on_block=-6 recovery=27
21 'drive_reversal' damage=500 on_block=-6 recovery=27
18 'drive_reversal' damage=500 on_block=-6 recovery=27
1 'drive_reversal' damage=500 on_block=-6 recovery=27
33 'drive_reversal' damage=500 on_block=-6 recovery=27
9 'drive_reversal' damage=500 on_block=-6 recovery=27
34 'drive_reversal' damage=500 on_block=-6 recovery=27
15 'drive_reversal' damage=500 on_block=-6 recovery=27
rows=31 damage_NULL=0
```

後のマイグレで damage を書き換えるものは無い（`UPDATE moves` を持つ up は `000004` ・`000011` ・`000013` ・`000015` で、SET する列は `is_projectile` ・`total` ・`fastest_unreachable` ・`original_move_id` ・`is_derived` ・`startup_basis` ・`chain_cancel_total` だけ）:

```
migrations/000011_data_fix_dhalsim_projectile_akuma_jump.up.sql:31:UPDATE moves SET is_projectile = 1
migrations/000011_data_fix_dhalsim_projectile_akuma_jump.up.sql:42:UPDATE moves SET total = 43
migrations/000013_data_fix_air_throw_fastest_unreachable.up.sql:15:UPDATE moves SET fastest_unreachable = 1
migrations/000015_data_seed_arjun.up.sql:114:UPDATE moves SET original_move_id = (
migrations/000015_data_seed_arjun.up.sql:264:UPDATE moves SET is_derived = 1
migrations/000015_data_seed_arjun.up.sql:269:UPDATE moves SET is_projectile = 1
migrations/000015_data_seed_arjun.up.sql:272:UPDATE moves SET startup_basis = 'standalone'
migrations/000015_data_seed_arjun.up.sql:275:UPDATE moves SET startup_basis = 'through'
migrations/000015_data_seed_arjun.up.sql:278:UPDATE moves SET fastest_unreachable = 1
migrations/000015_data_seed_arjun.up.sql:281:UPDATE moves SET chain_cancel_total = 13
migrations/000015_data_seed_arjun.up.sql:284:UPDATE moves SET chain_cancel_total = 12
migrations/000015_data_seed_arjun.up.sql:287:UPDATE moves SET chain_cancel_total = 14
```

### 1-3. 全 up を当てた DB で数えた（seed の最終状態）

`migrations/*.up.sql` を番号順に、メモリ上の SQLite（Python 標準の `sqlite3`。スクリプトは scratchpad に置き、リポジトリには置いていない）へ当てて引いた。名前は `official_ja_move` の別名。

```
$ python3 -I <scratchpad>/q.py /home/user/combomgr
sqlite 3.53.1
aki|drive_reversal|ドライブリバーサル|500|-6|27
akuma|drive_reversal|ドライブリバーサル|500|-6|27
alex|drive_reversal|ドライブリバーサル|500|-6|27
arjun|drive_reversal|ドライブリバーサル|500|-6|27
blanka|drive_reversal|ドライブリバーサル|500|-6|27
c_viper|drive_reversal|ドライブリバーサル|500|-6|27
cammy|drive_reversal|ドライブリバーサル|500|-6|27
chun_li|drive_reversal|ドライブリバーサル|500|-6|27
dee_jay|drive_reversal|ドライブリバーサル|500|-6|27
dhalsim|drive_reversal|ドライブリバーサル|500|-6|27
e_honda|drive_reversal|ドライブリバーサル|500|-6|27
ed|drive_reversal|ドライブリバーサル|500|-6|27
elena|drive_reversal|ドライブリバーサル|500|-6|27
guile|drive_reversal|ドライブリバーサル|500|-6|27
ingrid|drive_reversal|ドライブリバーサル|500|-6|27
jamie|drive_reversal|ドライブリバーサル|500|-6|27
jp|drive_reversal|ドライブリバーサル|500|-6|27
juri|drive_reversal|ドライブリバーサル|500|-6|27
ken|drive_reversal|ドライブリバーサル|500|-6|27
kimberly|drive_reversal|ドライブリバーサル|500|-6|27
lily|drive_reversal|ドライブリバーサル|500|-6|27
luke|drive_reversal|ドライブリバーサル|500|-6|27
m_bison|drive_reversal|ドライブリバーサル|500|-6|27
mai|drive_reversal|ドライブリバーサル|500|-6|27
manon|drive_reversal|ドライブリバーサル|500|-6|27
marisa|drive_reversal|ドライブリバーサル|500|-6|27
rashid|drive_reversal|ドライブリバーサル|500|-6|27
ryu|drive_reversal|ドライブリバーサル|500|-6|27
sagat|drive_reversal|ドライブリバーサル|500|-6|27
terry|drive_reversal|ドライブリバーサル|500|-6|27
yasmine|drive_reversal|ドライブリバーサル|500|-6|27
zangief|drive_reversal|ドライブリバーサル|500|-6|27
count_all 32
count_damage_null 0
characters 32
chars_without_dr []
```

スクリプトの本体:

```python
import sqlite3,glob,sys
db=sqlite3.connect(':memory:')
for f in sorted(glob.glob(sys.argv[1]+'/migrations/*.up.sql')):
    db.executescript(open(f,encoding='utf-8').read())
print('sqlite',sqlite3.sqlite_version)
q="""SELECT c.code, m.code, (SELECT alias_text FROM preset_aliases pa JOIN presets p ON p.id=pa.preset_id WHERE pa.move_id=m.id AND p.code='official_ja_move') AS name_ja, quote(m.damage), m.on_block, m.recovery
FROM moves m JOIN characters c ON c.id=m.character_id WHERE m.code IN ('drive_reversal') ORDER BY c.code"""
for r in db.execute(q): print('|'.join(str(x) for x in r))
print('count_all', db.execute("SELECT count(*) FROM moves WHERE code='drive_reversal'").fetchone()[0])
print('count_damage_null', db.execute("SELECT count(*) FROM moves WHERE code='drive_reversal' AND damage IS NULL").fetchone()[0])
print('characters', db.execute("SELECT count(*) FROM characters").fetchone()[0])
print('chars_without_dr', [r[0] for r in db.execute("SELECT code FROM characters WHERE id NOT IN (SELECT character_id FROM moves WHERE code='drive_reversal')")])
```

★注: アプリ本体は golang-migrate で当てる。ここでは同じ SQL を Python の `executescript` で当てた（SQL の中身は同じだが、当てる道具は違う）。結果は 1-2 の SQL の読みと一致する。

---

## 2. `justParryExcludedCodes` の今の中身と注記の全文

中身＝**`model.MoveCodeDriveReversal`（`"drive_reversal"`）の 1 つだけ**（`internal/model/move.go:36`）。

`internal/service/punishfinder/constants.go:43-61` の写し:

```go
// justParryExcludedCodes はジャストパリィタブの走査から完全に外す相手技の code。
//
// ★★ブロックタブからは外さない。外すのはジャストパリィタブだけである。
//
// drive_reversal(M31-04 / SM-098): 開発者の逐語(2026-09-08)は
//
//	「ドライブリバーサルは一律ガードフレームが-6になる。ジャストパリィは27F(特殊な技のため、
//	 他の技と算出法が違う可能性があるため記載。ただこの技をジャストパリィすることは
//	 ないので取り扱わなくてもいい)」
//
// ⇒ 27F という事実は moves.recovery に残す(捨てると次に誰かが同じことを調べ直す)。
// ⇒ 走査には出さない。本集合がその「出さない」の実体である。
//
// ★recovery を NULL のままにする案は採らなかった。それでは「出ない」にならず、
// 手動確認レーンへ reason=data_missing として出る(pass 1 の d/e 分岐)。
// 事実を捨てたうえに画面へ出る、という最悪の組み合わせになる。
var justParryExcludedCodes = map[string]bool{
	model.MoveCodeDriveReversal: true,
}
```

判定する側の注記（`internal/service/punishfinder/scan.go:208-213`。b ・c の判定〔同 `:193-200`〕より後の `case model.PunishGuardTypeJustParry:` の中にある）:

```go
	case model.PunishGuardTypeJustParry:
		// ★JP タブからだけ外す技(M31-04)。手動確認レーンにも出さない ——
		//   「取り扱わなくてもいい」であって「判断を人に回す」ではないため。
		//   ブロックタブでは通常どおり走査される(上の case を通る)。
		if justParryExcludedCodes[om.Code] {
			return 0, "", false
		}
```

★事実として: 「手動確認レーンにも出さない」の文は `constants.go` の注記には無く、`scan.go:209` の注記にある。`constants.go` の注記は「走査には出さない」と、`recovery` が NULL のとき（e 分岐）に手動確認へ出ることへの言及だけで、damage が NULL のとき（b 分岐）には触れていない。

golden の凍結（§4-1 の写しのとおり）: `internal/service/punishfinder/scan_golden_test.go:193` の合成の相手技 111（`drive_reversal` ・damage 無し）が、`testdata/scan_golden.json` の 8 ケース（`block/*` 4 ・`just_parry/*` 4）すべてで `manualReviewNodes` に `reasonCode: unknown_damage` として出ている:

```
[0]/tree/manualReviewNodes[4] {'moveId': 111, 'code': 'drive_reversal', 'reasonCode': 'unknown_damage'}
[1]/tree/manualReviewNodes[4] {'moveId': 111, 'code': 'drive_reversal', 'reasonCode': 'unknown_damage'}
[2]/tree/manualReviewNodes[4] {'moveId': 111, 'code': 'drive_reversal', 'reasonCode': 'unknown_damage'}
[3]/tree/manualReviewNodes[4] {'moveId': 111, 'code': 'drive_reversal', 'reasonCode': 'unknown_damage'}
[4]/tree/manualReviewNodes[5] {'moveId': 111, 'code': 'drive_reversal', 'reasonCode': 'unknown_damage'}
[5]/tree/manualReviewNodes[5] {'moveId': 111, 'code': 'drive_reversal', 'reasonCode': 'unknown_damage'}
[6]/tree/manualReviewNodes[5] {'moveId': 111, 'code': 'drive_reversal', 'reasonCode': 'unknown_damage'}
[7]/tree/manualReviewNodes[5] {'moveId': 111, 'code': 'drive_reversal', 'reasonCode': 'unknown_damage'}
```

（ケース名は順に `block/full` ・`block/no-totals` ・`block/no-preset` ・`block/no-starters` ・`just_parry/full` ・`just_parry/no-totals` ・`just_parry/no-preset` ・`just_parry/no-starters`）

---

## 3. 画面に出るか

**0 件 ⇒ 今の seed では起きない。** seed の `drive_reversal` は全キャラで damage＝500 なので、b 分岐（damage IS NULL）には当たらず、ジャストパリィのタブでは `justParryExcludedCodes` の判定まで進んで外れる。画面での確かめは、対象が 0 件のため行っていない。

★seed の外の経路（事実のみ）: アプリの技の編集（`internal/repository/move/edit.go` の `UpdateMoveFields`）は `Damage *int` で、nil は「変えない」の意味である（`if f.Damage != nil { add("damage", *f.Damage) }`）。⇒ この経路では damage を NULL へ戻せない。

---

## 4. 新しいキャラの追従（M43 のデータの追従）で入りうるか

- **`drive_reversal` は CSV から作られない。** CSV（`character_data/*.csv`）は攻撃技と `drive_parry` だけを持ち、`drive_reversal` は手書きの分である（`character_data/seed-progress.md:75` ・`:462`「`000004` では全 31 キャラが持つが **CSV には無く**」「値の形は `000004` の既存行に合わせる」）。
- **直近の追従（M43-08・アルジュン）では、生成器の表に damage 500 が固定で書いてある**（`internal/seedgen/generate_m4308.go:71`）:

```go
	{code: "drive_reversal", nameJA: "ドライブリバーサル", damage: m4308IntPtr(500), onBlock: m4308IntPtr(-6), recovery: m4308IntPtr(27)},
```

  同ファイル `:21` の注記＝「drive_reversal は 000004 の 31 行がすべて同じ値(damage 500 ・on_block -6 ・recovery 27)」。この表はアルジュン専用（`M4308Stem = "000015_data_seed_arjun"`）で、次のキャラでは同じ形の手書きの表を新しく書くことになる（そのとき damage を書き落とせば NULL になりうる。書き落とさなければ入らない）。
- **CSV の書き方で damage を空欄にする行はある**（全 2,827 行のうち 3 行。いずれも `special` で、`drive_reversal` ではない）:

```
csv_rows 2827 damage_empty 3 {'special': 3}
blanka blanka_chan_bomb ブランカちゃん爆弾 '' proj=true
ingrid vanishing_sun_backward サンバニッシュ（後方） '' proj=false
lily condor_wind_light 弱コンドルウィンド '' proj=false
```

  ⇒ CSV は damage の空欄を許す書き方である。ただし `drive_reversal` は CSV を通らないので、CSV の空欄が `drive_reversal` の NULL になる経路は今は無い。

---

## 検査

- `bash scripts/check-md-emphasis.sh docs/progress/20261108-punish-jp-exclusion-seed-check-report.md` の結果は下の「検査の出力」に貼る。

### 検査の出力

```
# Markdown の閉じない強調の検査

対象 commit: `b173446` / 対象 1 ファイル
判定: CommonMark 実装で描画し(フェンス内は除外 ・行をまたぐ強調は段落で判定)、コードスパンを除いた出力にリテラルの `**` が残る行
描画の部品: markdown-it-py 4.2.0 / Python 3.13.18(ベースラインの測定: markdown-it-py 4.2.0)


検出: 0 行(ファイル指定のためベースライン比較を行わない)
```

（exit 0。本節を書き足した後にも回し直した）
