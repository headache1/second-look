"""Build a minimal frozen extract, or use the included one offline."""

import gzip
import json
from pathlib import Path

import pandas as pd
from data_source import ROOT, names, plays, starts

KEEP = [
    "date",
    "gid",
    "pn",
    "inning",
    "top_bot",
    "batteam",
    "pitteam",
    "runner",
    "pitcher",
    "f2",
    "margin",
    "outs",
    "hand",
    "sb2",
    "cs2",
    "di",
    "y",
    "swap",
    "event",
]
YEARS = (2023, 2024, 2025, 2026)
SNAP = ROOT / "snapshot"


def collect(folder=None, years=YEARS):
    if folder is None:
        seasons = [pd.read_csv(SNAP / f"{year}.csv.gz") for year in years]
        return seasons, json.loads((SNAP / "names.json").read_text(encoding="utf-8"))

    folder = Path(folder)
    seasons = []
    for year in years:
        data = starts(plays(year, folder))[KEEP].copy()
        # Keep only the marker we audit. All other raw play text is unnecessary.
        data["event"] = data.event.where(data.event.eq("NP"), "play")
        seasons.append(data)
    labels = names(folder)
    ids = set().union(
        *(set(df[col]) for df in seasons[-2:] for col in ["runner", "pitcher", "f2"])
    )
    display = {r: labels[r] for r in sorted(ids)}
    return seasons, display


def save(seasons, display):
    SNAP.mkdir(exist_ok=True)
    for year, data in zip(YEARS, seasons):
        csv = data.to_csv(index=False, lineterminator="\n").encode("utf-8")
        (SNAP / f"{year}.csv.gz").write_bytes(gzip.compress(csv, mtime=0))
    (SNAP / "names.json").write_text(
        json.dumps(display, sort_keys=True), encoding="utf-8"
    )
