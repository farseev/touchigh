# tools/ — site generators and checks

All generators are Python 3 standard library only, except `og.py` (Open Graph cards, needs Pillow).
Run everything from the repo root.

| Script | What it does |
| --- | --- |
| `site_config.py` | The 17 site languages (zh-Hans default + en + 15), hreflang codes, URL scheme. |
| `make_landings.py` | Builds the bilingual (zh-Hans / `?lang=en`) landing pages `/supplier-ai-visibility/` and `/amazon-ads-autopilot/` on the `/pro/` design system (CSS copied from `pro/index.html`). |
| `registry.py` | Scans existing article pages (title, dek, hero, versions per language). |
| `articles.py` | Renders all 72 articles from `i18n/articles/<slug>/meta.json` + `<hl>.txt` (one text file per language) with the existing article template, BlogPosting (workTranslation/translationOfWork), FAQPage, BreadcrumbList. Versions translated from English get their internal links pointed at the reader's language where that page exists. |
| `import_legacy.py` | One-off: converted the 60 hand-built article pages into `i18n/articles/<slug>/` (`"legacy": true` in meta.json). Per-language chrome wording, OG image, wordCount, related list and sources that differed from the defaults are kept in meta.json (`ui`, `og_by_lang`, `words_by_lang`, `related_by_lang`, …) so the pages render as before. |
| `article_i18n.py` | Segmented translation path for articles. Source = every article's `en.txt`; segments (title, SEO title, description, dek, Q/A, takeaways, alt, body blocks, insight, help box, FAQ, note, tags, keywords) keyed by sha1[:10] of the English, inline markup as `<g1>…</g1>` / `<x1/>`. Translation memory `i18n/articles_tm/<code>.json`, English in `i18n/articles_tm/source.json`. `export` writes `<code>.todo.tsv` files, `merge <code> f.tsv`, `write <code>` creates `<hl>.txt` (marked `# generated`) only for 100 %-translated articles, `status`. Hand-written versions (e.g. the zh-Hant and Spanish originals) are never overwritten. |
| `hubs.py` | Adds rendered articles to the zh/en hubs (cards, Blog JSON-LD, count) and RSS feeds. |
| `traction_links.py` | Adds the use-case line (landing page + ToucHigh PRO) to the six traction articles. |
| `localize.py` | Renders home, /pro/ and both landing pages into the 15 further languages from `i18n/<code>.json` (segments = the page's `data-en` values, alt/aria-label, demo captions, head metadata from `i18n/pages.json`). `todo <code>` lists untranslated segments, `merge <code> file.tsv` imports `id<TAB>translation` lines. Pages are only built at ≥ 97 % coverage. |
| `hub_i18n.py` | Renders `/blog/<code>/` from the English hub; cards use the article in that language when it exists, otherwise the English version. |
| `blog_chrome.py` | Keeps the blog's nav, closing call to action, footer and each article's help box ("How ToucHigh helps") in step with the home page (wording read from `index.html` and the home page's translation memory); Chinese blog pages load `assets/js/lead-form.js`. Applied by `articles.py` and `hub_i18n.py`; `python3 tools/blog_chrome.py` rewrites every blog page. The per-article `prop_*` fields are no longer shown. |
| `case_articles.py` | Writes the case-study article sources (`i18n/articles/*-case-study/`) from the campaign game's data in `assets/game/<lang>/` and the wording in `i18n/cases.json`. The game itself is `assets/js/campaign-game.js` + `assets/css/campaign-game.css`; `[data-game]` buttons or `#play=<case>` open it. NB: `assets/` is in .gitignore, so add new files there with `git add -f`. |
| (home page) factory tour | "See how a factory markets overseas": `assets/js/factory-tour.js` + `assets/css/factory-tour.css`, opened by the hero card or `#factory`, `#factory=<case>`, `#factory=<case>/<step 1-6>`. The look and the way of playing are the campaign builder's: it uses `campaign-game.css` (`ic-*`, `wg-*`) as it is, and `factory-tour.css` only adds the factory parts (`ft-*`, and `fp` for the sample post, video and article drawn in CSS). A change to `campaign-game.css` shows in both. Six steps in the order of the home page, each with "we do / you do / you get". Numbers, order, pictures (`mats`, `alt`, `art`, and `pics` = the small ones of steps 1, 2, 5 and 6: `head`, one per topic in `topics`, one per content direction in `dirs`, `lead`; all in `assets/game/img/f/`; buyers' portraits, `faces`, in `assets/game/img/p/`) and the English sample content: `assets/game/factory/cases.json`; wording: `assets/game/factory/<lang>.json`, one file per language with the same fields as `en.json` (`check_site.py` compares them; `tr` = the translation under the English samples, empty in `en.json`). The cases come from pilot clients: keep names, logos and results out. Chats and buyers are invented and labelled so. The pictures of the competitors' topics are stock photos, labelled by `pics_note`. After a change raise `?v=` of both files in `index.html`; the script passes it on to the JSON. "Ask for a change" in step 4 really changes the piece: another picture (`alt`), another English headline with the same meaning (`en.alt`, so the translation below it stays right) or the next day. |
| `langmenu.py` | The shared accessible language menu (`assets/css/lang-menu.css`, `assets/js/lang-menu.js`) and the hreflang cluster. |
| `sitemaps.py` | `sitemap-<hl>.xml` per language + the index at `/sitemap.xml`; updates robots.txt. |
| `build_i18n.py` | Runs everything above in order (static pages, hubs, articles, menus on every page, sitemaps). |
| `track_links.py` | Adds the missing click event to Log in, research paper and home page blog links. `build_i18n.py` runs it last; run it by hand after rebuilding articles, blog pages or landing pages. |
| `og.py` | 1200×630 OG cards (text left, artwork right). |
| `check_site.py` | Click tracking on booking, Log in, blog and paper links; Calendly / questionnaire script loading; phone menu button and Log in in the header; JSON-LD parses, one `<h1>`, self-canonical, hreflang targets exist and are reciprocal, internal links/assets resolve, sitemaps/feeds are valid XML. Exit 1 on errors. |
| `browser_check.cjs` | Opens every language's home page and one page of each other type in Chrome at 6 widths (360–1280 px), looks for text printed over other text, split numbers and text outside its button on the home pages (also with letters 5% wider, as phones use other fonts), uses the menu, taps every tracked link and checks that exactly one GA event is sent and that booking opens the right thing: on Chinese pages exactly the questionnaire in `lead-form.js`, also from a phone browser. Needs `npm install --no-save playwright-core` and Chrome. Exit 1 on failures. |

GA4 (G-XCXZPEFP94) events used by the generated pages follow the existing pattern
(`try{gtag('event',…)}catch(e){}`): `book_call_click` (via `book(event,'<location>')`), `login_click`,
`blog_click`, `paper_click`, `pro_click` (links to pro.touchigh.ai), `landing_click`
(article → landing page), `language_switch`, and `generate_lead` (a meeting was booked in the Calendly popup; sent by
`assets/js/ta.js` with the button's location: count this one as the conversion). Factory tour on the home page (never called a game to visitors): `play_game_click`, `game_start`, `game_step`, `game_autofill`, `game_preview`, `game_price_click`,
`game_complete`, `game_replay`, each with `case` = the factory id. Campaign builder (now only in the blog's brand case studies; engine `assets/js/campaign-game.js`,
wording and cases per language in `assets/game/play/<lang>/`): `game_ship` (ad put into a channel), `game_autofill`, `game_preview`, `play_game_click` (button, with location), `game_start`,
`game_step`, `game_complete`, `game_case_study_click`, `game_replay`.
On touchigh.com `ta.js` passes the same events to the China team's `track.js` and to Baidu Tongji (`_trackEvent`: category
`booking` for the booking button, form and booked meeting, `site` for the rest; label = location), so a new event needs only the `gtag` call.
On Chinese pages `lead-form.js` takes over the booking links and sends the same
`book_call_click`, then `lead_form_go` as the questionnaire (`WEB_FORM_URL` in that file) opens. `lead_form_open` belongs to
the old WeCom popup and is sent only while `WEB_FORM_URL` is empty. With `PUSH` set, or once the receiver at `SUBMIT_URL` answers, Chinese
pages open our own form instead: `lead_form_open` when it opens, `generate_lead` (`form: 'booking'`) when the receiver has stored the booking
(without receiver: when WeCom has answered), `lead_form_error` when it could not be sent. The receiver: `tools/BOOKING-API-zh.md`. After changing `lead-form.js`, raise its `?v=` in
`index.html`, `tools/blog_chrome.py`, `tools/make_landings.py` and by hand in the Chinese legal pages: touchigh.com may cache scripts for 7 days.

**Changes for touchigh.com only.** The `china` branch is built from main on every push and replaced each time, so an edit made
in that branch is lost. Add it to `tools/china_edits.json` instead: the file, the text to find (as in this repo, there exactly once,
otherwise the build stops) and the text to put there. Look at the result with `python3 tools/build_china.py <new folder>`: it replaces everything in that folder.

Before replacing a page's HTML (a redesign, an export from a design tool), run both checks on the result:
the `onclick` handlers, the booking code and the phone menu are easy to lose and nothing looks broken on a desktop.
The Site checks workflow runs them on every pull request and before the preview site is published.

Article translation workflow: `python3 tools/article_i18n.py export` (todo files for translators) → translators fill
`<code>.out.tsv` → `python3 tools/article_i18n.py merge <code> <code>.out.tsv && python3 tools/article_i18n.py write <code>`
→ `python3 tools/og.py articles <hl>` → `python3 tools/build_i18n.py <code>` → `python3 tools/check_site.py`. A language's
hub (`/blog/<code>/`) shows the translated card as soon as the article exists in that language, the English card otherwise.
When an English article changes, its changed segments become untranslated again and `write` withdraws that language version
until they are translated.

Typical new-article workflow: write `i18n/articles/<slug>/zh-Hans.txt` and `en.txt` (+ `meta.json`), then
`python3 tools/articles.py && python3 tools/og.py articles && python3 tools/hubs.py && python3 tools/check_site.py`.

## Language URL scheme

| Page | zh-Hans (x-default) | English | Other languages (`<code>` = zh-hant, ja, ko, th, vi, id, ms, hi, fil, es, fr, de, pt, ar, ru) |
| --- | --- | --- | --- |
| Home | `/` | `/?lang=en` | `/<code>/` |
| ToucHigh PRO | `/pro/` | `/pro/?lang=en` | `/<code>/pro/` |
| Landing pages | `/supplier-ai-visibility/`, `/amazon-ads-autopilot/` | `…/?lang=en` | `/<code>/supplier-ai-visibility/`, `/<code>/amazon-ads-autopilot/` |
| Blog hub | `/blog/` | `/blog/en/` | `/blog/<code>/` |
| Article | existing URLs unchanged (`/blog/<slug>/`, `/blog/zh/<slug>/`, `/blog/en/<slug>/`) | | `/blog/<code>/<slug>/` |

Every page carries the full hreflang cluster of the versions that exist (x-default = Simplified Chinese) and the
same language menu. Adding a language to an article = add `i18n/articles/<slug>/<hl>.txt`, then run `build_i18n.py`.
