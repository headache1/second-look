# Second Look

**Maikel Garcia is on first. Kansas City trails Atlanta by a run. Before the first pitch, would you double-check who covers second?**

Second Look estimates the chance that the runner will try for second on the next recorded play. A **check** means confirming coverage with the infield. The card never calls for a pickoff throw or a pitchout.

**Run it offline.** Download and extract the project, keep the files together and open [index.html](index.html) in a browser. No account, server, API key or build step is needed. All forecasts stay in your browser.

**The information used here was obtained free of charge from and is copyrighted by Retrosheet. Interested parties may contact Retrosheet at "www.retrosheet.org".** [Sources and terms](SOURCES.md) apply to the data. The original code, text and illustration use the [MIT license](LICENSE).

## Make the call

1. Start with **KC @ ATL** on March 27. With one out in the third, Garcia's preseason estimate is 11.9%. The game-day card puts him at **20.1%**, above the 15% threshold. Choose **Extra check** or **Usual routine** to see how the play unfolded.
2. Select **Hide forecast**, then **NYY @ SF**. Make your own call first. This time the preseason card flagged a steal the game-day card missed.
3. Try **TOR @ CWS** to see why the preseason card sometimes stays silent. The runner had 28 chances last season. Two more this season brought him to the minimum of 30.

**Print replay** includes the result if you've revealed it. **Open scout card** lets you change the matchup and compare the actual pitcher with a hypothetical alternative. Use **Print scout card** to take a one-page guide to the dugout.

These five examples include mistakes. The score and outs stay as they were before the play. The marker shows a change of base without measuring the runner's path or speed. The [scorebook](book.js) supplies the score display, hitter and pitch sequence for the replay only. See [Retrosheet's event codes](https://www.retrosheet.org/eventfile.htm).

## Change just the pitcher

Choose **Scout card** and press **Reset**. It's July 1, the score is tied in the seventh inning or later, and there's one out. Elly De La Cruz is alone on first and Patrick Bailey is catching.

With Gavin Williams on the mound, the estimate is **27.5%**. Press **Swap pitchers** to put Slade Cecconi on the mound. The estimate drops to **11.2%**, below the 15% threshold. The preseason card treats both right-handers alike at **31.4%**.

Both pitchers had worked with Bailey before July 1. The matchup is hypothetical. The card doesn't check player availability or tell you what a pitching change would cause.

The **Pocket guide** shows when to check coverage for all three out counts and ten score margins. Move the date back to see what the card knew then. The fourth runner under **Quick picks** has too little history for a call on July 1.

## How often did a reminder line up with an attempt?

The 2025 season was for development, and 2026 was the test. All three use the score, inning, outs and pitcher's throwing hand. The preseason card uses last season's runner history. The second model updates the runner's record through the previous day. The full matchup adds pitcher and catcher histories.

The cards could all score 28,661 situations across 2,429 games. Runners tried for second 2,193 times.

**Same threshold.** At 15%, the preseason card called for 5,277 checks and flagged 1,056 attempts. The game-day card called for 4,703 checks and flagged 1,082 attempts. That's **574 fewer checks and 26 more attempts flagged**. These counts describe one season.

**Same number of checks.** The top 4,703 preseason forecasts, ranked after the season, included 946 attempts. The game-day card flagged **136 more attempts** with the same number of checks (95% interval of 93–172 from resampling whole games).

Each row uses the full model's threshold to set the number of checks. The three middle columns count attempts flagged. The final two columns show the full model's errors. Counts are rounded after averaging ties.

| Threshold | Checks | Preseason | Runner update | Full matchup | Checks without an attempt | Missed attempts |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 10% | 7,891 | 1,386 | 1,415 | 1,484 | 6,407 | 709 |
| 15% | 4,703 | 946 | 1,011 | 1,082 | 3,621 | 1,111 |
| 20% | 2,645 | 613 | 635 | 731 | 1,914 | 1,462 |

Another 5,206 situations qualified as runners reached 30 chances during the season. Those situations are outside the comparison above. Including them, the card issued forecasts for 33,867 of 37,937 situations. It flagged 1,347 of 2,662 attempts with 5,733 checks. The remaining 4,070 situations had too little history for a forecast and included 374 attempts.

A field trial would be needed to find out whether a reminder prevents a steal or saves a run.

[Original test plan](PROTOCOL.md) · [Methods, uncertainty and limits](METHODS.md)

## Reproduce the results

Use CPython 3.12 and Node 24. In the project directory, create and activate a virtual environment. Once you install the dependencies, the bundled snapshot is enough to run the analysis offline.

```sh
python -m pip install -r requirements.txt
python develop.py
python build.py
python test_model.py
node test_js.cjs
```

The build recreates the offline data file and writes three untracked CSVs to `raw/`, one row per opportunity. The Node test reconstructs each player's history for all 37,937 situations, compares the three models with Python wherever they issue forecasts, checks when they decline to make a call and verifies all five replays.

### Check against the original records

This optional run downloads four seasons of play records and the player index to `raw/`. It checks the SHA-256 hashes and rebuilds the snapshot. A separate audit reads the records in date order and checks each player's history before adding that day's results.

```sh
python build.py --source raw
python audit_rows.py
python story.py raw
node test_js.cjs
```

If Retrosheet revises a file, the hash check stops the download-based build. Use the bundled snapshot to reproduce these results and review the revised archive separately.

The story audit compares all five replays with the source records. Use `python story.py raw --write` to regenerate the display file. Keep the HTML, stylesheets, JavaScript, field SVG, copyright notices and font license together.
