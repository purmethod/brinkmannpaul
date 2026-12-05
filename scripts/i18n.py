#!/usr/bin/env python3
"""Builds the language versions of brinkmannpaul.com from the English page.

dist/index.html and the sub pages in PAGES (the weekends booking page, the skyn and rye pre-order pages, their thank-you pages, the cyclemax, cutcake and compaz waitlists)
are the sources. i18n/<lang>.json
maps every English text unit
(the inner HTML of a paragraph, heading, link or item subtitle, plus the page
title, meta texts and labels) to its translation.

  python3 scripts/i18n.py extract   # writes i18n/units.json, the units to translate
  python3 scripts/i18n.py build     # writes dist/<lang>/index.html, the language's weekends and skyn pages,
                                    # and dist/sitemap.xml with every indexable page in every language

The build fails on any unit without a translation and on any translation that
changes the markup inside a unit (tags, links, classes), so a text change on
the English page cannot silently ship in English on the other pages.
"""
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
# Pages, relative to dist/; each language gets the same pages one folder down.
PAGES = ['', 'weekends/', 'weekends/thanks/', 'skyn/', 'skyn/thanks/', 'rye/', 'rye/thanks/', 'cyclemax/', 'cutcake/', 'compaz/']
I18N = ROOT / 'i18n'
SITE = 'https://brinkmannpaul.com/'
LANGS = {
    'de': {'locale': 'de_DE'},
    'fr': {'locale': 'fr_FR'},
    'es': {'locale': 'es_ES'},
    'ar': {'locale': 'ar_AR', 'dir': 'rtl'},
    'ru': {'locale': 'ru_RU'},
}

# Inner HTML of these elements is one unit; links inside a paragraph travel with it.
BLOCK = re.compile(r'<(p|h1|h2|h3|a|li|title|figcaption|label|button)(\s[^>]*)?>(.*?)</\1>', re.S)
ITEM_TYPE = re.compile(r'(<span class="item-type[^"]*">)(.*?)(</span>)', re.S)
HEADER_SPAN = re.compile(r'((?:</h1>|</a>)\s*<span>)(.*?)(</span>\s*</header>)', re.S)
META = re.compile(r'(<meta (?:name|property)="(?:description|og:title|og:description|og:image:alt|twitter:title|twitter:description)" content=")([^"]*)(")')
ATTR = re.compile(r'(\s(?:aria-label|alt|data-label-[a-z-]+)=")([^"]+)(")')
TAGS = re.compile(r'<[^>]+>')


def needs(text):
    return bool(re.search(r'[A-Za-zÀ-ÿ]', TAGS.sub('', text)))


def units(html):
    found = []

    def add(text):
        if needs(text) and text not in found:
            found.append(text)

    for match in BLOCK.finditer(html):
        tag, attrs, inner = match.groups()
        if tag == 'a' and attrs and 'hreflang=' in attrs:
            continue  # the language names stay as they are
        add(inner)
    for pattern in (ITEM_TYPE, HEADER_SPAN, META, ATTR):
        for match in pattern.finditer(html):
            if not in_language_link(match):
                add(match.group(2))
    return found


def in_language_link(match):
    """Language names (aria-label on a link with hreflang) stay in their own language."""
    text = match.string
    return 'hreflang=' in text[text.rfind('<', 0, match.start()):match.start()]


def translate(html, table, lang):
    missing, broken = [], []

    def look(text):
        if not needs(text):
            return text
        if text not in table:
            missing.append(text)
            return text
        value = table[text]
        if TAGS.findall(value) != TAGS.findall(text):
            broken.append(text)
        return value

    def block(match):
        tag, attrs, inner = match.groups()
        attrs = attrs or ''
        if tag == 'a' and 'hreflang=' in attrs:
            return match.group(0)
        return f'<{tag}{attrs}>{look(inner)}</{tag}>'

    html = BLOCK.sub(block, html)
    for pattern in (ITEM_TYPE, HEADER_SPAN, META, ATTR):
        html = pattern.sub(lambda m: m.group(0) if in_language_link(m) else m.group(1) + look(m.group(2)) + m.group(3), html)
    if missing or broken:
        for text in missing:
            print(f'{lang}: missing translation: {text[:90]}', file=sys.stderr)
        for text in broken:
            print(f'{lang}: markup changed in: {text[:90]}', file=sys.stderr)
        sys.exit(1)
    return html


def localise(html, lang, conf, page=''):
    url = f'{SITE}{lang}/{page}'
    html = html.replace('<html lang="en">', f'<html lang="{lang}"' + (f' dir="{conf["dir"]}"' if conf.get('dir') else '') + '>', 1)
    html = html.replace(f'<link rel="canonical" href="{SITE}{page}" />', f'<link rel="canonical" href="{url}" />', 1)
    html = html.replace(f'<meta property="og:url" content="{SITE}{page}" />', f'<meta property="og:url" content="{url}" />', 1)
    html = html.replace('<meta property="og:locale" content="en_US" />', f'<meta property="og:locale" content="{conf["locale"]}" />', 1)
    # The pages live one folder down: local files are addressed from the site root.
    html = re.sub(r'(\s(?:src|href|srcset)=")(?![a-z]+:|/|#)([^"]+")', r'\1/\2', html)
    # Links to pages stay in the language: the start page, its anchors and the sub pages.
    html = re.sub(r'<a\s[^>]*>', lambda m: m.group(0) if 'hreflang=' in m.group(0) else
                  re.sub(r'href="/(#[^"]*|(?:weekends|skyn|rye|cyclemax|cutcake|compaz|research)/[^"]*)?"', lambda h: f'href="/{lang}/{h.group(1) or ""}"', m.group(0)), html)
    # The current language is the one marked in the selector.
    html = html.replace(' aria-current="page">en</a>', '>en</a>', 1)
    html = re.sub(rf'(<a href="/{lang}/{page}" hreflang="{lang}" lang="{lang}"[^>]*)>', r'\1 aria-current="page">', html, count=1)
    return html


def sitemap(sources):
    """Every indexable page in every language, each listing its translations."""
    langs = ['en', *LANGS]
    urls = []
    for page, html in sources.items():
        if 'noindex' in html:
            continue
        links = ''.join(f'\n    <xhtml:link rel="alternate" hreflang="{lang}" href="{SITE}{"" if lang == "en" else lang + "/"}{page}" />'
                        for lang in langs)
        links += f'\n    <xhtml:link rel="alternate" hreflang="x-default" href="{SITE}{page}" />'
        urls += [f'  <url>\n    <loc>{SITE}{"" if lang == "en" else lang + "/"}{page}</loc>{links}\n  </url>' for lang in langs]
    # The research journal: its list and every article, written by scripts/research.py.
    for page in ['research/'] + sorted(f'research/{d.name}/' for d in (ROOT / 'dist' / 'research').iterdir() if (d / 'index.html').exists()):
        links = ''.join(f'\n    <xhtml:link rel="alternate" hreflang="{lang}" href="{SITE}{"" if lang == "en" else lang + "/"}{page}" />'
                        for lang in langs)
        links += f'\n    <xhtml:link rel="alternate" hreflang="x-default" href="{SITE}{page}" />'
        urls += [f'  <url>\n    <loc>{SITE}{"" if lang == "en" else lang + "/"}{page}</loc>{links}\n  </url>' for lang in langs]
    # The master thesis as a book, english only, written by scripts/build_thesis.mjs.
    if (ROOT / 'dist' / 'master-thesis' / 'index.html').exists():
        urls.append(f'  <url>\n    <loc>{SITE}master-thesis/</loc>\n  </url>')
        for lang in ['en', *LANGS]:
            if (ROOT / 'dist' / 'master-thesis' / lang / 'index.html').exists():
                urls.append(f'  <url>\n    <loc>{SITE}master-thesis/{lang}/</loc>\n  </url>')
    xml = ('<?xml version="1.0" encoding="UTF-8"?>\n'
           '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n'
           + '\n'.join(urls) + '\n</urlset>\n')
    (ROOT / 'dist' / 'sitemap.xml').write_text(xml)
    print(f'sitemap: {len(urls)} pages')


def main():
    command = sys.argv[1] if len(sys.argv) > 1 else 'build'
    sources = {page: (ROOT / 'dist' / page / 'index.html').read_text() for page in PAGES}
    if command == 'extract':
        I18N.mkdir(exist_ok=True)
        found = []
        for html in sources.values():
            found += [text for text in units(html) if text not in found]
        (I18N / 'units.json').write_text(json.dumps(found, ensure_ascii=False, indent=1) + '\n')
        print(f'{len(found)} units')
        return
    for lang, conf in LANGS.items():
        table = json.loads((I18N / f'{lang}.json').read_text())
        for page, html in sources.items():
            out = ROOT / 'dist' / lang / page / 'index.html'
            out.parent.mkdir(parents=True, exist_ok=True)
            out.write_text(localise(translate(html, table, lang), lang, conf, page))
            print(f'{lang}: {out.relative_to(ROOT)}')
    sitemap(sources)


if __name__ == '__main__':
    main()
