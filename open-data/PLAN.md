# Test plan, written before any score was computed (Dec 26 2026, ~2:30 PM PT)

Data: OpenNeuro ds004504 v1.0.9 (CC0), the preprocessed recordings in derivatives/. 88 people: 36 Alzheimer's (A), 23 frontotemporal dementia (F), 29 healthy (C). 19 scalp channels, eyes closed, 500 Hz.

Main question: from the brain waves alone, Alzheimer's or healthy? (65 people: 36 A, 29 C.)

Features: each recording is cut into 4-second windows with no overlap. For each window and channel, the share of 0.5-45 Hz power in delta 0.5-4, theta 4-8, alpha 8-13, beta 13-25, gamma 25-45 (Welch, 2 s segments). A person's features are the median over their windows: 19 x 5 = 95 numbers. No age, sex or MMSE is given to the model.

Model: logistic regression with an L2 penalty on standardized features. Penalty C picked from {0.001, 0.01, 0.1, 1} by 5-fold cross-validation inside the training people only.

Test: leave one person out. Each person is scored by a model that never saw any of their data. Scaling and C are refit in every fold.

Baselines, fixed now:
1. Always say Alzheimer's: 36/65 = 55.4%.
2. One number: (theta share) / (alpha share), averaged over all channels, with the cut-off picked on the training people in each fold.

Win rule: the model wins only if its leave-one-person-out accuracy is above both baselines. If the 95% ranges overlap I will say so.

Reported no matter what: accuracy, sensitivity, specificity, AUC, with 95% bootstrap ranges over people (2,000 resamples); the confusion table.

"Can't tell" rule, fixed now: if the model's probability is between 0.35 and 0.65 it says "can't tell". Report how many people get an answer and accuracy on those.

Leak check: score the same kind of model on single 4-s windows two ways: (a) windows shuffled into 10 folds, so the same person is in training and test; (b) grouped by person. Report both. I expect (a) to be much higher; that gap is the leak.

Specificity check on frontotemporal dementia: train on all 65 A + C people, score the 23 F people. Report how many are called Alzheimer's. Also a leave-one-person-out A vs F model with the same recipe.

Not allowed: changing features, model, bands or thresholds after seeing these scores and reporting only the best. Any later change is reported next to these first numbers.
