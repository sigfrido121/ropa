import { useState, type ReactNode } from "react";
import { NavBar, NAV_BAR_HEIGHT } from "./NavBar";
import { TAB_BAR_SPACE } from "../app/TabBar";

/**
 * One screen = collapsible large title + scroll body, drawn under a translucent bar.
 * The large title scrolls with the content (that is what iOS does); the inline title
 * fades in when the large one is gone.
 */
export function Screen({ title, children }: { title: string; children: ReactNode }) {
  const [elevated, setElevated] = useState(false);

  return (
    <div className="relative h-full">
      <NavBar title={title} elevated={elevated} />

      <div
        className="h-full scroll-native"
        onScroll={(event) => {
          setElevated(event.currentTarget.scrollTop > 12);
        }}
      >
        <div
          style={{
            paddingTop: `calc(env(safe-area-inset-top) + ${NAV_BAR_HEIGHT}px)`,
            paddingBottom: `calc(env(safe-area-inset-bottom) + ${TAB_BAR_SPACE}px)`,
          }}
        >
          <h1 className="px-4 pb-3 text-[34px] font-bold leading-[41px] tracking-[-0.02em]">
            {title}
          </h1>
          {children}
        </div>
      </div>
    </div>
  );
}
