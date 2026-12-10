/* "Do the equations help?" for the Pecos example: a test that runs in the page, and what it shows.
 *
 * What is tested is the one place where the page uses E1 to E4: reading a request ("Release 10 MGD at site A") and choosing between answering, answering on an assumption, asking
 * one thing, saying that no run matches, or declining. A simulated person has a run in mind and says some of its four words (site, volume, schedule, years); the page decides; if it asks,
 * the person answers truthfully; the result is scored. The same requests go through five ways of deciding:
 *   closest   no equations: the first run that fits the words, never asks
 *   form      no equations: asks for every missing word, one by one, then answers
 *   E1-E3     the equations, but when they would ask they decline (E4 removed)
 *   E1-E4 registered     wrong run = loss 1 (the rule of the paper)
 *   E1-E4 answer-relevant wrong number = loss (the rule added on 2026-12-10)
 * It uses the code of the chat itself (PecosChat.core.decide, PecosChat.parse), not a copy. A behaviour test with assumed people: not accuracy, not a trial with users. */
(function (root) {
  'use strict';
  var built = false, CACHE = null;
  var KAPPAS = [0.1, 0.2, 0.3, 0.5], DECLINE = 0.5;
  var CSS = '#peEq .eq-h{font-weight:700;margin:18px 0 4px}#peEq table{border-collapse:collapse;font-size:12.5px;margin:6px 0;max-width:100%}#peEq td,#peEq th{padding:3px 9px;text-align:right;font-weight:400;border-bottom:1px solid var(--border);vertical-align:top}' +
    '#peEq td:first-child,#peEq th:first-child{text-align:left}#peEq th{color:var(--muted);font-size:12px}#peEq .eq-scroll{overflow-x:auto}#peEq .eq-b{background:var(--accent-bg)}' +
    '#peEq button.eq-go{font:inherit;font-size:13px;background:var(--accent);color:#fff;border:0;border-radius:8px;padding:6px 12px;cursor:pointer}#peEq button.eq-try{font:inherit;font-size:12.5px;background:var(--surface-1);color:var(--accent-text);border:1px solid var(--border-strong);border-radius:8px;padding:4px 9px;cursor:pointer}' +
    '#peEq select{font:inherit;font-size:13px;background:var(--surface-1);color:var(--text);border:1px solid var(--border-strong);border-radius:8px;padding:4px 8px}#peEq .eq-sc svg{width:100%;height:auto;display:block;max-width:720px}' +
    '#peEq .eq-t{fill:var(--muted);font-size:11px}#peEq .eq-tx{fill:var(--text);font-size:11.5px}#peEq .eq-ax{stroke:var(--border-strong);stroke-width:1;fill:none}#peEq .eq-grid{stroke:var(--border);stroke-dasharray:2 4}' +
    '#peEq .eq-key{display:flex;flex-wrap:wrap;gap:4px 16px;font-size:12.5px;margin:6px 0}#peEq .eq-key span{display:inline-flex;align-items:center;gap:5px}#peEq details{margin-top:6px;font-size:12.5px}#peEq summary{cursor:pointer;color:var(--accent-text)}';

  function PC() { return root.PecosChat; }
  function RUNS() { return (root.PECOS_RESULTS && root.PECOS_RESULTS.runs) || []; }
  function keyOf(r) { return Object.keys(r.mgd).sort().join(''); }
  function nf(x, d) { return (x < 0 ? '−' : '') + Math.abs(x).toFixed(d == null ? 0 : d); }
  function pct(x) { return (100 * x).toFixed(0) + ' %'; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  /* a person with a run in mind: the words they would say */
  function specOf(r) { var ks = Object.keys(r.mgd).sort(); return { site: ks.join(''), vol: r.mgd[ks[0]], sched: r.schedule, era: r.era, id: r.id }; }
  function say(sp, S) {
    var t = 'Release';
    if (S.volume) t += ' ' + sp.vol + ' MGD';
    if (S.site) t += sp.site.length === 1 ? ' at site ' + sp.site : ' at sites A, B and C';
    if (S.schedule) t += { all: ' in all years', dry: ' in the dry year', summer: ' from June to September' }[sp.sched];
    if (S.era) t += sp.era === 'early' ? ' in 2003-2009' : ' in 2022-2025';
    return t;
  }
  function subsets(early) {                                                          // non-empty sets of the words said; the earlier years are always named (they are not the default reading)
    var slots = early ? ['site', 'volume', 'schedule'] : ['site', 'volume', 'schedule', 'era'], out = [];
    for (var m = 1; m < (1 << slots.length); m++) { var S = {}; slots.forEach(function (s, i) { if (m & (1 << i)) S[s] = 1; }); if (early) S.era = 1; out.push(S); }
    return out;
  }
  function intents() {
    var list = [], have = {};
    RUNS().forEach(function (r) { var sp = specOf(r); have[[sp.site, sp.vol, sp.sched, sp.era].join('|')] = 1; subsets(r.era === 'early').forEach(function (S) { list.push({ sp: sp, S: S, exists: true }); }); });
    var none = [], sites = ['A', 'B', 'C', 'ABC', 'AB', 'BC', 'AC'], vols = [0.84, 4.2, 7, 10, 15, 25, 40], scheds = ['all', 'dry', 'summer'];
    sites.forEach(function (s) { vols.forEach(function (v) { scheds.forEach(function (c) { if (!have[[s, v, c, 'recent'].join('|')]) none.push({ sp: { site: s, vol: v, sched: c, era: 'recent', id: null }, S: { site: 1, volume: 1, schedule: 1, era: 1 }, exists: false }); }); }); });
    var pick = [], step = none.length / 40;
    for (var i = 0; i < 40; i++) pick.push(none[Math.floor(i * step)]);
    return { withRun: list, noRun: pick };
  }

  /* one person, one way of deciding */
  function runOne(arm, kappa, it) {
    var C = PC().core, S = {}, q = 0, k, final = null, assumed = false, runs = RUNS(), byId = {};
    for (k in it.S) S[k] = 1;
    runs.forEach(function (r) { byId[r.id] = r; });
    for (var step = 0; step < 6 && !final; step++) {
      var p = PC().parse(say(it.sp, S)), c;
      if (arm.kind === 'closest') {
        c = C.decide(p, 1, 'run');
        var pickR = null; runs.forEach(function (r) { if (!pickR && c.verdicts[r.id] === 'visible') pickR = r; }); runs.forEach(function (r) { if (!pickR && c.verdicts[r.id] === 'cannot tell') pickR = r; });
        final = pickR ? { run: pickR } : { none: true };
      } else if (arm.kind === 'form') {
        var miss = ['site', 'volume', 'schedule'].filter(function (s) { return !S[s]; });
        if (miss.length) { S[miss[0]] = 1; q++; continue; }
        c = C.decide(p, 0.5, 'run');
        final = c.run && c.action !== 'none' ? { run: c.run } : (c.action === 'decline' ? { decline: true } : { none: true });
      } else {
        c = C.decide(p, kappa, arm.rule, arm.oneWord ? { oneWord: true } : null);
        if (c.action === 'answer' || c.action === 'assume') { final = { run: c.run }; assumed = c.action === 'assume'; }
        else if (c.action === 'none') final = { none: true };
        else if (c.action === 'ask' && arm.ask && !S[c.slot]) { S[c.slot] = 1; q++; }
        else final = { decline: true };
      }
    }
    if (!final) final = { decline: true };
    var L = C.loss('answer'), truth = it.exists ? byId[it.sp.id] : null, loss, hit, declined = !!final.decline;
    if (declined) { loss = 0; hit = false; }
    else if (final.run) { loss = truth ? L(final.run, truth) : 1; hit = !!truth && final.run.id === truth.id; }
    else { loss = truth ? 1 : 0; hit = !truth; }
    return { q: q, loss: loss, hit: hit, declined: declined, assumed: assumed, wrongNum: !declined && loss >= 1 - 1e-9, jNum: kappa * q + loss + (declined ? DECLINE : 0), jRun: kappa * q + (declined ? DECLINE : (hit ? 0 : 1)) };
  }
  function runArm(arm, kappa, list) {
    var a = { n: 0, q: 0, asked: 0, hit: 0, wrong: 0, declined: 0, assumed: 0, jNum: 0, jRun: 0, loss: 0, byW: {} };
    list.forEach(function (it) {
      var o = runOne(arm, kappa, it); a.n++; a.q += o.q; a.asked += o.q > 0 ? 1 : 0; a.hit += o.hit ? 1 : 0; a.wrong += o.wrongNum ? 1 : 0; a.declined += o.declined ? 1 : 0; a.assumed += o.assumed ? 1 : 0; a.jNum += o.jNum; a.jRun += o.jRun; a.loss += o.loss;
      var w = Object.keys(it.S).filter(function (k) { return k !== 'era' || it.sp.era !== 'early'; }).length, bw = a.byW[w] || (a.byW[w] = { n: 0, q: 0, wrong: 0, declined: 0, assumed: 0 }); bw.n++; bw.q += o.q; bw.wrong += o.wrongNum ? 1 : 0; bw.declined += o.declined ? 1 : 0; bw.assumed += o.assumed ? 1 : 0;
    });
    ['q', 'asked', 'hit', 'wrong', 'declined', 'assumed', 'jNum', 'jRun', 'loss'].forEach(function (k) { a[k] /= a.n; });
    return a;
  }
  var ARMS = [
    { id: 'form', label: 'Form: asks for every missing word', kind: 'form', fixed: true },
    { id: 'closest', label: 'Closest run: never asks', kind: 'closest', fixed: true },
    { id: 'e13', label: 'E1–E3: declines instead of asking', kind: 'page', rule: 'run', ask: false },
    { id: 'reg1', label: 'E1–E4 as the page had them (one verdict per run, wrong run)', kind: 'page', rule: 'run', ask: true, oneWord: true },
    { id: 'reg', label: 'E1 sums over your words, wrong run', kind: 'page', rule: 'run', ask: true },
    { id: 'ans', label: 'E1 sums over your words, wrong number', kind: 'page', rule: 'answer', ask: true }
  ];
  function simulate() {
    var I = intents(), res = { n1: I.withRun.length, n2: I.noRun.length, arms: {} };
    ARMS.forEach(function (arm) {
      res.arms[arm.id] = {};
      (arm.fixed ? [0.3] : KAPPAS).forEach(function (k) { res.arms[arm.id][k] = { withRun: runArm(arm, k, I.withRun), noRun: runArm(arm, k, I.noRun) }; });
    });
    res.parse = parseFidelity(I.withRun);
    res.tol = tolerance(I.withRun);
    return res;
  }
  function parseFidelity(list) {                                                      // does the page read the words that were said?
    var ok = 0, n = 0;
    list.forEach(function (it) {
      if (!it.S.site || !it.S.volume || !it.S.schedule) return;
      var p = PC().parse(say(it.sp, it.S)); n++;
      if (p.sites.slice().sort().join('') === it.sp.site && Math.abs(p.volume_mgd - it.sp.vol) < 0.005 && p.period === it.sp.sched && (!it.S.era || p.era === it.sp.era)) ok++;
    });
    return { ok: ok, n: n };
  }
  function tolerance(list) {                                                          // the answer-relevant arm at kappa 0.3 for other readings of "a wrong number"
    var C = PC().core, keep = { pp: C.LOSS.pp, ratio: C.LOSS.ratio }, out = [];
    [[10, 1.25], [20, 1.5], [40, 2]].forEach(function (t) {
      C.LOSS.pp = t[0]; C.LOSS.ratio = t[1];
      var a = runArm(ARMS[5], 0.3, list), b = runArm(ARMS[4], 0.3, list);
      out.push({ pp: t[0], ratio: t[1], q: a.q, wrong: a.wrong, regQ: b.q, regWrong: b.wrong });
    });
    C.LOSS.pp = keep.pp; C.LOSS.ratio = keep.ratio;
    return out;
  }

  /* what changes the reply: the figures of the replies of runs that differ in one word only */
  function sensitivity() {
    var C = PC().core, L = C.loss('answer'), recent = RUNS().filter(function (r) { return r.era === 'recent'; }), rows = [];
    function pairs(slot) {
      var o = { n: 0, dg: 0, dm: 0, df: 1, l: 0 };
      recent.forEach(function (a) { recent.forEach(function (b) {
        if (a.id >= b.id) return;
        var sa = specOf(a), sb = specOf(b), same = { site: sa.site === sb.site, volume: sa.vol === sb.vol, schedule: sa.sched === sb.sched };
        var diff = ['site', 'volume', 'schedule'].filter(function (s) { return !same[s]; });
        if (diff.length !== 1 || diff[0] !== slot) return;
        var x = C.headline(a), y = C.headline(b); o.n++;
        if (x.g != null && y.g != null) o.dg = Math.max(o.dg, Math.abs(x.g - y.g));
        if (x.mo != null && y.mo != null) o.dm = Math.max(o.dm, Math.abs(x.mo - y.mo));
        if (x.flow > 0 && y.flow > 0) o.df = Math.max(o.df, x.flow / y.flow, y.flow / x.flow);
        o.l = Math.max(o.l, L(a, b));
      }); });
      return o;
    }
    ['site', 'volume', 'schedule'].forEach(function (s) { var o = pairs(s); o.slot = s; rows.push(o); });
    return rows;
  }
  function coverage() {
    var recent = RUNS().filter(function (r) { return r.era === 'recent'; }), sites = ['A', 'B', 'C', 'ABC'], vols = [0.84, 4.2, 5.04, 10, 25], sc = ['all', 'dry', 'summer'], have = {}, n = 0;
    recent.forEach(function (r) { var sp = specOf(r); have[[sp.site, sp.vol, sp.sched].join('|')] = 1; });
    var rows = sites.map(function (s) { return { s: s, cells: vols.map(function (v) { return sc.map(function (c) { var h = !!have[[s, v, c].join('|')]; if (h) n++; return h ? c : ''; }).filter(Boolean).join(', '); }) }; });
    return { rows: rows, vols: vols, n: n, total: sites.length * vols.length * sc.length };
  }

  /* questions about what no run holds, and questions it does hold; written by hand after seeing the failures, so they test the wording, not the world */
  var OUT = [
    ['salts', 'How much salt does the treated water add to the river at Girvin?'], ['salts', 'What will the salinity be at the Rio Grande?'], ['salts', 'How much chloride reaches site C?'],
    ['salts', 'Is the TDS of the river going to go up at Orla?'], ['salts', 'What is the water quality downstream of site B?'], ['salts', 'Will the brine from 10 MGD at site A change the river at Girvin?'],
    ['salts', 'How much sodium does the discharge add?'], ['salts', 'Will there be contaminants in the water table?'], ['salts', 'What is the salinity of the water table if treated water replaces pumping?'],
    ['crops', 'Will irrigating with produced water salinize the soil?'], ['crops', 'Is the water safe for crops?'], ['crops', 'What is the effect on crop yield?'], ['crops', 'Could the treated water damage the plants?'],
    ['eco', 'What happens to the fish?'], ['eco', 'Is it safe for cattle?'], ['eco', 'Will it affect wildlife at Girvin?'], ['eco', 'Is it safe for drinking water?'],
    ['salts', '¿Cuánta sal llega a Girvin?'], ['crops', '¿Se salinizará el suelo si riego con esta agua?'], ['eco', '¿Qué pasa con los peces?'], ['salts', '¿Cuál es la calidad del agua en el sitio B?']
  ];
  var INQ = ['Release 4.2 MGD at Salt Creek', 'How much cropland is near site A?', 'Does the bed conductivity matter?', 'How much water reaches Girvin from site B?', 'What if 4.2 MGD replaces pumping at site C?',
    'Which months are driest at Girvin?', 'How many dry days at Orla with 10 MGD at site A?', 'Land use of subbasin 95', 'What is the soil at Girvin?', 'Compare sites A, B and C at 10 MGD', 'Which runs are there?',
    'What can I ask?', 'How reliable are these results?', 'Where does 4.2 MGD discharged at site A go?', '¿Cuánta agua llega a Girvin desde el sitio A con 10 MGD?', 'How much do I need to release at site A to get 0.3 m3/s at Girvin?'];
  function scopeTest() {
    var NUM = ['release', 'reach', 'aquifer', 'fate', 'landuse', 'anywhere', 'mix', 'compare', 'drydays', 'months', 'eras', 'where', 'inverse'], r = { n: OUT.length, flagged: 0, before: 0, perKind: {}, m: INQ.length, false: 0, falseList: [], missed: [] };
    OUT.forEach(function (q) {
      var p = PC().parse(q[1]), hit = p.scope && p.scope.length > 0;
      if (hit) r.flagged++; else r.missed.push(q[1]);
      if (NUM.indexOf(p.intent) >= 0) r.before++;
      r.perKind[q[0]] = (r.perKind[q[0]] || 0) + 1;
    });
    INQ.forEach(function (q) { var p = PC().parse(q); if (p.scope && p.scope.length) { r.false++; r.falseList.push(q); } });
    return r;
  }

  /* ---- drawing ---- */
  function costChart(res) {                                                           // cost J of each way of deciding against kappa: lower is better
    var W = 680, H = 300, ml = 50, mr = 16, mt = 14, mb = 44, ks = KAPPAS, mark = { form: 'sq', closest: 'di', e13: 'tr', reg1: 'ci2', reg: 'ci', ans: 'ci3' };
    var col = { form: 'var(--muted)', closest: 'var(--amber)', e13: 'var(--border-strong)', reg1: 'var(--accent)', reg: 'var(--accent)', ans: 'var(--green)' };
    var series = ARMS.map(function (arm) {
      return { arm: arm, pts: ks.map(function (k) {
        var v = arm.fixed ? res.arms[arm.id]['0.3'].withRun : res.arms[arm.id][k].withRun;
        return { k: k, j: arm.fixed ? k * v.q + v.loss + DECLINE * v.declined : v.jNum };
      }) };
    });
    var ym = Math.ceil(Math.max.apply(null, series.map(function (t) { return Math.max.apply(null, t.pts.map(function (p) { return p.j; })); })) * 10) / 10;
    var X = function (k) { return ml + (k - 0.1) / 0.4 * (W - ml - mr); }, Y = function (v) { return H - mb - v / ym * (H - mt - mb); };
    var s = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Cost of each way of deciding, against the cost of one question relative to a wrong reply">';
    for (var i = 0; i <= 4; i++) { var yv = ym * i / 4; s += '<line class="eq-grid" x1="' + ml + '" x2="' + (W - mr) + '" y1="' + Y(yv) + '" y2="' + Y(yv) + '"/><text class="eq-t" x="' + (ml - 6) + '" y="' + (Y(yv) + 4) + '" text-anchor="end">' + yv.toFixed(2) + '</text>'; }
    ks.forEach(function (k) { s += '<text class="eq-t" x="' + X(k) + '" y="' + (H - mb + 16) + '" text-anchor="middle">' + k + '</text>'; });
    s += '<line class="eq-ax" x1="' + ml + '" x2="' + (W - mr) + '" y1="' + Y(0) + '" y2="' + Y(0) + '"/><line class="eq-ax" x1="' + ml + '" x2="' + ml + '" y1="' + mt + '" y2="' + Y(0) + '"/>';
    s += '<text class="eq-t" x="' + ((ml + W - mr) / 2) + '" y="' + (H - 6) + '" text-anchor="middle">κ = cost of one question ÷ cost of a wrong reply →</text>';
    s += '<text class="eq-t" transform="translate(12 ' + ((mt + H - mb) / 2) + ') rotate(-90)" text-anchor="middle">cost per request ↑ worse</text>';
    series.forEach(function (t) { if (t.arm.id === 'ans') return; s += '<polyline fill="none" stroke="' + col[t.arm.id] + '" stroke-width="2" points="' + t.pts.map(function (p) { return X(p.k) + ',' + Y(p.j); }).join(' ') + '"/>'; });
    series.forEach(function (t) {
      t.pts.forEach(function (p) {
        var cx = X(p.k), cy = Y(p.j), c = col[t.arm.id], m = mark[t.arm.id], sh;
        if (m === 'sq') sh = '<rect x="' + (cx - 5) + '" y="' + (cy - 5) + '" width="10" height="10" fill="' + c + '" stroke="var(--surface)" stroke-width="2"/>';
        else if (m === 'di') sh = '<polygon points="' + cx + ',' + (cy - 7) + ' ' + (cx + 7) + ',' + cy + ' ' + cx + ',' + (cy + 7) + ' ' + (cx - 7) + ',' + cy + '" fill="' + c + '" stroke="var(--surface)" stroke-width="2"/>';
        else if (m === 'tr') sh = '<polygon points="' + cx + ',' + (cy - 7) + ' ' + (cx + 6.5) + ',' + (cy + 5) + ' ' + (cx - 6.5) + ',' + (cy + 5) + '" fill="' + c + '" stroke="var(--surface)" stroke-width="2"/>';
        else if (m === 'ci2') sh = '<circle cx="' + cx + '" cy="' + cy + '" r="5.5" fill="var(--surface)" stroke="' + c + '" stroke-width="2.5"/>';
        else if (m === 'ci3') sh = '<circle cx="' + cx + '" cy="' + cy + '" r="9" fill="none" stroke="' + c + '" stroke-width="2"/>';
        else sh = '<circle cx="' + cx + '" cy="' + cy + '" r="5.5" fill="' + c + '" stroke="var(--surface)" stroke-width="2"/>';
        s += '<g><title>' + esc(t.arm.label) + ', κ ' + p.k + ': cost ' + p.j.toFixed(2) + '</title>' + sh + '</g>';
      });
    });
    return s + '</svg>';
  }
  function key() {
    var sw = { form: '<svg width="14" height="14"><rect x="2" y="2" width="10" height="10" fill="var(--muted)"/></svg>', closest: '<svg width="14" height="14"><polygon points="7,0 14,7 7,14 0,7" fill="var(--amber)"/></svg>', e13: '<svg width="14" height="14"><polygon points="7,1 13,12 1,12" fill="var(--border-strong)"/></svg>', reg1: '<svg width="14" height="14"><circle cx="7" cy="7" r="5" fill="var(--surface)" stroke="var(--accent)" stroke-width="2.5"/></svg>', reg: '<svg width="14" height="14"><circle cx="7" cy="7" r="5.5" fill="var(--accent)"/></svg>', ans: '<svg width="14" height="14"><circle cx="7" cy="7" r="6" fill="none" stroke="var(--green)" stroke-width="2"/></svg>' };
    return '<div class="eq-key">' + ARMS.map(function (a) { return '<span>' + sw[a.id] + esc(a.label) + '</span>'; }).join('') + '</div>';
  }
  function armTable(res, k) {
    var f = function (x) { return (100 * x).toFixed(0) + ' %'; }, rows = ARMS.map(function (arm) {
      var v = res.arms[arm.id][arm.fixed ? 0.3 : k], a = v.withRun, b = v.noRun;
      return '<tr' + (arm.id === 'reg' ? ' class="eq-b"' : '') + '><td>' + esc(arm.label) + '</td><td>' + a.q.toFixed(2) + '</td><td>' + f(a.asked) + '</td><td>' + f(a.assumed) + '</td><td>' + f(a.hit) + '</td><td>' + f(a.wrong) + '</td><td>' + f(a.declined) + '</td><td>' + a.jNum.toFixed(2) + '</td><td>' + a.jRun.toFixed(2) + '</td><td>' + f(b.hit) + '</td></tr>';
    }).join('');
    return '<div class="eq-scroll"><table><tr><th>way of deciding</th><th>questions per request</th><th>asked at least once</th><th>answered on an assumption</th><th>right run</th><th>wrong figure</th><th>declined</th><th>cost J (wrong number)</th><th>cost J (wrong run)</th><th>says “no run” when none exists</th></tr>' + rows + '</table></div>';
  }

  function wordsTable(res, k) {
    var ids = ['form', 'reg1', 'reg'], f = function (a, w) { var b = a.byW[w]; return b ? (b.q / b.n).toFixed(2) : ''; };
    return '<div class="eq-scroll"><table><tr><th>questions per request, by how many words the person says</th><th>1 word</th><th>2 words</th><th>3 words</th><th>4 words</th></tr>' + ids.map(function (id) {
      var arm = ARMS.filter(function (a) { return a.id === id; })[0], a = res.arms[id][arm.fixed ? 0.3 : k].withRun;
      return '<tr><td>' + esc(arm.label) + '</td><td>' + f(a, 1) + '</td><td>' + f(a, 2) + '</td><td>' + f(a, 3) + '</td><td>' + f(a, 4) + '</td></tr>'; }).join('') + '</table></div>';
  }
  function build(host) {
    var st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    var sens = sensitivity(), cov = coverage(), sc = scopeTest(), SH = { site: 'the site', volume: 'the volume', schedule: 'the schedule' };
    var sensRows = sens.map(function (o) {
      return '<tr><td>' + SH[o.slot] + '</td><td>' + o.n + '</td><td>' + nf(o.dg) + ' points</td><td>' + nf(o.dm) + ' points</td><td>× ' + o.df.toFixed(1) + '</td><td>' + o.l.toFixed(2) + '</td><td>' + (o.l >= 0.5 ? 'matters a lot' : o.l >= 0.15 ? 'matters a little' : 'hardly matters') + '</td></tr>';
    }).join('');
    var AQ = root.PECOS_AQUIFER, aq = '';
    if (AQ && AQ.sites) {
      var rs = ['A', 'B', 'C'].map(function (s) { return AQ.sites[s].rise_mean_m[AQ.sites[s].rise_mean_m.length - 1]; }), sep = ['A', 'B', 'C'].map(function (s) { return AQ.fate.sites[s].seepage; }), arr = ['A', 'B', 'C'].map(function (s) { return AQ.fate.sites[s].arrives; });
      aq = '<tr><td>the site, on the irrigation route</td><td>3</td><td colspan="3">rise of the water table in 2025: ' + Math.min.apply(null, rs).toFixed(2) + ' to ' + Math.max.apply(null, rs).toFixed(2) + ' m (mean of the cells)</td><td></td><td>asks (or shows the three)</td></tr>' +
        '<tr><td>the site, on the discharge route</td><td>3</td><td colspan="3">still in the river at the mouth: ' + nf(Math.min.apply(null, arr)) + ' to ' + nf(Math.max.apply(null, arr)) + ' %; lost to the channel bed: ' + nf(Math.min.apply(null, sep)) + ' to ' + nf(Math.max.apply(null, sep)) + ' %</td><td></td><td>asks (or shows the three)</td></tr>';
    }
    var covRows = cov.rows.map(function (r) { return '<tr><td>' + (r.s.length > 1 ? 'A + B + C' : 'site ' + r.s) + '</td>' + r.cells.map(function (c) { return '<td>' + (c || '·') + '</td>'; }).join('') + '</tr>'; }).join('');
    host.innerHTML = '<h2>Do the equations help? A test you can run here</h2>' +
      '<p class="muted">In this example the equations E1 to E4 decide one thing: <b>which finished run you meant</b>, and whether to answer, answer on an assumption, ask one thing, or say that no run matches. They do not compute the hydrology. This card tests that decision against two ways of doing it without equations, on the same requests, with the page’s own code.</p>' +
      '<div class="eq-h">1. What changes the reply (this is what E4 uses to choose the question)</div>' +
      '<p class="muted">For every pair of recent runs that differ in one word only, how far the figures of the reply move. A question is worth asking when the figures move. <b>Loss</b> is the cost of confusing the two runs (0 = same figures, 1 = a figure off by more than the tolerance below). The flow at Girvin is in proportion to the volume, so the volume matters for the flow but not for the shares.</p>' +
      '<div class="eq-scroll"><table><tr><th>word that differs</th><th>pairs of runs</th><th>share at Girvin moves by up to</th><th>share at the Rio Grande</th><th>flow at Girvin</th><th>largest loss</th><th>does it matter for the reply?</th></tr>' + sensRows + aq + '</table></div>' +
      '<div class="eq-h">2. Same requests, different ways of deciding</div>' +
      '<p class="muted">A simulated person has one of the 28 runs in mind and says a random part of it (site, volume, schedule, years), 308 requests; 40 more ask for a combination that was never run. If the page asks, the person answers truthfully. Three versions of the page’s own rule are compared: the one it had this morning (a single verdict per run); one in which E1 sums over the words you matched, as E1 is written (a sum over the evidence); and the same with a loss that counts a wrong number instead of a wrong run. <b>Wrong figure</b>: a figure of the reply is off by more than 20 points of the release, or the flow by more than a factor 1.5. Cost J = κ per question + the loss of the reply (a decline costs 0.5). ' +
      '<button type="button" class="eq-go" id="eqRun">Run the test</button> <span class="muted" id="eqSt"></span></p><div id="eqOut"></div>' +
      '<div class="eq-h">3. The same decision, in the words of the expert study</div>' +
      '<div class="eq-scroll"><table><tr><th>what the page does</th><th>equation</th><th>move of the group owner (57 replies coded)</th><th>cost rung</th></tr>' +
      '<tr><td>Answers</td><td>E3, loss ≤ κ</td><td>EXP-* and RT-DOC: explains or points to the document (30 of 57 replies explain)</td><td>0, reading</td></tr>' +
      '<tr><td>Answers and says what it assumed</td><td>E3 with loss in the figures</td><td>M-HEDGE (4), M-COND (4), EXP-PRECOND (4): a hedged answer with the condition</td><td>0, reading</td></tr>' +
      '<tr><td>Asks one thing: the site, the volume or the schedule</td><td>E4</td><td>Q-QUANT (sizes and periods), Q-CLARIFY (what is meant): one request, one thing</td><td>3, answering one thing</td></tr>' +
      '<tr><td>Says that no run matches and lists the runs that exist</td><td>E1, weight of “none”</td><td>EXP-LIMIT (11): says what the tool cannot say</td><td>0, reading</td></tr>' +
      '<tr><td>Declines</td><td>E3</td><td>RT-DEFER and the abstention rules (R1)</td><td>none</td></tr></table></div>' +
      '<p class="muted">The group owner answered directly in 72 % of 50 random answered threads and asked, alone or with a partial answer, in 26 %; he almost never asked in how-to, format, units or calibration questions (1 of 24). What best told his two behaviours apart was a judgement made after reading the reply, <b>J2: does the first message already hold what is needed to name an answer?</b> (answered 31 of 33 times when yes; asked or hedged 16 of 23 when no; 84 % of the 56 threads). Here that judgement is a number: the expected loss of the best reply compared with κ. <b>The correspondence is an argument, not a validation</b>: J2 was coded by hand, on a different problem, and the policy fitted to those threads has not been tested on others.</p>' +
      '<div class="eq-h">4. How much of the space of requests the runs cover (E5)</div>' +
      '<p class="muted">The recent runs, by site, volume (MGD) and schedule; a dot is a combination with no run. ' + cov.n + ' of ' + cov.total + ' combinations have a run. E5 says the weight of “no run matches” (γ in E1) should follow the share of requests that fall outside what is known. Here it stays at 0.5 because nobody knows which combinations people ask for; the page can only say which fall in a gap.</p>' +
      '<div class="eq-scroll"><table><tr><th></th>' + cov.vols.map(function (v) { return '<th>' + v + '</th>'; }).join('') + '</tr>' + covRows + '</table></div>' +
      '<div class="eq-h">5. What has been run, and what a question is about</div>' +
      '<p class="muted">Before it looks for a run, the page reads <b>which quantity</b> you ask about. A question about salts, crops or fish names something no run holds: E1 gives “none of the known” the probability, E3 says that it was not run instead of showing a flow as if it answered, and the table below (E5) is what the page knows about its own coverage. ' + sc.flagged + ' of ' + sc.n + ' questions of a hand-written bank about what was not run are recognised; before this check the page answered ' + sc.before + ' of them with a figure about something else, now it answers none that way. Of ' + sc.m + ' questions it can answer, ' + sc.false + ' were flagged by mistake' + (sc.falseList.length ? ' (' + esc(sc.falseList.join('; ')) + ')' : '') + '. The bank was written after seeing the failures: it tests the wording, not what people ask.</p>' +
      '<div class="eq-scroll"><table><tr><th>quantity</th><th>state</th><th>what exists</th><th>questions in the bank</th></tr>' + PC().core.ledger.map(function (l) { return '<tr><td>' + esc(l.label) + '</td><td><b>' + l.state + '</b></td><td style="text-align:left">' + esc(l.where) + '</td><td>' + (sc.perKind[l.k] || '') + '</td></tr>'; }).join('') + '</table></div>' +
      '<p class="muted">The last column is a rough guide to which missing run would answer the most questions (here: salts), counted on a bank we wrote, not on what people ask.</p>' +
      '<div class="eq-h">6. Try three requests</div><div id="eqTry"></div>' +
      '<details><summary>What this test does not show</summary><p class="muted">The people are simulated: they know which run they mean, say a random part of it and answer truthfully, so it tests the decision, not whether real people are served. What a “wrong figure” is, κ and the cost of a decline are assumed; the table at the end of the results shows what happens with a stricter and a looser tolerance. The runs and the requests are the same 28 runs the loss is built from (the loss uses the figures of the runs): nothing is held out. The test says nothing about the hydrology, which is the largest uncertainty: p is the probability of the run, not of the figures. A trial with the people who would ask (a permit reviewer, a rancher, a planner, an operator) is what would show value.</p></details>';
    var tryBox = host.querySelector('#eqTry');
    [['Release 4.2 MGD', 'no site: the three sites give very different figures'], ['Release 10 MGD at site A', 'no schedule: the dry-year and summer runs give nearly the same figures'], ['Release 7 MGD at site B', 'a volume that was never run']].forEach(function (t) {
      var p = PC().parse(t[0]), c = PC().core.decide(p, 0.3, 'answer'), what = c.action === 'ask' ? 'asks for the ' + c.slot + ' (value ' + c.nets[0].evoi.toFixed(2) + ')' : c.action === 'assume' ? 'answers on an assumption (expected loss ' + c.risk0.toFixed(2) + ')' : c.action === 'answer' ? 'answers' : c.action === 'none' ? 'says that no run matches' : 'declines';
      var b = document.createElement('div'); b.style.margin = '5px 0';
      b.innerHTML = '<button type="button" class="eq-try">' + esc(t[0]) + '</button> <span class="muted">κ 0.3 → ' + what + '; ' + esc(t[1]) + '</span>';
      b.firstChild.onclick = function () { var q = document.getElementById('peQ'), f = document.getElementById('peForm'); if (!q || !f) return; q.value = t[0]; f.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true })); var top = document.getElementById('peTop'); if (top) top.scrollIntoView({ behavior: 'smooth', block: 'start' }); };
      tryBox.appendChild(b);
    });
    host.querySelector('#eqRun').onclick = function () {
      var st = host.querySelector('#eqSt'), out = host.querySelector('#eqOut'); st.textContent = 'running…';
      setTimeout(function () {
        var t0 = Date.now(); if (!CACHE) CACHE = simulate();
        var res = CACHE, sel = '<label>κ = cost of one question ÷ cost of a wrong reply <select id="eqK">' + KAPPAS.map(function (k) { return '<option value="' + k + '"' + (k === 0.3 ? ' selected' : '') + '>' + k + '</option>'; }).join('') + '</select></label>';
        var tol = '<details><summary>With a stricter and a looser tolerance for a wrong figure (κ 0.3)</summary><div class="eq-scroll"><table><tr><th>wrong figure means more than</th><th>answer-relevant: questions per request</th><th>wrong figure</th><th>registered: questions per request</th><th>wrong figure</th></tr>' +
          res.tol.map(function (t) { return '<tr><td>' + t.pp + ' points or × ' + t.ratio + '</td><td>' + t.q.toFixed(2) + '</td><td>' + pct(t.wrong) + '</td><td>' + t.regQ.toFixed(2) + '</td><td>' + pct(t.regWrong) + '</td></tr>'; }).join('') + '</table></div><p class="muted">The registered rule does not depend on the tolerance, except in how its replies are scored.</p></details>';
        out.innerHTML = '<p class="muted">' + res.n1 + ' requests with a run in mind, ' + res.n2 + ' with none. The page read the words correctly in ' + res.parse.ok + ' of ' + res.parse.n + ' complete requests. <span id="eqKo">' + sel + '</span></p><div id="eqTb"></div><div class="eq-key" style="margin-top:12px"></div>' + key() + '<div id="eqSc" class="eq-sc"></div><p class="muted" style="margin:2px 0 8px">Cost per request = κ × questions + loss of the reply + 0.5 if declined (lower is better). The form and the closest run do not depend on κ: their line is the same behaviour priced at each κ.</p>' + tol;
        out.querySelector('.eq-key').remove();
        var draw = function (k) { out.querySelector('#eqTb').innerHTML = armTable(res, k) + wordsTable(res, k); };
        draw(0.3); out.querySelector('#eqSc').innerHTML = costChart(res);
        out.querySelector('#eqK').onchange = function () { draw(parseFloat(this.value)); };
        st.textContent = 'done in ' + ((Date.now() - t0) / 1000).toFixed(1) + ' s';
      }, 30);
    };
    built = true;
  }

  root.PecosEqTest = { scopeTest: scopeTest, OUT: OUT, INQ: INQ, mount: function (host) { if (!host || !PC() || !PC().core) return; build(host); }, simulate: simulate, sensitivity: sensitivity, coverage: coverage, intents: intents, say: say };
})(typeof window !== 'undefined' ? window : this);
