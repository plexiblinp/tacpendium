// コンボ詳細画面のメタデータエリア:ダメージ・ゲージ消費・有利フレーム・起き攻めオプション・メモ・メディア・タグ。
//
// ★★M58-01 から本部品を呼ぶのは**ゴミ箱のコンボ詳細だけ**である(コンボ詳細は ComboDetailSummaryBand ＋
//   ComboDetailInfoColumn の 2 段へ組み替えた)。並びは着手前のまま。M58-01 で変えたのは日時の形だけ
//   (画面の言語の形＝formatDateTime)。起き攻め ・メディア ・前提バージョンの中身は ComboDetailParts と共有する。

import { useTranslation } from "react-i18next";

import { TagBadgeList } from "@/features/tag/components/TagBadgeList";
import { InfoMark } from "@/components/InfoMark";
import { formatDateTime } from "@/lib/format-datetime";
import type { ComboDetail } from "../types";
import {
  formatDamage,
  formatDriveGauge,
  formatSAGauge,
  formatDriveDamage,
  driveDamageDirectionLabel,
  formatKnockdownAdvantage,
  formatPositionMass,
} from "../utils";
import {
  GameUpdateValue,
  MediaList,
  OkiOptionList,
  OkiVerifiedBadge,
  hasMedia,
} from "./ComboDetailParts";

interface ComboDetailMetadataProps {
  combo: ComboDetail;
  /**
   * ゴミ箱のコンボ詳細から呼ばれているか(M28-02c / DES-005 §5.6)。
   *
   * ★★ゴミ箱では印は出すが「問題なし」ボタンは出さず、理由を添える ——
   *   判定式は deleted_at を見ないので印は載る一方、acknowledge-version の母集団は
   *   deleted_at IS NULL であり 404 になる。★ボタンだけ黙って消すと
   *   「確認できないのに警告だけ出る」形になる。
   */
  inTrash?: boolean;
}

export default function ComboDetailMetadata({
  combo,
  inTrash,
}: ComboDetailMetadataProps) {
  const { t, i18n } = useTranslation();
  // ★M27-03: 1 回だけ解決する(描画のたびに 2 回呼ばない)。
  const driveDamageDirection = driveDamageDirectionLabel(combo.driveDamage, t);

  return (
    <section className="bg-card border border-border rounded-lg p-4 space-y-4">
      <div>
        <h2 className="text-lg font-semibold mb-2">
          {t("comboDetail.metadata.heading")}
        </h2>
        <dl className="grid grid-cols-2 md:grid-cols-4 gap-x-4 gap-y-2 text-sm">
          <div>
            <dt className="text-xs text-muted-foreground">
              {t("comboDetail.metadata.damage")}
            </dt>
            <dd className="tabular-nums">{formatDamage(combo.damage)}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">
              {t("comboDetail.metadata.driveGauge")}
            </dt>
            <dd className="tabular-nums">
              {formatDriveGauge(combo.driveAvailableAtStart)}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">
              {t("comboDetail.metadata.saGauge")}
            </dt>
            <dd className="tabular-nums">
              {formatSAGauge(combo.saAvailableAtStart)}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">
              {t("comboDetail.metadata.knockdownAdvantage")}
            </dt>
            <dd className="tabular-nums">
              {formatKnockdownAdvantage(combo.knockdownAdvantage)}
            </dd>
          </div>
          {/* ★★★M37-01: 運び量(D-731)。
              ★★状況ブロック(ComboDetailHeader の <dl>)には置かない —— あちらは
                重複判定キーの欄そのもの(★M37-07 で持続当てが加わり 5 欄になった)で
                あり、そこへ並べると「運び量もキーの一部である」と読めてしまう。
                ★運び量はキーではなく計測値である。
              ★区分は出さない。⇒ 区分を持つのは始動位置だけである(不変条件 2)。 */}
          <div>
            <dt className="text-xs text-muted-foreground">
              {t("comboDetail.metadata.carryDistanceMass")}
            </dt>
            <dd
              className="tabular-nums"
              data-testid="combo-detail-carry-distance-mass"
            >
              {formatPositionMass(combo.carryDistanceMass, t)}
            </dd>
          </div>
          {/* ★★M27-03(SD-009): 符号がどちらを表すかを画面から読めるようにする。
              ★項目は 1 つのままである。欄を分けたのではなく、格納値に応じて
                同じ 1 行の表示を変えている。
              ★値域も検証も変えていない(VAL-C13＝-6〜6)。 */}
          <div>
            <dt className="text-xs text-muted-foreground">
              {t("comboDetail.metadata.driveDamage")}
              <InfoMark
                topic="drive-damage"
                text={t("help.driveDamage")}
                ariaLabel={t("comboDetail.metadata.driveDamage")}
                className="ml-1 align-middle"
              />
            </dt>
            <dd className="tabular-nums">
              {formatDriveDamage(combo.driveDamage)}
              {/* ★0 と未入力には語を付けない(どちらでもないため)。 */}
              {driveDamageDirection && (
                <span className="ml-1 text-xs text-muted-foreground not-italic">
                  {driveDamageDirection}
                </span>
              )}
            </dd>
          </div>
          {/* M16-02: 消費ゲージ。始動残量(driveGauge/saGauge)と別項目・ラベルで判別。 */}
          <div>
            <dt className="text-xs text-muted-foreground">
              {t("comboDetail.metadata.saGaugeConsumed")}
            </dt>
            <dd className="tabular-nums">
              {formatSAGauge(combo.saGaugeConsumed)}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">
              {t("comboDetail.metadata.driveGaugeConsumed")}
            </dt>
            <dd className="tabular-nums">
              {formatDriveGauge(combo.driveGaugeConsumed)}
            </dd>
          </div>
          {/* ★★M28-02c(FR702): ゲーム更新の前提バージョン。印を出す面は詳細だけである
              ——専用画面は全行が該当するので冗長、一覧は「常に 1 軸増えると邪魔」。
              ここは 1 件だけを見ている画面であり、バナーもボタンも無い。
              ★★出る面は 2 つ(コンボ詳細 / ゴミ箱のコンボ詳細)。エクスポートには出さない。
              ★baselineVersion が無いときは「不明」＋印 ——「-」にすると
                「不明だから出ている」という因果が画面から消える。 */}
          <div>
            <dt className="text-xs text-muted-foreground">
              {t("gameUpdate.detailLabel")}
            </dt>
            {/* ★M58-01: 中身は ComboDetailParts へ切り出した(コンボ詳細の左の段「記録」と共有)。DOM は同じ。 */}
            <GameUpdateValue combo={combo} inTrash={inTrash} />
          </div>
        </dl>
      </div>

      <div>
        {/* ★★M27-02b 追補: 「調べたか」は**行の有無によらず常に**出す。
            ★当初は「行が 1 つも無いとき」だけ出していたが、**利用者が実際に踏む経路
              (チェックを付けて登録した)でフラグが不可視だった**(2026-09-05 実機確認)。
              行があれば検証済みが自明に見えるが、**解除ガードを通せば「行あり ＋ 未検証」は
              作れる**(CSV 取込も同じ)。⇒ 表せる状態は画面に出す。
            ★★下の空欄時の 2 文とは役割が違う——バッジは「調べたか」、文は
              「一覧が空である理由」を言っている。重ねて出しても矛盾しない。 */}
        <div className="flex items-center gap-2 mb-2">
          <h3 className="text-sm font-semibold text-foreground">
            {t("comboDetail.oki.heading")}
          </h3>
          <OkiVerifiedBadge combo={combo} />
        </div>
        {/* M16-03: 起き攻めオプション(正規化・sparse)。成立するオプションをラベル一覧で表示。
            ★M27-02b: 「調べたか」はコンボ単位の okiVerified が持つ。⇒ 空のときの
              文言をそれで出し分ける(下記 else 側)。 */}
        <OkiOptionList combo={combo} />
      </div>

      {combo.tags.length > 0 && (
        <div>
          <h3 className="text-sm font-semibold text-foreground mb-2">{t("comboDetail.metadata.tagsHeading")}</h3>
          <TagBadgeList tags={combo.tags} size="md" />
        </div>
      )}

      <div>
        <h3 className="text-sm font-semibold text-foreground mb-2">
          {t("comboDetail.metadata.memo")}
        </h3>
        {combo.memo ? (
          <p className="text-sm whitespace-pre-wrap break-words">
            {combo.memo}
          </p>
        ) : (
          <p className="text-sm text-muted-foreground">
            {t("comboDetail.metadata.noMemo")}
          </p>
        )}
      </div>

      {/* M17-01: メディア 3 フィールド(文字列参照まで)。値がある項目のみ表示(タグと同じ hidden-when-empty 流儀)。
          link は http/https のみリンク化(CHANGE-068 §2.3-h・危険スキーム無害化)、path 2 種は常にテキスト表示。 */}
      {hasMedia(combo) && (
        <div>
          <h3 className="text-sm font-semibold text-foreground mb-2">
            {t("comboDetail.metadata.media")}
          </h3>
          <MediaList combo={combo} />
        </div>
      )}

      <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm border-t border-border pt-3">
        <div>
          <dt className="text-xs text-muted-foreground">
            {t("comboDetail.metadata.createdAt")}
          </dt>
          <dd className="tabular-nums text-muted-foreground">
            {formatDateTime(combo.createdAt, i18n.language)}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">
            {t("comboDetail.metadata.updatedAt")}
          </dt>
          <dd className="tabular-nums text-muted-foreground">
            {formatDateTime(combo.updatedAt, i18n.language)}
          </dd>
        </div>
      </dl>
    </section>
  );
}
