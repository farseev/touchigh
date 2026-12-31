#!/usr/bin/env python3
"""Blog chrome in step with the home page (2026-12-16).

On every blog hub and article page, in every language:
  - the main nav carries the home page's sections (services, AI engine, how we work, price, FAQ) and Blog;
  - the closing call to action and the dark side box use the home page's closing call to action;
  - the footer has the home page's columns (services, company, get started, legal), tagline and bottom line;
  - each article's help box ("How ToucHigh helps") tells the home page's story: overseas social media lead
    generation for Chinese factories, what the monthly service includes, the price and the 30-minute call, then the
    article's own use-case line (landing page + ToucHigh PRO) where it has one
    (the per-article prop_* fields in i18n/articles are no longer shown);
  - Chinese pages (zh-Hans, zh-Hant) load /assets/js/lead-form.js, so booking opens the questionnaire as on the home page.

All wording is read from the home page (index.html: data-zh / data-en), and for the other languages from the
home page's translation memory (i18n/<code>.json), so the blog always says what the home page says.

  python3 tools/blog_chrome.py      # rewrite every blog page in place (idempotent)

articles.py and hub_i18n.py call apply() on each page they write.
"""
import glob
import html
import os
import re
import sys

sys.path.insert(0, os.path.dirname(__file__))
from site_config import L, PRO_URL  # noqa: E402
from localize import load_tm, sid, map_path  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CAL = "https://calendly.com/a-touchigh/30min"
E = html.escape
CJK = ("zh-Hans", "zh-Hant", "ja")
LEAD_FORM = '<script src="/assets/js/lead-form.js?v=4" defer></script>'   # raise v when the script changes: touchigh.com may cache it for 7 days
GAME = ('<link rel="stylesheet" href="/assets/css/campaign-game.css?v=3">', '<script src="/assets/js/campaign-game.js?v=2" defer></script>')
CSS_ID = "th-blog-chrome"
# Width (px) below which the nav links fold into the menu button, per language: header width the language needs
# with 14 px links (measured in Chromium, 2026-12-16) plus 10 px; never below the stylesheet's own 900 px.
NAV_FOLD = {"zh-Hans": 990, "en": 1070, "zh-Hant": 990, "ja": 1150, "ko": 1050, "th": 1190, "vi": 1265, "id": 1170, "ms": 1270,
            "hi": 1105, "fil": 1290, "es": 1335, "fr": 1185, "de": 1115, "pt": 1295, "ar": 1225, "ru": 1295}


# Languages whose booking button fits in the phone header next to the logo, language menu and menu button (checked at 360 px).
PHONE_CTA = ("zh-Hans", "zh-Hant", "en", "ja", "ko", "vi")


def css(hl):
    fold = NAV_FOLD.get(hl, 1180)
    phone = ('@media(max-width:600px){.nav-in{gap:10px}header .brand img{width:118px;height:auto}'
             'header .nav-right .btn-primary{display:inline-flex;padding:8px 12px;font-size:13px;line-height:1.2}}') if hl in PHONE_CTA else ''
    return ('<style id="%s">'
            '.foot-grid{grid-template-columns:1.4fr 1fr 1fr 1fr 1fr}'
            '.foot-bot a{display:inline;margin:0;font-size:13px;color:var(--g300)}'
            '.nav-links{gap:18px}.nav-links a{font-size:14px;white-space:nowrap}.nav-right{flex:none}'
            '.final .row .btn{max-width:100%%;white-space:normal;text-align:center}'
            '@media(max-width:%dpx){.nav-links{display:none}.nav-links.open{display:flex;flex-direction:column;position:absolute;top:66px;left:0;right:0;'
            'background:#fff;border-bottom:1px solid var(--g100);margin-left:0;padding:8px 24px 14px;gap:0;box-shadow:var(--sh-lg)}'
            '.nav-links.open a{padding:13px 2px;border-bottom:1px solid var(--g50);font-size:15px}.menu-btn{display:block}}'
            '@media(max-width:1000px){.foot-grid{grid-template-columns:1fr 1fr}}'
            '@media(max-width:560px){.foot-grid{grid-template-columns:1fr}.nav-right{gap:8px}.nav-right .btn-primary{padding:9px 14px;white-space:nowrap}'
            '.lm-btn .lm-txt,.lm-btn .lm-car{display:none}.lm-btn{padding:7px 9px}}'
            '%s</style>') % (CSS_ID, fold - 1, phone)

# Help box: home-page sentences, looked up by their English text in index.html (data-en).
BOX_EYEBROW = "Overseas social media lead generation for Chinese factories"
BOX_INTRO = ("Our own AI engine reads your overseas competitors and buyers. Then we run the factory's overseas social media: "
             "we make the content, publish on plan, reply to enquiries, and hand buyers who ask for a quote to your sales team.")
BOX_INTRO_ZH = "我们用自研 AI 引擎看懂海外同行和买家，再替工厂运营海外社媒：做内容、按计划发布、回复询盘，把来询价的海外买家交给您的业务员。"   # the Chinese home page leaves this sentence out
BOX_ITEMS = ("AI engine analyses competitors; a strategy report every month", "15 posts and 15 short videos a month",
             "Publishing on plan, replies to comments and messages", "Monthly data review; topics adjusted from the data",
             "200 leads committed in three months; refund if not satisfied")
# Price line (Carl, 2026-12-16: "每月不到 5000 人民币起"); RMB on the Simplified Chinese pages, US dollars everywhere else.
BOX_PRICE = {
    "zh-Hans": "按月付，每月不到 5000 人民币起。",
    "zh-Hant": "每月 US$750，按月付。",
    "en": "US$750 a month, paid monthly.",
    "ja": "月額US$750、月払いです。",
    "ko": "월 US$750, 월 단위 결제입니다.",
    "th": "US$750 ต่อเดือน ชำระรายเดือน",
    "vi": "US$750 mỗi tháng, thanh toán theo tháng.",
    "id": "US$750 per bulan, dibayar bulanan.",
    "ms": "US$750 sebulan, dibayar bulanan.",
    "hi": "US$750 प्रति माह, मासिक भुगतान।",
    "fil": "US$750 bawat buwan, buwanang bayad.",
    "es": "US$750 al mes, pago mensual.",
    "fr": "US$750 par mois, paiement mensuel.",
    "de": "US$750 pro Monat, monatliche Zahlung.",
    "pt": "US$750 por mês, pagamento mensal.",
    "ar": "US$750 شهريًا، بالدفع الشهري.",
    "ru": "US$750 в месяц, оплата помесячно.",
}

LANDINGS = ("/supplier-ai-visibility/", "/amazon-ads-autopilot/")


def click(event, loc):
    return ' onclick="try{gtag(\'event\',\'%s\',{location:\'%s\'})}catch(e){}"' % (event, loc)


_HOME = None
_TM = {}


def _attr(tag, name):
    m = re.search(r'\s%s="([^"]*)"' % re.escape(name), tag)
    return html.unescape(m.group(1)) if m else None


def home_parts():
    """Wording and links of the home page's nav, closing call to action and footer, from index.html."""
    global _HOME
    if _HOME:
        return _HOME
    s = open(os.path.join(ROOT, "index.html"), encoding="utf-8").read()
    links = lambda block: [(m.group(1), _attr(m.group(1), "data-zh"), _attr(m.group(1), "data-en"))  # noqa: E731
                           for m in re.finditer(r"(<a\s[^>]*>)", block)]
    nav = re.sub(r'<a class="th-nav-(?:login|book)".*?</a>', "", re.search(r'<nav class="th-navlinks".*?</nav>', s, re.S).group(0), flags=re.S)
    foot = re.search(r'<footer class="th-foot".*?</footer>', s, re.S).group(0)
    cols = []
    for n in re.finditer(r"<nav\b[^>]*>(.*?)</nav>", foot, re.S):
        h4 = re.search(r"(<h4[^>]*>)", n.group(1)).group(1)
        cols.append(((_attr(h4, "data-zh"), _attr(h4, "data-en")),
                     [(_attr(t, "data-href-zh") or _attr(t, "href"), z, e, 'target="_blank"' in t) for t, z, e in links(n.group(1))]))
    tag = re.search(r"<footer.*?(<p\s[^>]*>)", foot, re.S).group(1)
    copy, bot = re.findall(r"(<(?:span|bdi)\s[^>]*data-zh=[^>]*>)", foot)[-2:]   # © line with the company name, tagline
    ready = s.index('data-en="Ready when you are"')
    h2 = re.search(r"(<h2\s[^>]*>)", s[ready:]).group(1)
    p = re.search(r"(<p\s[^>]*data-zh=[^>]*>)", s[ready + len(h2):]).group(1)
    _HOME = {
        "nav": [(_attr(t, "href"), z, e) for t, z, e in links(nav)],
        "cols": cols,
        "tag": (_attr(tag, "data-zh"), _attr(tag, "data-en")),
        "copy": (_attr(copy, "data-zh"), _attr(copy, "data-en")),
        "bot": (_attr(bot, "data-zh"), _attr(bot, "data-en")),
        "cta_h": (_attr(h2, "data-zh-html"), _attr(h2, "data-en-html")),
        "cta_p": (_attr(p, "data-zh"), _attr(p, "data-en")),
        "no_zh": {_attr(t, "data-en") for t in re.findall(r"<a\s[^>]*\sdata-no-zh[^>]*>", nav + foot)},   # links the Chinese pages leave out
        "pairs": {html.unescape(e): html.unescape(z) for z, e in re.findall(r'data-zh="([^"]+)" data-en="([^"]*)"', s)},   # an empty data-zh: left out of the Chinese pages
    }
    return _HOME


def T(hl, pair, is_html=False):
    """Home-page wording in language hl: (zh-Hans, English) pair, else the translation memory."""
    zh, en = pair
    if hl == "zh-Hans":
        t = zh
    elif hl == "en":
        t = en
    else:
        code = L[hl]["code"]
        if code not in _TM:
            _TM[code] = load_tm(code)
        t = _TM[code].get(sid(en))
        if t is None:
            print("blog_chrome: no %s translation for %r, using English" % (code, en), file=sys.stderr)
            t = en
    return t if is_html else E(t, quote=False)


def home_url(hl):
    return "/" if hl == "zh-Hans" else ("/?lang=en" if hl == "en" else "/%s/" % L[hl]["code"])


def href_for(path, hl):
    if path.startswith("#"):
        return home_url(hl) + path
    if path.startswith("/"):
        return map_path(path, hl)
    return path


def nav_html(hl):
    H = home_parts()
    items = []
    for path, z, e in H["nav"]:
        if hl.startswith("zh") and e in H["no_zh"]:
            continue
        on = ' class="on"' if path.startswith("/blog/") else ""
        if path == PRO_URL:
            on = ' rel="noopener"' + click("pro_click", "blog_nav")
        items.append('\n      <a href="%s"%s>%s</a>' % (href_for(path, hl), on, T(hl, (z, e))))
    return '<nav class="nav-links" aria-label="Primary">%s\n    </nav>' % "".join(items)


def footer_html(hl):
    H = home_parts()
    cols = []
    for head, links in H["cols"]:
        a = []
        for path, z, e, blank in links:
            if hl.startswith("zh") and e in H["no_zh"]:
                continue
            href = href_for(path, hl)
            attrs = ""
            if href == CAL:
                attrs = ' target="_blank" rel="noopener" onclick="return book(event,\'blog_footer\')"'
            elif href == PRO_URL:
                attrs = ' rel="noopener"' + click("pro_click", "blog_footer")
            elif path in LANDINGS:
                attrs = click("landing_click", "blog_footer")
            elif href == "https://pro.touchigh.ai":
                attrs = ' rel="noopener"' + click("login_click", "blog_footer")
            elif href.startswith("http"):
                attrs = ' target="_blank" rel="noopener"' if blank else ' rel="noopener"'
            a.append('<a href="%s"%s>%s</a>' % (href, attrs, T(hl, (z, e))))
        cols.append("      <div><h4>%s</h4>%s</div>" % (T(hl, head), "".join(a)))
    return ('<footer>\n  <div class="wrap">\n    <div class="foot-grid">\n'
            '      <div><a class="brand" href="%s"><img src="/touchigh-lockup-on-dark.svg" alt="ToucHigh" width="143" height="28"></a>'
            '<p style="margin-top:12px;max-width:38ch;font-size:14px">%s</p></div>\n%s\n    </div>\n'
            '    <div class="foot-bot"><span><bdi dir="ltr">%s</bdi></span>'
            '<a class="beian" href="https://beian.miit.gov.cn/" target="_blank" rel="noopener noreferrer" translate="no">粤ICP备2024295011号-4</a>'
            '<span>%s</span></div>\n  </div>\n</footer>') % (home_url(hl), T(hl, H["tag"]), "\n".join(cols), T(hl, H["copy"]), T(hl, H["bot"]))


def cta(hl):
    H = home_parts()
    h = T(hl, H["cta_h"], is_html=True)
    flat = re.sub(r"\s*<br\s*/?>\s*", "" if hl in CJK else " ", h)
    return h, flat, T(hl, H["cta_p"])


def home_pair(en):
    zh = home_parts()["pairs"].get(en)
    if zh is None:
        raise ValueError("blog_chrome: %r is no longer on the home page" % en)
    return (zh, en)


def help_box(hl):
    """(eyebrow, inner HTML of the box body) in language hl."""
    items = "".join("<li>%s</li>" % T(hl, home_pair(x)) for x in BOX_ITEMS)
    sep = "" if hl in CJK else " "
    body = "<p>%s</p><ul>%s</ul><p>%s%s%s</p>" % (T(hl, (BOX_INTRO_ZH, BOX_INTRO)), items, E(BOX_PRICE[hl], quote=False), sep, cta(hl)[2])
    return T(hl, home_pair(BOX_EYEBROW)), body


def usecase(box):
    """The article's own use-case line (landing page + ToucHigh PRO), kept when the box is rewritten."""
    m = re.search(r'<p class="uc">.*?</p>', box, re.S)
    return m.group(0) if m else ""


def apply(page, hl):
    """Return the page with the home page's nav, call to action and footer (hl = the page's language)."""
    h, flat, p = cta(hl)
    n = 0
    page, k = re.subn(r'<nav class="nav-links" aria-label="Primary">.*?</nav>', lambda m: nav_html(hl), page, count=1, flags=re.S)
    n += k
    page = re.sub(r'(<header class="nav">\s*<div class="wrap nav-in">\s*<a class="brand" href=")[^"]*(")',
                  lambda m: m.group(1) + home_url(hl) + m.group(2), page, count=1)
    page, k = re.subn(r"<footer>.*?</footer>", lambda m: footer_html(hl), page, count=1, flags=re.S)
    n += k
    page = re.sub(r'(<section class="final"[^>]*>\s*<div class="eyebrow">[^<]*</div>\s*)<h2>.*?</h2>\s*<p>.*?</p>',
                  lambda m: m.group(1) + "<h2>%s</h2>\n  <p>%s</p>" % (h, p), page, count=1, flags=re.S)
    page = re.sub(r'(<div class="side-cta"><h4>ToucHigh</h4>)<p>.*?</p>', lambda m: m.group(1) + "<p>%s</p>" % flat, page, count=1, flags=re.S)
    if '<section class="prop"' in page:
        eb, pb = help_box(hl)
        page, k = re.subn(r'(<section class="prop"[^>]*>\s*<div class="ph"><div class="eyebrow">).*?(</div><h2>.*?</h2></div>\s*<div class="pb prose">).*?(</div>\s*<div class="pa">)',
                          lambda m: m.group(1) + eb + m.group(2) + pb + usecase(m.group(0)) + m.group(3), page, count=1, flags=re.S)
        if k != 1:
            raise ValueError("blog_chrome: help box not found")
    if n != 2:
        raise ValueError("blog_chrome: nav or footer not found")
    if "data-game=" in page and GAME[1] not in page:   # case studies carry the campaign game
        page = page.replace("</head>", GAME[0] + "\n</head>", 1).replace("</body>", GAME[1] + "\n</body>", 1)
    page = re.sub(r'<style id="%s">.*?</style>\n?' % CSS_ID, "", page, flags=re.S)
    page = page.replace("</head>", css(hl) + "\n</head>", 1)
    page = re.sub(r'<script src="/assets/js/lead-form\.js[^"]*" defer></script>', LEAD_FORM, page)   # current version
    if hl in ("zh-Hans", "zh-Hant"):
        if LEAD_FORM not in page:
            page = page.replace("</body>", LEAD_FORM + "\n</body>", 1)
    else:
        page = page.replace(LEAD_FORM + "\n", "")
    return page


def page_lang(page):
    return re.search(r'<html lang="([^"]+)"', page).group(1)


def main():
    files = sorted(glob.glob(os.path.join(ROOT, "blog", "**", "index.html"), recursive=True))
    changed = 0
    for f in files:
        s = open(f, encoding="utf-8").read()
        out = apply(s, page_lang(s))
        if out != s:
            open(f, "w", encoding="utf-8").write(out)
            changed += 1
    print("blog_chrome: %d of %d blog pages updated" % (changed, len(files)))


if __name__ == "__main__":
    main()
