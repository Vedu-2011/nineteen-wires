# Nineteen Wires

**My AI is 99.9% sure a real 64-year-old man has Alzheimer's. He has frontotemporal dementia, a different disease.**

This site shows the brain waves of 88 real people, what my AI guessed for each one, and where it was wrong. You can tap any person and see 10 seconds of their recording. The slow-wave meter is worked out in your browser from those same waves.

Research demo, not a diagnosis.

![First screen](docs/shots/1-first-screen-1440.png)

## What I found

| Question | Result |
|---|---|
| Alzheimer's or healthy? | 48 of 65 right. Always saying "Alzheimer's" gets 36 of 65. The true score is probably between 63% and 85% (the 95% range). |
| When it is sure | 38 of 45 right. It says "can't tell" for the other 20. |
| One number alone (how slow the waves are) | 47 of 65. My AI uses 95 numbers and did not clearly beat it. |
| People with frontotemporal dementia | It puts 16 of 23 on the Alzheimer's side when it has to answer (50% cut), and flags 13 when it may say "can't tell". |
| Same person in training and test (the wrong way) | 82.3% instead of 72.8% (single 4-second pieces, simpler model) |

I wrote the test plan before I saw any score: `open-data/PLAN.md`, with its time stamp in `open-data/PLAN-commit-log.txt`. The plan was committed at 22:30 UTC on December 26, 2026, before the scores file existed. To check, run `git clone open-data/plan-history.bundle` and read its `git log`. A commit time comes from the computer that made it, so this shows the order I worked in, not proof to a stranger.

## How it works

```
OpenNeuro ds004504 (88 people, 19 wires)
   |  open-data/features.py   4-second pieces -> 5 speeds x 19 wires = 95 numbers per person
   |  open-data/score.py      logistic regression, leave one person out
   |  open-data/package.py    10-second clips + scores for the site
data/  ->  build.mjs  ->  dist/  (plain HTML, CSS and JavaScript, no server)
                              src/js/eeg.js    reads a clip, works out the slow-wave meter
                              src/js/trace.js  draws the 19 lines
                              src/sw.js        keeps a copy so it works with the network off
```

Every test score on the page is worked out from `data/scores.json` and `data/people.json` in `src/numbers.mjs`. A test works them out a second way and compares. The outside facts and their links are listed in `SOURCES.md`.

## Run it

Needs Node 22 or newer.

```
npm install
npm run build
npm run serve        # http://127.0.0.1:3017
npm run test:unit
npx playwright install chromium && npm run test:browser
```

Set `SITE_URL=https://your-address` when you build so link previews find their picture.

## Re-run my test

These are the scripts that made the numbers. They were run on Dec 26 2026 on Python 3.13.

1. Make a new folder with two folders inside it: `data/` and `code/`.
2. From OpenNeuro ds004504 version 1.0.9 (https://openneuro.org/datasets/ds004504), download the 88 cleaned recordings in `derivatives/` (about 2.9 GB). Put all the `sub-..._eeg.set` files straight into `data/`, with no folders in between. Put `participants.tsv` in `data/` too.
3. `pip install mne scipy scikit-learn numpy`
4. Copy `open-data/features.py` and `open-data/score.py` into `code/`.
5. From the folder that holds `data/` and `code/`, run both:

```
python code/features.py    # makes code/rel.npz, the 95 numbers per person
python code/score.py       # makes code/scores-v1.json, compare it with open-data/scores-v1.json
```

## What is weak

- 88 people, one hospital, one recording each, already cleaned.
- It cannot tell the two diseases apart: 36 of 59, the same as always guessing Alzheimer's.
- No doctor has reviewed it.

## Data credit

Miltiadous A, and others. "A Dataset of Scalp EEG Recordings of Alzheimer's Disease, Frontotemporal Dementia and Healthy Subjects from Routine EEG." *Data*, 2023. https://doi.org/10.3390/data8060095. OpenNeuro ds004504, version 1.0.9, CC0. The people in it are real patients. Please do not try to find out who they are.

Fonts: Radio Canada Big and Albert Sans (SIL Open Font License). Code: MIT.

## AI use

I built this with Claude Code, an AI coding tool. It wrote the code and ran the tests.
