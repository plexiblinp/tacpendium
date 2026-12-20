import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";

import type { ConflictKind } from "@/components/ConflictDialog";
import type { ValidationResult } from "@/features/combo/types";
import { unreachableMessage } from "@/lib/api-error-message";

import { parseSetupApiError } from "../errors";

/**
 * セットプレイの保存が拒否されたときの表示の状態(競合のモーダル ・重複のバナー ・入力の誤り ・
 * そのほかの誤り)と、拒否を受けて状態を立てる処理 ・消す処理を持つ。
 *
 * 開いている対象(親コンボの id ・セットプレイの id)が変わったら、表示を消す。
 */
export function useSetupSaveRejection(comboId: number | null, setupId: number | null) {
  const { t } = useTranslation();

  // 競合で保存が止まったときのモーダル(M22-04)。null = 出ていない。
  // ★入力を保持したまま表示する。ここが立っても name / description / steps には触らない。
  const [conflictKind, setConflictKind] = useState<ConflictKind | null>(null);
  // 同一レシピ重複(duplicate_setup)。★版不一致とは別物であり、別の文言で出す(§4.2-5)。
  const [duplicateSetup, setDuplicateSetup] = useState(false);
  // 同一レシピ重複のとき、既存のセットプレイの id(M45-03 §4.4)。応答に無ければ null。
  const [duplicateSetupId, setDuplicateSetupId] = useState<number | null>(null);
  // バグ #6(VAL-S02): 登録・編集のバリデーションエラー(HTTP 400)を全幅表示する。
  const [validationError, setValidationError] = useState<ValidationResult | null>(null);
  const [fatalError, setFatalError] = useState<string | null>(null);

  // ★M45-03 §4.4(レビュー 高-4): 保存の拒否の表示は、開いている対象が変わったら消す。
  //   /combos/:comboId/setups/new と /setups/:setupId は同じ位置で本画面を描くため、
  //   重複のリンク(/setups/:id)で移っても再マウントされず、state が残る。
  //   ⇒ 消さないと、移った先の既存のセットプレイに「重複しています」のバナーが出たままになる。
  useEffect(() => {
    setConflictKind(null);
    setDuplicateSetup(false);
    setDuplicateSetupId(null);
    setValidationError(null);
    setFatalError(null);
  }, [comboId, setupId]);

  // 保存が拒否されたときの見せ方(M22-04 §4.1〜§4.3・§4.2-5)。
  //
  // ★★フォームの state を触らないこと。競合は利用者が書いたあとに起きる。
  // ★分岐はエラーコードで行う。★M22-04 以前は status === 409 だけで判定しており、
  //   同一レシピ重複(duplicate_setup)まで版不一致の文言で出ていた(§4.2-5)。
  const handleError = (err: unknown) => {
    const parsed = parseSetupApiError(err);
    setValidationError(parsed.validations);
    setDuplicateSetup(parsed.kind === "duplicateSetup");
    setDuplicateSetupId(parsed.kind === "duplicateSetup" ? parsed.existingSetupId : null);
    // ★404 は競合モーダルへ寄せない(下記の理由)。従来どおりサーバのメッセージを出す。
    // ★★M64-01 §4.2: サーバーに届かない失敗(fetch の失敗 ・本文の無い 5xx)は、欄にもトーストと同じ
    //   「届かない」の文を出す(着手前は生の `Failed to fetch` ・`HTTP 500` が出ていた)。判定は M60-01 の
    //   unreachableMessage をそのまま使う(新しい判定を作らない)。状態の数は付ける(§9.4-3＝トーストと同じ)。
    //   ★本文のある誤り ・404 は判定に当たらず、今のまま(parsed.fatalMessage)。
    setFatalError(
      parsed.kind === "other" || parsed.kind === "notFound"
        ? (unreachableMessage(err, t) ?? parsed.fatalMessage)
        : null,
    );

    // ★★モーダルへ寄せるのは版不一致だけである。404 は寄せない。
    //
    // 指示書 §4.3-7 が 404 を扱えと言っているのは「キー変更編集に負けた側」であり、
    // それは PUT /api/combos/:id を持つコンボ編集の話である。セットプレイには
    // キー変更編集が無い(routes.go は PATCH /setups/:id のみ)。
    //
    // ⇒ この画面の 404 の由来は次の 2 つで、どちらも「作り直された」ではない:
    //   - POST /combos/:comboId/setups が親コンボを見つけられない
    //     (internal/api/setup/handler.go:49。「コンボが見つかりません」)
    //   - PATCH /setups/:id の対象が本当に削除されている
    // ⇒ 「ほかの人がこのセットプレイを作り直したか」と書くと事実と食い違う。
    //    とくに新規登録では、まだ 1 件も作られていないものについてそう述べる形になる。
    if (parsed.kind === "versionConflict") {
      setConflictKind(parsed.kind);
      return;
    }
    // C-04: スクロール位置に依存しない補助シグナルとしてトーストも出す(コンボ編集と統一)。
    if (parsed.validations) {
      toast.error(t("setup.editor.saveFailed"));
    } else if (parsed.kind === "duplicateSetup") {
      toast.error(t("setup.editor.saveFailed"));
    } else {
      // ★M60-01(開発者の決定 §9.4-3): サーバーに届かない失敗は入口 ・各画面と同じ「届かない」の文。
      // ★★M66-01(開発者の決定 §9.4-1): それ以外(404 `not_found` ・本文のある 5xx 等)は「保存できませんでした。」。
      //   旧は「通信エラーが発生しました。」で、届いて断られた失敗を通信の誤りと述べていた。
      //   理由(サーバーの文)は画面の上の欄(fatalError)に出ている。判定は unreachableMessage のまま(新しく作らない)。
      toast.error(unreachableMessage(err, t) ?? t("setup.editor.saveFailed"));
    }
  };

  /** 保存を始める前に、前回の拒否の表示を消す。 */
  const clearRejection = () => {
    setConflictKind(null);
    setDuplicateSetup(false);
    setDuplicateSetupId(null);
    setValidationError(null);
    setFatalError(null);
  };

  return {
    conflictKind,
    setConflictKind,
    duplicateSetup,
    duplicateSetupId,
    validationError,
    fatalError,
    handleError,
    clearRejection,
  };
}
