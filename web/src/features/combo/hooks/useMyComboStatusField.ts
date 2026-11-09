import { useMemo } from "react";

import type { MyComboStatus } from "@/constants/mycombo";
import { useMyComboStatusTags } from "@/features/mycombo/hooks/useMyComboStatusTags";

import type { BasicFieldsValue, SetBasicField } from "../basicFieldsValue";

/** マイコンボの状態の欄(タグの付け外しで表す)の今の値と、変えたときの手続きを持つフック。 */
export function useMyComboStatusField(value: BasicFieldsValue, set: SetBasicField) {
  const { statusToTagId, tagIdToStatus, allTagIds, isLoading: statusTagsLoading } = useMyComboStatusTags();

  const currentMyComboStatus = useMemo(() => {
    for (const id of value.tagIds) {
      const s = tagIdToStatus.get(id);
      if (s) return s;
    }
    return "" as const;
  }, [value.tagIds, tagIdToStatus]);

  const handleMyComboStatusChange = (newStatus: MyComboStatus | "") => {
    const cleaned = value.tagIds.filter((id) => !allTagIds.has(id));
    if (newStatus !== "") {
      const tagId = statusToTagId.get(newStatus);
      if (tagId !== undefined) cleaned.push(tagId);
    }
    set("tagIds", cleaned);
  };

  return { currentMyComboStatus, handleMyComboStatusChange, statusTagsLoading };
}

/** `useMyComboStatusField` が返すもの。 */
export type MyComboStatusField = ReturnType<typeof useMyComboStatusField>;
