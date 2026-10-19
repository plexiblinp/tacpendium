package aliasindex_test

import (
	"context"
	"database/sql"
	"slices"
	"strings"
	"testing"

	"github.com/plexiblinp/tacpendium/internal/aliascollision"
	"github.com/plexiblinp/tacpendium/internal/aliasindex"
	"github.com/plexiblinp/tacpendium/internal/model"
	presetrepo "github.com/plexiblinp/tacpendium/internal/repository/preset"
	"github.com/plexiblinp/tacpendium/internal/testutil/dbtest"
)

// 本ファイルは M20-07 §5 (b)「正規化で別の技が同一視されない」を実データ全数で固定する。
//
// ★★本サブで唯一「緩めすぎ」を検出できる機構である。
// 正規化を緩めた側の失敗は赤くならない——別の技が同じものとして解決されても、動作は
// 「解決できた」ように見え、通常のテストも lint も型検査も緑のまま利用者のデータへ入る。
// ⇒ 合成 fixture ではなく、seed 済みの実データ全行を走査して主張する。
//
// ★将来だれかが aliasnorm.Normalize の範囲を広げたら、このテストが赤くなる。
// 赤くなったときに「テストを直す」のではなく「正規化を狭める」こと(指示書 §4.1-5)。

func allCharacterCodes(t *testing.T, db *sql.DB) []string {
	t.Helper()
	rows, err := db.QueryContext(context.Background(), `SELECT code FROM characters ORDER BY code`)
	if err != nil {
		t.Fatalf("list characters: %v", err)
	}
	defer rows.Close()

	var codes []string
	for rows.Next() {
		var c string
		if err := rows.Scan(&c); err != nil {
			t.Fatalf("scan character code: %v", err)
		}
		codes = append(codes, c)
	}
	if err := rows.Err(); err != nil {
		t.Fatalf("rows: %v", err)
	}
	return codes
}

// TestRealData_StrictStageHasNoCollisions は第 1 段の正規化が別の技を同一視しないことを
// 全キャラ・全プリセットの実データで主張する(§5 (b)・チェックリスト 重大 1)。
func TestRealData_StrictStageHasNoCollisions(t *testing.T) {
	db := dbtest.Setup(t)
	repo := presetrepo.New(db)

	chars := allCharacterCodes(t, db)
	if len(chars) == 0 {
		t.Fatal("キャラが 0 件(検査が対象を見ていない)")
	}

	var totalScanned, totalCollisions, totalShared int
	for _, charCode := range chars {
		entries, err := repo.ListAliasEntriesByCharacter(context.Background(), charCode)
		if err != nil {
			t.Fatalf("ListAliasEntriesByCharacter(%q): %v", charCode, err)
		}
		ix := aliasindex.Build(entries)
		totalScanned += ix.Scanned()

		sameText := sharedRawTexts(entries)
		for _, c := range ix.StrictCollisions() {
			// ★辞書そのものが「同じ文字列が別の技を指す」行を持つことがある(プリセットを跨いだ一致)。
			//   これは正規化が同一視したのではなく辞書が多義なのであり、取込では候補として出る(黙って決まらない)。
			//   ⇒ 本テストの主張(正規化の緩めすぎ)の外である。
			//   ★M48-08(CHANGE-256)で 15 組が生まれ(例 zangief `2HP`＝numeric のしゃがみ強P ／ srk のフライング
			//   ボディプレス)、M43-05(CHANGE-257)で空中の技に `j.` が付いて 0 組になった(今は実データに無い)。
			//   それでも除外の経路は残す。件数は下で固定する。増えたら、その増分が本当に辞書の多義かを見ること。
			if sharesOneRawText(sameText, c.MoveCodes) {
				totalShared++
				continue
			}
			totalCollisions++
			t.Errorf("★第 1 段で別の技が同一視された: char=%s key=%q moves=%v", charCode, c.Key, c.MoveCodes)
		}
	}

	// ★「0 件」が「対象が無い」と読めないようにする(E-84)。
	// 見つかった件数だけでなく、検査した件数を必ず出す。
	t.Logf("走査: キャラ %d / 表記 %d / 第 1 段の同一視 %d 組 / 辞書の多義(同じ文字列) %d 組",
		len(chars), totalScanned, totalCollisions, totalShared)
	if totalScanned == 0 {
		t.Fatal("表記を 1 つも走査していない(検査が空回りしている)")
	}
	if totalShared != wantSharedRawTextCollisions {
		t.Errorf("辞書の多義(同じ文字列が別の技を指す)= %d 組, want %d", totalShared, wantSharedRawTextCollisions)
	}
}

// wantSharedRawTextCollisions は辞書そのものが持つ多義(同じ文字列が別の技を指す)の組数。
//
// ★★【2026-09-30・M43-05】15 -> 0。15 組はすべて「空中の技 vs 地上の技」がプリセットを跨いで同じ文字列に
// なった形(例 zangief `2HP`)であり、空中の技に `j.` が付いて解けた。★0 になっても除外の経路は残す。
const wantSharedRawTextCollisions = 0

// sharedRawTexts は「表記の文字列 → それを持つ技の集合」を返す(alias_text と alias_text_en の両方)。
func sharedRawTexts(entries []model.AliasEntry) map[string]map[string]bool {
	out := map[string]map[string]bool{}
	add := func(text, code string) {
		if out[text] == nil {
			out[text] = map[string]bool{}
		}
		out[text][code] = true
	}
	for _, e := range entries {
		add(e.AliasText, e.MoveCode)
		if e.AliasTextEn != nil {
			add(*e.AliasTextEn, e.MoveCode)
		}
	}
	return out
}

// sharesOneRawText は codes の全員が同じ 1 つの文字列を持つかを返す。
func sharesOneRawText(byText map[string]map[string]bool, codes []string) bool {
	for _, owners := range byText {
		all := true
		for _, c := range codes {
			if !owners[c] {
				all = false
				break
			}
		}
		if all {
			return true
		}
	}
	return false
}

// TestRealData_RelaxedStageCollisionsAreOnlyCAvsSA3 は第 2 段の衝突が
// 「Critical Art と SA3 が同一コマンド」という既知の形だけであることを主張する。
//
// ★第 2 段に衝突があること自体は欠陥ではない(設計上の前提)。
// 欠陥になるのは、想定していない別の形の衝突が混ざったときである——そのとき第 2 段は
// 「利用者が注記を省いた」以外の理由で複数件を返し始める。
func TestRealData_RelaxedStageCollisionsAreOnlyCAvsSA3(t *testing.T) {
	db := dbtest.Setup(t)
	repo := presetrepo.New(db)

	chars := allCharacterCodes(t, db)
	var groups, shared, known int
	for _, charCode := range chars {
		entries, err := repo.ListAliasEntriesByCharacter(context.Background(), charCode)
		if err != nil {
			t.Fatalf("ListAliasEntriesByCharacter(%q): %v", charCode, err)
		}
		ix := aliasindex.Build(entries)

		// 第 1 段の衝突は上のテストが 0 を主張しているため、ここでは第 2 段だけを見る。
		sameText := sharedRawTexts(entries)
		for _, c := range ix.RelaxedCollisions() {
			groups++
			// ★M48-08: 辞書そのものが多義の組(同じ文字列が別の技を指す)は第 2 段にも現れる。
			//   正規化の緩めすぎではない(上のテストと同じ除外。件数は上のテストが固定する)。
			if sharesOneRawText(sameText, c.MoveCodes) {
				shared++
				continue
			}
			// ★M48-08: 派生技の層 A で生まれた既知の組(下の表。M43-05 で 2 組 → 1 組)。第 1 段で当たる
			//   入力の答えを変えない(第 2 段は第 1 段が 0 件のときだけ引く)。
			if want, ok := m4808KnownRelaxed[charCode+"|"+c.Key]; ok {
				if strings.Join(c.MoveCodes, ",") != want {
					t.Errorf("既知の第 2 段の衝突の顔ぶれが変わった: char=%s key=%q moves=%v want %s", charCode, c.Key, c.MoveCodes, want)
				}
				known++
				continue
			}
			if len(c.MoveCodes) != 2 {
				t.Errorf("第 2 段の衝突が 2 件でない: char=%s key=%q moves=%v", charCode, c.Key, c.MoveCodes)
				continue
			}
			hasCA := strings.HasPrefix(c.MoveCodes[0], "ca_") || strings.HasPrefix(c.MoveCodes[1], "ca_")
			hasSA3 := strings.HasPrefix(c.MoveCodes[0], "sa3_") || strings.HasPrefix(c.MoveCodes[1], "sa3_")
			if !hasCA || !hasSA3 {
				t.Errorf("第 2 段に想定外の衝突: char=%s key=%q moves=%v", charCode, c.Key, c.MoveCodes)
			}
		}
	}

	t.Logf("走査: キャラ %d / 第 2 段の衝突 %d 組(CA vs SA3 のほか、辞書の多義 %d 組 ・M48-08 の既知 %d 組)",
		len(chars), groups, shared, known)
	if known != len(m4808KnownRelaxed) {
		t.Errorf("M48-08 の既知の第 2 段の衝突 = %d 組, want %d", known, len(m4808KnownRelaxed))
	}
	// ★対照: 衝突が 0 組なら、それは「第 2 段が効いていない」可能性が高い
	// (SA / CA 注記つきのエイリアスは実測 132 行ある)。
	if groups == 0 {
		t.Fatal("第 2 段の衝突が 0 組(第 2 段が構築されていない疑い)")
	}
}

// m4808KnownRelaxed は M48-08(派生技も層 A)で生まれた第 2 段の衝突(キャラ|緩和キー → 技の顔ぶれ)。
//
//   - ★【2026-09-30・M43-05】akuma `236236k` は外した。天魔豪斬空が `j.236236K (SA1)` になり、
//     組は元の CA vs SA3 の 2 件へ戻った(下のループの CA vs SA3 の主張で見る)。
//   - dee_jay `hk`: OD マキシマムストライクの追加入力 `HK` と、SA2 の追加入力 `HK (SA2)`。
//     `HK` は第 1 段で前者に当たり、第 2 段は引かない ⇒ 答えは変わらない。
var m4808KnownRelaxed = map[string]string{
	"dee_jay|hk": "maximum_strike_od,sa2_encore_beat",
}

// TestRealData_FullWidthAliasResolvesFromHalfWidthInput は §5 (a) の実データ版。
// D-307 の実例そのもの(ingrid のソーラー系は同一文字列に半角と全角が混在する)。
func TestRealData_FullWidthAliasResolvesFromHalfWidthInput(t *testing.T) {
	db := dbtest.Setup(t)
	repo := presetrepo.New(db)

	entries, err := repo.ListAliasEntriesByCharacter(context.Background(), "ingrid")
	if err != nil {
		t.Fatalf("ListAliasEntriesByCharacter: %v", err)
	}
	ix := aliasindex.Build(entries)

	// 辞書側は `ソーラーフレア(Lv1)（前方）`(Lv は半角括弧・方向は全角括弧)。
	// 利用者が全て半角で打った入力で解決できること。
	got := ix.Lookup("ソーラーフレア(Lv1)(前方)")
	if len(got) != 1 {
		t.Fatalf("半角入力で全角括弧の別名を引けなかった: %v", got)
	}
	// 対照: 辞書に無い表記は当たらない(索引が何にでも当たる状態ではない)。
	if other := ix.Lookup("ソーラーフレア(Lv9)(前方)"); len(other) != 0 {
		t.Errorf("存在しない表記が当たった: %v", other)
	}
}

// TestRealData_CollidedNotationsNeverResolveSilently は M48-08 §4.2 の主張を実データ全数で固定する。
//
// ★組み込みプリセットの生成で被った表記は、辞書には優先の 1 行しか無い。取込は
// aliascollision の「落ちた技 × 被った表記」を辞書へ足してから索引を作る
// (internal/service/intake の loadAliasIndex と同じ組み立て)。⇒ 被った表記はすべて
// 当たり 2 件以上になり、落ちた技を候補に含む(黙って 1 つの技に決まらない)。
// ★対照として、被りの無い表記が今までどおり 1 件で確定することも見る(playbook §4.75)。
func TestRealData_CollidedNotationsNeverResolveSilently(t *testing.T) {
	db := dbtest.Setup(t)
	repo := presetrepo.New(db)

	var groups, silent int
	for _, charCode := range allCharacterCodes(t, db) {
		entries, err := repo.ListAliasEntriesByCharacter(context.Background(), charCode)
		if err != nil {
			t.Fatalf("ListAliasEntriesByCharacter(%q): %v", charCode, err)
		}
		ix := aliasindex.Build(append(entries, aliascollision.EntriesFor(charCode)...))
		for text, dropped := range aliascollision.Groups(charCode) {
			groups++
			got := ix.Lookup(text)
			if len(got) < 2 {
				silent++
				t.Errorf("被った表記が 1 件に確定した: char=%s 表記=%q → %v", charCode, text, got)
				continue
			}
			for _, d := range dropped {
				if !slices.Contains(got, d) {
					t.Errorf("被った表記の候補に落ちた技が無い: char=%s 表記=%q 候補=%v 落ちた技=%s", charCode, text, got, d)
				}
			}
		}
	}
	t.Logf("被りの表: %d 表記 / 1 件に確定した %d", groups, silent)
	if groups == 0 {
		t.Fatal("被りの表が空(表が生成されていない疑い)")
	}

	// 対照: 被りの無い表記は 1 件で確定する(ryu の弱波動拳 = numeric `236LP`)。
	entries, err := repo.ListAliasEntriesByCharacter(context.Background(), "ryu")
	if err != nil {
		t.Fatal(err)
	}
	ix := aliasindex.Build(append(entries, aliascollision.EntriesFor("ryu")...))
	if got := ix.Lookup("236LP"); len(got) != 1 || got[0] != "hadoken_light" {
		t.Errorf("被りの無い表記 ryu `236LP` = %v, want [hadoken_light]", got)
	}
}
