package migration_test

import (
	"sort"
	"strings"
	"testing"
)

// M47-05 追補②: 連打版(単独で出せないチェーングループ員)と元技の対応を、実 seed で固定する。
//
// ★セットプレイ提案の計算(internal/service/setplay/rapid.go の rapidTable)は、連打版 R と元技 X を
// code の命名「<元技>_rapid」で結んでいる(データに明示の列が無いため)。命名が崩れると、
// 連打版が「直前の技」で差し込まれなくなり、ダルシム ・ザンギエフの提案が黙って変わる。⇒ ここで赤にする。
//
// 見ること:
//
//	(1) 単独で出せないチェーングループ員(chain_cancel_total 非 NULL ・親を持つ ・startup_basis が standalone/unknown)は、
//	    必ず code が "_rapid" で終わる。
//	(2) その元技(code から "_rapid" を外したもの)が、同じキャラのチェーングループ員として在る。
//	(3) 連打版が在るのはザンギエフ(3 行)とダルシム(1 行)だけである(増えたら、この表と計算の前提を見直す)。
func TestCanary_RapidVariantsNamedAfterBaseMove(t *testing.T) {
	m, db := newMigrator(t)
	defer db.Close()
	if err := m.Up(); err != nil {
		t.Fatalf("migrate up: %v", err)
	}

	rows, err := db.Query(`SELECT c.code, m.code FROM moves m JOIN characters c ON c.id = m.character_id
		WHERE m.chain_cancel_total IS NOT NULL AND m.total >= 1
		  AND m.startup_basis IN ('standalone', 'unknown')
		  AND EXISTS (SELECT 1 FROM move_derivations d WHERE d.child_move_id = m.id)
		ORDER BY c.code, m.code`)
	if err != nil {
		t.Fatalf("query: %v", err)
	}
	defer rows.Close()
	var got []string
	for rows.Next() {
		var ch, code string
		if err := rows.Scan(&ch, &code); err != nil {
			t.Fatalf("scan: %v", err)
		}
		got = append(got, ch+"/"+code)
		if !strings.HasSuffix(code, "_rapid") {
			t.Errorf("(1) 連打版の code が _rapid で終わらない: %s/%s", ch, code)
			continue
		}
		base := strings.TrimSuffix(code, "_rapid")
		var n int
		if err := db.QueryRow(`SELECT COUNT(*) FROM moves m JOIN characters c ON c.id = m.character_id
			WHERE c.code = ? AND m.code = ? AND m.chain_cancel_total IS NOT NULL`, ch, base).Scan(&n); err != nil {
			t.Fatalf("query base: %v", err)
		}
		if n != 1 {
			t.Errorf("(2) 連打版 %s/%s の元技 %s がチェーングループ員として在らない", ch, code, base)
		}
	}
	if err := rows.Err(); err != nil {
		t.Fatalf("rows: %v", err)
	}
	sort.Strings(got)
	want := "dhalsim/crouching_light_punch_rapid,zangief/crouching_light_kick_rapid,zangief/crouching_light_punch_rapid,zangief/standing_light_punch_rapid"
	if strings.Join(got, ",") != want {
		t.Errorf("(3) 連打版の行 = %s, want %s", strings.Join(got, ","), want)
	}
}
