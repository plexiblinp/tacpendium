package appupdate

import (
	"errors"
	"testing"
)

// M49-02 指示書 §5「比べ方」の表。
func TestIsNewer(t *testing.T) {
	cases := []struct {
		name            string
		latest, current string
		want            bool
	}{
		{"v 付きのタグと v なしの版", "v0.3.0", "0.2.0", true},
		{"v なし同士", "0.3.0", "0.2.0", true},
		{"同じ版(v の有無だけ違う)", "v0.2.0", "0.2.0", false},
		{"古い版", "v0.1.0", "0.2.0", false},
		{"桁の違い 0.10.0 > 0.9.0", "v0.10.0", "0.9.0", true},
		{"桁の違い 0.9.0 < 0.10.0", "v0.9.0", "0.10.0", false},
		{"major が上", "v1.0.0", "0.99.99", true},
		{"開発中のビルドはどのリリースより古い", "v0.0.1", "0.0.0-dev", true},
		{"前リリースは同じ番号のリリースより古い", "v0.0.0", "0.0.0-dev", true},
		{"同じ前リリース", "v0.0.0-dev", "0.0.0-dev", false},
		{"rc の数字の順", "v1.0.0-rc.10", "1.0.0-rc.9", true},
		{"ビルドメタデータは順に関わらない", "v1.0.0+build.5", "1.0.0", false},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			got, err := IsNewer(tc.latest, tc.current)
			if err != nil {
				t.Fatalf("IsNewer(%q, %q) error: %v", tc.latest, tc.current, err)
			}
			if got != tc.want {
				t.Fatalf("IsNewer(%q, %q) = %v, want %v", tc.latest, tc.current, got, tc.want)
			}
		})
	}
}

func TestIsNewer_Unreadable(t *testing.T) {
	for _, s := range []string{"", "latest", "v1.2", "1.2.3.4", "v01.2.3", "1.x.0", "1.2.3-", "1.2.3-a..b",
		"vV1.2.3", "1.2.3-01", "1.2.3-rc_1"} {
		t.Run(s, func(t *testing.T) {
			if _, err := IsNewer(s, "0.2.0"); !errors.Is(err, ErrInvalidVersion) {
				t.Fatalf("IsNewer(%q) err = %v, want ErrInvalidVersion", s, err)
			}
		})
	}
	if _, err := IsNewer("v0.3.0", "garbage"); !errors.Is(err, ErrInvalidVersion) {
		t.Fatalf("current が読めないときもエラーにする: %v", err)
	}
}

func TestNormalizeVersion(t *testing.T) {
	if got := NormalizeVersion(" v0.3.0 "); got != "0.3.0" {
		t.Fatalf("NormalizeVersion = %q", got)
	}
}
