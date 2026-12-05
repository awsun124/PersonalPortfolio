"""Build player priors from a season of regular-season ESPN box scores."""
import argparse
from collections import defaultdict
import csv
import json

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('csv_path')
    parser.add_argument('season_end', type=int)
    args = parser.parse_args()
    totals = defaultdict(lambda: [0] * 10)
    fields = ('minutes', 'points', 'field_goals_attempted', 'free_throws_attempted',
              'rebounds', 'assists', 'turnovers', 'steals', 'blocks')
    with open(args.csv_path, newline='') as stream:
        for row in csv.DictReader(stream):
            if row['season'] != str(args.season_end) or row['season_type'] != '2':
                continue
            if row['did_not_play'] == 'true' or float(row['minutes'] or 0) <= 0:
                continue
            total = totals['espn:' + row['athlete_id']]
            total[0] += 1
            for i, field in enumerate(fields, start=1):
                total[i] += float(row[field])
    players = {pid: stats for pid, stats in sorted(totals.items()) if stats[0] >= 10 and stats[1] >= 180}
    print(json.dumps(dict(seasonEnd=args.season_end, fields=['games', *fields], players=players), separators=(',', ':')))

if __name__ == '__main__':
    main()
