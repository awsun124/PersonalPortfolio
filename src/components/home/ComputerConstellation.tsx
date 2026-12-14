import HomeSectionLink from "./HomeSectionLink";
import { useEffect, useId, useState, type CSSProperties } from "react";

import { Link } from "react-router-dom";

type Constellation = {
  points: string;
  detail?: boolean;
  accent?: boolean;
  screenContent?: boolean;
  monitor?: "projects" | "journey";
};

// Each vertex is a star; the connecting segments form the workstation.
const workspace: Constellation[] = [
  // Complete screen outlines are clipped by the figure silhouette below.
  { points: "263,276 104,276 104,84 263,84 263,276", monitor: "projects" },
  { points: "250,262 117,262 117,98 250,98 250,262", detail: true, monitor: "projects" },
  { points: "345,139 549,139 549,280 345,280 345,139", monitor: "journey" },
  { points: "358,152 535,152 535,265 358,265 358,152", detail: true, monitor: "journey" },
  { points: "167,276 165,311 141,321 216,321 195,311 195,276" },
  { points: "464,280 464,311 442,322 503,322 484,311 484,280" },
  // A few code strokes and a data chart, rather than tiny UI details.
  { points: "130,117 237,117", screenContent: true, detail: true, monitor: "projects" },
  { points: "134,140 163,140 174,149 223,149", screenContent: true, detail: true, monitor: "projects" },
  { points: "149,169 205,169", screenContent: true, detail: true, monitor: "projects" },
  { points: "149,188 230,188", screenContent: true, detail: true, monitor: "projects" },
  { points: "134,207 181,207 193,219 222,219", screenContent: true, detail: true, monitor: "projects" },
  { points: "395,226 421,203 447,211 477,181 513,169", screenContent: true, accent: true, monitor: "journey" },
  { points: "395,172 395,245 516,245", screenContent: true, detail: true, monitor: "journey" },
  // Desk edges stay behind the arms and chair.
  { points: "540,315 109,315 60,367 320,390 585,367 540,315" },
  { points: "60,367 60,382 320,405 585,382 585,367" },
  { points: "320,390 320,405" },
  { points: "109,315 109,327" },
  { points: "82,384 82,531 96,531 100,386" },
  { points: "560,384 560,531 547,531 542,386" },
  // Keyboard and mouse visible either side of the seated developer.
  { points: "126,334 207,334 224,355 113,355 126,334" },
  { points: "123,345 215,345", detail: true },
  { points: "148,334 144,355", detail: true },
  { points: "176,334 178,355", detail: true },
  { points: "466,340 478,333 491,339 499,353 485,359 470,354 466,340" },
];

const person: Constellation[] = [
  // Rounded straight hair, tapered at the nape, seen from behind.
  { points: "275,255 262,238 255,216 259,192 276,175 303,168 328,173 349,187 358,211 351,237 337,255" },
  { points: "262,217 273,193 286,181 304,178 326,184 343,200 351,218", detail: true },
  { points: "269,231 283,250 306,260 330,250 345,230", detail: true },
  { points: "282,247 284,268 305,277 330,268 331,247" },
  // Shirt and relaxed arms reaching toward the keyboard and mouse.
  { points: "284,268 251,279 230,303 212,335 189,342 182,352 199,366 227,357 251,326" },
  { points: "330,268 365,280 388,303 411,336 465,342 470,352 455,361 402,356 371,328" },
  { points: "251,279 270,291 306,298 345,289 365,280", detail: true },
  { points: "251,326 257,349 253,380" },
  { points: "371,328 366,350 371,380" },
];

const chair: Constellation[] = [
  // A low, curved chair back represented by a handful of star nodes.
  { points: "235,361 271,369 309,372 352,369 390,361 382,403 374,451 346,463 308,469 269,464 245,451 235,361" },
  { points: "251,384 277,391 310,394 346,390 373,383", detail: true },
  { points: "245,410 270,424 310,431 351,422 380,407", detail: true },
  { points: "242,398 218,393 212,371 193,371" },
  { points: "384,398 410,393 416,372 438,372" },
];

const chairBase: Constellation[] = [
  // Legs, chair stem, and wheel spokes.
  { points: "251,445 248,487 231,508 251,514 271,496 278,452" },
  { points: "367,445 374,485 397,503 380,512 352,495 345,450" },
  { points: "301,460 301,514 265,534 231,543" },
  { points: "316,460 316,514 353,534 389,543" },
  { points: "308,514 308,553" },
  { points: "301,514 275,504 258,505", detail: true },
  { points: "316,514 343,504 360,505", detail: true },
];

// Masks hide rear lines without painting any color over the page background.
const figureOutline = "275,255 262,238 255,216 259,192 276,175 303,168 328,173 349,187 358,211 351,237 337,255 331,247 330,268 365,280 388,303 411,336 465,342 470,352 455,361 402,356 371,328 366,350 371,390 253,390 253,368 257,349 251,326 227,357 199,366 182,352 189,342 212,335 230,303 251,279 284,268 282,247";
const chairOutline = "235,361 271,369 309,372 352,369 390,361 382,403 374,451 346,463 308,469 269,464 245,451";

const basketballLines = [
  "M420 61a25 25 0 1 0 0 50 25 25 0 0 0 0-50",
  "M398 74c12-3 26 4 35 13 4 4 8 6 11 6",
  "M396 90c17-4 31-3 48 3",
  "M400 102c15 3 25-5 34-4 4 0 6 2 7 3",
  "M413 62c15 7 22 21 20 34-1 7-5 12-9 15",
  "M395 110q25 8 50 0v5q-25 10-50 0z",
  "M407 119v7h25v-7",
  "M412 123h15",
];

const basketballStars = [
  [420, 61], [398, 74], [396, 90], [400, 102], [420, 111],
  [444, 93], [433, 87], [433, 96], [395, 115], [445, 115],
  [407, 126], [432, 126],
];

function SceneLabel({ x, y, width, children }: { x: number; y: number; width: number; children: string }) {
  return (
    <g transform={`translate(${x} ${y})`} className="scene-label" aria-hidden="true">
      <rect width={width} height="26" rx="3" className="scene-label-plate" />
      <text x="10" y="13" dominantBaseline="central">{children}</text>
      <path d={`M${width - 17} 16l6-6m-5 0h5v5`} className="scene-label-arrow"
        fill="none" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round" />
    </g>
  );
}

const windowRain = [
  [12, 19, 4.1, -.7], [21, 58, 5.3, -2.9], [33, 10, 4.7, -3.2],
  [50, 38, 5.5, -1.5], [62, 18, 4.4, -2.5], [74, 53, 5, -4.3],
];

const lampShade = "M105 263H119L126 277H99Z";

type WindowFlyby = { id: number; kind: "bird" | "leaf"; style: CSSProperties };

function WindowFlybys() {
  const [flybys, setFlybys] = useState<WindowFlyby[]>([]);

  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let birdTimer: number;
    let leafTimer: number;
    let id = 0;

    const launchBird = () => {
      const reverse = Math.random() < .5;
      const duration = 2400 + Math.random() * 1300;
      const height = 23 + Math.random() * 30;
      const bird: WindowFlyby = {
        id: id++,
        kind: "bird",
        style: {
          "--flight-start": reverse ? "90px" : "-2px",
          "--flight-end": reverse ? "-2px" : "90px",
          "--flight-height": `${height}px`,
          "--flight-arc": `${Math.random() * 26 - 15}px`,
          "--flight-rise": `${Math.random() * 20 - 10}px`,
          animationDuration: `${duration}ms`,
        } as CSSProperties,
      };
      setFlybys((active) => [...active, bird]);
      birdTimer = window.setTimeout(launchBird, duration * (.72 + Math.random() * .28));
    };

    const launchLeaf = () => {
      const fromLeft = Math.random() < .65;
      const leaf: WindowFlyby = {
        id: id++,
        kind: "leaf",
        style: {
          "--leaf-start": `${fromLeft ? 12 + Math.random() * 24 : 62 + Math.random() * 20}px`,
          "--leaf-top": `${10 + Math.random() * 30}px`,
          "--leaf-drift": `${(fromLeft ? 1 : -1) * (24 + Math.random() * 34)}px`,
          "--leaf-fall": `${35 + Math.random() * 40}px`,
          "--leaf-roll": `${(Math.random() < .5 ? -1 : 1) * (125 + Math.random() * 260)}deg`,
          fill: Math.random() < .5 ? "#e4a044" : "#ac5029",
          animationDuration: `${3200 + Math.random() * 2400}ms`,
        } as CSSProperties,
      };
      setFlybys((active) => [...active, leaf]);
      leafTimer = window.setTimeout(launchLeaf, 450 + Math.random() * 1400);
    };

    const stop = () => {
      window.clearTimeout(birdTimer);
      window.clearTimeout(leafTimer);
    };

    const start = () => {
      stop();
      setFlybys([]);
      if (!motion.matches) {
        birdTimer = window.setTimeout(launchBird, 120);
        leafTimer = window.setTimeout(launchLeaf, 260);
      }
    };

    start();
    motion.addEventListener("change", start);
    return () => {
      stop();
      motion.removeEventListener("change", start);
    };
  }, []);

  return (
    <g pointerEvents="none">
      {flybys.map(({ id, kind, style }) => (
        <g key={id} className={`desk-window-${kind}`} style={style}
          onAnimationEnd={(event) => {
            if (event.target === event.currentTarget) setFlybys((active) => active.filter((flyby) => flyby.id !== id));
          }}>
          {kind === "bird"
            ? <path className="desk-window-wings" d="M-5 1 Q-3 -2 0 1 Q3 -2 5 1" stroke="#523d36" strokeWidth="1.05" />
            : <path d="M-4 1Q-3-3 4-3Q4 2-4 1Z M-4 2 2-2" stroke="#753b25" strokeWidth=".45" />}
        </g>
      ))}
    </g>
  );
}

export type WindowState = {
  pinned: boolean;
  preview: boolean;
  onPinnedChange: (pinned: boolean) => void;
  onPreviewChange: (preview: boolean) => void;
};

function RainyWindow({ pinned, preview, onPinnedChange, onPreviewChange }: WindowState) {
  const glass = useId();
  const sky = useId();

  const toggleWindow = () => {
    onPinnedChange(!pinned);
    onPreviewChange(false);
  };

  return (
    <g transform="translate(419 -119) scale(1.905) translate(44 56) scale(1.07) translate(-44 -56)">
      <g className="desk-window" data-open={pinned || preview} pointerEvents="none" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
        <defs>
          <clipPath id={glass}><rect x="5" y="5" width="78" height="102" rx="1" /></clipPath>
          <linearGradient id={sky} x2="0" y2="1">
            <stop stopColor="var(--window-sky, #8bb6d5)" stopOpacity=".76" />
            <stop offset="1" stopColor="var(--window-horizon, #f4cb92)" stopOpacity=".58" />
          </linearGradient>
        </defs>
        <g clipPath={`url(#${glass})`} className="desk-window-scene">
          <rect width="88" height="112" fill="var(--window-backing, #e5ded5)" stroke="none" />
          <rect width="88" height="112" fill={`url(#${sky})`} stroke="none" />
          <g className="desk-window-sun" pointerEvents="none" stroke="none">
            <rect width="88" height="112" fill="#ffd49a" opacity=".25" />
            <circle cx="65" cy="26" r="15" fill="#ffde9b" opacity=".27" />
            <circle cx="65" cy="26" r="7" fill="#ffe3a7" opacity=".93" />
          </g>
          <g pointerEvents="none">
            <path d="M0 82 Q8 70 16 77 Q21 64 30 72 Q39 63 46 76 Q55 61 64 72
              Q75 62 81 72 Q85 68 88 73 V112 H0Z"
              fill="var(--window-hills, #78634e)" stroke="none" opacity=".43" />
            <path d="M0 100 Q7 87 17 93 Q22 79 34 90 Q43 82 51 95 Q57 82 69 87
              Q76 78 88 89 V112 H0Z"
              fill="var(--window-leaves, #c26833)" stroke="none" opacity=".48" />
            <path d="M13 113 Q18 76 12 41 L8 20 M18 113 Q21 75 17 46 L14 20
              M29 107 Q29 65 26 51 L22 32 M69 110 Q66 84 71 67 L77 52
              M79 113 Q75 90 80 78 L87 64 M60 108 Q58 84 63 69"
              strokeWidth="1.2" opacity=".75" />
            <g className="desk-window-branches">
              <path d="M0 12 Q11 5 23 17 Q29 18 32 25 Q42 30 39 41 Q34 49 25 48 Q26 58 16 62 Q9 61 0 68Z
                M88 49 Q78 46 74 54 Q66 49 63 58 Q54 56 52 64 Q51 71 60 74 Q65 82 74 76 Q80 82 88 77Z"
                fill="var(--window-leaves, #c26833)" stroke="none" opacity=".8" />
              <path d="M0 20 Q13 15 21 24 Q24 30 34 34 Q26 41 16 34 Q9 40 0 34Z
                M61 62 Q67 54 76 59 Q82 53 88 56 V68 Q80 74 72 67 Q65 72 61 62Z
                M20 41 Q29 33 37 41 Q32 51 20 41Z M7 51 Q11 44 22 46 Q21 53 7 51Z"
                fill="var(--window-leaves-light, #f6bb55)" stroke="none" opacity=".85" />
              <path d="M14 56 Q13 39 6 29 M15 48 Q23 39 31 36 M71 69 Q76 59 84 55 M73 65 Q66 58 59 59"
                strokeWidth=".8" opacity=".72" />
            </g>
            <path d="M0 88 Q9 80 17 86 Q23 77 32 83 Q38 88 32 95 Q23 101 16 96
              Q11 105 0 101Z M88 80 Q78 74 71 81 Q61 79 63 89 Q66 98 75 94 Q80 103 88 98Z"
              fill="var(--window-leaves, #c26833)" stroke="none" opacity=".78" />
            <path d="M5 92 Q13 83 23 88 Q20 96 5 92Z M67 87 Q73 80 84 86 Q79 93 67 87Z
              M45 65 q4-3 6 1 q-3 3-6-1Z"
              fill="var(--window-leaves-light, #f6bb55)" stroke="none" opacity=".84" />
          </g>
          {(pinned || preview) && <WindowFlybys />}
          <g className="desk-window-rain" pointerEvents="none" fill="var(--window-rain, #526f81)" stroke="#d8eaf1" strokeWidth=".35" opacity=".74">
            {windowRain.map(([x, y, duration, delay]) => (
              <path key={x} d={`M ${x} ${y} c .5 1.7 1.65 2.8 1.65 4.15 a 1.65 1.65 0 0 1 -3.3 0 c 0 -1.35 1.15 -2.45 1.65 -4.15 Z`} className="desk-window-drop"
                style={{ animationDuration: `${duration}s`, animationDelay: `${delay}s` }} />
            ))}
          </g>
        </g>
        <path d="M0 0H88V112H0Z M5 5H83V107H5Z" strokeWidth="1.1" pathLength="1" className="desk-window-outline" />
        <path d="M0 0 5 5 M88 0 83 5 M0 112 5 107 M88 112 83 107 M-5 113H93 M-3 116H91"
          strokeWidth=".75" pathLength="1" className="desk-window-outline" />
        <g className="desk-window-sash" pointerEvents="none">
          <rect x="5" y="5" width="78" height="102" fill="#b3c7cf" fillOpacity=".15" stroke="none" />
          <path d="M5 5H83V107H5Z M5 29H83 M5 31H83 M44 5V29" strokeWidth=".8" opacity=".78" />
          <path d="M80 57V62" strokeWidth="1.1" opacity=".65" />
        </g>
        {[[0, 0], [88, 0], [88, 112], [0, 112]].map(([x, y]) => (
          <circle key={`${x},${y}`} cx={x} cy={y} r="1.45" fill="currentColor" stroke="none" opacity=".78" />
        ))}
        <g fill="rgb(var(--accent))" stroke="none" pointerEvents="none" style={{ "--delay": "1.45s" } as CSSProperties}>
          <g className="constellation-idle-cue">
            <circle cx="88" cy="0" r="4" opacity=".17" />
            <circle cx="88" cy="0" r="1.65" />
            <circle cx="88" cy="0" r="2.8" fill="none" stroke="rgb(var(--accent))" strokeWidth=".6" className="constellation-node-ripple" />
          </g>
          <circle cx="0" cy="0" r="1.45" className="constellation-idle-cue constellation-follow-up" />
          <circle cx="88" cy="112" r="1.45" className="constellation-idle-cue constellation-follow-up"
            style={{ "--cue-offset": "1.1s" } as CSSProperties} />
        </g>
        <rect className="desk-window-hit" x="5" y="5" width="78" height="102"
          fill="transparent" stroke="none" pointerEvents="all" role="button" tabIndex={0}
          aria-label="Keep window open" aria-pressed={pinned}
          onPointerEnter={(event) => { if (event.pointerType === "mouse") onPreviewChange(true); }}
          onPointerLeave={() => onPreviewChange(false)}
          onClick={toggleWindow}
          onKeyDown={(event) => {
            if (event.key !== "Enter" && event.key !== " ") return;
            event.preventDefault();
            if (!event.repeat) toggleWindow();
          }} />
        <g className="desk-window-caption" data-pinned={pinned} aria-hidden="true" pointerEvents="none">
          <rect x="-3" y="118" width="94" height="11" rx="1.5" />
          <text x="44" y="123.5" textAnchor="middle" dominantBaseline="central" className="desk-window-click-label">
            {pinned ? "Click window to close" : "Click window to keep open"}
          </text>
          <text x="44" y="123.5" textAnchor="middle" dominantBaseline="central" className="desk-window-tap-label">
            {pinned ? "Tap window to close" : "Tap window to open"}
          </text>
        </g>
      </g>
    </g>
  );
}

function ProjectsPreview() {
  return (
    <g className="monitor-preview projects-monitor-preview" aria-hidden="true" pointerEvents="none">
      {[
        { title: "Courtside", icon: "M6 18l5-5 4 3 6-8" },
        { title: "Digital Twin", icon: "M6 11l7-4 7 4-7 4z M6 15l7 4 7-4" },
        { title: "BinBot", icon: "M7 10h13 M9 10l1 9h7l1-9 M11 7h5" },
      ].map(({ title, icon }, index) => (
        <g key={title} transform={`translate(126 ${108 + index * 39})`}>
          <rect width="115" height="31" rx="3" />
          <path d={icon} fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" />
          <text x="27" y="16" dominantBaseline="central">{title}</text>
        </g>
      ))}
    </g>
  );
}

function JourneyPreview() {
  return (
    <g className="monitor-preview journey-monitor-preview" aria-hidden="true" pointerEvents="none">
      <path d="M382 184H512" fill="none" stroke="currentColor" strokeWidth="1" strokeOpacity=".48" />
      {[
        { x: 382, title: "NCSSM", date: "2023–25" },
        { x: 447, title: "Duke", date: "2025" },
        { x: 512, title: "Industry", date: "2026" },
      ].map(({ x, title, date }) => (
        <g key={title} textAnchor="middle">
          <circle cx={x} cy="184" r="6.5" fill="currentColor" opacity=".15" />
          <circle cx={x} cy="184" r="2.6" fill="currentColor" />
          <text x={x} y="203">{title}</text>
          <text x={x} y="217" className="journey-preview-date">{date}</text>
        </g>
      ))}
    </g>
  );
}

function DeskLamp() {
  const glow = useId();
  const beam = useId();
  const daylight = useId();

  return (
    <g aria-hidden="true" pointerEvents="none">
      <defs>
        <radialGradient id={glow}>
          <stop stopColor="#ffc785" stopOpacity=".82" />
          <stop offset=".52" stopColor="#ffae60" stopOpacity=".42" />
          <stop offset="1" stopColor="#ffc782" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={beam} x2="0" y2="1">
          <stop stopColor="#ffca82" stopOpacity=".62" />
          <stop offset="1" stopColor="#ffae60" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={daylight} x1="1" y1="0" x2=".2" y2="1">
          <stop stopColor="#ffe3a9" stopOpacity=".24" />
          <stop offset="1" stopColor="#ffe3a9" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path className="desk-daylight" d="M453 97H575L532 361 340 390Z" fill={`url(#${daylight})`} />
      <g className="desk-lamp-glow">
        <path d="M100 277H126L254 352Q176 376 76 346Z" fill={`url(#${beam})`} />
        <ellipse cx="164" cy="347" rx="94" ry="22" fill={`url(#${glow})`} />
        <path d="M108 277Q112 283 117 277" stroke="#ffe1aa" strokeWidth="2.4" strokeLinecap="round" />
      </g>
      <g stroke="currentColor" strokeWidth="1.05" strokeLinecap="round" strokeLinejoin="round">
        <path d="M81 346 88 340H104L111 346Z M94 340 77 300 88 256 108 263"
          pathLength="1" className="constellation-line" style={{ "--delay": "0.5s" } as CSSProperties} />
        <path d={lampShade}
          pathLength="1" className="constellation-line" style={{ "--delay": "0.63s" } as CSSProperties} />
      </g>
      <g className="constellation-star" fill="currentColor" style={{ "--delay": "0.5s" } as CSSProperties}>
        <circle cx="94" cy="340" r="1.45" />
        <circle cx="77" cy="300" r="1.45" />
        <circle cx="88" cy="256" r="1.45" />
      </g>
    </g>
  );
}

const ComputerConstellation = (windowState: WindowState) => {
  const maskId = useId();
  const [activeTarget, setActiveTarget] = useState<string | null>(null);
  const layers = [
    { shapes: workspace, mask: `${maskId}-workspace` },
    { shapes: person, mask: `${maskId}-chair` },
    { shapes: chairBase, mask: `${maskId}-chair` },
    { shapes: chair, mask: undefined },
  ];

  return (
    <div className="computer-constellation relative w-full max-w-2xl mx-auto lg:-translate-x-8 lg:scale-[1.15]" data-active-target={activeTarget}>
      <svg viewBox="40 -127 582 692" fill="none" className="w-full h-auto overflow-visible">
        <RainyWindow {...windowState} />
        <DeskLamp />
        <circle data-desk-cable cx="170" cy="385" r="1" opacity="0" />
        <rect data-desk-leg x="82" y="384" width="18" height="147" opacity="0" />
        <defs>
          <radialGradient id={`${maskId}-screen-glow`}>
            <stop stopColor="#f5bb94" stopOpacity=".17" />
            <stop offset="1" stopColor="#f5bb94" stopOpacity="0" />
          </radialGradient>
          <mask id={`${maskId}-workspace`} maskUnits="userSpaceOnUse" x="0" y="0" width="640" height="600">
            <rect width="640" height="600" fill="white" />
            <polygon points={figureOutline} fill="black" />
            <path d={lampShade} fill="black" stroke="black" strokeWidth="1" />
            <polygon points={chairOutline} fill="black" />
          </mask>
          <mask id={`${maskId}-chair`} maskUnits="userSpaceOnUse" x="0" y="0" width="640" height="600">
            <rect width="640" height="600" fill="white" />
            <polygon points={chairOutline} fill="black" />
          </mask>
        </defs>
        {layers.map(({ shapes, mask }, layerIndex) => {
          const stars = Array.from(new Map(shapes.flatMap(({ points, detail, monitor, accent, screenContent }) =>
            points.split(" ").map((point) => [point, { point, detail, monitor, accent, screenContent }] as const),
          )).values());

          return (
            <g key={layerIndex} mask={mask ? `url(#${mask})` : undefined}>
              {layerIndex === 0 && (
                <g className="desk-screen-glow" fill={`url(#${maskId}-screen-glow)`} aria-hidden="true" pointerEvents="none">
                  <rect x="104" y="84" width="159" height="192" />
                  <rect x="345" y="139" width="204" height="141" />
                </g>
              )}
              {layerIndex === 0 && (
                <path d="M60 367 320 390 585 367V382L320 405 60 382Z" fill="var(--room-walnut)"
                  fillOpacity=".16" className="constellation-star" style={{ "--delay": "0.75s" } as CSSProperties} />
              )}
              {shapes.map(({ points, detail, accent, monitor, screenContent }, index) => (
                <polyline
                  key={points}
                  points={points}
                  stroke={accent ? "rgb(var(--accent))" : "currentColor"}
                  strokeWidth={detail ? 0.7 : 1.15}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  pathLength="1"
                  data-monitor={monitor ?? (layerIndex === 1 ? "about" : undefined)}
                  data-screen-content={screenContent ? monitor : undefined} data-graph={accent || undefined}
                  className="constellation-line monitor-line"
                  style={{ "--delay": `${0.35 + (index % 11) * 0.1}s` } as CSSProperties}
                />
              ))}
              {stars.map(({ point, detail, monitor, accent, screenContent }, index) => {
                const [x, y] = point.split(",").map(Number);
                return (
                  <g key={point} data-monitor={monitor ?? (layerIndex === 1 ? "about" : undefined)} data-screen-content={screenContent ? monitor : undefined} data-graph={accent || undefined} className="constellation-star monitor-node" style={{ "--delay": `${(index % 13) * 0.06}s` } as CSSProperties}>
                    {!detail && <circle cx={x} cy={y} r="4.5" fill="currentColor" opacity="0.06" />}
                    <circle cx={x} cy={y} r={detail ? 1 : 1.8} fill="currentColor" opacity={detail ? 0.55 : 0.9} />
                  </g>
                );
              })}
            </g>
          );
        })}
        {[
          { id: "projects", label: "View projects", x: 104, y: 84, width: 159, height: 192, labelY: 232, labelWidth: 119 },
          { id: "journey", label: "My journey", x: 345, y: 139, width: 204, height: 141, labelY: 233, labelWidth: 103 },
        ].map((monitor) => (
          <HomeSectionLink
            key={monitor.id}
            section={monitor.id}
            aria-label={monitor.label}
            className="monitor-link"
            onMouseEnter={() => setActiveTarget(monitor.id)}
            onMouseLeave={() => setActiveTarget(null)}
            onFocus={() => setActiveTarget(monitor.id)}
            onBlur={() => setActiveTarget(null)}
          >
            <rect x={monitor.x} y={monitor.y} width={monitor.width} height={monitor.height} fill="transparent" className="monitor-hit" />
            {monitor.id === "projects" ? <ProjectsPreview /> : <JourneyPreview />}
            <SceneLabel x={monitor.x + (monitor.width - monitor.labelWidth) / 2} y={monitor.labelY} width={monitor.labelWidth}>{monitor.label}</SceneLabel>
          </HomeSectionLink>
        ))}
        <HomeSectionLink
          section="about"
          aria-label="About me"
          className="monitor-link"
          onMouseEnter={() => setActiveTarget("about")}
          onMouseLeave={() => setActiveTarget(null)}
          onFocus={() => setActiveTarget("about")}
          onBlur={() => setActiveTarget(null)}
        >
          <polygon points={figureOutline} fill="transparent" className="monitor-hit" />
          <SceneLabel x={257} y={303} width={98}>About me</SceneLabel>
        </HomeSectionLink>
        <g transform="translate(-83 -10)">
          <g transform="translate(-28 -42)">
            <Link to="/courtside-lineup" viewTransition className="basketball-link" aria-label="Play the Courtside lineup game">
              <rect className="basketball-hit basketball-caption-hit" x="351.5" y="137" width="137" height="39" rx="3" />
              <rect className="basketball-hit" x="380" y="51" width="80" height="87" rx="4" />
              <g className="basketball-art" transform="translate(420 87) scale(1.2) translate(-420 -87)" aria-hidden="true">
                <path d="M395 110q25 8 50 0v5q-25 10-50 0z" fill="var(--room-walnut)" fillOpacity=".16"
                  className="constellation-star" style={{ "--delay": "0.73s" } as CSSProperties} />
                {basketballLines.map((path, index) => (
                  <path key={path} d={path} pathLength="1" stroke="currentColor"
                    strokeWidth={index === 0 || index === 5 ? 1.15 : .8}
                    strokeLinecap="round" strokeLinejoin="round" className="constellation-line"
                    style={{ "--delay": `${0.55 + index * .08}s` } as CSSProperties} />
                ))}
                {basketballStars.map(([x, y], index) => (
                  <g key={`${x},${y}`} className="constellation-star"
                    style={{ "--delay": `${0.35 + index * .055}s` } as CSSProperties}>
                    <circle cx={x} cy={y} r="4.1" fill="currentColor" opacity=".07" />
                    <circle cx={x} cy={y} r="1.45" fill="currentColor" opacity=".9" />
                  </g>
                ))}
                <g className="constellation-idle-cue" fill="rgb(var(--accent))" pointerEvents="none"
                  style={{ "--delay": "1.16s" } as CSSProperties}>
                  <circle cx="433" cy="87" r="5.6" opacity=".15" />
                  <circle cx="433" cy="87" r="2" opacity=".8" />
                  <circle cx="433" cy="87" r="4" fill="none" stroke="rgb(var(--accent))" strokeWidth=".65"
                    className="constellation-node-ripple" />
                </g>
                <circle cx="420" cy="99" r="2.3" fill="rgb(var(--accent))" pointerEvents="none"
                  className="constellation-idle-cue constellation-follow-up" style={{ "--delay": "1.16s" } as CSSProperties} />
              </g>
              <SceneLabel x={351.5} y={150} width={137}>Play lineup game</SceneLabel>
            </Link>
          </g>
        </g>
        <g fill="rgb(var(--accent))" pointerEvents="none" aria-hidden="true">
          {[
            { x: 104, y: 84, nextX: 104, nextY: 118, thirdX: 143, thirdY: 84, delay: "0s", points: "104,118 104,84 143,84" },
            { x: 549, y: 139, nextX: 549, nextY: 173, thirdX: 508, thirdY: 139, delay: "1.75s", points: "508,139 549,139 549,173" },
            { x: 303, y: 168, nextX: 328, nextY: 173, thirdX: 276, thirdY: 175, delay: "2.91s", points: "276,175 303,168 328,173 349,187" },
          ].map(({ x, y, nextX, nextY, thirdX, thirdY, delay, points }) => (
            <g key={x} style={{ "--delay": delay } as CSSProperties}>
              <g className="constellation-idle-cue">
                <polyline points={points} fill="none" stroke="rgb(var(--accent))" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" opacity="0.55" />
                <circle cx={x} cy={y} r="7" opacity="0.15" />
                <circle cx={x} cy={y} r="2.5" opacity="0.8" />
                <circle cx={x} cy={y} r="5" fill="none" stroke="rgb(var(--accent))" strokeWidth="0.8" className="constellation-node-ripple" />
              </g>
              <circle cx={nextX} cy={nextY} r="2.3" className="constellation-idle-cue constellation-follow-up" />
              <circle cx={thirdX} cy={thirdY} r="2.1" className="constellation-idle-cue constellation-follow-up"
                style={{ "--cue-offset": "1.1s" } as CSSProperties} />
            </g>
          ))}
        </g>
        <g stroke="currentColor" strokeWidth="0.8" aria-hidden="true">
          {[
            { path: "M104 271v10m-5-5h10", delay: "3.9s" },
            { path: "M104 78v12m-6-6h12", delay: "4.95s" },
            { path: "M549 133v12m-6-6h12", delay: "6s" },
            { path: "M308 548v10m-5-5h10", delay: "7.05s" },
            { path: "M126 329v10m-5-5h10", delay: "8.1s" },
          ].map(({ path, delay }) => (
            <path key={path} d={path} className="constellation-glimmer" style={{ "--delay": delay } as CSSProperties} />
          ))}
        </g>
      </svg>
    </div>
  );
};

export default ComputerConstellation;
