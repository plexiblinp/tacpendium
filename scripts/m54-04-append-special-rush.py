#!/usr/bin/env python3
"""M54-04: 必殺技のラッシュ版の行を character_data/*.csv の末尾へ足す(一度だけ回す道具)。

使い方(リポジトリのルートで):
    python3 -I scripts/m54-04-append-special-rush.py           # 書き込む
    python3 -I scripts/m54-04-append-special-rush.py --dry-run # 数だけ出す

値の規則(開発者の決定 2026-11-29・ゲームで実測して確かめた。指示書 M54-04 §1.1 の決定 1):
    発生 ・全体 = 元技 + 11F。持続 ・硬直 ・ダメージ ・ヒット ・ガードの有利 = 元技のまま
    (通常技 ・特殊技のラッシュ版の一律 +4F とは違う)。
写す印(M54-04 の Plan の回答): is_projectile ・fastest_unreachable は元技から写す。
ほかの列は既存の rush_variant 528 行の型に合わせる(is_derived=true ・startup_basis=through ・
is_aerial=false ・command / notes / 条件 / chain_cancel_total ・版 ・first_hit_startup は空)。

対象 = 述語の行 − EXCLUDE ＋ ADD(どちらも M54-04 の Plan で開発者が一覧を見て決めた)。
    述語: category=special ・is_derived=0 ・startup_basis=standalone ・move_derivations に親なし ・
          発生と全体が非 NULL(全マイグレを当てた一時 DB で判定する。親はマイグレにしか無い)。
    ★述語だけでは足りない理由: is_derived=1 はコマンドの衝突でも立ち(DES-003 errata③)、単独で出せる
      ホールド版も外れる。また必殺技の is_aerial は全行 0 で、空中の必殺技をデータから見分けられない。
    ★開発者の規則: 空中で使う必殺技 ・派生から出す必殺技はラッシュ版が無い。作るのは初段だけ。

二度回すと行が重なるため、元が special の rush_variant が CSV に 1 行でも在れば止まる。
生成した行から migrations/000017 を作るのは internal/seedgen の TestM5404_MigrationIsGenerated である。
"""

from __future__ import annotations

import argparse
import csv
import glob
import io
import sqlite3
import sys
from collections import Counter
from pathlib import Path

RUSH_STARTUP_DELTA = 11  # 発生の加算(開発者の実測)
RUSH_TOTAL_DELTA = 11  # 全体の加算(開発者の実測)

# 述語には当たるが作らない行(空中で使う ・派生から出す)。
EXCLUDE = {
    ("chun_li", "lightning_kick_barrage"): "OD百裂脚からのみ派生する(開発者)",
    ("kimberly", "nue_twister"): "ラッシュから出せない空中技(開発者)",
    ("kimberly", "nue_twister_od"): "ラッシュから出せない空中技(開発者)",
}

# is_derived=1 で述語から外れるが作る行(派生フラグの 167 行の一覧から開発者が選んだ 78 行・逐語)。
ADD = """
akuma,gou_hadoken_holding_light
akuma,gou_hadoken_holding_medium
akuma,gou_hadoken_holding_heavy
akuma,gou_hadoken_holding_od
akuma,gou_hadoken_max_holding_light
akuma,gou_hadoken_max_holding_medium
akuma,gou_hadoken_max_holding_heavy
cammy,spiral_arrow_holding_heavy
cammy,cannon_spike_holding_heavy
dhalsim,yoga_teleport
dhalsim,p_yoga_teleport_backward
dhalsim,k_yoga_teleport_forward
dhalsim,k_yoga_teleport_backward
e_honda,sumo_spirit_light_hundred_hand_slap
e_honda,sumo_spirit_medium_hundred_hand_slap
e_honda,sumo_spirit_heavy_hundred_hand_slap
e_honda,sumo_spirit_od_hundred_hand_slap
guile,sonic_break
jamie,freeflow_strikes_1hit_light
jamie,freeflow_strikes_1hit_medium
jamie,freeflow_strikes_1hit_heavy
jamie,freeflow_strikes_1hit_od
jp,departure_window_double_warp_od
jp,departure_window
jp,departure_shadow_od
jp,departure_shadow
juri,fuha_saihasho
juri,fuha_ankensatsu
juri,fuha_go_ohsatsu
kimberly,arc_step_od
kimberly,arc_step
lily,windclad_light_condor_spire
lily,windclad_medium_condor_spire
lily,windclad_heavy_condor_spire
lily,windclad_od_condor_spire
lily,windclad_light_tomahawk_buster
lily,windclad_medium_tomahawk_buster
lily,windclad_heavy_tomahawk_buster
lily,windclad_od_tomahawk_buster
luke,flash_knuckle_perfect_light
luke,flash_knuckle_perfect_medium
luke,flash_knuckle_perfect_heavy
mai,flame_light_kachousen
mai,flame_light_kachousen_holding
mai,flame_medium_kachousen
mai,flame_medium_kachousen_holding
mai,flame_heavy_kachousen
mai,flame_heavy_kachousen_holding
mai,flame_od_kachousen
mai,flame_od_kachousen_holding
mai,flame_light_ryuuenbu
mai,flame_medium_ryuuenbu
mai,flame_heavy_ryuuenbu
mai,flame_od_ryuuenbu
mai,flame_light_hissatsu_shinobi_bachi
mai,flame_medium_hissatsu_shinobi_bachi
mai,flame_heavy_hissatsu_shinobi_bachi
mai,flame_od_hissatsu_shinobi_bachi
mai,flame_light_hishou_ryuuenjin
mai,flame_medium_hishou_ryuuenjin
mai,flame_heavy_hishou_ryuuenjin
mai,flame_od_hishou_ryuuenjin
manon,renverse_feint_light
manon,renverse_feint_medium
manon,renverse_feint_heavy
manon,renverse_feint_od
rashid,buffed_light_spinning_mixer
rashid,buffed_medium_spinning_mixer
rashid,buffed_heavy_spinning_mixer
rashid,buffed_od_spinning_mixer
rashid,buffed_light_eagle_spike
rashid,buffed_medium_eagle_spike
rashid,buffed_heavy_eagle_spike
rashid,buffed_od_eagle_spike
ryu,denjin_charge_hadoken
ryu,denjin_charge_od_hadoken
ryu,denjin_charge_hashogeki
ryu,denjin_charge_od_hashogeki
"""

PREDICATE_SQL = """
SELECT c.code, m.code FROM moves m JOIN characters c ON c.id = m.character_id
WHERE m.category = 'special' AND m.is_derived = 0 AND m.startup_basis = 'standalone'
  AND m.startup IS NOT NULL AND m.total IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM move_derivations d WHERE d.child_move_id = m.id)
"""

EXPECTED_PREDICATE = 584
EXPECTED_TOTAL = 659


def parse_add() -> set[tuple[str, str]]:
    out = set()
    for line in ADD.strip().splitlines():
        ch, code = line.strip().split(",")
        out.add((ch, code))
    return out


def predicate_rows(root: Path) -> set[tuple[str, str]]:
    db = sqlite3.connect(":memory:")
    for f in sorted(glob.glob(str(root / "migrations" / "*.up.sql"))):
        db.executescript(Path(f).read_text(encoding="utf-8"))
    return set(db.execute(PREDICATE_SQL).fetchall())


def plus(v: str, d: int) -> str:
    return str(int(v) + d)


def rush_row(orig: dict[str, str], header: list[str]) -> dict[str, str]:
    row = {k: "" for k in header}
    row.update(
        character_code=orig["character_code"],
        move_code="rush_" + orig["move_code"],
        category="rush_variant",
        name_ja=orig["name_ja"] + "(ラッシュ)",
        startup=plus(orig["startup"], RUSH_STARTUP_DELTA),
        active=orig["active"],
        recovery=orig["recovery"],
        total=plus(orig["total"], RUSH_TOTAL_DELTA),
        on_hit=orig["on_hit"],
        on_block=orig["on_block"],
        damage=orig["damage"],
        is_aerial="false",
        is_projectile=orig["is_projectile"],
        is_derived="true",
        original_move_code=orig["move_code"],
        startup_basis="through",
        fastest_unreachable=orig["fastest_unreachable"],
    )
    return row


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--dry-run", action="store_true")
    args = ap.parse_args()
    root = Path(__file__).resolve().parent.parent

    base = predicate_rows(root)
    add = parse_add()
    if len(base) != EXPECTED_PREDICATE:
        print(f"述語の行 = {len(base)}, want {EXPECTED_PREDICATE}(Plan の数え直しと違う)", file=sys.stderr)
        return 1
    if not set(EXCLUDE) <= base:
        print(f"EXCLUDE が述語に無い: {set(EXCLUDE) - base}", file=sys.stderr)
        return 1
    if add & base:
        print(f"ADD が述語と重なる: {add & base}", file=sys.stderr)
        return 1
    targets = (base - set(EXCLUDE)) | add
    if len(targets) != EXPECTED_TOTAL:
        print(f"対象 = {len(targets)}, want {EXPECTED_TOTAL}", file=sys.stderr)
        return 1

    per_char: Counter[str] = Counter()
    found: set[tuple[str, str]] = set()
    for path in sorted((root / "character_data").glob("*.csv")):
        text = path.read_text(encoding="utf-8")
        reader = csv.DictReader(io.StringIO(text))
        header = list(reader.fieldnames or [])
        rows = list(reader)
        by_code = {r["move_code"]: r for r in rows}
        for r in rows:
            if r["category"] == "rush_variant" and by_code.get(r["original_move_code"], {}).get("category") == "special":
                print(f"{path.name}: 元が special の rush_variant が既に在る({r['move_code']})。二度回さない", file=sys.stderr)
                return 1
        new_rows = []
        for r in rows:
            key = (r["character_code"], r["move_code"])
            if key not in targets:
                continue
            if r["category"] != "special" or not r["startup"] or not r["total"]:
                print(f"{key}: special で発生 ・全体を持つ行でない", file=sys.stderr)
                return 1
            nr = rush_row(r, header)
            if nr["move_code"] in by_code:
                print(f"{key}: {nr['move_code']} が既に在る", file=sys.stderr)
                return 1
            new_rows.append(nr)
            found.add(key)
        if not new_rows:
            continue
        per_char[path.stem] = len(new_rows)
        if args.dry_run:
            continue
        buf = io.StringIO()
        w = csv.DictWriter(buf, fieldnames=header, lineterminator="\n")
        for nr in new_rows:
            w.writerow(nr)
        if not text.endswith("\n"):
            text += "\n"
        path.write_text(text + buf.getvalue(), encoding="utf-8")

    if found != targets:
        print(f"CSV に無い対象: {sorted(targets - found)}", file=sys.stderr)
        return 1
    print(f"total={sum(per_char.values())} (述語 {len(base)} − 除外 {len(EXCLUDE)} ＋ 追加 {len(add)})")
    print(" ".join(f"{k}:{v}" for k, v in sorted(per_char.items())))
    return 0


if __name__ == "__main__":
    sys.exit(main())
