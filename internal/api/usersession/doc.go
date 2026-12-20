// Package usersession は「誰として操作するか」を選ぶ・読む HTTP ハンドラを提供する
// (M48-05・CHANGE-249)。
//
// ★本パッケージは認証を行わない。選んだ利用者はタグ・プリセット・他プレイヤー比較の記録(M67-01)のスコープの札であり、
// なりすましを防ぐ仕組みではない(DES-002 §8)。入場の可否は internal/api/auth が決める。
// ★保持はサーバのメモリ(internal/service/usersession)。Cookie はサーバが付け、
// 画面(フロント)は Cookie を読み書きしない。
package usersession
