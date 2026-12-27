"""Independent row/label audit. Run after build.py, with the same raw folder."""

import csv
import io
import sys
from collections import Counter, defaultdict
from pathlib import Path
from zipfile import ZipFile

from data_source import ROOT, archive


def read_starts(year, folder):
    # Stream file order rather than use the model's sort/group/shift code.
    with ZipFile(archive(str(year), folder)) as z, z.open(f"{year}plays.csv") as f:
        last, numbers = {}, {}
        for r in csv.DictReader(io.TextIOWrapper(f, encoding="latin-1")):
            if r["gametype"] != "regular":
                continue
            game = r["gid"]
            if game in numbers:
                assert numbers[game] + 1 == int(r["pn"])
            numbers[game] = int(r["pn"])
            if r["event"] == "NP" and not r["pitches"].strip("."):
                continue
            prev = last.get(game)
            last[game] = r
            if prev is None:
                continue

            if (
                prev["pa"] == "1"
                and prev["inning"] == r["inning"]
                and prev["top_bot"] == r["top_bot"]
                and r["br1_pre"]
                and not (r["br2_pre"] or r["br3_pre"])
            ):
                yield r


def audit(folder):
    prior = Counter()
    attempts = Counter()
    for year in (2023, 2024, 2025, 2026):
        current, positives = Counter(), Counter()
        if year > 2023:
            with (folder / f"audit-{year}.csv").open(encoding="utf-8") as f:
                rows = {(r["gid"], r["pn"]): r for r in csv.DictReader(f)}
        # Order by actual play date, then update after all games on that date.
        days = defaultdict(list)
        for r in read_starts(year, folder):
            days[r["date"]].append(r)
        live_n, live_k = Counter(), Counter()
        for date in sorted(days):
            for r in days[date]:
                who = r["br1_pre"]
                y = int(r["sb2"] == "1" or r["cs2"] == "1")
                for col in ("br1_pre", "pitcher", "f2"):
                    current[col, r[col]] += 1
                    positives[col, r[col]] += y
                if year == 2023:
                    continue
                row = rows.pop((r["gid"], r["pn"]))
                assert row["pitcher"] == r["pitcher"] and row["f2"] == r["f2"]
                assert row["runner"] == who
                assert row["date"] == date
                for role, prefix in zip(("br1_pre", "pitcher", "f2"), "rpc"):
                    key = (role, r[role])
                    assert int(row[prefix + "0n"]) == prior[key]
                    assert int(row[prefix + "0k"]) == attempts[key]
                    assert int(row[prefix + "1n"]) == live_n[key]
                    assert int(row[prefix + "1k"]) == live_k[key]
                assert int(row["y"]) == y
                assert int(row["outs"]) == int(r["outs_pre"])
                assert row["hand"] == r["pithand"]
                margin = int(r["score_h"]) - int(r["score_v"])
                assert int(row["margin"]) == (
                    margin if r["vis_home"] == "1" else -margin
                )
                assert int(row["inning"]) == int(r["inning"])
            for r in days[date]:
                for role in ("br1_pre", "pitcher", "f2"):
                    key = (role, r[role])
                    live_n[key] += 1
                    live_k[key] += int(r["sb2"] == "1" or r["cs2"] == "1")
        if year > 2023:
            assert not rows
        print(
            year,
            current.total() // 3,
            "starts,",
            positives.total() // 3,
            "recorded attempts",
        )
        prior, attempts = current, positives


if __name__ == "__main__":
    audit(Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "raw")
