/* ToucHigh factory tour: "See how a factory markets overseas" (home page hero).
 *
 * The look and the way of playing are those of the campaign builder (campaign-game.js, used by the brand case studies in
 * the blog): the same shell, step circles, cards, wires, white widgets and helper bot, all styled by campaign-game.css.
 * factory-tour.css only adds what a factory case needs. The content is a factory and our own six steps: read competitors,
 * set the strategy, make content, publish on plan, reply to enquiries, hand over leads. In each step the visitor makes one
 * small decision; then a panel says what we do, what the client does and what comes out of it.
 *
 * Opens from any [data-game] element without data-game-case, or from the address:
 *   #factory                      first case
 *   #factory=energy-storage       a case      (ids: assets/game/factory/cases.json)
 *   #factory=energy-storage/4     a case at a step
 *
 * Data: assets/game/factory/cases.json (numbers, order, pictures and the English content that buyers see, the same in every
 * language) and assets/game/factory/<lang>.json (all wording). The three cases come from the strategy reports of pilot
 * clients: the counts are competitors' public posts, names are withheld, chats and buyers are made up and labelled so.
 *
 * GA4 events (same names as the brand builder, so reports keep working): play_game_click {location}, game_start {case},
 * game_step {case, step}, game_autofill {case, step}, game_preview {case, location}, game_complete {case, seconds},
 * game_replay {case}, game_price_click {case}, language_switch. "Book a call" sends the site's normal book_call_click with location 'game'.
 */
(function () {
  var me = document.currentScript && document.currentScript.src;
  var BASE = me ? me.replace(/assets\/js\/factory-tour\.js.*$/, '') : '/';
  var VER = me && me.indexOf('?') > 0 ? me.slice(me.indexOf('?')) : '';
  var CAL = 'https://calendly.com/a-touchigh/30min';
  var NS = 'http://www.w3.org/2000/svg';
  var STEPS = 6;
  var cache = {}, tour = null, opening = false, resumed = false, leaving = false;

  function lang() {
    var l = (document.documentElement.lang || 'en').toLowerCase();
    if (l.indexOf('zh-hant') === 0) return 'zh-hant';
    if (l.indexOf('zh') === 0) return 'zh';
    return l.split('-')[0];
  }
  function track(name, p) { try { gtag('event', name, p || {}); } catch (e) {} }
  function load(f) {
    var u = BASE + 'assets/game/factory/' + f + '.json' + VER;
    if (!cache[u]) {
      cache[u] = fetch(u).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); });
      cache[u].catch(function () { delete cache[u]; });
    }
    return cache[u];
  }
  function open(where, id, step, from) {
    if (opening || (tour && tour.isOpen())) return;
    opening = true;
    if (from) from.setAttribute('aria-busy', 'true');   /* the card shows that it is loading */
    var l = lang(), at = location.href;
    function ready() { opening = false; if (from) from.removeAttribute('aria-busy'); }
    Promise.all([load('cases'), load(l).catch(function () { l = 'en'; return load('en'); })]).then(function (r) {
      ready();
      if (location.href !== at) { hash(); return; }   /* the visitor has gone on meanwhile */
      if (!resumed) track('play_game_click', { location: where || 'page' });
      if (!tour || tour.lang !== l) tour = build(l, r[0], r[1]);
      if (from) { try { history.pushState(null, '', '#factory'); } catch (e) {} }   /* the browser's Back closes the tour */
      tour.open(id, step, from);
    }).catch(function () {   /* no data: show the steps on the page, in the part this language has */
      ready();
      var p = ['path', 'steps', 'services'].map(function (i) { return document.getElementById(i); }).filter(function (e) { return e && e.getClientRects().length; })[0];
      if (from && p) p.scrollIntoView();
    });
  }

  /* ---------- small helpers ---------- */
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function add(parent) { for (var i = 1; i < arguments.length; i++) if (arguments[i]) parent.appendChild(arguments[i]); return parent; }
  function btn(cls, text) { var b = el('button', cls, text); b.type = 'button'; return b; }
  function svgEl(tag, attrs) { var n = document.createElementNS(NS, tag); for (var k in attrs) n.setAttribute(k, attrs[k]); return n; }
  var ICONS = {
    post: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 16l5-5 4 4 3-3 6 5"/><circle cx="15.500" cy="8.500" r="1.200"/>',
    video: '<rect x="6" y="2" width="12" height="20" rx="2.500"/><path d="M10.500 9l4.500 3-4.500 3z"/>',
    article: '<path d="M14 3H6a2 2 0 00-2 2v14a2 2 0 002 2h12a2 2 0 002-2V9z"/><path d="M14 3v6h6M8 13h8M8 17h5"/>',
    spark: '<path d="M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2z"/><path d="M19 3v4M17 5h4"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.500 2.600 3.800 5.600 3.800 9s-1.300 6.400-3.800 9c-2.500-2.600-3.800-5.600-3.800-9S9.500 5.600 12 3z"/>',
    talk: '<path d="M4 5h16v11H9l-5 4z"/><path d="M8 9h8M8 12h5"/>',
    check: '<path d="M5 12.500l4.500 4.500L19 7.500"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    play: '<path d="M8 5.500v13l10.500-6.500z"/>',
    eye: '<path d="M2 12s3.600-7 10-7 10 7 10 7-3.600 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    heart: '<path d="M12 20s-7-4.400-9.200-8.600C1.300 8.400 3 5 6.400 5c2 0 3.300 1.100 4.100 2.400h3C14.300 6.100 15.600 5 17.600 5 21 5 22.700 8.400 21.200 11.400 19 15.600 12 20 12 20z"/>',
    lead: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.400 3.600-7 8-7s8 2.600 8 7z"/>',
    up: '<path d="M4 17l6-6 4 4 6-7"/><path d="M15 8h5v5"/>',
    cal: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>'
  };
  function icon(name, cls) {
    var t = el('span', 'ft-i' + (cls ? ' ' + cls : ''));
    t.setAttribute('aria-hidden', 'true');
    t.innerHTML = '<svg viewBox="0 0 24 24">' + ICONS[name] + '</svg>';
    return t;
  }

  function build(L, DATA, TX) {
    var U = TX.ui, IMG = BASE + 'assets/game/img/', KIND = ['post', 'video', 'article'];
    var REDUCE = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    var RTL = document.documentElement.dir === 'rtl', TOUCH = !!(window.matchMedia && window.matchMedia('(hover: none)').matches);
    var HOME = [3, 10, 17];   /* where the three samples stand in the calendar */
    var S = { id: DATA.order[0], step: 1, by: {} }, timers = [], raf = 0, from = null, pushed = false, arrived = 0, answered = 0, inerted = [];

    function C() { return DATA.cases[S.id]; }
    function X() { return TX.cases[S.id]; }
    function st() {
      return S.by[S.id] || (S.by[S.id] = { t0: 0, solved: {}, topics: {}, b: -1, c: -1, mine: -1, fill: [], cal: ['wait', 'wait', 'wait'], at: 0, day: HOME.slice(), alt: [{}, {}, {}], todo: null, turn: 0, sent: false });
    }
    function fmt(s, v) { return String(s).replace(/\{(\w+)\}/g, function (m, k) { return v[k] == null ? m : v[k]; }); }
    function nf(n) { try { return new Intl.NumberFormat((document.documentElement.lang || 'en') + '-u-nu-latn', { useGrouping: 'always' }).format(n); } catch (e) { return Number(n).toLocaleString('en'); } }
    function wait(fn, ms) { timers.push(setTimeout(fn, ms)); }   /* time to read */
    function later(fn, ms) { wait(fn, REDUCE ? Math.min(ms, 60) : ms); }   /* movement */
    function stop() { timers.forEach(clearTimeout); timers = []; if (raf) cancelAnimationFrame(raf); raf = 0; }
    function img(src, cls) { var i = el('img', cls); i.alt = ''; i.decoding = 'async'; i.src = IMG + src + '.webp'; return i; }
    function thumb(src) { return img('f/' + src, 'ft-th' + (/-product$/.test(src) ? ' is-cut' : '')); }
    function english(tag, cls, text) { var n = el(tag, cls, text); n.lang = 'en'; n.dir = 'ltr'; n.setAttribute('translate', 'no'); return n; }
    function translated(text, cls) { return text ? add(el('small', 'ft-tr' + (cls ? ' ' + cls : '')), phrases(el('span'), text)) : null; }
    function small() { return window.matchMedia('(max-width: 700px)').matches; }
    function lost() { var a = document.activeElement; return !a || a === document.body || !(root.contains(a) || layer.contains(a)) || a.disabled || !a.offsetParent; }
    function focus(n) { if (n) { try { n.focus({ preventScroll: true }); } catch (e) {} } }
    function refocus(n) { if (lost()) focus(n); }   /* the pressed button has gone: keep the keyboard's place */
    function again(n, cls) { n.classList.remove(cls); void n.offsetWidth; n.classList.add(cls); }
    function show(n, block) { n.scrollIntoView({ block: block || 'nearest', behavior: REDUCE ? 'auto' : 'smooth' }); }

    /* ---------- frame: the builder's shell ---------- */
    var root = el('section', 'ic ic--intro ft'), shell = el('div', 'ic-shell'), bar = el('div', 'ic-introbar');
    shell.tabIndex = -1;
    shell.setAttribute('role', 'dialog'); shell.setAttribute('aria-modal', 'true'); shell.setAttribute('aria-label', U.title);
    var logo = el('img', 'ic-logo'); logo.src = BASE + 'touchigh-lockup-on-dark.svg'; logo.alt = 'ToucHigh'; logo.width = 123; logo.height = 24;
    var pick = el('label', 'ic-case'), sel = el('select'); sel.setAttribute('aria-label', U.case_label);
    DATA.order.forEach(function (id) { var o = el('option', '', TX.cases[id].name); o.value = id; sel.appendChild(o); });
    add(pick, el('span', '', U.case_label), sel);
    var shut = btn('ic-skip'); add(shut, el('span', '', U.back), icon('x')); shut.setAttribute('aria-label', U.back);
    add(bar, logo, pick, langPicker(), shut);
    var steps = el('ol', 'ic-steps');
    U.steps.forEach(function (name, i) {
      var b = btn('ft-step', name);
      b.addEventListener('click', function () { go(i + 1); });
      add(steps, add(el('li'), b));
    });
    var stage = el('div', 'ic-stage');
    var voice = el('p', 'ft-sr'); voice.setAttribute('role', 'status');   /* what the bot and the short notes say, for screen readers */
    add(root, add(shell, bar, steps, stage, voice));
    function say(text) { voice.textContent = ''; setTimeout(function () { voice.textContent = text; }, 60); }
    /* toast, sparks, drag picture, preview and bot live in a layer of their own, so nothing covers them */
    var layer = el('div', 'ic ic-layer ft');
    if (document.documentElement.dir) layer.dir = document.documentElement.dir;

    /* ---------- toast, sparks, confetti ---------- */
    var toastT = 0;
    function toast(text, kind) {
      var t = layer.querySelector('.ic-toast');
      if (!t) { t = el('div', 'ic-toast'); t.setAttribute('aria-hidden', 'true'); layer.appendChild(t); }
      say(text);
      t.className = 'ic-toast' + (kind ? ' is-' + kind : '');
      t.textContent = text;
      void t.offsetWidth; t.classList.add('is-on');
      clearTimeout(toastT);
      toastT = setTimeout(function () { t.classList.remove('is-on'); }, Math.max(2200, text.length * (/^(zh|ja|ko)/.test(L) ? 130 : 55)));
    }
    function hush() { var t = layer.querySelector('.ic-toast'); if (t) t.classList.remove('is-on'); }
    function sparks(n) {
      if (REDUCE) return;
      var r = n.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + Math.min(24, r.height / 2);
      for (var i = 0; i < 12; i++) {
        var s = el('i', 'ic-spark'), a = Math.random() * Math.PI * 2, d = 36 + Math.random() * 60;
        s.style.left = x + 'px'; s.style.top = y + 'px';
        s.style.setProperty('--dx', Math.cos(a) * d + 'px'); s.style.setProperty('--dy', Math.sin(a) * d - 20 + 'px');
        if (i % 3 === 0) s.style.background = '#fff';
        layer.appendChild(s); gone(s, 950);
      }
    }
    function gone(n, ms) { setTimeout(function () { n.remove(); }, ms); }
    function confetti(n) {
      if (REDUCE) return;
      var r = n.getBoundingClientRect(), colors = ['#FF934D', '#FFC9A3', '#ffffff', '#FFDBC9'];
      for (var i = 0; i < 40; i++) {
        var p = el('i', 'ic-confetti'), a = -Math.PI / 2 + (Math.random() - .5) * Math.PI * 1.5, v = 90 + Math.random() * 180;
        p.style.left = r.left + r.width / 2 + 'px'; p.style.top = r.top + r.height / 2 + 'px';
        p.style.background = colors[i % colors.length];
        p.style.setProperty('--dx', Math.cos(a) * v + 'px'); p.style.setProperty('--dy', Math.sin(a) * v + 'px');
        p.style.setProperty('--fall', 120 + Math.random() * 160 + 'px'); p.style.setProperty('--rot', Math.random() * 720 - 360 + 'deg');
        p.style.animationDelay = Math.random() * .12 + 's';
        layer.appendChild(p); gone(p, 1900);
      }
    }
    function typeText(node, text) {   /* read out as one sentence, shown letter by letter */
      node.textContent = '';
      if (REDUCE) { node.textContent = text; return; }
      var full = el('span', 'ft-sr', text), t = el('span'), rest = el('span', 'ft-rest', text), caret = el('i', 'ic-caret'), i = 0, k = Math.max(1, Math.round(text.length / 45));
      t.setAttribute('aria-hidden', 'true'); rest.setAttribute('aria-hidden', 'true');
      add(node, full, t, caret, rest);   /* the rest keeps its room, so nothing below moves */
      (function tick() {
        i = Math.min(text.length, i + k);
        t.textContent = text.slice(0, i); rest.textContent = text.slice(i);
        if (i < text.length) wait(tick, 22); else wait(function () { node.textContent = text; }, 400);
      })();
    }
    function count(node, to) {
      if (REDUCE) { node.textContent = nf(to); return; }
      var t0 = 0;
      node.textContent = '0';
      requestAnimationFrame(function f(t) {
        if (!t0) t0 = t; else if (!node.isConnected) return;
        var k = Math.min(1, (t - t0) / 1100);
        node.textContent = nf(Math.round(to * (1 - Math.pow(1 - k, 3))));
        if (k < 1) requestAnimationFrame(f);
      });
    }

    /* ---------- helper bot: why this step, and why a choice does not fit ---------- */
    var bot = (function () {
      var muted = false, seen = {}, cur = null, shutT = 0, talkT = 0;
      try { muted = localStorage.getItem('th_game_tips') === 'off'; } catch (e) {}
      var wrap = el('div', 'ic-bot'), av = btn('ic-bot-av'), face = img('bot/idle'), bub = el('div', 'ic-bot-bub');
      av.setAttribute('aria-label', U.bot);
      add(wrap, bub, add(av, add(el('span', 'ic-bot-face'), face), el('i', 'ic-bot-dot')));
      layer.appendChild(wrap);
      function pose(p) { face.src = IMG + 'bot/' + p + '.webp'; }
      function hush() { clearInterval(talkT); clearTimeout(shutT); }
      function close(flag) { hush(); pose('idle'); wrap.classList.remove('is-open'); wrap.classList.toggle('has-new', !!flag); }
      function open(m, keep) {
        hush(); cur = m; say(m.text);
        bub.innerHTML = '';
        var k = el('p', 'ic-bot-k'), n = el('b', '', U.bot), act = el('div', 'ic-bot-act');
        n.setAttribute('translate', 'no');
        add(k, n, el('span', '', U.steps[S.step - 1]));
        var mute = btn('ic-bot-mute', muted ? U.unmute : U.mute), ok = btn('ic-bot-ok', U.got);
        mute.addEventListener('click', function () {
          muted = !muted;
          try { localStorage.setItem('th_game_tips', muted ? 'off' : 'on'); } catch (e) {}
          if (muted) close(); else mute.textContent = U.mute;
        });
        ok.addEventListener('click', function () { close(); });
        add(bub, k, m.bad ? add(el('div', 'ic-bot-case is-miss'), el('p', 'ic-bot-t', m.text)) : el('p', 'ic-bot-g', m.text), add(act, mute, ok));
        wrap.classList.add('is-open'); wrap.classList.remove('has-new');
        if (REDUCE) pose(m.bad ? 'point' : 'talk');
        else { var on = false, t = 0; talkT = setInterval(function () { on = !on; pose(on ? 'talk' : m.bad ? 'point' : 'idle'); if (++t > 8) { clearInterval(talkT); pose(m.bad ? 'point' : 'idle'); } }, 240); }
        /* an unasked tip leaves by itself, so that it never stays over the board */
        if (!keep) shutT = setTimeout(function f() { if (!TOUCH && bub.matches(':hover') || bub.contains(document.activeElement)) shutT = setTimeout(f, 1500); else close(); }, Math.max(4500, m.text.length * (/^(zh|ja|ko)/.test(L) ? 170 : 75)));
      }
      av.addEventListener('click', function () { if (wrap.classList.contains('is-open')) close(); else open({ text: U.why[S.step - 1] }, true); });
      document.addEventListener('pointerdown', function (e) { if (wrap.classList.contains('is-open') && !wrap.contains(e.target)) close(); }, true);
      return {
        why: function (text, id) {   /* once per step; later the bot only shows that it has something to say */
          cur = { text: text };
          /* on a low window, or a zoomed page, the tip would cover the choices */
          if (muted || seen[id] || small() || innerHeight < 600) { close(!seen[id]); seen[id] = 1; return; }
          seen[id] = 1; hush();
          wrap.classList.remove('is-open');
          shutT = setTimeout(function () { open(cur); }, REDUCE ? 0 : 900);
        },
        miss: function (text, node) {   /* on a phone the reason stands under the choice, so that it covers nothing */
          unmiss();
          if (small()) {
            var p = el('p', 'ft-no', text);
            node.parentNode.insertBefore(p, node.nextSibling); say(text);
            if (p.getBoundingClientRect().bottom > innerHeight - 90) show(p, 'center');   /* clear of the edge and of the bot */
          } else if (muted) toast(text, 'bad'); else open({ text: text, bad: true });
        },
        cheer: function () { close(); pose('cheer'); shutT = setTimeout(function () { pose('idle'); }, 2600); },
        close: close,
        reset: function () { seen = {}; close(); }
      };
    })();

    function unmiss() { var p = stage.querySelector('.ft-no'); if (p) p.remove(); }

    /* ---------- wires between ports ---------- */
    function port(node, out) { var p = el('span', 'ic-port' + (out ? ' ic-port-out' : '')); p.setAttribute('aria-hidden', 'true'); node.appendChild(p); return node; }
    var wires = null;   /* redraws the wires of the step on screen */
    function wiring(board) {
      var svg = svgEl('svg', { 'class': 'ic-wires', 'aria-hidden': 'true' });
      board.appendChild(svg);
      function at(node, out) {
        var box = board.getBoundingClientRect(), r = (node.querySelector(out ? '.ic-port-out' : '.ic-port:not(.ic-port-out)') || node).getBoundingClientRect();
        var css = getComputedStyle(node), m = css.transform !== 'none' && window.DOMMatrixReadOnly ? new DOMMatrixReadOnly(css.transform) : { m41: 0, m42: 0 };
        return { x: r.left + r.width / 2 - box.left - m.m41, y: r.top + r.height / 2 - box.top - m.m42 };   /* where the card will rest */
      }
      function clear() {
        var w = board.clientWidth;
        svg.setAttribute('viewBox', '0 0 ' + w + ' ' + board.clientHeight);
        svg.innerHTML = '<defs><linearGradient id="ic-grad" gradientUnits="userSpaceOnUse" x1="0" x2="' + w + '" y1="0" y2="0"><stop offset="0" stop-color="#FF934D"/><stop offset=".5" stop-color="#FFC9A3"/><stop offset="1" stop-color="#FF934D"/></linearGradient></defs>';
      }
      function line(a, b, o) {
        o = o || {};
        var dx = Math.max(36, Math.abs(b.x - a.x) * .5) * (b.x >= a.x ? 1 : -1);
        var d = 'M' + a.x + ' ' + a.y + ' C' + (a.x + dx) + ' ' + a.y + ' ' + (b.x - dx) + ' ' + b.y + ' ' + b.x + ' ' + b.y;
        var p = svgEl('path', { d: d, 'class': 'ic-wire' + (o.cls ? ' ' + o.cls : '') });
        if (o.w) p.style.strokeWidth = o.w;
        svg.appendChild(p);
        if (o.flow !== false) svg.appendChild(svgEl('path', { d: d, 'class': 'ic-wire-flow' }));
      }
      return { at: at, clear: clear, line: line };
    }
    /* follow one press on the whole window until it ends */
    var drop = null;   /* gives up a drag that is still going on */
    function follow(id, move, up, cancel) {
      function mv(e) { if (e.pointerId !== id) return; if (e.pointerType === 'mouse' && !e.buttons) { off(); cancel(); return; } move(e); }
      function en(e) { if (e.pointerId === id) { off(); up(e); } }
      function ca(e) { if (e.pointerId === id) { off(); cancel(); } }
      function off() { window.removeEventListener('pointermove', mv, true); window.removeEventListener('pointerup', en, true); window.removeEventListener('pointercancel', ca, true); drop = null; layer.classList.remove('is-drag'); }
      window.addEventListener('pointermove', mv, true); window.addEventListener('pointerup', en, true); window.addEventListener('pointercancel', ca, true);
      drop = function () {
        off(); cancel();
        /* the button is still down: letting it go must not count as a choice */
        function rel(e) { if (e.type === 'pointerup') dragged = Date.now(); window.removeEventListener('pointerup', rel, true); window.removeEventListener('pointerdown', rel, true); }
        window.addEventListener('pointerup', rel, true); window.addEventListener('pointerdown', rel, true);
      };
    }
    var dragged = 0;   /* a drag ends with a click that must not count */
    function under(list, e, pad) {
      return [].filter.call(list, function (n) {
        var r = n.getBoundingClientRect(); return e.clientX >= r.left - pad && e.clientX <= r.right + pad && e.clientY >= r.top && e.clientY <= r.bottom;
      })[0] || null;
    }

    /* ---------- the pieces a factory gets: real material, set like a brand's own ad; always in English ---------- */
    function picOf(i) { var c = C(); return i < 2 ? c.mats[i] : c.art; }
    function piece(i, opt) {   /* opt.pic: another picture, opt.text: another headline */
      opt = opt || {};
      var c = C(), k = KIND[i], src = opt.pic || picOf(i), box = el('span', 'fp is-' + k + (/-product$/.test(src) ? ' is-cut' : /^bath/.test(src) ? ' is-light' : ''));
      box.dir = 'ltr'; box.setAttribute('aria-hidden', 'true');
      var p = img('f/' + src, 'fp-p'), h = english('b', 'fp-h', opt.text || c.en[k]);
      if (opt.pic && src === picOf(i)) p.classList.add('is-crop');
      if (k === 'article') add(box, add(el('span', 'fp-url'), el('i'), el('i'), el('i'), english('em', '', 'www.your-factory.com')), add(el('span', 'fp-pw'), p), h, el('i', 'fp-l'), el('i', 'fp-l'), el('i', 'fp-l is-s'));
      else if (k === 'video') add(box, p, h, icon('play', 'fp-play'), el('i', 'fp-time'));
      else add(box, h, p);
      return box;
    }

    /* ---------- parts every step has ---------- */
    function phrases(node, text) {   /* Chinese and Japanese lines break after a mark, not inside a word */
      node.textContent = '';
      if (!/^(zh|ja)/.test(L)) { node.textContent = text; return node; }
      text.split(/([^\uFF0C\u3002\uFF1F\uFF01\uFF1B\uFF1A\u3001]+[\uFF0C\u3002\uFF1F\uFF01\uFF1B\uFF1A\u3001]*[\u300D\uFF09]?)/).forEach(function (t) { if (t) node.appendChild(el('span', 'ft-ph', t)); });
      return node;
    }
    function heading(wrap, n, hint) {
      var h = el('div', 'ic-qh'), t = phrases(el('h2', 'ic-qt'), U.q[n - 1]), s = phrases(el('p', 'ic-qhint'), hint || U.hint[n - 1]);
      t.tabIndex = -1;
      add(wrap, add(h, el('p', 'ic-qk', fmt(U.step_of, { n: n, m: STEPS })), t, s));
      return s;
    }
    function column(cls, title) { return add(el('div', 'ic-tcol ' + cls), el('h3', 'ic-col-h', title)); }
    function ghosts(n, text) {
      var g = el('div', 'ic-tghost');
      for (var k = 0; k < n; k++) g.appendChild(el('i'));
      if (text) g.appendChild(el('span', '', text));
      return g;
    }
    var foot = null, help = null, next = null;
    function footer(wrap) {   /* "Show result" until the step is solved, then what came out of it */
      foot = el('div', 'ft-foot');
      help = btn('ic-ghost ic-auto', U.help);
      help.addEventListener('click', function () { track('game_autofill', { 'case': S.id, step: S.step }); help.disabled = true; bot.close(); VIEW.help(); });
      add(wrap, add(foot, help));
    }
    function who(i) {
      var d = U.side[i], g = el('dl', 'ft-who');
      ['we', 'you', 'get'].forEach(function (k) { add(g, add(el('div', 'is-' + k), el('dt', '', U[k]), el('dd', '', d[k]))); });
      return g;
    }
    function result(text, sub, quiet) {
      var i = S.step - 1, end = el('section', 'ic-insight ft-end'), top = el('div', 'ft-end-t'), t = el('p', 'ic-ititle', text);
      next = btn('ic-cta is-glow'); add(next, el('span', '', U.next), icon('arrow', 'is-dir'));
      next.addEventListener('click', function () { if (Date.now() - answered > 400) go(S.step + 1); });   /* a double tap on the answer must not skip what it says */
      add(end, add(top, add(el('div'), el('p', 'ic-ik', U.side[i].when), t, sub ? el('p', 'ft-sub', sub) : null), next), who(i));
      t.id = 'ft-said'; next.setAttribute('aria-describedby', 'ft-said');
      foot.innerHTML = '';
      foot.appendChild(end);
      if (!quiet) typeText(t, text);
    }
    function fits(board, text) {   /* too short a window for the board and its answer together: the board stands closer from the start, so that nothing jumps later */
      VIEW.fit = function () {
        board.classList.remove('is-tight');
        if (small()) return;
        var was = foot.querySelector('.ft-end') ? null : [].slice.call(foot.childNodes), n = next;
        if (was) result(text, '', true);
        board.style.removeProperty('--give');
        if (shell.scrollHeight > shell.clientHeight + 2) {
          board.classList.add('is-tight');
          var room = foot.getBoundingClientRect().top - board.getBoundingClientRect().bottom - 18;   /* what is left over goes back to the picture */
          if (room > 0) board.style.setProperty('--give', Math.floor(Math.min(room, 110)) + 'px');
        }
        if (was) { foot.innerHTML = ''; next = n; was.forEach(function (c) { foot.appendChild(c); }); }
      };
      VIEW.fit();
    }
    function solve(text, sub) {
      st().solved[S.step] = 1;
      answered = Date.now();
      frame();
      var no = stage.querySelector('.ft-no'); if (no) no.remove();
      hush();   /* the panel says it */
      bot.cheer();
      result(text, sub);
      if (!layer.querySelector('.ic-modal')) focus(next);
      later(function () { var r = foot.getBoundingClientRect(); if (r.bottom > window.innerHeight - 8) show(foot, small() ? 'start' : 'end'); }, small() ? 1400 : 120);   /* on a phone: first see the board, then the text */
    }
    function frame() {
      [].forEach.call(steps.children, function (li, i) {
        var on = i + 1 === S.step;
        li.className = (on ? 'is-on' : '') + (!on && st().solved[i + 1] ? ' is-done' : '');
        var b = li.firstChild, r, dx = 0;
        if (on) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
        b.setAttribute('aria-label', i + 1 + ' ' + U.steps[i] + (st().solved[i + 1] ? ' \u2713' : ''));
        b.style.removeProperty('--dx');
        if (on && small()) {   /* on a phone only this label shows: keep a long one inside the screen */
          r = b.getBoundingClientRect();
          dx = r.left < 10 ? 10 - r.left : Math.min(0, document.documentElement.clientWidth - 10 - r.right);
          if (dx) b.style.setProperty('--dx', dx + 'px');
        }
      });
      sel.value = S.id;
    }

    function choice(s, go) {   /* arrow keys on the closed list only move the choice; Enter goes there, leaving the list takes it back */
      var keys = false, was = 0;
      function yes() { was = s.selectedIndex; go(); }
      s.addEventListener('focus', function () { was = s.selectedIndex; keys = false; });
      s.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' && s.selectedIndex !== was) { e.preventDefault(); yes(); return; }
        keys = !e.altKey && !/^(Enter| |Tab|Shift)$/.test(e.key);
      });
      s.addEventListener('pointerdown', function () { keys = false; });
      s.addEventListener('blur', function () { s.selectedIndex = was; });
      s.addEventListener('change', function () { if (!keys) yes(); });
    }
    function langPicker() {   /* from the page's own language menu; the next page opens the same case at the same step */
      var links = document.querySelectorAll('header .lm-list a[href]');
      if (links.length < 2) return null;
      var s = el('select', 'ic-langsel'); s.setAttribute('aria-label', U.language);
      [].forEach.call(links, function (a) {
        var o = el('option', '', a.textContent);
        o.value = a.getAttribute('href'); o.setAttribute('data-l', a.lang);
        o.selected = a.lang.toLowerCase() === document.documentElement.lang.toLowerCase();
        s.appendChild(o);
      });
      choice(s, leave);
      function leave() {
        var o = s.options[s.selectedIndex], u = new URL(o.value, location.href), l = o.getAttribute('data-l');
        track('language_switch', { language: l, location: 'game' });
        try { localStorage.setItem('tl', l === 'zh-Hans' ? 'zh' : l.toLowerCase()); sessionStorage.setItem('ft-go', '1'); } catch (e) {}   /* as in lang-menu.js */
        u.hash = 'factory=' + S.id + '/' + S.step;
        if (u.pathname === location.pathname && u.search === location.search) { location.hash = u.hash; location.reload(); } else location.href = u.href;
      }
      return s;
    }

    /* ---------- moving between steps ---------- */
    function go(n, quiet) {
      if (drop) drop();
      stop(); hush(); wires = null;
      S.step = Math.max(1, Math.min(STEPS, n));
      arrived = Date.now();
      var s = st(), wrap = el('div', 'ic-view ft-view is-s' + S.step);
      if (!s.t0) { s.t0 = Date.now(); if (!resumed) track('game_start', { 'case': S.id }); }
      resumed = false;
      track('game_step', { 'case': S.id, step: S.step });
      try { history.replaceState(history.state, '', '#factory=' + S.id + '/' + S.step); } catch (e) {}   /* a link to this very step */
      layer.classList.remove('is-end');
      layer.querySelectorAll('.ic-modal,.ic-ghost-drag').forEach(function (m) { m.remove(); });
      stage.innerHTML = '';
      stage.appendChild(wrap);
      frame();
      VIEW.fit = null;
      VIEW[S.step - 1](wrap);
      shell.scrollTop = 0;
      if (s.solved[S.step] || S.step === STEPS) bot.close(); else bot.why(U.why[S.step - 1], S.step);
      if (!quiet) focus(wrap.querySelector('.ic-qt'));
      requestAnimationFrame(function () { if (wires) wires(); });
      later(function () { var k = C().pics; k.topics.concat(k.dirs, k.lead).forEach(function (n) { new Image().src = IMG + 'f/' + n + '.webp'; }); }, 400);   /* the cards that open later have their pictures ready */
    }

    /* ---------- 1. read competitors: where their posts go, and what nobody talks about ---------- */
    function viewPeers(wrap) {
      var c = C(), x = X(), s = st(), max = Math.max.apply(null, c.topics), rows = [], fresh = -1, open3 = !!s.solved[1];
      heading(wrap, 1);
      var board = el('div', 'ic-tree ft-peers');
      var src = port(el('div', 'ft-src'), true), stats = el('ul', 'ft-stats');
      [[c.stats.posts, U.posts], [c.stats.peers, U.peers], [c.stats.days, U.days]].forEach(function (d, i) {
        var b = el('b', '', nf(d[0]));
        add(stats, add(el('li', i ? '' : 'is-big'), b, el('span', '', d[1])));
        if (!s.solved[1]) count(b, d[0]);
      });
      add(src, add(el('span', 'ft-src-p'), img('f/' + c.pics.head)), el('b', 'ft-src-n', x.name), el('p', '', x.intro), stats, add(el('small'), el('span', '', U.case_note), el('span', '', U.pics_note)));
      var c1 = add(column('is-1', U.real), src), c2 = column('is-2', U.topics_h), c3 = column('is-3', U.gap_tag), list = el('div', 'ic-tcl' + (x.topics.length < 4 ? ' is-few' : '')), out = el('div', 'ic-tcl');
      x.topics.forEach(function (name, i) {
        var b = port(btn('ic-pain ft-topic ic-in'), false), n = el('span', 'ft-n', fmt(U.topic_posts, { n: nf(c.topics[i]) }));   /* hidden until opened: it keeps its place, so that a row does not grow when it shows */
        b.style.setProperty('--i', i);
        add(b, thumb(c.pics.topics[i]), el('span', 'ic-ptxt', name), n, el('i', 'ft-bar'));
        port(b, true);
        b.addEventListener('click', function () { choose(i); });
        rows.push({ b: b }); list.appendChild(b);
      });
      out.appendChild(ghosts(1, '?'));
      add(board, c1, add(c2, list), add(c3, out));
      var W = wiring(board);
      wrap.appendChild(board);
      footer(wrap);

      function reveal(i, quiet) {
        var r = rows[i], v = c.topics[i];
        r.b.classList.add('is-open'); r.b.classList.toggle('is-zero', !v);
        r.b.style.setProperty('--w', Math.max(v / max * 100, v ? 1.5 : 0) + '%');
        if (!quiet) fresh = i;
        if (i === c.gap && s.solved[1]) {
          r.b.classList.add('is-linked');
          open3 = true;
          out.innerHTML = '';
          var card = port(el('div', 'ic-anode is-pick ft-gap ic-in'), false), b = el('p', 'ft-big');
          add(b, el('b', '', nf(v)), el('span', '', '/ ' + nf(c.stats.posts)));
          add(card, img('f/' + c.pics.topics[i], 'ft-gap-p'), b, el('span', 'ic-an', x.topics[i]));
          out.appendChild(card);
        }
        wires();
      }
      function choose(i) {
        if (s.topics[i]) return;
        s.topics[i] = 1;
        if (i === c.gap) {
          s.solved[1] = 1;
          rows.forEach(function (r, k) { if (!s.topics[k]) { s.topics[k] = 1; later(function () { reveal(k); }, 160 * (k + 1)); } });
          reveal(i); sparks(rows[i].b); toast(U.yes, 'good');
          solve(x.gap);
          return;
        }
        reveal(i);
        if (!s.solved[1]) bot.miss(fmt(U.crowded, { n: nf(c.topics[i]) }), rows[i].b);
      }
      wires = function () {
        if (!board.isConnected) return;
        W.clear();
        rows.forEach(function (r, i) {
          if (!s.topics[i] || !r.b.classList.contains('is-open')) return;
          var v = c.topics[i];
          if (v) W.line(W.at(src, true), W.at(r.b), { w: 1.5 + v / max * 7, cls: fresh === i && !REDUCE ? 'is-new' : '', flow: v / max > .1 });
          if (i === c.gap && open3 && out.querySelector('.ft-gap')) W.line(W.at(r.b, true), W.at(out.querySelector('.ft-gap')), { cls: fresh === i && !REDUCE ? 'is-new' : '' });
        });
        fresh = -1;
      };
      Object.keys(s.topics).forEach(function (k) { reveal(+k, true); });
      if (s.solved[1]) result(x.gap, '', true);
      fits(board, x.gap);
      VIEW.help = function () { choose(c.gap); };
    }

    /* ---------- 2. set the strategy: buyer, worry, content direction on one board, tapped or drawn ---------- */
    function viewStrategy(wrap) {
      var c = C(), x = X(), s = st(), fresh = '', N = { b: [], c: [], p: [] }, shown = s.solved[2] ? 3 : 0;
      var hint = heading(wrap, 2, U.pick_buyer), board = el('div', 'ic-tree ft-match');
      var cols = { b: column('is-b', U.buyers), c: column('is-c', U.concerns), p: column('is-p', U.pillars) }, lists = {};
      ['b', 'c', 'p'].forEach(function (k) { lists[k] = el('div', 'ic-tcl'); add(board, add(cols[k], lists[k])); });
      x.buyers.forEach(function (b, i) {
        var n = btn('ic-persona ic-in');
        n.style.setProperty('--i', i);
        add(n, img('p/' + c.faces[i], 'ic-ava'), add(el('span', 'ic-pt'), el('b', '', b[0]), el('small', '', b[1])));
        node('b', i, port(n, true));
      });
      var W = wiring(board);
      wrap.appendChild(board);
      footer(wrap);
      function node(k, i, n) { n.setAttribute('data-k', k + i); N[k][i] = n; lists[k].appendChild(n); }
      function fillC() {
        if (N.c.length) return;
        lists.c.innerHTML = '';
        c.concernOrder.forEach(function (i, at) {
          var n = port(btn('ic-pain ic-in'), false); n.style.setProperty('--i', at);
          n.appendChild(el('span', 'ic-ptxt', x.concerns[i]));
          node('c', i, port(n, true));
        });
      }
      function fillP() {
        if (N.p.length) return;
        lists.p.innerHTML = '';
        c.pillarOrder.forEach(function (i, at) {
          var n = port(btn('ic-anode ft-pil ic-in'), false); n.style.setProperty('--i', at);
          node('p', i, add(n, thumb(c.pics.dirs[i]), add(el('span', 'ft-pil-t'), el('span', 'ic-an', x.pillars[i][0]), el('span', 'ic-ad', x.pillars[i][1]))));
        });
        if (VIEW.fit) VIEW.fit();
      }
      function empty(k, text) { if (!N[k].length) { lists[k].innerHTML = ''; lists[k].appendChild(ghosts(3, text)); } }
      function miss(n, text) { again(n, 'is-miss'); n.classList.add('is-no'); n.setAttribute('aria-disabled', 'true'); bot.miss(text, n); }
      function tell(text) { unmiss(); hush(); bot.close(); phrases(hint, text); say(text); }
      function need(k) { N[k].forEach(function (n, i) { if (k === 'b' || i === s.b) n.classList.add('is-hint'); }); }

      function choose(k, i) {
        var n = N[k][i];
        if (!n || n.classList.contains('is-no')) return;
        if (s.solved[2]) { if (s.mine !== i && shown === 3) { s.mine = i; fresh = ''; paint(); result(x.why[i], U.three_done, true); } return; }
        if (k === 'b') {
          if (s.b === i) return;
          s.b = i; s.c = -1; N.c = []; N.p = [];
          fillC(); empty('p', U.pick_concern); tell(U.pick_concern); paint();
          if (small()) later(function () { show(cols.c, 'start'); }, 60);
          return;
        }
        if (k === 'c') {
          if (s.c > -1) return;
          if (i !== s.b) { miss(n, fmt(U.wrong_concern, { x: x.buyers[i][0] })); need('c'); return; }
          s.c = i; fillP(); tell(U.pick_pillar); fresh = 'bc'; paint(); sparks(n);
          if (small()) later(function () { show(cols.p, 'start'); }, 60);
          return;
        }
        if (i !== s.b) { miss(n, fmt(U.wrong_pillar, { x: x.concerns[i] })); need('p'); return; }
        finish(i);
      }
      function finish(i) {
        s.b = s.c = s.mine = i; s.solved[2] = 1;
        fillC(); fillP();
        shown = 1; fresh = 'cp'; phrases(hint, U.three_done); paint();
        sparks(N.p[i]); toast(U.yes, 'good');
        solve(x.why[i]);
        later(function () { shown = 3; fresh = 'all'; paint(); }, 1500);   /* the strategy team's other two sets */
      }
      function paint() {
        var done = !!s.solved[2];
        [0, 1, 2].forEach(function (i) {
          var on = done && (i === s.mine || shown === 3), B = N.b[i], P = N.c[i], A = N.p[i];
          B.classList.toggle('is-active', s.b === i || (done && i === s.mine));
          B.classList.toggle('is-dim', s.b > -1 && !(done ? on : s.b === i));
          B.setAttribute('aria-pressed', B.classList.contains('is-active') ? 'true' : 'false');
          if (P) { P.classList.toggle('is-linked', done ? on : s.c === i); P.classList.toggle('is-dim', s.c > -1 && !(done ? on : s.c === i)); }
          if (A) { A.classList.toggle('is-pick', done && i === s.mine); A.classList.toggle('is-out', done && !on); }
          [B, P, A].forEach(function (n) { if (n) { n.classList.remove('is-hint'); if (n !== B) n.setAttribute('aria-pressed', n === P ? String(done ? i === s.mine : s.c === i) : String(done && i === s.mine)); if (done) n.removeAttribute('aria-disabled'); if (done || s.c > -1 && n === P) n.classList.remove('is-no', 'is-miss'); n.classList.toggle('is-faint', done && shown === 3 && i !== s.mine); } });
        });
        board.classList.toggle('has-p', s.b > -1); board.classList.toggle('has-t', s.c > -1);
        wires();
      }
      var temp = null;
      wires = function () {
        if (!board.isConnected) return;
        W.clear();
        function set(i, faint) {
          var draw = fresh === 'all' && faint && !REDUCE ? ' is-new' : '';
          W.line(W.at(N.b[i], true), W.at(N.c[i]), { cls: (faint ? 'is-faint' : fresh === 'bc' && !REDUCE ? 'is-new' : '') + draw, flow: !faint });
          if (s.solved[2]) W.line(W.at(N.c[i], true), W.at(N.p[i]), { cls: (faint ? 'is-faint' : fresh === 'cp' && !REDUCE ? 'is-new' : '') + draw, flow: !faint });
        }
        if (s.solved[2]) { if (shown === 3) [0, 1, 2].forEach(function (i) { if (i !== s.mine) set(i, true); }); set(s.mine); }
        else if (s.c > -1) set(s.c);
        fresh = '';
        if (temp) W.line(temp.a, temp.b, { cls: 'is-temp', flow: false });
      };
      board.addEventListener('click', function (e) {
        var n = e.target.closest('[data-k]');
        if (n && Date.now() - dragged > 80) choose(n.getAttribute('data-k').charAt(0), +n.getAttribute('data-k').charAt(1));
      });
      board.addEventListener('dragstart', function (e) { e.preventDefault(); });
      board.addEventListener('pointerdown', function (e) {   /* draw a line from a buyer, or from the linked worry */
        var n = e.target.closest('.ic-persona,.ic-pain.is-linked');
        if (e.button > 0 || !n || s.solved[2] || small()) return;
        var isB = n.classList.contains('ic-persona'), onPort = !!e.target.closest('.ic-port'), x0 = e.clientX, y0 = e.clientY, moved = false, over = null;
        if (e.pointerType !== 'mouse' && !onPort) return;
        if (onPort) e.preventDefault();
        follow(e.pointerId, function (m) {
          if (!moved) {
            if (Math.abs(m.clientX - x0) + Math.abs(m.clientY - y0) < 7) return;
            if (isB) choose('b', +n.getAttribute('data-k').charAt(1));
            moved = true; layer.classList.add('is-drag'); board.classList.add('is-dragging');
          }
          var box = board.getBoundingClientRect();
          over = under(board.querySelectorAll(isB ? '.ic-pain' : '.ic-anode'), m, 14);
          board.querySelectorAll('.is-hover').forEach(function (h) { h.classList.remove('is-hover'); });
          if (over) over.classList.add('is-hover');
          temp = { a: W.at(n, true), b: over ? W.at(over) : { x: m.clientX - box.left, y: m.clientY - box.top } };
          wires();
        }, function () { end(over); }, function () { end(null); });
        function end(o) {
          if (!moved) return;
          dragged = Date.now(); temp = null; board.classList.remove('is-dragging');
          board.querySelectorAll('.is-hover').forEach(function (h) { h.classList.remove('is-hover'); });
          wires();
          if (o) choose(o.getAttribute('data-k').charAt(0), +o.getAttribute('data-k').charAt(1));
        }
      });
      if (s.solved[2] || s.b > -1) fillC(); else empty('c', U.pick_buyer);
      if (s.solved[2] || s.c > -1) fillP(); else empty('p', s.b > -1 ? U.pick_concern : '');
      if (!s.solved[2] && s.b > -1) phrases(hint, s.c > -1 ? U.pick_pillar : U.pick_concern);
      if (s.solved[2]) { phrases(hint, U.three_done); result(x.why[s.mine], '', true); }
      fits(board, x.why.reduce(function (a, b) { return b.length > a.length ? b : a; }));
      paint();
      VIEW.help = function () { finish(s.b > -1 ? s.b : c.asks); };
    }

    /* ---------- 3. make content: one real material for each piece ---------- */
    function viewContent(wrap) {
      var c = C(), x = X(), s = st(), slots = [], cards = [], at = 0;
      var mats = [
        { pic: c.mats[1], name: x.mats[1], fits: 1 }, { ic: 'spark', name: U.trap_ai, no: U.wrong_ai },
        { ic: 'talk', name: U.questions, fits: 2 }, { pic: c.mats[0], name: x.mats[0], fits: 0 }, { ic: 'globe', name: U.trap_web, no: U.wrong_web }
      ];
      heading(wrap, 3);
      var make = el('div', 'ic-make'), left = el('div', 'ic-exprs'), list = el('div', 'ic-xl'), dock = el('div', 'ic-dock'), row = el('div', 'ic-slots');
      mats.forEach(function (m, i) {
        var b = btn('ic-expr'), th = el('span', 'ic-xthumb');
        th.appendChild(m.pic ? img('f/' + m.pic) : icon(m.ic));
        add(b, th, el('span', 'ic-xh', m.name));
        b.addEventListener('click', function () { if (Date.now() - dragged > 80) put(i, at); });
        b.addEventListener('dragstart', function (e) { e.preventDefault(); });
        b.addEventListener('pointerdown', function (e) { if (e.button === 0 && e.pointerType === 'mouse' && !b.disabled) drag(e, i); });
        cards.push(b); list.appendChild(b);
      });
      KIND.forEach(function (k, i) {
        var d = btn('ic-slot');
        d.addEventListener('click', function () { if (s.fill[i]) preview(i, d); else if (at !== i) { at = i; unmiss(); paint(); } });
        slots.push(d); row.appendChild(d);
      });
      add(wrap, add(make, add(left, el('h3', 'ic-col-h', U.material), list), add(dock, el('h3', 'ic-col-h', U.steps[2]), row)));
      footer(wrap);
      function free() { for (var i = 0; i < 3; i++) if (!s.fill[i]) return i; return -1; }
      function paint(pop) {
        if (s.fill[at] || at < 0) at = free();
        slots.forEach(function (d, i) {
          var full = !!s.fill[i];
          if (full !== d.classList.contains('is-full') || !d.firstChild) {
            d.innerHTML = '';
            add(d, add(el('span', 'ic-sh'), icon(KIND[i]), el('span', '', U.formats[i])), el('span', 'ft-dir', x.pillars[c.dir[i]][0]));
            if (full) add(d, add(el('span', 'wg ft-wg'), add(el('span', 'ft-show'), piece(i)), x.tr[KIND[i]] ? translated(x.tr[KIND[i]]) : null));
            else add(d, el('span', 'ic-empty', x.needs[i]));
          }
          d.classList.toggle('is-full', full); d.classList.toggle('is-now', i === at);
          if (i === at) d.setAttribute('aria-current', 'true'); else d.removeAttribute('aria-current');
          if (pop === i) { again(d, 'is-pop'); sparks(d); }
        });
        mats.forEach(function (m, i) { var used = m.fits != null && !!s.fill[m.fits]; cards[i].classList.toggle('is-used', used); cards[i].disabled = used || at < 0; });
      }
      function put(i, to) {
        var m = mats[i], b = cards[i];
        if (to < 0 || s.fill[to]) return;
        if (m.no) { b.classList.add('is-no'); again(b, 'is-miss'); bot.miss(m.no, b); return; }
        if (m.fits !== to) { again(b, 'is-miss'); bot.miss(U.wrong_mat, b); return; }
        s.fill[to] = 1; bot.close(); paint(to);
        if (free() < 0) { solve(U.mats_done); return; }
        unmiss();
        toast(U.right_mat, 'good');
        refocus(cards.filter(function (q) { return !q.disabled; })[0]);
      }
      function drag(e, i) {
        var x0 = e.clientX, y0 = e.clientY, g = null, over = null;
        follow(e.pointerId, function (m) {
          if (!g) {
            if (Math.abs(m.clientX - x0) + Math.abs(m.clientY - y0) < 7) return;
            g = add(el('div', 'ic-ghost-drag'), mats[i].pic ? img('f/' + mats[i].pic) : icon(mats[i].ic), el('span', '', mats[i].name));
            layer.appendChild(g); layer.classList.add('is-drag'); cards[i].classList.add('is-lifted'); make.classList.add('ic-ready');
          }
          g.style.left = m.clientX + 'px'; g.style.top = m.clientY + 'px';
          over = under(slots, m, 0);
          slots.forEach(function (d) { d.classList.toggle('is-target', d === over && !d.classList.contains('is-full')); });
        }, function () { end(over); }, function () { end(null); });
        function end(o) {
          if (!g) return;
          dragged = Date.now(); g.remove(); cards[i].classList.remove('is-lifted'); make.classList.remove('ic-ready');
          slots.forEach(function (d) { d.classList.remove('is-target'); });
          if (o) put(i, slots.indexOf(o));
        }
      }
      paint();
      if (s.solved[3]) result(U.mats_done, '', true);
      VIEW.help = function () { (function one() { var f = free(); if (f < 0) return; s.fill[f] = 1; paint(f); if (free() < 0) solve(U.mats_done); else later(one, 420); })(); };
    }
    function preview(i, back) {   /* the finished piece, large */
      var x = X(), k = KIND[i], m = el('div', 'ic-modal'), card = el('div', 'ic-modal-card is-wide'), close = btn('ic-modal-x');
      m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true'); m.setAttribute('aria-label', U.formats[i]);
      close.setAttribute('aria-label', U.close); close.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + ICONS.x + '</svg>';
      var body = el('div', 'ft-pv-t'), tr = x.tr[k];
      add(body, el('p', 'ft-pv-k', U.formats[i]), english('h3', 'ft-pv-h', C().en[k]), tr ? el('p', 'ft-pv-s', tr) : null, add(el('dl', 'ft-pv-n'),
        add(el('div'), el('dt', '', U.concerns), el('dd', '', x.concerns[C().dir[i]])), add(el('div'), el('dt', '', U.pillars), el('dd', '', x.pillars[C().dir[i]][0]))));   /* whose worry this piece answers */
      add(m, add(card, close, add(el('div', 'ft-pv is-' + k), piece(i), body)));
      function shutIt() { m.remove(); document.removeEventListener('keydown', key, true); focus(back); }
      function key(e) {
        if (!m.isConnected) { document.removeEventListener('keydown', key, true); return; }
        if (e.key === 'Escape') { e.stopPropagation(); shutIt(); }
        else if (e.key === 'Tab') { e.preventDefault(); close.focus(); }
        else if (!/^(Enter| |ArrowUp|ArrowDown)$/.test(e.key)) e.stopPropagation();
      }
      var t0 = Date.now();   /* the second half of a double click must not close it again */
      m.addEventListener('click', function (e) { if (e.target.closest('.ic-modal-x') || e.target === m && Date.now() - t0 > 400) shutIt(); });
      document.addEventListener('keydown', key, true);
      layer.appendChild(m);
      close.focus();
      track('game_preview', { 'case': S.id, location: k });
    }

    /* ---------- 4. publish on plan: the client reviews next month's calendar ---------- */
    function viewCalendar(wrap) {
      var c = C(), x = X(), s = st(), cells = [], fresh = -1;
      var ASK = ['pic', 'text', 'day'], STATE = { wait: 'st_wait', ask: 'st_wait', fix: 'st_fix', back: 'st_wait', ok: 'st_ok', live: 'st_live' };
      heading(wrap, 4);
      var plan = el('div', 'ft-plan'), cal = el('div', 'ft-cal'), grid = el('div', 'ft-grid'), side = el('div', 'ft-side'), card = el('div', 'wg ft-rv'), sideH = el('h3', 'ic-col-h');
      add(wrap, add(plan, add(cal, el('h3', 'ic-col-h', U.calendar), grid), add(side, sideH, card)));
      footer(wrap);
      if (s.todo) { change.apply(null, s.todo); }   /* left while a change was being made: it is ready now */
      s.cal = s.cal.map(function (v) { return v === 'ask' || v === 'fix' ? 'wait' : v; });
      if (!s.solved[4]) while (s.cal[s.at] === 'ok') s.at = (s.at + 1) % 3;
      function open() { return s.cal.filter(function (v) { return v !== 'ok' && v !== 'live'; }).length; }
      function look(i) { return { pic: s.alt[i].pic ? c.alt[i] : '', text: s.alt[i].text ? c.en.alt[i] : '' }; }
      function drawGrid() {
        cells = []; grid.innerHTML = '';
        U.weekdays.forEach(function (d) { grid.appendChild(el('span', 'ft-wd', d)); });
        for (var d = 1; d <= 30; d++) (function (d) {
          var f = s.day.indexOf(d), cell = f > -1 ? btn('ft-day is-f') : el('div', 'ft-day');
          var kept = [0, 1].filter(function (k) { return HOME[k] === d && s.day[k] !== d; })[0];   /* a moved piece changes places */
          var kind = icon((kept == null ? d : s.day[kept]) % 2 ? 'post' : 'video');
          add(cell, el('span', 'ft-dn', String(d)), f > -1 ? piece(f, look(f)) : kind, f === 2 ? kind : null);   /* an article comes on top of the day's post, whose sign stands under the number */
          if (f > -1) {
            cell.appendChild(icon('check', 'ft-ok')); cells[f] = cell;
            cell.addEventListener('click', function () { if (s.cal[s.at] !== 'fix') { s.at = f; paint(); } });
          }
          grid.appendChild(cell);
        })(d);
        mark();
      }
      function mark() { cells.forEach(function (n, i) { n.setAttribute('data-s', s.cal[i]); n.setAttribute('aria-label', fmt(U.day, { n: s.day[i] }) + ', ' + U.formats[i] + ', ' + U[STATE[s.cal[i]]]); n.classList.toggle('is-at', i === s.at && !s.solved[4]); }); }
      function paint(keep) {
        var i = s.at, k = KIND[i], v = s.cal[i], had = card.contains(document.activeElement), alt = s.alt[i];
        card.innerHTML = '';
        sideH.textContent = U.formats[i] + ' ' + (i + 1) + ' / 3';
        if (keep !== true) again(card, 'is-in');
        var head = el('div', 'wg-hd'), t = el('div', 'ft-rv-t'), acts = el('div', 'ft-rv-a'), text = english('p', 'ft-rv-h', alt.text ? c.en.alt[i] : c.en[k]);
        text.id = 'ft-rv';
        add(head, add(el('b'), el('span', fresh === 2 ? 'is-new' : '', fmt(U.day, { n: s.day[i] }))), el('span', 'wg-chip ' + (v === 'ok' || v === 'live' ? 'is-ok' : 'is-mint'), U[STATE[v]]));
        var box = piece(i, look(i));
        if (fresh === 0) box.classList.add('is-new'); if (fresh === 1) text.classList.add('is-new');
        add(t, text, translated(alt.text ? x.tr.alt[i] : x.tr[k]), acts);
        add(card, head, add(el('div', 'ft-rv-b is-' + k), box, t));
        function act(cls, label, fn) { var b = btn(cls, label); b.setAttribute('aria-describedby', 'ft-rv'); b.addEventListener('click', fn); acts.appendChild(b); return b; }
        if (v === 'wait' || v === 'back') {
          act('ft-b is-main', U.approve, function () { set(i, 'ok'); sparks(cells[i]); done(); });
          act('ft-b', U.change, function () {
            arrived = Date.now(); set(i, 'ask');
            var q = card.querySelector('.ft-rv-a');
            if (small() && q.getBoundingClientRect().bottom > innerHeight - 90) show(q, 'center');   /* clear of the bot */
          });
        } else if (v === 'ask') {
          acts.appendChild(el('p', '', U.change_q));
          U.changes.forEach(function (label, j) {
            act('ft-b', label, function () { toast(fmt(U.change_got, { x: label }), 'good'); set(i, 'fix'); s.todo = [i, j]; wait(function () { change(i, j); after(j); }, 2400); });
          });
          act('ft-b is-x', '', function () { arrived = Date.now(); set(i, 'wait'); }).setAttribute('aria-label', U.prev);
          acts.lastChild.appendChild(icon('x'));
        } else if (v === 'fix') acts.appendChild(el('span', 'ft-dots'));
        if (had) focus(acts.querySelector('button') || cells[i]);
        mark(); fresh = -1;
      }
      function set(i, v) { s.cal[i] = v; paint(true); }
      function change(i, t) {   /* the change is made and can be seen */
        if (t === 2) s.day[i] += s.day[i] % 7 === 3 ? 1 : -1; else s.alt[i][ASK[t]] = !s.alt[i][ASK[t]];
        s.cal[i] = 'back'; s.at = i; s.todo = null;
      }
      function after(t) {
        var had = lost() || card.contains(document.activeElement) || cells.indexOf(document.activeElement) > -1;
        fresh = t; drawGrid(); paint(true);
        toast(U.change_back, 'good');
        if (had) focus(card.querySelector('.is-main'));
      }
      function done() {
        if (open()) { var had = lost() || cells.indexOf(document.activeElement) > -1; later(function () { do { s.at = (s.at + 1) % 3; } while (s.cal[s.at] === 'ok'); paint(); if (had) focus(card.querySelector('.is-main')); }, 420); return; }
        s.cal = ['live', 'live', 'live'];
        s.solved[4] = 1; paint(true); cal.classList.add('is-live');
        solve(U.cal_done);
      }
      drawGrid(); paint();
      if (s.solved[4]) { cal.classList.add('is-live'); result(U.cal_done, '', true); }
      VIEW.help = function () { stop(); s.todo = null; s.cal = ['ok', 'ok', 'ok']; done(); };
    }

    /* ---------- 5. reply to enquiries ---------- */
    function viewChat(wrap) {
      var c = C(), x = X(), s = st(), busy = false, live = null, got = null;
      heading(wrap, 5);
      var board = el('div', 'ic-tree ft-talk'), c1 = column('is-1', U.buyers), c2 = column('is-2', U.lead_from), c3 = column('is-3', U.ours);
      var buyer = port(el('div', 'ic-persona is-active'), true), ticks = el('ol', 'ft-ticks');
      add(buyer, img('p/' + c.faces[c.asks], 'ic-ava'), add(el('span', 'ic-pt'), el('b', '', x.buyers[c.asks][0]), el('small', '', x.buyers[c.asks][1])));
      U.ticks.forEach(function (t) { add(ticks, add(el('li'), icon('check'), el('span', '', t), el('span', 'ft-sr'))); });
      var chat = el('div', 'wg ft-chat'), log = el('div', 'ft-log'), opts = el('div', 'ic-tcl ft-opts');
      log.setAttribute('role', 'log'); log.setAttribute('aria-label', U.lead_from); log.tabIndex = 0;
      port(chat, false); port(chat, true); chat.appendChild(log);
      add(board, add(c1, buyer, ticks, el('small', 'ft-sim', U.sim)), add(c2, chat), add(c3, opts));
      var W = wiring(board);
      wrap.appendChild(board);
      footer(wrap);
      function msg(who, t, i) { var m = el('div', 'ft-msg is-' + who); add(m, el('span', 'ft-sr', (who === 'us' ? U.ours : x.buyers[c.asks][0]) + ': '), english('p', '', c.en.chat[t][i]), translated(x.tr.chat[t][i]));
        if (!t && who === 'them') { m.classList.add('has-post'); m.insertBefore(piece(0), m.firstChild); }   /* the post this buyer saw */
        log.appendChild(m); return m; }
      /* greeted with our first reply, need clear with the buyer's answer, contact with the last message */
      function tick(n) { [].forEach.call(ticks.children, function (li, i) { li.classList.toggle('is-ok', n > i); li.lastChild.textContent = n > i ? ' \u2713' : ''; }); }
      function ask(fresh) {
        opts.innerHTML = '';
        tick([0, 2, 3, 3][s.turn]);
        if (s.turn >= 2) {   /* what the chat came to: a name, a need, a way to reach the buyer */
          s.turn = 3;
          got = port(el('div', 'ic-anode ft-pil is-pick ft-got' + (fresh ? ' ic-in' : '')), false);
          var to = el('bdi', 'ic-ad', c.lead.contact); to.setAttribute('translate', 'no');
          add(got, thumb(c.pics.lead), add(el('span', 'ft-pil-t'), el('b', 'ic-an', c.lead.name), el('span', 'ic-ad', x.lead[1]), to));
          c3.firstChild.textContent = U.lead;
          opts.appendChild(got); opts.classList.add('is-over');
          if (fresh) { solve(U.chat_done); later(function () { wires(); }, 700); }
          return;
        }
        var t = s.turn;
        (t === 0 ? [2, 1] : [1, 2]).forEach(function (i, at) {
          var b = port(btn('ic-anode ic-in'), false); b.style.setProperty('--i', at);
          add(b, english('span', 'ic-an', c.en.chat[t][i]), translated(x.tr.chat[t][i], 'ic-ad'));
          b.addEventListener('click', function () {
            if (busy || b.classList.contains('is-no')) return;
            if (i === 2) { again(b, 'is-miss'); b.classList.add('is-no'); b.setAttribute('aria-disabled', 'true'); bot.miss(t ? U.wrong_reply2 : U.wrong_reply1, b); return; }
            reply(t, b);
          });
          opts.appendChild(b);
        });
      }
      function reply(t, b) {
        busy = true;
        unmiss();
        if (b) { [].forEach.call(opts.children, function (n) { n.classList.add(n === b ? 'is-pick' : 'is-out'); }); live = b; sparks(b); }
        wires();
        bot.close();
        toast(t ? U.right_reply2 : U.right_reply1, 'good');
        s.turn = t + 1;
        later(function () { msg('us', t, 1).classList.add('is-new'); if (!t) tick(1); bottom(); }, 450);
        later(function () { log.appendChild(el('div', 'ft-msg is-them is-typing', '')); bottom(); }, 1000);
        wait(function () {
          busy = false; live = null;
          var d = log.querySelector('.is-typing'); if (d) d.remove();
          msg('them', t + 1, 0).classList.add('is-new');
          var had = opts.contains(document.activeElement);
          ask(true); wires(); bottom();
          if (had && s.turn < 2) focus(opts.querySelector('button')); else refocus(next);
        }, REDUCE ? 700 : 2100);
      }
      function rest() {   /* the newest message in sight, and no older one cut in half at the top */
        log.style.paddingBottom = log.style.height = '';
        var max = log.scrollHeight - log.clientHeight, pad = parseFloat(getComputedStyle(log).paddingBottom) || 0, top = log.getBoundingClientRect().top - log.scrollTop, to = max;
        if (max > 0) [].some.call(log.children, function (m) { var y = m.getBoundingClientRect().top - top - 22; if (y < max - pad + 6) return false; to = y; return true; });
        if (to > max && getComputedStyle(log).maxHeight !== 'none') log.style.height = log.offsetHeight - to + max + 'px';   /* one column: the window closes up */
        else if (to > max) log.style.paddingBottom = pad + to - max + 'px';
        log.scrollTop = to;
      }
      function bottom() { rest(); if (small() && s.turn < 3) show(chat, 'center'); }
      wires = function () {
        if (!board.isConnected) return;
        W.clear();
        W.line(W.at(buyer, true), W.at(chat));
        if (live && live.isConnected) W.line(W.at(live), W.at(chat, true), { cls: REDUCE ? '' : 'is-new' });
        if (got) W.line(W.at(chat, true), W.at(got));
      };
      var seen = Math.min(s.turn, 2);
      for (var t = 0; t <= seen; t++) { msg('them', t, 0); if (t < seen) msg('us', t, 1); }
      ask();
      if (s.solved[5]) result(U.chat_done, '', true); else if (s.turn > 2) solve(U.chat_done);
      rest();
      VIEW.help = function () { (function one() { if (s.turn >= 2) return; if (!busy) reply(s.turn); if (s.turn < 2) wait(one, REDUCE ? 900 : 2500); })(); };
    }

    /* ---------- 6. hand over the lead, then the month as a whole ---------- */
    function viewLead(wrap) {
      if (st().sent) { viewResult(wrap); return; }
      var c = C(), x = X(), s = st(), sending = false;
      heading(wrap, 6);
      var board = el('div', 'ic-tree ft-hand'), c1 = column('is-1', U.lead), c3 = column('is-3', U.sales);
      var card = el('div', 'wg ft-lead'), dl = el('dl'), sales = port(el('div', 'ic-persona ft-sales'), false), ul = el('ol', 'ft-ss');
      [c.lead.name, x.lead[0], x.lead[1], x.lead[2], c.lead.contact, U.lead_from].forEach(function (v, i) {
        var dd = el('dd'), t = i === 4 ? el('bdi', '', v) : phrases(el('bdi'), v), at = i === 4 ? v.indexOf('@') + 1 : 0;
        if (i === 0 || i === 4) t.setAttribute('translate', 'no');
        if (at) t.insertBefore(el('wbr'), t.firstChild.splitText(at));   /* a long address breaks after the @ */
        dd.appendChild(t);
        add(dl, add(el('div'), el('dt', '', U.lead_fields[i]), dd));
      });
      port(card, true);
      add(card, add(el('div', 'ft-lead-h'), img('p/' + c.faces[c.asks]), add(el('div'), el('b', '', c.lead.name), el('small', '', x.buyers[c.asks][0])), thumb(c.pics.lead)), dl);
      U.sales_steps.forEach(function (t) { add(ul, el('li', '', t)); });
      add(sales, img('p/caltex-automotive-innovator', 'ic-ava'), add(el('span', 'ic-pt'), el('b', '', U.sales)));
      add(board, add(c1, card, add(el('div', 'ft-note'), el('span', '', U.lead_note), el('small', '', U.sim))), add(c3, sales, ul, el('small', 'ft-sim', U.sales_note)));
      var W = wiring(board);
      wrap.appendChild(board);
      foot = el('div', 'ft-foot');
      var end = el('section', 'ic-insight ft-end'), send = btn('ic-cta is-glow'); add(send, el('span', '', U.send), icon('arrow', 'is-dir'));
      add(end, add(el('div', 'ft-end-t'), add(el('div'), el('p', 'ic-ik', U.side[5].when), el('p', 'ic-ititle', U.why[5])), small() ? null : send), who(5));
      if (small()) c1.insertBefore(send, card.nextSibling);   /* on a phone the button stands right under the card */
      add(wrap, add(foot, end));
      wires = function () {
        if (!board.isConnected) return;
        W.clear();
        W.line(W.at(card, true), W.at(sales), sending ? { cls: REDUCE ? '' : 'is-new' } : { cls: 'is-temp', flow: false });
      };
      function pass() {
        if (sending) return;
        sending = true; send.setAttribute('aria-disabled', 'true'); bot.close(); wires();
        sales.classList.add('is-active');
        if (!REDUCE && !small()) {
          var a = card.getBoundingClientRect(), b = sales.getBoundingClientRect(), g = add(el('div', 'ic-ghost-drag ft-fly'), img('p/' + c.faces[c.asks]), el('span', '', c.lead.name));
          layer.appendChild(g);
          g.animate([{ left: a.left + a.width / 2 + 'px', top: a.top + a.height / 2 + 'px', opacity: 0 }, { opacity: 1, offset: .2 }, { left: b.left + b.width / 2 + 'px', top: b.top + b.height / 2 + 'px', opacity: 1 }], { duration: 950, easing: 'cubic-bezier(.45,.05,.2,1)', fill: 'forwards' });
          gone(g, 1000);
        }
        later(function () { sparks(sales); toast(U.sent, 'good'); }, 950);
        later(function () {
          s.sent = true; s.solved[6] = 1;
          track('game_complete', { 'case': S.id, seconds: Math.round((Date.now() - s.t0) / 1000) });
          stage.innerHTML = '';
          hush();
          var w = el('div', 'ic-view ft-view is-s6');
          stage.appendChild(w); wires = null;
          viewResult(w); frame();
          shell.scrollTo({ top: 0 });
        }, 1900);
      }
      send.addEventListener('click', pass);
      VIEW.help = pass;
    }
    function viewResult(wrap) {   /* the builder's last screen: the work in motion, the result, the real numbers, what next */
      var c = C(), x = X(), res = el('div', 'ic-res');
      var sim = el('section', 'ic-sim'), hd = el('div', 'ic-sim-hd'), kick = el('p', 'ic-live'), replay = btn('ic-text-link', '↻ ' + U.replay);
      add(kick, el('i'), document.createTextNode(U.sim));
      add(sim, add(hd, el('h3', 'ic-sim-t', U.month), replay));
      var board = el('div', 'ic-sim-board'), srcs = el('div', 'ic-sim-src'), fun = el('div', 'ic-fun');
      KIND.forEach(function (k, i) {
        var b = el('div', 'ic-src on'), th = el('span', 'ic-src-th');
        add(srcs, add(b, add(th, piece(i)), add(el('span', 'ic-src-t'), el('b', '', U.formats[i]))));
      });
      [['eye', U.reach, .94], ['heart', U.engage, .8], ['lead', U.lead, .66]].forEach(function (t, i) {
        var row = el('div', 'ic-tier is-live'), band = el('div', 'ic-band'), fx = el('span', 'ic-band-fx'), up = icon('up', 'ic-band-up');
        row.style.setProperty('--i', i); row.style.setProperty('--lvl', t[2]);
        if (i === 2) row.setAttribute('data-st', 'BOFU');
        add(band, el('span', 'ic-band-fill'), add(el('div', 'ic-band-l'), icon(t[0], 'ic-band-i'), add(el('span', 'ic-band-tx'), el('b', '', t[1]))), fx, up);
        add(fun, add(row, band));
      });
      var rep = add(el('div', 'ft-rep'), img('p/caltex-automotive-innovator'), add(el('div'), el('b', '', U.sales), el('small', '', U.sales_steps.join(' · '))));
      add(sim, add(board, srcs, add(fun, rep)));
      var month = el('div', 'ft-month'), tl = el('ol', 'ft-tl'), yl = el('ul', 'ft-yl');
      U.month_steps.forEach(function (d) { add(tl, add(el('li'), el('b', '', d[0]), el('span', '', d[1]))); });
      U.yours_list.forEach(function (t) { add(yl, add(el('li'), icon('check'), el('span', '', t))); });
      add(month, tl, add(el('div', 'ft-yours'), el('b', '', U.yours), yl));
      add(sim, kick, month);

      var win = el('section', 'ic-win'), badge = icon('check', 'ic-win-badge'), h = el('h2', 'ic-win-h', U.sent);
      h.tabIndex = -1;
      add(win, badge, add(el('div', 'ic-win-txt'), el('p', 'ic-win-k', U.result), h, el('p', 'ic-win-t', c.lead.name + ' · ' + x.lead[0])));
      var real = el('section', 'ic-real'), dl = el('ul', 'ic-dl');
      real.style.setProperty('--cover', 'url("' + IMG + 'f/' + c.art + '.webp")');
      [[c.stats.posts, U.real_posts], [c.stats.searches, U.real_searches], [3, U.real_pillars], [52, U.real_plan]].forEach(function (d, i) {
        var li = el('li'), b = el('b', '', nf(d[0])); li.style.setProperty('--i', i); b.setAttribute('data-n', d[0]);
        add(dl, add(li, b, el('span', '', d[1])));
      });
      add(real, el('p', 'ic-real-k', U.real), el('h3', 'ic-real-h', x.name), dl, el('small', 'ft-sim', U.case_note));
      var nx = el('section', 'ic-next'), cta = el('div', 'ic-next-cta');
      var book = el('a', 'ic-cta ic-book'), price = el('a', 'ic-ghost', U.price), other = btn('ic-ghost', U.another);
      add(book, icon('cal'), el('span', '', U.book));
      book.href = CAL; book.target = '_blank'; book.rel = 'noopener';
      book.setAttribute('onclick', "return book(event,'game')");
      price.href = '#pricing';
      price.addEventListener('click', function (e) {
        e.preventDefault();
        track('game_price_click', { 'case': S.id });
        from = null; pushed = false; close(true);
        try { history.replaceState(null, '', '#pricing'); } catch (err) {}
        var p = document.getElementById('pricing');
        if (p) p.scrollIntoView();
      });
      other.addEventListener('click', function () {
        track('game_replay', { 'case': S.id });
        S.id = DATA.order[(DATA.order.indexOf(S.id) + 1) % DATA.order.length];
        delete S.by[S.id];
        go(1);
      });
      add(nx, add(el('div', 'ic-next-txt'), el('h3', '', U.cta_h), el('small', '', U.promise)), add(cta, book, price, other));
      if (small()) add(wrap, add(res, win, nx, sim, real));   /* the result and the next step first */
      else add(wrap, add(res, sim, add(el('div', 'ic-duo'), win, real), nx));
      layer.classList.add('is-end');

      function celebrate(first) {
        res.classList.add('is-win'); sim.classList.add('is-done');
        refocus(h);
        dl.querySelectorAll('b').forEach(function (b) { count(b, +b.getAttribute('data-n')); });
        if (first) later(function () { confetti(badge); }, 260);
      }
      function play(first) {
        stop();
        sim.classList.remove('is-run', 'is-done');
        sim.querySelectorAll('.ic-dot,.ic-pop,.ic-lead').forEach(function (n) { n.remove(); });
        void sim.offsetWidth;
        later(function () { sim.classList.add('is-run'); }, 120);
        if (REDUCE) { for (var k = 0; k < 3; k++) lead(); } else run(sim, srcs, fun, lead);
        later(function () { celebrate(first); }, first ? 700 : 0);
        later(function () { rep.classList.add('is-on'); }, 3600);
      }
      function lead() { var fx = fun.children[2].querySelector('.ic-band-fx'); if (fx.children.length < 3) fx.appendChild(icon('lead', 'ic-lead')); }
      replay.addEventListener('click', function () { rep.classList.remove('is-on'); play(false); });
      play(true);
    }
    function run(sim, srcs, fun, lead) {   /* small lights: people see the content, some write, a few leave their contact */
      var end = Date.now() + 3600, tiers = [].slice.call(fun.querySelectorAll('.ic-tier'));
      function box(n) { var a = n.getBoundingClientRect(), b = sim.getBoundingClientRect(); return { x: a.left - b.left, y: a.top - b.top, w: a.width, h: a.height }; }
      function dot(a, b, cls, ms) {
        var d = el('i', 'ic-dot' + (cls ? ' ' + cls : ''));
        d.style.left = a.x + 'px'; d.style.top = a.y + 'px';
        sim.appendChild(d);
        d.animate([{ transform: 'translate(0,0) scale(.6)', opacity: 0 }, { opacity: 1, offset: .15 }, { transform: 'translate(' + (b.x - a.x) + 'px,' + (b.y - a.y) + 'px) scale(.4)', opacity: .2 }], { duration: ms, easing: 'cubic-bezier(.45,.05,.35,1)' }).onfinish = function () { d.remove(); };
      }
      (function tick() {
        if (Date.now() > end || !sim.isConnected) return;
        [].forEach.call(srcs.children, function (s) {
          if (Math.random() < .4) return;
          var a = box(s), b = box(tiers[0]), rtl = a.x > b.x;
          dot({ x: rtl ? a.x : a.x + a.w, y: a.y + a.h / 2 }, { x: b.x + b.w * (.2 + Math.random() * .6), y: b.y + b.h * (.25 + Math.random() * .5) }, '', 750 + Math.random() * 350);
        });
        [0, 1].forEach(function (i) {
          if (Math.random() < .5) return;
          var a = box(tiers[i]), b = box(tiers[i + 1]);
          dot({ x: a.x + a.w * (.3 + Math.random() * .4), y: a.y + a.h - 4 }, { x: b.x + b.w * (.3 + Math.random() * .4), y: b.y + b.h * .5 }, 'is-down', 600);
        });
        if (end - Date.now() < 2200 && Math.random() < .35) lead();
        later(tick, 170);
      })();
      later(function () { while (fun.children[2].querySelectorAll('.ic-lead').length < 3) lead(); }, 3500);
    }

    var VIEW = [viewPeers, viewStrategy, viewContent, viewCalendar, viewChat, viewLead];

    /* ---------- controls ---------- */
    choice(sel, function () {
      S.id = sel.value; delete S.by[S.id]; go(1);
      later(function () { if (document.activeElement === sel) focus(stage.querySelector('.ic-qt')); }, 60);   /* a closing list takes the focus back: the arrow keys turn steps again */
    });   /* chosen again = played again */
    stage.addEventListener('click', function (e) { if (e.detail && Date.now() - arrived < 350) { e.preventDefault(); e.stopPropagation(); } }, true);   /* the second half of a double click */
    shut.addEventListener('click', function () { close(); });

    function onKey(e) {
      if (document.querySelector('.thlf-back, .calendly-overlay')) return;
      if (e.target.tagName === 'OPTION') return;   /* an open list in the top bar: Escape and the arrows are its own */
      if (e.key === 'Escape') { if (drop && layer.classList.contains('is-drag')) drop(); else close(); return; }
      if (e.key === 'Tab' && !('inert' in HTMLElement.prototype)) {   /* older browsers: keep Tab inside */
        var f = [].filter.call(document.querySelectorAll('.ft button:not(:disabled),.ft select,.ft a[href]'), function (n) { return n.offsetParent; });
        var at = f.indexOf(document.activeElement), to = e.shiftKey ? (at < 1 ? f.length - 1 : -1) : (at < 0 || at === f.length - 1 ? 0 : -1);
        if (to > -1) { e.preventDefault(); f[to].focus(); }
        return;
      }
      if (/^(SELECT|INPUT|TEXTAREA)$/.test(e.target.tagName) || e.altKey || e.ctrlKey || e.metaKey) return;
      var d = e.key === 'PageDown' ? 1 : e.key === 'PageUp' ? -1 : e.key === 'ArrowRight' ? (RTL ? -1 : 1) : e.key === 'ArrowLeft' ? (RTL ? 1 : -1) : 0;
      if (!d) return;
      if (/^Page/.test(e.key) && (d > 0 ? shell.scrollTop + shell.clientHeight < shell.scrollHeight - 2 : shell.scrollTop > 2)) {
        e.preventDefault(); shell.scrollBy(0, d * shell.clientHeight * .85); return;   /* read the step to its end first */
      }
      if (S.step + d < 1 || S.step + d > STEPS || Date.now() - arrived < 250) return;
      e.preventDefault(); go(S.step + d);
    }
    function setInert(on) {
      if (on) [].slice.call(document.body.children).forEach(function (n) {
        if (n !== root && n !== layer && !n.inert && n.tagName !== 'SCRIPT') { n.inert = true; inerted.push(n); }
      });
      else { inerted.forEach(function (n) { n.inert = false; }); inerted = []; }
    }
    function close(keepHash) {
      if (!root.isConnected) return;
      if (drop) drop();
      stop(); bot.reset(); wires = null;
      layer.querySelectorAll('.ic-modal,.ic-toast,.ic-ghost-drag').forEach(function (n) { n.remove(); });
      document.removeEventListener('keydown', onKey);
      setInert(false);
      root.remove(); layer.remove();
      document.documentElement.classList.remove('ic-locked');
      if (!keepHash && /^#(factory|campaign|play)/.test(location.hash)) {
        try { if (pushed) { leaving = true; setTimeout(function () { leaving = false; }, 1500); history.back(); } else history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
      }
      pushed = false;
      if (from && from.focus) focus(from);
    }
    var rz = 0;
    window.addEventListener('resize', function () { clearTimeout(rz); rz = setTimeout(function () { if (!root.isConnected) return; frame(); if (VIEW.fit) VIEW.fit(); if (wires) wires(); }, 80); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { if (wires) wires(); });

    return {
      lang: L,
      isOpen: function () { return root.isConnected; },
      close: function () { close(true); },
      jump: function (id, step) { if (DATA.cases[id]) S.id = id; go(step || 1); },
      open: function (id, step, el0) {
        from = el0 || document.activeElement;
        pushed = !!el0;
        S.by = {};   /* the next client starts with an open question */
        S.id = DATA.cases[id] ? id : DATA.order[0];
        document.body.appendChild(root); document.body.appendChild(layer);
        setInert(true);
        document.documentElement.classList.add('ic-locked');
        document.addEventListener('keydown', onKey);
        go(step || 1, true);
        focus(shell);
      }
    };
  }

  function card(e) { return e.target.closest && e.target.closest('[data-game]:not([data-game-case])'); }
  document.addEventListener('click', function (e) {
    var b = card(e);
    if (!b) return;
    e.preventDefault(); open(b.getAttribute('data-game'), b.getAttribute('data-factory'), 1, b);
  });
  ['pointerover', 'focusin'].forEach(function (t) {   /* fetch the data a moment before the click */
    document.addEventListener(t, function (e) { if (card(e)) { load('cases').catch(function () {}); load(lang()).catch(function () {}); } }, { passive: true });
  });
  function hash() {   /* #campaign and #play are the old addresses of this builder */
    var m = /^#(?:factory|campaign|play)(?:=([\w-]+)(?:\/([1-6]))?)?$/.exec(location.hash);
    if (leaving) {   /* just closed: an older address of the tour must not open it again */
      leaving = false;
      if (m) try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
      return;
    }
    if (tour && tour.isOpen()) { if (m) tour.jump(m[1], +m[2]); else tour.close(); return; }
    if (!m) return;
    try { resumed = !!sessionStorage.getItem('ft-go'); sessionStorage.removeItem('ft-go'); } catch (e) {}   /* same visit, other language */
    open('link', m[1], m[2] ? +m[2] : 1);
  }
  window.addEventListener('hashchange', hash);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', hash); else hash();
})();
