// Package user はユーザーに関する SQL クエリを集約する。
//
// ★簡易パスワードは users 表ではなく config.toml の [security] に置く
// (全ユーザー共通の 1 本であるため。DES-002 §8)。users.password_hash 列は
// 未使用のまま残っている。
//
// ★削除は M61-01 で足した(DeleteTx)。tags / presets ・player_compare_sessions(M67-01)が
// ON DELETE CASCADE で users を参照しており、利用者を消すとその人のタグ・プリセット・
// 他プレイヤー比較の記録も消える。⇒ 何が消えるかを画面で
// 見せる件数の口(service/user の DeletionPreview)と、子を明示的に消してから親を消す
// 削除(service/user の Delete)が対で在る。
package user
