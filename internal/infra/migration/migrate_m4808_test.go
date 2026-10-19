package migration_test

import (
	"database/sql"
	"path/filepath"
	"sort"
	"strings"
	"testing"

	"github.com/plexiblinp/tacpendium/internal/seedgen"
)

// M48-08(マイグレ 000012・CHANGE-256)の組み込みプリセットの表記の追加を固定する。
//
// ★本サブが最も落としてはいけないのは 3 つである。
//
//	(1) 今の行を 1 行も変えないこと —— preset_aliases の全行を v11 と v12 で突き合わせ、
//	    差分が「numeric / srk への追加だけ」であり、数が生成器の差分と一致することを見る。
//	(2) down が忠実であること —— v12 → v11 の結果を、fresh DB を v11 まで当てた実状態
//	    (グラウンドトゥルース)と全行で突き合わせる(playbook §4.17.3)。カスタムプリセットの行は
//	    up も down も触らない(開発者決定＝既存のカスタムには足さない)。
//	(3) グラウンドトゥルース —— v12 の numeric / srk の行が、生成器(FormatPreM4305＝M48-08 の規則)の出力 ＋
//	    移動系 9 code と過不足なく一致すること。
//
// ★本ファイルの終点は v12(000012)である。HEAD の件数は migrate_test.go が持つ(SUPP-001 §5.5.2 (2))。
//
// ★★【M43-07】(1) の数の突き合わせと (3) は「今の CSV の生成器の出力」と照らしていた。000011 ・000012 は固定済み
// (internal/migrationpin)なので、今の CSV との照合はしない(CSV を足すと赤になり、新しいマイグレでは直らないため)。
// ⇒ 固定済みのあいだ、(1) は「追加だけ ・707 行(DB の実測)・再 up が 1 回目と同じ」を、(2) はそのまま見る。
// ★失われる主張＝「v11 ・v12 の DB が今の CSV の生成器の出力と一致する」(中身は sha256 が守る)。
// 照らす先が未固定(作業中)なら今までどおり照合する(targetsPinned)。

const m4808Version = 12

// m4808Stems は本ファイルが照らす先のマイグレ(v11 ・v12)。
var m4808Stems = []string{
	"000011_data_fix_dhalsim_projectile_akuma_jump",
	"000012_data_preset_aliases_derived_priority",
}

// m4808AddedRows は v11 → v12 で組み込みに足される行の数(M48-08 の実測。numeric 360 ＋ srk 347)。
const m4808AddedRows = 707

// m4808AliasSnapshot は preset_aliases の全行を「preset code|キャラ|技|表記|英語表記」の集合で返す。
func m4808AliasSnapshot(t *testing.T, db *sql.DB) map[string]bool {
	t.Helper()
	rows, err := db.Query(`SELECT p.code, COALESCE(c.code, '(null)'), m.code, pa.alias_text, COALESCE(pa.alias_text_en, '(null)')
		FROM preset_aliases pa JOIN presets p ON p.id = pa.preset_id JOIN moves m ON m.id = pa.move_id
		LEFT JOIN characters c ON c.id = pa.character_id`)
	if err != nil {
		t.Fatalf("preset_aliases を引けない: %v", err)
	}
	defer rows.Close()
	out := map[string]bool{}
	for rows.Next() {
		var p, c, m, text, en string
		if err := rows.Scan(&p, &c, &m, &text, &en); err != nil {
			t.Fatalf("scan: %v", err)
		}
		out[strings.Join([]string{p, c, m, text, en}, "|")] = true
	}
	if err := rows.Err(); err != nil {
		t.Fatalf("rows: %v", err)
	}
	if len(out) == 0 {
		t.Fatal("preset_aliases から 1 行も読めていない(テストが空回りしている)")
	}
	return out
}

// m4808Generated は生成器の新しい規則の出力(CSV の全キャラ)を「preset|キャラ|技|表記|英語表記」で返す。
// ★移動系 9 code は生成器の Movement(全キャラ共通)を CSV の全キャラへ展開する。
func m4808Generated(t *testing.T, format seedgen.SQLFormat) map[string]bool {
	t.Helper()
	files, err := filepath.Glob(filepath.Join(repoRootForCSV(t), "character_data", "*.csv"))
	if err != nil {
		t.Fatal(err)
	}
	sort.Strings(files)
	var order []string
	rowsByChar := map[string][]seedgen.MoveRow{}
	next := 0
	for _, f := range files {
		rows, err := seedgen.ReadFile(f, next)
		if err != nil {
			t.Fatalf("ReadFile %s: %v", f, err)
		}
		if len(rows) == 0 {
			continue
		}
		next += len(rows)
		order = append(order, rows[0].CharacterCode)
		rowsByChar[rows[0].CharacterCode] = rows
	}
	out := map[string]bool{}
	for _, rule := range []seedgen.AliasPresetRule{seedgen.NumericRule, seedgen.SRKRule} {
		res, err := seedgen.GenerateAliases(rule, order, rowsByChar, order,
			seedgen.AliasHeader("m", "m", seedgen.WithFormat(format)), seedgen.WithFormat(format))
		if err != nil {
			t.Fatalf("GenerateAliases(%s): %v", rule.PresetCode, err)
		}
		en := func(s string) string {
			if s == "" {
				return "(null)"
			}
			return s
		}
		for _, r := range res.Rows {
			out[strings.Join([]string{rule.PresetCode, r.CharCode, r.MoveCode, r.AliasText, en(r.AliasTextEn)}, "|")] = true
		}
		for _, c := range order {
			for _, r := range res.Movement {
				out[strings.Join([]string{rule.PresetCode, c, r.MoveCode, r.AliasText, en(r.AliasTextEn)}, "|")] = true
			}
		}
	}
	return out
}

// m4808SetDiff は before → after の差分を "+行" / "-行" の昇順で返す。
func m4808SetDiff(before, after map[string]bool) []string {
	var out []string
	for k := range after {
		if !before[k] {
			out = append(out, "+"+k)
		}
	}
	for k := range before {
		if !after[k] {
			out = append(out, "-"+k)
		}
	}
	sort.Strings(out)
	return out
}

// m4808BuiltinOf は snapshot のうち指定プリセットの行だけを返す。
func m4808BuiltinOf(snap map[string]bool, presets ...string) map[string]bool {
	out := map[string]bool{}
	for k := range snap {
		for _, p := range presets {
			if strings.HasPrefix(k, p+"|") {
				out[k] = true
			}
		}
	}
	return out
}

func TestRun_M4808_AddsOnlyNewBuiltinAliases(t *testing.T) {
	m, db := newMigrator(t)
	defer db.Close()

	if err := m.Migrate(m4808Version - 1); err != nil {
		t.Fatalf("migrate to %d: %v", m4808Version-1, err)
	}
	// ★カスタムプリセットと、利用者が書き換えた行を仕込む(組み込み numeric の複製＝copyAliasesSQL と同じ形)。
	//   (a) 複製した行を 1 つ書き換える ／ (b) 複製したカスタムは、新しく足す技の行を持たない
	if _, err := db.Exec(`INSERT INTO presets (user_id, code, name, base_preset_code, is_builtin)
		VALUES ((SELECT id FROM users ORDER BY id LIMIT 1), 'custom_m4808', 'M48-08 カスタム', 'numeric', 0)`); err != nil {
		t.Fatalf("カスタムプリセットを仕込めない: %v", err)
	}
	if _, err := db.Exec(`INSERT INTO preset_aliases (preset_id, move_id, alias_text, alias_text_en, character_id)
		SELECT (SELECT id FROM presets WHERE code = 'custom_m4808'), move_id, alias_text, alias_text_en, character_id
		FROM preset_aliases WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric')`); err != nil {
		t.Fatalf("カスタムへ複製できない: %v", err)
	}
	if _, err := db.Exec(`UPDATE preset_aliases SET alias_text = 'ハドウ'
		WHERE preset_id = (SELECT id FROM presets WHERE code = 'custom_m4808')
		  AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id
		                 WHERE c.code = 'ryu' AND m.code = 'hadoken_light')`); err != nil {
		t.Fatalf("書き換えを仕込めない: %v", err)
	}
	// グラウンドトゥルース＝fresh DB を v11 まで当てた実状態(＋上の仕込み)。
	truth := m4808AliasSnapshot(t, db)

	// 期待する差分を独立に組み立てる(マイグレの SQL を写さない)＝新しい規則 − 旧規則。
	// ★【M43-07】000012 が固定済みなら今の CSV からは組み立てない(ファイル冒頭)。
	csvChecked := !targetsPinned(t, m4808Stems[1])
	var want []string
	if csvChecked {
		newGen := m4808Generated(t, seedgen.FormatPreM4305)
		oldGen := m4808Generated(t, seedgen.FormatPreM4808)
		want = m4808SetDiff(oldGen, newGen)
		for _, d := range want {
			if strings.HasPrefix(d, "-") {
				t.Fatalf("生成器の新しい規則で既存の行が消える: %s(差分マイグレは追加だけを表せる)", d)
			}
		}
		if len(want) != m4808AddedRows {
			t.Fatalf("期待する追加 = %d 行, want %d(numeric 360 ＋ srk 347。生成器の実測を直したら件数も直すこと)", len(want), m4808AddedRows)
		}
	} else {
		t.Logf("%s は固定済み。今の CSV との照合はせず、追加だけ ・組み込みの numeric / srk だけ ・%d 行 ・再 up の一致を見る", m4808Stems[1], m4808AddedRows)
	}

	var firstUp []string
	assertUp := func(label string) {
		t.Helper()
		got := m4808SetDiff(truth, m4808AliasSnapshot(t, db))
		if csvChecked {
			if strings.Join(got, "\n") != strings.Join(want, "\n") {
				t.Errorf("%s: preset_aliases の差分が期待と違う(got %d / want %d)", label, len(got), len(want))
			}
			return
		}
		for _, d := range got {
			if !strings.HasPrefix(d, "+") {
				t.Errorf("%s: 既存の行が変わった・消えた: %s(差分マイグレは追加だけ)", label, d)
			}
			// ★足されるのは組み込みの numeric / srk だけ(カスタム custom_m4808 ・他のプリセットには足さない)。
			if !strings.HasPrefix(d, "+numeric|") && !strings.HasPrefix(d, "+srk|") {
				t.Errorf("%s: 組み込みの numeric / srk 以外に行が足された: %s(既存のカスタムには足さない)", label, d)
			}
		}
		if len(got) != m4808AddedRows {
			t.Errorf("%s: 追加 = %d 行, want %d", label, len(got), m4808AddedRows)
		}
		if firstUp == nil {
			firstUp = got
		} else if strings.Join(got, "\n") != strings.Join(firstUp, "\n") {
			t.Errorf("%s: 1 回目の up と差分が違う", label)
		}
	}

	// (1) up。
	if err := m.Migrate(m4808Version); err != nil {
		t.Fatalf("migrate to %d: %v", m4808Version, err)
	}
	assertUp("up")
	fkCheck(t, db)
	// ★カスタムの行は増えず、書き換えた行もそのまま(開発者決定＝既存のカスタムには足さない)。
	if got := scanInt(t, db, `SELECT count(*) FROM preset_aliases WHERE alias_text = 'ハドウ'
		AND preset_id = (SELECT id FROM presets WHERE code = 'custom_m4808')`); got != 1 {
		t.Errorf("up 後にカスタムの書き換えた行 = %d, want 1", got)
	}

	// (2) down。★down の前に numeric の対象外の行を 1 行仕込む(元に戻さない行が消えないこと)。
	//   足した技(akuma/adamant_flame_light)をカスタムにも 1 行持たせ、down がプリセットを跨いで
	//   消さないことも見る。
	if _, err := db.Exec(`INSERT INTO preset_aliases (preset_id, move_id, alias_text, character_id)
		SELECT (SELECT id FROM presets WHERE code = 'custom_m4808'), m.id, 'カスタムの表記', m.character_id
		FROM moves m JOIN characters c ON c.id = m.character_id
		WHERE c.code = 'akuma' AND m.code = 'adamant_flame_light'`); err != nil {
		t.Fatalf("対象外の行を仕込めない: %v", err)
	}
	const outsider = "custom_m4808|akuma|adamant_flame_light|カスタムの表記|(null)"
	if err := m.Migrate(m4808Version - 1); err != nil {
		t.Fatalf("migrate down to %d: %v", m4808Version-1, err)
	}
	if got := m4808SetDiff(truth, m4808AliasSnapshot(t, db)); strings.Join(got, "\n") != "+"+outsider {
		t.Errorf("down 後の差分 = %v, want [+%s](仕込んだ対象外の行だけが残る)", got, outsider)
	}
	if _, err := db.Exec(`DELETE FROM preset_aliases WHERE alias_text = 'カスタムの表記'`); err != nil {
		t.Fatalf("仕込んだ行を消せない: %v", err)
	}

	// (3) 当て直しても同じ結果になる。
	if err := m.Migrate(m4808Version); err != nil {
		t.Fatalf("migrate re-up to %d: %v", m4808Version, err)
	}
	assertUp("re-up")
}

// TestRun_M4808_BuiltinAliasesMatchGenerator はグラウンドトゥルース(M48-08 §4.3)。
//
// ★v12 の numeric / srk の行が、生成器の新しい規則の出力 ＋ 移動系 9 code と過不足なく一致する。
// ★あわせて v11 の行が旧規則の出力と一致することも見る(差分の引き算の基準が正しいこと)。
//
// ★【M43-07】v11 ・v12 が固定済みなら照合しない(ファイル冒頭。失われる主張は完了報告)。
func TestRun_M4808_BuiltinAliasesMatchGenerator(t *testing.T) {
	if targetsPinned(t, m4808Stems...) {
		t.Skipf("%v は固定済み(適用済み)。v11 ・v12 の DB を今の CSV の生成器の出力と照らさない(中身は sha256 が守る＝M43-07)", m4808Stems)
	}
	m, db := newMigrator(t)
	defer db.Close()

	for _, c := range []struct {
		version uint
		format  seedgen.SQLFormat
		label   string
	}{
		{m4808Version - 1, seedgen.FormatPreM4808, "v11 = 旧規則"},
		{m4808Version, seedgen.FormatPreM4305, "v12 = 新しい規則"},
	} {
		if err := m.Migrate(c.version); err != nil {
			t.Fatalf("migrate to %d: %v", c.version, err)
		}
		got := m4808BuiltinOf(m4808AliasSnapshot(t, db), "numeric", "srk")
		want := m4808Generated(t, c.format)
		if diff := m4808SetDiff(want, got); len(diff) != 0 {
			n := len(diff)
			if n > 20 {
				diff = diff[:20]
			}
			t.Errorf("%s: DB と生成器の出力が一致しない(%d 件。先頭):\n  %s", c.label, n, strings.Join(diff, "\n  "))
		}
		t.Logf("%s: numeric ＋ srk %d 行が生成器の出力と一致", c.label, len(got))
	}
}
