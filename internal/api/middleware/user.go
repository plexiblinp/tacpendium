package middleware

import (
	"context"
	"errors"
	"log/slog"
	"net/http"

	"github.com/labstack/echo/v5"

	"github.com/plexiblinp/tacpendium/internal/model"
)

// UserSessionCookieName は「誰として操作するか」のセッション ID を運ぶ Cookie の名前
// (M48-05・CHANGE-249)。
//
// ★これは認証ではない(DES-002 §8)。入場の可否は簡易パスワードが決め、
// 本 Cookie はタグ・プリセット・他プレイヤー比較の記録(M67-01)のスコープと「誰の編集か」の札にすぎない。
// ★簡易パスワードのセッション(tacpendium_session)とは別の Cookie である
// (M48-05 §9.4-1 の (b))。パスワードの挙動に手を入れないためである。
const UserSessionCookieName = "tacpendium_user"

// userContextKey は *echo.Context へ格納するキー。
const userContextKey = "tacpendium_user_ctx"

// ErrCurrentUserRequired は、利用者が 2 人以上いてセッションが無い・無効なとき
// (再起動・リストアの後)に RequireUserID が返す。
var ErrCurrentUserRequired = errors.New("middleware: current user required")

// errNoUserContext は UserContext を通っていない要求で RequireUserID が呼ばれた場合。
var errNoUserContext = errors.New("middleware: user context not installed")

// CurrentUserResolver はセッション ID から「誰として操作するか」を決める
// (internal/service/usersession.Service が実装する)。ok=false は「選択が要る」。
type CurrentUserResolver interface {
	Resolve(ctx context.Context, sessionID string) (userID int64, ok bool, err error)
}

type userContext struct {
	resolver  CurrentUserResolver
	sessionID string
}

// UserContext は利用者のセッション Cookie を読み、解決の手段を *echo.Context へ載せる。
//
// ★ここでは要求を止めない。利用者を使わない API(技・セットプレイ・設定等)は
// 選択の有無と無関係に動く必要がある。止めるのは RequireUserID を呼ぶハンドラだけである。
// ★X-User-Id ヘッダは読まない(M48-05 §9.4-3＝一度に移す)。古いタブが古い id を
// ヘッダで送っても、別の利用者として書き込めないようにするためである。
func UserContext(resolver CurrentUserResolver) echo.MiddlewareFunc {
	return func(next echo.HandlerFunc) echo.HandlerFunc {
		return func(c *echo.Context) error {
			c.Set(userContextKey, userContext{resolver: resolver, sessionID: UserSessionIDFrom(c)})
			return next(c)
		}
	}
}

// UserSessionIDFrom は要求の Cookie から利用者のセッション ID を取り出す。無ければ空文字。
func UserSessionIDFrom(c *echo.Context) string {
	cookie, err := c.Cookie(UserSessionCookieName)
	if err != nil {
		return ""
	}
	return cookie.Value
}

// RequireUserID は「誰として操作するか」を返す。決まらなければ ErrCurrentUserRequired。
//
// ★利用者のスコープを持つハンドラ(タグ・プリセット・コンボのタグ・CSV・他プレイヤー比較＝M67-01)はこれを
// 副作用より前に呼ぶ。決まらないときに既定の利用者へ倒さないこと(M48-05 §4.2)。
// 返ったエラーは RespondUserError でそのまま応答へ変える。
func RequireUserID(c *echo.Context) (int64, error) {
	uc, ok := c.Get(userContextKey).(userContext)
	if !ok || uc.resolver == nil {
		return 0, errNoUserContext
	}
	id, found, err := uc.resolver.Resolve(c.Request().Context(), uc.sessionID)
	if err != nil {
		return 0, err
	}
	if !found {
		return 0, ErrCurrentUserRequired
	}
	return id, nil
}

// RespondUserError は RequireUserID のエラーを応答へ変える。
//
// ★決まらないときは 428 current_user_required。画面はこの status だけで
// 「選択の画面へ戻る」を判断する(本文を読まずに済むよう、他で使っていない status にした)。
func RespondUserError(c *echo.Context, err error) error {
	if errors.Is(err, ErrCurrentUserRequired) {
		return c.JSON(http.StatusPreconditionRequired,
			model.NewAPIError(model.ErrorCodeCurrentUserRequired, "操作する利用者を選んでください"))
	}
	slog.ErrorContext(c.Request().Context(), "resolve current user", slog.String("err", err.Error()))
	return c.JSON(http.StatusInternalServerError,
		model.NewAPIError("internal_error", "サーバーエラーが発生しました"))
}
