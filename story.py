"""Release only display facts for the five selected plays. Never imported by fitting."""

import csv
import io
import json
import sys
from pathlib import Path
from zipfile import ZipFile

from data_source import ROOT, archive, names


def extract(folder):
    replays = json.loads((ROOT / "data.js").read_text(encoding="utf-8")[11:-2])[
        "replays"
    ]
    lookup = {(e["gid"], e["pn"]): e for e in replays}
    labels = names(folder)
    cards = {}
    with ZipFile(archive("2026", folder)) as z, z.open("2026plays.csv") as f:
        for row in csv.DictReader(io.TextIOWrapper(f, encoding="latin-1")):
            key = row["gid"], int(row["pn"])
            if key not in lookup:
                continue
            e = lookup[key]
            assert row["br1_pre"] == e["runner"]
            assert row["pitcher"] == e["pitcher"] and row["f2"] == e["f2"]
            assert int(row["date"]) == e["date"]
            home, away = int(row["score_h"]), int(row["score_v"])
            assert e["margin"] == (home - away if e["top_bot"] else away - home)
            for stat in ("sb2", "cs2", "di"):
                assert e[stat] == int(row[stat])
            cards["/".join(map(str, key))] = {
                "away": away,
                "home": home,
                "batter": labels[row["batter"]],
                "pitches": row["pitches"],
                "event": row["event"],
            }
    assert len(cards) == len(replays) == 5
    return "const BOOK=" + json.dumps(cards, sort_keys=True, indent=2) + ";\n"


if __name__ == "__main__":
    s = extract(Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "raw")
    if "--write" in sys.argv:
        (ROOT / "book.js").write_text(s, encoding="utf-8", newline="\n")
    else:
        assert s == (ROOT / "book.js").read_text(encoding="utf-8")
    print("All five scorebook records verified.")
