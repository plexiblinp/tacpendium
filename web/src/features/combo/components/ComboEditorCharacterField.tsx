import { useTranslation } from "react-i18next";

import CharacterSelector from "@/features/mycombo/components/CharacterSelector";
import { useCharacterName } from "@/features/character/hooks/useCharacters";

interface Props {
  characterId: number;
  // new/copy: プルダウンで選択可。edit: 固定表示(変更不可)。
  mode: "new" | "edit" | "copy";
  onChange: (characterId: number) => void;
  // 確定反撃サーチ等、遷移元の文脈でキャラクターが固定される場合の説明。
  lockedReason?: string;
  // ★M44-05(CHANGE-244 c): 画面のモードの表示名(「コンボ新規登録」「コンボ編集」等)。
  //   共通ヘッダの無い画面で、画面名の見出しの代わりに現在の画面を示す。
  //   ★見出しの行は増やさず、既存のラベル行へ並べる(開発者の条件「縦スクロールを無駄に使わない」)。
  modeLabel?: string;
}

// コンボ登録/編集画面のキャラクター選択 UI(DES-005 §5.7 表示項目1・2)。
//   - 表示項目1: 現在選択中キャラクターの情報バー(アイコン+名前)
//   - 表示項目2: キャラクター選択プルダウン(新規/コピー時のみ。編集時は固定表示)
//
// M15-05 追補: 縦幅圧縮のため単一行のコンパクト表示にした。new/copy では名前が
// CharacterSelector のトリガに出るため、情報バーの大きな名前(重複)は出さず小アバターのみ。
// edit では小アバター + 名前 + 変更不可注記を1行で表示する。
//
// M24-01 §4.1-4(SM-119): 見出し「このコンボのキャラ」を付けて、フィルタから伝播してきた値では
// なく「このコンボの属性」であることを読めるようにした。★入力部品(CharacterSelector)は
// 触っていない——memo が言う「不自然」は、フィルタと新規登録の入力を概念として分けることで
// 解く。伝播そのものは切らない(切ると SM-044「戻ったときにキャラを維持したい」と衝突する)。
export function ComboEditorCharacterField({
  characterId,
  mode,
  onChange,
  lockedReason,
  modeLabel,
}: Props) {
  const { t } = useTranslation();
  const characterName = useCharacterName(characterId);
  const initial = characterName ? characterName.charAt(0) : "?";
  const isFixed = mode === "edit" || lockedReason != null;
  const fixedReason =
    lockedReason ?? (mode === "edit" ? t("comboEditor.characterFieldEditFixed") : "");

  return (
    <div className="rounded-lg border border-success-border bg-success-subtle px-3 py-1.5">
      <div className="mb-1 flex flex-wrap items-center gap-2 text-xs font-bold text-success">
        {modeLabel && (
          // ★aria-hidden: 画面名は ComboEditorPage の sr-only の h1 が読み上げる。二重に読ませない。
          <span
            className="rounded bg-success px-1.5 text-success-foreground"
            data-testid="combo-editor-mode"
            aria-hidden="true"
          >
            {modeLabel}
          </span>
        )}
        <span>{t("comboEditor.characterField")}</span>
      </div>
      <div className="flex items-center gap-2">
        <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-success-subtle text-sm font-bold text-success">
          {initial}
        </div>
        {isFixed ? (
          <div className="flex items-center gap-2 text-sm">
            <span className="font-bold text-success-subtle-foreground">
              {characterName || "—"}
            </span>
            <span className="text-xs text-success">({fixedReason})</span>
          </div>
        ) : (
          <CharacterSelector selectedCharacterId={characterId} onChange={onChange} />
        )}
      </div>
    </div>
  );
}
