/* What you can upload, and how deep the checks go for each kind of model.
 * Data are written from the rule sets in index.html (RULES) and the identification in characterize.js; nothing here runs a check.
 * HDA.supported.mount(el) fills the box; HDA.supported.forKey(ruleKey) returns the file-check rows for a rule set that has no coverage table. */
(function (root) {
  'use strict';
  var HDA = root.HDA = root.HDA || {};
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  /* level: 'rules' = a rule set of its own; 'some' = a few checks; 'id' = recognised, only the surface or generic checks run */
  var ROWS = [
    { key: 'swat2012', name: 'SWAT2012', sub: 'TxtInOut, also with a lumped aquifer', level: 'rules', lab: 'Rule set (3 groups)',
      look: 'Recognised as SWAT2012, with the revision when the files state it.',
      checks: ['file.cio: years simulated against the climate record', 'Input files named in .sub, .hru and fig.fig that are not in the folder', 'Null values in soil (.sol) files'],
      no: 'Calibration, management, weather generator values, units.' },
    { key: 'swat_plus', name: 'SWAT+', sub: 'rev. 61/62 and the older formats, with gwflow or a lumped aquifer', level: 'rules', lab: 'Rule set (8 groups)',
      look: 'Recognised as SWAT+ with its revision and Editor version, and whether gwflow is present.',
      checks: ['time.sim: dates in the wrong order or out of range', 'print.prt present', 'Soils: null fields, zero bulk density or thickness', 'Weather stations: climate files named but missing; station list not sorted', 'Rows with a different number of fields than the header in the main tables (hru-data.hru and others)', 'gwflow: signature of zero aquifer thickness', 'diagnostics.out of a finished run: files it reports as not found'],
      no: 'gwflow beyond the basic files, calibration, decision tables.' },
    { key: 'swat_mf', name: 'SWAT-MODFLOW', sub: 'SWAT2012 coupled with MODFLOW', level: 'rules', lab: 'Rule set (4 groups)',
      look: 'Recognised as the coupling, with the link file and the MODFLOW version it points to.',
      checks: ['modflow.mfn: low Fortran unit numbers (under 200) that can stop the run', 'Stress periods (.dis) against the SWAT simulation period', 'Files named in the name file that are missing', 'swatmf_link.txt present'],
      no: 'The exchange itself (recharge, river exchange), convergence, calibration.' },
    { key: 'swat_plus', name: 'SWAT+MODFLOW', sub: 'MODFLOW-NWT or older, MODFLOW 6, MF6SWATP', level: 'some', lab: 'SWAT+ side only',
      look: 'Recognised as one of three couplings (NWT/legacy, MODFLOW 6 API, MF6SWATP).',
      checks: ['The SWAT+ rule set (above) on the SWAT+ files', 'MF6SWATP: gwflow must be off when mf6swatp.cfg is present'],
      no: 'The coupling itself and the MODFLOW side: not examined yet.' },
    { key: 'modflow', name: 'MODFLOW 2005, NWT, USG', sub: 'name file and packages', level: 'rules', lab: 'Rule set (3 groups)',
      look: 'Recognised as MODFLOW by its packages.',
      checks: ['Package files named in the name file that are missing', 'Listing file: convergence failures, dry-cell oscillation, water budget discrepancy above 1 %', 'Constant-head cells that cover too much of the model'],
      no: 'Parameter values, boundary conditions, units.' },
    { key: 'modflow6', name: 'MODFLOW 6', sub: 'mfsim.nam and its name files', level: 'some', lab: 'Six checks',
      look: 'Recognised as MODFLOW 6, stand-alone or coupled.',
      checks: ['Files named in the name files that are missing', 'NPER against the stress periods defined', 'Convergence failure recorded in mfsim.lst', 'Three IMS settings that made test models fail (OUTER_MAXIMUM 1, OUTER_DVCLOSE 1e-15 or smaller, INNER_RCLOSE 1e-16 or smaller)'],
      no: 'Packages, units, other solver and time-step settings.' },
    { key: 'apex', name: 'APEX', sub: 'APEXCONT.DAT, APEXRUN.DAT, APEXFILE.DAT', level: 'some', lab: 'Basic (2 checks)',
      look: 'Recognised as APEX.',
      checks: ['Empty control files (APEXCONT, APEXRUN, APEXFILE)'],
      no: 'Everything else in APEX.' },
    { key: 'apex', name: 'APEX-MODFLOW', sub: 'apexmf.con with a MODFLOW folder', level: 'some', lab: 'Link file only',
      look: 'Recognised as the coupling.',
      checks: ['apexmf_link.txt present (the run crashes without it)', 'The APEX basic checks'],
      no: 'The exchange between APEX and MODFLOW beyond the link file.' }
  ];

  var GENERIC = 'Every model also gets two generic checks: empty files that the model reads, and names with accents, double spaces, commas or semicolons.';
  var CAVEAT = 'How deep this is, honestly: in blind tests on models we broke on purpose, the cause was named for 5 of 98 faults (95 % interval 2 to 11 %), and the checks stayed quiet on working models. A clean report does not mean the model is fine. Text files are read in your browser; nothing is uploaded.';

  HDA.supported = {
    rows: ROWS,
    /* file-check rows for a rule key that has no entry in the coverage table (the first row with that key whose level is not 'rules' or the plain one) */
    forKey: function (key) {
      var r = ROWS.filter(function (x) { return x.key === key; })[0];
      if (!r) return [];
      return r.checks.map(function (c) { return { file: r.name, cat: '', checks: c }; });
    },
    html: function () {
      var h = '<div class="sup-grid">';
      ROWS.forEach(function (r) {
        h += '<div class="sup-card sup-' + r.level + '">' +
          '<div class="sup-top"><b>' + esc(r.name) + '</b><span class="sup-lab">' + esc(r.lab) + '</span></div>' +
          '<div class="sup-sub">' + esc(r.sub) + '</div>' +
          '<div class="sup-look">' + esc(r.look) + '</div>' +
          '<ul>' + r.checks.map(function (c) { return '<li>' + esc(c) + '</li>'; }).join('') + '</ul>' +
          '<div class="sup-no"><b>Not checked:</b> ' + esc(r.no) + '</div></div>';
      });
      return h + '</div><p class="muted sup-gen">' + esc(GENERIC) + '</p><p class="sup-cav">' + esc(CAVEAT) + '</p>';
    },
    mount: function (el) { if (el) el.innerHTML = HDA.supported.html(); }
  };
})(typeof window !== 'undefined' ? window : this);
