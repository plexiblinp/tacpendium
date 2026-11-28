// コンボ詳細の中身の部品(M58-01 で ComboDetailMetadata から切り出した)。
//
// ★★呼び手は 2 つ——ComboDetailMetadata(ゴミ箱のコンボ詳細が呼ぶ。並びは着手前のまま)と、
//   ComboDetailInfoColumn(コンボ詳細の左の段。M58-01 の並び)。
//   ⇒ 中身(印 ・文 ・testid)はここ 1 か所で持ち、2 つの面で食い違わないようにする。
// ★DOM は切り出す前と同じである(ComboDetailMetadata の既存のテストが見張る)。

import { useTranslation } from "react-i18next";
import { toast } from "sonner";

import {
  OKI_VERIFIED_STATE_LABEL_KEYS,
  okiOptionKey,
  okiOptionLabel,
} from "@/constants/oki";
import { Badge } from "@/components/ui/badge";
import { isSafeHttpUrl } from "@/lib/safe-url";
import { useAcknowledgeComboVersion } from "@/features/game-update/api";
import type { ComboDetail } from "../types";

/**
 * 起き攻めの「調べたか」の印(M27-02b)。
 *
 * ★★「調べたか」は**行の有無によらず常に**出す。
 *   ★当初は「行が 1 つも無いとき」だけ出していたが、**利用者が実際に踏む経路
 *     (チェックを付けて登録した)でフラグが不可視だった**(2026-09-05 実機確認)。
 *     行があれば検証済みが自明に見えるが、**解除ガードを通せば「行あり ＋ 未検証」は
 *     作れる**(CSV 取込も同じ)。⇒ 表せる状態は画面に出す。
 */
export function OkiVerifiedBadge({ combo }: { combo: ComboDetail }) {
  const { t } = useTranslation();
  return (
    <Badge
      variant={combo.okiVerified ? "secondary" : "outline"}
      data-testid="combo-detail-oki-verified"
      data-state={combo.okiVerified ? "verified" : "unverified"}
    >
      {t(
        combo.okiVerified
          ? OKI_VERIFIED_STATE_LABEL_KEYS.verified
          : OKI_VERIFIED_STATE_LABEL_KEYS.unverified,
      )}
    </Badge>
  );
}

/**
 * 起き攻めオプションの一覧(M16-03。正規化・sparse)。成立するオプションをラベル一覧で表示。
 *
 * ★★空配列の意味は 2 つある(M27-02b・P4M-011)——**まだ調べていない** と
 *   **調べたが成立するものが無かった**。同じ文言にすると区別が消える。
 * ★★上の印とは役割が違う——印は「調べたか」、文は「一覧が空である理由」を言っている。
 *   重ねて出しても矛盾しない。
 */
export function OkiOptionList({
  combo,
  listClassName = "grid grid-cols-1 md:grid-cols-2 gap-x-4 gap-y-1 text-sm",
}: {
  combo: ComboDetail;
  listClassName?: string;
}) {
  const { t } = useTranslation();
  if (combo.okiOptions && combo.okiOptions.length > 0) {
    return (
      <ul className={listClassName}>
        {combo.okiOptions.map((o) => (
          <li key={okiOptionKey(o)} className="flex items-center gap-2 text-foreground">
            <span className="text-success font-medium">✓</span>
            {okiOptionLabel(o, t)}
          </li>
        ))}
      </ul>
    );
  }
  return (
    <p className="text-sm text-muted-foreground">
      {combo.okiVerified
        ? t("comboDetail.oki.verifiedNone")
        : t("comboDetail.oki.notVerified")}
    </p>
  );
}

/** メディア 3 項目のどれかに値があるか(M17-01＝値がある項目のみ表示)。 */
export function hasMedia(combo: ComboDetail): boolean {
  return Boolean(combo.link || combo.videoPath || combo.imagePath);
}

/**
 * メディア 3 フィールド(M17-01。文字列参照まで)。値がある項目のみ表示。
 * link は http/https のみリンク化(CHANGE-068 §2.3-h・危険スキーム無害化)、path 2 種は常にテキスト表示。
 */
export function MediaList({ combo }: { combo: ComboDetail }) {
  const { t } = useTranslation();
  return (
    <dl className="space-y-1 text-sm">
      {combo.link && (
        <div className="flex gap-2">
          <dt className="text-xs text-muted-foreground shrink-0 pt-0.5 w-20">
            {t("comboDetail.metadata.link")}
          </dt>
          <dd className="break-all" data-testid="combo-detail-link">
            {isSafeHttpUrl(combo.link) ? (
              <a
                href={combo.link.trim()}
                target="_blank"
                rel="noopener noreferrer"
                className="text-info hover:underline"
              >
                {combo.link}
              </a>
            ) : (
              combo.link
            )}
          </dd>
        </div>
      )}
      {combo.videoPath && (
        <div className="flex gap-2">
          <dt className="text-xs text-muted-foreground shrink-0 pt-0.5 w-20">
            {t("comboDetail.metadata.videoPath")}
          </dt>
          <dd className="break-all" data-testid="combo-detail-video-path">
            {combo.videoPath}
          </dd>
        </div>
      )}
      {combo.imagePath && (
        <div className="flex gap-2">
          <dt className="text-xs text-muted-foreground shrink-0 pt-0.5 w-20">
            {t("comboDetail.metadata.imagePath")}
          </dt>
          <dd className="break-all" data-testid="combo-detail-image-path">
            {combo.imagePath}
          </dd>
        </div>
      )}
    </dl>
  );
}

/**
 * ゲーム更新の前提バージョンの値(M28-02c・FR702)。`<dd>` を 1〜3 個返す(`<dt>` は呼び手)。
 *
 * ★★出る面は 2 つ(コンボ詳細 / ゴミ箱のコンボ詳細)。エクスポートには出さない。
 * ★baselineVersion が無いときは「不明」＋印 ——「-」にすると
 *   「不明だから出ている」という因果が画面から消える。
 * ★★ゴミ箱では印は出すが「問題なし」ボタンは出さず、理由を添える(inTrash)。
 */
export function GameUpdateValue({
  combo,
  inTrash,
  ddClassName = "tabular-nums",
}: {
  combo: ComboDetail;
  inTrash?: boolean;
  ddClassName?: string;
}) {
  const { t } = useTranslation();
  return (
    <>
      <dd className={ddClassName} data-testid="combo-detail-baseline-version">
        {combo.baselineVersion ?? t("gameUpdate.baselineUnknown")}
        {/* ★★真偽の正本は affectedByGameUpdate である。
            affectedMoves.length では判定しない(真偽が 2 か所で表せてしまう)。 */}
        {combo.affectedByGameUpdate && (
          <span
            className="ml-2 rounded bg-warning-subtle px-1.5 py-0.5 text-xs font-medium text-warning-subtle-foreground not-italic"
            data-testid="combo-detail-game-update-mark"
          >
            {t("gameUpdate.detailUnconfirmed")}
          </span>
        )}
      </dd>
      {/* ★中身があるときだけ描く(空の <dd> を出さない)。 */}
      {combo.affectedByGameUpdate && combo.affectedMoves.length > 0 && (
        <dd
          className="mt-1 text-xs text-muted-foreground"
          data-testid="combo-detail-affected-moves"
        >
          {combo.affectedMoves
            .map((m) => m.nameJa?.trim() || m.code)
            .join(" / ")}
        </dd>
      )}
      {combo.affectedByGameUpdate && (
        <dd className="mt-1">
          {inTrash ? (
            // ★ボタンだけ黙って消さない。出せない理由を添える。
            <span
              className="text-xs text-muted-foreground"
              data-testid="combo-detail-acknowledge-trash-note"
            >
              {t("gameUpdate.detailTrashNote")}
            </span>
          ) : (
            <AcknowledgeVersionButton comboId={combo.id} />
          )}
        </dd>
      )}
    </>
  );
}

/**
 * 「問題なし」ボタン(FR702・CHANGE-162 §6.1)。
 *
 * ★語は「問題なし」である ——「確認した」を採らなかった(2026-09-06 開発者確定)。
 *   誰が何を判断したのかがはっきりする。判断するのは利用者でありアプリではない。
 * ★★API 名は acknowledge-version のままである(ラベルと経路名がずれることは承知のうえ)。
 * ★1 件ずつだけである。一括は作らない —— 誤爆すると前の基準がどこにも残らない。
 * ★取り消しは持たない。⇒ 押した結果は操作結果として画面に出す。
 */
export function AcknowledgeVersionButton({ comboId }: { comboId: number }) {
  const { t } = useTranslation();
  const acknowledge = useAcknowledgeComboVersion();

  // ★★操作結果はトーストで出す。★★この面でインラインに出しても読めない ——
  //   成功すると詳細が再取得され affectedByGameUpdate が false になるので、
  //   表示を含むブロックごとアンマウントされる。CHANGE-162 §6.2 が
  //   「✓ 問題なしにしました」を唯一の例外として残した以上、見えないまま消えるのは
  //   意図と食い違う。⇒ 面の外へ出す。
  const handleClick = () =>
    acknowledge.mutate(comboId, {
      onSuccess: () => toast.success(t("gameUpdate.acknowledged")),
    });

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        disabled={acknowledge.isPending}
        title={t("gameUpdate.acknowledgeHint")}
        className="text-xs text-info hover:underline disabled:text-muted-foreground"
        data-testid="combo-detail-acknowledge"
      >
        {t("gameUpdate.acknowledge")}
      </button>
      {/* ★失敗を黙って消さない。 */}
      {acknowledge.isError && (
        <span
          className="ml-2 text-xs text-destructive"
          data-testid="combo-detail-acknowledge-error"
        >
          {t("gameUpdate.acknowledgeError")}
        </span>
      )}
    </>
  );
}
