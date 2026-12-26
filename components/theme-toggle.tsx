"use client";

import { useTheme } from "next-themes";
import { useSyncExternalStore } from "react";

const OPTIONS = [
  { id: "light", label: "Light" },
  { id: "dark", label: "Dark" },
  { id: "system", label: "System" },
] as const;

function useMounted() {
  return useSyncExternalStore(
    () => () => undefined,
    () => true,
    () => false,
  );
}

export function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  const mounted = useMounted();

  return (
    <div className="theme-toggle" role="group" aria-label="Color mode">
      {OPTIONS.map((option) => {
        const active = mounted && theme === option.id;
        return (
          <button
            key={option.id}
            type="button"
            className={active ? "is-active" : undefined}
            onClick={() => setTheme(option.id)}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
