package model

import (
	"os"
	"path/filepath"
	"regexp"
	"testing"
)

// M57-02: 入力の上限(VAL-C22〜C25 ・VAL-S10 ・VAL-S11)を、画面の写し
// (web/src/constants/input-limits.ts)と突き合わせる。
//
// ★片側だけ値を変えると「画面は通すのにサーバが 400 を返す」(または逆)が、テストも型検査も
// 緑のまま起きる。先例 = combo_damage_sync_test.go。
func TestInputLimitsAreMirroredInWebConstants(t *testing.T) {
	src, err := os.ReadFile(filepath.Join("..", "..", "web", "src", "constants", "input-limits.ts"))
	if err != nil {
		t.Fatalf("read web constants: %v", err)
	}
	for _, c := range []struct {
		name string
		want int
	}{
		{"MAX_COMBO_MEMO_LENGTH", MaxComboMemoLength},
		{"MAX_COMBO_STEP_COUNT", MaxComboStepCount},
		{"MAX_COMBO_MEDIA_LENGTH", MaxComboMediaLength},
		{"MAX_STEP_NOTES_LENGTH", MaxStepNotesLength},
		{"MAX_SETUP_STEP_COUNT", MaxSetupStepCount},
		{"MAX_SETUP_TEXT_LENGTH", MaxSetupTextLength},
		{"MAX_PLAYER_COMPARE_TEXT_LENGTH", MaxPlayerCompareTextLength},
		{"MAX_PLAYER_COMPARE_TARGETS", MaxPlayerCompareTargets},
		{"MAX_PLAYER_COMPARE_ITEMS_PER_GROUP", MaxPlayerCompareItemsPerGroup},
		{"MAX_PLAYER_COMPARE_AXES", MaxPlayerCompareAxes},
	} {
		re := regexp.MustCompile(`export const ` + c.name + ` = (-?\d+);`)
		m := re.FindSubmatch(src)
		if m == nil {
			t.Fatalf("input-limits.ts から %s を抜き出せない(書式が変わったなら本テストの正規表現を直すこと)", c.name)
		}
		if got := atoiOrFatal(t, string(m[1])); got != c.want {
			t.Errorf("%s = %d, Go の値 = %d", c.name, got, c.want)
		}
	}
}
