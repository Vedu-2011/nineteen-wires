# Sixth run: what makes a person recognizable, and do other models fall for coin flips too? Written before its scores (Dec 26 2026, ~11:25 PM PT)

Why: AI judges asked (1) which brain rhythms or scalp wires make a person recognizable, and (2) whether the coin-flip result holds for more than one simple model.

## Part A: "Who is this?" (person recognition)
Task: from ONE 4-second piece, name the person it came from. Chance is 1 in the number of people.
Data: the same window features as runs 1, 3 and 4 (share of power in 5 bands per wire). Nothing new is computed from the recordings.
- Dementia data (ds004504, 88 people, 19 wires): each person's windows in time order. Train = first 40% of the windows, test = last 40%, the middle 20% is dropped so train and test pieces are not neighbors in time.
- Parkinson's data (ds004584, 149 people, 18 wires, 30 evenly spaced windows each): train = first 12, test = last 12, middle 6 dropped.
Model: the tool's own model (nearest neighbor on standardized numbers; standardizing fitted on train).
Score: share of test pieces given the right person (top-1).
Reported for: all numbers; each band alone (delta, theta, alpha, beta, gamma; 19 or 18 numbers each, so the comparison across bands is fair);
each scalp region alone (frontal Fp1 Fp2 F3 F4 F7 F8 Fz; central C3 C4 Cz; temporal T3 T4 T5 T6; parietal P3 P4 Pz; occipital O1 O2). Regions have different numbers of wires, so I print the count next to each and do not rank regions as if they were equal.
Also: recognition by group on the dementia data (Alzheimer's, frontotemporal, healthy people's pieces separately scored, same 88-way task).
Reported no matter what. If recognition is near chance, the "it recognizes the person" explanation is not supported by this test and I will say so.
Limit known before running: both halves come from the same recording session, so this shows recognition within one visit, not across days.

## Part B: more models on coin flips
Models: nearest neighbor (the tool's), logistic regression (L2, C=0.1), random forest (200 trees, default depth, seed = repeat number).
- Dementia data: same protocol as run 3 (88 people, coin labels from seed s, 10-fold shuffled vs 10 groups of people). Nearest neighbor and logistic regression are already done with 20 repeats (run 3); random forest gets 5 repeats (s = 0..4) because it is slow. I report the repeat count beside each.
- Parkinson's data: same protocol as run 4 (the tool's 5 fixed coin labelings, row mod 10 vs person mod 10). Nearest neighbor is already done; logistic regression and random forest are new.
Reported no matter what, including if a model does NOT fall for it.
