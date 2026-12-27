"""Pre-holdout comparison. Does not load 2026 plays."""

import sys
from pathlib import Path

from evaluate import at_budget
from rolling import predict, prepare
from sklearn.metrics import average_precision_score, brier_score_loss
from snapshot import collect
from threadpoolctl import threadpool_limits


def check(folder):
    (a, b, c), _ = collect(folder, (2023, 2024, 2025))
    train, dev = prepare(a, b), prepare(b, c)
    models = predict(train, dev)
    common = dev[dev.n >= 30]
    count = int((common.battery >= 0.15).sum())
    for name in models:
        p = common[name]
        print(
            name,
            "Brier",
            brier_score_loss(common.y, p),
            "AP",
            average_precision_score(common.y, p),
            "caught at",
            count,
            at_budget(p.to_numpy(), common.y.to_numpy(), count),
        )
    print("all supported", dev.supported.sum())
    print("coefficients", models["battery"].coef_[0])


if __name__ == "__main__":
    with threadpool_limits(limits=1):
        check(Path(sys.argv[1]) if len(sys.argv) > 1 else None)
