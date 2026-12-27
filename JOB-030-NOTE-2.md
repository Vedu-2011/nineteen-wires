# Note 2 for job 030 (planner, Dec 26 7 PM PT). Wording only; this wins over the job and the first addendum.

AI judges caught a real mismatch: the tool does NOT test the visitor's model or its score. It runs ITS OWN simple nearest-neighbor model on the visitor's numbers. Every place in the site must say that truthfully:
- Name of the tool and its section: "Check your own numbers" (not "check your own test" or "test your model").
- One plain explanation before the first percent on the page and on /check/: "Each recording is cut into short pieces. Shuffling the pieces puts the same person on both sides of the test, so an AI can score well just by recognizing the person."
- On /check/: "It doesn't run your model. It runs a simple model of its own on your numbers, two ways. If made-up coin-flip groups score high the usual way, a shuffled score on these numbers can't be trusted, whatever model made it."
- What the file must be, in a small table: one row per piece of a recording; column 1 = which person; column 2 = the group (two groups); the rest = your numbers.
- Under every result: "'No problem found' can still be wrong. This uses one simple model, so a stronger model might recognize people from numbers this one can't. It only looks for this one mistake."
- Never write "see if your score is real" or "tests your AI".
- The Parkinson's dataset was recorded with eyes OPEN and the dementia one with eyes CLOSED. Say so where both appear.
- One linking line above the man: "A score that isn't real ends up as a wrong answer about a person."
Add these phrases to the browser tests as text checks, and a test that the banned phrases do not appear anywhere in the built site.
