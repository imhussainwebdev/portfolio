"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

const MOTION_BUTTON_SELECTOR = [
  ".btn",
  ".service-link",
  ".project-live",
  ".footer__scroll-top",
  ".submit-btn",
  ".portfolio-pagination a",
  ".filter-reset",
].join(",");

const HOVER_TARGET_SELECTOR =
  'a,button,[role="button"],.price-card,.info-card,.work-mockup,.mode-btn,[data-cursor-hover]';
const NATIVE_TARGET_SELECTOR =
  'input,textarea,select,video,iframe,[contenteditable="true"]';

export default function PointerEffects() {
  const pathname = usePathname();
  const cursorRef = useRef<HTMLDivElement | null>(null);
  const dotRef = useRef<HTMLDivElement | null>(null);
  const ringRef = useRef<HTMLDivElement | null>(null);

  // Attach cursor-origin liquid circle fill listeners without mutating DOM attributes (avoids SSR hydration mismatch).
  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const bound = new WeakSet<HTMLElement>();
    const cleanups: Array<() => void> = [];

    const bindButton = (button: HTMLElement) => {
      if (bound.has(button)) return;
      const fill = button.querySelector<HTMLElement>(":scope > .cursor-fill-layer");
      if (!fill) return;

      bound.add(button);

      const setOrigin = (event?: PointerEvent | FocusEvent) => {
        const rect = button.getBoundingClientRect();
        const x =
          event && "clientX" in event
            ? event.clientX - rect.left
            : rect.width / 2;
        const y =
          event && "clientY" in event
            ? event.clientY - rect.top
            : rect.height / 2;
        const farX = Math.max(x, rect.width - x);
        const farY = Math.max(y, rect.height - y);
        const radius = Math.hypot(farX, farY);
        fill.style.left = `${x}px`;
        fill.style.top = `${y}px`;
        fill.style.setProperty("--fill-scale", String(Math.max(1, radius / 9 + 1)));
      };

      const enter = (event?: PointerEvent | FocusEvent) => {
        if (reduced.matches) return;
        setOrigin(event);
        button.classList.add("is-button-hovered");
        button.classList.toggle(
          "hovered-primary",
          button.classList.contains("btn-primary")
        );
        button.classList.toggle(
          "hovered-outline",
          button.classList.contains("btn-outline") ||
            button.classList.contains("service-link")
        );
      };

      const leave = (event: PointerEvent) => {
        if (reduced.matches) return;
        setOrigin(event);
        window.requestAnimationFrame(() => {
          button.classList.remove(
            "is-button-hovered",
            "hovered-primary",
            "hovered-outline"
          );
        });
      };

      const onPointerEnter = (event: PointerEvent) => {
        if (event.pointerType === "mouse") enter(event);
      };
      const onPointerLeave = (event: PointerEvent) => {
        if (event.pointerType === "mouse") leave(event);
      };
      const onFocus = (event: FocusEvent) => enter(event);
      const onBlur = () => {
        fill.style.left = "50%";
        fill.style.top = "50%";
        button.classList.remove(
          "is-button-hovered",
          "hovered-primary",
          "hovered-outline"
        );
      };

      button.addEventListener("pointerenter", onPointerEnter);
      button.addEventListener("pointerleave", onPointerLeave);
      button.addEventListener("focus", onFocus);
      button.addEventListener("blur", onBlur);

      cleanups.push(() => {
        bound.delete(button);
        button.removeEventListener("pointerenter", onPointerEnter);
        button.removeEventListener("pointerleave", onPointerLeave);
        button.removeEventListener("focus", onFocus);
        button.removeEventListener("blur", onBlur);
      });
    };

    const scan = () => {
      document
        .querySelectorAll<HTMLElement>(MOTION_BUTTON_SELECTOR)
        .forEach(bindButton);
    };

    const initRaf = window.requestAnimationFrame(scan);

    const observer = new MutationObserver(() => scan());
    observer.observe(document.body, { childList: true, subtree: true });

    return () => {
      window.cancelAnimationFrame(initRaf);
      observer.disconnect();
      cleanups.forEach((fn) => fn());
    };
  }, [pathname]);

  // Glowing pointer dot + trailing ring (desktop mouse only)
  useEffect(() => {
    const cursor = cursorRef.current;
    const dot = dotRef.current;
    const ring = ringRef.current;
    if (!cursor || !dot || !ring) return;

    const fine = window.matchMedia("(hover: hover) and (pointer: fine)");
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const root = document.documentElement;

    let x = 0;
    let y = 0;
    let ringX = 0;
    let ringY = 0;
    let visible = false;
    let frame = 0;
    let lastTime = 0;

    const enabled = () => fine.matches && !reduced.matches;

    const render = (time: number) => {
      frame = 0;
      const dt = lastTime ? Math.min((time - lastTime) / 1000, 0.05) : 1 / 60;
      lastTime = time;
      const ease = 1 - Math.exp(-16 * dt);
      let unsettled = false;

      if (visible) {
        ringX += (x - ringX) * ease;
        ringY += (y - ringY) * ease;
        if (Math.abs(x - ringX) + Math.abs(y - ringY) < 0.1) {
          ringX = x;
          ringY = y;
        } else {
          unsettled = true;
        }
        dot.style.transform = `translate3d(${x}px,${y}px,0)`;
        ring.style.transform = `translate3d(${ringX}px,${ringY}px,0)`;
      }

      if (unsettled) {
        frame = window.requestAnimationFrame(render);
      } else {
        lastTime = 0;
      }
    };

    const schedule = () => {
      if (!frame) frame = window.requestAnimationFrame(render);
    };

    const reset = (immediate = false) => {
      visible = false;
      root.classList.remove("custom-cursor-active");
      cursor.classList.remove("is-visible", "is-hovering");
      if (immediate && frame) {
        window.cancelAnimationFrame(frame);
        frame = 0;
        lastTime = 0;
      }
    };

    const onPointerMove = (event: PointerEvent) => {
      if (!enabled() || event.pointerType !== "mouse") {
        reset(true);
        return;
      }
      if (
        !(event.target instanceof Element) ||
        event.target.closest(NATIVE_TARGET_SELECTOR)
      ) {
        reset();
        return;
      }
      x = event.clientX;
      y = event.clientY;
      if (!visible) {
        ringX = x;
        ringY = y;
      }
      visible = true;
      dot.style.transform = `translate3d(${x}px,${y}px,0)`;
      ring.style.transform = `translate3d(${ringX}px,${ringY}px,0)`;
      root.classList.add("custom-cursor-active");
      cursor.classList.add("is-visible");
      cursor.classList.toggle(
        "is-hovering",
        Boolean(event.target.closest(HOVER_TARGET_SELECTOR))
      );
      schedule();
    };

    const onPointerOut = (event: PointerEvent) => {
      if (!event.relatedTarget) reset();
    };
    const onPointerDown = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") reset(true);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Tab") reset(true);
    };
    const onBlur = () => reset(true);
    const onScroll = () => reset();
    const onResize = () => reset(true);
    const onVisibility = () => {
      if (document.hidden) reset(true);
    };

    document.addEventListener("pointermove", onPointerMove, { passive: true });
    document.addEventListener("pointerout", onPointerOut);
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    window.addEventListener("blur", onBlur);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);
    document.addEventListener("visibilitychange", onVisibility);
    fine.addEventListener("change", onResize);
    reduced.addEventListener("change", onResize);

    return () => {
      reset(true);
      document.removeEventListener("pointermove", onPointerMove);
      document.removeEventListener("pointerout", onPointerOut);
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("blur", onBlur);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      document.removeEventListener("visibilitychange", onVisibility);
      fine.removeEventListener("change", onResize);
      reduced.removeEventListener("change", onResize);
    };
  }, []);

  if (pathname.startsWith("/admin")) {
    return null;
  }

  return (
    <div ref={cursorRef} className="dynamic-cursor" aria-hidden="true">
      <div ref={ringRef} className="dynamic-cursor__ring">
        <span />
      </div>
      <div ref={dotRef} className="dynamic-cursor__dot">
        <span />
      </div>
    </div>
  );
}
