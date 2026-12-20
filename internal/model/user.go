package model

import "time"

// User はユーザー(DES-003 §3.10)。
//
// PasswordHash は NULL 可(認証不要ユーザー)。設定された場合は bcrypt ハッシュを保持する。
// MainCharacterID は「デフォルト表示キャラ」(DES-003 §3.10、利用キャラ限定の意味ではない)。
//
// PasswordHash は API 応答から完全に除外する(json:"-")。
type User struct {
	ID              int64     `db:"id"                json:"id"`
	Name            string    `db:"name"              json:"name"`
	PasswordHash    *string   `db:"password_hash"     json:"-"` // 絶対に API 応答に出さない
	MainCharacterID *int64    `db:"main_character_id" json:"mainCharacterId,omitempty"`
	CreatedAt       time.Time `db:"created_at"        json:"createdAt"`
}

// 利用者を消せない理由(M61-01)。GET /api/users/:id/deletion-preview の reason の値域。
// ★web/src/constants/user-delete.ts と同期する(AGENTS.md §4)。
const (
	// UserDeleteBlockSelf は今選んでいる利用者(要求のセッションの利用者)である。
	UserDeleteBlockSelf = "self"
	// UserDeleteBlockLastUser は利用者が 1 人しか居ない(0 人を作らない)。
	UserDeleteBlockLastUser = "last_user"
	// UserDeleteBlockDefaultPreset は config.toml の既定のプリセットがその人のカスタムプリセットを指す(D-313)。
	UserDeleteBlockDefaultPreset = "default_preset"
)

// UserDeletionPreview は利用者を消したときに一緒に消える件数と、消せるか(M61-01 §4.1)。
//
// Tags はその人のタグの件数(マイコンボのステータスの 3 件を含む)。MyCombos はその人のタグが
// 貼られたコンボの数(ゴミ箱のコンボを含む＝実際に消える登録の数。コンボ本体は消えない)。
// Presets はその人のカスタムプリセットの件数。PlayerCompareSessions はその人の他プレイヤー比較の
// 記録の件数(M67-01 §4.4。子の行は数えない)。Reason は消せないときだけ UserDeleteBlock* の値。
type UserDeletionPreview struct {
	Tags                  int     `json:"tags"`
	MyCombos              int     `json:"myCombos"`
	Presets               int     `json:"presets"`
	PlayerCompareSessions int     `json:"playerCompareSessions"`
	Deletable             bool    `json:"deletable"`
	Reason                *string `json:"reason"`
}
