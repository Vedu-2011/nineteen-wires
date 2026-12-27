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

On the scalp, fast activity also picks up [muscle tension](https://doi.org/10.3389/fnhum.2013.00138) in the head, jaw and neck. So I took out where muscle is strongest: the two fast bands, and the wires at the forehead, temples, jaw and back of the head. I worked the shares out again from only the slow bands, so no fast power was left in the numbers. What stayed was much weaker but still far above guessing: 9.7% of the time out of 88 people (guessing 1.1%) and 20.6% out of 149 (guessing 0.7%). That is about 8 and 31 times guessing.

| Numbers used | Dementia data, 88 people (guessing 1.1%) | Parkinson's data, 149 people (guessing 0.7%) |
|---|---|---|
| Everything (test 6) | 34.7% (2418 of 6970) | 64.3% (1149 of 1788) |
| No gamma, all wires | 27.6% (1924 of 6970) | 49.3% (881 of 1788) |
| No gamma or beta, all wires | 17.0% (1184 of 6970) | 32.6% (582 of 1788) |
| No gamma, no edge wires | 17.6% (1227 of 6970) | 44.0% (787 of 1788) |
| No gamma or beta, no edge wires | 12.1% (841 of 6970) | 26.5% (474 of 1788) |
| No gamma or beta, no edge wires, no back wires | 9.7% (674 of 6970) | 20.6% (368 of 1788) |

Gamma and beta are the two fast bands. Edge wires are Fp1 Fp2 F7 F8 T3 T4 T5 T6 (T7 T8 P7 P8 for the last four on the second dataset). Back wires are O1 and O2.

Slow signals can still carry some muscle and eye movement, so this can't prove what is brain. It shows the person is still recognizable after the most muscle-prone parts are gone. Both halves come from the same visit. This shows a person can be recognized within one recording, not across days.

Putting the same person in training and test is a known mistake. It is still happening on these exact recordings. In 2026 the people who published them [reviewed 46 papers](https://doi.org/10.1007/s11571-026-10464-w) built on them. Only 12 passed all of their checks. Where papers reported an Alzheimer's-or-healthy score, the average was 90.8% overall and 82.1% in that top group. My own AI, with people kept apart, got 73.8%.

I ran seven tests (1, 2, 3, 4, 6, 7 and 8) and wrote each plan before I saw its scores. Part of test 7 is withdrawn (below). Plan 5, my own count of papers, was stopped before any counting: the people who published the recordings had already published that count (`open-data/RESULT-5.md`). The times below are from `git log` in `open-data/plan-history.bundle` (UTC, December 26 and 27, 2026). To check, run `git clone open-data/plan-history.bundle`.

| Test | Plan saved | Scores saved |
|---|---|---|
| 1. Alzheimer's or healthy (`PLAN.md`) | Dec 26, 22:30 | after the plan; only added to that history with test 8 |
| 2. Front against back (`PLAN-2.md`) | Dec 27, 02:00 | Dec 27, 02:01 |
| 3. Coin flips (`PLAN-3.md`) | Dec 27, 02:01 | Dec 27, 02:13 |
| 4. Second dataset (`PLAN-4.md`) | Dec 27, 02:25 | Dec 27, 02:26 |
| 5. Count of papers (`PLAN-5-paper-count.md`) | Dec 27, 07:08 | stopped Dec 27, 07:09, no scores |
| 6. Who is this? (`PLAN-6.md`) | Dec 27, 07:17 | Dec 27, 07:33 |
| 7. Is it just muscle? (`PLAN-7.md`) | Dec 27, 13:41:49 | Dec 27, 13:41:52, part withdrawn |
| 8. Is it just muscle, done right (`PLAN-8.md`) | Dec 27, 14:35:32 | Dec 27, 14:35:36 |

Tests 7 and 8 take about a second to run, so their plans and scores were saved three and four seconds apart. I planned test 7 after I had seen test 6. The bundle also holds the numbers test 8 reads: run `python code/score8.py` inside the clone (it needs numpy) to get the same counts.

Test 7 tried the muscle question first but left fast power inside the slow numbers. A review before release caught it. Its band rows are withdrawn (`open-data/RESULT-7.md`); test 8 replaces them. Its row without edge wires, with all five bands, still stands: 23.9% (1663 of 6970) and 58.4% (1044 of 1788). Plan 8 was not blind: the check on test 7 had already shown me three of the Parkinson's numbers and a smaller version of the dementia test.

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

Every test score on the page is read from `data/` and `open-data/scores-v2.json`, `-v3`, `-v4`, `-v6`, `-v7` and `-v8` in `src/numbers.mjs`. A test works them out a second way and compares. The outside facts and their links are listed in `SOURCES.md`.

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
- "Who is this?" only matches a piece to one of the people in the same file, within one visit. Part of what it picks up may be muscle. Test 8 took out the parts where muscle is strongest, but it can't prove that what is left is brain.
- It cannot tell the two diseases apart: 36 of 59, the same as always guessing Alzheimer's.
- No doctor has reviewed it.

## Data credit

Miltiadous A, and others. "A Dataset of Scalp EEG Recordings of Alzheimer's Disease, Frontotemporal Dementia and Healthy Subjects from Routine EEG." *Data*, 2023. https://doi.org/10.3390/data8060095. OpenNeuro ds004504, version 1.0.9, CC0. The people in it are real patients. Please do not try to find out who they are.

Second dataset: Arun Singh, Rachel Cole, Arturo Espinoza, Jim Cavanagh, Nandakumar Narayanan. "Rest eyes open." OpenNeuro ds004584, version 1.0.0, CC0. https://doi.org/10.18112/openneuro.ds004584.v1.0.0. `data/sample-second-dataset.csv` holds numbers I worked out from it.

Fonts: Radio Canada Big and Albert Sans (SIL Open Font License). Code: MIT.

## AI use

I built this with Claude Code, an AI coding tool. It wrote the code and ran the tests.
