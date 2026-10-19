package model

import (
	"os"
	"path/filepath"
	"regexp"
	"strconv"
	"testing"
)

// M45-04: 始動位置の区分表を、画面の写し(web/src/constants/position.ts)と突き合わせる。
//
// ★★position_test.go と position.test.ts は、それぞれ自分の側の値を直書きの期待値で固定する
// だけであり、Go と TS を見比べるテストは無かった。⇒ 片側だけ境界を動かすと
// 「画面に出る区分」と「サーバが重複判定に使う区分」が食い違ったまま、両側とも緑になる。
// 先例 = internal/service/appupdate/failurekind_sync_test.go(Go から TS の定数ファイルを読む)。

var (
	tsPositionBandRow = regexp.MustCompile(
		`\{\s*code:\s*"([a-z_]+)",\s*minMass:\s*(\d+),\s*maxMass:\s*(\d+),\s*representativeMass:\s*(\d+),?\s*\}`)
	tsMaxPositionMass = regexp.MustCompile(`export const MAX_POSITION_MASS = (\d+);`)
)

// TestPositionBandsAreMirroredInWebConstants は区分の code・境界・代表値・並び順と
// 物差しの上限が、Go と TS で一致することを見る。
func TestPositionBandsAreMirroredInWebConstants(t *testing.T) {
	src, err := os.ReadFile(filepath.Join("..", "..", "web", "src", "constants", "position.ts"))
	if err != nil {
		t.Fatalf("read web constants: %v", err)
	}

	m := tsMaxPositionMass.FindSubmatch(src)
	if m == nil {
		t.Fatal("position.ts から MAX_POSITION_MASS を抜き出せない(書式が変わったなら本テストの正規表現を直すこと)")
	}
	if got := atoiOrFatal(t, string(m[1])); got != MaxPositionMass {
		t.Errorf("MAX_POSITION_MASS = %d, Go の MaxPositionMass = %d", got, MaxPositionMass)
	}

	rows := tsPositionBandRow.FindAllSubmatch(src, -1)
	// ★0 件で緑にしない(書式が変わって抜き出しが空振りしても、件数の不一致で赤になる)。
	if len(rows) != len(PositionBands) {
		t.Fatalf("position.ts の POSITION_BANDS から %d 行を抜き出した。Go の PositionBands は %d 行",
			len(rows), len(PositionBands))
	}
	for i, r := range rows {
		got := PositionBand{
			Code:               string(r[1]),
			MinMass:            atoiOrFatal(t, string(r[2])),
			MaxMass:            atoiOrFatal(t, string(r[3])),
			RepresentativeMass: atoiOrFatal(t, string(r[4])),
		}
		if got != PositionBands[i] {
			t.Errorf("%d 行目: position.ts = %+v, Go = %+v", i, got, PositionBands[i])
		}
	}
}

func atoiOrFatal(t *testing.T, s string) int {
	t.Helper()
	n, err := strconv.Atoi(s)
	if err != nil {
		t.Fatalf("atoi %q: %v", s, err)
	}
	return n
}
