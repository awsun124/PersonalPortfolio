import { bestBudgetLineup, snapshotDate } from "./lineup-model";

const benchmark = bestBudgetLineup();

export default function DailyBenchmark() {
  return (
    <section className="lineup-benchmark" aria-labelledby="lineup-benchmark-title">
      <div>
        <h2 id="lineup-benchmark-title">The record to beat</h2>
        <p>Best projected record with 100 credits · Stats through {snapshotDate}</p>
      </div>
      <strong className="lineup-benchmark-record">{benchmark.expectedWins}–{benchmark.games - benchmark.expectedWins}</strong>
      <details>
        <summary>Reveal lineup</summary>
        <ul>
          {benchmark.players.map((player) => (
            <li key={player.id}><span>{player.name}</span><span>{player.cost} credits</span></li>
          ))}
        </ul>
      </details>
    </section>
  );
}
