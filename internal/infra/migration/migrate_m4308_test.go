package migration_test

import (
	"database/sql"
	"fmt"
	"sort"
	"strings"
	"testing"

	"github.com/plexiblinp/tacpendium/internal/seedgen"
)

// M43-08(マイグレ 000015)の契約テスト。新キャラ アルジュン(arjun)の投入を固定する。
//
// ★本サブが最も落としてはいけないのは 3 つである(チェックリスト §0.2 の最重要ゲート)。
//
//	(1) 既存の行が 1 行も変わらないこと —— v14 の全表の全行が v15 にそのまま在り、増えた行はアルジュンの行だけ
//	    (表ごとの件数で固定する)。
//	(2) down が忠実であること —— v15 → v14 の結果を、fresh DB を v14 まで当てた実状態と全表 ・全行で突き合わせる
//	    (playbook §4.17.3)。★戻さないものは 2 つ(000015 の down のヘッダ)——sqlite_sequence と、利用者が up の後に
//	    アルジュンで作った行(消さない。FK=OFF で走るため参照は宙吊りになる)。本テストは利用者の行を仕込まない。
//	(3) グラウンドトゥルース —— v15 のアルジュンの行が CSV ＋ 生成器の出力 ＋ 手書きの表と過不足なく一致すること
//	    (moves の code の集合と is_derived ・official_ja_move ・numeric / srk ・move_commands ・move_derivations ・
//	    custom_states ・移動系の total)。★CSV の列の値は csv_db_sync_test.go の 2 本が HEAD で見る。
//
// ★本ファイルの終点は v15(000015)である。HEAD の件数は migrate_test.go が持つ(SUPP-001 §5.5.2 (2))。
// ★000015 が固定済み(internal/migrationpin)になった後は、今の CSV ・生成器との照合(3)をしない(CSV を直すと赤になり、
// 新しいマイグレでは直らないため＝M43-07)。(1) の件数 ・(2) ・手書きの表との照合はそのまま。

const m4308Version = 15

// m4308AddedRows は v14 → v15 で表ごとに増える行の数(M43-08 の実測)。
//
//	characters        1
//	moves            94 ＝ CSV 84 ＋ system move 10(移動 9 ＋ drive_reversal)
//	preset_aliases  258 ＝ official_ja_move 94 ＋ numeric 82 ＋ srk 82(CSV 73 ＋ 移動系 9)
//	move_commands    51
//	move_derivations 13
var m4308AddedRows = map[string]int{
	"characters": 1, "moves": 94, "preset_aliases": 258, "move_commands": 51, "move_derivations": 13,
}

// m4308SoloUnavailableDelta は v14 → v15 で増える「単独入力不可」(standalone ∧ 親あり)の技の数(M43-08 の実測)。
//
// ★seed-progress.md の #9 小節の手順 4＝候補集合の増減を実データで測る。setplay / punishfinder の件数固定テストは
// fixture ベースなので、この増減ではどれも動かない。
// ★内訳＝follow_up ・follow_up_od(親あり ・standalone)。他の子 9 技は CSV で through のため単独入力不可に入らない。
const m4308SoloUnavailableDelta = 2

// m4308Dump は表ごとに全行を文字列の集合で返す(sqlite_sequence ・schema_migrations を除く全表)。
func m4308Dump(t *testing.T, db *sql.DB) map[string]map[string]bool {
	t.Helper()
	rows, err := db.Query(`SELECT name FROM sqlite_master WHERE type = 'table'
		AND name NOT LIKE 'sqlite_%' AND name != 'schema_migrations' ORDER BY name`)
	if err != nil {
		t.Fatalf("sqlite_master: %v", err)
	}
	var tables []string
	for rows.Next() {
		var name string
		if err := rows.Scan(&name); err != nil {
			t.Fatalf("scan: %v", err)
		}
		tables = append(tables, name)
	}
	if err := rows.Err(); err != nil {
		t.Fatalf("rows: %v", err)
	}
	rows.Close()
	if len(tables) == 0 {
		t.Fatal("表を 1 つも読めていない(テストが空回りしている)")
	}
	out := map[string]map[string]bool{}
	for _, table := range tables {
		r, err := db.Query(`SELECT * FROM "` + table + `"`)
		if err != nil {
			t.Fatalf("SELECT * FROM %s: %v", table, err)
		}
		cols, err := r.Columns()
		if err != nil {
			t.Fatalf("columns %s: %v", table, err)
		}
		set := map[string]bool{}
		for r.Next() {
			vals := make([]any, len(cols))
			ptrs := make([]any, len(cols))
			for i := range vals {
				ptrs[i] = &vals[i]
			}
			if err := r.Scan(ptrs...); err != nil {
				t.Fatalf("scan %s: %v", table, err)
			}
			parts := make([]string, len(vals))
			for i, v := range vals {
				switch x := v.(type) {
				case nil:
					parts[i] = "(null)"
				case []byte:
					parts[i] = string(x)
				default:
					parts[i] = fmt.Sprint(x)
				}
			}
			set[strings.Join(parts, "|")] = true
		}
		if err := r.Err(); err != nil {
			t.Fatalf("rows %s: %v", table, err)
		}
		r.Close()
		out[table] = set
	}
	return out
}

// m4308Strings は SQL の結果(1 列)を集合で返す。
func m4308Strings(t *testing.T, db *sql.DB, q string, args ...any) map[string]bool {
	t.Helper()
	rows, err := db.Query(q, args...)
	if err != nil {
		t.Fatalf("query %q: %v", q, err)
	}
	defer rows.Close()
	out := map[string]bool{}
	for rows.Next() {
		var s string
		if err := rows.Scan(&s); err != nil {
			t.Fatalf("scan: %v", err)
		}
		out[s] = true
	}
	if err := rows.Err(); err != nil {
		t.Fatalf("rows: %v", err)
	}
	return out
}

// m4308Diff は want と got の差を "+got だけ" / "-want だけ" の昇順で返す。
func m4308Diff(want, got map[string]bool) []string {
	var out []string
	for k := range got {
		if !want[k] {
			out = append(out, "+"+k)
		}
	}
	for k := range want {
		if !got[k] {
			out = append(out, "-"+k)
		}
	}
	sort.Strings(out)
	return out
}

func m4308ReportDiff(t *testing.T, what string, diff []string) {
	t.Helper()
	if len(diff) == 0 {
		return
	}
	show := diff
	if len(show) > 20 {
		show = append(show[:20:20], fmt.Sprintf("... 他 %d 件", len(diff)-20))
	}
	t.Errorf("%s が %d 件食い違う:\n%s", what, len(diff), strings.Join(show, "\n"))
}

// m4308SoloUnavailable は「単独入力不可」(startup_basis='standalone' ∧ 親あり)の技の数を返す。
func m4308SoloUnavailable(t *testing.T, db *sql.DB) int {
	t.Helper()
	return scanInt(t, db, `SELECT count(DISTINCT m.id) FROM moves m
		JOIN move_derivations d ON d.child_move_id = m.id WHERE m.startup_basis = 'standalone'`)
}

// TestRun_M4308_OnlyAddsArjunAndDownRestores は (1) と (2) を固定する。
func TestRun_M4308_OnlyAddsArjunAndDownRestores(t *testing.T) {
	m, db := newMigrator(t)
	defer db.Close()
	if err := m.Migrate(m4308Version - 1); err != nil {
		t.Fatalf("migrate to %d: %v", m4308Version-1, err)
	}
	if n := scanInt(t, db, `SELECT count(*) FROM characters WHERE code = 'arjun'`); n != 0 {
		t.Fatalf("v%d に arjun が既に在る(%d 行)", m4308Version-1, n)
	}
	before := m4308Dump(t, db)
	soloBefore := m4308SoloUnavailable(t, db)

	if err := m.Migrate(m4308Version); err != nil {
		t.Fatalf("migrate to %d: %v", m4308Version, err)
	}
	after := m4308Dump(t, db)

	// (1) v14 の行はすべて v15 に在り、増えた行の数は表ごとに m4308AddedRows と一致する。
	for table, rows := range before {
		var lost []string
		for row := range rows {
			if !after[table][row] {
				lost = append(lost, row)
			}
		}
		sort.Strings(lost)
		m4308ReportDiff(t, table+" で v15 に無くなった(書き換わった)行", lost)
		if got, want := len(after[table])-len(rows), m4308AddedRows[table]; got != want {
			t.Errorf("%s の増えた行 = %d, want %d", table, got, want)
		}
	}
	// 増えた行はすべてアルジュンのもの(moves ・preset_aliases ・move_commands の character_id で見る)。
	for _, q := range []string{
		`SELECT count(*) FROM moves WHERE character_id = (SELECT id FROM characters WHERE code = 'arjun')`,
		`SELECT count(*) FROM preset_aliases WHERE character_id = (SELECT id FROM characters WHERE code = 'arjun')
		   AND move_id IN (SELECT id FROM moves WHERE character_id = (SELECT id FROM characters WHERE code = 'arjun'))`,
		`SELECT count(*) FROM move_commands WHERE character_id = (SELECT id FROM characters WHERE code = 'arjun')
		   AND move_id IN (SELECT id FROM moves WHERE character_id = (SELECT id FROM characters WHERE code = 'arjun'))`,
		`SELECT count(*) FROM move_derivations d JOIN moves c ON c.id = d.child_move_id JOIN moves p ON p.id = d.parent_move_id
		   WHERE c.character_id = (SELECT id FROM characters WHERE code = 'arjun') AND p.character_id = c.character_id`,
	} {
		table := strings.Fields(strings.SplitN(q, "FROM ", 2)[1])[0]
		if got, want := scanInt(t, db, q), m4308AddedRows[table]; got != want {
			t.Errorf("%s のアルジュンの行 = %d, want %d(増えた行がアルジュンの行と一致しない)", table, got, want)
		}
	}
	fkCheck(t, db)

	// 候補集合の増減(単独入力不可)。
	if got := m4308SoloUnavailable(t, db) - soloBefore; got != m4308SoloUnavailableDelta {
		t.Errorf("単独入力不可の増分 = %d, want %d(v14 = %d)", got, m4308SoloUnavailableDelta, soloBefore)
	}

	// (2) down は v14 の実状態へ全表 ・全行で戻る。
	if err := m.Migrate(m4308Version - 1); err != nil {
		t.Fatalf("down to %d: %v", m4308Version-1, err)
	}
	restored := m4308Dump(t, db)
	for table, rows := range before {
		m4308ReportDiff(t, table+" の down 後と v14 の実状態", m4308Diff(rows, restored[table]))
	}
	// 再 up の行数は 1 回目の up と同じ(id は sqlite_sequence が戻らないため進む。⇒ 行数で比べる)。
	if err := m.Migrate(m4308Version); err != nil {
		t.Fatalf("re-up to %d: %v", m4308Version, err)
	}
	reup := m4308Dump(t, db)
	for table := range after {
		if len(reup[table]) != len(after[table]) {
			t.Errorf("%s: 再 up の行数 = %d, want %d(1 回目の up)", table, len(reup[table]), len(after[table]))
		}
	}
}

// TestRun_M4308_GroundTruth は (3) を固定する。
func TestRun_M4308_GroundTruth(t *testing.T) {
	m, db := newMigrator(t)
	defer db.Close()
	if err := m.Migrate(m4308Version); err != nil {
		t.Fatalf("migrate to %d: %v", m4308Version, err)
	}
	const char = "arjun"
	charQ := `(SELECT id FROM characters WHERE code = 'arjun' AND game_id IN (SELECT id FROM games WHERE code = 'sf6'))`

	// 手書きの表との照合(固定の前後で変わらない)。
	var nameJA, nameEN, states string
	if err := db.QueryRow(`SELECT name_ja, name_en, custom_states FROM characters WHERE id = `+charQ).
		Scan(&nameJA, &nameEN, &states); err != nil {
		t.Fatalf("characters の arjun を引けない: %v", err)
	}
	if nameJA != "アルジュン" || nameEN != "Arjun" {
		t.Errorf("表示名 = %q / %q, want アルジュン / Arjun", nameJA, nameEN)
	}
	if states != seedgen.ArjunCustomStates() {
		t.Errorf("custom_states = %s\nwant %s", states, seedgen.ArjunCustomStates())
	}
	if got := scanInt(t, db, `SELECT json_extract(custom_states, '$.safe_jump.true') FROM characters WHERE id = `+charQ); got != 43 {
		t.Errorf("safe_jump.true = %d, want 43(jump_forward の total)", got)
	}
	for code, want := range map[string]int{"dash_forward": 22, "dash_back": 25, "jump_neutral": 43, "jump_forward": 43, "jump_back": 43} {
		if got := scanInt(t, db, `SELECT total FROM moves WHERE character_id = `+charQ+` AND code = ?`, code); got != want {
			t.Errorf("%s/%s の total = %d, want %d(開発者の実測)", char, code, got, want)
		}
	}
	if got := scanInt(t, db, `SELECT count(*) FROM moves WHERE character_id = `+charQ+`
		AND code = 'drive_reversal' AND category = 'system' AND damage = 500 AND on_block = -6 AND recovery = 27
		AND startup_basis = 'unknown'`); got != 1 {
		t.Errorf("drive_reversal が 000004 の既存行と同じ値で無い(一致 %d 行, want 1)", got)
	}
	wantDeriv := map[string]bool{}
	for _, p := range seedgen.ArjunDerivationPairs() {
		wantDeriv[p[0]+"<"+p[1]] = true
	}
	gotDeriv := m4308Strings(t, db, `SELECT c.code || '<' || p.code FROM move_derivations d
		JOIN moves c ON c.id = d.child_move_id JOIN moves p ON p.id = d.parent_move_id WHERE c.character_id = `+charQ)
	m4308ReportDiff(t, "move_derivations", m4308Diff(wantDeriv, gotDeriv))

	if targetsPinned(t, seedgen.M4308Stem) {
		t.Logf("%s は固定済み。今の CSV ・生成器との照合はしない(中身は sha256 が守る)", seedgen.M4308Stem)
		return
	}

	// 今の CSV ・生成器の出力との照合(未固定＝作業中のあいだ)。
	_, all := m4305CSVRows(t)
	rows := map[string][]seedgen.MoveRow{char: all[char]}
	if len(rows[char]) == 0 {
		t.Fatalf("character_data/%s.csv の行が無い", char)
	}
	b2i := func(b bool) string {
		if b {
			return "1"
		}
		return "0"
	}

	// moves の code ・is_derived(CSV ＋ system move 10)。
	wantMoves := map[string]bool{}
	wantOfficial := map[string]bool{}
	for _, r := range rows[char] {
		wantMoves[r.MoveCode+"|"+b2i(r.IsDerived)] = true
		wantOfficial[r.MoveCode+"|"+r.NameJA] = true
	}
	systemJA := map[string]string{
		"forward": "前入力", "back": "後ろ入力", "micro_forward": "微歩き(前)", "micro_back": "微歩き(後)",
		"dash_forward": "前方ステップ", "dash_back": "後方ステップ",
		"jump_neutral": "垂直ジャンプ", "jump_forward": "前ジャンプ", "jump_back": "後ろジャンプ",
		"drive_reversal": "ドライブリバーサル",
	}
	for _, code := range seedgen.ArjunSystemMoveCodes() {
		wantMoves[code+"|0"] = true
		wantOfficial[code+"|"+systemJA[code]] = true
	}
	m4308ReportDiff(t, "moves(code|is_derived)", m4308Diff(wantMoves,
		m4308Strings(t, db, `SELECT code || '|' || is_derived FROM moves WHERE character_id = `+charQ)))
	m4308ReportDiff(t, "official_ja_move", m4308Diff(wantOfficial, m4308Strings(t, db, `SELECT m.code || '|' || pa.alias_text
		FROM preset_aliases pa JOIN moves m ON m.id = pa.move_id
		WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'official_ja_move') AND m.character_id = `+charQ)))

	// numeric / srk ＝ 生成器の出力(CSV の行 ＋ 移動系 9 code)。
	for _, rule := range []seedgen.AliasPresetRule{seedgen.NumericRule, seedgen.SRKRule} {
		res, err := seedgen.GenerateAliases(rule, []string{char}, rows, []string{char}, seedgen.M4308SectionHeader("m"))
		if err != nil {
			t.Fatalf("GenerateAliases(%s): %v", rule.PresetCode, err)
		}
		en := func(s string) string {
			if s == "" {
				return "(null)"
			}
			return s
		}
		want := map[string]bool{}
		for _, r := range append(append([]seedgen.AliasRow{}, res.Emitted...), res.Movement...) {
			want[r.MoveCode+"|"+r.AliasText+"|"+en(r.AliasTextEn)] = true
		}
		got := m4308Strings(t, db, `SELECT m.code || '|' || pa.alias_text || '|' || COALESCE(pa.alias_text_en, '(null)')
			FROM preset_aliases pa JOIN moves m ON m.id = pa.move_id
			WHERE pa.preset_id = (SELECT id FROM presets WHERE code = ?) AND m.character_id = `+charQ, rule.PresetCode)
		m4308ReportDiff(t, rule.PresetCode, m4308Diff(want, got))
	}

	// move_commands ＝ 生成器の索引。
	cmds, err := seedgen.GenerateMoveCommands([]string{char}, rows, seedgen.M4308SectionHeader("m"))
	if err != nil {
		t.Fatalf("GenerateMoveCommands: %v", err)
	}
	wantCmd := map[string]bool{}
	for _, e := range cmds.Index.Entries() {
		wantCmd[e.MoveCode+"|"+e.TokenKey] = true
	}
	m4308ReportDiff(t, "move_commands", m4308Diff(wantCmd, m4308Strings(t, db, `SELECT m.code || '|' || mc.token_key
		FROM move_commands mc JOIN moves m ON m.id = mc.move_id WHERE mc.character_id = `+charQ)))
}
