// 利用者の API 型。Go 側 internal/api/user/dto.go と目視で対応させる(camelCase 統一)。
//
// ★「ユーザー選択」は認証ではない(DES-002 §8)。名前を選ぶだけであり、
// タグ・プリセットのスコープと「誰の編集か」の札として働く(FR013 / FR501)。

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
