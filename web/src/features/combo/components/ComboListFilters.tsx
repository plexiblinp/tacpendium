import { useTranslation } from "react-i18next";

import { Label } from "@/components/ui/label";
import {
  SearchableSelect,
  type SearchableSelectOption,
} from "@/components/SearchableSelect";
import { UNSET_TAG_COLOR_FALLBACK } from "@/features/tag/constants/tagColorPalette";
import type { Tag } from "@/types/tag";
import {
  POSITION_VALUES,
  HIT_TYPE_VALUES,
  OPPONENT_STANCE_VALUES,
  POSITION_LABEL_KEYS,
  OPPONENT_STANCE_LABEL_KEYS,
  STARTER_MEATY_LABEL_KEYS,
  STARTER_MEATY_VALUES,
  HIT_TYPE_LABEL_KEYS,
  HIT_TYPE_SHORT_LABEL_KEYS,
  type ColumnVisibility,
} from "@/constants/combo-list";
import { OKI_TECH_TYPES, OKI_TECH_TYPE_LABEL_KEYS } from "@/constants/oki";
import { useMovesByCharacter } from "@/features/moves/api";
import { useOrderedMoves } from "@/features/moves/moveOrderDictionary";
import {
  SETUP_RESULTS,
  SETUP_RESULT_UNVERIFIED,
  type SetupResultState,
} from "@/constants/setup-result";
import { DEFAULT_SORT_FIELD } from "@/constants/combo-list";
import { tagDisplayName } from "@/features/tag/displayName";
import {
  activeFilterKeys,
  type ActiveFilterKey,
  type ComboListFiltersState,
} from "../hooks/useComboListFilters";
import { useFilterPanelCollapsed } from "../hooks/useFilterPanelCollapsed";
import { CollapsibleFieldset } from "./CollapsibleFieldset";
import ComboSortDisplayRow from "./ComboSortDisplayRow";

// 折りたたみ時の要約に出す軸名。tagIds だけは件数を出すため別扱いにする。
const ACTIVE_FILTER_LABEL_KEYS: Record<Exclude<ActiveFilterKey, "tagIds">, string> = {
  isDraft: "comboList.filter.draft",
  position: "comboList.filter.position",
  hitType: "comboList.filter.hitType",
  starterMoveId: "comboList.filter.starterMove",
  opponentStance: "comboList.filter.opponentStance",
  starterMeaty: "comboList.filter.starterMeaty",
  setupResult: "comboList.filter.setupResult",
  setupTechType: "comboList.filter.setupTechType",
  setupInCorner: "comboList.filter.setupInCorner",
};

/**
 * 要約ピルに出す「選択中の値」のラベル(M24-02 追補・開発者要望)。
 *
 * ★★ラベルの式は、その軸の <select> が <option> に出しているものと同一にする。
 *   第 2 の語彙を作らない(`DES-005` §5.4 が「語彙は既存の正典を再利用する」と定める趣旨)。
 * ★軸ごとに散らさず 1 本に畳んである——散らすと軸が増えたとき片方だけ追随する
 *   (教訓 `E-76`。実際 M19-06 で 3 軸が増えている)。
 *
 * ★★軸名を前置する理由は「読みやすさ」だけではない。
 *   `setupResult.corner.midScreen`(「画面中央」)と `situation.position.mid_screen`(「画面中央」。POSITION_LABEL_KEYS)は
 *   **同一文字列**であり、値だけを出すと始動位置のピルと画面端のピルが見分けられない。
 */
function activeFilterValueLabel(
  key: Exclude<ActiveFilterKey, "tagIds">,
  filters: ComboListFiltersState,
  t: (key: string, options?: Record<string, unknown>) => string,
  // ★M27-03: 始動技の表示名だけは技マスタを引かないと分からないため、
  //   解決済みの文字列を渡す(本関数は純粋なまま保つ)。
  starterMoveLabel: string | null,
): string {
  switch (key) {
    case "isDraft":
      return filters.isDraft
        ? t("comboList.filter.draftOnly")
        : t("comboList.filter.officialOnly");
    case "position":
      return t(POSITION_LABEL_KEYS[filters.position!] ?? filters.position!);
    case "hitType":
      return t(HIT_TYPE_LABEL_KEYS[filters.hitType!] ?? filters.hitType!);
    case "starterMoveId":
      // ★名前が引けないときは id を出す(隠さない＝既存規約。formatStarterStatus と同じ)。
      return (
        starterMoveLabel ??
        t("comboCommon.starterMoveFallback", { id: filters.starterMoveId! })
      );
    case "opponentStance":
      return t(
        OPPONENT_STANCE_LABEL_KEYS[filters.opponentStance!] ?? filters.opponentStance!,
      );
    case "starterMeaty":
      // ★M37-07: 語は situation.starterMeaty.* を正典にする(第 2 の語彙を作らない)。
      return t(STARTER_MEATY_LABEL_KEYS[filters.starterMeaty ? "yes" : "no"]);
    case "setupResult":
      return t(`setupResult.state.${filters.setupResult}`);
    case "setupTechType":
      return t(OKI_TECH_TYPE_LABEL_KEYS[filters.setupTechType!]);
    case "setupInCorner":
      return filters.setupInCorner
        ? t("setupResult.corner.inCorner")
        : t("setupResult.corner.midScreen");
  }
}

// ★キャラクター選択は本部品にはない(M24-01 §4.1-4 / SM-119)。
//   「一覧のフィルタのプルダウンが新規登録の対象キャラ選択も兼ねている」のが不自然、
//   という要求に対し、選択そのものをヘッダのキャラクター欄へ移した(ComboListPage)。
//   ★兼ねている事実は消えない——消すと「一覧でキャラを選んでから新規登録」の流れが壊れ、
//   SM-044(戻ったときにキャラを維持したい)と正面衝突する。見える場所へ出して名前を付けた。
interface ComboListFiltersProps {
  filters: ComboListFiltersState;
  onFilterChange: (next: Partial<ComboListFiltersState>) => void;
  /**
   * ★M27-03(P4M-022): 始動技の選択肢を引くキャラ。
   * ★一覧のキャラは常に 1 体へ解決されるため必須である(未選択の状態が無い)。
   */
  characterId: number;
  availableTags: Tag[];
  visibility: ColumnVisibility;
  onVisibilityChange: (next: ColumnVisibility) => void;
  onVisibilityReset: () => void;
  hasActiveFilters: boolean;
  onClearFilters: () => void;
}

export default function ComboListFilters({
  filters,
  onFilterChange,
  characterId,
  availableTags,
  visibility,
  onVisibilityChange,
  onVisibilityReset,
  hasActiveFilters,
  onClearFilters,
}: ComboListFiltersProps) {
  const { t } = useTranslation();

  const { collapsed, setCollapsed } = useFilterPanelCollapsed();

  // ★★M27-03(P4M-021): 一覧の中はフル、閉じたトリガは短縮。値の集合は変えていない。
  //   ★先頭の「全て」は value:"" ——single モードの解除手段である。
  const hitTypeOptions: SearchableSelectOption<string>[] = [
    { value: "", label: t("comboList.filter.all") },
    ...HIT_TYPE_VALUES.map((v) => ({
      value: v as string,
      label: t(HIT_TYPE_LABEL_KEYS[v] ?? v),
      shortLabel: t(HIT_TYPE_SHORT_LABEL_KEYS[v] ?? v),
    })),
  ];

  // ★★M27-03(P4M-022): 始動技の選択肢。
  //
  // ★既存フックをそのまま使う(新しい取得経路を作らない)。キャラが決まっていれば
  //   必ず発火する——一覧のキャラは useResolvedCharacterId が 1 体へ解決するためである。
  // ★技を絞り込まない(system カテゴリも出す)。starter_move_id はレシピから
  //   自動決定される値であり(既定は最初の技。M43-13 から [移動, 始動技, …] の形なら 2 手目)、
  //   既存データに何が入っているかを製造が決め打ちできない。
  //   出さないと「登録済みなのに絞れない技」が生まれる。
  // ★0 は「全て」。single モードの onChange は null を返せないため、これが解除手段になる。
  const movesQuery = useMovesByCharacter(characterId);
  // ★M48-02(CHANGE-247 h・P-55): 始動技の選択肢も技の並び順の辞書に従う。
  const orderedMoves = useOrderedMoves(characterId, movesQuery.data);
  const starterMoveOptions: SearchableSelectOption<number>[] = [
    { value: 0, label: t("comboList.filter.all") },
    ...(orderedMoves ?? []).map((m) => ({
      value: m.id,
      label: m.nameJa || m.code,
      // キャラ選択と同じ流儀。表示名でもコードでも引けるようにする。
      searchTexts: [m.nameJa, m.code].filter((x): x is string => !!x),
    })),
  ];

  // 要約ピル用。選択中の始動技の表示名(引けなければ null)。
  //
  // ★★M27-03 レビュー(中-2): 選択肢・トリガと**同じ規則**にする(`nameJa || code`)。
  //   ★`Move.nameJa` は null を取りうる——ラッシュ版は alias を持たないため実際に
  //     起こりうる(formatStarterStatus の godoc に逐語がある)。
  //   ★nameJa だけを見ていると、その技を選んだとき**トリガには技コード、ピルには
  //     「始動技#42」**と同一画面で別表記になる。⇒ 段 2(code)を飛ばさない。
  const starterMoveLabel =
    filters.starterMoveId === null
      ? null
      : (() => {
          const m = (movesQuery.data ?? []).find(
            (x) => x.id === filters.starterMoveId,
          );
          return m ? m.nameJa || m.code : null;
        })();

  const tagOptions: SearchableSelectOption<number>[] = availableTags.map((tag) => ({
    value: tag.id,
    label: tagDisplayName(tag, t),
    colorDot: tag.color || UNSET_TAG_COLOR_FALLBACK,
  }));

  const handleDraftChange = (value: string) => {
    if (value === "draft") onFilterChange({ isDraft: true });
    else if (value === "official") onFilterChange({ isDraft: false });
    else onFilterChange({ isDraft: null });
  };

  const draftValue =
    filters.isDraft === true
      ? "draft"
      : filters.isDraft === false
        ? "official"
        : "all";

  // ★M37-07: 始動技の持続当て(開発者裁定 2026-09-14＝一覧フィルタへ足す)。
  //   ★3 状態の <select> にしたのは横幅のためである —— 本行は `P-21` / `M27-03` で
  //     係争中の面に近く、ボタン群を増やすと最も先に折り返す。
  //     ★「指定なし」はフィルタの状態であって列の値ではない(列は 2 値のままである)。
  const handleStarterMeatyChange = (value: string) => {
    if (value === "yes") onFilterChange({ starterMeaty: true });
    else if (value === "no") onFilterChange({ starterMeaty: false });
    else onFilterChange({ starterMeaty: null });
  };

  const starterMeatyValue =
    filters.starterMeaty === true
      ? "yes"
      : filters.starterMeaty === false
        ? "no"
        : "all";

  // 成立条件フィルタ(M19-06)。3 状態は保存値 2 種 + 未検証で、語彙は
  // web/src/constants/setup-result.ts の既存定数を再利用する(第 3 の語彙を作らない)。
  const setupResultOptions: SetupResultState[] = [
    ...SETUP_RESULTS,
    SETUP_RESULT_UNVERIFIED,
  ];
  // ★成立条件が未指定のあいだは軸だけ指定しても絞り込みにならない(§2.2)ため、
  // 軸 2 つの select を無効化して「効かない指定」を作れないようにする。
  const axesDisabled = filters.setupResult === null;

  // 成立条件を「全て」へ戻すときは軸 2 つも一緒に落とす。
  // ★軸だけが URL・セッションに残ると、disabled のせいでユーザーが個別に消せず、
  // 絞り込みが 1 つも効いていないのに「フィルタあり」表示になり、
  // 次に成立条件を選んだ瞬間に意識していない軸が復活する(機械レビュー指摘・中1)。
  const handleSetupResultChange = (value: string) => {
    if (value === "") {
      onFilterChange({
        setupResult: null,
        setupTechType: null,
        setupInCorner: null,
      });
      return;
    }
    onFilterChange({ setupResult: value as SetupResultState });
  };

  const handleSetupInCornerChange = (value: string) => {
    if (value === "") onFilterChange({ setupInCorner: null });
    else onFilterChange({ setupInCorner: value === "true" });
  };

  // ★閉じていても「フィルタが効いている」ことが分かること(指示書 §4.2)。
  //   これが無いと、折りたたみによって「絞り込んだまま忘れる」事故が増える。
  //   CollapsibleFieldset の summary は開閉に関わらず常時表示される既存仕様であり、
  //   新しい機構を作らずにこの要求を満たせる(M15-05 追補で入った型)。
  const active = activeFilterKeys(filters);
  // ★ソートも「効いているのに見えない」対象である(M24-02 レビュー 中-1)。
  //   本部品の見出しは「フィルタ・ソート」であり、閉じるとソートの select も畳まれる。
  //   ★ただし activeFilterKeys へは足さない——同関数は「フィルタを解除」で消える軸の
  //     集合でもあり(sort / order は解除しても残る)、意味が違う。要約側で別枠にする。
  const sortActive = filters.sort !== DEFAULT_SORT_FIELD;
  const summary = (
    <div className="flex flex-wrap gap-1" data-testid="combo-list-filter-summary">
      {active.length === 0 && !sortActive ? (
        <span className="inline-block rounded-full border border-border bg-muted/40 px-2 py-0.5 text-[11px] text-muted-foreground">
          {t("comboList.filter.summaryNone")}
        </span>
      ) : (
        active.map((key) => (
          // ★書式は「{軸名}: {値}」で統一する(2026-08-26 開発者要望)。
          //   区切りの ": " は翻訳対象ではないため i18n の書式キーにしていない。
          //   書式キーにすると、i18n を初期化しないテストで補間が消えて値を検証できなくなる
          //   (本リポジトリの vitest は setupFiles を持たない)。
          <span
            key={key}
            className="inline-block rounded-full border border-info-border bg-info-subtle px-2 py-0.5 text-[11px] text-info"
          >
            {key === "tagIds"
              ? `${t("comboList.filter.tagFilter")}: ${t("comboList.filter.tagSelectedValue", { count: filters.tagIds.length })}`
              : `${t(ACTIVE_FILTER_LABEL_KEYS[key])}: ${activeFilterValueLabel(key, filters, t, starterMoveLabel)}`}
          </span>
        ))
      )}
      {sortActive && (
        <span
          data-testid="combo-list-filter-summary-sort"
          className="inline-block rounded-full border border-highlight-border bg-highlight-subtle px-2 py-0.5 text-[11px] text-highlight"
        >
          {`${t("comboList.filter.sortAxis")}: ${t(`comboList.sort.${filters.sort}`)}`}
        </span>
      )}
    </div>
  );

  return (
    <CollapsibleFieldset
      legend={t("comboList.filter.panelLegend")}
      // ★既定は「開いた状態」。既定で閉じると「フィルタが効いているのに見えない」
      //   状態が初回から起きる(指示書 §4.2)。collapsed の初期値も false。
      open={!collapsed}
      onOpenChange={(next) => setCollapsed(!next)}
      openLabel={t("comboList.filter.panelHide")}
      closedLabel={t("comboList.filter.panelShow")}
      summary={summary}
      // ★見出し行の隣へ置く。1 行ぶん縦が減る(2026-08-26 開発者要望)。
      summaryPlacement="inline"
      className="bg-card border-border px-4 py-3 mb-4"
      contentClassName=""
      data-testid="combo-list-filter-panel"
    >
      {/* ★★M44-02(CHANGE-239 b・開発者選択 05 案A): 2 段にした ——
            1 段目＝絞り込み(本 flex 行)／ 2 段目＝並び替え・表示(ComboSortDisplayRow。
            ★2 段目の見出し「並び・表示」は M44-02 追補②で外した＝開発者の依頼)。
            ★着手前は絞り込みとソートが 1 本の flex 行に並び、幅 1280・1920 で
              「セットプレイの画面端」「ソート」「順序」だけが 2 行目へ落ちていた(M44-01 報告 §1.3)。
            ★2 段とも折りたたみの中に置く(閉じたとき全体が畳まれる挙動は変えない)。
            ★M44-02 追補②(開発者の依頼): 見出し「絞り込み」はセットプレイの小見出し(legend)と
              同じ見た目にそろえる(小さい方に合わせる)。 */}
      <p className="text-[11px] font-semibold text-muted-foreground mb-1" data-testid="combo-list-filter-heading">
        {t("comboList.filter.rowFilter")}
      </p>
      <div
        className="flex flex-col md:flex-row flex-wrap gap-x-2 gap-y-3 items-start md:items-end"
        data-testid="combo-list-filter-row"
      >
        {/* 仮登録フィルタ */}
        <div>
          <Label className="block text-xs text-muted-foreground mb-1">
            {t("comboList.filter.draft")}
          </Label>
          <select
            className="border border-input rounded px-2 py-1 text-sm bg-card"
            value={draftValue}
            onChange={(e) => handleDraftChange(e.target.value)}
          >
            <option value="all">{t("comboList.filter.draftAll")}</option>
            <option value="draft">{t("comboList.filter.draftOnly")}</option>
            <option value="official">
              {t("comboList.filter.officialOnly")}
            </option>
          </select>
        </div>

        {/* 始動位置フィルタ */}
        <div>
          <Label className="block text-xs text-muted-foreground mb-1">
            {t("comboList.filter.position")}
          </Label>
          <select
            className="border border-input rounded px-2 py-1 text-sm bg-card"
            value={filters.position ?? ""}
            onChange={(e) =>
              onFilterChange({ position: e.target.value || null })
            }
          >
            <option value="">{t("comboList.filter.all")}</option>
            {POSITION_VALUES.map((v) => (
              <option key={v} value={v}>
                {t(POSITION_LABEL_KEYS[v] ?? v)}
              </option>
            ))}
          </select>
        </div>

        {/* ★★M27-03(P4M-021): ヒット種別フィルタ。
            開発者の逐語＝「ヒット種別が非常に横長。中身を変えずに短くできないか？」
            ／「イメージとしては固定のサイズ＋短縮表記を表示。プルダウンメニュー内では
            フルの長さを表示。」

            ★★ここだけ native <select> ではない。HTML の仕様上、閉じた表示は
              選択中 <option> のテキストそのものであり、「閉じたら短縮・開いたらフル」を
              1 つの <select> では表現できないためである(2026-09-05 開発者確定)。
            ★新しい部品は作っていない。既存の SearchableSelect に任意の shortLabel を
              1 つ足しただけである。
            ★DES-005 §5.7 の「単一選択の欄は選択肢が 10 以下ならボタン群」は当てない
              ——同規則はエディタ入力面の規則であり、フィルタ欄は 1 つもボタン化されていない。
            ★「全て」は value:"" の選択肢として一覧の先頭に置く。single モードの
              onChange は null を返せないため、これが解除の手段になる。 */}
        <div>
          <Label className="block text-xs text-muted-foreground mb-1">
            {t("comboList.filter.hitType")}
          </Label>
          <SearchableSelect
            mode="single"
            options={hitTypeOptions}
            selected={filters.hitType ?? ""}
            onChange={(v) => onFilterChange({ hitType: v || null })}
            placeholder={t("comboList.filter.all")}
            searchPlaceholder={t("comboList.filter.hitTypeSearchPlaceholder")}
            emptyMessage={t("comboList.filter.hitTypeNotFound")}
            triggerAriaLabel={t("comboList.filter.hitType")}
            // ★固定幅。値の長さで横幅が動かなくなることが本件の要求そのものである。
            triggerClassName="w-[7.5rem] justify-between"
            data-testid="combo-list-hit-type-filter"
          />
        </div>

        {/* ★★M27-03(P4M-022): 始動技フィルタ。
            開発者の逐語＝「コンボ一覧のフィルターで、始動技も指定したい。」

            ★★P4M-020(一覧から始動技の表示を消す)と逆向きに見えるが両立する
              ——消したのは「表示」であり、こちらは「絞り込み」である。
            ★既存の絞り込み部品を使う(新しい部品を作らない＝指示書 §2.3-3)。
              技は 1 キャラあたり数十件あり、DES-005 §5.7 の「10 以下ならボタン群」には
              掛からない。⇒ 検索付きの SearchableSelect が既存の線引き上の受け皿である。 */}
        <div>
          <Label className="block text-xs text-muted-foreground mb-1">
            {t("comboList.filter.starterMove")}
          </Label>
          <SearchableSelect
            mode="single"
            options={starterMoveOptions}
            selected={filters.starterMoveId ?? 0}
            onChange={(v) => onFilterChange({ starterMoveId: v || null })}
            placeholder={t("comboList.filter.all")}
            searchPlaceholder={t("comboList.filter.starterMoveSearchPlaceholder")}
            emptyMessage={t("comboList.filter.starterMoveNotFound")}
            triggerAriaLabel={t("comboList.filter.starterMove")}
            // ★★M44-02 追補: 固定幅(8rem)にした。長い技名は末尾を「…」で省く。
            //   ★旧注記「固定幅にしない。内容で伸びてよい」は本追補で失効した —— 選んだ技名で
            //     幅が伸びると、1 段目(絞り込み)が 1 行に収まらず折り返す(開発者要望＝2 段に収める)。
            //   ★省略は共有部品(SearchableSelect)を変えず、ここで子の span にだけ掛ける。
            //     全文は閉じた状態の要約ピルと、開いた一覧で読める。
            triggerClassName="w-[8rem] justify-between [&>span:first-child]:min-w-0 [&>span:first-child]:truncate"
            data-testid="combo-list-starter-move-filter"
          />
        </div>

        {/* 相手の状態フィルタ */}
        <div>
          <Label className="block text-xs text-muted-foreground mb-1">
            {t("comboList.filter.opponentStance")}
          </Label>
          <select
            className="border border-input rounded px-2 py-1 text-sm bg-card"
            value={filters.opponentStance ?? ""}
            onChange={(e) =>
              onFilterChange({ opponentStance: e.target.value || null })
            }
          >
            <option value="">{t("comboList.filter.all")}</option>
            {OPPONENT_STANCE_VALUES.map((v) => (
              <option key={v} value={v}>
                {t(OPPONENT_STANCE_LABEL_KEYS[v] ?? v)}
              </option>
            ))}
          </select>
        </div>

        {/* ★M37-07: 始動技の持続当てフィルタ(開発者裁定 2026-09-14)。
            ★本要素は上の flex 行の直接の子として並べる —— ラッパで包むと
              項目数が変わり、レイアウトの組み替えになる(下の注記と同じ理由)。 */}
        <div>
          <Label className="block text-xs text-muted-foreground mb-1">
            {t("comboList.filter.starterMeaty")}
          </Label>
          <select
            className="border border-input rounded px-2 py-1 text-sm bg-card"
            data-testid="combo-list-filter-starter-meaty"
            value={starterMeatyValue}
            onChange={(e) => handleStarterMeatyChange(e.target.value)}
          >
            <option value="all">{t("comboList.filter.all")}</option>
            {STARTER_MEATY_VALUES.map((v) => (
              <option key={v} value={v}>
                {t(STARTER_MEATY_LABEL_KEYS[v])}
              </option>
            ))}
          </select>
        </div>

        {/* 成立条件フィルタ (M19-06)。ok / ng / 未検証 の 3 状態を混ぜない。
            セットプレイを 1 つも持たないコンボはどの値にも該当しない(圏外)。

            ★★M24-07(SM-139): ここから 3 軸がセットプレイ由来である。コンボ由来の 4 軸と
              1 本の flex 行に区別なく並んでおり、どれがセットプレイの絞り込みか読めなかった。
              ⇒ **軸名そのものに「セットプレイの」を前置**して見分けさせる
                (★M44-02 追補でフィールドのラベルからは外し、グループの小見出しへ移した。下記)。
              ★並びは変えない(指示書 §1.6-7)。要約ピルが軸名前置で「画面中央」の衝突を
                解いているのと同じ作法であり、第 2 の仕組みを作らない。
            ★★M44-02 追補(開発者回答 2026-09-23): 3 軸を 1 つのグループ「セットプレイ」に
              まとめ、各ラベルを「成立条件」「受け身」「画面端」へ短くした。
              ★着手前は「セットプレイの〜」の長いラベル 3 つが幅を取り、幅 1280・1920 でも
                「画面端」「タグ」だけが折り返して、フィルタ欄が実質 3 段に見えていた。
              ★見分けはグループの小見出しが担う(M24-07 の「軸名で見分ける」を小見出しへ移した)。
                ★要約ピルの語(ACTIVE_FILTER_LABEL_KEYS)は「セットプレイの〜」のまま —— ピルは
                  1 つずつ離れて並ぶため、軸名前置で「画面中央」の衝突を解く必要が残る。
              ★各 select の aria-label はフル名(読み上げでは小見出しとの結び付きが弱いため)。
              ★旧注記「ラッパ要素を足していない」は本追補で失効した(1 段目を 1 行に収めるため、
                グループとして包んだ)。 */}
        <fieldset
          className="min-w-0 border-l border-border pl-3"
          data-testid="combo-list-setup-filter-group"
        >
          <legend
            className="text-[11px] font-semibold text-muted-foreground mb-0.5"
            data-testid="combo-list-setup-filter-heading"
          >
            {t("comboList.filter.setupGroup")}
          </legend>
          <div className="flex flex-wrap items-end gap-x-2 gap-y-2">
            <div>
              <Label className="block text-xs text-muted-foreground mb-1">
                {t("comboList.filter.setupResultShort")}
              </Label>
              <select
                aria-label={t("comboList.filter.setupResult")}
                className="border border-input rounded px-2 py-1 text-sm bg-card"
                value={filters.setupResult ?? ""}
                onChange={(e) => handleSetupResultChange(e.target.value)}
              >
                <option value="">{t("comboList.filter.all")}</option>
                {setupResultOptions.map((v) => (
                  <option key={v} value={v}>
                    {t(`setupResult.state.${v}`)}
                  </option>
                ))}
              </select>
            </div>

            {/* 受け身種別フィルタ (成立条件の軸1。ラベルの正典は OKI_TECH_TYPE_LABEL_KEYS) */}
            <div>
              <Label className="block text-xs text-muted-foreground mb-1">
                {t("comboList.filter.setupTechTypeShort")}
              </Label>
              <select
                aria-label={t("comboList.filter.setupTechType")}
                className="border border-input rounded px-2 py-1 text-sm bg-card disabled:opacity-50 disabled:cursor-not-allowed"
                value={filters.setupTechType ?? ""}
                disabled={axesDisabled}
                onChange={(e) =>
                  onFilterChange({
                    setupTechType: (e.target.value ||
                      null) as ComboListFiltersState["setupTechType"],
                  })
                }
              >
                <option value="">{t("comboList.filter.all")}</option>
                {OKI_TECH_TYPES.map((v) => (
                  <option key={v} value={v}>
                    {t(OKI_TECH_TYPE_LABEL_KEYS[v])}
                  </option>
                ))}
              </select>
            </div>

            {/* 画面端フィルタ (成立条件の軸2。combos.position とは意味が違う＝コンボ終了時に相手が端にいるか) */}
            <div>
              <Label className="block text-xs text-muted-foreground mb-1">
                {t("comboList.filter.setupInCornerShort")}
              </Label>
              <select
                aria-label={t("comboList.filter.setupInCorner")}
                className="border border-input rounded px-2 py-1 text-sm bg-card disabled:opacity-50 disabled:cursor-not-allowed"
                value={filters.setupInCorner === null ? "" : String(filters.setupInCorner)}
                disabled={axesDisabled}
                onChange={(e) => handleSetupInCornerChange(e.target.value)}
              >
                <option value="">{t("comboList.filter.all")}</option>
                <option value="true">{t("setupResult.corner.inCorner")}</option>
                <option value="false">{t("setupResult.corner.midScreen")}</option>
              </select>
            </div>
          </div>
        </fieldset>

        {/* タグフィルタ(M24-02 §4.1 / CHANGE-133)。
            旧: 全タグを平坦なチップ列で常時表示していた(C-24 で最大高さ+スクロールに制限)。
            ★実測(2026-08-26・Chromium): レイアウトは破綻しないが、20 件でスクロールが始まり、
              60 件では 48 件が隠れる。選択済み 2 件を選んで読み直すと初期表示で 0 件しか見えない。
              ⇒ 「絞り込んだまま忘れる」事故が実際に起きるため、ドロップダウン + 検索 + 件数バッジへ移した。 */}
        {availableTags.length > 0 && (
          <div>
            <Label className="block text-xs text-muted-foreground mb-1">
              {t("comboList.filter.tagFilter")}
            </Label>
            <SearchableSelect
              mode="multi"
              options={tagOptions}
              selected={filters.tagIds}
              onChange={(tagIds) => onFilterChange({ tagIds })}
              triggerLabel={t("comboList.filter.tagFilter")}
              searchPlaceholder={t("comboList.filter.tagSearchPlaceholder")}
              emptyMessage={t("comboList.filter.tagNotFound")}
              clearLabel={(count) => t("comboList.filter.tagClearSelection", { count })}
              triggerAriaLabel={t("comboList.filter.tagFilter")}
              // ★M44-02 追補: 件数バッジが出ても幅が変わらないよう固定幅にした
              //   (幅が伸びると 1 段目が 1 行に収まらず折り返す)。
              triggerClassName="w-[6rem] justify-between"
              data-testid="combo-list-tag-filter"
            />
          </div>
        )}
      </div>

      <div className="mt-3 border-t border-border pt-3">
        <ComboSortDisplayRow
          sort={filters.sort}
          order={filters.order}
          onSortChange={(sort) => onFilterChange({ sort })}
          onOrderChange={(order) => onFilterChange({ order })}
          visibility={visibility}
          onVisibilityChange={onVisibilityChange}
          onVisibilityReset={onVisibilityReset}
          clearFilters={{ onClear: onClearFilters, hasActiveFilters }}
        />
      </div>
    </CollapsibleFieldset>
  );
}
