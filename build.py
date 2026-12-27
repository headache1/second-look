"""Recreate model, profiles, examples, scores and audit tables."""

import argparse
import base64
import itertools
import json
from pathlib import Path

import numpy as np
import pandas as pd
from data_source import ROOT
from evaluate import at_budget, paired_interval, stats
from model import coefficients
from rolling import MINIMUM, ROLES, predict, prepare
from sklearn.metrics import average_precision_score, brier_score_loss
from snapshot import collect, save
from threadpoolctl import threadpool_limits


def profiles(old, test, names):
    """Compact daily increments for the browser. Each entry is [day, n, k]."""
    result = {}
    for key in ROLES:
        ids = sorted(set(old[key]) | set(test[key]))
        records = {i: [names[i], 0, 0, "", ""] for i in ids}
        if key == "pitcher":
            for frame in (old, test):
                for pid, hand in frame.groupby(key).hand.first().items():
                    records[pid][4] = records[pid][4] or hand
        for i, n, k in old.groupby(key).y.agg(["size", "sum"]).itertuples():
            records[i][1:3] = [n, k]
        daily = test.groupby([key, "date"]).y.agg(["size", "sum"]).reset_index()
        daily["day"] = (
            pd.to_datetime(daily.date.astype(str)) - pd.Timestamp("2026-03-25")
        ).dt.days
        assert daily.day.between(0, 255).all() and daily["size"].max() < 256
        for i, d in daily.groupby(key):
            payload = d[["day", "size", "sum"]].to_numpy(dtype=np.uint8).tobytes()
            records[i][3] = base64.b64encode(payload).decode()
        result[key] = records
    return result


def summary(tr, test):
    common = test.loc[test.n.ge(MINIMUM)].copy()
    common["base"], common["context"] = common.frozen, common.battery
    supported = test[test.supported].copy()
    extra = supported[supported.n.lt(MINIMUM)]
    metrics = stats(common, float(tr.loc[tr.n.ge(MINIMUM), "y"].mean()))
    metrics.update(
        total=len(test),
        allAttempts=int(test.y.sum()),
        supported=len(supported),
        supportedY=int(supported.y.sum()),
        new=len(extra),
        newY=int(extra.y.sum()),
        allTraining=len(tr),
        training=int(tr.supported.sum()),
        oldTraining=int(tr.n.ge(MINIMUM).sum()),
    )
    for name, x in [("added", extra), ("overall", supported)]:
        metrics[name] = {
            "brier": brier_score_loss(x.y, x.battery),
            "ap": average_precision_score(x.y, x.battery),
        }
        for t in (10, 15, 20):
            alert = x.battery.ge(t / 100)
            metrics[name][t] = [int(alert.sum()), int(x.y[alert].sum())]
    metrics["allBands"] = []
    for lo, hi in zip([0, 5, 10, 15, 20, 30], [5, 10, 15, 20, 30, 100]):
        x = supported[(supported.battery >= lo / 100) & (supported.battery < hi / 100)]
        if len(x):
            metrics["allBands"].append(
                [lo, hi, len(x), float(x.battery.mean()), int(x.y.sum())]
            )
    for t, a in metrics["alarms"].items():
        a["runnerUpdate"] = at_budget(
            common.runner_update.to_numpy(), common.y.to_numpy(), a["n"]
        )
    metrics["midBrier"] = brier_score_loss(common.y, common.runner_update)
    metrics["midAP"] = average_precision_score(common.y, common.runner_update)
    diff = (common.battery - common.y) ** 2 - (common.runner_update - common.y) ** 2
    metrics["batteryCI"] = paired_interval(diff.to_numpy(), common.gid)
    return metrics


def examples(test):
    eligible = test[test.supported]
    take = eligible.battery.ge(0.15)
    old = eligible.frozen.ge(0.15)
    both = eligible.n.ge(MINIMUM)
    # Purposefully include mistakes. Never use these choices to estimate accuracy.
    masks = [
        both & take & ~old & eligible.sb2.eq(1),
        both & take & eligible.y.eq(0),
        both & ~take & eligible.y.eq(1),
        ~both & take & eligible.cs2.eq(1),
        eligible.di.eq(1),
    ]
    fields = [
        "gid",
        "pn",
        "date",
        "top_bot",
        "inning",
        "hand",
        "margin",
        "outs",
        "batteam",
        "pitteam",
        "runner",
        "pitcher",
        "f2",
        "sb2",
        "cs2",
        "di",
        "y",
    ]
    return [eligible.loc[m, fields].iloc[0].to_dict() for m in masks]


def build(folder):
    seasons, names = collect(folder)
    _a, _b, c, d = seasons
    rows = [prepare(old, new) for old, new in itertools.pairwise(seasons)]
    tr = pd.concat(rows[:2], ignore_index=True)
    test = rows[2]
    models = predict(tr, test)
    metrics = summary(tr, test)
    package = {
        "minimum": MINIMUM,
        "league": float(c.y.mean()),
        "results": metrics,
        "weights": {k: coefficients(v) for k, v in models.items()},
        "replays": examples(test),
        "profiles": profiles(c, d, names),
    }
    if folder is not None:
        save(seasons, names)
    out = folder or ROOT / "raw"
    out.mkdir(parents=True, exist_ok=True)
    for year, frame in zip([2024, 2025, 2026], rows):
        frame.to_csv(out / f"audit-{year}.csv", index=False)
    print(json.dumps(metrics, indent=2))
    text = (
        "const DATA="
        + json.dumps(package, separators=(",", ":"), allow_nan=False)
        + ";\n"
    )
    (ROOT / "data.js").write_text(text, encoding="utf-8", newline="\n")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument(
        "--source",
        type=Path,
        help="Download/check source archives and rebuild snapshot",
    )
    with threadpool_limits(limits=1):
        build(parser.parse_args().source)
