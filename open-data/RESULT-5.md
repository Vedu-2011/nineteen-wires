# Plan 5 result: stopped before labeling. The count already exists.
Dec 27 2026, ~07:15 UTC. The first three searches found that the dataset's own authors published this count in May 2026.
No paper was labeled by me. I use their numbers, with the link, and make no count of my own.

Source: Miltiadous A, Ntetska A, Aspiotis V, Moustakli E, Tsipouras MG, Tzallas AT, Giannakeas N, Glavas E, Angelidis P, Tzimourta KD.
"The AHEPA EEG benchmark: setting the standard for machine learning in dementia diagnosis, a scoping review."
Cognitive Neurodynamics 20(1):95, 2026. doi:10.1007/s11571-026-10464-w. https://pmc.ncbi.nlm.nih.gov/articles/PMC13184051/ (CC BY 4.0)
(AHEPA is the hospital the ds004504 recordings come from.)

Quotes (read twice, in two separate fetches, same words both times):
- "Forty-six studies were reviewed and stratified into three validity tiers"
- "12 studies were categorized as validity 1, 12 studies as validity 2, and 22 studies categorized as validity 3"
- "for AD versus Cognitively Normal controls, mean accuracy decreased from 90.81% overall to 82.11% in Validity-1 studies"
- "for FTD versus controls, accuracy dropped from 86.53% to 75.18%"
- "weaker validation protocols were associated with systematic increases of 7–10% points in reported accuracy"
- "Validity 3 studies often exhibited methodological issues such as data leakage."
Their first check (C1) is that no person is in both training and testing.
NOT in the part I could read: an exact count of how many of the 46 mixed pieces of the same person. Do not state one.

Related work found in the same search (say so on /how/):
- github.com/jgtux/eeg-dementia-leakage (README dated Dec 10-13 2026): measures the same leak on ds004504 with scripts and notebooks
  (3 classes: 0.918 shuffled pieces vs 0.573 by person, balanced accuracy). No browser tool; label shuffle only as a 5-run sanity check on the by-person split.
