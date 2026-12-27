# How Second Look estimates a steal attempt

## What counts as an attempt?

A new hitter steps in with a runner on first and nobody else on base. The catcher has to decide whether to confirm who covers second before the first pitch. The forecast covers the first play that Retrosheet records for that hitter. One play can span several pitches.

A stolen base at second (SB2) or a runner caught stealing second (CS2) counts as an attempt. That includes a pickoff if the scorer records CS2. Defensive indifference counts as no attempt. If a different play comes first, a later steal falls outside the forecast. The outcome depends on what happened against the defense on the field. The record can't tell us what the runner intended.

### Where does a play begin?

The preceding play must complete a plate appearance in the same half inning. A substitution can leave a “no play” (NP) entry between hitters. If the pitch string is empty or contains only dots, the code skips that entry and uses the runner on first when play begins. An NP after pitches closes the window. Players who enter later can't affect the forecast.

That distinction recovered 46 attempts in 2023. In the 2026 comparison, excluding 110 starts that followed administrative markers and two retained NP records left the Brier score difference at −0.00195.

## What the card knew on game day

| Season | Eligible starts | Attempts | Purpose in this revision |
| --- | ---: | ---: | --- |
| 2023 | 37,588 | 2,996 | Initial profiles |
| 2024 | 37,223 | 3,126 | Training |
| 2025 | 37,309 | 3,136 | Development, then training |
| 2026 | 37,937 | 3,036 | Forward test |

An earlier version used 2025 as its test season. For this revision, 2025 became development data. The [protocol](PROTOCOL.md) sets aside 2026 for testing. The fitted coefficients stay fixed throughout the test. A play in March can update a player's record for April without retraining the model.

For each runner, pitcher and catcher, the code combines last season's totals with this season's counts through the previous day. It groups plays by player ID and actual play date, then subtracts the entire day's counts from each running total. Even the second game of a doubleheader excludes the first game's results. One game in the 2026 archive resumed on a later date, so the play date matters. A separate CSV audit checks every row for a date before it updates any counts.

The browser's player list is a historical index. It doesn't say who was available that day. Each profile stores the previous season's counts and three bytes per active day (days since March 25, starts, attempts). The browser reads only entries before the selected date. Player IDs link the records. Names appear only on screen. The test uses the pitcher's recorded throwing hand and checks it against the browser on every row.

Later scoring corrections may appear in the data. These forecasts reconstruct what had happened by game day, with no guarantee that every record appeared in exactly that form at the time.

## How the three models differ

All three use L2-regularized logistic regression. They account for outs, the pitcher's throwing hand and the batting team's score margin. The model groups deficits of three runs or more together and leads of six runs or more together. Each non-tied score category can have a different effect from the seventh inning on. The reference situation is a tie game before the seventh, with no outs and a right-handed pitcher.

The preseason card needs 30 chances for the runner in the previous season alone. Both models that update daily count chances from last season and earlier days this season toward the same minimum.

* **Preseason** keeps the original model design and refits its coefficients. Its runner features are logit((k₀ + 20q) / (n₀ + 20)) and log(1 + n₀). Here q is last season's league attempt rate, k counts attempts and n counts chances. Subscript 0 refers to last season.
* **Runner update** uses log(1 + n₀ + n₁) and a centered log-odds feature for the runner. Subscript 1 denotes earlier days this season.
* **Full matchup** adds two centered features for pitcher and catcher. Each player's counts cover every eligible play in that role, so they also reflect the opponents and situations that player faced.

For each role, the model uses the following log odds relative to the league.

`logit((w k₀ + k₁ + s q) / (w n₀ + n₁ + s)) − logit(q)`

Here w sets the weight of last season's records and s adds chances at the league rate. The pairs (w, s) are (0.45, 10) for the runner, (0.65, 45) for the pitcher and (0.65, 90) for the catcher. The larger values of s for defenders pull their estimates closer to the league rate. A defender with no history contributes zero. Only real chances count toward the runner's minimum of 30.

The league comparison on the card sets both defensive terms to zero. It keeps the same runner, throwing hand and game situation.

### Fitting the models

The preseason model had 58,201 training rows. The two daily models shared 67,133 training rows because more runners qualified during the season. The main comparison therefore covers the whole system, including who qualifies. Comparing the two daily models gives a closer look at what pitcher and catcher histories add.

Each model was fit once with scikit-learn's L-BFGS solver, alpha 1, no class weights, tolerance 1e−10, a limit of 1,000 iterations and one numerical thread. The run used CPython 3.12.13 on Windows x64 with an Intel Core Ultra 7 270K Plus and 32 GiB of RAM. See requirements.txt for exact package versions.

## How the forecasts held up in 2026

The Brier score averages the squared difference between a forecast and the outcome (1 for an attempt, 0 otherwise). Lower is better. Always predicting the training sample's attempt rate gave a Brier score of 0.07067 on the 28,661 situations all three models could score. Average precision measures how well a model ranks attempts across thresholds. Higher is better.

| Model | Brier | Average precision |
| --- | ---: | ---: |
| Preseason | 0.06593 | 0.1979 |
| Runner update | 0.06535 | 0.2065 |
| Full matchup | 0.06396 | 0.2393 |

### How much did the error change?

The primary comparison paired the full model and the preseason card on each play. The mean Brier difference was −0.00197, a 2.99% reduction. The 95% interval was [−0.00237, −0.00160]. Against the runner update alone, the full model's difference was −0.00139 [−0.00172, −0.00107]. That second comparison was exploratory.

For each of 2,000 draws, the bootstrap sampled 2,429 whole games with replacement (seed 510), summed the paired differences and divided by the number of sampled starts. The intervals use the 2.5th and 97.5th percentiles. Resampling 354 runners instead of games gave [−0.00250, −0.00146] for the primary comparison. These calculations keep the fitted models fixed. They address game and runner clustering separately and don't capture variation across seasons.

### How many checks would the catcher make?

At 15%, the full model flagged 49.3% of attempts in the common sample. Of all its alerts, 23.0% coincided with an attempt. Applying the same cutoff to both cards gave the game-day card 574 fewer alerts and 26 more attempts flagged. See the [README](README.md) for the counts.

For a second comparison, each earlier model gets the same number of checks as the full model. The earlier forecasts are ranked after the season. If several tie at the cutoff, the calculation averages over the possible tie breaks. Each bootstrap draw recalculates the number of checks and the preseason cutoff. The gain of 136 attempts comes from this retrospective ranking. The game-day card itself only needs the chosen threshold.

Across all situations the full model could score, its Brier score was 0.06506. In the highest band (30% or more), forecasts averaged 37.8% and runners tried for second 374 times in 1,039 chances (36.0%). The gap varies by band. Treat calls near a threshold as close decisions. Daily updates expanded coverage from 75.5% to 89.3%. The card still had too little history to score 374 attempts.

## What did the player histories add?

In the first three replays, none of the runners, pitchers or catchers had an earlier opportunity that season. Those plays alone can’t show what daily updates add. Both comparisons below use all 28,661 common starts and allow 4,703 checks.

* **Pitcher and catcher history.** With the same training rows and daily runner updates, adding both defenders’ histories raised the number of attempts flagged from 1,011 to 1,082.
* **Daily updates.** A follow-up test kept the full model’s coefficients and last season’s records but set all three players’ current-season counts to zero. It flagged 1,030 attempts with a Brier score of 0.06508. Restoring daily records brought those figures to 1,082 and 0.06396. The reduction in error was larger in July–September (0.00141) than in March–April (0.00065).

These comparisons overlap. Both use the full model as their endpoint, so adding the gains would double-count information. The second check is exploratory and reuses the fitted model and the 2026 test sample. Run [the browser model test](test_js.cjs) after the build to reproduce it.

## What the records can't tell us

The data don't show what would have happened if the catcher had called for a check. The model has no measurements of the runner's lead, velocity or catcher pop time, and no injury reports or live signs. A pitcher's or catcher's record also depends on the opponents they faced. Changing pitchers in the app compares forecasts. It can't tell a coach whether to make a pitching change.

There has been no field trial. A trial would need to record reminders, defensive workload and outcomes separately. The five replays illustrate a changed call, both kinds of error, a runner who just qualified and defensive indifference. The season totals come from the full evaluation, independent of which examples appear on screen.
