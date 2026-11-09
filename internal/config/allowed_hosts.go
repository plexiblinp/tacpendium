package config

import (
	"errors"
	"net"
	"strings"
)

// allowedHostWildcardPrefix は [server] allowed_hosts の先頭ワイルドカードの形(M53-02)。
const allowedHostWildcardPrefix = "*."

// maxHostnameLen は名前全体の上限(RFC 1035。末尾のドットを除く)。
const maxHostnameLen = 253

// maxHostnameLabelLen は名前の 1 ラベルの上限(RFC 1035)。
const maxHostnameLabelLen = 63

// ParseAllowedHost は [server] allowed_hosts の 1 要素を検査し、照合に使う形へ正規化する(M53-02)。
//
// 書ける形は 2 つだけである:
//   - 完全一致: 名前(mypc.local)・IPv4(192.168.1.50)・IPv6(::1 または [::1])
//   - 先頭のワイルドカード: "*." ＋ 2 ラベル以上の名前(*.app.github.dev)。最後のラベルが数字だけのもの
//     ("*.1.1.1")は IP の後ろ側とみなして拒む。
//     ★公開サフィックス("*.co.jp")は拒まない(一覧を持つには依存が要る)。書いた利用者の責任で広く通る。
//     ★前に 1 ラベル以上ある名前だけに当たる(app.github.dev 自身には当たらない)。
//
// 戻り値の name は小文字(IP は net.IP.String() の正規形)。wildcard のとき name は
// "*." を除いた後ろ側(app.github.dev)である。
//
// ★拒むもの: 空 ・"*" 単独 ・途中の "*" ・スキーム ・ポート ・パス ・空白 ・末尾のドット ・
// IP へのワイルドカード。★ポートを書かせないのは、判定がポートを見ないためである
// (dev ・E2E では Vite のポートの Host が届く＝M53-02 §3.3-2)。
func ParseAllowedHost(raw string) (name string, wildcard bool, err error) {
	s := strings.ToLower(raw)
	if s == "" {
		return "", false, errors.New("空の名前は書けません / An empty name cannot be written")
	}
	if strings.HasPrefix(s, allowedHostWildcardPrefix) {
		rest := s[len(allowedHostWildcardPrefix):]
		if !IsValidHostname(rest) || !strings.Contains(rest, ".") || net.ParseIP(rest) != nil || numericTLD(rest) {
			return "", false, errors.New(`ワイルドカードは "*.example.com" の形(先頭の "*." ＋ 2 つ以上の区切りを持つ名前)だけ書けます` +
				` / A wildcard can only be written as "*.example.com" (a leading "*." followed by a name with 2 or more dots)`)
		}
		return rest, true, nil
	}
	if strings.HasPrefix(s, "[") && strings.HasSuffix(s, "]") {
		inner := s[1 : len(s)-1]
		if ip := net.ParseIP(inner); ip != nil && ip.To4() == nil {
			return ip.String(), false, nil
		}
		return "", false, errors.New("角括弧で囲めるのは IPv6 アドレスだけです / Only IPv6 addresses can be enclosed in square brackets")
	}
	if ip := net.ParseIP(s); ip != nil {
		return ip.String(), false, nil
	}
	if !IsValidHostname(s) {
		return "", false, errors.New(`名前(mypc.local)・IP アドレス・"*.example.com" のいずれかで書いてください(スキーム ・ポート ・パスは書けません)` +
			` / Write a name (mypc.local), an IP address, or "*.example.com" (no scheme, port, or path)`)
	}
	return s, false, nil
}

// IsValidHostname は s が小文字の DNS 名として書ける形かを返す(M53-02)。
//
// ラベルは英小文字 ・数字 ・ハイフン(先頭と末尾はハイフン不可)、1〜63 文字。全体 253 文字以下。
// ★末尾のドット("localhost.")は拒む。★大文字は呼び出し側で小文字にしてから渡すこと。
// ★IP アドレスかどうかは見ない(数字だけのラベルも名前として通る)。
func IsValidHostname(s string) bool {
	if s == "" || len(s) > maxHostnameLen {
		return false
	}
	for _, label := range strings.Split(s, ".") {
		if label == "" || len(label) > maxHostnameLabelLen {
			return false
		}
		if label[0] == '-' || label[len(label)-1] == '-' {
			return false
		}
		for i := 0; i < len(label); i++ {
			ch := label[i]
			if (ch < 'a' || ch > 'z') && (ch < '0' || ch > '9') && ch != '-' {
				return false
			}
		}
	}
	return true
}

// numericTLD は名前の最後のラベルが数字だけかを返す。★数字だけの TLD は無い。⇒ "*.1.1.1" のような
// IP の後ろ側へ当てるつもりのワイルドカードを拒むために使う(IP には照合側でもワイルドカードを当てない)。
func numericTLD(s string) bool {
	last := s[strings.LastIndexByte(s, '.')+1:]
	for i := 0; i < len(last); i++ {
		if last[i] < '0' || last[i] > '9' {
			return false
		}
	}
	return last != ""
}
