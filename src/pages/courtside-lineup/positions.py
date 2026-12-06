"""Convert ESPN roster position labels to the draft's five slots."""
import re

SLOTS = {
    "G": ("PG", "SG"), "F": ("SF", "PF"), "C": ("C",),
    "PG": ("PG",), "SG": ("SG",), "SF": ("SF",), "PF": ("PF",),
}
# ESPN lists Wembanyama as F. His NBA profile explicitly lists Forward-Center.
# https://www.nba.com/player/1641705/victor-wembanyama
NBA_LISTED_POSITIONS = {"espn:5104157": ("PF", "C")}


def roster_positions(rosters):
    positions = {}
    for roster in rosters:
        if not roster.get("athletes"):
            raise ValueError("ESPN returned an empty team roster")
        for player in roster["athletes"]:
            abbreviation = player.get("position", {}).get("abbreviation", "")
            key = "espn:" + player["id"]
            eligible = NBA_LISTED_POSITIONS.get(key) or tuple(dict.fromkeys(
                slot for label in re.split(r"[-/]", abbreviation)
                for slot in SLOTS.get(label.strip(), ())
            ))
            if eligible:
                positions[key] = eligible
    return positions


def can_fill_draft(players, budget=100):
    seats = ("PG", "SG", "SF", "PF", "C")
    costs = [float("inf")] * (1 << len(seats))
    costs[0] = 0
    for player in players:
        for mask in range(len(costs) - 1, -1, -1):
            for position in player["positions"]:
                bit = 1 << seats.index(position)
                if not mask & bit:
                    costs[mask | bit] = min(costs[mask | bit], costs[mask] + player["cost"])
    return costs[-1] <= budget
