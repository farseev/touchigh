/* ToucHigh campaign builder: "Try your first campaign" (home page hero, case-study articles).
 *
 * Opens from any [data-game] element (data-game = where the button is; data-game-case = start with that case) or from
 * #campaign / #campaign=<case id> in the address (#play still works).
 *   Steps 1-3  one board: drag a line (or tap) from a persona to a pain point, and from there to an angle.
 *   Step 4     the insight is written; drag an ad (or tap ad, then channel) into organic social, paid media,
 *              creator brief and SEO article. Each filled channel opens as a full preview.
 *   Step 5     launch: the simulated funnel, then ToucHigh's analysis of the brand and its article in the blog.
 * Data: assets/game/<lang>/index.json (list of cases) and assets/game/play/<lang>/ (ui.json = wording, <case>.json).
 *
 * GA4 events: play_game_click {location}, game_start {case}, game_step {case, step 1-4}, game_ship {location: channel, case,
 * stage}, game_autofill {case}, game_preview {location: channel, case}, game_complete {case, seconds, first_try, channels},
 * game_case_study_click {case}, game_replay {case}. "Book a call" sends the site's normal book_call_click with location
 * 'game'. On touchigh.com, ta.js passes them on to the China tracker.
 */
(function () {
  var me = document.currentScript && document.currentScript.src;
  var BASE = me ? me.replace(/assets\/js\/campaign-game\.js.*$/, '') : '/';
  var CAL = 'https://calendly.com/a-touchigh/30min';
  var cache = {}, games = {}, now = null, opening = false;

  function lang() {
    var l = (document.documentElement.lang || 'en').toLowerCase();
    if (l.indexOf('zh-hant') === 0) return 'zh-hant';
    if (l.indexOf('zh') === 0) return 'zh';
    return l.split('-')[0];
  }
  function track(name, p) { try { gtag('event', name, p || {}); } catch (e) {} }
  function load(f) {
    var u = BASE + 'assets/game/' + f;
    if (!cache[u]) {
      cache[u] = fetch(u).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); });
      cache[u].catch(function () { delete cache[u]; });
    }
    return cache[u];
  }
  function open(where, caseId, from) {
    if (now || opening) return;
    opening = true;
    track('play_game_click', { location: where || 'page' });
    var l = lang();
    function get(x) { return Promise.all([load(x + '/index.json'), load('play/' + x + '/ui.json')]).then(function (r) { return { l: x, ix: r[0], ui: r[1] }; }); }
    get(l).catch(function () { return get('en'); }).then(function (d) {
      opening = false;
      now = games[d.l] || (games[d.l] = game(d.l, d.ix.cases, d.ui));
      now.open(caseId, from || document.activeElement);
    }).catch(function () { opening = false; });
  }

  function game(L, SC, UI) {
    SC = SC.map(function (c) { return { id: c.id, client: c.client, url: c.url, indName: c.ind, n: 3 }; });
    var first = Math.floor(Math.random() * SC.length);
    var NS = 'http://www.w3.org/2000/svg';
    var IMG = BASE + 'assets/game/img/';
    var REDUCE = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    var STAGES = ['TOFU', 'MOFU', 'BOFU'];
    var root = document.createElement('section'), shell = document.createElement('div'), bar = document.createElement('div');
    root.className = 'ic ic--intro';
    shell.className = 'ic-shell'; shell.tabIndex = -1;
    shell.setAttribute('role', 'dialog'); shell.setAttribute('aria-modal', 'true'); shell.setAttribute('aria-label', UI.ic_title || 'ToucHigh');
    bar.className = 'ic-introbar';
    bar.innerHTML = '<img class="ic-logo" alt="ToucHigh" width="123" height="24"><label class="ic-case"><span></span><select></select></label>' +
      '<button type="button" class="ic-skip"><span></span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>';
    bar.querySelector('img').src = BASE + 'touchigh-lockup-on-dark.svg';
    bar.querySelector('.ic-case span').textContent = UI.ic_case;
    bar.querySelector('.ic-skip span').textContent = UI.ic_back;
    var stepsEl = document.createElement('ol'), stage = document.createElement('div');
    stepsEl.className = 'ic-steps';
    ['ic_persona', 'ic_pain', 'ic_angle', 'ic_content', 'ic_s5'].forEach(function (k, i) {
      var li = document.createElement('li'), sp = document.createElement('span');
      li.setAttribute('data-step', i + 1); sp.textContent = UI[k]; li.appendChild(sp); stepsEl.appendChild(li);
    });
    stage.className = 'ic-stage'; stage.setAttribute('aria-live', 'polite');
    shell.appendChild(bar); shell.appendChild(stepsEl); shell.appendChild(stage); root.appendChild(shell);

    var ICON = {
      fb: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 10v11H3V10z"/><path d="M7 10l4-7c1.7 0 3 1.3 3 3v3h5.2c1.3 0 2.2 1.2 1.9 2.4l-1.8 7.2c-.2.9-1 1.4-1.9 1.4H7"/></svg>',
      ig: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.3" cy="6.7" r=".6"/></svg>',
      li: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5a2 2 0 012-2h2a2 2 0 012 2v2M3 13h18"/></svg>',
      seo: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 3H6a2 2 0 00-2 2v14a2 2 0 002 2h5"/><path d="M14 3l5 5h-5z"/><circle cx="16.5" cy="16.5" r="3"/><path d="M18.7 18.7L21 21"/></svg>',
      social: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/><path d="M7 14h3v3H7z"/></svg>',
      paid: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 20h18"/><path d="M6 16v-4M11 16V8M16 16v-6"/><path d="M5 9l5-4 4 3 6-5"/></svg>',
      creator: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="7" y="2" width="10" height="20" rx="2.5"/><path d="M11 6h2"/><path d="M10.5 11.5l4 2.5-4 2.5z"/></svg>'
    };
    var CHANNELS = [
      { id: 'social', key: 'ic_ch_social' }, { id: 'paid', key: 'ic_ch_paid' },
      { id: 'creator', key: 'ic_ch_creator' }, { id: 'seo', key: 'ic_seo' }
    ];
    var ARROW = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
    var GRIP = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="6" r="1.6"/><circle cx="15" cy="6" r="1.6"/><circle cx="9" cy="12" r="1.6"/><circle cx="15" cy="12" r="1.6"/><circle cx="9" cy="18" r="1.6"/><circle cx="15" cy="18" r="1.6"/></svg>';

    var S = { sc: first, view: 'connect', active: null, chain: -1, tries: 0, ship: {}, sel: -1, done: {}, t0: 0, revealed: {}, botCase: {}, botHi: 0 };
    /* floating things (toast, drag ghost, sparks, preview) live in a body-level layer so the sticky header never covers them */
    var layer = document.createElement('div');
    layer.className = 'ic ic-layer';
    if (document.documentElement.dir) layer.dir = document.documentElement.dir;

    var loadingCase = {};
    function loadCase(i) {
      var s = SC[i];
      if (s.loaded) return Promise.resolve(s);
      if (!loadingCase[s.id]) loadingCase[s.id] = load('play/' + L + '/' + s.id + '.json').then(function (d) {
        for (var k in d) if (Object.prototype.hasOwnProperty.call(d, k)) s[k] = d[k];
        s.loaded = true;
        return s;
      }, function (e) { delete loadingCase[s.id]; throw e; });
      return loadingCase[s.id];
    }
    function indName(s) { return s.indName || s.ind; }
    function plabel(p) { return p.arch ? p.name + ' · ' + p.arch : p.name; }
    function caseDone(s) { return Object.keys(S.done[s.id] || {}).length >= (s.n || (s.chains || []).length); }
    function randomCase(except) {
      var pool = [];
      SC.forEach(function (s, i) { if (i !== except && !caseDone(s)) pool.push(i); });
      if (!pool.length) SC.forEach(function (s, i) { if (i !== except) pool.push(i); });
      return pool.length ? pool[Math.floor(Math.random() * pool.length)] : 0;
    }
    function T(key) { return UI[key] || ''; }
    function el(tag, cls, text) {
      var n = document.createElement(tag);
      if (cls) n.className = cls;
      if (text != null) n.textContent = text;
      return n;
    }
    function img(src, cls, lazy) {
      var i = document.createElement('img');
      i.src = src; i.alt = ''; i.decoding = 'async';
      if (lazy) i.loading = 'lazy';
      if (cls) i.className = cls;
      return i;
    }
    
    function sc() { return SC[S.sc]; }
    function byId(list, id) { for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i]; return null; }
    function persona(id) { return byId(sc().personas, id); }
    function pain(id) { return byId(sc().pains, id); }
    function angle(id) { return byId(sc().angles, id); }
    function doneMap() { return S.done[sc().id] || (S.done[sc().id] = {}); }
    function isDone(ci) { return !!doneMap()[ci]; }
    function chainFor(p, t) {
      var c = sc().chains;
      for (var i = 0; i < c.length; i++) if (c[i].p === p && c[i].t === t) return i;
      return -1;
    }
    function linked(p) { return sc().chains.filter(function (c) { return c.p === p; }).map(function (c) { return c.t; }); }
    function personaDone(p) {
      var c = sc().chains, all = true, any = false;
      for (var i = 0; i < c.length; i++) if (c[i].p === p) { any = true; if (!isDone(i)) all = false; }
      return any && all;
    }
    function stageWord(st) { return T('ic_' + st.toLowerCase()); }
    function chName(ch) { return ch.key ? T(ch.key) : ch.name; }

    function step(n) { track('game_step', { 'case': sc().id, step: n }); }

    /* follow one press on the whole window until it ends: a fast mouse can leave the list or the board in a single move */
    function follow(id, move, up, cancel) {
      function mv(e) { if (e.pointerId !== id) return; if (e.pointerType === 'mouse' && !e.buttons) { off(); cancel(e); return; } move(e); }
      function en(e) { if (e.pointerId !== id) return; off(); up(e); }
      function ca(e) { if (e.pointerId !== id) return; off(); cancel(e); }
      function off() { window.removeEventListener('pointermove', mv, true); window.removeEventListener('pointerup', en, true); window.removeEventListener('pointercancel', ca, true); }
      window.addEventListener('pointermove', mv, true); window.addEventListener('pointerup', en, true); window.addEventListener('pointercancel', ca, true);
    }

    var toastTimer = 0;
    function toast(msg, kind) {
      var t = layer.querySelector('.ic-toast');
      if (!t) { t = el('div', 'ic-toast'); t.setAttribute('role', 'status'); layer.appendChild(t); }
      t.className = 'ic-toast' + (kind ? ' is-' + kind : '');
      t.textContent = msg;
      void t.offsetWidth;
      t.classList.add('is-on');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(function () { t.classList.remove('is-on'); }, 2200);
    }
    function sparks(x, y) {
      if (REDUCE) return;
      for (var i = 0; i < 14; i++) {
        var s = el('i', 'ic-spark');
        var a = Math.random() * Math.PI * 2, d = 40 + Math.random() * 70;
        s.style.left = x + 'px'; s.style.top = y + 'px';
        s.style.setProperty('--dx', Math.cos(a) * d + 'px');
        s.style.setProperty('--dy', Math.sin(a) * d - 20 + 'px');
        if (i % 3 === 0) s.style.background = '#fff';
        layer.appendChild(s);
        setTimeout(function (n) { return function () { n.remove(); }; }(s), 950);
      }
    }
    /* ---------- helper bot: explains each module, with the reasoning from the case study itself ---------- */
    var bot = (function () {
      var BOT = IMG + 'bot/';
      var muted = false;
      try { muted = localStorage.getItem('th_game_tips') === 'off'; } catch (e) {}
      /* tips open on their own only the first time a visitor reaches each step (remembered across visits);
         after that the bot just flags that it has something to say and waits to be clicked */
      var seen = {}, cur = null, queue = [], inbox = [], typing = 0, talkT = 0, live = false;
      try { (localStorage.getItem('th_game_seen') || '').split(',').forEach(function (k) { if (k) seen[k] = 1; }); } catch (e) {}
      function remember(k) {
        if (seen[k]) return;
        seen[k] = 1;
        try { localStorage.setItem('th_game_seen', Object.keys(seen).join(',')); } catch (e) {}
      }
      var wrap = el('div', 'ic-bot');
      wrap.hidden = true;
      var av = el('button', 'ic-bot-av');
      av.type = 'button';
      av.setAttribute('aria-label', T('ic_bot_name'));
      var face = document.createElement('img');
      face.alt = ''; face.decoding = 'async'; face.src = BOT + 'idle.webp';
      var frame = el('span', 'ic-bot-face');
      frame.appendChild(face);
      av.appendChild(frame);
      av.appendChild(el('i', 'ic-bot-dot'));
      ['talk', 'point', 'cheer'].forEach(function (p) { var i = new Image(); i.src = BOT + p + '.webp'; });
      var bub = el('div', 'ic-bot-bub');
      bub.setAttribute('role', 'status');
      bub.setAttribute('aria-live', 'polite');
      wrap.appendChild(bub); wrap.appendChild(av);
      layer.appendChild(wrap);

      function pose(p) { face.src = BOT + (p || 'idle') + '.webp'; }
      function stopTalk() { clearInterval(talkT); talkT = 0; clearTimeout(typing); }
      function talk(p) {
        stopTalk();
        if (REDUCE) { pose(p); return; }
        var on = false;
        talkT = setInterval(function () { on = !on; pose(on ? 'talk' : (p === 'talk' ? 'idle' : p)); }, 240);
      }
      function close() {
        stopTalk(); pose(cur && cur.pose === 'cheer' ? 'cheer' : 'idle');
        wrap.classList.remove('is-open');
        if (queue.length) { var n = queue.shift(); setTimeout(function () { open(n); }, 260); }
        else if (inbox.length) flag();
      }
      function typeInto(node, text) {
        if (REDUCE) { node.textContent = text; return; }
        node.textContent = '';
        var i = 0, step = Math.max(1, Math.round(text.length / 70));
        (function t() {
          i = Math.min(text.length, i + step);
          node.textContent = text.slice(0, i);
          if (i < text.length) typing = setTimeout(t, 16);
          else { clearInterval(talkT); talkT = 0; pose(cur && cur.pose === 'cheer' ? 'cheer' : (cur && cur.pose === 'point' ? 'point' : 'idle')); }
        })();
      }
      function flag() {
        wrap.classList.add('has-new');
        if (REDUCE) return;
        wrap.classList.remove('is-nudge'); void wrap.offsetWidth; wrap.classList.add('is-nudge');
        setTimeout(function () { wrap.classList.remove('is-nudge'); }, 900);
      }
      function open(m) {
        cur = m;
        if (m.key) remember('k:' + m.key);
        bub.innerHTML = '';
        var hd = el('p', 'ic-bot-k');
        var nm = el('b', '', T('ic_bot_name')); nm.setAttribute('translate', 'no');
        hd.appendChild(nm);
        if (m.step) hd.appendChild(el('span', '', m.step));
        bub.appendChild(hd);
        var gens = [].concat(m.gen || []);
        var fresh = gens.filter(function (g) { return m.always || !seen['g:' + g]; });
        var old = gens.filter(function (g) { return fresh.indexOf(g) < 0; });
        fresh.forEach(function (g) { remember('g:' + g); bub.appendChild(el('p', 'ic-bot-g', T(g))); });
        var s = sc();
        if (m.tip && m.tip.t) {
          var cs = el('div', 'ic-bot-case' + (m.tip.miss ? ' is-miss' : ''));
          var lab = el('em', '');
          /* case tips quote the deck ("In the X case study", page); a wrong-angle explanation is the bot's own coaching */
          lab.textContent = m.tip.lab || T('ic_bot_case').replace('{client}', s.client || '');
          cs.appendChild(lab);
          var tp = el('p', 'ic-bot-t'); tp.setAttribute('translate', 'no');
          cs.appendChild(tp);
          if (m.tip.fit && !m.tip.short) {
            var ft = el('p', 'ic-bot-fit');
            ft.appendChild(el('em', '', m.tip.fitLab || T('ic_bot_fits')));
            var fx = el('span', '', m.tip.fit); fx.setAttribute('translate', 'no');
            ft.appendChild(fx);
            cs.appendChild(ft);
          }
          bub.appendChild(cs);
          talk(m.pose);
          typeInto(tp, firstSentence(m.tip.t));
        } else { pose(m.pose); }
        if (old.length && !m.tip) {
          var more = el('button', 'ic-bot-more', T('ic_bot_why'));
          more.type = 'button';
          more.addEventListener('click', function () {
            more.remove();
            old.forEach(function (g) { bub.insertBefore(el('p', 'ic-bot-g', T(g)), bub.querySelector('.ic-bot-case') || bub.querySelector('.ic-bot-act')); });
          });
          bub.appendChild(more);
        }
        var act = el('div', 'ic-bot-act');
        var mute = el('button', 'ic-bot-mute', T(muted ? 'ic_bot_unmute' : 'ic_bot_mute'));
        mute.type = 'button';
        mute.addEventListener('click', function () {
          muted = !muted;
          try { localStorage.setItem('th_game_tips', muted ? 'off' : 'on'); } catch (e) {}
          if (muted) { queue = []; close(); } else mute.textContent = T('ic_bot_mute');
        });
        var ok = el('button', 'ic-bot-ok', T(queue.length ? 'ic_bot_next' : 'ic_bot_got'));
        ok.type = 'button';
        ok.addEventListener('click', close);
        act.appendChild(mute); act.appendChild(ok);
        bub.appendChild(act);
        wrap.classList.add('is-open');
        wrap.classList.remove('has-new');
      }
      av.addEventListener('click', function () {
        if (wrap.classList.contains('is-open')) { close(); return; }
        if (queue.length) { open(queue.shift()); return; }
        if (inbox.length) { var n = inbox[0]; queue = inbox.slice(1); inbox = []; open(n); return; }
        if (cur) open(cur);
      });
      document.addEventListener('pointerdown', function (e) {
        if (!wrap.classList.contains('is-open') || wrap.contains(e.target)) return;
        stopTalk(); pose(cur && cur.pose === 'cheer' ? 'cheer' : 'idle');
        wrap.classList.remove('is-open');
        if (queue.length || inbox.length) wrap.classList.add('has-new');
      }, true);
      return {
        say: function (m) {
          if (!live) return;
          if (muted || (m.key && !m.force && seen['k:' + m.key])) {
            /* already explained on an earlier pass (or tips are hidden): flag it, never cover the board */
            inbox = m.queue ? inbox.concat(m).slice(-2) : [m];
            cur = inbox[0];
            if (!wrap.classList.contains('is-open')) flag();
            return;
          }
          if (!m.queue) inbox = [];
          if (m.queue && wrap.classList.contains('is-open')) {
            queue.push(m);
            if (queue.length > 2) queue.shift();
            var ok = bub.querySelector('.ic-bot-ok'); if (ok) ok.textContent = T('ic_bot_next');
            return;
          }
          queue = m.queue ? queue : [];
          stopTalk();
          open(m);
        },
        show: function () { live = true; wrap.hidden = false; },
        hide: function () { live = false; stopTalk(); queue = []; inbox = []; wrap.classList.remove('is-open', 'has-new'); wrap.hidden = true; }
      };
    })();
    function setStep(n) {
      stepsEl.querySelectorAll('li').forEach(function (li) {
        var k = +li.getAttribute('data-step');
        li.classList.toggle('is-on', k === n);
        li.classList.toggle('is-done', k < n);
      });
    }
    function swap(node) {
      stopFx();
      stage.innerHTML = '';
      node.classList.add('ic-view');
      stage.appendChild(node);
    }
    function scrollStageIntoView() {
      var r = stage.getBoundingClientRect();
      if (r.top < 0 || r.top > window.innerHeight * 0.6) {
        var box = shell;
        if (box) box.scrollTo({ top: stage.offsetTop - 12, behavior: REDUCE ? 'auto' : 'smooth' });
        else stage.scrollIntoView({ block: 'start', behavior: REDUCE ? 'auto' : 'smooth' });
      }
    }

    /* ---------- case study dropdown ---------- */
    var caseSel = shell.querySelector('.ic-case select');
    function renderBrands() {
      if (!caseSel) return;
      caseSel.innerHTML = '';
      SC.forEach(function (s, i) {
        var o = document.createElement('option');
        o.value = String(i);
        o.textContent = (caseDone(s) ? '\u2713 ' : '') + s.client + ' \u00b7 ' + indName(s);
        if (i === S.sc) o.selected = true;
        caseSel.appendChild(o);
      });
    }
    if (caseSel) caseSel.addEventListener('change', function () {
      var i = +caseSel.value;
      if (i === S.sc || !SC[i]) return;
      S.sc = i; S.view = 'connect'; S.active = null; S.chain = -1; S.t0 = 0;
      render();
    });
    function stepHead(n, key, wrap) {
      var h = el('div', 'ic-qh');
      h.appendChild(el('p', 'ic-qk', T('ic_step_of').replace('{n}', n).replace('{m}', 5)));
      h.appendChild(el('h3', 'ic-qt', T(key)));
      wrap.appendChild(h);
      return h;
    }

    /* ---------- steps 1-3: one tree, persona → pain point → angle ---------- */
    var justDragged = false, tree = null;
    function drawWires() { if (tree && tree.board.isConnected) tree.draw(); }
    /* bot hints stay short: the first sentence of a case-study note */
    function firstSentence(t) {
      t = String(t || '').trim();
      var m = t.match(/^[\s\S]{24,}?(?:[.!?\u061f\u0964](?=\s|$)|[\u3002\uff01\uff1f])/);
      return m ? m[0] : t;
    }
    function curve(a, b) {
      var dx = Math.max(36, Math.abs(b.x - a.x) * 0.5) * (b.x >= a.x ? 1 : -1);
      return 'M' + a.x + ' ' + a.y + ' C' + (a.x + dx) + ' ' + a.y + ' ' + (b.x - dx) + ' ' + b.y + ' ' + b.x + ' ' + b.y;
    }
    function svgEl(tag, attrs) {
      var n = document.createElementNS(NS, tag);
      for (var k in attrs) n.setAttribute(k, attrs[k]);
      return n;
    }
    function tip(x) { return x && x.t ? { t: x.t, pg: x.pg, short: true } : null; }
    /* case data: chains[i].why.miss[angleId] = { s: card line, t: the bot's explanation } for every angle that is not the chain's own */
    function missFor(c, aid) { return (c && c.why && c.why.miss && c.why.miss[aid]) || null; }
    function chainTrail(c) {
      var pair = el('div', 'ic-pair ic-trail2');
      var p = persona(c.p), t = pain(c.t), a = angle(c.a);
      var ca = el('span', 'ic-chip');
      ca.appendChild(img(IMG + 'p/' + p.img + '.webp'));
      var nb = el('b', '', p.name); nb.setAttribute('translate', 'no'); ca.appendChild(nb);
      pair.appendChild(ca);
      pair.appendChild(el('span', 'ic-link'));
      var cb = el('span', 'ic-chip is-pain'); cb.appendChild(el('span', '', t.text)); pair.appendChild(cb);
      pair.appendChild(el('span', 'ic-link'));
      var cc = el('span', 'ic-chip is-pain is-angle'); cc.appendChild(el('span', '', a.name)); pair.appendChild(cc);
      return pair;
    }
    function openChain(pid) {
      var out = -1;
      sc().chains.some(function (c, ci) { if (c.p === pid && !isDone(ci)) { out = ci; return true; } return false; });
      return out;
    }
    function viewTree() {
      var s = sc();
      if (!S.t0) { S.t0 = Date.now(); track('game_start', { 'case': s.id }); }
      S.active = null; S.chain = -1;
      var picked = null, fresh = '';
      var wrap = el('div', 'ic-tree-view');
      var qh = el('div', 'ic-qh'), qk = el('p', 'ic-qk'), qt = el('h3', 'ic-qt');
      qh.appendChild(qk); qh.appendChild(qt);
      qh.appendChild(el('p', 'ic-qhint', T('ic_hint_tree')));
      wrap.appendChild(qh);
      var board = el('div', 'ic-tree');
      function col(cls, title) {
        var c = el('div', 'ic-tcol ' + cls);
        c.appendChild(el('h4', 'ic-col-h', title));
        var l = el('div', 'ic-tcl');
        c.appendChild(l);
        board.appendChild(c);
        return l;
      }
      var lp = col('ic-tcol-p', T('ic_personas')), lt = col('ic-tcol-t', T('ic_pains')), la = col('ic-tcol-a', T('ic_angles'));
      var wires = document.createElementNS(NS, 'svg');
      wires.setAttribute('class', 'ic-wires');
      wires.setAttribute('aria-hidden', 'true');
      board.appendChild(wires);
      wrap.appendChild(board);
      if (s.chains.every(function (c, ci) { return isDone(ci); })) wrap.appendChild(el('p', 'ic-allbuilt', T('ic_all_built')));

      function stage(n) {
        setStep(n);
        qk.textContent = T('ic_step_of').replace('{n}', n).replace('{m}', 5);
        qt.textContent = T('ic_q' + n);
        board.setAttribute('data-stage', n);
      }
      function ghost(list, text) {
        list.innerHTML = '';
        var g = el('div', 'ic-tghost');
        for (var k = 0; k < 3; k++) g.appendChild(el('i'));
        g.appendChild(el('span', '', text));
        list.appendChild(g);
      }
      function port(node, out) {
        var p = el('span', 'ic-port' + (out ? ' ic-port-out' : ''));
        p.setAttribute('aria-hidden', 'true');
        node.appendChild(p);
      }
      s.personas.forEach(function (p, i) {
        var b = el('button', 'ic-persona ic-in');
        b.type = 'button';
        b.setAttribute('data-p', p.id);
        b.style.setProperty('--i', i);
        b.appendChild(img(IMG + 'p/' + p.img + '.webp', 'ic-ava'));
        var pt = el('span', 'ic-pt');
        var nm = el('b', '', p.name); nm.setAttribute('translate', 'no');
        pt.appendChild(nm);
        if (p.arch && p.arch !== p.name) pt.appendChild(el('i', '', p.arch));
        else if (p.desc) pt.appendChild(el('small', '', p.desc));
        b.appendChild(pt);
        port(b, true);
        if (personaDone(p.id)) { b.classList.add('is-done'); b.appendChild(el('span', 'ic-check', T('ic_built'))); }
        lp.appendChild(b);
      });
      ghost(lt, T('ic_pick_first'));
      ghost(la, T('ic_ph_angle'));
      stage(1);

      /* ---- wires ---- */
      function xy(node, out) {
        var box = board.getBoundingClientRect();
        var r = (node.querySelector(out ? '.ic-port-out' : '.ic-port:not(.ic-port-out)') || node).getBoundingClientRect();
        return { x: r.left + r.width / 2 - box.left, y: r.top + r.height / 2 - box.top };
      }
      function seg(a, b, cls) {
        var d = curve(a, b);
        wires.appendChild(svgEl('path', { d: d, 'class': 'ic-wire' + (cls ? ' ' + cls : '') }));
        if (!cls || cls === 'is-new') wires.appendChild(svgEl('path', { d: d, 'class': 'ic-wire-flow' }));
      }
      function draw(temp) {
        var w = board.clientWidth, h = board.clientHeight;
        wires.setAttribute('viewBox', '0 0 ' + w + ' ' + h);
        wires.innerHTML = '<defs><linearGradient id="ic-grad" gradientUnits="userSpaceOnUse" x1="0" x2="' + w + '" y1="0" y2="0"><stop offset="0" stop-color="#FF934D"/><stop offset=".5" stop-color="#FFC9A3"/><stop offset="1" stop-color="#FF934D"/></linearGradient></defs>';
        var pe = S.active && lp.querySelector('[data-p="' + S.active + '"]');
        var te = S.chain > -1 && lt.querySelector('[data-t="' + s.chains[S.chain].t + '"]');
        var ae = picked && la.querySelector('[data-a="' + picked + '"]');
        if (pe && te) seg(xy(pe, true), xy(te), fresh === 'pt' && !REDUCE ? 'is-new' : '');
        if (te && ae) seg(xy(te, true), xy(ae), fresh === 'ta' && !REDUCE ? 'is-new' : '');
        fresh = '';
        if (temp) seg(temp.a, temp.b, 'is-temp' + (temp.bad ? ' is-bad' : ''));
      }
      tree = { board: board, draw: draw };

      /* ---- step 1 → 2: a persona reveals its pain points ---- */
      function choosePersona(pid) {
        if (S.active === pid) return true;
        if (openChain(pid) < 0) { toast(T('ic_built'), 'good'); return false; }
        S.active = pid; S.chain = -1; picked = null;
        lp.querySelectorAll('.ic-persona').forEach(function (n) {
          var me = n.getAttribute('data-p') === pid;
          n.classList.toggle('is-active', me);
          n.classList.toggle('is-dim', !me);
        });
        lt.innerHTML = '';
        s.painOrder.forEach(function (idx, i) {
          var t = s.pains[idx];
          if (!t) return;
          var b = el('button', 'ic-pain ic-in');
          b.type = 'button';
          b.setAttribute('data-t', t.id);
          b.style.setProperty('--i', i);
          port(b, false);
          b.appendChild(el('span', 'ic-ptxt', t.text));
          port(b, true);
          lt.appendChild(b);
        });
        ghost(la, T('ic_ph_angle'));
        board.classList.add('has-p');
        board.classList.remove('has-t', 'has-a');
        stage(2);
        step(1);
        draw();
        var p = persona(pid), ci = openChain(pid);
        if (ci > -1) bot.say({ key: 'persona', step: T('ic_persona') + ' · ' + p.name, gen: 'ic_bot_pain', tip: tip(s.chains[ci].why.persona), pose: 'point' });
        if (window.matchMedia && window.matchMedia('(max-width: 700px)').matches) setTimeout(function () { lt.parentNode.scrollIntoView({ block: 'start', behavior: REDUCE ? 'auto' : 'smooth' }); }, 60);
        return true;
      }
      function glow(list, sel) {
        list.querySelectorAll('.is-hint').forEach(function (n) { n.classList.remove('is-hint'); });
        var n = list.querySelector(sel);
        if (n) n.classList.add('is-hint');
      }
      /* ---- step 2 → 3: the right pain point reveals the angles ---- */
      function choosePain(tid, b) {
        if (!S.active) { toast(T('ic_pick_first')); glow(lp, '.ic-persona:not(.is-done)'); return; }
        if (S.chain > -1 || b.classList.contains('is-no')) return;
        var pid = S.active, ci = chainFor(pid, tid), want = openChain(pid);
        if (ci < 0 || isDone(ci)) {
          b.classList.remove('is-miss'); void b.offsetWidth;
          b.classList.add('is-miss', 'is-no');
          b.appendChild(el('small', 'ic-tmiss', T('ic_not_fit')));
          if (want > -1) glow(lt, '[data-t="' + s.chains[want].t + '"]');
          var why = s.pmiss && s.pmiss[pid] && s.pmiss[pid][tid];
          bot.say({ key: 'nofit', force: true, step: T('ic_not_fit'), gen: 'ic_bot_almost', always: true,
            tip: why ? { t: why, lab: T('ic_bot_why_not_pain'), miss: true, short: true } : null, pose: 'point' });
          return;
        }
        S.chain = ci; S.tries = 0; S.ship = {}; S.sel = -1;
        lt.querySelectorAll('.ic-pain').forEach(function (n) { n.classList.remove('is-hint'); n.classList.toggle('is-linked', n === b); n.classList.toggle('is-dim', n !== b); });
        var c = s.chains[ci];
        /* the chain's own angle plus two from the study's other chains */
        var mine = angle(c.a), others = s.angles.filter(function (x) { return x.id !== c.a; });
        var k0 = ci % Math.max(1, others.length);
        others = others.slice(k0).concat(others.slice(0, k0)).slice(0, 2);
        var order = others.concat([mine]), shift = (ci + 1) % order.length;
        order = order.slice(shift).concat(order.slice(0, shift));
        la.innerHTML = '';
        order.forEach(function (a, i) {
          var n = el('button', 'ic-anode ic-in');
          n.type = 'button';
          n.setAttribute('data-a', a.id);
          n.style.setProperty('--i', i);
          port(n, false);
          n.appendChild(el('span', 'ic-type t-' + (a.type || 'angle'), T('ic_type_' + (a.type || 'angle'))));
          n.appendChild(el('span', 'ic-an', a.name));
          var ad = T('ic_ad_' + s.id + '_' + a.id);
          if (ad) n.appendChild(el('span', 'ic-ad', ad));
          la.appendChild(n);
        });
        board.classList.add('has-t');
        fresh = 'pt';
        stage(3);
        draw();
        var r = b.getBoundingClientRect(); sparks(r.left + 20, r.top + r.height / 2);
        toast(T('ic_got_it'), 'good');
        step(2);
        bot.say({ key: 'pain', step: T('ic_pain'), gen: 'ic_bot_angle', tip: tip(c.why.pain), pose: 'talk' });
        if (window.matchMedia && window.matchMedia('(max-width: 700px)').matches) setTimeout(function () { la.parentNode.scrollIntoView({ block: 'start', behavior: REDUCE ? 'auto' : 'smooth' }); }, 60);
      }
      /* ---- step 3 → 4: the right angle writes the insight ---- */
      function chooseAngle(aid, n) {
        if (S.chain < 0 || picked || n.classList.contains('is-no')) return;
        var c = s.chains[S.chain], a = angle(aid);
        S.tries++;
        if (aid === c.a) {
          picked = aid;
          n.classList.add('is-pick');
          la.querySelectorAll('.ic-anode').forEach(function (x) { x.classList.remove('is-hint'); if (x !== n) x.classList.add('is-out'); });
          board.classList.add('has-a');
          fresh = 'ta';
          draw();
          var first = S.tries === 1;
          toast(first ? T('ic_first_try') : T('ic_got_it'), 'good');
          var r = n.getBoundingClientRect(); sparks(r.left + r.width / 2, r.top + 20);
          step(3);
          bot.say({ key: 'angle', step: T('ic_angle') + ' · ' + a.name, tip: tip(c.why.angle), pose: 'cheer' });
          setTimeout(function () { if (tree && tree.board === board) { S.view = 'make'; render(); scrollStageIntoView(); } }, REDUCE ? 200 : 1300);
          return;
        }
        n.classList.remove('is-miss'); void n.offsetWidth;
        n.classList.add('is-miss', 'is-no');
        var miss = missFor(c, aid);
        n.appendChild(el('small', 'ic-amiss', miss ? firstSentence(miss.s) : T('ic_not_best')));
        glow(la, '[data-a="' + c.a + '"]');
        bot.say({ key: 'wrong', force: true, step: T('ic_not_best'), gen: 'ic_bot_almost', always: true,
          tip: miss ? { t: miss.t, lab: T('ic_bot_why_not'), miss: true, short: true } : null, pose: 'point' });
      }

      /* ---- tap or drag a line: persona → pain point, linked pain point → angle ---- */
      var drag = null;
      board.addEventListener('pointerdown', function (e) {
        if (e.button > 0) return;
        var pc = e.target.closest('.ic-persona'), tc = e.target.closest('.ic-pain.is-linked');
        var src = pc || tc;
        if (!src || (tc && picked)) return;
        var onPort = !!e.target.closest('.ic-port');
        if (e.pointerType !== 'mouse' && !onPort) return;
        if (onPort) e.preventDefault();
        drag = { from: pc ? 'p' : 't', id: pc ? pc.getAttribute('data-p') : null, node: src, x0: e.clientX, y0: e.clientY, moved: false, pid: e.pointerId };
        follow(e.pointerId, moveWire, endDrag, dropWire);
      });
      board.addEventListener('dragstart', function (e) { e.preventDefault(); });
      function moveWire(e) {
        if (!drag) return;
        if (!drag.moved) {
          if (Math.abs(e.clientX - drag.x0) + Math.abs(e.clientY - drag.y0) < 7) return;
          if (drag.from === 'p' && !choosePersona(drag.id)) { drag = null; return; }
          if (drag.from === 'p' && S.chain > -1) { drag = null; return; }
          drag.moved = true;
          try { board.setPointerCapture(drag.pid); } catch (err) {}
          board.classList.add('is-dragging');
        }
        var box = board.getBoundingClientRect();
        dragOn(e.clientY, null);
        var over = [].filter.call(board.querySelectorAll(drag.from === 'p' ? '.ic-pain' : '.ic-anode'), function (n) {
          var r = n.getBoundingClientRect(); return e.clientX >= r.left - 14 && e.clientX <= r.right + 14 && e.clientY >= r.top && e.clientY <= r.bottom;
        })[0] || null;
        board.querySelectorAll('.is-hover').forEach(function (n) { if (n !== over) n.classList.remove('is-hover'); });
        if (over) over.classList.add('is-hover');
        drag.over = over;
        draw({ a: xy(drag.node, true), b: over ? xy(over) : { x: e.clientX - box.left, y: e.clientY - box.top } });
      }
      function endDrag(e) {
        if (!drag) return;
        var d = drag; drag = null; dragOff();
        board.classList.remove('is-dragging');
        board.querySelectorAll('.is-hover').forEach(function (n) { n.classList.remove('is-hover'); });
        if (!d.moved) return;
        justDragged = true; setTimeout(function () { justDragged = false; }, 60);
        if (d.over) { if (d.from === 'p') choosePain(d.over.getAttribute('data-t'), d.over); else chooseAngle(d.over.getAttribute('data-a'), d.over); }
        draw();
      }
      function dropWire() { drag = null; dragOff(); board.classList.remove('is-dragging'); draw(); }
      board.addEventListener('click', function (e) {
        if (justDragged) return;
        var p = e.target.closest('.ic-persona');
        if (p) { choosePersona(p.getAttribute('data-p')); return; }
        var t = e.target.closest('.ic-pain');
        if (t) { choosePain(t.getAttribute('data-t'), t); return; }
        var a = e.target.closest('.ic-anode');
        if (a) chooseAngle(a.getAttribute('data-a'), a);
      });

      swap(wrap);
      requestAnimationFrame(function () { draw(); });
      if (!S.botCase[s.id]) {
        S.botCase[s.id] = 1;
        bot.say({ key: 'connect', step: T('ic_persona'), gen: S.botHi ? 'ic_bot_persona' : ['ic_bot_hi', 'ic_bot_persona'], pose: 'talk' });
        S.botHi = 1;
      }
    }

    /* ---------- 3–4. insight, expressions, ship ---------- */
    var dock = null, exprsEl = null, cta = null;
    function viewMake() {
      setStep(4);
      var s = sc(), c = s.chains[S.chain], p = persona(c.p), t = pain(c.t), a = angle(c.a);
      var wrap = el('div', 'ic-make-view');
      stepHead(4, 'ic_q4', wrap);
      wrap.appendChild(chainTrail(c));
      var ins = el('div', 'ic-insight is-gen');
      var left = el('div');
      var k = el('p', 'ic-ik', T('ic_insight'));
      left.appendChild(k);
      var title = el('h3', 'ic-ititle');
      title.setAttribute('translate', 'no');
      left.appendChild(title);
      var line = c.story.line ? el('p', 'ic-iline', c.story.line) : null;
      var narr = null;
      ins.appendChild(left);
      wrap.appendChild(ins);
      var make = el('div', 'ic-make');
      wrap.appendChild(make);
      var foot = el('div', 'ic-make-foot');
      wrap.appendChild(foot);
      swap(wrap);
      title.textContent = T('ic_generating');
      title.style.opacity = '.55';
      setTimeout(function () {
        ins.classList.remove('is-gen');
        title.style.opacity = '';
        typeText(title, c.story.title, function () {
          if (line) left.appendChild(line);
          if (narr) left.appendChild(narr);
          bot.say({ key: 'insight', step: T('ic_insight'), gen: 'ic_bot_insight', tip: c.why.insight, pose: 'talk', queue: true });
          buildMake(make, foot);
          var mr = make.getBoundingClientRect(), by = Math.min(foot.getBoundingClientRect().bottom - window.innerHeight + 16, mr.top - 70);
          if (by > 8 && window.innerWidth > 900) shell.scrollTo({ top: shell.scrollTop + by, behavior: REDUCE ? 'auto' : 'smooth' });
          bot.say({ key: 'ship', step: T('ic_content'), gen: 'ic_bot_ship', tip: c.why.ship, pose: 'point', queue: true });
        });
      }, REDUCE ? 0 : 1100);
    }
    function typeText(node, text, done) {
      if (REDUCE) { node.textContent = text; done(); return; }
      node.textContent = '';
      var caret = el('span', 'ic-caret');
      var tn = document.createTextNode('');
      node.appendChild(tn); node.appendChild(caret);
      var i = 0, step = Math.max(1, Math.round(text.length / 45));
      (function tick() {
        i = Math.min(text.length, i + step);
        tn.nodeValue = text.slice(0, i);
        if (i < text.length) setTimeout(tick, 22);
        else { setTimeout(function () { caret.remove(); }, 400); done(); }
      })();
    }
    function buildMake(make, foot) {
      var c = sc().chains[S.chain];
      var ex = el('div', 'ic-exprs');
      ex.appendChild(el('h4', 'ic-col-h', T('ic_expressions')));
      /* three ads per funnel stage keep the choice simple */
      var keep = [], per = { TOFU: 0, MOFU: 0, BOFU: 0 };
      c.exprs.forEach(function (x, i) { if (per[x.stage] < 3) { per[x.stage]++; keep.push(i); } });
      var tabs = el('div', 'ic-xtabs');
      tabs.setAttribute('role', 'tablist');
      S.xstage = 'TOFU';
      STAGES.forEach(function (st) {
        var t = el('button', 'ic-xtab');
        t.type = 'button';
        t.setAttribute('role', 'tab');
        t.setAttribute('data-st', st);
        t.setAttribute('aria-selected', st === S.xstage ? 'true' : 'false');
        t.appendChild(el('b', '', st));
        t.appendChild(el('span', '', stageWord(st)));
        t.title = stageWord(st);
        if (!per[st]) t.disabled = true;
        t.addEventListener('click', function () {
          S.xstage = st;
          tabs.querySelectorAll('.ic-xtab').forEach(function (n) { n.setAttribute('aria-selected', n === t ? 'true' : 'false'); });
          exprsEl.querySelectorAll('.ic-expr').forEach(function (n) { n.hidden = n.getAttribute('data-st') !== st; });
          exprsEl.scrollTop = 0; exprsEl.scrollLeft = 0;
        });
        tabs.appendChild(t);
      });
      ex.appendChild(tabs);
      exprsEl = el('div', 'ic-xl');
      c.exprs.forEach(function (x, i) {
        if (keep.indexOf(i) < 0) return;
        var b = el('button', 'ic-expr');
        b.type = 'button';
        b.setAttribute('data-x', i);
        b.setAttribute('data-st', x.stage);
        b.hidden = x.stage !== S.xstage;
        var th = el('span', 'ic-xthumb');
        th.appendChild(img(IMG + 'c/' + x.img + '.webp', '', true));
        b.appendChild(th);
        var body = el('span', 'ic-xbody');
        var st = el('span', 'ic-stg');
        st.appendChild(el('b', '', x.stage));
        st.appendChild(document.createTextNode(stageWord(x.stage)));
        body.appendChild(st);
        var hh = el('span', 'ic-xh', x.text); hh.setAttribute('translate', 'no');
        body.appendChild(hh);
        body.appendChild(el('span', 'ic-xp'));
        b.appendChild(body);
        var g = el('span', 'ic-grip'); g.innerHTML = GRIP; g.setAttribute('aria-hidden', 'true');
        b.appendChild(g);
        exprsEl.appendChild(b);
      });
      ex.appendChild(exprsEl);
      var dk = el('div', 'ic-dock');
      dk.appendChild(el('h4', 'ic-col-h', T('ic_channels')));
      dock = el('div', 'ic-slots');
      CHANNELS.forEach(function (ch) {
        var s = el('button', 'ic-slot');
        s.type = 'button';
        s.setAttribute('data-ch', ch.id);
        var sh = el('span', 'ic-sh');
        sh.innerHTML = ICON[ch.id];
        var nm = el('span', '', chName(ch)); if (!ch.key) nm.setAttribute('translate', 'no');
        sh.appendChild(nm);
        s.appendChild(sh);
        s.appendChild(el('span', 'ic-empty', T('ic_drop')));
        dock.appendChild(s);
      });
      dk.appendChild(dock);
      make.appendChild(ex); make.appendChild(dk);
      foot.appendChild(el('p', 'ic-hint', T('ic_hint_ship')));
      var acts = el('div', 'ic-foot-acts');
      var auto = el('button', 'ic-ghost ic-auto', T('ic_autofill'));
      auto.type = 'button';
      auto.addEventListener('click', function () {
        /* awareness in the organic calendar, consideration in the creator brief, conversion in paid media and the SEO article */
        var plan = { social: 'TOFU', creator: 'MOFU', paid: 'BOFU', seo: 'BOFU' }, used = {};
        CHANNELS.forEach(function (ch) {
          if (S.ship[ch.id] != null) { used[S.ship[ch.id]] = 1; return; }
          var pool = keep.filter(function (k) { return c.exprs[k].stage === plan[ch.id]; });
          if (!pool.length) pool = keep;
          var k = pool.filter(function (x) { return !used[x]; })[0];
          if (k == null) k = pool[0];
          used[k] = 1;
          place(k, ch.id, dock.querySelector('.ic-slot[data-ch="' + ch.id + '"]'), true);
        });
        track('game_autofill', { 'case': sc().id });
      });
      acts.appendChild(auto);
      cta = el('button', 'ic-cta');
      cta.type = 'button';
      cta.disabled = true;
      cta.innerHTML = '<span></span>' + ARROW;
      cta.firstChild.textContent = T('ic_launch');
      cta.addEventListener('click', function () { step(4); S.view = 'chain'; render(); scrollStageIntoView(); });
      acts.appendChild(cta);
      foot.appendChild(acts);
      bindMake();
    }
    /* by position, so nothing lying over a channel can swallow a drop */
    function slotAt(x, y) {
      return [].filter.call(dock.querySelectorAll('.ic-slot'), function (n) {
        var r = n.getBoundingClientRect(); return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
      })[0] || null;
    }
    /* while something is dragged: the helper steps aside, and the page scrolls when the pointer nears the top or bottom edge */
    var edge = { y: 0, id: 0, fn: null };
    function dragOn(y, fn) {
      edge.y = y; edge.fn = fn; layer.classList.add('is-drag');
      if (!edge.id) edge.id = requestAnimationFrame(edgeTick);
    }
    function edgeTick() {
      var z = 70, h = window.innerHeight, d = edge.y < z ? edge.y - z : (edge.y > h - z ? edge.y - h + z : 0), t = shell.scrollTop;
      if (d) { shell.scrollTop += d / 5; if (shell.scrollTop !== t && edge.fn) edge.fn(); }
      edge.id = requestAnimationFrame(edgeTick);
    }
    function dragOff() { cancelAnimationFrame(edge.id); edge.id = 0; edge.fn = null; layer.classList.remove('is-drag'); }
    var xdrag = null;
    function bindMake() {
      exprsEl.addEventListener('pointerdown', function (e) {
        var card = e.target.closest('.ic-expr');
        if (!card || e.button > 0) return;
        var onGrip = !!e.target.closest('.ic-grip');
        if (e.pointerType !== 'mouse' && !onGrip) return;
        if (onGrip) e.preventDefault();
        xdrag = { i: +card.getAttribute('data-x'), x0: e.clientX, y0: e.clientY, moved: false, card: card, pid: e.pointerId };
        follow(e.pointerId, moveAd, end, dropAd);
      });
      exprsEl.addEventListener('dragstart', function (e) { e.preventDefault(); });
      function moveAd(e) {
        if (!xdrag) return;
        if (!xdrag.moved) {
          if (Math.abs(e.clientX - xdrag.x0) + Math.abs(e.clientY - xdrag.y0) < 7) return;
          xdrag.moved = true;
          try { exprsEl.setPointerCapture(xdrag.pid); } catch (err) {}
          var x = sc().chains[S.chain].exprs[xdrag.i];
          var g = el('div', 'ic-ghost-drag');
          g.appendChild(img(IMG + 'c/' + x.img + '.webp'));
          g.appendChild(el('span', '', x.text));
          layer.appendChild(g);
          xdrag.ghost = g;
          xdrag.card.classList.add('is-lifted');
          dock.parentNode.parentNode.classList.add('ic-ready');
        }
        xdrag.ghost.style.left = e.clientX + 'px';
        xdrag.ghost.style.top = e.clientY + 'px';
        var px = e.clientX, py = e.clientY;
        function aim() { var over = slotAt(px, py); dock.querySelectorAll('.ic-slot').forEach(function (n) { n.classList.toggle('is-target', n === over); }); }
        aim(); dragOn(py, aim);
      }
      function end(e) {
        if (!xdrag) return;
        var d = xdrag; xdrag = null; dragOff();
        dock.parentNode.parentNode.classList.remove('ic-ready');
        if (!d.moved) return;
        justDragged = true; setTimeout(function () { justDragged = false; }, 60);
        d.ghost && d.ghost.remove();
        d.card.classList.remove('is-lifted');
        var over = slotAt(e.clientX, e.clientY);
        dock.querySelectorAll('.ic-slot').forEach(function (n) { n.classList.remove('is-target'); });
        if (over) place(d.i, over.getAttribute('data-ch'), over);
      }
      function dropAd() {
        dragOff();
        if (xdrag) { xdrag.ghost && xdrag.ghost.remove(); xdrag.card.classList.remove('is-lifted'); xdrag = null; }
        dock.parentNode.parentNode.classList.remove('ic-ready');
      }
      exprsEl.addEventListener('click', function (e) {
        if (justDragged) return;
        var card = e.target.closest('.ic-expr');
        if (!card) return;
        var i = +card.getAttribute('data-x');
        S.sel = S.sel === i ? -1 : i;
        exprsEl.querySelectorAll('.ic-expr').forEach(function (n) { n.classList.toggle('is-active', +n.getAttribute('data-x') === S.sel); });
        dock.parentNode.parentNode.classList.toggle('ic-ready', S.sel > -1);
      });
      dock.addEventListener('click', function (e) {
        var s = e.target.closest('.ic-slot');
        if (!s) return;
        var ch = s.getAttribute('data-ch');
        if (S.sel > -1) {
          place(S.sel, ch, s);
          S.sel = -1;
          exprsEl.querySelectorAll('.ic-expr').forEach(function (n) { n.classList.remove('is-active'); });
          dock.parentNode.parentNode.classList.remove('ic-ready');
          return;
        }
          if (S.ship[ch] != null) openPreview(ch);
        else {
          var free = exprsEl.querySelector('.ic-expr');
          toast(T('ic_hint_ship'));
          if (free) free.focus();
        }
      });
    }
    function place(i, ch, slotEl, auto) {
      S.ship[ch] = i;
      var c = sc().chains[S.chain], x = c.exprs[i];
      slotEl.innerHTML = '';
      var sh = el('span', 'ic-sh');
      sh.innerHTML = ICON[ch];
      var meta = byId(CHANNELS, ch);
      var nm = el('span', '', chName(meta)); if (!meta.key) nm.setAttribute('translate', 'no');
      sh.appendChild(nm);
      var st = el('span', 'ic-stg'); st.appendChild(el('b', '', x.stage)); sh.appendChild(st);
      slotEl.appendChild(sh);
      slotEl.appendChild(preview(ch, c, x));
      slotEl.classList.add('is-full');
      slotEl.classList.remove('is-pop'); void slotEl.offsetWidth; slotEl.classList.add('is-pop');
      var r = slotEl.getBoundingClientRect(); sparks(r.left + r.width / 2, r.top + 24);
      exprsEl.querySelectorAll('.ic-expr').forEach(function (n) {
        var k = +n.getAttribute('data-x'), xp = n.querySelector('.ic-xp');
        xp.innerHTML = '';
        Object.keys(S.ship).forEach(function (cid) { if (S.ship[cid] === k) xp.insertAdjacentHTML('beforeend', ICON[cid]); });
      });
      var n = Object.keys(S.ship).length;
      cta.disabled = false;
      if (n >= CHANNELS.length) { cta.firstChild.textContent = T('ic_all_filled') + ' · ' + T('ic_launch'); cta.classList.add('is-glow'); }
      if (!auto) track('game_ship', { location: ch, 'case': sc().id, stage: x.stage });
    }
    function article(c, x) {
      var s = sc(), art = c.article, a = angle(c.a), p = persona(c.p), t = pain(c.t);
      var ar = el('article', 'ar');
      ar.setAttribute('translate', 'no');
      var words = [art.intro, art.close].concat(art.sections.map(function (q) { return q.h + ' ' + (q.p || ''); })).join(' ').split(/\s+/).length;
      var top = el('div', 'ar-top');
      top.appendChild(el('span', 'ar-k', T('ic_article_draft')));
      var kw = el('span', 'ar-kw', T('ic_kw') + ': '); kw.appendChild(el('b', '', art.kw)); top.appendChild(kw);
      if (art.sections[0].p) top.appendChild(el('span', 'ar-rt', T('ic_min_read').replace('{n}', Math.max(2, Math.ceil(words / 200)))));
      ar.appendChild(top);
      var head = el('div', 'ar-head'), ht = el('div');
      ht.appendChild(el('h3', 'ar-h1', art.title));
      ht.appendChild(el('p', 'ar-desc', art.desc));
      var hero = el('div', 'ar-hero'); hero.appendChild(img(IMG + 'c/' + x.img + '.webp'));
      head.appendChild(ht); head.appendChild(hero);
      ar.appendChild(head);
      ar.appendChild(el('p', '', art.intro));
      art.sections.forEach(function (q, i) {
        ar.appendChild(el('h4', '', q.h));
        if (q.p) ar.appendChild(el('p', '', q.p));   /* other languages show the outline: translated title, intro, headings and close */
        if (i === 1) ar.appendChild(el('blockquote', 'ar-q', c.story.line || c.story.title));
      });
      var cta = el('div', 'ar-cta');
      cta.appendChild(el('p', '', art.close));
      var bx = c.exprs.filter(function (q) { return q.stage === 'BOFU' && q.cta; })[0] || c.exprs.filter(function (q) { return q.cta; })[0];
      cta.appendChild(el('span', 'ar-btn', (bx && bx.cta) || c.cta || T('ic_learn')));
      ar.appendChild(cta);
      var from = el('div', 'ar-from');
      from.appendChild(el('em', '', T('ic_built_from')));
      [plabel(p), t.text, a.name, c.story.title].forEach(function (v) { from.appendChild(el('span', '', v)); });
      ar.appendChild(from);
      ar.appendChild(el('p', 'ar-note', T('ic_article_note').split('{client}').join(s.client)));
      return ar;
    }
    /* ---------- 4. the four channel widgets: organic calendar, paid campaign, creator brief, SEO article ----------
       Collapsed they sit in the dock slots; clicked they open full size. Every line of copy comes from the case's
       insight chain (persona, pain point, angle, story, creatives, article); metrics are a labelled illustration. */
    function hashN(str) { var h = 7; for (var i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) % 100003; return h; }
    function nf(n, d) { try { return Number(n).toLocaleString(document.documentElement.lang || 'en', { maximumFractionDigits: d || 0, minimumFractionDigits: d || 0 }); } catch (e) { return String(n); } }
    function money(n, d) { return L === 'zh' ? '¥' + nf(n * 6.7073, d == null ? 2 : d) : '$' + nf(n, d == null ? 2 : d); }
    function paidNums(c, x) {
      var h = hashN(sc().id + (c.story && c.story.title || '') + x.text), r = function (a, b) { h = (h * 9301 + 49297) % 233280; return a + (b - a) * (h / 233280); };
      var bofu = x.stage === 'BOFU', tofu = x.stage === 'TOFU';
      var impr = Math.round(r(180, 320)) * 1000, ctr = r(tofu ? 1.6 : 2.2, tofu ? 2.4 : 3.4), clicks = Math.round(impr * ctr / 100);
      var cr = r(bofu ? 4.8 : 3.2, bofu ? 7.2 : 5.1), conv = Math.round(clicks * cr / 100), cpc = r(0.32, 0.58), spend = clicks * cpc;
      return { impr: impr, clicks: clicks, conv: conv, ctr: ctr, cr: cr, cpc: cpc, cpa: spend / Math.max(1, conv), budget: Math.round(spend / 14 / 5) * 5, score: Math.round(r(78, 94)) };
    }
    function chainExprs(c, first) {
      var list = [first];
      c.exprs.forEach(function (q) { if (q !== first && list.length < 14) list.push(q); });
      while (list.length < 14) list.push(list[list.length % Math.max(1, c.exprs.length)] || first);
      return list;
    }
    var PLATS = ['Instagram', 'TikTok', 'Facebook', 'LinkedIn', 'YouTube'];
    function dayNames() { var d = (T('ic_days') || 'Mon,Tue,Wed,Thu,Fri,Sat,Sun').split(','); return d.length === 7 ? d : 'Mon,Tue,Wed,Thu,Fri,Sat,Sun'.split(','); }
    var CREATOR_VIDS = ['creator-cafe', 'creator-unbox', 'creator-street'];
    function creatorVideo(cls) {
      var key = CREATOR_VIDS[S.sc % CREATOR_VIDS.length];
      var v = document.createElement('video');
      v.className = cls || '';
      v.muted = true; v.loop = true; v.playsInline = true;
      v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.setAttribute('preload', 'metadata');
      v.poster = IMG + 'v/' + key + '.webp';
      v.src = IMG + 'v/' + key + '.mp4';
      v.setAttribute('aria-hidden', 'true');
      /* plays muted only while it is on screen */
      if (!REDUCE && 'IntersectionObserver' in window) {
        var vo = new IntersectionObserver(function (en) {
          en.forEach(function (e) {
            if (!v.isConnected) { vo.disconnect(); return; }
            if (e.isIntersecting) { var pr = v.play(); if (pr && pr.catch) pr.catch(function () {}); } else v.pause();
          });
        }, { threshold: 0.25 });
        vo.observe(v);
      }
      return v;
    }
    function chip(text, cls) { return el('span', 'wg-chip' + (cls ? ' ' + cls : ''), text); }
    function row(label, value, cls) {
      var r = el('div', 'wg-row' + (cls ? ' ' + cls : ''));
      r.appendChild(el('dt', '', label));
      var d = el('dd'); if (typeof value === 'string') d.textContent = value; else d.appendChild(value);
      r.appendChild(d);
      return r;
    }
    function slugify(t) { return String(t || '').toLowerCase().replace(/[^a-z0-9À-￿]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 48) || 'article'; }
    function seoTags(c) {
      var s = sc(), art = c.article, a = angle(c.a), tags = [];
      [art.kw, c.pillar, s.client, (a && a.name || '').split(/[—–:-]/)[0]].forEach(function (t) { t = String(t || '').trim(); if (t && tags.indexOf(t) < 0 && t.length < 40) tags.push(t); });
      return tags.slice(0, 4);
    }

    function preview(ch, c, x, full) {
      var s = sc(), w = el('div', 'wg wg-' + ch + (full ? ' is-full' : ''));
      w.setAttribute('translate', 'no');
      if (ch === 'social') {
        var days = dayNames(), list = chainExprs(c, x);
        var hd = el('div', 'wg-hd');
        hd.appendChild(el('b', '', full ? T('ic_cal_title') : T('ic_cal_week').replace('{n}', '1')));
        hd.appendChild(chip(T('ic_cal_posts').replace('{n}', full ? 10 : 5), 'is-mint'));
        w.appendChild(hd);
        if (full) w.appendChild(el('p', 'wg-sub', T('ic_cal_sub')));
        var weeks = full ? 2 : 1, post = [0, 2, 3, 4, 6, 0, 1, 3, 5, 6];
        for (var wk = 0; wk < weeks; wk++) {
          if (full) w.appendChild(el('p', 'wg-wk', T('ic_cal_week').replace('{n}', wk + 1)));
          var grid = el('div', 'wg-cal');
          for (var d = 0; d < 7; d++) {
            var cell = el('div', 'wg-day');
            cell.appendChild(el('span', 'wg-dn', days[d]));
            var idx = wk * 5 + post.slice(wk * 5, wk * 5 + 5).indexOf(d);
            if (post.slice(wk * 5, wk * 5 + 5).indexOf(d) > -1) {
              var q = list[idx] || x;
              cell.classList.add('has-post');
              var th = el('span', 'wg-th'); th.appendChild(img(IMG + 'c/' + q.img + '.webp', '', true)); cell.appendChild(th);
              cell.appendChild(el('span', 'wg-pl', PLATS[(idx + d) % 4]));
              if (full) {
                cell.appendChild(el('span', 'wg-cap', q.text));
                var st = el('span', 'wg-stg'); st.appendChild(el('b', '', q.stage)); cell.appendChild(st);
                cell.appendChild(el('span', 'wg-time', ['09:00', '12:30', '18:00', '20:15'][(idx + d) % 4]));
              }
            }
            grid.appendChild(cell);
          }
          w.appendChild(grid);
        }
        var ft = el('div', 'wg-ft');
        ft.appendChild(el('span', '', T('ic_cal_pillar') + ': '));
        ft.lastChild.appendChild(el('b', '', c.pillar || c.caption));
        w.appendChild(ft);
      } else if (ch === 'paid') {
        var m = paidNums(c, x);
        var hd2 = el('div', 'wg-hd');
        var nm = el('b', '', s.client + ' · ' + (c.pillar || stageWord(x.stage)));
        hd2.appendChild(nm);
        var live = chip(T('ic_paid_active'), 'is-live'); live.insertBefore(el('i'), live.firstChild);
        hd2.appendChild(live);
        w.appendChild(hd2);
        if (full) w.appendChild(el('p', 'wg-sub', T('ic_paid_sub')));
        var kp = el('div', 'wg-kpis');
        [['ic_m_ctr', nf(m.ctr, 1) + '%'], ['ic_m_cr', nf(m.cr, 1) + '%'], ['ic_m_cpa', money(m.cpa)]].concat(full ? [['ic_m_cpc', money(m.cpc)], ['ic_m_budget', money(m.budget, 0)], ['ic_prescore', m.score + '/100']] : []).forEach(function (k) {
          var t = el('div', 'wg-kpi'); t.appendChild(el('small', '', T(k[0]))); t.appendChild(el('b', '', k[1])); kp.appendChild(t);
        });
        w.appendChild(kp);
        var fn = el('div', 'wg-fun');
        [['ic_m_impr', m.impr, 100], ['ic_m_clicks', m.clicks, 62], ['ic_m_conv', m.conv, 30]].forEach(function (f, i) {
          var b = el('div', 'wg-fbar'); b.style.setProperty('--w', f[2] + '%'); b.style.setProperty('--i', i);
          b.appendChild(el('span', '', T(f[0])));
          b.appendChild(el('b', '', nf(f[1])));
          fn.appendChild(b);
        });
        w.appendChild(fn);
        if (full) {
          w.appendChild(el('p', 'wg-wk', T('ic_adsets')));
          var tb = el('div', 'wg-sets');
          STAGES.forEach(function (st, i) {
            var q = c.exprs.filter(function (e) { return e.stage === st; })[0] || x, mm = paidNums(c, q);
            var r = el('div', 'wg-set');
            var th2 = el('span', 'wg-th'); th2.appendChild(img(IMG + 'c/' + q.img + '.webp', '', true)); r.appendChild(th2);
            var tx = el('div', 'wg-set-t');
            var sg = el('span', 'wg-stg'); sg.appendChild(el('b', '', st)); sg.appendChild(document.createTextNode(' ' + stageWord(st))); tx.appendChild(sg);
            tx.appendChild(el('span', 'wg-set-h', q.text));
            r.appendChild(tx);
            [['ic_m_ctr', nf(mm.ctr, 1) + '%'], ['ic_m_cpa', money(mm.cpa)], ['ic_prescore', String(mm.score)]].forEach(function (k) { var v = el('span', 'wg-set-m'); v.appendChild(el('small', '', T(k[0]))); v.appendChild(el('b', '', k[1])); r.appendChild(v); });
            tb.appendChild(r);
          });
          w.appendChild(tb);
        } else {
          var ad = el('div', 'wg-ad'); var th3 = el('span', 'wg-th'); th3.appendChild(img(IMG + 'c/' + x.img + '.webp', '', true)); ad.appendChild(th3);
          ad.appendChild(el('span', 'wg-ad-t', x.text)); w.appendChild(ad);
        }
        w.appendChild(el('p', 'wg-note', T('ic_illus')));
      } else if (ch === 'creator') {
        var p = persona(c.p), t = pain(c.t), a = angle(c.a);
        var hd3 = el('div', 'wg-hd');
        hd3.appendChild(el('b', '', T('ic_brief_title')));
        hd3.appendChild(chip(s.client, 'is-mint'));
        w.appendChild(hd3);
        var body = el('div', 'wg-brief');
        var ph = el('div', 'wg-phone'); ph.appendChild(creatorVideo('wg-vid'));
        var cap = el('span', 'wg-phone-cap', x.text); ph.appendChild(cap);
        body.appendChild(ph);
        var dl = el('dl', 'wg-dl');
        if (full) {
          dl.appendChild(row(T('ic_brief_obj'), stageWord(x.stage) + ' · ' + (c.pillar || '')));
          dl.appendChild(row(T('ic_brief_aud'), plabel(p)));
          dl.appendChild(row(T('ic_brief_tension'), t.text));
          dl.appendChild(row(T('ic_brief_angle'), a.name));
        }
        dl.appendChild(row(T('ic_brief_msg'), (c.story && (c.story.narr || c.story.line || c.story.title)) || c.caption, 'is-msg'));
        dl.appendChild(row(T('ic_brief_hook'), '“' + x.text + '”'));
        dl.appendChild(row(T('ic_brief_deliv'), T('ic_brief_deliv_v')));
        if (full) {
          dl.appendChild(row(T('ic_brief_do'), T('ic_brief_do_v'), 'is-do'));
          dl.appendChild(row(T('ic_brief_dont'), T('ic_brief_dont_v'), 'is-dont'));
          dl.appendChild(row(T('ic_brief_kpi'), T('ic_brief_kpi_v')));
          var refs = el('div', 'wg-refs');
          c.exprs.filter(function (q) { return q !== x; }).slice(0, 3).forEach(function (q) { var r2 = el('span', 'wg-th'); r2.appendChild(img(IMG + 'c/' + q.img + '.webp', '', true)); refs.appendChild(r2); });
          dl.appendChild(row(T('ic_brief_ref'), refs));
        }
        body.appendChild(dl);
        w.appendChild(body);
      } else {
        var art = c.article, slug = slugify(art.kw || art.title);
        var hd4 = el('div', 'wg-hd');
        hd4.appendChild(el('b', '', T('ic_article_draft')));
        hd4.appendChild(chip(T('ic_seo_score') + ' 92', 'is-mint'));
        w.appendChild(hd4);
        var serp = el('div', 'wg-serp');
        if (full) serp.appendChild(el('p', 'wg-wk', T('ic_seo_serp')));
        var url = el('span', 'wg-url'); url.appendChild(el('i', '', (s.client || '?').charAt(0)));
        url.appendChild(document.createTextNode(s.client + ' › blog › ' + slug)); serp.appendChild(url);
        serp.appendChild(el('span', 'wg-st', art.title));
        serp.appendChild(el('span', 'wg-sd', art.desc));
        w.appendChild(serp);
        var tg = el('div', 'wg-tags');
        seoTags(c).forEach(function (t2, i) { tg.appendChild(chip('#' + t2, i ? '' : 'is-kw')); });
        w.appendChild(tg);
        var chk = el('div', 'wg-checks');
        [[T('ic_kw'), art.kw], [T('ic_seo_links'), String(Math.min(6, art.sections.length + 2))], [T('ic_seo_back'), full ? T('ic_seo_back_v') : '3'], [T('ic_seo_schema'), 'Article · FAQ']].forEach(function (k) {
          var r3 = el('span', 'wg-chk'); r3.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
          r3.appendChild(el('small', '', k[0])); r3.appendChild(el('b', '', k[1])); chk.appendChild(r3);
        });
        w.appendChild(chk);
        if (!full) w.appendChild(el('span', 'wg-more', T('ic_read_article') + ' →'));
      }
      return w;
    }
    function openPreview(ch) {
      var c = sc().chains[S.chain], x = c.exprs[S.ship[ch]];
      var m = el('div', 'ic-modal');
      m.setAttribute('role', 'dialog');
      m.setAttribute('aria-modal', 'true');
      var card = el('div', 'ic-modal-card is-wide is-' + ch);
      var close = el('button', 'ic-modal-x');
      close.type = 'button';
      close.setAttribute('aria-label', T('ic_close'));
      close.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
      card.appendChild(close);
      card.appendChild(preview(ch, c, x, true));
      if (ch === 'seo') card.appendChild(article(c, x));
      m.appendChild(card);
      function shut() { m.remove(); document.removeEventListener('keydown', esc, true); var s = dock && dock.querySelector('[data-ch="' + ch + '"]'); if (s) s.focus(); }
      function esc(e) { if (e.key === 'Escape') { e.stopPropagation(); shut(); } }
      m.addEventListener('click', function (e) { if (e.target === m || e.target.closest('.ic-modal-x')) shut(); });
      document.addEventListener('keydown', esc, true);
      layer.appendChild(m);
      close.focus();
      track('game_preview', { location: ch, 'case': sc().id });
    }

    /* ---------- 5. results: the campaign goes live, the achievement, the real case study, then what next ---------- */
    var fx = { timers: [], raf: 0 };
    function later(fn, ms) { fx.timers.push(setTimeout(fn, ms)); }
    function stopFx() {
      fx.timers.forEach(clearTimeout); fx.timers = [];
      if (fx.raf) cancelAnimationFrame(fx.raf); fx.raf = 0;
    }
    function fmtTime(ms) {
      var s = Math.max(1, Math.round(ms / 1000)), m = Math.floor(s / 60);
      s = s % 60;
      return (m ? T('ic_t_min').replace('{n}', m) + ' ' : '') + (s || !m ? T('ic_t_sec').replace('{n}', s) : '');
    }
    var SVG_HEART = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20s-7-4.4-9.2-8.6C1.3 8.4 3 5 6.4 5c2 0 3.3 1.1 4.1 2.4h3C14.3 6.1 15.6 5 17.6 5 21 5 22.7 8.4 21.2 11.4 19 15.6 12 20 12 20z"/></svg>';
    var SVG_TALK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v11H9l-5 4z"/></svg>';
    var SVG_LEAD = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7z"/></svg>';
    var SVG_EYE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>';
    var SVG_CHECK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
    var SVG_LOCK = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 018 0v3"/></svg>';
    var SVG_CAL = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>';
    var TIERS = [['TOFU', 'ic_m_reach', SVG_EYE], ['MOFU', 'ic_m_eng', SVG_HEART], ['BOFU', 'ic_m_leads', SVG_LEAD]];

    function viewChain() {
      stopFx();
      setStep(5);
      var s = sc(), c = s.chains[S.chain];
      var dm = doneMap();
      var prev = dm[S.chain], fresh = !prev;
      var ms = prev && prev.ms ? prev.ms : (S.t0 ? Date.now() - S.t0 : 0);
      dm[S.chain] = { first: prev ? prev.first : S.tries === 1, ship: JSON.parse(JSON.stringify(S.ship)), ms: ms };
      S.t0 = 0;
      var ship = dm[S.chain].ship;
      if (fresh) track('game_complete', { 'case': s.id, seconds: Math.round(ms / 1000), first_try: dm[S.chain].first ? 'yes' : 'no', channels: Object.keys(ship).length });
      renderBrands();

      /* which shipped pieces feed which funnel stage */
      var feeds = { TOFU: [], MOFU: [], BOFU: [] };
      CHANNELS.forEach(function (ch) { var k = ship[ch.id]; if (k != null && c.exprs[k]) feeds[c.exprs[k].stage].push(ch); });
      var nCh = Object.keys(ship).length, seo = ship.seo != null;
      var full = feeds.TOFU.length && feeds.MOFU.length && feeds.BOFU.length;

      var wrap = el('div', 'ic-res');

      /* -- A. the simulation -- */
      var sim = el('section', 'ic-sim');
      var sh = el('div', 'ic-sim-hd');
      var live = el('p', 'ic-live'); live.appendChild(el('i')); live.appendChild(document.createTextNode(T('ic_live')));
      sh.appendChild(live);
      var tools = el('div', 'ic-sim-tools');
      var skip = el('button', 'ic-text-link ic-sim-skip', T('ic_skip_anim')); skip.type = 'button';
      var replay = el('button', 'ic-text-link ic-sim-replay', '↻ ' + T('ic_replay')); replay.type = 'button';
      tools.appendChild(skip); tools.appendChild(replay);
      sh.appendChild(tools);
      sim.appendChild(sh);
      sim.appendChild(el('h3', 'ic-res-h', T('ic_res_h')));

      var simBoard = el('div', 'ic-sim-board');
      var srcs = el('div', 'ic-sim-src');
      CHANNELS.forEach(function (ch) {
        var k = ship[ch.id], on = k != null && c.exprs[k];
        var b = el('div', 'ic-src' + (on ? ' on' : ''));
        b.setAttribute('data-ch', ch.id);
        if (on) b.setAttribute('data-st', c.exprs[k].stage);
        var th = el('span', 'ic-src-th');
        if (on) th.appendChild(img(IMG + 'c/' + c.exprs[k].img + '.webp'));
        th.insertAdjacentHTML('beforeend', ICON[ch.id]);
        b.appendChild(th);
        var t = el('span', 'ic-src-t');
        t.appendChild(el('b', '', chName(ch)));
        t.appendChild(el('i', '', on ? c.exprs[k].stage : '—'));
        b.appendChild(t);
        srcs.appendChild(b);
      });
      simBoard.appendChild(srcs);

      var fun = el('div', 'ic-fun');
      var prevLvl = 1;
      TIERS.forEach(function (tr, i) {
        var st = tr[0], f = feeds[st], n = f.length;
        var lvl = n ? Math.min(1, 0.64 + 0.12 * (n - 1)) : (prevLvl > 0.3 ? 0.16 : 0.05);
        prevLvl = lvl;
        var row = el('div', 'ic-tier' + (n ? ' is-live' : ' is-off'));
        row.setAttribute('data-st', st);
        row.style.setProperty('--lvl', lvl.toFixed(2));
        row.style.setProperty('--i', i);
        var band = el('div', 'ic-band');
        band.appendChild(el('span', 'ic-band-fill'));
        var lab = el('div', 'ic-band-l');
        var ico = el('span', 'ic-band-i'); ico.innerHTML = tr[2]; lab.appendChild(ico);
        var tx = el('span', 'ic-band-tx');
        tx.appendChild(el('em', '', st + ' · ' + stageWord(st)));
        tx.appendChild(el('b', '', T(tr[1])));
        var inStudy = !s.stages || s.stages.indexOf(st) > -1;
        tx.appendChild(el('small', '', n ? T('ic_from').replace('{list}', f.map(chName).join(', ')) : (inStudy ? T('ic_no_stage').replace('{stage}', st) : T('ic_not_in_study'))));
        lab.appendChild(tx);
        band.appendChild(lab);
        band.appendChild(el('span', 'ic-band-fx'));
        var up = el('span', 'ic-band-up'); up.innerHTML = n ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 17l6-6 4 4 6-7"/><path d="M15 8h5v5"/></svg>' : '';
        band.appendChild(up);
        row.appendChild(band);
        fun.appendChild(row);
      });
      simBoard.appendChild(fun);

      /* joint performance and attribution across the four channels (illustration), with the search curve beside it */
      var seoCard = el('div', 'ic-seo-card ic-attr' + (nCh ? ' is-live' : ' is-off'));
      var al = el('div', 'ic-attr-l');
      var sk = el('p', 'ic-seo-k'); sk.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 3v9l7 5"/></svg>'; sk.appendChild(document.createTextNode(T('ic_attr_h')));
      al.appendChild(sk);
      var AW = { social: 22, paid: 38, creator: 22, seo: 18 }, tot = 0;
      CHANNELS.forEach(function (ch) { if (ship[ch.id] != null) tot += AW[ch.id]; });
      var abar = el('div', 'ic-attr-bar'), alg = el('div', 'ic-attr-lg');
      CHANNELS.forEach(function (ch, i) {
        var on = ship[ch.id] != null, pct = on && tot ? Math.round(AW[ch.id] / tot * 100) : 0;
        if (on) { var seg = el('span', 'ic-attr-seg c-' + ch.id); seg.style.setProperty('--w', pct + '%'); seg.style.setProperty('--i', i); seg.title = chName(ch) + ' ' + pct + '%'; abar.appendChild(seg); }
        var li = el('span', 'ic-attr-li c-' + ch.id + (on ? '' : ' is-off'));
        li.appendChild(el('i')); li.appendChild(el('b', '', chName(ch))); li.appendChild(el('em', '', on ? pct + '%' : '—'));
        li.appendChild(el('small', '', T('ic_role_' + ch.id)));
        alg.appendChild(li);
      });
      al.appendChild(abar); al.appendChild(alg);
      al.appendChild(el('small', 'ic-attr-note', T('ic_attr_s')));
      seoCard.appendChild(al);
      var ar2 = el('div', 'ic-attr-r');
      var chart = document.createElementNS(NS, 'svg');
      chart.setAttribute('viewBox', '0 0 200 90');
      chart.setAttribute('class', 'ic-seo-chart');
      chart.setAttribute('aria-hidden', 'true');
      var line = seo ? 'M0 80 C18 79 30 74 44 70 S70 66 84 58 S112 50 126 40 S158 30 172 20 S190 10 200 6' : 'M0 80 L200 80';
      chart.innerHTML = '<defs><linearGradient id="ic-seo-g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FF934D" stop-opacity=".45"/><stop offset="1" stop-color="#FF934D" stop-opacity="0"/></linearGradient></defs>' +
        '<path class="ic-seo-grid" d="M0 30H200M0 55H200M0 80H200"/>' +
        (seo ? '<path class="ic-seo-area" d="' + line + ' L200 90 L0 90Z"/>' : '') +
        '<path class="ic-seo-line" pathLength="1" d="' + line + '"/>' +
        (seo ? '<circle class="ic-seo-dot" cx="200" cy="6" r="4"/>' : '');
      ar2.appendChild(chart);
      ar2.appendChild(el('small', '', seo ? T('ic_m_search') : T('ic_seo_off')));
      seoCard.appendChild(ar2);
      simBoard.appendChild(seoCard);
      sim.appendChild(simBoard);
      sim.appendChild(el('p', 'ic-sim-note', T('ic_sim_note')));
      wrap.appendChild(sim);

      /* -- B. the achievement -- */
      var win = el('section', 'ic-win');
      var badge = el('div', 'ic-win-badge'); badge.innerHTML = SVG_CHECK;
      win.appendChild(badge);
      var wt = el('div', 'ic-win-txt');
      wt.appendChild(el('p', 'ic-win-k', T('ic_win_k')));
      wt.appendChild(el('h3', 'ic-win-h', T('ic_win_h')));
      wt.appendChild(el('p', 'ic-win-t', T('ic_win_t').replace('{persona}', persona(c.p).name).replace('{time}', ms ? fmtTime(ms) : '—')));
      win.appendChild(wt);
      /* -- C. ToucHigh's analysis of the brand -- */
      var real = el('section', 'ic-real');
      real.style.setProperty('--cover', 'url("' + BASE + 'assets/blog/hero/case-' + s.id + '-768.webp")');
      real.appendChild(el('p', 'ic-real-k', T('ic_real_k')));
      var rh = el('h3', 'ic-real-h');
      rh.textContent = s.client;
      real.appendChild(rh);
      real.appendChild(el('p', 'ic-real-m', s.meta + ' · ' + c.pillar));
      var dl = el('ul', 'ic-dl');
      (s.delivered || []).forEach(function (d, i) {
        var li = el('li');
        li.style.setProperty('--i', i);
        var b = el('b', 'ic-count', REDUCE ? String(d[1]) : '0');
        b.setAttribute('data-n', d[1]);
        li.appendChild(b);
        li.appendChild(el('span', '', T('ic_d_' + d[0])));
        dl.appendChild(li);
      });
      real.appendChild(dl);

      var duo = el('div', 'ic-duo');
      duo.appendChild(win); duo.appendChild(real);
      wrap.appendChild(duo);

      /* -- D. what next -- */
      var next = el('section', 'ic-next');
      var nt = el('div', 'ic-next-txt');
      nt.appendChild(el('h3', '', T('ic_cta_h')));
      nt.appendChild(el('p', '', T('ic_cta_s')));
      next.appendChild(nt);
      var btns = el('div', 'ic-next-cta');
      var book = el('a', 'ic-cta ic-book ic-readfull');
      book.href = BASE + s.url;
      book.setAttribute('data-track', 'game-case-study');
      book.addEventListener('click', function () { track('game_case_study_click', { 'case': s.id }); });
      book.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 3H6a2 2 0 00-2 2v14a2 2 0 002 2h12a2 2 0 002-2V9z"/><path d="M14 3v6h6M8 13h8M8 17h5"/></svg><span></span>';
      book.lastChild.textContent = T('ic_read_full');
      btns.appendChild(book);
      var call = el('a', 'ic-ghost ic-call');
      call.href = CAL;
      call.target = '_blank'; call.rel = 'noopener';
      call.setAttribute('onclick', "return book(event,'game')");
      call.innerHTML = SVG_CAL + '<span></span>';
      call.lastChild.textContent = T('ic_book');
      var left = s.chains.filter(function (x, ci) { return !dm[ci]; }).length;
      var again = el('button', 'ic-ghost', left ? T('ic_next') : T('ic_other_ind'));
      again.type = 'button';
      again.addEventListener('click', function () {
        track('game_replay', { 'case': s.id });
        if (!left) S.sc = randomCase(S.sc);
        S.view = 'connect'; S.active = null; S.chain = -1;
        render(); scrollStageIntoView();
      });
      btns.appendChild(again);
      btns.appendChild(call);
      next.appendChild(btns);
      wrap.appendChild(next);

      swap(wrap);

      /* -- the show -- */
      var done = false;
      function count() {
        var nodes = [].slice.call(dl.querySelectorAll('.ic-count'));
        if (REDUCE) { nodes.forEach(function (b) { b.textContent = b.getAttribute('data-n'); }); return; }
        var t0 = 0, D = 1300;
        function step(t) {
          if (!t0) t0 = t;
          var k = Math.min(1, (t - t0) / D), e = 1 - Math.pow(1 - k, 3);
          nodes.forEach(function (b) { b.textContent = String(Math.round(+b.getAttribute('data-n') * e)); });
          if (k < 1) fx.raf = requestAnimationFrame(step); else fx.raf = 0;
        }
        fx.raf = requestAnimationFrame(step);
      }
      function celebrate() {
        if (done) return;
        done = true;
        sim.classList.add('is-done');
        wrap.classList.add('is-win');
        count();
        /* bring the achievement (and, when it fits, the call to action) into view */
        var box = shell, wait = 0;
        if (box) {
          var d = duo.getBoundingClientRect(), nx = next.getBoundingClientRect(), H = window.innerHeight;
          var by = Math.min(Math.max(0, nx.bottom - H + 24), Math.max(0, d.top - 84));
          if (d.top > H - 160) by = Math.max(by, d.top - Math.max(84, H * 0.16));
          if (by > 8) { box.scrollTo({ top: box.scrollTop + by, behavior: REDUCE ? 'auto' : 'smooth' }); wait = 520; }
        }
        later(function () {
          var r = badge.getBoundingClientRect();
          if (r.width && r.top > 0 && r.top < window.innerHeight) confetti(r.left + r.width / 2, r.top + r.height / 2);
        }, wait + 120);
        later(function () { var b = book.getBoundingClientRect(); if (b.width && b.top > 0 && b.top < window.innerHeight) sparks(b.left + b.width / 2, b.top + b.height / 2); }, wait + 1500);
        later(function () { bot.say({ key: 'results', step: T('ic_s5'), gen: 'ic_bot_results', always: true, pose: 'cheer' }); }, wait + 900);
      }
      function finish() {
        stopFx();
        sim.querySelectorAll('.ic-dot,.ic-pop').forEach(function (n) { n.remove(); });
        var lt = fun.querySelector('.ic-tier[data-st="BOFU"].is-live .ic-band-fx');
        if (lt) for (var k = lt.querySelectorAll('.ic-lead').length; k < 6; k++) { var l = el('span', 'ic-lead'); l.innerHTML = SVG_LEAD; lt.appendChild(l); }
        sim.classList.add('is-run');
        celebrate();
      }
      function play() {
        stopFx();
        done = false;
        sim.classList.remove('is-run', 'is-done');
        wrap.classList.remove('is-win');
        sim.querySelectorAll('.ic-dot,.ic-pop,.ic-lead').forEach(function (n) { n.remove(); });
        dl.querySelectorAll('.ic-count').forEach(function (b) { b.textContent = '0'; });
        void sim.offsetWidth;
        if (REDUCE) { later(finish, 60); return; }
        later(function () { sim.classList.add('is-run'); }, 120);
        runDots(sim, srcs, fun, feeds);
        later(celebrate, 4300);
      }
      skip.addEventListener('click', finish);
      replay.addEventListener('click', function () { play(); });
      play();
    }

    /* particles: each shipped piece sends people into its funnel stage, and the funnel passes some of them down */
    function runDots(sim, srcs, fun, feeds) {
      var tiers = [].slice.call(fun.querySelectorAll('.ic-tier'));
      var end = Date.now() + 3600;
      function box(n) { var a = n.getBoundingClientRect(), b = sim.getBoundingClientRect(); return { x: a.left - b.left, y: a.top - b.top, w: a.width, h: a.height }; }
      function dot(from, to, cls, dur) {
        var d = el('i', 'ic-dot' + (cls ? ' ' + cls : ''));
        d.style.left = from.x + 'px'; d.style.top = from.y + 'px';
        sim.appendChild(d);
        var dx = to.x - from.x, dy = to.y - from.y;
        var anim = d.animate([
          { transform: 'translate(0,0) scale(.6)', opacity: 0 },
          { transform: 'translate(' + dx * 0.15 + 'px,' + dy * 0.15 + 'px) scale(1)', opacity: 1, offset: 0.15 },
          { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(.8)', opacity: 0.9, offset: 0.92 },
          { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(.2)', opacity: 0 }
        ], { duration: dur, easing: 'cubic-bezier(.45,.05,.35,1)' });
        anim.onfinish = function () { d.remove(); };
      }
      function pop(tier, html, cls) {
        var fxEl = tier.querySelector('.ic-band-fx');
        if (!fxEl) return;
        var p = el('span', 'ic-pop' + (cls ? ' ' + cls : ''));
        p.innerHTML = html;
        p.style.setProperty('--x', (46 + Math.random() * 40).toFixed(1) + '%');
        fxEl.appendChild(p);
        later(function () { p.remove(); }, 1700);
      }
      var leads = 0;
      function tick() {
        if (Date.now() > end) return;
        srcs.querySelectorAll('.ic-src.on').forEach(function (s) {
          var st = s.getAttribute('data-st'), ti = ['TOFU', 'MOFU', 'BOFU'].indexOf(st), t = tiers[ti];
          if (!t || Math.random() < 0.35) return;
          var a = box(s), b = box(t.querySelector('.ic-band'));
          var vertical = a.y + a.h < b.y + 4;
          var from = vertical ? { x: a.x + a.w / 2, y: a.y + a.h } : { x: a.x + a.w, y: a.y + a.h / 2 };
          var to = { x: b.x + b.w * (0.18 + Math.random() * 0.64), y: b.y + b.h * (0.25 + Math.random() * 0.5) };
          dot(from, to, 'st-' + st.toLowerCase(), 750 + Math.random() * 350);
        });
        tiers.forEach(function (t, i) {
          var nxt = tiers[i + 1];
          if (!nxt || !t.classList.contains('is-live') && Math.random() < 0.7) return;
          if (Math.random() < 0.45) {
            var a = box(t.querySelector('.ic-band')), b = box(nxt.querySelector('.ic-band'));
            dot({ x: a.x + a.w * (0.3 + Math.random() * 0.4), y: a.y + a.h - 4 }, { x: b.x + b.w * (0.3 + Math.random() * 0.4), y: b.y + b.h * 0.5 }, 'is-down', 600);
          }
        });
        if (tiers[0].classList.contains('is-live') && Math.random() < 0.5) pop(tiers[0], SVG_EYE, 'is-eye');
        if (tiers[1].classList.contains('is-live') && Math.random() < 0.55) pop(tiers[1], Math.random() < 0.6 ? SVG_HEART : SVG_TALK, 'is-heart');
        if (tiers[2].classList.contains('is-live') && Math.random() < 0.4 && leads < 6) {
          leads++;
          var fxEl = tiers[2].querySelector('.ic-band-fx');
          var l = el('span', 'ic-lead'); l.innerHTML = SVG_LEAD; fxEl.appendChild(l);
        }
        later(tick, 170);
      }
      later(tick, 350);
    }
    function confetti(x, y) {
      if (REDUCE) return;
      var colors = ['#FF934D', '#FFC9A3', '#ffffff', '#F2CC5C', '#C9AEFF'];
      for (var i = 0; i < 46; i++) {
        var p = el('i', 'ic-confetti');
        var a = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.5, v = 90 + Math.random() * 190;
        p.style.left = x + 'px'; p.style.top = y + 'px';
        p.style.background = colors[i % colors.length];
        p.style.setProperty('--dx', Math.cos(a) * v + 'px');
        p.style.setProperty('--dy', Math.sin(a) * v + 'px');
        p.style.setProperty('--fall', 120 + Math.random() * 160 + 'px');
        p.style.setProperty('--rot', (Math.random() * 720 - 360) + 'deg');
        p.style.animationDelay = (Math.random() * 0.12) + 's';
        layer.appendChild(p);
        setTimeout(function (n) { return function () { n.remove(); }; }(p), 1900);
      }
    }
    function render() {
      renderBrands();
      var s = sc();
      if (!s.loaded) {
        var box = el('div', 'ic-loading');
        box.appendChild(el('span', 'ic-spin'));
        box.appendChild(el('p', '', T('ic_loading')));
        swap(box);
        loadCase(S.sc).then(function () { if (sc() === s) render(); }, function () {
          if (sc() !== s) return;
          box.innerHTML = '';
          box.appendChild(el('p', '', T('ic_load_err')));
          var rt = el('button', 'ic-ghost', T('ic_retry')); rt.type = 'button';
          rt.addEventListener('click', function () { render(); });
          box.appendChild(rt);
        });
        return;
      }
      if (S.view === 'make' && S.chain > -1) viewMake();
      else if (S.view === 'chain' && S.chain > -1) viewChain();
      else { S.view = 'connect'; viewTree(); }
    }

    /* ---------- open and close ---------- */
    var inerted = [], from = null, POPUPS = '.thlf-back, .calendly-overlay';
    function setInert(on) {
      if (on) [].slice.call(document.body.children).forEach(function (n) {
        if (n !== root && n !== layer && !n.inert && n.tagName !== 'SCRIPT') { n.inert = true; inerted.push(n); }
      });
      else { inerted.forEach(function (n) { n.inert = false; }); inerted = []; }
    }
    function onKey(e) { if (e.key === 'Escape' && !document.querySelector(POPUPS) && !layer.querySelector('.ic-modal')) close(); }
    function close() {
      if (!root.isConnected) return;
      stopFx(); dragOff(); bot.hide(); tree = null;
      layer.querySelectorAll('.ic-modal,.ic-toast,.ic-ghost-drag').forEach(function (n) { n.remove(); });
      document.removeEventListener('keydown', onKey);
      setInert(false);
      root.remove();
      document.documentElement.classList.remove('ic-locked');
      if (/^#(campaign|play)/.test(location.hash)) { try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {} }
      now = null;
      if (from && from.focus) { try { from.focus({ preventScroll: true }); } catch (e) {} }
    }
    bar.querySelector('.ic-skip').addEventListener('click', close);
    (function () {   /* language picker, from the page's own language menu; the next page opens the same case */
      var links = document.querySelectorAll('header .lm-list a[href]');
      if (links.length < 2) return;
      var sel = document.createElement('select');
      sel.className = 'ic-langsel'; sel.setAttribute('aria-label', 'Language');
      [].forEach.call(links, function (a) {
        var o = document.createElement('option'); o.value = a.getAttribute('href'); o.textContent = a.textContent;
        o.setAttribute('data-l', a.lang); o.selected = a.lang.toLowerCase() === document.documentElement.lang.toLowerCase();
        sel.appendChild(o);
      });
      sel.addEventListener('change', function () {
        var o = sel.options[sel.selectedIndex], u = new URL(o.value, location.href);
        track('language_switch', { language: o.getAttribute('data-l'), location: 'game' });
        u.hash = 'campaign=' + sc().id;
        if (u.pathname === location.pathname && u.search === location.search) { location.hash = u.hash; location.reload(); } else location.href = u.href;
      });
      bar.insertBefore(sel, bar.querySelector('.ic-skip'));
    })();
    var rz = 0;
    window.addEventListener('resize', function () { clearTimeout(rz); rz = setTimeout(function () { if (S.view === 'connect') drawWires(); }, 80); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { if (S.view === 'connect') drawWires(); });

    return {
      open: function (caseId, el0) {
        from = el0;
        SC.forEach(function (s, i) { if (s.id === caseId) S.sc = i; });
        S.view = 'connect'; S.active = null; S.chain = -1; S.t0 = 0;
        document.body.appendChild(root); document.body.appendChild(layer);
        setInert(true);
        document.documentElement.classList.add('ic-locked');
        document.addEventListener('keydown', onKey);
        bot.show();
        render();
        shell.scrollTop = 0;
        try { shell.focus({ preventScroll: true }); } catch (e) {}
      }
    };
  }

  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-game]');
    if (!b) return;
    e.preventDefault(); open(b.getAttribute('data-game'), b.getAttribute('data-game-case'), b);
  });
  function hash() { var m = /^#(?:campaign|play)(?:=([\w-]+))?$/.exec(location.hash); if (m) open('link', m[1]); }
  window.addEventListener('hashchange', hash);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', hash); else hash();
})();
