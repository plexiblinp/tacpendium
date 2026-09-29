package migration_test

import (
	"strings"
	"testing"
)

// M47-05(マイグレ 000013・CHANGE-254 g)のデータの訂正を固定する。
//
//	(1) 直したのが開発者の確かめた 2 行 × 1 列だけであること —— moves の全行・全列を v12 と v13 で
//	    突き合わせ、差分が期待表と完全に一致することを見る(直した行と、直さない行の両方＝playbook §4.75)。
//	(2) down が忠実であること —— v13 → v12 の結果を、fresh DB を v12 まで当てた実状態と全行で突き合わせる。
//
// ★スナップショットと差分の関数は M43-03 のもの(migrate_m4303_test.go)を使う(SELECT * で列を名指ししない)。
// ★本ファイルの終点は v13(000013)である。HEAD の件数は migrate_test.go が持つ(SUPP-001 §5.5.2 (2))。

const m4705Version = 13

func TestRun_M4705_AirThrowFastestUnreachable(t *testing.T) {
	m, db := newMigrator(t)
	defer db.Close()

	if err := m.Migrate(m4705Version - 1); err != nil {
		t.Fatalf("migrate to %d: %v", m4705Version-1, err)
	}
	truth := m4303MovesSnapshot(t, db)

	// 期待する差分を独立に組み立てる(マイグレの SQL を写さない)。
	want := strings.Join([]string{
		"juri/air_throw fastest_unreachable: 0 → 1",
		"mai/air_throw fastest_unreachable: 0 → 1",
	}, "\n")

	// (1) up。
	if err := m.Migrate(m4705Version); err != nil {
		t.Fatalf("migrate to %d: %v", m4705Version, err)
	}
	if got := strings.Join(m4303MovesDiff(truth, m4303MovesSnapshot(t, db)), "\n"); got != want {
		t.Errorf("up: moves の差分が期待と違う\n got:\n  %s\n want:\n  %s", strings.ReplaceAll(got, "\n", "\n  "), strings.ReplaceAll(want, "\n", "\n  "))
	}

	// (2) down。
	if err := m.Migrate(m4705Version - 1); err != nil {
		t.Fatalf("migrate down to %d: %v", m4705Version-1, err)
	}
	if diffs := m4303MovesDiff(truth, m4303MovesSnapshot(t, db)); len(diffs) != 0 {
		t.Errorf("down 後の moves が v%d と一致しない(%d 件):\n  %s", m4705Version-1, len(diffs), strings.Join(diffs, "\n  "))
	}

	// (3) 当て直しても同じ結果になる。
	if err := m.Migrate(m4705Version); err != nil {
		t.Fatalf("migrate re-up to %d: %v", m4705Version, err)
	}
	if got := strings.Join(m4303MovesDiff(truth, m4303MovesSnapshot(t, db)), "\n"); got != want {
		t.Errorf("re-up: moves の差分が期待と違う: %s", got)
	}
}
