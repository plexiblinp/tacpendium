package usersession

// SessionUserResponse は GET・PUT /api/session/user の応答 DTO。
//
// UserID は「いま誰として操作するか」。決まらない(選択が要る)ときは null。
type SessionUserResponse struct {
	UserID *int64 `json:"userId"`
}

// SelectUserRequest は PUT /api/session/user のリクエスト DTO。
type SelectUserRequest struct {
	UserID int64 `json:"userId"`
}
