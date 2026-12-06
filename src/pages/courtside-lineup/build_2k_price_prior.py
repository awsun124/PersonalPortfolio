"""Derive credit anchors from a saved NBA2KLab roster ratings page."""
import argparse
from collections import defaultdict
import json
import re
from pathlib import Path
import unicodedata


def name_key(name):
    plain = unicodedata.normalize('NFKD', name).casefold()
    tokens = re.findall(r'[a-z]+|[0-9]+', ''.join(ch for ch in plain if not unicodedata.combining(ch)))
    if tokens and tokens[-1] in {'jr', 'sr', 'ii', 'iii', 'iv'}:
        tokens.pop()
    return ''.join(tokens)


def build_prior(html, snapshot, as_of):
    match = re.search(r'<script id="__NEXT_DATA__" type="application/json">(.*?)</script>', html, re.S)
    if not match:
        raise ValueError('Could not find the NBA2KLab ratings table')
    rows = json.loads(match[1])['props']['pageProps']['data']
    by_name, draft_players = defaultdict(list), defaultdict(list)
    for row in rows:
        overall = row.get('Overall')
        if type(overall) is int and 50 <= overall <= 99:
            by_name[name_key(row['Player'])].append(overall)
    for player in snapshot['players']:
        draft_players[name_key(player['name'])].append(player['id'])

    anchors = {}
    for key, ids in draft_players.items():
        ratings = by_name[key]
        if len(ids) == 1 and len(ratings) == 1:
            # Map the video-game scale onto the game's 7–40 credit scale.
            normalized = max(0, min(1, (ratings[0] - 70) / 27))
            anchors[ids[0]] = round(7 + 33 * normalized ** 1.5, 2)
    if len(anchors) < .85 * len(snapshot['players']):
        raise ValueError(f'Only {len(anchors)} of {len(snapshot["players"])} draft players matched')
    return {'season': snapshot['season'], 'retrieved': as_of,
            'source': 'https://www.nba2klab.com/nba2k-player-ratings',
            'creditAnchors': dict(sorted(anchors.items()))}


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('ratings_html', type=Path)
    parser.add_argument('lineup_snapshot', type=Path)
    parser.add_argument('retrieved_date')
    args = parser.parse_args()
    prior = build_prior(args.ratings_html.read_text(), json.loads(args.lineup_snapshot.read_text()), args.retrieved_date)
    print(json.dumps(prior, ensure_ascii=False, separators=(',', ':')))
