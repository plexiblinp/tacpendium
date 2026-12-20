package main

import (
	"bytes"
	"context"
	"database/sql"
	"log/slog"
	"path/filepath"
	"strings"
	"testing"

	appconfig "github.com/plexiblinp/tacpendium/internal/config"
	backupsvc "github.com/plexiblinp/tacpendium/internal/service/backup"
	combosvc "github.com/plexiblinp/tacpendium/internal/service/combo"
	configsvc "github.com/plexiblinp/tacpendium/internal/service/config"
	"github.com/plexiblinp/tacpendium/internal/service/depcheck"
	setupsvc "github.com/plexiblinp/tacpendium/internal/service/setup"
	"github.com/plexiblinp/tacpendium/internal/testutil/dbtest"
)

// M45-01 §1.2-3〜5 / §4.3: 起動のスモークテスト。
//
// ★★本番の配線(wireServices = runOnce が DB を開いた後に組み立てる依存)を、使い捨ての
// DB ・設定でそのまま通す。⇒ 配線の 1 行が抜けても・型が変わっても、どのテストも赤に
// ならなかった状態(指示書 §1.1 の共通の根)を塞ぐ。
// ★破壊確認(配線の 1 行を消すと赤)は完了報告に貼る。

// stubBackupService は wireServices へ渡す手動バックアップのサービスの代わり(M61-01)。
// ★本番は runOnce が newBackupService で作る。ここでは nil でないこと(利用者の削除の
// スナップショットの依存が配線されること)だけを見るため、何もしない。
type stubBackupService struct{ backupsvc.Service }

// wireForTest は使い捨ての DB と設定で wireServices を通し、その間の警告ログを返す。
// ★推測で付けた名前(指示書 §9.2)。
func wireForTest(t *testing.T) (*appServices, *sql.DB, *appconfig.Config, string) {
	t.Helper()
	db := dbtest.Setup(t)
	cfg := appconfig.Default()
	configPath := filepath.Join(t.TempDir(), "config.toml")

	var buf bytes.Buffer
	prev := slog.Default()
	slog.SetDefault(slog.New(slog.NewTextHandler(&buf, &slog.HandlerOptions{Level: slog.LevelWarn})))
	svcs, err := wireServices(context.Background(), db, cfg, configPath, stubBackupService{})
	slog.SetDefault(prev)
	if err != nil {
		t.Fatalf("wireServices: %v", err)
	}
	return svcs, db, cfg, buf.String()
}

// (§1.2-2 / §9.4-1) 本番の配線では、nil 可の依存に nil が 1 本も渡っていない。
// ★各サービス ・ハンドラは nil を渡されると生成時に depcheck の警告を出す。⇒ 0 件であることで、
// 16 本の全数を一度に見る＝既定プリセット ID ×5 ・preset の notation ・combo の setup ・
// config の 2 関数 ・combo ハンドラの notation と setup ・preset ハンドラの recipe_cache の作り直し ・
// 検証の依存(combo の Character / Move / Combo ・setup の Move)。
func TestWireServices_NoNilDependencyWarnings(t *testing.T) {
	_, _, _, logged := wireForTest(t)
	if n := strings.Count(logged, depcheck.NilDependencyMessage); n != 0 {
		t.Fatalf("本番の配線で nil の依存が %d 本ある(各行の dependency= を見よ):\n%s", n, logged)
	}
}

// (§1.2-3) 重複検査のアダプタが本番の型で渡っている。
// ★型が違うとサービスは警告して *sql.DB 直読みへ落ちるが、重複判定の正しさは
// BEGIN IMMEDIATE が保つためテストは緑のままになる(combo.txScopedDeps の注記)。
func TestWireServices_DuplicateAdaptersAreProductionTypes(t *testing.T) {
	svcs, _, _, _ := wireForTest(t)

	if _, ok := svcs.validDeps.ComboRepo.(*combosvc.ComboDuplicateAdapter); !ok {
		t.Errorf("validDeps.ComboRepo = %T, want *combosvc.ComboDuplicateAdapter", svcs.validDeps.ComboRepo)
	}
	if svcs.validDeps.CharacterRepo == nil || svcs.validDeps.MoveRepo == nil {
		t.Errorf("validDeps のリポジトリが欠けている: %+v", svcs.validDeps)
	}
	if _, ok := svcs.setupValidDeps.SetupRepo.(*setupsvc.SetupDuplicateAdapter); !ok {
		t.Errorf("setupValidDeps.SetupRepo = %T, want *setupsvc.SetupDuplicateAdapter", svcs.setupValidDeps.SetupRepo)
	}
	if svcs.setupValidDeps.CharacterRepo == nil || svcs.setupValidDeps.MoveRepo == nil {
		t.Errorf("setupValidDeps のリポジトリが欠けている: %+v", svcs.setupValidDeps)
	}
}

// (§1.2-4) 利用者のセッションの置き場が作られ、本番の DB の利用者を引ける。
// ★周回(再起動 ・アプリ内リストア)ごとに作り直す(M48-05: 選択を持ち越さない)。
func TestWireServices_UserSessionStoreIsWired(t *testing.T) {
	svcs, _, _, _ := wireForTest(t)
	if svcs.userSessionService == nil {
		t.Fatal("userSessionService が作られていない")
	}
	ctx := context.Background()
	// 使い捨ての DB には既定の利用者が 1 人居る ⇒ セッション無しでもその 1 人に決まる(FR502)。
	userID, ok, err := svcs.userSessionService.Resolve(ctx, "")
	if err != nil || !ok || userID < 1 {
		t.Fatalf("Resolve(\"\") = (%d, %v, %v), want 既定の利用者", userID, ok, err)
	}
	sid, err := svcs.userSessionService.Select(ctx, "", userID)
	if err != nil || sid == "" {
		t.Fatalf("Select: sid=%q err=%v", sid, err)
	}

	again, _, _, _ := wireForTest(t)
	if again.userSessionService == svcs.userSessionService {
		t.Error("周回をまたいで同じ置き場が使われている(再起動で選択を持ち越さないこと)")
	}
}

// (§1.2-1 / §1.2-5) 各サービスへ渡す既定プリセット ID の読み口が、設定 API の更新に
// 追随する(D-313)。★着手前は cfg を直接読むクロージャであり、追随はしたが mutex の外だった。
// ⇒ 今は configService の読み口(同じ mutex)である。
func TestWireServices_DefaultPresetIDFollowsConfigUpdate(t *testing.T) {
	svcs, db, cfg, _ := wireForTest(t)
	if svcs.defaultPresetID == nil {
		t.Fatal("defaultPresetID が nil")
	}
	if got := svcs.defaultPresetID(); got != cfg.Defaults.PresetID {
		t.Fatalf("defaultPresetID() = %d, want %d", got, cfg.Defaults.PresetID)
	}

	// 実在する別のプリセットへ切り替える(presets.id は欠番があるため DB から引く)。
	var other int64
	if err := db.QueryRow(`SELECT id FROM presets WHERE id <> ? ORDER BY id LIMIT 1`, cfg.Defaults.PresetID).Scan(&other); err != nil {
		t.Fatalf("別のプリセットを引けない: %v", err)
	}
	_, _, issues, _, err := svcs.configService.Update(configsvc.UpdateRequest{
		Defaults: &configsvc.DefaultsUpdate{PresetID: &other},
	})
	if err != nil || len(issues) > 0 {
		t.Fatalf("Update: err=%v issues=%v", err, issues)
	}
	if got := svcs.defaultPresetID(); got != other {
		t.Errorf("更新後の defaultPresetID() = %d, want %d(設定の更新に追随すること)", got, other)
	}
}

// (§1.2-1 / §5「設定の読み」) 本番の配線で注入した読み口を、設定 API の書き込みと並行に
// 回しても競合しない。★`go test -race` で見る。着手前の `func() int64 { return
// cfg.Defaults.PresetID }` へ戻すと、本テストが DATA RACE で赤になる(破壊確認は完了報告)。
func TestWireServices_DefaultPresetIDNoRaceWithConfigUpdate(t *testing.T) {
	svcs, db, cfg, _ := wireForTest(t)
	var other int64
	if err := db.QueryRow(`SELECT id FROM presets WHERE id <> ? ORDER BY id LIMIT 1`, cfg.Defaults.PresetID).Scan(&other); err != nil {
		t.Fatalf("別のプリセットを引けない: %v", err)
	}
	ids := [2]int64{cfg.Defaults.PresetID, other}

	const rounds = 20
	done := make(chan struct{})
	go func() {
		defer close(done)
		for i := 0; i < rounds; i++ {
			id := ids[i%2]
			if _, _, issues, _, err := svcs.configService.Update(configsvc.UpdateRequest{
				Defaults: &configsvc.DefaultsUpdate{PresetID: &id},
			}); err != nil || len(issues) > 0 {
				t.Errorf("Update(%d): err=%v issues=%v", id, err, issues)
				return
			}
		}
	}()
	// ★失敗しても t.Fatalf で抜けない。更新の goroutine が走ったまま抜けると、t の後始末
	// (使い捨ての DB を閉じる)と競合する。⇒ 記録して読みをやめ、更新の終わりを待つ。
	for reading := true; reading; {
		select {
		case <-done:
			return
		default:
			if got := svcs.defaultPresetID(); got != ids[0] && got != ids[1] {
				t.Errorf("defaultPresetID() = %d, want %d or %d", got, ids[0], ids[1])
				reading = false
			}
		}
	}
	<-done
}
