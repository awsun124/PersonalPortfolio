"""Opponent shooting by reconstructed on/off stint from ESPN play-by-play."""
from collections import defaultdict
import re

RIM_DISTANCE = re.compile(r"\b(\d+)(?:\.\d+)?-foot\b")


def clock_seconds(clock):
    minutes, separator, seconds = clock.partition(":")
    return 60 * float(minutes) + float(seconds) if separator else float(minutes)


def at_rim(play):
    text = play["text"].lower()
    distance = RIM_DISTANCE.search(text)
    if distance:
        return int(distance[1]) <= 6
    return any(shot in text for shot in ("layup", "dunk", "tip in", "tip-in"))


def game_defense(payload, rows):
    """Return four totals per split: attempts, points, rim attempts, rim makes.

    Exclude the complete game if missing substitutions make the reconstructed
    floor time inconsistent with the official minutes.
    """
    teams = {row["player_id"].removeprefix("espn:"): row["team_id"].removeprefix("espn:") for row in rows}
    active = {}
    for group in payload["boxscore"]["players"]:
        team = group["team"]["id"]
        active[team] = {row["athlete"]["id"] for row in group["statistics"][0]["athletes"] if row.get("starter")}
    if len(active) != 2 or any(len(ids) != 5 or any(teams.get(pid) != team for pid in ids)
                               for team, ids in active.items()):
        return {}

    totals = {team: [0, 0, 0, 0] for team in active}
    on = {pid: [0, 0, 0, 0] for pid in teams}
    seconds = defaultdict(float)
    elapsed, final_period = 0, 0
    for play in payload.get("plays", []):
        period = play["period"]["number"]
        clock = clock_seconds(play["clock"]["displayValue"])
        length = 720 if period <= 4 else 300
        end = min(period, 4) * 720 + max(period - 4, 0) * 300
        moment = end - clock
        if not 0 <= clock <= length:
            return {}
        for ids in active.values():
            for pid in ids:
                seconds[pid] += max(0, moment - elapsed)
        elapsed = max(elapsed, moment)
        final_period = max(final_period, period)

        if play["type"]["text"] == "Substitution":
            participants = play.get("participants", [])
            if len(participants) != 2:
                return {}
            entering, leaving = (person["athlete"]["id"] for person in participants)
            team = teams.get(leaving)
            if team is None or teams.get(entering) != team or leaving not in active[team] or entering in active[team]:
                return {}
            active[team].remove(leaving)
            active[team].add(entering)
            continue

        if not play.get("shootingPlay") or "free throw" in play["text"].lower():
            continue
        offense = play.get("team", {}).get("id")
        if offense not in active:
            return {}
        defense = next(team for team in active if team != offense)
        points = int(play["scoreValue"])
        if points not in {0, 2, 3}:
            return {}
        rim = int(at_rim(play))
        values = (1, points, rim, rim * int(points == 2))
        for tally in [totals[defense], *(on[pid] for pid in active[defense])]:
            for i, value in enumerate(values):
                tally[i] += value

    if final_period < 4 or elapsed < 2875 or min(v[0] for v in totals.values()) < 50:
        return {}
    if any(abs(seconds[row["player_id"].removeprefix("espn:")] / 60 - row["minutes"]) > 2 for row in rows):
        return {}
    return {
        "espn:" + pid: [*values, *(total - value for total, value in zip(totals[teams[pid]], values, strict=True))]
        for pid, values in on.items()
    }


def summarize_defense(rows):
    games = [row["defense"] for row in rows if "defense" in row]
    if not games:
        return {"games": 0, "pointsSaved": 0, "rimDifference": 0, "rimAttemptsAvoided": 0, "impact": 0}
    on_att, on_pts, on_rim, on_made, off_att, off_pts, off_rim, off_made = map(sum, zip(*games, strict=True))
    if not on_att or not off_att or not on_rim or not off_rim:
        return {"games": 0, "pointsSaved": 0, "rimDifference": 0, "rimAttemptsAvoided": 0, "impact": 0}

    def shrunk_difference(on_count, on_value, off_count, off_value, prior):
        average = (on_value + off_value) / (on_count + off_count)
        on_rate = (on_value + prior * average) / (on_count + prior)
        off_rate = (off_value + prior * average) / (off_count + prior)
        return 100 * (off_rate - on_rate)

    points_saved = shrunk_difference(on_att, on_pts, off_att, off_pts, 240)
    rim_difference = shrunk_difference(on_rim, on_made, off_rim, off_made, 90)
    rim_attempts_avoided = shrunk_difference(on_att, on_rim, off_att, off_rim, 240)
    # Shared minutes and opponent quality confound on/off. Use a bounded
    # adjustment, keeping rim protection separate from the player's own blocks.
    impact = max(-3, min(3, .22 * points_saved + .17 * rim_difference + .38 * rim_attempts_avoided))
    return {"games": len(games), "pointsSaved": round(points_saved, 1),
            "rimDifference": round(rim_difference, 1),
            "rimAttemptsAvoided": round(rim_attempts_avoided, 1), "impact": round(impact, 2)}
