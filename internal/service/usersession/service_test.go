package usersession_test

import (
	"context"
	"database/sql"
	"errors"
	"testing"

	userrepo "github.com/plexiblinp/tacpendium/internal/repository/user"
	"github.com/plexiblinp/tacpendium/internal/service/usersession"
	"github.com/plexiblinp/tacpendium/internal/testutil/dbtest"
)

// M48-05: 選んだ利用者をサーバのメモリに持つ。★解決順が「別の利用者として書き込まない」
// の要である(指示書 §4.2・チェックリスト §1)。

func newSvc(t *testing.T) (*sql.DB, *usersession.Service) {
	t.Helper()
	db := dbtest.Setup(t)
	return db, usersession.New(userrepo.New(db))
}

func addUser(t *testing.T, db *sql.DB, name string) int64 {
	t.Helper()
	res, err := db.Exec(`INSERT INTO users (name) VALUES (?)`, name)
	if err != nil {
		t.Fatalf("insert user: %v", err)
	}
	id, err := res.LastInsertId()
	if err != nil {
		t.Fatalf("last insert id: %v", err)
	}
	return id
}

func mustResolve(t *testing.T, svc *usersession.Service, sid string) (int64, bool) {
	t.Helper()
	id, ok, err := svc.Resolve(context.Background(), sid)
	if err != nil {
		t.Fatalf("resolve: %v", err)
	}
	return id, ok
}

// 利用者 1 人ならセッションが無くてもその 1 人(FR502。今までどおり)。
func TestResolve_SoleUserWithoutSession(t *testing.T) {
	_, svc := newSvc(t)
	id, ok := mustResolve(t, svc, "")
	if !ok || id != 1 {
		t.Errorf("Resolve(\"\") = (%d, %v), want (1, true)", id, ok)
	}
}

// ★2 人以上でセッションが無い(初回・再起動の後)なら決めない。既定へ倒さない。
func TestResolve_MultipleUsersWithoutSessionIsUndetermined(t *testing.T) {
	db, svc := newSvc(t)
	addUser(t, db, "ふたりめ")
	for _, sid := range []string{"", "unknown-session"} {
		if id, ok := mustResolve(t, svc, sid); ok {
			t.Errorf("Resolve(%q) = (%d, true), want 決まらない", sid, id)
		}
	}
}

func TestSelect_ThenResolveReturnsSelectedUser(t *testing.T) {
	db, svc := newSvc(t)
	second := addUser(t, db, "ふたりめ")
	sid, err := svc.Select(context.Background(), "", second)
	if err != nil {
		t.Fatalf("select: %v", err)
	}
	if sid == "" {
		t.Fatal("セッション ID が空")
	}
	if id, ok := mustResolve(t, svc, sid); !ok || id != second {
		t.Errorf("Resolve = (%d, %v), want (%d, true)", id, ok, second)
	}
}

// ★選び直しは同じセッション ID のまま置き換える⇒同じブラウザの全タブが切り替わる。
func TestSelect_ReplacesUserInSameSession(t *testing.T) {
	db, svc := newSvc(t)
	second := addUser(t, db, "ふたりめ")
	ctx := context.Background()
	sid, err := svc.Select(ctx, "", second)
	if err != nil {
		t.Fatalf("select: %v", err)
	}
	again, err := svc.Select(ctx, sid, 1)
	if err != nil {
		t.Fatalf("reselect: %v", err)
	}
	if again != sid {
		t.Errorf("選び直しでセッション ID が変わった: %q → %q", sid, again)
	}
	if id, ok := mustResolve(t, svc, sid); !ok || id != 1 {
		t.Errorf("Resolve = (%d, %v), want (1, true)", id, ok)
	}
}

// ★別の Cookie(別の端末・別の browser context)は別のセッションである。
func TestSelect_SeparateSessionsAreIndependent(t *testing.T) {
	db, svc := newSvc(t)
	second := addUser(t, db, "ふたりめ")
	ctx := context.Background()
	a, err := svc.Select(ctx, "", 1)
	if err != nil {
		t.Fatalf("select a: %v", err)
	}
	b, err := svc.Select(ctx, "", second)
	if err != nil {
		t.Fatalf("select b: %v", err)
	}
	if a == b {
		t.Fatal("別のセッションに同じ ID が払い出された")
	}
	if id, _ := mustResolve(t, svc, a); id != 1 {
		t.Errorf("セッション a = %d, want 1", id)
	}
	if id, _ := mustResolve(t, svc, b); id != second {
		t.Errorf("セッション b = %d, want %d", id, second)
	}
}

// ★クライアントが送ってきた未知の ID は採用しない(新しい ID を払い出す)。
func TestSelect_DoesNotAdoptUnknownClientSessionID(t *testing.T) {
	_, svc := newSvc(t)
	sid, err := svc.Select(context.Background(), "chosen-by-client", 1)
	if err != nil {
		t.Fatalf("select: %v", err)
	}
	if sid == "chosen-by-client" {
		t.Error("未知のセッション ID をそのまま採用した")
	}
}

func TestSelect_UnknownUserIsRejected(t *testing.T) {
	_, svc := newSvc(t)
	if _, err := svc.Select(context.Background(), "", 999); !errors.Is(err, usersession.ErrUserNotFound) {
		t.Errorf("err = %v, want ErrUserNotFound", err)
	}
}

// ★セッションが指す利用者が DB から消えたら(リストアで戻した DB に居ない等)、
// 2 人以上なら決めない＝選択の画面へ戻り、書き込みは拒まれる(§4.2)。
func TestResolve_SessionPointingToVanishedUserIsUndetermined(t *testing.T) {
	db, svc := newSvc(t)
	second := addUser(t, db, "ふたりめ")
	third := addUser(t, db, "さんにんめ")
	sid, err := svc.Select(context.Background(), "", third)
	if err != nil {
		t.Fatalf("select: %v", err)
	}
	if _, err := db.Exec(`DELETE FROM users WHERE id = ?`, third); err != nil {
		t.Fatalf("delete: %v", err)
	}
	if id, ok := mustResolve(t, svc, sid); ok {
		t.Errorf("消えた利用者のセッションが (%d, true) に解決された。want 決まらない(残りは 1 と %d)", id, second)
	}
}

// ★Resolve と Select を同時に走らせても壊れない(-race で見る。レビュー 低-1)。
// ★消えた利用者を捨てる drop は、確かめた利用者のままのときだけ捨てる。選び直した直後の
// セッションを巻き添えで消さない。
func TestResolveAndSelect_Concurrent(t *testing.T) {
	db, svc := newSvc(t)
	second := addUser(t, db, "ふたりめ")
	ctx := context.Background()
	sid, err := svc.Select(ctx, "", second)
	if err != nil {
		t.Fatalf("select: %v", err)
	}
	done := make(chan struct{})
	go func() {
		defer close(done)
		for i := 0; i < 50; i++ {
			if _, _, err := svc.Resolve(ctx, sid); err != nil {
				t.Errorf("resolve: %v", err)
				return
			}
		}
	}()
	for i := 0; i < 50; i++ {
		if _, err := svc.Select(ctx, sid, int64(1+i%2)); err != nil {
			t.Fatalf("select: %v", err)
		}
	}
	<-done
	if _, err := svc.Select(ctx, sid, second); err != nil {
		t.Fatalf("select: %v", err)
	}
	if id, ok := mustResolve(t, svc, sid); !ok || id != second {
		t.Errorf("Resolve = (%d, %v), want (%d, true)", id, ok, second)
	}
}
