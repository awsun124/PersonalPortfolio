import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowDown, ArrowLeft, ArrowUpRight, Plus, Search, Shuffle, X } from "lucide-react";
import { Link } from "react-router-dom";
import Navbar from "@/components/Navbar";
import { assignLineup, budget, canDraft, completeLineup, defenseGames, emptyDraft, lineupProfile, lineupSize, players, positions, season, simulateSeason, snapshotDate, strongestSkill, totalGames, type Player } from "./lineup-model";
import DailyBenchmark from "./DailyBenchmark";
import PersonalLeaderboard from "./PersonalLeaderboard";
import { lineupKeyOf, rankSavedLineups, readSavedLineups, writeSavedLineups } from "./saved-lineups";
import SeasonSchedule from "./SeasonSchedule";
import "./courtside-lineup.css";

const normalize = (text: string) => text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

type Projection = ReturnType<typeof simulateSeason> & { names: string[]; key: string };

const courtPositions = [[50, 64], [24, 51], [77, 48], [33, 27], [62, 23]];
const positionNames = ["point guard", "shooting guard", "small forward", "power forward", "center"];

const CourtsideLineup = () => {
  const [draft, setDraft] = useState(emptyDraft);
  const lineup = useMemo(() => draft.filter((player): player is Player => player !== null), [draft]);
  const [filterSlot, setFilterSlot] = useState<number>();
  const poolHeading = useRef<HTMLHeadingElement>(null);
  const [query, setQuery] = useState("");
  const [runs, setRuns] = useState<Projection[]>([]);
  const [saved, setSaved] = useState(readSavedLineups);
  const [lastRun, priorRun] = runs;
  const lineupKey = lineupKeyOf(lineup);
  const result = lastRun?.key === lineupKey ? lastRun : undefined;
  const delta = result && priorRun ? Math.round(result.expectedWins) - Math.round(priorRun.expectedWins) : undefined;
  const profile = lineup.length ? lineupProfile(lineup) : [];
  const strongest = [...profile].sort((a, b) => b.value - a.value)[0];
  const weakest = [...profile].sort((a, b) => a.value - b.value)[0];
  const lineupHeading = useRef<HTMLHeadingElement>(null);
  const resultsHeading = useRef<HTMLHeadingElement>(null);
  const credits = budget - lineup.reduce((total, player) => total + player.cost, 0);
  const search = normalize(query.trim());
  const matching = players.filter((player) => normalize(`${player.name} ${player.team}`).includes(search)
    && (filterSlot === undefined || player.positions.includes(positions[filterSlot])));
  const draftable = useMemo(() => new Set(players.filter((player) => canDraft(player, lineup, credits, filterSlot))),
    [lineup, credits, filterSlot]);
  const peak = result ? Math.max(...result.distribution) : 0;

  useEffect(() => { writeSavedLineups(saved); }, [saved]);
  useEffect(() => { if (result) resultsHeading.current?.focus(); }, [result]);

  const addPlayer = (player: Player) => {
    if (!draftable.has(player)) return;
    const assigned = assignLineup([...lineup, player], draft, filterSlot === undefined ? undefined : { player, slot: filterSlot });
    if (assigned) {
      setDraft(assigned);
      setFilterSlot(undefined);
    }
  };

  const chooseSlot = (slot: number) => {
    setFilterSlot(slot);
    setQuery("");
    poolHeading.current?.focus();
  };

  const loadLineup = (roster: Player[]) => {
    let assigned = emptyDraft();
    const fitting: Player[] = [];
    for (const player of roster) {
      const next = assignLineup([...fitting, player], assigned);
      if (next) {
        fitting.push(player);
        assigned = next;
      }
    }
    setDraft(assigned);
    setQuery("");
    setFilterSlot(undefined);
    lineupHeading.current?.focus();
  };

  return (
    <div className="lineup-shell">
      <Navbar />
      <main className="lineup-page">
        <nav className="lineup-nav" aria-label="Courtside links">
          <Link to="/" viewTransition><ArrowLeft size={16} /> Portfolio</Link>
          <Link to="/project/courtside-agent" viewTransition>Basketball analytics at Courtside <ArrowUpRight size={16} /></Link>
        </nav>
        <header className="lineup-intro">
          <p className="lineup-kicker">Courtside · {season}</p>
          <h1>Build your <em>starting five.</em></h1>
          <p>Fill five positions with 100 credits and see how they’d do over an 82-game season.</p>
        </header>

        <div className="lineup-challenges">
          <DailyBenchmark />
          <PersonalLeaderboard saved={saved} onLoad={loadLineup} />
        </div>

        <div className="lineup-grid">
          <section className="lineup-card" aria-labelledby="draft-title">
            <header className="lineup-card-header">
              <h2 id="draft-title" ref={poolHeading} tabIndex={-1}>Player pool</h2>
              <span>{matching.length} players</span>
            </header>
            <label className="lineup-search">
              <Search size={18} aria-hidden="true" />
              <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search players or teams" aria-label="Search players or teams" />
              {query && <button type="button" onClick={() => setQuery("")} aria-label="Clear search"><X size={16} /></button>}
            </label>
            {filterSlot !== undefined && (
              <div className="lineup-position-filter">
                <span>Filling {positions[filterSlot]} · {positionNames[filterSlot]}</span>
                <button type="button" onClick={() => setFilterSlot(undefined)}>Show all positions</button>
              </div>
            )}
            <div className="lineup-pool" tabIndex={0} aria-label="Available players">
              {matching.length === 0 && <p className="lineup-no-results">No players match that search.</p>}
              {matching.map((player) => {
                const selected = lineup.some(({ id }) => id === player.id);
                const blocked = !draftable.has(player);
                const role = strongestSkill(player);
                const status = selected ? "Drafted" : lineup.length === lineupSize ? "Lineup full" : blocked ? "Won’t fit the remaining draft" : undefined;
                return (
                  <button key={player.id} type="button" className="lineup-player" disabled={blocked} onClick={() => addPlayer(player)}>
                    <span><span className="lineup-player-name"><strong>{player.name}</strong>{player.positions.map((position) =>
                      <span key={position} className="lineup-position-badge">{position}</span>
                    )}</span><small>{player.team}{player.skills[role.id] >= 115 && ` · ${role.role}`}{status && ` · ${status}`}</small><small>{player.pointsPerGame} PPG · {player.minutesPerGame} MPG · {player.gamesPlayed} games</small></span>
                    <span className="lineup-price">{player.cost}{!blocked && <Plus size={15} aria-hidden="true" />}</span>
                  </button>
                );
              })}
            </div>
          </section>

          <section className="lineup-card" aria-labelledby="five-title">
            <header className="lineup-card-header">
              <h2 id="five-title" ref={lineupHeading} tabIndex={-1}>Your five</h2>
              <span aria-live="polite">{lineup.length} / 5 drafted · {credits >= 0 ? `${credits} credits left` : `${-credits} credits over budget`}</span>
            </header>
            <div className="lineup-court">
              <svg viewBox="0 0 100 80" preserveAspectRatio="none" fill="none" aria-hidden="true">
                <path d="M6 8h88v64H6z M6 72h88 M38 8v24h24V8 M16 8v8a34 34 0 0 0 68 0V8 M47 13h6" />
                <circle cx="50" cy="15.5" r="2.5" /><path d="M42 32a8 8 0 0 0 16 0 M39 72a11 11 0 0 1 22 0" />
              </svg>
              {courtPositions.map(([x, y], i) => {
                const player = draft[i];
                const style = { left: `${x}%`, top: `${y / 80 * 100}%` };
                return player ? (
                  <span key={positions[i]} className="lineup-court-marker" data-filled="true" style={style} aria-hidden="true">
                    {player.name.split(" ").slice(0, 2).map((part) => part[0]).join("")}
                  </span>
                ) : (
                  <button key={positions[i]} type="button" className="lineup-court-marker" style={style}
                    aria-pressed={filterSlot === i} aria-label={`Draft a ${positionNames[i]}`} onClick={() => chooseSlot(i)}>
                    {positions[i]}
                  </button>
                );
              })}
            </div>
            <ol className="lineup-slots">
              {positions.map((position, i) => {
                const player = draft[i];
                return (
                  <li key={position}>
                    <span className="lineup-slot-number">{position}</span>
                    {player ? <><strong>{player.name}</strong><button type="button" aria-label={`Remove ${player.name}`} onClick={() => setDraft(draft.map((pick, index) => index === i ? null : pick))}><X size={17} /></button></>
                      : <button type="button" className="lineup-open-slot" onClick={() => chooseSlot(i)}>Draft a {positionNames[i]}</button>}
                  </li>
                );
              })}
            </ol>
            <div className="lineup-actions">
              <button type="button" className="lineup-clear" disabled={!lineup.length} onClick={() => { setDraft(emptyDraft()); setFilterSlot(undefined); }}>Clear lineup</button>
              <button type="button" className="lineup-fill" disabled={lineup.length === lineupSize || credits < 0} onClick={() => {
                const filled = completeLineup(lineup);
                if (filled) {
                  setDraft(filled);
                  setFilterSlot(undefined);
                }
              }}><Shuffle size={15} /> {lineup.length ? "Fill open slots" : "Quick draft"}</button>
              <button type="button" className="lineup-run" disabled={lineup.length !== lineupSize || credits < 0} onClick={() => {
                if (result) {
                  resultsHeading.current?.focus();
                  return;
                }
                setRuns([{ ...simulateSeason(lineup), names: lineup.map((player) => player.name), key: lineupKey }, ...runs.slice(0, 1)]);
                const attempt = lineup.map(({ id, name }) => ({ id, name }));
                setSaved((previous) => rankSavedLineups([...previous, attempt]).map((entry) => entry.saved));
              }}>{lastRun && !result ? "Run updated five" : "Simulate season"} <ArrowDown size={16} /></button>
            </div>
          </section>
        </div>

        {lineup.length > 0 && (
          <section className="lineup-card lineup-results" aria-labelledby="profile-title">
            <header className="lineup-card-header"><h2 id="profile-title">Lineup profile</h2><span>NBA average = 100</span></header>
            <div className="lineup-profile-body">
              {lineup.length === lineupSize && strongest.id !== weakest.id && (
                <p className="lineup-readout">Best trait <strong>{strongest.label}</strong><span aria-hidden="true">/</span>Weakest trait <strong>{weakest.label}</strong></p>
              )}
              <div className="lineup-profile-grid">
                {profile.map((skill) => (
                  <div key={skill.id} className="lineup-trait">
                    <div><strong>{skill.label}</strong><span>{skill.value}</span></div>
                    <div className="lineup-trait-track" aria-hidden="true"><i style={{ width: `${Math.min(skill.value, 200) / 2}%` }} /></div>
                    <small>{skill.stat} per minute</small>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        {lastRun && !result && <p className="lineup-comparison">Previous five projected {Math.round(lastRun.expectedWins)} wins. Run your updated lineup to compare.</p>}

        {result && (
          <section className="lineup-card lineup-results" aria-labelledby="result-title">
            <header className="lineup-card-header"><h2 ref={resultsHeading} id="result-title" tabIndex={-1}>Season projection</h2><span>82 games</span></header>
            <div className="lineup-result-grid">
              <div>
                <p className="lineup-kicker">Expected record</p>
                <p className="lineup-record">{Math.round(result.expectedWins)}<span>–</span>{82 - Math.round(result.expectedWins)}</p>
                <p>{result.low}–{result.high} wins in the middle 80% of outcomes</p>
                {delta !== undefined && priorRun && (
                  <div className="lineup-delta">
                    <strong>{delta === 0 ? "Same projected wins" : `${delta > 0 ? "+" : "−"}${Math.abs(delta)} projected ${Math.abs(delta) === 1 ? "win" : "wins"}`}</strong>
                    <span>Previous five: {priorRun.names.join(", ")}</span>
                  </div>
                )}
              </div>
              <div>
                <p className="lineup-kicker">Distribution of wins</p>
                <div className="lineup-bars" role="img" aria-label={`Projected win distribution peaks near ${Math.round(result.expectedWins)} wins.`}>
                  {result.distribution.map((value, wins) => <span key={wins} data-in-range={wins >= result.low && wins <= result.high} style={{ height: `${100 * value / peak}%` }} />)}
                </div>
                <div className="lineup-axis"><span>0 wins</span><span>41</span><span>82 wins</span></div>
              </div>
            </div>
            <p className="lineup-projection-note">The projection uses your starters’ production, minutes, and defensive on/off, plus opponent strength and home-court advantage. Every lineup gets the same league-average bench.</p>
            <div className="lineup-matchups"><h3>Toughest opponents</h3>{result.toughest.map((team) =>
              <p key={team.name}><span>{team.name}</span><strong>{Math.round(100 * team.chance)}% win chance</strong></p>
            )}</div>
            <SeasonSchedule key={result.key} games={result.schedule} />
          </section>
        )}

        <details className="lineup-method">
          <summary>How the projection works</summary>
          <p>Roster listings determine position eligibility. Players listed as guards can fill either guard slot, and listed forwards can fill either forward slot unless the source specifies a narrower position.</p>
          <p>The player pool and opponent ratings use a {season} ESPN box-score and results snapshot through {snapshotDate}. Draft prices use the same player rating as the projection, including offensive production, minutes, and defense. Prior-season performance helps stabilize short samples when available. Each starter plays 34 minutes, league-average reserves fill the bench, and the schedule pairs you with all 30 teams.</p>
          <p>Defense adds a measured on/off adjustment from {defenseGames} of {totalGames} games with verified substitution stints. It compares opponent points per shot, how often they shoot within six feet, and how often those shots go in with a player on and off the floor. The adjustment is capped and shrunk toward zero on small samples. Teammates and opponents can affect the split.</p>
          <p>The lineup profile compares your players’ per-minute box-score rates to the NBA average. Shot blocking tracks blocks, one part of defense. The lineup profile is descriptive. The win range describes variation across games at those ratings. Chemistry, injuries, and model uncertainty are outside the estimate.</p>
        </details>
      </main>
    </div>
  );
};

export default CourtsideLineup;
