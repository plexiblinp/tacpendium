import { useEffect } from "react";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { act, fireEvent, render } from "@testing-library/react";
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { SHORTCUT_PREFIX_TIMEOUT_MS } from "@/features/gamepad/shortcut";
import { SIMULTANEOUS_PRESS_WINDOW_MS } from "@/features/gamepad/stepDetection";
import type { GamepadProfile, GamepadSnapshot } from "@/features/gamepad/types";
import type {
  GamepadConnectionStatus,
  GamepadSampleListener,
} from "@/features/gamepad/useGamepadPolling";
import { KEYBOARD_BINDINGS_STORAGE_KEY } from "@/features/keyboard/keyboard-storage";
import { createEmptyBindings, withBinding } from "@/features/keyboard/types";
import type { KeyboardBindings, KeyboardTarget } from "@/features/keyboard/types";
import { registerModalOpen } from "@/lib/modal-presence";

import { PhysicalInputProvider, usePhysicalInputContext } from "./PhysicalInputProvider";
import type { PhysicalInputContextValue } from "./PhysicalInputProvider";

// 出力全体を凍結する golden(段 0)。シナリオ(操作の列)ごとに、各手番の後の
//   effects＝(a) context が配る値のうち前から変わったもの(描画ごと)
//           (b) 受け手の面へ渡したコールバック(確定した候補 ・操作)
//   を 1 本の列に呼ぶ順で、JSON の期待値と丸ごと比べる。
// 本部品は DOM を描かない(children をそのまま返す)ため、dom の欄は持たない。文言も持たない
//   (t の呼び出しが 0)ため、言語は切り替えない。
//
// 入力は 2 つの供給元の両方から入れる。キーボードは本物の useKeyboardInput へ window の
//   keydown ／ keyup を送る。ゲームパッドは既定でポーリングを差し替えてフレームを直接押し込み、
//   名前が real- で始まるシナリオだけ本物のポーリングを通す(navigator.getGamepads と
//   requestAnimationFrame を差し替える)。時計は偽のタイマーと performance.now を手で握る。
//
// 期待値の更新: cd web && TACPENDIUM_UPDATE_GOLDEN=1 pnpm exec vitest run <本ファイル>
//   (意図して振る舞いを変えたときだけ。差分を読み、変えたい所だけが変わったことを確かめる)
const GOLDEN_PATH = join(
  process.cwd(),
  "src/features/physical-input/testdata/physical-input-provider.golden.json",
);
const UPDATE = process.env.TACPENDIUM_UPDATE_GOLDEN === "1";

// ---- 記録(呼ぶ順を 1 本の列で持つ) ----
type Effect = Record<string, unknown>;
let effects: Effect[] = [];

/** オブジェクトのキーを並べた形にする(キーの並びは外から観測できない)。 */
function sortKeys(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sortKeys);
  if (value !== null && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const key of Object.keys(value as Record<string, unknown>).sort()) {
      out[key] = sortKeys((value as Record<string, unknown>)[key]);
    }
    return out;
  }
  return value;
}

function record(effect: Effect) {
  effects.push(sortKeys(effect) as Effect);
}

// ---- ゲームパッド ----
const PAD_ID = "golden-pad";

const IDX = {
  up: 0,
  down: 1,
  left: 2,
  right: 3,
  light_punch: 4,
  medium_punch: 5,
  heavy_punch: 6,
  light_kick: 7,
  medium_kick: 8,
  heavy_kick: 9,
  drive_impact: 10,
  drive_parry: 11,
  throw: 12,
  shortcut_prefix: 13,
} as const;
type PadButtonName = keyof typeof IDX;
/** 末尾の `~` は「押されていないが値が残っている」(アナログ)を表す。 */
type PadButton = PadButtonName | `${PadButtonName}~`;

const PAD_BUTTONS: GamepadProfile["buttons"] = {
  light_punch: { kind: "button", index: IDX.light_punch },
  medium_punch: { kind: "button", index: IDX.medium_punch },
  heavy_punch: { kind: "button", index: IDX.heavy_punch },
  light_kick: { kind: "button", index: IDX.light_kick },
  medium_kick: { kind: "button", index: IDX.medium_kick },
  heavy_kick: { kind: "button", index: IDX.heavy_kick },
  drive_impact: { kind: "button", index: IDX.drive_impact },
  drive_parry: { kind: "button", index: IDX.drive_parry },
  throw: { kind: "button", index: IDX.throw },
};

const PAD_DIRECTIONS: GamepadProfile["directions"] = {
  up: { kind: "button", index: IDX.up },
  down: { kind: "button", index: IDX.down },
  left: { kind: "button", index: IDX.left },
  right: { kind: "button", index: IDX.right },
};

// ★同じ参照を返し続ける(毎回新しい profile を返すと判定層が差し替えとみなす)。
const PROFILE_WITH_PREFIX: GamepadProfile = {
  version: 1,
  padId: PAD_ID,
  browserKey: "test-browser",
  directions: PAD_DIRECTIONS,
  buttons: {
    ...PAD_BUTTONS,
    shortcut_prefix: { kind: "button", index: IDX.shortcut_prefix },
  },
};

const PROFILE_WITHOUT_PREFIX: GamepadProfile = {
  version: 1,
  padId: PAD_ID,
  browserKey: "test-browser",
  directions: PAD_DIRECTIONS,
  buttons: PAD_BUTTONS,
};

const SNAPSHOT_META: GamepadSnapshot = {
  id: PAD_ID,
  index: 0,
  mapping: "standard",
  buttons: [],
  axes: [],
  timestamp: 0,
};

let pollingMode: "stub" | "real" = "stub";
let stubListener: GamepadSampleListener | null = null;
let stubStatus: GamepadConnectionStatus = "idle";
let profileState: GamepadProfile | null = null;

vi.mock("@/features/gamepad/useGamepadPolling", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("@/features/gamepad/useGamepadPolling")>();
  return {
    ...actual,
    useGamepadPolling: (enabled: boolean, onSample?: GamepadSampleListener) => {
      // ★シナリオの途中で切り替えない(フックの数が変わる)。描画の前に決める。
      if (pollingMode === "real") return actual.useGamepadPolling(enabled, onSample);
      stubListener = enabled ? (onSample ?? null) : null;
      return {
        status: enabled ? stubStatus : "idle",
        snapshot: enabled && stubStatus === "connected" ? SNAPSHOT_META : null,
        axesBaseline: null,
        getFrameIntervalMs: () => null,
      };
    },
  };
});

const saveProfileStub = () => true;
const removeProfileStub = () => true;

vi.mock("@/features/gamepad/useGamepadProfiles", () => ({
  useGamepadProfiles: () => ({
    browserKey: "test-browser",
    profile: profileState,
    source: profileState === null ? "none" : "saved",
    saveProfile: saveProfileStub,
    removeProfile: removeProfileStub,
  }),
}));

// ---- 時計 ----
let clock = 1000;

// ---- 本物のポーリングのための差し替え ----
let realPads: Gamepad[] = [];
let rafQueue = new Map<number, FrameRequestCallback>();
let rafSeq = 0;

function padButtons(pressed: readonly PadButton[]) {
  return Array.from({ length: 16 }, (_, i) => {
    const on = pressed.some((b) => IDX[b as PadButtonName] === i);
    const analog = pressed.some((b) => b.endsWith("~") && IDX[b.slice(0, -1) as PadButtonName] === i);
    return { pressed: on, touched: on || analog, value: on ? 1 : analog ? 0.5 : 0 };
  });
}

function makePad(pressed: readonly PadButton[]): Gamepad {
  return {
    id: PAD_ID,
    index: 0,
    mapping: "standard",
    connected: true,
    buttons: padButtons(pressed),
    axes: [0, 0, 0, 0],
    timestamp: clock,
  } as unknown as Gamepad;
}

// ---- キーボード ----
const KEY = {
  up: "KeyW",
  down: "KeyS",
  left: "KeyA",
  right: "KeyD",
  light_punch: "KeyU",
  medium_punch: "KeyI",
  heavy_punch: "KeyO",
  light_kick: "KeyJ",
  medium_kick: "KeyK",
  heavy_kick: "KeyL",
  delete: "Backspace",
  save: "KeyP",
  modifier: "KeyM",
  command_mode: "KeyC",
} as const;

function fullBindings(): KeyboardBindings {
  let bindings = createEmptyBindings();
  for (const [target, code] of Object.entries(KEY)) {
    bindings = withBinding(bindings, target as KeyboardTarget, { code, label: code });
  }
  return bindings;
}

const DIR_KEYS: Record<string, readonly string[]> = {
  "1": [KEY.down, KEY.left],
  "2": [KEY.down],
  "3": [KEY.down, KEY.right],
  "4": [KEY.left],
  "5": [],
  "6": [KEY.right],
  "7": [KEY.up, KEY.left],
  "8": [KEY.up],
  "9": [KEY.up, KEY.right],
};

// ---- context の写し(関数は持たない) ----
let latestCtx: PhysicalInputContextValue | null = null;
let lastProjection: Record<string, string> = {};

function project(ctx: PhysicalInputContextValue): Record<string, unknown> {
  return {
    status: ctx.status,
    snapshot:
      ctx.snapshot === null
        ? null
        : {
            id: ctx.snapshot.id,
            index: ctx.snapshot.index,
            pressed: ctx.snapshot.buttons
              .map((b, i) => (b.pressed ? i : -1))
              .filter((i) => i >= 0),
          },
    axesBaseline: ctx.axesBaseline,
    padId: ctx.padId,
    browserKey: ctx.browserKey,
    profile:
      ctx.profile === null
        ? null
        : ctx.profile.buttons.shortcut_prefix
          ? "with-prefix"
          : "without-prefix",
    source: ctx.source,
    held: ctx.held,
    ownerId: ctx.ownerId,
    shortcut: ctx.shortcut,
    commandMode: ctx.commandMode,
    keyboardRegistered: ctx.keyboard.registered,
    keyboardCapturing: ctx.keyboard.capturing,
    keyboardBound: {
      moves: Object.keys(ctx.keyboard.bindings.moves).sort(),
      actions: Object.keys(ctx.keyboard.bindings.actions).sort(),
    },
    available: ctx.available,
  };
}

function Probe() {
  const ctx = usePhysicalInputContext();
  latestCtx = ctx;
  const projection = project(ctx);
  const changed: Record<string, unknown> = {};
  const next: Record<string, string> = {};
  for (const [key, value] of Object.entries(projection)) {
    const json = JSON.stringify(sortKeys(value));
    next[key] = json;
    if (lastProjection[key] !== json) changed[key] = value;
  }
  lastProjection = next;
  if (Object.keys(changed).length > 0) record({ ev: "ctx", ...changed });
  return null;
}

/**
 * 名前が N で始まる面は受け取り口を置かない(登録だけする)。
 * 名前が M で始まる面は、操作 command_mode を受けたらその場でモードを入切する(本物の入力面と同じ)。
 */
function Surface({ id }: { id: string }) {
  const withHandlers = !id.startsWith("N");
  const { registerSurface, unregisterSurface, setStepHandler, setActionHandler } =
    usePhysicalInputContext();
  useEffect(() => {
    registerSurface(id);
    return () => unregisterSurface(id);
  }, [id, registerSurface, unregisterSurface]);
  useEffect(() => {
    if (!withHandlers) return;
    setStepHandler(id, (candidate) => record({ ev: "candidate", to: id, candidate }));
    return () => setStepHandler(id, null);
  }, [id, setStepHandler, withHandlers]);
  useEffect(() => {
    if (!withHandlers) return;
    setActionHandler(id, (event) => {
      record({ ev: "action", to: id, action: event.action });
      if (id.startsWith("M") && event.action === "command_mode") {
        latestCtx!.setCommandModeActive(!latestCtx!.commandMode.active);
      }
    });
    return () => setActionHandler(id, null);
  }, [id, setActionHandler, withHandlers]);
  return null;
}

function Tree({
  surfaces,
  withInput,
  outside,
}: {
  surfaces: readonly string[];
  withInput: boolean;
  outside: boolean;
}) {
  if (outside) return <Probe />;
  return (
    <PhysicalInputProvider>
      <Probe />
      {surfaces.map((id) => (
        <Surface key={id} id={id} />
      ))}
      {withInput && <input aria-label="editable" />}
    </PhysicalInputProvider>
  );
}

// ---- 操作 ----
interface Harness {
  keyDown: (code: string, repeat?: boolean) => void;
  keyUp: (code: string) => void;
  tap: (code: string) => void;
  roll: (sequence: string) => void;
  /** ゲームパッドの押下集合を 1 フレーム流す(差し替えでも本物でも)。 */
  pad: (pressed: readonly PadButton[]) => void;
  /** 本物のポーリングの 1 フレーム(押下を変えない)。 */
  frame: () => void;
  /** 本物のポーリングで getGamepads が返す機体を空にする。 */
  unplug: () => void;
  disconnectEvent: (index: number) => void;
  advance: (ms: number) => void;
  closeWindow: () => void;
  claim: (id: string) => void;
  /** 受け手を移すのと同じ act の中で窓を閉じる(1 回の描画にまとまる)。 */
  claimAndCloseWindow: (id: string) => void;
  register: (id: string) => void;
  /** context の関数をすべて呼び、戻り値を記録する。 */
  callAll: () => void;
  mode: (active: boolean) => void;
  capture: (id: string, capturing: boolean) => void;
  saveBindings: (bindings: KeyboardBindings) => void;
  clearBindings: () => void;
  surfaces: (ids: readonly string[]) => void;
  status: (status: GamepadConnectionStatus) => void;
  profile: (profile: GamepadProfile | null) => void;
  openModal: () => void;
  closeModal: () => void;
  focusInput: () => void;
  blurInput: () => void;
  windowBlur: () => void;
  hide: () => void;
}

type Step = [label: string, run: (h: Harness) => void];

interface Scenario {
  name: string;
  /** 描画の前の状態(既定＝キーボードの全割当 ・差し替えのポーリング ・未接続 ・プロファイルなし ・面 A)。 */
  keyboard?: boolean;
  polling?: "stub" | "real";
  status?: GamepadConnectionStatus;
  profile?: GamepadProfile | null;
  surfaces?: readonly string[];
  withInput?: boolean;
  /** provider を張らずに描く(既定値の確認)。 */
  outside?: boolean;
  steps: Step[];
}

interface Frame {
  step: string;
  effects: Effect[];
}

function runScenario(s: Scenario): Frame[] {
  effects = [];
  lastProjection = {};
  latestCtx = null;
  pollingMode = s.polling ?? "stub";
  stubStatus = s.status ?? "idle";
  profileState = s.profile === undefined ? null : s.profile;
  if (s.keyboard ?? true) {
    localStorage.setItem(KEYBOARD_BINDINGS_STORAGE_KEY, JSON.stringify(fullBindings()));
  }
  let surfaces: readonly string[] = s.surfaces ?? ["A"];
  const withInput = s.withInput ?? false;
  const outside = s.outside ?? false;
  const releaseModals: Array<() => void> = [];
  let padPressed: readonly PadButton[] = [];

  const tree = () => <Tree surfaces={surfaces} withInput={withInput} outside={outside} />;
  const view = render(tree());
  const rerender = () => view.rerender(tree());
  const frames: Frame[] = [{ step: "描画", effects }];
  effects = [];

  const runFrame = () => {
    const callbacks = [...rafQueue.values()];
    rafQueue = new Map();
    act(() => {
      for (const cb of callbacks) cb(clock);
    });
  };

  const h: Harness = {
    keyDown: (code, repeat = false) => {
      clock += 10;
      act(() => {
        fireEvent.keyDown(window, { code, key: code, repeat });
      });
    },
    keyUp: (code) => {
      clock += 10;
      act(() => {
        fireEvent.keyUp(window, { code, key: code });
      });
    },
    tap: (code) => {
      h.keyDown(code);
      h.keyUp(code);
    },
    roll: (sequence) => {
      let held: readonly string[] = [];
      for (const digit of sequence) {
        const next = DIR_KEYS[digit];
        for (const code of held) if (!next.includes(code)) h.keyUp(code);
        for (const code of next) if (!held.includes(code)) h.keyDown(code);
        held = next;
      }
      for (const code of held) h.keyUp(code);
    },
    pad: (pressed) => {
      clock += 10;
      padPressed = pressed;
      if (pollingMode === "real") {
        realPads = [makePad(pressed)];
        runFrame();
        return;
      }
      act(() => {
        stubListener?.(
          { ...SNAPSHOT_META, buttons: padButtons(pressed), timestamp: clock },
          clock,
        );
      });
    },
    frame: () => {
      clock += 10;
      if (realPads.length > 0) realPads = [makePad(padPressed)];
      runFrame();
    },
    unplug: () => {
      clock += 10;
      realPads = [];
      runFrame();
    },
    disconnectEvent: (index) => {
      const event = new Event("gamepaddisconnected");
      Object.defineProperty(event, "gamepad", { value: { index } });
      act(() => {
        window.dispatchEvent(event);
      });
    },
    advance: (ms) => {
      act(() => {
        vi.advanceTimersByTime(ms);
      });
      clock += ms;
    },
    closeWindow: () => h.advance(SIMULTANEOUS_PRESS_WINDOW_MS),
    claim: (id) => act(() => latestCtx!.claimSurface(id)),
    register: (id) => act(() => latestCtx!.registerSurface(id)),
    claimAndCloseWindow: (id) => {
      act(() => {
        latestCtx!.claimSurface(id);
        vi.advanceTimersByTime(SIMULTANEOUS_PRESS_WINDOW_MS);
      });
      clock += SIMULTANEOUS_PRESS_WINDOW_MS;
    },
    callAll: () => {
      act(() => {
        const ctx = latestCtx!;
        const noop = () => {};
        record({
          ev: "calls",
          saveProfile: ctx.saveProfile(PROFILE_WITH_PREFIX),
          removeProfile: ctx.removeProfile(),
          saveBindings: ctx.keyboard.saveBindings(fullBindings()),
          registerSurface: ctx.registerSurface("A") ?? null,
          claimSurface: ctx.claimSurface("A") ?? null,
          setStepHandler: ctx.setStepHandler("A", noop) ?? null,
          setActionHandler: ctx.setActionHandler("A", noop) ?? null,
          setCommandModeActive: ctx.setCommandModeActive(true) ?? null,
          setCapturing: ctx.keyboard.setCapturing("A", true) ?? null,
          clearBindings: ctx.keyboard.clearBindings() ?? null,
          unregisterSurface: ctx.unregisterSurface("A") ?? null,
        });
      });
    },
    mode: (active) => act(() => latestCtx!.setCommandModeActive(active)),
    capture: (id, capturing) => act(() => latestCtx!.keyboard.setCapturing(id, capturing)),
    saveBindings: (bindings) => {
      act(() => {
        latestCtx!.keyboard.saveBindings(bindings);
      });
    },
    clearBindings: () => act(() => latestCtx!.keyboard.clearBindings()),
    surfaces: (ids) => {
      surfaces = ids;
      act(() => rerender());
    },
    status: (status) => {
      stubStatus = status;
      act(() => rerender());
    },
    profile: (profile) => {
      profileState = profile;
      act(() => rerender());
    },
    openModal: () => {
      act(() => {
        releaseModals.push(registerModalOpen());
      });
    },
    closeModal: () => {
      act(() => {
        releaseModals.pop()?.();
      });
    },
    focusInput: () => {
      act(() => {
        (view.container.querySelector("input") as HTMLInputElement).focus();
      });
    },
    blurInput: () => {
      act(() => {
        (view.container.querySelector("input") as HTMLInputElement).blur();
      });
    },
    windowBlur: () => {
      act(() => {
        fireEvent.blur(window);
      });
    },
    hide: () => {
      Object.defineProperty(document, "visibilityState", {
        configurable: true,
        get: () => "hidden",
      });
      act(() => {
        document.dispatchEvent(new Event("visibilitychange"));
      });
      Object.defineProperty(document, "visibilityState", {
        configurable: true,
        get: () => "visible",
      });
    },
  };

  for (const [label, run] of s.steps) {
    run(h);
    frames.push({ step: label, effects });
    effects = [];
  }
  while (releaseModals.length > 0) act(() => releaseModals.pop()?.());
  view.unmount();
  frames.push({ step: "外す", effects });
  effects = [];
  return frames;
}

// ---- シナリオ ----
const K = KEY;
const P_PREFIX: PadButton = "shortcut_prefix";

/** 1 ボタンを押して窓を閉じ、離して窓を閉じる。 */
const keyStep = (code: string): Step[] => [
  [`${code} を押す`, (h) => h.keyDown(code)],
  ["窓を閉じる", (h) => h.closeWindow()],
  [`${code} を離す`, (h) => h.keyUp(code)],
  ["窓を閉じる", (h) => h.closeWindow()],
];

const SCENARIOS: Scenario[] = [
  // ---------------- キーボード ----------------
  {
    name: "kb-unregistered",
    keyboard: false,
    steps: [
      [`${K.light_punch} を押す`, (h) => h.keyDown(K.light_punch)],
      ["窓を閉じる", (h) => h.closeWindow()],
      [`${K.light_punch} を離す`, (h) => h.keyUp(K.light_punch)],
      ["操作キーを叩く", (h) => h.tap(K.save)],
    ],
  },
  { name: "kb-single-step", steps: keyStep(K.light_punch) },
  {
    name: "kb-simultaneous-and-direction",
    steps: [
      ["下を押す", (h) => h.keyDown(K.down)],
      ["弱P を押す", (h) => h.keyDown(K.light_punch)],
      ["弱K を押す(窓の内)", (h) => h.keyDown(K.light_kick)],
      ["窓を閉じる", (h) => h.closeWindow()],
      ["弱P を離す", (h) => h.keyUp(K.light_punch)],
      ["弱K を離す", (h) => h.keyUp(K.light_kick)],
      ["下を離す", (h) => h.keyUp(K.down)],
      ["窓を閉じる", (h) => h.closeWindow()],
      ["強P を押す(窓の外で 2 つ目)", (h) => h.keyDown(K.heavy_punch)],
      ["中K を押す", (h) => {
        h.advance(SIMULTANEOUS_PRESS_WINDOW_MS + 10);
        h.keyDown(K.medium_kick);
      }],
      ["窓を閉じる", (h) => h.closeWindow()],
      ["離す", (h) => {
        h.keyUp(K.heavy_punch);
        h.keyUp(K.medium_kick);
      }],
      ["窓を閉じる", (h) => h.closeWindow()],
    ],
  },
  {
    name: "kb-key-repeat",
    steps: [
      ["弱P を押す", (h) => h.keyDown(K.light_punch)],
      ["弱P の自動反復", (h) => h.keyDown(K.light_punch, true)],
      ["弱P をもう一度 keydown(反復の印なし)", (h) => h.keyDown(K.light_punch)],
      ["窓を閉じる", (h) => h.closeWindow()],
      ["弱P を離す", (h) => h.keyUp(K.light_punch)],
      ["割り当てていないキー", (h) => h.tap("KeyZ")],
      ["窓を閉じる", (h) => h.closeWindow()],
    ],
  },
  {
    name: "kb-action-keys",
    steps: [
      ["削除", (h) => h.tap(K.delete)],
      ["保存", (h) => h.tap(K.save)],
      ["修飾", (h) => h.tap(K.modifier)],
      ["コマンド技入力", (h) => h.tap(K.command_mode)],
      ["保存の自動反復", (h) => h.keyDown(K.save, true)],
    ],
  },
  {
    name: "kb-capturing-two-surfaces",
    surfaces: ["A", "B"],
    steps: [
      ["A が登録中を申告", (h) => h.capture("A", true)],
      ...keyStep(K.light_punch),
      ["B が登録中を申告", (h) => h.capture("B", true)],
      ["A が登録中を解く", (h) => h.capture("A", false)],
      ...keyStep(K.light_punch),
      ["B が登録中を解く", (h) => h.capture("B", false)],
      ...keyStep(K.light_punch),
    ],
  },
  {
    name: "kb-clear-and-save-bindings",
    steps: [
      ["弱P を押したまま", (h) => h.keyDown(K.light_punch)],
      ["窓を閉じる", (h) => h.closeWindow()],
      ["割当を全消去", (h) => h.clearBindings()],
      ["弱P を離す", (h) => h.keyUp(K.light_punch)],
      ...keyStep(K.light_punch),
      ["割当を保存", (h) => h.saveBindings(fullBindings())],
      ...keyStep(K.light_punch),
    ],
  },
  {
    name: "kb-editable-focus-and-release-all",
    withInput: true,
    steps: [
      ["入力欄へ focus", (h) => h.focusInput()],
      ...keyStep(K.light_punch),
      ["入力欄から外す", (h) => h.blurInput()],
      ["弱P を押したまま", (h) => h.keyDown(K.light_punch)],
      ["window の blur", (h) => h.windowBlur()],
      ["窓を閉じる", (h) => h.closeWindow()],
      ["弱K を押したまま", (h) => h.keyDown(K.light_kick)],
      ["窓を閉じる", (h) => h.closeWindow()],
      ["画面が隠れる", (h) => h.hide()],
      ["窓を閉じる", (h) => h.closeWindow()],
    ],
  },

  // ---------------- ゲームパッド(差し替えのポーリング) ----------------
  {
    name: "pad-steps",
    status: "connected",
    profile: PROFILE_WITH_PREFIX,
    steps: [
      ["弱P", (h) => h.pad(["light_punch"])],
      ["窓を閉じる", (h) => h.closeWindow()],
      ["離す", (h) => h.pad([])],
      ["下 ＋ 弱P ＋ 弱K", (h) => h.pad(["down", "light_punch", "light_kick"])],
      ["窓を閉じる", (h) => h.closeWindow()],
      ["下だけ残す", (h) => h.pad(["down"])],
      ["窓を閉じる", (h) => h.closeWindow()],
      ["右下へ", (h) => h.pad(["down", "right"])],
      ["窓を閉じる", (h) => h.closeWindow()],
      ["離す", (h) => h.pad([])],
      ["窓を閉じる", (h) => h.closeWindow()],
      ["同じ押下のフレーム", (h) => h.pad([])],
      ["弱P", (h) => h.pad(["light_punch"])],
      ["弱K へ持ち替え(数は同じ)", (h) => h.pad(["light_kick"])],
      ["窓を閉じる", (h) => h.closeWindow()],
      ["離す", (h) => h.pad([])],
      ["窓を閉じる", (h) => h.closeWindow()],
    ],
  },
  {
    name: "pad-and-keyboard-merge",
    status: "connected",
    profile: PROFILE_WITH_PREFIX,
    steps: [
      ["パッドで弱P を押したまま", (h) => h.pad(["light_punch"])],
      ["窓を閉じる", (h) => h.closeWindow()],
      ["キーで弱K", (h) => h.keyDown(K.light_kick)],
      ["窓を閉じる", (h) => h.closeWindow()],
      ["パッドを離す", (h) => h.pad([])],
      ["窓を閉じる", (h) => h.closeWindow()],
      ["キーを離す", (h) => h.keyUp(K.light_kick)],
      ["窓を閉じる", (h) => h.closeWindow()],
      ["パッドの下 ＋ キーの右", (h) => {
        h.pad(["down"]);
        h.keyDown(K.right);
      }],
      ["窓を閉じる", (h) => h.closeWindow()],
      ["離す", (h) => {
        h.pad([]);
        h.keyUp(K.right);
      }],
      ["窓を閉じる", (h) => h.closeWindow()],
    ],
  },
  {
    name: "owner-routing",
    surfaces: ["A", "B"],
    steps: [
      ...keyStep(K.light_punch),
      ["A をもう一度登録", (h) => h.register("A")],
      ["受け手でない B を外す", (h) => h.surfaces(["A"])],
      ["B を戻す", (h) => h.surfaces(["A", "B"])],
      ["B が触る", (h) => h.claim("B")],
      ...keyStep(K.medium_punch),
      ["B がもう一度触る", (h) => h.claim("B")],
      ["削除キー", (h) => h.tap(K.delete)],
      ["B を外す", (h) => h.surfaces(["A"])],
      ...keyStep(K.heavy_punch),
      ["A を外す(面が 0)", (h) => h.surfaces([])],
      ...keyStep(K.heavy_punch),
      ["B を出す", (h) => h.surfaces(["B"])],
      ...keyStep(K.light_kick),
      ["A を足す", (h) => h.surfaces(["B", "A"])],
      ["A が触る", (h) => h.claim("A")],
      ["A を外す", (h) => h.surfaces(["B"])],
      ["保存キー", (h) => h.tap(K.save)],
      ["A を足す(2 回目)", (h) => h.surfaces(["B", "A"])],
      ["弱P(窓が開いている)", (h) => h.keyDown(K.light_punch)],
      ["A が触るのと同時に窓が閉じる", (h) => h.claimAndCloseWindow("A")],
      ["弱P を離す", (h) => h.keyUp(K.light_punch)],
      ["窓を閉じる", (h) => h.closeWindow()],
    ],
  },
  {
    name: "owner-steps-burst",
    steps: [
      ["弱P", (h) => h.keyDown(K.light_punch)],
      ["窓を閉じる前に強P(窓の外)", (h) => {
        h.advance(SIMULTANEOUS_PRESS_WINDOW_MS + 5);
        h.keyDown(K.heavy_punch);
      }],
      ["離す", (h) => {
        h.keyUp(K.light_punch);
        h.keyUp(K.heavy_punch);
      }],
      ["窓を閉じる", (h) => h.closeWindow()],
      ...[1, 2, 3, 4, 5, 6].flatMap((i): Step[] => [
        [`弱K ${i}`, (h) => h.keyDown(K.light_kick)],
        ["窓を閉じる", (h) => h.closeWindow()],
        ["離す", (h) => h.keyUp(K.light_kick)],
        ["窓を閉じる", (h) => h.closeWindow()],
      ]),
    ],
  },
  {
    name: "pad-status-disconnect",
    status: "connected",
    profile: PROFILE_WITH_PREFIX,
    steps: [
      ["弱P を押したまま(窓は開いたまま)", (h) => h.pad(["light_punch"])],
      ["キーで右を押したまま", (h) => h.keyDown(K.right)],
      ["切断", (h) => h.status("disconnected")],
      ["窓を閉じる", (h) => h.closeWindow()],
      ["キーで弱K", (h) => h.keyDown(K.light_kick)],
      ["窓を閉じる", (h) => h.closeWindow()],
      ["キーを離す", (h) => {
        h.keyUp(K.light_kick);
        h.keyUp(K.right);
      }],
      ["再接続", (h) => h.status("connected")],
      ["弱P", (h) => h.pad(["light_punch"])],
      ["窓を閉じる", (h) => h.closeWindow()],
      ["離す", (h) => h.pad([])],
    ],
  },
  {
    name: "profile-change",
    status: "connected",
    profile: PROFILE_WITHOUT_PREFIX,
    steps: [
      ["前置きのボタン(未登録)", (h) => h.pad([P_PREFIX])],
      ["窓を閉じる", (h) => h.closeWindow()],
      ["離す", (h) => h.pad([])],
      ["前置きのあるプロファイルへ", (h) => h.profile(PROFILE_WITH_PREFIX)],
      ["前置き", (h) => h.pad([P_PREFIX])],
      ["離す", (h) => h.pad([])],
      ["強K", (h) => h.pad(["heavy_kick"])],
      ["離す", (h) => h.pad([])],
      ["プロファイルを外す", (h) => h.profile(null)],
    ],
  },

  // ---------------- 前置き(ショートカット) ----------------
  {
    name: "prefix-actions",
    status: "connected",
    profile: PROFILE_WITH_PREFIX,
    steps: [
      ...(
        [
          ["heavy_kick", "削除"],
          ["heavy_punch", "保存"],
          ["medium_punch", "修飾"],
          ["light_kick", "コマンド技入力"],
        ] as const
      ).flatMap(([button, label]): Step[] => [
        ["前置き", (h) => h.pad([P_PREFIX])],
        ["前置きを離す", (h) => h.pad([])],
        [`${label}の後続`, (h) => h.pad([button])],
        ["離す", (h) => h.pad([])],
        ["窓を閉じる", (h) => h.closeWindow()],
      ]),
      ["前置きを押したまま後続(同じフレーム)", (h) => h.pad([P_PREFIX, "heavy_kick"])],
      ["後続だけ離す", (h) => h.pad([P_PREFIX])],
      ["後続をもう一度", (h) => h.pad([P_PREFIX, "heavy_kick"])],
      ["離す", (h) => h.pad([])],
      ["窓を閉じる", (h) => h.closeWindow()],
    ],
  },
  {
    name: "prefix-cancel-and-unassigned",
    status: "connected",
    profile: PROFILE_WITH_PREFIX,
    steps: [
      ["前置き", (h) => h.pad([P_PREFIX])],
      ["離す", (h) => h.pad([])],
      ["割り当ての無い弱P", (h) => h.pad(["light_punch"])],
      ["窓を閉じる", (h) => h.closeWindow()],
      ["離す", (h) => h.pad([])],
      ["前置きをもう一度(取消)", (h) => h.pad([P_PREFIX])],
      ["離す", (h) => h.pad([])],
      ["弱P", (h) => h.pad(["light_punch"])],
      ["窓を閉じる", (h) => h.closeWindow()],
      ["離す", (h) => h.pad([])],
      ["窓を閉じる", (h) => h.closeWindow()],
      ["キーの操作は前置き中でも直接", (h) => {
        h.pad([P_PREFIX]);
        h.tap(K.save);
      }],
      ["離して取消", (h) => {
        h.pad([]);
        h.pad([P_PREFIX]);
        h.pad([]);
      }],
      ["前置き中に切断", (h) => {
        h.pad([P_PREFIX]);
        h.pad([]);
        h.status("disconnected");
      }],
    ],
  },
  {
    name: "prefix-timeout",
    status: "connected",
    profile: PROFILE_WITH_PREFIX,
    steps: [
      ["弱P を押したまま前置き", (h) => h.pad(["light_punch"])],
      ["窓を閉じる", (h) => h.closeWindow()],
      ["前置き", (h) => h.pad(["light_punch", P_PREFIX])],
      ["前置きを離す", (h) => h.pad(["light_punch"])],
      ["時間切れの直前", (h) => h.advance(SHORTCUT_PREFIX_TIMEOUT_MS - 1)],
      ["時間切れ", (h) => h.advance(1)],
      ["弱P を離す", (h) => h.pad([])],
      ["窓を閉じる", (h) => h.closeWindow()],
      ["直後の強P", (h) => h.pad(["heavy_punch"])],
      ["窓を閉じる", (h) => h.closeWindow()],
      ["離す", (h) => h.pad([])],
      ["前置き(押したまま外す)", (h) => h.pad([P_PREFIX])],
    ],
  },
  {
    name: "prefix-held-followup",
    status: "connected",
    profile: PROFILE_WITH_PREFIX,
    steps: [
      ["強K を押したまま", (h) => h.pad(["heavy_kick"])],
      ["窓を閉じる", (h) => h.closeWindow()],
      ["前置き", (h) => h.pad(["heavy_kick", P_PREFIX])],
      ["前置きを離す", (h) => h.pad(["heavy_kick"])],
      ["強K の値だけ残る(押下なし)", (h) => h.pad(["heavy_kick~"])],
      ["強K を押し直す", (h) => h.pad(["heavy_kick"])],
      ["強K を離す", (h) => h.pad([])],
      ["強K", (h) => h.pad(["heavy_kick"])],
      ["離す", (h) => h.pad([])],
      ["窓を閉じる", (h) => h.closeWindow()],
    ],
  },

  // ---------------- コマンド技入力モード ----------------
  {
    name: "cmd-mode-keyboard",
    steps: [
      ["モードを入れる(サンプルなし)", (h) => h.mode(true)],
      ["もう一度入れる", (h) => h.mode(true)],
      ["236", (h) => h.roll("236")],
      ["弱P で確定", (h) => h.tap(K.light_punch)],
      ["22", (h) => h.roll("252")],
      ["弱P ＋ 強P で確定", (h) => {
        h.keyDown(K.light_punch);
        h.keyDown(K.heavy_punch);
        h.keyUp(K.light_punch);
        h.keyUp(K.heavy_punch);
      }],
      ["マクロでは確定しない", (h) => h.tap(K.right)],
      ["窓を閉じる", (h) => h.closeWindow()],
      ["抜ける(残りあり)", (h) => h.mode(false)],
      ["もう一度抜ける", (h) => h.mode(false)],
      ...keyStep(K.light_punch),
    ],
  },
  {
    name: "cmd-mode-leave-empty-and-held",
    status: "connected",
    profile: PROFILE_WITH_PREFIX,
    steps: [
      ["下 ＋ 弱K を押したまま", (h) => h.pad(["down", "light_kick"])],
      ["窓を閉じる", (h) => h.closeWindow()],
      ["モードを入れる", (h) => h.mode(true)],
      ["弱K の値だけ残る(押下なし)", (h) => h.pad(["down", "light_kick~"])],
      ["弱K を押し直す", (h) => h.pad(["down", "light_kick"])],
      ["弱K を離す", (h) => h.pad(["down"])],
      ["右下", (h) => h.pad(["down", "right"])],
      ["弱K で確定", (h) => h.pad(["down", "right", "light_kick"])],
      ["離す", (h) => h.pad([])],
      ["抜ける(残りなし)", (h) => h.mode(false)],
      ["窓を閉じる", (h) => h.closeWindow()],
      ["前置き → 弱K でモードの操作", (h) => {
        h.pad([P_PREFIX]);
        h.pad([]);
        h.pad(["light_kick"]);
        h.pad([]);
      }],
      ["モード中に前置き → 弱K", (h) => {
        h.mode(true);
        h.pad(["down"]);
        h.pad([P_PREFIX]);
        h.pad([]);
        h.pad(["light_kick"]);
        h.pad([]);
      }],
      ["モード中に切断", (h) => {
        h.mode(true);
        h.pad(["down"]);
        h.status("disconnected");
      }],
    ],
  },

  // ---------------- モーダル中の抑止 ----------------
  {
    name: "modal-keyboard",
    steps: [
      ["モーダルを開く", (h) => h.openModal()],
      ...keyStep(K.light_punch),
      ["操作キー", (h) => h.tap(K.save)],
      ["弱K を押したまま", (h) => h.keyDown(K.light_kick)],
      ["窓を閉じる", (h) => h.closeWindow()],
      ["モーダルを閉じる", (h) => h.closeModal()],
      ["窓を閉じる", (h) => h.closeWindow()],
      ["弱K を離す", (h) => h.keyUp(K.light_kick)],
      ["窓を閉じる", (h) => h.closeWindow()],
      ...keyStep(K.light_punch),
      ["操作キー", (h) => h.tap(K.save)],
    ],
  },
  {
    name: "modal-pending-window",
    steps: [
      ["弱P(窓が開いている)", (h) => h.keyDown(K.light_punch)],
      ["モーダルを開く", (h) => h.openModal()],
      ["窓を閉じる", (h) => h.closeWindow()],
      ["モーダルを閉じる", (h) => h.closeModal()],
      ["弱P を離す", (h) => h.keyUp(K.light_punch)],
      ["窓を閉じる", (h) => h.closeWindow()],
    ],
  },
  {
    name: "modal-pad-prefix-and-held",
    status: "connected",
    profile: PROFILE_WITH_PREFIX,
    steps: [
      ["前置き", (h) => h.pad([P_PREFIX])],
      ["離す", (h) => h.pad([])],
      ["モーダルを開く(前置きを抜ける)", (h) => h.openModal()],
      ["強K", (h) => h.pad(["heavy_kick"])],
      ["前置きを押したまま", (h) => h.pad(["heavy_kick", P_PREFIX])],
      ["弱P も", (h) => h.pad(["heavy_kick", P_PREFIX, "light_punch"])],
      ["窓を閉じる", (h) => h.closeWindow()],
      ["モーダルを閉じる", (h) => h.closeModal()],
      ["同じ押下のまま 1 フレーム", (h) => h.pad([P_PREFIX, "light_punch", "heavy_kick"])],
      ["窓を閉じる", (h) => h.closeWindow()],
      ["離す", (h) => h.pad([])],
      ["窓を閉じる", (h) => h.closeWindow()],
      ["2 つ重ねて開く", (h) => {
        h.openModal();
        h.openModal();
      }],
      ["1 つ閉じる(まだ開いている)", (h) => {
        h.closeModal();
        h.pad(["light_punch"]);
      }],
      ["もう 1 つ閉じる", (h) => h.closeModal()],
      ["離す", (h) => h.pad([])],
      ["窓を閉じる", (h) => h.closeWindow()],
    ],
  },
  {
    name: "modal-command-mode-kept",
    status: "connected",
    profile: PROFILE_WITH_PREFIX,
    steps: [
      ["モードを入れる", (h) => h.mode(true)],
      ["23", (h) => h.roll("23")],
      ["右を押したまま", (h) => h.keyDown(K.right)],
      ["モーダルを開く", (h) => h.openModal()],
      ["右を離す ・下", (h) => {
        h.keyUp(K.right);
        h.roll("2");
      }],
      ["弱P を押したまま", (h) => h.pad(["light_punch"])],
      ["モーダルを閉じる", (h) => h.closeModal()],
      ["弱P を離す", (h) => h.pad([])],
      ["6", (h) => h.roll("6")],
      ["弱P で確定", (h) => h.pad(["light_punch"])],
      ["離す", (h) => h.pad([])],
      ["モーダル中に抜ける操作キー", (h) => {
        h.openModal();
        h.tap(K.command_mode);
        h.closeModal();
      }],
      ["抜ける", (h) => h.mode(false)],
    ],
  },

  {
    name: "modal-pad-without-profile",
    status: "connected",
    profile: null,
    steps: [
      ["弱P のボタン(対応表なし)", (h) => h.pad(["light_punch"])],
      ["モーダルを開く", (h) => h.openModal()],
      ["離す", (h) => h.pad([])],
      ["モーダルを閉じる", (h) => h.closeModal()],
      ["キーで弱P", (h) => h.keyDown(K.light_punch)],
      ["窓を閉じる", (h) => h.closeWindow()],
      ["キーを離す", (h) => h.keyUp(K.light_punch)],
    ],
  },

  // ---------------- 受け手の調停の端 ----------------
  {
    name: "owner-without-handlers",
    status: "connected",
    profile: PROFILE_WITH_PREFIX,
    surfaces: ["N1"],
    steps: [
      ...keyStep(K.light_punch),
      ["操作キー", (h) => h.tap(K.save)],
      ["モードで確定", (h) => {
        h.mode(true);
        h.roll("2");
        h.tap(K.light_punch);
        h.roll("6");
        h.mode(false);
      }],
      ["受け取り口のある A を足す", (h) => h.surfaces(["N1", "A"])],
      ...keyStep(K.light_punch),
      ["A が触る", (h) => h.claim("A")],
      ...keyStep(K.light_punch),
    ],
  },
  {
    name: "cmd-mode-toggled-by-surface",
    status: "connected",
    profile: PROFILE_WITH_PREFIX,
    surfaces: ["M1"],
    steps: [
      ["前置き", (h) => h.pad([P_PREFIX])],
      ["前置きを押したまま弱K(モードへ入る)", (h) => h.pad([P_PREFIX, "light_kick"])],
      ["前置きを離す", (h) => h.pad(["light_kick"])],
      ["弱K を離す", (h) => h.pad([])],
      ["下 → 右下 → 右", (h) => {
        h.pad(["down"]);
        h.pad(["down", "right"]);
        h.pad(["right"]);
      }],
      ["弱P で確定", (h) => h.pad(["right", "light_punch"])],
      ["離す", (h) => h.pad([])],
      ["下", (h) => h.pad(["down"])],
      ["前置き → 弱K(モードを抜ける)", (h) => {
        h.pad(["down", P_PREFIX]);
        h.pad(["down"]);
        h.pad(["down", "light_kick"]);
      }],
      ["離す", (h) => h.pad([])],
      ["窓を閉じる", (h) => h.closeWindow()],
      ["キーの操作でモードへ", (h) => h.tap(K.command_mode)],
      ["4 → 弱P", (h) => {
        h.roll("4");
        h.tap(K.light_punch);
      }],
      ["キーの操作で抜ける", (h) => h.tap(K.command_mode)],
    ],
  },
  {
    name: "cmd-mode-surfaces-removed",
    steps: [
      ["モードを入れて方向を溜める", (h) => {
        h.mode(true);
        h.roll("4");
      }],
      ["面をすべて外す", (h) => h.surfaces([])],
      ["面を戻す", (h) => h.surfaces(["A"])],
      ...keyStep(K.light_punch),
    ],
  },
  {
    name: "fallback-outside-provider",
    outside: true,
    steps: [
      ["既定値の関数を呼ぶ", (h) => h.callAll()],
      ["キー入力", (h) => h.tap(K.light_punch)],
    ],
  },

  // ---------------- 本物のポーリング ----------------
  {
    name: "real-polling-frames-and-disconnect-event",
    polling: "real",
    profile: PROFILE_WITH_PREFIX,
    steps: [
      ["機体なしのフレーム", (h) => h.frame()],
      ["機体あり ・入力なし", (h) => h.pad([])],
      ["弱P(機体が選ばれる)", (h) => h.pad(["light_punch"])],
      ["同じ押下のフレーム", (h) => h.frame()],
      ["窓を閉じる", (h) => h.closeWindow()],
      ["下 ＋ 強K", (h) => h.pad(["light_punch", "down", "heavy_kick"])],
      ["窓を閉じる", (h) => h.closeWindow()],
      ["前置き → 強K", (h) => {
        h.pad([]);
        h.pad([P_PREFIX]);
        h.pad([]);
        h.pad(["heavy_kick"]);
        h.pad([]);
      }],
      ["別の機体の切断の通知", (h) => h.disconnectEvent(3)],
      ["弱P を押したまま", (h) => h.pad(["light_punch"])],
      ["切断の通知", (h) => h.disconnectEvent(0)],
      ["窓を閉じる", (h) => h.closeWindow()],
      ["次のフレーム", (h) => h.frame()],
    ],
  },
  {
    name: "real-polling-unplug",
    polling: "real",
    profile: PROFILE_WITH_PREFIX,
    steps: [
      ["弱P", (h) => h.pad(["light_punch"])],
      ["窓を閉じる", (h) => h.closeWindow()],
      ["機体が消える", (h) => h.unplug()],
      ["次のフレーム", (h) => h.frame()],
      ["キーで弱K", (h) => h.keyDown(K.light_kick)],
      ["窓を閉じる", (h) => h.closeWindow()],
      ["キーを離す", (h) => h.keyUp(K.light_kick)],
      ["面を外す(ループが止まる)", (h) => h.surfaces([])],
      ["フレーム", (h) => h.frame()],
    ],
  },
];

// ---- 実行 ----
const actual: Record<string, Frame[]> = {};
const expected: Record<string, Frame[]> | null = UPDATE
  ? null
  : (JSON.parse(readFileSync(GOLDEN_PATH, "utf8")) as Record<string, Frame[]>);

beforeEach(() => {
  vi.useFakeTimers();
  clock = 1000;
  vi.spyOn(performance, "now").mockImplementation(() => clock);
  localStorage.clear();
  realPads = [];
  rafQueue = new Map();
  rafSeq = 0;
  vi.stubGlobal("requestAnimationFrame", (cb: FrameRequestCallback) => {
    rafSeq += 1;
    rafQueue.set(rafSeq, cb);
    return rafSeq;
  });
  vi.stubGlobal("cancelAnimationFrame", (id: number) => {
    rafQueue.delete(id);
  });
  Object.defineProperty(navigator, "getGamepads", {
    configurable: true,
    value: () => realPads,
  });
});

afterEach(() => {
  // ★beforeEach で張った `navigator.getGamepads` を外す(後のファイルへ持ち越さない)。
  delete (navigator as unknown as { getGamepads?: unknown }).getGamepads;
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  localStorage.clear();
});

afterAll(() => {
  if (UPDATE) {
    mkdirSync(dirname(GOLDEN_PATH), { recursive: true });
    writeFileSync(GOLDEN_PATH, JSON.stringify(actual, null, 1) + "\n");
  }
});

describe("PhysicalInputProvider golden(配る値と受け手へ渡したものの全体)", () => {
  it("期待値のシナリオの集合が同じ", () => {
    if (UPDATE) return;
    expect(Object.keys(expected!).sort()).toEqual(SCENARIOS.map((s) => s.name).sort());
  });

  for (const s of SCENARIOS) {
    it(s.name, () => {
      const frames = runScenario(s);
      actual[s.name] = frames;
      if (!UPDATE) expect(frames).toEqual(expected![s.name]);
    });
  }
});
