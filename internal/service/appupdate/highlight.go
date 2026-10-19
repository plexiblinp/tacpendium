package appupdate

import (
	"regexp"
	"strings"
	"unicode"
	"unicode/utf8"
)

// 目玉の一言(M49-03)。
//
// リリースの本文(releases/latest の応答の body)に書かれた印の行から、そのアップデートの
// 目玉を一言だけ取り出す。★取り出すのは、版を確かめるのと同じ 1 回の応答の本文である
// (新しい通信は足さない)。
//
// 印の行の書式(開発者の決定 2026-10-14・指示書 §9.4-1 (a) HTML のコメント):
//
//	<!-- highlight-ja: 新キャラ アルジュンに対応 -->
//	<!-- highlight-en: Adds support for the new character Arjun -->
//
//   - 1 行に 1 つ。前後の空白は許す。言語の名前は小文字(ja / en)だけ。
//   - 同じ言語の行が複数あれば最初の行を採る(★ただし一言が空の印は無いものと同じで、
//     後ろの行を採る)。
//   - コードフェンス(``` ・~~~)の中の行と、1 行に `-->` が 2 つある行は採らない。
//   - ★上限は rune 数で切る。絵文字の連結(ZWJ)・結合文字の途中で切れることがある
//     (見た目の 1 文字単位では数えない。依存を足さないため)。
//   - ★リリースのページでは HTML のコメントとして描かれない(見た目を変えない)。原稿
//     docs/release-notes/<タグ>.md はそのまま本文の先頭に運ばれる(generate-release-notes.sh)。
//
// ★★一言はプレーンテキストとして扱う。HTML ・Markdown を解釈しない(画面は React の
// テキストとして描く)。制御文字 ・改行を除き、前後の空白を落とし、上限で切る。
// ★見つからない ・空 ・読めないときは一言なし(エラーにしない。通知は今のまま出る)。

const (
	// HighlightMaxRunes は一言の上限(文字数＝rune 数。開発者の決定 2026-10-14・指示書 §9.4-3)。
	// 超えたら上限の 1 文字手前で切り、末尾に highlightEllipsis を付ける(合計で上限に収まる)。
	HighlightMaxRunes = 60
	// highlightEllipsis は切ったときの省略の印(推測で決めた文字。指示書 §9.2)。
	highlightEllipsis = "…"
)

// highlightLine は印の行。★行全体が印であるときだけ当てる(文の途中のコメントは拾わない)。
var highlightLine = regexp.MustCompile(`^\s*<!--\s*highlight-(ja|en)\s*:(.*?)-->\s*$`)

// Highlights はリリースの本文から取り出した目玉の一言(言語ごと)。無ければ空文字。
type Highlights struct {
	Ja string
	En string
}

// ParseHighlights はリリースの本文から印の行の一言を取り出し、検証して返す。
//
// ★本文は外から取った文字列である。⇒ 返す値は sanitizeHighlight を通したものだけ。
func ParseHighlights(body string) Highlights {
	var h Highlights
	inFence := false
	for _, line := range strings.Split(body, "\n") {
		line = strings.TrimSuffix(line, "\r")
		// ★コードフェンスの中は書式の例であり、印ではない(runbook の例を貼っても拾わない)。
		if t := strings.TrimSpace(line); strings.HasPrefix(t, "```") || strings.HasPrefix(t, "~~~") {
			inFence = !inFence
			continue
		}
		if inFence {
			continue
		}
		m := highlightLine.FindStringSubmatch(line)
		if m == nil || strings.Contains(m[2], "-->") {
			continue // 1 行にコメントが 2 つある等。どこまでが一言か曖昧なので採らない。
		}
		text := sanitizeHighlight(m[2])
		if text == "" {
			continue // 空の印は無いものと同じ(後ろの行に書かれた一言を採れるようにする)。
		}
		switch m[1] {
		case "ja":
			if h.Ja == "" {
				h.Ja = text
			}
		case "en":
			if h.En == "" {
				h.En = text
			}
		}
	}
	return h
}

// sanitizeHighlight は一言を検証する: 壊れた UTF-8 ・制御文字(改行を含む)・双方向の
// 書式制御を除き、前後の空白を落とし、HighlightMaxRunes で切る。
func sanitizeHighlight(s string) string {
	s = strings.ToValidUTF8(s, "")
	s = strings.Map(func(r rune) rune {
		if unicode.IsControl(r) || isBidiControl(r) {
			return -1
		}
		return r
	}, s)
	s = strings.TrimSpace(s)
	if utf8.RuneCountInString(s) <= HighlightMaxRunes {
		return s
	}
	runes := []rune(s)
	return strings.TrimSpace(string(runes[:HighlightMaxRunes-1])) + highlightEllipsis
}

// isBidiControl は表示の向きを変える書式制御(埋め込み ・上書き U+202A–U+202E ／
// 分離 U+2066–U+2069 ／ マーク LRM U+200E ・RLM U+200F ・ALM U+061C)。
// ★画面の他の文字列の並びを崩させないために除く。★ソースに見えない文字を置かない
// (Trojan Source の型)ため、範囲は数値で書く。
func isBidiControl(r rune) bool {
	return (r >= 0x202A && r <= 0x202E) || (r >= 0x2066 && r <= 0x2069) ||
		r == 0x200E || r == 0x200F || r == 0x061C
}
