# Retrosheet data & attribution

**The information used here was obtained free of charge from and is copyrighted by Retrosheet. Interested parties may contact Retrosheet at "www.retrosheet.org".**

Retrosheet's [notice](https://www.retrosheet.org/notice.txt) permits use and transfer with that statement displayed prominently. The data remain Retrosheet's. No team marks, tracking feeds, credentialed APIs, remote fonts or third-party scripts are needed. This is an independent analysis. Retrosheet may correct data and provides no accuracy guarantee.

## Sources and scope

* [Parsed plays and field definitions](https://www.retrosheet.org/downloads/plays.html) · [2023](https://www.retrosheet.org/downloads/plays/2023plays.zip) · [2024](https://www.retrosheet.org/downloads/plays/2024plays.zip) · [2025](https://www.retrosheet.org/downloads/plays/2025plays.zip) · [2026](https://www.retrosheet.org/downloads/plays/2026plays.zip). MLB regular season only. The original archives also contain other game types.
* [Event specification](https://www.retrosheet.org/eventfile.htm) explains play records and NP markers. A single record can contain multiple pitches.
* [Biofile](https://www.retrosheet.org/biofile.htm) · [archive](https://www.retrosheet.org/downloads/biodata.zip). Only player IDs and playing names for display. The model never sees these names.
* [Figtree](https://github.com/erikdkennedy/figtree) is locally embedded under the [SIL Open Font License](OFL.txt). The field graphic and score display are original. No broadcast footage or team marks are used.
* Retrieved 2026-12-27 KST. SHA-256 fingerprints in `data_source.py`. Corrections made after a game may be reflected in this snapshot. It is a reconstruction under an information cutoff, not an archived real-time feed.

## Lineage

| Fields | Role |
| --- | --- |
| gid, pn, inning, top_bot, previous pa | Order and start boundary inside a game and half |
| gametype, date, br1_pre, br2_pre, br3_pre | Scope, actual play date, lone runner and history lookup |
| pitcher, f2 | Pitcher and catcher at the start of play. Separate prior histories |
| score_v, score_h, vis_home | Score at the start, signed for the batting team |
| pithand, outs_pre, inning | Situation at the start |
| sb2, cs2 | Target. Previous season and strictly earlier dates enter later histories |
| event, pitches | Recognize administrative NP markers before action and flag starts after substitutions. No pitch strings in the snapshot or model |
| batteam, pitteam, di | Replay display only |
| batter, event, pitches, score_v, score_h | A separate display file for five replays. The predictor has no dependency on that file |

Each profile uses all eligible starts in the previous regular season and earlier days of this season, even when the runner lacked a profile. The date field changes on resumption of a suspended game. Multiple hitters can face the same runner. No completed count, pitch sequence, post-state, same-day outcome or future season total enters the model. Names and throwing-hand labels in the scenario picker come from the historical player index. Handedness was checked against each actual play during evaluation.
