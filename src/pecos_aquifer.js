/* The stop-pumping route of the Pecos example (family S of the project deck): 4.2 MGD of PDPW (polished desalinated produced water) replaces groundwater pumping in the nearest Texas cropland cells (site A, B or C), and what that does to the
 * water table. The zones carry the names and colours of the deck: Reeves Co. (A, purple), Pecos Co. (C, green), and the Barstow variant (B, grey); Roswell NM and the irrigation family (I) are in PECOS_ZONES. Data: window.PECOS_AQUIFER (bench/make_pecos_aquifer.py), the difference between runs of the model with pumping on.
 *
 *   PecosAquiferCard.facts(k)      the numbers of one site, for the chat
 *   PecosAquiferCard.spec(sites)   what the map paints (cells, colours scale, box)
 *   PecosAquiferCard.mount(host)   the card "Water table" with four views
 *   PecosAquiferCard.focus(n, o)   link of a chat answer: choose the site, bring view n into sight
 *
 * Only 4.2 MGD was run, for 2022-2025. The PDPW is not applied to a crop in this family: the wells pump less, one for one. Flow only. */
(function (root) {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg', built = false, SITE = 'A';
  var CSS = '#peAquifer .aq-row{display:flex;flex-wrap:wrap;gap:10px 16px;align-items:center;margin:8px 0;font-size:13px}#peAquifer .aq-row label{display:flex;gap:6px;align-items:center;color:var(--muted)}' +
    '#peAquifer select{font:inherit;font-size:13px;background:var(--surface-1);color:var(--text);border:1px solid var(--border-strong);border-radius:8px;padding:5px 8px;max-width:100%}' +
    '#peAquifer .aq-two{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0 36px}@media (max-width:1100px){#peAquifer .aq-two{display:block}}' +
    '#peAquifer .aq-sec{min-width:0;scroll-margin-top:12px;border-radius:10px;padding:0 8px;margin:0 -8px}#peAquifer .aq-sec.aq-hot{background:var(--accent-bg);box-shadow:0 0 0 2px var(--accent)}' +
    '#peAquifer .aq-h{display:flex;flex-wrap:wrap;gap:4px 12px;align-items:baseline;font-weight:700;margin:16px 0 2px}' +
    '#peAquifer .aq-up{margin-left:auto;background:none;border:0;color:var(--accent-text);font:inherit;font-size:12.5px;font-weight:400;cursor:pointer;padding:0}#peAquifer .aq-up:hover{text-decoration:underline}' +
    '#peAquifer svg{width:100%;height:auto;display:block;max-width:760px}' +
    '#peAquifer .aq-ax{stroke:var(--border-strong);stroke-width:1;fill:none}#peAquifer .aq-grid{stroke:var(--border);stroke-width:1;stroke-dasharray:2 4}' +
    '#peAquifer .aq-t{fill:var(--muted);font-size:11px}#peAquifer .aq-tx{fill:var(--text);font-size:11.5px}' +
    '#peAquifer .aq-base{stroke:var(--muted);stroke-width:2.5;fill:none}#peAquifer .aq-run{stroke:var(--accent);stroke-width:2.5;fill:none}#peAquifer .aq-warm{fill:var(--surface-1)}' +
    '#peAquifer .aq-dot{fill:var(--accent);stroke:var(--surface);stroke-width:2}#peAquifer .aq-bar{fill:var(--accent)}#peAquifer .aq-max{fill:var(--surface);stroke:var(--accent);stroke-width:2}' +
    '#peAquifer .aq-k{font-size:12.5px}#peAquifer table{border-collapse:collapse;font-size:12.5px;margin:6px 0}#peAquifer td,#peAquifer th{padding:3px 9px;text-align:right;font-weight:400;border-bottom:1px solid var(--border)}' +
    '#peAquifer td:first-child,#peAquifer th:first-child{text-align:left}#peAquifer th{color:var(--muted);font-size:12px}#peAquifer details{margin-top:4px;font-size:12.5px}#peAquifer summary{cursor:pointer;color:var(--accent-text)}';

  function AQ() { return root.PECOS_AQUIFER; }
  function ZN(k) { var z = root.PECOS_ZONES; return z && z.zones[k] ? z.zones[k].name : 'site ' + k; }          // the stop-pumping zone of the cells nearest to site k, in the words of the deck
  function ZC(k) { var z = root.PECOS_ZONES; return z && z.zones[k] ? z.zones[k].color : 'var(--accent)'; }
  function DC(k) { var z = root.PECOS_ZONES; return z && z.sites[k] ? z.sites[k].color : 'var(--accent)'; }          // the colour of the discharge site in the deck (A navy, B orange, C light blue)
  function ZL(k) { return ZN(k) + ' (cells nearest to site ' + k + ')'; }
  function nf(x, d) { return (x < 0 ? '−' : '') + Math.abs(x).toFixed(d == null ? 2 : d); }
  function mean(a) { return a.reduce(function (s, x) { return s + x; }, 0) / (a.length || 1); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function el(tag, attrs, parent) { var e = document.createElementNS(NS, tag); for (var k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; }
  function txt(parent, x, y, s, cls, anchor) { var t = el('text', { x: x, y: y, 'class': cls || 'aq-t', 'text-anchor': anchor || 'middle' }, parent); t.textContent = s; return t; }
  function ticks(max, n) { var step = max / n, mag = Math.pow(10, Math.floor(Math.log10(step))), r = step / mag; step = (r < 1.5 ? 1 : r < 3.5 ? 2 : r < 7.5 ? 5 : 10) * mag; var o = []; for (var v = 0; v <= max + 1e-9; v += step) o.push(v); return o; }

  /* the numbers of one site */
  function facts(k) {
    var D = AQ(), s = D.sites[k], n = D.years.length, last = n - 1, cells = s.cells;
    var baseMean = D.years.map(function (y, i) { return mean(cells.map(function (c) { return c.base_m[i]; })); });
    var runMean = D.years.map(function (y, i) { return mean(cells.map(function (c) { return c.run_m[i]; })); });
    var pb = cells.reduce(function (t, c) { return t + c.pump_base_m3d; }, 0), pr = cells.reduce(function (t, c) { return t + c.pump_run_m3d; }, 0);
    return {
      site: k, n: s.n_cells, ha: s.n_cells * 400, riseYears: s.rise_mean_m, maxYears: s.rise_max_m, rise: s.rise_mean_m[last], riseMax: s.rise_max_m[last],
      lastGain: s.rise_mean_m[last] - s.rise_mean_m[last - 1], baseMean: baseMean, runMean: runMean,
      fall: s.base_depth_2025_m - s.base_depth_2021_m, fallRun: s.run_depth_2025_m - s.base_depth_2021_m, offset: s.offset_pct, rings: s.rings,
      dSite: s.d_site_km, dRiver: s.d_river_km, river: s.river_m3s, removed: s.removed_m3d, pumpShare: 100 * (pb - pr) / pb, depthRange: [Math.min.apply(null, cells.map(function (c) { return c.base_m[last]; })), Math.max.apply(null, cells.map(function (c) { return c.base_m[last]; }))],
      m3d: D.m3_per_day, mm3yr: D.m3_per_day * 365 / 1e6, shareTxIrrigation: 100 * D.m3_per_day * 365 / 1e6 / D.pumping_mm3_yr.texas_irrigation, shareBasin: 100 * D.m3_per_day * 365 / 1e6 / D.pumping_mm3_yr.basin_file
    };
  }

  /* what the map paints: the cells that stop pumping (outlined) and the neighbours that rise, coloured by the rise in 2025 */
  function spec(sites) {
    var D = AQ(), list = [], max = 0, b = [1e9, 1e9, -1e9, -1e9];
    sites.forEach(function (k) {
      var s = D.sites[k];
      s.near.forEach(function (c) { list.push({ lon: c[0], lat: c[1], v: c[2], out: false, html: '<b>Cell ' + c[3] + '</b> <span class="muted">next to the ' + ZN(k) + ' cells that stop pumping</span><br>Water table in 2025: <b>' + nf(c[2]) + ' m higher</b> than without the replacement (it is ' + nf(c[4], 1) + ' m deep without).' }); max = Math.max(max, c[2]); });
    });
    sites.forEach(function (k) {
      var s = D.sites[k];
      s.cells.forEach(function (c) {
        var i = D.years.length - 1, v = c.base_m[i] - c.run_m[i];
        list.push({ lon: c.lon, lat: c.lat, v: v, out: true, color: ZC(k), html: '<b>Cell ' + c.id + '</b> <span class="muted">stops pumping (' + ZN(k) + ', the cells nearest to site ' + k + ')</span><br>Water table in 2025: <b>' + nf(c.run_m[i], 1) + ' m</b> deep with the replacement, ' + nf(c.base_m[i], 1) + ' m without: <b>' + nf(v) + ' m higher</b>.<br><span class="muted">' + nf(c.d_site_km, 0) + ' km from site ' + k + ' and ' + nf(c.d_river_km, 0) + ' km from the river (straight lines). Pumping removed: ' + Math.round(c.removed_m3d) + ' m³/day.</span>' });
        max = Math.max(max, v);
      });
    });
    list.forEach(function (c) { b[0] = Math.min(b[0], c.lon); b[1] = Math.min(b[1], c.lat); b[2] = Math.max(b[2], c.lon); b[3] = Math.max(b[3], c.lat); });
    var pad = 0.12;
    return { cells: list, max: Math.max(max, 0.1), title: 'rise of the water table, 2025 (m)', box: [b[0] - pad, b[1] - pad, b[2] + pad, b[3] + pad], sites: sites };
  }

  /* the discharge route (D) and the stop-pumping route (S) at the same volume: what each does to the river at Girvin and to the water table */
  function routes() {
    var D = AQ(), RES = (root.PECOS_RESULTS && root.PECOS_RESULTS.runs) || [], out = {};
    ['A', 'B', 'C'].forEach(function (k) {
      var run = RES.filter(function (r) { return r.era === 'recent' && r.schedule === 'all' && Object.keys(r.mgd).join('') === k && Math.abs(r.mgd[k] - D.volume_mgd) < 0.005; })[0];
      var g = run && run.gauges.filter(function (x) { return x.site_no === '08446500'; })[0], f = facts(k), q = D.m3_per_day / 86400;
      out[k] = { f: f, discharge: g ? g.arrives_m3s : null, dischargePct: g ? g.arrives_pct_on : null, irrigation: f.river.girvin, irrigationPct: 100 * f.river.girvin / q, q: q };
    });
    return out;
  }

  /* ---- the card ---- */
  function lineDepth(box) {
    var D = AQ(), f = facts(SITE), W = 700, H = 260, L = 52, Rr = 70, T = 14, B = 40, all = f.baseMean.concat(f.runMean), lo = Math.floor(Math.min.apply(null, all) - 0.5), hi = Math.ceil(Math.max.apply(null, all) + 0.5);
    var X = function (y) { return L + (y - D.years[0]) / (D.years[D.years.length - 1] - D.years[0]) * (W - L - Rr); }, Y = function (v) { return T + (v - lo) / (hi - lo) * (H - T - B); };
    var svg = el('svg', { viewBox: '0 0 ' + W + ' ' + H, role: 'img', 'aria-label': 'Depth of the water table in the cells that stop pumping (' + ZN(SITE) + '), with and without the replacement' });
    el('rect', { x: L, y: T, width: X(2021.5) - L, height: H - T - B, 'class': 'aq-warm' }, svg); txt(svg, (L + X(2021.5)) / 2, T + 13, 'warm-up (same pumping)', 'aq-t');
    for (var v = lo; v <= hi; v += (hi - lo > 6 ? 2 : 1)) { el('line', { x1: L, x2: W - Rr, y1: Y(v), y2: Y(v), 'class': 'aq-grid' }, svg); txt(svg, L - 6, Y(v) + 4, String(v), 'aq-t', 'end'); }
    D.years.forEach(function (y) { txt(svg, X(y), H - B + 16, String(y), 'aq-t'); });
    el('line', { x1: X(2021.5), x2: X(2021.5), y1: T, y2: H - B, 'class': 'aq-ax', 'stroke-dasharray': '4 3' }, svg);
    var path = function (a) { return a.map(function (v, i) { return (i ? 'L' : 'M') + X(D.years[i]) + ' ' + Y(v); }).join(' '); };
    el('path', { d: path(f.baseMean), 'class': 'aq-base' }, svg); el('path', { d: path(f.runMean), 'class': 'aq-run', style: 'stroke:' + ZC(SITE) }, svg);
    f.runMean.forEach(function (v, i) { var c = el('circle', { cx: X(D.years[i]), cy: Y(v), r: 4, 'class': 'aq-dot', style: 'fill:' + ZC(SITE) }, svg); el('title', {}, c).textContent = D.years[i] + ': ' + nf(v, 1) + ' m with the replacement, ' + nf(f.baseMean[i], 1) + ' m without'; });
    txt(svg, W - Rr + 6, Y(f.baseMean[f.baseMean.length - 1]) + 4, 'without', 'aq-tx', 'start'); txt(svg, W - Rr + 6, Y(f.runMean[f.runMean.length - 1]) + 4, 'with', 'aq-tx', 'start');
    txt(svg, L + 4, H - 6, 'depth to the water table, m (deeper downward)', 'aq-t', 'start');
    box.appendChild(svg);
    var rows = D.years.map(function (y, i) { return '<tr><td>' + y + '</td><td>' + nf(f.baseMean[i], 2) + '</td><td>' + nf(f.runMean[i], 2) + '</td><td>' + nf(f.baseMean[i] - f.runMean[i], 2) + '</td></tr>'; }).join('');
    box.insertAdjacentHTML('beforeend', '<div class="aq-k muted"><span>&#9632;</span> without (the base run, pumping on) &nbsp; <span style="color:' + ZC(SITE) + '">&#9632;</span> with 4.2 MGD of PDPW replacing the pumping of these ' + f.n + ' cells (' + ZN(SITE) + '). Mean of the cells; 2019 to 2021 are warm-up with the same pumping.</div>' +
      '<details><summary>Show the numbers</summary><table><tr><th>year</th><th>without, m</th><th>with, m</th><th>rise, m</th></tr>' + rows + '</table></details>');
  }
  var SCOL = { A: '#7B3FA0', B: '#8A8F98', C: '#1B7F5A' };                            // the colours of the zones in the deck: Reeves Co., Barstow variant, Pecos Co.
  function barsYear(box) {                                                          // 7: the mean rise each year, the three sites together; the chosen site also shows its largest cell
    var D = AQ(), W = 700, H = 250, L = 52, Rr = 60, T = 14, B = 36, ys = [2022, 2023, 2024, 2025], idx = ys.map(function (y) { return D.years.indexOf(y); }), F = { A: facts('A'), B: facts('B'), C: facts('C') };
    var ymax = Math.max.apply(null, idx.map(function (i) { return F[SITE].maxYears[i]; }).concat(['A', 'B', 'C'].map(function (k) { return F[k].rise; }))) * 1.12;
    var X = function (y) { return L + (y - 2022) / 3 * (W - L - Rr); }, Y = function (v) { return T + (1 - v / ymax) * (H - T - B); };
    var svg = el('svg', { viewBox: '0 0 ' + W + ' ' + H, role: 'img', 'aria-label': 'Mean rise of the water table each year, Reeves Co., Barstow variant and Pecos Co.' });
    ticks(ymax, 4).forEach(function (v) { el('line', { x1: L, x2: W - Rr, y1: Y(v), y2: Y(v), 'class': 'aq-grid' }, svg); txt(svg, L - 6, Y(v) + 4, nf(v, 1), 'aq-t', 'end'); });
    el('line', { x1: L, x2: W - Rr, y1: Y(0), y2: Y(0), 'class': 'aq-ax' }, svg);
    ys.forEach(function (y) { txt(svg, X(y), H - B + 16, String(y), 'aq-t'); });
    var labels = [];
    ['A', 'B', 'C'].forEach(function (k) {
      var f = F[k], pts = idx.map(function (i, j) { return [X(ys[j]), Y(f.riseYears[i])]; });
      el('path', { d: pts.map(function (q, i) { return (i ? 'L' : 'M') + q[0] + ' ' + q[1]; }).join(' '), fill: 'none', style: 'stroke:' + SCOL[k] + ';stroke-width:' + (k === SITE ? 3.5 : 2) + 'px' }, svg);
      pts.forEach(function (q, j) { var c = el('circle', { cx: q[0], cy: q[1], r: k === SITE ? 4.5 : 3.5, style: 'fill:' + SCOL[k] + ';stroke:var(--surface);stroke-width:2px' }, svg); el('title', {}, c).textContent = ZN(k) + ', ' + ys[j] + ': mean rise ' + nf(f.riseYears[idx[j]]) + ' m'; });
      labels.push({ k: k, x: pts[pts.length - 1][0] + 9, y: pts[pts.length - 1][1] + 4 });
    });
    labels.sort(function (p, q) { return p.y - q.y; }); labels.forEach(function (l, i) { if (i && l.y - labels[i - 1].y < 13) l.y = labels[i - 1].y + 13; });   // the labels of two lines that end together do not overlap
    labels.forEach(function (l) { txt(svg, l.x, l.y, ZN(l.k), 'aq-tx', 'start').setAttribute('style', 'fill:' + SCOL[l.k] + ';font-weight:700'); });
    F[SITE].maxYears && idx.forEach(function (i, j) { var c = el('circle', { cx: X(ys[j]), cy: Y(F[SITE].maxYears[i]), r: 5, 'class': 'aq-max', style: 'stroke:' + SCOL[SITE] }, svg); el('title', {}, c).textContent = ZN(SITE) + ', ' + ys[j] + ': the cell that rises most, ' + nf(F[SITE].maxYears[i]) + ' m'; });
    txt(svg, L + 4, T + 8, 'm', 'aq-t', 'start'); box.appendChild(svg);
    box.insertAdjacentHTML('beforeend', '<div class="aq-k muted">Mean rise in the cells that stop pumping: Reeves Co. (nearest to site A), Barstow variant (B) and Pecos Co. (C). &#9675; the cell that rises most in the chosen zone (' + SITE + '). The rise is still growing in 2025 (+' + nf(F[SITE].lastGain) + ' m in the last year, ' + ZN(SITE) + '): where it levels off is not known.</div>');
  }
  function barsDist(box) {                                                          // 8: the rise by distance from the cells that stop pumping, the three sites together
    var D = AQ(), W = 700, H = 250, L = 52, Rr = 20, T = 14, B = 46, F = { A: facts('A'), B: facts('B'), C: facts('C') };
    var groups = [['cells that stop pumping', function (f) { return f.rise; }], ['within 6 km of them', function (f) { return f.rings['within 6 km']; }], ['6–10 km', function (f) { return f.rings['6–10 km']; }], ['10–20 km', function (f) { return f.rings['10–20 km']; }]];
    var ymax = Math.max(F.A.rise, F.B.rise, F.C.rise) * 1.14, Y = function (v) { return T + (1 - v / ymax) * (H - T - B); }, gw = (W - L - Rr) / groups.length;
    var svg = el('svg', { viewBox: '0 0 ' + W + ' ' + H, role: 'img', 'aria-label': 'Rise of the water table by distance from the cells that stop pumping, Reeves Co., Barstow variant and Pecos Co.' });
    ticks(ymax, 4).forEach(function (v) { el('line', { x1: L, x2: W - Rr, y1: Y(v), y2: Y(v), 'class': 'aq-grid' }, svg); txt(svg, L - 6, Y(v) + 4, nf(v, 1), 'aq-t', 'end'); });
    el('line', { x1: L, x2: W - Rr, y1: Y(0), y2: Y(0), 'class': 'aq-ax' }, svg);
    groups.forEach(function (g, j) {
      var bw = gw * 0.22;
      ['A', 'B', 'C'].forEach(function (k, i) {
        var v = g[1](F[k]), x = L + j * gw + gw * 0.14 + i * (bw + 3), r = el('rect', { x: x, y: Y(v), width: bw, height: Math.max(Y(0) - Y(v), 0.5), style: 'fill:' + SCOL[k] }, svg);
        el('title', {}, r).textContent = ZN(k) + ', ' + g[0] + ': ' + nf(v, 3) + ' m'; txt(svg, x + bw / 2, Y(v) - 4, nf(v, v < 0.1 ? 2 : 1), 'aq-t');
      });
      txt(svg, L + j * gw + gw * 0.5, H - 24, g[0], 'aq-t');
    });
    ['A', 'B', 'C'].forEach(function (k, i) { var x = W - Rr - 330 + i * 110; el('rect', { x: x, y: T + 2, width: 10, height: 10, style: 'fill:' + SCOL[k] }, svg); txt(svg, x + 14, T + 11, ZN(k), 'aq-t', 'start'); });
    txt(svg, L + 4, T + 8, 'm, 2025', 'aq-t', 'start'); box.appendChild(svg);
    box.insertAdjacentHTML('beforeend', '<div class="aq-k muted">Mean rise of the cells at each distance (centre to centre; the cells are 2 km wide). The effect fades within 10 km in the three zones.</div>');
  }
  function fateChart(box) {                                                         // 10: where 4.2 MGD of PDPW discharged into the river goes (family D)
    var D = AQ(), fa = D.fate.sites, W = 700, H = 230, L = 70, Rr = 20, T = 14, B = 44, rows = ['A', 'B', 'C'], bh = 34, gap = 18;
    var segs = [['arrives', 'arrives at the mouth', '#1F78B4'], ['aquifer_net', 'net to the aquifer', 'var(--green)'], ['evaporation', 'evaporates', 'var(--amber)'], ['seepage', 'not accounted for in the budget', 'var(--faint)']];
    var X = function (p) { return L + p / 100 * (W - L - Rr); };
    var svg = el('svg', { viewBox: '0 0 ' + W + ' ' + H, role: 'img', 'aria-label': 'Where the discharged water goes, sites A, B and C' });
    [0, 25, 50, 75, 100].forEach(function (p) { el('line', { x1: X(p), x2: X(p), y1: T, y2: H - B, 'class': 'aq-grid' }, svg); txt(svg, X(p), H - B + 16, p + ' %', 'aq-t'); });
    rows.forEach(function (k, j) {
      var y = T + 6 + j * (bh + gap), left = 0; txt(svg, L - 8, y + bh / 2 + 4, 'site ' + k, 'aq-tx', 'end').setAttribute('style', 'font-weight:700;fill:' + DC(k));
      el('path', { d: 'M' + (L - 64) + ' ' + (y + bh / 2) + ' l6 -6 l6 6 l-6 6 z', style: 'fill:' + DC(k) + ';stroke:var(--text);stroke-width:1px' }, svg);
      segs.forEach(function (s) {
        var v = fa[k][s[0]], r = el('rect', { x: X(left), y: y, width: Math.max(X(left + v) - X(left), 0.5), height: bh, style: 'fill:' + s[2] }, svg);
        el('title', {}, r).textContent = 'site ' + k + ', ' + s[1] + ': ' + nf(v, 1) + ' %';
        if (v >= 6) txt(svg, (X(left) + X(left + v)) / 2, y + bh / 2 + 4, nf(v, 0) + ' %', 'aq-tx').setAttribute('style', 'fill:' + (s[0] === 'seepage' ? 'var(--text)' : '#fff') + ';font-weight:700');
        left += v;
      });
    });
    txt(svg, L, H - 6, '% of the water discharged, 2022–2025', 'aq-t', 'start'); box.appendChild(svg);
    var key = segs.map(function (s) { return '<span style="color:' + s[2] + '">&#9632;</span> ' + s[1]; }).join(' &nbsp; ');
    var loop = rows.map(function (k) { var x = fa[k]; return '<tr><td>site ' + k + '</td><td>' + nf(x.river_to_aquifer, 1) + ' %</td><td>' + nf(x.returns_to_channel, 1) + ' %</td><td>' + nf(x.plants_and_soil, 1) + ' %</td><td>' + nf(x.river_to_aquifer - x.returns_to_channel - x.plants_and_soil, 1) + ' %</td></tr>'; }).join('');
    var yr = rows.map(function (k) { var b = fa[k].by_year; return '<tr><td>site ' + k + '</td>' + ['2022', '2023', '2024', '2025'].map(function (y) { return '<td>' + nf(b[y].arrives, 0) + ' %</td>'; }).join('') + '</tr>'; }).join('');
    box.insertAdjacentHTML('beforeend', '<div class="aq-k muted">' + key + '</div>' +
      '<details><summary>The aquifer loop, the years and what was corrected</summary>' +
      '<table><tr><th>of the water discharged</th><th>river seeps into the aquifer</th><th>returns to the channel</th><th>plants and soil (ET)</th><th>stays in the aquifer</th></tr>' + loop + '</table>' +
      '<table><tr><th>arrives at the mouth, by year</th><th>2022</th><th>2023</th><th>2024</th><th>2025</th></tr>' + yr + '</table>' +
      '<p class="muted"><b>Corrected on 28 December 2026.</b> With groundwater flow on, the program was taking the channel-bed seepage out of the river without giving it to the aquifer, so that water left the model (about 60 % of the discharge at site A in the earlier figures here). The exchange with the aquifer is now only the one the groundwater module computes. Most of what is lost now evaporates, in four channels that are about 1,000 m wide in the model; that width is still to be confirmed with the model owner. ' + esc(D.fate.source) + '</p></details>');
  }
  function routesTable(box) {
    var R = routes(), rows = ['A', 'B', 'C'].map(function (k) {
      var r = R[k], f = r.f;
      return '<tr><td><span style="color:' + DC(k) + '">&#9670;</span> site ' + k + ' · <span style="color:' + ZC(k) + '">&#9632;</span> ' + ZN(k) + '</td><td>' + f.n + ' cells, ' + nf(f.dSite[0], 0) + '–' + nf(f.dSite[1], 0) + ' km from the site</td><td>' + nf(f.rise, 1) + ' m</td><td>' + (r.discharge != null ? '+' + nf(r.discharge, 2) + ' m³/s (' + nf(r.dischargePct, 0) + ' %)' : '') + '</td><td>+' + nf(r.irrigation, 4) + ' m³/s (' + nf(r.irrigationPct, 1) + ' %)</td></tr>';
    }).join('');
    box.insertAdjacentHTML('beforeend', '<table><tr><th>4.2 MGD at</th><th>wells that stop pumping</th><th>water table, rise in those cells, 2025</th><th>river at Girvin, discharge (D)</th><th>river at Girvin, stop pumping (S)</th></tr>' + rows + '</table>' +
      '<div class="aq-k muted">Same volume (4.2 MGD = 0.184 m³/s). Discharging it makes the river bigger; stopping the pumping makes the aquifer fuller and leaves the river almost as it is. The Barstow variant (B) is the 22 cells ranked from Barstow; 16 of them are Reeves Co. cells, so the deck leaves it out. Splitting the volume between the two was not simulated.</div>');
  }
  /* 11: the three families of the deck, the zones, and the irrigation family (I) with Roswell NM */
  function familiesCard(box) {
    var Z = root.PECOS_ZONES; if (!Z) return;
    var fam = Z.families.map(function (f) { return '<tr><td><b>' + f.key + '</b> · ' + esc(f.name) + '</td><td style="text-align:left">' + esc(f.text) + '</td></tr>'; }).join('');
    var I = Z.irrigation, rg = function (i) { var v = Object.keys(i.mgd).map(function (k) { return i.mgd[k]; }); return Math.min.apply(null, v) + '–' + Math.max.apply(null, v); };
    var row = function (k, label, wells, cell, mid) {
      var i = I[k]; return '<tr><td><span style="color:' + Z.zones[k].color + '">&#9632;</span> ' + label + '</td><td>' + wells + '</td><td>' + i.hrus + ' / ' + i.ha.toLocaleString('en-US') + '</td><td>' + mid + '</td><td>' + cell + '</td></tr>';
    };
    var mm = function (i) { return nf(i.mm3[2022], 1) + ' (' + i.mgd[2022] + ' MGD) → ' + nf(i.mm3[2025], 1) + ' (' + i.mgd[2025] + ' MGD)'; };
    var rowsI = row('A', 'Reeves Co.', Z.zones.A.n_cells + ' cells', I.A.head_2025.base.toFixed(2) + ' / ' + I.A.head_2025.stop.toFixed(2) + ' / ' + I.A.head_2025.stop_irrigation.toFixed(2) + ' m', mm(I.A)) +
      row('C', 'Pecos Co.', Z.zones.C.n_cells + ' cells', I.C.head_2025.base.toFixed(2) + ' / ' + I.C.head_2025.stop.toFixed(2) + ' / ' + I.C.head_2025.stop_irrigation.toFixed(2) + ' m', mm(I.C)) +
      row('N', 'Roswell NM', Z.zones.N.n_cells + ' cells', 'rise 2025: ' + nf(I.N.rise['2025'], 2) + ' m with or without irrigation', mm({ mm3: { 2022: I.N.mm3['2022'], 2025: I.N.mm3['2025'] }, mgd: { 2022: I.N.mgd['2022'], 2025: I.N.mgd['2025'] } }));
    box.insertAdjacentHTML('beforeend', '<p class="muted">' + esc(Z.pdpw) + '</p>' +
      '<table><tr><th>family</th><th style="text-align:left">what is simulated</th></tr>' + fam + '</table>' +
      '<p><b>Zones.</b> Reeves Co. (<span style="color:' + Z.zones.A.color + '">&#9632;</span> ' + Z.zones.A.n_cells + ' cells, 55–64 km from the release at Orla), Pecos Co. (<span style="color:' + Z.zones.C.color + '">&#9632;</span> ' + Z.zones.C.n_cells + ' cells, 13–62 km from Girvin) and Roswell NM (<span style="color:' + Z.zones.N.color + '">&#9632;</span> ' + Z.zones.N.n_cells + ' cells, no river site). The discharge sites are diamonds on the map (<span style="color:' + Z.sites.A.color + '">&#9670;</span> A Orla / Salt Creek, channel ' + Z.sites.A.channel + '; <span style="color:' + Z.sites.B.color + '">&#9670;</span> B Pecos / Barstow, channel ' + Z.sites.B.channel + '; <span style="color:' + Z.sites.C.color + '">&#9670;</span> C Girvin, channel ' + Z.sites.C.channel + '). The two sets never share a colour. Switch on “Stop-pumping zones” on the map to see the cells.</p>' +
      '<div class="aq-h" style="margin-top:12px">Irrigation (I): the PDPW on the fields above the cells</div>' +
      '<table><tr><th>zone</th><th>wells that stop</th><th>irrigated HRUs / ha</th><th>water applied, Mm³ per year (2022 → 2025)</th><th>water table 2025: base / stop pumping / stop + irrigation</th></tr>' + rowsI + '</table>' +
      '<div class="aq-k muted">Irrigation is a capacity test: the demand of the crops, not a 4.2 MGD supply. In Reeves Co. the fields could take ' + rg(I.A) + ' MGD and in Pecos Co. ' + rg(I.C) + ' MGD; the water table rises about as much as when the wells only stop, because little of the applied water recharges (0 to 2 %), and the river at the gauges does not change. Roswell NM: ' + rg(I.N) + ' MGD could be used, and the rise (' + nf(I.N.rise['2022'], 2) + ' → ' + nf(I.N.rise['2025'], 2) + ' m, from a water table that falls from ' + nf(I.N.base_depth['2022'], 1) + ' to ' + nf(I.N.base_depth['2025'], 1) + ' m deep) is the same with or without irrigation. Flow only (no salts).</div>' +
      '<details><summary>Which pumping each set of runs uses</summary><p class="muted">' + esc(Z.pumping.note) + ' ' + esc(Z.rivers) + ' Source: ' + esc(Z.source) + '</p></details>');
  }

  function build(host) {
    var st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    var D = AQ();
    host.innerHTML = '<h2>Groundwater: stopping pumping with PDPW, irrigation, and where the discharged water goes</h2>' +
      '<p class="muted">What happens to the water table if <b>4.2 MGD of PDPW (polished desalinated produced water) replaces groundwater pumping</b> in the Texas cropland cells nearest to site A, B or C (family S, stop pumping: the wells pump less, one for one; the water is not applied to a crop). The cells nearest to site A are Reeves Co., those nearest to C are Pecos Co. (the deck’s names); B is a variant. ' +
      'Each view is a run with the replacement minus the same run without it, both with groundwater pumping on (the Texas runs use the 912 Mm³ per year file, mostly New Mexico; the Roswell runs use a file with new pumping in New Mexico, 638 Mm³ per year). Only 4.2 MGD was run, for 2022–2025. Flow only (no salts). View 10 is family D: where the same volume goes if it is discharged into the river. View 11 gives the three families, the zones, the irrigation runs (I) and Roswell NM. <b>This page shows runs that were already made; it does not run the model.</b></p>' +
      '<div class="aq-row"><label>Zone (view 6, and the largest cell in view 7) <select id="aqSite"><option value="A">Reeves Co. · cells nearest to site A</option><option value="B">Barstow variant · cells nearest to site B</option><option value="C">Pecos Co. · cells nearest to site C</option></select></label></div>' +
      '<div class="aq-two">' +
      '<section class="aq-sec" id="aqS6"><div class="aq-h">6. Depth of the water table in the cells that stop pumping<button type="button" class="aq-up">↑ map and chat</button></div><div id="aq6"></div></section>' +
      '<section class="aq-sec" id="aqS7"><div class="aq-h">7. Rise of the water table each year<button type="button" class="aq-up">↑ map and chat</button></div><div id="aq7"></div></section>' +
      '<section class="aq-sec" id="aqS8"><div class="aq-h">8. How far the rise reaches<button type="button" class="aq-up">↑ map and chat</button></div><div id="aq8"></div></section>' +
      '<section class="aq-sec" id="aqS9"><div class="aq-h">9. Discharge (D) and stop pumping (S), side by side<button type="button" class="aq-up">↑ map and chat</button></div><div id="aq9"></div></section>' +
      '<section class="aq-sec" id="aqS10"><div class="aq-h">10. Where 4.2 MGD of PDPW discharged into the river goes (D)<button type="button" class="aq-up">↑ map and chat</button></div><div id="aq10"></div></section>' +
      '<section class="aq-sec" id="aqS11"><div class="aq-h">11. Families, zones and irrigation (I)<button type="button" class="aq-up">↑ map and chat</button></div><div id="aq11"></div></section></div>';
    var $ = function (id) { return document.getElementById(id); };
    function render() { ['aq6', 'aq7', 'aq8', 'aq9', 'aq10', 'aq11'].forEach(function (i) { $(i).innerHTML = ''; }); lineDepth($('aq6')); barsYear($('aq7')); barsDist($('aq8')); routesTable($('aq9')); fateChart($('aq10')); familiesCard($('aq11')); }
    $('aqSite').onchange = function () { SITE = this.value; render(); };
    Array.prototype.forEach.call(host.querySelectorAll('.aq-up'), function (b) { b.onclick = function () { var t = document.getElementById('peTop'); if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' }); }; });
    render(); built = true;
  }

  root.PecosAquiferCard = {
    facts: facts, spec: spec, routes: routes, zoneName: ZN, zoneColor: ZC, fate: function (k) { return AQ().fate.sites[k]; },
    mount: function (host) { if (!AQ() || !host) return; build(host); },
    focus: function (n, o, quiet) {
      if (!built) return; o = o || {};
      if (o.site && o.site !== SITE) { SITE = o.site; var s = document.getElementById('aqSite'); if (s) { s.value = SITE; s.onchange(); } }
      var sec = document.getElementById('aqS' + n);
      if (sec && !quiet) { if (root.PecosFold) root.PecosFold.open(sec.querySelector('details')); sec.scrollIntoView({ behavior: 'smooth', block: 'start' }); sec.classList.add('aq-hot'); setTimeout(function () { sec.classList.remove('aq-hot'); }, 1800); }
    }
  };
})(typeof window !== 'undefined' ? window : this);
