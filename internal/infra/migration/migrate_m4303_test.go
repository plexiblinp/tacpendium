package migration_test

import (
	"database/sql"
	"fmt"
	"sort"
	"strings"
	"testing"
)

// M43-03(マイグレ 000011・D-1041)のデータの訂正を固定する。
//
// ★本サブが最も落としてはいけないのは 2 つである。
//
//	(1) 直したのが開発者の確かめた行と値だけであること —— moves の全行・全列と
//	    move_derivations の全行を v10 と v11 で突き合わせ、差分が期待表と完全に一致することを見る
//	    (直した行が直ったことと、直さない行が変わらないことの両方＝playbook §4.75)。
//	(2) down が忠実であること —— v11 → v10 の結果を、fresh DB を v10 まで当てた実状態
//	    (グラウンドトゥルース)と全行で突き合わせる(playbook §4.17.3)。

// m4303Version は本サブのマイグレの版。
const m4303Version = 11

// m4303DhalsimProjectiles は開発者が「弾」と確定したダルシムの 22 行(is_projectile 0 → 1)。
// ★yoga_blast_*(ヨガブラスト)は同じ系統でも弾ではない。⇒ 本表に入れない。
var m4303DhalsimProjectiles = []string{
	"yoga_fire_light", "yoga_fire_medium", "yoga_fire_heavy", "yoga_fire_od",
	"yoga_fire_holding_light", "yoga_fire_holding_medium", "yoga_fire_holding_heavy",
	"yoga_arch_light", "yoga_arch_medium", "yoga_arch_heavy", "yoga_arch_od",
	"yoga_flame_light", "yoga_flame_medium", "yoga_flame_heavy", "yoga_flame_od",
	"yoga_comet_light", "yoga_comet_medium", "yoga_comet_heavy", "yoga_comet_od",
	"sa2_yoga_sunburst", "sa2_yoga_sunburst_holding", "sa2_yoga_sunburst_max_holding",
}

// m4303AkumaJumps は豪鬼の移動技(total 45 → 43。3 行とも＝M43-03 §9.4-1 で開発者が確定)。
var m4303AkumaJumps = []string{"jump_neutral", "jump_forward", "jump_back"}

// m4303Derivations は足す派生の行(キャラ, 子, 親)。範囲と親は M43-03 §9.4-2 で開発者が決めた。
// ダルシムのヨガコメットは 3 つのジャンプ、キャミィの 5 行は前ジャンプだけ。計 17 行。
func m4303Derivations() [][3]string {
	var out [][3]string
	for _, c := range []string{"yoga_comet_light", "yoga_comet_medium", "yoga_comet_heavy", "yoga_comet_od"} {
		for _, p := range m4303AkumaJumps {
			out = append(out, [3]string{"dhalsim", c, p})
		}
	}
	for _, c := range []string{"cannon_strike_light", "cannon_strike_medium", "cannon_strike_heavy", "cannon_strike_od", "sa2_aerial_killer_bee_spin"} {
		out = append(out, [3]string{"cammy", c, "jump_forward"})
	}
	return out
}

// m4303MovesSnapshot は「キャラ/技 code」→「全列の値を連結した文字列」を返す。
// ★SELECT * で列を名指ししない。⇒ 列が増えても、どの列の変化も差分に出る。
func m4303MovesSnapshot(t *testing.T, db *sql.DB) map[string]map[string]string {
	t.Helper()
	rows, err := db.Query(`SELECT c.code AS chara_code, m.* FROM moves m JOIN characters c ON c.id = m.character_id`)
	if err != nil {
		t.Fatalf("moves を引けない: %v", err)
	}
	defer rows.Close()
	cols, err := rows.Columns()
	if err != nil {
		t.Fatalf("columns: %v", err)
	}
	out := map[string]map[string]string{}
	for rows.Next() {
		vals := make([]any, len(cols))
		ptrs := make([]any, len(cols))
		for i := range vals {
			ptrs[i] = &vals[i]
		}
		if err := rows.Scan(ptrs...); err != nil {
			t.Fatalf("scan: %v", err)
		}
		rec := map[string]string{}
		for i, c := range cols {
			switch v := vals[i].(type) {
			case nil:
				rec[c] = "NULL"
			case []byte:
				rec[c] = string(v)
			default:
				rec[c] = fmt.Sprint(v)
			}
		}
		out[rec["chara_code"]+"/"+rec["code"]] = rec
	}
	if err := rows.Err(); err != nil {
		t.Fatalf("rows: %v", err)
	}
	if len(out) == 0 {
		t.Fatal("moves から 1 行も読めていない(テストが空回りしている)")
	}
	return out
}

// m4303DerivationsSnapshot は move_derivations の全行を「キャラ/子<-親」の集合で返す。
func m4303DerivationsSnapshot(t *testing.T, db *sql.DB) map[string]bool {
	t.Helper()
	rows, err := db.Query(`SELECT cc.code, c.code, p.code FROM move_derivations d
		JOIN moves c ON c.id = d.child_move_id JOIN moves p ON p.id = d.parent_move_id
		JOIN characters cc ON cc.id = c.character_id`)
	if err != nil {
		t.Fatalf("move_derivations を引けない: %v", err)
	}
	defer rows.Close()
	out := map[string]bool{}
	for rows.Next() {
		var ch, child, parent string
		if err := rows.Scan(&ch, &child, &parent); err != nil {
			t.Fatalf("scan: %v", err)
		}
		out[ch+"/"+child+"<-"+parent] = true
	}
	if err := rows.Err(); err != nil {
		t.Fatalf("rows: %v", err)
	}
	return out
}

// m4303MovesDiff は before → after の列単位の差分を「キャラ/技 列: 前 → 後」の並びで返す。
func m4303MovesDiff(before, after map[string]map[string]string) []string {
	var diffs []string
	for key, b := range before {
		a, ok := after[key]
		if !ok {
			diffs = append(diffs, key+": 行が消えた")
			continue
		}
		for col, bv := range b {
			if a[col] != bv {
				diffs = append(diffs, fmt.Sprintf("%s %s: %s → %s", key, col, bv, a[col]))
			}
		}
	}
	for key := range after {
		if _, ok := before[key]; !ok {
			diffs = append(diffs, key+": 行が増えた")
		}
	}
	sort.Strings(diffs)
	return diffs
}

func m4303SetDiff(before, after map[string]bool) []string {
	var diffs []string
	for k := range after {
		if !before[k] {
			diffs = append(diffs, "+"+k)
		}
	}
	for k := range before {
		if !after[k] {
			diffs = append(diffs, "-"+k)
		}
	}
	sort.Strings(diffs)
	return diffs
}

func TestRun_M4303_DataFix(t *testing.T) {
	m, db := newMigrator(t)
	defer db.Close()

	if err := m.Migrate(m4303Version - 1); err != nil {
		t.Fatalf("migrate to %d: %v", m4303Version-1, err)
	}
	// グラウンドトゥルース＝fresh DB を v10 まで当てた実状態。
	truthMoves := m4303MovesSnapshot(t, db)
	truthDer := m4303DerivationsSnapshot(t, db)

	// 期待する差分を独立に組み立てる(マイグレの SQL を写さない)。
	var wantMoves []string
	for _, c := range m4303DhalsimProjectiles {
		wantMoves = append(wantMoves, fmt.Sprintf("dhalsim/%s is_projectile: 0 → 1", c))
	}
	for _, c := range m4303AkumaJumps {
		wantMoves = append(wantMoves, fmt.Sprintf("akuma/%s total: 45 → 43", c))
	}
	sort.Strings(wantMoves)
	var wantDer []string
	for _, d := range m4303Derivations() {
		wantDer = append(wantDer, "+"+d[0]+"/"+d[1]+"<-"+d[2])
	}
	sort.Strings(wantDer)
	if len(wantMoves) != 25 || len(wantDer) != 17 {
		t.Fatalf("期待表の件数 = moves %d / 派生 %d, want 25 / 17(期待表を直したら件数も直すこと)", len(wantMoves), len(wantDer))
	}

	assertUp := func(label string) {
		t.Helper()
		gotMoves := m4303MovesDiff(truthMoves, m4303MovesSnapshot(t, db))
		if strings.Join(gotMoves, "\n") != strings.Join(wantMoves, "\n") {
			t.Errorf("%s: moves の差分が期待と違う\n got(%d):\n  %s\n want(%d):\n  %s", label,
				len(gotMoves), strings.Join(gotMoves, "\n  "), len(wantMoves), strings.Join(wantMoves, "\n  "))
		}
		gotDer := m4303SetDiff(truthDer, m4303DerivationsSnapshot(t, db))
		if strings.Join(gotDer, "\n") != strings.Join(wantDer, "\n") {
			t.Errorf("%s: move_derivations の差分が期待と違う\n got(%d):\n  %s\n want(%d):\n  %s", label,
				len(gotDer), strings.Join(gotDer, "\n  "), len(wantDer), strings.Join(wantDer, "\n  "))
		}
	}

	// (1) up。
	if err := m.Migrate(m4303Version); err != nil {
		t.Fatalf("migrate to %d: %v", m4303Version, err)
	}
	assertUp("up")

	// (2) down。★down の前に対象外の派生の組を 1 行仕込む(ryu の中足 ← 前ジャンプ)。
	//   「表を空にする」「キャラ単位で消す」誤実装は、この行と既存の行を消す(DES-003 §3.20)。
	if _, err := db.Exec(`INSERT INTO move_derivations (child_move_id, parent_move_id)
		SELECT c.id, p.id FROM moves c JOIN moves p ON p.character_id = c.character_id
		WHERE c.character_id = (SELECT id FROM characters WHERE code = 'ryu')
		  AND c.code = 'crouching_medium_kick' AND p.code = 'jump_forward'`); err != nil {
		t.Fatalf("対象外の派生を仕込めない: %v", err)
	}
	const outsider = "ryu/crouching_medium_kick<-jump_forward"
	if err := m.Migrate(m4303Version - 1); err != nil {
		t.Fatalf("migrate down to %d: %v", m4303Version-1, err)
	}
	if diffs := m4303MovesDiff(truthMoves, m4303MovesSnapshot(t, db)); len(diffs) != 0 {
		t.Errorf("down 後の moves が v%d と一致しない(%d 件):\n  %s", m4303Version-1, len(diffs), strings.Join(diffs, "\n  "))
	}
	gotDer := m4303SetDiff(truthDer, m4303DerivationsSnapshot(t, db))
	if strings.Join(gotDer, "\n") != "+"+outsider {
		t.Errorf("down 後の move_derivations の差分 = %v, want [+%s](仕込んだ対象外の行だけが残る)", gotDer, outsider)
	}
	if _, err := db.Exec(`DELETE FROM move_derivations WHERE child_move_id = (SELECT m.id FROM moves m
		JOIN characters c ON c.id = m.character_id WHERE c.code = 'ryu' AND m.code = 'crouching_medium_kick')`); err != nil {
		t.Fatalf("仕込んだ行を消せない: %v", err)
	}

	// (3) 当て直しても同じ結果になる。
	if err := m.Migrate(m4303Version); err != nil {
		t.Fatalf("migrate re-up to %d: %v", m4303Version, err)
	}
	assertUp("re-up")
}

// TestRun_M4303_KeepsUserEditedJumpTotal は、利用者が編集した豪鬼のジャンプの total を
// up も down も上書きしないことを固定する(total は PATCH /api/moves/:id で編集できる列)。
func TestRun_M4303_KeepsUserEditedJumpTotal(t *testing.T) {
	m, db := newMigrator(t)
	defer db.Close()

	if err := m.Migrate(m4303Version - 1); err != nil {
		t.Fatalf("migrate to %d: %v", m4303Version-1, err)
	}
	const q = `SELECT total FROM moves m JOIN characters c ON c.id = m.character_id
		WHERE c.code = 'akuma' AND m.code = ?`
	if _, err := db.Exec(`UPDATE moves SET total = 50 WHERE code = 'jump_back'
		AND character_id = (SELECT id FROM characters WHERE code = 'akuma')`); err != nil {
		t.Fatalf("編集を仕込めない: %v", err)
	}

	if err := m.Migrate(m4303Version); err != nil {
		t.Fatalf("migrate to %d: %v", m4303Version, err)
	}
	if got := scanInt(t, db, q, "jump_back"); got != 50 {
		t.Errorf("up 後の akuma/jump_back total = %d, want 50(利用者の編集を上書きした)", got)
	}
	// ★編集していない行は直っている(条件が効きすぎていないこと)。
	if got := scanInt(t, db, q, "jump_forward"); got != 43 {
		t.Errorf("up 後の akuma/jump_forward total = %d, want 43", got)
	}

	if err := m.Migrate(m4303Version - 1); err != nil {
		t.Fatalf("migrate down to %d: %v", m4303Version-1, err)
	}
	if got := scanInt(t, db, q, "jump_back"); got != 50 {
		t.Errorf("down 後の akuma/jump_back total = %d, want 50(利用者の編集を上書きした)", got)
	}
	if got := scanInt(t, db, q, "jump_forward"); got != 45 {
		t.Errorf("down 後の akuma/jump_forward total = %d, want 45", got)
	}
}
