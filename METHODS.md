# Reading a steal signal

## Start with the decision

There is one runner on first and a new hitter. Before the first pitch, should the catcher explicitly confirm who covers second? The target is a Retrosheet SB2 or CS2 on the first recorded play, including pickoff-caught-stealing when scored CS2. A play can span multiple pitches. Defensive indifference is a negative. A later steal after a different recorded play falls outside this window. This is a probability of an official event under observed defenses, not a runner’s intention.

Within a game and half inning, require the preceding play to complete a plate appearance. Skip administrative NP rows with an empty or dot-only pitch string before determining this boundary. A substitution before action can therefore change the runner. An NP after pitches closes the window. No subsequent participant is used in that case. In 2023 this distinction recovered 46 attempts. In the 2026 common sample, removing 110 starts across such administrative markers and two retained NP records left the Brier difference at −0.00195.

## A clock for every role

| Season | Eligible starts | Attempts | Purpose in this revision |
| --- | ---: | ---: | --- |
| 2023 | 37,588 | 2,996 | Initial profiles |
| 2024 | 37,223 | 3,126 | Training |
| 2025 | 37,309 | 3,136 | Development, then training |
| 2026 | 37,937 | 3,036 | Forward test |

The previous version's 2025 evaluation is explicitly development data here. The [protocol](PROTOCOL.md) fixes the final test. All coefficients were trained before the 2026 season. Daily history updates are part of the frozen algorithm. A March result can enter a later April feature without retraining. No outcome from today enters another score today.

For every runner, pitcher and catcher, take the preceding regular season’s counts and daily cumulative counts from strictly earlier play dates in the current season. Group by ID and actual play date and subtract the entire day from the cumulative sum. Even the second game of a doubleheader cannot use the first game. A resumed game's play date can change. We use that date rather than infer it from the game identifier. There was one such game in the 2026 archive. The independent CSV audit updates counters only after the whole date is checked.

The browser contains a historical index, not the list of players eligible to appear on a given day. Each profile holds previous counts and daily increments encoded as byte triples (day from March 25, starts, attempts). Only triples earlier than the selected date enter a score. The pitcher’s hand is a known matchup input. Actual test rows use the recorded hand and the browser parity test checks it on every row. IDs join histories, names are labels only. Data can include later scoring corrections, so this reconstructs information by event time rather than publication vintage.

## Three models, one outcome

All three are L2-regularized logistic regressions. They share categorical outs, throwing arm, score from the batting perspective (−3 or worse through +6 or better), a seventh-or-later indicator and its interactions with each non-tied score category. Right-handed, tied, zero outs and early are the reference levels. The new runner models require 30 opportunities in the past year plus elapsed season. The preseason comparator requires 30 in the past season alone.

* **Preseason** uses the original design, with refreshed coefficients. Runner features are logit((k₀ + 20q) / (n₀ + 20)) and log(1 + n₀). Here q is the prior season's league attempt rate, k counts attempts and n counts chances.
* **Runner update** uses log(1 + n₀ + n₁) and a centered log-odds feature for the runner. Subscript 1 denotes earlier days this season.
* **Full matchup** adds two centered features for pitcher and catcher. Their counts describe all eligible starts with that defender present. They reflect opponents and circumstances as well as defense.

For each role use logit((w k₀ + k₁ + s q) / (w n₀ + n₁ + s)) − logit(q). Previous-season weight w and pseudo-chances s are (0.45, 10) for the runner, (0.65, 45) for the pitcher and (0.65, 90) for the catcher. The larger defensive samples get more regularization to limit noisy attribution. A defender with no history contributes zero centered offset. The runner always needs 30 actual chances. The league comparison in the card sets both defensive offsets to zero while preserving hand, game state and runner.

A single deterministic fit per model uses scikit-learn L-BFGS, alpha 1, no class weights, tolerance 1e−10, at most 1,000 iterations and one numerical thread. Training included 58,201 preseason rows and 67,133 rows for each updating model. The difference is expected from the support rule. Thus the primary comparison tests whole systems. The two updating models have identical training rows, isolating the contribution of defensive history more closely. Run environment: CPython 3.12.13, Windows x64, Intel Core Ultra 7 270K Plus, 32 GiB RAM. Exact dependencies are pinned in requirements.txt.

## Held-out results

On 28,661 common starts the train-prevalence constant scored 0.07067 Brier. Lower Brier means smaller squared probability errors. Average precision summarizes ranking quality across thresholds.

| Model | Brier | Average precision |
| --- | ---: | ---: |
| Preseason | 0.06593 | 0.1979 |
| Runner update | 0.06535 | 0.2065 |
| Full matchup | 0.06396 | 0.2393 |

The mean paired Brier change versus preseason was −0.00197, a relative reduction of 2.99%. The 95% percentile interval was [−0.00237, −0.00160] from 2,000 resamples of 2,429 whole games with replacement, seed 510. Sum paired losses and divide by the sampled number of starts each time. Resampling 354 runners instead gave [−0.00250, −0.00146]. The difference versus the runner update alone was −0.00139 with a game interval of [−0.00172, −0.00107]. Only the first comparison was primary. These intervals hold the fits fixed and do not jointly model game and runner dependencies or year-to-year changes.

At 15%, the full model captured 49.3% of attempts on the common sample with 23.0% precision. The earlier cards receive the same number of alerts in the retrospective comparison. Award fractional expected positives at tied cutoffs and recompute the workload and baseline cutoff in each bootstrap draw. The 136 extra detections are an offline comparison, not a rule requiring the season to finish before an alert. The [README](README.md) also reports the fixed-threshold comparison.

Across all supported starts, Brier was 0.06506. In the highest band (30% or more), predictions averaged 37.8% and outcomes were 374 / 1,039 = 36.0%. Calibration varies by band. Treat near-threshold calls as close decisions. Daily updates extend coverage from 75.5% to 89.3% of all eligible starts, with 374 attempts still outside support.

## What did the player histories add?

The first three replays come from opening week. None of those runners, pitchers or catchers had an earlier opportunity that season. To see what changed over the season, use all 28,661 common starts and the same 4,703 checks.

* **Pitcher and catcher history.** With the same training rows and daily runner updates, adding both defenders’ histories raised the number of attempts flagged from 1,011 to 1,082.
* **Daily updates.** In a post hoc check, we kept the full model’s coefficients and last season’s records but set all three players’ current-season counts to zero. It flagged 1,030 attempts with a Brier score of 0.06508. Restoring daily records brought those figures to 1,082 and 0.06396. The reduction in error was larger in July–September (0.00141) than in March–April (0.00065).

These comparisons overlap. Both use the full model as their endpoint, so adding the gains would double-count information. The second check reuses the fitted model and the 2026 test sample. Run [the browser model test](test_js.cjs) after the build to reproduce it.

## How far the evidence goes

The historical sample cannot reveal what a check would have changed. No lead distance, velocity, catcher pop time, injuries or live signs enter this model. Pitcher and catcher histories can reflect opponent selection. Do not interpret switches as causal, guaranteed or as roster recommendations. A prospective team trial would need to record reminders, defensive workload and outcomes independently. No team trial was run. The five replays deliberately include a changed call, both error types, a newly supported runner and defensive indifference. They are not a performance sample.
