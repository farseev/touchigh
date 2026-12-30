/* ToucHigh analytics loader (shared by touchigh.ai and touchigh.com).
 *
 * touchigh.ai  -> Google Analytics 4, but never for visitors in mainland China
 *                 (checked by device time zone first, then by IP country).
 *                 Mainland visitors get the China team's own tracker (track.js) instead.
 * touchigh.com -> China edition: Google Analytics never loads; track.js is on every page
 *                 (tools/china_config.json), and Baidu Tongji loads once BAIDU_ID is filled in.
 * Wherever track.js is used, bridge() hands it the site's gtag('event', ...) calls, because it
 * only accepts its own event names (cta_click with an id, demo_switch, blog_filter, language_switch).
 * On touchigh.com the same calls also go to Baidu Tongji as _trackEvent: category "booking" (button, form,
 * booked meeting) or "site", action = the event name, label = where on the page. Baidu's free version has had no report for
 * events since 29 February 2024 (paid only), but it does count page views. So the two steps of a booking are also sent as
 * views of two pages that do not exist: STEPS below. How often the second one was viewed = how many bookings were sent.
 * A meeting booked in the Calendly popup is sent as generate_lead (see below), on every host.
 * Any other host (previews, localhost, a temporary IP) -> nothing loads.
 *
 * The inline snippet on each page still defines window.dataLayer and gtag(),
 * so gtag('event', ...) calls on the page are harmless when GA is not loaded.
 */
(function () {
  var GA_ID = 'G-XCXZPEFP94';
  var BAIDU_ID = '912efd4e2e75ff91305c5ebd0114ff98'; // Baidu Tongji site key (the part after "hm.js?")
  var STEPS = { book_call_click: '/booking/opened/', generate_lead: '/booking/sent/' };
  var GEO_URLS = ['https://get.geojs.io/v1/ip/country.json', 'https://api.country.is/'];
  var CACHE_KEY = 'th_geo_v1';
  var CACHE_MS = 24 * 3600 * 1000;

  var host = (location.hostname || '').replace(/^www\./, '');

  function load(src) {
    var s = document.createElement('script');
    s.async = true;
    s.src = src;
    (document.head || document.documentElement).appendChild(s);
  }
  function loadBaidu() {
    if (!BAIDU_ID) return;
    window._hmt = window._hmt || [];
    load('https://hm.baidu.com/hm.js?' + BAIDU_ID);
  }
  function loadGA() {
    load('https://www.googletagmanager.com/gtag/js?id=' + GA_ID);
  }

  // Calendly tells the page when a meeting is booked. book_call_click is only the button; this is the booking itself.
  // It carries the location of the button that opened the popup and nothing about the visitor. Not sent when the
  // popup could not load and Calendly opened in a new tab. Chinese pages do not use Calendly.
  var booked = {};
  window.addEventListener('message', function (e) {
    var d = e.data;
    if (e.origin !== 'https://calendly.com' || !d || d.event !== 'calendly.event_scheduled') return;
    var id = (d.payload && d.payload.invitee && d.payload.invitee.uri) || 'x', dl = window.dataLayer || [], from = '';
    if (booked[id]) return;
    booked[id] = 1;
    for (var i = dl.length - 1; i >= 0 && !from; i--) if (dl[i] && dl[i][1] === 'book_call_click') from = (dl[i][2] || {}).location || '';
    try { window.gtag('event', 'generate_lead', { location: from || 'page', form: 'calendly' }); } catch (_) {}
  });

  // gtag('event', name, params) -> thTrack: 'game_start' {case:'pepsi'} becomes the click id 'game-start-pepsi'
  // and, with baidu set, _hmt.push(['_trackEvent', 'site', 'game_start', 'pepsi'])
  function bridge(baidu) {
    if (baidu) window._hmt = window._hmt || [];
    window.thTrack = window.thTrack || function () { (window.thTrackQ = window.thTrackQ || []).push(arguments); };
    var dl = window.dataLayer = window.dataLayer || [], push = dl.push;
    function send(a) {
      if (!a || a[0] !== 'event') return;
      var n = String(a[1] || ''), p = a[2] || {};
      if (baidu && n && (n !== 'language_switch' || p.location === 'menu')) try {
        window._hmt.push(['_trackEvent', /^(book_|lead_form_|generate_lead)/.test(n) ? 'booking' : 'site', n,
          [p.location, p['case'], p.step, p.language, p.demo || p.to, p.value || p.filter].filter(Boolean).join('-') || 'page']);
        if (STEPS[n]) window._hmt.push(['_trackPageview', STEPS[n]]);
      } catch (e) {}
      try {
        if (n === 'play_game_click' && p.location !== 'link') return;   // counted from the button's data-track
        if (n === 'game_case_study_click') return;                      // same
        if (n === 'language_switch') { if (p.location === 'menu') window.thTrack(n, { language: p.language }); return; }
        if (n === 'demo_switch') { window.thTrack(n, { to: p.demo || p.to }); return; }
        if (n === 'blog_filter') { window.thTrack(n, { filter: p.value || p.filter }); return; }
        var id = [n, p.location, p['case'], p.step].filter(Boolean).join('-').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 64);
        if (id) window.thTrack('cta_click', { cta: id });
      } catch (e) {}
    }
    [].slice.call(dl).forEach(send);
    dl.push = function () { for (var i = 0; i < arguments.length; i++) send(arguments[i]); return push.apply(dl, arguments); };
  }
  function mainland() { bridge(); load('https://touchigh.com/assets/js/track.js'); }

  // China edition: the team's tracker (already on the page) and Baidu.
  if (host === 'touchigh.com') { bridge(true); loadBaidu(); return; }
  if (host !== 'touchigh.ai') return;

  // 1) Mainland China device clock -> no GA, no network call needed.
  var tz = '';
  try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) {}
  if (/^(Asia\/(Shanghai|Urumqi|Chongqing|Chungking|Harbin|Kashgar)|PRC)$/.test(tz)) { mainland(); return; }

  // 2) Cached IP-country result from an earlier page view.
  var cached = null;
  try { cached = JSON.parse(localStorage.getItem(CACHE_KEY) || 'null'); } catch (e) {}
  if (cached && cached.t && Date.now() - cached.t < CACHE_MS) {
    if (cached.cn) mainland(); else loadGA();
    return;
  }

  // 3) Look up the IP country; mainland China (CN) -> no GA.
  var settled = false;
  function settle(country) {
    if (settled) return;
    settled = true;
    var cn = country === 'CN';
    if (country) {
      try { localStorage.setItem(CACHE_KEY, JSON.stringify({ cn: cn, t: Date.now() })); } catch (e) {}
    }
    // No answer (lookup blocked or timed out): load GA. Inside mainland China
    // googletagmanager.com is itself blocked, so nothing is sent from there.
    if (cn) mainland(); else loadGA();
  }
  function lookup(i) {
    if (i >= GEO_URLS.length || !window.fetch) { settle(''); return; }
    var ctl = window.AbortController ? new AbortController() : null;
    var over = false;
    function next() { if (over) return; over = true; clearTimeout(timer); lookup(i + 1); }
    var timer = setTimeout(function () { if (ctl) ctl.abort(); next(); }, 2500);
    fetch(GEO_URLS[i], { signal: ctl ? ctl.signal : undefined, credentials: 'omit' })
      .then(function (r) { return r.json(); })
      .then(function (d) {
        if (over) return;
        var c = String((d && (d.country || d.country_code)) || '').toUpperCase();
        if (c) { over = true; clearTimeout(timer); settle(c); } else next();
      })
      .catch(next);
  }
  lookup(0);
})();
