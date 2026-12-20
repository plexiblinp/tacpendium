import type { UserDeleteBlockReason } from "@/constants/user-delete";

// 利用者の API 型。Go 側 internal/api/user/dto.go と目視で対応させる(camelCase 統一)。
//
// ★「ユーザー選択」は認証ではない(DES-002 §8)。名前を選ぶだけであり、
// タグ・プリセット・他プレイヤー比較の記録(M67-01)のスコープと「誰の編集か」の札として働く(FR013 / FR501)。

export interface User {
  id: number;
  name: string;
  mainCharacterId?: number;
}

export interface CreateUserRequest {
  name: string;
}

export interface UpdateUserRequest {
  name: string;
}

/**
 * いま誰として操作するか(M48-05)。Go 側 internal/api/usersession/dto.go と対応。
 * userId が null なら「決まらない」＝選択の画面を出す。
 */
export interface SessionUser {
  userId: number | null;
}

export interface SelectUserRequest {
  userId: number;
}

/**
 * 利用者を消したときに一緒に消える件数と、消せるか(M61-01)。
 * Go 側 internal/api/user/delete.go の DeletionPreviewResponse と対応。
 * myCombos はその人のタグが貼られたコンボの数(マイコンボの登録。コンボ本体は消えない)。
 */
export interface UserDeletionPreview {
  tags: number;
  myCombos: number;
  presets: number;
  /** その人の他プレイヤー比較の記録の件数(M67-01 §4.4。子の行は数えない)。 */
  playerCompareSessions: number;
  deletable: boolean;
  reason: UserDeleteBlockReason | null;
}
