/* ToucHigh home page on phones: folding rows, the platform picker, dots under swiped rows, "all questions" and the
 * booking bar. Layout is in assets/css/mobile.css, under the same media query. On wider screens nothing here shows
 * and the folding rows are not buttons. Sets classes and attributes only, never inline styles: the page's CSS
 * selects on style="…". */
(function () {
  var phone = matchMedia('screen and (max-width: 767px)');
  var all = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var main = document.getElementById('main');
  if (!main) return;

  // folding rows
  var heads = all('.m-acc>.m-acc-h', main);
  function say(h) { h.setAttribute('aria-expanded', h.parentNode.classList.contains('m-open') ? 'true' : 'false'); }
  function flip(h) { if (phone.matches) { h.parentNode.classList.toggle('m-open'); say(h); } }
  heads.forEach(function (h) {
    h.addEventListener('click', function () { flip(h); });
    h.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); flip(h); } });
  });

  // platforms: one card at a time, picked by its logo
  var plat = main.querySelector('.th-plat'), cards = plat ? all('.th-pc', plat) : [];
  if (cards.length) {
    var tabs = document.createElement('div');
    tabs.className = 'm-only m-ptabs';
    tabs.setAttribute('role', 'tablist');
    var btns = cards.map(function (c, i) {
      var b = document.createElement('button'), m = document.createElement('img'), name = c.querySelector('h3').textContent.trim();
      b.type = 'button';
      b.setAttribute('role', 'tab');
      b.setAttribute('aria-label', name);
      m.src = c.querySelector('img').src;
      m.alt = '';
      m.loading = 'lazy';
      b.appendChild(m);
      b.addEventListener('click', function () { pick(i); });
      b.addEventListener('keydown', function (e) {
        var rtl = document.documentElement.dir === 'rtl' ? -1 : 1, d = { ArrowRight: rtl, ArrowLeft: -rtl }[e.key];
        if (d) { e.preventDefault(); var n = (i + d + btns.length) % btns.length; pick(n); btns[n].focus(); }
      });
      tabs.appendChild(b);
      return b;
    });
    var pick = function (n) {
      cards.forEach(function (c, i) {
        c.classList.toggle('m-on', i === n);
        btns[i].setAttribute('aria-selected', i === n ? 'true' : 'false');
        btns[i].tabIndex = i === n ? 0 : -1;
      });
    };
    pick(0);
    plat.parentNode.insertBefore(tabs, plat);
    plat.classList.add('m-tabbed');
  }

  // dots under the swiped rows
  all('.m-snap', main).forEach(function (row) {
    var items = row.classList.contains('m-shots') ? all('figure', row) : [].slice.call(row.children);
    var dots = document.createElement('div'), wait;
    dots.className = 'm-only m-dots';
    dots.setAttribute('aria-hidden', 'true');
    items.forEach(function () { dots.appendChild(document.createElement('i')); });
    row.parentNode.insertBefore(dots, row.nextSibling);
    function mark() {
      wait = 0;
      var r = row.getBoundingClientRect(), mid = r.left + r.width / 2, best = 0, gap = 1e9;
      items.forEach(function (it, i) { var b = it.getBoundingClientRect(), d = Math.abs(b.left + b.width / 2 - mid); if (d < gap) { gap = d; best = i; } });
      if (Math.abs(row.scrollLeft) < 8) best = 0;
      all('i', dots).forEach(function (d, i) { d.className = i === best ? 'on' : ''; });
    }
    row.addEventListener('scroll', function () { if (!wait) wait = requestAnimationFrame(mark); }, { passive: true });
    mark();
  });

  // all questions
  var more = main.querySelector('.m-more');
  if (more) more.addEventListener('click', function () {
    var list = more.previousElementSibling, next = list.querySelectorAll('details')[6];
    list.classList.add('m-allq');
    if (next) next.querySelector('summary').focus({ preventScroll: true });
  });

  // the first answer starts closed: on a phone it repeats the page the visitor has just read
  var first = main.querySelector('.th-faq details[open]');
  if (first && phone.matches) first.open = false;

  // booking bar: from the hero button's exit until the closing call to action
  var bar = document.getElementById('m-bar'), top = main.querySelector('.m-cta'), end = main.querySelector('.m-final');
  if (bar && top && end && 'IntersectionObserver' in window) {
    var past = false, done = false;
    // the watched area has no end below (hero button) or above (closing part), so a jump cannot skip over it
    var watch = function (el, area, set) {
      new IntersectionObserver(function (es) { set(es[es.length - 1].isIntersecting); bar.classList.toggle('on', past && !done); }, { rootMargin: area }).observe(el);
    };
    watch(top, '-72px 0px 99999px 0px', function (seen) { past = !seen; });
    watch(end, '99999px 0px 0px 0px', function (seen) { done = seen; });
  }

  function fit() {
    heads.forEach(function (h) {
      if (phone.matches) { h.setAttribute('role', 'button'); h.tabIndex = 0; say(h); }
      else ['role', 'tabindex', 'aria-expanded'].forEach(function (a) { h.removeAttribute(a); });
    });
  }
  fit();
  if (phone.addEventListener) phone.addEventListener('change', fit); else phone.addListener(fit);
})();
