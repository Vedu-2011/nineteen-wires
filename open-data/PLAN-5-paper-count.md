# Plan 5: how papers that used OpenNeuro ds004504 tested their models
Written before any paper is labeled. Time of commit is in git log.

## Question
Among published papers that trained a classifier on OpenNeuro ds004504 (Miltiadous et al. 2023, 88 people),
how many tested with pieces of the same person on both sides of the split, how many kept people apart,
and what scores does each group report?

## Search (run Dec 26-27 2026)
Web search terms: "ds004504" EEG classification; "Miltiadous" "88" Alzheimer frontotemporal EEG dataset classification accuracy;
"A dataset of EEG recordings from Alzheimer's disease, Frontotemporal dementia and healthy subjects" cited classification;
"OpenNeuro" "ds004504" deep learning; same with "leave-one-subject-out"; same with "10-fold".
Every paper the searches return goes in the list (LIST.csv), including the ones left out, with the reason.

## A paper counts if
1. It says it used ds004504 (by id, or by citing the dataset paper with 36 AD / 23 FTD / 29 healthy), and
2. it reports a classification score for at least one of: AD vs healthy, FTD vs healthy, AD vs FTD, or three classes, and
3. I can read its method words (full text, or an abstract that states the split). If not: label "couldn't read".
Left out: the dataset's own papers by its authors are INCLUDED and marked; reviews, papers with no classifier, duplicates/preprints of the same work (keep the journal version).

## Labels (from the paper's own words only)
- APART: says leave-one-subject-out, subject-wise / subject-independent split, or that no person is in both train and test.
- MIXED: says pieces/epochs/windows/segments were split or cross-validated without regard to person (e.g. "epochs were randomly split 80/20", "10-fold cross-validation on the segments"), or describes it as subject-dependent.
- CAN'T TELL: cross-validation or a split is named but the unit (person or piece) is not stated, or the words are unclear.
- BOTH: reports both ways; record both scores.
I do not call any paper wrong. I record what its method section says.

## Two passes
Pass 1: I read the quoted split sentences (asked for without scores) and label.
Pass 2: a separate reader (the fetch tool's model) is given the label rules and the page and labels on its own, told not to report scores.
Agreement = papers with the same label / papers labeled by both. Disagreements become CAN'T TELL unless the quote settles it; both labels are kept in the list.
Scores are collected in a third step, after the labels are fixed: the headline accuracy for AD vs healthy if given, else the paper's main reported accuracy (noted which).

## What I will report
Totals first: n papers found, n counted, n APART / MIXED / CAN'T TELL / BOTH / couldn't read. Median and range of the reported score per group.
Named baseline: the APART group. A higher score in the MIXED group is a link, not proof of cause (models, features and tasks differ).
If fewer than 8 papers can be labeled APART or MIXED, I report the count only and no comparison.
This is a web search, not a full systematic review; I will say so.
