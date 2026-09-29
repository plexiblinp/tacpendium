-- 000010_data_seed_safe_jump.up.sql
-- M47-04(CHANGE-245 c): 安全飛びの値を characters.custom_states の `safe_jump` キーへ入れる。
-- ★層 B(CC-BY-SA-4.0)。SF6 の事実であり GAME_TABLES へ書くため `_data_` を持つ。
--
-- 形: {"true": 真安全飛び, "f5": 5F 安全飛び, "f6": 6F 安全飛び}(値は「繋ぎの後に残すフレーム」)。
-- ★`states` の外のキーである。⇒ 既存の `states` は 1 文字も変えない(json_set は他のキーを保つ)。
-- ★NULL だったキャラ(14 人)は {"safe_jump": {...}} だけになる(`states` を持たない)。
--
-- ★値の出所(開発者の決定・2026-09-27＝M47-04 指示書 §9.4-2):
--   真 = 前ジャンプの全体F(moves.jump_forward.total)／ 5F = 真 − 1 ／ 6F = 真 − 2。
--   標準キャラは 43 / 42 / 41。開発者が 31 キャラ分を確認した。
--   ★豪鬼は 43F のキャラである。moves の jump_forward.total = 45 は設定ミスであり、
--     本マイグレは 43 / 42 / 41 を入れる(moves の修正は別のサブ。設計伝達レポートで申し送る)。
--   ★キャラ固有の特殊技等による安全飛び(強化ジャンプ・ハイジャンプ等)は扱わない(同 §9.4-3)。
--
-- ★既存のマイグレ(000003)は書き換えない(SUPP-001 §5.5.4)。⇒ UPDATE で足す。

UPDATE characters SET custom_states = json_set(COALESCE(custom_states, '{}'), '$.safe_jump', json('{"true":43,"f5":42,"f6":41}')) WHERE code = 'ryu';
UPDATE characters SET custom_states = json_set(COALESCE(custom_states, '{}'), '$.safe_jump', json('{"true":43,"f5":42,"f6":41}')) WHERE code = 'ken';
UPDATE characters SET custom_states = json_set(COALESCE(custom_states, '{}'), '$.safe_jump', json('{"true":43,"f5":42,"f6":41}')) WHERE code = 'ingrid';
UPDATE characters SET custom_states = json_set(COALESCE(custom_states, '{}'), '$.safe_jump', json('{"true":43,"f5":42,"f6":41}')) WHERE code = 'c_viper';
UPDATE characters SET custom_states = json_set(COALESCE(custom_states, '{}'), '$.safe_jump', json('{"true":73,"f5":72,"f6":71}')) WHERE code = 'dhalsim';
UPDATE characters SET custom_states = json_set(COALESCE(custom_states, '{}'), '$.safe_jump', json('{"true":43,"f5":42,"f6":41}')) WHERE code = 'terry';
UPDATE characters SET custom_states = json_set(COALESCE(custom_states, '{}'), '$.safe_jump', json('{"true":43,"f5":42,"f6":41}')) WHERE code = 'guile';
UPDATE characters SET custom_states = json_set(COALESCE(custom_states, '{}'), '$.safe_jump', json('{"true":45,"f5":44,"f6":43}')) WHERE code = 'lily';
UPDATE characters SET custom_states = json_set(COALESCE(custom_states, '{}'), '$.safe_jump', json('{"true":43,"f5":42,"f6":41}')) WHERE code = 'kimberly';
UPDATE characters SET custom_states = json_set(COALESCE(custom_states, '{}'), '$.safe_jump', json('{"true":43,"f5":42,"f6":41}')) WHERE code = 'juri';
UPDATE characters SET custom_states = json_set(COALESCE(custom_states, '{}'), '$.safe_jump', json('{"true":43,"f5":42,"f6":41}')) WHERE code = 'mai';
UPDATE characters SET custom_states = json_set(COALESCE(custom_states, '{}'), '$.safe_jump', json('{"true":44,"f5":43,"f6":42}')) WHERE code = 'zangief';
UPDATE characters SET custom_states = json_set(COALESCE(custom_states, '{}'), '$.safe_jump', json('{"true":43,"f5":42,"f6":41}')) WHERE code = 'manon';
UPDATE characters SET custom_states = json_set(COALESCE(custom_states, '{}'), '$.safe_jump', json('{"true":43,"f5":42,"f6":41}')) WHERE code = 'm_bison';
UPDATE characters SET custom_states = json_set(COALESCE(custom_states, '{}'), '$.safe_jump', json('{"true":43,"f5":42,"f6":41}')) WHERE code = 'rashid';
UPDATE characters SET custom_states = json_set(COALESCE(custom_states, '{}'), '$.safe_jump', json('{"true":43,"f5":42,"f6":41}')) WHERE code = 'jamie';
UPDATE characters SET custom_states = json_set(COALESCE(custom_states, '{}'), '$.safe_jump', json('{"true":43,"f5":42,"f6":41}')) WHERE code = 'luke';
UPDATE characters SET custom_states = json_set(COALESCE(custom_states, '{}'), '$.safe_jump', json('{"true":43,"f5":42,"f6":41}')) WHERE code = 'marisa';
UPDATE characters SET custom_states = json_set(COALESCE(custom_states, '{}'), '$.safe_jump', json('{"true":43,"f5":42,"f6":41}')) WHERE code = 'jp';
UPDATE characters SET custom_states = json_set(COALESCE(custom_states, '{}'), '$.safe_jump', json('{"true":45,"f5":44,"f6":43}')) WHERE code = 'aki';
UPDATE characters SET custom_states = json_set(COALESCE(custom_states, '{}'), '$.safe_jump', json('{"true":43,"f5":42,"f6":41}')) WHERE code = 'akuma';
UPDATE characters SET custom_states = json_set(COALESCE(custom_states, '{}'), '$.safe_jump', json('{"true":43,"f5":42,"f6":41}')) WHERE code = 'alex';
UPDATE characters SET custom_states = json_set(COALESCE(custom_states, '{}'), '$.safe_jump', json('{"true":43,"f5":42,"f6":41}')) WHERE code = 'blanka';
UPDATE characters SET custom_states = json_set(COALESCE(custom_states, '{}'), '$.safe_jump', json('{"true":43,"f5":42,"f6":41}')) WHERE code = 'cammy';
UPDATE characters SET custom_states = json_set(COALESCE(custom_states, '{}'), '$.safe_jump', json('{"true":47,"f5":46,"f6":45}')) WHERE code = 'chun_li';
UPDATE characters SET custom_states = json_set(COALESCE(custom_states, '{}'), '$.safe_jump', json('{"true":43,"f5":42,"f6":41}')) WHERE code = 'dee_jay';
UPDATE characters SET custom_states = json_set(COALESCE(custom_states, '{}'), '$.safe_jump', json('{"true":43,"f5":42,"f6":41}')) WHERE code = 'e_honda';
UPDATE characters SET custom_states = json_set(COALESCE(custom_states, '{}'), '$.safe_jump', json('{"true":43,"f5":42,"f6":41}')) WHERE code = 'ed';
UPDATE characters SET custom_states = json_set(COALESCE(custom_states, '{}'), '$.safe_jump', json('{"true":43,"f5":42,"f6":41}')) WHERE code = 'elena';
UPDATE characters SET custom_states = json_set(COALESCE(custom_states, '{}'), '$.safe_jump', json('{"true":43,"f5":42,"f6":41}')) WHERE code = 'sagat';
UPDATE characters SET custom_states = json_set(COALESCE(custom_states, '{}'), '$.safe_jump', json('{"true":43,"f5":42,"f6":41}')) WHERE code = 'yasmine';
