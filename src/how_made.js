/* How an answer is made: the four layers (rules, sources, equations, AI writer), shown on each of the three pages with their state,
   and a short explanation of each one with a link to more information. Nothing here changes how an answer is produced: it only says it.
   Boxes are empty <div class="how-box" data-page="ask|files|pecos"> in index.html; mountAll() fills them. The controls of the Ask page
   keep the ids the rest of the page already uses (swAi, swEq, swK, swKo, swKwrap, swMode, modeBar) and the sources are filled by renderSources(). */
(function (root) {
  'use strict';
  var HDA = root.HDA = root.HDA || {};
  var DOC = 'https://github.com/dauresy/check/blob/main/docs/HOW_ANSWERS_ARE_MADE.md';

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  /* what each layer is; `page` entries replace the general text where a page does it differently */
  var LAYERS = {
    rules: {
      n: '1', name: 'Rules', tag: 'exact, same result every time',
      what: 'Fixed checks written from the forum threads and the model documentation. They run first and need no AI.',
      how: ['Ask: your text is compared with the known error messages; a match shows a card with the likely cause, the fix and the forum threads where it was reported.',
            'Check my files: each rule reads a named file and says what it found there.'],
      limit: 'They only know the problems they were written for. In blind tests on errors added on purpose, the file checks named the cause of few of them (see "What the tests show" under How this works &amp; trust).',
      anchor: '#1-rules',
      page: {
        pecos: { what: 'A fixed grammar reads the question (site, volume, quantity; English and Spanish) and a ledger says which runs exist and which do not.',
                 how: ['The words are matched to a site, a volume and a quantity.', 'The ledger says whether a finished run covers them.', 'No run, no answer: the page says "not run" or asks for the missing piece.'],
                 limit: 'A question phrased in a way the grammar does not know may be asked back instead of answered.' }
      }
    },
    sources: {
      n: '2', name: 'Sources (retrieval, RAG)', tag: 'what is written',
      what: 'The page looks up the passages closest in meaning to your question in written sources: forum findings, known errors, the PDF manuals and papers you add, and your own notes.',
      how: ['A small model (about 25 MB, inside your browser) turns the question and every passage into numbers.', 'The closest passages are picked, with a place kept for each source.', 'They are shown with their source, and the answer cites them.'],
      limit: 'It finds what is written, not what was run. It has not been benchmarked yet: read the passage that is cited.',
      anchor: '#2-sources-retrieval-rag',
      page: {
        pecos: { name: 'Finished runs', tag: 'what was run',
                 what: 'This page does not search documents. It answers only from the runs that were made with the model, and a ledger lists what was not run (salts, fish, crops).',
                 how: ['Each number comes from a finished run, with its years and unit.', 'The ledger says "not run" where no run exists, and no figure stands in for it.', 'Buttons open the map and the chart of the run.'],
                 limit: 'Flow only. The model is not calibrated, the sites are channel centres, and the page does not run the model.',
                 anchor: '#5-finished-runs-the-pecos-example' }
      }
    },
    equations: {
      n: '3', name: 'Equations decide', tag: 'answer or decline, at a stated cost',
      what: 'Equations turn the evidence for each possible reading of the question into a probability, then decide whether to answer or to decline. Experimental.',
      how: ['Each passage adds a score to its reading, weighted by how close it is and how often that reading was confirmed.', 'The scores become probabilities.', 'The page answers only if the largest probability is at least 1 − κ. κ is the cost of asking divided by the cost of a wrong answer; otherwise it declines and says so.'],
      limit: 'The weights and κ are assumed, not fitted to outcomes. It shows how the decision behaves, not how accurate it is.',
      anchor: '#3-equations-decide',
      page: {
        pecos: { what: 'The same decision rule, over runs: answer, ask for the missing piece, or decline when no run covers the question.',
                 how: ['Each state of the question (which site, which volume, which quantity) is scored against the ledger.', 'With enough support the page answers; with a gap it asks (for example "How much water?"); with no run it declines and says why.', 'κ is set under "Voice and settings" in the chat.'],
                 limit: 'The costs are assumed. It shows how the decision behaves, not how accurate it is.' }
      }
    },
    ai: {
      n: '4', name: 'AI writes', tag: 'wording only',
      what: 'A language model that runs on your computer (through Ollama) writes a short answer using only the passages, and cites them. Nothing is sent to a server.',
      how: ['The passages are placed in the prompt with the question.', 'The model writes the text and cites the passages as [1], [2].', 'When a known error matches, its card is the answer and the model writes nothing.', 'Off, or not installed: you get the closest passage as it is.'],
      limit: 'A small model can word an answer badly or go beyond the passages. Read the cited passages; the equations never let the text change the decision.',
      anchor: '#4-the-ai-writer'
    }
  };
  var ORDER = ['rules', 'sources', 'equations', 'ai'];

  function layerFor(id, page) {
    var base = LAYERS[id], o = (base.page && base.page[page]) || {}, r = {}, k;
    for (k in base) if (k !== 'page') r[k] = base[k];
    for (k in o) r[k] = o[k];
    return r;
  }

  /* the state of each layer on each page, and the control that goes with it */
  var ASK_CTL = {
    rules: '<span class="how-st on">Always on</span>',
    sources: '<span id="howSrc" class="how-src"></span>',
    equations: '<label title="Experimental. The weights are assumed, not fitted."><input type="checkbox" id="swEq"> <span>Use the equations</span></label>' +
               '<label id="swKwrap" hidden title="Cost of asking divided by the cost of a wrong answer. The equations answer only when the largest probability is at least 1 minus this number.">&kappa; <input type="range" id="swK" min="0.05" max="0.5" step="0.05" value="0.3"> <output id="swKo">0.30</output></label>',
    ai: '<label><input type="checkbox" id="swAi" checked> <span>Use a local AI <span class="muted how-ai-st">(needs Ollama)</span></span></label><a class="how-get" href="https://ollama.com/download" target="_blank" rel="noopener">Download Ollama &#8599;</a>'
  };
  var PAGES = {
    files: { title: 'How these checks are made', sub: 'By rules only. The other layers exist in the Ask page; here they are not used, so the same files always give the same result.',
             st: { rules: ['on', 'On'], sources: ['off', 'Not used here'], equations: ['off', 'Not used here'], ai: ['off', 'Not used here'] }, ask: true },
    pecos: { title: 'How this page answers', sub: 'By rules and equations over runs that were already made. No AI model writes the answers and nothing is sent anywhere. If no run covers the question, it says so or asks for the missing piece.',
             st: { rules: ['on', 'On'], sources: ['on', 'Finished runs only'], equations: ['on', 'On'], ai: ['off', 'Not used here'] }, ask: true,
             foot: 'Microphone (optional): speech to text on your computer; it writes no answers.' }
  };

  function card(id, page, ctl) {
    var L = layerFor(id, page);
    var mark = page === 'ask' ? '?' : 'What is this? &#9662;';
    return '<div class="how-card" data-layer="' + id + '"><div class="how-ct"><span class="how-n">' + L.n + '</span> <b>' + esc(L.name) + '</b></div>' +
           '<div class="how-tag">' + esc(L.tag) + '</div><div class="how-ctl">' + ctl + '</div>' +
           '<button type="button" class="how-q" data-layer="' + id + '" aria-expanded="false" aria-label="What is ' + esc(L.name) + '?" title="What is this?">' + mark + '</button></div>';
  }

  function detail(id, page) {
    var L = layerFor(id, page), a = (L.anchor || '');
    return '<div class="how-d-h"><b>' + L.n + ' &middot; ' + esc(L.name) + '</b></div><p>' + L.what + '</p><ol>' +
           L.how.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ol><p class="how-lim"><b>Limit.</b> ' + L.limit + '</p><p class="how-links">' +
           '<a href="' + DOC + a + '" target="_blank" rel="noopener">More information on GitHub &rarr;</a>' +
           (page === 'ask' && id === 'sources' ? ' <button type="button" class="how-lk" data-go="docs-add">Add manuals or papers</button> <button type="button" class="how-lk" data-go="docs-src">What the sources cover</button>' : '') +
           (page !== 'ask' && id !== 'rules' && PAGES[page].st[id][0] === 'off' ? ' <button type="button" class="how-lk" data-go="ask">Use it in the Ask page</button>' : '') +
           ' <a href="#" class="how-lk" data-go="method">How this works &amp; trust</a></p>';
  }

  function mount(box) {
    var page = box.getAttribute('data-page'), P = PAGES[page], html;
    if (page === 'ask') {
      box.classList.add('compact');
      html = '<div class="how-h"><b>Answer with</b> <span class="muted">what you choose is written again above every answer</span></div>' +
             '<div class="how-cards" id="modeBar">' + ORDER.map(function (id) { return card(id, 'ask', ASK_CTL[id]); }).join('') + '</div>' +
             '<div class="how-detail" hidden></div><span class="how-now" id="swMode"></span>';
    } else if (page === 'files') {
      html = '<div class="how-h"><b>How these checks are made:</b> by rules only, so the same files always give the same result. <button type="button" class="how-q" data-layer="rules" aria-expanded="false">What is this?</button></div><div class="how-detail" hidden></div>';
    } else {
      html = '<div class="how-h"><b>' + esc(P.title) + ':</b> ' + esc(P.sub) + '</div><div class="how-cards">' +
             ORDER.map(function (id) { var s = P.st[id]; return card(id, page, '<span class="how-st ' + s[0] + '">' + esc(s[1]) + '</span>'); }).join('') + '</div>' +
             '<div class="how-detail" hidden></div>' + (P.foot ? '<div class="how-foot">' + esc(P.foot) + '</div>' : '');
    }
    box.innerHTML = html;
    var det = box.querySelector('.how-detail'), cur = null;
    function go(w) {
      var el;
      if (w === 'ask') el = document.querySelector('.picker-card[data-mode="docs"]');
      else if (w === 'method') el = document.querySelector('.tab-link[data-mode="method"]');
      else if (w === 'docs-add' && root.openAdvanced) { root.openAdvanced('advDocs'); return; }
      else if (w === 'docs-src' && root.openAdvanced) { root.openAdvanced('srcCard'); return; }
      if (el) el.click();
    }
    box.addEventListener('click', function (ev) {
      var q = ev.target.closest && ev.target.closest('.how-q'), g = ev.target.closest && ev.target.closest('[data-go]');
      if (g) { ev.preventDefault(); go(g.getAttribute('data-go')); return; }
      if (!q) return;
      var id = q.getAttribute('data-layer');
      box.querySelectorAll('.how-q').forEach(function (b) { b.setAttribute('aria-expanded', 'false'); });
      if (cur === id) { det.hidden = true; cur = null; return; }
      det.innerHTML = detail(id, page); det.hidden = false; cur = id; q.setAttribute('aria-expanded', 'true');
    });
  }
  HDA.howMade = { LAYERS: LAYERS, DOC: DOC, mount: mount, mountAll: function () { var b = document.querySelectorAll('.how-box[data-page]'), i; for (i = 0; i < b.length; i++) mount(b[i]); } };
})(typeof window !== 'undefined' ? window : this);
