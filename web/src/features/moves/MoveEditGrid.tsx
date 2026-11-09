import { useMemo, useState } from "react";
import type { TFunction } from "i18next";
import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";

import { WARNING_LABEL_KEYS } from "@/constants/move-warning";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { translateApiErrorCode } from "@/lib/api-error-message";
import type { Translate } from "@/lib/translate";

import { useGenerateRushVariant, useMoveDetail, useUpdateMove } from "./api";
import {
  isRushEligible,
  moveNeedsConfirmation,
  moveCategoryLabel,
  type Move,
  type UpdateMoveRequest,
} from "./types";

// 数値入力の文字列 → number|undefined 変換。空文字は undefined(未変更扱い)。
function parseNum(s: string): number | undefined {
  if (s.trim() === "") return undefined;
  const n = Number(s);
  return Number.isFinite(n) ? n : undefined;
}

function numStr(n: number | null | undefined): string {
  return n == null ? "" : String(n);
}

// raw_data(JSON)から notes(原文・表示のみ)と notes_tool(付記・編集可)を取り出す。
// 他のキー(command / condition_* / properties_extra / import_notes)は保持する(CHANGE-030)。
function parseRawData(raw: string | null | undefined): {
  notes: string;
  notesTool: string;
  obj: Record<string, unknown>;
} {
  if (!raw) return { notes: "", notesTool: "", obj: {} };
  try {
    const obj = JSON.parse(raw) as Record<string, unknown>;
    return {
      notes: typeof obj.notes === "string" ? obj.notes : "",
      notesTool: typeof obj.notes_tool === "string" ? obj.notes_tool : "",
      obj,
    };
  } catch {
    return { notes: "", notesTool: "", obj: {} };
  }
}

// fetchJSON は失敗時に `HTTP <status>: <body>` の Error を投げる(web/src/lib/api-client.ts)。
const HTTP_ERROR_PREFIX = /^HTTP \d+: /;

// moveErrorReason はトーストに出す失敗の理由を返す(M51-02a)。
// ★本文が API のエラー(`{ error: { code, message } }`)なら、コードに訳文が在れば訳文、無ければ
//   サーバの message(`translateApiErrorCode`)。★JSON でない(通信エラー等)ときは元の message を出す。
function moveErrorReason(e: Error, t: TFunction): string {
  try {
    const body = JSON.parse(e.message.replace(HTTP_ERROR_PREFIX, "")) as {
      error?: { code?: string; message?: string };
    } | null;
    const msg = body?.error?.message;
    if (msg) return translateApiErrorCode(body?.error?.code, msg, t);
  } catch {
    // JSON でない。下で元の message を出す。
  }
  return e.message;
}

interface MoveEditRowProps {
  move: Move;
  characterId: number;
  // この技のラッシュ版(rush_<code>)が既に同キャラ一覧に存在するか。存在時はラッシュ版ボタンを
  // 事前に非活性化する(M9-04、§4.2。後段の 409 経路は保険として残す)。
  rushVariantExists: boolean;
}

// MoveEditRow は 1 技の編集行。インライン編集・is_aerial トグル・ラッシュ版生成・notes 付記編集を担う。
function MoveEditRow({ move, characterId, rushVariantExists }: MoveEditRowProps) {
  const { t } = useTranslation();
  const updateMut = useUpdateMove(characterId);
  const rushMut = useGenerateRushVariant(characterId);

  const [total, setTotal] = useState(numStr(move.total));
  const [startup, setStartup] = useState(numStr(move.startup));
  const [active, setActive] = useState(numStr(move.active));
  const [onHit, setOnHit] = useState(numStr(move.onHit));
  const [onBlock, setOnBlock] = useState(numStr(move.onBlock));
  const [recovery, setRecovery] = useState(numStr(move.recovery));
  const [isAerial, setIsAerial] = useState(move.isAerial);

  const [expanded, setExpanded] = useState(false);
  const detail = useMoveDetail(expanded ? move.id : null);
  const [notesTool, setNotesTool] = useState<string | null>(null);

  const needsConfirm = moveNeedsConfirmation(move);
  const rushEligible = isRushEligible({ category: move.category, isAerial });
  // is_aerial をトグルしたが未保存の状態では、サーバは永続値で判定するためラッシュ生成は
  // デシンク(400)になり得る。未保存トグル中はラッシュ版ボタンを無効化し保存を促す(レビュー #2)。
  const isAerialDirty = isAerial !== move.isAerial;

  // 詳細セクションを開いたタイミングで取得済みなら初期値を流し込む。
  const parsedRaw = parseRawData(detail.data?.rawData);
  const notesToolValue = notesTool ?? parsedRaw.notesTool;

  const buildUpdate = (): UpdateMoveRequest => {
    const upd: UpdateMoveRequest = {};
    const tot = parseNum(total);
    if (tot !== undefined && tot !== move.total) upd.total = tot;
    const s = parseNum(startup);
    if (s !== undefined && s !== move.startup) upd.startup = s;
    const a = parseNum(active);
    if (a !== undefined && a !== move.active) upd.active = a;
    const oh = parseNum(onHit);
    if (oh !== undefined && oh !== move.onHit) upd.onHit = oh;
    const ob = parseNum(onBlock);
    if (ob !== undefined && ob !== move.onBlock) upd.onBlock = ob;
    const rec = parseNum(recovery);
    if (rec !== undefined && rec !== move.recovery) upd.recovery = rec;
    if (isAerial !== move.isAerial) upd.isAerial = isAerial;
    if (expanded && detail.data) {
      if (notesTool !== null && notesTool !== parsedRaw.notesTool) {
        const obj = { ...parsedRaw.obj };
        if (notesTool.trim() === "") delete obj.notes_tool;
        else obj.notes_tool = notesTool;
        upd.rawData = JSON.stringify(obj);
      }
    }
    return upd;
  };

  const handleSave = () => {
    const input = buildUpdate();
    if (Object.keys(input).length === 0) {
      toast.info(t("moves.editGrid.toast.noChanges"));
      return;
    }
    updateMut.mutate(
      { id: move.id, input },
      {
        onSuccess: () => toast.success(t("moves.editGrid.toast.saved", { code: move.code })),
        onError: (e) =>
          toast.error(
            t("moves.editGrid.toast.saveFailed", { message: moveErrorReason(e, t) }),
          ),
      },
    );
  };

  const handleRush = () => {
    rushMut.mutate(
      { id: move.id },
      {
        onSuccess: (d) =>
          toast.success(t("moves.editGrid.toast.rushGenerated", { code: d.code })),
        onError: (e) => {
          // 409(既存)はハードエラーにせず「既に存在」を案内する(CHANGE-032)。
          if (e.message.includes("HTTP 409")) {
            toast.info(t("moves.editGrid.toast.rushExists"));
            return;
          }
          toast.error(
            t("moves.editGrid.toast.rushFailed", { message: moveErrorReason(e, t) }),
          );
        },
      },
    );
  };

  return (
    <>
      <TableRow
        data-needs-confirmation={needsConfirm}
        className={needsConfirm ? "bg-warning-subtle" : undefined}
      >
        <TableCell className="whitespace-nowrap font-mono text-xs">
          {move.code}
          {/* 要確認は warnings 全種を取込プレビュー(§5.17)と同じラベルで強調する(M9-04、§4.1)。 */}
          {(move.warnings ?? []).map((w) => (
            <Badge key={w} variant="secondary" className="ml-1">
              {t(WARNING_LABEL_KEYS[w])}
            </Badge>
          ))}
        </TableCell>
        <TableCell className="whitespace-nowrap">
          {moveCategoryLabel(move.category, t)}
        </TableCell>
        <TableCell className="whitespace-nowrap">{move.nameJa ?? "—"}</TableCell>
        <TableCell>
          <Input
            aria-label={t("moves.editGrid.column.total")}
            className="w-16"
            value={total}
            onChange={(e) => setTotal(e.target.value)}
          />
        </TableCell>
        <TableCell>
          <Input
            aria-label={t("moves.editGrid.column.startup")}
            className="w-16"
            value={startup}
            onChange={(e) => setStartup(e.target.value)}
          />
        </TableCell>
        <TableCell>
          <Input
            aria-label={t("moves.editGrid.column.active")}
            className="w-16"
            value={active}
            onChange={(e) => setActive(e.target.value)}
          />
        </TableCell>
        <TableCell>
          <Input
            aria-label={t("moves.editGrid.column.onHit")}
            className="w-16"
            value={onHit}
            onChange={(e) => setOnHit(e.target.value)}
          />
        </TableCell>
        <TableCell>
          <Input
            aria-label={t("moves.editGrid.column.onBlock")}
            className="w-16"
            value={onBlock}
            onChange={(e) => setOnBlock(e.target.value)}
          />
        </TableCell>
        <TableCell>
          <Input
            aria-label={t("moves.editGrid.column.recovery")}
            className="w-16"
            value={recovery}
            onChange={(e) => setRecovery(e.target.value)}
          />
        </TableCell>
        <TableCell>
          <Switch
            aria-label={t("moves.editGrid.column.isAerial")}
            checked={isAerial}
            onCheckedChange={setIsAerial}
          />
        </TableCell>
        <TableCell className="space-x-1 whitespace-nowrap">
          <Button size="sm" onClick={handleSave} disabled={updateMut.isPending}>
            {t("common.save")}
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={handleRush}
            disabled={
              !rushEligible || rushMut.isPending || isAerialDirty || rushVariantExists
            }
            title={
              rushVariantExists
                ? t("moves.editGrid.rushTitle.exists")
                : isAerialDirty
                  ? t("moves.editGrid.rushTitle.aerialDirty")
                  : rushEligible
                    ? t("moves.editGrid.rushTitle.generate")
                    : t("moves.editGrid.rushTitle.ineligible")
            }
          >
            {t("moves.editGrid.rush")}
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => setExpanded((v) => !v)}
          >
            {expanded ? t("common.close") : t("common.detail")}
          </Button>
        </TableCell>
      </TableRow>
      {expanded && (
        <TableRow>
          <TableCell colSpan={11} className="bg-muted/30">
            {detail.isLoading ? (
              <p className="text-sm text-muted-foreground">{t("moves.loading")}</p>
            ) : (
              <div className="grid gap-2 md:grid-cols-2">
                <label className="text-sm">
                  {t("moves.editGrid.notesTool")}
                  <Textarea
                    aria-label={t("moves.editGrid.notesTool")}
                    value={notesToolValue}
                    onChange={(e) => setNotesTool(e.target.value)}
                  />
                </label>
                {parsedRaw.notes && (
                  <div className="text-sm md:col-span-2">
                    <span className="text-muted-foreground">
                      {t("moves.editGrid.notesOriginal")}
                    </span>
                    <p className="whitespace-pre-wrap">{parsedRaw.notes}</p>
                  </div>
                )}
              </div>
            )}
          </TableCell>
        </TableRow>
      )}
    </>
  );
}

interface MoveEditGridProps {
  characterId: number;
  moves: Move[];
}

// 表示順並び替えのソート対象列(表示のみ。DB の並び・API は不変。M9-04、§4.3)。
type SortKey =
  | "code"
  | "category"
  | "nameJa"
  | "total"
  | "startup"
  | "active"
  | "onHit"
  | "onBlock"
  | "recovery"
  | "isAerial";

type SortState = { key: SortKey; dir: "asc" | "desc" };

// ★M51-02a: 列名は訳のキーで持ち、画面で t(labelKey) を引く。
const SORT_COLUMNS: { key: SortKey; labelKey: string }[] = [
  { key: "code", labelKey: "moves.editGrid.column.code" },
  { key: "category", labelKey: "moves.editGrid.column.category" },
  { key: "nameJa", labelKey: "moves.editGrid.column.nameJa" },
  { key: "total", labelKey: "moves.editGrid.column.total" },
  { key: "startup", labelKey: "moves.editGrid.column.startup" },
  { key: "active", labelKey: "moves.editGrid.column.active" },
  { key: "onHit", labelKey: "moves.editGrid.column.onHit" },
  { key: "onBlock", labelKey: "moves.editGrid.column.onBlock" },
  { key: "recovery", labelKey: "moves.editGrid.column.recovery" },
  { key: "isAerial", labelKey: "moves.editGrid.column.isAerial" },
];

// getSortValue はソート用の比較値を取り出す。null は常に末尾へ送る。
// ★M51-02a: category は画面に出ている語で並べる(translate＝画面の t)。
function getSortValue(m: Move, key: SortKey, translate: Translate): string | number | null {
  switch (key) {
    case "code":
      return m.code;
    case "category":
      return moveCategoryLabel(m.category, translate);
    case "nameJa":
      return m.nameJa ?? null;
    case "recovery":
      return m.recovery ?? null;
    case "isAerial":
      return m.isAerial ? 1 : 0;
    case "total":
      return m.total ?? null;
    case "startup":
      return m.startup ?? null;
    case "active":
      return m.active ?? null;
    case "onHit":
      return m.onHit ?? null;
    case "onBlock":
      return m.onBlock ?? null;
  }
}

// compareBySort は sort 指定で 2 技を比較する。null は dir に依らず末尾。
function compareBySort(a: Move, b: Move, sort: SortState, translate: Translate): number {
  const av = getSortValue(a, sort.key, translate);
  const bv = getSortValue(b, sort.key, translate);
  if (av == null && bv == null) return 0;
  if (av == null) return 1;
  if (bv == null) return -1;
  const cmp =
    typeof av === "number" && typeof bv === "number"
      ? av - bv
      : String(av).localeCompare(String(bv), "ja");
  return sort.dir === "asc" ? cmp : -cmp;
}

// MoveEditGrid は取込済み moves をキャラ単位で編集するグリッド(DES-005 §5.18、画面18)。
export function MoveEditGrid({ characterId, moves }: MoveEditGridProps) {
  const { t } = useTranslation();
  // 表示順の並び替え(表示のみ)。null = 受領順(= DB の id 昇順)。API・保存は呼ばない(§4.3)。
  const [sort, setSort] = useState<SortState | null>(null);

  // ラッシュ版が既に存在する元技の id 集合(rush_variant 行の originalMoveId)。事前非活性に使う(§4.2)。
  const rushVariantOriginIds = useMemo(() => {
    const s = new Set<number>();
    for (const m of moves) {
      if (m.category === "rush_variant" && m.originalMoveId != null) {
        s.add(m.originalMoveId);
      }
    }
    return s;
  }, [moves]);

  const sortedMoves = useMemo(() => {
    if (!sort) return moves;
    return [...moves].sort((a, b) => compareBySort(a, b, sort, t));
  }, [moves, sort, t]);

  const toggleSort = (key: SortKey) => {
    setSort((prev) =>
      prev && prev.key === key
        ? { key, dir: prev.dir === "asc" ? "desc" : "asc" }
        : { key, dir: "asc" },
    );
  };

  if (moves.length === 0) {
    return <p className="text-sm text-muted-foreground">{t("moves.editGrid.empty")}</p>;
  }
  return (
    <div className="space-y-2">
      {/* 並び替えクリア: sort 指定時のみ表示。null へ戻すと受領順(= DB id 昇順)に復帰する(表示のみ、§4.3)。 */}
      {sort && (
        <div className="flex justify-end">
          <Button
            size="sm"
            variant="ghost"
            onClick={() => setSort(null)}
            className="gap-1"
          >
            <ArrowUpDown className="h-3 w-3" />
            {t("moves.editGrid.clearSort")}
          </Button>
        </div>
      )}
      {/* Table 内部の overflow-auto div(table.tsx)に高さ上限を注入し、その div を唯一の縦横
          スクロールコンテナにする。これにより sticky ヘッダがそのスクロール領域基準で固定される。
          見出し・キャラ選択はスクロールアウト許容のため、ビューポートをほぼ使い切る高さにして
          1 スクロールあたりの表示行数を増やす。 */}
      <div className="[&>div]:max-h-[calc(100vh-2rem)]">
        <Table>
          <TableHeader className="sticky top-0 z-10 bg-background">
            <TableRow>
              {SORT_COLUMNS.map((col) => (
                <TableHead key={col.key}>
                  <button
                    type="button"
                    onClick={() => toggleSort(col.key)}
                    className="inline-flex items-center gap-1 hover:underline"
                    aria-label={t("moves.editGrid.sortBy", { label: t(col.labelKey) })}
                  >
                    {t(col.labelKey)}
                    {sort?.key === col.key ? (
                      sort.dir === "asc" ? (
                        <ArrowUp className="h-3 w-3" />
                      ) : (
                        <ArrowDown className="h-3 w-3" />
                      )
                    ) : (
                      <ArrowUpDown className="h-3 w-3 opacity-40" />
                    )}
                  </button>
                </TableHead>
              ))}
              <TableHead>{t("moves.editGrid.column.actions")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {sortedMoves.map((m) => (
              <MoveEditRow
                key={m.id}
                move={m}
                characterId={characterId}
                rushVariantExists={rushVariantOriginIds.has(m.id)}
              />
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
