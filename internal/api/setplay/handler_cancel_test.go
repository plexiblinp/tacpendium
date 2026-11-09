package setplay

import (
	"bytes"
	"context"
	"errors"
	"fmt"
	"log/slog"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"github.com/labstack/echo/v5"

	"github.com/plexiblinp/tacpendium/internal/model"
)

// M47-03(CHANGE-253 d): 利用者が取り消した要求は 500 として記録しない。本当の誤りは 500 のまま。

// captureSlog は slog の既定の出力先をバッファへ差し替え、テストの終わりに戻す。
func captureSlog(t *testing.T) *bytes.Buffer {
	t.Helper()
	var buf bytes.Buffer
	prev := slog.Default()
	slog.SetDefault(slog.New(slog.NewTextHandler(&buf, &slog.HandlerOptions{Level: slog.LevelDebug})))
	t.Cleanup(func() { slog.SetDefault(prev) })
	return &buf
}

// doReqWithCtx は要求の ctx を差し替えて GetSuggestions を呼ぶ(doReq の ctx 版)。
func doReqWithCtx(t *testing.T, h *Handler, ctx context.Context) *httptest.ResponseRecorder {
	t.Helper()
	e := echo.New()
	req := httptest.NewRequest(http.MethodGet, "/api/combos/5/setplay-suggestions", nil).WithContext(ctx)
	rec := httptest.NewRecorder()
	c := e.NewContext(req, rec)
	c.SetPathValues(echo.PathValues{{Name: "comboId", Value: "5"}})
	if err := h.GetSuggestions(c); err != nil {
		t.Fatalf("handler error: %v", err)
	}
	return rec
}

func canceledCtx() context.Context {
	ctx, cancel := context.WithCancel(context.Background())
	cancel()
	return ctx
}

func TestHandler_ClientCanceled_Returns499WithoutErrorLog(t *testing.T) {
	logs := captureSlog(t)
	// サービスは計算の途中で止まり、包んだ context.Canceled を返す(suggest_for_combo.go の形)。
	h := NewHandler(&fakeService{err: fmt.Errorf("suggest: %w", context.Canceled)})
	rec := doReqWithCtx(t, h, canceledCtx())
	if rec.Code != model.StatusClientClosedRequest {
		t.Fatalf("want %d, got %d", model.StatusClientClosedRequest, rec.Code)
	}
	if strings.Contains(logs.String(), "level=ERROR") {
		t.Errorf("取り消しが ERROR で記録された: %s", logs.String())
	}
}

func TestHandler_RealError_Stays500WithErrorLog(t *testing.T) {
	logs := captureSlog(t)
	h := NewHandler(&fakeService{err: errors.New("list move candidates: disk I/O error")})
	rec := doReqWithCtx(t, h, context.Background())
	if rec.Code != http.StatusInternalServerError {
		t.Fatalf("want 500, got %d", rec.Code)
	}
	if !strings.Contains(logs.String(), "level=ERROR") || !strings.Contains(logs.String(), "get setplay suggestions") {
		t.Errorf("本当の誤りが ERROR で記録されていない: %s", logs.String())
	}
}

// 要求自身の ctx が生きているのに context.Canceled が来た(内部の取り消し)は、利用者の取り消しと
// 取り違えない＝今のまま 500 ＋ ERROR。
func TestHandler_CanceledErrorButRequestAlive_Stays500(t *testing.T) {
	logs := captureSlog(t)
	h := NewHandler(&fakeService{err: fmt.Errorf("suggest: %w", context.Canceled)})
	rec := doReqWithCtx(t, h, context.Background())
	if rec.Code != http.StatusInternalServerError {
		t.Fatalf("want 500, got %d", rec.Code)
	}
	if !strings.Contains(logs.String(), "level=ERROR") {
		t.Errorf("ERROR で記録されていない: %s", logs.String())
	}
}
