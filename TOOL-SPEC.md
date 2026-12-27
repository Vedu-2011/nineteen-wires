# "Check your own test" tool: exact spec (the browser must match tool_ref.py to 4 decimals on both sample files)

Input: a CSV. Column 1 = person id (any text). Column 2 = label (exactly two different values). Every other column = a number (one row per window or segment of a recording). First row = header.
People are numbered 0, 1, 2... in order of first appearance. Labels are sorted as text; the first is class 0.

Model: nearest neighbor, k = 1, squared Euclidean distance, on standardized numbers. Standardize with the TRAINING rows' mean and population standard deviation (divide by n; a zero deviation becomes 1). Ties go to the lowest training row index.

Two tests, 10 folds each:
- Shuffled: fold = row index mod 10 (row 0 is the first data row).
- By person: fold = person number mod 10.
Accuracy = correct test rows over all rows, summed over the 10 folds. Skip a fold with no test rows or no training rows.

Coin-flip test, repeats r = 0..4: person k gets label (((k * 2654435761 + r * 40503) mod 2^32) >> 7) & 1. In JS use BigInt or split the multiply so it is exact. Run both tests on those labels. Report each repeat and the mean.

Limits in the browser: at most 6,000 rows and 400 number columns; if the file has more rows, keep every n-th row so that at most 6,000 remain and SAY SO on screen. Run in a Web Worker with a progress bar. Nothing is uploaded: say so, and make it true (no network call at all while checking; test it).

What the screen says (plain words, numbers always shown):
- "Usual test (windows shuffled): X%. Strict test (people kept apart): Y%." and the gap in points.
- "Coin-flip groups, where there is nothing real to find: usual test Z%, strict test W%."
- Verdict, fixed rule: if the coin-flip usual-test mean is 60% or more: "These numbers can recognize people. A shuffled test on them can't be trusted." Otherwise: "I found no strong sign of person leak in this file." Always add: "This checks one kind of mistake with one simple model. It does not prove a test is sound."
- Errors in plain words: fewer than 2 labels, more than 2 labels, fewer than 20 people ("too few people to keep apart fairly"), text in a number column (name the column and row).

Reference answers (made by open-data/tool_ref.py):
- data/sample-windows.csv (1,950 real windows, 30 from each of the 65 Alzheimer's and healthy people): data/sample-reference.json
- data/sample-no-leak.csv (made-up numbers with a real group difference and NO person fingerprint; say "made-up" wherever it is offered): data/sample-no-leak-reference.json

## Third readout: "Can these numbers name the person?" (added Dec 26 2026; it never changes the verdict)

For each person, take their rows in file order, n rows. a = floor(n*0.4 + 0.5). If a < 1 skip the person. Train = first a rows, test = last a rows. Standardize with the train mean and standard deviation (sd 0 -> 1). Nearest neighbor by squared distance, first minimum wins. Score = test rows given the right person / test rows. Guessing = 1 / people.

- "First minimum": training rows are ordered by person (order of first appearance), then file order.
- "People" in the guess are the people who were not skipped. In all three samples nobody is skipped.
- The rows are the ones the checker kept (at most 6,000).
- If anyone has fewer than 5 rows, the screen says the number is rough. If nobody could be tested, it says it can't tell.

The screen says: "From one row, it named the right person X% of the time. Guessing gets Y%." and "High here means your numbers carry who the person is. That is what a shuffled test can score on."

Counts that must match exactly: sample-windows.csv 205 of 780 (26.3%, guessing 1.5%); sample-no-leak.csv 15 of 480 (3.1%, guessing 1.7%); sample-second-dataset.csv 1149 of 1788 (64.3%, guessing 0.7%).
