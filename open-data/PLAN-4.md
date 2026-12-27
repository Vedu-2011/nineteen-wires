# Fourth run: the tester on a second public dataset. Written before its scores (Dec 26 2026, ~6:30 PM PT)

Why: the coin-flip result so far is from one hospital's data. Does the tester show the same thing on different people, a different disease, a different lab and raw (uncleaned) recordings?

Data: OpenNeuro ds004584 v1.0.0 (CC0), resting EEG, eyes open, 149 people: Parkinson's disease and controls (group column of participants.tsv). I use the raw recordings as released, no cleaning.

Features: the same recipe as run 1. 4-second windows, share of 0.5-45 Hz power in the five bands per channel (Welch, 2 s segments). Channels: the 19 standard ones (Fp1 Fp2 F3 F4 C3 C4 P3 P4 O1 O2 F7 F8 T7/T3 T8/T4 P7/T5 P8/T6 Fz Cz Pz); if one is missing from the data set it is dropped for everyone. 30 windows per person, evenly spaced through the recording (a person with fewer than 30 windows is left out, and I say how many).

Test: the exact tool maths (open-data/tool_ref.py, TOOL-SPEC.md): nearest neighbor, usual test (row mod 10) and strict test (person mod 10), on the real labels (Parkinson's vs control) and on the 5 fixed coin-flip labelings.

Reported no matter what: all four numbers and the 5 coin-flip repeats. If the usual test does NOT score well above 50% on coin flips here, I say that the fingerprint effect did not show up on this dataset.
