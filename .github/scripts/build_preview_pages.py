"""Build a review copy of the whole site for GitHub Pages under a sub-path.

usage: build_preview_pages.py <base path, e.g. /touchigh> <out dir>

- Root-relative links ("/blog/", "/media/x.jpg", srcset lists, CSS url(/...),
  and escaped links inside data-*-html attributes) get the base path in front.
- Every page is marked noindex and robots.txt disallows everything, so this copy
  stays out of search engines; canonical links still point to touchigh.ai.
- CNAME, .git, .github, tools/ and i18n/ are left out.
Analytics: assets/js/ta.js loads nothing on hosts other than touchigh.ai / touchigh.com.
"""
import os, re, shutil, sys

base = sys.argv[1].rstrip('/')
out = sys.argv[2]
SKIP_DIRS = {'.git', '.github', 'tools', 'i18n', os.path.basename(out)}
SKIP_FILES = {'CNAME'}

# data-zh / data-en hold page text such as "/月", never a link
ATTR = re.compile(r'(\s(?!srcset=|data-(?:zh|en)=)[A-Za-z_:][-A-Za-z0-9_:.]*=")/(?!/)')
SRCSET = re.compile(r'(\ssrcset=")([^"]*)"')
ESCAPED = re.compile(r'((?:href|src)=&quot;)/(?!/)')
CSSURL = re.compile(r'url\((["\']?)/(?!/)')
ROBOTS = re.compile(r'<meta name="robots" content="[^"]*"\s*/?>')
NOINDEX = '<meta name="robots" content="noindex, nofollow">'


def fix_srcset(m):
    return m.group(1) + re.sub(r'(^|,\s*)/(?!/)', lambda k: k.group(1) + base + '/', m.group(2)) + '"'


def fix_html(s):
    s = SRCSET.sub(fix_srcset, s)
    s = ATTR.sub(lambda m: m.group(1) + base + '/', s)
    s = ESCAPED.sub(lambda m: m.group(1) + base + '/', s)
    s = CSSURL.sub(lambda m: 'url(' + m.group(1) + base + '/', s)
    if ROBOTS.search(s):
        s = ROBOTS.sub(NOINDEX, s)
    else:
        s = re.sub(r'(<head[^>]*>)', r'\1' + NOINDEX, s, count=1)
    return s


pages = 0
for root, dirs, files in os.walk('.'):
    dirs[:] = [d for d in dirs if d not in SKIP_DIRS]
    for fn in files:
        src = os.path.join(root, fn)
        rel = os.path.relpath(src, '.')
        if rel in SKIP_FILES:
            continue
        dst = os.path.join(out, rel)
        os.makedirs(os.path.dirname(dst), exist_ok=True)
        if fn.endswith('.html'):
            s = open(src, encoding='utf-8').read()
            open(dst, 'w', encoding='utf-8').write(fix_html(s))
            pages += 1
        elif fn.endswith('.css'):
            s = open(src, encoding='utf-8').read()
            open(dst, 'w', encoding='utf-8').write(CSSURL.sub(lambda m: 'url(' + m.group(1) + base + '/', s))
        else:
            shutil.copy2(src, dst)

open(os.path.join(out, 'robots.txt'), 'w').write('User-agent: *\nDisallow: /\n')
open(os.path.join(out, '.nojekyll'), 'w').write('')
print('pages', pages, 'base', base)
