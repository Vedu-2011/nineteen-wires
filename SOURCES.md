# Sources

1. "75 percent of 55 million people with dementia are not diagnosed worldwide", an estimated 41 million; as high as 90% in lower-to-middle-income countries. Alzheimer's Disease International, World Alzheimer Report 2021 news release, Sept 21 2021. https://www.alzint.org/news-events/news/over-41-million-cases-of-dementia-go-undiagnosed-across-the-globe-world-alzheimer-report-reveals/
2. Frontotemporal dementia: "On average, it currently takes 3.6 years to get an accurate diagnosis." "FTD is frequently misdiagnosed as Alzheimer's, depression, Parkinson's disease, or a psychiatric condition." "most FTD cases occur between 45 and 64." Association for Frontotemporal Degeneration. https://theaftd.org/what-is-ftd/disease-overview
3. Leak in published EEG AI: in a review of 63 deep-learning EEG papers, "only 17 (27.0%) unambiguously avoided this type of data leakage". In their own Alzheimer's test, accuracy was 99.8% with windows of the same person in training and test, and 53.0% when people were kept apart. Brookshire and others, Frontiers in Neuroscience 2024. https://doi.org/10.3389/fnins.2024.1373515
4. Data: Miltiadous and others, "A Dataset of Scalp EEG Recordings of Alzheimer's Disease, Frontotemporal Dementia and Healthy Subjects from Routine EEG", Data 2023, https://doi.org/10.3390/data8060095. OpenNeuro ds004504 v1.0.9, license CC0, https://openneuro.org/datasets/ds004504. 88 people recorded at AHEPA General University Hospital of Thessaloniki: 36 Alzheimer's, 23 frontotemporal dementia, 29 healthy. 19 scalp electrodes, eyes closed, sitting. I used the cleaned recordings in derivatives/.
5. The dataset authors' own review of papers on this data: Miltiadous and others, "The AHEPA EEG benchmark", Cognitive Neurodynamics 2026, https://doi.org/10.1007/s11571-026-10464-w (listed because the dataset asks users to cite it).

# My numbers

From data/scores.json. This was the first and only scoring. The plan was committed before it, see open-data/PLAN.md.

- Alzheimer's vs healthy, 65 people, each scored by a model that never saw them: 48 right (73.8%, 95% range 63.1 to 84.6). Caught 27 of 36 with Alzheimer's; cleared 21 of 29 healthy. AUC 0.808 (0.698 to 0.913).
- Always saying Alzheimer's: 36 of 65 (55.4%).
- ONE number (theta share / alpha share, cut-off picked on the training people): 47 right (72.3%). My 95-number model did NOT clearly beat it (difference range -7.7 to +10.8 points). The AI is mostly measuring how slow the waves are.
- "Can't tell" rule (probability between 0.35 and 0.65, fixed before scoring): it answers for 45 of 65 and is right on 38 of those (84.4%, range 73.7 to 95.0). It says can't tell for 20.
- Frontotemporal dementia, 23 people, scored by the Alzheimer's-vs-healthy model: 16 of 23 land on the Alzheimer's side of 0.5. With the can't-tell rule: 13 "Alzheimer's", 5 "can't tell", 5 "healthy".
- Alzheimer's vs frontotemporal, same recipe, 59 people: 36 right (61.0%), the same as always saying Alzheimer's (36 of 59). It could not tell them apart (AUC 0.331; it called 20 of 23 FTD people Alzheimer's).
- Leak check on 13,282 four-second windows: 82.3% when windows are shuffled (same person in training and test), 72.8% when people are kept apart. The wrong way looks 9.5 points better.
- sub-085: man, 64, frontotemporal dementia. The model's Alzheimer's probability for him: 0.9987, shown on the site as 99.9%.
- The waves on the site are a 10-second piece of each person's recording. The AI used the whole recording.

# Sources and numbers on slow waves

6. Slowing in Alzheimer's is textbook: EEG in Alzheimer's shows "an increase of widespread delta and theta activity as well as a reduction in posterior alpha and beta activity." Tsolaki and others, Electroencephalogram and Alzheimer's Disease: Clinical and Research Approaches, International Journal of Alzheimer's Disease, 2014. https://doi.org/10.1155/2014/349249
7. That same review says the EEG is "usually normal" in frontotemporal dementia, so I do not claim that the disease slows brain waves in general. What I measured in this data: the theta/alpha number (whole recording, middle person of each group) was 1.40 for healthy, 2.91 for Alzheimer's and 2.30 for frontotemporal dementia; 21 of the 23 frontotemporal people were above the healthy group's middle value. In these recordings, the people with frontotemporal dementia had slower rhythms too, so the AI put most of them on the Alzheimer's side.
8. Ages in the data: healthy 57 to 78, Alzheimer's 49 to 79, frontotemporal 44 to 78.
