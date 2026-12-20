-- 000018_create_player_compare.up.sql
-- M67-01: 他プレイヤー比較の記録を持つ 5 表を作る(D-1424 ・D-1425 ・スキーマは開発者の承認済み＝D-1426)。
-- ★層 A(AGPL-3.0-or-later)。DDL だけであり、ゲームデータ表へ 1 行も書かないため `_data_` を持たない。
--
-- 記録は利用者ごと(タグと同じ型)。他の利用者の記録は一覧に出ず、開けない(サービスが user_id で絞る)。
--   - 版の列(version)・ゴミ箱の列(deleted_at)を持たない(後の保存が勝つ ・確認して物理削除＝D-1424)。
--   - CSV の入出力に入れない(D-1425)。バックアップは DB の丸ごとの複製なので何もせず入る。
--   - 保存は生(名前 ・ID を隠すのは書き出しの時＝M67-02)。
--   - user_id の ON DELETE CASCADE は二重の保険。利用者の削除(internal/service/user/delete.go)は
--     本表の行を明示的に消す。★マイグレは FK=OFF の接続で走るため、CASCADE はマイグレ中に発火しない。
--   - 子の表の CASCADE も同じく二重の保険。丸ごと保存(PUT)・記録の削除は子を明示的に消す
--     (internal/repository/playercompare)。
--   - 相手キャラ(opponent_character_id)・相手のカテゴリ(opponent_category)がどちらも NULL＝相手キャラ非依存。
--   - 文字数 ・件数の上限は DB の CHECK に置かない(サービス層の VAL-PC02 ・VAL-PC05＝DES-006 §1 の型)。
--     tier ・group_kind の値域だけ CHECK で固める(値の正本は internal/model/player_compare.go)。

-- 記録(主題部)。
CREATE TABLE player_compare_sessions (
    id                    INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id               INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title                 TEXT,
    self_character_id     INTEGER REFERENCES characters(id),
    opponent_character_id INTEGER REFERENCES characters(id),
    opponent_category     TEXT,
    self_state            TEXT,
    created_at            DATETIME NOT NULL DEFAULT (datetime('now')),
    updated_at            DATETIME NOT NULL DEFAULT (datetime('now'))
);

-- 一覧(今の利用者の記録を新しい順。datetime('now') は秒の精度なので id を第 2 キーにする)。
CREATE INDEX idx_player_compare_sessions_user_created
    ON player_compare_sessions (user_id, created_at DESC, id DESC);

-- 比較する相手(列)。position は同じ Tier の中の並び(0 始まり)。
CREATE TABLE player_compare_targets (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    session_id  INTEGER NOT NULL REFERENCES player_compare_sessions(id) ON DELETE CASCADE,
    tier        TEXT    NOT NULL CHECK (tier IN ('pro', 'above', 'equal', 'below')),
    name        TEXT,
    external_id TEXT,
    state       TEXT,
    position    INTEGER NOT NULL
);

CREATE INDEX idx_player_compare_targets_session
    ON player_compare_targets (session_id, tier, position);

-- 既定 2 グループの項目(相手ごとの可変長リスト)。can＝この相手が自分よりできていること ／
-- cannot＝できていないこと。position は同じ相手 ・同じグループの中の並び(0 始まり)。
CREATE TABLE player_compare_items (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    target_id  INTEGER NOT NULL REFERENCES player_compare_targets(id) ON DELETE CASCADE,
    group_kind TEXT    NOT NULL CHECK (group_kind IN ('can', 'cannot')),
    text       TEXT    NOT NULL,
    position   INTEGER NOT NULL
);

CREATE INDEX idx_player_compare_items_target
    ON player_compare_items (target_id, group_kind, position);

-- カスタム軸(全列共有の名前付き行。記録につき 1 グループ)。position は軸の並び(0 始まり)。
CREATE TABLE player_compare_axes (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    session_id INTEGER NOT NULL REFERENCES player_compare_sessions(id) ON DELETE CASCADE,
    axis_name  TEXT    NOT NULL,
    position   INTEGER NOT NULL
);

CREATE INDEX idx_player_compare_axes_session
    ON player_compare_axes (session_id, position);

-- 軸 × 相手の評価。空のセル＝行が無い(疎でよい)。
CREATE TABLE player_compare_axis_values (
    axis_id   INTEGER NOT NULL REFERENCES player_compare_axes(id) ON DELETE CASCADE,
    target_id INTEGER NOT NULL REFERENCES player_compare_targets(id) ON DELETE CASCADE,
    text      TEXT,
    PRIMARY KEY (axis_id, target_id)
);

CREATE INDEX idx_player_compare_axis_values_target
    ON player_compare_axis_values (target_id);
