# Nineteen Wires

**A trust test for brain-wave AI. The usual test gave an AI 91% for two groups I made up with coin flips.**

It is for a student or researcher who just got a high score from a brain-wave AI, and for the patient who gets the wrong answer if that score can't be trusted.

1. **The man.** My AI is 99.9% sure a real 64-year-old man has Alzheimer's. He has frontotemporal dementia, a different disease.
2. **Flip the coins.** Each recording is cut into short pieces. Shuffling the pieces puts the same person on both sides of the test, so an AI can score well just by recognizing the person. Press the button and both tests run live in your browser on groups that mean nothing.
3. **Check your own numbers** (`/check/`). Bring a CSV. It doesn't run your model. It runs a simple model of its own on your numbers, two ways, and says if they can recognize people. The file stays on your device.
4. **My own AI, tested.** The brain waves of 88 real people, what my AI guessed for each one, and where it was wrong.

Research demo, not a diagnosis.

![First screen](docs/shots/1-first-screen-1440.png)

## What I found

| Question | Result |
|---|---|
| Coin-flip groups, second dataset (Parkinson's, 149 people, eyes open) | Usual test 90.7%, people kept apart 49.7% |
| Coin-flip groups, dementia data (88 people, eyes closed) | Usual test 73.3%, people kept apart 50.1% |
| Real groups, second dataset | Usual test 93.2%, people kept apart 63.8%. Always saying Parkinson's gets 67.1% (100 of 149), so this simple model did not beat guessing. |
| Alzheimer's or healthy? | 48 of 65 right. Always saying "Alzheimer's" gets 36 of 65. The true score is probably between 63% and 85% (the 95% range). |
| When it is sure | 38 of 45 right. It says "can't tell" for the other 20. |
| One number alone (how slow the waves are) | 47 of 65. My AI uses 95 numbers and did not clearly beat it. |
| People with frontotemporal dementia | It puts 16 of 23 on the Alzheimer's side when it has to answer (50% cut), and flags 13 when it may say "can't tell". |
| Same person in training and test (the wrong way) | 82.3% instead of 72.8% (single 4-second pieces, simpler model) |
| Front against back (a second look, after the first results) | 33 of 59. It caught 0 of the 23 people with frontotemporal dementia. It did not help. |
| Who is this? Name the person from one 4-second piece, dementia data (88 people) | 34.7% right. Guessing gets 1.1%. |
| Who is this? Same test, second dataset (149 people) | 64.3% right. Guessing gets 0.7%. |

Three kinds of AI on the coin-flip groups. Guessing gets about 50%.

| Model | Dementia: usual test / people kept apart | Parkinson's: usual test / people kept apart |
|---|---|---|
| Nearest neighbor (the one in the check) | 73.3% / 50.1% (20 rounds) | 90.7% / 49.7% (5 rounds) |
| Logistic regression | 68.3% / 50.9% (20 rounds) | 65.9% / 46.8% (5 rounds) |
| Random forest | 81.4% / 50.2% (5 rounds) | 89.2% / 48.3% (5 rounds) |

The fastest band, gamma, gave the person away most (36.1% and 62.0% on its own). The slow theta band got 7.2% on the dementia data.

On the scalp, fast activity also picks up [muscle tension](https://doi.org/10.3389/fnhum.2013.00138) in the head and jaw. So I took out the wires where that is strong: the forehead, the temples and near the jaw. It still named the right person 23.9% of the time out of 88 and 58.4% out of 149. Taking out the fast bands too gave 15.8% and 43.7%. That part is not a clean test: each band is a share of the whole signal, so the slow bands still show how much fast activity there was. So the signature gets weaker without those parts, and I can't say yet how much of it is muscle.

| Numbers used | Dementia data, 88 people (guessing 1.1%) | Parkinson's data, 149 people (guessing 0.7%) |
|---|---|---|
| Everything (test 6) | 34.7% (2418 of 6970) | 64.3% (1149 of 1788) |
| Gamma removed | 28.8% (2006 of 6970) | 54.1% (967 of 1788) |
| Edge wires removed | 23.9% (1663 of 6970) | 58.4% (1044 of 1788) |
| Gamma and edge wires removed | 18.2% (1271 of 6970) | 47.1% (843 of 1788) |
| Gamma, beta and edge wires removed (only the three slow bands on the other wires) | 15.8% (1101 of 6970) | 43.7% (781 of 1788) |

Fast activity on the other wires can still be muscle, and the two wires at the back of the head, near the neck, stayed in. This can't prove what is brain and what is muscle. Both halves come from the same visit. This shows a person can be recognized within one recording, not across days.

Putting the same person in training and test is a known mistake. It is still happening on these exact recordings. In 2026 the people who published them [reviewed 46 papers](https://doi.org/10.1007/s11571-026-10464-w) built on them. Only 12 passed all of their checks. Where papers reported an Alzheimer's-or-healthy score, the average was 90.8% overall and 82.1% in that top group. My own AI, with people kept apart, got 73.8%.

I ran six tests (1, 2, 3, 4, 6 and 7) and wrote each plan before I saw its scores. Plan 5, my own count of papers, was stopped before any counting: the people who published the recordings had already published that count (`open-data/RESULT-5.md`). The times below are from `git log` in `open-data/plan-history.bundle` (UTC, December 26 and 27, 2026). To check, run `git clone open-data/plan-history.bundle`.

| Test | Plan saved | Scores saved |
|---|---|---|
| 1. Alzheimer's or healthy (`PLAN.md`) | Dec 26, 22:30 | after the plan, not in that history |
| 2. Front against back (`PLAN-2.md`) | Dec 27, 02:00 | Dec 27, 02:01 |
| 3. Coin flips (`PLAN-3.md`) | Dec 27, 02:01 | Dec 27, 02:13 |
| 4. Second dataset (`PLAN-4.md`) | Dec 27, 02:25 | Dec 27, 02:26 |
| 5. Count of papers (`PLAN-5-paper-count.md`) | Dec 27, 07:08 | stopped Dec 27, 07:09, no scores |
| 6. Who is this? (`PLAN-6.md`) | Dec 27, 07:17 | Dec 27, 07:33 |
| 7. Is it just muscle? (`PLAN-7.md`) | Dec 27, 13:41:49 | Dec 27, 13:41:52 |

Test 7 takes about a second to run, so its plan and scores were saved three seconds apart. I planned it after I had seen test 6.

A commit time comes from the computer that made it, so this shows the order I worked in, not proof to a stranger.

## How it works

```
OpenNeuro ds004504 (88 people, 19 wires)
   |  open-data/features.py   4-second pieces -> 5 speeds x 19 wires = 95 numbers per person
   |  open-data/score.py      logistic regression, leave one person out
   |  open-data/package.py    10-second clips + scores for the site
data/  ->  build.mjs  ->  dist/  (plain HTML, CSS and JavaScript, no server)
                              src/js/eeg.js    reads a clip, works out the slow-wave meter
                              src/js/trace.js  draws the 19 lines
                              src/js/engine.js the checker's maths (runs in worker.js, off the page)
                              src/js/tool.js   the coin flips and the checker on the page
                              src/sw.js        keeps a copy so it works with the network off
```

`open-data/tool_ref.py` is the maths of the two tests and the coin flips in Python. The browser must give its answers on all three sample files, to 4 decimals. The "name the person" counts it must match are in `TOOL-SPEC.md` (`tests/unit/engine.test.mjs`).

Every test score on the page is read from `data/` and `open-data/scores-v2.json`, `-v3`, `-v4`, `-v6` and `-v7` in `src/numbers.mjs`. A test works them out a second way and compares. The outside facts and their links are listed in `SOURCES.md`.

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

- My AI: 88 people, one hospital, one recording each, already cleaned.
- The checker uses one simple model and looks for one mistake. "No problem found" can still be wrong: a stronger model might recognize people from numbers this one can't.
- "Who is this?" only matches a piece to one of the people in the same file, within one visit. Part of what it picks up may be muscle. Test 7 could not settle how much.
- It cannot tell the two diseases apart: 36 of 59, the same as always guessing Alzheimer's.
- No doctor has reviewed it.

## Data credit

Miltiadous A, and others. "A Dataset of Scalp EEG Recordings of Alzheimer's Disease, Frontotemporal Dementia and Healthy Subjects from Routine EEG." *Data*, 2023. https://doi.org/10.3390/data8060095. OpenNeuro ds004504, version 1.0.9, CC0. The people in it are real patients. Please do not try to find out who they are.

Second dataset: Arun Singh, Rachel Cole, Arturo Espinoza, Jim Cavanagh, Nandakumar Narayanan. "Rest eyes open." OpenNeuro ds004584, version 1.0.0, CC0. https://doi.org/10.18112/openneuro.ds004584.v1.0.0. `data/sample-second-dataset.csv` holds numbers I worked out from it.

Fonts: Radio Canada Big and Albert Sans (SIL Open Font License). Code: MIT.

## AI use

I built this with Claude Code, an AI coding tool. It wrote the code and ran the tests.
