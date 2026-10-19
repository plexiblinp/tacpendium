# M48-08 被りの組と残る側の全一覧

| 項目 | 内容 |
|---|---|
| 作業 ID | M48-08(CHANGE-256) |
| 作成日 | 2026-09-27（**2026-10-16 に `M48-08-alias-collisions-report.md` から改名**＝`check-doc-inventory.sh` の型〔日付つきの単発 報告〕に合わせた。本文は書き換えていない） |
| 源泉 | 生成器 `internal/seedgen`(FormatCurrent)を全 31 キャラの CSV で回した `AliasResult.Collisions`(numeric ・srk)。`moves.id` は `000004` の値(キャラ内では CSV の行順と同じ) |
| 規則 | 被ったら「派生でない技 → 派生技 → `moves.id` の小さい順」の 1 つだけ残す(開発者決定 §9.4-1)。移動系の表記と被った行は移動系が残る(§3。被りの組には入れない) |
| 使い道 | 開発者が見直し、変えたい組は `M43`(データの訂正の束)で直す(指示書 §7.4 ・§10) |

## 0. 件数

| プリセット | 被りの組(技が残った組) | 落ちた技 |
|---|---|---|
| numeric | 243 | 335 |
| srk | 229 | 321 |

## 1. `moves.id` の小さい順では不自然に見える組(別表)

機械的に次の印を付けた: 派生が元技より先 ／ 空中版が地上版より先(`move_code` の語 `aerial` ・`air` ・`soaring` ・`zanku` ・`flying` ・`jumping` か `is_aerial`)／ OD が先 ／ 最大ホールドが先 ／ カテゴリ違い。「派生が元技より先」は優先の規則により 0 件である。

### 1-1 numeric(57 組)

| # | キャラ | 表記 | 残る技 | 落ちる技 | 印 |
|---|---|---|---|---|---|
| 1 | aki | `2HP` | しゃがみ強P(`crouching_heavy_punch` id1951 通常技) | 蚣蝮(`gong_fu` id1966 特殊技) | カテゴリ違い(通常技 が先) |
| 2 | aki | `6P` | OD紫煙追(`nightshade_chaser_od` id1969 必殺技・派生) | 紫煙追(`nightshade_chaser` id1970 必殺技・派生) | OD が先 |
| 3 | akuma | `214K` | 空中竜巻斬空脚(`aerial_tatsumaki_zanku_kyaku` id2068 必殺技・派生) | 百鬼豪螺旋(`demon_gou_rasen` id2094 必殺技・派生) | 空中版が地上版より先 |
| 4 | akuma | `2MK` | しゃがみ中K(`crouching_medium_kick` id2022 通常技) | 天魔空刃脚(`tenmaku_blade_kick` id2043 特殊技・派生) | カテゴリ違い(通常技 が先) |
| 5 | akuma | `K` | OD百鬼豪刃(`demon_blade_kick_od` id2086 必殺技・派生) | 百鬼豪刃(`demon_blade_kick` id2087 必殺技・派生) ／ 百鬼豪刃(強百鬼襲・裏回り)(`demon_blade_kick_side_switch` id2088 必殺技・派生) | OD が先 |
| 6 | akuma | `P` | OD百鬼豪衝(`demon_guillotine_od` id2083 必殺技・派生) | 百鬼豪衝(`demon_guillotine` id2084 必殺技・派生) ／ 百鬼豪衝(強百鬼襲・裏回り)(`demon_guillotine_side_switch` id2085 必殺技・派生) | OD が先 |
| 7 | akuma | `[2]` | OD百鬼潜影(`demon_swoop_od` id2089 必殺技・派生) | 百鬼潜影(`demon_swoop` id2091 必殺技・派生) ／ 百鬼潜影(中強百鬼襲・裏回り)(`demon_swoop_side_switch` id2092 必殺技・派生) ／ OD百鬼潜影(裏回り)(`demon_swoop_side_switch_od` id2090 必殺技・派生) | OD が先 |
| 8 | alex | `2HP` | しゃがみ強P(`crouching_heavy_punch` id2132 通常技) | フライングクロスチョップ(`flying_cross_chop` id2164 特殊技) | カテゴリ違い(通常技 が先) |
| 9 | alex | `2LP+LK` | イリーガルキック(`illegal_knees` id2143 投げ) | デンジャラスアプローチ(`dangerous_armbar` id2161 特殊技・派生) | カテゴリ違い(投げ が先) |
| 10 | alex | `HP(hold)` | 立ち強P(ホールド)(`standing_heavy_punch_holding` id2125 通常技) | 【ホールド】ヘビーラリアット(`heavy_lariat_holding` id2155 特殊技・派生) | カテゴリ違い(通常技 が先) |
| 11 | c_viper | `HK` | 垂直ジャンプ強K(`neutral_jumping_heavy_kick` id3037 通常技) | ハイジャンプ強K(`high_jumping_heavy_kick` id3043 特殊技・派生) ／ ハイジャンプ垂直ジャンプ強K(`high_jumping_neutral_heavy_kick` id3044 特殊技・派生) | カテゴリ違い(通常技 が先) |
| 12 | cammy | `LP+LK` | レッグシザースチョーク(`leg_scissors_choke` id2357 投げ) | フェイタルレッグツイスター(強フーリガンコンビネーション派生)(`fatal_leg_twister_heavy` id2402 必殺技・派生) ／ フェイタルレッグツイスター(【ホールド】強フーリガンコンビネーション派生)(`fatal_leg_twister_heavy_hooligan_combination_holding` id2403 必殺技・派生) ／ フェイタルレッグツイスター(強ODフーリガンコンビネーション派生)(`fatal_leg_twister_heavy_od_hooligan_combination` id2406 必殺技・派生) ／ フェイタルレッグツイスター(弱フーリガンコンビネーション派生)(`fatal_leg_twister_light` id2400 必殺技・派生) ／ フェイタルレッグツイスター(弱ODフーリガンコンビネーション派生)(`fatal_leg_twister_light_od_hooligan_combination` id2404 必殺技・派生) ／ フェイタルレッグツイスター(中フーリガンコンビネーション派生)(`fatal_leg_twister_medium` id2401 必殺技・派生) ／ フェイタルレッグツイスター(中ODフーリガンコンビネーション派生)(`fatal_leg_twister_medium_od_hooligan_combination` id2405 必殺技・派生) | カテゴリ違い(投げ が先) |
| 13 | chun_li | `HK` | 垂直ジャンプ強K(`neutral_jumping_heavy_kick` id2453 通常技) | 天空脚(`tenku_kick` id2474 特殊技・派生) | カテゴリ違い(通常技 が先) ・空中版が地上版より先 |
| 14 | dee_jay | `2LK` | しゃがみ弱K(`crouching_light_kick` id2529 通常技) | ニーショット(`knee_shot` id2544 特殊技) | カテゴリ違い(通常技 が先) |
| 15 | dee_jay | `4P` | ODジャグリングスウェイ(`juggling_sway_od` id2582 必殺技・派生) | ジャグリングスウェイ(`juggling_sway` id2583 必殺技・派生) | OD が先 |
| 16 | dee_jay | `6P` | ODジャグリングステップ(`juggling_dash_od` id2580 必殺技・派生) | ジャグリングステップ(`juggling_dash` id2581 必殺技・派生) | OD が先 |
| 17 | dee_jay | `HK` | ODマキシマムストライク(`maximum_strike_od` id2578 必殺技・派生) | マキシマムストライク(`maximum_strike` id2579 必殺技・派生) | OD が先 |
| 18 | dee_jay | `LK` | ODファンキースライサー(`funky_slicer_od` id2574 必殺技・派生) | ファンキースライサー(`funky_slicer` id2575 必殺技・派生) | OD が先 |
| 19 | dee_jay | `MK` | ODワニングムーン(`waning_moon_od` id2576 必殺技・派生) | ワニングムーン(`waning_moon` id2577 必殺技・派生) | OD が先 |
| 20 | dhalsim | `2HK` | しゃがみ強K(`crouching_heavy_kick` id3119 通常技) | 強ドリルキック(`heavy_drill_kick` id3142 特殊技・派生) | カテゴリ違い(通常技 が先) |
| 21 | dhalsim | `2LK` | しゃがみ弱K(`crouching_light_kick` id3115 通常技) | 弱ドリルキック(`drill_kick` id3140 特殊技・派生) | カテゴリ違い(通常技 が先) |
| 22 | dhalsim | `2LP` | しゃがみ弱P(`crouching_light_punch` id3114 通常技) | ドリル頭突き(`yoga_mummy` id3139 特殊技・派生) | カテゴリ違い(通常技 が先) |
| 23 | dhalsim | `2MK` | しゃがみ中K(`crouching_medium_kick` id3117 通常技) | 中ドリルキック(`medium_drill_kick` id3141 特殊技・派生) | カテゴリ違い(通常技 が先) |
| 24 | e_honda | `2MK` | しゃがみ中K(`crouching_medium_kick` id2615 通常技) | フライングスモウプレス(`flying_sumo_press` id2631 特殊技) | カテゴリ違い(通常技 が先) |
| 25 | e_honda | `2P` | OD大砲(`taiho_cannon_lift_od` id2658 必殺技・派生) | 大砲(`taiho_cannon_lift` id2659 必殺技・派生) | OD が先 |
| 26 | e_honda | `P` | OD鉄砲(単発)(`teppo_triple_slap_1hit_od` id2654 必殺技・派生) | 鉄砲(単発)(`teppo_triple_slap_1hit` id2655 必殺技・派生) | OD が先 |
| 27 | e_honda | `P>P` | OD鉄砲(`teppo_triple_slap_od` id2656 必殺技・派生) | 鉄砲(`teppo_triple_slap` id2657 必殺技・派生) | OD が先 |
| 28 | ed | `6HP` | コブラパンチ(`cobra_punch` id2708 特殊技) | 強サイコシュート(`psycho_shoot_heavy` id2719 必殺技) | カテゴリ違い(特殊技 が先) |
| 29 | elena | `6HK` | ODマレットスマッシュ(`mallet_smash_od` id2812 必殺技・派生) | 【強化】マレットスマッシュ(`buffed_mallet_smash` id2814 必殺技・派生) ／ マレットスマッシュ(`mallet_smash` id2813 必殺技・派生) | OD が先 |
| 30 | elena | `6HP` | トランクスラップ(単発)(`trunk_slap_1hit` id2789 特殊技) | 強リンクスワール(`lynx_whirl_heavy` id2818 必殺技・派生) ／ 強リンクスワール(ODスピンサイズ派生)(`lynx_whirl_od_spinning_scythe_heavy` id2836 必殺技・派生) ／ 強リンクスワール(スピンサイズ派生)(`lynx_whirl_spinning_scythe_heavy` id2833 必殺技・派生) | カテゴリ違い(特殊技 が先) |
| 31 | elena | `6LK` | ODレオパードスナップ(`leopard_snap_od` id2806 必殺技・派生) | 【強化】レオパードスナップ(`buffed_leopard_snap` id2808 必殺技・派生) ／ レオパードスナップ(`leopard_snap` id2807 必殺技・派生) | OD が先 |
| 32 | elena | `6MK` | ハンドスタンドウィップ(単発)(`handstand_whip_1hit` id2783 特殊技) | 【強化】ハーベストサークル(`buffed_harvest_circle` id2811 必殺技・派生) ／ ハーベストサークル(`harvest_circle` id2810 必殺技・派生) ／ ODハーベストサークル(`harvest_circle_od` id2809 必殺技・派生) | カテゴリ違い(特殊技 が先) |
| 33 | guile | `6HP` | スピニングバックナックル(`spinning_back_knuckle` id388 特殊技) | 強ソニッククロス(`sonic_cross_heavy` id415 必殺技・派生) ／ 【ジャスト】強ソニッククロス(`sonic_cross_perfect_heavy` id416 必殺技・派生) | カテゴリ違い(特殊技 が先) |
| 34 | guile | `6MP` | フルブレットマグナム(`full_bullet_magnum` id386 特殊技) | 中ソニッククロス(`sonic_cross_medium` id413 必殺技・派生) ／ 【ジャスト】中ソニッククロス(`sonic_cross_perfect_medium` id414 必殺技・派生) | カテゴリ違い(特殊技 が先) |
| 35 | juri | `K` | OD死連閃(`shiren_sen_od` id761 必殺技・派生) | 死連閃(`shiren_sen` id762 必殺技・派生) | OD が先 |
| 36 | ken | `214K` | 空中竜巻旋風脚(`aerial_tatsumaki_senpu_kyaku` id827 必殺技) | [奮迅脚]竜巻旋風脚(`quick_dash_tatsumaki_senpu_kyaku` id826 必殺技・派生) | 空中版が地上版より先 |
| 37 | ken | `6HK` | OD閃火脚(`senka_snap_kick_od` id842 必殺技・派生) | 閃火脚(`senka_snap_kick` id843 必殺技・派生) | OD が先 |
| 38 | ken | `6LK` | OD風鎌蹴り(`kazekama_shin_kick_od` id838 必殺技・派生) | 風鎌蹴り(`kazekama_shin_kick` id839 必殺技・派生) | OD が先 |
| 39 | ken | `6MK` | OD轟雷落とし(`gorai_axe_kick_od` id840 必殺技・派生) | 轟雷落とし(`gorai_axe_kick` id841 必殺技・派生) | OD が先 |
| 40 | ken | `HK` | 垂直ジャンプ強K(`neutral_jumping_heavy_kick` id804 通常技) | 踏み込み前蹴り(`forward_step_kick` id812 特殊技・派生) | カテゴリ違い(通常技 が先) ・空中版が地上版より先 |
| 41 | kimberly | `2MP` | しゃがみ中P(`crouching_medium_punch` id626 通常技) | 肘落とし(`elbow_drop` id646 特殊技) | カテゴリ違い(通常技 が先) |
| 42 | kimberly | `HK` | OD首狩り(`neck_hunter_od` id661 必殺技・派生) | 首狩り(`neck_hunter` id662 必殺技・派生) | OD が先 |
| 43 | kimberly | `K` | OD武神鉾刃脚(`bushin_hojin_kick_od` id667 必殺技・派生) | 武神鉾刃脚(`bushin_hojin_kick` id668 必殺技・派生) | OD が先 |
| 44 | kimberly | `LK` | OD胴刎ね(`torso_cleaver_od` id657 必殺技・派生) | 胴刎ね(`torso_cleaver` id658 必殺技・派生) | OD が先 |
| 45 | kimberly | `MK` | OD影すくい(`shadow_slide_od` id659 必殺技・派生) | 影すくい(`shadow_slide` id660 必殺技・派生) | OD が先 |
| 46 | kimberly | `P` | OD急停止(`emergency_stop_od` id655 必殺技・派生) | 武神イズナ落とし(`bushin_izuna_otoshi` id666 必殺技・派生) ／ OD武神イズナ落とし(`bushin_izuna_otoshi_od` id665 必殺技・派生) ／ 急停止(`emergency_stop` id656 必殺技・派生) | OD が先 |
| 47 | lily | `2HP` | しゃがみ強P(`crouching_heavy_punch` id456 通常技) | グレートスピン(`great_spin` id470 特殊技) | カテゴリ違い(通常技 が先) |
| 48 | luke | `K` | ODインパラー(`impaler_od` id1617 必殺技・派生) | インパラー(`impaler` id1618 必殺技・派生) | OD が先 |
| 49 | luke | `P` | ODノーチェイサー(`no_chaser_od` id1615 必殺技・派生) | ノーチェイサー(`no_chaser` id1616 必殺技・派生) | OD が先 |
| 50 | marisa | `2HP` | しゃがみ強P(`crouching_heavy_punch` id1662 通常技) | カエルムアーク(`caelum_arc` id1678 特殊技) | カテゴリ違い(通常技 が先) |
| 51 | marisa | `2HP(hold)` | 【ホールド】しゃがみ強P(`crouching_heavy_punch_holding` id1663 通常技) | 【ホールド】カエルムアーク(`caelum_arc_holding` id1679 特殊技) | カテゴリ違い(通常技 が先) |
| 52 | rashid | `2HP` | しゃがみ強P(`crouching_heavy_punch` id1351 通常技) | ブリッツストライク(`blitz_strike` id1376 特殊技) | カテゴリ違い(通常技 が先) |
| 53 | rashid | `6K` | テンペスト・ムーン(`tempest_moon` id1371 特殊技・派生) | 【強化】テンペスト・ムーン(`buffed_tempest_moon` id1372 特殊技・派生) ／ アサルト・ロール(`rolling_assault` id1413 必殺技・派生) | カテゴリ違い(特殊技 が先) |
| 54 | sagat | `6HK` | ステップハイキック(`high_step_kick` id2883 特殊技) | タイガーノヴァ(`nova_tiger` id2911 必殺技・派生) ／ ODタイガーノヴァ(`nova_tiger_od` id2910 必殺技・派生) | カテゴリ違い(特殊技 が先) |
| 55 | sagat | `6LK` | ステップローキック(`low_step_kick` id2882 特殊技) | タイガーマイト(`mighty_tiger` id2907 必殺技・派生) ／ ODタイガーマイト(`mighty_tiger_od` id2906 必殺技・派生) | カテゴリ違い(特殊技 が先) |
| 56 | sagat | `6MK` | ODタイガーグリード(`greedy_tiger_od` id2908 必殺技・派生) | タイガーグリード(`greedy_tiger` id2909 必殺技・派生) | OD が先 |
| 57 | zangief | `2HP` | しゃがみ強P(`crouching_heavy_punch` id973 通常技) | フライングボディプレス(`flying_body_press` id995 特殊技) | カテゴリ違い(通常技 が先) |

### 1-2 srk(43 組)

| # | キャラ | 表記 | 残る技 | 落ちる技 | 印 |
|---|---|---|---|---|---|
| 1 | aki | `6P` | OD紫煙追(`nightshade_chaser_od` id1969 必殺技・派生) | 紫煙追(`nightshade_chaser` id1970 必殺技・派生) | OD が先 |
| 2 | akuma | `214K` | 空中竜巻斬空脚(`aerial_tatsumaki_zanku_kyaku` id2068 必殺技・派生) | 百鬼豪螺旋(`demon_gou_rasen` id2094 必殺技・派生) | 空中版が地上版より先 |
| 3 | akuma | `K` | OD百鬼豪刃(`demon_blade_kick_od` id2086 必殺技・派生) | 百鬼豪刃(`demon_blade_kick` id2087 必殺技・派生) ／ 百鬼豪刃(強百鬼襲・裏回り)(`demon_blade_kick_side_switch` id2088 必殺技・派生) | OD が先 |
| 4 | akuma | `P` | OD百鬼豪衝(`demon_guillotine_od` id2083 必殺技・派生) | 百鬼豪衝(`demon_guillotine` id2084 必殺技・派生) ／ 百鬼豪衝(強百鬼襲・裏回り)(`demon_guillotine_side_switch` id2085 必殺技・派生) | OD が先 |
| 5 | akuma | `[2]` | OD百鬼潜影(`demon_swoop_od` id2089 必殺技・派生) | 百鬼潜影(`demon_swoop` id2091 必殺技・派生) ／ 百鬼潜影(中強百鬼襲・裏回り)(`demon_swoop_side_switch` id2092 必殺技・派生) ／ OD百鬼潜影(裏回り)(`demon_swoop_side_switch_od` id2090 必殺技・派生) | OD が先 |
| 6 | alex | `2LP+LK` | イリーガルキック(`illegal_knees` id2143 投げ) | デンジャラスアプローチ(`dangerous_armbar` id2161 特殊技・派生) | カテゴリ違い(投げ が先) |
| 7 | alex | `HP(hold)` | 立ち強P(ホールド)(`standing_heavy_punch_holding` id2125 通常技) | 【ホールド】ヘビーラリアット(`heavy_lariat_holding` id2155 特殊技・派生) | カテゴリ違い(通常技 が先) |
| 8 | c_viper | `HK` | 垂直ジャンプ強K(`neutral_jumping_heavy_kick` id3037 通常技) | ハイジャンプ強K(`high_jumping_heavy_kick` id3043 特殊技・派生) ／ ハイジャンプ垂直ジャンプ強K(`high_jumping_neutral_heavy_kick` id3044 特殊技・派生) | カテゴリ違い(通常技 が先) |
| 9 | cammy | `LP+LK` | レッグシザースチョーク(`leg_scissors_choke` id2357 投げ) | フェイタルレッグツイスター(強フーリガンコンビネーション派生)(`fatal_leg_twister_heavy` id2402 必殺技・派生) ／ フェイタルレッグツイスター(【ホールド】強フーリガンコンビネーション派生)(`fatal_leg_twister_heavy_hooligan_combination_holding` id2403 必殺技・派生) ／ フェイタルレッグツイスター(強ODフーリガンコンビネーション派生)(`fatal_leg_twister_heavy_od_hooligan_combination` id2406 必殺技・派生) ／ フェイタルレッグツイスター(弱フーリガンコンビネーション派生)(`fatal_leg_twister_light` id2400 必殺技・派生) ／ フェイタルレッグツイスター(弱ODフーリガンコンビネーション派生)(`fatal_leg_twister_light_od_hooligan_combination` id2404 必殺技・派生) ／ フェイタルレッグツイスター(中フーリガンコンビネーション派生)(`fatal_leg_twister_medium` id2401 必殺技・派生) ／ フェイタルレッグツイスター(中ODフーリガンコンビネーション派生)(`fatal_leg_twister_medium_od_hooligan_combination` id2405 必殺技・派生) | カテゴリ違い(投げ が先) |
| 10 | chun_li | `HK` | 垂直ジャンプ強K(`neutral_jumping_heavy_kick` id2453 通常技) | 天空脚(`tenku_kick` id2474 特殊技・派生) | カテゴリ違い(通常技 が先) ・空中版が地上版より先 |
| 11 | dee_jay | `4P` | ODジャグリングスウェイ(`juggling_sway_od` id2582 必殺技・派生) | ジャグリングスウェイ(`juggling_sway` id2583 必殺技・派生) | OD が先 |
| 12 | dee_jay | `6P` | ODジャグリングステップ(`juggling_dash_od` id2580 必殺技・派生) | ジャグリングステップ(`juggling_dash` id2581 必殺技・派生) | OD が先 |
| 13 | dee_jay | `HK` | ODマキシマムストライク(`maximum_strike_od` id2578 必殺技・派生) | マキシマムストライク(`maximum_strike` id2579 必殺技・派生) | OD が先 |
| 14 | dee_jay | `LK` | ODファンキースライサー(`funky_slicer_od` id2574 必殺技・派生) | ファンキースライサー(`funky_slicer` id2575 必殺技・派生) | OD が先 |
| 15 | dee_jay | `MK` | ODワニングムーン(`waning_moon_od` id2576 必殺技・派生) | ワニングムーン(`waning_moon` id2577 必殺技・派生) | OD が先 |
| 16 | e_honda | `2P` | OD大砲(`taiho_cannon_lift_od` id2658 必殺技・派生) | 大砲(`taiho_cannon_lift` id2659 必殺技・派生) | OD が先 |
| 17 | e_honda | `P` | OD鉄砲(単発)(`teppo_triple_slap_1hit_od` id2654 必殺技・派生) | 鉄砲(単発)(`teppo_triple_slap_1hit` id2655 必殺技・派生) | OD が先 |
| 18 | e_honda | `P>P` | OD鉄砲(`teppo_triple_slap_od` id2656 必殺技・派生) | 鉄砲(`teppo_triple_slap` id2657 必殺技・派生) | OD が先 |
| 19 | ed | `6HP` | コブラパンチ(`cobra_punch` id2708 特殊技) | 強サイコシュート(`psycho_shoot_heavy` id2719 必殺技) | カテゴリ違い(特殊技 が先) |
| 20 | elena | `6HK` | ODマレットスマッシュ(`mallet_smash_od` id2812 必殺技・派生) | 【強化】マレットスマッシュ(`buffed_mallet_smash` id2814 必殺技・派生) ／ マレットスマッシュ(`mallet_smash` id2813 必殺技・派生) | OD が先 |
| 21 | elena | `6HP` | トランクスラップ(単発)(`trunk_slap_1hit` id2789 特殊技) | 強リンクスワール(`lynx_whirl_heavy` id2818 必殺技・派生) ／ 強リンクスワール(ODスピンサイズ派生)(`lynx_whirl_od_spinning_scythe_heavy` id2836 必殺技・派生) ／ 強リンクスワール(スピンサイズ派生)(`lynx_whirl_spinning_scythe_heavy` id2833 必殺技・派生) | カテゴリ違い(特殊技 が先) |
| 22 | elena | `6LK` | ODレオパードスナップ(`leopard_snap_od` id2806 必殺技・派生) | 【強化】レオパードスナップ(`buffed_leopard_snap` id2808 必殺技・派生) ／ レオパードスナップ(`leopard_snap` id2807 必殺技・派生) | OD が先 |
| 23 | elena | `6MK` | ハンドスタンドウィップ(単発)(`handstand_whip_1hit` id2783 特殊技) | 【強化】ハーベストサークル(`buffed_harvest_circle` id2811 必殺技・派生) ／ ハーベストサークル(`harvest_circle` id2810 必殺技・派生) ／ ODハーベストサークル(`harvest_circle_od` id2809 必殺技・派生) | カテゴリ違い(特殊技 が先) |
| 24 | guile | `6HP` | スピニングバックナックル(`spinning_back_knuckle` id388 特殊技) | 強ソニッククロス(`sonic_cross_heavy` id415 必殺技・派生) ／ 【ジャスト】強ソニッククロス(`sonic_cross_perfect_heavy` id416 必殺技・派生) | カテゴリ違い(特殊技 が先) |
| 25 | guile | `6MP` | フルブレットマグナム(`full_bullet_magnum` id386 特殊技) | 中ソニッククロス(`sonic_cross_medium` id413 必殺技・派生) ／ 【ジャスト】中ソニッククロス(`sonic_cross_perfect_medium` id414 必殺技・派生) | カテゴリ違い(特殊技 が先) |
| 26 | juri | `K` | OD死連閃(`shiren_sen_od` id761 必殺技・派生) | 死連閃(`shiren_sen` id762 必殺技・派生) | OD が先 |
| 27 | ken | `214K` | 空中竜巻旋風脚(`aerial_tatsumaki_senpu_kyaku` id827 必殺技) | [奮迅脚]竜巻旋風脚(`quick_dash_tatsumaki_senpu_kyaku` id826 必殺技・派生) | 空中版が地上版より先 |
| 28 | ken | `6HK` | OD閃火脚(`senka_snap_kick_od` id842 必殺技・派生) | 閃火脚(`senka_snap_kick` id843 必殺技・派生) | OD が先 |
| 29 | ken | `6LK` | OD風鎌蹴り(`kazekama_shin_kick_od` id838 必殺技・派生) | 風鎌蹴り(`kazekama_shin_kick` id839 必殺技・派生) | OD が先 |
| 30 | ken | `6MK` | OD轟雷落とし(`gorai_axe_kick_od` id840 必殺技・派生) | 轟雷落とし(`gorai_axe_kick` id841 必殺技・派生) | OD が先 |
| 31 | ken | `HK` | 垂直ジャンプ強K(`neutral_jumping_heavy_kick` id804 通常技) | 踏み込み前蹴り(`forward_step_kick` id812 特殊技・派生) | カテゴリ違い(通常技 が先) ・空中版が地上版より先 |
| 32 | kimberly | `HK` | OD首狩り(`neck_hunter_od` id661 必殺技・派生) | 首狩り(`neck_hunter` id662 必殺技・派生) | OD が先 |
| 33 | kimberly | `K` | OD武神鉾刃脚(`bushin_hojin_kick_od` id667 必殺技・派生) | 武神鉾刃脚(`bushin_hojin_kick` id668 必殺技・派生) | OD が先 |
| 34 | kimberly | `LK` | OD胴刎ね(`torso_cleaver_od` id657 必殺技・派生) | 胴刎ね(`torso_cleaver` id658 必殺技・派生) | OD が先 |
| 35 | kimberly | `MK` | OD影すくい(`shadow_slide_od` id659 必殺技・派生) | 影すくい(`shadow_slide` id660 必殺技・派生) | OD が先 |
| 36 | kimberly | `P` | OD急停止(`emergency_stop_od` id655 必殺技・派生) | 武神イズナ落とし(`bushin_izuna_otoshi` id666 必殺技・派生) ／ OD武神イズナ落とし(`bushin_izuna_otoshi_od` id665 必殺技・派生) ／ 急停止(`emergency_stop` id656 必殺技・派生) | OD が先 |
| 37 | luke | `K` | ODインパラー(`impaler_od` id1617 必殺技・派生) | インパラー(`impaler` id1618 必殺技・派生) | OD が先 |
| 38 | luke | `P` | ODノーチェイサー(`no_chaser_od` id1615 必殺技・派生) | ノーチェイサー(`no_chaser` id1616 必殺技・派生) | OD が先 |
| 39 | marisa | `2HP(hold)` | 【ホールド】しゃがみ強P(`crouching_heavy_punch_holding` id1663 通常技) | 【ホールド】カエルムアーク(`caelum_arc_holding` id1679 特殊技) | カテゴリ違い(通常技 が先) |
| 40 | rashid | `6K` | テンペスト・ムーン(`tempest_moon` id1371 特殊技・派生) | 【強化】テンペスト・ムーン(`buffed_tempest_moon` id1372 特殊技・派生) ／ アサルト・ロール(`rolling_assault` id1413 必殺技・派生) | カテゴリ違い(特殊技 が先) |
| 41 | sagat | `6HK` | ステップハイキック(`high_step_kick` id2883 特殊技) | タイガーノヴァ(`nova_tiger` id2911 必殺技・派生) ／ ODタイガーノヴァ(`nova_tiger_od` id2910 必殺技・派生) | カテゴリ違い(特殊技 が先) |
| 42 | sagat | `6LK` | ステップローキック(`low_step_kick` id2882 特殊技) | タイガーマイト(`mighty_tiger` id2907 必殺技・派生) ／ ODタイガーマイト(`mighty_tiger_od` id2906 必殺技・派生) | カテゴリ違い(特殊技 が先) |
| 43 | sagat | `6MK` | ODタイガーグリード(`greedy_tiger_od` id2908 必殺技・派生) | タイガーグリード(`greedy_tiger` id2909 必殺技・派生) | OD が先 |

## 2. 全組

### 2-1 numeric(243 組)

| # | キャラ | 表記 | 残る技 | 落ちる技 |
|---|---|---|---|---|
| 1 | aki | `236HK` | 強蛇軽功(`snake_step_heavy` id1983 必殺技) | 強蛇軽功(裏回り)(`snake_step_side_switch_heavy` id1984 必殺技・派生) |
| 2 | aki | `236K+K` | OD蛇軽功(`snake_step_od` id1985 必殺技) | OD蛇軽功(裏回り)(`snake_step_side_switch_od` id1986 必殺技・派生) |
| 3 | aki | `2HP` | しゃがみ強P(`crouching_heavy_punch` id1951 通常技) | 蚣蝮(`gong_fu` id1966 特殊技) |
| 4 | aki | `6P` | OD紫煙追(`nightshade_chaser_od` id1969 必殺技・派生) | 紫煙追(`nightshade_chaser` id1970 必殺技・派生) |
| 5 | akuma | `214K` | 空中竜巻斬空脚(`aerial_tatsumaki_zanku_kyaku` id2068 必殺技・派生) | 百鬼豪螺旋(`demon_gou_rasen` id2094 必殺技・派生) |
| 6 | akuma | `214K+K` | OD竜巻斬空脚(`tatsumaki_zanku_kyaku_od` id2066 必殺技) | OD空中竜巻斬空脚(`aerial_tatsumaki_zanku_kyaku_od` id2067 必殺技・派生) |
| 7 | akuma | `236HP` | 強豪波動拳(`gou_hadoken_heavy` id2046 必殺技) | 強斬空波動拳(`zanku_hadoken_heavy` id2057 必殺技) |
| 8 | akuma | `236LP` | 弱豪波動拳(`gou_hadoken_light` id2044 必殺技) | 弱斬空波動拳(`zanku_hadoken_light` id2055 必殺技) |
| 9 | akuma | `236MP` | 中豪波動拳(`gou_hadoken_medium` id2045 必殺技) | 中斬空波動拳(`zanku_hadoken_medium` id2056 必殺技) |
| 10 | akuma | `236P+P` | OD豪波動拳(`gou_hadoken_od` id2047 必殺技) | OD斬空波動拳(`zanku_hadoken_od` id2058 必殺技) |
| 11 | akuma | `2MK` | しゃがみ中K(`crouching_medium_kick` id2022 通常技) | 天魔空刃脚(`tenmaku_blade_kick` id2043 特殊技・派生) |
| 12 | akuma | `K` | OD百鬼豪刃(`demon_blade_kick_od` id2086 必殺技・派生) | 百鬼豪刃(`demon_blade_kick` id2087 必殺技・派生) ／ 百鬼豪刃(強百鬼襲・裏回り)(`demon_blade_kick_side_switch` id2088 必殺技・派生) |
| 13 | akuma | `P` | OD百鬼豪衝(`demon_guillotine_od` id2083 必殺技・派生) | 百鬼豪衝(`demon_guillotine` id2084 必殺技・派生) ／ 百鬼豪衝(強百鬼襲・裏回り)(`demon_guillotine_side_switch` id2085 必殺技・派生) |
| 14 | akuma | `[2]` | OD百鬼潜影(`demon_swoop_od` id2089 必殺技・派生) | 百鬼潜影(`demon_swoop` id2091 必殺技・派生) ／ 百鬼潜影(中強百鬼襲・裏回り)(`demon_swoop_side_switch` id2092 必殺技・派生) ／ OD百鬼潜影(裏回り)(`demon_swoop_side_switch_od` id2090 必殺技・派生) |
| 15 | alex | `2HP` | しゃがみ強P(`crouching_heavy_punch` id2132 通常技) | フライングクロスチョップ(`flying_cross_chop` id2164 特殊技) |
| 16 | alex | `2LP+LK` | イリーガルキック(`illegal_knees` id2143 投げ) | デンジャラスアプローチ(`dangerous_armbar` id2161 特殊技・派生) |
| 17 | alex | `63214P+P` | ODパワーボム(`power_bomb_od` id2178 必殺技) | ODパワードロップ(`power_drop_od` id2179 必殺技・派生) |
| 18 | alex | `6MP` | チョップ(`chop` id2162 特殊技) | 中スラッシュエルボー(`medium_slashing_elbow` id2150 特殊技・派生) |
| 19 | alex | `HP(hold)` | 立ち強P(ホールド)(`standing_heavy_punch_holding` id2125 通常技) | 【ホールド】ヘビーラリアット(`heavy_lariat_holding` id2155 特殊技・派生) |
| 20 | blanka | `214P` | エレクトリックサンダー(`electric_thunder` id2253 必殺技) | 【ライトニングビースト】エレクトリックサンダー(`lightning_beast_electric_thunder` id2257 必殺技・派生) |
| 21 | blanka | `214P(hold)` | エレクトリックサンダー（ホールド）(`electric_thunder_holding` id2255 必殺技) | 【ライトニングビースト】エレクトリックサンダー（ホールド）(`lightning_beast_electric_thunder_holding` id2259 必殺技・派生) |
| 22 | blanka | `214P+P` | ODエレクトリックサンダー(`electric_thunder_od` id2254 必殺技) | 【ライトニングビースト】ODエレクトリックサンダー(`lightning_beast_od_electric_thunder` id2258 必殺技・派生) |
| 23 | blanka | `214P+P(hold)` | ODエレクトリックサンダー（ホールド）(`electric_thunder_holding_od` id2256 必殺技) | 【ライトニングビースト】ODエレクトリックサンダー（ホールド）(`lightning_beast_od_electric_thunder_holding` id2260 必殺技・派生) |
| 24 | blanka | `236236P (SA1)` | SA1 シャウトオブアース(`sa1_shout_of_earth` id2308 SA) | 【ライトニングビースト】SA1 シャウトオブアース(`lightning_beast_sa1_shout_of_earth` id2309 SA・派生) |
| 25 | blanka | `63214HK` | 強バックステップローリング(`backstep_rolling_attack_heavy` id2279 必殺技) | 【ライトニングビースト】強バックステップローリング(`lightning_beast_heavy_backstep_rolling_attack` id2283 必殺技・派生) |
| 26 | blanka | `63214K+K` | ODバックステップローリング(`backstep_rolling_attack_od` id2280 必殺技) | 【ライトニングビースト】ODバックステップローリング(`lightning_beast_od_backstep_rolling_attack` id2284 必殺技・派生) |
| 27 | blanka | `63214LK` | 弱バックステップローリング(`backstep_rolling_attack_light` id2277 必殺技) | 【ライトニングビースト】弱バックステップローリング(`lightning_beast_light_backstep_rolling_attack` id2281 必殺技・派生) |
| 28 | blanka | `63214MK` | 中バックステップローリング(`backstep_rolling_attack_medium` id2278 必殺技) | 【ライトニングビースト】中バックステップローリング(`lightning_beast_medium_backstep_rolling_attack` id2282 必殺技・派生) |
| 29 | blanka | `[2]8HK` | 強バーチカルローリングアタック(`vertical_rolling_attack_heavy` id2271 必殺技) | 【ライトニングビースト】強バーチカルローリングアタック(`lightning_beast_heavy_vertical_rolling_attack` id2275 必殺技・派生) |
| 30 | blanka | `[2]8K+K` | ODバーチカルローリングアタック(`vertical_rolling_attack_od` id2272 必殺技) | 【ライトニングビースト】ODバーチカルローリングアタック(`lightning_beast_od_vertical_rolling_attack` id2276 必殺技・派生) |
| 31 | blanka | `[2]8LK` | 弱バーチカルローリングアタック(`vertical_rolling_attack_light` id2269 必殺技) | 【ライトニングビースト】弱バーチカルローリングアタック(`lightning_beast_light_vertical_rolling_attack` id2273 必殺技・派生) |
| 32 | blanka | `[2]8MK` | 中バーチカルローリングアタック(`vertical_rolling_attack_medium` id2270 必殺技) | 【ライトニングビースト】中バーチカルローリングアタック(`lightning_beast_medium_vertical_rolling_attack` id2274 必殺技・派生) |
| 33 | blanka | `[4]6HP` | 強ローリングアタック(`rolling_attack_heavy` id2263 必殺技) | 強エリアルローリング(`aerial_rolling_attack_heavy` id2287 必殺技) ／ 【ライトニングビースト】強エリアルローリング(`lightning_beast_heavy_aerial_rolling_attack` id2291 必殺技・派生) ／ 【ライトニングビースト】強ローリングアタック(`lightning_beast_heavy_rolling_attack` id2267 必殺技・派生) |
| 34 | blanka | `[4]6LP` | 弱ローリングアタック(`rolling_attack_light` id2261 必殺技) | 弱エリアルローリング(`aerial_rolling_attack_light` id2285 必殺技) ／ 【ライトニングビースト】弱エリアルローリング(`lightning_beast_light_aerial_rolling_attack` id2289 必殺技・派生) ／ 【ライトニングビースト】弱ローリングアタック(`lightning_beast_light_rolling_attack` id2265 必殺技・派生) |
| 35 | blanka | `[4]6MP` | 中ローリングアタック(`rolling_attack_medium` id2262 必殺技) | 中エリアルローリング(`aerial_rolling_attack_medium` id2286 必殺技) ／ 【ライトニングビースト】中エリアルローリング(`lightning_beast_medium_aerial_rolling_attack` id2290 必殺技・派生) ／ 【ライトニングビースト】中ローリングアタック(`lightning_beast_medium_rolling_attack` id2266 必殺技・派生) |
| 36 | blanka | `[4]6P+P` | ODローリングアタック(`rolling_attack_od` id2264 必殺技) | ODエリアルローリング(`aerial_rolling_attack_od` id2288 必殺技) ／ 【ライトニングビースト】ODエリアルローリング(`lightning_beast_od_aerial_rolling_attack` id2292 必殺技・派生) ／ 【ライトニングビースト】ODローリングアタック(`lightning_beast_od_rolling_attack` id2268 必殺技・派生) |
| 37 | c_viper | `214K(hold)` | セービングフォース（ホールド）(`focus_force_holding` id3083 必殺技) | セービングフォース（最大ホールド）(`focus_force_max_holding` id3085 必殺技) |
| 38 | c_viper | `214K+K(hold)` | ODセービングフォース（ホールド）(`focus_force_holding_od` id3084 必殺技) | ODセービングフォース（最大ホールド）(`focus_force_max_holding_od` id3086 必殺技) |
| 39 | c_viper | `236HK` | 強バーニングキック(`burning_kick_heavy` id3064 必殺技) | 強空中バーニングキック(`aerial_burning_kick_heavy` id3070 必殺技・派生) ／ 【ハイジャンプ】強空中バーニングキック(`high_jump_heavy_aerial_burning_kick` id3074 必殺技・派生) |
| 40 | c_viper | `236K+K` | ODバーニングキック(`burning_kick_od` id3065 必殺技) | OD空中バーニングキック(`aerial_burning_kick_od` id3071 必殺技・派生) ／ 【ハイジャンプ】OD空中バーニングキック(`high_jump_od_aerial_burning_kick` id3075 必殺技・派生) |
| 41 | c_viper | `236LK` | 弱バーニングキック(`burning_kick_light` id3062 必殺技) | 弱空中バーニングキック(`aerial_burning_kick_light` id3068 必殺技・派生) ／ 【ハイジャンプ】弱空中バーニングキック(`high_jump_light_aerial_burning_kick` id3072 必殺技・派生) |
| 42 | c_viper | `236MK` | 中バーニングキック(`burning_kick_medium` id3063 必殺技) | 中空中バーニングキック(`aerial_burning_kick_medium` id3069 必殺技・派生) ／ 【ハイジャンプ】中空中バーニングキック(`high_jump_medium_aerial_burning_kick` id3073 必殺技・派生) |
| 43 | c_viper | `6P+P` | 弱トレースコンビネーション(`tracer_combination_light` id3056 必殺技・派生) | 強トレースコンビネーション(`tracer_combination_heavy` id3058 必殺技・派生) ／ 中トレースコンビネーション(`tracer_combination_medium` id3057 必殺技・派生) |
| 44 | c_viper | `HK` | 垂直ジャンプ強K(`neutral_jumping_heavy_kick` id3037 通常技) | ハイジャンプ強K(`high_jumping_heavy_kick` id3043 特殊技・派生) ／ ハイジャンプ垂直ジャンプ強K(`high_jumping_neutral_heavy_kick` id3044 特殊技・派生) |
| 45 | c_viper | `K` | 【サンダースラップ】弱フェイント(`thunder_dash_feint_light` id3059 必殺技・派生) | 【セイスモハンマー】フェイント(`seismic_hammer_feint` id3080 必殺技・派生) ／ 【サンダースラップ】強フェイント(`thunder_dash_feint_heavy` id3061 必殺技・派生) ／ 【サンダースラップ】中フェイント(`thunder_dash_feint_medium` id3060 必殺技・派生) |
| 46 | cammy | `214214P (SA2)` | SA2 キラービースピン(`sa2_killer_bee_spin` id2414 SA) | SA2 エアキラービースピン(`sa2_aerial_killer_bee_spin` id2415 SA) |
| 47 | cammy | `2K` | リバースエッジ(弱フーリガンコンビネーション派生)(`reverse_edge_light_hooligan_combination` id2395 必殺技・派生) | リバースエッジ(強フーリガンコンビネーション派生)(`reverse_edge_heavy_hooligan_combination` id2397 必殺技・派生) ／ リバースエッジ(【ホールド】強フーリガンコンビネーション派生)(`reverse_edge_heavy_hooligan_combination_holding` id2398 必殺技・派生) ／ リバースエッジ(中フーリガンコンビネーション派生)(`reverse_edge_medium_hooligan_combination` id2396 必殺技・派生) ／ ODリバースエッジ(ODフーリガンコンビネーション派生)(`reverse_edge_od` id2399 必殺技・派生) |
| 48 | cammy | `K` | キャノンストライク(弱フーリガンコンビネーション派生)(`cannon_strike_light_hooligan_combination` id2388 必殺技・派生) | キャノンストライク(強フーリガンコンビネーション派生)(`cannon_strike_heavy_hooligan_combination` id2390 必殺技・派生) ／ キャノンストライク(【ホールド】強フーリガンコンビネーション派生)(`cannon_strike_heavy_hooligan_combination_holding` id2391 必殺技・派生) ／ ODキャノンストライク(強ODフーリガン派生)(`cannon_strike_heavy_od_hooligan_combination_od` id2394 必殺技・派生) ／ ODキャノンストライク(弱ODフーリガン派生)(`cannon_strike_light_od_hooligan_combination_od` id2392 必殺技・派生) ／ キャノンストライク(中フーリガンコンビネーション派生)(`cannon_strike_medium_hooligan_combination` id2389 必殺技・派生) ／ ODキャノンストライク(中ODフーリガン派生)(`cannon_strike_medium_od_hooligan_combination_od` id2393 必殺技・派生) |
| 49 | cammy | `LP+LK` | レッグシザースチョーク(`leg_scissors_choke` id2357 投げ) | フェイタルレッグツイスター(強フーリガンコンビネーション派生)(`fatal_leg_twister_heavy` id2402 必殺技・派生) ／ フェイタルレッグツイスター(【ホールド】強フーリガンコンビネーション派生)(`fatal_leg_twister_heavy_hooligan_combination_holding` id2403 必殺技・派生) ／ フェイタルレッグツイスター(強ODフーリガンコンビネーション派生)(`fatal_leg_twister_heavy_od_hooligan_combination` id2406 必殺技・派生) ／ フェイタルレッグツイスター(弱フーリガンコンビネーション派生)(`fatal_leg_twister_light` id2400 必殺技・派生) ／ フェイタルレッグツイスター(弱ODフーリガンコンビネーション派生)(`fatal_leg_twister_light_od_hooligan_combination` id2404 必殺技・派生) ／ フェイタルレッグツイスター(中フーリガンコンビネーション派生)(`fatal_leg_twister_medium` id2401 必殺技・派生) ／ フェイタルレッグツイスター(中ODフーリガンコンビネーション派生)(`fatal_leg_twister_medium_od_hooligan_combination` id2405 必殺技・派生) |
| 50 | cammy | `P` | サイレントステップ(弱フーリガン派生)(`silent_step_light` id2407 必殺技・派生) | サイレントステップ(強フーリガン派生)(`silent_step_heavy` id2409 必殺技・派生) ／ ODサイレントステップ(強ODフーリガン派生)(`silent_step_heavy_od_hooligan_combination_od` id2412 必殺技・派生) ／ ODサイレントステップ(弱ODフーリガン派生)(`silent_step_light_od_hooligan_combination_od` id2410 必殺技・派生) ／ サイレントステップ(中フーリガン派生)(`silent_step_medium` id2408 必殺技・派生) ／ ODサイレントステップ(中ODフーリガン派生)(`silent_step_medium_od_hooligan_combination_od` id2411 必殺技・派生) |
| 51 | chun_li | `236236P (SA1)` | SA1 気功掌(`sa1_kikosho` id2500 SA) | SA1 空中気功掌(`sa1_aerial_kikosho` id2501 SA) |
| 52 | chun_li | `236HK` | 強百裂脚(`hundred_lightning_kicks_heavy` id2481 必殺技) | 強空中百裂脚(`aerial_hundred_lightning_kicks_heavy` id2486 必殺技) |
| 53 | chun_li | `236K+K` | OD百裂脚(`hundred_lightning_kicks_od` id2482 必殺技) | OD空中百裂脚(`aerial_hundred_lightning_kicks_od` id2487 必殺技) |
| 54 | chun_li | `236LK` | 弱百裂脚(`hundred_lightning_kicks_light` id2479 必殺技) | 弱空中百裂脚(`aerial_hundred_lightning_kicks_light` id2484 必殺技) |
| 55 | chun_li | `236MK` | 中百裂脚(`hundred_lightning_kicks_medium` id2480 必殺技) | 中空中百裂脚(`aerial_hundred_lightning_kicks_medium` id2485 必殺技) |
| 56 | chun_li | `HK` | 垂直ジャンプ強K(`neutral_jumping_heavy_kick` id2453 通常技) | 天空脚(`tenku_kick` id2474 特殊技・派生) |
| 57 | dee_jay | `2LK` | しゃがみ弱K(`crouching_light_kick` id2529 通常技) | ニーショット(`knee_shot` id2544 特殊技) |
| 58 | dee_jay | `4P` | ODジャグリングスウェイ(`juggling_sway_od` id2582 必殺技・派生) | ジャグリングスウェイ(`juggling_sway` id2583 必殺技・派生) |
| 59 | dee_jay | `6P` | ODジャグリングステップ(`juggling_dash_od` id2580 必殺技・派生) | ジャグリングステップ(`juggling_dash` id2581 必殺技・派生) |
| 60 | dee_jay | `HK` | ODマキシマムストライク(`maximum_strike_od` id2578 必殺技・派生) | マキシマムストライク(`maximum_strike` id2579 必殺技・派生) |
| 61 | dee_jay | `LK` | ODファンキースライサー(`funky_slicer_od` id2574 必殺技・派生) | ファンキースライサー(`funky_slicer` id2575 必殺技・派生) |
| 62 | dee_jay | `MK` | ODワニングムーン(`waning_moon_od` id2576 必殺技・派生) | ワニングムーン(`waning_moon` id2577 必殺技・派生) |
| 63 | dee_jay | `MP>HP` | ディージェイスペシャル(2発止め)(`dee_jay_special_2hits` id2549 TC・派生) | フライングパーティー(`party_in_the_air` id2554 TC・派生) |
| 64 | dhalsim | `214214K(hold) (SA2)` | 【ホールド】SA2 ヨガサンバースト(`sa2_yoga_sunburst_holding` id3181 SA) | 【最大ホールド】SA2 ヨガサンバースト(`sa2_yoga_sunburst_max_holding` id3182 SA) |
| 65 | dhalsim | `2HK` | しゃがみ強K(`crouching_heavy_kick` id3119 通常技) | 強ドリルキック(`heavy_drill_kick` id3142 特殊技・派生) |
| 66 | dhalsim | `2K+K` | ヨガフロート(`yoga_float` id3166 必殺技) | 空中ヨガフロート(`aerial_yoga_float` id3168 必殺技・派生) |
| 67 | dhalsim | `2LK` | しゃがみ弱K(`crouching_light_kick` id3115 通常技) | 弱ドリルキック(`drill_kick` id3140 特殊技・派生) |
| 68 | dhalsim | `2LP` | しゃがみ弱P(`crouching_light_punch` id3114 通常技) | ドリル頭突き(`yoga_mummy` id3139 特殊技・派生) |
| 69 | dhalsim | `2MK` | しゃがみ中K(`crouching_medium_kick` id3117 通常技) | 中ドリルキック(`medium_drill_kick` id3141 特殊技・派生) |
| 70 | dhalsim | `4K+K+K` | Kヨガテレポート（後方）(`k_yoga_teleport_backward` id3172 必殺技・派生) | K空中ヨガテレポート（後方）(`k_aerial_yoga_teleport_backward` id3176 必殺技・派生) |
| 71 | dhalsim | `4P+P+P` | Pヨガテレポート（後方）(`p_yoga_teleport_backward` id3170 必殺技・派生) | P空中ヨガテレポート（後方）(`p_aerial_yoga_teleport_backward` id3174 必殺技・派生) |
| 72 | dhalsim | `63214HP` | 強ヨガフレイム(`yoga_flame_heavy` id3156 必殺技) | 強ヨガコメット(`yoga_comet_heavy` id3164 必殺技) |
| 73 | dhalsim | `63214LP` | 弱ヨガフレイム(`yoga_flame_light` id3154 必殺技) | 弱ヨガコメット(`yoga_comet_light` id3162 必殺技) |
| 74 | dhalsim | `63214MP` | 中ヨガフレイム(`yoga_flame_medium` id3155 必殺技) | 中ヨガコメット(`yoga_comet_medium` id3163 必殺技) |
| 75 | dhalsim | `63214P+P` | ODヨガフレイム(`yoga_flame_od` id3157 必殺技) | ODヨガコメット(`yoga_comet_od` id3165 必殺技) |
| 76 | dhalsim | `6K+K+K` | Kヨガテレポート（前方）(`k_yoga_teleport_forward` id3171 必殺技・派生) | K空中ヨガテレポート（前方）(`k_aerial_yoga_teleport_forward` id3175 必殺技・派生) |
| 77 | dhalsim | `6P+P+P` | Pヨガテレポート（前方）(`yoga_teleport` id3169 必殺技・派生) | P空中ヨガテレポート（前方）(`aerial_yoga_teleport` id3173 必殺技・派生) |
| 78 | e_honda | `214HP` | 強百裂張り手(`hundred_hand_slap_heavy` id2634 必殺技) | [肩屋入り版]強百裂張り手(`sumo_spirit_heavy_hundred_hand_slap` id2638 必殺技・派生) |
| 79 | e_honda | `214LP` | 弱百裂張り手(`hundred_hand_slap_light` id2632 必殺技) | [肩屋入り版]弱百裂張り手(`sumo_spirit_light_hundred_hand_slap` id2636 必殺技・派生) |
| 80 | e_honda | `214MP` | 中百裂張り手(`hundred_hand_slap_medium` id2633 必殺技) | [肩屋入り版]中百裂張り手(`sumo_spirit_medium_hundred_hand_slap` id2637 必殺技・派生) |
| 81 | e_honda | `214P+P` | OD百裂張り手(`hundred_hand_slap_od` id2635 必殺技) | [肩屋入り版]OD百裂張り手(`sumo_spirit_od_hundred_hand_slap` id2639 必殺技・派生) |
| 82 | e_honda | `2MK` | しゃがみ中K(`crouching_medium_kick` id2615 通常技) | フライングスモウプレス(`flying_sumo_press` id2631 特殊技) |
| 83 | e_honda | `2P` | OD大砲(`taiho_cannon_lift_od` id2658 必殺技・派生) | 大砲(`taiho_cannon_lift` id2659 必殺技・派生) |
| 84 | e_honda | `P` | OD鉄砲(単発)(`teppo_triple_slap_1hit_od` id2654 必殺技・派生) | 鉄砲(単発)(`teppo_triple_slap_1hit` id2655 必殺技・派生) |
| 85 | e_honda | `P>P` | OD鉄砲(`teppo_triple_slap_od` id2656 必殺技・派生) | 鉄砲(`teppo_triple_slap` id2657 必殺技・派生) |
| 86 | ed | `6HP` | コブラパンチ(`cobra_punch` id2708 特殊技) | 強サイコシュート(`psycho_shoot_heavy` id2719 必殺技) |
| 87 | ed | `6P` | キルスイッチ・ブレイク(`kill_switch_break` id2738 必殺技・派生) | キルスイッチ・チェイス(`kill_switch_chaser` id2739 必殺技・派生) |
| 88 | elena | `6HK` | ODマレットスマッシュ(`mallet_smash_od` id2812 必殺技・派生) | 【強化】マレットスマッシュ(`buffed_mallet_smash` id2814 必殺技・派生) ／ マレットスマッシュ(`mallet_smash` id2813 必殺技・派生) |
| 89 | elena | `6HP` | トランクスラップ(単発)(`trunk_slap_1hit` id2789 特殊技) | 強リンクスワール(`lynx_whirl_heavy` id2818 必殺技・派生) ／ 強リンクスワール(ODスピンサイズ派生)(`lynx_whirl_od_spinning_scythe_heavy` id2836 必殺技・派生) ／ 強リンクスワール(スピンサイズ派生)(`lynx_whirl_spinning_scythe_heavy` id2833 必殺技・派生) |
| 90 | elena | `6LK` | ODレオパードスナップ(`leopard_snap_od` id2806 必殺技・派生) | 【強化】レオパードスナップ(`buffed_leopard_snap` id2808 必殺技・派生) ／ レオパードスナップ(`leopard_snap` id2807 必殺技・派生) |
| 91 | elena | `6LP` | 弱リンクスワール(`lynx_whirl_light` id2816 必殺技・派生) | 弱リンクスワール(ODスピンサイズ派生)(`lynx_whirl_od_spinning_scythe_light` id2834 必殺技・派生) ／ 弱リンクスワール(スピンサイズ派生)(`lynx_whirl_spinning_scythe_light` id2831 必殺技・派生) |
| 92 | elena | `6MK` | ハンドスタンドウィップ(単発)(`handstand_whip_1hit` id2783 特殊技) | 【強化】ハーベストサークル(`buffed_harvest_circle` id2811 必殺技・派生) ／ ハーベストサークル(`harvest_circle` id2810 必殺技・派生) ／ ODハーベストサークル(`harvest_circle_od` id2809 必殺技・派生) |
| 93 | elena | `6MP` | 中リンクスワール(`lynx_whirl_medium` id2817 必殺技・派生) | 中リンクスワール(ODスピンサイズ派生)(`lynx_whirl_od_spinning_scythe_medium` id2835 必殺技・派生) ／ 中リンクスワール(スピンサイズ派生)(`lynx_whirl_spinning_scythe_medium` id2832 必殺技・派生) |
| 94 | guile | `4LP+LK` | 後ろ投げ(`throw_back` id382 投げ) | フライングバスタードロップ(`flying_buster_drop` id384 投げ) |
| 95 | guile | `5/6LP+LK` | 前投げ(`throw_forward` id381 投げ) | フライングメイヤー(`flying_mare` id383 投げ) |
| 96 | guile | `6HP` | スピニングバックナックル(`spinning_back_knuckle` id388 特殊技) | 強ソニッククロス(`sonic_cross_heavy` id415 必殺技・派生) ／ 【ジャスト】強ソニッククロス(`sonic_cross_perfect_heavy` id416 必殺技・派生) |
| 97 | guile | `6LP` | 弱ソニッククロス(`sonic_cross_light` id411 必殺技・派生) | 【ジャスト】弱ソニッククロス(`sonic_cross_perfect_light` id412 必殺技・派生) |
| 98 | guile | `6MP` | フルブレットマグナム(`full_bullet_magnum` id386 特殊技) | 中ソニッククロス(`sonic_cross_medium` id413 必殺技・派生) ／ 【ジャスト】中ソニッククロス(`sonic_cross_perfect_medium` id414 必殺技・派生) |
| 99 | guile | `[2]8HK` | 強サマーソルトキック(`somersault_kick_heavy` id404 必殺技) | 【ジャスト】強サマーソルトキック(`somersault_kick_perfect_heavy` id405 必殺技・派生) |
| 100 | guile | `[2]8LK` | 弱サマーソルトキック(`somersault_kick_light` id400 必殺技) | 【ジャスト】弱サマーソルトキック(`somersault_kick_perfect_light` id401 必殺技・派生) |
| 101 | guile | `[2]8MK` | 中サマーソルトキック(`somersault_kick_medium` id402 必殺技) | 【ジャスト】中サマーソルトキック(`somersault_kick_perfect_medium` id403 必殺技・派生) |
| 102 | guile | `[4]6HP` | 強ソニックブーム(`sonic_boom_heavy` id397 必殺技) | 【ジャスト】強ソニックブーム(`sonic_boom_perfect_heavy` id398 必殺技・派生) |
| 103 | guile | `[4]6LP` | 弱ソニックブーム(`sonic_boom_light` id393 必殺技) | 【ジャスト】弱ソニックブーム(`sonic_boom_perfect_light` id394 必殺技・派生) |
| 104 | guile | `[4]6MP` | 中ソニックブーム(`sonic_boom_medium` id395 必殺技) | 【ジャスト】中ソニックブーム(`sonic_boom_perfect_medium` id396 必殺技・派生) |
| 105 | ingrid | `214214P(hold) (SA2)` | SA2 サンオーダー(Lv2)(`sa2_order_of_the_sun_lv2` id598 SA) | SA2 サンオーダー(Lv3)(`sa2_order_of_the_sun_lv3` id599 SA) |
| 106 | ingrid | `214HP` | サンフレア(Lv2)(`sun_flare_lv2` id566 必殺技) | ソーラーフレア(Lv2)（前方）(`solar_burst_lv2_forward` id582 必殺技) ／ ソーラーフレア(Lv2)（垂直）(`solar_burst_lv2_neutral` id581 必殺技) ／ ソーラーフレア(Lv3)（前方）(`solar_burst_lv3_forward` id584 必殺技) ／ ソーラーフレア(Lv3)（垂直）(`solar_burst_lv3_neutral` id583 必殺技) ／ サンフレア(Lv3)(`sun_flare_lv3` id567 必殺技) |
| 107 | ingrid | `214LP` | 弱サンフレア(`sun_flare_light` id564 必殺技) | 弱ソーラーフレア（前方）(`solar_burst_light_forward` id578 必殺技) ／ 弱ソーラーフレア（垂直）(`solar_burst_light_neutral` id577 必殺技) |
| 108 | ingrid | `214MP\|214HP` | サンフレア(Lv1)(`sun_flare_lv1` id565 必殺技) | ソーラーフレア(Lv1)（前方）(`solar_burst_lv1_forward` id580 必殺技) ／ ソーラーフレア(Lv1)（垂直）(`solar_burst_lv1_neutral` id579 必殺技) |
| 109 | ingrid | `214P+P` | ODサンフレア(Lv1)(`sun_flare_lv1_od` id568 必殺技) | ODソーラーフレア(Lv1)（前方）(`solar_burst_lv1_forward_od` id572 必殺技) ／ ODソーラーフレア(Lv1)（垂直）(`solar_burst_lv1_neutral_od` id571 必殺技) ／ ODソーラーフレア(Lv2)（前方）(`solar_burst_lv2_forward_od` id574 必殺技) ／ ODソーラーフレア(Lv2)（垂直）(`solar_burst_lv2_neutral_od` id573 必殺技) ／ ODソーラーフレア(Lv3)（前方）(`solar_burst_lv3_forward_od` id576 必殺技) ／ ODソーラーフレア(Lv3)（垂直）(`solar_burst_lv3_neutral_od` id575 必殺技) ／ ODサンフレア(Lv2)(`sun_flare_lv2_od` id569 必殺技) ／ ODサンフレア(Lv3)(`sun_flare_lv3_od` id570 必殺技) |
| 110 | ingrid | `236236K(hold) (SA1)` | SA1 サンシャイン(Lv2)(`sa1_shining_sun_lv2` id595 SA) | SA1 サンシャイン(Lv3)(`sa1_shining_sun_lv3` id596 SA) |
| 111 | jamie | `22P` | 魔身（酔い+1）(`the_devil_inside` id1483 必殺技) | 魔身(酔い+1 / 酔いLv4到達)(`the_devil_inside_reach_drink_lv4` id1487 必殺技・派生) ／ 魔身（酔い+2）(`the_devil_inside_up2` id1484 必殺技・派生) ／ 魔身(酔い+2 / 酔いLv4到達)(`the_devil_inside_up2_reach_drink_lv4` id1488 必殺技・派生) ／ 魔身（酔い+3）(`the_devil_inside_up3` id1485 必殺技・派生) ／ 魔身(酔い+3 / 酔いLv4到達)(`the_devil_inside_up3_reach_drink_lv4` id1489 必殺技・派生) ／ 魔身（酔い+4）(`the_devil_inside_up4` id1486 必殺技・派生) |
| 112 | jamie | `236HP` | 強流酔拳(単発)(`freeflow_strikes_1hit_heavy` id1492 必殺技・派生) | [酔いレベル4]強流酔拳(単発)(`drink_level_4_freeflow_strikes_1hit_heavy` id1532 必殺技・派生) |
| 113 | jamie | `236HP>6P` | 強流酔拳(2発止め)(`freeflow_strikes_2hits_heavy` id1496 必殺技・派生) | [酔いレベル4]強流酔拳(2発止め)(`drink_level_4_freeflow_strikes_2hits_heavy` id1536 必殺技・派生) |
| 114 | jamie | `236HP>6P>6P` | 強流酔拳(`freeflow_strikes_heavy` id1500 必殺技・派生) | [酔いレベル4]強流酔拳(`drink_level_4_freeflow_strikes_heavy` id1540 必殺技・派生) |
| 115 | jamie | `236LP` | 弱流酔拳(単発)(`freeflow_strikes_1hit_light` id1490 必殺技・派生) | [酔いレベル4]弱流酔拳(単発)(`drink_level_4_freeflow_strikes_1hit_light` id1530 必殺技・派生) |
| 116 | jamie | `236LP>6P` | 弱流酔拳(2発止め)(`freeflow_strikes_2hits_light` id1494 必殺技・派生) | 弱[酔いレベル4]流酔拳(2発止め)(`drink_level_4_freeflow_strikes_2hits_light` id1534 必殺技・派生) |
| 117 | jamie | `236LP>6P>6P` | 弱流酔拳(`freeflow_strikes_light` id1498 必殺技・派生) | [酔いレベル4]弱流酔拳(`drink_level_4_freeflow_strikes_light` id1538 必殺技・派生) |
| 118 | jamie | `236MP` | 中流酔拳(単発)(`freeflow_strikes_1hit_medium` id1491 必殺技・派生) | [酔いレベル4]中流酔拳(単発)(`drink_level_4_freeflow_strikes_1hit_medium` id1531 必殺技・派生) |
| 119 | jamie | `236MP>6P` | 中流酔拳(2発止め)(`freeflow_strikes_2hits_medium` id1495 必殺技・派生) | [酔いレベル4]中流酔拳(2発止め)(`drink_level_4_freeflow_strikes_2hits_medium` id1535 必殺技・派生) |
| 120 | jamie | `236MP>6P>6P` | 中流酔拳(`freeflow_strikes_medium` id1499 必殺技・派生) | [酔いレベル4]中流酔拳(`drink_level_4_freeflow_strikes_medium` id1539 必殺技・派生) |
| 121 | jamie | `236P+P` | OD流酔拳(単発)(`freeflow_strikes_1hit_od` id1493 必殺技・派生) | [酔いレベル4]OD流酔拳(単発)(`drink_level_4_freeflow_strikes_1hit_od` id1533 必殺技・派生) |
| 122 | jamie | `236P+P>6P` | OD流酔拳(2発止め)(`freeflow_strikes_2hits_od` id1497 必殺技・派生) | [酔いレベル4]OD流酔拳(2発止め)(`drink_level_4_freeflow_strikes_2hits_od` id1537 必殺技・派生) |
| 123 | jamie | `236P+P>6P>6P` | OD流酔拳(`freeflow_strikes_od` id1501 必殺技・派生) | [酔いレベル4]OD流酔拳(`drink_level_4_freeflow_strikes_od` id1541 必殺技・派生) |
| 124 | jamie | `2HK>HK>P` | 幻酔舞(飲酒)(`phantom_sway` id1467 TC・派生) | 幻酔舞(飲酒 / 酔いLv4到達)(`phantom_sway_drink_and_reach_drink_lv4` id1468 TC・派生) |
| 125 | jamie | `4HP` | 仙姑肘(`hermits_elbow` id1475 特殊技) | [酔いレベル3]仙姑肘(`drink_level_3_hermits_elbow` id1476 特殊技・派生) |
| 126 | jamie | `5/6LP+LK>2LP` | 前投げ(飲酒)(`forward_throw_drink` id1461 投げ・派生) | 前投げ(飲酒 / 酔いLv4到達)(`forward_throw_reach_drink_lv4` id1462 投げ・派生) |
| 127 | jamie | `6HK` | 旋影脚(`senei_kick` id1477 特殊技) | [酔いレベル4]旋影脚(`drink_level_4_senei_kick` id1478 特殊技・派生) |
| 128 | jamie | `6HK>4HK>P` | [酔いレベル4]乱酔旋(3段目/即時)(`drink_level_4_ransui_haze_3_immediate` id1482 TC・派生) | [酔いレベル4]乱酔旋(3段目/ディレイ)(`drink_level_4_ransui_haze_3_delay` id1546 TC・派生) ／ [酔いレベル4]乱酔旋（3段目/後退飲酒）(`drink_level_4_ransui_haze_3_drink_while_retreating` id1547 TC・派生) |
| 129 | jamie | `6MK>MK>P` | 円月脚(飲酒)(`full_moon_kick` id1472 TC・派生) | 円月脚(飲酒 / 酔いLv4到達)(`full_moon_kick_drink_and_reach_drink_lv4` id1473 TC・派生) |
| 130 | jp | `214HP` | 強ヴィーハト(`departure_heavy` id1796 必殺技) | ヴィーハト・チェーニ(`departure_shadow` id1801 必殺技・派生) |
| 131 | juri | `214K+K` | OD風破刃(`fuhajin_od` id745 必殺技) | OD疾空閃(`shiku_sen_od` id759 必殺技) |
| 132 | juri | `236236K (SA1)` | SA1 殺界風破斬(`sa1_sakkai_fuhazan` id763 SA) | [風破]SA1 殺界風破斬(`fuha_sa1_sakkai_fuhazan` id764 SA・派生) |
| 133 | juri | `236HK` | 五黄殺(`go_ohsatsu` id753 必殺技) | [風破]五黄殺(`fuha_go_ohsatsu` id754 必殺技・派生) |
| 134 | juri | `236LK` | 歳破衝(`saihasho` id747 必殺技) | [風破]歳破衝(`fuha_saihasho` id748 必殺技・派生) |
| 135 | juri | `236MK` | 暗剣殺(`ankensatsu` id750 必殺技) | [風破]暗剣殺(`fuha_ankensatsu` id751 必殺技・派生) |
| 136 | juri | `K` | OD死連閃(`shiren_sen_od` id761 必殺技・派生) | 死連閃(`shiren_sen` id762 必殺技・派生) |
| 137 | ken | `214K` | 空中竜巻旋風脚(`aerial_tatsumaki_senpu_kyaku` id827 必殺技) | [奮迅脚]竜巻旋風脚(`quick_dash_tatsumaki_senpu_kyaku` id826 必殺技・派生) |
| 138 | ken | `214K+K` | OD竜巻旋風脚(`tatsumaki_senpu_kyaku_od` id825 必殺技) | OD空中竜巻旋風脚(`aerial_tatsumaki_senpu_kyaku_od` id828 必殺技) |
| 139 | ken | `6HK` | OD閃火脚(`senka_snap_kick_od` id842 必殺技・派生) | 閃火脚(`senka_snap_kick` id843 必殺技・派生) |
| 140 | ken | `6K` | 火砕蹴(OD風鎌蹴り派生)(`kasai_thrust_kick` id844 必殺技・派生) | 火砕蹴(OD轟雷落とし派生)(`kasai_thrust_kick_during_od_gorai_axe_kick` id845 必殺技・派生) ／ 火砕蹴(OD閃火脚派生)(`kasai_thrust_kick_during_od_senka_snap_kick` id846 必殺技・派生) |
| 141 | ken | `6LK` | OD風鎌蹴り(`kazekama_shin_kick_od` id838 必殺技・派生) | 風鎌蹴り(`kazekama_shin_kick` id839 必殺技・派生) |
| 142 | ken | `6MK` | OD轟雷落とし(`gorai_axe_kick_od` id840 必殺技・派生) | 轟雷落とし(`gorai_axe_kick` id841 必殺技・派生) |
| 143 | ken | `HK` | 垂直ジャンプ強K(`neutral_jumping_heavy_kick` id804 通常技) | 踏み込み前蹴り(`forward_step_kick` id812 特殊技・派生) |
| 144 | kimberly | `214214P (SA2)` | SA2 武神天翔亢竜(`sa2_bushin_scramble` id687 SA) | SA2 空中武神天翔亢竜(`sa2_soaring_bushin_scramble` id688 SA) |
| 145 | kimberly | `214K+K` | OD武神旋風脚(`bushin_senpukyaku_od` id650 必殺技) | OD空中武神旋風脚(`aerial_bushin_senpukyaku_od` id651 必殺技) |
| 146 | kimberly | `236P+P` | OD流転一文字(`vagabond_edge_od` id672 必殺技) | OD荒鵺捻り(`nue_twister_od` id683 必殺技) |
| 147 | kimberly | `2MP` | しゃがみ中P(`crouching_medium_punch` id626 通常技) | 肘落とし(`elbow_drop` id646 特殊技) |
| 148 | kimberly | `HK` | OD首狩り(`neck_hunter_od` id661 必殺技・派生) | 首狩り(`neck_hunter` id662 必殺技・派生) |
| 149 | kimberly | `K` | OD武神鉾刃脚(`bushin_hojin_kick_od` id667 必殺技・派生) | 武神鉾刃脚(`bushin_hojin_kick` id668 必殺技・派生) |
| 150 | kimberly | `LK` | OD胴刎ね(`torso_cleaver_od` id657 必殺技・派生) | 胴刎ね(`torso_cleaver` id658 必殺技・派生) |
| 151 | kimberly | `MK` | OD影すくい(`shadow_slide_od` id659 必殺技・派生) | 影すくい(`shadow_slide` id660 必殺技・派生) |
| 152 | kimberly | `P` | OD急停止(`emergency_stop_od` id655 必殺技・派生) | 武神イズナ落とし(`bushin_izuna_otoshi` id666 必殺技・派生) ／ OD武神イズナ落とし(`bushin_izuna_otoshi_od` id665 必殺技・派生) ／ 急停止(`emergency_stop` id656 必殺技・派生) |
| 153 | lily | `236236K (SA2)` | SA2 サンダーバード(`sa2_thunderbird` id503 SA) | SA2 スカイサンダーバード(`sa2_soaring_thunderbird` id505 SA) ／ SA2 [風纏い]スカイサンダーバード(`windclad_sa2_soaring_thunderbird` id506 SA・派生) ／ SA2 [風纏い]サンダーバード(`windclad_sa2_thunderbird` id504 SA・派生) |
| 154 | lily | `236HK` | 強コンドルスパイア(`condor_spire_heavy` id480 必殺技) | [風纏い]強コンドルスパイア(`windclad_heavy_condor_spire` id481 必殺技・派生) |
| 155 | lily | `236K+K` | ODコンドルスパイア(`condor_spire_od` id482 必殺技) | [風纏い]ODコンドルスパイア(`windclad_od_condor_spire` id483 必殺技・派生) |
| 156 | lily | `236LK` | 弱コンドルスパイア(`condor_spire_light` id476 必殺技) | [風纏い]弱コンドルスパイア(`windclad_light_condor_spire` id477 必殺技・派生) |
| 157 | lily | `236MK` | 中コンドルスパイア(`condor_spire_medium` id478 必殺技) | [風纏い]中コンドルスパイア(`windclad_medium_condor_spire` id479 必殺技・派生) |
| 158 | lily | `2HP` | しゃがみ強P(`crouching_heavy_punch` id456 通常技) | グレートスピン(`great_spin` id470 特殊技) |
| 159 | lily | `623HP` | 強トマホークバスター(`tomahawk_buster_heavy` id488 必殺技) | [風纏い]強トマホークバスター(`windclad_heavy_tomahawk_buster` id489 必殺技・派生) |
| 160 | lily | `623LP` | 弱トマホークバスター(`tomahawk_buster_light` id484 必殺技) | [風纏い]弱トマホークバスター(`windclad_light_tomahawk_buster` id485 必殺技・派生) |
| 161 | lily | `623MP` | 中トマホークバスター(`tomahawk_buster_medium` id486 必殺技) | [風纏い]中トマホークバスター(`windclad_medium_tomahawk_buster` id487 必殺技・派生) |
| 162 | lily | `623P+P` | ODトマホークバスター(`tomahawk_buster_od` id490 必殺技) | [風纏い]ODトマホークバスター(`windclad_od_tomahawk_buster` id491 必殺技・派生) |
| 163 | lily | `P+P` | コンドルダイブ(`condor_dive` id493 必殺技) | [風纏い]コンドルダイブ(`windclad_condor_dive` id495 必殺技・派生) |
| 164 | lily | `P+P+P` | ODコンドルダイブ(`condor_dive_od` id492 必殺技) | [風纏い]ODコンドルダイブ(`windclad_od_condor_dive` id494 必殺技・派生) |
| 165 | luke | `214HP(hold)` | 【ホールド】強フラッシュナックル(ホールド)(`flash_knuckle_holding_heavy` id1606 必殺技) | 【ジャスト】強フラッシュナックル(`flash_knuckle_perfect_heavy` id1607 必殺技・派生) |
| 166 | luke | `214LP(hold)` | 【ホールド】弱フラッシュナックル(`flash_knuckle_holding_light` id1600 必殺技) | 【ジャスト】弱フラッシュナックル(`flash_knuckle_perfect_light` id1601 必殺技・派生) |
| 167 | luke | `214MP(hold)` | 【ホールド】中フラッシュナックル(`flash_knuckle_holding_medium` id1603 必殺技) | 【ジャスト】中フラッシュナックル(`flash_knuckle_perfect_medium` id1604 必殺技・派生) |
| 168 | luke | `214P+P` | ODフラッシュナックル(`flash_knuckle_od` id1608 必殺技) | ODエアフラッシュナックル(`aerial_flash_knuckle_od` id1610 必殺技) |
| 169 | luke | `K` | ODインパラー(`impaler_od` id1617 必殺技・派生) | インパラー(`impaler` id1618 必殺技・派生) |
| 170 | luke | `P` | ODノーチェイサー(`no_chaser_od` id1615 必殺技・派生) | ノーチェイサー(`no_chaser` id1616 必殺技・派生) |
| 171 | luke | `P+P` | フェイタルショット(`fatal_shot` id1598 必殺技・派生) | DDT(`ddt` id1609 必殺技・派生) ／ スラムダンク(`slam_dunk` id1623 必殺技・派生) |
| 172 | m_bison | `214HP` | 強バックフィストコンボ(`backfist_combo_heavy` id1303 必殺技) | [サイコマイン付着中]強バックフィストコンボ(`mine_set_heavy_backfist_combo` id1304 必殺技・派生) |
| 173 | m_bison | `214LP` | 弱バックフィストコンボ(`backfist_combo_light` id1299 必殺技) | [サイコマイン付着中]弱バックフィストコンボ(`mine_set_light_backfist_combo` id1300 必殺技・派生) |
| 174 | m_bison | `214MP` | 中バックフィストコンボ(`backfist_combo_medium` id1301 必殺技) | [サイコマイン付着中]中バックフィストコンボ(`mine_set_medium_backfist_combo` id1302 必殺技・派生) |
| 175 | m_bison | `214P+P` | ODバックフィストコンボ(`backfist_combo_od` id1305 必殺技) | [サイコマイン付着中]ODバックフィストコンボ(`mine_set_od_backfist_combo` id1306 必殺技・派生) |
| 176 | m_bison | `P` | サマーソルトスカルダイバー(`somersault_skull_diver` id1313 必殺技・派生) | デビルリバース(`devil_reverse` id1316 必殺技・派生) ／ [サイコマイン付着中]デビルリバース(`mine_set_devil_reverse` id1317 必殺技・派生) |
| 177 | m_bison | `P+P\|P` | ODデビルリバース(`devil_reverse_od` id1314 必殺技・派生) | [サイコマイン付着中]ODデビルリバース(`mine_set_od_devil_reverse` id1315 必殺技・派生) |
| 178 | m_bison | `[4]6HP` | 強サイコクラッシャーアタック(`psycho_crusher_attack_heavy` id1291 必殺技) | [サイコマイン付着中]強サイコクラッシャーアタック(`mine_set_heavy_psycho_crusher_attack` id1292 必殺技・派生) |
| 179 | m_bison | `[4]6LP` | 弱サイコクラッシャーアタック(`psycho_crusher_attack_light` id1287 必殺技) | [サイコマイン付着中]弱サイコクラッシャーアタック(`mine_set_light_psycho_crusher_attack` id1288 必殺技・派生) |
| 180 | m_bison | `[4]6MP` | 中サイコクラッシャーアタック(`psycho_crusher_attack_medium` id1289 必殺技) | [サイコマイン付着中]中サイコクラッシャーアタック(`mine_set_medium_psycho_crusher_attack` id1290 必殺技・派生) |
| 181 | m_bison | `[4]6P+P` | ODサイコクラッシャーアタック(`psycho_crusher_attack_od` id1293 必殺技) | [サイコマイン付着中]ODサイコクラッシャーアタック(`mine_set_od_psycho_crusher_attack` id1294 必殺技・派生) |
| 182 | mai | `214HP` | 強龍炎舞(`ryuuenbu_heavy` id916 必殺技) | [焔版]強龍炎舞(`flame_heavy_ryuuenbu` id917 必殺技・派生) |
| 183 | mai | `214LP` | 弱龍炎舞(`ryuuenbu_light` id912 必殺技) | [焔版]弱龍炎舞(`flame_light_ryuuenbu` id913 必殺技・派生) |
| 184 | mai | `214MP` | 中龍炎舞(`ryuuenbu_medium` id914 必殺技) | [焔版]中龍炎舞(`flame_medium_ryuuenbu` id915 必殺技・派生) |
| 185 | mai | `214P` | ムササビの舞(`musasabi_no_mai` id937 必殺技・派生) | [焔版]ムササビの舞(`flame_musasabi_no_mai` id939 必殺技・派生) |
| 186 | mai | `214P+P` | OD龍炎舞(`ryuuenbu_od` id918 必殺技) | [焔版]ODムササビの舞(`flame_od_musasabi_no_mai` id938 必殺技・派生) ／ [焔版]OD龍炎舞(`flame_od_ryuuenbu` id919 必殺技・派生) ／ ODムササビの舞(`musasabi_no_mai_od` id936 必殺技・派生) |
| 187 | mai | `236236K (SA2)` | SA2 超必殺忍蜂(`sa2_chou_hissatsu_shinobi_bachi` id942 SA) | [焔版]SA2 空中超必殺忍蜂(`flame_sa2_air_chou_hissatsu_shinobi_bachi` id945 SA・派生) ／ [焔版]SA2 超必殺忍蜂(`flame_sa2_chou_hissatsu_shinobi_bachi` id943 SA・派生) ／ SA2 空中超必殺忍蜂(`sa2_air_chou_hissatsu_shinobi_bachi` id944 SA) |
| 188 | mai | `236236P (SA1)` | SA1 陽炎の舞(`sa1_kagerou_no_mai` id940 SA) | [焔版]SA1 陽炎の舞(`flame_sa1_kagerou_no_mai` id941 SA・派生) |
| 189 | mai | `236HK` | 強必殺忍蜂(`hissatsu_shinobi_bachi_heavy` id924 必殺技) | [焔版]強必殺忍蜂(`flame_heavy_hissatsu_shinobi_bachi` id925 必殺技・派生) |
| 190 | mai | `236HP` | 強花蝶扇(`kachousen_heavy` id902 必殺技) | [焔版]強花蝶扇(`flame_heavy_kachousen` id904 必殺技・派生) |
| 191 | mai | `236HP(hold)` | 強花蝶扇（ホールド）(`kachousen_holding_heavy` id903 必殺技) | [焔版]強花蝶扇（ホールド）(`flame_heavy_kachousen_holding` id905 必殺技・派生) |
| 192 | mai | `236K+K` | OD必殺忍蜂(`hissatsu_shinobi_bachi_od` id926 必殺技) | [焔版]OD必殺忍蜂(`flame_od_hissatsu_shinobi_bachi` id927 必殺技・派生) |
| 193 | mai | `236LK` | 弱必殺忍蜂(`hissatsu_shinobi_bachi_light` id920 必殺技) | [焔版]弱必殺忍蜂(`flame_light_hissatsu_shinobi_bachi` id921 必殺技・派生) |
| 194 | mai | `236LP` | 弱花蝶扇(`kachousen_light` id894 必殺技) | [焔版]弱花蝶扇(`flame_light_kachousen` id896 必殺技・派生) |
| 195 | mai | `236LP(hold)` | 弱花蝶扇（ホールド）(`kachousen_holding_light` id895 必殺技) | [焔版]弱花蝶扇（ホールド）(`flame_light_kachousen_holding` id897 必殺技・派生) |
| 196 | mai | `236MK` | 中必殺忍蜂(`hissatsu_shinobi_bachi_medium` id922 必殺技) | [焔版]中必殺忍蜂(`flame_medium_hissatsu_shinobi_bachi` id923 必殺技・派生) |
| 197 | mai | `236MP` | 中花蝶扇(`kachousen_medium` id898 必殺技) | [焔版]中花蝶扇(`flame_medium_kachousen` id900 必殺技・派生) |
| 198 | mai | `236MP(hold)` | 中花蝶扇（ホールド）(`kachousen_holding_medium` id899 必殺技) | [焔版]中花蝶扇（ホールド）(`flame_medium_kachousen_holding` id901 必殺技・派生) |
| 199 | mai | `236P+P` | OD花蝶扇(`kachousen_od` id906 必殺技) | [焔版]OD花蝶扇(`flame_od_kachousen` id908 必殺技・派生) |
| 200 | mai | `236P+P(hold)` | OD花蝶扇（ホールド）(`kachousen_holding_od` id907 必殺技) | [焔版]OD花蝶扇（ホールド）(`flame_od_kachousen_holding` id909 必殺技・派生) |
| 201 | mai | `623HK` | 強飛翔龍炎陣(`hishou_ryuuenjin_heavy` id932 必殺技) | [焔版]強飛翔龍炎陣(`flame_heavy_hishou_ryuuenjin` id933 必殺技・派生) |
| 202 | mai | `623K+K` | OD飛翔龍炎陣(`hishou_ryuuenjin_od` id934 必殺技) | [焔版]OD飛翔龍炎陣(`flame_od_hishou_ryuuenjin` id935 必殺技・派生) |
| 203 | mai | `623LK` | 弱飛翔龍炎陣(`hishou_ryuuenjin_light` id928 必殺技) | [焔版]弱飛翔龍炎陣(`flame_light_hishou_ryuuenjin` id929 必殺技・派生) |
| 204 | mai | `623MK` | 中飛翔龍炎陣(`hishou_ryuuenjin_medium` id930 必殺技) | [焔版]中飛翔龍炎陣(`flame_medium_hishou_ryuuenjin` id931 必殺技・派生) |
| 205 | mai | `6P` | 乱れ花蝶扇(`midare_kachousen` id910 必殺技・派生) | [焔版]乱れ花蝶扇(`flame_midare_kachousen` id911 必殺技・派生) |
| 206 | marisa | `236236P (SA1)` | SA1 マリーザジャベリン(`sa1_javelin_of_marisa` id1727 SA) | SA1 マリーザジャベリン(当身)(`sa1_javelin_of_marisa_counterattack` id1729 SA・派生) |
| 207 | marisa | `2HP` | しゃがみ強P(`crouching_heavy_punch` id1662 通常技) | カエルムアーク(`caelum_arc` id1678 特殊技) |
| 208 | marisa | `2HP(hold)` | 【ホールド】しゃがみ強P(`crouching_heavy_punch_holding` id1663 通常技) | 【ホールド】カエルムアーク(`caelum_arc_holding` id1679 特殊技) |
| 209 | marisa | `HK(hold)` | 【ホールド】立ち強K(`standing_heavy_kick_holding` id1657 通常技) | 【ホールド】ジャンプ強K(`jumping_heavy_kick_holding` id1673 通常技) |
| 210 | marisa | `HP(hold)` | 【ホールド】立ち強P(`standing_heavy_punch_holding` id1655 通常技) | 【ホールド】ジャンプ強P(`jumping_heavy_punch_holding` id1671 通常技) |
| 211 | marisa | `MP>MP` | ミドルワンツー(`medium_two_hitter` id1734 TC・派生) | ヴォラーレコンボ(`volare_combo` id1736 TC・派生) |
| 212 | rashid | `214HK` | 強イーグル・スパイク(`eagle_spike_heavy` id1393 必殺技) | 強アラビアン・スカイハイ(`arabian_skyhigh_heavy` id1417 必殺技) ／ 【強化】強イーグル・スパイク(`buffed_heavy_eagle_spike` id1394 必殺技・派生) |
| 213 | rashid | `214K+K` | ODイーグル・スパイク(`eagle_spike_od` id1395 必殺技) | ODアラビアン・スカイハイ(`arabian_skyhigh_od` id1418 必殺技) ／ 【強化】ODイーグル・スパイク(`buffed_od_eagle_spike` id1396 必殺技・派生) |
| 214 | rashid | `214LK` | 弱イーグル・スパイク(`eagle_spike_light` id1389 必殺技) | 弱アラビアン・スカイハイ(`arabian_skyhigh_light` id1415 必殺技) ／ 【強化】弱イーグル・スパイク(`buffed_light_eagle_spike` id1390 必殺技・派生) |
| 215 | rashid | `214MK` | 中イーグル・スパイク(`eagle_spike_medium` id1391 必殺技) | 中アラビアン・スカイハイ(`arabian_skyhigh_medium` id1416 必殺技) ／ 【強化】中イーグル・スパイク(`buffed_medium_eagle_spike` id1392 必殺技・派生) |
| 216 | rashid | `236HK(hold)` | 【ホールド】強ワールウインド・ショット(`whirlwind_shot_holding_heavy` id1404 必殺技) | 【最大ホールド】強ワールウインド・ショット(`whirlwind_shot_max_holding_heavy` id1405 必殺技) |
| 217 | rashid | `236HP` | 強スピニング・ミキサー(`spinning_mixer_heavy` id1385 必殺技) | 【強化】強スピニング・ミキサー(`buffed_heavy_spinning_mixer` id1386 必殺技・派生) |
| 218 | rashid | `236LK(hold)` | 【ホールド】弱ワールウインド・ショット(`whirlwind_shot_holding_light` id1398 必殺技) | 【最大ホールド】弱ワールウインド・ショット(`whirlwind_shot_max_holding_light` id1399 必殺技) |
| 219 | rashid | `236LP` | 弱スピニング・ミキサー(`spinning_mixer_light` id1381 必殺技) | 【強化】弱スピニング・ミキサー(`buffed_light_spinning_mixer` id1382 必殺技・派生) |
| 220 | rashid | `236MK(hold)` | 【ホールド】中ワールウインド・ショット(`whirlwind_shot_holding_medium` id1401 必殺技) | 【最大ホールド】中ワールウインド・ショット(`whirlwind_shot_max_holding_medium` id1402 必殺技) |
| 221 | rashid | `236MP` | 中スピニング・ミキサー(`spinning_mixer_medium` id1383 必殺技) | 【強化】中スピニング・ミキサー(`buffed_medium_spinning_mixer` id1384 必殺技・派生) |
| 222 | rashid | `236P+P` | ODスピニング・ミキサー(`spinning_mixer_od` id1387 必殺技) | 【強化】ODスピニング・ミキサー(`buffed_od_spinning_mixer` id1388 必殺技・派生) |
| 223 | rashid | `2HP` | しゃがみ強P(`crouching_heavy_punch` id1351 通常技) | ブリッツストライク(`blitz_strike` id1376 特殊技) |
| 224 | rashid | `6K` | テンペスト・ムーン(`tempest_moon` id1371 特殊技・派生) | 【強化】テンペスト・ムーン(`buffed_tempest_moon` id1372 特殊技・派生) ／ アサルト・ロール(`rolling_assault` id1413 必殺技・派生) |
| 225 | ryu | `214214P (SA2)` | SA2 真波掌撃(Lv1)(`sa2_shin_hashogeki_lv1` id1099 SA) | [電刃錬気]SA2 真波掌撃(Lv1)(`denjin_charge_sa2_shin_hashogeki_lv1` id1102 SA・派生) ／ [電刃錬気]SA2 真波掌撃(Lv2)(`denjin_charge_sa2_shin_hashogeki_lv2` id1103 SA・派生) ／ [電刃錬気]SA2 真波掌撃(Lv3)(`denjin_charge_sa2_shin_hashogeki_lv3` id1104 SA・派生) ／ SA2 真波掌撃(Lv2)(`sa2_shin_hashogeki_lv2` id1100 SA) ／ SA2 真波掌撃(Lv3)(`sa2_shin_hashogeki_lv3` id1101 SA) |
| 226 | ryu | `214K+K` | OD竜巻旋風脚(`tatsumaki_senpu_kyaku_od` id1083 必殺技) | OD空中竜巻旋風脚(`aerial_tatsumaki_senpu_kyaku_od` id1084 必殺技) |
| 227 | ryu | `214P+P` | OD波掌撃(`hashogeki_od` id1094 必殺技) | [電刃錬気]OD波掌撃(`denjin_charge_od_hashogeki` id1095 必殺技・派生) |
| 228 | ryu | `236236P (SA1)` | SA1 真空波動拳(`sa1_shinku_hadoken` id1097 SA) | [電刃錬気]SA1 真空波動拳(`denjin_charge_sa1_shinku_hadoken` id1098 SA・派生) |
| 229 | ryu | `236P+P` | OD波動拳(`hadoken_od` id1074 必殺技) | [電刃錬気]OD波動拳(`denjin_charge_od_hadoken` id1075 必殺技・派生) |
| 230 | sagat | `6HK` | ステップハイキック(`high_step_kick` id2883 特殊技) | タイガーノヴァ(`nova_tiger` id2911 必殺技・派生) ／ ODタイガーノヴァ(`nova_tiger_od` id2910 必殺技・派生) |
| 231 | sagat | `6LK` | ステップローキック(`low_step_kick` id2882 特殊技) | タイガーマイト(`mighty_tiger` id2907 必殺技・派生) ／ ODタイガーマイト(`mighty_tiger_od` id2906 必殺技・派生) |
| 232 | sagat | `6MK` | ODタイガーグリード(`greedy_tiger_od` id2908 必殺技・派生) | タイガーグリード(`greedy_tiger` id2909 必殺技・派生) |
| 233 | terry | `P+P (SA2)` | SA2 ツインゲイザー(`sa2_twin_geyser` id333 SA・派生) | SA2 トリプルゲイザー(`sa2_triple_geyser` id334 SA・派生) |
| 234 | yasmine | `236HP>6P` | 強アロン(`alon_heavy` id2970 必殺技・派生) | 【バヤニ】強アロン(`bayani_heavy_alon` id2974 必殺技・派生) |
| 235 | yasmine | `236LP>6P` | 弱アロン(`alon_light` id2968 必殺技・派生) | 【バヤニ】弱アロン(`bayani_light_alon` id2972 必殺技・派生) |
| 236 | yasmine | `236MP>6P` | 中アロン(`alon_medium` id2969 必殺技・派生) | 【バヤニ】中アロン(`bayani_medium_alon` id2973 必殺技・派生) |
| 237 | yasmine | `236P+P>6P` | ODアロン(`alon_od` id2971 必殺技・派生) | 【バヤニ】ODアロン(`bayani_od_alon` id2975 必殺技・派生) |
| 238 | yasmine | `K` | 弱クロッグ(`kulog_light` id2988 必殺技・派生) | 強クロッグ(`kulog_heavy` id2990 必殺技・派生) ／ 中クロッグ(`kulog_medium` id2989 必殺技・派生) |
| 239 | yasmine | `P` | 弱ウラン(`ulan_light` id2984 必殺技・派生) | 強ウラン(`ulan_heavy` id2986 必殺技・派生) ／ 中ウラン(`ulan_medium` id2985 必殺技・派生) |
| 240 | zangief | `236236P (SA2)` | SA2 サイクロンラリアット(前)(`sa2_cyclone_lariat_forward` id1011 SA) | SA2 サイクロンラリアット(後ろ)(`sa2_cyclone_lariat_back` id1012 SA・派生) ／ SA2 サイクロンラリアット(ホールド)(`sa2_cyclone_lariat_holding` id1013 SA・派生) |
| 241 | zangief | `2HP` | しゃがみ強P(`crouching_heavy_punch` id973 通常技) | フライングボディプレス(`flying_body_press` id995 特殊技) |
| 242 | zangief | `63214K` | ロシアンスープレックス(`russian_suplex` id1005 必殺技) | シベリアンエクスプレス(`siberian_express` id1007 必殺技) |
| 243 | zangief | `63214K+K` | ODロシアンスープレックス(`russian_suplex_od` id1006 必殺技) | ODシベリアンエクスプレス(`siberian_express_od` id1008 必殺技) |

### 2-2 srk(229 組)

| # | キャラ | 表記 | 残る技 | 落ちる技 |
|---|---|---|---|---|
| 1 | aki | `236HK` | 強蛇軽功(`snake_step_heavy` id1983 必殺技) | 強蛇軽功(裏回り)(`snake_step_side_switch_heavy` id1984 必殺技・派生) |
| 2 | aki | `236K+K` | OD蛇軽功(`snake_step_od` id1985 必殺技) | OD蛇軽功(裏回り)(`snake_step_side_switch_od` id1986 必殺技・派生) |
| 3 | aki | `6P` | OD紫煙追(`nightshade_chaser_od` id1969 必殺技・派生) | 紫煙追(`nightshade_chaser` id1970 必殺技・派生) |
| 4 | akuma | `214K` | 空中竜巻斬空脚(`aerial_tatsumaki_zanku_kyaku` id2068 必殺技・派生) | 百鬼豪螺旋(`demon_gou_rasen` id2094 必殺技・派生) |
| 5 | akuma | `214K+K` | OD竜巻斬空脚(`tatsumaki_zanku_kyaku_od` id2066 必殺技) | OD空中竜巻斬空脚(`aerial_tatsumaki_zanku_kyaku_od` id2067 必殺技・派生) |
| 6 | akuma | `236HP` | 強豪波動拳(`gou_hadoken_heavy` id2046 必殺技) | 強斬空波動拳(`zanku_hadoken_heavy` id2057 必殺技) |
| 7 | akuma | `236LP` | 弱豪波動拳(`gou_hadoken_light` id2044 必殺技) | 弱斬空波動拳(`zanku_hadoken_light` id2055 必殺技) |
| 8 | akuma | `236MP` | 中豪波動拳(`gou_hadoken_medium` id2045 必殺技) | 中斬空波動拳(`zanku_hadoken_medium` id2056 必殺技) |
| 9 | akuma | `236P+P` | OD豪波動拳(`gou_hadoken_od` id2047 必殺技) | OD斬空波動拳(`zanku_hadoken_od` id2058 必殺技) |
| 10 | akuma | `K` | OD百鬼豪刃(`demon_blade_kick_od` id2086 必殺技・派生) | 百鬼豪刃(`demon_blade_kick` id2087 必殺技・派生) ／ 百鬼豪刃(強百鬼襲・裏回り)(`demon_blade_kick_side_switch` id2088 必殺技・派生) |
| 11 | akuma | `P` | OD百鬼豪衝(`demon_guillotine_od` id2083 必殺技・派生) | 百鬼豪衝(`demon_guillotine` id2084 必殺技・派生) ／ 百鬼豪衝(強百鬼襲・裏回り)(`demon_guillotine_side_switch` id2085 必殺技・派生) |
| 12 | akuma | `[2]` | OD百鬼潜影(`demon_swoop_od` id2089 必殺技・派生) | 百鬼潜影(`demon_swoop` id2091 必殺技・派生) ／ 百鬼潜影(中強百鬼襲・裏回り)(`demon_swoop_side_switch` id2092 必殺技・派生) ／ OD百鬼潜影(裏回り)(`demon_swoop_side_switch_od` id2090 必殺技・派生) |
| 13 | alex | `2LP+LK` | イリーガルキック(`illegal_knees` id2143 投げ) | デンジャラスアプローチ(`dangerous_armbar` id2161 特殊技・派生) |
| 14 | alex | `63214P+P` | ODパワーボム(`power_bomb_od` id2178 必殺技) | ODパワードロップ(`power_drop_od` id2179 必殺技・派生) |
| 15 | alex | `6MP` | チョップ(`chop` id2162 特殊技) | 中スラッシュエルボー(`medium_slashing_elbow` id2150 特殊技・派生) |
| 16 | alex | `HP(hold)` | 立ち強P(ホールド)(`standing_heavy_punch_holding` id2125 通常技) | 【ホールド】ヘビーラリアット(`heavy_lariat_holding` id2155 特殊技・派生) |
| 17 | blanka | `214P` | エレクトリックサンダー(`electric_thunder` id2253 必殺技) | 【ライトニングビースト】エレクトリックサンダー(`lightning_beast_electric_thunder` id2257 必殺技・派生) |
| 18 | blanka | `214P(hold)` | エレクトリックサンダー（ホールド）(`electric_thunder_holding` id2255 必殺技) | 【ライトニングビースト】エレクトリックサンダー（ホールド）(`lightning_beast_electric_thunder_holding` id2259 必殺技・派生) |
| 19 | blanka | `214P+P` | ODエレクトリックサンダー(`electric_thunder_od` id2254 必殺技) | 【ライトニングビースト】ODエレクトリックサンダー(`lightning_beast_od_electric_thunder` id2258 必殺技・派生) |
| 20 | blanka | `214P+P(hold)` | ODエレクトリックサンダー（ホールド）(`electric_thunder_holding_od` id2256 必殺技) | 【ライトニングビースト】ODエレクトリックサンダー（ホールド）(`lightning_beast_od_electric_thunder_holding` id2260 必殺技・派生) |
| 21 | blanka | `236236P (SA1)` | SA1 シャウトオブアース(`sa1_shout_of_earth` id2308 SA) | 【ライトニングビースト】SA1 シャウトオブアース(`lightning_beast_sa1_shout_of_earth` id2309 SA・派生) |
| 22 | blanka | `63214HK` | 強バックステップローリング(`backstep_rolling_attack_heavy` id2279 必殺技) | 【ライトニングビースト】強バックステップローリング(`lightning_beast_heavy_backstep_rolling_attack` id2283 必殺技・派生) |
| 23 | blanka | `63214K+K` | ODバックステップローリング(`backstep_rolling_attack_od` id2280 必殺技) | 【ライトニングビースト】ODバックステップローリング(`lightning_beast_od_backstep_rolling_attack` id2284 必殺技・派生) |
| 24 | blanka | `63214LK` | 弱バックステップローリング(`backstep_rolling_attack_light` id2277 必殺技) | 【ライトニングビースト】弱バックステップローリング(`lightning_beast_light_backstep_rolling_attack` id2281 必殺技・派生) |
| 25 | blanka | `63214MK` | 中バックステップローリング(`backstep_rolling_attack_medium` id2278 必殺技) | 【ライトニングビースト】中バックステップローリング(`lightning_beast_medium_backstep_rolling_attack` id2282 必殺技・派生) |
| 26 | blanka | `[2]8HK` | 強バーチカルローリングアタック(`vertical_rolling_attack_heavy` id2271 必殺技) | 【ライトニングビースト】強バーチカルローリングアタック(`lightning_beast_heavy_vertical_rolling_attack` id2275 必殺技・派生) |
| 27 | blanka | `[2]8K+K` | ODバーチカルローリングアタック(`vertical_rolling_attack_od` id2272 必殺技) | 【ライトニングビースト】ODバーチカルローリングアタック(`lightning_beast_od_vertical_rolling_attack` id2276 必殺技・派生) |
| 28 | blanka | `[2]8LK` | 弱バーチカルローリングアタック(`vertical_rolling_attack_light` id2269 必殺技) | 【ライトニングビースト】弱バーチカルローリングアタック(`lightning_beast_light_vertical_rolling_attack` id2273 必殺技・派生) |
| 29 | blanka | `[2]8MK` | 中バーチカルローリングアタック(`vertical_rolling_attack_medium` id2270 必殺技) | 【ライトニングビースト】中バーチカルローリングアタック(`lightning_beast_medium_vertical_rolling_attack` id2274 必殺技・派生) |
| 30 | blanka | `[4]6HP` | 強ローリングアタック(`rolling_attack_heavy` id2263 必殺技) | 強エリアルローリング(`aerial_rolling_attack_heavy` id2287 必殺技) ／ 【ライトニングビースト】強エリアルローリング(`lightning_beast_heavy_aerial_rolling_attack` id2291 必殺技・派生) ／ 【ライトニングビースト】強ローリングアタック(`lightning_beast_heavy_rolling_attack` id2267 必殺技・派生) |
| 31 | blanka | `[4]6LP` | 弱ローリングアタック(`rolling_attack_light` id2261 必殺技) | 弱エリアルローリング(`aerial_rolling_attack_light` id2285 必殺技) ／ 【ライトニングビースト】弱エリアルローリング(`lightning_beast_light_aerial_rolling_attack` id2289 必殺技・派生) ／ 【ライトニングビースト】弱ローリングアタック(`lightning_beast_light_rolling_attack` id2265 必殺技・派生) |
| 32 | blanka | `[4]6MP` | 中ローリングアタック(`rolling_attack_medium` id2262 必殺技) | 中エリアルローリング(`aerial_rolling_attack_medium` id2286 必殺技) ／ 【ライトニングビースト】中エリアルローリング(`lightning_beast_medium_aerial_rolling_attack` id2290 必殺技・派生) ／ 【ライトニングビースト】中ローリングアタック(`lightning_beast_medium_rolling_attack` id2266 必殺技・派生) |
| 33 | blanka | `[4]6P+P` | ODローリングアタック(`rolling_attack_od` id2264 必殺技) | ODエリアルローリング(`aerial_rolling_attack_od` id2288 必殺技) ／ 【ライトニングビースト】ODエリアルローリング(`lightning_beast_od_aerial_rolling_attack` id2292 必殺技・派生) ／ 【ライトニングビースト】ODローリングアタック(`lightning_beast_od_rolling_attack` id2268 必殺技・派生) |
| 34 | c_viper | `214K(hold)` | セービングフォース（ホールド）(`focus_force_holding` id3083 必殺技) | セービングフォース（最大ホールド）(`focus_force_max_holding` id3085 必殺技) |
| 35 | c_viper | `214K+K(hold)` | ODセービングフォース（ホールド）(`focus_force_holding_od` id3084 必殺技) | ODセービングフォース（最大ホールド）(`focus_force_max_holding_od` id3086 必殺技) |
| 36 | c_viper | `236HK` | 強バーニングキック(`burning_kick_heavy` id3064 必殺技) | 強空中バーニングキック(`aerial_burning_kick_heavy` id3070 必殺技・派生) ／ 【ハイジャンプ】強空中バーニングキック(`high_jump_heavy_aerial_burning_kick` id3074 必殺技・派生) |
| 37 | c_viper | `236K+K` | ODバーニングキック(`burning_kick_od` id3065 必殺技) | OD空中バーニングキック(`aerial_burning_kick_od` id3071 必殺技・派生) ／ 【ハイジャンプ】OD空中バーニングキック(`high_jump_od_aerial_burning_kick` id3075 必殺技・派生) |
| 38 | c_viper | `236LK` | 弱バーニングキック(`burning_kick_light` id3062 必殺技) | 弱空中バーニングキック(`aerial_burning_kick_light` id3068 必殺技・派生) ／ 【ハイジャンプ】弱空中バーニングキック(`high_jump_light_aerial_burning_kick` id3072 必殺技・派生) |
| 39 | c_viper | `236MK` | 中バーニングキック(`burning_kick_medium` id3063 必殺技) | 中空中バーニングキック(`aerial_burning_kick_medium` id3069 必殺技・派生) ／ 【ハイジャンプ】中空中バーニングキック(`high_jump_medium_aerial_burning_kick` id3073 必殺技・派生) |
| 40 | c_viper | `6P+P` | 弱トレースコンビネーション(`tracer_combination_light` id3056 必殺技・派生) | 強トレースコンビネーション(`tracer_combination_heavy` id3058 必殺技・派生) ／ 中トレースコンビネーション(`tracer_combination_medium` id3057 必殺技・派生) |
| 41 | c_viper | `HK` | 垂直ジャンプ強K(`neutral_jumping_heavy_kick` id3037 通常技) | ハイジャンプ強K(`high_jumping_heavy_kick` id3043 特殊技・派生) ／ ハイジャンプ垂直ジャンプ強K(`high_jumping_neutral_heavy_kick` id3044 特殊技・派生) |
| 42 | c_viper | `K` | 【サンダースラップ】弱フェイント(`thunder_dash_feint_light` id3059 必殺技・派生) | 【セイスモハンマー】フェイント(`seismic_hammer_feint` id3080 必殺技・派生) ／ 【サンダースラップ】強フェイント(`thunder_dash_feint_heavy` id3061 必殺技・派生) ／ 【サンダースラップ】中フェイント(`thunder_dash_feint_medium` id3060 必殺技・派生) |
| 43 | cammy | `214214P (SA2)` | SA2 キラービースピン(`sa2_killer_bee_spin` id2414 SA) | SA2 エアキラービースピン(`sa2_aerial_killer_bee_spin` id2415 SA) |
| 44 | cammy | `2K` | リバースエッジ(弱フーリガンコンビネーション派生)(`reverse_edge_light_hooligan_combination` id2395 必殺技・派生) | リバースエッジ(強フーリガンコンビネーション派生)(`reverse_edge_heavy_hooligan_combination` id2397 必殺技・派生) ／ リバースエッジ(【ホールド】強フーリガンコンビネーション派生)(`reverse_edge_heavy_hooligan_combination_holding` id2398 必殺技・派生) ／ リバースエッジ(中フーリガンコンビネーション派生)(`reverse_edge_medium_hooligan_combination` id2396 必殺技・派生) ／ ODリバースエッジ(ODフーリガンコンビネーション派生)(`reverse_edge_od` id2399 必殺技・派生) |
| 45 | cammy | `K` | キャノンストライク(弱フーリガンコンビネーション派生)(`cannon_strike_light_hooligan_combination` id2388 必殺技・派生) | キャノンストライク(強フーリガンコンビネーション派生)(`cannon_strike_heavy_hooligan_combination` id2390 必殺技・派生) ／ キャノンストライク(【ホールド】強フーリガンコンビネーション派生)(`cannon_strike_heavy_hooligan_combination_holding` id2391 必殺技・派生) ／ ODキャノンストライク(強ODフーリガン派生)(`cannon_strike_heavy_od_hooligan_combination_od` id2394 必殺技・派生) ／ ODキャノンストライク(弱ODフーリガン派生)(`cannon_strike_light_od_hooligan_combination_od` id2392 必殺技・派生) ／ キャノンストライク(中フーリガンコンビネーション派生)(`cannon_strike_medium_hooligan_combination` id2389 必殺技・派生) ／ ODキャノンストライク(中ODフーリガン派生)(`cannon_strike_medium_od_hooligan_combination_od` id2393 必殺技・派生) |
| 46 | cammy | `LP+LK` | レッグシザースチョーク(`leg_scissors_choke` id2357 投げ) | フェイタルレッグツイスター(強フーリガンコンビネーション派生)(`fatal_leg_twister_heavy` id2402 必殺技・派生) ／ フェイタルレッグツイスター(【ホールド】強フーリガンコンビネーション派生)(`fatal_leg_twister_heavy_hooligan_combination_holding` id2403 必殺技・派生) ／ フェイタルレッグツイスター(強ODフーリガンコンビネーション派生)(`fatal_leg_twister_heavy_od_hooligan_combination` id2406 必殺技・派生) ／ フェイタルレッグツイスター(弱フーリガンコンビネーション派生)(`fatal_leg_twister_light` id2400 必殺技・派生) ／ フェイタルレッグツイスター(弱ODフーリガンコンビネーション派生)(`fatal_leg_twister_light_od_hooligan_combination` id2404 必殺技・派生) ／ フェイタルレッグツイスター(中フーリガンコンビネーション派生)(`fatal_leg_twister_medium` id2401 必殺技・派生) ／ フェイタルレッグツイスター(中ODフーリガンコンビネーション派生)(`fatal_leg_twister_medium_od_hooligan_combination` id2405 必殺技・派生) |
| 47 | cammy | `P` | サイレントステップ(弱フーリガン派生)(`silent_step_light` id2407 必殺技・派生) | サイレントステップ(強フーリガン派生)(`silent_step_heavy` id2409 必殺技・派生) ／ ODサイレントステップ(強ODフーリガン派生)(`silent_step_heavy_od_hooligan_combination_od` id2412 必殺技・派生) ／ ODサイレントステップ(弱ODフーリガン派生)(`silent_step_light_od_hooligan_combination_od` id2410 必殺技・派生) ／ サイレントステップ(中フーリガン派生)(`silent_step_medium` id2408 必殺技・派生) ／ ODサイレントステップ(中ODフーリガン派生)(`silent_step_medium_od_hooligan_combination_od` id2411 必殺技・派生) |
| 48 | chun_li | `236236P (SA1)` | SA1 気功掌(`sa1_kikosho` id2500 SA) | SA1 空中気功掌(`sa1_aerial_kikosho` id2501 SA) |
| 49 | chun_li | `236HK` | 強百裂脚(`hundred_lightning_kicks_heavy` id2481 必殺技) | 強空中百裂脚(`aerial_hundred_lightning_kicks_heavy` id2486 必殺技) |
| 50 | chun_li | `236K+K` | OD百裂脚(`hundred_lightning_kicks_od` id2482 必殺技) | OD空中百裂脚(`aerial_hundred_lightning_kicks_od` id2487 必殺技) |
| 51 | chun_li | `236LK` | 弱百裂脚(`hundred_lightning_kicks_light` id2479 必殺技) | 弱空中百裂脚(`aerial_hundred_lightning_kicks_light` id2484 必殺技) |
| 52 | chun_li | `236MK` | 中百裂脚(`hundred_lightning_kicks_medium` id2480 必殺技) | 中空中百裂脚(`aerial_hundred_lightning_kicks_medium` id2485 必殺技) |
| 53 | chun_li | `HK` | 垂直ジャンプ強K(`neutral_jumping_heavy_kick` id2453 通常技) | 天空脚(`tenku_kick` id2474 特殊技・派生) |
| 54 | dee_jay | `4P` | ODジャグリングスウェイ(`juggling_sway_od` id2582 必殺技・派生) | ジャグリングスウェイ(`juggling_sway` id2583 必殺技・派生) |
| 55 | dee_jay | `6P` | ODジャグリングステップ(`juggling_dash_od` id2580 必殺技・派生) | ジャグリングステップ(`juggling_dash` id2581 必殺技・派生) |
| 56 | dee_jay | `HK` | ODマキシマムストライク(`maximum_strike_od` id2578 必殺技・派生) | マキシマムストライク(`maximum_strike` id2579 必殺技・派生) |
| 57 | dee_jay | `LK` | ODファンキースライサー(`funky_slicer_od` id2574 必殺技・派生) | ファンキースライサー(`funky_slicer` id2575 必殺技・派生) |
| 58 | dee_jay | `MK` | ODワニングムーン(`waning_moon_od` id2576 必殺技・派生) | ワニングムーン(`waning_moon` id2577 必殺技・派生) |
| 59 | dee_jay | `MP>HP` | ディージェイスペシャル(2発止め)(`dee_jay_special_2hits` id2549 TC・派生) | フライングパーティー(`party_in_the_air` id2554 TC・派生) |
| 60 | dhalsim | `214214K(hold) (SA2)` | 【ホールド】SA2 ヨガサンバースト(`sa2_yoga_sunburst_holding` id3181 SA) | 【最大ホールド】SA2 ヨガサンバースト(`sa2_yoga_sunburst_max_holding` id3182 SA) |
| 61 | dhalsim | `2K+K` | ヨガフロート(`yoga_float` id3166 必殺技) | 空中ヨガフロート(`aerial_yoga_float` id3168 必殺技・派生) |
| 62 | dhalsim | `4K+K+K` | Kヨガテレポート（後方）(`k_yoga_teleport_backward` id3172 必殺技・派生) | K空中ヨガテレポート（後方）(`k_aerial_yoga_teleport_backward` id3176 必殺技・派生) |
| 63 | dhalsim | `4P+P+P` | Pヨガテレポート（後方）(`p_yoga_teleport_backward` id3170 必殺技・派生) | P空中ヨガテレポート（後方）(`p_aerial_yoga_teleport_backward` id3174 必殺技・派生) |
| 64 | dhalsim | `63214HP` | 強ヨガフレイム(`yoga_flame_heavy` id3156 必殺技) | 強ヨガコメット(`yoga_comet_heavy` id3164 必殺技) |
| 65 | dhalsim | `63214LP` | 弱ヨガフレイム(`yoga_flame_light` id3154 必殺技) | 弱ヨガコメット(`yoga_comet_light` id3162 必殺技) |
| 66 | dhalsim | `63214MP` | 中ヨガフレイム(`yoga_flame_medium` id3155 必殺技) | 中ヨガコメット(`yoga_comet_medium` id3163 必殺技) |
| 67 | dhalsim | `63214P+P` | ODヨガフレイム(`yoga_flame_od` id3157 必殺技) | ODヨガコメット(`yoga_comet_od` id3165 必殺技) |
| 68 | dhalsim | `6K+K+K` | Kヨガテレポート（前方）(`k_yoga_teleport_forward` id3171 必殺技・派生) | K空中ヨガテレポート（前方）(`k_aerial_yoga_teleport_forward` id3175 必殺技・派生) |
| 69 | dhalsim | `6P+P+P` | Pヨガテレポート（前方）(`yoga_teleport` id3169 必殺技・派生) | P空中ヨガテレポート（前方）(`aerial_yoga_teleport` id3173 必殺技・派生) |
| 70 | e_honda | `214HP` | 強百裂張り手(`hundred_hand_slap_heavy` id2634 必殺技) | [肩屋入り版]強百裂張り手(`sumo_spirit_heavy_hundred_hand_slap` id2638 必殺技・派生) |
| 71 | e_honda | `214LP` | 弱百裂張り手(`hundred_hand_slap_light` id2632 必殺技) | [肩屋入り版]弱百裂張り手(`sumo_spirit_light_hundred_hand_slap` id2636 必殺技・派生) |
| 72 | e_honda | `214MP` | 中百裂張り手(`hundred_hand_slap_medium` id2633 必殺技) | [肩屋入り版]中百裂張り手(`sumo_spirit_medium_hundred_hand_slap` id2637 必殺技・派生) |
| 73 | e_honda | `214P+P` | OD百裂張り手(`hundred_hand_slap_od` id2635 必殺技) | [肩屋入り版]OD百裂張り手(`sumo_spirit_od_hundred_hand_slap` id2639 必殺技・派生) |
| 74 | e_honda | `2P` | OD大砲(`taiho_cannon_lift_od` id2658 必殺技・派生) | 大砲(`taiho_cannon_lift` id2659 必殺技・派生) |
| 75 | e_honda | `P` | OD鉄砲(単発)(`teppo_triple_slap_1hit_od` id2654 必殺技・派生) | 鉄砲(単発)(`teppo_triple_slap_1hit` id2655 必殺技・派生) |
| 76 | e_honda | `P>P` | OD鉄砲(`teppo_triple_slap_od` id2656 必殺技・派生) | 鉄砲(`teppo_triple_slap` id2657 必殺技・派生) |
| 77 | ed | `6HP` | コブラパンチ(`cobra_punch` id2708 特殊技) | 強サイコシュート(`psycho_shoot_heavy` id2719 必殺技) |
| 78 | ed | `6P` | キルスイッチ・ブレイク(`kill_switch_break` id2738 必殺技・派生) | キルスイッチ・チェイス(`kill_switch_chaser` id2739 必殺技・派生) |
| 79 | elena | `6HK` | ODマレットスマッシュ(`mallet_smash_od` id2812 必殺技・派生) | 【強化】マレットスマッシュ(`buffed_mallet_smash` id2814 必殺技・派生) ／ マレットスマッシュ(`mallet_smash` id2813 必殺技・派生) |
| 80 | elena | `6HP` | トランクスラップ(単発)(`trunk_slap_1hit` id2789 特殊技) | 強リンクスワール(`lynx_whirl_heavy` id2818 必殺技・派生) ／ 強リンクスワール(ODスピンサイズ派生)(`lynx_whirl_od_spinning_scythe_heavy` id2836 必殺技・派生) ／ 強リンクスワール(スピンサイズ派生)(`lynx_whirl_spinning_scythe_heavy` id2833 必殺技・派生) |
| 81 | elena | `6LK` | ODレオパードスナップ(`leopard_snap_od` id2806 必殺技・派生) | 【強化】レオパードスナップ(`buffed_leopard_snap` id2808 必殺技・派生) ／ レオパードスナップ(`leopard_snap` id2807 必殺技・派生) |
| 82 | elena | `6LP` | 弱リンクスワール(`lynx_whirl_light` id2816 必殺技・派生) | 弱リンクスワール(ODスピンサイズ派生)(`lynx_whirl_od_spinning_scythe_light` id2834 必殺技・派生) ／ 弱リンクスワール(スピンサイズ派生)(`lynx_whirl_spinning_scythe_light` id2831 必殺技・派生) |
| 83 | elena | `6MK` | ハンドスタンドウィップ(単発)(`handstand_whip_1hit` id2783 特殊技) | 【強化】ハーベストサークル(`buffed_harvest_circle` id2811 必殺技・派生) ／ ハーベストサークル(`harvest_circle` id2810 必殺技・派生) ／ ODハーベストサークル(`harvest_circle_od` id2809 必殺技・派生) |
| 84 | elena | `6MP` | 中リンクスワール(`lynx_whirl_medium` id2817 必殺技・派生) | 中リンクスワール(ODスピンサイズ派生)(`lynx_whirl_od_spinning_scythe_medium` id2835 必殺技・派生) ／ 中リンクスワール(スピンサイズ派生)(`lynx_whirl_spinning_scythe_medium` id2832 必殺技・派生) |
| 85 | guile | `4LP+LK` | 後ろ投げ(`throw_back` id382 投げ) | フライングバスタードロップ(`flying_buster_drop` id384 投げ) |
| 86 | guile | `5/6LP+LK` | 前投げ(`throw_forward` id381 投げ) | フライングメイヤー(`flying_mare` id383 投げ) |
| 87 | guile | `6HP` | スピニングバックナックル(`spinning_back_knuckle` id388 特殊技) | 強ソニッククロス(`sonic_cross_heavy` id415 必殺技・派生) ／ 【ジャスト】強ソニッククロス(`sonic_cross_perfect_heavy` id416 必殺技・派生) |
| 88 | guile | `6LP` | 弱ソニッククロス(`sonic_cross_light` id411 必殺技・派生) | 【ジャスト】弱ソニッククロス(`sonic_cross_perfect_light` id412 必殺技・派生) |
| 89 | guile | `6MP` | フルブレットマグナム(`full_bullet_magnum` id386 特殊技) | 中ソニッククロス(`sonic_cross_medium` id413 必殺技・派生) ／ 【ジャスト】中ソニッククロス(`sonic_cross_perfect_medium` id414 必殺技・派生) |
| 90 | guile | `[2]8HK` | 強サマーソルトキック(`somersault_kick_heavy` id404 必殺技) | 【ジャスト】強サマーソルトキック(`somersault_kick_perfect_heavy` id405 必殺技・派生) |
| 91 | guile | `[2]8LK` | 弱サマーソルトキック(`somersault_kick_light` id400 必殺技) | 【ジャスト】弱サマーソルトキック(`somersault_kick_perfect_light` id401 必殺技・派生) |
| 92 | guile | `[2]8MK` | 中サマーソルトキック(`somersault_kick_medium` id402 必殺技) | 【ジャスト】中サマーソルトキック(`somersault_kick_perfect_medium` id403 必殺技・派生) |
| 93 | guile | `[4]6HP` | 強ソニックブーム(`sonic_boom_heavy` id397 必殺技) | 【ジャスト】強ソニックブーム(`sonic_boom_perfect_heavy` id398 必殺技・派生) |
| 94 | guile | `[4]6LP` | 弱ソニックブーム(`sonic_boom_light` id393 必殺技) | 【ジャスト】弱ソニックブーム(`sonic_boom_perfect_light` id394 必殺技・派生) |
| 95 | guile | `[4]6MP` | 中ソニックブーム(`sonic_boom_medium` id395 必殺技) | 【ジャスト】中ソニックブーム(`sonic_boom_perfect_medium` id396 必殺技・派生) |
| 96 | ingrid | `214214P(hold) (SA2)` | SA2 サンオーダー(Lv2)(`sa2_order_of_the_sun_lv2` id598 SA) | SA2 サンオーダー(Lv3)(`sa2_order_of_the_sun_lv3` id599 SA) |
| 97 | ingrid | `214HP` | サンフレア(Lv2)(`sun_flare_lv2` id566 必殺技) | ソーラーフレア(Lv2)（前方）(`solar_burst_lv2_forward` id582 必殺技) ／ ソーラーフレア(Lv2)（垂直）(`solar_burst_lv2_neutral` id581 必殺技) ／ ソーラーフレア(Lv3)（前方）(`solar_burst_lv3_forward` id584 必殺技) ／ ソーラーフレア(Lv3)（垂直）(`solar_burst_lv3_neutral` id583 必殺技) ／ サンフレア(Lv3)(`sun_flare_lv3` id567 必殺技) |
| 98 | ingrid | `214LP` | 弱サンフレア(`sun_flare_light` id564 必殺技) | 弱ソーラーフレア（前方）(`solar_burst_light_forward` id578 必殺技) ／ 弱ソーラーフレア（垂直）(`solar_burst_light_neutral` id577 必殺技) |
| 99 | ingrid | `214MP\|214HP` | サンフレア(Lv1)(`sun_flare_lv1` id565 必殺技) | ソーラーフレア(Lv1)（前方）(`solar_burst_lv1_forward` id580 必殺技) ／ ソーラーフレア(Lv1)（垂直）(`solar_burst_lv1_neutral` id579 必殺技) |
| 100 | ingrid | `214P+P` | ODサンフレア(Lv1)(`sun_flare_lv1_od` id568 必殺技) | ODソーラーフレア(Lv1)（前方）(`solar_burst_lv1_forward_od` id572 必殺技) ／ ODソーラーフレア(Lv1)（垂直）(`solar_burst_lv1_neutral_od` id571 必殺技) ／ ODソーラーフレア(Lv2)（前方）(`solar_burst_lv2_forward_od` id574 必殺技) ／ ODソーラーフレア(Lv2)（垂直）(`solar_burst_lv2_neutral_od` id573 必殺技) ／ ODソーラーフレア(Lv3)（前方）(`solar_burst_lv3_forward_od` id576 必殺技) ／ ODソーラーフレア(Lv3)（垂直）(`solar_burst_lv3_neutral_od` id575 必殺技) ／ ODサンフレア(Lv2)(`sun_flare_lv2_od` id569 必殺技) ／ ODサンフレア(Lv3)(`sun_flare_lv3_od` id570 必殺技) |
| 101 | ingrid | `236236K(hold) (SA1)` | SA1 サンシャイン(Lv2)(`sa1_shining_sun_lv2` id595 SA) | SA1 サンシャイン(Lv3)(`sa1_shining_sun_lv3` id596 SA) |
| 102 | jamie | `22P` | 魔身（酔い+1）(`the_devil_inside` id1483 必殺技) | 魔身(酔い+1 / 酔いLv4到達)(`the_devil_inside_reach_drink_lv4` id1487 必殺技・派生) ／ 魔身（酔い+2）(`the_devil_inside_up2` id1484 必殺技・派生) ／ 魔身(酔い+2 / 酔いLv4到達)(`the_devil_inside_up2_reach_drink_lv4` id1488 必殺技・派生) ／ 魔身（酔い+3）(`the_devil_inside_up3` id1485 必殺技・派生) ／ 魔身(酔い+3 / 酔いLv4到達)(`the_devil_inside_up3_reach_drink_lv4` id1489 必殺技・派生) ／ 魔身（酔い+4）(`the_devil_inside_up4` id1486 必殺技・派生) |
| 103 | jamie | `236HP` | 強流酔拳(単発)(`freeflow_strikes_1hit_heavy` id1492 必殺技・派生) | [酔いレベル4]強流酔拳(単発)(`drink_level_4_freeflow_strikes_1hit_heavy` id1532 必殺技・派生) |
| 104 | jamie | `236HP>6P` | 強流酔拳(2発止め)(`freeflow_strikes_2hits_heavy` id1496 必殺技・派生) | [酔いレベル4]強流酔拳(2発止め)(`drink_level_4_freeflow_strikes_2hits_heavy` id1536 必殺技・派生) |
| 105 | jamie | `236HP>6P>6P` | 強流酔拳(`freeflow_strikes_heavy` id1500 必殺技・派生) | [酔いレベル4]強流酔拳(`drink_level_4_freeflow_strikes_heavy` id1540 必殺技・派生) |
| 106 | jamie | `236LP` | 弱流酔拳(単発)(`freeflow_strikes_1hit_light` id1490 必殺技・派生) | [酔いレベル4]弱流酔拳(単発)(`drink_level_4_freeflow_strikes_1hit_light` id1530 必殺技・派生) |
| 107 | jamie | `236LP>6P` | 弱流酔拳(2発止め)(`freeflow_strikes_2hits_light` id1494 必殺技・派生) | 弱[酔いレベル4]流酔拳(2発止め)(`drink_level_4_freeflow_strikes_2hits_light` id1534 必殺技・派生) |
| 108 | jamie | `236LP>6P>6P` | 弱流酔拳(`freeflow_strikes_light` id1498 必殺技・派生) | [酔いレベル4]弱流酔拳(`drink_level_4_freeflow_strikes_light` id1538 必殺技・派生) |
| 109 | jamie | `236MP` | 中流酔拳(単発)(`freeflow_strikes_1hit_medium` id1491 必殺技・派生) | [酔いレベル4]中流酔拳(単発)(`drink_level_4_freeflow_strikes_1hit_medium` id1531 必殺技・派生) |
| 110 | jamie | `236MP>6P` | 中流酔拳(2発止め)(`freeflow_strikes_2hits_medium` id1495 必殺技・派生) | [酔いレベル4]中流酔拳(2発止め)(`drink_level_4_freeflow_strikes_2hits_medium` id1535 必殺技・派生) |
| 111 | jamie | `236MP>6P>6P` | 中流酔拳(`freeflow_strikes_medium` id1499 必殺技・派生) | [酔いレベル4]中流酔拳(`drink_level_4_freeflow_strikes_medium` id1539 必殺技・派生) |
| 112 | jamie | `236P+P` | OD流酔拳(単発)(`freeflow_strikes_1hit_od` id1493 必殺技・派生) | [酔いレベル4]OD流酔拳(単発)(`drink_level_4_freeflow_strikes_1hit_od` id1533 必殺技・派生) |
| 113 | jamie | `236P+P>6P` | OD流酔拳(2発止め)(`freeflow_strikes_2hits_od` id1497 必殺技・派生) | [酔いレベル4]OD流酔拳(2発止め)(`drink_level_4_freeflow_strikes_2hits_od` id1537 必殺技・派生) |
| 114 | jamie | `236P+P>6P>6P` | OD流酔拳(`freeflow_strikes_od` id1501 必殺技・派生) | [酔いレベル4]OD流酔拳(`drink_level_4_freeflow_strikes_od` id1541 必殺技・派生) |
| 115 | jamie | `2HK>HK>P` | 幻酔舞(飲酒)(`phantom_sway` id1467 TC・派生) | 幻酔舞(飲酒 / 酔いLv4到達)(`phantom_sway_drink_and_reach_drink_lv4` id1468 TC・派生) |
| 116 | jamie | `4HP` | 仙姑肘(`hermits_elbow` id1475 特殊技) | [酔いレベル3]仙姑肘(`drink_level_3_hermits_elbow` id1476 特殊技・派生) |
| 117 | jamie | `5/6LP+LK>2LP` | 前投げ(飲酒)(`forward_throw_drink` id1461 投げ・派生) | 前投げ(飲酒 / 酔いLv4到達)(`forward_throw_reach_drink_lv4` id1462 投げ・派生) |
| 118 | jamie | `6HK` | 旋影脚(`senei_kick` id1477 特殊技) | [酔いレベル4]旋影脚(`drink_level_4_senei_kick` id1478 特殊技・派生) |
| 119 | jamie | `6HK>4HK>P` | [酔いレベル4]乱酔旋(3段目/即時)(`drink_level_4_ransui_haze_3_immediate` id1482 TC・派生) | [酔いレベル4]乱酔旋(3段目/ディレイ)(`drink_level_4_ransui_haze_3_delay` id1546 TC・派生) ／ [酔いレベル4]乱酔旋（3段目/後退飲酒）(`drink_level_4_ransui_haze_3_drink_while_retreating` id1547 TC・派生) |
| 120 | jamie | `6MK>MK>P` | 円月脚(飲酒)(`full_moon_kick` id1472 TC・派生) | 円月脚(飲酒 / 酔いLv4到達)(`full_moon_kick_drink_and_reach_drink_lv4` id1473 TC・派生) |
| 121 | jp | `214HP` | 強ヴィーハト(`departure_heavy` id1796 必殺技) | ヴィーハト・チェーニ(`departure_shadow` id1801 必殺技・派生) |
| 122 | juri | `214K+K` | OD風破刃(`fuhajin_od` id745 必殺技) | OD疾空閃(`shiku_sen_od` id759 必殺技) |
| 123 | juri | `236236K (SA1)` | SA1 殺界風破斬(`sa1_sakkai_fuhazan` id763 SA) | [風破]SA1 殺界風破斬(`fuha_sa1_sakkai_fuhazan` id764 SA・派生) |
| 124 | juri | `236HK` | 五黄殺(`go_ohsatsu` id753 必殺技) | [風破]五黄殺(`fuha_go_ohsatsu` id754 必殺技・派生) |
| 125 | juri | `236LK` | 歳破衝(`saihasho` id747 必殺技) | [風破]歳破衝(`fuha_saihasho` id748 必殺技・派生) |
| 126 | juri | `236MK` | 暗剣殺(`ankensatsu` id750 必殺技) | [風破]暗剣殺(`fuha_ankensatsu` id751 必殺技・派生) |
| 127 | juri | `K` | OD死連閃(`shiren_sen_od` id761 必殺技・派生) | 死連閃(`shiren_sen` id762 必殺技・派生) |
| 128 | ken | `214K` | 空中竜巻旋風脚(`aerial_tatsumaki_senpu_kyaku` id827 必殺技) | [奮迅脚]竜巻旋風脚(`quick_dash_tatsumaki_senpu_kyaku` id826 必殺技・派生) |
| 129 | ken | `214K+K` | OD竜巻旋風脚(`tatsumaki_senpu_kyaku_od` id825 必殺技) | OD空中竜巻旋風脚(`aerial_tatsumaki_senpu_kyaku_od` id828 必殺技) |
| 130 | ken | `6HK` | OD閃火脚(`senka_snap_kick_od` id842 必殺技・派生) | 閃火脚(`senka_snap_kick` id843 必殺技・派生) |
| 131 | ken | `6K` | 火砕蹴(OD風鎌蹴り派生)(`kasai_thrust_kick` id844 必殺技・派生) | 火砕蹴(OD轟雷落とし派生)(`kasai_thrust_kick_during_od_gorai_axe_kick` id845 必殺技・派生) ／ 火砕蹴(OD閃火脚派生)(`kasai_thrust_kick_during_od_senka_snap_kick` id846 必殺技・派生) |
| 132 | ken | `6LK` | OD風鎌蹴り(`kazekama_shin_kick_od` id838 必殺技・派生) | 風鎌蹴り(`kazekama_shin_kick` id839 必殺技・派生) |
| 133 | ken | `6MK` | OD轟雷落とし(`gorai_axe_kick_od` id840 必殺技・派生) | 轟雷落とし(`gorai_axe_kick` id841 必殺技・派生) |
| 134 | ken | `HK` | 垂直ジャンプ強K(`neutral_jumping_heavy_kick` id804 通常技) | 踏み込み前蹴り(`forward_step_kick` id812 特殊技・派生) |
| 135 | kimberly | `214214P (SA2)` | SA2 武神天翔亢竜(`sa2_bushin_scramble` id687 SA) | SA2 空中武神天翔亢竜(`sa2_soaring_bushin_scramble` id688 SA) |
| 136 | kimberly | `214K+K` | OD武神旋風脚(`bushin_senpukyaku_od` id650 必殺技) | OD空中武神旋風脚(`aerial_bushin_senpukyaku_od` id651 必殺技) |
| 137 | kimberly | `236P+P` | OD流転一文字(`vagabond_edge_od` id672 必殺技) | OD荒鵺捻り(`nue_twister_od` id683 必殺技) |
| 138 | kimberly | `HK` | OD首狩り(`neck_hunter_od` id661 必殺技・派生) | 首狩り(`neck_hunter` id662 必殺技・派生) |
| 139 | kimberly | `K` | OD武神鉾刃脚(`bushin_hojin_kick_od` id667 必殺技・派生) | 武神鉾刃脚(`bushin_hojin_kick` id668 必殺技・派生) |
| 140 | kimberly | `LK` | OD胴刎ね(`torso_cleaver_od` id657 必殺技・派生) | 胴刎ね(`torso_cleaver` id658 必殺技・派生) |
| 141 | kimberly | `MK` | OD影すくい(`shadow_slide_od` id659 必殺技・派生) | 影すくい(`shadow_slide` id660 必殺技・派生) |
| 142 | kimberly | `P` | OD急停止(`emergency_stop_od` id655 必殺技・派生) | 武神イズナ落とし(`bushin_izuna_otoshi` id666 必殺技・派生) ／ OD武神イズナ落とし(`bushin_izuna_otoshi_od` id665 必殺技・派生) ／ 急停止(`emergency_stop` id656 必殺技・派生) |
| 143 | lily | `236236K (SA2)` | SA2 サンダーバード(`sa2_thunderbird` id503 SA) | SA2 スカイサンダーバード(`sa2_soaring_thunderbird` id505 SA) ／ SA2 [風纏い]スカイサンダーバード(`windclad_sa2_soaring_thunderbird` id506 SA・派生) ／ SA2 [風纏い]サンダーバード(`windclad_sa2_thunderbird` id504 SA・派生) |
| 144 | lily | `236HK` | 強コンドルスパイア(`condor_spire_heavy` id480 必殺技) | [風纏い]強コンドルスパイア(`windclad_heavy_condor_spire` id481 必殺技・派生) |
| 145 | lily | `236K+K` | ODコンドルスパイア(`condor_spire_od` id482 必殺技) | [風纏い]ODコンドルスパイア(`windclad_od_condor_spire` id483 必殺技・派生) |
| 146 | lily | `236LK` | 弱コンドルスパイア(`condor_spire_light` id476 必殺技) | [風纏い]弱コンドルスパイア(`windclad_light_condor_spire` id477 必殺技・派生) |
| 147 | lily | `236MK` | 中コンドルスパイア(`condor_spire_medium` id478 必殺技) | [風纏い]中コンドルスパイア(`windclad_medium_condor_spire` id479 必殺技・派生) |
| 148 | lily | `623HP` | 強トマホークバスター(`tomahawk_buster_heavy` id488 必殺技) | [風纏い]強トマホークバスター(`windclad_heavy_tomahawk_buster` id489 必殺技・派生) |
| 149 | lily | `623LP` | 弱トマホークバスター(`tomahawk_buster_light` id484 必殺技) | [風纏い]弱トマホークバスター(`windclad_light_tomahawk_buster` id485 必殺技・派生) |
| 150 | lily | `623MP` | 中トマホークバスター(`tomahawk_buster_medium` id486 必殺技) | [風纏い]中トマホークバスター(`windclad_medium_tomahawk_buster` id487 必殺技・派生) |
| 151 | lily | `623P+P` | ODトマホークバスター(`tomahawk_buster_od` id490 必殺技) | [風纏い]ODトマホークバスター(`windclad_od_tomahawk_buster` id491 必殺技・派生) |
| 152 | lily | `P+P` | コンドルダイブ(`condor_dive` id493 必殺技) | [風纏い]コンドルダイブ(`windclad_condor_dive` id495 必殺技・派生) |
| 153 | lily | `P+P+P` | ODコンドルダイブ(`condor_dive_od` id492 必殺技) | [風纏い]ODコンドルダイブ(`windclad_od_condor_dive` id494 必殺技・派生) |
| 154 | luke | `214HP(hold)` | 【ホールド】強フラッシュナックル(ホールド)(`flash_knuckle_holding_heavy` id1606 必殺技) | 【ジャスト】強フラッシュナックル(`flash_knuckle_perfect_heavy` id1607 必殺技・派生) |
| 155 | luke | `214LP(hold)` | 【ホールド】弱フラッシュナックル(`flash_knuckle_holding_light` id1600 必殺技) | 【ジャスト】弱フラッシュナックル(`flash_knuckle_perfect_light` id1601 必殺技・派生) |
| 156 | luke | `214MP(hold)` | 【ホールド】中フラッシュナックル(`flash_knuckle_holding_medium` id1603 必殺技) | 【ジャスト】中フラッシュナックル(`flash_knuckle_perfect_medium` id1604 必殺技・派生) |
| 157 | luke | `214P+P` | ODフラッシュナックル(`flash_knuckle_od` id1608 必殺技) | ODエアフラッシュナックル(`aerial_flash_knuckle_od` id1610 必殺技) |
| 158 | luke | `K` | ODインパラー(`impaler_od` id1617 必殺技・派生) | インパラー(`impaler` id1618 必殺技・派生) |
| 159 | luke | `P` | ODノーチェイサー(`no_chaser_od` id1615 必殺技・派生) | ノーチェイサー(`no_chaser` id1616 必殺技・派生) |
| 160 | luke | `P+P` | フェイタルショット(`fatal_shot` id1598 必殺技・派生) | DDT(`ddt` id1609 必殺技・派生) ／ スラムダンク(`slam_dunk` id1623 必殺技・派生) |
| 161 | m_bison | `214HP` | 強バックフィストコンボ(`backfist_combo_heavy` id1303 必殺技) | [サイコマイン付着中]強バックフィストコンボ(`mine_set_heavy_backfist_combo` id1304 必殺技・派生) |
| 162 | m_bison | `214LP` | 弱バックフィストコンボ(`backfist_combo_light` id1299 必殺技) | [サイコマイン付着中]弱バックフィストコンボ(`mine_set_light_backfist_combo` id1300 必殺技・派生) |
| 163 | m_bison | `214MP` | 中バックフィストコンボ(`backfist_combo_medium` id1301 必殺技) | [サイコマイン付着中]中バックフィストコンボ(`mine_set_medium_backfist_combo` id1302 必殺技・派生) |
| 164 | m_bison | `214P+P` | ODバックフィストコンボ(`backfist_combo_od` id1305 必殺技) | [サイコマイン付着中]ODバックフィストコンボ(`mine_set_od_backfist_combo` id1306 必殺技・派生) |
| 165 | m_bison | `P` | サマーソルトスカルダイバー(`somersault_skull_diver` id1313 必殺技・派生) | デビルリバース(`devil_reverse` id1316 必殺技・派生) ／ [サイコマイン付着中]デビルリバース(`mine_set_devil_reverse` id1317 必殺技・派生) |
| 166 | m_bison | `P+P\|P` | ODデビルリバース(`devil_reverse_od` id1314 必殺技・派生) | [サイコマイン付着中]ODデビルリバース(`mine_set_od_devil_reverse` id1315 必殺技・派生) |
| 167 | m_bison | `[4]6HP` | 強サイコクラッシャーアタック(`psycho_crusher_attack_heavy` id1291 必殺技) | [サイコマイン付着中]強サイコクラッシャーアタック(`mine_set_heavy_psycho_crusher_attack` id1292 必殺技・派生) |
| 168 | m_bison | `[4]6LP` | 弱サイコクラッシャーアタック(`psycho_crusher_attack_light` id1287 必殺技) | [サイコマイン付着中]弱サイコクラッシャーアタック(`mine_set_light_psycho_crusher_attack` id1288 必殺技・派生) |
| 169 | m_bison | `[4]6MP` | 中サイコクラッシャーアタック(`psycho_crusher_attack_medium` id1289 必殺技) | [サイコマイン付着中]中サイコクラッシャーアタック(`mine_set_medium_psycho_crusher_attack` id1290 必殺技・派生) |
| 170 | m_bison | `[4]6P+P` | ODサイコクラッシャーアタック(`psycho_crusher_attack_od` id1293 必殺技) | [サイコマイン付着中]ODサイコクラッシャーアタック(`mine_set_od_psycho_crusher_attack` id1294 必殺技・派生) |
| 171 | mai | `214HP` | 強龍炎舞(`ryuuenbu_heavy` id916 必殺技) | [焔版]強龍炎舞(`flame_heavy_ryuuenbu` id917 必殺技・派生) |
| 172 | mai | `214LP` | 弱龍炎舞(`ryuuenbu_light` id912 必殺技) | [焔版]弱龍炎舞(`flame_light_ryuuenbu` id913 必殺技・派生) |
| 173 | mai | `214MP` | 中龍炎舞(`ryuuenbu_medium` id914 必殺技) | [焔版]中龍炎舞(`flame_medium_ryuuenbu` id915 必殺技・派生) |
| 174 | mai | `214P` | ムササビの舞(`musasabi_no_mai` id937 必殺技・派生) | [焔版]ムササビの舞(`flame_musasabi_no_mai` id939 必殺技・派生) |
| 175 | mai | `214P+P` | OD龍炎舞(`ryuuenbu_od` id918 必殺技) | [焔版]ODムササビの舞(`flame_od_musasabi_no_mai` id938 必殺技・派生) ／ [焔版]OD龍炎舞(`flame_od_ryuuenbu` id919 必殺技・派生) ／ ODムササビの舞(`musasabi_no_mai_od` id936 必殺技・派生) |
| 176 | mai | `236236K (SA2)` | SA2 超必殺忍蜂(`sa2_chou_hissatsu_shinobi_bachi` id942 SA) | [焔版]SA2 空中超必殺忍蜂(`flame_sa2_air_chou_hissatsu_shinobi_bachi` id945 SA・派生) ／ [焔版]SA2 超必殺忍蜂(`flame_sa2_chou_hissatsu_shinobi_bachi` id943 SA・派生) ／ SA2 空中超必殺忍蜂(`sa2_air_chou_hissatsu_shinobi_bachi` id944 SA) |
| 177 | mai | `236236P (SA1)` | SA1 陽炎の舞(`sa1_kagerou_no_mai` id940 SA) | [焔版]SA1 陽炎の舞(`flame_sa1_kagerou_no_mai` id941 SA・派生) |
| 178 | mai | `236HK` | 強必殺忍蜂(`hissatsu_shinobi_bachi_heavy` id924 必殺技) | [焔版]強必殺忍蜂(`flame_heavy_hissatsu_shinobi_bachi` id925 必殺技・派生) |
| 179 | mai | `236HP` | 強花蝶扇(`kachousen_heavy` id902 必殺技) | [焔版]強花蝶扇(`flame_heavy_kachousen` id904 必殺技・派生) |
| 180 | mai | `236HP(hold)` | 強花蝶扇（ホールド）(`kachousen_holding_heavy` id903 必殺技) | [焔版]強花蝶扇（ホールド）(`flame_heavy_kachousen_holding` id905 必殺技・派生) |
| 181 | mai | `236K+K` | OD必殺忍蜂(`hissatsu_shinobi_bachi_od` id926 必殺技) | [焔版]OD必殺忍蜂(`flame_od_hissatsu_shinobi_bachi` id927 必殺技・派生) |
| 182 | mai | `236LK` | 弱必殺忍蜂(`hissatsu_shinobi_bachi_light` id920 必殺技) | [焔版]弱必殺忍蜂(`flame_light_hissatsu_shinobi_bachi` id921 必殺技・派生) |
| 183 | mai | `236LP` | 弱花蝶扇(`kachousen_light` id894 必殺技) | [焔版]弱花蝶扇(`flame_light_kachousen` id896 必殺技・派生) |
| 184 | mai | `236LP(hold)` | 弱花蝶扇（ホールド）(`kachousen_holding_light` id895 必殺技) | [焔版]弱花蝶扇（ホールド）(`flame_light_kachousen_holding` id897 必殺技・派生) |
| 185 | mai | `236MK` | 中必殺忍蜂(`hissatsu_shinobi_bachi_medium` id922 必殺技) | [焔版]中必殺忍蜂(`flame_medium_hissatsu_shinobi_bachi` id923 必殺技・派生) |
| 186 | mai | `236MP` | 中花蝶扇(`kachousen_medium` id898 必殺技) | [焔版]中花蝶扇(`flame_medium_kachousen` id900 必殺技・派生) |
| 187 | mai | `236MP(hold)` | 中花蝶扇（ホールド）(`kachousen_holding_medium` id899 必殺技) | [焔版]中花蝶扇（ホールド）(`flame_medium_kachousen_holding` id901 必殺技・派生) |
| 188 | mai | `236P+P` | OD花蝶扇(`kachousen_od` id906 必殺技) | [焔版]OD花蝶扇(`flame_od_kachousen` id908 必殺技・派生) |
| 189 | mai | `236P+P(hold)` | OD花蝶扇（ホールド）(`kachousen_holding_od` id907 必殺技) | [焔版]OD花蝶扇（ホールド）(`flame_od_kachousen_holding` id909 必殺技・派生) |
| 190 | mai | `623HK` | 強飛翔龍炎陣(`hishou_ryuuenjin_heavy` id932 必殺技) | [焔版]強飛翔龍炎陣(`flame_heavy_hishou_ryuuenjin` id933 必殺技・派生) |
| 191 | mai | `623K+K` | OD飛翔龍炎陣(`hishou_ryuuenjin_od` id934 必殺技) | [焔版]OD飛翔龍炎陣(`flame_od_hishou_ryuuenjin` id935 必殺技・派生) |
| 192 | mai | `623LK` | 弱飛翔龍炎陣(`hishou_ryuuenjin_light` id928 必殺技) | [焔版]弱飛翔龍炎陣(`flame_light_hishou_ryuuenjin` id929 必殺技・派生) |
| 193 | mai | `623MK` | 中飛翔龍炎陣(`hishou_ryuuenjin_medium` id930 必殺技) | [焔版]中飛翔龍炎陣(`flame_medium_hishou_ryuuenjin` id931 必殺技・派生) |
| 194 | mai | `6P` | 乱れ花蝶扇(`midare_kachousen` id910 必殺技・派生) | [焔版]乱れ花蝶扇(`flame_midare_kachousen` id911 必殺技・派生) |
| 195 | marisa | `236236P (SA1)` | SA1 マリーザジャベリン(`sa1_javelin_of_marisa` id1727 SA) | SA1 マリーザジャベリン(当身)(`sa1_javelin_of_marisa_counterattack` id1729 SA・派生) |
| 196 | marisa | `2HP(hold)` | 【ホールド】しゃがみ強P(`crouching_heavy_punch_holding` id1663 通常技) | 【ホールド】カエルムアーク(`caelum_arc_holding` id1679 特殊技) |
| 197 | marisa | `HK(hold)` | 【ホールド】立ち強K(`standing_heavy_kick_holding` id1657 通常技) | 【ホールド】ジャンプ強K(`jumping_heavy_kick_holding` id1673 通常技) |
| 198 | marisa | `HP(hold)` | 【ホールド】立ち強P(`standing_heavy_punch_holding` id1655 通常技) | 【ホールド】ジャンプ強P(`jumping_heavy_punch_holding` id1671 通常技) |
| 199 | marisa | `MP>MP` | ミドルワンツー(`medium_two_hitter` id1734 TC・派生) | ヴォラーレコンボ(`volare_combo` id1736 TC・派生) |
| 200 | rashid | `214HK` | 強イーグル・スパイク(`eagle_spike_heavy` id1393 必殺技) | 強アラビアン・スカイハイ(`arabian_skyhigh_heavy` id1417 必殺技) ／ 【強化】強イーグル・スパイク(`buffed_heavy_eagle_spike` id1394 必殺技・派生) |
| 201 | rashid | `214K+K` | ODイーグル・スパイク(`eagle_spike_od` id1395 必殺技) | ODアラビアン・スカイハイ(`arabian_skyhigh_od` id1418 必殺技) ／ 【強化】ODイーグル・スパイク(`buffed_od_eagle_spike` id1396 必殺技・派生) |
| 202 | rashid | `214LK` | 弱イーグル・スパイク(`eagle_spike_light` id1389 必殺技) | 弱アラビアン・スカイハイ(`arabian_skyhigh_light` id1415 必殺技) ／ 【強化】弱イーグル・スパイク(`buffed_light_eagle_spike` id1390 必殺技・派生) |
| 203 | rashid | `214MK` | 中イーグル・スパイク(`eagle_spike_medium` id1391 必殺技) | 中アラビアン・スカイハイ(`arabian_skyhigh_medium` id1416 必殺技) ／ 【強化】中イーグル・スパイク(`buffed_medium_eagle_spike` id1392 必殺技・派生) |
| 204 | rashid | `236HK(hold)` | 【ホールド】強ワールウインド・ショット(`whirlwind_shot_holding_heavy` id1404 必殺技) | 【最大ホールド】強ワールウインド・ショット(`whirlwind_shot_max_holding_heavy` id1405 必殺技) |
| 205 | rashid | `236HP` | 強スピニング・ミキサー(`spinning_mixer_heavy` id1385 必殺技) | 【強化】強スピニング・ミキサー(`buffed_heavy_spinning_mixer` id1386 必殺技・派生) |
| 206 | rashid | `236LK(hold)` | 【ホールド】弱ワールウインド・ショット(`whirlwind_shot_holding_light` id1398 必殺技) | 【最大ホールド】弱ワールウインド・ショット(`whirlwind_shot_max_holding_light` id1399 必殺技) |
| 207 | rashid | `236LP` | 弱スピニング・ミキサー(`spinning_mixer_light` id1381 必殺技) | 【強化】弱スピニング・ミキサー(`buffed_light_spinning_mixer` id1382 必殺技・派生) |
| 208 | rashid | `236MK(hold)` | 【ホールド】中ワールウインド・ショット(`whirlwind_shot_holding_medium` id1401 必殺技) | 【最大ホールド】中ワールウインド・ショット(`whirlwind_shot_max_holding_medium` id1402 必殺技) |
| 209 | rashid | `236MP` | 中スピニング・ミキサー(`spinning_mixer_medium` id1383 必殺技) | 【強化】中スピニング・ミキサー(`buffed_medium_spinning_mixer` id1384 必殺技・派生) |
| 210 | rashid | `236P+P` | ODスピニング・ミキサー(`spinning_mixer_od` id1387 必殺技) | 【強化】ODスピニング・ミキサー(`buffed_od_spinning_mixer` id1388 必殺技・派生) |
| 211 | rashid | `6K` | テンペスト・ムーン(`tempest_moon` id1371 特殊技・派生) | 【強化】テンペスト・ムーン(`buffed_tempest_moon` id1372 特殊技・派生) ／ アサルト・ロール(`rolling_assault` id1413 必殺技・派生) |
| 212 | ryu | `214214P (SA2)` | SA2 真波掌撃(Lv1)(`sa2_shin_hashogeki_lv1` id1099 SA) | [電刃錬気]SA2 真波掌撃(Lv1)(`denjin_charge_sa2_shin_hashogeki_lv1` id1102 SA・派生) ／ [電刃錬気]SA2 真波掌撃(Lv2)(`denjin_charge_sa2_shin_hashogeki_lv2` id1103 SA・派生) ／ [電刃錬気]SA2 真波掌撃(Lv3)(`denjin_charge_sa2_shin_hashogeki_lv3` id1104 SA・派生) ／ SA2 真波掌撃(Lv2)(`sa2_shin_hashogeki_lv2` id1100 SA) ／ SA2 真波掌撃(Lv3)(`sa2_shin_hashogeki_lv3` id1101 SA) |
| 213 | ryu | `214K+K` | OD竜巻旋風脚(`tatsumaki_senpu_kyaku_od` id1083 必殺技) | OD空中竜巻旋風脚(`aerial_tatsumaki_senpu_kyaku_od` id1084 必殺技) |
| 214 | ryu | `214P+P` | OD波掌撃(`hashogeki_od` id1094 必殺技) | [電刃錬気]OD波掌撃(`denjin_charge_od_hashogeki` id1095 必殺技・派生) |
| 215 | ryu | `236236P (SA1)` | SA1 真空波動拳(`sa1_shinku_hadoken` id1097 SA) | [電刃錬気]SA1 真空波動拳(`denjin_charge_sa1_shinku_hadoken` id1098 SA・派生) |
| 216 | ryu | `236P+P` | OD波動拳(`hadoken_od` id1074 必殺技) | [電刃錬気]OD波動拳(`denjin_charge_od_hadoken` id1075 必殺技・派生) |
| 217 | sagat | `6HK` | ステップハイキック(`high_step_kick` id2883 特殊技) | タイガーノヴァ(`nova_tiger` id2911 必殺技・派生) ／ ODタイガーノヴァ(`nova_tiger_od` id2910 必殺技・派生) |
| 218 | sagat | `6LK` | ステップローキック(`low_step_kick` id2882 特殊技) | タイガーマイト(`mighty_tiger` id2907 必殺技・派生) ／ ODタイガーマイト(`mighty_tiger_od` id2906 必殺技・派生) |
| 219 | sagat | `6MK` | ODタイガーグリード(`greedy_tiger_od` id2908 必殺技・派生) | タイガーグリード(`greedy_tiger` id2909 必殺技・派生) |
| 220 | terry | `P+P (SA2)` | SA2 ツインゲイザー(`sa2_twin_geyser` id333 SA・派生) | SA2 トリプルゲイザー(`sa2_triple_geyser` id334 SA・派生) |
| 221 | yasmine | `236HP>6P` | 強アロン(`alon_heavy` id2970 必殺技・派生) | 【バヤニ】強アロン(`bayani_heavy_alon` id2974 必殺技・派生) |
| 222 | yasmine | `236LP>6P` | 弱アロン(`alon_light` id2968 必殺技・派生) | 【バヤニ】弱アロン(`bayani_light_alon` id2972 必殺技・派生) |
| 223 | yasmine | `236MP>6P` | 中アロン(`alon_medium` id2969 必殺技・派生) | 【バヤニ】中アロン(`bayani_medium_alon` id2973 必殺技・派生) |
| 224 | yasmine | `236P+P>6P` | ODアロン(`alon_od` id2971 必殺技・派生) | 【バヤニ】ODアロン(`bayani_od_alon` id2975 必殺技・派生) |
| 225 | yasmine | `K` | 弱クロッグ(`kulog_light` id2988 必殺技・派生) | 強クロッグ(`kulog_heavy` id2990 必殺技・派生) ／ 中クロッグ(`kulog_medium` id2989 必殺技・派生) |
| 226 | yasmine | `P` | 弱ウラン(`ulan_light` id2984 必殺技・派生) | 強ウラン(`ulan_heavy` id2986 必殺技・派生) ／ 中ウラン(`ulan_medium` id2985 必殺技・派生) |
| 227 | zangief | `236236P (SA2)` | SA2 サイクロンラリアット(前)(`sa2_cyclone_lariat_forward` id1011 SA) | SA2 サイクロンラリアット(後ろ)(`sa2_cyclone_lariat_back` id1012 SA・派生) ／ SA2 サイクロンラリアット(ホールド)(`sa2_cyclone_lariat_holding` id1013 SA・派生) |
| 228 | zangief | `63214K` | ロシアンスープレックス(`russian_suplex` id1005 必殺技) | シベリアンエクスプレス(`siberian_express` id1007 必殺技) |
| 229 | zangief | `63214K+K` | ODロシアンスープレックス(`russian_suplex_od` id1006 必殺技) | ODシベリアンエクスプレス(`siberian_express_od` id1008 必殺技) |

## 3. 移動系の表記と被って表記を作らなかった技(被りの組に入れない)

取込ではその表記は移動系として 1 件で確定する(Plan 未決 5 の開発者決定＝両プリセットの移動系の表記を予約)。

| プリセット | キャラ | 技 | 生成器の記録 |
|---|---|---|---|
| numeric | alex | ハイバーボム(`hyper_bomb` id2181 必殺技・派生) | 表記 "6" が forward と衝突 |
| numeric | alex | ステップアウト(`low_retreat` id2148 特殊技・派生) | 表記 "4" が back と衝突 |
| numeric | alex | ステップイン(`low_rush` id2147 特殊技・派生) | 表記 "6" が forward と衝突 |
| numeric | blanka | フィアーダウン(解除)(`coward_crouch_cancel` id2248 特殊技・派生) | 表記 "8" が jump_neutral と衝突 |
| numeric | c_viper | 【セービングフォース】前方ステップ(`focus_force_forward_step` id3087 必殺技・派生) | 表記 "66" が dash_forward と衝突 |
| numeric | c_viper | 【ODセービングフォース】前方ステップ(`focus_force_forward_step_od` id3088 必殺技・派生) | 表記 "66" が dash_forward と衝突 |
| numeric | kimberly | 矢来越え(後方)(`step_up_backward` id643 特殊技・派生) | 表記 "7" が jump_back と衝突 |
| numeric | kimberly | 矢来越え(前方)(`step_up_forward` id645 特殊技・派生) | 表記 "9" が jump_forward と衝突 |
| numeric | kimberly | 矢来越え(垂直)(`step_up_neutral` id644 特殊技・派生) | 表記 "8" が jump_neutral と衝突 |
| srk | alex | ハイバーボム(`hyper_bomb` id2181 必殺技・派生) | 表記 "6" が numeric:forward と衝突 |
| srk | alex | ステップアウト(`low_retreat` id2148 特殊技・派生) | 表記 "4" が numeric:back と衝突 |
| srk | alex | ステップイン(`low_rush` id2147 特殊技・派生) | 表記 "6" が numeric:forward と衝突 |
| srk | blanka | フィアーダウン(解除)(`coward_crouch_cancel` id2248 特殊技・派生) | 表記 "8" が numeric:jump_neutral と衝突 |
| srk | c_viper | 【セービングフォース】前方ステップ(`focus_force_forward_step` id3087 必殺技・派生) | 表記 "66" が numeric:dash_forward と衝突 |
| srk | c_viper | 【ODセービングフォース】前方ステップ(`focus_force_forward_step_od` id3088 必殺技・派生) | 表記 "66" が numeric:dash_forward と衝突 |
| srk | kimberly | 矢来越え(後方)(`step_up_backward` id643 特殊技・派生) | 表記 "7" が numeric:jump_back と衝突 |
| srk | kimberly | 矢来越え(前方)(`step_up_forward` id645 特殊技・派生) | 表記 "9" が numeric:jump_forward と衝突 |
| srk | kimberly | 矢来越え(垂直)(`step_up_neutral` id644 特殊技・派生) | 表記 "8" が numeric:jump_neutral と衝突 |

---

*以上。*
