# Overwatch Program (2-2-2-4)

The Overwatch Fitness Force Element program laid over a 10-day roster: two day shifts, two arvos, two nights and four days off. The look and roster strip come from the TRG Program app; the set discs, weight sheet, rest timer and finish summary come from Askesis. It works offline after the first visit, and your log stays in your browser.

## How the roster fits

- Each 10-day cycle has 7 training days: D1 and D2 after the day shift, D3 and D4 before the arvo shift, D7 to D9 off. D5 and D6 (nights) and D10 (last day off) are rest days.
- The PDF's 61 sessions keep their printed order. The PDF's own rest days drop out, because the roster supplies three rest days a cycle.
- The program starts on a D8, so the Week 1 baseline tests run on full days off rather than the day after nights. It runs 87 days over 10 roster cycles.
- Fitness tests run as pairs on D8 and D9. Long sessions (printed main work of 45 min or more: 5.5, 8.1, 8.5, 9.2, 10.1, 10.3, 11.4) sit on D7 to D9. Swims stay off the day-shift days.
- Neighbouring swaps make that work. Setup, Reference lists every one, for example: printed 5.3, 5.4, 5.5; runs 5.5, 5.3, 5.4.
- Cycle 5's D7 stays empty, so the Week 6 retest follows three days without training.

## Edits from the PDF

- 3.3: "805% 1RM" reads as 80%, as in the other Week 3 strength sessions.
- 4.2: the front raises have no sets or reps in the PDF; they get 5 x 10, as in 2.5 and 8.2.
- Week 6: the PDF labels two sessions 6.1. The second (6km run) stays as its own session, shown as 6.1b.
- 7.3: the 6 x 200m sprints printed under the cool-down stay in printed order as a finisher.
- Spelling: Ex Curl to EZ Curl, Dumbell and Dumbbel to Dumbbell, Ez to EZ.

Each edited item says so in the app and shows the printed line.

## Kit swaps

For dumbbells, squat rack, cable machine, bench, dip bars and pull-up bars:

- Seated Leg Extension: cable leg extension (ankle strap)
- Hamstring Curls / Seated Leg Curl: standing cable leg curl (ankle strap), each leg
- Back Extension (Body Weight): prone back extension on the floor, no hyperextension
- Ball Slams (10kg Ball): explosive cable chop, high to low

Rename any swap in Setup, Kit swaps. Leg press and the cardio machines stay as written.

## Logging

- Tap a set disc to log the full reps. Tap again to take a rep off. Hold it to enter the reps.
- Tap the weight to change it for the day. Barbell lifts show the plates for each side.
- % 1RM sessions fill in the weight from your 1RM. Sessions 1.3, 1.4, 6.3, 6.4, 12.6 and 12.7 set tested 1RMs when you finish them. A lift with no 1RM gets an estimate from your first logged sets.
- Logging a set starts the rest timer. The PDF sets no rest periods, so pick yours in Setup.
- Runs, swims and intervals log as Done discs; hold one to add a time and the app shows your pace.
- Test results sit side by side for Weeks 1, 6 and 12 in Progress.
- Move or swap a session from its day sheet when shifts change.

## Install it on a phone

- **iPhone:** open the site in Safari, tap **Share**, then **Add to Home Screen**. Open it from the icon from then on; the Home Screen app and a Safari tab keep separate logs.
- **Android:** open the site in Chrome, open the menu, then **Install app**.

## Backups

Setup, Backup, **Export backup**. Keep the file somewhere safe and use **Import backup** on a new phone. Export at the end of each cycle.

## Hosting

Static files. Settings, Pages, Deploy from a branch, `main`, folder `/ (root)`. The site lives at `https://brandoz17440.github.io/overwatch/`.

## Updating

Bump `CACHE` in `sw.js` with each upload. The app checks the network first, so the next open shows the new version. Logs stay where they are.

## Source files

`build/` holds the transcription (`program.py`), the roster placement (`mapping.py`, `mapping2.py`, `export.py`) and a line-by-line check against the PDF text (`verify.py`). `program.js` is generated from them. Heart-rate targets use 206.9 − 0.67 × age, as in the TRG app, or a measured max HR from Setup. 1RM estimates use the load table from the TRG app: 15 reps 65%, 12 70%, 10 75%, 8 80%, 5 85%, 3 90%, 1 100%.
