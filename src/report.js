/* "Wrong or missed something?": a comment box.
 * Nothing leaves the page until the person presses a button, and the box shows the exact text first.
 * "Send" (shown when ENDPOINT is set) adds the text to the project's private spreadsheet: no account is needed.
 * "Open it on GitHub" opens the matching issue form with the text filled in (a free account; issues are public). "Copy the text" always works.
 * It is offered under every answer of the Ask page, under the results of Check my files, and from the links marked data-report.
 * What was asked, or which findings were shown, goes into the text only if the person ticks the box; paths and e-mail addresses are taken out. */
(function (root) {
  'use strict';
  var HDA = root.HDA = root.HDA || {};
  if (typeof document === 'undefined' || !document.addEventListener || !document.querySelector) return;

  var ISSUES = 'https://github.com/dauresy/check/issues/new';
  var ENDPOINT = 'https://script.google.com/macros/s/AKfycbwqyFh_17r7VnurIXoeoe4KeS5cq0TcNWX996qx-nkxCbT6ClWKPXUCF_sZQdktIXRDQQ/exec';
                               /* the /exec address of docs/feedback_sheet/Code.gs; "Send" is shown when it is set */
  var MAX = 1500;              /* per field: very long addresses are refused */

  function clean(t) { var s = root.HDAStudy; return s && s.redact ? s.redact(t) : ''; }
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  function build(ctx) {
    var wrap = el('div', 'rep');
    var open = el('button', 'action rep-open', 'Wrong or missed something?');
    open.type = 'button';
    open.setAttribute('aria-expanded', 'false');
    var panel = el('div', 'rep-panel');
    panel.hidden = true;

    var lab = el('label', 'rep-lab', 'What was wrong, or what did it miss?');
    var ta = el('textarea', 'rep-text');
    ta.rows = 3;
    ta.placeholder = 'For example: my model stops with this message and no finding names it.';
    lab.appendChild(ta);

    var opt = null, box = null;
    if (ctx.label) {
      opt = el('label', 'rep-opt');
      box = el('input');
      box.type = 'checkbox';
      opt.appendChild(box);
      opt.appendChild(el('span', null, 'Add ' + ctx.label));
    }

    var pre = el('pre', 'rep-pre');
    var act = el('div', 'rep-act');
    var send = null;
    if (ENDPOINT) {
      send = el('button', 'action primary', 'Send');
      send.type = 'button';
      act.appendChild(send);
    }
    var post = el('a', ENDPOINT ? 'action' : 'action primary rep-post', ENDPOINT ? 'Post it on GitHub (public)' : 'Open it on GitHub');
    post.target = '_blank'; post.rel = 'noopener';
    var copy = el('button', 'action', 'Copy the text');
    copy.type = 'button';
    act.appendChild(post);
    act.appendChild(copy);
    var state = el('p', 'rep-state');
    state.setAttribute('role', 'status');

    var note = el('p', 'muted rep-note', ENDPOINT
      ? 'Nothing leaves this page until you press a button. "Send" gives the text above, with the date, to the authors\' private sheet; no account and no name. ' +
        'GitHub posts are public. No model file is attached. Do not paste private data.'
      : 'This page sends nothing by itself. The button opens GitHub with this text filled in: check it there and press Create. ' +
        'It needs a free GitHub account, and what you post there is public, so do not paste private data. No model file is attached.');

    /* one [field of the issue form, label, text] per part; empty parts are left out */
    function parts() {
      return ctx.parts(ta.value.trim(), !!(box && box.checked)).map(function (p) {
        var v = clean(p[2]);
        return [p[0], p[1], v.length > MAX ? v.slice(0, MAX - 1) + '…' : v];
      }).filter(function (p) { return p[2]; });
    }
    function text(list) {
      return list.length ? list.map(function (p) { return p[1] + ': ' + p[2]; }).join('\n') : '(write here what was wrong or missing)';
    }
    function update() {
      var list = parts();
      var q = ['title=' + encodeURIComponent('Feedback: ' + ctx.where)];
      if (ctx.template) q.push('template=' + ctx.template);
      list.forEach(function (p) { q.push(p[0] + '=' + encodeURIComponent(p[2])); });
      pre.textContent = text(list);
      post.href = ISSUES + '?' + q.join('&');
      if (send && ta.value.trim() !== sent) { send.disabled = false; state.textContent = ''; }
    }
    ta.oninput = update;
    var sent = null;
    if (send) send.onclick = function () {
      if (!ta.value.trim()) { state.textContent = 'Write a line first: what was wrong or missing?'; ta.focus(); return; }
      var body = JSON.stringify({ kind: 'comment', where: ctx.where, version: (root.HDAStudy && root.HDAStudy.CHECK_VERSION) || '', text: text(parts()) });
      send.disabled = true;
      state.textContent = 'Sending…';
      root.fetch(ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=UTF-8' }, body: body })
        .then(function (r) { return r.text(); })
        .then(function (t) {
          if (t.trim() !== 'ok') throw new Error(t);
          sent = ta.value.trim(); state.textContent = 'Sent. Thank you: this is how the checks get better.';
        })
        .catch(function () { send.disabled = false; state.textContent = 'It could not be sent. Use "Copy the text" or GitHub.'; });
    };
    if (box) box.onchange = update;
    copy.onclick = function () {
      var t = 'iHydro Check, ' + ctx.where + '\n' + text(parts());
      function done() { copy.textContent = 'Copied'; }
      function byHand() { pre.textContent = t; var r = document.createRange(); r.selectNodeContents(pre); var s = root.getSelection(); s.removeAllRanges(); s.addRange(r); copy.textContent = 'Selected: press Ctrl+C'; }
      if (root.navigator && root.navigator.clipboard) root.navigator.clipboard.writeText(t).then(done, byHand); else byHand();
    };
    open.onclick = function () {
      panel.hidden = !panel.hidden;
      open.setAttribute('aria-expanded', String(!panel.hidden));
      if (!panel.hidden) { update(); ta.focus(); }
    };

    panel.appendChild(lab);
    if (opt) panel.appendChild(opt);
    panel.appendChild(el('div', 'muted rep-h', 'The text that goes out:'));
    panel.appendChild(pre);
    panel.appendChild(act);
    panel.appendChild(state);
    panel.appendChild(note);
    wrap.appendChild(open);
    wrap.appendChild(panel);
    wrap.openPanel = function () { if (panel.hidden) open.onclick(); };
    return wrap;
  }

  /* under an answer of the Ask page */
  document.addEventListener('hda:answer', function (ev) {
    var host = document.querySelector('.ans-primary');
    if (!host || host.querySelector('.rep')) return;
    var d = ev.detail || {};
    host.appendChild(build({
      where: 'Ask a question',
      template: 'wrong-answer.yml',
      label: 'my question',
      parts: function (comment, add) {
        return [['asked', 'What I asked', add ? String(d.query || '').slice(0, 600) : ''],
                ['got', 'What the tool answered', add ? (d.knownError ? 'known error, ' + d.knownError : 'search of the sources') : ''],
                ['expected', 'What was wrong or missing', comment]];
      }
    }));
  });

  /* under the results of Check my files */
  function titles(sel) { return Array.prototype.map.call(document.querySelectorAll(sel), function (n) { return n.textContent.trim(); }); }
  function watchFiles() {
    var res = document.getElementById('results');
    if (!res || !root.MutationObserver) return;
    var mine = null;
    function sync() {
      var has = !!res.querySelector('.finding');
      if (has && !mine) {
        mine = build({
          where: 'Check my files',
          template: 'missing-error.yml',
          label: 'the model type and the titles of the findings',
          parts: function (comment, add) {
            var m = titles('#charOut .finding.ok .head')[0], f = titles('#results .finding .head').slice(0, 12);
            return [['message', 'What was wrong or missing', [comment, add ? 'Findings shown: ' + (f.join(' | ') || 'none') : ''].filter(Boolean).join('\n')],
                    ['model', 'Model', add ? m || 'not identified' : '']];
          }
        });
        res.parentNode.appendChild(mine);
      }
      if (mine) mine.hidden = !has;
    }
    new root.MutationObserver(sync).observe(res, { childList: true, subtree: true });
    sync();
  }

  /* links in the page text */
  function watchLinks() {
    document.addEventListener('click', function (ev) {
      var a = ev.target && ev.target.closest ? ev.target.closest('[data-report]') : null;
      if (!a) return;
      ev.preventDefault();
      var host = a.closest('p, footer, div') || a.parentNode;
      var box = host.querySelector('.rep');
      if (!box) { box = build({ where: 'general comment', parts: function (comment) { return [['body', 'Comment', comment]]; } }); host.appendChild(box); }
      box.openPanel();
    });
  }

  /* the study mode (?study=1) sends to the same address */
  function connect() { if (ENDPOINT && root.HDAStudy && root.HDAStudy.configure) root.HDAStudy.configure({ endpoint: ENDPOINT }); }
  connect();

  function init() { watchFiles(); watchLinks(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();

  HDA.report = { build: build, configure: function (o) { if (o && 'endpoint' in o) { ENDPOINT = o.endpoint || ''; connect(); } } };
})(typeof window !== 'undefined' ? window : this);
