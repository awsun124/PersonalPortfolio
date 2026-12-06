import { useCallback, useEffect, useRef, useState } from "react";
import { RotateCw, X } from "lucide-react";
import ConstellationCursor from "@/components/ConstellationCursor";

const pieces = [
  { name: "Notebook", color: "#88513b", shape: ["###", "##."] },
  { name: "Charger", color: "#526a58", shape: ["##.", ".#.", ".##"] },
  { name: "Mouse", color: "#765881", shape: [".##", "##.", ".#."] },
  { name: "Headphones", color: "#46677e", shape: ["###", "#.#"] },
  { name: "Laptop", color: "#866b30", shape: ["####", ".#.."] },
];

const layouts = [
  ".####./.#####/######/######/####..",
  ".#####/######/.####./######/.##.##",
  "..####/######/#####./######/#..###",
  "######/######/#####./#####./.#..##",
  "###.##/.#####/######/######/##.#..",
  "##.##./#####./######/######/####..",
  ".#####/######/.#####/######/.##..#",
  "######/######/######/.####./...###",
  "#.###./#####./######/#####./#####.",
  "###.../.#####/######/######/###.##",
  ".#####/#####./.#####/#####./#####.",
  "#####./#####./######/######/...###",
  "...###/.#####/######/######/.#####",
  ".#####/#####./######/######/#.##..",
  "###.#./.#####/######/######/##..##",
  ".#####/.####./######/######/####..",
  "###.../#####./######/######/#.####",
  "#####./.#####/#####./#####./#####.",
  "...##./#####./######/######/######",
  ".#####/.#####/######/######/###...",
  "#.#.#./######/######/######/#.##.#",
  "#####./######/######/.#####/.#..##",
  "####../#####./######/######/####..",
  ".###.#/######/######/#####./###.#.",
  "###.#./.#####/.#####/######/####.#",
  "#####./.####./######/######/.#.###",
  "#.####/#####./#####./######/##.#.#",
  "#####./#####./######/#####./####..",
  "##..##/#####./######/######/.#.###",
  ".#####/######/######/.####./.##.##",
  "######/######/#####./.#####/.#.##.",
];

function localDay() {
  const now = new Date();
  return Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86_400_000;
}

function timeUntilNextPuzzle() {
  const now = new Date();
  const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  const seconds = Math.ceil((midnight.getTime() - now.getTime()) / 1000);
  return [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60]
    .map((part) => String(part).padStart(2, "0")).join(":");
}

function pieceCells(piece: number, turns: number) {
  let points = pieces[piece].shape.flatMap((row, y) =>
    Array.from(row).flatMap((cell, x) => cell === "#" ? [{ x, y }] : []),
  );
  for (let turn = 0; turn < turns; turn++) {
    const height = Math.max(...points.map(({ y }) => y));
    points = points.map(({ x, y }) => ({ x: height - y, y: x }));
  }
  return points;
}

const PackTheBag = () => {
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const [day, setDay] = useState(localDay);
  const [countdown, setCountdown] = useState(timeUntilNextPuzzle);
  const bag = layouts[day % layouts.length].split("/");
  const width = bag[0].length;
  const cells = bag.join("").split("").map((cell) => cell === "#");
  const [selected, setSelected] = useState<number | null>(null);
  const [turns, setTurns] = useState(0);
  const [placements, setPlacements] = useState<{ piece: number; cells: number[] }[]>([]);
  const [anchor, setAnchor] = useState<number | null>(null);
  const [notice, setNotice] = useState("");
  const solved = placements.length === pieces.length;
  const occupied = new Map(placements.flatMap(({ piece, cells }) => cells.map((cell) => [cell, piece] as const)));
  const shape = selected === null ? [] : pieceCells(selected, turns);

  function footprint(index: number) {
    return shape.map(({ x, y }) => {
      const column = index % width + x;
      const row = Math.floor(index / width) + y;
      return column < width && row < bag.length ? row * width + column : -1;
    });
  }

  const fits = (area: number[]) => area.every((index) => cells[index] && !occupied.has(index));
  const preview = anchor === null ? [] : footprint(anchor);
  const validPreview = fits(preview);

  function choose(piece: number) {
    setSelected(piece);
    setTurns(0);
    setAnchor(null);
    setNotice("");
  }

  function place(index: number) {
    if (selected === null) {
      const piece = occupied.get(index);
      if (piece !== undefined) {
        setPlacements(placements.filter((placement) => placement.piece !== piece));
        choose(piece);
      } else {
        setNotice("Choose an item first.");
      }
      return;
    }
    const area = footprint(index);
    if (!fits(area)) {
      setNotice("That spot doesn't fit. Try another square or rotate the item.");
      return;
    }
    setPlacements([...placements, { piece: selected, cells: area }]);
    setSelected(null);
    setAnchor(null);
    setNotice("");
  }

  const reset = useCallback(() => {
    setPlacements([]);
    setSelected(null);
    setTurns(0);
    setAnchor(null);
    setNotice("");
  }, []);

  useEffect(() => {
    if (!open) return;
    const tick = () => {
      setCountdown(timeUntilNextPuzzle());
      const today = localDay();
      if (today !== day) {
        reset();
        setDay(today);
      }
    };
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [day, open, reset]);

  return (
    <>
      <button type="button" className="pack-trigger" aria-haspopup="dialog" onClick={() => {
        const today = localDay();
        if (today !== day) {
          reset();
          setDay(today);
        }
        setCountdown(timeUntilNextPuzzle());
        dialog.current?.showModal();
        setOpen(true);
      }}>
        <span className="hidden [@media(hover:hover)]:inline">Click to pack the bag</span>
        <span className="[@media(hover:hover)]:hidden">Tap to pack the bag</span>
      </button>
      <dialog ref={dialog} className="pack-dialog" aria-labelledby="pack-title" onClose={() => setOpen(false)} onKeyDown={(event) => {
        if (event.key.toLowerCase() === "r" && selected !== null) setTurns((value) => (value + 1) % 4);
      }}>
        <header className="flex items-center justify-between gap-4">
          <div>
            <p className="text-xs text-muted-foreground">Daily packing puzzle</p>
            <p className="text-xs tabular-nums text-muted-foreground">Next puzzle in <span role="timer">{countdown}</span></p>
            <h2 id="pack-title" className="text-2xl">Pack the bag</h2>
          </div>
          <button type="button" aria-label="Close puzzle" className="rounded p-2" onClick={() => dialog.current?.close()}>
            <X size={20} />
          </button>
        </header>
        <p className="mt-1 text-sm text-muted-foreground">
          Fit all five items. Choose an item, rotate it, then select a square to place its top-left corner.
        </p>
        <div className="pack-board" data-solved={solved} aria-label="Backpack puzzle board">
          {cells.map((usable, index) => {
            const piece = occupied.get(index);
            const ghost = preview.includes(index);
            const color = piece !== undefined ? pieces[piece].color : ghost && validPreview && selected !== null ? pieces[selected].color : undefined;
            return usable ? (
              <button key={index} type="button" className="pack-cell" data-ghost={ghost} data-invalid={ghost && !validPreview}
                style={{ backgroundColor: color }}
                aria-label={`Row ${Math.floor(index / width) + 1}, column ${index % width + 1}${piece === undefined ? "" : `, ${pieces[piece].name}`}`}
                onPointerEnter={() => setAnchor(index)} onPointerLeave={() => setAnchor(null)}
                onFocus={() => setAnchor(index)} onBlur={() => setAnchor(null)} onClick={() => place(index)}
              />
            ) : <span key={index} aria-hidden="true" />;
          })}
        </div>
        <div className="pack-pieces" aria-label="Items to pack">
          {pieces.map(({ name, color }, index) => {
            const packed = placements.some(({ piece }) => piece === index);
            const active = selected === index;
            return (
              <button key={name} type="button" aria-pressed={active} disabled={packed} onClick={() => choose(index)}>
                <span className="pack-piece-shape" aria-hidden="true">
                  {pieceCells(index, active ? turns : 0).map(({ x, y }) => (
                    <span key={`${x},${y}`} style={{ gridColumn: x + 1, gridRow: y + 1, backgroundColor: color }} />
                  ))}
                </span>
                {name}
              </button>
            );
          })}
        </div>
        <div className="pack-actions">
          <button type="button" disabled={selected === null} onClick={() => setTurns((value) => (value + 1) % 4)}>
            <RotateCw size={15} aria-hidden="true" /> Rotate
          </button>
          <button type="button" disabled={!placements.length} onClick={() => {
            const last = placements[placements.length - 1];
            if (!last) return;
            setPlacements(placements.slice(0, -1));
            choose(last.piece);
          }}>Undo</button>
          <button type="button" onClick={reset}>Reset</button>
        </div>
        <p role="status" className="mt-3 min-h-10 text-center text-sm">
          {solved ? "Packed! Every item fits." : notice || `${placements.length} of ${pieces.length} packed · Select a placed item to pick it back up.`}
        </p>
        {open && <ConstellationCursor />}
      </dialog>
    </>
  );
};

export default PackTheBag;
