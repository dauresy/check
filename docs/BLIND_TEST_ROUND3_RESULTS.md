# Round 3 (faults taken from real forum threads): results

Scored **once** on 2026-10-19 with the rules frozen at tag `blind-v2-rules-frozen` (commit `fde6f73`), following `BLIND_TEST_ROUND3_PROTOCOL.md` (committed before scoring, with Amendment 2 fixing the metric definitions and the error classes before the run). 21 cases, all with an engine outcome. The raw scored file is `results_v3_scored_frozen.json` in the work folder; `docs/eval_metrics.json` has every number below in machine-readable form.

## Headline (the numbers fixed in advance)

| Group | Cases | Cause named (ERROR or WARN) | Named as ERROR | Any new ERROR/WARN |
|---|---|---|---|---|
| Faults that **stop the engine** | 15 | 0/15 (0%, 95% CI 0-20%) | 0/15 (0%, 95% CI 0-20%) | 0/15 (0%, 95% CI 0-20%) |
| Faults the engine survives and that **change results** | 4 | 0/4 (0%, 95% CI 0-49%) | 0/4 (0%, 95% CI 0-49%) | 0/4 (0%, 95% CI 0-49%) |
| Faults with **no effect** (not counted for or against) | 2 | 0/2 (0%, 95% CI 0-66%) | 0/2 (0%, 95% CI 0-66%) | 0/2 (0%, 95% CI 0-66%) |

## The requested metrics

| Metric | Round 3 (blind) | How it is computed |
|---|---|---|
| **Sensitivity** (faults whose cause was named) | **0/19 (0%, 95% CI 0-17%)** | named / (faults that stop the engine + faults that change results) |
| **Precision**, case level | undefined (the tool raised no new ERROR or WARN) | cases named / cases in which the tool raised any new ERROR or WARN |
| **Precision**, flag level | undefined (0 new flags) | new flags containing a `locate` keyword / all new flags (a lower bound) |
| **False-alarm rate** | **not measured in round 3** (no decoys) | see the next section for the other tests |
| **Coverage by class** | table below | sensitivity inside each error class |
| Families with no rules (ABSTAIN) | 0 cases | the tool says nothing about the family |

## False alarms: what has been measured elsewhere (not part of round 3)

| Test | Result | Status |
|---|---|---|
| Round 2 decoys (benign edits, blind) | 0/20 (0%, 95% CI 0-16%) | blind |
| Audit of 141 working model folders from 6 watersheds | 138 false errors before the rules were tuned, 0 false errors after | development result (rules tuned on these folders), see `evolution/`; 8 of the working folders still receive an ERROR naming a condition present in the folder (an unsorted station list, or a missing file reported by the model's own run log); the project counts these as true findings and the model owners have not confirmed them |
| Round 3 | not measured | no decoys; round 4 includes them |

## By family (round 3)

| Family | Stop: named | Change: named | Rules the tool states it has for the family |
|---|---|---|---|
| APEX | 0/4 (0%, 95% CI 0-49%) | 0/4 (0%, 95% CI 0-49%) | basic checks (empty control files, link file) only |
| APEX-MODFLOW | 0/2 (0%, 95% CI 0-66%) | n/a (0 cases) | basic APEX checks (empty control files, link file) only |
| MODFLOW 6 | 0/6 (0%, 95% CI 0-39%) | n/a (0 cases) | six checks: files named in name files exist, NPER, convergence failure in a listing, three IMS settings |
| SWAT-MODFLOW | 0/3 (0%, 95% CI 0-56%) | n/a (0 cases) | linkage, unit numbers, period alignment |

## Coverage by error class (round 3; classes assigned before scoring, Amendment 2)

| Class | Stop/change cases | Cause named | Cases |
|---|---|---|---|
| syntax or format of the data (malformed number or control record, unknown keyword, block structure) | 8 | 0/8 (0%, 95% CI 0-32%) | MF6F02, MF6F03, MF6F06, SMF01, SMF02, AMF01, AMF02, APF06 |
| a value outside its physical or allowed range | 3 | 0/3 (0%, 95% CI 0-56%) | MF6F04, APF03, APF05 |
| duplicate, conflicting or mis-ordered entries | 2 | 0/2 (0%, 95% CI 0-66%) | MF6F05, APF02 |
| missing, NaN or truncated data | 2 | 0/2 (0%, 95% CI 0-66%) | SMF04, APF07 |
| an index or identifier that is not in its list, or points outside what exists | 2 | 0/2 (0%, 95% CI 0-66%) | APF01, APF04 |
| a required line, block or package was removed | 1 | 0/1 (0%, 95% CI 0-79%) | MF6F01 |
| a file named in a control file does not exist | 1 | 0/1 (0%, 95% CI 0-79%) | APF08 |

Classes with fewer than 3 cases are reported but cannot be ranked. Class 8 (declared type or unit) has only no-effect cases, so it is not counted.

## Pooled with round 2 (both blind with the same frozen rules; NOT a new blind number)

Pooling shows how broad the gap is. Both rounds were designed by the same project, so the pooled figure carries the limits of both protocols.

| Group | Round 2 | Round 3 | Pooled |
|---|---|---|---|
| Stop the engine | 5/60 (8%, 95% CI 4-18%) | 0/15 (0%, 95% CI 0-20%) | 5/75 (7%, 95% CI 3-15%) |
| Change results | 0/19 (0%, 95% CI 0-17%) | 0/4 (0%, 95% CI 0-49%) | 0/23 (0%, 95% CI 0-14%) |
| Stop or change (sensitivity) | 5/79 (6%, 95% CI 3-14%) | 0/19 (0%, 95% CI 0-17%) | 5/98 (5%, 95% CI 2-11%) |

| Class (pooled, stop or change) | Cases | Cause named |
|---|---|---|
| a file named in a control file does not exist | 17 | 0/17 (0%, 95% CI 0-18%) |
| a required line, block or package was removed | 15 | 0/15 (0%, 95% CI 0-20%) |
| a value outside its physical or allowed range | 15 | 0/15 (0%, 95% CI 0-20%) |
| missing, NaN or truncated data | 14 | 0/14 (0%, 95% CI 0-22%) |
| an index or identifier that is not in its list, or points outside what exists | 11 | 0/11 (0%, 95% CI 0-26%) |
| a declared count does not match what is listed | 11 | 0/11 (0%, 95% CI 0-26%) |
| syntax or format of the data (malformed number or control record, unknown keyword, block structure) | 8 | 0/8 (0%, 95% CI 0-32%) |
| duplicate, conflicting or mis-ordered entries | 2 | 0/2 (0%, 95% CI 0-66%) |
| not assigned to a class | 5 | no rate quoted: the group is what was left after the missed cases were classified, so it is defined by the outcome |

The cases "not assigned to a class" are the ones the existing rules were written for (climate period, files named in SWAT2012 and MODFLOW 6 name files, IMS settings); they are where the 5 hits of round 2 came from. **Do not read this as a sensitivity inside covered classes**: the group is selected by the outcome. A real in-coverage rate needs the list of covered cases to be fixed before scoring, which round 4 provides by construction.

### Pooled, by family

| Family | Stop or change cases | Cause named |
|---|---|---|
| APEX | 22 | 0/22 (0%, 95% CI 0-15%) |
| APEX-MODFLOW | 12 | 0/12 (0%, 95% CI 0-24%) |
| MODFLOW 6 | 20 | 3/20 (15%, 95% CI 5-36%) |
| SWAT+ | 15 | 0/15 (0%, 95% CI 0-20%) |
| SWAT-MODFLOW | 16 | 0/16 (0%, 95% CI 0-19%) |
| SWAT2012 | 13 | 2/13 (15%, 95% CI 4-42%) |

## Which classes perform worst

Ranking by the pooled named fraction (lowest first, more cases first). Every class with at least 8 cases has 0 hits:

1. a file named in a control file does not exist: 0 of 17 named, 17 cases
2. a required line, block or package was removed: 0 of 15 named, 15 cases
3. a value outside its physical or allowed range: 0 of 15 named, 15 cases
4. missing, NaN or truncated data: 0 of 14 named, 14 cases
5. an index or identifier that is not in its list, or points outside what exists: 0 of 11 named, 11 cases
6. a declared count does not match what is listed: 0 of 11 named, 11 cases
7. syntax or format of the data (malformed number or control record, unknown keyword, block structure): 0 of 8 named, 8 cases
8. duplicate, conflicting or mis-ordered entries: 0 of 2 named, 2 cases

## Every case

| Case | Family | Class | Fault | Engine | Tool |
|---|---|---|---|---|---|
| MF6F01_required_block_removed | MODFLOW 6 | a required line, block or package was removed | gwf.dis without its DIMENSIONS block | BROKE | SILENT |
| MF6F02_option_keyword_typo | MODFLOW 6 | syntax or format of the data | SAVE_FLOWS misspelled SAVE_FLOW in the options block of gwf.nam | BROKE | SILENT |
| MF6F03_perioddata_letter | MODFLOW 6 | syntax or format of the data | a letter O in a number of the tdis perioddata block | BROKE | SILENT |
| MF6F04_no_active_nodes | MODFLOW 6 | a value outside its physical or allowed range | IDOMAIN 0 everywhere in gwf.dis | BROKE | SILENT |
| MF6F05_duplicate_chd_cell | MODFLOW 6 | duplicate, conflicting or mis-ordered entries | the same constant-head cell listed twice in gwf.chd | BROKE | SILENT |
| MF6F06_block_end_mismatch | MODFLOW 6 | syntax or format of the data | tdis dimensions block closed with END options | BROKE | SILENT |
| SMF01_array_control_record | SWAT-MODFLOW | syntax or format of the data | x.x in the control record of the TOP array of mf_1000.dis | BROKE | SILENT |
| SMF02_array_value_letter | SWAT-MODFLOW | syntax or format of the data | a letter O inside the first number of the TOP array | BROKE | SILENT |
| SMF03_cbc_text_unit | SWAT-MODFLOW | a declared type or unit does not match the file | the binary budget file declared as a text file in modflow.mfn | NO-EFFECT | SILENT |
| SMF04_riv_truncated | SWAT-MODFLOW | missing, NaN or truncated data | mf_1000.riv cut after 12 lines | BROKE | SILENT |
| AMF01_array_control_record | APEX-MODFLOW | syntax or format of the data | x.x in the control record of the TOP array of MODFLOW/mf_1000.dis | BROKE | SILENT |
| AMF02_array_value_letter | APEX-MODFLOW | syntax or format of the data | a letter O inside the first number of the TOP array | BROKE | SILENT |
| AMF03_cbc_text_unit | APEX-MODFLOW | a declared type or unit does not match the file | the binary budget file declared as a text file in MODFLOW/modflow.mfn | NO-EFFECT | SILENT |
| APF01_crop_id_unknown | APEX | an index or identifier that is not in its list, or points outside what exists | planting operation with crop 999, not in the crop list | BROKE | SILENT |
| APF02_operations_unordered | APEX | duplicate, conflicting or mis-ordered entries | planting and harvest rows exchanged: operations not in date order | CHANGED | SILENT |
| APF03_plant_phu_zero | APEX | a value outside its physical or allowed range | heat units to maturity 0 in the planting operation | BROKE | SILENT |
| APF04_fert_id_unknown | APEX | an index or identifier that is not in its list, or points outside what exists | fertilizer operation with fertilizer 999, not in the fertilizer list | BROKE | SILENT |
| APF05_sand_zero | APEX | a value outside its physical or allowed range | sand 0 % in every soil layer of the used soil files | CHANGED | SILENT |
| APF06_daily_syntax | APEX | syntax or format of the data | a letter O in a number of the daily weather file | CHANGED | SILENT |
| APF07_daily_blank_rain | APEX | missing, NaN or truncated data | rain field of the 1998 rows left blank in the daily weather file | CHANGED | SILENT |
| APF08_daily_deleted | APEX | a file named in a control file does not exist | the daily weather file is not in the folder | BROKE | SILENT |

## What this shows, and what it does not

* Round 3 was designed after the round-2 score was known, and its cases come from real forum threads. The frozen rules named the cause of none of the 19 faults that stop the engine or change results, and the tool raised no new finding at all on any of the 21 copies. This agrees with what the tool itself states about its coverage: MODFLOW 6 has six checks, APEX only checks empty control files and the APEX-MODFLOW link file, and SWAT-MODFLOW has linkage and unit-number rules. The round measures breadth of coverage, not the quality of rules that exist.
* The result does not depend on the designer's `locate` keywords: no new finding of any kind was raised ("any new ERROR/WARN" is also 0/19).
* The tool did not raise a wrong finding on these 21 copies, but round 3 has no decoys, so this says nothing about false alarms.
* Counts per family are small (2 to 6 per family in the stop group); the intervals are wide. One base model per family; the MODFLOW 6 base is a 25-cell toy model.
* The rules are not changed by this report. Any improvement made after seeing these results is **post-hoc**, and round 3 then becomes development material (protocol, "Rules of conduct").
