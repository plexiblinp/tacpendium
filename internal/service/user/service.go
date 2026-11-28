package user

import (
	"context"
	"database/sql"
	"errors"
	"fmt"
	"strings"

	"github.com/plexiblinp/tacpendium/internal/model"
	tagrepo "github.com/plexiblinp/tacpendium/internal/repository/tag"
	userrepo "github.com/plexiblinp/tacpendium/internal/repository/user"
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
}

type service struct {
	db      *sql.DB
	repo    userrepo.Repository
	tagRepo tagrepo.Repository
}

// New はサービスを構築する。
func New(db *sql.DB, repo userrepo.Repository, tagRepo tagrepo.Repository) Service {
	return &service{db: db, repo: repo, tagRepo: tagRepo}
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
