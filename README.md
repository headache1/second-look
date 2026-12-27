# Second Look · the catcher’s game-day card

**Kansas City is down a run. Maikel Garcia is on first. Should the catcher confirm who covers second?** Open [index.html](index.html) after extracting the project. Keep the files together. It works offline without a server, API, account or build step.

**The information used here was obtained free of charge from and is copyrighted by Retrosheet. Interested parties may contact Retrosheet at "www.retrosheet.org".** [Sources and terms](SOURCES.md) apply to the data. The original code, text and illustration use the [MIT license](LICENSE).

## A 30-second tour

1. Open **KC @ ATL**. With one out in the third on March 27, the preseason card estimated 11.9%. The full matchup estimated **20.1%**. Only the second forecast crosses the default 15% line. Choose a call to reveal the recorded sequence. Use **Hide forecast** before the next play to try a blind read.
2. See **NYY @ SF** for the reverse. The preseason card flagged a steal that the new card missed. **TOR @ CWS** shows how a runner became eligible once he reached 30 starts.
3. **Print replay** prints the visible decision and season evidence. Reveal first to include the result. **Open scout card** carries the real situation into an editable scenario. The second pitcher is a hypothetical comparison. **Print scout card** produces a separate pocket guide.

The five plays are deliberately selected examples, including errors. The score and outs are shown as they were **before** the play. A moving marker illustrates the recorded change of base, without claiming a measured path or speed. The [scorebook](book.js) adds the score, hitter and pitch sequence for display only. See [Retrosheet's event codes](https://www.retrosheet.org/eventfile.htm).

## Try a hypothetical matchup

Choose **Scout card** and press **Reset** to load July 1.

1. Elly De La Cruz is alone on first. One out, tie game, seventh inning or later. With Gavin Williams pitching and Patrick Bailey catching, the card estimates **27.5%** for an attempt at second. Confirm coverage before the new hitter starts.
2. Press **Swap pitchers**. With Slade Cecconi pitching, the estimate drops to **11.2%**. At a 15% check line the catcher stays with the usual routine. Both pitchers throw right-handed. A card based on last season’s runner profile and game state gives them both **31.4%**.
3. Inspect the **Pocket guide**. It covers all three out counts across ten score categories. Change the date to see what was available earlier in the season. Print a one-page plan. Choose the fourth quick pick to see a pass for insufficient history.

Both pitchers appeared with Bailey before July 1. This what-if example does not assert that the exact situation occurred. The estimates cannot identify the effect of replacing a pitcher. The tool does not verify lineups or player availability.

## What the next season showed

We used 2025 for development and left 2026 for a forward test. All models see score, inning, outs and throwing hand. The preseason card uses the previous season’s runner profile. The middle version also updates the runner through yesterday. The final version adds pitcher and catcher histories.

**Common sample** · 28,661 starts, 2,193 recorded attempts, 2,429 games. Each row gives all three methods the same number of checks by retrospectively ranking the earlier models. Ties are averaged and counts rounded.

| Check line | Checks | Preseason hits | Runner update | Full matchup | Quiet checks | Misses |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 10% | 7,891 | 1,386 | 1,415 | 1,484 | 6,407 | 709 |
| 15% | 4,703 | 946 | 1,011 | 1,082 | 3,621 | 1,111 |
| 20% | 2,645 | 613 | 635 | 731 | 1,914 | 1,462 |

At 15%, the full matchup found **136 more attempts** than the preseason ranking, about 93–172 more in a paired game bootstrap. At the same probability line without matching workload, the preseason card called 5,277 checks and flagged 1,056 attempts. The new card issued **574 fewer checks and flagged 26 more attempts**. This second comparison is descriptive.

**Expanded coverage** · 5,206 additional starts became scorable after runners reached 30 opportunities. Including them, the card covered 33,867 of 37,937 starts and flagged 1,347 of 2,662 attempts with 5,733 checks. It passed on 4,070 starts containing 374 attempts. The equal-workload gain above excludes all newly covered starts.

A check is a coverage reminder. No pitchout, throw, prevented steal or win is implied. See [test plan](PROTOCOL.md) and [model, uncertainty and limits](METHODS.md).

## Reproduce

From this directory use CPython 3.12 and Node 24. Create and activate a virtual environment, then run the commands below. The frozen build only needs the included snapshot once dependencies are installed.

```sh
python -m pip install -r requirements.txt
python develop.py
python build.py
python test_model.py
node test_js.cjs
```

The build regenerates the offline data file and three untracked row-level CSVs in `raw/`. The Node test reconstructs real daily histories for all 37,937 starts, compares the three forecasts where supported, checks the passes and verifies five replays.

To reproduce from original records instead, run these optional commands. They download the four annual play archives and player index into `raw/`, verify SHA-256 digests and reconstruct the snapshot. The audit separately streams the scorebook and verifies each history before updating it.

```sh
python build.py --source raw
python audit_rows.py
python story.py raw
node test_js.cjs
```

If Retrosheet publishes a correction, the pinned source build stops on a hash change. Use the included snapshot for replication and review any new archive separately. The story audit checks the five replay records against the source. Use `python story.py raw --write` to regenerate the display file. Keep the HTML, stylesheets, JS files, field SVG, copyright notices and bundled font license together. No prediction leaves the browser.
