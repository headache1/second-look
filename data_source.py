"""Download from Retrosheet only. Never silently mix archive revisions."""

import hashlib
from pathlib import Path
from urllib.request import urlopen
from zipfile import ZipFile

import pandas as pd

ROOT = Path(__file__).resolve().parent
HASH = {
    "2026": "b571d5e4e60a11196784dec66f48c4378d6fab89f5ddbfba65cd49adb686f157",
    "2023": "c6483fca061d9d4a7c22e7cf133fd07c787cb25687db04d77382b3f462c5d143",
    "2024": "2f99c93773ec76751016600ebbed3200465afbada96fa71245c28f0658ec05c0",
    "2025": "9f70525d5f6ccf5f18d9fe3705299ed6a96a1d8ace27ac9c1b8cde995bf67b92",
    "biodata": "d847f33ea87f2fdd5630583f24bc24c4e76feceb85fbdd16d3459dfb171460a2",
}


def archive(key, folder):
    path = folder / (key + ".zip")
    if not path.exists():
        folder.mkdir(parents=True, exist_ok=True)
        source = "biodata.zip" if key == "biodata" else f"plays/{key}plays.zip"
        with urlopen(
            "https://www.retrosheet.org/downloads/" + source, timeout=120
        ) as response:
            data = response.read()
        if not data.startswith(b"PK"):
            raise ValueError("Expected a ZIP archive")
        path.write_bytes(data)
    digest = hashlib.sha256(path.read_bytes()).hexdigest()
    if digest != HASH[key]:
        raise ValueError(
            f"Retrosheet revision changed for {key}: {digest}. See README."
        )
    return path


def names(folder):
    with ZipFile(archive("biodata", folder)) as z:
        df = pd.read_csv(
            z.open("biofile0.csv"),
            encoding="latin-1",
            usecols=["id", "usename", "lastname"],
        )
    return dict(zip(df.id, df.usename.fillna("") + " " + df.lastname))


def plays(year, folder):
    fields = [
        "gid",
        "pn",
        "gametype",
        "date",
        "inning",
        "top_bot",
        "vis_home",
        "score_v",
        "score_h",
        "pitcher",
        "f2",
        "pithand",
        "pa",
        "br1_pre",
        "br2_pre",
        "br3_pre",
        "outs_pre",
        "sb2",
        "cs2",
        "di",
        "pitches",
        "event",
        "batteam",
        "pitteam",
    ]
    df = pd.read_csv(archive(str(year), folder), usecols=fields, encoding="latin-1")
    df = (
        df.loc[df.gametype == "regular"]
        .sort_values(["gid", "pn"])
        .reset_index(drop=True)
    )
    assert not df.duplicated(["gid", "pn"]).any()
    assert df.groupby("gid").pn.diff().dropna().eq(1).all()
    assert (df.date // 10000 == year).all()
    return df


def starts(df):
    # Ignore administrative markers only before any action.
    admin = df.event.eq("NP") & df.pitches.fillna("").str.fullmatch(r"[.]*")
    df = df.loc[~admin].copy()
    df["swap"] = df.pn.diff().gt(1).astype(int)
    same_half = (
        df[["gid", "inning", "top_bot"]]
        .eq(df[["gid", "inning", "top_bot"]].shift())
        .all(axis=1)
    )
    keep = (
        df.pa.shift().eq(1)
        & same_half
        & df.br1_pre.notna()
        & df.br2_pre.isna()
        & df.br3_pre.isna()
    )
    x = df.loc[keep].copy()
    assert x.pithand.isin(["L", "R"]).all()
    assert x.outs_pre.isin([0, 1, 2]).all()
    x["runner"] = x.br1_pre
    x["hand"] = x.pithand
    x["outs"] = x.outs_pre
    x["margin"] = (x.score_v - x.score_h) * (1 - 2 * x.vis_home)
    x["y"] = (x.sb2.eq(1) | x.cs2.eq(1)).astype(int)
    return x.sort_values(["date", "gid", "pn"]).reset_index(drop=True)


def profile(previous, current):
    assert previous.date.max() < current.date.min()
    stats = previous.groupby("runner").y.agg(n="size", k="sum")
    x = current.join(stats, on="runner", validate="many_to_one")
    x[["n", "k"]] = x[["n", "k"]].fillna(0).astype(int)
    return x, stats, float(previous.y.mean())
