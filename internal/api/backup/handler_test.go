package backup_test

import (
	"context"
	"encoding/json"
	"errors"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"time"

	"github.com/labstack/echo/v4"

	backuphandler "github.com/plexiblinp/tacpendium/internal/api/backup"
	"github.com/plexiblinp/tacpendium/internal/infra/snapshot"
	"github.com/plexiblinp/tacpendium/internal/model"
	backupsvc "github.com/plexiblinp/tacpendium/internal/service/backup"
)

type mockService struct {
	list       backupsvc.ListResult
	listErr    error
	created    snapshot.Info
	unchanged  bool
	createErr  error
	restoreErr error
	restoreID  string
}

func (m *mockService) List(context.Context) (backupsvc.ListResult, error) { return m.list, m.listErr }
func (m *mockService) Create(context.Context) (backupsvc.CreateResult, error) {
	if m.createErr != nil {
		return backupsvc.CreateResult{}, m.createErr
	}
	return backupsvc.CreateResult{Info: m.created, Created: !m.unchanged}, nil
}
func (m *mockService) RequestRestore(_ context.Context, name string) (snapshot.Info, error) {
	m.restoreID = name
	if m.restoreErr != nil {
		return snapshot.Info{}, m.restoreErr
	}
	return snapshot.Info{Path: "/data/snapshots/" + name, Kind: snapshot.KindManual, SchemaVersion: 9}, nil
}

func newTestServer(svc backupsvc.Service) *echo.Echo {
	e := echo.New()
	backuphandler.RegisterRoutes(e.Group("/api"), backuphandler.NewHandler(svc))
	return e
}

func do(t *testing.T, e *echo.Echo, method, path, body string) *httptest.ResponseRecorder {
	t.Helper()
	req := httptest.NewRequest(method, path, strings.NewReader(body))
	req.Header.Set(echo.HeaderContentType, echo.MIMEApplicationJSON)
	rec := httptest.NewRecorder()
	e.ServeHTTP(rec, req)
	return rec
}

func errorCode(t *testing.T, rec *httptest.ResponseRecorder) (string, map[string]any) {
	t.Helper()
	var r model.APIErrorResponse
	if err := json.Unmarshal(rec.Body.Bytes(), &r); err != nil {
		t.Fatalf("decode %s: %v", rec.Body.String(), err)
	}
	return r.Error.Code, r.Error.Details
}

func TestHandler_List_OK(t *testing.T) {
	taken := time.Date(2026, 10, 13, 12, 0, 0, 0, time.UTC)
	svc := &mockService{list: backupsvc.ListResult{
		Entries: []backupsvc.Entry{
			{Info: snapshot.Info{Path: "/d/snapshots/manual-v9-20261013-120000.db", Kind: snapshot.KindManual, SchemaVersion: 9, TakenAt: taken, Size: 42}, Restorable: true},
			{Info: snapshot.Info{Path: "/d/snapshots/v10-20261013-110000.db", Kind: snapshot.KindAuto, SchemaVersion: 10, TakenAt: taken}, Reason: backupsvc.ReasonNewerVersion},
		},
		Folder: "/d/snapshots", BootID: "b1",
		LastRestore: &backupsvc.Outcome{Name: "x.db", Succeeded: true, PreRestoreName: "pre-restore-v9-20261013-130000.db",
			Info: snapshot.Info{Path: "/d/snapshots/manual-v9-20261013-120000.db", Kind: snapshot.KindManual, SchemaVersion: 9, TakenAt: taken}},
	}}
	rec := do(t, newTestServer(svc), http.MethodGet, "/api/backups", "")
	if rec.Code != http.StatusOK {
		t.Fatalf("status = %d", rec.Code)
	}
	var got backuphandler.ListResponse
	if err := json.Unmarshal(rec.Body.Bytes(), &got); err != nil {
		t.Fatal(err)
	}
	if len(got.Backups) != 2 || got.BootID != "b1" || got.Folder != "/d/snapshots" {
		t.Fatalf("resp = %+v", got)
	}
	b := got.Backups[0]
	if b.ID != "manual-v9-20261013-120000.db" || b.Kind != "manual" || b.TakenAt != "2026-10-13T12:00:00Z" || !b.Restorable || b.NotRestorableReason != "" || b.SizeBytes != 42 {
		t.Errorf("backups[0] = %+v", b)
	}
	if got.Backups[1].Restorable || got.Backups[1].NotRestorableReason != "newerVersion" {
		t.Errorf("backups[1] = %+v", got.Backups[1])
	}
	if got.LastRestore == nil || !got.LastRestore.Succeeded || got.LastRestore.PreRestoreID != "pre-restore-v9-20261013-130000.db" || got.LastRestore.Backup == nil {
		t.Errorf("lastRestore = %+v", got.LastRestore)
	}
	// ★JSON は camelCase(AGENTS.md §4)。
	for _, key := range []string{`"schemaVersion"`, `"takenAt"`, `"sizeBytes"`, `"bootId"`, `"lastRestore"`, `"preRestoreId"`} {
		if !strings.Contains(rec.Body.String(), key) {
			t.Errorf("missing %s in %s", key, rec.Body.String())
		}
	}
}

func TestHandler_Create(t *testing.T) {
	ok := &mockService{created: snapshot.Info{Path: "/d/snapshots/manual-v9-20261013-120000.db", Kind: snapshot.KindManual, SchemaVersion: 9}}
	rec := do(t, newTestServer(ok), http.MethodPost, "/api/backups", "")
	if rec.Code != http.StatusCreated || !strings.Contains(rec.Body.String(), `"folder":"/d/snapshots"`) {
		t.Fatalf("status = %d body = %s", rec.Code, rec.Body.String())
	}
	for cause, want := range map[snapshot.Cause]string{
		snapshot.CauseDiskFull: "disk_full", snapshot.CausePermission: "permission",
		snapshot.CauseInUse: "in_use", snapshot.CauseOther: "other",
	} {
		ng := &mockService{createErr: &snapshot.Error{Op: "x", Cause: cause, Err: errors.New("e")}}
		rec := do(t, newTestServer(ng), http.MethodPost, "/api/backups", "")
		code, details := errorCode(t, rec)
		if rec.Code != http.StatusInternalServerError || code != model.ErrorCodeBackupFailed || details["cause"] != want {
			t.Errorf("%s: status %d code %s details %v", want, rec.Code, code, details)
		}
	}
	pending := &mockService{createErr: backupsvc.ErrRestartPending}
	rec = do(t, newTestServer(pending), http.MethodPost, "/api/backups", "")
	if code, _ := errorCode(t, rec); rec.Code != http.StatusConflict || code != model.ErrorCodeRestoreInProgress {
		t.Errorf("pending: %d %s", rec.Code, code)
	}
}

// ★M42-06: 変更が無く取らなかったときは 200 で created:false と直前の手動バックアップを返す。
// 取ったときは 201 で created:true。
func TestHandler_Create_CreatedFlag(t *testing.T) {
	info := snapshot.Info{Path: "/d/snapshots/manual-v9-20261013-120000.db", Kind: snapshot.KindManual, SchemaVersion: 9}
	for _, c := range []struct {
		unchanged  bool
		wantStatus int
		wantFlag   string
	}{
		{false, http.StatusCreated, `"created":true`},
		{true, http.StatusOK, `"created":false`},
	} {
		rec := do(t, newTestServer(&mockService{created: info, unchanged: c.unchanged}), http.MethodPost, "/api/backups", "")
		body := rec.Body.String()
		if rec.Code != c.wantStatus || !strings.Contains(body, c.wantFlag) ||
			!strings.Contains(body, `"id":"manual-v9-20261013-120000.db"`) {
			t.Errorf("unchanged=%v: status %d body %s", c.unchanged, rec.Code, body)
		}
	}
}

func TestHandler_Restore(t *testing.T) {
	ok := &mockService{}
	rec := do(t, newTestServer(ok), http.MethodPost, "/api/backups/restore", `{"id":"manual-v9-20261013-120000.db"}`)
	if rec.Code != http.StatusAccepted || ok.restoreID != "manual-v9-20261013-120000.db" || !strings.Contains(rec.Body.String(), `"restarting":true`) {
		t.Fatalf("status = %d body = %s id = %s", rec.Code, rec.Body.String(), ok.restoreID)
	}
	cases := []struct {
		name       string
		err        error
		status     int
		code       string
		wantReason string
	}{
		{"not found", backupsvc.ErrNotFound, http.StatusNotFound, model.ErrorCodeBackupNotFound, ""},
		{"not restorable", &backupsvc.NotRestorableError{Reason: backupsvc.ReasonNoVersion}, http.StatusUnprocessableEntity, model.ErrorCodeBackupNotRestorable, "noVersion"},
		{"unreadable", backupsvc.ErrUnreadable, http.StatusUnprocessableEntity, model.ErrorCodeBackupUnreadable, ""},
		{"pending", backupsvc.ErrRestartPending, http.StatusConflict, model.ErrorCodeRestoreInProgress, ""},
	}
	for _, c := range cases {
		rec := do(t, newTestServer(&mockService{restoreErr: c.err}), http.MethodPost, "/api/backups/restore", `{"id":"a.db"}`)
		code, details := errorCode(t, rec)
		if rec.Code != c.status || code != c.code || (c.wantReason != "" && details["reason"] != c.wantReason) {
			t.Errorf("%s: status %d code %s details %v", c.name, rec.Code, code, details)
		}
	}
	rec = do(t, newTestServer(&mockService{}), http.MethodPost, "/api/backups/restore", `{}`)
	if rec.Code != http.StatusBadRequest {
		t.Errorf("empty id: %d", rec.Code)
	}
}
