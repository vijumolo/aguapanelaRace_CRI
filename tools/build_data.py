import json, re, unicodedata

RAW = r"C:\Users\VICTOR MOSSO\Desktop\Aguapanela Race\CRI\tools\raw.json"
OUT = r"C:\Users\VICTOR MOSSO\Desktop\Aguapanela Race\CRI\assets\data.js"

lines = json.load(open(RAW, encoding='utf-8'))

COLS = {'pos': 36.0, 'dorsal': 116.4, 'name': 153.5, 'city': 321.0,
        'time': 401.2, 'diff': 471.0, 'vel': 531.9}

def cells_of(line):
    """Map each text cell to its nearest known column anchor."""
    out = {}
    for x, text in line['cells']:
        key = min(COLS, key=lambda k: abs(COLS[k] - x))
        if abs(COLS[key] - x) < 8:
            out[key] = text
    return out

def parse_ms(t):
    h, m, rest = t.split(':')
    s, ms = rest.split(',')
    return ((int(h) * 60 + int(m)) * 60 + int(s)) * 1000 + int(ms)

def fmt(ms):
    h, rem = divmod(ms, 3600000)
    m, rem = divmod(rem, 60000)
    s, msec = divmod(rem, 1000)
    return f"{h}:{m:02d}:{s:02d},{msec:03d}"

def fmt_short(ms):
    m, rem = divmod(ms, 60000)
    s, msec = divmod(rem, 1000)
    return f"{m}:{s:02d},{msec:03d}"

def fmt_delta(ms):
    m, rem = divmod(ms, 60000)
    s, msec = divmod(rem, 1000)
    return f"+{m}:{s:02d},{msec:03d}"

rows, gender = [], None
for line in lines:
    c = cells_of(line)
    joined = ' '.join(t for _, t in line['cells']).strip()
    if joined in ('Femenino', 'Masculino'):
        gender = 'F' if joined == 'Femenino' else 'M'
        continue
    if gender is None or 'name' not in c:
        continue
    name = c['name'].strip()
    pos = int(re.sub(r'\D', '', c['pos']))
    dorsal = int(re.sub(r'\D', '', c['dorsal']))
    city = c.get('city', '').strip()
    rows.append({
        'pos': pos,
        'dorsal': dorsal,
        'name': name,
        'city': city,
        'gender': gender,
        'ms': parse_ms(c['time']),
        'vel': float(c['vel'].replace('Km/h', '').replace(',', '.').strip()),
    })

# small display fixes (source typos)
CITY_FIX = {'tenjo': 'Tenjo'}
NAME_FIX = {'RodrigoRigoberto Alvarez': 'Rodrigo Rigoberto Alvarez'}
for r in rows:
    r['city'] = CITY_FIX.get(r['city'].lower(), r['city'])
    r['name'] = NAME_FIX.get(r['name'], r['name'])

# general ranking by time
for i, r in enumerate(sorted(rows, key=lambda x: x['ms']), 1):
    r['general'] = i

# leader per gender -> delta
for g in ('F', 'M'):
    group = sorted([r for r in rows if r['gender'] == g], key=lambda x: x['ms'])
    best = group[0]['ms']
    for r in group:
        r['delta'] = 0 if r is group[0] else r['ms'] - best

rows.sort(key=lambda r: (r['gender'], r['pos']))

payload = {
    'event': {
        'org': 'CUNDITRAVESIAS LATAM',
        'name': "AGUAPANELA RACE “C.R.I.”",
        'stage': 'FINAL C.R.I.',
        'venue': 'Parque Útica · Alto de la Cruz',
        'distance': '1 km',
        'date': '2026-11-28',
        'dateLabel': '28 de noviembre de 2026',
        'night': True,
        'source': 'ETAPA X GENERO.pdf',
    },
    'results': [{
        'pos': r['pos'],
        'general': r['general'],
        'dorsal': r['dorsal'],
        'name': r['name'],
        'city': r['city'],
        'gender': r['gender'],
        'ms': r['ms'],
        'time': fmt(r['ms']),
        'timeShort': fmt_short(r['ms']),
        'diff': '' if r['delta'] == 0 else fmt_delta(r['delta']),
        'deltaMs': r['delta'],
        'vel': r['vel'],
    } for r in rows],
}

js = "/* Datos extraídos de ETAPA X GENERO.pdf — 36 finalistas */\nwindow.CRI_DATA = "
js += json.dumps(payload, ensure_ascii=False, indent=2)
js += ";\n"
open(OUT, 'w', encoding='utf-8', newline='\n').write(js)

print('rows', len(payload['results']), 'F', sum(1 for r in rows if r['gender'] == 'F'), 'M', sum(1 for r in rows if r['gender'] == 'M'))
print('best', payload['results'][0]['time'], 'last', max(r['ms'] for r in rows))
