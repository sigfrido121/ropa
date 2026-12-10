import { useState } from "react";
import { HangerIcon } from "../../design/icons";
import { cn } from "../../lib/cn";

type Filter = "available" | "all";

const FILTERS: Array<{ id: Filter; label: string }> = [
  { id: "available", label: "Disponibles" },
  { id: "all", label: "Todo" },
];

export function InventoryScreen() {
  const [filter, setFilter] = useState<Filter>("available");

  return (
    <div>
      <div className="mx-4 mb-5 flex rounded-[9px] bg-surface-2 p-[2px]">
        {FILTERS.map(({ id, label }) => (
          <button
            key={id}
            type="button"
            onClick={() => setFilter(id)}
            aria-pressed={filter === id}
            className={cn(
              "flex-1 rounded-[7px] py-[6px] text-[13px] font-medium transition-colors duration-150",
              filter === id ? "bg-surface-3 text-label shadow-sm" : "text-label-2",
            )}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-3 px-4 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6">
        {Array.from({ length: 8 }, (_, index) => (
          <div
            key={index}
            className="flex aspect-[3/4] items-center justify-center rounded-2xl border border-dashed border-white/10 bg-surface/40"
          >
            <HangerIcon className="h-7 w-7 text-label-3" />
          </div>
        ))}
      </div>

      <p className="px-8 pt-6 text-center text-[13px] leading-[18px] text-label-2">
        Fase 0: el armazón. Las prendas reales entran con la base local en la Fase 1.
      </p>
    </div>
  );
}
