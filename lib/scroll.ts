let activeAutoScrollRaf: number | null = null;

export function cancelSmoothScroll() {
  if (activeAutoScrollRaf !== null) {
    cancelAnimationFrame(activeAutoScrollRaf);
    activeAutoScrollRaf = null;
  }
}

export function smoothScrollTo(targetY: number, duration = 2200) {
  if (typeof window === "undefined") return;
  cancelSmoothScroll();

  const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (prefersReduced) {
    window.scrollTo({ top: targetY, behavior: "instant" });
    return;
  }

  const startY = window.scrollY;
  const distance = targetY - startY;
  if (Math.abs(distance) < 2) return;
  const startTime = performance.now();

  const easeInOutCubic = (t: number) =>
    t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

  const step = (now: number) => {
    const elapsed = now - startTime;
    const progress = Math.min(1, elapsed / duration);
    // Use behavior: "instant" so CSS scroll-behavior: smooth never fights the rAF easing loop.
    window.scrollTo({
      top: startY + distance * easeInOutCubic(progress),
      behavior: "instant",
    });
    if (progress < 1) {
      activeAutoScrollRaf = requestAnimationFrame(step);
    } else {
      activeAutoScrollRaf = null;
    }
  };

  activeAutoScrollRaf = requestAnimationFrame(step);
}
