import { assignLineup, budget, lineupSize, players, simulateSeason, type Player } from "./lineup-model";

const storageKey = "courtside-lineup-top-three-v1";
const catalog = new Map(players.map((player) => [player.id, player]));

type SavedPlayer = Pick<Player, "id" | "name">;
export type SavedLineup = SavedPlayer[];

export const lineupKeyOf = (lineup: SavedLineup) => lineup.map(({ id }) => id).sort().join(",");

export function rankSavedLineups(lineups: SavedLineup[]) {
  return [...new Map(lineups.map((lineup) => [lineupKeyOf(lineup), lineup])).entries()]
    .map(([key, saved]) => {
      const available = saved.flatMap(({ id }) => {
        const player = catalog.get(id);
        return player ? [player] : [];
      });
      const cost = available.reduce((sum, player) => sum + player.cost, 0);
      const missing = available.length !== lineupSize;
      const overBudget = cost > budget;
      const positionMismatch = !assignLineup(available);
      const projection = missing || positionMismatch || overBudget ? undefined : simulateSeason(available);
      return { key, saved, available, cost, missing, overBudget, positionMismatch, projection };
    })
    .sort((a, b) => {
      const aEligible = Boolean(a.projection);
      const bEligible = Boolean(b.projection);
      return Number(bEligible) - Number(aEligible)
        || (b.projection?.expectedWins ?? 0) - (a.projection?.expectedWins ?? 0);
    })
    .slice(0, 3);
}

function isSavedPlayer(value: unknown): value is SavedPlayer {
  return typeof value === "object" && value !== null && "id" in value && "name" in value
    && typeof value.id === "string" && typeof value.name === "string";
}

export function readSavedLineups(): SavedLineup[] {
  try {
    const value: unknown = JSON.parse(sessionStorage.getItem(storageKey) ?? "[]");
    if (!Array.isArray(value)) return [];
    return value.slice(0, 3).filter((lineup): lineup is SavedLineup =>
      Array.isArray(lineup) && lineup.length === lineupSize && lineup.every(isSavedPlayer)
      && new Set(lineup.map((player) => player.id)).size === lineupSize);
  } catch {
    return [];
  }
}

export function writeSavedLineups(lineups: SavedLineup[]) {
  try {
    sessionStorage.setItem(storageKey, JSON.stringify(lineups));
  } catch {
    // Keep the current tab usable if browser storage is unavailable.
  }
}
