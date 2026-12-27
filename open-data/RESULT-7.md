# Test 7: part of it is withdrawn

Test 7 took out gamma, beta and the edge wires, one after the other, to see if the person could still be named.

**Withdrawn:** every row of test 7 with a fast band taken out (`2_no_gamma`, `4a_no_gamma_no_edge` and `4b_no_gamma_no_beta_no_edge` in `scores-v7.json`), and the sentence in `PLAN-7.md` about what a high score there would mean.

**Why:** each band number is that band's share of the wire's 0.5 to 45 Hz total, so the five shares add up to about 1. `score7.py` dropped the gamma and beta shares but did not work out the others again. So the slow shares still showed how much fast activity there was. A review found this before anything went on the live site.

**Still stands:** `3_no_edge_wires`. It keeps all five bands, so nothing is missing from the shares.

**What replaces it:** test 8 (`PLAN-8.md`, `score8.py`, `scores-v8.json`). It works out the shares again from only the bands that are kept.

`PLAN-7.md`, `score7.py` and `scores-v7.json` are here exactly as they were saved.
