/* Quality of the treated water, as measured in pilot tests of produced-water treatment in the Permian Basin. NOT a result of any run of the Pecos model: it is what is known about the
 * water that would be put in the river or on the fields. Source: Texas Produced Water Consortium (TxPWC), "Produced Water Treatment Pilot Testing: Water Quality Report", 17 April 2026,
 * Table 5 (averages of the detected concentrations), section 3.3 (drinking-water limits), section 3.4 and Table 6 (whole effluent toxicity). Typed by hand from the report; the report's
 * appendices (minimum and maximum of each analyte, a separate spreadsheet) were not read. Water types: PW raw produced water, TPW pre-treated, DPW desalinated, PDPW polished after desalination. */
window.PECOS_WQ = {
  source: 'TxPWC pilot water quality report, April 2026',
  samples: { PW: 17, TPW: 13, DPW: 12, PDPW: 18, total: 60, pilots: 5, feed_bbl_day: '20 to 800', months: 'August 2024 to June 2025' },
  analytes: {
    tds:      { label: 'TDS', unit: 'mg/L', PW: 131117, TPW: 124333, DPW: 317, PDPW: 352 },
    chloride: { label: 'chloride', unit: 'mg/L', PW: 77005, TPW: 59233, DPW: 37.6, PDPW: 80.5 },
    sodium:   { label: 'sodium', unit: 'mg/L', PW: 33470, TPW: 31033, DPW: 48.9, PDPW: 80.53 },
    boron:    { label: 'boron', unit: 'mg/L', PW: 58.0, TPW: 55.9, DPW: 5.14, PDPW: 5.32 },
    ammonia:  { label: 'ammonia', unit: 'mg/L', PW: 620, TPW: 419, DPW: 21.9, PDPW: 6.46 },
    ec:       { label: 'specific conductance', unit: 'µS/cm', PW: 176000, TPW: 179000, DPW: 396, PDPW: 314 }
  },
  ammonia_robust_polishing: 'below 1 mg/L',
  drinking: { compared: 76, met: 75, excursions: 'secondary limits only: TDS (1 of 15 analyses), aluminum (8 of 11), hydrogen sulfide (1 of 11), low pH (1 of 16)' },
  wet: { pdpw_ok: 85, pdpw_total: 95, pdpw_noec_pct: 92.7, dpw_ok: 3, dpw_total: 16 },
  boron_note: 'The report names boron removal as needed for crop irrigation and rangeland rehabilitation, and ammonia removal for surface discharge.',
  caveat: 'Pilot plants of 20 to 800 barrels a day, not all with optimised polishing; averages of detected values; the water released at the sites is not measured; TCEQ had not issued draft permits for discharge or land application.'
};
