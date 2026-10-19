package appupdate_test

import (
	"strings"
	"testing"
	"unicode/utf8"

	"github.com/plexiblinp/tacpendium/internal/service/appupdate"
)

// M49-03 指示書 §5「取り出し」: 印の行あり(ja ・en ・片方)/ なし / 空 / 上限超え /
// 制御文字 ・改行 ・HTML のタグを含む(そのまま文字として扱う)。
func TestParseHighlights(t *testing.T) {
	long61 := strings.Repeat("あ", 61)
	exact60 := strings.Repeat("い", 60)

	cases := []struct {
		name string
		body string
		want appupdate.Highlights
	}{
		{
			name: "日本語と英語の両方",
			body: "## 変更点\n\n<!-- highlight-ja: 新キャラ アルジュンに対応 -->\n<!-- highlight-en: Adds Arjun -->\n- 細かな修正\n",
			want: appupdate.Highlights{Ja: "新キャラ アルジュンに対応", En: "Adds Arjun"},
		},
		{
			name: "日本語だけ",
			body: "<!-- highlight-ja: 日本語だけ -->\n",
			want: appupdate.Highlights{Ja: "日本語だけ"},
		},
		{
			name: "英語だけ",
			body: "<!-- highlight-en: English only -->",
			want: appupdate.Highlights{En: "English only"},
		},
		{
			name: "印の行なし",
			body: "## 変更点\n\n- 目玉: これは印ではない\n<!-- 普通のコメント -->\n",
			want: appupdate.Highlights{},
		},
		{
			name: "本文が空",
			body: "",
			want: appupdate.Highlights{},
		},
		{
			name: "印の行の一言が空・空白だけ",
			body: "<!-- highlight-ja: -->\n<!-- highlight-en:     -->\n",
			want: appupdate.Highlights{},
		},
		{
			name: "空の印の後ろの行を採る",
			body: "<!-- highlight-ja: -->\n<!-- highlight-ja: 後ろの行 -->\n",
			want: appupdate.Highlights{Ja: "後ろの行"},
		},
		{
			name: "同じ言語が 2 行なら最初の行",
			body: "<!-- highlight-ja: 一つ目 -->\n<!-- highlight-ja: 二つ目 -->\n",
			want: appupdate.Highlights{Ja: "一つ目"},
		},
		{
			name: "CRLF の本文と前後の空白",
			body: "  <!--highlight-ja:   前後に空白   -->  \r\n<!-- highlight-en : spaced -->\r\n",
			want: appupdate.Highlights{Ja: "前後に空白", En: "spaced"},
		},
		{
			name: "ちょうど上限は切らない",
			body: "<!-- highlight-ja: " + exact60 + " -->",
			want: appupdate.Highlights{Ja: exact60},
		},
		{
			name: "上限超えは 59 文字 ＋ 省略の印",
			body: "<!-- highlight-ja: " + long61 + " -->",
			want: appupdate.Highlights{Ja: strings.Repeat("あ", 59) + "…"},
		},
		{
			name: "制御文字と双方向の書式制御を除く",
			body: "<!-- highlight-en: a\tb\x00c\x1bd\u202Ee\u2066f\u0085g -->",
			want: appupdate.Highlights{En: "abcdefg"},
		},
		{
			name: "HTML のタグ ・Markdown はそのまま文字",
			body: "<!-- highlight-ja: <b>太字</b> と **強調** と <script>alert(1)</script> -->",
			want: appupdate.Highlights{Ja: "<b>太字</b> と **強調** と <script>alert(1)</script>"},
		},
		{
			name: "双方向のマーク(LRM ・RLM ・ALM)も除く",
			body: "<!-- highlight-en: a\u200Eb\u200Fc\u061Cd -->",
			want: appupdate.Highlights{En: "abcd"},
		},
		{
			name: "コードフェンスの中の印は採らない",
			body: "```markdown\n<!-- highlight-ja: 例の一言 -->\n```\n<!-- highlight-en: real -->\n",
			want: appupdate.Highlights{En: "real"},
		},
		{
			name: "1 行に --> が 2 つある行は採らない",
			body: "<!-- highlight-ja: 一言 --> 続き <!-- x -->\n",
			want: appupdate.Highlights{},
		},
		{
			name: "壊れた UTF-8 は落とす",
			body: "<!-- highlight-ja: 正\xff\xfeしい -->",
			want: appupdate.Highlights{Ja: "正しい"},
		},
		{
			name: "大文字の言語名・知らない言語は印ではない",
			body: "<!-- highlight-JA: 大文字 -->\n<!-- highlight-fr: Français -->\n",
			want: appupdate.Highlights{},
		},
		{
			name: "文の途中のコメントは印ではない",
			body: "前置き <!-- highlight-ja: 途中 -->\n",
			want: appupdate.Highlights{},
		},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			got := appupdate.ParseHighlights(tc.body)
			if got != tc.want {
				t.Fatalf("ParseHighlights = %+v, want %+v", got, tc.want)
			}
			for _, s := range []string{got.Ja, got.En} {
				if n := utf8.RuneCountInString(s); n > appupdate.HighlightMaxRunes {
					t.Fatalf("上限 %d を超えた: %d 文字", appupdate.HighlightMaxRunes, n)
				}
				if strings.ContainsAny(s, "\r\n") {
					t.Fatalf("改行が残った: %q", s)
				}
			}
		})
	}
}
