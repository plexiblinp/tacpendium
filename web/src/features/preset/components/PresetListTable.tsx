import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";

import PresetSamplePreview from "./PresetSamplePreview";
import { presetDisplayName } from "../displayName";
import { PRESET_TOTAL_LIMIT, type Preset } from "../types";

interface Props {
  builtins: Preset[];
  customs: Preset[];
  /** サンプル表記プレビューを引くキャラクター(config の既定キャラ)。 */
  sampleCharacterId: number | undefined;
  /** 現在適用中のプリセット(config の [defaults] preset_id)。 */
  currentPresetId: number | undefined;
  /** 上限に達しているとコピーできない(VAL-P05)。 */
  limitReached: boolean;
  onCopy: (base: Preset) => void;
  onDelete: (preset: Preset) => void;
  onUse: (preset: Preset) => void;
  isApplying?: boolean;
  /** いま操作している利用者(未選択なら undefined)。 */
  currentUserId?: number;
  /** userId → 表示名。分からなければ undefined を返す。 */
  ownerName?: (userId: number) => string | undefined;
}

/**
 * PresetListTable はプリセット一覧(DES-005 §5.10)の表。
 *
 * 表示項目は組み込み(名称・サンプル表記プレビュー)とカスタム(名称・ベース
 * プリセット名)。
 *
 * ★DES-005 §5.10 はカスタム行に「作成日」も挙げているが、presets テーブルに
 * created_at が存在しない(DES-003 §3.8 にタイムスタンプ列の定義が無い)。
 * 列を足すにはマイグレーションが要るが、本サブは自採番しない(D-293)ため
 * 表示しない。設計卓へ上げて DES-005 の改訂で扱う。
 *
 * ★レイアウトは設計書が定めていない(§9.2-1)。PC はテーブル、スマホは
 * カード形式という §5.10 のレスポンシブ方針に従い、md 未満でカードへ落とす。
 */
export default function PresetListTable({
  builtins,
  customs,
  sampleCharacterId,
  currentPresetId,
  limitReached,
  onCopy,
  onDelete,
  onUse,
  isApplying,
  currentUserId,
  ownerName,
}: Props) {
  const { t } = useTranslation();
  // ★件数は定数から補間する。VAL-P05 の値は M20-01 で 10 → 8 へ変わった実績が
  // あり、リテラルで書くと文面だけが古い数字のまま残る。
  const limitReachedHint = t("preset.table.limitReachedHint", { limit: PRESET_TOTAL_LIMIT });
  // ★FR013 後半: タグ・プリセットは作成者のみ編集・削除できる。
  // プリセットは「見えるが編集できない」形である(List は絞らず、書き込みを
  // authorizeMutation が VAL-P07 で弾く)。★タグはこれと形が違い、そもそも
  // 見えない(D-402)。混ぜないこと。
  const isOthers = (p: Preset) =>
    p.userId != null && currentUserId != null && p.userId !== currentUserId;
  const useButton = (p: Preset) =>
    currentPresetId === p.id ? (
      <span className="text-xs font-medium text-success">{t("preset.table.inUse")}</span>
    ) : (
      <button
        type="button"
        onClick={() => onUse(p)}
        disabled={isApplying}
        className="rounded border border-input px-2 py-1 text-xs hover:bg-muted/40 disabled:opacity-50"
        data-testid={`preset-use-${p.id}`}
      >
        {t("preset.table.use")}
      </button>
    );

  return (
    <div className="space-y-8">
      <section>
        <h2 className="mb-2 text-sm font-bold text-foreground">
          {t("preset.table.builtinHeading", { n: builtins.length })}
        </h2>
        <p className="mb-2 text-xs text-muted-foreground">
          {t("preset.table.builtinNote")}
        </p>

        <ul className="divide-y divide-border rounded border border-border bg-card">
          {builtins.map((p) => (
            <li
              key={p.id}
              className="flex flex-col gap-2 p-3 md:flex-row md:items-center md:justify-between"
              data-testid={`preset-row-${p.id}`}
            >
              <div className="min-w-0">
                <div className="text-sm font-medium text-foreground">{presetDisplayName(p, t)}</div>
                <div className="mt-0.5 truncate">
                  {sampleCharacterId != null && (
                    <PresetSamplePreview
                      presetId={p.id}
                      characterId={sampleCharacterId}
                    />
                  )}
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                {useButton(p)}
                <button
                  type="button"
                  onClick={() => onCopy(p)}
                  disabled={limitReached}
                  title={limitReached ? limitReachedHint : undefined}
                  className="rounded bg-info px-2 py-1 text-xs font-medium text-info-foreground hover:bg-info/90 disabled:cursor-not-allowed disabled:opacity-50"
                  data-testid={`preset-copy-${p.id}`}
                >
                  {t("common.copy")}
                </button>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2 className="mb-2 text-sm font-bold text-foreground">
          {t("preset.table.customHeading", { n: customs.length })}
        </h2>

        {customs.length === 0 ? (
          <p
            className="rounded border border-dashed border-input p-4 text-sm text-muted-foreground"
            data-testid="preset-custom-empty"
          >
            {t("preset.table.customEmpty")}
          </p>
        ) : (
          <ul className="divide-y divide-border rounded border border-border bg-card">
            {customs.map((p) => (
              <li
                key={p.id}
                className="flex flex-col gap-2 p-3 md:flex-row md:items-center md:justify-between"
                data-testid={`preset-row-${p.id}`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-foreground">{presetDisplayName(p, t)}</span>
                    {isOthers(p) && (
                      <span
                        className="rounded bg-muted px-1.5 py-0.5 text-xs text-muted-foreground"
                        data-testid={`preset-other-owner-${p.id}`}
                      >
                        {t("user.otherOwner.presetShort")}
                      </span>
                    )}
                  </div>
                  <div className="mt-0.5 text-xs text-muted-foreground">
                    {t("preset.table.base", { code: p.basePresetCode ?? "—" })}
                  </div>
                  {/* ★押せるのに何も起きない形にしない。失敗だけが出る形にもしない
                      ——「なぜできないか」が分からないのが最も分かりにくい
                      (CHANGE-113 §3.10)。⇒ ボタンを出さず、理由を書く。 */}
                  {isOthers(p) && (
                    <p
                      className="mt-1 text-xs text-muted-foreground"
                      data-testid={`preset-other-owner-note-${p.id}`}
                    >
                      {t("user.otherOwner.preset", {
                        name: ownerName?.(p.userId as number) ?? t("common.unknown"),
                      })}
                    </p>
                  )}
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  {useButton(p)}
                  {!isOthers(p) && (
                    <>
                      <Link
                        to={`/presets/${p.id}/edit`}
                        className="rounded border border-input px-2 py-1 text-xs hover:bg-muted/40"
                        data-testid={`preset-edit-${p.id}`}
                      >
                        {t("common.edit")}
                      </Link>
                      <button
                        type="button"
                        onClick={() => onDelete(p)}
                        className="rounded border border-destructive-border px-2 py-1 text-xs text-destructive hover:bg-destructive-subtle"
                        data-testid={`preset-delete-${p.id}`}
                      >
                        {t("common.delete")}
                      </button>
                    </>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
