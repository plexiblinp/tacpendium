package model

import "time"

// 他プレイヤー比較(M67-01・D-1424 〜 D-1426)。
//
// 記録(セッション)は利用者ごと(タグと同じ型)。版(楽観排他)・ゴミ箱を持たない。保存は生
// (名前 ・ID を隠すのは書き出しの時＝画面のサブ)。表は migrations/000018_create_player_compare.up.sql。
//
// ★Tier ・グループの値の写しは web/src/constants/player-compare.ts。一致は
// player_compare_sync_test.go が TS を読んで並び込みで確かめる。
// ★定数名に Category ・Status ・Type ・Code を含めていない＝scripts/check-enum-sync.sh の対象の外。
// 同検査の散在の数え上げは汎用の英単語("below" 等)を誤って拾うため、Go のテストで同期を見る
// (.claude/rules/enum-sync.md の「check-enum-sync.sh が見ない値の同期」の型)。

// Tier の値(相手が自分から見てどの位置か。D-1425＝4 段)。DB の CHECK も同じ 4 値を持つ。
const (
	// PlayerCompareTierPro はプロ。
	PlayerCompareTierPro = "pro"
	// PlayerCompareTierAbove は 1 つ上。
	PlayerCompareTierAbove = "above"
	// PlayerCompareTierEqual は同格。
	PlayerCompareTierEqual = "equal"
	// PlayerCompareTierBelow は 1 つ下。
	PlayerCompareTierBelow = "below"
)

// PlayerCompareTiers は Tier の値域の正典であり、並び(表示 ・応答の相手の順)もこの順である。
var PlayerCompareTiers = []string{
	PlayerCompareTierPro,
	PlayerCompareTierAbove,
	PlayerCompareTierEqual,
	PlayerCompareTierBelow,
}

// PlayerCompareTierRank は Tier の並びの位置(0 始まり)を返す。知らない値なら ok=false。
func PlayerCompareTierRank(tier string) (rank int, ok bool) {
	for i, v := range PlayerCompareTiers {
		if v == tier {
			return i, true
		}
	}
	return 0, false
}

// 既定 2 グループの種類。DB の CHECK も同じ 2 値を持つ。
const (
	// PlayerCompareGroupCan は「この相手が自分よりできていること」。
	PlayerCompareGroupCan = "can"
	// PlayerCompareGroupCannot は「この相手が自分よりできていないこと」。
	PlayerCompareGroupCannot = "cannot"
)

// PlayerCompareGroups はグループの値域の正典であり、応答の項目の並び(グループの順)もこの順である。
var PlayerCompareGroups = []string{PlayerCompareGroupCan, PlayerCompareGroupCannot}

// PlayerCompareGroupRank はグループの並びの位置(0 始まり)を返す。知らない値なら ok=false。
func PlayerCompareGroupRank(kind string) (rank int, ok bool) {
	for i, v := range PlayerCompareGroups {
		if v == kind {
			return i, true
		}
	}
	return 0, false
}

// ---------------------------------------------------------------------------
// 書き込みの本文(POST ・PUT ＝丸ごと保存。M67-01 §9.4-1 の開発者の決定)
// ---------------------------------------------------------------------------

// PlayerCompareSessionInput は記録を作る ・丸ごと保存するときの本文。
//
// ★子(相手 ・項目 ・軸 ・評価)は配列の順をそのまま並びとして保存する。子の id は保存のたびに振り直す。
// ★任意の文字列の欄は、空文字を NULL として保存する(推測：M67-01 の Plan)。
type PlayerCompareSessionInput struct {
	Title               *string                    `json:"title"`
	SelfCharacterID     *int64                     `json:"selfCharacterId"`
	OpponentCharacterID *int64                     `json:"opponentCharacterId"`
	OpponentCategory    *string                    `json:"opponentCategory"`
	SelfState           *string                    `json:"selfState"`
	Targets             []PlayerCompareTargetInput `json:"targets"`
	Axes                []PlayerCompareAxisInput   `json:"axes"`
}

// PlayerCompareTargetInput は比較する相手(列)1 人ぶんの本文。
type PlayerCompareTargetInput struct {
	Tier       string                   `json:"tier"`
	Name       *string                  `json:"name"`
	ExternalID *string                  `json:"externalId"`
	State      *string                  `json:"state"`
	Items      []PlayerCompareItemInput `json:"items"`
}

// PlayerCompareItemInput は既定 2 グループの項目 1 つぶんの本文。
type PlayerCompareItemInput struct {
	GroupKind string `json:"groupKind"`
	Text      string `json:"text"`
}

// PlayerCompareAxisInput はカスタム軸 1 本ぶんの本文。
type PlayerCompareAxisInput struct {
	Name   string                        `json:"name"`
	Values []PlayerCompareAxisValueInput `json:"values"`
}

// PlayerCompareAxisValueInput は軸 × 相手の評価 1 つぶんの本文。
//
// TargetIndex は同じ本文の targets の添字(0 始まり)。必須(省略を 0 と読まない＝VAL-PC06)。
// Text が NULL ・空文字なら行を持たない(空のセル＝行が無い)。
type PlayerCompareAxisValueInput struct {
	TargetIndex *int    `json:"targetIndex"`
	Text        *string `json:"text"`
}

// ---------------------------------------------------------------------------
// 応答
// ---------------------------------------------------------------------------

// PlayerCompareSession は記録 1 件の全部(GET ・POST ・PUT の応答)。
//
// ★書き込みの本文と同じ形に id ・時刻を足したもの。相手は Tier の並び → position の順、
// 評価の TargetIndex はその並びでの添字である。⇒ 受け取った中身をそのまま PUT へ送れる。
type PlayerCompareSession struct {
	ID                  int64                 `json:"id"`
	Title               *string               `json:"title"`
	SelfCharacterID     *int64                `json:"selfCharacterId"`
	OpponentCharacterID *int64                `json:"opponentCharacterId"`
	OpponentCategory    *string               `json:"opponentCategory"`
	SelfState           *string               `json:"selfState"`
	CreatedAt           time.Time             `json:"createdAt"`
	UpdatedAt           time.Time             `json:"updatedAt"`
	Targets             []PlayerCompareTarget `json:"targets"`
	Axes                []PlayerCompareAxis   `json:"axes"`
}

// PlayerCompareTarget は比較する相手(列)。Position は同じ Tier の中の並び(0 始まり)。
type PlayerCompareTarget struct {
	ID         int64               `json:"id"`
	Tier       string              `json:"tier"`
	Name       *string             `json:"name"`
	ExternalID *string             `json:"externalId"`
	State      *string             `json:"state"`
	Position   int                 `json:"position"`
	Items      []PlayerCompareItem `json:"items"`
}

// PlayerCompareItem は既定 2 グループの項目。並びはグループの順 → Position の順。
type PlayerCompareItem struct {
	ID        int64  `json:"id"`
	GroupKind string `json:"groupKind"`
	Text      string `json:"text"`
	Position  int    `json:"position"`
}

// PlayerCompareAxis はカスタム軸。Values は行の在る評価だけ(疎)。
type PlayerCompareAxis struct {
	ID       int64                    `json:"id"`
	Name     string                   `json:"name"`
	Position int                      `json:"position"`
	Values   []PlayerCompareAxisValue `json:"values"`
}

// PlayerCompareAxisValue は軸 × 相手の評価。TargetIndex は応答の Targets の添字。
type PlayerCompareAxisValue struct {
	TargetIndex int     `json:"targetIndex"`
	TargetID    int64   `json:"targetId"`
	Text        *string `json:"text"`
}

// PlayerCompareSessionSummary は一覧の 1 行(主題部 ＋ 相手の数)。
type PlayerCompareSessionSummary struct {
	ID                  int64     `json:"id"`
	Title               *string   `json:"title"`
	SelfCharacterID     *int64    `json:"selfCharacterId"`
	OpponentCharacterID *int64    `json:"opponentCharacterId"`
	OpponentCategory    *string   `json:"opponentCategory"`
	SelfState           *string   `json:"selfState"`
	TargetCount         int       `json:"targetCount"`
	CreatedAt           time.Time `json:"createdAt"`
	UpdatedAt           time.Time `json:"updatedAt"`
}

// PlayerCompareSessionList は一覧の応答(GET /api/player-compare/sessions)。
// Count はこのページの件数、Total は絞り込みに合う全件数(コンボの一覧と同じ形)。
type PlayerCompareSessionList struct {
	Items []PlayerCompareSessionSummary `json:"items"`
	Count int                           `json:"count"`
	Total int                           `json:"total"`
}
