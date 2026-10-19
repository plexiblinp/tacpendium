// Package depcheck は、サービスの生成時に「nil 可」の依存が nil で渡されたことを
// 警告ログで知らせる(M45-01 §1.2-2 / 開発者決定 §9.4-1 = 警告して続行)。
//
// ★★なぜ止めずに警告するのか ————————————————————————————————————————————
// nil 可の依存は、テストの最小構成のために残してある(既定プリセット ID の読み口 ・
// notation ・setup サービス 等)。nil のときサービスは黙って縮退する(レシピ欄が空になる ・
// 保護が外れる 等)。★縮退そのものは DES-002 §4.2 の規則どおりであり、起動を止めると
// 開発者の配線ミスで利用者のアプリが起動しなくなる。
// ⇒ 動作は変えず、気付ける形だけを足す。本番配線で本警告が 0 件であることは
// cmd/tacpendium の起動のスモークテスト(TestWireServices_*)が固定する。
package depcheck

import "log/slog"

// NilDependencyMessage は nil の依存を知らせる警告の本文。
//
// ★文言を 1 か所に置くのは、cmd/tacpendium のスモークテストがこの本文で警告を数えるため
// である(各サービスが別々の文言で出すと、数え漏れが起きる)。
const NilDependencyMessage = "injected dependency is nil; the feature that relies on it is silently disabled"

// WarnIfNil は isNil が真のとき、service と dependency の名前を添えて警告を 1 行出す。
//
// ★nil の判定を呼び出し側に任せるのは、関数型 ・インタフェース型の nil を
// 型ごとに正しく判定させるためである(any へ詰め直すと、型付きの nil が非 nil に見える)。
func WarnIfNil(service, dependency string, isNil bool) {
	if !isNil {
		return
	}
	slog.Warn(NilDependencyMessage,
		slog.String("service", service),
		slog.String("dependency", dependency))
}
