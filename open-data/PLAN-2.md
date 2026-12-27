# Second run: front against back. Written before this run's scores (Dec 26 2026, ~6:05 PM PT)

Why: my first run could not tell Alzheimer's (A) from frontotemporal dementia (F): 36 of 59, the same as always saying Alzheimer's. I had only looked at how slow the waves are everywhere. Frontotemporal dementia starts in the front of the brain and Alzheimer's hits the back rhythm, so the next question is WHERE the slow waves are.

This is a second look at the same 59 people, after I saw the first results. I say so wherever I report it.

Features (10 numbers per person, from the same per-window band shares as run 1, median over windows):
- Front group: Fp1, Fp2, F3, F4, F7, F8, Fz. Back group: P3, P4, O1, O2, T5, T6, Pz.
- For each of the 5 bands: log(mean share in the front group / mean share in the back group). 5 numbers.
- For each of the 5 bands: log(mean share over all 19 channels). 5 numbers.

Model and test: exactly as run 1. Logistic regression, L2, C from {0.001, 0.01, 0.1, 1} by 5-fold CV inside the training people, leave one person out, same "can't tell" band 0.35 to 0.65, same bootstrap ranges.

Baselines: always Alzheimer's = 36 of 59 (61.0%); run 1's model = 36 of 59.

Win rule: it helps only if leave-one-person-out accuracy is above 36 of 59 AND the 95% range of (model minus always-Alzheimer's) is above zero. Otherwise I report that looking at front against back did not help either.

Also reported: sensitivity for each disease, AUC with range, and a 5-number version (front/back ratios only) so it is clear which half matters. No other variants. Whatever comes out is reported.
