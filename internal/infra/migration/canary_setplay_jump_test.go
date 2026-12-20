package migration_test

import (
	"strings"
	"testing"

	"github.com/plexiblinp/tacpendium/internal/model"
	setplaysvc "github.com/plexiblinp/tacpendium/internal/service/setplay"
)

// M69-02(レビュー 低-4): 踏み切りが既定と違うキャラ(internal/service/setplay/jump_attack.go の
// jumpTakeoffByCharacter)の code が実 seed の characters に在り、そのキャラに前ジャンプ(jump_forward)が
// 在ることと、C・ヴァイパーにハイジャンプ(highJumpCode。ハイジャンプ攻撃の J の元)が在ることを固定する。
//
// ★code を書き間違えると、そのキャラは黙って既定の踏み切り 4 に落ち、間に合わないジャンプ攻撃を出す。
// どの画面にも誤りとして出ない ⇒ ここで赤にする。
func TestCanary_JumpTakeoffCharactersExistInSeed(t *testing.T) {
	m, db := newMigrator(t)
	defer db.Close()
	if err := m.Up(); err != nil {
		t.Fatalf("migrate up: %v", err)
	}

	chars := setplaysvc.JumpTakeoffCharacters()
	if len(chars) == 0 {
		t.Fatal("前提: 踏み切りの例外のキャラが空(空の辞書で黙って緑にしない)")
	}
	dict := make(map[string][]string, len(chars))
	for _, ch := range chars {
		dict[ch] = []string{model.MoveCodeJumpForward}
	}
	dict["c_viper"] = append(dict["c_viper"], setplaysvc.HighJumpCode())
	// 対照: 在らないキャラを混ぜると拾うこと。
	bad := map[string][]string{"no_such_char": {model.MoveCodeJumpForward}}
	if got := strings.Join(missingApproachCodes(t, db, bad), ","); got != "no_such_char/"+model.MoveCodeJumpForward {
		t.Fatalf("対照: 書き間違いを拾えていない: %s", got)
	}
	if missing := missingApproachCodes(t, db, dict); len(missing) != 0 {
		t.Errorf("踏み切りの例外のキャラが seed に無い(code を character_data/<キャラ>.csv と合わせること):\n  %s",
			strings.Join(missing, "\n  "))
	}
}
