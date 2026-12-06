import { useEffect, useRef } from "react";

const targetSelector = "a[href], button:enabled, summary";

export default function ConstellationCursor() {
  const cursorRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const cursor = cursorRef.current;
    if (!cursor) return;

    const enabled = window.matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)");
    let position: { x: number; y: number } | undefined;
    let frame = 0;
    let wheelAt = -Infinity;
    let fadeTimer: number | undefined;

    const draw = () => {
      frame = 0;
      if (!position) return;
      const { x, y } = position;
      const target = document.elementFromPoint(x, y);
      cursor.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      cursor.toggleAttribute("data-visible", true);
      cursor.toggleAttribute("data-interactive", Boolean(target?.closest(targetSelector)));
    };

    const queueDraw = () => {
      if (!frame) frame = window.requestAnimationFrame(draw);
    };

    const stopScrolling = () => {
      wheelAt = -Infinity;
      cursor.removeAttribute("data-scrolling");
      window.clearTimeout(fadeTimer);
    };

    const press = () => {
      cursor.setAttribute("data-scroll-suppressed", "");
      stopScrolling();
    };

    const hide = () => {
      position = undefined;
      cursor.removeAttribute("data-visible");
      cursor.removeAttribute("data-interactive");
      stopScrolling();
    };

    const move = (event: PointerEvent) => {
      if (!enabled.matches || event.pointerType !== "mouse") {
        hide();
        return;
      }
      position = { x: event.clientX, y: event.clientY };
      queueDraw();
    };

    const wheel = (event: WheelEvent) => {
      if (enabled.matches && !event.ctrlKey) {
        cursor.removeAttribute("data-scroll-suppressed");
        wheelAt = performance.now();
      }
    };

    const scroll = () => {
      if (!enabled.matches || !position) return;
      queueDraw();
      if (performance.now() - wheelAt > 150) return;
      cursor.setAttribute("data-scrolling", "");
      window.clearTimeout(fadeTimer);
      fadeTimer = window.setTimeout(stopScrolling, 150);
    };

    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("wheel", wheel, { passive: true });
    window.addEventListener("pointerdown", press, { passive: true });
    window.addEventListener("scroll", scroll, { passive: true });
    document.documentElement.addEventListener("pointerleave", hide);
    window.addEventListener("blur", hide);
    enabled.addEventListener("change", hide);

    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("wheel", wheel);
      window.removeEventListener("pointerdown", press);
      window.removeEventListener("scroll", scroll);
      document.documentElement.removeEventListener("pointerleave", hide);
      window.removeEventListener("blur", hide);
      enabled.removeEventListener("change", hide);
      window.cancelAnimationFrame(frame);
      window.clearTimeout(fadeTimer);
    };
  }, []);

  return (
    <div ref={cursorRef} className="constellation-cursor" aria-hidden="true">
      <span />
      <svg width="44" height="44" viewBox="0 0 44 44" fill="none">
        <path d="M10 5 28 11 23 29" stroke="currentColor" strokeWidth=".7" />
        <circle cx="10" cy="5" r="1.3" fill="currentColor" />
        <circle cx="28" cy="11" r="1.8" fill="currentColor" />
        <circle cx="23" cy="29" r="1.25" fill="currentColor" />
      </svg>
    </div>
  );
}
