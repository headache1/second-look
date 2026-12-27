"""Fixed comparisons. The offline budget ranking never enters the signal."""

import numpy as np
from sklearn.metrics import average_precision_score, brier_score_loss


def paired_interval(loss_delta, groups):
    _, ids = np.unique(groups, return_inverse=True)
    size = np.bincount(ids)
    total = np.bincount(ids, weights=loss_delta)
    rng = np.random.default_rng(510)
    samples = []
    for _ in range(20):
        draw = rng.integers(0, len(size), (100, len(size)))
        samples.extend(total[draw].sum(1) / size[draw].sum(1))
    return np.quantile(samples, [0.025, 0.975]).tolist()


def at_budget(scores, y, count):
    """Average over arbitrary tie breaks at rank count, without using labels to rank."""
    if not count:
        return 0.0
    cutoff = np.partition(scores, -count)[-count]
    above, tied = scores > cutoff, scores == cutoff
    fraction = (count - above.sum()) / tied.sum()
    return float(y[above].sum() + y[tied].sum() * fraction)


def extra_hits(data, threshold=0.15):
    """Exploratory paired game bootstrap. Recompute the reference cutoff each draw."""
    # Collapse tied preseason scores. Each start inherits its game's draw count.
    _, bins = np.unique(data.base, return_inverse=True)
    _, gid = np.unique(data.gid, return_inverse=True)
    y = data.y.to_numpy()
    signal = (data.context.to_numpy() >= threshold).astype(int)
    rng = np.random.default_rng(510)
    gains = []
    for _ in range(2000):
        size = gid.max() + 1
        weights = np.bincount(rng.integers(0, size, size), minlength=size)[gid]
        count = (weights * signal).sum()
        freq = np.bincount(bins, weights=weights)[::-1]
        hits = np.bincount(bins, weights=weights * y)[::-1]
        before = freq.cumsum() - freq
        frac = np.clip((count - before) / np.maximum(freq, 1), 0, 1)
        gains.append(float((weights * signal * y).sum() - frac @ hits))
    return np.quantile(gains, [0.025, 0.975]).tolist()


def stats(data, train_rate):
    y, p, base = (data[col].to_numpy() for col in ("y", "context", "base"))
    delta = (y - p) ** 2 - (y - base) ** 2
    alarms = {}
    for t in (10, 15, 20):
        alert = p >= t / 100
        n = int(alert.sum())
        alarms[t] = {
            "n": n,
            "hits": int(y[alert].sum()),
            "same": at_budget(base, y, n),
            "runnerN": int((base >= t / 100).sum()),
            "runnerHits": int(y[base >= t / 100].sum()),
        }
    bands = []
    for low, high in zip([0, 5, 10, 15, 20, 30], [5, 10, 15, 20, 30, 100]):
        row = (p >= low / 100) & (p < high / 100)
        if row.any():
            bands.append(
                [low, high, int(row.sum()), float(p[row].mean()), int(y[row].sum())]
            )
    return {
        "n": len(y),
        "attempts": int(y.sum()),
        "games": int(data.gid.nunique()),
        "runners": int(data.runner.nunique()),
        "alarms": alarms,
        "bands": bands,
        "brier": [
            brier_score_loss(y, score)
            for score in (np.full(len(y), train_rate), base, p)
        ],
        "ap": [average_precision_score(y, score) for score in (base, p)],
        "delta": float(delta.mean()),
        "gameCI": paired_interval(delta, data.gid),
        "runnerCI": paired_interval(delta, data.runner),
        "excludingNP": float(
            delta[(data.event.ne("NP") & data.swap.eq(0)).to_numpy()].mean()
        ),
        "swaps": int(data.swap.sum()),
        "swapY": int(data.loc[data.swap.eq(1), "y"].sum()),
        "npCount": int(data.event.eq("NP").sum()),
        "extraCI": extra_hits(data),
    }
