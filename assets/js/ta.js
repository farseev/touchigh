/* ToucHigh analytics loader (shared by touchigh.ai and touchigh.com).
 *
 * touchigh.ai  -> Google Analytics 4, but never for visitors in mainland China
 *                 (checked by device time zone first, then by IP country).
 * touchigh.com -> China edition: Google Analytics never loads; Baidu Tongji
 *                 loads once BAIDU_ID below is filled in.
 * Any other host (previews, localhost, a temporary IP) -> nothing loads.
 *
 * The inline snippet on each page still defines window.dataLayer and gtag(),
 * so gtag('event', ...) calls on the page are harmless when GA is not loaded.
 */
(function () {
  var GA_ID = 'G-XCXZPEFP94';
  var BAIDU_ID = ''; // Baidu Tongji site key (the part after "hm.js?"), set once registered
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

  // China edition: Baidu only.
  if (host === 'touchigh.com') { loadBaidu(); return; }
  if (host !== 'touchigh.ai') return;

  // 1) Mainland China device clock -> no GA, no network call needed.
  var tz = '';
  try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) {}
  if (/^(Asia\/(Shanghai|Urumqi|Chongqing|Chungking|Harbin|Kashgar)|PRC)$/.test(tz)) return;

  // 2) Cached IP-country result from an earlier page view.
  var cached = null;
  try { cached = JSON.parse(localStorage.getItem(CACHE_KEY) || 'null'); } catch (e) {}
  if (cached && cached.t && Date.now() - cached.t < CACHE_MS) {
    if (!cached.cn) loadGA();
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
    if (!cn) loadGA();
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
