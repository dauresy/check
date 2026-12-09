/* The irrigation route of the Pecos example: 4.2 MGD of treated water replaces groundwater pumping in the nearest Texas cropland cells (site A, B or C), and what that does to the
 * water table. Data: window.PECOS_AQUIFER (bench/make_pecos_aquifer.py), the difference between runs of the model with pumping on.
 *
 *   PecosAquiferCard.facts(k)      the numbers of one site, for the chat
 *   PecosAquiferCard.spec(sites)   what the map paints (cells, colours scale, box)
 *   PecosAquiferCard.mount(host)   the card "Water table" with four views
 *   PecosAquiferCard.focus(n, o)   link of a chat answer: choose the site, bring view n into sight
 *
 * Only 4.2 MGD was run, for 2022-2025. The treated water is not applied to a crop: the wells pump less, one for one. Flow only. */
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
      s.near.forEach(function (c) { list.push({ lon: c[0], lat: c[1], v: c[2], out: false, html: '<b>Cell ' + c[3] + '</b> <span class="muted">next to the cells of site ' + k + ' that stop pumping</span><br>Water table in 2025: <b>' + nf(c[2]) + ' m higher</b> than without the replacement (it is ' + nf(c[4], 1) + ' m deep without).' }); max = Math.max(max, c[2]); });
    });
    sites.forEach(function (k) {
      var s = D.sites[k];
      s.cells.forEach(function (c) {
        var i = D.years.length - 1, v = c.base_m[i] - c.run_m[i];
        list.push({ lon: c.lon, lat: c.lat, v: v, out: true, html: '<b>Cell ' + c.id + '</b> <span class="muted">stops pumping (replacement for site ' + k + ')</span><br>Water table in 2025: <b>' + nf(c.run_m[i], 1) + ' m</b> deep with the replacement, ' + nf(c.base_m[i], 1) + ' m without: <b>' + nf(v) + ' m higher</b>.<br><span class="muted">' + nf(c.d_site_km, 0) + ' km from site ' + k + ' and ' + nf(c.d_river_km, 0) + ' km from the river (straight lines). Pumping removed: ' + Math.round(c.removed_m3d) + ' m³/day.</span>' });
        max = Math.max(max, v);
      });
    });
    list.forEach(function (c) { b[0] = Math.min(b[0], c.lon); b[1] = Math.min(b[1], c.lat); b[2] = Math.max(b[2], c.lon); b[3] = Math.max(b[3], c.lat); });
    var pad = 0.12;
    return { cells: list, max: Math.max(max, 0.1), title: 'rise of the water table, 2025 (m)', box: [b[0] - pad, b[1] - pad, b[2] + pad, b[3] + pad], sites: sites };
  }

  /* the discharge route and the irrigation route at the same volume: what each does to the river at Girvin and to the water table */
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
    var svg = el('svg', { viewBox: '0 0 ' + W + ' ' + H, role: 'img', 'aria-label': 'Depth of the water table in the cells that stop pumping, with and without the replacement' });
    el('rect', { x: L, y: T, width: X(2021.5) - L, height: H - T - B, 'class': 'aq-warm' }, svg); txt(svg, (L + X(2021.5)) / 2, T + 13, 'warm-up (same pumping)', 'aq-t');
    for (var v = lo; v <= hi; v += (hi - lo > 6 ? 2 : 1)) { el('line', { x1: L, x2: W - Rr, y1: Y(v), y2: Y(v), 'class': 'aq-grid' }, svg); txt(svg, L - 6, Y(v) + 4, String(v), 'aq-t', 'end'); }
    D.years.forEach(function (y) { txt(svg, X(y), H - B + 16, String(y), 'aq-t'); });
    el('line', { x1: X(2021.5), x2: X(2021.5), y1: T, y2: H - B, 'class': 'aq-ax', 'stroke-dasharray': '4 3' }, svg);
    var path = function (a) { return a.map(function (v, i) { return (i ? 'L' : 'M') + X(D.years[i]) + ' ' + Y(v); }).join(' '); };
    el('path', { d: path(f.baseMean), 'class': 'aq-base' }, svg); el('path', { d: path(f.runMean), 'class': 'aq-run' }, svg);
    f.runMean.forEach(function (v, i) { var c = el('circle', { cx: X(D.years[i]), cy: Y(v), r: 4, 'class': 'aq-dot' }, svg); el('title', {}, c).textContent = D.years[i] + ': ' + nf(v, 1) + ' m with the replacement, ' + nf(f.baseMean[i], 1) + ' m without'; });
    txt(svg, W - Rr + 6, Y(f.baseMean[f.baseMean.length - 1]) + 4, 'without', 'aq-tx', 'start'); txt(svg, W - Rr + 6, Y(f.runMean[f.runMean.length - 1]) + 4, 'with', 'aq-tx', 'start');
    txt(svg, L + 4, H - 6, 'depth to the water table, m (deeper downward)', 'aq-t', 'start');
    box.appendChild(svg);
    var rows = D.years.map(function (y, i) { return '<tr><td>' + y + '</td><td>' + nf(f.baseMean[i], 2) + '</td><td>' + nf(f.runMean[i], 2) + '</td><td>' + nf(f.baseMean[i] - f.runMean[i], 2) + '</td></tr>'; }).join('');
    box.insertAdjacentHTML('beforeend', '<div class="aq-k muted"><span>&#9632;</span> without (the base run, pumping on) &nbsp; <span style="color:var(--accent)">&#9632;</span> with 4.2 MGD replacing the pumping of these ' + f.n + ' cells. Mean of the cells; 2019 to 2021 are warm-up with the same pumping.</div>' +
      '<details><summary>Show the numbers</summary><table><tr><th>year</th><th>without, m</th><th>with, m</th><th>rise, m</th></tr>' + rows + '</table></details>');
  }
  function barsYear(box) {
    var D = AQ(), f = facts(SITE), W = 700, H = 240, L = 52, Rr = 20, T = 14, B = 36, ys = [2022, 2023, 2024, 2025], idx = ys.map(function (y) { return D.years.indexOf(y); });
    var ymax = Math.max.apply(null, idx.map(function (i) { return f.maxYears[i]; })) * 1.15, Y = function (v) { return T + (1 - v / ymax) * (H - T - B); }, bw = (W - L - Rr) / ys.length;
    var svg = el('svg', { viewBox: '0 0 ' + W + ' ' + H, role: 'img', 'aria-label': 'Rise of the water table each year' });
    ticks(ymax, 4).forEach(function (v) { el('line', { x1: L, x2: W - Rr, y1: Y(v), y2: Y(v), 'class': 'aq-grid' }, svg); txt(svg, L - 6, Y(v) + 4, nf(v, 1), 'aq-t', 'end'); });
    el('line', { x1: L, x2: W - Rr, y1: Y(0), y2: Y(0), 'class': 'aq-ax' }, svg);
    ys.forEach(function (y, j) {
      var v = f.riseYears[idx[j]], m = f.maxYears[idx[j]], x = L + j * bw + bw * 0.22, w = bw * 0.56, r = el('rect', { x: x, y: Y(v), width: w, height: Math.max(Y(0) - Y(v), 0.5), 'class': 'aq-bar' }, svg);
      el('title', {}, r).textContent = y + ': mean rise ' + nf(v) + ' m, largest cell ' + nf(m) + ' m'; el('circle', { cx: x + w / 2, cy: Y(m), r: 5, 'class': 'aq-max' }, svg);
      txt(svg, x + w / 2, Y(v) - 7 > T + 8 ? Y(v) + 14 : Y(v) - 6, nf(v), 'aq-tx'); txt(svg, x + w / 2, H - 12, String(y), 'aq-t');
    });
    txt(svg, L + 4, T + 8, 'm', 'aq-t', 'start'); box.appendChild(svg);
    box.insertAdjacentHTML('beforeend', '<div class="aq-k muted"><span style="color:var(--accent)">&#9632;</span> mean rise in the ' + f.n + ' cells &nbsp; <span style="color:var(--accent)">&#9675;</span> the cell that rises most. The rise is still growing in 2025 (+' + nf(f.lastGain) + ' m in the last year): where it levels off is not known.</div>');
  }
  function barsDist(box) {
    var D = AQ(), f = facts(SITE), W = 700, H = 240, L = 52, Rr = 20, T = 14, B = 44, vals = [['cells that stop pumping', f.rise], ['within 6 km of them', f.rings['within 6 km']], ['6–10 km', f.rings['6–10 km']], ['10–20 km', f.rings['10–20 km']]];
    var ymax = f.rise * 1.15, Y = function (v) { return T + (1 - v / ymax) * (H - T - B); }, bw = (W - L - Rr) / vals.length;
    var svg = el('svg', { viewBox: '0 0 ' + W + ' ' + H, role: 'img', 'aria-label': 'Rise of the water table by distance from the cells that stop pumping' });
    ticks(ymax, 4).forEach(function (v) { el('line', { x1: L, x2: W - Rr, y1: Y(v), y2: Y(v), 'class': 'aq-grid' }, svg); txt(svg, L - 6, Y(v) + 4, nf(v, 1), 'aq-t', 'end'); });
    el('line', { x1: L, x2: W - Rr, y1: Y(0), y2: Y(0), 'class': 'aq-ax' }, svg);
    vals.forEach(function (q, j) {
      var x = L + j * bw + bw * 0.22, w = bw * 0.56, r = el('rect', { x: x, y: Y(q[1]), width: w, height: Math.max(Y(0) - Y(q[1]), 0.5), 'class': 'aq-bar' }, svg); el('title', {}, r).textContent = q[0] + ': ' + nf(q[1], 3) + ' m';
      txt(svg, x + w / 2, Y(q[1]) - 6, nf(q[1], q[1] < 0.1 ? 3 : 2), 'aq-tx'); txt(svg, x + w / 2, H - 22, q[0], 'aq-t');
    });
    txt(svg, L + 4, T + 8, 'm, 2025', 'aq-t', 'start'); box.appendChild(svg);
    box.insertAdjacentHTML('beforeend', '<div class="aq-k muted">Mean rise of the cells at each distance (centre to centre, cells of 2 km). The effect fades within 10 km.</div>');
  }
  function routesTable(box) {
    var R = routes(), rows = ['A', 'B', 'C'].map(function (k) {
      var r = R[k], f = r.f;
      return '<tr><td>site ' + k + '</td><td>' + f.n + ' cells, ' + nf(f.dSite[0], 0) + '–' + nf(f.dSite[1], 0) + ' km from the site</td><td>' + nf(f.rise, 1) + ' m</td><td>' + (r.discharge != null ? '+' + nf(r.discharge, 2) + ' m³/s (' + nf(r.dischargePct, 0) + ' %)' : '') + '</td><td>+' + nf(r.irrigation, 4) + ' m³/s (' + nf(r.irrigationPct, 1) + ' %)</td></tr>';
    }).join('');
    box.insertAdjacentHTML('beforeend', '<table><tr><th>4.2 MGD at</th><th>wells replaced</th><th>water table, rise in those cells, 2025</th><th>river at Girvin, discharge route</th><th>river at Girvin, irrigation route</th></tr>' + rows + '</table>' +
      '<div class="aq-k muted">Same volume (4.2 MGD = 0.184 m³/s). Discharging it makes the river bigger; replacing pumping makes the aquifer fuller and leaves the river almost as it is. Splitting the volume between the two was not simulated.</div>');
  }

  function build(host) {
    var st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    var D = AQ();
    host.innerHTML = '<h2>Water table: replacing pumping with treated water</h2>' +
      '<p class="muted">What happens to the water table if <b>4.2 MGD of treated water replaces groundwater pumping</b> in the Texas cropland cells nearest to site A, B or C (the wells stop pumping, one for one; the water is not applied to a crop). ' +
      'Each view is a run with the replacement minus the same run without it, both with groundwater pumping on (912 Mm³ per year, mostly New Mexico). Only 4.2 MGD was run, for 2022–2025. Flow only (no salts). <b>This page shows runs that were already made; it does not run the model.</b></p>' +
      '<div class="aq-row"><label>Site <select id="aqSite"><option value="A">A · Orla / Salt Creek</option><option value="B">B · Pecos / Barstow</option><option value="C">C · Girvin</option></select></label></div>' +
      '<div class="aq-two">' +
      '<section class="aq-sec" id="aqS6"><div class="aq-h">6. Depth of the water table in the cells that stop pumping<button type="button" class="aq-up">↑ map and chat</button></div><div id="aq6"></div></section>' +
      '<section class="aq-sec" id="aqS7"><div class="aq-h">7. Rise of the water table each year<button type="button" class="aq-up">↑ map and chat</button></div><div id="aq7"></div></section>' +
      '<section class="aq-sec" id="aqS8"><div class="aq-h">8. How far the rise reaches<button type="button" class="aq-up">↑ map and chat</button></div><div id="aq8"></div></section>' +
      '<section class="aq-sec" id="aqS9"><div class="aq-h">9. The two routes, side by side<button type="button" class="aq-up">↑ map and chat</button></div><div id="aq9"></div></section></div>';
    var $ = function (id) { return document.getElementById(id); };
    function render() { ['aq6', 'aq7', 'aq8', 'aq9'].forEach(function (i) { $(i).innerHTML = ''; }); lineDepth($('aq6')); barsYear($('aq7')); barsDist($('aq8')); routesTable($('aq9')); }
    $('aqSite').onchange = function () { SITE = this.value; render(); };
    Array.prototype.forEach.call(host.querySelectorAll('.aq-up'), function (b) { b.onclick = function () { var t = document.getElementById('peTop'); if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' }); }; });
    render(); built = true;
  }

  root.PecosAquiferCard = {
    facts: facts, spec: spec, routes: routes,
    mount: function (host) { if (!AQ() || !host) return; build(host); },
    focus: function (n, o) {
      if (!built) return; o = o || {};
      if (o.site && o.site !== SITE) { SITE = o.site; var s = document.getElementById('aqSite'); if (s) { s.value = SITE; s.onchange(); } }
      var sec = document.getElementById('aqS' + n);
      if (sec) { sec.scrollIntoView({ behavior: 'smooth', block: 'start' }); sec.classList.add('aq-hot'); setTimeout(function () { sec.classList.remove('aq-hot'); }, 1800); }
    }
  };
})(typeof window !== 'undefined' ? window : this);
