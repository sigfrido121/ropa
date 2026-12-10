import { cn } from "../lib/cn";
import { HangerIcon, PinIcon, SlidersIcon } from "../design/icons";

export type TabId = "inventory" | "places" | "settings";

/** Content below the last screen must leave room for the bar (49pt + safe area). */
export const TAB_BAR_SPACE = 49;

const ITEMS = [
  { id: "inventory", label: "Armario", icon: HangerIcon },
  { id: "places", label: "Lugares", icon: PinIcon },
  { id: "settings", label: "Ajustes", icon: SlidersIcon },
] as const;

export function TabBar({ value, onChange }: { value: TabId; onChange: (id: TabId) => void }) {
  return (
    <nav
      aria-label="Secciones"
      className="absolute inset-x-0 bottom-0 z-40 border-t-[0.5px] border-hairline bg-black/55 backdrop-blur-2xl backdrop-saturate-150"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <div className="mx-auto flex max-w-2xl items-stretch">
        {ITEMS.map(({ id, label, icon: Icon }) => {
          const active = id === value;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onChange(id)}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex flex-1 flex-col items-center justify-center gap-[3px] pt-2 pb-1 transition-opacity duration-100 active:opacity-50",
                active ? "text-accent" : "text-label-3",
              )}
              style={{ minHeight: TAB_BAR_SPACE }}
            >
              <Icon className="h-[26px] w-[26px]" />
              <span className="text-[10px] font-medium leading-none">{label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
