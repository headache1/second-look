# Retrosheet data & attribution

**The information used here was obtained free of charge from and is copyrighted by Retrosheet. Interested parties may contact Retrosheet at "www.retrosheet.org".**

Retrosheet allows reuse and redistribution as long as the statement above appears prominently. Retrosheet retains the rights to its records and may correct them at any time. See its [notice](https://www.retrosheet.org/notice.txt) for terms and limitations on accuracy.

Second Look is an independent project. It runs without tracking feeds, API credentials, remote fonts or third-party scripts.

## Sources and scope

* [Parsed plays and field definitions](https://www.retrosheet.org/downloads/plays.html) · [2023](https://www.retrosheet.org/downloads/plays/2023plays.zip) · [2024](https://www.retrosheet.org/downloads/plays/2024plays.zip) · [2025](https://www.retrosheet.org/downloads/plays/2025plays.zip) · [2026](https://www.retrosheet.org/downloads/plays/2026plays.zip). The analysis uses only regular-season MLB games from these archives.
* [Event specification](https://www.retrosheet.org/eventfile.htm) explains play records and NP markers. A single record can contain multiple pitches.
* [Biofile](https://www.retrosheet.org/biofile.htm) · [archive](https://www.retrosheet.org/downloads/biodata.zip). Player IDs connect each play to earlier records. Names are for display only.
* [Figtree](https://github.com/erikdkennedy/figtree) is locally embedded under the [SIL Open Font License](OFL.txt). The field graphic and score display are original. No broadcast footage or team marks are used.
* Downloaded on 2026-12-27 KST. `data_source.py` lists the SHA-256 hashes. The snapshot follows the dates of the plays and may include scoring corrections made later.

## How the code uses each field

| Fields | Role |
| --- | --- |
| gid, pn, inning, top_bot, previous pa | Identify the first play for a new hitter in the same half inning |
| gametype, date, br1_pre, br2_pre, br3_pre | Select regular-season plays with a lone runner on first and look up his record by play date |
| pitcher, f2 | Look up the pitcher and catcher separately at the start of play |
| score_v, score_h, vis_home | Calculate the batting team’s lead or deficit before the play |
| pithand, outs_pre, inning | Record throwing hand, outs and inning before the play |
| sb2, cs2 | Count attempts at second, including runners caught stealing |
| event, pitches | Skip administrative NP markers before play begins and flag gaps in play numbers. The snapshot and model omit pitch strings |
| batteam, pitteam, di | Identify teams and defensive indifference for the replays |
| batter, event, pitches, score_v, score_h | Reconstruct five plays in a separate file that only the replay uses |

A runner can stay on first for several hitters. Each new hitter gives the runner another opportunity. The profiles count every eligible opportunity, even before the runner qualifies for a forecast.

Histories include the previous regular season and earlier days of the current season. If a suspended game resumes later, the play date changes with it. The model excludes same-day results, full-season totals from the future, the final count, the pitch sequence and the state after the play.

The player menu uses historical names and throwing hands. The evaluation checked the pitcher's throwing hand against every recorded play.
