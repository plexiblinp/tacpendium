package appupdate

import (
	"errors"
	"fmt"
	"strconv"
	"strings"
)

// ErrInvalidVersion は版の文字列が SemVer として読めないことを表す。
var ErrInvalidVersion = errors.New("appupdate: invalid version")

// semver は SemVer 2.0 の版(ビルドメタデータは順序に関わらないため持たない)。
type semver struct {
	major, minor, patch uint64
	pre                 []string
}

// parseVersion は版の文字列を読む。先頭の "v" / "V" は外す(タグは v 付き・アプリは v なし
// =決定 #8)。
//
// ★新規依存を足さないため自前で書く(指示書 §2.2・AGENTS.md §6)。
func parseVersion(s string) (semver, error) {
	raw := s
	s = trimV(strings.TrimSpace(s))
	if i := strings.IndexByte(s, '+'); i >= 0 {
		s = s[:i]
	}
	var pre string
	if i := strings.IndexByte(s, '-'); i >= 0 {
		s, pre = s[:i], s[i+1:]
		if pre == "" {
			return semver{}, fmt.Errorf("%w: %q", ErrInvalidVersion, raw)
		}
	}
	parts := strings.Split(s, ".")
	if len(parts) != 3 {
		return semver{}, fmt.Errorf("%w: %q", ErrInvalidVersion, raw)
	}
	var nums [3]uint64
	for i, p := range parts {
		n, err := parseNumeric(p)
		if err != nil {
			return semver{}, fmt.Errorf("%w: %q", ErrInvalidVersion, raw)
		}
		nums[i] = n
	}
	v := semver{major: nums[0], minor: nums[1], patch: nums[2]}
	if pre != "" {
		v.pre = strings.Split(pre, ".")
		for _, id := range v.pre {
			if !validPreIdent(id) {
				return semver{}, fmt.Errorf("%w: %q", ErrInvalidVersion, raw)
			}
		}
	}
	return v, nil
}

// trimV は先頭の "v" / "V" を 1 つだけ外す("vV1.2.3" は読めない版のまま残す)。
func trimV(s string) string {
	if strings.HasPrefix(s, "v") || strings.HasPrefix(s, "V") {
		return s[1:]
	}
	return s
}

// validPreIdent は前リリースの識別子 1 つが SemVer 2.0 §9 に合うかを返す
// (空でない ・[0-9A-Za-z-] だけ ・数字だけなら先頭の 0 を持たない)。
func validPreIdent(id string) bool {
	if id == "" {
		return false
	}
	numeric := true
	for _, r := range id {
		switch {
		case r >= '0' && r <= '9':
		case (r >= 'A' && r <= 'Z') || (r >= 'a' && r <= 'z') || r == '-':
			numeric = false
		default:
			return false
		}
	}
	return !numeric || len(id) == 1 || id[0] != '0'
}

// parseNumeric は数字だけの識別子を読む。空・数字以外・先頭の 0(SemVer が禁じる)は拒む。
func parseNumeric(p string) (uint64, error) {
	if p == "" || (len(p) > 1 && p[0] == '0') {
		return 0, ErrInvalidVersion
	}
	for _, r := range p {
		if r < '0' || r > '9' {
			return 0, ErrInvalidVersion
		}
	}
	return strconv.ParseUint(p, 10, 64)
}

// compare は a と b の順を -1 / 0 / 1 で返す(SemVer 2.0 §11)。
//
// ★前リリースの付いた版は、付かない同じ番号の版より古い(0.0.0-dev < 0.0.0)。
func compare(a, b semver) int {
	for _, d := range [3][2]uint64{{a.major, b.major}, {a.minor, b.minor}, {a.patch, b.patch}} {
		if d[0] != d[1] {
			if d[0] < d[1] {
				return -1
			}
			return 1
		}
	}
	switch {
	case len(a.pre) == 0 && len(b.pre) == 0:
		return 0
	case len(a.pre) == 0:
		return 1
	case len(b.pre) == 0:
		return -1
	}
	for i := 0; i < len(a.pre) && i < len(b.pre); i++ {
		if c := comparePreIdent(a.pre[i], b.pre[i]); c != 0 {
			return c
		}
	}
	switch {
	case len(a.pre) < len(b.pre):
		return -1
	case len(a.pre) > len(b.pre):
		return 1
	}
	return 0
}

// comparePreIdent は前リリースの識別子 1 つを比べる。数字だけの識別子は数として比べ、
// 英数字の識別子より低い。
func comparePreIdent(x, y string) int {
	xn, xErr := strconv.ParseUint(x, 10, 64)
	yn, yErr := strconv.ParseUint(y, 10, 64)
	switch {
	case xErr == nil && yErr == nil:
		switch {
		case xn < yn:
			return -1
		case xn > yn:
			return 1
		}
		return 0
	case xErr == nil:
		return -1
	case yErr == nil:
		return 1
	}
	return strings.Compare(x, y)
}

// IsNewer は latest が current より新しいときだけ true を返す(決定 #8)。
// どちらかが読めないときはエラーを返す(呼び手は「新しい版は無い」と同じに扱い、ログに残す)。
func IsNewer(latest, current string) (bool, error) {
	l, err := parseVersion(latest)
	if err != nil {
		return false, err
	}
	c, err := parseVersion(current)
	if err != nil {
		return false, err
	}
	return compare(l, c) > 0, nil
}

// NormalizeVersion はタグを画面に出す版の文字列にする(先頭の v を外す)。
func NormalizeVersion(tag string) string {
	return trimV(strings.TrimSpace(tag))
}
