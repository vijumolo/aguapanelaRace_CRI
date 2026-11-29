import re, zlib, json

PDF = r"C:\Users\VICTOR MOSSO\Desktop\Aguapanela Race\CRI\ETAPA X GENERO.pdf"
OUT = r"C:\Users\VICTOR MOSSO\Desktop\Aguapanela Race\CRI\tools\raw.json"
raw = open(PDF, 'rb').read()

objs = {}
for m in re.finditer(rb'(\d+) 0 obj(.*?)endobj', raw, re.S):
    objs[int(m.group(1))] = m.group(2)

sm = re.search(rb'stream\r?\n(.*?)endstream', objs[27], re.S)
content = zlib.decompress(sm.group(1)).decode('latin-1')

pat = re.compile(r"""
    (?P<cm>[-\d.]+\s+[-\d.]+\s+[-\d.]+\s+[-\d.]+\s+(?P<cmx>[-\d.]+)\s+(?P<cmy>[-\d.]+)\s+cm)
  | (?P<tm>1\s+0\s+0\s+1\s+(?P<tmx>[-\d.]+)\s+(?P<tmy>[-\d.]+)\s+Tm)
  | \( (?P<txt>(?:\\.|[^\\()])*) \) \s*Tj
""", re.X | re.S)

cm = (0.0, 0.0); tm = (0.0, 0.0)
rows = []
for m in pat.finditer(content):
    if m.group('cm'):
        cm = (float(m.group('cmx')), float(m.group('cmy'))); tm = (0.0, 0.0)
    elif m.group('tm'):
        tm = (float(m.group('tmx')), float(m.group('tmy')))
    elif m.group('txt') is not None:
        s = m.group('txt').replace(r'\(', '(').replace(r'\)', ')').replace(r'\\', '\\')
        txt = s.encode('latin-1').decode('utf-16-be')
        rows.append({'x': round(cm[0] + tm[0], 2), 'y': round(cm[1] + tm[1], 2), 'text': txt})

# group by y (rows) -> cells by x
rows.sort(key=lambda r: (-r['y'], r['x']))
lines = []
for r in rows:
    if lines and abs(lines[-1]['y'] - r['y']) < 1.0:
        lines[-1]['cells'].append(r)
    else:
        lines.append({'y': r['y'], 'cells': [r]})

out = [{'y': round(l['y'], 2), 'cells': [[c['x'], c['text']] for c in l['cells']]} for l in lines]
json.dump(out, open(OUT, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print('lines', len(out))
