package config

import (
	"bytes"
	"log/slog"
	"path/filepath"
	"strings"
	"sync"
	"testing"

	"github.com/plexiblinp/tacpendium/internal/service/depcheck"
)

// M45-01 §1.2-1 / §5「設定の読み」: 既定プリセット ID の読みを、書き込み(Update)と
// 同じ mutex の下で行う。読み書きを並行で回し、`go test -race` で競合が出ないことを示す。
//
// ★着手前の main.go は `func() int64 { return cfg.Defaults.PresetID }` で同じ構造体を
// mutex の外から読んでいた。その形に戻すと、本テストは -race で DATA RACE を報告する
// (破壊確認は完了報告)。
func TestService_DefaultPresetID_ConcurrentWithUpdate(t *testing.T) {
	const (
		presetA int64 = 1
		presetB int64 = 3
		rounds        = 200
	)
	cfg := defaultCfg()
	cfg.Defaults.PresetID = presetA
	svc := NewService(cfg, filepath.Join(t.TempDir(), "config.toml"), noopResolver,
		func(int64) (bool, error) { return true, nil },
		func(int64) error { return nil },
	)

	var wg sync.WaitGroup
	wg.Add(2)
	go func() {
		defer wg.Done()
		for i := 0; i < rounds; i++ {
			id := presetA
			if i%2 == 0 {
				id = presetB
			}
			if _, _, issues, _, err := svc.Update(UpdateRequest{Defaults: &DefaultsUpdate{PresetID: &id}}); err != nil || len(issues) > 0 {
				t.Errorf("Update(%d): err=%v issues=%v", id, err, issues)
				return
			}
		}
	}()
	go func() {
		defer wg.Done()
		for i := 0; i < rounds; i++ {
			if got := svc.DefaultPresetID(); got != presetA && got != presetB {
				t.Errorf("DefaultPresetID() = %d, want %d or %d", got, presetA, presetB)
				return
			}
		}
	}()
	wg.Wait()

	// 最後の書き込み(i = rounds-1 は奇数 → presetA)が読める。
	if got := svc.DefaultPresetID(); got != presetA {
		t.Errorf("DefaultPresetID() after updates = %d, want %d", got, presetA)
	}
}

// M45-01 §5「nil の依存」(§9.4-1 = 警告して続行): 本番配線で必ず渡す 2 つの関数が
// nil なら生成時に警告が出る ／ 揃っていれば出ない。
func TestNewService_WarnsOnNilDependencies(t *testing.T) {
	capture := func(fn func()) string {
		var buf bytes.Buffer
		prev := slog.Default()
		slog.SetDefault(slog.New(slog.NewTextHandler(&buf, &slog.HandlerOptions{Level: slog.LevelWarn})))
		defer slog.SetDefault(prev)
		fn()
		return buf.String()
	}
	path := filepath.Join(t.TempDir(), "config.toml")

	logged := capture(func() { NewService(defaultCfg(), path, noopResolver, nil, nil) })
	if n := strings.Count(logged, depcheck.NilDependencyMessage); n != 2 {
		t.Errorf("nil 2 本で警告 %d 件, want 2: %q", n, logged)
	}

	logged = capture(func() {
		NewService(defaultCfg(), path, noopResolver,
			func(int64) (bool, error) { return true, nil },
			func(int64) error { return nil },
		)
	})
	if strings.Contains(logged, depcheck.NilDependencyMessage) {
		t.Errorf("揃っているのに警告が出た: %q", logged)
	}
}
