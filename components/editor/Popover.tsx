"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

/** A toolbar button that opens a panel below it. Closes on outside tap or Esc. */
export function Popover({
  label,
  panelLabel,
  children,
  panelClassName = "grid w-max grid-cols-3 gap-2 sm:grid-cols-5",
  align = "left",
}: {
  label: ReactNode;
  panelLabel: string;
  panelClassName?: string;
  align?: "left" | "right";
  children: (close: () => void) => ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: Event) => {
      const outside =
        e instanceof KeyboardEvent
          ? e.key === "Escape"
          : !ref.current?.contains(e.target as Node);
      if (outside) setOpen(false);
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", close);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-expanded={open}
        aria-haspopup="true"
        onClick={() => setOpen((o) => !o)}
        className="min-h-9 rounded-md border bg-white px-2.5 text-sm hover:bg-stone-100"
      >
        {label}
      </button>
      {open && (
        <div
          role="menu"
          aria-label={panelLabel}
          className={`absolute top-full ${align === "right" ? "right-0" : "left-0"} z-[20000] mt-1 rounded-lg border bg-white p-3 shadow-xl ${panelClassName}`}
        >
          {children(() => setOpen(false))}
        </div>
      )}
    </div>
  );
}
