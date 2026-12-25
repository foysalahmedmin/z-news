import type { TPreferenceState } from "@/types/state.type";
import { getCookie, setCookie } from "cookies-next";
import { useSyncExternalStore } from "react";

const COOKIE_KEY = "preference";
const COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

const initial: TPreferenceState = {
  theme: "light",
  direction: "ltr",
  sidebar: "expanded",
};

// One store for the whole page, so every switch shows the same choice.
let current: TPreferenceState | undefined;
const listeners = new Set<() => void>();

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

const getPreference = () => {
  if (!current) {
    try {
      const saved = JSON.parse((getCookie(COOKIE_KEY) as string) || "{}");
      current = { ...initial, ...saved } as TPreferenceState;
    } catch {
      current = initial;
    }
  }
  return current;
};

const savePreference = (changes: Partial<TPreferenceState>) => {
  current = { ...getPreference(), ...changes };
  setCookie(COOKIE_KEY, JSON.stringify(current), {
    path: "/",
    maxAge: COOKIE_MAX_AGE,
  });

  // The same rule as the head script in app/layout.tsx.
  const isDark =
    current.theme === "dark" ||
    (current.theme === "system" &&
      window.matchMedia("(prefers-color-scheme: dark)").matches);
  const root = document.documentElement;
  root.classList.toggle("dark", isDark);
  root.classList.toggle("light", !isDark);
  root.dir = current.direction;

  listeners.forEach((listener) => listener());
};

const usePreference = () => {
  const preference = useSyncExternalStore(
    subscribe,
    getPreference,
    () => initial,
  );

  return {
    preference,
    setTheme: (theme: TPreferenceState["theme"]) => savePreference({ theme }),
    setDirection: (direction: TPreferenceState["direction"]) =>
      savePreference({ direction }),
    setSidebar: (sidebar: TPreferenceState["sidebar"]) =>
      savePreference({ sidebar }),
    toggleSidebar: () =>
      savePreference({
        sidebar: preference.sidebar === "expanded" ? "compact" : "expanded",
      }),
  };
};

export default usePreference;
