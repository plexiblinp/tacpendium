package migration_test

import (
	"fmt"
	"sort"
	"strings"
	"testing"
)

// M43-17(マイグレ 000019 ・000020)の契約テスト。SF6 の 2026-12-17 のバランス調整の反映を固定する。
//
// ★落としてはいけないもの(チェックリスト §0.2 の最重要ゲート):
//
//	(1) 直したのが Plan で承認した行と値だけ —— moves の全行 ・全列を v18 と v20 で突き合わせ、差分が
//	    期待表(下の m4317WantValueDiffs。★マイグレの SQL ・seedgen の表を写さず、承認した表から独立に書いた)と
//	    印の列とで完全に一致する。足した行は 8 行だけ。games は current_data_version だけが変わる。
//	(2) 利用者の行を壊さない —— 利用者が技の画面で編集した値は上書きしない。利用者が足した技は残る。
//	    moves ・games ・preset_aliases 以外の表は 1 行も変わらない。
//	(3) down が忠実 —— v20 → v18 の結果が、up の前の v18 と全表 ・全行で一致する(sqlite_sequence を除く)。
//
// ★本ファイルの終点は v20 である。000019(層 B)が moves を、000020(層 A)が games の版だけを書く
// (2 本に分けた理由は internal/seedgen/generate_m4317.go の冒頭)。2 本を 1 組として v18 → v20 を見る。
// ★間の v19 では games がまだ動かないことも見る(000019 が games へ書かないこと)。

const (
	m4317FromVersion = 18
	m4317Version     = 20
)

// m4317WantValueDiffs は Plan で承認した値の変更(キャラ/技 列: 旧 → 新)。98 個 ・64 行。
var m4317WantValueDiffs = []string{
	"ryu/standing_heavy_punch on_block: -2 → -3",
	"ryu/rush_standing_heavy_punch on_block: 2 → 1",
	"ryu/standing_heavy_kick on_block: 1 → 3",
	"ryu/rush_standing_heavy_kick on_block: 5 → 7",
	"ryu/high_double_strike on_block: -8 → 3",
	"ken/standing_heavy_kick on_block: -5 → -4",
	"ken/rush_standing_heavy_kick on_block: -1 → 0",
	"ken/forward_step_kick on_hit: 3 → 2",
	"ken/crouching_light_kick chain_cancel_total: 13 → 12",
	"ingrid/crouching_medium_kick on_hit: 1 → 2",
	"ingrid/rush_crouching_medium_kick on_hit: 5 → 6",
	"ingrid/sun_flare_lv1 active: 6 → 8",
	"ingrid/sun_flare_lv1 recovery: 21 → 19",
	"ingrid/rush_sun_flare_lv1 active: 6 → 8",
	"ingrid/rush_sun_flare_lv1 recovery: 21 → 19",
	"c_viper/crouching_medium_kick recovery: 17 → 19",
	"c_viper/crouching_medium_kick total: 27 → 29",
	"c_viper/rush_crouching_medium_kick recovery: 17 → 19",
	"c_viper/rush_crouching_medium_kick total: 38 → 40",
	"terry/sa2_twin_geyser recovery: 43 → 42",
	"terry/sa2_twin_geyser total: 70 → 69",
	"lily/crouching_medium_punch startup: 8 → 7",
	"lily/crouching_medium_punch total: 28 → 27",
	"lily/crouching_medium_punch on_block: -3 → -2",
	"lily/rush_crouching_medium_punch startup: 19 → 18",
	"lily/rush_crouching_medium_punch total: 39 → 38",
	"lily/rush_crouching_medium_punch on_block: 1 → 2",
	"lily/horn_breaker recovery: 18 → 20",
	"lily/horn_breaker total: 35 → 37",
	"lily/rush_horn_breaker recovery: 18 → 20",
	"lily/rush_horn_breaker total: 46 → 48",
	"kimberly/standing_heavy_kick on_block: 2 → 3",
	"kimberly/rush_standing_heavy_kick on_block: 6 → 7",
	"kimberly/hisen_kick on_block: -3 → -2",
	"kimberly/rush_hisen_kick on_block: 1 → 2",
	"mai/crouching_medium_punch on_hit: 5 → 4",
	"mai/rush_crouching_medium_punch on_hit: 9 → 8",
	"zangief/german_suplex startup: 5 → 8",
	"zangief/german_suplex total: 30 → 33",
	"zangief/brain_buster startup: 5 → 8",
	"zangief/brain_buster total: 30 → 33",
	"zangief/siberian_express recovery: 41 → 55",
	"zangief/siberian_express total: 70 → 84",
	"zangief/siberian_express_od recovery: 44 → 55",
	"zangief/siberian_express_od total: 68 → 79",
	"zangief/rush_siberian_express recovery: 41 → 55",
	"zangief/rush_siberian_express total: 81 → 95",
	"zangief/rush_siberian_express_od recovery: 44 → 55",
	"zangief/rush_siberian_express_od total: 79 → 90",
	"manon/degage_heavy on_block: -9 → -10",
	"manon/rush_degage_heavy on_block: -9 → -10",
	"m_bison/crouching_heavy_punch on_block: -9 → -4",
	"m_bison/rush_crouching_heavy_punch on_block: -5 → 0",
	"jamie/intoxicated_assault_1hit on_block: -11 → -10",
	"alex/standing_heavy_kick_holding on_block: 2 → 3",
	"alex/rush_standing_heavy_kick_holding on_block: 6 → 7",
	"blanka/aerial_rolling_attack_od recovery: 15 → 19",
	"blanka/aerial_rolling_attack_od total: 40 → 44",
	"blanka/aerial_rolling_attack_od on_block: 1 → -3",
	"blanka/lightning_beast_od_aerial_rolling_attack recovery: 15 → 19",
	"blanka/lightning_beast_od_aerial_rolling_attack total: 40 → 44",
	"blanka/lightning_beast_od_aerial_rolling_attack on_block: 1 → -3",
	"chun_li/hakkei on_block: -1 → 1",
	"chun_li/rush_hakkei on_block: 3 → 5",
	"chun_li/serenity_stream_cancel active: 37 → 32",
	"chun_li/serenity_stream_cancel total: 37 → 32",
	"chun_li/sa1_aerial_kikosho on_block: -20 → -18",
	"dee_jay/waning_moon on_block: 1 → 2",
	"e_honda/crouching_medium_punch on_hit: 3 → 5",
	"e_honda/rush_crouching_medium_punch on_hit: 7 → 9",
	"e_honda/crouching_heavy_punch startup: 11 → 10",
	"e_honda/crouching_heavy_punch active: 4 → 5",
	"e_honda/crouching_heavy_punch recovery: 19 → 18",
	"e_honda/crouching_heavy_punch total: 33 → 32",
	"e_honda/rush_crouching_heavy_punch startup: 22 → 21",
	"e_honda/rush_crouching_heavy_punch active: 4 → 5",
	"e_honda/rush_crouching_heavy_punch recovery: 19 → 18",
	"e_honda/rush_crouching_heavy_punch total: 44 → 43",
	"ed/crouching_light_punch on_hit: 3 → 4",
	"ed/rush_crouching_light_punch on_hit: 7 → 8",
	"elena/trunk_slap_2hits on_block: -11 → -17",
	"yasmine/standing_heavy_punch damage: 800 → 900",
	"yasmine/rush_standing_heavy_punch damage: 800 → 900",
	"yasmine/bayani_od_alon on_block: -1 → 1",
	"yasmine/talim_ng_hangin_od startup: 20 → 17",
	"yasmine/talim_ng_hangin_od total: 49 → 46",
	"yasmine/rush_talim_ng_hangin_od startup: 31 → 28",
	"yasmine/rush_talim_ng_hangin_od total: 60 → 57",
	"yasmine/linya_ng_liwanag startup: 22 → 20",
	"yasmine/linya_ng_liwanag total: 54 → 52",
	"yasmine/rush_linya_ng_liwanag startup: 33 → 31",
	"yasmine/rush_linya_ng_liwanag total: 65 → 63",
	"arjun/breathing_ring active: 32 → 42",
	"arjun/rush_breathing_ring active: 32 → 42",
	"arjun/breathing_ring_od startup: 17 → 15",
	"arjun/breathing_ring_od active: 32 → 79",
	"arjun/rush_breathing_ring_od startup: 28 → 26",
	"arjun/rush_breathing_ring_od active: 32 → 79",
}

// m4317NewMoves は足した 8 行(キャラ/技)。
var m4317NewMoves = []string{
	"ed/psycho_flicker_max_holding_light", "ed/psycho_flicker_max_holding_medium", "ed/psycho_flicker_max_holding_heavy",
	"ed/rush_psycho_flicker_max_holding_light", "ed/rush_psycho_flicker_max_holding_medium", "ed/rush_psycho_flicker_max_holding_heavy",
	"yasmine/linya_ng_liwanag_holding", "yasmine/rush_linya_ng_liwanag_holding",
}

// m4317UserEdited は利用者が up の前に技の画面で編集した値(キャラ/技 列 値)。up はこの列を上書きしない。
const (
	m4317UserEditedKey = "ryu/high_double_strike"
	m4317UserEditedCol = "on_block"
	m4317UserEditedVal = -7 // seed の値は -8(up が直すのは -8 のままの行だけ)
)

func TestRun_M4317_SF61217Balance(t *testing.T) {
	m, db := newMigrator(t)
	defer db.Close()
	if err := m.Migrate(m4317FromVersion); err != nil {
		t.Fatalf("up to v%d: %v", m4317FromVersion, err)
	}
	if got := scanInt(t, db, `SELECT count(*) FROM games WHERE code = 'sf6' AND current_data_version = '2026.08.03.01'`); got != 1 {
		t.Fatalf("前提: v18 の current_data_version が 2026.08.03.01 でない")
	}
	if got := scanInt(t, db, `SELECT count(*) FROM moves WHERE last_changed_game_version IS NOT NULL`); got != 0 {
		t.Fatalf("前提: v18 で印の付いた技 = %d, want 0", got)
	}
	// 利用者の行を仕込む: (a) 技の値の編集 (b) 利用者が足した技。
	if _, err := db.Exec(`UPDATE moves SET on_block = ? WHERE code = 'high_double_strike'
		AND character_id = (SELECT id FROM characters WHERE code = 'ryu')`, m4317UserEditedVal); err != nil {
		t.Fatalf("利用者の編集を仕込めない: %v", err)
	}
	if _, err := db.Exec(`INSERT INTO moves (character_id, code, category, damage, startup, active, total, recovery, raw_data)
		SELECT id, 'm4317_user_move', 'normal', 100, 5, 2, 10, 4, '{"m43_17":"user"}' FROM characters WHERE code = 'ed'`); err != nil {
		t.Fatalf("利用者の技を仕込めない: %v", err)
	}
	before := m4308Dump(t, db)
	beforeMoves := m4303MovesSnapshot(t, db)

	// 間の v19: 000019 は games へ書かない(版はまだ 2026.08.03.01)。
	if err := m.Migrate(m4317FromVersion + 1); err != nil {
		t.Fatalf("up to v%d: %v", m4317FromVersion+1, err)
	}
	if got := scanInt(t, db, `SELECT count(*) FROM games WHERE code = 'sf6' AND current_data_version = '2026.08.03.01'`); got != 1 {
		t.Errorf("v19 で current_data_version が動いた(000019 は games へ書かない)")
	}

	if err := m.Migrate(m4317Version); err != nil {
		t.Fatalf("up to v%d: %v", m4317Version, err)
	}
	after := m4308Dump(t, db)
	afterMoves := m4303MovesSnapshot(t, db)

	// (1) moves の差分＝期待表 ＋ 印 ＋ 足した 8 行。
	var want []string
	marked := map[string]bool{}
	for _, d := range m4317WantValueDiffs {
		key := d[:strings.Index(d, " ")]
		marked[key] = true
		if strings.HasPrefix(d, m4317UserEditedKey+" "+m4317UserEditedCol+":") {
			continue // 利用者が編集した値は上書きしない
		}
		want = append(want, d)
	}
	for key := range marked {
		want = append(want, fmt.Sprintf("%s last_changed_game_version: NULL → 2026.12.17.01", key))
	}
	for _, key := range m4317NewMoves {
		want = append(want, key+": 行が増えた")
	}
	sort.Strings(want)
	if len(m4317WantValueDiffs) != 98 || len(marked) != 64 || len(m4317NewMoves) != 8 {
		t.Fatalf("期待表の件数 = 値 %d ・行 %d ・足した行 %d, want 98 ・64 ・8", len(m4317WantValueDiffs), len(marked), len(m4317NewMoves))
	}
	got := m4303MovesDiff(beforeMoves, afterMoves)
	if strings.Join(got, "\n") != strings.Join(want, "\n") {
		t.Errorf("moves の差分が期待と違う\n got(%d):\n  %s\n want(%d):\n  %s",
			len(got), strings.Join(got, "\n  "), len(want), strings.Join(want, "\n  "))
	}
	// 足した行の印 ・値の形(印は 8 行とも 2026.12.17.01)。
	for _, key := range m4317NewMoves {
		if afterMoves[key]["last_changed_game_version"] != "2026.12.17.01" || afterMoves[key]["is_derived"] != "1" {
			t.Errorf("%s: 印 ・is_derived = %s ・%s", key, afterMoves[key]["last_changed_game_version"], afterMoves[key]["is_derived"])
		}
	}
	if v := afterMoves[m4317UserEditedKey][m4317UserEditedCol]; v != fmt.Sprint(m4317UserEditedVal) {
		t.Errorf("利用者が編集した %s %s = %s, want %d(上書きしない)", m4317UserEditedKey, m4317UserEditedCol, v, m4317UserEditedVal)
	}
	if got := scanInt(t, db, `SELECT count(*) FROM games WHERE code = 'sf6' AND current_data_version = '2026.12.17.01'`); got != 1 {
		t.Errorf("current_data_version が 2026.12.17.01 に上がっていない")
	}
	// (2) moves ・games ・preset_aliases 以外の表は 1 行も変わらない。preset_aliases は足した 8 行の official_ja_move だけ増える。
	for table, rows := range before {
		var lost, added int
		for r := range rows {
			if !after[table][r] {
				lost++
			}
		}
		for r := range after[table] {
			if !rows[r] {
				added++
			}
		}
		switch table {
		case "moves":
			if lost != 64 || added != 72 {
				t.Errorf("moves: 変わった行 %d ・増えた行(変わった行を含む) %d, want 64 ・72", lost, added)
			}
		case "games":
			if lost != 1 || added != 1 {
				t.Errorf("games: 変わった行 %d ・%d, want 1 ・1", lost, added)
			}
		case "preset_aliases":
			if lost != 0 || added != 8 {
				t.Errorf("preset_aliases: 消えた %d ・増えた %d, want 0 ・8", lost, added)
			}
		default:
			if lost != 0 || added != 0 {
				t.Errorf("%s: 消えた %d ・増えた %d, want 0 ・0(本マイグレは触らない)", table, lost, added)
			}
		}
	}
	if got := scanInt(t, db, `SELECT count(*) FROM preset_aliases pa JOIN presets p ON p.id = pa.preset_id
		JOIN moves m ON m.id = pa.move_id WHERE p.code = 'official_ja_move' AND m.last_changed_game_version = '2026.12.17.01'
		AND m.is_derived = 1 AND m.code LIKE '%holding%'
		AND m.code IN ('psycho_flicker_max_holding_light','psycho_flicker_max_holding_medium','psycho_flicker_max_holding_heavy',
		'rush_psycho_flicker_max_holding_light','rush_psycho_flicker_max_holding_medium','rush_psycho_flicker_max_holding_heavy',
		'linya_ng_liwanag_holding','rush_linya_ng_liwanag_holding')`); got != 8 {
		t.Errorf("足した行の official_ja_move の別名 = %d, want 8", got)
	}
	if got := scanInt(t, db, `SELECT count(*) FROM moves r JOIN moves o ON o.id = r.original_move_id
		WHERE r.code IN ('rush_psycho_flicker_max_holding_light','rush_psycho_flicker_max_holding_medium',
		'rush_psycho_flicker_max_holding_heavy','rush_linya_ng_liwanag_holding') AND r.code = 'rush_' || o.code`); got != 4 {
		t.Errorf("足したラッシュ版の original_move_id が元技を指さない(%d/4)", got)
	}

	// (3) down は v18(利用者の行を含む)へ忠実に戻る。
	if err := m.Migrate(m4317FromVersion); err != nil {
		t.Fatalf("down to v%d: %v", m4317FromVersion, err)
	}
	back := m4308Dump(t, db)
	var diffs []string
	for table := range before {
		for r := range before[table] {
			if !back[table][r] {
				diffs = append(diffs, "消えた "+table+": "+r)
			}
		}
		for r := range back[table] {
			if !before[table][r] {
				diffs = append(diffs, "残った "+table+": "+r)
			}
		}
	}
	sort.Strings(diffs)
	if len(diffs) > 0 {
		if len(diffs) > 20 {
			diffs = diffs[:20]
		}
		t.Errorf("down が v18 と一致しない(先頭 20 件): %v", diffs)
	}
}
