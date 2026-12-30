/* MPE results tracker.
   Pages call MPE.begin() when a test starts and MPE.finish({...}) when it ends.
   Each result is saved on the device and sent to the family Google Sheet. If the device is offline,
   the result waits in a queue and is sent the next time any page loads online. */
(function () {
  var SHEET_URL = 'https://script.google.com/macros/s/AKfycbzYbphEL-as7_IXZVugZyFBBYPhNQ-kRBnNbNj1hDU8MJNu9kbFM_LsYn4L0C_1EmoR/exec'; // paste the Google Apps Script web app URL (ends in /exec) between the quotes
  var KIDS = ['Winston', 'Evelyn', 'Haylen', 'Levin', 'Elaine', 'Kevin'];
  var COLORS = { Winston: '#2A9D8F', Evelyn: '#E76F9A', Haylen: '#F4A261', Levin: '#4C6EF5', Elaine: '#9B5DE5', Kevin: '#6C757D' };
  var EXPIRE = 14 * 24 * 3600 * 1000; // paused tests are kept for 14 days
  var IDLE_CAP = 180000; // idle gaps longer than 3 minutes are not counted as time spent

  function g(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function s(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }

  // Test-name translator: old saved names are kept as they are and shown under the new names.
  var NAME_MAP = [
    ['NJSLA Grade 5 English, Math & Science 3-in-1', 'NJSLA Grade 5 English & Math & Science 3-in-1'],
    ['NJSLA Grade 4 Practice English', 'NJSLA Grade 4 English Practice'],
    ['NJSLA Grade 4 Practice Math', 'NJSLA Grade 4 Math Practice'],
    ['100 Days of Word Problems: Real-Life Numbers (Addition and Subtraction)', '100 Days of Word Problems: Real-Life Numbers (+-)'],
    ['100 Days of Word Problems: Real-Life Numbers Book II', '100 Days of Word Problems: Real-Life Numbers Book II (+-x÷)']
  ];
  var G3_CH = ['Chapter 1 Operations and Algebraic Thinking', 'Chapter 2 Number & Operations in Base Ten', 'Chapter 3 Number & Operations - Fractions', 'Chapter 4 Measurement and Data', 'Chapter 5 Geometry'];
  function canon(t) {
    t = String(t == null ? '' : t);
    for (var i = 0; i < NAME_MAP.length; i++) {
      if (t.indexOf(NAME_MAP[i][1]) === 0) return t;
      if (t.indexOf(NAME_MAP[i][0]) === 0) return NAME_MAP[i][1] + t.slice(NAME_MAP[i][0].length);
    }
    if (G3_CH.indexOf(t) >= 0) return 'NJSLA Grade 3 Math Practice, ' + t;
    return t;
  }
  function canonRows(a) { return a.map(function (r) { if (!r || typeof r !== 'object') return r; var c = {}; for (var k in r) c[k] = r[k]; c.test = canon(r.test); return c; }); }
  function jget(k, d) { try { var v = JSON.parse(g(k)); return v == null ? d : v; } catch (e) { return d; } }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }
  function device() {
    var u = navigator.userAgent || '';
    if (/CrOS/.test(u)) return 'Chromebook';
    if (/iPad/.test(u) || (/Macintosh/.test(u) && navigator.maxTouchPoints > 1)) return 'iPad';
    if (/iPhone/.test(u)) return 'iPhone';
    if (/Android/.test(u)) return 'Android';
    if (/Windows/.test(u)) return 'Windows';
    if (/Macintosh/.test(u)) return 'Mac';
    if (/Linux/.test(u)) return 'Linux';
    return 'Other';
  }

  var A = null; // current attempt

  var SES = { active: 0, last: Date.now() }; // time on this page, for work that is saved later (stories)
  function touch(now) {
    if (!document.hidden) SES.active += Math.min(now - SES.last, IDLE_CAP);
    SES.last = now;
    if (!A || A.paused || !A.started) return;
    A.active += Math.min(now - A.last, IDLE_CAP);
    A.last = now;
  }
  ['pointerdown', 'keydown', 'touchstart', 'input'].forEach(function (ev) {
    document.addEventListener(ev, function () { touch(Date.now()); }, true);
  });
  document.addEventListener('visibilitychange', function () {
    var now = Date.now();
    if (!document.hidden) SES.last = now;
    if (!A || !A.started) return;
    if (document.hidden) { touch(now); A.paused = true; }
    else { A.paused = false; A.last = now; SES.last = now; }
  });

  function picker(kids, done) {
    var last = g('mpe_child'), o = document.createElement('div');
    o.setAttribute('role', 'dialog');
    o.style.cssText = 'position:fixed;inset:0;z-index:99999;background:rgba(20,24,40,.72);display:flex;align-items:center;justify-content:center;padding:16px;font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif';
    var box = document.createElement('div');
    box.style.cssText = 'background:#fff;color:#26304A;border-radius:20px;padding:24px 20px;max-width:420px;width:100%;text-align:center;box-shadow:0 10px 40px rgba(0,0,0,.35)';
    box.innerHTML = '<div style="font-size:22px;font-weight:800;margin-bottom:4px">Who is taking this test?</div><div style="font-size:14px;opacity:.7;margin-bottom:16px">Tap your name to start.</div>';
    kids.forEach(function (k) {
      var b = document.createElement('button');
      b.textContent = k;
      b.style.cssText = 'display:block;width:100%;margin:8px 0;padding:16px;font-size:20px;font-weight:800;border-radius:14px;border:4px solid ' + (k === last ? '#26304A' : 'transparent') + ';background:' + (COLORS[k] || '#2B3A67') + ';color:#fff;cursor:pointer';
      b.onclick = function () { s('mpe_child', k); o.remove(); done(k); };
      box.appendChild(b);
    });
    o.appendChild(box);
    document.body.appendChild(o);
  }

  function toast(msg) {
    var t = document.createElement('div');
    t.textContent = msg;
    t.style.cssText = 'position:fixed;left:50%;bottom:20px;transform:translateX(-50%);z-index:99998;background:#26304A;color:#fff;padding:12px 18px;border-radius:14px;font:700 15px system-ui,-apple-system,sans-serif;box-shadow:0 6px 20px rgba(0,0,0,.35);max-width:92vw;text-align:center';
    document.body.appendChild(t);
    setTimeout(function () { t.remove(); }, 5000);
  }


  /* ---------- pause and resume ---------- */
  function slots() {
    var m = jget('mpe_save', {}), now = Date.now(), ch = false;
    Object.keys(m).forEach(function (k) { if (now - (m[k].ts || 0) > EXPIRE) { delete m[k]; ch = true; } });
    if (ch) s('mpe_save', JSON.stringify(m));
    return m;
  }
  function delSlot(key) { if (!key) return; var m = slots(); delete m[key]; s('mpe_save', JSON.stringify(m)); }
  function doSave() {
    var a = A;
    if (!a || !a.started || a.reported || a.exited || !a.slot || !a.opts.getState) return false;
    var st;
    try { st = a.opts.getState(); } catch (e) { return false; }
    if (!st) return false;
    touch(Date.now());
    var m = slots();
    m[a.slot] = { state: st, active: a.active, ts: Date.now(), child: a.child };
    try { localStorage.setItem('mpe_save', JSON.stringify(m)); } catch (e) { return false; }
    return true;
  }
  window.addEventListener('pagehide', doSave);

  function hideBtn() { var b = document.getElementById('mpe-savebtn'); if (b) b.remove(); if (hideBtn.t) { clearInterval(hideBtn.t); hideBtn.t = 0; } }
  function showBtn(a) {
    hideBtn();
    if (!a.opts.getState || !a.slot) return;
    var b = document.createElement('button');
    b.id = 'mpe-savebtn';
    b.textContent = '💾 Save & take a break';
    b.style.cssText = 'position:fixed;left:12px;bottom:12px;z-index:99990;padding:11px 16px;font:800 14px system-ui,-apple-system,"Segoe UI",sans-serif;border-radius:14px;border:3px solid #26304A;background:#FFD166;color:#26304A;cursor:pointer;box-shadow:0 4px 14px rgba(0,0,0,.3);display:none';
    b.onclick = function () {
      if (doSave()) {
        a.exited = true; hideBtn();
        toast('Saved for ' + a.child + '. Pick this test again to continue.');
        if (a.opts.exit) { try { a.opts.exit(); } catch (e) {} }
      } else { b.style.display = 'none'; }
    };
    document.body.appendChild(b);
    hideBtn.t = setInterval(function () {
      if (A !== a || a.reported || a.exited) { hideBtn(); return; }
      var on = false; try { on = !!a.opts.getState(); } catch (e) {}
      b.style.display = on ? 'block' : 'none';
    }, 800);
  }
  function offerResume(a) {
    if (!a.slot || !a.opts.resume) return;
    var e = slots()[a.slot];
    if (!e || !e.state) return;
    var o = document.createElement('div');
    o.setAttribute('role', 'dialog');
    o.style.cssText = 'position:fixed;inset:0;z-index:100000;background:rgba(20,24,40,.72);display:flex;align-items:center;justify-content:center;padding:16px;font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif';
    var box = document.createElement('div');
    box.style.cssText = 'background:#fff;color:#26304A;border-radius:20px;padding:24px 20px;max-width:420px;width:100%;text-align:center;box-shadow:0 10px 40px rgba(0,0,0,.35)';
    var when = new Date(e.ts), days = Math.floor((Date.now() - e.ts) / 86400000);
    box.innerHTML = '<div style="font-size:22px;font-weight:800;margin-bottom:6px">Welcome back, ' + a.child + '!</div>' +
      '<div style="font-size:15px;opacity:.8;margin-bottom:16px">You paused this test at <b>' + (e.state.label || 'where you left off') + '</b>' + (days >= 1 ? ' ' + days + ' day' + (days > 1 ? 's' : '') + ' ago' : ' earlier') + '.</div>';
    function btn(txt, bg, fn) {
      var b = document.createElement('button');
      b.textContent = txt;
      b.style.cssText = 'display:block;width:100%;margin:8px 0;padding:15px;font-size:18px;font-weight:800;border-radius:14px;border:3px solid #26304A;background:' + bg + ';color:#26304A;cursor:pointer';
      b.onclick = function () { o.remove(); fn(); };
      box.appendChild(b);
    }
    btn('Continue where I left off', '#9BE7C4', function () {
      if (A !== a) return;
      a.active = e.active || 0; a.last = Date.now();
      try { a.opts.resume(e.state); } catch (err) {}
    });
    btn('Start over', '#fff', function () { delSlot(a.slot); });
    o.appendChild(box);
    document.body.appendChild(o);
  }

  /* Delivery: a result stays in the queue until the sheet confirms it has that id.
     Posting is safe to repeat because the sheet ignores an id it already has. */
  var busy = false, failN = 0, retryT = 0;
  function fetchT(url, opt, ms) {
    var c = typeof AbortController === 'function' ? new AbortController() : null;
    var t = c ? setTimeout(function () { c.abort(); }, ms) : 0;
    if (c) opt.signal = c.signal;
    return fetch(url, opt).then(function (r) { clearTimeout(t); return r; }, function (e) { clearTimeout(t); throw e; });
  }
  function confirmed(rec) {
    return fetchT(SHEET_URL + '?action=has&id=' + encodeURIComponent(rec.id), {}, 15000)
      .then(function (r) { return r.json(); })
      .then(function (j) { return j && j.found === false ? false : true; }); // an older sheet script has no 'found' answer
  }
  function schedule() {
    if (retryT) return;
    var ms = Math.min(60000, 3000 * Math.pow(2, Math.min(failN, 5)));
    retryT = setTimeout(function () { retryT = 0; flush(); }, ms);
  }
  function flush() {
    if (busy || !SHEET_URL) return;
    var q = jget('mpe_q', []);
    if (!q.length) { failN = 0; return; }
    if (!navigator.onLine) { schedule(); return; }
    var rec = q[0];
    busy = true;
    fetchT(SHEET_URL, { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(rec), keepalive: true }, 15000)
      .then(function () {
        return confirmed(rec).catch(function (err) {
          // could not read the sheet's answer (blocked or offline): after 3 tries accept the post so the queue cannot jam
          rec.tries = (rec.tries || 0) + 1;
          var cur = jget('mpe_q', []).map(function (r) { return r.id === rec.id ? rec : r; });
          s('mpe_q', JSON.stringify(cur));
          if (rec.tries >= 3) return true;
          throw err;
        });
      })
      .then(function (ok) {
        if (!ok) throw new Error('not stored yet');
        var cur = jget('mpe_q', []).filter(function (r) { return r.id !== rec.id; });
        s('mpe_q', JSON.stringify(cur));
        busy = false; failN = 0;
        if (cur.length) flush();
      })
      .catch(function () { busy = false; failN++; schedule(); });
  }
  document.addEventListener('visibilitychange', function () { if (!document.hidden) flush(); });
  setInterval(function () { if (jget('mpe_q', []).length) flush(); }, 60000);
  window.addEventListener('online', flush);

  var MPE = {
    kids: KIDS,
    url: function () { return SHEET_URL; },
    /* opts.kids: names offered in the picker. opts.fixed: skip the picker and use this name. */
    begin: function (opts) {
      opts = opts || {};
      hideBtn();
      var mine = A = { id: uid(), active: 0, last: Date.now(), started: false, paused: false, child: null, reported: false, opts: opts, slot: null, exited: false };
      var go = function (child) {
        if (A !== mine) return;
        mine.child = child; mine.started = true; mine.last = Date.now(); mine.active = 0;
        mine.slot = opts.key != null ? child + '|' + location.pathname + '|' + opts.key : null;
        offerResume(mine); showBtn(mine);
      };
      if (opts.fixed) { s('mpe_child', opts.fixed); go(opts.fixed); }
      else picker(opts.kids || KIDS, go);
    },
    /* Save progress now (called after each answer). Does nothing if the page gave no getState. */
    autosave: function () { doSave(); },
    /* Ask who it is, then call cb(name). Starts a fresh attempt. */
    ask: function (kids, cb) {
      var mine = A = { id: uid(), active: 0, last: Date.now(), started: false, paused: false, child: null, reported: false, opts: {}, slot: null, exited: false };
      picker(kids || KIDS, function (c) { if (A === mine) mine.child = c; cb(c); });
    },
    /* info: { score, total, section, test, child, seconds, useSession } */
    finish: function (info) {
      info = info || {};
      if (!A) A = { id: uid(), active: 0, last: Date.now(), started: false, paused: false, child: null, reported: false, opts: {}, slot: null, exited: false };
      if (A.reported) return;
      A.reported = true;
      touch(Date.now());
      delSlot(A.slot); hideBtn();
      var rec = {
        id: A.id,
        ts: new Date().toISOString(),
        child: info.child || A.child || g('mpe_child') || '',
        test: canon(info.test || document.title),
        section: info.section || '',
        score: Number(info.score) || 0,
        total: Number(info.total) || 0,
        seconds: info.seconds != null ? Math.round(info.seconds) : Math.round((info.useSession ? SES.active : A.active) / 1000),
        device: device()
      };
      var log = jget('mpe_log', []);
      var pct = rec.total ? Math.round(rec.score / rec.total * 100) : null;
      var prev = log.filter(function (r) { return r.child === rec.child && canon(r.test) === rec.test && r.section === rec.section && r.total; })
        .map(function (r) { return Math.round(r.score / r.total * 100); });
      log.push(rec);
      s('mpe_log', JSON.stringify(log.slice(-1000)));
      var q = jget('mpe_q', []); q.push(rec); s('mpe_q', JSON.stringify(q.slice(-300)));
      flush();
      var best = prev.length ? Math.max.apply(null, prev) : null;
      var msg = 'Saved for ' + (rec.child || 'you');
      if (pct != null) msg += best == null ? ' · first try on this test!' : pct > best ? ' · new personal best!' : ' · your best is ' + best + '%';
      toast(msg);
      return rec;
    },
    log: function () { return canonRows(jget('mpe_log', [])); },
    canon: canon,
    queued: function () { return canonRows(jget('mpe_q', [])); },
    pending: function () { return jget('mpe_q', []).length; },
    flush: flush
  };

  // Review row: full question, every choice with "your pick" and "correct" marks, then the explanation.
  function reviewItem(q, r, k, o) {
    o = o || {};
    r = r || { ok: false, given: '(no answer)' };
    function esc(t) { return String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
    if (!document.getElementById('mpe-rev-css')) {
      var st = document.createElement('style'); st.id = 'mpe-rev-css';
      st.textContent = '.rvq{margin:6px 0 8px;font-size:15px;line-height:1.5;text-align:left}.rvq p{margin:4px 0}' +
        '.rvo{display:flex;gap:8px;align-items:flex-start;border:2px solid rgba(128,128,128,.28);border-radius:10px;padding:7px 10px;margin:5px 0;font-size:14px;text-align:left}' +
        '.rvo>b{min-width:1.4em}.rvo>span.t{flex:1}.rvo.rg{border-color:#2A9D8F;background:rgba(42,157,143,.16)}.rvo.rb{border-color:#E76F51;background:rgba(231,111,81,.16)}' +
        '.rvt{font-size:11px;font-weight:800;text-transform:uppercase;letter-spacing:.03em;white-space:nowrap;padding:2px 7px;border-radius:99px;background:rgba(128,128,128,.22)}' +
        '.rvo.rg .rvt.c{background:#2A9D8F;color:#fff}.rvo.rb .rvt.p{background:#E76F51;color:#fff}.rvo.rg .rvt.p{background:#2A9D8F;color:#fff}' +
        '.rvx{margin-top:8px;font-size:14px;text-align:left;border-top:1px dashed rgba(128,128,128,.4);padding-top:6px}' +
        '.rvpass{font-size:13px;margin:4px 0;text-align:left}.rvpass summary{cursor:pointer;font-weight:700}.rvf{margin:4px 0;text-align:left;font-size:14px}';
      document.head.appendChild(st);
    }
    var LT = o.LT || ['A', 'B', 'C', 'D', 'E', 'F'];
    var head = '<div class="rh"><span class="mk">' + (r.ok ? '✓' : '✗') + '</span> <b>Question ' + esc(o.label != null ? o.label : k + 1) + '</b>' + (o.sec ? ' · ' + esc(o.sec) : '') + '</div>';
    var h = '<div class="ri ' + (r.ok ? 'okr' : 'nor') + '">' + head;
    var pz = o.pass || q.pass;
    if (pz) h += '<details class="rvpass"><summary>Show the passage</summary>' + pz + '</details>';
    h += '<div class="rvq">' + (q.q != null ? String(q.q).replace(/\n/g, '<br>') : '') + (q.pics || '') + '</div>';
    var isMC = (q.t === 'mc' || q.t === 'multi' || (!q.t && Array.isArray(q.opts))) && Array.isArray(q.opts);
    if (isMC) {
      var ans = Array.isArray(q.a) ? q.a : [q.a];
      var sel = Array.isArray(r.sel) ? r.sel : (r.sel == null ? [] : [r.sel]);
      h += q.opts.map(function (opt, j) {
        var c = ans.indexOf(j) >= 0, p = sel.indexOf(j) >= 0, cls = 'rvo' + (c ? ' rg' : (p ? ' rb' : '')), tag = '';
        if (p) tag += '<span class="rvt p">Your pick</span> ';
        if (c) tag += '<span class="rvt c">Correct</span>';
        return '<div class="' + cls + '"><b>' + (LT[j] || '') + '</b><span class="t">' + opt + '</span><span>' + tag + '</span></div>';
      }).join('');
      if (!sel.length) h += '<div class="rvf"><b>Your answer:</b> (no answer)</div>';
    } else {
      var corr = typeof o.correct === 'function' ? o.correct(q) : (q.show || q.model || '');
      h += '<div class="rvf"><b>Your answer:</b> ' + esc(r.given || '(no answer)') + '</div>';
      if (!r.ok || o.alwaysCorrect) h += '<div class="rvf"><b>Correct answer:</b> ' + (o.html ? corr : esc(corr)) + '</div>';
    }
    if (q.exp) h += '<div class="rvx">' + q.exp + '</div>';
    if (q.cx) h += '<div class="rvx"><b>Explanation (written by Claude):</b> ' + q.cx + '</div>';
    return h + '</div>';
  }
  MPE.reviewItem = reviewItem;
  window.MPE = MPE;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', flush); else flush();
})();
