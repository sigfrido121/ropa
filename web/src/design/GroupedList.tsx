import type { ReactNode } from "react";
import { cn } from "../lib/cn";

export function GroupedList({ children, footer }: { children: ReactNode; footer?: string }) {
  return (
    <section className="mb-6">
      <div className="mx-4 overflow-hidden rounded-[10px] bg-surface">{children}</div>
      {footer ? (
        <p className="px-8 pt-2 text-[13px] leading-[18px] text-label-2">{footer}</p>
      ) : null}
    </section>
  );
}

type RowProps = {
  title: string;
  subtitle?: string;
  icon?: ReactNode;
  value?: string;
  /** Renders a chevron and makes the row look navigable. */
  navigable?: boolean;
  onClick?: () => void;
  /** Last row in a group: no separator. */
  last?: boolean;
};

export function Row({ title, subtitle, icon, value, navigable, onClick, last }: RowProps) {
  const body = (
    <>
      {icon ? <span className="shrink-0 text-label-2">{icon}</span> : null}
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[17px] leading-[22px]">{title}</span>
        {subtitle ? (
          <span className="block truncate text-[13px] leading-[18px] text-label-2">{subtitle}</span>
        ) : null}
      </span>
      {value ? <span className="text-[17px] text-label-2">{value}</span> : null}
      {navigable ? <span className="text-label-3"><Chevron /></span> : null}
    </>
  );

  const classes = cn(
    "flex w-full items-center gap-3 px-4 py-2.5 text-left",
    !last && "border-b-[0.5px] border-hairline",
    onClick && "transition-opacity active:opacity-50",
  );

  if (!onClick) return <div className={classes}>{body}</div>;

  return (
    <button type="button" onClick={onClick} className={classes}>
      {body}
    </button>
  );
}

function Chevron() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
      <path d="m9.5 5.5 6.5 6.5-6.5 6.5" />
    </svg>
  );
}
