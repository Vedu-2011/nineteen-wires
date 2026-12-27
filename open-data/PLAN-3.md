# Third run: the coin-flip test. Written before its scores (Dec 26 2026, ~6:15 PM PT)

Question: how much can the usual way of testing brain-wave AI be trusted? I give every one of the 88 people a label by coin flip ("group heads" or "group tails"). There is nothing real to learn. An honest test must say about 50%.

Data: the same 4-second windows and 95 numbers per window as run 1, all 88 people (17,419 windows).

Two models, fixed now: (a) nearest neighbor (k = 1) on standardized numbers; (b) logistic regression, C = 0.1 (the run 1 leak-check model).

Two ways of testing, 10 folds each: (1) windows shuffled, so the same person is in training and test; (2) people kept apart (grouped by person).

Repeat with 20 different coin-flip labelings (seeds 0 to 19). Report for each model and each way: the mean accuracy over the 20 and the lowest and highest.

Also, with the REAL labels (Alzheimer's vs healthy, 65 people, 13,282 windows): the same four numbers for the nearest-neighbor model (logistic regression was already reported in run 1: 82.3% and 72.8%).

What I expect: shuffled windows score far above 50% on coin flips, people-kept-apart scores near 50%. Whatever comes out is reported.
