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
