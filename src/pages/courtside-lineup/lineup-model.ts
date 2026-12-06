import snapshot from "./lineup-snapshot.json";

export const players = snapshot.players;
export const season = snapshot.season;
export const { defenseGames, totalGames, starterActionBudget } = snapshot;
export const snapshotDate = new Intl.DateTimeFormat("en-US", {
  month: "short", day: "numeric", year: "numeric", timeZone: "UTC",
}).format(new Date(snapshot.asOf));
export type Player = (typeof players)[number];
export const budget = 100;
export const positions = ["PG", "SG", "SF", "PF", "C"] as const;
export type Position = (typeof positions)[number];
export const lineupSize = positions.length;
export type DraftSlots = (Player | null)[];
export const emptyDraft = (): DraftSlots => positions.map(() => null);

// Each extra shot or turnover competes with a teammate's offense. This
// conservative penalty is in hundredths of the individual impact rating.
const excessActionPenalty = 55;
const actionPenalty = (actions: number) => Math.max(0, actions - starterActionBudget) * excessActionPenalty;

const fullMask = (1 << lineupSize) - 1;
const eligibleSlots = (player: Player) => positions.flatMap((position, slot) => player.positions.includes(position) ? [slot] : []);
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

export function assignLineup(playersToPlace: Player[], previous = emptyDraft(), preferred?: { player: Player; slot: number }) {
  const slots = emptyDraft();
  const queue = preferred ? [preferred.player, ...playersToPlace.filter((player) => player !== preferred.player)] : playersToPlace;
  function place(index: number): boolean {
    if (index === queue.length) return true;
    const player = queue[index];
    const allowed = eligibleSlots(player);
    const pinned = preferred && player === preferred.player ? preferred.slot : undefined;
    const previousSlot = previous.indexOf(player);
    const choices = pinned !== undefined ? allowed.filter((slot) => slot === pinned)
      : allowed.sort((a, b) => Number(b === previousSlot) - Number(a === previousSlot));
    for (const slot of choices) {
      if (slots[slot]) continue;
      slots[slot] = player;
      if (place(index + 1)) return true;
      slots[slot] = null;
    }
    return false;
  }
  return place(0) ? slots : undefined;
}

export function canDraft(player: Player, lineup: Player[], credits: number, slot?: number) {
  if (lineup.length >= lineupSize || lineup.includes(player) || player.cost > credits) return false;

  // Only five seats can compete for any position. The five cheapest available
  // options per seat suffice to find a minimum-cost completion.
  const required = [...lineup, player];
  const available = playersByPrice.filter((candidate) => !required.includes(candidate));
  const reserves = new Set(positions.flatMap((position) =>
    available.filter((candidate) => candidate.positions.includes(position)).slice(0, lineupSize)));
  let costs = Array<number>(fullMask + 1).fill(Infinity);
  costs[0] = 0;
  for (const candidate of [...required, ...reserves]) {
    const locked = required.includes(candidate);
    const next = locked ? Array<number>(fullMask + 1).fill(Infinity) : [...costs];
    const choices = candidate === player && slot !== undefined
      ? eligibleSlots(candidate).filter((index) => index === slot)
      : eligibleSlots(candidate);
    for (let mask = 0; mask <= fullMask; mask++) {
      if (!Number.isFinite(costs[mask])) continue;
      for (const index of choices) {
        const bit = 1 << index;
        if (mask & bit) continue;
        next[mask | bit] = Math.min(next[mask | bit], costs[mask] + (locked ? 0 : candidate.cost));
      }
    }
    costs = next;
  }
  return player.cost + costs[fullMask] <= credits;
}

function optimizeDraft(required: Player[], pool: Player[]): DraftSlots | undefined {
  // For the same occupied slots and cost, a draft is dominated if another
  // has at least as much impact and takes up less of the shared shot budget.
  type Draft = { impact: number; actions: number; slots: DraftSlots };
  const emptyStates = () => Array.from({ length: fullMask + 1 }, () => new Map<number, Draft[]>());
  let drafts = emptyStates();
  drafts[0].set(0, [{ impact: 0, actions: 0, slots: emptyDraft() }]);
  for (const player of [...required, ...pool.filter((candidate) => !required.includes(candidate))]) {
    const locked = required.includes(player);
    const next = locked ? emptyStates() : drafts;
    const eligible = eligibleSlots(player);
    const value = Math.round(player.impact * 100);
    for (let mask = fullMask - 1; mask >= 0; mask--) {
      for (const [cost, entries] of drafts[mask]) {
        const total = cost + player.cost;
        if (total > budget) continue;
        for (const slot of eligible) {
          const bit = 1 << slot;
          if (mask & bit) continue;
          const target = next[mask | bit];
          let options = target.get(total) ?? [];
          for (const draft of entries) {
            const actions = draft.actions + player.actionDemand;
            const impact = draft.impact + value;
            if (options.some((entry) => entry.actions <= actions && entry.impact >= impact)) continue;
            options = options.filter((entry) => entry.actions < actions || entry.impact > impact);
            const slots = [...draft.slots];
            slots[slot] = player;
            options.push({ impact, actions, slots });
          }
          if (options.length) target.set(total, options);
        }
      }
    }
    drafts = next;
  }
  let best: Draft | undefined;
  let highestScore = -Infinity;
  for (const draftsAtCost of drafts[fullMask].values()) {
    for (const draft of draftsAtCost) {
      const score = draft.impact - actionPenalty(draft.actions);
      if (score > highestScore) {
        highestScore = score;
        best = draft;
      }
    }
  }
  return best?.slots;
}

export function completeLineup(lineup: Player[]) {
  const midBudgetPool = players.filter((player) => player.cost <= 24);
  return optimizeDraft(lineup, midBudgetPool) ?? optimizeDraft(lineup, players);
}

const winProbability = (margin: number) => 1 / (1 + Math.exp(-margin / 7.5));

export function simulateSeason(lineup: Player[]) {
  // Five starters play 34 minutes each. League-average reserves fill the other 70.
  const actionsRequested = lineup.reduce((total, player) => total + player.actionDemand, 0);
  const excessActions = Math.max(0, actionsRequested - starterActionBudget);
  const overlapAdjustment = actionPenalty(actionsRequested) / 100 * 0.65;
  const rating = lineup.reduce((total, player) => total + Math.round(player.impact * 100), 0) / 100 * 0.65
    - overlapAdjustment;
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

  return { expectedWins, low, high, distribution, toughest, schedule, actionsRequested, excessActions, overlapAdjustment };
}

export function bestBudgetLineup() {
  const slots = optimizeDraft([], players);
  if (!slots) return undefined;
  const lineup = slots.filter((player): player is Player => player !== null);
  const season = simulateSeason(lineup);
  return { slots: lineup, expectedWins: Math.round(season.expectedWins), games: season.schedule.length };
}
