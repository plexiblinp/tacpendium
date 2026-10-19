import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { Move } from "@/features/moves/types";
import type { Preset, PresetAliasDetail } from "@/features/preset/types";
import { queryKeys } from "@/lib/query-keys";

import "@/lib/i18n";
import { VirtualController } from "./VirtualController";

// M44-04(CHANGE-241): 6 タブの技ボタンに、設定の既定のプリセットの表記を添える。
// ★★【追補・2026-09-23 開発者の実機確認】見せ方は案 A＝「技名(公式名) ＋ 下に小さく表記」
//   (通常技タブの「LP ／ 弱P」と同じ subLabel)。縦幅は増えてよい(開発者)。
// ★最重要ゲート＝表記を添えても、押したときにレシピへ入る技が変わらないこと。

const CHAR_ID = 1;

function makeMove(id: number, code: string, category: string, nameJa: string): Move {
  return {
    id,
    characterId: CHAR_ID,
    code,
    category,
    isAerial: false,
    setupOnly: false,
    isDerived: false,
    nameJa,
  };
}

const MOVES: Move[] = [
  makeMove(1, "standing_light_punch", "normal", "立ち弱パンチ"),
  makeMove(9, "throw_forward", "throw", "前投げ"),
  makeMove(40, "collarbone_breaker", "unique", "鎖骨割り"),
  makeMove(41, "axe_kick", "unique", "かかと落とし"),
  makeMove(30, "hadoken_light", "special", "弱波動拳"),
  makeMove(31, "hadoken_medium", "special", "中波動拳"),
  makeMove(32, "hadoken_heavy", "special", "強波動拳"),
  makeMove(33, "hadoken_od", "special", "OD波動拳"),
  makeMove(50, "sa1_shinku_hadoken", "super_art", "SA1 真空波動拳"),
  makeMove(51, "sa2_shinha_shogeki_lv1", "super_art", "SA2 真波掌撃(Lv1)"),
  makeMove(160, "high_double_strike", "target_combo", "上段二連撃"),
  makeMove(172, "german_suplex", "throw", "ジャーマンスープレックス"),
  makeMove(180, "drink_level_3_hermits_elbow", "unique", "[酔いLv3]仙掌"),
  makeMove(181, "drink_level_2_swagger_step", "unique", "[酔いLv2]流酔拳"),
];

const STATES = JSON.stringify({
  states: [{ code: "drink_level", name_ja: "酔いレベル", type: "level" }],
});

const PRESETS: Preset[] = [
  { id: 1, code: "official_ja_move", name: "公式", isBuiltin: true },
  { id: 3, code: "numeric", name: "ナンバリング記法", isBuiltin: true },
  { id: 6, code: "custom_1", name: "カスタム", basePresetCode: "numeric", isBuiltin: false, userId: 1 },
];

function aliases(entries: Record<number, string>): PresetAliasDetail[] {
  return Object.entries(entries).map(([moveId, aliasText]) => {
    const m = MOVES.find((x) => x.id === Number(moveId))!;
    return {
      moveId: m.id,
      moveCode: m.code,
      moveCategory: m.category,
      characterId: CHAR_ID,
      aliasText,
      officialAliasText: m.nameJa ?? undefined,
    };
  });
}

// numeric の表記。★SA2(51)とキャラ固有状態の技 180 には表記を置かない
//   (実データでも numeric の表記が無い技がある＝混在の再現)。★前投げ(9)には置く
//   ——共通技タブが対象外であることを主張するため。
const NUMERIC = {
  40: "6MP",
  41: "4HK",
  30: "236LP",
  31: "236MP",
  32: "236HP",
  33: "236P+P",
  50: "236236P (SA1)",
  // ★M43-05 以降のターゲットコンボの形(合成の値。実データの ryu 上段二連撃は `5HP~5HK(TC)`)。
  160: "5LP~5MP(TC)",
  172: "63214P",
  181: "236K",
  9: "6LP+LK",
};

function renderVC(presetId: number, extra: (qc: QueryClient) => void = () => {}) {
  const onStepAdd = vi.fn();
  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: 5 * 60 * 1000 } },
  });
  qc.setQueryData(["command-index", CHAR_ID], { characterId: CHAR_ID, entries: {} });
  qc.setQueryData(["characters", { gameId: 1 }], [
    { id: CHAR_ID, gameId: 1, code: "jamie", nameJa: "ジェイミー", nameEn: "Jamie", customStates: STATES },
  ]);
  qc.setQueryData(queryKeys.config(), { defaults: { characterId: CHAR_ID, presetId } });
  qc.setQueryData(queryKeys.presets.all(), PRESETS);
  qc.setQueryData(queryKeys.presets.aliases(3, CHAR_ID, undefined), aliases(NUMERIC));
  extra(qc);
  render(
    <QueryClientProvider client={qc}>
      <VirtualController
        characterId={CHAR_ID}
        moves={MOVES}
        context="combo"
        onStepAdd={onStepAdd}
        onStepDelete={vi.fn()}
        stepCount={0}
      />
    </QueryClientProvider>,
  );
  return { onStepAdd, qc };
}

// ボタンの 1 段目(技名)と 2 段目(添えた表記)。★2 段目が無ければ null。
function mainOf(testId: string): string {
  return screen.getByTestId(testId).querySelectorAll("span")[0]?.textContent ?? "";
}
function subOf(testId: string): string | null {
  return screen.getByTestId(testId).querySelectorAll("span")[1]?.textContent ?? null;
}

describe("M44-04: 技ボタン＝技名 ＋ 既定のプリセットの小さい表記", () => {
  it("既定が official_ja_move(初期値)なら、6 タブとも いまのまま(表記を添えない)・別名を取りに行かない", async () => {
    const user = userEvent.setup();
    const { qc } = renderVC(1);
    await user.click(screen.getByTestId("recipe-tab-unique"));
    expect(mainOf("recipe-direct-collarbone_breaker")).toBe("鎖骨割り");
    expect(subOf("recipe-direct-collarbone_breaker")).toBeNull();
    await user.click(screen.getByTestId("recipe-tab-special"));
    expect(mainOf("recipe-special-family-hadoken")).toBe("波動拳");
    expect(subOf("recipe-special-family-hadoken")).toBeNull();
    await user.click(screen.getByTestId("recipe-tab-super-art"));
    expect(mainOf("recipe-direct-sa1_shinku_hadoken")).toBe("SA1 真空波動拳");
    // ★公式表記の別名は取得されない(nameJa と同じ段であり、通信を増やさない)。
    expect(qc.getQueryState(queryKeys.presets.aliases(1, CHAR_ID, undefined))).toBeUndefined();
  });

  it("★既定を numeric にすると、6 タブの技名の下に表記が出る(表記の無い技は技名だけ)", async () => {
    const user = userEvent.setup();
    renderVC(3);
    const expectBoth = (id: string, main: string, sub: string | null) => {
      expect(mainOf(id)).toBe(main);
      expect(subOf(id)).toBe(sub);
    };

    await user.click(screen.getByTestId("recipe-tab-unique"));
    expectBoth("recipe-direct-collarbone_breaker", "鎖骨割り", "6MP");
    expectBoth("recipe-direct-axe_kick", "かかと落とし", "4HK");
    // 表記が無い技は技名だけ(＝同じタブで混在する)。
    expectBoth("recipe-direct-drink_level_3_hermits_elbow", "[酔いLv3]仙掌", null);

    await user.click(screen.getByTestId("recipe-tab-target-combo"));
    expectBoth("recipe-target-combo-high_double_strike", "上段二連撃", "5LP~5MP(TC)");

    await user.click(screen.getByTestId("recipe-tab-special"));
    expectBoth("recipe-special-family-hadoken", "波動拳", "236P");
    // 選択中の名前は 1 行で「技名 表記」。
    expect(screen.getByTestId("recipe-special-selected-name").textContent).toBe("波動拳236P");
    expect(screen.getByTestId("recipe-special-selected-name").getAttribute("title")).toBe("波動拳 236P");

    await user.click(screen.getByTestId("recipe-tab-super-art"));
    expectBoth("recipe-direct-sa1_shinku_hadoken", "SA1 真空波動拳", "236236P (SA1)");
    expectBoth("recipe-direct-sa2_shinha_shogeki_lv1", "SA2 真波掌撃(Lv1)", null);

    await user.click(screen.getByTestId("recipe-tab-unclassified"));
    expectBoth("recipe-unclassified-german_suplex", "ジャーマンスープレックス", "63214P");

    await user.click(screen.getByTestId("recipe-tab-character-state"));
    expectBoth("recipe-character-state-drink_level_2_swagger_step", "[酔いLv2]流酔拳", "236K");
    expectBoth("recipe-character-state-drink_level_3_hermits_elbow", "[酔いLv3]仙掌", null);
  });

  it("読み上げ名は見える順の「技名 表記」。表記が無い技は従来どおり技名だけ", async () => {
    const user = userEvent.setup();
    renderVC(3);
    await user.click(screen.getByTestId("recipe-tab-unique"));
    const btn = screen.getByTestId("recipe-direct-collarbone_breaker");
    expect(btn.getAttribute("aria-label")).toBe("鎖骨割り 6MP");
    expect(screen.getByRole("button", { name: "鎖骨割り 6MP" })).toBe(btn);
    expect(btn.getAttribute("title")).toBeNull();
    const plain = screen.getByTestId("recipe-direct-drink_level_3_hermits_elbow");
    expect(plain.getAttribute("aria-label")).toBe("[酔いLv3]仙掌");
    // ★必殺技の強度ボタンの読み上げ名も系統の名前に追随する。
    await user.click(screen.getByTestId("recipe-tab-special"));
    expect(screen.getByTestId("recipe-special-strength-light").getAttribute("aria-label")).toBe(
      "波動拳 236P 弱",
    );
  });

  it("共通技タブは対象外: 表記が在っても添えない", async () => {
    const user = userEvent.setup();
    renderVC(3);
    await user.click(screen.getByTestId("recipe-tab-common"));
    expect(mainOf("recipe-common-throw_forward")).toBe("前投げ");
    expect(subOf("recipe-common-throw_forward")).toBeNull();
  });

  it("★★最重要ゲート: 表記を添えても、押したときに入る技は変わらない", async () => {
    const user = userEvent.setup();
    const pressed: Record<string, number[]> = { official: [], numeric: [] };
    for (const [key, presetId] of [["official", 1], ["numeric", 3]] as const) {
      const { onStepAdd } = renderVC(presetId);
      const click = async (tab: string, id: string) => {
        await user.click(screen.getByTestId(tab));
        await user.click(screen.getByTestId(id));
        pressed[key].push(onStepAdd.mock.lastCall![0].moveId);
      };
      await click("recipe-tab-unique", "recipe-direct-collarbone_breaker");
      await click("recipe-tab-target-combo", "recipe-target-combo-high_double_strike");
      // 必殺技は「系統を選ぶ(積まない)→ 強度を押す(積む)」の 2 押し。
      await user.click(screen.getByTestId("recipe-tab-special"));
      await user.click(screen.getByTestId("recipe-special-family-hadoken"));
      await user.click(screen.getByTestId("recipe-special-strength-medium"));
      pressed[key].push(onStepAdd.mock.lastCall![0].moveId);
      await click("recipe-tab-super-art", "recipe-direct-sa1_shinku_hadoken");
      await click("recipe-tab-unclassified", "recipe-unclassified-german_suplex");
      await click("recipe-tab-character-state", "recipe-character-state-drink_level_3_hermits_elbow");
      cleanup();
    }
    expect(pressed.numeric).toEqual(pressed.official);
    expect(pressed.numeric).toEqual([40, 160, 31, 50, 172, 180]);
  });

  it("カスタムプリセットを既定にすると、その表記が出る。無い技は基(base_preset_code)の表記", async () => {
    const user = userEvent.setup();
    renderVC(6, (qc) => {
      // ★カスタムは 40 だけ書き換えている。41 は持たない ⇒ 基の numeric「4HK」へ落ちる。
      qc.setQueryData(queryKeys.presets.aliases(6, CHAR_ID, undefined), aliases({ 40: "前中P" }));
    });
    await user.click(screen.getByTestId("recipe-tab-unique"));
    expect(subOf("recipe-direct-collarbone_breaker")).toBe("前中P");
    expect(subOf("recipe-direct-axe_kick")).toBe("4HK");
  });

  describe("読み込み中・取得失敗(useMoveAliasLookup)", () => {
    afterEach(() => {
      vi.restoreAllMocks();
    });

    it("当該プリセットの別名が取れなければ、表記を添えない(押せる)", async () => {
      vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("network down"));
      const user = userEvent.setup();
      // ★srk(5)の別名は seed しない ⇒ 取得に行って失敗する。
      const presets = [...PRESETS, { id: 5, code: "srk", name: "SRK", isBuiltin: true }];
      const { onStepAdd, qc } = renderVC(5, (c) => c.setQueryData(queryKeys.presets.all(), presets));
      await waitFor(() =>
        expect(qc.getQueryState(queryKeys.presets.aliases(5, CHAR_ID, undefined))?.status).toBe("error"),
      );
      await user.click(screen.getByTestId("recipe-tab-unique"));
      expect(mainOf("recipe-direct-collarbone_breaker")).toBe("鎖骨割り");
      expect(subOf("recipe-direct-collarbone_breaker")).toBeNull();
      await user.click(screen.getByTestId("recipe-direct-collarbone_breaker"));
      expect(onStepAdd).toHaveBeenLastCalledWith(expect.objectContaining({ moveId: 40 }));
    });

    it("★基のプリセットの別名が取れなくても、カスタムの表記は出す(巻き添えにしない)", async () => {
      vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("network down"));
      const user = userEvent.setup();
      const { qc } = renderVC(6, (c) => {
        // ★基(numeric=3)のキャッシュを消し、取得に行って失敗させる。
        c.removeQueries({ queryKey: queryKeys.presets.aliases(3, CHAR_ID, undefined) });
        c.setQueryData(queryKeys.presets.aliases(6, CHAR_ID, undefined), aliases({ 40: "前中P" }));
      });
      await waitFor(() =>
        expect(qc.getQueryState(queryKeys.presets.aliases(3, CHAR_ID, undefined))?.status).toBe("error"),
      );
      await user.click(screen.getByTestId("recipe-tab-unique"));
      expect(subOf("recipe-direct-collarbone_breaker")).toBe("前中P");
      // 基が取れないので、カスタムに無い技は表記を添えない。
      expect(subOf("recipe-direct-axe_kick")).toBeNull();
    });
  });
});
