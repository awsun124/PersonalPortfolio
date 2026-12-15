import { useEffect, useRef } from "react";

const targetSelector = "a[href], button:enabled, summary";
const trailSize = 8;
const fadeDuration = 460;

type Point = { x: number; y: number };
type Sample = Point & { time: number };

export default function ConstellationCursor() {
  const cursorRef = useRef<HTMLDivElement>(null);
  const trailRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const cursor = cursorRef.current;
    const trail = trailRef.current;
    if (!cursor || !trail) return;

    const enabled = window.matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)");
    const segments = [...trail.querySelectorAll("line")];
    const stars = [...trail.querySelectorAll("circle")];
    let position: Point | undefined;
    let samples: Sample[] = [];
    let trailDirty = false;
    const owner = cursor.closest("dialog");
    let visible = false;
    let interactive = false;
    let renderedSamples = 0;
    let frame = 0;

    const clearTrail = () => {
      samples = [];
      trailDirty = true;
      trail.style.visibility = "hidden";
    };

    const draw = (now: number) => {
      frame = 0;
      if (!position) return;

      while (samples.length && now - samples[0].time >= fadeDuration) {
        samples.shift();
        trailDirty = true;
      }
      if (samples.length < 2) {
        trail.style.visibility = "hidden";
        return;
      }

      trail.style.visibility = "visible";
      for (let index = 0; index < Math.max(samples.length, renderedSamples); index++) {
        const sample = samples[index];
        const opacity = sample ? Math.max(0, 1 - (now - sample.time) / fadeDuration) ** 2 : 0;
        const star = stars[index];
        const segment = segments[index];
        if (sample && trailDirty) {
          const next = samples[index + 1] ?? position;
          star.setAttribute("cx", String(sample.x));
          star.setAttribute("cy", String(sample.y));
          segment.setAttribute("x1", String(sample.x));
          segment.setAttribute("y1", String(sample.y));
          segment.setAttribute("x2", String(next.x));
          segment.setAttribute("y2", String(next.y));
        }
        star.setAttribute("opacity", String(.82 * opacity));
        segment.setAttribute("opacity", String(.65 * opacity));
      }

      renderedSamples = samples.length;
      trailDirty = false;
      queueDraw();
    };

    const queueDraw = () => {
      if (!frame) frame = window.requestAnimationFrame(draw);
    };

    const hide = () => {
      if (!visible) return;
      visible = false;
      interactive = false;
      position = undefined;
      cursor.removeAttribute("data-visible");
      cursor.removeAttribute("data-interactive");
      window.cancelAnimationFrame(frame);
      frame = 0;
      clearTrail();
    };

    const move = (event: PointerEvent) => {
      const target = event.target instanceof Element ? event.target : null;
      if (!enabled.matches || event.pointerType !== "mouse" || (target?.closest("dialog") ?? null) !== owner) {
        hide();
        return;
      }
      const next = { x: event.clientX, y: event.clientY };
      const last = samples[samples.length - 1];
      const distance = last ? Math.hypot(next.x - last.x, next.y - last.y) : Infinity;
      if (last && distance > 140) clearTrail();
      if (event.buttons === 0 && distance >= 14) {
        samples.push({ ...next, time: performance.now() });
        if (samples.length > trailSize) samples.shift();
      }
      position = next;
      cursor.style.transform = `translate3d(${next.x}px, ${next.y}px, 0)`;
      if (!visible) {
        visible = true;
        cursor.setAttribute("data-visible", "");
      }
      const nextInteractive = Boolean(target?.closest(targetSelector));
      if (nextInteractive !== interactive) {
        interactive = nextInteractive;
        cursor.toggleAttribute("data-interactive", interactive);
      }
      trailDirty = true;
      if (samples.length > 1) queueDraw();
    };

    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerdown", clearTrail, { passive: true });
    document.documentElement.addEventListener("pointerleave", hide);
    window.addEventListener("blur", hide);
    enabled.addEventListener("change", hide);

    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerdown", clearTrail);
      document.documentElement.removeEventListener("pointerleave", hide);
      window.removeEventListener("blur", hide);
      enabled.removeEventListener("change", hide);
      window.cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <>
      <svg ref={trailRef} className="constellation-pointer-trail" style={{ visibility: "hidden" }} aria-hidden="true" focusable="false">
        {Array.from({ length: trailSize }, (_, index) => (
          <line key={index} stroke="currentColor" strokeWidth=".8" strokeLinecap="round" opacity="0" />
        ))}
        {Array.from({ length: trailSize }, (_, index) => (
          <circle key={index} r={index % 3 === 0 ? 2 : 1.4} fill="currentColor" opacity="0" />
        ))}
      </svg>
      <div ref={cursorRef} className="constellation-cursor" aria-hidden="true">
        <span />
      </div>
    </>
  );
}
