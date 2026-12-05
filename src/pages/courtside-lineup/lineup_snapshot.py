"""Export the lineup data from the matching Courtside predictions artifacts.

Usage: python3 lineup_snapshot.py /path/to/artifacts/predictions > lineup-snapshot.json
"""
from collections import defaultdict
import json
from pathlib import Path
import statistics
import sys

def contribution(row):
    return (row['points'] - .85 * (row['field_goals_attempted'] + .44 * row['free_throws_attempted'])
            + .35 * row['rebounds'] + .65 * row['assists']
            + 1.2 * (row['steals'] + row['blocks']) - row['turnovers'])

def build_snapshot(boxes, results):
    teams, margins = {}, defaultdict(list)
    for game in results['games']:
        for side, other in [('home', 'away'), ('away', 'home')]:
            team = game[side]
            teams[team['team_id']] = team['name']
            margins[team['team_id']].append(team['points'] - game[other]['points'])

    players = defaultdict(list)
    for row in boxes['players']:
        if row['minutes'] > 0:
            players[row['player_id']].append(row)

    game_dates = {game["game_id"]: game["scheduled_start"] for game in boxes["games"]}
    league_rate = sum(contribution(row) for rows in players.values() for row in rows) / sum(
        row['minutes'] for rows in players.values() for row in rows)
    skill_stats = {
        'shooting': 'three_pointers_made',
        'playmaking': 'assists',
        'rebounding': 'rebounds',
        'shotBlocking': 'blocks',
    }
    total_minutes = sum(row['minutes'] for rows in players.values() for row in rows)
    skill_rates = {
        skill: sum(row[stat] for rows in players.values() for row in rows) / total_minutes
        for skill, stat in skill_stats.items()
    }
    pool = []
    for player_id, rows in players.items():
        minutes = sum(row['minutes'] for row in rows)
        if minutes < 120 or len(rows) < 5:
            continue
        latest = max(rows, key=lambda row: game_dates[row["game_id"]])
        # Shrink a small game sample toward the league's per-minute rate.
        rate = (sum(map(contribution, rows)) + 180 * league_rate) / (minutes + 180)
        # Compare each player's shrunk per-minute rate with the league average (100).
        skills = {
            skill: round(100 * (sum(row[stat] for row in rows) + 180 * skill_rates[skill])
                         / ((minutes + 180) * skill_rates[skill]))
            for skill, stat in skill_stats.items()
        }
        pool.append(dict(id=player_id, name=latest['name'], team=teams[latest['team_id']],
                         impact=round((rate - league_rate) * 34, 2), skills=skills))

    pool.sort(key=lambda player: player['impact'], reverse=True)
    # Relative draft prices in credits. These are independent of actual salaries.
    for rank, player in enumerate(pool):
        percentile = 1 - rank / (len(pool) - 1)
        player['cost'] = round(7 + 29 * percentile ** 2)

    season_start, season_end = results['games'][-1]['season'].split('-')
    snapshot = dict(asOf=results['coverage']['end'], season=f'{season_start}–{season_end}', players=pool,
                    opponents=[dict(name=name, margin=round(sum(margins[key]) / (len(margins[key]) + 10), 2))
                               for key, name in sorted(teams.items(), key=lambda team: team[1])],
                    homeAdvantage=round(statistics.mean(game['home']['points'] - game['away']['points']
                                                        for game in results['games']), 2))
    if len(snapshot['opponents']) != 30 or len(pool) < 100:
        raise ValueError('Insufficient season coverage for a new snapshot')
    return snapshot


def main():
    root = Path(sys.argv[1])
    boxes = json.loads((root / 'availability/players-20261116T161111Z.json').read_text())
    results = json.loads((root / 'current-strength/results/results-2026-10-01-2026-11-15.json').read_text())
    print(json.dumps(build_snapshot(boxes, results), ensure_ascii=False, separators=(',', ':')))


if __name__ == '__main__':
    main()
