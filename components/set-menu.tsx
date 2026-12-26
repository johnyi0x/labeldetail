"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import type { SetRecord } from "@/lib/types";

export function SetMenu({ sets }: { sets: SetRecord[] }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const menuId = useId();
  const pathname = usePathname();

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) return;

    function onPointer(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    }

    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }

    document.addEventListener("mousedown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div className="set-menu" ref={rootRef}>
      <button
        type="button"
        className={open ? "set-menu-button is-open" : "set-menu-button"}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-controls={menuId}
        onClick={() => setOpen((value) => !value)}
      >
        Pokemon cards
        <span className="set-menu-caret" aria-hidden="true">
          ▾
        </span>
      </button>
      {open ? (
        <div className="set-menu-panel" id={menuId} role="menu">
          {sets.map((set) => (
            <Link key={set.slug} href={`/sets/${set.slug}`} role="menuitem">
              <strong>{set.name}</strong>
              <small>
                {set.cardCount} chase cards · {set.series}
              </small>
            </Link>
          ))}
        </div>
      ) : null}
    </div>
  );
}
