import { useTranslation } from "react-i18next";

import { cn } from "@/lib/utils";
import {
  MYCOMBO_STATUS_VALUES,
  MYCOMBO_STATUS_IN_USE,
  MYCOMBO_STATUS_PRACTICING,
  MYCOMBO_STATUS_REDUCED,
  MYCOMBO_STATUS_LABEL_KEYS,
  type MyComboStatus,
} from "@/constants/mycombo";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { MyComboStatusCounts } from "../hooks/useMyComboStatusCounts";

interface MyComboStatusTabsProps {
  selected: MyComboStatus;
  onSelect: (status: MyComboStatus) => void;
  counts: MyComboStatusCounts;
}

const STATUS_TO_COUNT_KEY: Record<MyComboStatus, keyof MyComboStatusCounts> = {
  [MYCOMBO_STATUS_IN_USE]: "inUse",
  [MYCOMBO_STATUS_PRACTICING]: "practicing",
  [MYCOMBO_STATUS_REDUCED]: "reduced",
};

const TAB_STYLES: Record<MyComboStatus, string> = {
  [MYCOMBO_STATUS_IN_USE]:
    "data-[state=active]:text-success data-[state=active]:bg-success-subtle data-[state=active]:border-success text-success hover:bg-success-subtle",
  [MYCOMBO_STATUS_PRACTICING]:
    "data-[state=active]:text-info data-[state=active]:bg-info-subtle data-[state=active]:border-info text-info hover:bg-info-subtle",
  [MYCOMBO_STATUS_REDUCED]:
    "data-[state=active]:text-foreground data-[state=active]:bg-muted data-[state=active]:border-surface-strong text-muted-foreground hover:bg-muted/40",
};

export default function MyComboStatusTabs({
  selected,
  onSelect,
  counts,
}: MyComboStatusTabsProps) {
  const { t } = useTranslation();
  return (
    <Tabs
      value={selected}
      onValueChange={(v) => onSelect(v as MyComboStatus)}
      className="mb-4"
    >
      <TabsList className="flex w-full rounded-none border-b border-border bg-transparent p-0 h-auto">
        {MYCOMBO_STATUS_VALUES.map((status) => {
          const count = counts[STATUS_TO_COUNT_KEY[status]];
          return (
            <TabsTrigger
              key={status}
              value={status}
              className={cn(
                "flex-1 rounded-none border-b-2 border-transparent px-4 py-3 font-semibold shadow-none",
                TAB_STYLES[status],
              )}
            >
              {t(MYCOMBO_STATUS_LABEL_KEYS[status])}{" "}
              <span className="text-xs ml-1">({count})</span>
            </TabsTrigger>
          );
        })}
      </TabsList>
    </Tabs>
  );
}
