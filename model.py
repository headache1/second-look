"""Same prior and fit budget for both competitors."""

import numpy as np
from scipy.special import logit


def design(data, league):
    r = (data.k + 20 * league) / (data.n + 20)
    columns = [logit(r), np.log1p(data.n)]
    late = data.inning >= 7
    score = data.margin.clip(-3, 6)
    columns.extend([data.hand == "L", data.outs == 1, data.outs == 2, late])
    for i in [-3, -2, -1, 1, 2, 3, 4, 5, 6]:
        columns.extend([score == i, (score == i) & late])
    return np.column_stack(columns).astype(float)


def coefficients(clf):
    return [float(clf.intercept_[0]), *clf.coef_[0].tolist()]
