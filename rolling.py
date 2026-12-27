"""Tomorrow's game can use today's opportunities. Today's second game cannot."""

import numpy as np
from data_source import profile
from model import design
from scipy.special import logit
from sklearn.linear_model import LogisticRegression

ROLES = ("runner", "pitcher", "f2")
MINIMUM = 30


def prepare(previous, current):
    x, _, league = profile(previous, current)
    if not 0 < league < 1:
        raise ValueError("History must include both attempts and non-attempts")
    x["league"] = league
    for role, prefix in zip(ROLES, ("r", "p", "c")):
        assert not x[role].isna().any()
        old = previous.groupby(role).y.agg(n="size", k="sum")
        daily = current.groupby([role, "date"], sort=True).y.agg(n="size", k="sum")
        # Subtract the whole day's sum, including all doubleheader games.
        prior = daily.groupby(level=0).cumsum() - daily
        x = x.join(old.add_prefix(prefix + "0"), on=role, validate="m:1")
        x = x.join(prior.add_prefix(prefix + "1"), on=[role, "date"], validate="m:1")
        for suffix in ["0n", "0k", "1n", "1k"]:
            col = prefix + suffix
            x[col] = x[col].fillna(0).astype(int)
    assert x.n.equals(x.r0n) and x.k.equals(x.r0k)
    x["supported"] = x.n + x.r1n >= MINIMUM
    return x


def rate(x, role, weight, strength):
    n = weight * x[role + "0n"] + x[role + "1n"]
    k = weight * x[role + "0k"] + x[role + "1k"]
    # Center on the preceding year's league log odds. Empty history = zero offset.
    return logit((k + strength * x.league) / (n + strength)) - logit(x.league)


def features(x, variant):
    game = design(x, x.league)
    if variant == "frozen":
        return game
    runner = rate(x, "r", 0.45, 10)
    a = [runner, np.log1p(x.n + x.r1n), game[:, 2:]]
    if variant == "battery":
        a += [rate(x, "p", 0.65, 45), rate(x, "c", 0.65, 90)]
    return np.column_stack(a)


def train(data, variant):
    eligible = data.n.ge(MINIMUM) if variant == "frozen" else data.supported
    x = data.loc[eligible]
    clf = LogisticRegression(alpha=1, solver="lbfgs", tol=1e-10, max_iter=1000)
    clf.fit(features(x, variant), x.y)
    assert clf.n_iter_[0] < clf.max_iter
    return clf


def predict(train_rows, test_rows):
    assert train_rows.date.max() < test_rows.date.min()
    models = {}
    for key in ("frozen", "runner_update", "battery"):
        models[key] = train(train_rows, key)
        test_rows[key] = models[key].predict_proba(features(test_rows, key))[:, 1]
    return models
