import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { ArrowUpRight, Mail, X } from "lucide-react";
import SongRecommendation from "./SongRecommendation";

const songs = [
  { title: "Big Plans", artist: "Why Don’t We", url: "https://www.youtube.com/watch?v=EWguUJtesrs" },
  { title: "DINOSAUR", artist: "AKMU", url: "https://www.youtube.com/watch?v=8Oz7DG76ibY" },
  { title: "夜空中最亮的星", artist: "逃跑計劃 (Escape Plan)", lang: "zh", url: "https://music.apple.com/us/song/1542187391" },
];

export default function OnRepeat() {
  const panelId = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLElement>(null);
  const [open, setOpen] = useState(false);
  const [recommending, setRecommending] = useState(false);

  useLayoutEffect(() => {
    const panel = panelRef.current;
    const trigger = triggerRef.current;
    if (!open || !panel || !trigger) return;

    const place = () => {
      const bounds = trigger.getBoundingClientRect();
      const roomBelow = window.innerHeight - bounds.bottom;
      panel.toggleAttribute("data-above", roomBelow < panel.offsetHeight + 12 && bounds.top > roomBelow);
    };

    place();
    panel.scrollIntoView({ block: "nearest", behavior: "instant" });
    window.addEventListener("resize", place);
    return () => window.removeEventListener("resize", place);
  }, [open, recommending]);

  useEffect(() => {
    if (!open) return;

    const dismiss = (event: PointerEvent) => {
      if (!(event.target instanceof Node)) return;
      if (triggerRef.current?.contains(event.target) || panelRef.current?.contains(event.target)) return;
      setOpen(false);
      setRecommending(false);
    };

    document.addEventListener("pointerdown", dismiss);
    return () => document.removeEventListener("pointerdown", dismiss);
  }, [open]);

  const close = () => {
    triggerRef.current?.focus();
    setOpen(false);
    setRecommending(false);
  };

  return (
    <div onKeyDown={(event) => {
      if (event.key === "Escape" && open) {
        event.stopPropagation();
        close();
      }
    }}>
      <button ref={triggerRef} type="button" className="headphones-trigger" aria-expanded={open}
        aria-controls={panelId} onClick={() => { setOpen(!open); if (open) setRecommending(false); }}>
        <span>On repeat</span>
      </button>
      <section ref={panelRef} id={panelId} className="headphones-panel" hidden={!open} aria-labelledby={panelId + "-title"}>
        <header>
          <h2 id={panelId + "-title"}>{recommending ? "Recommend me a song" : "On repeat"}</h2>
          <button type="button" onClick={close} aria-label="Close On repeat"><X size={17} aria-hidden="true" /></button>
        </header>
        {recommending ? (
          <SongRecommendation onBack={() => setRecommending(false)} />
        ) : (
          <>
            <ul>
              {songs.map(({ title, artist, lang, url }) => (
                <li key={title}>
                  <a href={url} target="_blank" rel="noopener noreferrer">
                    <span>
                      <strong lang={lang}>{title}</strong>
                      <small>{artist}</small>
                    </span>
                    <ArrowUpRight size={16} aria-hidden="true" />
                  </a>
                </li>
              ))}
            </ul>
            <button type="button" className="headphones-recommend" onClick={() => setRecommending(true)}>
              <Mail size={16} aria-hidden="true" /> Recommend me a song
            </button>
          </>
        )}
      </section>
    </div>
  );
}
