// Package usersession は「誰として操作するか」(選んだ利用者)をサーバのメモリに持つ。
//
// 位置づけ(DES-002 §8・CHANGE-249・M48-05): 認証ではなく、他人の編集を誤って上書き
// しないためのラベルである。簡易パスワードのセッション(internal/service/auth)とは
// 別の仕組みであり、パスワードの有効・無効・変更・ログアウトの影響を受けない。
//
// ★サーバのメモリにだけ持ち、永続化しない。⇒ 再起動・アプリ内のリストア
// (同じプロセスの中での起動し直し)で消え、画面は選択の画面へ戻る。
//
// ★★Web で公開する形にするなら(fork して公開版を作る場合を含む)、このままでは足りない。
// セッションの表に上限も失効も掃除も無く、Cookie を持たない PUT /api/session/user の
// たびに行が増えて、プロセスが終わるまで残る。今の前提は「自宅 LAN は信頼する」
// (DES-002 §8)であり、LAN の外から叩かれることを想定していない。公開するなら、
// 上限・失効・掃除を足すか、利用者ごとのログインへ置き換えること(M48-05 レビュー 低-2)。
package usersession

import (
	"context"
	"crypto/rand"
	"errors"
	"fmt"
	"sync"

	"github.com/plexiblinp/tacpendium/internal/model"
	userrepo "github.com/plexiblinp/tacpendium/internal/repository/user"
)

// ErrUserNotFound は選ぼうとした利用者が居ない場合。
var ErrUserNotFound = userrepo.ErrNotFound

// Users は利用者の参照に使う最小の口(internal/repository/user の部分集合)。
type Users interface {
	GetByID(ctx context.Context, id int64) (*model.User, error)
	List(ctx context.Context) ([]model.User, error)
}

// Service はセッション ID → 利用者 ID の対応をメモリに持つ。
type Service struct {
	users Users

	mu       sync.RWMutex
	sessions map[string]int64
}

// New は Service を構築する。
func New(users Users) *Service {
	return &Service{users: users, sessions: make(map[string]int64)}
}

// Resolve は、セッション ID から「誰として操作するか」を決める。
//
// 戻り値の ok が false なら「決められない」(選択が要る)。解決順:
//  1. セッションが在り、その利用者が DB に居る → その利用者
//  2. セッションが指す利用者が DB に居ない(リストアで消えた等)→ セッションを捨てて 3 へ
//  3. 利用者がちょうど 1 人 → その 1 人(FR502。1 人で使う間は Cookie 無しで今までどおり動く)
//  4. それ以外(2 人以上でセッションが無い・再起動の後)→ ok=false
//
// ★4 で既定の利用者へ倒さないこと。倒すと、再起動の後に別の利用者として書き込む
// (M48-05 §4.2・レビューの最重要ゲート)。
func (s *Service) Resolve(ctx context.Context, sessionID string) (int64, bool, error) {
	if id, found := s.lookup(sessionID); found {
		_, err := s.users.GetByID(ctx, id)
		switch {
		case err == nil:
			return id, true, nil
		case errors.Is(err, userrepo.ErrNotFound):
			s.drop(sessionID, id)
		default:
			return 0, false, fmt.Errorf("usersession resolve get user: %w", err)
		}
	}

	users, err := s.users.List(ctx)
	if err != nil {
		return 0, false, fmt.Errorf("usersession resolve list users: %w", err)
	}
	if len(users) == 1 {
		return users[0].ID, true, nil
	}
	return 0, false, nil
}

// Select は利用者を選び、そのセッション ID を返す。
//
// 既知のセッションならその ID のまま利用者を置き換える(=同じブラウザの全タブが切り替わる)。
// 未知・空なら新しい ID を発行する。★クライアントが送ってきた未知の ID は採用しない。
// 利用者が居なければ ErrUserNotFound。
func (s *Service) Select(ctx context.Context, sessionID string, userID int64) (string, error) {
	if _, err := s.users.GetByID(ctx, userID); err != nil {
		if errors.Is(err, userrepo.ErrNotFound) {
			return "", ErrUserNotFound
		}
		return "", fmt.Errorf("usersession select get user: %w", err)
	}

	s.mu.Lock()
	defer s.mu.Unlock()
	if _, ok := s.sessions[sessionID]; !ok || sessionID == "" {
		sessionID = rand.Text()
	}
	s.sessions[sessionID] = userID
	return sessionID, nil
}

func (s *Service) lookup(sessionID string) (int64, bool) {
	if sessionID == "" {
		return 0, false
	}
	s.mu.RLock()
	defer s.mu.RUnlock()
	id, ok := s.sessions[sessionID]
	return id, ok
}

// drop はセッションを捨てる。★確かめた利用者のままのときだけ捨てる——確かめてから
// 捨てるまでの間に同じセッションで選び直された(Select)なら、新しい選択を消さない。
func (s *Service) drop(sessionID string, checkedUserID int64) {
	s.mu.Lock()
	defer s.mu.Unlock()
	if s.sessions[sessionID] == checkedUserID {
		delete(s.sessions, sessionID)
	}
}
