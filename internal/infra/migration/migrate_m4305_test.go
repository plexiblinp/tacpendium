package migration_test

import (
	"context"
	"database/sql"
	"path/filepath"
	"sort"
	"strings"
	"testing"

	"github.com/plexiblinp/tacpendium/internal/aliascollision"
	"github.com/plexiblinp/tacpendium/internal/aliasindex"
	"github.com/plexiblinp/tacpendium/internal/model"
	presetrepo "github.com/plexiblinp/tacpendium/internal/repository/preset"
	"github.com/plexiblinp/tacpendium/internal/seedgen"
)

// M43-05(マイグレ 000014・CHANGE-257)の組み込みプリセットの表記の書き換えと、キンバリーの疾駆け派生の親を固定する。
//
// ★本サブが最も落としてはいけないのは 4 つである(チェックリスト §0.2 の最重要ゲート)。
//
//	(1) グラウンドトゥルース —— v14 の numeric / srk の行が、生成器の今の規則(FormatCurrent)の出力 ＋
//	    移動系 9 code と過不足なく一致すること。★範囲の外の行が変わっていないことも、これで見る。
//	(2) down が忠実であること —— v14 → v13 の結果を、fresh DB を v13 まで当てた実状態と全行で突き合わせる
//	    (preset_aliases ・move_derivations の両方。playbook §4.17.3)。
//	(3) 利用者が書き換えた値を上書きしないこと —— カスタムは「旧い組み込みの値と一致する行」だけが変わる。
//	(4) recipe_cache を書き換えないこと(D-615)。
//
// ★本ファイルの終点は v14(000014)である。HEAD の件数は migrate_test.go が持つ(SUPP-001 §5.5.2 (2))。
//
// ★★【M43-07】(1) は「今の CSV の生成器の出力」と照らしていた。000014 は固定済み(internal/migrationpin)なので、
// 今の CSV との照合はしない(CSV を足すと赤になり、新しいマイグレでは直らないため)。⇒ 固定済みのあいだ、(1) は
// 「v13 → v14 の組み込みの行の変化が、書き換え ・追加 ・削除の件数(M43-05 の実測＝m4305BuiltinDelta)と一致する」と
// 「再 up の組み込みの行が 1 回目の up と同じ」を見る。(2)〜(4) はそのまま。
// ★失われる主張＝「v14 の組み込みの行が今の CSV の FormatCurrent の出力と一致する」(中身は sha256 が守る)。
// 照らす先が未固定(作業中)なら今までどおり照合する(targetsPinned)。

const m4305Version = 14

// m4305Stem は本ファイルが照らす先のマイグレ(v14)。
const m4305Stem = "000014_data_preset_aliases_tc_aerial_and_kimberly_derivations"

// m4305BuiltinDelta は v13 → v14 の組み込みの行の変化(M43-05 の実測＝TestM4305_GenerationMeasurements と同じ値)。
// ★固定済みのあいだ、今の CSV の代わりにこの件数で「範囲外の行が変わっていない」ことを見る(M43-07)。
var m4305BuiltinDelta = map[string]struct{ changed, added, lost int }{
	"numeric": {changed: 153, added: 73, lost: 0},
	"srk":     {changed: 168, added: 58, lost: 0},
}

// m4305BuiltinChange は組み込みの行の集合 before → after を「preset|キャラ|技」で突き合わせ、プリセット別の
// 書き換え ・追加 ・削除の件数を返す(行の形は m4808AliasSnapshot＝「preset|キャラ|技|表記|英語表記」)。
func m4305BuiltinChange(before, after map[string]bool) map[string][3]int {
	index := func(set map[string]bool) map[string]string {
		out := map[string]string{}
		for row := range set {
			parts := strings.SplitN(row, "|", 4)
			if len(parts) < 4 {
				continue
			}
			out[strings.Join(parts[:3], "|")] = parts[3]
		}
		return out
	}
	b, a := index(before), index(after)
	counts := map[string][3]int{}
	for key, val := range a {
		preset := strings.SplitN(key, "|", 2)[0]
		c := counts[preset]
		if old, ok := b[key]; !ok {
			c[1]++
		} else if old != val {
			c[0]++
		}
		counts[preset] = c
	}
	for key := range b {
		if _, ok := a[key]; !ok {
			preset := strings.SplitN(key, "|", 2)[0]
			c := counts[preset]
			c[2]++
			counts[preset] = c
		}
	}
	return counts
}

// m4305CSVRows は character_data/*.csv を辞書順に読む(RowIndex は通し番号＝seedgen のテストと同じ)。
func m4305CSVRows(t *testing.T) ([]string, map[string][]seedgen.MoveRow) {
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
	return order, rowsByChar
}

// m4305Derivations は move_derivations の全行を「キャラ|子|親」の集合で返す。
func m4305Derivations(t *testing.T, db *sql.DB) map[string]bool {
	t.Helper()
	rows, err := db.Query(`SELECT c.code, ch.code, p.code FROM move_derivations d
		JOIN moves ch ON ch.id = d.child_move_id JOIN moves p ON p.id = d.parent_move_id
		JOIN characters c ON c.id = ch.character_id`)
	if err != nil {
		t.Fatalf("move_derivations を引けない: %v", err)
	}
	defer rows.Close()
	out := map[string]bool{}
	for rows.Next() {
		var c, ch, p string
		if err := rows.Scan(&c, &ch, &p); err != nil {
			t.Fatalf("scan: %v", err)
		}
		out[c+"|"+ch+"|"+p] = true
	}
	if err := rows.Err(); err != nil {
		t.Fatalf("rows: %v", err)
	}
	return out
}

// m4305CustomAlias は仕込んだカスタムの (キャラ, 技) の表記を返す。
func m4305CustomAlias(t *testing.T, db *sql.DB, charCode, moveCode string) string {
	t.Helper()
	var text string
	err := db.QueryRow(`SELECT pa.alias_text FROM preset_aliases pa
		JOIN moves m ON m.id = pa.move_id JOIN characters c ON c.id = m.character_id
		WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'custom_m4305')
		  AND c.code = ? AND m.code = ?`, charCode, moveCode).Scan(&text)
	if err != nil {
		t.Fatalf("カスタムの %s/%s を引けない: %v", charCode, moveCode, err)
	}
	return text
}

// TestRun_M4305_RewriteRoundTrip は up ・down ・再 up を全行で突き合わせる。
func TestRun_M4305_RewriteRoundTrip(t *testing.T) {
	m, db := newMigrator(t)
	defer db.Close()

	if err := m.Migrate(m4305Version - 1); err != nil {
		t.Fatalf("migrate to %d: %v", m4305Version-1, err)
	}
	// ★カスタムプリセット(組み込み numeric の複製＝copyAliasesSQL と同じ形)を仕込む。
	//   (a) 書き換えていない複製 ／ (b) 利用者が書き換えた行(aki 渾沌) ／
	//   (c) 利用者が別の技に「新しい表記と同じ文字列」を付けていた行(ryu 弱波動拳に `5HP~5HK(TC)`)
	//       ⇒ 上段二連撃の複製は書き換えると UNIQUE に触れるため、書き換えずに残す
	if _, err := db.Exec(`INSERT INTO presets (user_id, code, name, base_preset_code, is_builtin)
		VALUES ((SELECT id FROM users ORDER BY id LIMIT 1), 'custom_m4305', 'M43-05 カスタム', 'numeric', 0)`); err != nil {
		t.Fatalf("カスタムプリセットを仕込めない: %v", err)
	}
	if _, err := db.Exec(`INSERT INTO preset_aliases (preset_id, move_id, alias_text, alias_text_en, character_id)
		SELECT (SELECT id FROM presets WHERE code = 'custom_m4305'), move_id, alias_text, alias_text_en, character_id
		FROM preset_aliases WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric')`); err != nil {
		t.Fatalf("カスタムへ複製できない: %v", err)
	}
	setCustom := func(charCode, moveCode, text string) {
		t.Helper()
		if _, err := db.Exec(`UPDATE preset_aliases SET alias_text = ?
			WHERE preset_id = (SELECT id FROM presets WHERE code = 'custom_m4305')
			  AND move_id = (SELECT m.id FROM moves m JOIN characters c ON c.id = m.character_id
			                 WHERE c.code = ? AND m.code = ?)`, text, charCode, moveCode); err != nil {
			t.Fatalf("カスタムの書き換えを仕込めない: %v", err)
		}
	}
	setCustom("aki", "hun_dun", "カスタムTC")
	setCustom("ryu", "hadoken_light", "5HP~5HK(TC)")
	// (d) up の前から、利用者が新しい表記と同じ文字列を入れていた行(cammy 強キャノンストライク)。
	//     ⇒ up は触らない(値はもともと新しい表記)。★down は区別できずに旧い表記へ戻す(前書きの「忠実に戻せないもの」(1))。
	setCustom("cammy", "cannon_strike_heavy", "j.214HK")
	// (e) srk を基にしたカスタム(M43-05 レビュー 低-5)。書き換えていない複製が srk の新しい表記になる。
	if _, err := db.Exec(`INSERT INTO presets (user_id, code, name, base_preset_code, is_builtin)
		VALUES ((SELECT id FROM users ORDER BY id LIMIT 1), 'custom_m4305_srk', 'M43-05 カスタム srk', 'srk', 0)`); err != nil {
		t.Fatalf("srk のカスタムを仕込めない: %v", err)
	}
	if _, err := db.Exec(`INSERT INTO preset_aliases (preset_id, move_id, alias_text, alias_text_en, character_id)
		SELECT (SELECT id FROM presets WHERE code = 'custom_m4305_srk'), move_id, alias_text, alias_text_en, character_id
		FROM preset_aliases WHERE preset_id = (SELECT id FROM presets WHERE code = 'srk')`); err != nil {
		t.Fatalf("srk のカスタムへ複製できない: %v", err)
	}
	// ★recipe_cache を持つコンボを仕込む(旧い表記の文字列)。マイグレはこれを 1 バイトも変えない(D-615)。
	const staleCache = `{"2":"MP>HP > 214K"}`
	if _, err := db.Exec(`INSERT INTO combos (character_id, recipe_cache)
		VALUES ((SELECT id FROM characters WHERE code = 'ryu'), ?)`, staleCache); err != nil {
		t.Fatalf("コンボを仕込めない: %v", err)
	}
	truthAliases := m4808AliasSnapshot(t, db)
	truthBuiltin := m4808BuiltinOf(truthAliases, "numeric", "srk")
	truthDerivations := m4305Derivations(t, db)
	customCount := func() int {
		return scanInt(t, db, `SELECT count(*) FROM preset_aliases
			WHERE preset_id = (SELECT id FROM presets WHERE code = 'custom_m4305')`)
	}
	customBefore := customCount()
	csvChecked := !targetsPinned(t, m4305Stem)
	if !csvChecked {
		t.Logf("%s は固定済み。(1) は今の CSV と照らさず、v13 → v14 の変化の件数と、再 up が 1 回目の up と同じことを見る", m4305Stem)
	}
	var firstUp map[string]bool

	assertUp := func(label string) {
		t.Helper()
		// (1) グラウンドトゥルース: 組み込み numeric / srk ＝ 生成器の今の規則の出力。
		// ★【M43-07】000014 が固定済みなら、今の CSV ではなく変化の件数と 1 回目の up の結果で見る(ファイル冒頭)。
		got := m4808BuiltinOf(m4808AliasSnapshot(t, db), "numeric", "srk")
		if csvChecked {
			want := m4808Generated(t, seedgen.FormatCurrent)
			if diff := m4808SetDiff(want, got); len(diff) != 0 {
				if len(diff) > 20 {
					diff = diff[:20]
				}
				t.Errorf("%s: 組み込みの行が生成器の出力と一致しない(先頭):\n  %s", label, strings.Join(diff, "\n  "))
			}
		} else {
			// 範囲外の行が変わっていないこと＝書き換え ・追加 ・削除の件数が M43-05 の実測と一致する。
			counts := m4305BuiltinChange(truthBuiltin, got)
			for preset, want := range m4305BuiltinDelta {
				if c := counts[preset]; c != [3]int{want.changed, want.added, want.lost} {
					t.Errorf("%s: %s の v13 → v14 の変化(書き換え ・追加 ・削除) = %v, want %v", label, preset, c,
						[3]int{want.changed, want.added, want.lost})
				}
			}
			// 再 up が 1 回目の up と同じ。
			if firstUp == nil {
				firstUp = got
			} else if diff := m4808SetDiff(firstUp, got); len(diff) != 0 {
				if len(diff) > 20 {
					diff = diff[:20]
				}
				t.Errorf("%s: 組み込みの行が 1 回目の up と一致しない(先頭):\n  %s", label, strings.Join(diff, "\n  "))
			}
		}
		// (3) カスタム: 書き換えていない複製は新しい表記へ ／ 書き換えた行 ・UNIQUE に触れる行はそのまま ／ 行は増えない。
		for _, c := range []struct{ char, move, want string }{
			{"aki", "qiong_qi", "5HP~5HP(TC)"},             // 書き換えていない複製(TC)
			{"cammy", "cannon_strike_light", "j.214LK"},    // 書き換えていない複製(空中の必殺技)
			{"ken", "neutral_jumping_heavy_kick", "nj.HK"}, // 書き換えていない複製(垂直ジャンプ)
			{"aki", "hun_dun", "カスタムTC"},                   // 利用者が書き換えた行
			{"ryu", "high_double_strike", "HP>HK"},         // 書き換えると UNIQUE に触れる行
			{"ryu", "hadoken_light", "5HP~5HK(TC)"},        // 利用者が付けた表記
			{"cammy", "cannon_strike_heavy", "j.214HK"},    // up の前から新しい表記(up は触らない)
		} {
			if got := m4305CustomAlias(t, db, c.char, c.move); got != c.want {
				t.Errorf("%s: カスタムの %s/%s = %q, want %q", label, c.char, c.move, got, c.want)
			}
		}
		var srkTC string
		if err := db.QueryRow(`SELECT pa.alias_text FROM preset_aliases pa
			JOIN moves m ON m.id = pa.move_id JOIN characters c ON c.id = m.character_id
			WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'custom_m4305_srk')
			  AND c.code = 'ryu' AND m.code = 'high_double_strike'`).Scan(&srkTC); err != nil || srkTC != "st.HP~st.HK (TC)" {
			t.Errorf("%s: srk のカスタムの ryu 上段二連撃 = %q (err=%v), want st.HP~st.HK (TC)", label, srkTC, err)
		}
		if got := customCount(); got != customBefore {
			t.Errorf("%s: カスタムの行 = %d, want %d(既存のカスタムには行を足さない＝D-1050)", label, got, customBefore)
		}
		// キンバリーの 8 組。
		derivs := m4305Derivations(t, db)
		for _, p := range [][2]string{
			{"emergency_stop", "sprint"}, {"emergency_stop_od", "sprint_od"},
			{"torso_cleaver", "sprint"}, {"torso_cleaver_od", "sprint_od"},
			{"shadow_slide", "sprint"}, {"shadow_slide_od", "sprint_od"},
			{"neck_hunter", "sprint"}, {"neck_hunter_od", "sprint_od"},
		} {
			if !derivs["kimberly|"+p[0]+"|"+p[1]] {
				t.Errorf("%s: kimberly %s の親 %s が無い", label, p[0], p[1])
			}
		}
		if got, want := len(derivs), len(truthDerivations)+8; got != want {
			t.Errorf("%s: move_derivations = %d 行, want %d(v13 ＋ 8)", label, got, want)
		}
		// (4) recipe_cache。
		var cache string
		if err := db.QueryRow(`SELECT recipe_cache FROM combos WHERE recipe_cache = ?`, staleCache).Scan(&cache); err != nil {
			t.Errorf("%s: 仕込んだ recipe_cache が変わった: %v", label, err)
		}
	}

	// up。
	if err := m.Migrate(m4305Version); err != nil {
		t.Fatalf("migrate to %d: %v", m4305Version, err)
	}
	assertUp("up")
	fkCheck(t, db)

	// ★up の後に作ったカスタム(前書きの「忠実に戻せないもの」(2))。up が足した行(aki 蚣蝮 `j.2HP`)の複製を持つ。
	if _, err := db.Exec(`INSERT INTO presets (user_id, code, name, base_preset_code, is_builtin)
		VALUES ((SELECT id FROM users ORDER BY id LIMIT 1), 'custom_m4305_after', 'M43-05 up 後のカスタム', 'numeric', 0)`); err != nil {
		t.Fatalf("up 後のカスタムを仕込めない: %v", err)
	}
	if _, err := db.Exec(`INSERT INTO preset_aliases (preset_id, move_id, alias_text, alias_text_en, character_id)
		SELECT (SELECT id FROM presets WHERE code = 'custom_m4305_after'), move_id, alias_text, alias_text_en, character_id
		FROM preset_aliases WHERE preset_id = (SELECT id FROM presets WHERE code = 'numeric')`); err != nil {
		t.Fatalf("up 後のカスタムへ複製できない: %v", err)
	}

	// (2) down。全行がグラウンドトゥルース(v13 の実状態 ＋ 仕込み)へ戻る。
	//     ★ただし忠実に戻せない 2 つ(前書き)は、その振る舞いを固定したうえで比較から外す。
	if err := m.Migrate(m4305Version - 1); err != nil {
		t.Fatalf("migrate down to %d: %v", m4305Version-1, err)
	}
	afterAlias := func(charCode, moveCode string) string {
		t.Helper()
		var text string
		if err := db.QueryRow(`SELECT pa.alias_text FROM preset_aliases pa
			JOIN moves m ON m.id = pa.move_id JOIN characters c ON c.id = m.character_id
			WHERE pa.preset_id = (SELECT id FROM presets WHERE code = 'custom_m4305_after')
			  AND c.code = ? AND m.code = ?`, charCode, moveCode).Scan(&text); err != nil {
			t.Fatalf("up 後のカスタムの %s/%s を引けない: %v", charCode, moveCode, err)
		}
		return text
	}
	// (2) up 後のカスタムの「up が足した行」の複製は残る ／ 書き換えた行の複製は旧い表記へ戻る。
	if got := afterAlias("aki", "gong_fu"); got != "j.2HP" {
		t.Errorf("down 後: up 後のカスタムの aki/gong_fu = %q, want j.2HP(消さない)", got)
	}
	if got := afterAlias("aki", "qiong_qi"); got != "HP>HP" {
		t.Errorf("down 後: up 後のカスタムの aki/qiong_qi = %q, want HP>HP", got)
	}
	// (1) up の前から新しい表記を持っていた行は、旧い表記へ戻る。
	if got := m4305CustomAlias(t, db, "cammy", "cannon_strike_heavy"); got != "214HK" {
		t.Errorf("down 後: カスタムの cammy/cannon_strike_heavy = %q, want 214HK(区別できずに戻る)", got)
	}
	if _, err := db.Exec(`DELETE FROM presets WHERE code = 'custom_m4305_after'`); err != nil {
		t.Fatalf("up 後のカスタムを消せない: %v", err)
	}
	setCustom("cammy", "cannon_strike_heavy", "j.214HK")
	if got := m4808SetDiff(truthAliases, m4808AliasSnapshot(t, db)); len(got) != 0 {
		if len(got) > 20 {
			got = got[:20]
		}
		t.Errorf("down 後の preset_aliases が v13 と一致しない(先頭):\n  %s", strings.Join(got, "\n  "))
	}
	if got := m4808SetDiff(truthDerivations, m4305Derivations(t, db)); len(got) != 0 {
		t.Errorf("down 後の move_derivations が v13 と一致しない: %v", got)
	}

	// 当て直しても同じ結果になる。
	if err := m.Migrate(m4305Version); err != nil {
		t.Fatalf("migrate re-up to %d: %v", m4305Version, err)
	}
	assertUp("re-up")
}

// TestRun_M4305_JumpChildrenAreClassified は、move_derivations の親がジャンプ(`jump_*` ・`high_jump`)の技が、
// 生成器の空中の分類で「空中技」か「除外(理由つき)」のどちらかに入っていることを HEAD で主張する。
//
// ★seedgen は move_derivations を作らないため、CSV だけを見る分類の漏れの検査
// (TestM4305_AerialCandidatesAreClassified)では「ジャンプから出す」を拾えない技がありうる。DB 側から突き合わせる。
func TestRun_M4305_JumpChildrenAreClassified(t *testing.T) {
	m, db := newMigrator(t)
	defer db.Close()
	if err := m.Up(); err != nil {
		t.Fatalf("up: %v", err)
	}
	_, rowsByChar := m4305CSVRows(t)
	byMove := map[string]seedgen.MoveRow{}
	for c, rows := range rowsByChar {
		for _, r := range rows {
			byMove[c+"/"+r.MoveCode] = r
		}
	}
	rows, err := db.Query(`SELECT DISTINCT c.code, ch.code FROM move_derivations d
		JOIN moves ch ON ch.id = d.child_move_id JOIN moves p ON p.id = d.parent_move_id
		JOIN characters c ON c.id = ch.character_id
		WHERE p.code IN ('jump_forward', 'jump_neutral', 'jump_back', 'high_jump')
		ORDER BY 1, 2`)
	if err != nil {
		t.Fatal(err)
	}
	defer rows.Close()
	n := 0
	for rows.Next() {
		var c, code string
		if err := rows.Scan(&c, &code); err != nil {
			t.Fatal(err)
		}
		n++
		r, ok := byMove[c+"/"+code]
		if !ok {
			t.Errorf("%s/%s が CSV に無い", c, code)
			continue
		}
		if _, excluded := seedgen.AerialExclusionReason(c, code); !seedgen.IsAerialMove(r) && !excluded {
			t.Errorf("ジャンプから出す %s/%s が空中技にも除外にも分類されていない ⇒ internal/seedgen の aerialTargets か aerialExcluded へ足すこと", c, code)
		}
	}
	if err := rows.Err(); err != nil {
		t.Fatal(err)
	}
	if n == 0 {
		t.Fatal("親がジャンプの技が 0 件(検査が対象を見ていない)")
	}
	t.Logf("親がジャンプの技: %d 技", n)
}

// m4305IntakeIndexes は当該 DB の状態で、取込が組む別名の索引(全プリセット ＋ 被りの表)をキャラ別に作る。
//
// ★被りの表は版ごとに違う。v13 の表は M48-08 の規則(FormatPreM4305)の生成結果から組み直し、
// v14 の表は今の internal/aliascollision を使う(取込の loadAliasIndex と同じ組み立て)。
func m4305IntakeIndexes(t *testing.T, db *sql.DB, chars []string, collided map[string][]model.AliasEntry) (
	map[string]*aliasindex.Index, map[string]map[string]bool) {
	t.Helper()
	repo := presetrepo.New(db)
	idx := map[string]*aliasindex.Index{}
	texts := map[string]map[string]bool{}
	for _, c := range chars {
		entries, err := repo.ListAliasEntriesByCharacter(context.Background(), c)
		if err != nil {
			t.Fatalf("ListAliasEntriesByCharacter(%q): %v", c, err)
		}
		entries = append(entries, collided[c]...)
		texts[c] = map[string]bool{}
		for _, e := range entries {
			texts[c][e.AliasText] = true
		}
		idx[c] = aliasindex.Build(entries)
	}
	return idx, texts
}

// TestRun_M4305_IntakeNeverSwitchesToAnotherMove は取込の別名照合で「答えが別の技へ変わる入力」が 0 であることを
// 全表記で主張する(DES-004 §5.7.4 (a)・チェックリスト §6 の最重要ゲート)。
//
// ★入力の母集合＝v13 と v14 の辞書 ・被りの表に現れる表記の和集合(キャラ別)。
// ★(b) 1 件 → 0 件(旧い表記そのもの)・(c) 新たに確定、の件数は記録として出す(増減は規則の帰結)。
func TestRun_M4305_IntakeNeverSwitchesToAnotherMove(t *testing.T) {
	m, db := newMigrator(t)
	defer db.Close()
	order, rowsByChar := m4305CSVRows(t)

	if err := m.Migrate(m4305Version - 1); err != nil {
		t.Fatalf("migrate to %d: %v", m4305Version-1, err)
	}
	oldCollided := map[string][]model.AliasEntry{}
	for _, rule := range []seedgen.AliasPresetRule{seedgen.NumericRule, seedgen.SRKRule} {
		res, err := seedgen.GenerateAliases(rule, order, rowsByChar, order, seedgen.AliasHeader("m", "m"),
			seedgen.WithFormat(seedgen.FormatPreM4305))
		if err != nil {
			t.Fatal(err)
		}
		for _, g := range res.Collisions {
			for _, d := range g.Dropped {
				oldCollided[g.CharCode] = append(oldCollided[g.CharCode], model.AliasEntry{MoveCode: d, AliasText: g.AliasText})
			}
		}
	}
	oldIdx, oldTexts := m4305IntakeIndexes(t, db, order, oldCollided)

	if err := m.Migrate(m4305Version); err != nil {
		t.Fatalf("migrate to %d: %v", m4305Version, err)
	}
	newCollided := map[string][]model.AliasEntry{}
	for _, c := range order {
		newCollided[c] = aliascollision.EntriesFor(c)
	}
	newIdx, newTexts := m4305IntakeIndexes(t, db, order, newCollided)

	var scanned, switched, lostOne, gainedOne int
	for _, c := range order {
		all := map[string]bool{}
		for s := range oldTexts[c] {
			all[s] = true
		}
		for s := range newTexts[c] {
			all[s] = true
		}
		for s := range all {
			scanned++
			o, n := oldIdx[c].Lookup(s), newIdx[c].Lookup(s)
			switch {
			case len(o) == 1 && len(n) == 1 && o[0] != n[0]:
				switched++
				t.Errorf("取込の答えが別の技へ変わった: char=%s 表記=%q %v → %v", c, s, o, n)
			case len(o) == 1 && len(n) != 1:
				lostOne++
			case len(o) != 1 && len(n) == 1:
				gainedOne++
			}
		}
	}
	t.Logf("走査 %d 表記: (a) 別の技へ変わる %d ／ (b) 1 件で確定しなくなる %d ／ (c) 新たに確定する %d",
		scanned, switched, lostOne, gainedOne)
	if scanned == 0 {
		t.Fatal("表記を 1 つも引いていない(検査が空回りしている)")
	}
	// ★対照: 新しい表記は 1 件で確定する(索引が新しい行を見ていること)。
	for _, c := range []struct{ char, text, want string }{
		{"ryu", "5HP~5HK(TC)", "high_double_strike"},
		{"ryu", "st.HP~st.HK (TC)", "high_double_strike"},
		{"cammy", "j.214LK", "cannon_strike_light"},
		{"ken", "nj.HK", "neutral_jumping_heavy_kick"},
		{"ryu", "236LP", "hadoken_light"}, // 地上の技は変わらない
	} {
		if got := newIdx[c.char].Lookup(c.text); len(got) != 1 || got[0] != c.want {
			t.Errorf("v14 の %s %q = %v, want [%s]", c.char, c.text, got, c.want)
		}
	}
}
