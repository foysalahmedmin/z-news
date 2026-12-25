"use client";

import { useEffect, useEffectEvent, useRef } from "react";

const FOCUSABLE =
  'a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])';

/**
 * Keyboard behaviour shared by Modal and Drawer: while open, focus moves in and
 * stays in, Escape closes, the page behind doesn't scroll, and closing hands
 * focus back to whatever opened it.
 */
const useDialog = <T extends HTMLElement>(
  isOpen: boolean,
  onClose: () => void,
) => {
  const ref = useRef<T>(null);
  const close = useEffectEvent(onClose);

  useEffect(() => {
    const dialog = ref.current;
    if (!isOpen || !dialog) return;

    const opener = document.activeElement as HTMLElement | null;
    const { overflow, paddingRight } = document.body.style;
    // Classic scrollbars take up width; keep their gap so the page doesn't jump.
    const scrollbar = window.innerWidth - document.documentElement.clientWidth;
    document.body.style.overflow = "hidden";
    if (scrollbar > 0) document.body.style.paddingRight = `${scrollbar}px`;
    // The panel is still visibility:hidden on this frame, so it can't take focus yet.
    const timer = setTimeout(() => {
      if (!dialog.contains(document.activeElement)) dialog.focus();
    }, 50);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        close();
        return;
      }
      if (e.key !== "Tab") return;

      const items = [...dialog.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(
        (el) => el.checkVisibility({ visibilityProperty: true }),
      );
      const first = items[0];
      const last = items[items.length - 1];
      const active = document.activeElement;

      if (!first) e.preventDefault();
      else if (e.shiftKey && (active === first || active === dialog)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && active === last) {
        e.preventDefault();
        first.focus();
      }
    };

    dialog.addEventListener("keydown", onKeyDown);
    return () => {
      clearTimeout(timer);
      dialog.removeEventListener("keydown", onKeyDown);
      Object.assign(document.body.style, { overflow, paddingRight });
      opener?.focus();
    };
  }, [isOpen]);

  return ref;
};

export default useDialog;
