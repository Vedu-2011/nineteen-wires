# Sources

1. "75 percent of 55 million people with dementia are not diagnosed worldwide", an estimated 41 million; as high as 90% in lower-to-middle-income countries. Alzheimer's Disease International, World Alzheimer Report 2021 news release, Sept 21 2021. https://www.alzint.org/news-events/news/over-41-million-cases-of-dementia-go-undiagnosed-across-the-globe-world-alzheimer-report-reveals/
2. Frontotemporal dementia: "On average, it currently takes 3.6 years to get an accurate diagnosis." "FTD is frequently misdiagnosed as Alzheimer's, depression, Parkinson's disease, or a psychiatric condition." "most FTD cases occur between 45 and 64." Association for Frontotemporal Degeneration. https://theaftd.org/what-is-ftd/disease-overview
3. Leak in published EEG AI: in a review of 63 deep-learning EEG papers, "only 17 (27.0%) unambiguously avoided this type of data leakage". In their own Alzheimer's test, accuracy was 99.8% with windows of the same person in training and test, and 53.0% when people were kept apart. Brookshire and others, Frontiers in Neuroscience 2024. https://doi.org/10.3389/fnins.2024.1373515
4. Data: Miltiadous and others, "A Dataset of Scalp EEG Recordings of Alzheimer's Disease, Frontotemporal Dementia and Healthy Subjects from Routine EEG", Data 2023, https://doi.org/10.3390/data8060095. OpenNeuro ds004504 v1.0.9, license CC0, https://openneuro.org/datasets/ds004504. 88 people recorded at AHEPA General University Hospital of Thessaloniki: 36 Alzheimer's, 23 frontotemporal dementia, 29 healthy. 19 scalp electrodes, eyes closed, sitting. I used the cleaned recordings in derivatives/.
5. The dataset authors' own review of papers on this data: Miltiadous and others, "The AHEPA EEG benchmark", Cognitive Neurodynamics 2026, https://doi.org/10.1007/s11571-026-10464-w (listed because the dataset asks users to cite it).

# My numbers

From data/scores.json. This was the first and only scoring. The plan was committed before it, see open-data/PLAN.md.

- Alzheimer's vs healthy, 65 people, each scored by a model that never saw them: 48 right (73.8%, 95% range 63.1 to 84.6). Caught 27 of 36 with Alzheimer's; cleared 21 of 29 healthy. AUC 0.808 (0.698 to 0.913).
- Always saying Alzheimer's: 36 of 65 (55.4%).
- ONE number (theta share / alpha share, cut-off picked on the training people): 47 right (72.3%). My 95-number model did NOT clearly beat it (difference range -7.7 to +10.8 points). The AI is mostly measuring how slow the waves are.
- "Can't tell" rule (probability between 0.35 and 0.65, fixed before scoring): it answers for 45 of 65 and is right on 38 of those (84.4%, range 73.7 to 95.0). It says can't tell for 20.
- Frontotemporal dementia, 23 people, scored by the Alzheimer's-vs-healthy model: 16 of 23 land on the Alzheimer's side of 0.5. With the can't-tell rule: 13 "Alzheimer's", 5 "can't tell", 5 "healthy".
- Alzheimer's vs frontotemporal, same recipe, 59 people: 36 right (61.0%), the same as always saying Alzheimer's (36 of 59). It could not tell them apart (AUC 0.331; it called 20 of 23 FTD people Alzheimer's).
- Leak check on 13,282 four-second windows: 82.3% when windows are shuffled (same person in training and test), 72.8% when people are kept apart. The wrong way looks 9.5 points better.
- sub-085: man, 64, frontotemporal dementia. The model's Alzheimer's probability for him: 0.9987, shown on the site as 99.9%.
- The waves on the site are a 10-second piece of each person's recording. The AI used the whole recording.

# Sources and numbers on slow waves

6. Slowing in Alzheimer's is textbook: EEG in Alzheimer's shows "an increase of widespread delta and theta activity as well as a reduction in posterior alpha and beta activity." Tsolaki and others, Electroencephalogram and Alzheimer's Disease: Clinical and Research Approaches, International Journal of Alzheimer's Disease, 2014. https://doi.org/10.1155/2014/349249
7. That same review says the EEG is "usually normal" in frontotemporal dementia, so I do not claim that the disease slows brain waves in general. What I measured in this data: the theta/alpha number (whole recording, middle person of each group) was 1.40 for healthy, 2.91 for Alzheimer's and 2.30 for frontotemporal dementia; 21 of the 23 frontotemporal people were above the healthy group's middle value. In these recordings, the people with frontotemporal dementia had slower rhythms too, so the AI put most of them on the Alzheimer's side.
8. Ages in the data: healthy 57 to 78, Alzheimer's 49 to 79, frontotemporal 44 to 78.
9. The same mistake on these exact recordings: Miltiadous A and others, "The AHEPA EEG benchmark: setting the standard for machine learning in dementia diagnosis, a scoping review", Cognitive Neurodynamics, 2026. https://doi.org/10.1007/s11571-026-10464-w (free copy: https://pmc.ncbi.nlm.nih.gov/articles/PMC13184051/). AHEPA is the hospital the ds004504 recordings come from, and the review is by the people who published the dataset.
   - "Forty-six studies were reviewed" (46 papers), in three groups: "12 studies were categorized as validity 1, 12 studies as validity 2, and 22 studies categorized as validity 3".
   - A paper is in the top group "only if all of the criteria are satisfied". The first one is that "no data from the same participant appears in both sets" (training and testing).
   - The weakest group "often exhibited methodological issues such as data leakage".
   - Alzheimer's vs healthy: "mean accuracy decreased from 90.81% overall to 82.11% in Validity-1 studies" (shown on the site as 90.8% and 82.1%). The averages cover the papers that reported this score: the review's Table 3 lists 40. For the 82.11% its text says n = 13, although it puts 12 papers in the top group.
   - I do not say how many of the 46 mixed pieces of the same person, or that any paper is wrong.

# More of my numbers (second and third runs, each with its plan committed before its scores; open-data/PLAN-2.md, PLAN-3.md, scores-v2.json, scores-v3.json)

Run 2, front against back (Alzheimer's vs frontotemporal, 59 people, done AFTER seeing run 1; always say that):
- 10 numbers (front/back ratio of each rhythm + overall share of each rhythm): 33 of 59 right. Always saying Alzheimer's gets 36 of 59. It caught 0 of the 23 people with frontotemporal dementia.
- Front/back ratios only (5 numbers): 31 of 59, also 0 of 23.
- Plain result: looking at WHERE the slow waves are did not help either. On these recordings my AI cannot tell the two diseases apart.

Run 3, the coin-flip test (all 88 people, 17,419 four-second windows, 20 different coin-flip labelings; each person gets "heads" or "tails" at random, so there is nothing real to learn):
- Nearest-neighbor model: usual test (windows shuffled) 73.3% on average (lowest 72.1%, highest 74.6%). Strict test (people kept apart) 50.1% (47.2% to 52.4%).
- Logistic regression: usual test 68.3% (66.8% to 71.0%). Strict test 50.9% (47.2% to 54.2%).
- Real labels (Alzheimer's vs healthy, 13,282 windows), nearest-neighbor model: usual test 81.0%, strict test 62.2%. (Logistic regression, from run 1: 82.3% and 72.8%.)
- Plain result: an AI "scored" 73% at telling apart two groups I made up with coin flips, because it recognizes whose brain waves a window came from. Any shuffled-window score on data like this includes that.

Why 73.8% and 72.8% are different numbers: 73.8% (48 of 65) scores whole PEOPLE, one answer per person from their whole recording. 72.8% scores single 4-second WINDOWS with people kept apart. Different questions, so they are not compared with each other. Say this in one line wherever both appear.

Tool samples: on data/sample-windows.csv the tool must show usual 74.2%, strict 61.3%, coin flips 66.0% usual and 46.9% strict (5 repeats). On the made-up no-leak file: see its reference file.

# Run 4: the tester on a second public dataset (plan committed before its scores: open-data/PLAN-4.md, run4.py, scores-v4.json)

Data: OpenNeuro ds004584 v1.0.0, CC0, "Rest eyes open". 149 people: 100 with Parkinson's disease, 49 controls. Authors listed on the dataset: Arun Singh, Rachel Cole, Arturo Espinoza, Jim Cavanagh, Nandakumar Narayanan. https://openneuro.org/datasets/ds004584 (doi:10.18112/openneuro.ds004584.v1.0.0). Raw recordings, no cleaning. A different disease, different labs, different equipment from run 1.
Features: same recipe, 18 of the 19 standard channels (Pz is not in this dataset), 30 four-second windows per person = 4,470 rows, 90 numbers each. All 149 people used.

Results, exact tool maths (nearest neighbor):
- Real labels (Parkinson's vs control): usual test 93.2%, strict test 63.8%. Always saying Parkinson's would get 67.1% (100 of 149), so with people kept apart this simple model did NOT beat always guessing. Say that.
- Coin-flip groups (5 repeats): usual test 90.7% on average (90.4 to 91.0), strict test 49.7% (48.2 to 51.1).
- Plain result: on a second dataset the effect is bigger. The usual test gave 91% for groups made with coin flips, and 93% for the real disease. Almost all of that 93% is the AI recognizing people.
- data/sample-second-dataset.csv is that exact table (4,470 rows); data/sample-second-dataset-reference.json is what the tool must show for it (parity to 4 decimals, like the other two samples).

# Run 6: who is this, and two more models on the coin flips (plan committed before its scores: open-data/PLAN-6.md commit 302571a, scores commit 24b7526, score6.py, scores-v6.json)

Name the person from one 4-second piece. Nearest neighbor, the same numbers as before. Train on the first 40% of each person's pieces, test on the last 40%, the middle dropped.

| Numbers used | Dementia, 88 people (guessing 1.1%) | Parkinson's, 149 people (guessing 0.7%) |
|---|---|---|
| All bands | 34.7% | 64.3% |
| Delta | 23.2% | 30.6% |
| Theta | 7.2% | 21.0% |
| Alpha | 18.9% | 25.0% |
| Beta | 23.5% | 37.0% |
| Gamma | 36.1% | 62.0% |

- By group on the dementia data, all bands: Alzheimer's 30.5%, frontotemporal 43.0%, healthy 34.1%.
- Parts of the head have different numbers of wires, so they are not ranked or charted. They are only in scores-v6.json.
- These percentages are worked out from the raw counts in scores-v6-counts.json (right out of total). The shares in scores-v6.json are already rounded to 4 decimals.
- Both halves come from the same visit. This shows a person can be recognized within one recording, not across days. It is recognition among the people in one file of anonymous public recordings, nothing more.

Coin-flip groups, usual test / strict test:

| Model | Dementia | Parkinson's |
|---|---|---|
| Nearest neighbor | 73.3% / 50.1% (20 rounds) | 90.7% / 49.7% (5 rounds) |
| Logistic regression | 68.3% / 50.9% (20 rounds) | 65.9% / 46.8% (5 rounds) |
| Random forest | 81.4% / 50.2% (5 rounds) | 89.2% / 48.3% (5 rounds) |

10. Fast activity on the scalp also picks up muscle tension in the head and jaw: Muthukumaraswamy, "High-frequency brain activity and muscle artifacts in MEG/EEG: a review and recommendations", Frontiers in Human Neuroscience, 2013. https://doi.org/10.3389/fnhum.2013.00138. Run 8 below takes out the parts where muscle is strongest.
11. An earlier study of 109 people also found the fast bands identified people better than the slow ones: Demuru and Fraschini, 2020. https://arxiv.org/abs/2001.09424

# Run 7: is it just muscle? Partly withdrawn (plan committed before its scores: open-data/PLAN-7.md commit a4ff364, scores commit 425da3f, score7.py, scores-v7.json)

- Withdrawn: its three rows with a fast band taken out. Every band is a share of that wire's 0.5 to 45 Hz total, and run 7 kept the old shares, so the slow numbers still carried the fast power. A review before release caught it. See open-data/RESULT-7.md. Run 8 replaces them.
- Still stands, because it keeps all five bands: edge wires removed, 23.9% (1663 of 6970) and 58.4% (1044 of 1788).
- Plan saved 13:41:49, scores 13:41:52 UTC, December 27, 2026. It was planned after run 6 was known.

# Run 8: run 7 done right (plan committed before its scores: open-data/PLAN-8.md commit c6b8b1a, scores commit ac56504, score8.py, scores-v8.json)

The same task, pieces, split and model as run 6. Only the numbers it may use change, and the shares are worked out again from only the bands that are kept. Plan saved 14:35:32, scores 14:35:36 UTC, December 27, 2026: the script takes about a second.

| Numbers used | Dementia data, 88 people (guessing 1.1%) | Parkinson's data, 149 people (guessing 0.7%) |
|---|---|---|
| Everything (test 6) | 34.7% (2418 of 6970) | 64.3% (1149 of 1788) |
| No gamma, all wires | 27.6% (1924 of 6970) | 49.3% (881 of 1788) |
| No gamma or beta, all wires | 17.0% (1184 of 6970) | 32.6% (582 of 1788) |
| No gamma, no edge wires | 17.6% (1227 of 6970) | 44.0% (787 of 1788) |
| No gamma or beta, no edge wires | 12.1% (841 of 6970) | 26.5% (474 of 1788) |
| No gamma or beta, no edge wires, no back wires | 9.7% (674 of 6970) | 20.6% (368 of 1788) |

- Edge wires: Fp1 Fp2 F7 F8 T3 T4 T5 T6 (the second dataset calls the last four T7 T8 P7 P8). Back wires: O1 O2.
- Wires left in the last row, dementia (9): F3 F4 C3 C4 P3 P4 Fz Cz Pz. Parkinson's (8): F3 F4 C3 C4 P3 P4 Fz Cz.
- Last row against guessing: about 8 times (9.7 / 1.14) and about 31 times (20.6 / 0.67).
- Not blind: three of the Parkinson's numbers and a smaller version of the dementia test were seen while checking run 7, before plan 8.
- Limit: slow signals can still carry some muscle and eye movement, so this can't prove what is brain. Fewer numbers can also make it harder to name anyone, so the drop is not a measure of how much was muscle. Same visit only.
- Re-run on a second computer from the files in plan-history.bundle: all 12 counts the same.

Plan 5 (my own count of how papers on these recordings tested) was stopped before any paper was labeled, because the dataset's authors had already published that count (item 9). See open-data/PLAN-5-paper-count.md and RESULT-5.md.
