package user

import (
	"context"
	"database/sql"
	"errors"
	"fmt"
	"strings"

	"github.com/plexiblinp/tacpendium/internal/model"
	presetrepo "github.com/plexiblinp/tacpendium/internal/repository/preset"
	tagrepo "github.com/plexiblinp/tacpendium/internal/repository/tag"
	userrepo "github.com/plexiblinp/tacpendium/internal/repository/user"
	"github.com/plexiblinp/tacpendium/internal/service/depcheck"
	"github.com/plexiblinp/tacpendium/internal/service/notation"
)

// センチネル。
var (
	// ErrNameEmpty は利用者名が空の場合。
	ErrNameEmpty = errors.New("user: name is empty")
	// ErrNameDuplicate は同名の利用者が既に居る場合。
	ErrNameDuplicate = errors.New("user: name duplicate")
	// ErrNameInvalidChar は利用者名に制御文字(U+0000〜U+001F ・U+007F)が含まれる場合(M57-01 F-08)。
	ErrNameInvalidChar = errors.New("user: name contains control characters")
	// ErrNotFound は対象の利用者が居ない場合。
	ErrNotFound = userrepo.ErrNotFound
)

// maxNameLength は利用者名の上限。★画面の表示崩れを避けるための実務的な上限であり、
// 認証の強度とは無関係である(FR501 は「簡易的なログイン」)。
const maxNameLength = 50

// Service はユーザー管理のビジネスロジック。
type Service interface {
	// List は全ユーザーを id 昇順で返す。
	List(ctx context.Context) ([]model.User, error)
	// Create は利用者を作り、既定タグ(mycombo_status の 3 件)を同時に生成する。
	Create(ctx context.Context, name string) (*model.User, error)
	// Rename は利用者名を変更する。
	Rename(ctx context.Context, id int64, name string) (*model.User, error)
	// DeletionPreview は id の利用者を消したときに一緒に消える件数と、actorID(要求のセッションの
	// 利用者)がその人を消せるか ・消せない理由を返す(M61-01 §4.1)。居なければ ErrNotFound。
	DeletionPreview(ctx context.Context, actorID, id int64) (*model.UserDeletionPreview, error)
	// Delete は id の利用者を完全に消す(M61-01 §4.2)。拒む条件に当たれば ErrDelete* を返し、何も消さない。
	Delete(ctx context.Context, actorID, id int64) error
}

// Deps はサービスの依存。
//
// ★PresetRepo ・Notation ・DefaultPresetID ・Snapshot ・PlayerCompareRepo は利用者の削除(M61-01 ・M67-01)だけが使う。
// nil を渡すと生成時に depcheck の警告を出す(本番の配線では 0 件＝cmd/tacpendium/wiring_test.go)。
// ★Snapshot が nil のとき、削除は ErrSnapshotFailed で拒む(取れなければ消さない＝§9.4-2 の決定)。
type Deps struct {
	DB      *sql.DB
	Repo    userrepo.Repository
	TagRepo tagrepo.Repository
	// PresetRepo はその人のカスタムプリセットを数える ・消すために使う。
	PresetRepo presetrepo.Repository
	// Notation は消すプリセットの recipe_cache のキーを落とすために使う(プリセットの削除と同じ部品)。
	Notation notation.Service
	// DefaultPresetID は config.toml の [defaults] preset_id を読む口(プリセットの削除と同じ注入の形)。
	DefaultPresetID func() int64
	// Snapshot は消す直前にスナップショット(手動バックアップ)を取る。
	Snapshot func(ctx context.Context) error
	// PlayerCompareRepo はその人の他プレイヤー比較の記録を数える ・消すために使う(M67-01 §4.4)。
	// ★nil のとき、件数の口と削除は誤りを返す(数えられない ・消せないまま利用者の行だけを消さない)。
	PlayerCompareRepo PlayerCompareStore
}

// PlayerCompareStore は利用者の削除が使う、他プレイヤー比較の記録の口(M67-01)。
// 実装は internal/repository/playercompare の Repository。
type PlayerCompareStore interface {
	// CountByUser はその人の記録の数を返す。tx が nil なら DB を直に使う。
	CountByUser(ctx context.Context, tx *sql.Tx, userID int64) (int, error)
	// DeleteByUserTx はその人の記録と子をすべて消し、消した記録の数を返す。
	DeleteByUserTx(ctx context.Context, tx *sql.Tx, userID int64) (int64, error)
}

type service struct {
	db              *sql.DB
	repo            userrepo.Repository
	tagRepo         tagrepo.Repository
	presetRepo      presetrepo.Repository
	notationSvc     notation.Service
	defaultPresetID func() int64
	snapshot        func(ctx context.Context) error
	playerCompare   PlayerCompareStore
}

// New はサービスを構築する。
func New(d Deps) Service {
	depcheck.WarnIfNil("user", "presetRepo", d.PresetRepo == nil)
	depcheck.WarnIfNil("user", "notationSvc", d.Notation == nil)
	depcheck.WarnIfNil("user", "defaultPresetID", d.DefaultPresetID == nil)
	depcheck.WarnIfNil("user", "snapshot", d.Snapshot == nil)
	depcheck.WarnIfNil("user", "playerCompareRepo", d.PlayerCompareRepo == nil)
	return &service{
		db:              d.DB,
		repo:            d.Repo,
		tagRepo:         d.TagRepo,
		presetRepo:      d.PresetRepo,
		notationSvc:     d.Notation,
		defaultPresetID: d.DefaultPresetID,
		snapshot:        d.Snapshot,
		playerCompare:   d.PlayerCompareRepo,
	}
}

func (s *service) List(ctx context.Context) ([]model.User, error) {
	return s.repo.List(ctx)
}

func normalizeName(name string) string {
	return strings.TrimSpace(name)
}

// hasControlChar は U+0000〜U+001F ・U+007F を含むかを返す(M57-01 F-08)。
// ★TrimSpace は前後の空白(タブ ・改行を含む)しか落とさず、NUL は落とさない。
// ⇒ 着手前は NUL 文字だけの名前を作成できた(監査 2026-11-10)。
func hasControlChar(s string) bool {
	for _, r := range s {
		if r <= 0x1f || r == 0x7f {
			return true
		}
	}
	return false
}

// validateName は名前を正規化して検証する。selfID は改名する利用者の id(作成は 0)。
// ★重複の判定から自分を除く(M57-01 F-08)。着手前は今と同じ名前への改名が
// 自分の行に当たって 409 user_name_duplicate になっていた。
func (s *service) validateName(ctx context.Context, name string, selfID int64) (string, error) {
	trimmed := normalizeName(name)
	if trimmed == "" {
		return "", ErrNameEmpty
	}
	if hasControlChar(trimmed) {
		return "", ErrNameInvalidChar
	}
	if len([]rune(trimmed)) > maxNameLength {
		return "", fmt.Errorf("%w: over %d characters", ErrNameEmpty, maxNameLength)
	}
	exists, err := s.repo.ExistsByNameExcludingID(ctx, trimmed, selfID)
	if err != nil {
		return "", err
	}
	if exists {
		return "", ErrNameDuplicate
	}
	return trimmed, nil
}

// Create は利用者と既定タグを 1 つのトランザクションで作る。
//
// ★既定タグを同時に作るのは、タグが利用者ごとに閉じているためである(D-402)。
// migrations/000009 は user_id = 1 にしか投入しておらず、旧 000007(M33-02 が 9 群へ
// 潰す前の同等マイグレ)のヘッダ自身が「M6 着手時にウィザード経由生成へ切り替える」と
// 宣言していた(SUPP-001 §3.6)。
// ⇒ 生成しないと 2 人目はマイコンボのステータスを 1 件も引けない。
// ★user_id = 1 の既存 3 行には触れない。
func (s *service) Create(ctx context.Context, name string) (*model.User, error) {
	trimmed, err := s.validateName(ctx, name, 0)
	if err != nil {
		return nil, err
	}

	tx, err := s.db.BeginTx(ctx, nil)
	if err != nil {
		return nil, fmt.Errorf("user create begin tx: %w", err)
	}
	defer func() { _ = tx.Rollback() }()

	id, err := s.repo.CreateTx(ctx, tx, trimmed)
	if err != nil {
		return nil, err
	}

	for _, def := range model.DefaultMyComboStatusTags {
		category := model.TagCategoryMyComboStatus
		color := def.Color
		if err := s.tagRepo.CreateTx(ctx, tx, id, model.CreateTagInput{
			Name:     def.Name,
			Category: &category,
			Color:    &color,
		}); err != nil {
			return nil, fmt.Errorf("create default tag %q: %w", def.Name, err)
		}
	}

	if err := tx.Commit(); err != nil {
		return nil, fmt.Errorf("user create commit: %w", err)
	}
	return s.repo.GetByID(ctx, id)
}

func (s *service) Rename(ctx context.Context, id int64, name string) (*model.User, error) {
	trimmed, err := s.validateName(ctx, name, id)
	if err != nil {
		return nil, err
	}
	if err := s.repo.UpdateName(ctx, id, trimmed); err != nil {
		return nil, err
	}
	return s.repo.GetByID(ctx, id)
}
