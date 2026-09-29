package migration_test

import (
	"database/sql"
	"sort"
	"strings"
	"testing"

	setplaysvc "github.com/plexiblinp/tacpendium/internal/service/setplay"
)

// M47-05: キャラ固有の接近技の辞書(internal/service/setplay/approach.go の characterApproachMoves)の
// code が、実 seed の moves に在ることを固定する。
//
// ★辞書は開発者が手で書き足す(指示書 §9.4-1。ゲームの更新で足すこともある)。書き間違えた code は
// 絞り込み「接近を含む提案だけ」で黙って効かないだけであり、どの画面にも誤りとして出ない。
// ⇒ ここで赤にする。

// missingApproachCodes は、辞書のうち moves に在らない「キャラ/技」を返す(昇順)。
func missingApproachCodes(t *testing.T, db *sql.DB, dict map[string][]string) []string {
	t.Helper()
	var missing []string
	for ch, codes := range dict {
		for _, code := range codes {
			var n int
			if err := db.QueryRow(`SELECT COUNT(*) FROM moves m JOIN characters c ON c.id = m.character_id
				WHERE c.code = ? AND m.code = ?`, ch, code).Scan(&n); err != nil {
				t.Fatalf("moves を引けない: %v", err)
			}
			if n == 0 {
				missing = append(missing, ch+"/"+code)
			}
		}
	}
	sort.Strings(missing)
	return missing
}

func TestCanary_ApproachMovesExistInSeed(t *testing.T) {
	m, db := newMigrator(t)
	defer db.Close()
	if err := m.Up(); err != nil {
		t.Fatalf("migrate up: %v", err)
	}

	// 対照: 在らない code と在らないキャラを渡すと、検査が拾うこと(空の辞書で黙って緑にならない)。
	bad := map[string][]string{"ryu": {"hadoken_light", "no_such_move"}, "no_such_char": {"hadoken_light"}}
	if got := strings.Join(missingApproachCodes(t, db, bad), ","); got != "no_such_char/hadoken_light,ryu/no_such_move" {
		t.Fatalf("対照: 書き間違いを拾えていない: %s", got)
	}

	if missing := missingApproachCodes(t, db, setplaysvc.CharacterApproachMoves()); len(missing) != 0 {
		t.Errorf("接近技の辞書に moves に無い code がある(綴りを character_data/<キャラ>.csv の move_code と合わせること):\n  %s",
			strings.Join(missing, "\n  "))
	}
}
