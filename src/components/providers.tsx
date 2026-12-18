"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useSyncExternalStore,
  useState,
  type ReactNode,
} from "react";

type Theme = "light" | "dark" | "system";

type Toast = { id: number; message: string; tone: "ok" | "error" };

type AppContextValue = {
  theme: Theme;
  setTheme: (theme: Theme) => void;
  toast: (message: string, tone?: "ok" | "error") => void;
};

const AppContext = createContext<AppContextValue | null>(null);

function applyTheme(theme: Theme) {
  const dark =
    theme === "dark" ||
    (theme === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.classList.toggle("dark", dark);
}

function subscribeTheme(onStoreChange: () => void) {
  window.addEventListener("rumo-theme", onStoreChange);
  window.addEventListener("storage", onStoreChange);
  return () => {
    window.removeEventListener("rumo-theme", onStoreChange);
    window.removeEventListener("storage", onStoreChange);
  };
}

function getThemeSnapshot(): Theme {
  const stored = window.localStorage.getItem("rumo-theme");
  if (stored === "dark" || stored === "light" || stored === "system") return stored;
  return "system";
}

function getServerTheme(): Theme {
  return "system";
}

export function Providers({ children }: { children: ReactNode }) {
  const theme = useSyncExternalStore(subscribeTheme, getThemeSnapshot, getServerTheme);
  const [toasts, setToasts] = useState<Toast[]>([]);

  const setTheme = useCallback((next: Theme) => {
    window.localStorage.setItem("rumo-theme", next);
    applyTheme(next);
    window.dispatchEvent(new Event("rumo-theme"));
  }, []);

  const toast = useCallback((message: string, tone: "ok" | "error" = "ok") => {
    const id = Date.now() + Math.random();
    setToasts((items) => [...items, { id, message, tone }]);
    window.setTimeout(() => {
      setToasts((items) => items.filter((item) => item.id !== id));
    }, 3200);
  }, []);

  const value = useMemo(() => ({ theme, setTheme, toast }), [theme, setTheme, toast]);

  return (
    <AppContext.Provider value={value}>
      {children}
      <div className="fixed right-4 bottom-4 z-50 flex w-[min(92vw,360px)] flex-col gap-2" aria-live="polite">
        {toasts.map((item) => (
          <div
            key={item.id}
            className="rounded-md border bg-background px-4 py-3 text-sm shadow-lg"
            style={{
              borderColor:
                item.tone === "error" ? "hsl(var(--destructive))" : "hsl(var(--border))",
            }}
          >
            {item.message}
          </div>
        ))}
      </div>
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used within Providers");
  return ctx;
}
