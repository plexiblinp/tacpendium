// DOM の id の範囲(同じ画面に同じ部品が 2 つ描かれても id が重ならないようにする)。
//
// ★★M56-01(指示書 §9.4-1 で開発者が (a) を選んだ): 範囲が無いときは今の id をそのまま返す。
//   ⇒ 専用画面(コンボの登録 ・編集)の id ・aria の参照 ・E2E ・常設の golden は 1 つも動かない。
//   範囲を付けるのは、1 画面に複数のフォームを描く呼び手(一覧の中で使う形)だけである。
// ★Portal の中(ダイアログ)にも context は届く(React のツリーを辿るため)。
import { createContext, useContext, type ReactNode } from "react";

const DomIdScopeContext = createContext<string | null>(null);

/** 子の部品が `useScopedDomId` で作る id に、接頭辞を付ける。`prefix` が null なら付けない。 */
export function DomIdScopeProvider({
  prefix,
  children,
}: {
  prefix: string | null;
  children: ReactNode;
}) {
  return (
    <DomIdScopeContext.Provider value={prefix}>{children}</DomIdScopeContext.Provider>
  );
}

/** 範囲の中なら `${接頭辞}-${base}` を、範囲の外なら `base` をそのまま返す。 */
export function scopeDomId(prefix: string | null, base: string): string {
  return prefix == null ? base : `${prefix}-${base}`;
}

/** 今の範囲の接頭辞(範囲の外なら null)。 */
export function useDomIdScope(): string | null {
  return useContext(DomIdScopeContext);
}

/** 今の範囲で `base` の id を作る。 */
export function useScopedDomId(base: string): string {
  return scopeDomId(useDomIdScope(), base);
}
