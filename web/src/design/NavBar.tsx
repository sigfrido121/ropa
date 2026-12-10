import { cn } from "../lib/cn";

type NavBarProps = {
  title: string;
  /** iOS hides the bar chrome at rest and fades it in once content scrolls under it. */
  elevated: boolean;
};

const BAR_HEIGHT = 44;

export function NavBar({ title, elevated }: NavBarProps) {
  return (
    <header
      className={cn(
        "pointer-events-none absolute inset-x-0 top-0 z-30 transition-colors duration-200",
        elevated
          ? "bg-black/55 backdrop-blur-2xl backdrop-saturate-150"
          : "bg-transparent",
      )}
      style={{ paddingTop: "env(safe-area-inset-top)" }}
    >
      <div className="relative flex items-center justify-center" style={{ height: BAR_HEIGHT }}>
        <span
          className={cn(
            "text-[17px] font-semibold tracking-[-0.01em] transition-opacity duration-200",
            elevated ? "opacity-100" : "opacity-0",
          )}
        >
          {title}
        </span>
      </div>
      <div
        className={cn(
          "absolute inset-x-0 bottom-0 h-[0.5px] bg-hairline transition-opacity duration-200",
          elevated ? "opacity-100" : "opacity-0",
        )}
      />
    </header>
  );
}

export const NAV_BAR_HEIGHT = BAR_HEIGHT;
