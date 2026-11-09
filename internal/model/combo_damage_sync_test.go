package model

import (
	"os"
	"path/filepath"
	"regexp"
	"testing"
)

// M43-16: ダメージの値域(VAL-C19)を、画面の写し(web/src/constants/combo-damage.ts)と突き合わせる。
//
// ★画面の zod(web/src/features/combo/schema.ts)は同ファイルの定数を参照する。
// ⇒ 片側だけ値を変えると「画面は通すのにサーバが 400 を返す」(または逆)がテストも型検査も緑のまま起きる。
// 先例 = position_sync_test.go(Go から TS の定数ファイルを読む)。
var (
	tsMinComboDamage = regexp.MustCompile(`export const MIN_COMBO_DAMAGE = (-?\d+);`)
	tsMaxComboDamage = regexp.MustCompile(`export const MAX_COMBO_DAMAGE = (-?\d+);`)
)

func TestComboDamageRangeIsMirroredInWebConstants(t *testing.T) {
	src, err := os.ReadFile(filepath.Join("..", "..", "web", "src", "constants", "combo-damage.ts"))
	if err != nil {
		t.Fatalf("read web constants: %v", err)
	}
	for _, c := range []struct {
		name string
		re   *regexp.Regexp
		want int
	}{
		{"MIN_COMBO_DAMAGE", tsMinComboDamage, MinComboDamage},
		{"MAX_COMBO_DAMAGE", tsMaxComboDamage, MaxComboDamage},
	} {
		m := c.re.FindSubmatch(src)
		if m == nil {
			t.Fatalf("combo-damage.ts から %s を抜き出せない(書式が変わったなら本テストの正規表現を直すこと)", c.name)
		}
		if got := atoiOrFatal(t, string(m[1])); got != c.want {
			t.Errorf("%s = %d, Go の値 = %d", c.name, got, c.want)
		}
	}
}
