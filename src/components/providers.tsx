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

type Theme = "light" | "dark";

type Toast = { id: number; message: string; tone: "ok" | "error" };

type AppContextValue = {
  theme: Theme;
  toggleTheme: () => void;
  toast: (message: string, tone?: "ok" | "error") => void;
};

const AppContext = createContext<AppContextValue | null>(null);

function subscribeTheme(onStoreChange: () => void) {
  window.addEventListener("rumo-theme", onStoreChange);
  window.addEventListener("storage", onStoreChange);
  return () => {
    window.removeEventListener("rumo-theme", onStoreChange);
    window.removeEventListener("storage", onStoreChange);
  };
}

function getThemeSnapshot(): Theme {
  const current = document.documentElement.dataset.theme;
  return current === "dark" ? "dark" : "light";
}

function getServerTheme(): Theme {
  return "light";
}

export function Providers({ children }: { children: ReactNode }) {
  const theme = useSyncExternalStore(subscribeTheme, getThemeSnapshot, getServerTheme);
  const [toasts, setToasts] = useState<Toast[]>([]);

  const toggleTheme = useCallback(() => {
    const next = getThemeSnapshot() === "light" ? "dark" : "light";
    document.documentElement.dataset.theme = next;
    window.localStorage.setItem("rumo-theme", next);
    window.dispatchEvent(new Event("rumo-theme"));
  }, []);

  const toast = useCallback((message: string, tone: "ok" | "error" = "ok") => {
    const id = Date.now() + Math.random();
    setToasts((items) => [...items, { id, message, tone }]);
    window.setTimeout(() => {
      setToasts((items) => items.filter((item) => item.id !== id));
    }, 3200);
  }, []);

  const value = useMemo(
    () => ({ theme, toggleTheme, toast }),
    [theme, toggleTheme, toast],
  );

  return (
    <AppContext.Provider value={value}>
      {children}
      <div className="fixed right-4 bottom-4 z-50 flex w-[min(92vw,360px)] flex-col gap-2" aria-live="polite">
        {toasts.map((item) => (
          <div
            key={item.id}
            className="card px-4 py-3 text-sm"
            style={{ borderColor: item.tone === "error" ? "var(--expense)" : "var(--accent)" }}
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
