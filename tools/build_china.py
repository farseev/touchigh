#!/usr/bin/env python3
"""Build the China edition of the site for touchigh.com (mainland hosting, ICP).

    python3 tools/build_china.py OUT_DIR

What it produces (a plain static folder; upload its contents to the web root of touchigh.com):
  * Simplified-Chinese pages are canonical on https://touchigh.com (so Baidu indexes them there)
    and carry a zh-CN / x-default hreflang cluster, with no duplicate-content conflict.
  * Only Simplified-Chinese and English pages are shipped; all other languages, their
    localized assets and their sitemaps are excluded from the China edition.
  * Nothing loads from Google: Google Fonts is replaced by self-hosted Inter + system CJK fonts, and the
    shared analytics loader (/assets/js/ta.js) never loads Google Analytics on touchigh.com; it loads
    Baidu Tongji instead once its key is set there.
  * sitemap.xml lists the touchigh.com Chinese URLs only (Baidu requires same-host URLs); robots.txt
    points to it.
  * ICP / public-security filing numbers, the China team's first-party tracker snippet (track.js) and
    search-engine verification tags come from tools/china_config.json and are added when filled in.
  * What touchigh.com should say or do differently from touchigh.ai is listed in tools/china_edits.json.
    Never edit the `china` branch by hand: the next push to main replaces it.

The repo is the single source: touchigh.ai is served from main by GitHub Pages, and the GitHub Action
.github/workflows/china-edition.yml runs this script on every push and publishes the result to the
`china` branch (download: https://github.com/farseev/touchigh/archive/refs/heads/china.zip).
"""
import hashlib
import json
import os
import re
import shutil
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
AI, COM = "https://touchigh.ai", "https://touchigh.com"
CFG_FILE = os.path.join(ROOT, "tools", "china_config.json")
EDITS_FILE = os.path.join(ROOT, "tools", "china_edits.json")

# Not part of the public site (repo tooling and docs)
SKIP_TOP = {".git", ".github", "tools", "CNAME", "AEO-GEO-README.md", "CHANGES-BLOG.md", "CHANGES-PRO.md",
            "README.md", ".gitignore", "i18n"}
GFONT = re.compile(r'[ \t]*<link[^>]*(?:fonts\.googleapis\.com|fonts\.gstatic\.com)[^>]*>\n?')
ALT = re.compile(r'<link rel="alternate" hreflang="([^"]+)" href="https://touchigh\.(?:ai|com)([^"]*)">')
URL = re.compile(r'https://touchigh\.ai(/[^"\'\s<>)\\]*)?')
HTML_LANG = re.compile(r'<html[^>]*\slang="([^"]+)"')

# China edition ships only Simplified Chinese and English; other locales stay off touchigh.com.
KEEP_LANGS = {"zh-Hans", "en"}
DROP_LANGS = {"ar", "de", "es", "fil", "fr", "hi", "id", "ja", "ko", "ms",
              "pt", "ru", "th", "vi", "zh-hant"}
DROP_LANG_SUFFIX = re.compile(r"-(%s)\.[a-z0-9]+$" % "|".join(sorted(DROP_LANGS)))
LMENU = re.compile(r"(<!--lmenu-->)(.*?)(<!--/lmenu-->)", re.S)
LMENU_ITEM = re.compile(r"[ \t]*<li><a [^>]*\bhreflang=\"([^\"]+)\"[^>]*>.*?</a></li>\n?", re.S)
HREFLANG = re.compile(r"(<!--hreflang-->)(.*?)(<!--/hreflang-->)", re.S)
HREFLANG_LINE = re.compile(r"[ \t]*<link rel=\"alternate\" hreflang=\"([^\"]+)\"[^>]*>\n?")
KEEP_HREFLANG = {"zh-Hans", "zh-CN", "en", "x-default"}
ALANGS = re.compile(r'<div class="a-langs">.*?</div>', re.S)
ALANGS_LINK = re.compile(r'<a [^>]*\bhreflang="([^"]+)"[^>]*>.*?</a>', re.S)


def tracked_files():
    try:
        out = subprocess.run(["git", "-C", ROOT, "ls-files", "-z"], capture_output=True, check=True).stdout
        files = [f for f in out.decode("utf-8").split("\0") if f]
        if files:
            return files
    except Exception:
        pass
    files = []
    for r, ds, fs in os.walk(ROOT):
        ds[:] = [d for d in ds if not d.startswith(".")]
        for f in fs:
            files.append(os.path.relpath(os.path.join(r, f), ROOT))
    return files


def page_path(rel):
    """repo file -> URL path ("blog/zh/x/index.html" -> "/blog/zh/x/")."""
    if rel == "index.html":
        return "/"
    if rel.endswith("/index.html"):
        return "/" + rel[: -len("index.html")]
    return "/" + rel


def keep_file(rel, lang_of):
    """Keep only zh-Hans / en HTML and assets that are not locale-specific."""
    parts = rel.split("/")
    if parts[0] in DROP_LANGS:
        return False
    if len(parts) > 2 and parts[0] == "blog" and parts[1] in DROP_LANGS:
        return False
    if rel.endswith(".html"):
        return lang_of.get(page_path(rel)) in KEEP_LANGS
    if DROP_LANG_SUFFIX.search(parts[-1]):
        return False
    return True


def trim_language_blocks(s):
    """Remove non-zh/en options from the language menu, hreflang cluster and
    the per-article "other language versions" block."""
    def _menu(m):
        body = LMENU_ITEM.sub(lambda x: x.group(0) if x.group(1) in KEEP_LANGS else "", m.group(2))
        return m.group(1) + body + m.group(3)

    def _hreflang(m):
        body = HREFLANG_LINE.sub(lambda x: x.group(0) if x.group(1) in KEEP_HREFLANG else "", m.group(2))
        return m.group(1) + body + m.group(3)

    def _alangs(m):
        body = ALANGS_LINK.sub(lambda x: x.group(0) if x.group(1) in KEEP_LANGS else "", m.group(0))
        return body if ALANGS_LINK.search(body) else ""

    s = LMENU.sub(_menu, s)
    s = HREFLANG.sub(_hreflang, s)
    s = ALANGS.sub(_alangs, s)
    return s


def china_edits():
    """tools/china_edits.json -> {file: [(find, replace)]}"""
    out = {}
    for e in json.load(open(EDITS_FILE, encoding="utf-8"))["edits"] if os.path.exists(EDITS_FILE) else []:
        out.setdefault(e["file"], []).append((e["find"], e["replace"]))
    return out


def edit(s, rel, edits):
    """Apply the edits of one file. Each text must be there exactly once, so an edit can't get lost without notice."""
    for find, replace in edits:
        if s.count(find) != 1:
            sys.exit("china_edits.json: this text is in %s %d times instead of once: %s" % (rel, s.count(find), find[:80]))
        s = s.replace(find, replace)
    return s


def main(out):
    cfg = json.load(open(CFG_FILE, encoding="utf-8")) if os.path.exists(CFG_FILE) else {}
    edits = china_edits()
    files = [f for f in tracked_files() if f.split("/")[0] not in SKIP_TOP and os.path.exists(os.path.join(ROOT, f))]
    if os.path.exists(out):
        shutil.rmtree(out)
    os.makedirs(out)

    # 1) language of every page (full set, so URL rewriting still knows every locale),
    #    then whitelist files for the China edition
    lang_of = {}
    for rel in files:
        if rel.endswith(".html"):
            head = open(os.path.join(ROOT, rel), encoding="utf-8", errors="ignore").read(4000)
            m = HTML_LANG.search(head)
            lang_of[page_path(rel)] = m.group(1) if m else ""
    files = [f for f in files if keep_file(f, lang_of)]

    def to_com(path):
        """True when an absolute touchigh.ai URL with this path should point to touchigh.com."""
        if not path:
            return True
        if "lang=en" in path:
            return False
        p = path.split("#")[0].split("?")[0]
        if p in lang_of or (p + "/") in lang_of:
            return lang_of.get(p, lang_of.get(p + "/")) == "zh-Hans"
        return True  # assets, feeds, images: same files on both hosts

    def rewrite_urls(s):
        return URL.sub(lambda m: (COM if to_com(m.group(1)) else AI) + (m.group(1) or ""), s)

    def fix_alternates(s):
        return ALT.sub(lambda m: '<link rel="alternate" hreflang="%s" href="%s%s">' % (
            m.group(1), COM if m.group(1) == "zh-CN" else AI, m.group(2)), s)

    beian = ""
    if cfg.get("icp"):
        parts = ['<a href="https://beian.miit.gov.cn/" target="_blank" rel="noopener">%s</a>' % cfg["icp"]]
        if cfg.get("psb") and cfg.get("psb_code"):
            parts.append('<a href="https://beian.mps.gov.cn/#/query/webSearch?code=%s" target="_blank" rel="noopener">%s</a>'
                         % (cfg["psb_code"], cfg["psb"]))
        beian = ('<div class="cn-beian" style="text-align:center;font-size:12px;line-height:1.8;padding:10px 16px 18px;'
                 'color:#8a8a8a">%s</div>\n' % " &nbsp;·&nbsp; ".join(parts))
    verify = ""
    for key, name in (("baidu_site_verification", "baidu-site-verification"),
                      ("google_site_verification", "google-site-verification"),
                      ("bing_site_verification", "msvalidate.01"),
                      ("sogou_site_verification", "sogou_site_verification"),
                      ("so360_site_verification", "360-site-verification")):
        if cfg.get(key):
            verify += '<meta name="%s" content="%s" />\n' % (name, cfg[key])

    missing = sorted(set(edits) - set(files))
    if missing:
        sys.exit("china_edits.json: not a file of the China edition: " + ", ".join(missing))
    # scripts and styles first: touchigh.com may cache them for 7 days, so an edited one gets a new ?v= on every page
    edited, fresh = {}, []
    for rel in edits:
        if not rel.endswith(".html"):
            edited[rel] = edit(open(os.path.join(ROOT, rel), encoding="utf-8").read(), rel, edits[rel])
            tag = hashlib.sha256(edited[rel].encode("utf-8")).hexdigest()[:8]
            fresh.append((re.compile(r'(/%s)(?:\?v=([\w.-]+))?(?=["\'])' % re.escape(rel)), tag))

    n_zh = n_en = n_html = 0
    for rel in files:
        src, dst = os.path.join(ROOT, rel), os.path.join(out, rel)
        os.makedirs(os.path.dirname(dst), exist_ok=True)
        if rel in edited:
            open(dst, "w", encoding="utf-8").write(edited[rel])
            continue
        if not rel.endswith(".html"):
            shutil.copy2(src, dst)
            continue
        s = edit(open(src, encoding="utf-8").read(), rel, edits.get(rel, []))
        for ref, tag in fresh:
            s = ref.sub(lambda m: "%s?v=%scn-%s" % (m.group(1), m.group(2) + "-" if m.group(2) else "", tag), s)
        n_html += 1
        s = trim_language_blocks(s)
        # Google Fonts -> self-hosted
        m = GFONT.search(s)
        if m:
            s = GFONT.sub("", s)
            s = s.replace("</head>", '<link rel="stylesheet" href="/assets/css/fonts-cn.css">\n</head>', 1)
        if lang_of.get(page_path(rel)) == "zh-Hans":
            n_zh += 1
            s = fix_alternates(rewrite_urls(s))
            s = s.replace('<html lang="zh-Hans"', '<html lang="zh-Hans" data-edition="cn"', 1)
        elif lang_of.get(page_path(rel)) == "en":
            n_en += 1
        if cfg.get("head_snippet") and not rel.startswith("login/") and "/assets/js/track.js" not in s:
            s = s.replace("</head>", cfg["head_snippet"] + "\n</head>", 1)
        if rel == "index.html" and verify:
            s = s.replace("</head>", verify + "</head>", 1)
        if beian and cfg["icp"] not in s:
            s = s.replace("</body>", beian + "</body>", 1)
        open(dst, "w", encoding="utf-8").write(s)

    # 2) sitemaps: touchigh.com lists only its own (Chinese) URLs
    for f in os.listdir(out):
        if f.startswith("sitemap") and f.endswith(".xml"):
            os.remove(os.path.join(out, f))
    zh = open(os.path.join(ROOT, "sitemap-zh-hans.xml"), encoding="utf-8").read()
    zh = re.sub(r"<loc>https://touchigh\.ai", "<loc>" + COM, zh)
    zh = re.sub(r"<image:loc>https://touchigh\.ai", "<image:loc>" + COM, zh)
    open(os.path.join(out, "sitemap-zh-hans.xml"), "w", encoding="utf-8").write(zh)
    idx = open(os.path.join(ROOT, "sitemap.xml"), encoding="utf-8").read()
    lastmod = re.search(r"<lastmod>([^<]+)</lastmod>", idx)
    open(os.path.join(out, "sitemap.xml"), "w", encoding="utf-8").write(
        '<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
        "  <sitemap>\n    <loc>%s/sitemap-zh-hans.xml</loc>\n    <lastmod>%s</lastmod>\n  </sitemap>\n</sitemapindex>\n"
        % (COM, lastmod.group(1) if lastmod else ""))

    # 3) robots.txt, Chinese RSS feed
    rb = open(os.path.join(ROOT, "robots.txt"), encoding="utf-8").read()
    rb = re.sub(r"(?m)^Sitemap:.*\n?", "", rb).rstrip() + "\n\nSitemap: %s/sitemap.xml\n" % COM
    open(os.path.join(out, "robots.txt"), "w", encoding="utf-8").write(rb)
    feed = os.path.join(out, "blog", "feed.xml")
    if os.path.exists(feed):
        s = open(feed, encoding="utf-8").read()
        open(feed, "w", encoding="utf-8").write(rewrite_urls(s))

    if edits:
        print("China-only edits: " + ", ".join("%s (%d)" % (f, len(e)) for f, e in sorted(edits.items())))
    print("China edition: %d pages (%d Simplified Chinese, %d English; other languages excluded) -> %s"
          % (n_html, n_zh, n_en, out))


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    main(os.path.abspath(sys.argv[1]))
