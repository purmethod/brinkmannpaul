#!/usr/bin/env python3
"""Reads the layout of the original master thesis (InDesign PDF) for scripts/build_thesis.mjs.

  python3 scripts/thesis_extract.py <original.pdf> [--layout-only]

Writes
  thesis/layout.json                one entry per original page: text columns, spaced
                                    headings (horizontal or turned), page number, captions
  dist/master-thesis/pages/pNN.webp the page with every word removed: photos, maps and
                                    lines stay exactly where they were

The original PDF is not in the repository (24 MB, private); this runs once per new layout.
"""
import io
import json
import statistics
import sys
from pathlib import Path

import pdfplumber
import pypdfium2 as pdfium
from pypdf import PdfReader, PdfWriter
from pypdf.generic import ContentStream

ROOT = Path(__file__).resolve().parent.parent
SRC = Path(sys.argv[1])
OUT_PAGES = ROOT / 'dist' / 'master-thesis' / 'pages'


def strip_text(src):
    """The same PDF without any text objects (BT … ET), also inside form xobjects."""
    reader = PdfReader(src)
    writer = PdfWriter(clone_from=reader)
    seen = set()

    def clean(obj):
        cs = ContentStream(obj, writer)
        ops, inside = [], False
        for operands, op in cs.operations:
            if op == b'BT':
                inside = True
            elif op == b'ET':
                inside = False
            elif not inside:
                ops.append((operands, op))
        cs.operations = ops
        return cs

    def forms(res):
        if not res or '/XObject' not in res:
            return
        xo = res['/XObject']
        for key in list(xo.keys()):
            ref, obj = xo.raw_get(key), xo[key]
            if obj.get('/Subtype') != '/Form':
                continue
            ident = getattr(ref, 'idnum', id(obj))
            if ident in seen:
                continue
            seen.add(ident)
            obj.set_data(clean(obj).get_data())
            forms(obj.get('/Resources'))

    for page in writer.pages:
        if page.get_contents() is not None:
            page.replace_contents(clean(page.get_contents()))
        forms(page.get('/Resources'))
    buf = io.BytesIO()
    writer.write(buf)
    return buf.getvalue()


def headings(chars):
    """Spaced headings set in Interstate Regular: upright lines and turned columns."""
    out = []
    reg = [c for c in chars if c['fontname'].endswith('Regular')]
    up = [c for c in reg if c['upright']]
    turned = [c for c in reg if not c['upright']]
    rows = {}
    for c in up:
        rows.setdefault(round(c['top']), []).append(c)
    for top, cs in sorted(rows.items()):
        cs.sort(key=lambda c: c['x0'])
        steps = [b['x0'] - a['x0'] for a, b in zip(cs, cs[1:])]
        pitch = statistics.median(steps) if steps else 18
        text = cs[0]['text']
        for a, b in zip(cs, cs[1:]):
            text += (' ' if b['x0'] - a['x0'] > pitch * 1.45 else '') + b['text']
        out.append({'dir': 'h', 'text': text, 'cx': round((cs[0]['x0'] + cs[-1]['x1']) / 2, 1),
                    'top': round(top, 1), 'pitch': round(pitch, 2),
                    'x0': round(cs[0]['x0'], 1), 'x1': round(cs[-1]['x1'], 1),
                    'chars': [[c['text'], round(c['x0'], 2), round(c['x1'], 2)] for c in cs]})
    cols = {}
    for c in turned:
        cols.setdefault(round(c['x0']), []).append(c)
    for x, cs in sorted(cols.items()):
        cs.sort(key=lambda c: -c['top'])  # reads from the bottom up
        steps = [a['top'] - b['top'] for a, b in zip(cs, cs[1:])]
        pitch = statistics.median(steps) if steps else 32
        text = cs[0]['text']
        for a, b in zip(cs, cs[1:]):
            text += (' ' if a['top'] - b['top'] > pitch * 1.45 else '') + b['text']
        out.append({'dir': 'v', 'text': text, 'x0': round(x, 1), 'x1': round(max(c['x1'] for c in cs), 1),
                    'cy': round((min(c['top'] for c in cs) + max(c['bottom'] for c in cs)) / 2, 1), 'pitch': round(pitch, 2)})
    return out


def columns(chars):
    """Body text (Interstate Light, 10 pt, upright) grouped into columns of lines."""
    body = [c for c in chars if c['fontname'].endswith('Light') and c['upright'] and 9 < c['size'] < 11 and c['top'] > 45]
    lines = {}
    for c in body:
        lines.setdefault(round(c['top']), []).append(c)
    cols = []
    for top, cs in sorted(lines.items()):
        x0, x1 = min(c['x0'] for c in cs), max(c['x1'] for c in cs)
        col = next((k for k in cols if abs(k['x0'] - x0) < 40 and x0 < k['x1'] and top - k['bottom'] < 40), None)
        if col:
            col['x0'] = min(col['x0'], x0); col['x1'] = max(col['x1'], x1); col['bottom'] = top + 12
        else:
            cols.append({'x0': x0, 'x1': x1, 'top': top, 'bottom': top + 12})
    return [{k: round(v, 1) for k, v in c.items()} for c in sorted(cols, key=lambda c: (c['x0'] > 300, c['top']))]


def main():
    OUT_PAGES.mkdir(parents=True, exist_ok=True)
    pages = []
    with pdfplumber.open(SRC) as pdf:
        for i, pg in enumerate(pdf.pages, 1):
            chars = pg.chars
            folio = [c for c in chars if c['top'] < 45 and c['text'].isdigit()]
            caps = [c for c in chars if c['fontname'].endswith('Light') and not c['upright']]
            pages.append({
                'page': i, 'w': round(pg.width, 2), 'h': round(pg.height, 2),
                'folio': {'x': round(min(c['x0'] for c in folio), 1), 'top': round(folio[0]['top'], 1),
                          'right': min(c['x0'] for c in folio) > 300} if folio else None,
                'headings': headings(chars),
                'columns': columns(chars),
                'captions': [{'text': ''.join(c['text'] for c in sorted(caps, key=lambda c: -c['top'])),
                              'x0': round(min(c['x0'] for c in caps), 1),
                              'top': round(min(c['top'] for c in caps), 1),
                              'bottom': round(max(c['bottom'] for c in caps), 1)}] if caps else [],
            })
    (ROOT / 'thesis' / 'layout.json').write_text(json.dumps(pages, ensure_ascii=False, indent=1))
    if '--layout-only' in sys.argv:
        print(f'{len(pages)} pages · thesis/layout.json')
        return
    doc = pdfium.PdfDocument(strip_text(SRC))
    for i in range(len(doc)):
        img = doc[i].render(scale=150 / 72).to_pil().convert('RGB')
        img.save(OUT_PAGES / f'p{i + 1:02d}.webp', 'WEBP', quality=72, method=6)
    print(f'{len(pages)} pages · thesis/layout.json · {OUT_PAGES.relative_to(ROOT)}')


if __name__ == '__main__':
    main()
