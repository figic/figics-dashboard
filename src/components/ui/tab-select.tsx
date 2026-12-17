"use client";

import { cn } from "@/lib/utils";

export type TabSelectItem = {
  value: string;
  label: string;
  disabled?: boolean;
};

export function TabSelect({
  level,
  items,
  value,
  onValueChange,
  className,
}: {
  level: 1 | 2;
  items: TabSelectItem[];
  value: string;
  onValueChange: (value: string) => void;
  className?: string;
}) {
  return (
    <div
      role="tablist"
      aria-orientation="horizontal"
      className={cn(
        level === 1
          ? "inline-flex flex-wrap items-center gap-1 rounded-xl bg-panel p-1 w-fit border border-line"
          : "inline-flex flex-wrap overflow-hidden rounded-xl bg-panel border border-line w-fit",
        className,
      )}
    >
      {items.map((item) => {
        const active = item.value === value;
        return (
          <button
            key={item.value}
            type="button"
            role="tab"
            aria-selected={active}
            disabled={item.disabled}
            onClick={() => onValueChange(item.value)}
            className={cn(
              "inline-flex items-center justify-center px-3 py-1.5 text-sm font-medium transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:pointer-events-none disabled:opacity-50 cursor-pointer",
              level === 1 && "rounded-lg",
              level === 1 &&
                (active
                  ? "bg-accent text-accent-ink"
                  : "text-muted hover:bg-panel-2 hover:text-ink"),
              level === 2 &&
                (active
                  ? "bg-accent text-accent-ink"
                  : "bg-panel-2 text-muted hover:text-ink"),
            )}
          >
            {item.label}
          </button>
        );
      })}
    </div>
  );
}
