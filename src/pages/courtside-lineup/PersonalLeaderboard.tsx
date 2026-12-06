import { ArrowDown } from "lucide-react";
import { type Player } from "./lineup-model";
import { rankSavedLineups, type SavedLineup } from "./saved-lineups";

type Props = { saved: SavedLineup[]; onLoad: (lineup: Player[]) => void };

export default function PersonalLeaderboard({ saved, onLoad }: Props) {
  const entries = rankSavedLineups(saved);

  return (
    <section className="lineup-personal" aria-labelledby="lineup-personal-title">
      <div className="lineup-personal-heading">
        <h2 id="lineup-personal-title">Your top 3</h2>
        <span>Saved in this browser</span>
      </div>
      {entries.length === 0 ? (
        <p className="lineup-personal-empty">Simulate a season to save your first lineup.</p>
      ) : (
        <ol>
          {entries.map(({ key, saved: roster, available, cost, missing, overBudget, positionMismatch, projection }, index) => {
            const wins = projection ? Math.round(projection.expectedWins) : undefined;
            return (
              <li key={key}>
                <span className="lineup-personal-rank">{index + 1}</span>
                <div className="lineup-personal-entry">
                  <strong>{wins === undefined ? "Projection unavailable" : `${wins}–${(projection?.schedule.length ?? 82) - wins}`}</strong>
                  <span>{missing ? "Player pool changed" : positionMismatch ? "Positions need updating" : `${cost} credits${overBudget ? " · Over budget" : ""}`}</span>
                  <p>{roster.map(({ name }) => name).join(", ")}</p>
                </div>
                <button type="button" disabled={available.length === 0} onClick={() => onLoad(available)}
                  aria-label={`Load lineup ${index + 1}`}>
                  {missing || positionMismatch ? "Load fit" : "Load"} <ArrowDown size={14} aria-hidden="true" />
                </button>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
