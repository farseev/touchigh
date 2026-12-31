#!/usr/bin/env python3
"""Site checker (stdlib only). Run from anywhere:  python3 tools/check_site.py

Checks every HTML page for: click tracking, booking and the phone menu (check_interactions), JSON-LD that parses, exactly one <h1>, a canonical whose target exists and
points back at the page's own file (self-canonical), hreflang targets that exist (and a reciprocal
cluster), lang/dir attributes, and internal links / assets that resolve to files. Also validates every
sitemap*.xml as XML, checks that each <loc> resolves, and that the factory tour has the same fields in
every language (check_factory_tour). Exit code 1 on any error.
"""
import glob
import json
import os
import re
import sys
import xml.etree.ElementTree as ET
from html.parser import HTMLParser

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = "https://touchigh.ai"
sys.path.insert(0, os.path.dirname(__file__))
from site_config import L  # noqa: E402

errors, warns = [], []
REDIRECT = re.compile(r"(?:^|/)(?:login|pro)/index\.html$")  # redirect stubs to pro.touchigh.ai


def target_file(path):
    p = path.split("#")[0].split("?")[0]
    if not p.startswith("/"):
        return None
    p = p.lstrip("/")
    full = os.path.join(ROOT, p)
    if p == "" or p.endswith("/"):
        return os.path.join(full, "index.html")
    return full


class P(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.h1 = 0
        self.links = []
        self.canon = None
        self.alts = []
        self.html_attrs = {}
        self.ids = set()
        self.frags = []

    def handle_starttag(self, tag, attrs):
        d = dict(attrs)
        if "id" in d:
            self.ids.add(d["id"])
        if tag == "html":
            self.html_attrs = d
        if tag == "h1":
            self.h1 += 1
        if tag == "link" and d.get("rel") == "canonical":
            self.canon = d.get("href")
        if tag == "link" and d.get("rel") == "alternate" and d.get("hreflang"):
            self.alts.append((d["hreflang"], d.get("href")))
        for k in ("href", "src", "poster"):
            v = d.get(k)
            if v and tag != "link" or (tag == "link" and k == "href" and d.get("rel") in ("stylesheet", "icon", "apple-touch-icon", "manifest")):
                if v:
                    self.links.append(v)
        if tag in ("source", "img") and d.get("srcset"):
            for part in d["srcset"].split(","):
                u = part.strip().split(" ")[0]
                if u:
                    self.links.append(u)


def page_url_of(f):
    rel = os.path.relpath(f, ROOT).replace(os.sep, "/")
    return "/" + (rel[:-len("index.html")] if rel.endswith("index.html") else rel)


A_TAG = re.compile(r"<a\s[^>]*>")
HOMES = {"index.html"} | {c["code"] + "/index.html" for c in L.values()}


def check_interactions(rel, s):
    """Things a redesign can silently drop: click tracking, the booking popup, the phone menu and Log in.
    (12-15 the home page was rewritten in one go and lost all of them, in all 17 languages.)"""
    def err(msg):
        errors.append("%s: %s" % (rel, msg))

    if "/assets/js/ta.js" not in s or "gtag('config','G-XCXZPEFP94'" not in s.replace(", '", ",'"):
        err("analytics loader (ta.js + gtag config) missing")
    lang = re.search(r'<html[^>]*\slang="([^"]+)"', s)
    zh = bool(lang) and lang.group(1).lower().startswith("zh")
    head = re.search(r"<header\b.*?</header>", s, re.S)
    head = head.group(0) if head else ""
    home = rel in HOMES
    booking = False
    for a in A_TAG.findall(s):
        href = re.search(r'\shref="([^"]*)"', a)
        href = href.group(1) if href else ""
        if href.startswith("https://calendly.com/"):
            booking = True
            if not re.search(r"onclick=\"return book\(event,'[\w-]+'\)\"", a):
                err("booking link without onclick=\"return book(event,'<location>')\"")
        elif href.startswith("https://pro.touchigh.ai") and (home or a in head) and not re.search("'(login|pro)_click'", a):
            err("link to pro.touchigh.ai without a login_click or pro_click event")
        elif home and re.match(r"/blog/", href) and "data-short" not in a and "'blog_click'" not in a:
            err("blog link %s without a blog_click event" % href)
        elif home and re.match(r"https://(dl\.acm|doi)\.org/", href) and "'paper_click'" not in a:
            err("paper link %s without a paper_click event" % href)
    if booking:
        if "window.book=function" not in s:
            err("booking links but no window.book()")
        if (zh or 'data-setlang="zh"' in s) and "/assets/js/lead-form.js" not in s:
            err("Chinese page with booking links but no lead-form.js")
        if not zh and "assets.calendly.com/assets/external/widget.js" not in s:
            err("booking links but the Calendly widget is never loaded")
    if re.search(r"<nav\b", head):
        if not re.search(r'class="(?:th-menu|menu-btn)"', head):
            err("header has a nav but no menu button for phones")
        if "https://pro.touchigh.ai" not in head:
            err("header has no Log in link")


def check_page(f, hreflang_map):
    s = open(f, encoding="utf-8").read()
    rel = os.path.relpath(f, ROOT)
    if REDIRECT.search(rel):
        return
    check_interactions(rel.replace(os.sep, "/"), s)
    p = P()
    p.feed(s)
    for m in re.finditer(r'<script type="application/ld\+json">(.*?)</script>', s, re.S):
        try:
            ld = json.loads(m.group(1))
        except Exception as e:  # noqa: BLE001
            errors.append("%s: JSON-LD does not parse (%s)" % (rel, e))
            continue
        for sel in (ld.get("speakable") or {}).get("cssSelector", []) if isinstance(ld, dict) else []:
            t = sel.split()[0]
            if not re.search(r'\sid="%s"' % re.escape(t[1:]) if t[0] == "#" else r'\sclass="(?:[^"]*\s)?%s[\s"]' % re.escape(t[1:]), s):
                errors.append("%s: speakable selector %s matches nothing" % (rel, sel))
    if p.h1 != 1:
        errors.append("%s: %d <h1> elements" % (rel, p.h1))
    lang = p.html_attrs.get("lang")
    if not lang:
        errors.append("%s: missing <html lang>" % rel)
    elif lang in L and L[lang]["dir"] == "rtl" and p.html_attrs.get("dir") != "rtl":
        errors.append("%s: rtl language without dir=rtl" % rel)
    me = page_url_of(f)
    if not p.canon:
        errors.append("%s: no canonical" % rel)
    else:
        c = p.canon.replace(SITE, "")
        tf = target_file(c)
        if not tf or os.path.normpath(tf) != os.path.normpath(f):
            errors.append("%s: canonical %s is not self" % (rel, p.canon))
    hl = {}
    for code, href in p.alts:
        if href.startswith("https://touchigh.com"):
            continue  # China edition alternate (zh-CN), served from the mainland host
        u = href.replace(SITE, "")
        tf = target_file(u)
        if not tf or not os.path.exists(tf):
            errors.append("%s: hreflang %s -> %s missing" % (rel, code, href))
        hl[code] = u
    if p.alts and "x-default" not in hl:
        errors.append("%s: hreflang without x-default" % rel)
    if p.canon:
        hreflang_map[p.canon.replace(SITE, "")] = (rel, hl)
    for u in p.links:
        if u.startswith("//") or u.startswith("http") or u.startswith("mailto:") or u.startswith("tel:") or u.startswith("data:") or u.startswith("javascript:"):
            continue
        if u.startswith("#"):
            if len(u) > 1 and u[1:] not in p.ids:
                warns.append("%s: fragment %s not found" % (rel, u))
            continue
        if not u.startswith("/"):
            u = me + u if me.endswith("/") else os.path.dirname(me) + "/" + u
        tf = target_file(u)
        if tf and not os.path.exists(tf):
            errors.append("%s: broken internal link %s" % (rel, u))


def check_clusters(hmap):
    """Every page listed in a cluster must list the same cluster back (reciprocity)."""
    for url, (rel, hl) in hmap.items():
        for code, u in hl.items():
            if code == "x-default":
                continue
            other = hmap.get(u)
            if other is None:
                continue
            if url not in other[1].values():
                errors.append("%s: hreflang %s -> %s is not reciprocal" % (rel, code, u))


def check_sitemaps():
    for f in sorted(glob.glob(os.path.join(ROOT, "sitemap*.xml"))):
        rel = os.path.relpath(f, ROOT)
        try:
            tree = ET.parse(f)
        except ET.ParseError as e:
            errors.append("%s: invalid XML (%s)" % (rel, e))
            continue
        for loc in tree.iter():
            if loc.tag.endswith("}loc") and loc.text and loc.text.startswith(SITE):
                u = loc.text.replace(SITE, "")
                tf = target_file(u)
                if tf and not os.path.exists(tf):
                    errors.append("%s: <loc> %s missing" % (rel, loc.text))


def check_factory_tour():
    """assets/game/factory/: every language has the same fields and placeholders as English, and every picture exists."""
    base = os.path.join(ROOT, "assets", "game", "factory")
    load = lambda name: json.load(open(os.path.join(base, name + ".json"), encoding="utf-8"))
    en, cases = load("en"), load("cases")

    def walk(a, b, path, rel):
        if type(a) is not type(b) or (isinstance(a, list) and len(a) != len(b)) or (isinstance(a, dict) and set(a) != set(b)):
            errors.append("%s: %s has another shape than en.json" % (rel, path or "the file"))
        elif isinstance(a, dict):
            for k in a:
                walk(a[k], b[k], path + "." + k, rel)
        elif isinstance(a, list):
            for i, x in enumerate(a):
                walk(x, b[i], "%s[%d]" % (path, i), rel)
        elif sorted(re.findall(r"\{\w+\}", a)) != sorted(re.findall(r"\{\w+\}", b)) or (not b.strip() and ".tr." not in path):
            errors.append("%s: %s is empty or lost a placeholder" % (rel, path))

    for hl in L:
        name = {"zh-Hans": "zh"}.get(hl, hl.lower())
        rel = "assets/game/factory/%s.json" % name
        try:
            walk(en, load(name), "", rel)
        except (OSError, ValueError) as e:
            errors.append("%s: %s" % (rel, e))
    for name, c in cases["cases"].items():
        for m in ["f/" + p for p in c["mats"][:2] + c["alt"] + [c["art"]]] + ["p/" + p for p in c["faces"]]:
            if not os.path.exists(os.path.join(ROOT, "assets", "game", "img", *(m + ".webp").split("/"))):
                errors.append("factory tour, %s: picture %s is missing" % (name, m))


def main():
    hmap = {}
    files = [f for f in glob.glob(os.path.join(ROOT, "**", "*.html"), recursive=True) if "/.git/" not in f and "/tools/" not in f]
    for f in sorted(files):
        check_page(f, hmap)
    check_clusters(hmap)
    check_sitemaps()
    check_factory_tour()
    for xf in glob.glob(os.path.join(ROOT, "**", "feed.xml"), recursive=True):
        try:
            ET.parse(xf)
        except ET.ParseError as e:
            errors.append("%s: invalid XML (%s)" % (os.path.relpath(xf, ROOT), e))
    for w in warns[:30]:
        print("warn:", w)
    for e in errors:
        print("ERROR:", e)
    print("%d pages checked, %d errors, %d warnings" % (len(files), len(errors), len(warns)))
    sys.exit(1 if errors else 0)


if __name__ == "__main__":
    main()
