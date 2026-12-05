import { useState } from "react";
import { Play, RotateCcw } from "lucide-react";
import type { simulateSeason } from "./lineup-model";

type Game = ReturnType<typeof simulateSeason>["schedule"][number];
type PlayedGame = { won: boolean; wins: number; losses: number };

export default function SeasonSchedule({ games }: { games: Game[] }) {
  const [played, setPlayed] = useState<PlayedGame[]>([]);
  const final = played[played.length - 1];
  const playSeason = () => {
    let wins = 0;
    let losses = 0;
    setPlayed(games.map(({ probability }) => {
      const won = Math.random() < probability;
      if (won) wins += 1;
      else losses += 1;
      return { won, wins, losses };
    }));
  };

  return (
    <details className="lineup-schedule">
      <summary>View all {games.length} games</summary>
      <div className="lineup-schedule-toolbar">
        <div>
          <p>Simulated schedule · {games.length / 2} home · {games.length / 2} away</p>
          <p aria-live="polite">{final ? `Sample season finished ${final.wins}–${final.losses}` : "Play out one possible season using these win chances."}</p>
        </div>
        <button type="button" className="lineup-run" onClick={playSeason}>
          {final ? <RotateCcw size={15} aria-hidden="true" /> : <Play size={15} aria-hidden="true" />}
          {final ? "Play again" : "Play out one season"}
        </button>
      </div>
      <div className="lineup-schedule-scroll" tabIndex={0} role="region" aria-label="Season game list">
        <table>
          <thead>
            <tr>
              <th scope="col">Game</th>
              <th scope="col">Opponent</th>
              <th scope="col">Win chance</th>
              {final && <th scope="col">Result</th>}
              {final && <th scope="col">Record</th>}
            </tr>
          </thead>
          <tbody>
            {games.map((game, index) => {
              const outcome = played[index];
              return (
                <tr key={index}>
                  <th scope="row">{index + 1}</th>
                  <td><span className="lineup-venue">{game.home ? "vs." : "at"}</span> {game.opponent}</td>
                  <td>{Math.round(game.probability * 100)}%</td>
                  {outcome && <td><span className="lineup-game-outcome" data-win={outcome.won}>{outcome.won ? "W" : "L"}</span></td>}
                  {outcome && <td>{outcome.wins}–{outcome.losses}</td>}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </details>
  );
}
