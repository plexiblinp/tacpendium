// Package usertest はハンドラのテストで「誰として操作するか」を差し込む道具を提供する
// (M48-05)。
//
// ★本番の解決(internal/service/usersession)はセッション ID → 利用者 ID の表を引く。
// テストでは表を作らず、Cookie の値をそのまま利用者 ID として読む Resolver で代える。
// 本番の解決順そのもののテストは internal/service/usersession と
// internal/api/usersession にある。
package usertest

import (
	"context"
	"net/http"
	"strconv"

	mw "github.com/plexiblinp/tacpendium/internal/api/middleware"
)

// Resolver は Cookie の値を利用者 ID として返す。Cookie が無ければ Default を返す
// (Default が 0 なら「決まらない」＝本番で 2 人以上・セッション無しのとき)。
type Resolver struct {
	Default int64
}

// Resolve は mw.CurrentUserResolver を満たす。
func (r Resolver) Resolve(_ context.Context, sessionID string) (int64, bool, error) {
	if sessionID == "" {
		return r.Default, r.Default > 0, nil
	}
	id, err := strconv.ParseInt(sessionID, 10, 64)
	if err != nil || id <= 0 {
		return 0, false, nil
	}
	return id, true, nil
}

// Cookie は userID として操作する要求に付ける Cookie を返す。
func Cookie(userID string) *http.Cookie {
	return &http.Cookie{Name: mw.UserSessionCookieName, Value: userID}
}
