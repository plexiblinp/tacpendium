import type { ReactNode } from "react";
import { Link } from "react-router";
import { useTranslation } from "react-i18next";
import { ChevronDown, ChevronRight, ChevronUp, PencilLine, X } from "lucide-react";

import { TableCell, TableRow } from "@/components/ui/table";
import { Checkbox } from "@/components/ui/checkbox";
import {
  COLUMN_TEST_IDS,
  HIT_TYPE_LABEL_KEYS,
  OPPONENT_STANCE_LABEL_KEYS,
  POSITION_LABEL_KEYS,
  type ColumnVisibility,
} from "@/constants/combo-list";
import {
  TAG_CATEGORY_MYCOMBO_STATUS,
  MYCOMBO_STATUS_VALUES,
  MYCOMBO_STATUS_TAG_NAMES,
} from "@/constants/mycombo";
import MyComboStatusSelect from "@/features/mycombo/components/MyComboStatusSelect";
import { TagBadgeList } from "@/features/tag/components/TagBadgeList";
import { gameUpdateReturnState } from "@/features/game-update/return-to";
import { cn } from "@/lib/utils";
import type { ComboSummary } from "../types";
import { useRecipeFullView } from "../hooks/useRecipeFullView";
import { ComboRecipeCopy } from "./RecipeCopyButtons";
import RecipeText, { MemoFirstLine } from "./RecipeText";
import { formatDamage, formatMemo, labelFor } from "../utils";

/**
 * ★★M63-01(開発者の決定 2026-11-29＝案 D): 幅 1400px 未満では、見出し ・セルの横の余白を
 *   16px(`ui/table.tsx` の既定＝見出しは `px-4`、セルは `p-4`)から 12px(`px-3`)へ詰める。
 *   ★理由＝幅 1280 ・備考列 ON ・セットプレイを持つ行で、Linux のフォントでは各列の最小の幅の合計が
 *     枠(1246px)を 45px 超えた(どのセルも最小の幅まで縮み、［削除］が枠の外へ出ていた)。
 *     余白だけを詰めるので、セルの中身(備考の 2 行 ・操作の並び ・語の折り返し)は変わらない。
 *   ★1400px 以上は今のまま(このクラスは効かない)＝幅 1440 ・1920 の見た目は変えない(前後の撮影で差 0)。
 *     境目 1400 は、今の余白のまま収まる幅(約 1325px)より上で、1440 より下として選んだ。
 *   ★付けるのは横の余白が既定(16px)の列だけである。先頭の列 ・ステータスの列(M56-05 で `px-2`)と
 *     選択の列は付けない。その場のフォーム ・セットプレイのツリーの全幅のセルにも付けない。
 *   ★テスト用の切り替えではない(ビューポートの幅だけで決まる)。
 */
export const NARROW_CELL_PX = "max-[1399px]:px-3";

interface ComboTableRowProps {
  combo: ComboSummary;
  expanded: boolean;
  canExpand?: boolean;
  onToggleExpand: (id: number) => void;
  /**
   * 削除の通知。★渡さない面では［削除］そのものを描かない。
   *
   * ★★no-op を渡して「押しても何も起きないボタン」を残さないこと ——
   *   本サブが「取得失敗を 0 件にしない」「ボタンだけ黙って消さない」で避けてきた
   *   『黙って何も起きない』の実物になる(M28-02c レビュー 高-1)。
   */
  onDelete?: (id: number) => void;
  visibility: ColumnVisibility;
  onStatusChange?: (comboId: number, combo: ComboSummary, newStatus: string) => void;
  statusChanging?: boolean;
  isSelectMode?: boolean;
  selected?: boolean;
  onToggleSelect?: (id: number) => void;
  selectionDisabled?: boolean;
  /** ★専用画面のときだけ 3 列を足す(M28-02c)。列設定の共有物には触れない。 */
  /**
   * ［コピー］(M68-01 で「複製」へ改名 → M69-01 で戻した)を描くか(既定 true)。
   *
   * ★★影響コンボの専用画面では出さない —— コピーで生まれるのは新しい行であり、
   *   その基準は登録時の現在版で埋まる(insertComboSQL の COALESCE)。⇒ コピーは
   *   「影響なし」として生まれ、元の行は影響ありのまま残る。
   *   **この画面の目的(変わった技を確認して直す)に対して意味を持たない操作である。**
   * ★既定を true にしてあるのは、既存の呼び手 4 面の挙動を 1 ミリも変えないためである。
   */
  showCopy?: boolean;
  showGameUpdateColumns?: boolean;
  onAcknowledge?: (comboId: number) => void;
  acknowledging?: boolean;
  acknowledgeFailed?: boolean;
  /**
   * レシピの見せ方の「面の既定」(保存値 `recipe-full-view-v1` が null のときだけ効く)。
   *
   * ★M44-02(CHANGE-239 c): 一覧・マイコンボは縦表示(true)を既定にする。
   *   ★既定 false は影響コンボの専用画面のためである(同画面は開発者の選択に入っておらず、
   *     面の既定を変えない)。
   */
  recipeSurfaceDefault?: boolean;
  /** ★M56-02: その場で直す口(コンボ一覧だけが渡す＝決定 A)。渡さなければ口を描かない。 */
  inlineEdit?: RowInlineEdit;
  /**
   * ★M68-01: レシピを文字でコピーする口を先頭の列に積むか(既定 false)。
   *   一覧 ・マイコンボだけが渡す。影響コンボの専用画面は渡さない(指示書の置き場の外＝開発者がモックで確認)。
   */
  showRecipeCopy?: boolean;
}

export default function ComboTableRow({
  combo,
  expanded,
  canExpand = true,
  onToggleExpand,
  onDelete,
  visibility,
  onStatusChange,
  statusChanging,
  isSelectMode,
  selected,
  onToggleSelect,
  selectionDisabled,
  showCopy = true,
  showGameUpdateColumns,
  onAcknowledge,
  acknowledging,
  acknowledgeFailed,
  recipeSurfaceDefault = false,
  inlineEdit,
  showRecipeCopy = false,
}: ComboTableRowProps) {
  const { t } = useTranslation();
  // M24-03 §4.1: レシピの見せ方はコンボ側の面に共通の 1 つの規則を通る。
  //
  // ★★軸は「1 行にまとめる / ステップごとに改行」である(CHANGE-147・M24-07 で
  //   「省略 / 全文」から移した)。1 行にまとめる側(＝要約表示)では幅(max-w-xs)で
  //   切られて末尾が省略され、全文は title(ホバー)へ入る。
  // ★★M44-02(CHANGE-239 c): 面の既定は呼び手が渡す(recipeSurfaceDefault)。
  //   一覧・マイコンボは縦(ステップごとに改行)、影響コンボの専用画面は従来どおり 1 行。
  //   ★旧コメント「一覧の既定は OFF ＝ 1 行にまとめる側」は本サブで失効した。
  // ★★M31-03: ルート列が詳細へのリンクになったため、ホバー(= title)の隣に
  //   「クリック/タップ = 詳細へ遷移」が並ぶ。DES-005 §5.4 の「ルートのホバー/タップ
  //   → 全文表示」とは食い違っており、CHANGE を請求済みである。
  const { fullView } = useRecipeFullView(recipeSurfaceDefault);

  return (
    <TableRow
      className={inlineEdit?.highlight ? INLINE_HIGHLIGHT_CLASS : undefined}
      {...(inlineEdit?.highlight ? { [INLINE_HIGHLIGHT_ATTR]: "true" } : {})}
    >
      {isSelectMode && (
        <TableCell className="align-middle">
          <Checkbox
            checked={!!selected}
            disabled={!!selectionDisabled}
            onCheckedChange={() => onToggleSelect?.(combo.id)}
            aria-label={t("comboList.selectComboAria", { id: combo.id })}
          />
        </TableCell>
      )}
      {/* ★★M56-05(§9.4-4 の決定＝案 b): 先頭の列に、セットプレイの展開の口(文言つき)と、
          その下にその場で直す口を縦に積む。★口は［編集］(専用画面へ)と離れた場所・違う文言で見分ける。 */}
      <TableCell className="align-middle px-2 text-muted-foreground">
        <RowLeadControls
          comboId={combo.id}
          canExpand={canExpand}
          expanded={expanded}
          onToggleExpand={onToggleExpand}
          inlineEdit={inlineEdit}
          recipeCopy={
            showRecipeCopy ? (
              <ComboRecipeCopy combo={combo} recipe={combo.defaultRecipe} variant="compact" />
            ) : undefined
          }
        />
      </TableCell>
      {/* ★★M31-03(開発者確定 2026-09-09・案C): 列の並びは
            ルート / ダメージ / ヒット種別 / 始動位置 / 相手の状態 /
            タグ / 登録状態 / 備考 / セットプレイ数
          ★★並びの正本は 3 か所に分かれている —— 本ファイルのセル ／ ComboTable の
            見出し ／ constants の COLUMN_DEFINITIONS(表示列メニューの並び)。
            ⇒ 1 つだけ直すとずれるが、tsc もテストも検出しない。
            ★ComboTable.test.tsx の「3 か所の並びが一致する」検査が固定している。

          ★★M27-03 追補(2026-09-05 開発者指示): 状況は「始動状況」1 列ではなく
            3 列(ヒット種別 / 始動位置 / 相手の状態)である。
          ★★始動技を出さない点は変わらない(P4M-020)。starter_move_id のデータ・
            API 応答・絞り込み・ソートにも引き続き触れていない。
          ★★本部品を共有するのは **3 面** である —— コンボ一覧 / マイコンボ /
            影響コンボの専用画面(§5.19b・M28-02c で増えた)。
            ★旧記述「2 面」は M28-02c 以降 失効していた(M31-03 の段 1-2 実査で是正)。
            数えるのは「共通部品を使っている面」である
            (M24-03「面の数え上げは共通部品を使っている面で行う」)。 */}
      {visibility.recipe && (
        // M24-03 §4.4(SM-089): メモの 1 行目をレシピの上に薄く出す(★M44-02 追補: 備考列 OFF のときだけ)。
        // ★メモが空なら MemoFirstLine 自身が null を返す(空の行を作らない)。
        <TableCell
          className={`text-muted-foreground align-top ${NARROW_CELL_PX}`}
          data-testid={COLUMN_TEST_IDS.recipe}
        >
          {/* ★★M31-03(開発者確定 2026-09-09): 詳細への行内リンクは**この列**が持つ。
                ★開発者の逐語＝「元々は始動状況に詳細へ飛ぶリンクが張られていましたが、
                  今はヒット種別にリンクが張られていて不自然」。
                ★置き場の正本は DETAIL_LINK_COLUMN(constants/combo-list.ts)である。

              ★★包むのは RecipeText だけである。MemoFirstLine を入れないこと ——
                同部品は role="note" を持つ**メモ由来の別情報**であり、リンクの中へ
                入れると支援技術がレシピの一部として読み上げる(M24-03 §4.4 の読み分けが
                崩れる)。

              ★★リンクは 1 列だけである。操作列の「詳細」は従来どおり残る。 */}
          {/* ★★M44-02 追補(開発者回答 2026-09-23): 備考列が出ているときはメモの 1 行目を
                出さない —— 同じメモが 1 行に 2 か所並ぶ(開発者「備考が 2 か所に出ていて違和感」)。
                ★あわせて、MemoFirstLine の max-w-xs(320px)がルート列の幅を押し広げ、
                  備考列 ON で表が外枠を越えていた(完了報告 §2.1)。
                ★備考列 OFF(既定)では従来どおり出す(M24-03 SM-089)。 */}
          {!visibility.memo && <MemoFirstLine memo={combo.memo} className="max-w-xs" />}
          <Link
            to={`/combos/${combo.id}`}
            // ★M48-03 #7: レシピからの詳細も［詳細］と同じく出発点を渡す(入口で動きを変えない)。
            state={gameUpdateReturnState(!!showGameUpdateColumns)}
            className="text-info hover:underline"
          >
            {/* ★M44-02 追補: 縦表示の各ステップは語の途中で折らない(「弱サン／フレア」を防ぐ)。
                  表が外枠へ収まろうとして列を詰めると、ルート列が最小幅まで潰れていた。 */}
            <RecipeText
              recipe={combo.defaultRecipe}
              fullView={fullView}
              compactClassName="max-w-xs"
              className="[&>span]:whitespace-nowrap"
            />
          </Link>
        </TableCell>
      )}
      {visibility.damage && (
        <TableCell className={`tabular-nums ${NARROW_CELL_PX}`}>
          {formatDamage(combo.damage)}
        </TableCell>
      )}
      {visibility.hitType && (
        // ★★M31-03(開発者確定 2026-09-09): 詳細への行内リンクはこの列に無い。
        //   置き場の正本は DETAIL_LINK_COLUMN(= ルート列)である。
        //
        // ★★testid を combo-starter-situation から改名した —— 「始動状況」という列は
        //   M27-03 で 3 列へ割れて**存在しない**。失効した名を残さない
        //   (旧名は「先頭セルがリンクを持っていた」時代の名残そのものであった)。
        <TableCell className={NARROW_CELL_PX} data-testid={COLUMN_TEST_IDS.hitType}>
          {labelFor(HIT_TYPE_LABEL_KEYS, combo.hitType, t)}
        </TableCell>
      )}
      {visibility.position && (
        <TableCell className={NARROW_CELL_PX} data-testid={COLUMN_TEST_IDS.position}>
          {labelFor(POSITION_LABEL_KEYS, combo.position, t)}
        </TableCell>
      )}
      {visibility.opponentStance && (
        // ★★独立列なので「不問」も「-」も出す。
        //   着手前は「不問・未設定は非表示」(淡色小)だったが、**列見出しが在る以上、
        //   空欄は「値が無い」のか「未取得」なのか区別できない**
        //   (セットプレイ数の「0 件も 0 と出す」と同じ作法)。
        <TableCell className={NARROW_CELL_PX} data-testid={COLUMN_TEST_IDS.opponentStance}>
          {labelFor(OPPONENT_STANCE_LABEL_KEYS, combo.opponentStance, t)}
        </TableCell>
      )}
      {visibility.tags && (
        <TableCell className={NARROW_CELL_PX}>
          <TagBadgeList
            tags={combo.tags}
            excludeCategories={[TAG_CATEGORY_MYCOMBO_STATUS]}
            maxVisible={3}
          />
        </TableCell>
      )}
      {visibility.draftStatus && (
        <TableCell className={NARROW_CELL_PX}>
          {combo.isDraft ? (
            <span className="bg-provisional-subtle text-provisional-subtle-foreground px-2 py-0.5 rounded text-xs">
              {t("comboList.draftBadge")}
            </span>
          ) : (
            <span className="bg-success-subtle text-success-subtle-foreground px-2 py-0.5 rounded text-xs">
              {t("comboList.officialBadge")}
            </span>
          )}
        </TableCell>
      )}
      {visibility.memo && (
        // ★M44-02 追補(開発者回答 2026-09-23): 幅 11rem・最大 2 行で折り返し、
        //   超えた分は「…」にする(旧は max-w-xs＝320px の 1 行省略で、表を外枠の外へ押し出していた)。
        //   ★開発者の回答は 12rem だったが、ステップの nowrap(下のルート列)を足した後の実測で
        //     7px はみ出したため 11rem にした(完了報告 §13)。
        //   ★line-clamp はセルではなく内側の要素に掛ける(table-cell には効かない)。全文は title。
        //   ★「…」の出どころは 2 つある —— formatMemo の 30 字切り詰めと line-clamp の 2 行省略。
        <TableCell className={`text-muted-foreground ${NARROW_CELL_PX}`} title={combo.memo ?? ""}>
          <span
            className="w-44 max-w-44 whitespace-normal break-words line-clamp-2"
            data-testid="combo-memo-cell"
          >
            {formatMemo(combo.memo)}
          </span>
        </TableCell>
      )}
      {visibility.setupCount && (
        // M24-01 §4.5(SM-012): 紐づくセットプレイの件数。
        // ★0 件も 0 と出す——空欄にすると「未取得」と区別できない。
        <TableCell
          className={`text-right tabular-nums ${NARROW_CELL_PX}`}
          data-testid={COLUMN_TEST_IDS.setupCount}
        >
          {combo.setups?.length ?? 0}
        </TableCell>
      )}
      {showGameUpdateColumns && (
        <>
          {/* 変わった技。★nameJa が引けないときは code へ落とす
              (先例 = formatStarterStatus。サーバは両方返し、落とすのは画面側である)。 */}
          <TableCell className={`text-foreground ${NARROW_CELL_PX}`} data-testid="combo-affected-moves">
            {combo.affectedMoves.length > 0
              ? combo.affectedMoves
                  .map((m) => m.nameJa?.trim() || m.code)
                  .join(" / ")
              : "-"}
          </TableCell>
          {/* 前提バージョン。★無いときは「不明」と出す ——「-」にすると
              「不明だから出ている」という因果が画面から消える(DES-005 §5.6)。 */}
          <TableCell
            className={`whitespace-nowrap tabular-nums text-muted-foreground ${NARROW_CELL_PX}`}
            data-testid="combo-baseline-version"
          >
            {combo.baselineVersion ?? t("gameUpdate.baselineUnknown")}
          </TableCell>
          <TableCell className={`whitespace-nowrap ${NARROW_CELL_PX}`}>
            <AcknowledgeControl
              comboId={combo.id}
              onAcknowledge={onAcknowledge}
              acknowledging={acknowledging}
              acknowledgeFailed={acknowledgeFailed}
            />
          </TableCell>
        </>
      )}
      {onStatusChange && (
        <TableCell className="px-2">
          <MyComboStatusCell
            combo={combo}
            onStatusChange={onStatusChange}
            disabled={!!statusChanging}
            lockedByInlineEdit={!!inlineEdit?.open}
          />
        </TableCell>
      )}
      <TableCell className={`whitespace-nowrap ${NARROW_CELL_PX}`}>
        <ComboRowActions
          comboId={combo.id}
          onDelete={onDelete}
          showCopy={showCopy}
          fromGameUpdate={!!showGameUpdateColumns}
          inlineEdit={inlineEdit}
        />
      </TableCell>
    </TableRow>
  );
}

export function MyComboStatusCell({
  combo,
  onStatusChange,
  disabled,
  lockedByInlineEdit = false,
}: {
  combo: ComboSummary;
  onStatusChange: (comboId: number, combo: ComboSummary, newStatus: string) => void;
  disabled: boolean;
  /**
   * ★★M56-05(§9.4-3 の決定): この行のその場の編集が開いている。欄を無効にし、理由を title で出す。
   *   ★開いたまま行の欄から変えると版が進み、フォームの次の保存が自分自身と 409 になる
   *   (フォームはステータスのタグも開いたときの値で送るため、版を合わせても古い値へ戻してしまう)。
   */
  lockedByInlineEdit?: boolean;
}) {
  const { t } = useTranslation();
  const currentStatusTag = combo.tags.find(
    (t) => t.category === TAG_CATEGORY_MYCOMBO_STATUS,
  );

  const currentValue = currentStatusTag
    ? MYCOMBO_STATUS_VALUES.find(
        (s) => MYCOMBO_STATUS_TAG_NAMES[s] === currentStatusTag.name,
      ) ?? ""
    : "";

  const select = (
    <MyComboStatusSelect
      currentStatus={currentValue}
      onChange={(newStatus) => onStatusChange(combo.id, combo, newStatus)}
      disabled={disabled || lockedByInlineEdit}
    />
  );
  if (!lockedByInlineEdit) return select;
  // ★無効のボタンはマウスの出来事を受けない(ブラウザによっては title が出ない)。⇒ 包みに title を置く。
  return (
    <span
      className="inline-block cursor-not-allowed"
      title={t("comboList.inlineEdit.statusLocked")}
      data-testid="combo-status-locked-by-inline-edit"
    >
      {select}
    </span>
  );
}

/**
 * 操作(詳細・編集・コピー・削除)。
 *
 * ★M44-02: 幅 639px 以下のカード(ComboCard)と表の行で同じ操作を出すため切り出した。
 *   ★並び・遷移先・出し分けの規則は行の時代から変えていない。
 */
export function ComboRowActions({
  comboId,
  onDelete,
  showCopy,
  fromGameUpdate,
  inlineEdit,
}: {
  comboId: number;
  onDelete?: (id: number) => void;
  showCopy: boolean;
  /** 影響コンボの専用画面から開いたか(編集の保存後に専用画面へ戻すため)。 */
  fromGameUpdate: boolean;
  /**
   * ★M56-02: その場で直す口の値。ここでは保存の後の札だけを描く。
   *   ★★M56-05: 口そのものは先頭の列(RowLeadControls)へ移した(［編集］の隣ではなくなった)。
   */
  inlineEdit?: RowInlineEdit;
}) {
  const { t } = useTranslation();
  return (
    <>
      <Link
        to={`/combos/${comboId}`}
        // ★M48-03 #7: 詳細 → 編集 で保存したときも専用画面へ戻すため、詳細へも出発点を渡す
        //   (詳細画面が編集のリンクへ引き継ぐ)。
        state={gameUpdateReturnState(fromGameUpdate)}
        className="text-info hover:underline mr-3"
      >
        {t("common.detail")}
      </Link>
      <Link
        to={`/combos/${comboId}/edit`}
        // ★M28-02c / CHANGE-162 §7: 専用画面から編集へ入ったら、保存後は専用画面へ戻す。
        //   ★出発点を location.state で渡すだけである(既存の punishReturn と同じ仕組み)。
        //   ⇒ 履歴の形は 1 枚も変えていない。
        //   ★副次的な利点 —— PUT は 201 Created で id が変わるが、専用画面へ戻す形なら
        //     id の差し替えが要らない。
        state={gameUpdateReturnState(fromGameUpdate)}
        className="text-muted-foreground hover:underline mr-3"
      >
        {t("common.edit")}
      </Link>
      {showCopy && (
        <Link
          to={`/combos/new?copyFrom=${comboId}`}
          className="text-muted-foreground hover:underline mr-3"
        >
          {/* ★M68-01 で「複製」へ改名し、M69-01 で「コピー」へ戻した(開発者の決定。文字コピーの口はアイコンだけになったため、語で見分ける必要が無くなった) */}
          {t("common.copy")}
        </Link>
      )}
      {onDelete && (
        <button
          type="button"
          onClick={() => onDelete(comboId)}
          className="text-destructive hover:underline"
        >
          {t("common.delete")}
        </button>
      )}
      {/* ★M56-02: 札は操作の並びの後ろ、次の行に出す(操作の列の幅を広げない＝下の InlineSavedBadge)。 */}
      {inlineEdit?.saved && <InlineSavedBadge onDismiss={inlineEdit.onDismissSaved} />}
    </>
  );
}

/**
 * その場で直す口の、行ごとの値(M56-02)。★表(ComboTable)が一覧から受けた値を行ごとに組む。
 */
export interface RowInlineEdit {
  /** この行のフォームが開いているか。 */
  open: boolean;
  /** 口を押した(開く ・閉じる。確かめるかは一覧が決める)。 */
  onToggle: () => void;
  /** この行に札「保存しました」を出すか。 */
  saved: boolean;
  /** 札の × を押した。 */
  onDismissSaved?: () => void;
  /** ★M56-03: 簡易登録で作った行を一時的に目立たせるか(保存の後の数秒)。 */
  highlight?: boolean;
}

/**
 * ★M56-03: 簡易登録で作った行を一時的に目立たせる見た目。推測: 色と時間(useInlineComboEdit.ts の QUICK_CREATE_HIGHLIGHT_MS)は仮置き。
 *   ★印(data 属性)はテスト ・E2E が引く。
 */
export const INLINE_HIGHLIGHT_ATTR = "data-inline-highlight";
export const INLINE_HIGHLIGHT_CLASS = "bg-success-subtle transition-colors duration-700";

/** 口のボタンの印(保存の後に一覧がフォーカスを置く先を引く)。 */
export const INLINE_EDIT_TOGGLE_ATTR = "data-inline-edit-toggle";

/**
 * 行の先頭の口(M56-05・§9.4-4 の決定＝案 b)。セットプレイの展開の口と、その下にその場で直す口を縦に積む。
 * ★表の行とカード(ComboCard)で同じものを出す。どれも無ければ幅をそろえる空白を置く(今の形)。
 * ★★M68-01(撤退条件 1 ・開発者の決定): レシピを文字でコピーする口を一番下に積む。操作の列へ足すと
 *   幅 1280 で表が枠を越えるため(M63-01 の余り 27px)、列の幅を「▸ セットプレイ」が決めているここへ置いた。
 */
export function RowLeadControls({
  comboId,
  canExpand,
  expanded,
  onToggleExpand,
  inlineEdit,
  recipeCopy,
}: {
  comboId: number;
  canExpand: boolean;
  expanded: boolean;
  onToggleExpand: (id: number) => void;
  inlineEdit?: RowInlineEdit;
  /** ★M68-01: レシピのコピーの口(渡されたときだけ一番下に積む)。 */
  recipeCopy?: ReactNode;
}) {
  if (!canExpand && !inlineEdit && !recipeCopy) return <span className="inline-block w-[24px]" />;
  const items: ReactNode[] = [];
  if (canExpand) {
    items.push(
      <SetupTreeToggle
        key="tree"
        comboId={comboId}
        expanded={expanded}
        onToggle={() => onToggleExpand(comboId)}
      />,
    );
  }
  if (inlineEdit) {
    items.push(<InlineEditToggle key="inline" comboId={comboId} inlineEdit={inlineEdit} />);
  }
  if (recipeCopy) {
    items.push(<span key="recipe-copy">{recipeCopy}</span>);
  }
  return <div className="flex flex-col items-start gap-1">{items}</div>;
}

/** 小さな文言つきの口(セットプレイの展開 ・その場で直す)の見た目。 */
// ★M56-05: 幅 1280 で表を枠に収めるため小さく作る(文字 11px ・横の余白 4px ・印 12px)。
const LEAD_CONTROL_CLASS =
  "inline-flex items-center gap-0.5 whitespace-nowrap rounded border border-border bg-card px-1 py-0.5 text-[11px] leading-tight text-foreground hover:bg-secondary";

/**
 * セットプレイの展開の口(M56-05)。★旧はアイコン(▸ ／ ▾)だけで、何の口か分からなかった(開発者)。
 *   文言「セットプレイ」を添える(件数は出さない＝開発者の決定)。開閉は aria-expanded。
 */
function SetupTreeToggle({
  comboId,
  expanded,
  onToggle,
}: {
  comboId: number;
  expanded: boolean;
  onToggle: () => void;
}) {
  const { t } = useTranslation();
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-expanded={expanded}
      // ★名前は行ごとに見分けられる形(「コンボ N のセットプレイ」)。見えている文言「セットプレイ」を含む(WCAG 2.5.3)。
      aria-label={t("comboList.setupTree.toggleAria", { id: comboId })}
      data-testid="combo-setup-tree-toggle"
      className={LEAD_CONTROL_CLASS}
    >
      {expanded ? (
        <ChevronDown size={12} aria-hidden />
      ) : (
        <ChevronRight size={12} aria-hidden />
      )}
      {t("comboList.setupTree.toggle")}
    </button>
  );
}

/**
 * その場で直す口(M56-02 ・M56-05)。
 * ★★M56-05(§9.4-4 の決定＝案 b): 先頭の列の、セットプレイの展開の口の下に置く。文言つき(「直す」／「閉じる」)。
 *   ［編集］(専用の編集画面へ)は操作の列のまま。★操作の列は折り返さない(whitespace-nowrap)ため、
 *   そこへ文言を足すと幅 1280 で表が枠をはみ出した(M56-02 の実測 63px)。先頭の列なら操作の列は広がらない。
 * ★名前(aria-label)は「コンボ N をその場で直す ／ … の編集を閉じる」のまま(読み上げで［編集］と見分ける)。
 */
function InlineEditToggle({ comboId, inlineEdit }: { comboId: number; inlineEdit: RowInlineEdit }) {
  const { t } = useTranslation();
  const { open, onToggle } = inlineEdit;
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-expanded={open}
      aria-label={
        open
          ? t("comboList.inlineEdit.closeAria", { id: comboId })
          : t("comboList.inlineEdit.openAria", { id: comboId })
      }
      title={open ? t("comboList.inlineEdit.close") : t("comboList.inlineEdit.open")}
      {...{ [INLINE_EDIT_TOGGLE_ATTR]: comboId }}
      data-testid="combo-inline-edit-toggle"
      className={cn(
        LEAD_CONTROL_CLASS,
        open ? "border-info bg-info text-info-foreground hover:bg-info/90" : "text-info",
      )}
    >
      {open ? <ChevronUp size={12} aria-hidden /> : <PencilLine size={12} aria-hidden />}
      {open ? t("comboList.inlineEdit.closeShort") : t("comboList.inlineEdit.openShort")}
    </button>
  );
}

/**
 * 保存の後の札「保存しました」(M56-02・決定 C)。
 * ★画面の state だけに持つ(× で消せる ・画面を離れれば消える＝確定反撃サーチの「今登録しました」と同じ形)。
 * ★操作の並びの次の行に出す(w-fit のブロック)——操作の列の幅を広げない(上の注記と同じ理由)。
 */
function InlineSavedBadge({ onDismiss }: { onDismiss?: () => void }) {
  const { t } = useTranslation();
  return (
    <span
      role="status"
      data-testid="combo-inline-saved"
      className="mt-1 flex w-fit items-center gap-1 rounded bg-success-subtle px-1.5 py-0.5 text-xs text-success-subtle-foreground"
    >
      {t("comboList.inlineEdit.saved")}
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label={t("comboList.inlineEdit.dismissSaved")}
          className="hover:opacity-70"
        >
          <X size={12} aria-hidden />
        </button>
      )}
    </span>
  );
}

/** 影響コンボの専用画面の「問題なし」(M28-02c)。★M44-02: カードと共有するため切り出した。 */
export function AcknowledgeControl({
  comboId,
  onAcknowledge,
  acknowledging,
  acknowledgeFailed,
}: {
  comboId: number;
  onAcknowledge?: (comboId: number) => void;
  acknowledging?: boolean;
  acknowledgeFailed?: boolean;
}) {
  const { t } = useTranslation();
  return (
    <>
      {onAcknowledge && (
        <button
          type="button"
          onClick={() => onAcknowledge(comboId)}
          disabled={!!acknowledging}
          title={t("gameUpdate.acknowledgeHint")}
          className="text-info hover:underline disabled:text-muted-foreground disabled:no-underline"
          data-testid="combo-acknowledge"
        >
          {t("gameUpdate.acknowledge")}
        </button>
      )}
      {/* ★失敗を黙って消さない。押したのに何も起きていないことを画面へ出す。 */}
      {acknowledgeFailed && (
        <span
          className="ml-2 text-xs text-destructive"
          data-testid="combo-acknowledge-error"
        >
          {t("gameUpdate.acknowledgeError")}
        </span>
      )}
    </>
  );
}
