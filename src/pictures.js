/* Small drawings and forum counts beside some answers and findings.
 * Fixed drawings, no AI. Numbers come from the finding on screen or from the forum counts already in the page;
 * a count is about a type of problem, not about the exact error, and the label says so. */
(function (root) {
  'use strict';
  var HDA = root.HDA = root.HDA || {};
  if (typeof document === 'undefined' || !document.addEventListener || !document.querySelector) return;

  function txt(x, y, s, cls, anchor) {
    return '<text x="' + x + '" y="' + y + '" class="' + (cls || '') + '"' + (anchor ? ' text-anchor="' + anchor + '"' : '') + '>' + s + '</text>';
  }
  function wrap(label, w, h, body, cap) {
    return '<figure class="pic"><svg viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="' + label + '">' + body + '</svg>' +
      (cap ? '<figcaption>' + cap + '</figcaption>' : '') + '</figure>';
  }
  function fmt(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }

  /* two time bars: the shorter one ends the run. Without numbers it is the general case. */
  function timeline(have, need) {
    var full = 440, x = 130, known = have > 0 && need > 0;
    var part = known ? Math.max(8, Math.round(full * Math.min(1, have / need))) : 210;
    var b = txt(x - 12, 47, 'SWAT', 'b', 'end') +
      '<rect x="' + x + '" y="26" width="' + full + '" height="32" rx="5" class="swat"/>' +
      txt(x + full / 2, 48, known ? fmt(need) + ' days to simulate' : 'the period SWAT simulates', 'on', 'middle') +
      txt(x - 12, 111, known ? 'MODFLOW' : 'Input', 'b', 'end') +
      '<rect x="' + (x + part) + '" y="90" width="' + (full - part) + '" height="32" rx="5" class="gap"/>' +
      '<rect x="' + x + '" y="90" width="' + part + '" height="32" rx="5" class="short"/>' +
      '<path d="M' + (x + part - 8) + ' 130 l16 16 m0 -16 l-16 16" class="cross"/>' +
      txt(x + part + 16, 144, (known ? 'only ' + fmt(have) + ' days: ' : '') + 'the run stops here', 'stop');
    return wrap(known ? 'MODFLOW covers ' + have + ' days of the ' + need + ' days SWAT simulates' : 'An input that ends before the simulation period stops the run',
      600, 160, b, known ? 'Both models move one day at a time.' : 'Weather files or MODFLOW stress periods that end early.');
  }

  /* HRUs pass water to grid cells through the link; here the linking file is missing */
  function linkPicture() {
    var b = '<path d="M30 50 L110 35 L130 90 L55 105 Z" class="h1"/><path d="M55 105 L130 90 L150 150 L70 165 Z" class="h2"/><path d="M30 50 L55 105 L70 165 L20 120 Z" class="h3"/>' +
      txt(85, 192, 'HRUs (SWAT)', 'b', 'middle');
    for (var i = 0; i < 4; i++) for (var j = 0; j < 4; j++) b += '<rect x="' + (440 + i * 34) + '" y="' + (35 + j * 34) + '" width="34" height="34" class="cell"/>';
    b += txt(508, 192, 'Grid cells (MODFLOW)', 'b', 'middle') +
      '<path d="M165 100 H232" class="flow off"/><path d="M368 100 H424" class="flow off"/><path d="M414 92 L426 100 L414 108" class="flow off"/>' +
      '<rect x="235" y="62" width="130" height="76" rx="8" class="file"/>' + txt(300, 95, 'swatmf_link.txt', 'b', 'middle') + txt(300, 121, 'missing', 'stop', 'middle') +
      '<path d="M285 18 l30 30 m0 -30 l-30 30" class="cross"/>';
    return wrap('The linking file between SWAT HRUs and MODFLOW cells is missing', 600, 205, b, 'The link between the two models is switched on in this file.');
  }

  /* where the water goes, with the SWAT parameter of each path */
  function baseflowPicture() {
    var b = '<rect x="0" y="92" width="600" height="82" class="soil"/><rect x="0" y="174" width="600" height="92" class="aqui"/>' +
      '<path d="M480 92 q30 34 60 0 z" class="river"/>' + txt(510, 80, 'river', 'b', 'middle') +
      '<path d="M40 20 v44 m-8 -10 l8 10 l8 -10 M72 12 v44 m-8 -10 l8 10 l8 -10" class="flow"/>' + txt(96, 30, 'rain', 'b') +
      '<path d="M130 80 H462 m-12 -8 l12 8 l-12 8" class="flow run"/>' + txt(292, 70, 'surface runoff · CN2', 'b', 'middle') +
      '<path d="M110 96 v64 m-8 -10 l8 10 l8 -10" class="flow"/>' + txt(124, 124, 'soil stores water', '') + txt(124, 145, 'SOL_AWC · ESCO', 'small') +
      '<path d="M110 166 v44 m-8 -10 l8 10 l8 -10" class="flow"/>' + txt(124, 196, 'recharge · GW_DELAY', '') +
      '<path d="M290 184 V104 m-8 10 l8 -10 l8 10" class="flow up"/>' + txt(302, 124, 'back up to ET', '') + txt(302, 145, 'GW_REVAP · REVAPMN', 'small') +
      '<path d="M270 218 C380 222 440 190 496 112 m-16 6 l16 -6 l0 17" class="flow base"/>' + txt(372, 236, 'baseflow', 'base-t') + txt(372, 256, 'starts above GWQMN', 'small') +
      '<path d="M190 226 v30 m-8 -10 l8 10 l8 -10" class="flow lost"/>' + txt(204, 250, 'deep loss · RCHRG_DP', 'small');
    return wrap('Paths of water in SWAT and the parameter of each', 600, 266, b, 'Little baseflow: too much water leaves as runoff, goes back up, or is lost before it reaches the river.');
  }

  /* a soil column with one value that is not a number */
  function soilPicture(field) {
    var b = '<rect x="150" y="30" width="250" height="46" class="soil1"/><rect x="150" y="76" width="250" height="46" class="empty"/><rect x="150" y="122" width="250" height="46" class="soil3"/>' +
      txt(138, 104, 'soil layers', 'b', 'end') +
      txt(275, 105, (field || 'bd') + ' = null', 'stop', 'middle') +
      '<path d="M200 2 v20 m-7 -8 l7 8 l7 -8 M275 2 v20 m-7 -8 l7 8 l7 -8 M350 2 v20 m-7 -8 l7 8 l7 -8" class="flow"/>' +
      '<path d="M408 99 H450" class="flow off"/>' + txt(460, 92, 'water balance', 'b') + txt(460, 118, 'cannot be right', 'stop');
    return wrap('A soil layer with a value that is not a number', 600, 176, b, 'A number is missing from the soil data: the water stored and passed on is not what your soil holds.');
  }

  /* what goes in and what comes out of the groundwater model do not match */
  function budgetPicture() {
    var b = txt(118, 47, 'Water in', 'b', 'end') + '<rect x="130" y="26" width="440" height="32" rx="5" class="swat"/>' +
      txt(118, 101, 'Water out', 'b', 'end') + '<rect x="130" y="80" width="396" height="32" rx="5" class="swat"/>' +
      '<rect x="526" y="80" width="44" height="32" rx="5" class="short"/>' + txt(570, 138, 'missing water', 'stop', 'end');
    return wrap('Water in and water out of the model do not match', 600, 148, b, 'Above about 1 % apart, do not trust the heads yet.');
  }

  /* forum counts for the type of problem a card belongs to */
  function statsHtml(title) {
    if (typeof SIGNATURES === 'undefined' || typeof SOLUTION_DATA === 'undefined') return '';
    var s = SIGNATURES.filter(function (x) { return x.title === title; })[0];
    var d = s && s.model && s.cat && (SOLUTION_DATA[s.model] || {})[s.cat];
    if (!d || !d.candidates || !d.candidates.length) return '';
    var top = d.candidates.slice(0, 3), max = top[0].support || 1;
    return '<div class="pic-stats"><div class="pic-h">In the forums, for this type of problem (' + d.category + '): ' + d.n_threads + ' threads read, ' +
      d.resolution_pct + ' % marked resolved. What people proposed:</div>' + top.map(function (c) {
        return '<div class="pic-row"><span class="pic-l">' + c.label + '</span><span class="pic-b"><i style="width:' + Math.round(100 * c.support / max) + '%"></i></span>' +
          '<span class="pic-n">' + c.support + '</span></div>';
      }).join('') + '<div class="pic-note">Counts are for the whole type, not for this exact error.</div></div>';
  }

  function add(host, html) {
    if (!host || !html) return;
    var d = document.createElement('div');
    d.className = 'pic-wrap';
    d.innerHTML = html;
    var cite = host.querySelector(':scope > .rag-cite');
    host.insertBefore(d, cite || null);
  }

  /* under the card or the checklist of the Ask page */
  document.addEventListener('hda:answer', function () {
    var host = document.querySelector('.ans-primary');
    if (!host) return;
    Array.prototype.forEach.call(host.querySelectorAll('.known-wrap .finding'), function (f) {
      if (f.querySelector('.pic-wrap')) return;
      var title = (f.querySelector('.head') || {}).textContent || '';
      var pic = /End-of-file/.test(title) ? timeline() : /swatmf_link/.test(title) ? linkPicture() : /soil data/.test(title) ? soilPicture() : /^Water-budget/.test(title) ? budgetPicture() : '';
      add(f, pic + statsHtml(title));
    });
    var guide = host.querySelector('.guide');
    if (guide && !guide.querySelector('.pic-wrap') && /baseflow/i.test((guide.querySelector('.lbl') || {}).textContent || '')) add(guide, baseflowPicture());
  });

  /* under the findings of Check my files */
  function decorate(res) {
    Array.prototype.forEach.call(res.querySelectorAll('.finding'), function (f) {
      if (f.querySelector('.pic-wrap')) return;
      var title = (f.querySelector('.head') || {}).textContent || '';
      if (/^MODFLOW time is shorter than the SWAT period/.test(title)) {
        var m = f.textContent.match(/add up to ([\d,]+) days[\s\S]*?SWAT simulates\D{0,3}([\d,]+) days/);
        if (m) add(f, timeline(+m[1].replace(/,/g, ''), +m[2].replace(/,/g, '')));
      } else if (/^swatmf_link\.txt not found/.test(title)) add(f, linkPicture());
      else if (/^Null(\/NaN fields inside soils| values in soil)/.test(title)) {
        var n = f.textContent.match(/line \d+: (\w+) = (?:null|nan)/i);
        add(f, soilPicture(n && n[1]));
      } else if (/^Water-budget discrepancy/.test(title)) add(f, budgetPicture());
    });
  }
  function init() {
    var res = document.getElementById('results');
    if (!res || !root.MutationObserver) return;
    new root.MutationObserver(function () { decorate(res); }).observe(res, { childList: true, subtree: true });
    decorate(res);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();

  HDA.pictures = { soilPicture: soilPicture, budgetPicture: budgetPicture, timeline: timeline, linkPicture: linkPicture, baseflowPicture: baseflowPicture, statsHtml: statsHtml };
})(typeof window !== 'undefined' ? window : this);
