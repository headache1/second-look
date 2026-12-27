"""Small offline tests, including a hostile in-season outcome edit."""

import unittest

import numpy as np
import pandas as pd
from data_source import profile, starts
from evaluate import at_budget, paired_interval
from rolling import features, prepare


def fixture():
    return pd.DataFrame(
        {
            "gid": ["A"] * 5 + ["B"] * 2,
            "pn": [1, 2, 3, 4, 5, 1, 2],
            "date": 20240401,
            "event": "K",
            "pitches": "C",
            "inning": 1,
            "top_bot": [0, 0, 0, 0, 1, 0, 0],
            "vis_home": 0,
            "pa": [1, 0, 1, 1, 1, 1, 1],
            "br1_pre": "r",
            "br2_pre": [None] * 6 + ["x"],
            "br3_pre": None,
            "score_v": 0,
            "score_h": 1,
            "pithand": "R",
            "outs_pre": 1,
            "sb2": [0, 1, 0, 0, 0, 0, 0],
            "cs2": [0, 0, 0, 1, 0, 0, 0],
        }
    )


class Check(unittest.TestCase):
    def test_day_is_exclusive(self):
        day = starts(fixture()).assign(pitcher="p", f2="c")
        old = day.assign(date=20230401, y=[0, 1])
        current = pd.concat(
            [day, day.assign(gid="B"), day.assign(date=20240402)], ignore_index=True
        )
        before = prepare(old, current)
        changed = prepare(old, current.assign(y=0))
        for role in "rpc":
            self.assertEqual(before[role + "1k"].tolist(), [0, 0, 0, 0, 4, 4])
            self.assertEqual(changed[role + "1k"].sum(), 0)
        np.testing.assert_array_equal(
            features(before, "battery")[:4], features(changed, "battery")[:4]
        )

    def test_first_supported_day(self):
        day = starts(fixture()).assign(pitcher="rookie", f2="rookieC")
        old = pd.concat([day] * 14, ignore_index=True).assign(
            date=20230401, pitcher="old", f2="oldC", y=[1, 0] * 14
        )
        a = prepare(old, pd.concat([day, day.assign(date=20240402)], ignore_index=True))
        self.assertEqual(a.supported.tolist(), [False, False, True, True])
        self.assertEqual(a.p0n.sum(), 0)
        self.assertTrue(np.isfinite(features(a, "battery")).all())
        with self.assertRaises(ValueError):
            prepare(old.assign(y=1), day)

    def test_substitution_and_home(self):
        d = fixture()
        d.loc[1, ["event", "pitches", "sb2"]] = ["NP", ".", 0]
        d.loc[2, ["br1_pre", "vis_home"]] = ["pinch", 1]
        self.assertEqual(starts(d).iloc[0].runner, "pinch")
        self.assertEqual(starts(d).iloc[0].margin, 1)
        d.loc[1, "pitches"] = "CB"
        self.assertEqual(starts(d).iloc[0].runner, "r")

    def test_boundaries(self):
        x = starts(fixture())
        self.assertEqual(list(x.pn), [2, 4])
        self.assertEqual(list(x.y), [1, 1])
        self.assertEqual(list(x.margin), [-1, -1])

    def test_history_locked(self):
        x = starts(fixture())
        old = x.assign(date=20230401)
        a = profile(old, x)[0]
        b = profile(old, x.assign(y=0))[0]
        self.assertTrue(a[["n", "k"]].equals(b[["n", "k"]]))
        self.assertEqual(a.k.tolist(), [2, 2])
        with self.assertRaises(AssertionError):
            profile(x, x)

    def test_ties(self):
        p, y = np.array([0.7, 0.1, 0.1, 0.1]), np.array([1, 0, 0, 1])
        self.assertAlmostEqual(at_budget(p, y, 2), 1 + 1 / 3)
        self.assertEqual(at_budget(p, y, 0), 0)
        self.assertEqual(at_budget(p, y, 4), 2)

    def test_blocks(self):
        self.assertEqual(paired_interval(np.zeros(3), [1, 1, 2]), [0, 0])


if __name__ == "__main__":
    unittest.main()
