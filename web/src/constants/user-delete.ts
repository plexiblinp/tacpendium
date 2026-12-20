// 利用者を消せない理由(M61-01)。GET /api/users/:id/deletion-preview の reason の値域。
// ★internal/model/user.go の UserDeleteBlock* と同期する(AGENTS.md §4)。

/** 今選んでいる利用者(要求のセッションの利用者)である。internal/model.UserDeleteBlockSelf と同値。 */
export const USER_DELETE_BLOCK_SELF = "self";
/** 利用者が 1 人しか居ない。internal/model.UserDeleteBlockLastUser と同値。 */
export const USER_DELETE_BLOCK_LAST_USER = "last_user";
/** 既定のプリセットがその人のカスタムプリセットを指す。internal/model.UserDeleteBlockDefaultPreset と同値。 */
export const USER_DELETE_BLOCK_DEFAULT_PRESET = "default_preset";

export type UserDeleteBlockReason =
  | typeof USER_DELETE_BLOCK_SELF
  | typeof USER_DELETE_BLOCK_LAST_USER
  | typeof USER_DELETE_BLOCK_DEFAULT_PRESET;
