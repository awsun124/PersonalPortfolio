"""Refresh the draft pool from completed NBA regular-season games."""
import argparse
from concurrent.futures import ThreadPoolExecutor
from datetime import date, datetime, timedelta
import json
from pathlib import Path
import subprocess
from zoneinfo import ZoneInfo

from defense_stints import game_defense
from positions import roster_positions
from lineup_snapshot import RATING_VERSION, build_snapshot

BASE = "https://site.api.espn.com/apis/site/v2/sports/basketball/nba/"
EASTERN = ZoneInfo("America/New_York")


def fetch(path):
    payload = subprocess.check_output([
        "curl", "--disable", "--fail", "--silent", "--show-error", "--compressed",
        "--proto", "=https", "--retry", "2", "--max-time", "20", BASE + path,
    ])
    return json.loads(payload)


def cached(path, load):
    if path.exists():
        return json.loads(path.read_text())
    value = load()
    temporary = path.with_suffix(".tmp")
    temporary.write_text(json.dumps(value, separators=(",", ":")))
    temporary.replace(path)
    return value


def season_games(day):
    payload = fetch("scoreboard?dates=" + day.strftime("%Y%m%d"))
    games = []
    for event in payload["events"]:
        competition, = event["competitions"]
        status = competition["status"]["type"]
        notes = " ".join(note.get("headline", "") for note in competition.get("notes", [])).lower()
        if (event["season"]["type"] != 2 or status["name"] in {"STATUS_POSTPONED", "STATUS_CANCELED"}
                or competition.get("type", {}).get("abbreviation") == "ALLSTAR"
                or ("championship" in notes and ("cup" in notes or "in-season tournament" in notes))):
            continue
        if status.get("completed") is not True:
            raise ValueError(f"Regular-season game {event['id']} is still pending on {day}")
        start = datetime.fromisoformat(competition["date"])
        if start.astimezone(EASTERN).date() != day:
            raise ValueError(f"Unexpected start date for {event['id']}")
        teams = {
            row["homeAway"]: dict(team_id="espn:" + row["team"]["id"], name=row["team"]["displayName"], points=int(row["score"]))
            for row in competition["competitors"]
        }
        if set(teams) != {"home", "away"} or teams["home"]["team_id"] == teams["away"]["team_id"]:
            raise ValueError(f"Invalid teams for {event['id']}")
        end = event["season"]["year"]
        games.append(dict(game_id="espn:" + event["id"], season=f"{end - 1}-{end % 100:02}",
                          scheduled_start=start.isoformat(), **teams))
    return games


def box_score(game):
    game_id = game["game_id"].removeprefix("espn:")
    payload = fetch("summary?event=" + game_id)
    if payload["header"]["id"] != game_id or payload["header"]["competitions"][0]["status"]["type"].get("completed") is not True:
        raise ValueError(f"Invalid summary for {game_id}")

    groups = payload["boxscore"]["players"]
    expected = {game[side]["team_id"]: game[side]["points"] for side in ("home", "away")}
    if len(groups) != 2 or {"espn:" + group["team"]["id"] for group in groups} != set(expected):
        raise ValueError(f"Missing player box scores for {game_id}")
    rows = []
    seen = set()
    for group in groups:
        team_id = "espn:" + group["team"]["id"]
        table, = group["statistics"]
        team_rows = []
        for athlete in table["athletes"]:
            if athlete.get("didNotPlay") is True:
                continue
            stats = dict(zip(table["labels"], athlete["stats"], strict=True))
            if stats["MIN"] == "--":
                if any(value not in {"0", "+0", "-0", "0-0", "--"} for key, value in stats.items() if key != "MIN"):
                    raise ValueError(f"Unresolved player minutes for {game_id}")
                continue
            minutes, separator, seconds = stats["MIN"].partition(":")
            player = athlete["athlete"]
            player_id = "espn:" + player["id"]
            if player_id in seen:
                raise ValueError(f"Duplicate player for {game_id}")
            seen.add(player_id)
            team_rows.append(dict(
                game_id=game["game_id"], team_id=team_id, player_id=player_id, name=player["displayName"],
                minutes=int(minutes) + (int(seconds) / 60 if separator else 0),
                points=int(stats["PTS"]), rebounds=int(stats["REB"]), assists=int(stats["AST"]),
                turnovers=int(stats["TO"]), steals=int(stats["STL"]), blocks=int(stats["BLK"]),
                field_goals_attempted=int(stats["FG"].split("-")[1]),
                free_throws_attempted=int(stats["FT"].split("-")[1]),
                three_pointers_made=int(stats["3PT"].split("-")[0]),
            ))
        if len(team_rows) < 5 or sum(row["points"] for row in team_rows) != expected[team_id]:
            raise ValueError(f"Player points do not reconcile for {game_id}")
        rows.extend(team_rows)
    try:
        defense = game_defense(payload, rows)
    except (KeyError, TypeError, ValueError):
        defense = {}
    for row in rows:
        if row["player_id"] in defense:
            row["defense"] = defense[row["player_id"]]
    return rows


def refresh(through, output, cache):
    year = through.year if through.month >= 10 else through.year - 1
    first = date(year, 10, 1)
    last = min(through, date(year + 1, 4, 30))
    cache.mkdir(parents=True, exist_ok=True)
    previous = json.loads(output.read_text()) if output.exists() else None
    days = [first + timedelta(days=offset) for offset in range((last - first).days + 1)]

    def games_on(day):
        # Recheck the previous three days for changes.
        if (through - day).days < 3:
            return season_games(day)
        return cached(cache / f"day-{day}.json", lambda: season_games(day))

    def rows_for(game):
        game_id = game["game_id"].removeprefix("espn:")
        score = f"{game['home']['points']}-{game['away']['points']}"
        return cached(cache / f"box-defense-v1-{game_id}-{score}.json", lambda: box_score(game))

    with ThreadPoolExecutor(max_workers=4) as pool:
        games = [game for day in pool.map(games_on, days) for game in day]
        if len({game["game_id"] for game in games}) != len(games):
            raise ValueError("Duplicate regular-season game across scoreboards")
        if not games:
            print("No completed regular-season games; keeping the previous snapshot.")
            return
        as_of = max(datetime.fromisoformat(game["scheduled_start"]).astimezone(EASTERN).date()
                    for game in games).isoformat()
        if previous and (as_of < previous["asOf"] or
                         (as_of == previous["asOf"] and previous.get("ratingVersion") == RATING_VERSION)):
            print(f"Snapshot already covers {as_of}.")
            return
        team_count = len({game[side]["team_id"] for game in games for side in ("home", "away")})
        if team_count < 30 or len(games) < 100:
            print("New season does not have enough games yet; keeping the previous snapshot.")
            return
        rows = [row for game_rows in pool.map(rows_for, games) for row in game_rows]
        team_ids = sorted({game[side]["team_id"].removeprefix("espn:")
                           for game in games for side in ("home", "away")})
        rosters = list(pool.map(lambda team: fetch(f"teams/{team}/roster"), team_ids))
        positions = roster_positions(rosters)
        if len(positions) < 300:
            raise ValueError("Incomplete league-wide position feed")

    covered = len({row["game_id"] for row in rows if "defense" in row})
    if covered < .75 * len(games):
        raise ValueError(f"Validated defensive stints for only {covered} of {len(games)} games")
    snapshot = build_snapshot(dict(games=games, players=rows), dict(games=games, coverage=dict(end=as_of)), positions)
    temporary = output.with_suffix(".tmp")
    temporary.write_text(json.dumps(snapshot, ensure_ascii=False, separators=(",", ":")) + "\n")
    temporary.replace(output)
    print(f"Published snapshot through {as_of}: {len(games)} games, {len(snapshot['players'])} players.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--through", type=date.fromisoformat,
                        default=datetime.now(EASTERN).date() - timedelta(days=1))
    parser.add_argument("--output", type=Path, default=Path(__file__).with_name("lineup-snapshot.json"))
    parser.add_argument("--cache", type=Path, required=True)
    args = parser.parse_args()
    refresh(args.through, args.output, args.cache)
