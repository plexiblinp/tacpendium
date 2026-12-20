package model

import (
	"os"
	"path/filepath"
	"regexp"
	"testing"
)

// M67-01: 他プレイヤー比較の Tier ・グループの値を、画面の写し(web/src/constants/player-compare.ts)と
// 値と並びの両方で突き合わせる。
//
// ★check-enum-sync.sh は本ファイルの定数を見ない(定数名に Category ・Status ・Type ・Code を含めない。
// player_compare.go の冒頭の注記)。⇒ 同期を見るのは本テストだけである。
// 先例 = position_sync_test.go(Go から TS の定数ファイルを読む)。

var tsQuoted = regexp.MustCompile(`"([a-z]+)"`)

func TestPlayerCompareEnumsAreMirroredInWebConstants(t *testing.T) {
	src, err := os.ReadFile(filepath.Join("..", "..", "web", "src", "constants", "player-compare.ts"))
	if err != nil {
		t.Fatalf("read web constants: %v", err)
	}
	for _, c := range []struct {
		name string
		want []string
	}{
		{"PLAYER_COMPARE_TIERS", PlayerCompareTiers},
		{"PLAYER_COMPARE_GROUP_KINDS", PlayerCompareGroups},
	} {
		re := regexp.MustCompile(`export const ` + c.name + ` = \[([^\]]*)\] as const;`)
		m := re.FindSubmatch(src)
		if m == nil {
			t.Fatalf("player-compare.ts から %s を抜き出せない(書式が変わったなら本テストの正規表現を直すこと)", c.name)
		}
		var got []string
		for _, q := range tsQuoted.FindAllSubmatch(m[1], -1) {
			got = append(got, string(q[1]))
		}
		// ★0 件で緑にしない(抜き出しが空振りしても、件数の不一致で赤になる)。
		if len(got) != len(c.want) {
			t.Fatalf("%s: TS = %v, Go = %v", c.name, got, c.want)
		}
		for i := range c.want {
			if got[i] != c.want[i] {
				t.Errorf("%s の %d 番目: TS = %q, Go = %q(値か並びが違う)", c.name, i, got[i], c.want[i])
			}
		}
	}
}

// TestPlayerCompareRanks は並びの位置の関数が正典の順を返し、知らない値を拒むことを見る。
func TestPlayerCompareRanks(t *testing.T) {
	for i, v := range PlayerCompareTiers {
		if r, ok := PlayerCompareTierRank(v); !ok || r != i {
			t.Errorf("PlayerCompareTierRank(%q) = %d,%v want %d,true", v, r, ok, i)
		}
	}
	for i, v := range PlayerCompareGroups {
		if r, ok := PlayerCompareGroupRank(v); !ok || r != i {
			t.Errorf("PlayerCompareGroupRank(%q) = %d,%v want %d,true", v, r, ok, i)
		}
	}
	for _, v := range []string{"", "Pro", "two_above"} {
		if _, ok := PlayerCompareTierRank(v); ok {
			t.Errorf("PlayerCompareTierRank(%q) が ok を返した", v)
		}
	}
	if _, ok := PlayerCompareGroupRank("maybe"); ok {
		t.Errorf("PlayerCompareGroupRank(\"maybe\") が ok を返した")
	}
}
