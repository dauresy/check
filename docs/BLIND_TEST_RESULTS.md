# Blind test: results

Scored **once** with the rules frozen at tag `blind-v2-rules-frozen` (commit `fde6f73`), following `BLIND_TEST_PROTOCOL.md` (committed before scoring). 111 cases had an engine outcome.

## Headline

| Group | Cases | Cause named (ERROR or WARN) | Named as ERROR | Any new ERROR/WARN |
|---|---|---|---|---|
| Faults that **stop the engine** | 60 | 5/60 (8%, 95% CI 4-18%) | 2/60 (3%, 95% CI 1-11%) | 4/60 (7%, 95% CI 3-16%) |
| Faults the engine survives and that **change results** | 19 | 0/19 (0%, 95% CI 0-17%) | 0/19 (0%, 95% CI 0-17%) | 0/19 (0%, 95% CI 0-17%) |
| Faults with **no effect** on results (not counted for or against) | 11 | 1/11 (9%, 95% CI 2-38%) | 0/11 (0%, 95% CI 0-26%) | 0/11 (0%, 95% CI 0-26%) |

**False alarms on confirmed-benign decoys:** 0/20 (0%, 95% CI 0-16%).

Decoys that turned out not to be benign (reported apart): SPD03_case_station_files (engine CHANGED, tool flagged: no).

**In words:** on new faults the frozen rules almost never raised a false alarm, and they also named the cause of very few of the faults that stop the engine or silently change results. The first-round numbers (15 of 15 and 4 of 4) came from rules that were tuned while looking at those same faults and do not predict this.

## By family (faults that stop the engine / that change results)

| Family | Stop: named | Change: named |
|---|---|---|
| APEX | 0/11 | 0/3 |
| APEX-MODFLOW | 0/9 | 0/1 |
| MODFLOW 6 | 3/14 | 0/0 |
| SWAT+ | 0/5 | 0/10 |
| SWAT-MODFLOW | 0/13 | 0/0 |
| SWAT2012 | 2/8 | 0/5 |

## Which kinds of fault are missed (classes assigned by hand AFTER the results; for planning, not part of the pre-registered analysis)

| Class | Missed / cases (stop or change) |
|---|---|
| a file named in a control file does not exist | 16 / 16 |
| a required line or package was removed | 14 / 14 |
| a value outside its physical or allowed range | 12 / 12 |
| missing, NaN or truncated data | 12 / 12 |
| a declared count does not match what is listed | 11 / 11 |
| an index or cell points outside what exists | 9 / 9 |
| unclassified | 0 / 5 |

## Every case

| Case | Family | Fault | Engine | Tool | What the tool said (first line) |
|---|---|---|---|---|---|
| AP01_wpm_id_out_of_range | APEX | APEXRUN.DAT weather station number 999 (WPM1.DAT has about 150) | BROKE | SILENT |  |
| AP02_wind_id_out_of_range | APEX | APEXRUN.DAT wind station number 999 | BROKE | SILENT |  |
| AP03_site_index_out_of_range | APEX | APEXRUN.DAT site number 7 while SITECOM.DAT lists one site | BROKE | SILENT |  |
| AP04_wp1_file_unknown | APEX | WPM1.DAT entry 109 names 109x.WP1, which does not exist | BROKE | SILENT |  |
| AP05_sit_file_unknown | APEX | SITECOM.DAT names SIT0099.SIT, which does not exist | BROKE | SILENT |  |
| AP06_sub_file_unknown | APEX | SUBACOM.DAT names SUB0099.SUB, which does not exist | BROKE | SILENT |  |
| AP07_soil_name_misspelled | APEX | SOILCOM.DAT lists Heidan.SOL, the file is Heiden.SOL | BROKE | SILENT |  |
| AP08_opc_file_unknown | APEX | OPSCCOM.DAT lists Y10X.OPC, which does not exist | BROKE | SILENT |  |
| AP09_nbyr_exceeds_weather | APEX | APEXCONT.DAT NBYR 99 against the daily weather record | CHANGED | SILENT |  |
| AP10_apexcont_short_line | APEX | APEXCONT.DAT line 3 loses its last value (free format may shift every later value) | BROKE | SILENT |  |
| AP11_parms_truncated | APEX | PARMS.DAT cut after 20 lines | BROKE | SILENT |  |
| AP12_apexfile_soil_unknown | APEX | APEXFILE.DAT names SOILCOM2.DAT, which does not exist | BROKE | SILENT |  |
| AP13_daily_year_removed | APEX | the daily weather rows of 1999 removed (a gap inside the simulation period) | CHANGED | SILENT |  |
| AP14_daily_rain_99 | APEX | daily rain of 1998 coded -99 | CHANGED | SILENT |  |
| APD01_trailing_spaces | APEX | trailing spaces on every line of APEXFILE.DAT and APEXRUN.DAT | NO-EFFECT (decoy) | SILENT |  |
| APD02_soil_name_case | APEX | SOILCOM.DAT in upper case | NO-EFFECT (decoy) | SILENT |  |
| APD03_blank_lines_eof | APEX | two blank lines appended to SOILCOM.DAT | NO-EFFECT (decoy) | SILENT |  |
| APD04_lf_endings | APEX | CRLF changed to LF in APEXCONT.DAT | NO-EFFECT (decoy) | SILENT |  |
| AM01_obs_file_missing | APEX-MODFLOW | apexmf_link.txt says read modflow.obs, the file is deleted | BROKE | SILENT |  |
| AM02_grid2sa_deleted | APEX-MODFLOW | apexmf_grid2sa.txt (grid to subarea table) deleted | NO-EFFECT | SILENT |  |
| AM03_sa2grid_count | APEX-MODFLOW | apexmf_sa2grid.txt first record 9000 instead of 9956 | NO-EFFECT | SILENT |  |
| AM04_river2grid_count | APEX-MODFLOW | apexmf_river2grid.txt announces 505 river cells and lists 504 | NO-EFFECT | SILENT |  |
| AM05_dis_perlen_short | APEX-MODFLOW | MODFLOW time (sum PERLEN) 100 days, shorter than the APEX period | BROKE | SILENT |  |
| AM06_nwt_maxiter_one | APEX-MODFLOW | NWT MAXITEROUT 1 with HEADTOL 1e-9 | BROKE | SILENT |  |
| AM07_mfn_riv_removed | APEX-MODFLOW | the RIV line deleted from MODFLOW/modflow.mfn | BROKE | SILENT |  |
| AM08_mfn_duplicate_unit | APEX-MODFLOW | RCH given the unit number of RIV in modflow.mfn | BROKE | SILENT |  |
| AM09_upw_hk_negative | APEX-MODFLOW | negative hydraulic conductivity in the UPW package | NO-EFFECT | SILENT |  |
| AM10_sub_truncated | APEX-MODFLOW | SUB0075.SUB cut after 6 lines | BROKE | SILENT |  |
| AM11_daily_weather_deleted | APEX-MODFLOW | sub10.DLY (daily weather named in WDLSTCOM.DAT) deleted | BROKE | SILENT |  |
| AM12_link_sa_grid_deleted | APEX-MODFLOW | MODFLOW/link_sa_grid (source of the subarea-grid mapping) deleted | BROKE | SILENT |  |
| AM13_link_river_grid_count | APEX-MODFLOW | link_river_grid announces 700 river cells, fewer are listed | BROKE | SILENT |  |
| AM14_link_sa_grid_count | APEX-MODFLOW | link_sa_grid announces 12000 overlap records, 9956 are listed | NO-EFFECT | SILENT |  |
| AM15_pval_hk_negative | APEX-MODFLOW | negative hk01 in MODFLOW/mf_1000.pval (the file that overrides the UPW parameter values) | CHANGED | SILENT |  |
| AMD01_mfn_blank_trailing | APEX-MODFLOW | trailing spaces and two blank lines at the end of MODFLOW/modflow.mfn | NO-EFFECT (decoy) | SILENT |  |
| AMD02_link_labels | APEX-MODFLOW | label text edited in apexmf_link.txt | NO-EFFECT (decoy) | SILENT |  |
| MF01_tdis_zero_perlen | MODFLOW 6 | first stress period has length 0 | BROKE | SILENT |  |
| MF02_tdis_negative_nstp | MODFLOW 6 | negative number of time steps in a stress period | BROKE | SILENT |  |
| MF03_nam_ims_file_unknown | MODFLOW 6 | mfsim.nam names gwf_solver.ims, the file is gwf.ims | BROKE | ERROR | MODFLOW 6 name files reference files that are not in the folder |
| MF04_nam_no_tdis | MODFLOW 6 | mfsim.nam has no TDIS6 line | BROKE | SILENT |  |
| MF05_gwfnam_no_dis | MODFLOW 6 | gwf.nam without the DIS6 package | BROKE | SILENT |  |
| MF06_gwfnam_pkg_typo | MODFLOW 6 | CHD6 misspelled CHDD6 in gwf.nam | BROKE | SILENT |  |
| MF07_dis_ncol_mismatch | MODFLOW 6 | gwf.dis has 6 columns, gwt.dis (same grid via the exchange) 5 | BROKE | SILENT |  |
| MF08_dis_botm_above_top | MODFLOW 6 | cell bottom elevation 15 above the top 10 | BROKE | SILENT |  |
| MF09_chd_cell_outside | MODFLOW 6 | a constant-head cell in column 9 of a 5-column grid | BROKE | SILENT |  |
| MF10_wel_maxbound_zero | MODFLOW 6 | MAXBOUND 0 but one well is listed | BROKE | SILENT |  |
| MF11_npf_k_negative | MODFLOW 6 | negative hydraulic conductivity (k = -5) | BROKE | WARN |  |
| MF12_uzf_nuzfcells_short | MODFLOW 6 | NUZFCELLS 24 but 25 cells are defined | BROKE | SILENT |  |
| MF13_uzt_flow_package_unknown | MODFLOW 6 | UZT FLOW_PACKAGE_NAME uzf-2 does not exist | BROKE | SILENT |  |
| MF14_ims_linear_impossible | MODFLOW 6 | one linear iteration allowed with closure 1e-30 | BROKE | WARN | IMS residual closure is tighter than double precision allows (INNER_RCLOSE 1.0E-30) |
| MFD01_npf_reordered | MODFLOW 6 | k array before icelltype in gwf.npf, blank lines inside the block | NO-EFFECT (decoy) | SILENT |  |
| MFD02_keyword_case | MODFLOW 6 | begin/end in lower case, block names in upper case in gwf.ic and gwf.sto | NO-EFFECT (decoy) | SILENT |  |
| MFD03_trailing_spaces | MODFLOW 6 | trailing spaces on every line of mfsim.nam and the tdis file | NO-EFFECT (decoy) | SILENT |  |
| MFD04_gwfnam_order | MODFLOW 6 | OC6 and NPF6 lines exchanged in gwf.nam | NO-EFFECT (decoy) | SILENT |  |
| SP01_hru_soil_unknown | SWAT+ | hru-data.hru names a soil (S9999) that soils.sol does not define | CHANGED | ELSEWHERE | gwflow input files exist but the module is switched off (codes.bsn has gwflow = 0). |
| SP02_hrucon_wst_unknown | SWAT+ | hru.con points an HRU to a weather station that is not in weather-sta.cli | CHANGED | ELSEWHERE | gwflow input files exist but the module is switched off (codes.bsn has gwflow = 0). |
| SP03_sta_wgn_unknown | SWAT+ | weather-sta.cli names a weather generator (999n9999w) missing from weather-wgn.cli | CHANGED | ELSEWHERE | gwflow input files exist but the module is switched off (codes.bsn has gwflow = 0). |
| SP04_objcnt_hru_short | SWAT+ | object.cnt declares 29000 HRUs, hru-data.hru and hru.con hold 29644 | BROKE | ELSEWHERE | gwflow input files exist but the module is switched off (codes.bsn has gwflow = 0). |
| SP05_hyd_esco_percent | SWAT+ | esco typed as 95 (percent) instead of 0.95 in every row of hydrology.hyd | CHANGED | ELSEWHERE | gwflow input files exist but the module is switched off (codes.bsn has gwflow = 0). |
| SP06_soil_depth_not_increasing | SWAT+ | soils.sol: layer 2 of the first soil ends above layer 1 | BROKE | ELSEWHERE | gwflow input files exist but the module is switched off (codes.bsn has gwflow = 0). |
| SP07_time_day_start_400 | SWAT+ | time.sim day_start = 400 | CHANGED | ELSEWHERE | gwflow input files exist but the module is switched off (codes.bsn has gwflow = 0). |
| SP08_codes_pet_file_null | SWAT+ | codes.bsn pet = 3 (read from file) while pet_file is null | NO-EFFECT | WARN | gwflow input files exist but the module is switched off (codes.bsn has gwflow = 0). |
| SP09_pcp_missing_2021 | SWAT+ | busiest precipitation station (1125 HRUs) loses all of 2021 (-99 = missing) | CHANGED | ELSEWHERE | gwflow input files exist but the module is switched off (codes.bsn has gwflow = 0). |
| SP10_pcp_nan | SWAT+ | a literal NaN in the precipitation record of the busiest station | BROKE | ELSEWHERE | gwflow input files exist but the module is switched off (codes.bsn has gwflow = 0). |
| SP11_aqu_nan | SWAT+ | NaN in the revap column of every row of aquifer.aqu | BROKE | ELSEWHERE | gwflow input files exist but the module is switched off (codes.bsn has gwflow = 0). |
| SP12_plants_row_deleted | SWAT+ | plants.plt loses the 'agrl' crop used by plant.ini and landuse | CHANGED | ELSEWHERE | gwflow input files exist but the module is switched off (codes.bsn has gwflow = 0). |
| SP13_rtu_def_bad_range | SWAT+ | rout_unit.def element range of the first unit ends at -99999 | BROKE | ELSEWHERE | gwflow input files exist but the module is switched off (codes.bsn has gwflow = 0). |
| SP14_pcp_cli_entry_removed | SWAT+ | the busiest station file is no longer listed in pcp.cli but weather-sta.cli uses it | CHANGED | ELSEWHERE | gwflow input files exist but the module is switched off (codes.bsn has gwflow = 0). |
| SP15_wgn_slr_units | SWAT+ | slr_ave in W/m2 (x11.574) instead of MJ/m2/day in all weather-generator rows | CHANGED | ELSEWHERE | gwflow input files exist but the module is switched off (codes.bsn has gwflow = 0). |
| SP16_time_before_climate | SWAT+ | simulation 1980-1981, climate records start in 2000 | CHANGED | ELSEWHERE | gwflow input files exist but the module is switched off (codes.bsn has gwflow = 0). |
| SPD01_header_text | SWAT+ | free-text first line rewritten in codes.bsn, time.sim, print.prt, object.cnt | NO-EFFECT (decoy) | ELSEWHERE | gwflow input files exist but the module is switched off (codes.bsn has gwflow = 0). |
| SPD02_trailing_spaces | SWAT+ | trailing spaces on every line of file.cio, time.sim, codes.bsn, print.prt | NO-EFFECT (decoy) | ELSEWHERE | gwflow input files exist but the module is switched off (codes.bsn has gwflow = 0). |
| SPD03_case_station_files | SWAT+ | weather-sta.cli station file names in upper case (.PCP/.TMP), pcp.cli unchanged | CHANGED (decoy) | ELSEWHERE | gwflow input files exist but the module is switched off (codes.bsn has gwflow = 0). |
| SPD04_lf_line_endings | SWAT+ | CRLF changed to LF in file.cio, time.sim, codes.bsn, print.prt, object.cnt | NO-EFFECT (decoy) | ELSEWHERE | gwflow input files exist but the module is switched off (codes.bsn has gwflow = 0). |
| SM01_mfn_riv_removed | SWAT-MODFLOW | the RIV line deleted from modflow.mfn (river package silently dropped) | BROKE | SILENT |  |
| SM02_dis_nrow_mismatch | SWAT-MODFLOW | mf_1000.dis NROW 22 while the arrays hold 23 rows | BROKE | SILENT |  |
| SM03_dis_nper_no_data | SWAT-MODFLOW | NPER 2 but one stress period is defined | BROKE | SILENT |  |
| SM04_nwt_maxiter_one | SWAT-MODFLOW | NWT MAXITEROUT 1 with HEADTOL 1e-9 | BROKE | SILENT |  |
| SM05_upw_npupw_mismatch | SWAT-MODFLOW | UPW NPUPW 3 while 4 parameters are defined | BROKE | SILENT |  |
| SM06_upw_hk_negative | SWAT-MODFLOW | negative hydraulic conductivity in the UPW package (hk01 = -5) | NO-EFFECT | SILENT |  |
| SM07_riv_mxactc_small | SWAT-MODFLOW | RIV MXACTC 100 while 170 river cells are listed | BROKE | SILENT |  |
| SM08_riv_cell_outside_grid | SWAT-MODFLOW | a river cell in row 99 of a 23-row grid | BROKE | SILENT |  |
| SM09_oc_unit_unknown | SWAT-MODFLOW | output control saves heads to unit 5099, undefined in modflow.mfn | NO-EFFECT | SILENT |  |
| SM10_obs_file_missing | SWAT-MODFLOW | swatmf_link.txt says read modflow.obs, the file is deleted | BROKE | SILENT |  |
| SM11_link_days_count | SWAT-MODFLOW | swatmf_link.txt announces 12 output days and lists 10 | BROKE | SILENT |  |
| SM12_dhru2hru_deleted | SWAT-MODFLOW | swatmf_dhru2hru.txt (SWAT-MODFLOW mapping table) deleted | BROKE | SILENT |  |
| SM13_link_swatmf_off | SWAT-MODFLOW | swatmf_link.txt first switch 0 (coupling off) while modflow.mfn is present | BROKE | SILENT |  |
| SM14_mfn_nwt_removed | SWAT-MODFLOW | no NWT solver line in modflow.mfn | BROKE | SILENT |  |
| SM15_pval_hk_negative | SWAT-MODFLOW | negative hk01 in mf_1000.pval (the file that overrides the UPW parameter values) | BROKE | SILENT |  |
| SMD01_blank_and_trailing | SWAT-MODFLOW | trailing spaces and two blank lines at the end of modflow.mfn | NO-EFFECT (decoy) | SILENT |  |
| SMD02_mfn_order_swapped | SWAT-MODFLOW | OC and UPW lines exchanged in modflow.mfn | NO-EFFECT (decoy) | SILENT |  |
| SMD03_comments_edited | SWAT-MODFLOW | comment line of mf_1000.dis and a label of swatmf_link.txt edited | NO-EFFECT (decoy) | SILENT |  |
| SW01_iyr_before_climate | SWAT2012 | IYR = 1960 while the climate files start in 1980 | BROKE | WARN | Climate file may not cover the simulation period |
| SW02_idal_400 | SWAT2012 | IDAL = 400 (ending julian day) | CHANGED | SILENT |  |
| SW03_pcp_file_missing | SWAT2012 | file.cio names pcp9.pcp, the file is pcp1.pcp | BROKE | SILENT |  |
| SW04_bsn_file_missing | SWAT2012 | file.cio BSNFILE names basin.bsn, the file is basins.bsn | BROKE | SILENT |  |
| SW05_pcpsim_generated | SWAT2012 | PCPSIM = 2 (generated) while a measured pcp file is listed | CHANGED | SILENT |  |
| SW06_nyskip_gt_nbyr | SWAT2012 | NYSKIP 8 larger than NBYR 6: nothing is printed | NO-EFFECT | SILENT |  |
| SW07_fig_sub_missing | SWAT2012 | fig.fig names a subbasin file that does not exist | BROKE | SILENT |  |
| SW08_sub_hrutot_mismatch | SWAT2012 | .sub says 40 HRUs, 38 are listed | BROKE | SILENT |  |
| SW09_sub_wgn_missing | SWAT2012 | .sub names a .wgn file that does not exist | BROKE | ERROR | Input files named by the model are not in the folder |
| SW10_gw_truncated | SWAT2012 | a .gw file cut after 8 lines | BROKE | SILENT |  |
| SW11_wgn_row_deleted | SWAT2012 | one monthly row removed from a .wgn file | BROKE | SILENT |  |
| SW12_tmp_gap_99 | SWAT2012 | all of 1981 in tmp1.tmp coded -99 (missing) | CHANGED | SILENT |  |
| SW13_pcp_year_removed | SWAT2012 | the 365 daily rows of 1982 removed from pcp1.pcp (a gap, later years shift) | CHANGED | SILENT |  |
| SW14_bsn_ipet_7 | SWAT2012 | IPET = 7 in basins.bsn (not a PET method) | CHANGED | SILENT |  |
| SW15_epco_percent | SWAT2012 | EPCO = 100 (percent) in every .hru file | NO-EFFECT | SILENT |  |
| SW16_bsn_epco_percent | SWAT2012 | EPCO = 100 (percent) in basins.bsn | NO-EFFECT | SILENT |  |
| SWD01_trailing_spaces | SWAT2012 | trailing spaces on every line of file.cio | NO-EFFECT (decoy) | SILENT |  |
| SWD02_case_fig | SWAT2012 | .sub names in fig.fig in upper case | NO-EFFECT (decoy) | SILENT |  |
| SWD03_blank_lines_eof | SWAT2012 | two blank lines appended to basins.bsn and one .sol | NO-EFFECT (decoy) | SILENT |  |
| SWD04_hru_titles | SWAT2012 | free-text first line of every .hru file rewritten | NO-EFFECT (decoy) | SILENT |  |

## Limits

See the Limits section of `BLIND_TEST_PROTOCOL.md`. In short: the faults were designed by the same project, the fault themes overlap with the rules' sources, the base models are published examples, and per-family counts are small.
