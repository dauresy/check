# Do the equations help? A test on the Pecos page (2026-12-10)

Code: `src/pecos_eqtest.js` (the card "Do the equations help?" on the page, and `PecosEqTest.simulate()`); the decision code it exercises is `PecosChat.core.decide` in `src/pecos_chat.js`, the same function the chat calls. Checks: part C of `tests/pecos_chat_questions.html` (120 checks), and `tests/pecos_case_crosscheck.html` (the registered runs, 5,184 rows, unchanged). Run it on the page: Example: Pecos, card "Do the equations help?", button "Run the test" (0.3 s).

## What the equations decide on this page

E1 to E4 decide **which finished run the person meant**, and whether to answer, answer on an assumption, ask one thing, say that no run matches, or decline. They do not compute the hydrology: the figures come from the runs and the river profile. So the test is about that decision only. The irrigation and discharge routes use the site as the only choice; the page shows the three sites there.

## The test

A simulated person has one of the 28 runs in mind and says a random non-empty part of it (site, volume, schedule, years): 308 requests (14 recent runs × 15 subsets, 14 early runs × 7 subsets with the years always named). 40 more ask for a combination that was never run. The text is generated and read by the page's own parser (it read all 42 complete requests correctly). If the page asks, the person answers truthfully. Scored: right run; **wrong figure** (a figure of the reply, the share at Girvin, the share of the river on the lowest-flow days or the share that reaches the Rio Grande, off by more than 20 points of the release, or the flow at Girvin off by more than a factor 1.5); questions asked; declined. Cost = κ per question + loss of the reply (a decline costs 0.5).

## Result at κ = 0.3

| Way of deciding | Questions per request | Right run | Wrong figure | Declined | Cost |
|---|---|---|---|---|---|
| Form: asks for every missing word | 1.36 | 100 % | 0 % | 0 % | 0.41 |
| Closest run, never asks (no equations) | 0 | 50 % | 36 % | 0 % | 0.44 |
| E1 to E3, declines instead of asking | 0 | 37 % | 0 % | 61 % | 0.31 |
| E1 to E4 as the page had them this morning | 0.75 | 94 % | 0 % | 0 % | 0.24 |
| E1 sums over the matched words (new), wrong run | 0.75 | 94 % | 0 % | 0 % | 0.24 |
| same, loss counts a wrong number | 0.75 | 94 % | 0 % | 0 % | 0.24 |

By how many words the person says (questions per request): 1 word: form 2.14, equations 1.22; 2 words: 1.33 and 0.71; 3 words: 0.60 and 0.30; 4 words: 0 and 0. The equations ask about half as much as the form and give no wrong figure; the closest run, which never asks, gives one reply in three with a wrong figure; without E4 the page has to decline 61 % of the requests.

At κ = 0.5 asking stops paying: E1 to E4 (0.32) and E1 to E3 (0.31) cost the same. The rule is not better everywhere, only over the range κ = 0.1 to 0.3 (cost curve on the page).

## What changed because of the test

1. **E1 now sums over the words matched** (the formula says a sum over the evidence; the page used one verdict per run). With one verdict per run, the largest probability a single exact match can reach is 0.897, so at κ = 0.1 the page declined 100 % of the requests (cost 0.58) and at 0.2, 10 %. With the sum, three matching words reach 0.9994, κ = 0.1 declines 1.6 % (cost 0.10), and the slider can start at 0.05. Code: optional `state.items` in `PecosDecision.e1` (no effect when absent; the registered cross-check is unchanged).
2. **Why this question** (E4): the question carries the reason, from the runs that are still possible: "depending on it, 56 to 100 % of the release reaches the Girvin gauge".
3. **A switch for the loss** in E3 and E4 (settings): "a different run" (registered, default) or "a different number". The version with the loss in the figures was built expecting that the page would stop asking what does not change the reply. **It does not change any decision in these 348 requests** (same questions, same wrong figures at every κ, also with a tolerance of 10 points and 40 points). The reason is in the data: what the person leaves out is almost always the site or the volume, and both move the figures (site: up to 44 points at Girvin, 30 at the Rio Grande; volume: the flow, × 29.7); the schedule moves them little (loss 0.52 between the dry year and June to September) but the page already reads "no schedule" as every day, with high probability. It stays as a switch and as the reading of what each question is worth; it is not the default, and the claim that it improves the page is not made.

## E5 and the expert study

* E5 (coverage): the recent runs cover 14 of the 60 combinations of site, volume and schedule (card, section 4). E5 would set γ, the weight of "no run matches", from the share of requests outside what is known; here γ stays 0.5 because nobody knows what people ask. The page can only say which combinations are in a gap. A log (with consent) of requests that fall in gaps is what would feed it.
* The actions of the page are the moves of the group owner's replies (card, section 3): answers, hedged answer with its condition (M-HEDGE, M-COND, EXP-PRECOND), one request for one thing (Q-QUANT, Q-CLARIFY, rung 3), "says what it cannot say" (EXP-LIMIT). He answered directly in 72 % of 50 random answered threads and asked in 26 %; his one strong separator, J2 (does the first message hold what is needed to name an answer), became a number here: the expected loss of the best reply against κ. The correspondence is an argument, not a validation.

## Limits

Simulated people who know the run they mean and answer truthfully: this tests the decision, not whether real people are served; a trial with the people who would ask (a permit reviewer, a rancher, a planner, an operator) is what would show value. Equal weight on the 28 runs; what counts as a wrong figure, κ and the cost of a decline are assumed (a stricter and a looser tolerance are on the page). The loss uses the figures of the same runs that the test then uses: nothing is held out. p is the probability of the run, not of the hydrology.

## Added the same day: what the runs cannot answer (salts, crops, fish) and volumes that were not run

**A failure found by asking.** Questions about salts, soil salinity, crops or fish were answered with a flow table, the water-table rise or the land-use layer, as if that were the answer ("How much salt does the treated water add at Girvin?" returned a table of flows). The equations choose a run; nothing asked whether the *quantity* asked about is held by any run.

* **A ledger of what has been run** (E5): flow, water table (4.2 MGD only) and where a discharge goes are run; salts, effect on crops and soils are not run; fish, wildlife, health and drinking water are not something the model computes (`PecosChat.core.ledger`, card section 5).
* **E1 and E3 on the quantity**: if the words name a quantity no run holds, "none of the known" takes the probability and the reply says **Not run: …**, adds what the runs do say about the water when the question has a site or an irrigation route, and shows "Why this reply?" with the ledger. No flow or water-table figure stands in for the missing quantity. Spanish questions too.
* **Measured on a hand-written bank** (written after seeing the failures, so it tests the wording, not what people ask): 21 of 21 questions about what was not run are recognised (before, 14 of them were answered with a figure about something else, the other 7 fell to the help text); 0 of 16 questions the page can answer are flagged by mistake ("Salt Creek" is site A, "bed conductivity" is a channel-bed question).
* **A range for a volume that was not run** (E2): a volume between two that were run (7 MGD at site B, between the runs at 4.2 and 10) used to get "no run, I will not make up a number". It now gives the range of the two neighbouring runs (shares as they are, flow scaled to the volume) and says it is a bracket, not a run. Outside the volumes that were run (40 MGD) or for a schedule with one run only, it still says there is no run and gives no range.
* **Not done yet:** a range for salts in the river. It needs the concentration of the treated water (which no run holds; the person would type it) and the observed salinity of the river at Girvin and Orla (USGS), and it would be a bracket from the water that arrives (salt that does not react travels with the water; the evaporation is 1 to 2 %), not a model result. The salt run itself is the thing that would replace it.

## What is known about the treated water (measured, not run)

The salt, crop and fish questions now also say what **is** known about the water, from the Texas Produced Water Consortium pilot-plant report (17 April 2026; 60 samples, 5 pilots, Permian Basin, August 2024 to June 2025; `src/pecos_wq_data.js`, typed by hand from its Table 5 and sections 3.3 and 3.4). The figures are labelled as measured in pilots, not as results of the runs:

| mg/L (average of detected values) | raw produced water | desalinated | polished |
|---|---|---|---|
| dissolved salts (TDS) | 131,117 | 317 | 352 |
| chloride | 77,005 | 37.6 | 80.5 |
| boron | 58.0 | 5.14 | 5.32 |
| ammonia | 620 | 21.9 | 6.46 (below 1 where polishing was robust) |

* Toxicity of undiluted polished water: no toxicity in 85 of 95 test endpoints (desalinated only: 3 of 16). Drinking-water limits (TCEQ): 75 of 76 comparable limits met. The report says boron has to be removed before crop irrigation and ammonia before surface discharge.
* **Salt in the river, as a bracket and not a model result.** For a release that has a run (or lies between two runs), the reply says what share of the river at Girvin the released water would be on the lowest-flow days (for example 74 % for 4.2 MGD at site A) and the mixing identity: salinity there = share × treated water + (1 − share) × the river's own. The river's own salinity is not on the page, so no concentration at Girvin is given.
* Limits: pilots of 20 to 800 barrels a day, not all with optimised polishing; averages of detected values; the water released at the sites has not been measured; no draft permits for discharge or land application had been issued. No salt run has been made.
* Also fixed: "How much salt does 7 MGD at site A add at Girvin?" read Girvin as the release site because "add" was taken as the verb of releasing.
* Length: replies to the stakeholder questions are 140 to 300 characters; the salt, crop and fish replies about 450 (the test now fails a reply over 560); anything longer is in the folded details.
* "What can I ask?" now lists the new kinds (agriculture with the water table, crops and soil as not run, salts and fish as not run, a volume that was not run, what has been run). The test opens every question the list quotes and checks that each gets its own answer and not the help text.
