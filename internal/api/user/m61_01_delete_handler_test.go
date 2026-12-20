package user_test

import (
	"context"
	"encoding/json"
	"fmt"
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/labstack/echo/v5"

	mw "github.com/plexiblinp/tacpendium/internal/api/middleware"
	userhandler "github.com/plexiblinp/tacpendium/internal/api/user"
	"github.com/plexiblinp/tacpendium/internal/model"
	backupsvc "github.com/plexiblinp/tacpendium/internal/service/backup"
	usersvc "github.com/plexiblinp/tacpendium/internal/service/user"
	"github.com/plexiblinp/tacpendium/internal/testutil/usertest"
)

// M61-01: 利用者の削除の 2 経路(§5 の Go ハンドラの行)。状態コードと誤りのコードを見る。
// ★サービスの中身(消す範囲 ・トランザクション ・判定)は internal/service/user の m61_01_delete_test.go が見る。

type fakeSvc struct {
	usersvc.Service
	deleteErr  error
	previewErr error
	preview    *model.UserDeletionPreview
	gotActor   int64
	gotID      int64
}

func (f *fakeSvc) Delete(_ context.Context, actorID, id int64) error {
	f.gotActor, f.gotID = actorID, id
	return f.deleteErr
}

func (f *fakeSvc) DeletionPreview(_ context.Context, actorID, id int64) (*model.UserDeletionPreview, error) {
	f.gotActor, f.gotID = actorID, id
	return f.preview, f.previewErr
}

// newEcho は Default=0(Cookie が無ければ「決まらない」)の解決で経路を組む。
func newEcho(svc usersvc.Service) *echo.Echo {
	e := echo.New()
	e.Use(mw.UserContext(usertest.Resolver{}))
	userhandler.RegisterRoutes(e.Group("/api"), userhandler.NewHandler(svc))
	return e
}

func do(e *echo.Echo, method, path, asUser string) *httptest.ResponseRecorder {
	req := httptest.NewRequest(method, path, nil)
	if asUser != "" {
		req.AddCookie(usertest.Cookie(asUser))
	}
	rec := httptest.NewRecorder()
	e.ServeHTTP(rec, req)
	return rec
}

func errorCode(t *testing.T, rec *httptest.ResponseRecorder) string {
	t.Helper()
	var body model.APIErrorResponse
	if err := json.Unmarshal(rec.Body.Bytes(), &body); err != nil {
		t.Fatalf("unmarshal %q: %v", rec.Body.String(), err)
	}
	return body.Error.Code
}

func TestDeleteUser_StatusAndCodes(t *testing.T) {
	for _, tc := range []struct {
		name     string
		err      error
		path     string
		asUser   string
		wantCode int
		wantErr  string
	}{
		{"成功は 204", nil, "/api/users/2", "1", http.StatusNoContent, ""},
		{"居ない利用者は 404", usersvc.ErrNotFound, "/api/users/2", "1", http.StatusNotFound, "user_not_found"},
		{"id が不正は 400", nil, "/api/users/abc", "1", http.StatusBadRequest, "invalid_id"},
		{"id が 0 以下は 400", nil, "/api/users/0", "1", http.StatusBadRequest, "invalid_id"},
		{"誰として操作するか決まらないと 428", nil, "/api/users/2", "", http.StatusPreconditionRequired,
			model.ErrorCodeCurrentUserRequired},
		{"自分自身は 409", usersvc.ErrDeleteSelf, "/api/users/2", "1", http.StatusConflict,
			model.ErrorCodeUserDeleteSelf},
		{"最後の 1 人は 409", usersvc.ErrDeleteLastUser, "/api/users/2", "1", http.StatusConflict,
			model.ErrorCodeUserDeleteLastUser},
		{"既定のプリセットは 409", usersvc.ErrDeleteDefaultPreset, "/api/users/2", "1", http.StatusConflict,
			model.ErrorCodeUserDeleteDefaultPreset},
		{"リストアの再起動待ちは 409", fmt.Errorf("%w: %w", usersvc.ErrSnapshotFailed, backupsvc.ErrRestartPending),
			"/api/users/2", "1", http.StatusConflict, model.ErrorCodeRestoreInProgress},
		{"スナップショットの失敗は 500", fmt.Errorf("%w: disk", usersvc.ErrSnapshotFailed), "/api/users/2", "1",
			http.StatusInternalServerError, model.ErrorCodeBackupFailed},
		{"ほかの失敗は 500", fmt.Errorf("boom"), "/api/users/2", "1", http.StatusInternalServerError, "internal_error"},
	} {
		t.Run(tc.name, func(t *testing.T) {
			svc := &fakeSvc{deleteErr: tc.err}
			rec := do(newEcho(svc), http.MethodDelete, tc.path, tc.asUser)
			if rec.Code != tc.wantCode {
				t.Fatalf("status = %d, want %d (body=%s)", rec.Code, tc.wantCode, rec.Body.String())
			}
			if tc.wantErr != "" {
				if got := errorCode(t, rec); got != tc.wantErr {
					t.Errorf("code = %q, want %q", got, tc.wantErr)
				}
			}
			if tc.wantCode == http.StatusNoContent && (svc.gotActor != 1 || svc.gotID != 2) {
				t.Errorf("サービスへ渡した actor=%d id=%d, want 1, 2(自分自身の判定はセッションの利用者で行う)",
					svc.gotActor, svc.gotID)
			}
		})
	}
}

func TestDeletionPreview_Shape(t *testing.T) {
	reason := model.UserDeleteBlockDefaultPreset
	// ★PlayerCompareSessions は M67-01 §4.4 で足した(期待値の更新は意図した差分＝キーが 1 つ増える)。
	svc := &fakeSvc{preview: &model.UserDeletionPreview{Tags: 4, MyCombos: 2, Presets: 1, PlayerCompareSessions: 5, Deletable: false, Reason: &reason}}
	rec := do(newEcho(svc), http.MethodGet, "/api/users/2/deletion-preview", "1")
	if rec.Code != http.StatusOK {
		t.Fatalf("status = %d (body=%s)", rec.Code, rec.Body.String())
	}
	var got map[string]any
	if err := json.Unmarshal(rec.Body.Bytes(), &got); err != nil {
		t.Fatalf("unmarshal: %v", err)
	}
	want := map[string]any{"tags": 4.0, "myCombos": 2.0, "presets": 1.0, "playerCompareSessions": 5.0, "deletable": false, "reason": "default_preset"}
	if fmt.Sprint(got) != fmt.Sprint(want) {
		t.Errorf("body = %v, want %v", got, want)
	}

	// 消せるときは reason が null(キーは在る)。
	svc.preview = &model.UserDeletionPreview{Tags: 3, Deletable: true}
	rec = do(newEcho(svc), http.MethodGet, "/api/users/2/deletion-preview", "1")
	if rec.Body.String() != `{"tags":3,"myCombos":0,"presets":0,"playerCompareSessions":0,"deletable":true,"reason":null}`+"\n" {
		t.Errorf("body = %q", rec.Body.String())
	}

	// 居ない利用者は 404 ・決まらなければ 428。
	svc.previewErr = usersvc.ErrNotFound
	if rec := do(newEcho(svc), http.MethodGet, "/api/users/2/deletion-preview", "1"); rec.Code != http.StatusNotFound {
		t.Errorf("not found status = %d", rec.Code)
	}
	if rec := do(newEcho(svc), http.MethodGet, "/api/users/2/deletion-preview", ""); rec.Code != http.StatusPreconditionRequired {
		t.Errorf("no user status = %d", rec.Code)
	}
}
