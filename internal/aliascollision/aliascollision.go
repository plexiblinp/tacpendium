// Package aliascollision は、組み込みプリセット(numeric / srk)の生成で表記が被り、
// 表記を作らなかった技の表を持つ(M48-08・CHANGE-256)。
//
// ★なぜ要るのか——M48-08(開発者決定 D-1037)で、被った表記は「全部落とす」から
// 「優先の 1 つだけ残す」へ変わった。⇒ 辞書(preset_aliases)には残った 1 行しか無く、
// 取込の逆引きはその表記を残った技へ黙って確定してしまう。
// ⇒ 取込は本表の「落ちた技 × 被った表記」を辞書へ足してから索引を作る。
// 当たりが 2 件以上になり、今の規則(当たり 1 件のときだけ確定)のまま候補として出る。
//
// ★本パッケージはデータだけを持つ。seed 生成(internal/seedgen)にも逆引きにも依存しない
// (DES-004 §5.7.6＝実行時の逆引きが seed 生成のパッケージへ依存してはならない)。
// 表(table_gen.go)は internal/seedgen のテストが CSV から生成し、同じテストが
// 「コミット済みの表と生成器の出力が一致する」ことを固定する。
//
// ★スキーマを変えない形である(M48-08 Plan §9.4-2 の開発者決定 (a))。
package aliascollision

import "github.com/plexiblinp/tacpendium/internal/model"

// EntriesFor は当該キャラの「落ちた技 × 被った表記」を逆引きの辞書の行の形で返す。
//
// ★表記は組み込みプリセットが生成した値そのもの(alias_text)である。alias_text_en は持たない
// (層 A の行は英語の表記を持たない)。無いキャラには nil を返す。
func EntriesFor(characterCode string) []model.AliasEntry {
	byText := dropped[characterCode]
	if len(byText) == 0 {
		return nil
	}
	var out []model.AliasEntry
	for text, codes := range byText {
		for _, code := range codes {
			out = append(out, model.AliasEntry{MoveCode: code, AliasText: text})
		}
	}
	return out
}

// Groups は当該キャラの被った表記 → 表記を作らなかった技の写しを返す(テスト・報告用)。
func Groups(characterCode string) map[string][]string {
	out := map[string][]string{}
	for text, codes := range dropped[characterCode] {
		out[text] = append([]string(nil), codes...)
	}
	return out
}

// Characters は表を持つキャラ code の数を返す(テスト用)。
func Characters() int { return len(dropped) }
