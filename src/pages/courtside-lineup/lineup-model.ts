import snapshot from "./lineup-snapshot.json";

export const players = snapshot.players;
export const season = snapshot.season;
export const snapshotDate = new Intl.DateTimeFormat("en-US", {
  month: "short", day: "numeric", year: "numeric", timeZone: "UTC",
}).format(new Date(snapshot.asOf));
export type Player = (typeof players)[number];
export const budget = 100;
export const lineupSize = 5;
const playersByPrice = [...players].sort((a, b) => a.cost - b.cost);

export const skills = [
  { id: "shooting", label: "Outside shooting", stat: "Threes made", role: "Shooter" },
  { id: "playmaking", label: "Playmaking", stat: "Assists", role: "Creator" },
  { id: "rebounding", label: "Rebounding", stat: "Rebounds", role: "Rebounder" },
  { id: "shotBlocking", label: "Shot blocking", stat: "Blocks", role: "Shot blocker" },
] as const;

export function strongestSkill(player: Player) {
  return skills.reduce((best, skill) => player.skills[skill.id] > player.skills[best.id] ? skill : best);
}

export function lineupProfile(lineup: Player[]) {
  return skills.map((skill) => ({
    ...skill,
    value: Math.round(lineup.reduce((sum, player) => sum + player.skills[skill.id], 0) / lineup.length),
  }));
}

export function canDraft(player: Player, lineup: Player[], credits: number) {
  const open = lineupSize - lineup.length;
  if (open <= 0 || lineup.includes(player)) return false;
  if (open === 1) return player.cost <= credits;
  const reserves = playersByPrice.filter((candidate) => candidate !== player && !lineup.includes(candidate)).slice(0, open - 1);
  const reserveCost = reserves.reduce((sum, candidate) => sum + candidate.cost, 0);
  return player.cost + reserveCost <= credits;
}

export function completeLineup(lineup: Player[]) {
  const filled = [...lineup];
  let remaining = budget - filled.reduce((sum, player) => sum + player.cost, 0);
  while (filled.length < lineupSize) {
    const eligible = players.filter((player) => !filled.includes(player) && player.cost <= remaining / (lineupSize - filled.length));
    const player = eligible[0];
    if (!player) break;
    filled.push(player);
    remaining -= player.cost;
  }
  return filled;
}

const winProbability = (margin: number) => 1 / (1 + Math.exp(-margin / 7.5));

export function simulateSeason(lineup: Player[]) {
  // Five starters play 34 minutes each. League-average reserves fill the other 70.
  // Discount box-score value because a custom five shares touches.
  const rating = lineup.reduce((total, player) => total + player.impact, 0) * 0.65;
  const seasonOpponents = snapshot.opponents.map((team, index) => ({
    team,
    index,
    // Each club plays twice, and 11 evenly spaced opponents get a second home/away pair.
    playsFour: Math.floor((index + 1) * 11 / 30) > Math.floor(index * 11 / 30),
  }));
  const schedule = [0, 1, 2, 3].flatMap((leg) => {
    const opponents = leg < 2 ? seasonOpponents : seasonOpponents.filter(({ playsFour }) => playsFour);
    const offset = leg * 5 % opponents.length;
    return [...opponents.slice(offset), ...opponents.slice(0, offset)].map(({ team, index }) => {
      const home = (index + leg) % 2 === 0;
      return {
        opponent: team.name,
        home,
        probability: winProbability(rating - team.margin + (home ? snapshot.homeAdvantage : -snapshot.homeAdvantage)),
      };
    });
  });

  // Calculate the exact win distribution for independent games.
  const distribution = [1];
  for (const { probability } of schedule) {
    distribution.push(0);
    for (let wins = distribution.length - 1; wins > 0; wins--) {
      distribution[wins] = distribution[wins] * (1 - probability) + distribution[wins - 1] * probability;
    }
    distribution[0] *= 1 - probability;
  }

  const expectedWins = schedule.reduce((total, game) => total + game.probability, 0);
  let cumulative = 0;
  let low = 0;
  let high = schedule.length;
  for (const [wins, probability] of distribution.entries()) {
    cumulative += probability;
    if (cumulative < 0.1) low = wins + 1;
    if (cumulative >= 0.9) {
      high = wins;
      break;
    }
  }

  const toughest = [...snapshot.opponents]
    .sort((a, b) => b.margin - a.margin)
    .slice(0, 3)
    .map((team) => ({ name: team.name, chance: winProbability(rating - team.margin) }));

  return { expectedWins, low, high, distribution, toughest, schedule };
}

export function bestBudgetLineup() {
  // Every game's win chance rises with total impact. Keep the strongest partial
  // lineup at each roster size and cost, iterating backward to use each player once.
  type Draft = { impact: number; players: Player[] };
  const drafts = Array.from({ length: lineupSize + 1 }, () => new Map<number, Draft>());
  drafts[0].set(0, { impact: 0, players: [] });
  for (const player of players) {
    for (let count = lineupSize; count >= 1; count--) {
      for (const [cost, draft] of drafts[count - 1]) {
        const next = cost + player.cost;
        const impact = draft.impact + Math.round(player.impact * 100);
        if (next <= budget && impact > (drafts[count].get(next)?.impact ?? -Infinity)) {
          drafts[count].set(next, { impact, players: [...draft.players, player] });
        }
      }
    }
  }

  const best = [...drafts[lineupSize].values()].reduce((first, second) => first.impact >= second.impact ? first : second);
  const season = simulateSeason(best.players);
  return { players: best.players, expectedWins: Math.round(season.expectedWins), games: season.schedule.length };
}
