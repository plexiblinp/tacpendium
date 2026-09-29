package migration_test

import (
	"database/sql"
	"encoding/json"
	"testing"
)

// M47-04(マイグレ 000010・CHANGE-245 c)の投入結果を固定する。
//
// ★本サブが最も落としてはいけないのは 2 つである。
//
//	(1) 既存の `states` を 1 文字も変えないこと —— custom_states は JSON 1 列であり、
//	    `safe_jump` は `states` の外へ足すキーである。⇒ v9 の値と、v10 から `safe_jump` を
//	    外した値が一致することを全キャラで見る。
//	(2) down で v9 と同じ形へ戻ること —— NULL だった 14 キャラは NULL へ戻る。

// m4704SafeJumpTrue は真安全飛びの値(＝開発者が確認した前ジャンプの全体F)。
// 5F ＝ 真 − 1、6F ＝ 真 − 2。★豪鬼は 43(当時 moves の jump_forward.total=45 は設定ミス＝開発者。000011＝M43-03 で 43 へ直した)。
var m4704SafeJumpTrue = map[string]int{
	"ryu": 43, "ken": 43, "ingrid": 43, "c_viper": 43, "dhalsim": 73, "terry": 43, "guile": 43,
	"lily": 45, "kimberly": 43, "juri": 43, "mai": 43, "zangief": 44, "manon": 43, "m_bison": 43,
	"rashid": 43, "jamie": 43, "luke": 43, "marisa": 43, "jp": 43, "aki": 45, "akuma": 43,
	"alex": 43, "blanka": 43, "cammy": 43, "chun_li": 47, "dee_jay": 43, "e_honda": 43, "ed": 43,
	"elena": 43, "sagat": 43, "yasmine": 43,
}

// m4704Snapshot は code → custom_states(NULL は valid=false)を返す。
func m4704Snapshot(t *testing.T, db *sql.DB) map[string]sql.NullString {
	t.Helper()
	rows, err := db.Query(`SELECT code, custom_states FROM characters ORDER BY code`)
	if err != nil {
		t.Fatalf("characters を引けない: %v", err)
	}
	defer rows.Close()
	out := map[string]sql.NullString{}
	for rows.Next() {
		var code string
		var cs sql.NullString
		if err := rows.Scan(&code, &cs); err != nil {
			t.Fatalf("scan: %v", err)
		}
		out[code] = cs
	}
	if err := rows.Err(); err != nil {
		t.Fatalf("rows: %v", err)
	}
	return out
}

func TestRun_M4704_SafeJumpSeed(t *testing.T) {
	m, db := newMigrator(t)
	defer db.Close()

	if err := m.Migrate(9); err != nil {
		t.Fatalf("migrate to 9: %v", err)
	}
	before := m4704Snapshot(t, db)
	if len(before) != len(m4704SafeJumpTrue) {
		t.Fatalf("characters = %d, 期待表 = %d(キャラが増えたら期待表へ足す)", len(before), len(m4704SafeJumpTrue))
	}

	if err := m.Migrate(10); err != nil {
		t.Fatalf("migrate to 10: %v", err)
	}
	after := m4704Snapshot(t, db)

	for code, wantTrue := range m4704SafeJumpTrue {
		cs, ok := after[code]
		if !ok || !cs.Valid {
			t.Errorf("%s: custom_states が NULL のままである", code)
			continue
		}
		// 値。
		var doc struct {
			SafeJump *struct {
				True int `json:"true"`
				F5   int `json:"f5"`
				F6   int `json:"f6"`
			} `json:"safe_jump"`
		}
		if err := json.Unmarshal([]byte(cs.String), &doc); err != nil {
			t.Fatalf("%s: JSON として読めない: %v", code, err)
		}
		if doc.SafeJump == nil {
			t.Errorf("%s: safe_jump が無い", code)
			continue
		}
		if doc.SafeJump.True != wantTrue || doc.SafeJump.F5 != wantTrue-1 || doc.SafeJump.F6 != wantTrue-2 {
			t.Errorf("%s: safe_jump = %+v, want true=%d f5=%d f6=%d", code, *doc.SafeJump, wantTrue, wantTrue-1, wantTrue-2)
		}

		// (1) `states` は変わらない。safe_jump を外した値が v9 と一致する(NULL だったキャラは {})。
		var stripped string
		if err := db.QueryRow(`SELECT json_remove(custom_states, '$.safe_jump') FROM characters WHERE code = ?`, code).Scan(&stripped); err != nil {
			t.Fatalf("%s: json_remove: %v", code, err)
		}
		prev := before[code]
		if !prev.Valid {
			if stripped != "{}" {
				t.Errorf("%s: v9 は NULL だったのに safe_jump 以外のキーが残る: %s", code, stripped)
			}
			continue
		}
		var canonPrev string
		if err := db.QueryRow(`SELECT json(?)`, prev.String).Scan(&canonPrev); err != nil {
			t.Fatalf("%s: json(): %v", code, err)
		}
		if stripped != canonPrev {
			t.Errorf("%s: states が変わった\n v9 : %s\n v10: %s", code, canonPrev, stripped)
		}

		// 既存の読み手と同じ形(`states` だけを持つ構造体)で読んで、知らないキーが無視されること。
		var reader struct {
			States []struct {
				Code string `json:"code"`
			} `json:"states"`
		}
		if err := json.Unmarshal([]byte(cs.String), &reader); err != nil {
			t.Errorf("%s: states の読み手が壊れた: %v", code, err)
		}
		var prevReader struct {
			States []struct {
				Code string `json:"code"`
			} `json:"states"`
		}
		_ = json.Unmarshal([]byte(prev.String), &prevReader)
		if len(reader.States) != len(prevReader.States) {
			t.Errorf("%s: states の件数 %d → %d", code, len(prevReader.States), len(reader.States))
		}
	}

	// (2) down で v9 と同じ形へ戻る(文字列で一致。NULL は NULL)。
	if err := m.Migrate(9); err != nil {
		t.Fatalf("migrate down to 9: %v", err)
	}
	down := m4704Snapshot(t, db)
	for code, prev := range before {
		got := down[code]
		if got.Valid != prev.Valid {
			t.Errorf("%s: down 後の NULL が v9 と違う(v9 valid=%v, down valid=%v)", code, prev.Valid, got.Valid)
			continue
		}
		if !prev.Valid {
			continue
		}
		var canonPrev, canonGot string
		if err := db.QueryRow(`SELECT json(?), json(?)`, prev.String, got.String).Scan(&canonPrev, &canonGot); err != nil {
			t.Fatalf("%s: json(): %v", code, err)
		}
		if canonPrev != canonGot {
			t.Errorf("%s: down 後が v9 と違う\n v9  : %s\n down: %s", code, canonPrev, canonGot)
		}
	}

	// up をもう一度当てても同じ値になる(up → down → up)。
	if err := m.Migrate(10); err != nil {
		t.Fatalf("re-up to 10: %v", err)
	}
	again := m4704Snapshot(t, db)
	for code, cs := range after {
		if again[code] != cs {
			t.Errorf("%s: 2 度目の up が 1 度目と違う\n 1: %v\n 2: %v", code, cs, again[code])
		}
	}
}
