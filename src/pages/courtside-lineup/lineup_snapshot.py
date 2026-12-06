"""Export the lineup data from the matching Courtside predictions artifacts.

Usage: python3 lineup_snapshot.py /path/to/artifacts/predictions positions.json > lineup-snapshot.json
"""
from collections import defaultdict
import json
from pathlib import Path
import statistics
import sys

from defense_stints import summarize_defense
from positions import can_fill_draft

RATING_VERSION = 7

def scoring_value(row):
    return row['points'] - .78 * (row['field_goals_attempted'] + .44 * row['free_throws_attempted'])


def contribution(row):
    return (scoring_value(row) + .27 * row['rebounds'] + .72 * row['assists']
            + .85 * row['steals'] + .65 * row['blocks'] - .95 * row['turnovers'])

def build_snapshot(boxes, results, positions):
    season_start, season_end = results['games'][-1]['season'].split('-')
    prior_data = json.loads(Path(__file__).with_name('player-priors.json').read_text())
    priors = prior_data['players'] if prior_data['seasonEnd'] == int(season_start) else {}
    price_prior = json.loads(Path(__file__).with_name('price-prior-2k.json').read_text())
    season = f'{season_start}–{season_end}'
    price_anchors = price_prior['creditAnchors'] if price_prior['season'] == season else {}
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
    league_scoring_rate = sum(scoring_value(row) for rows in players.values() for row in rows) / total_minutes
    skill_rates = {
        skill: sum(row[stat] for rows in players.values() for row in rows) / total_minutes
        for skill, stat in skill_stats.items()
    }
    pool = []
    for player_id, rows in players.items():
        if player_id not in positions:
            continue
        minutes = sum(row['minutes'] for row in rows)
        if minutes < 120 or len(rows) < 5:
            continue
        latest = max(rows, key=lambda row: game_dates[row["game_id"]])
        played = len(rows)
        # A prior provides up to 16 games of evidence. Rookies and small samples
        # instead start from a reserve baseline and can climb as minutes accumulate.
        previous = dict(zip(prior_data['fields'], priors.get(player_id, []), strict=False))
        prior_games = min(16, previous.get('games', 0))
        if previous:
            prior_minutes = previous['minutes'] / previous['games']
            prior_production = contribution(previous) / previous['games']
            prior_scoring = scoring_value(previous) / previous['games']
        else:
            prior_games = 10
            prior_minutes = 18
            prior_production = league_rate * prior_minutes
            prior_scoring = league_scoring_rate * prior_minutes

        role_minutes = (minutes + prior_minutes * prior_games) / (played + prior_games)
        per_game_value = (sum(map(contribution, rows)) + prior_production * prior_games) / (played + prior_games)
        per_game_scoring = (sum(map(scoring_value, rows)) + prior_scoring * prior_games) / (played + prior_games)

        # Carry over demonstrated production while only partly crediting the
        # extra minutes a reserve would receive in a fictional starting role.
        reserve_minutes = .35 * max(0, 34 - role_minutes)
        starter_value = per_game_value + league_rate * reserve_minutes
        scoring_impact = max(0, per_game_scoring + league_scoring_rate * reserve_minutes - 34 * league_scoring_rate)
        defense = summarize_defense(rows)
        impact = starter_value - 34 * league_rate + defense['impact']
        stats_price = max(7, min(40, 14 + 2.35 * impact + .28 * max(0, role_minutes - 24)))
        anchor = price_anchors.get(player_id)
        # The roster rating is a small price anchor, with more influence when
        # the current box-score sample is short. It never changes win odds.
        anchor_weight = .28 if played < 12 else .20
        cost = round(stats_price if anchor is None else stats_price + anchor_weight * (anchor - stats_price))
        # Compare each player's shrunk per-minute rate with the league average (100).
        skills = {
            skill: round(100 * (sum(row[stat] for row in rows) + 180 * skill_rates[skill])
                         / ((minutes + 180) * skill_rates[skill]))
            for skill, stat in skill_stats.items()
        }
        pool.append(dict(id=player_id, name=latest['name'], team=teams[latest['team_id']],
                         impact=round(impact, 2), skills=skills, cost=cost, defense=defense, positions=positions[player_id], scoringImpact=round(scoring_impact, 2),
                         pointsPerGame=round(sum(row['points'] for row in rows) / played, 1),
                         minutesPerGame=round(minutes / played, 1), gamesPlayed=played))

    pool.sort(key=lambda player: player['impact'], reverse=True)
    coverage = len({row['game_id'] for row in boxes['players'] if 'defense' in row})
    snapshot = dict(ratingVersion=RATING_VERSION, defenseGames=coverage, totalGames=len(results['games']), asOf=results['coverage']['end'], season=season, players=pool,
                    pricePrior=dict(source=price_prior['source'], retrieved=price_prior['retrieved'],
                                    matched=sum(player['id'] in price_anchors for player in pool)),
                    opponents=[dict(name=name, margin=round(sum(margins[key]) / (len(margins[key]) + 10), 2))
                               for key, name in sorted(teams.items(), key=lambda team: team[1])],
                    homeAdvantage=round(statistics.mean(game['home']['points'] - game['away']['points']
                                                        for game in results['games']), 2))
    if len(snapshot['opponents']) != 30 or len(pool) < 100:
        raise ValueError('Insufficient season coverage for a new snapshot')
    if not can_fill_draft(pool):
        raise ValueError('Position data cannot fill a five-player lineup under 100 credits')
    return snapshot


def main():
    root = Path(sys.argv[1])
    boxes = json.loads((root / 'availability/players-20261116T161111Z.json').read_text())
    results = json.loads((root / 'current-strength/results/results-2026-10-01-2026-11-15.json').read_text())
    positions = json.loads(Path(sys.argv[2]).read_text())
    print(json.dumps(build_snapshot(boxes, results, positions), ensure_ascii=False, separators=(',', ':')))


if __name__ == '__main__':
    main()
