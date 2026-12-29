/* What the page says it checks, against what it does:  node tests/promises.test.js
 * Every line of the "what you can upload" cards (src/supported.js) has a small model with that fault planted in it, which must be
 * reported, and the same model without the fault, which must not. A line added to a card without a case here fails the test. */
'use strict';
const { runRules, HDA, ctx } = require('./rules_harness');
const fs = require('fs'), path = require('path'), vm = require('vm');
vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'src', 'supported.js'), 'utf8'), ctx, { filename: 'supported.js' });
const ROWS = ctx.HDA.supported.rows;

const NL = '\n', J = (...l) => l.join(NL) + NL;
const run = (files, fw) => runRules(files, fw, Object.keys(files));
const fired = (files, fw, re) => run(files, fw).some(f => f.sev !== 'ok' && re.test(f.title + ' ' + f.where));
const without = (o, k) => { const c = Object.assign({}, o); delete c[k]; return c; };
const with_ = (o, k, v) => Object.assign({}, o, { [k]: v });

/* ---- healthy bases ---- */
const cio12 = J('General input', '2 | NBYR : years', '2000 | IYR : first year', '1 | IDAF', '365 | IDAL');
const pcp = J('t', 'l', 'a', 'e', '2000001  1.0', '2001001  1.0');
const s12 = { 'file.cio': cio12, 'p1.pcp': pcp, '000010001.sub': '000010001.hru000010001.mgt', '000010001.hru': 'x', '000010001.mgt': 'x', '000010001.sol': J('soil', ' Depth 300.0') };
const SOIL_HDR = 'name nly hyd_grp dp_tot anion_excl perc_crk texture dp bd awc soil_k carbon clay silt sand rock alb usle_k ec caco3 ph';
const soil = bd => J('soils.sol', SOIL_HDR, 's1 1 C 1060.0 0.5 0.5 L 100.0 ' + bd + ' 0.1 10.0 1.0 20.0 40.0 40.0 0.0 0.01 0.3 0.0 0.0 7.5');
const table = row => J('hru-data.hru: test', 'id name topo hydro soil', row, '2 h2 t h s');
const sp = {
  'file.cio': J('file.cio: test', 'simulation time.sim print.prt null', 'soils soils.sol'),
  'time.sim': J('time.sim', 'day_start yrc_start day_end yrc_end step', '0 2000 0 2001 0'), 'print.prt': 'x', 'soils.sol': soil('1.40'),
  'weather-sta.cli': J('weather-sta.cli', 'name wgn pcp tmp', 'sta1 w a.pcp a.tmp'), 'a.pcp': 'x', 'a.tmp': 'x',
  'pcp.cli': J('pcp.cli', 'filename', 'a.pcp', 'b.pcp'), 'hru-data.hru': table('1 h1 t h s'), 'gwflow.input': 'title\nthickness\n' + '10.0 '.repeat(40), 'diagnostics.out': 'ok\n'
};
const dis = n => J('# DIS', '1 2 2 1 4 2', '0', 'CONSTANT 1.0', 'CONSTANT 1.0', 'CONSTANT 1.0', 'CONSTANT 1.0', n + ' 1 1.0 TR');
const smf = { 'file.cio': cio12, 'modflow.mfn': J('LIST 5001 m.list', 'DIS 5002 m.dis', 'BAS6 5003 m.bas'), 'm.dis': dis(800), 'm.bas': 'x', 'swatmf_link.txt': 'x' };
const mf = { 'm.nam': J('LIST 7 m.list', 'DIS 11 m.dis', 'BAS6 13 m.bas', 'CHD 14 m.chd'), 'm.dis': dis(10), 'm.bas': 'x', 'm.chd': J('1', '1', '1 1 1 5.0'), 'm.list': ' PERCENT DISCREPANCY = 0.01\n' };
const m6 = {
  'mfsim.nam': J('BEGIN models', ' gwf6 g.nam g', 'END models', 'BEGIN solutiongroup 1', ' ims6 g.ims g', 'END solutiongroup'),
  'g.nam': J('BEGIN packages', ' DIS6 g.dis', 'END packages'), 'g.dis': 'x',
  'g.tdis': J('BEGIN dimensions', ' NPER 2', 'END dimensions', 'BEGIN perioddata', ' 1.0 1 1.0', ' 1.0 1 1.0', 'END perioddata'),
  'g.ims': J('BEGIN nonlinear', ' OUTER_MAXIMUM 50', ' OUTER_DVCLOSE 1e-6', 'END nonlinear', 'BEGIN linear', ' INNER_RCLOSE 1e-5', 'END linear'),
  'mfsim.lst': ' Normal termination of simulation.\n'
};
const apex = { 'apexcont.dat': 'x', 'apexrun.dat': 'x', 'apexfile.dat': 'x' };
const apexmf = Object.assign({ 'apexmf.con': 'x', 'apexmf_link.txt': 'x' }, apex);

/* ---- one case for each line of each card: [rule set, healthy folder, faulty folder, what must be reported] ---- */
const CASES = {
  'SWAT2012': [
    ['swat2012', s12, with_(s12, 'file.cio', cio12.replace('2 | NBYR', '30 | NBYR')), /Climate file may not cover/],
    ['swat2012', s12, without(s12, '000010001.mgt'), /not in the folder/],
    ['swat2012', s12, with_(s12, '000010001.sol', J('soil', ' Depth null')), /Null values in soil/]
  ],
  'SWAT+': [
    ['swat_plus', sp, with_(sp, 'time.sim', sp['time.sim'].replace('2000 0 2001', '2010 0 2001')), /end date is before/],
    ['swat_plus', sp, without(sp, 'print.prt'), /print\.prt not found/],
    ['swat_plus', sp, with_(sp, 'soils.sol', soil('0.00')), /Zero or negative bulk density/],
    ['swat_plus', sp, with_(with_(sp, 'pcp.cli', J('pcp.cli', 'filename', 'b.pcp', 'a.pcp')), 'a.pcp', 'x'), /not sorted/],
    ['swat_plus', sp, with_(sp, 'hru-data.hru', table('1 h1 t h')), /different number of fields/],
    ['swat_plus', sp, with_(sp, 'gwflow.input', 'title\nthickness\n' + '0.0 '.repeat(40)), /zero aquifer thickness/],
    ['swat_plus', sp, with_(sp, 'diagnostics.out', 'x.pcp file not found\n'), /reported missing input files/]
  ],
  'SWAT-MODFLOW': [
    ['swat_mf', smf, with_(smf, 'modflow.mfn', J('LIST 7 m.list', 'DIS 11 m.dis', 'BAS6 13 m.bas')), /Low file-unit numbers/],
    ['swat_mf', smf, with_(smf, 'm.dis', dis(100)), /shorter than the SWAT period/],
    ['swat_mf', smf, without(smf, 'm.bas'), /not in the folder/],
    ['swat_mf', smf, without(smf, 'swatmf_link.txt'), /swatmf_link\.txt not found/]
  ],
  'SWAT+MODFLOW': [
    ['swat_plus', sp, without(sp, 'print.prt'), /print\.prt not found/],
    ['identify', with_(with_(sp, 'mf6swatp.cfg', 'x'), 'codes.bsn', J('codes.bsn: t', 'pet gwflow', '1 0')), with_(with_(sp, 'mf6swatp.cfg', 'x'), 'codes.bsn', J('codes.bsn: t', 'pet gwflow', '1 1')), /gwflow is also on/]
  ],
  'MODFLOW 2005, NWT, USG': [
    ['modflow', mf, without(mf, 'm.bas'), /not in the folder/],
    ['modflow', mf, with_(mf, 'm.list', ' FAILED TO MEET SOLVER CONVERGENCE CRITERIA\n'), /failed to converge/i],
    ['modflow', mf, with_(mf, 'm.chd', J(...Array(30).fill('1 1 1 5.0'))), /constant-head/i]
  ],
  'MODFLOW 6': [
    ['modflow6', m6, without(m6, 'g.dis'), /not in the folder/],
    ['modflow6', m6, with_(m6, 'g.tdis', m6['g.tdis'].replace('NPER 2', 'NPER 3')), /NPER does not match/],
    ['modflow6', m6, with_(m6, 'mfsim.lst', ' Solution 1 did not converge for stress period 1 and time step 1\n Simulation convergence failure occurred 1 time(s)\n'), /did not converge/],
    ['modflow6', m6, with_(m6, 'g.ims', m6['g.ims'].replace('OUTER_MAXIMUM 50', 'OUTER_MAXIMUM 1')), /1 outer iteration/]
  ],
  'APEX': [['apex', apex, with_(apex, 'apexcont.dat', ''), /Empty APEX control/]],
  'APEX-MODFLOW': [
    ['apex', apexmf, without(apexmf, 'apexmf_link.txt'), /apexmf_link\.txt not found/],
    ['apex', apexmf, with_(apexmf, 'apexrun.dat', ''), /Empty APEX control/]
  ]
};
/* the two general checks every card states, and the claims a card makes inside one line */
const EXTRA = [
  ['an empty file that the model reads', 'swat_plus', sp, with_(sp, 'soils.sol', ''), /Empty \(0-byte\)/],
  ['an empty gwflow.input', 'swat_plus', sp, with_(sp, 'gwflow.input', ''), /Empty \(0-byte\)/],
  ['a name with a comma or a double space', 'swat_plus', sp, with_(sp, 'old,  copy.txt', 'x'), /Problematic characters/],
  ['listing with a budget discrepancy above 1 %', 'modflow', mf, with_(mf, 'm.list', ' PERCENT DISCREPANCY = 4.50\n'), /discrepancy/i],
  ['listing with cells gone dry', 'modflow', mf, with_(mf, 'm.list', ' CELL GOES DRY\n'), /Dry cells/],
  ['IMS head closure too tight', 'modflow6', m6, with_(m6, 'g.ims', m6['g.ims'].replace('1e-6', '1e-16')), /tighter than double precision/],
  ['IMS residual closure too tight', 'modflow6', m6, with_(m6, 'g.ims', m6['g.ims'].replace('INNER_RCLOSE 1e-5', 'INNER_RCLOSE 1e-17')), /tighter than double precision/]
];

let ok = 0, bad = 0;
const check = (name, pass, detail) => { if (pass) ok++; else { bad++; console.log('FAIL  ' + name + (detail ? '  | ' + detail : '')); } };
/* a few problems are reported by the step that identifies the model, not by a file rule */
const identified = (files, re) => (HDA.characterize(Object.entries(files).map(([p, t]) => ({ path: p, size: t.length, text: t }))).systems || []).some(s => (s.problems || []).some(q => re.test(q.title)));
const show = (files, fw) => run(files, fw).map(f => f.sev + ':' + f.title).join(' ; ') || '(nothing)';
ROWS.forEach(row => {
  const cases = CASES[row.name] || [];
  check(row.name + ': one case for each of its ' + row.checks.length + ' lines', cases.length === row.checks.length, cases.length + ' cases');
  cases.forEach((c, i) => {
    const [fw, good, faulty, re] = c, label = row.name + ': ' + (row.checks[i] || '(no line)');
    const seen = f => fw === 'identify' ? identified(f, re) : fired(f, fw, re);
    check(label + ' -- reported', seen(faulty), fw === 'identify' ? '' : show(faulty, fw));
    check(label + ' -- quiet without the fault', !seen(good), fw === 'identify' ? '' : show(good, fw));
  });
});
EXTRA.forEach(([name, fw, good, faulty, re]) => {
  check(name + ' -- reported', fired(faulty, fw, re), show(faulty, fw));
  check(name + ' -- quiet without the fault', !fired(good, fw, re), show(good, fw));
});
check('no reassurance about gwflow when its input is empty', !run(with_(sp, 'gwflow.input', ''), 'swat_plus').some(f => f.sev === 'ok' && /gwflow/.test(f.title)));
console.log((bad ? 'FAIL' : 'PASS') + ' -- ' + ok + ' of ' + (ok + bad) + ' checks hold.');
process.exit(bad ? 1 : 0);
