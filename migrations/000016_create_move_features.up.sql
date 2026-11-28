-- 000016_create_move_features.up.sql
-- M55-02: 技の特徴(特徴検索の文)を持つ別の表を作る(D-1322 ・開発者の決定 2026-11-12)。
-- ★層 A(AGPL-3.0-or-later)。DDL だけであり、ゲームデータ表へ 1 行も書かないため `_data_` を持たない。
--   特徴の文の投入は、cmd/seedgen -mode features が生成する層 B のマイグレ
--   (NNNNNN_data_seed_move_features_*)が行う。★本サブでは投入マイグレを作らない。
--
-- 1 行 = 技 1 つ ・言語 1 つ ・文 1 つ。
--   - feature は強度の継承(internal/seedgen/feature.go)を当てた後の値である。
--     特徴の無い技(空 ・'-')は行を持たない。訳の無い言語も行を持たない。
--   - language はアプリの言語コード(ja / en / zh-Hans / zh-Hant / ko＝web/src/lib/language.ts)。
--     ★CHECK を付けない(言語は増える＝値域が固定でない。DES-003 §3.4 の例外の条件に当たらない)。
--   - move_commands と同じ形(複合 PK ・ON DELETE CASCADE ・timestamps なし)。
--     ★マイグレの接続は FK=OFF であり、マイグレの中では CASCADE は発火しない。
--       ⇒ moves の行を消す ・id を振り直すマイグレは、本表の行も明示して消すこと
--         (move_derivations と同じ「明示削除の責務」)。
CREATE TABLE move_features (
    move_id  INTEGER NOT NULL REFERENCES moves(id) ON DELETE CASCADE,
    language TEXT    NOT NULL,
    feature  TEXT    NOT NULL,
    PRIMARY KEY (move_id, language)
);
