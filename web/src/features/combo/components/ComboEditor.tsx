import { useEffect, useId, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router";
import { useTranslation } from "react-i18next";

import { PUNISH_SEARCH_LOCK_REASON_KEY } from "@/constants/punish";
import { DomIdScopeProvider } from "@/lib/dom-id-scope";
import { characterDisplayName } from "@/lib/character-sort";
import { useCharacters } from "@/features/character/hooks/useCharacters";

import { PAGE_EXIT, type ComboEditorExit } from "../comboEditorExit";
import { INLINE_BASIC_FIELDS_SECTIONS } from "../basicFieldsValue";
import { fieldLabel } from "../comboEditorFieldLabel";
import { createComboEditorSaveFlow } from "../comboEditorSaveFlow";
import { countErrorsByTab, type ComboEditorTab } from "../editorTabs";
import { useComboEditorCharacterChange } from "../hooks/useComboEditorCharacterChange";
import { useComboEditorDirtyGuard } from "../hooks/useComboEditorDirtyGuard";
import { useComboEditorFormState } from "../hooks/useComboEditorFormState";
import { useComboEditorPunishContext } from "../hooks/useComboEditorPunishContext";
import { useComboEditorRealtimeDuplicate } from "../hooks/useComboEditorRealtimeDuplicate";
import { useComboEditorSaveState } from "../hooks/useComboEditorSaveState";
import { useComboEditorStarter } from "../hooks/useComboEditorStarter";
import { useComboEditorTabs } from "../hooks/useComboEditorTabs";
import { useComboEditorUserSwitch } from "../hooks/useComboEditorUserSwitch";
import { isInlineEditableIssueField } from "../inlineEditFields";
import { buildQuickCreateCarry, type QuickCreateCarry } from "../quickCreateCarry";
import type { ComboDetail } from "../types";
import { UnreadableNumberProvider } from "../unreadableNumber";
import { ComboEditorBasicFields } from "./ComboEditorBasicFields";
import { ComboEditorCharacterField } from "./ComboEditorCharacterField";
import { ComboEditorDialogs } from "./ComboEditorDialogs";
import { ComboEditorFieldsPanel } from "./ComboEditorFieldsPanel";
import { ComboEditorRecipePanel } from "./ComboEditorRecipePanel";
import { ComboEditorSaveRow } from "./ComboEditorSaveRow";
import { ComboEditorTabList } from "./ComboEditorTabList";
import { DuplicateRealtimeWarning } from "./DuplicateRealtimeWarning";
import { EditorTabNav } from "./EditorTabNav";
import { SaveWarningConfirmDialog } from "./SaveWarningConfirmDialog";
import { UserSwitchedDialog } from "./UserSwitchedDialog";
import { ValidationDisplay } from "./ValidationDisplay";

export { SAVE_BLOCKED_EMPTY_RECIPE_KEY } from "../comboEditorConstants";
export type { ComboEditorExit, ComboEditorSaved } from "../comboEditorExit";

interface Props {
  mode: "new" | "edit" | "copy";
  initial?: ComboDetail;
  // 新規モードの既定キャラクター(M10-02 文脈追従)。一覧などのキャラ文脈から
  // 伝播された characterId を初期選択に用いる。不在時は既定キャラの解決順
  // (M24-01 §4.1-2)の段 2 以降へ落ちる。
  // 編集/コピー(initial あり)では無視され initial.characterId が優先される。
  initialCharacterId?: number;
  // ★M44-05(CHANGE-244 c): 画面のモード(「コンボ新規登録」「コンボ編集」等)の表示名。
  //   画面名の見出しを外し、「このコンボのキャラ」欄のラベル行に出す(縦を使わない)。
  modeLabel?: string;
  /**
   * ★★M56-01: フォームの出口(指示書 §1.2-1 ・§9.4-2 (b))。省略時は `{ kind: "page" }`＝今の動き
   *   (保存の後 ・キャンセル ・競合の［一覧へ］・ゴミ箱の復元の後に画面を移る)。
   *   `{ kind: "inline", onSaved, onCancel }` を渡すと画面を移らず、callback を呼ぶ
   *   (表は comboEditorExit.ts)。あわせて DOM の id に、このフォームだけの接頭辞が付く
   *   (1 画面に 2 つ描いても重ならない＝§9.4-1 (a))。遷移の state(確定反撃サーチの文脈)も読まない。
   */
  exit?: ComboEditorExit;
  /**
   * ★M58-01(§4.4): 開くタブ(コンボ詳細の「直す」が `?tab=` で指す)。省略時は今のまま基本情報で始まる。
   *   ★一覧の中のフォーム(inline)では使わない。
   */
  initialTab?: ComboEditorTab | null;
  /**
   * ★M59-01(§4.2): 簡易登録の［詳細登録］から引き継いだ値。専用画面の新規(`mode="new"`)だけが受け取る
   *   (ComboEditorPage が遷移の state から 1 回だけ読み、キャラが `?character=` と同じことを確かめて渡す)。
   *   あれば基本情報とレシピの初期値になり、開いた直後から未保存の変更として扱う。省略時は今のまま。
   */
  quickCreateCarry?: QuickCreateCarry;
}

// コンボ登録/編集の中核コンポーネント。
//
// 動作:
//   - mode="new":  新規登録モード。POST /api/combos。
//   - mode="copy": コピー登録モード。POST /api/combos。hasKeyChanges 判定をスキップ。
//   - mode="edit": 編集モード。hasKeyChanges() で PATCH/PUT を分岐。
//     PUT 時は確認ダイアログを挟む（指示書 §4.4.3、HANDOVER-001 §3.1）。
export function ComboEditor({
  mode,
  initial,
  initialCharacterId,
  modeLabel,
  exit = PAGE_EXIT,
  initialTab = null,
  quickCreateCarry,
}: Props) {
  const navigate = useNavigate();
  const isInline = exit.kind === "inline";
  // ★★M56-05: 最小の項目の形(決定 A ・B)は、その場の「編集」(コンボ一覧の行)に掛ける。
  // ★★M56-03(§1.1 の決定 3): その場の「新規」(コンボ一覧の簡易登録)も最小の形にする。
  //   ★inline の「コピー」は今の全項目の形のまま(本番の呼び手は無い)。⇒ 形を分けるのはこの 1 行の mode の判定だけである。
  //   ★簡易登録のキャラは一覧の対象キャラに固定(§9.4-1 の決定)。帯は名前を出すだけで、選べない。
  const isCompact = isInline && (mode === "edit" || mode === "new");
  const isQuickCreate = isCompact && mode === "new";
  // ★M56-01: id の接頭辞は inline のときだけ付ける(専用画面は今の id のまま＝golden ・E2E ・aria の参照を動かさない)。
  const reactId = useId();
  // ★`:` を外す(`#` の選択子でも引けるように)。
  const idPrefix = isInline ? `ce-${reactId.replace(/:/g, "")}` : null;
  // ★M56-01: タブの移動のフォーカスは、このフォームの中だけで探す(useComboEditorTabs)。
  const rootRef = useRef<HTMLDivElement>(null);
  const punish = useComboEditorPunishContext(mode, { ignoreLocationState: isInline });
  const form = useComboEditorFormState({
    mode,
    initial,
    initialCharacterId,
    punishHitType: punish.punishHitType,
    punishLockedLead: punish.punishLockedLead,
    // ★M56-03(§9.4-2 の決定): 簡易登録は仮登録で始まる(トグルは保存の行。外して保存すると本登録)。
    //   ★初回描画の値なので離脱ガードの基準値にも入る(開いただけでは dirty にならない)。
    initialIsDraft: isQuickCreate ? true : undefined,
    // ★M59-01: 引き継ぎは専用画面の新規だけ(inline の面へは渡さない)。
    quickCreateCarry: !isInline && mode === "new" ? quickCreateCarry : undefined,
  });
  const { basic, setBasic, steps, customStateDefs, orderedMoves } = form;
  // ★M58-01: キャラ固有状態のタブを指して開くとき、キャラの定義が届くまで待つ(useComboEditorTabs の注記)。
  const characters = useCharacters().data;
  const charactersLoaded = characters !== undefined;
  const tabs = useComboEditorTabs(
    customStateDefs,
    rootRef,
    idPrefix,
    isInline,
    isInline ? null : initialTab,
    charactersLoaded,
  );
  // ★M59-01(開発者の決定 2026-11-18 の 2): 引き継いだときは開いた直後から未保存。★値は初回描画のものを使う。
  const [startUnsaved] = useState(() => !isInline && mode === "new" && quickCreateCarry != null);
  const guard = useComboEditorDirtyGuard({ ...form, returnTo: punish.returnTo, exit, startUnsaved });
  // ★★M56-02: inline のときだけ、保存していない変更があるか(離脱ガードと同じ判定)を呼び手へ伝える。
  //   呼び手(コンボ一覧)は同じ画面の中の切り替え(別の行 ・絞り込み ・ページ等)の前に確かめる
  //   ——離脱ガードは画面を離れる操作しか止めない。
  const onDirtyChange = exit.kind === "inline" ? exit.onDirtyChange : undefined;
  useEffect(() => {
    onDirtyChange?.(guard.isUnsaved);
  }, [onDirtyChange, guard.isUnsaved]);
  // ★M57-01(F-03 の画面): 編集中に別のタブで利用者が切り替わったら作り直す(dirty なら確かめる)。
  const userSwitch = useComboEditorUserSwitch(guard.isUnsaved);
  const save = useComboEditorSaveState({ initial, steps });
  const { validationResult } = save;
  const { t, i18n } = useTranslation();
  const starter = useComboEditorStarter({ mode, initial, ...form, ...punish });
  const duplicates = useComboEditorRealtimeDuplicate({ mode, initial, ...form, ...starter });
  // ★★M56-05(決定 A): その場の編集に出さない欄は、フォームを開いたときの値のまま送る。
  //   ★開いたときの行を持っておく(裏の取り直しで initial が新しくなっても動かさない＝送る版 baseVersion と同じ考え)。
  const [inlineHiddenSource] = useState(() => (isCompact ? initial : undefined));
  const flow = createComboEditorSaveFlow({
    mode, initial, navigate, exit, t,
    ...punish, ...form, ...guard, ...save, ...starter,
    inlineHiddenSource,
  });

  // ★★M24-04(SM-148): 保存に失敗したとき、エラーが「今見ていないタブ」に在ることが
  //   分かるようにする(落とせない条件)。エラーのリスト本体は下に据え置いたまま、
  //   タブの見出しに件数を出す。
  const tabErrorCounts = useMemo(
    () => countErrorsByTab(validationResult?.issues),
    [validationResult],
  );

  const characterChange = useComboEditorCharacterChange({ ...form, ...save });

  // ★★M56-05(§9.4-2): その場の編集で、出していない欄に誤りがあるか(直すには専用画面へ)。
  const hasHiddenFieldError =
    isCompact &&
    (validationResult?.issues ?? []).some(
      (issue) => issue.severity === "error" && !isInlineEditableIssueField(issue.field),
    );
  const openFullEditor = exit.kind === "inline" ? exit.onOpenFullEditor : undefined;
  // ★★M59-01(§4.1): 簡易登録の［詳細登録］は、直しかけなら面の値を渡す(呼び手は確かめずに引き継いで移る)。
  //   未編集なら今と同じ(何も渡さない＝キャラだけ)。★その場の編集の［全部の項目を編集］は今のまま何も渡さない。
  const onOpenFullEditor = openFullEditor
    ? () =>
        openFullEditor(
          isQuickCreate && guard.isUnsaved ? buildQuickCreateCarry(basic, steps) : undefined,
        )
    : undefined;
  // ★M56-03: 簡易登録の頭の行に出すキャラ名(一覧の対象キャラ)。★名前の規則は characterDisplayName の 1 つだけ
  //   (useCharacterName と同じ)。上で引いたキャラ一覧から引く。
  const quickCreateCharacter = characters?.find((c) => c.id === basic.characterId);
  const characterName = quickCreateCharacter
    ? characterDisplayName(quickCreateCharacter, i18n.language)
    : "";

  // ★M65-01(VAL-C27): 数値欄の読めない中身を、欄(BasicInfoSection)から保存の流れへ渡す口。
  const { unreadableNumbers, reportUnreadableNumber } = form;
  const unreadableNumberCtx = useMemo(
    () => ({ unreadable: unreadableNumbers, report: reportUnreadableNumber }),
    [unreadableNumbers, reportUnreadableNumber],
  );

  // 入力タブ(レシピ以外)の 4 枚が同じ値で描く。
  const fieldsPanelProps = {
    activeTab: tabs.activeTab,
    basic,
    customStateDefs,
    setBasic,
    handleCreateTag: save.handleCreateTag,
    tagCreating: save.tagCreating,
    isPunishSearchContext: punish.isPunishSearchContext,
    focusTabNav: tabs.focusTabNav,
  };

  return (
    <DomIdScopeProvider prefix={idPrefix}>
      <UnreadableNumberProvider value={unreadableNumberCtx}>
      <div ref={rootRef} className="space-y-4">
        {/* ★★M48-02(CHANGE-247 f・開発者の依頼 2026-09-26): 左上の「← キャンセル」を消した
            ——タブ化で縦スクロールが減り、上に戻るための導線が要らなくなった(開発者)。
            仮登録のトグルは保存ボタンの行(キャンセル・保存の隣)へ移した。
            ★戻る手段は下の「キャンセル」とブラウザの戻るに残り、
              未保存の確認(NavigationGuardProvider)はどの経路でも今のまま効く。 */}
        {/* ★★M56-05(決定 B): その場の編集では「このコンボのキャラ」の帯を出さない
            (キャラは一覧で選んでいるものと分かり切っている。編集ではもともと変えられない)。
            ★M56-03(§9.4-1 の決定): 簡易登録(その場の新規)でも出さない——キャラは一覧の対象キャラに固定し、
              頭の行に「簡易登録(キャラ名)」と出すだけ(変えたいときは一覧の対象キャラを変える)。 */}
        {!isCompact && (
          <ComboEditorCharacterField
            characterId={basic.characterId}
            mode={mode}
            modeLabel={modeLabel}
            onChange={characterChange.handleCharacterChange}
            lockedReason={
              punish.isPunishSearchContext ? t(PUNISH_SEARCH_LOCK_REASON_KEY) : undefined
            }
          />
        )}

        {/* ★M24-08 第 2 部 C(SM-068): 判定に使わない項目を渡し、遷移しなくても
            「どこが差分か」が読めるようにする。判定キーとレシピは一致が確定しているため、
            差が出うるのはここに渡した項目だけである。 */}
        <DuplicateRealtimeWarning
          duplicates={duplicates}
          moves={orderedMoves ?? []}
          draft={{
            memo: basic.memo,
            damage: basic.damage,
            driveDamage: basic.driveDamage,
            saGaugeConsumed: basic.saGaugeConsumed,
            driveGaugeConsumed: basic.driveGaugeConsumed,
            knockdownAdvantage: basic.knockdownAdvantage,
            tagIds: basic.tagIds,
          }}
        />

        {isCompact ? (
          <>
            {/* ★★M56-05(決定 A ・§9.4-1 の決定＝A2 の 2 段組): その場の編集はコンボを構成する最小の内容だけを、
                タブなしの 1 枚に出す。PC(lg 以上)は左＝数値 ・始動位置 ・ヒット種別 ・キャラ固有状態 ・メモ、
                右＝レシピ。それより狭い幅は 1 列(左の内容 → レシピ)。
                ★ほかの欄(タグ ・ステータス ・状況の残り ・ゲージ消費 ・起き攻め ・メディア)は出さない。
                ★編集では仮登録も出さず、出さない欄は保存の本文で開いたときの値を送る
                  (comboEditorPayload.ts の keepInlineHiddenFields＝編集だけに効く)。
                ★★M56-03(簡易登録＝その場の新規)もこの分岐を通る。仮登録のトグルは出す(既定オン＝§9.4-2 の決定)。
                  出さない欄は開いたときの行が無い(keepInlineHiddenFields は素通り)ので、専用画面の新規で
                  何も触らないときと同じ既定値を送る。セットプレイの同時登録も出さない(ComboEditorRecipePanel の compact)。 */}
            {/* ★★M56-06(決定 A ・§4.5): 区画の頭の 1 行＝「コンボ #N を編集中」・範囲の注記 ・［全部の項目を編集］。
                スマホ幅で途中から見ても、どのコンボを直しているか分かるように。
                ★［全部の項目を編集］は M56-05 では保存の行の左にあった(test-id は変えていない)。
                ★M56-03: 簡易登録では「簡易登録(キャラ名)」・簡易登録の範囲の注記 ・［詳細登録］(専用の新規登録画面へ)。
                ★M59-01: ［詳細登録］は直しかけの入力を専用の新規登録画面へ引き継ぐ(上の onOpenFullEditor)。 */}
            <div
              className="flex flex-wrap items-center gap-x-3 gap-y-1"
              data-testid="combo-inline-editor-header"
            >
              <p
                className="shrink-0 text-sm font-medium text-foreground"
                data-testid="combo-inline-editor-heading"
              >
                {/* ★M56-03: キャラ一覧の取得中は名前を出さない(空の括弧を出さない)。 */}
                {isQuickCreate
                  ? characterName
                    ? t("comboEditor.inline.creatingHeading", { name: characterName })
                    : t("comboEditor.inline.creatingHeadingPlain")
                  : t("comboEditor.inline.editingHeading", { id: initial?.id })}
              </p>
              <p
                className="min-w-0 flex-1 basis-60 text-xs text-muted-foreground"
                data-testid="combo-inline-editor-scope-note"
              >
                {t(isQuickCreate ? "comboEditor.inline.createScopeNote" : "comboEditor.inline.scopeNote")}
              </p>
              {onOpenFullEditor && (
                <button
                  type="button"
                  onClick={onOpenFullEditor}
                  disabled={save.isMutating}
                  data-testid="combo-inline-open-full-editor"
                  // ★M56-03(開発者の依頼 2026-11-17): 簡易登録の［詳細登録］は押せるボタンと分かるよう青の塗り(一覧の［新規登録］と同じ)。その場の編集の［全部の項目を編集］は今のまま。
                  className={
                    isQuickCreate
                      ? "shrink-0 rounded bg-info px-3 py-1.5 text-sm font-medium text-info-foreground shadow-sm hover:bg-info/90 disabled:opacity-50"
                      : "shrink-0 rounded border border-input bg-card px-3 py-1.5 text-sm text-foreground hover:bg-muted/40 disabled:opacity-50"
                  }
                >
                  {t(isQuickCreate ? "comboEditor.inline.openFullCreate" : "comboEditor.inline.openFullEditor")}
                </button>
              )}
            </div>
            <div
              className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]"
              data-testid="combo-editor-inline-layout"
            >
              <div className="min-w-0" data-testid="combo-editor-inline-fields">
                <ComboEditorBasicFields
                  value={basic}
                  customStateDefs={customStateDefs}
                  onChange={setBasic}
                  sections={INLINE_BASIC_FIELDS_SECTIONS}
                  variant="inline"
                />
              </div>
              <div className="min-w-0">
                <ComboEditorRecipePanel
                  {...form}
                  activeTab={tabs.activeTab}
                  mode={mode}
                  onSave={flow.onSave}
                  canSaveNow={save.canSaveNow}
                  standalone
                  compact
                />
              </div>
            </div>
          </>
        ) : (
          <>
          <ComboEditorTabList
            visibleTabs={tabs.visibleTabs}
            activeTab={tabs.activeTab}
            tabErrorCounts={tabErrorCounts}
            setActiveTab={tabs.setActiveTab}
          />

          {/* ★★M24-12: 常に 1 カラム。M15-05 の非対称 2 カラム(lg:grid-cols-[5fr_7fr])は
              撤去した——レシピは非常に長くなることがあり、2 カラムと相性が悪い
              (開発者逐語・D-578)。タブで割ったぶん、どの面も全幅を使える。
              ★M58-02: ここで撤去したのは「基本情報とレシピ」の 2 カラムである。レシピタブの中は
              幅 1024 以上で 左＝盤 ／ 右＝ステップの一覧 の 2 段になった(RecipeSplitLayout)。 */}
          <div className="grid grid-cols-1 gap-4">
            {/* ★M44-03: 基本情報タブ。以降の入力タブ(キャラ固有状態・起き攻め・リンク・メディア)
                も同じ部品を、描く節を絞って描く(ComboEditorFieldsPanel)。 */}
            <ComboEditorFieldsPanel tab="basic" sections={["basic", "memo"]} {...fieldsPanelProps} />
            {tabs.hasCustomStatesTab && (
              <ComboEditorFieldsPanel tab="customStates" sections={["customStates"]} {...fieldsPanelProps} />
            )}

            <ComboEditorRecipePanel
              {...form}
              activeTab={tabs.activeTab}
              mode={mode}
              onSave={flow.onSave}
              canSaveNow={save.canSaveNow}
            />

            <ComboEditorFieldsPanel tab="oki" sections={["oki"]} {...fieldsPanelProps} />
            <ComboEditorFieldsPanel tab="links" sections={["links"]} {...fieldsPanelProps} />
          </div>

          {/* ★★M48-02(CHANGE-247 g・#19 の残課題): 「1 前 ／ 2 次 ／ 3 レシピ」。
              ★パネル群の直後に 1 つだけ置く ⇒ いま見ているタブの最後の項目の次に届く。 */}
          <EditorTabNav
            visibleTabs={tabs.visibleTabs}
            activeTab={tabs.activeTab}
            onSelect={tabs.handleNavSelect}
            onBackToFields={tabs.handleNavBack}
          />
          </>
        )}

        <ValidationDisplay
          result={validationResult ?? undefined}
          fieldLabel={(field) => fieldLabel(field, t)}
          issueNote={
            isCompact
              ? (issue) =>
                  isInlineEditableIssueField(issue.field)
                    ? undefined
                    : t("comboEditor.inline.notEditableHere")
              : undefined
          }
        />

        {/* ★★M56-05(§9.4-2 の決定): 出していない欄の誤りは、ここでは直せない。文を添え、［全部の項目を編集］へ誘う。 */}
        {hasHiddenFieldError && (
          <p
            role="note"
            data-testid="combo-inline-hidden-field-error"
            className="rounded border border-warning-border bg-warning-subtle px-3 py-2 text-sm text-warning-subtle-foreground"
          >
            {/* ★M56-03: 簡易登録では誘う先が［詳細登録］(専用の新規登録画面)になる。 */}
            {t(
              isQuickCreate
                ? "comboEditor.inline.createHiddenFieldErrorNote"
                : "comboEditor.inline.hiddenFieldErrorNote",
            )}
          </p>
        )}

        <ComboEditorSaveRow
          mode={mode}
          initial={initial}
          basic={basic}
          setBasic={setBasic}
          {...save}
          onSave={flow.onSave}
          handleCancel={guard.handleCancel}
          leaveAfterPartialFailure={flow.leaveAfterPartialFailure}
          inline={isCompact}
          showDraftToggle={!isCompact || isQuickCreate}
        />

        <ComboEditorDialogs initial={initial} {...save} {...flow} {...characterChange} />

        <UserSwitchedDialog
          open={userSwitch.userSwitchConfirmOpen}
          userName={userSwitch.switchedUserName}
          onReload={userSwitch.reloadForUserSwitch}
          onKeep={userSwitch.keepAfterUserSwitch}
        />

        <SaveWarningConfirmDialog
          pendingNavigateTo={save.pendingNavigateTo}
          setPendingNavigateTo={save.setPendingNavigateTo}
          validationResult={validationResult}
          onProceed={flow.proceedAfterWarning}
          onStay={flow.stayAfterWarning}
          isInline={isInline}
        />
      </div>
      </UnreadableNumberProvider>
    </DomIdScopeProvider>
  );
}
