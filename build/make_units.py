# Builds build/units.json from the Dorter price lists kept in ../src (not in the repo: see .gitignore).
# src/*.txt are `pdftotext -layout` copies of the PDF price lists from the Dorter Drive; src/arc.xlsx is the Arcadia list.
#   pdftotext -layout "D'estelle - villa fiyat listesi.pdf" src/dest-villa.txt   (and so on, names below)
import json, os, re, sys
here = os.path.dirname(os.path.abspath(__file__))
SRC = sys.argv[1] if len(sys.argv) > 1 else os.path.join(here, '..', 'src')
OUT = {}

def rd(n): return open(os.path.join(SRC, n), encoding='utf-8').read().splitlines()
def num(s):
    s = str(s).strip().replace('m2', '').strip()
    if s in ('', '---', '*'): return None
    return float(s.replace(',', '.'))
def price(s):
    s = str(s).strip()
    if not s.startswith('£'): return None
    return int(re.sub(r'[^\d]', '', s))
def st(s):
    s = s.strip().upper()
    if s.startswith('AVAIL'): return 'a'
    if s.startswith('RESERV'): return 'r'
    return 's'
def add(pid, u, upd):
    u['upd'] = upd
    L = OUT.setdefault(pid, [])
    if any(x['id'] == u['id'] for x in L): return  # duplicate rows in a price list
    L.append({k: v for k, v in u.items() if v not in (None, '')})

# --- Arcadia (xlsx) ---------------------------------------------------------
import openpyxl
ws = openpyxl.load_workbook(os.path.join(SRC, 'arc.xlsx'), data_only=True).active
AT = {'STUDIO': ('st', 'Студия'), '1-BEDROOM DUBLEX // STUDIO-LOFT': ('sl', 'Студия-лофт'), '1+1': ('a11', '1+1'), '2-BEDROOM DUBLEX // 1+2 LOFT': ('l12', '1+2 лофт')}
for r in ws.iter_rows(min_row=2, values_only=True):
    if not r[0] or str(r[2]).strip() == 'DUKKAN': continue
    t, rooms = AT[str(r[2]).strip()]
    b, n = str(r[0]).strip(), int(r[1])
    pr = r[8] if isinstance(r[8], (int, float)) else None
    add('ar', {'id': f'{b}-{n}', 'label': f'{b}-{n}', 'blk': b, 't': t, 'rooms': rooms,
               'floor': '1 этаж, сад' if r[3] == 'GROUND' else '2 этаж (дуплекс)' if t != 'a11' else '2 этаж',
               'gross': r[4], 'net': r[5], 'ter': r[6], 'price': int(pr) if pr else None,
               'st': 'a' if pr else st(str(r[8]))}, '2026-12-19')

# --- D'Estelle (villas + apartments, first sales stage priced) ----------------
for l in rd('dest-villa.txt'):
    m = re.search(r'([34])\+1 Villa\s+(\d+)\s+([\d,]+)\s+([\d,]+)\s+([\d,]+)\s+(\d+)\s*(£[\d.]+)?', l)
    if not m: continue
    n = int(m.group(2)); pr = price(m.group(7) or '')
    add('de', {'id': f'V-{n}', 'label': f'№ {n}', 'blk': 'Виллы', 't': 'v' + m.group(1), 'rooms': m.group(1) + '+1',
               'floor': 'Отдельная вилла, 2 этажа', 'gross': num(m.group(5)), 'net': num(m.group(3)), 'ter': num(m.group(4)),
               'plot': int(m.group(6)), 'price': pr, 'st': 'a', 'note': f'Участок {m.group(6)} м²' + ('' if pr else ' · следующий этап продаж, цена по запросу')}, '2026-11-23')
for l in rd('dest-apt.txt'):
    m = re.search(r'\b([A-D])(\d)\s+3\+1 Daire\s+(Zemin|Birinci)\s+([\d,]+)\s+([\d,]+)\s+([\d,]+)\s*(£[\d.]+)?', l)
    if not m: continue
    pr = price(m.group(7) or '')
    add('de', {'id': m.group(1) + m.group(2), 'label': '№ ' + m.group(1) + m.group(2), 'blk': m.group(1), 't': 'a31', 'rooms': '3+1',
               'floor': '1 этаж' if m.group(3) == 'Zemin' else '2 этаж', 'gross': num(m.group(6)), 'net': num(m.group(4)), 'ter': num(m.group(5)),
               'price': pr, 'st': 'a', 'note': None if pr else 'Следующий этап продаж, цена по запросу'}, '2026-11-23')

# --- Simple block lists: Maki, Olive Court, Olive Court II -------------------
FLR = {'FIRST': '2 этаж (лофт)', 'GROUND': '1 этаж', 'TRİPLEX': 'Триплекс, 3 уровня'}
def blocklist(fn, pid, tmap, upd):
    for l in rd(fn):
        m = re.match(r'\s*([A-Z])\s+(\d+)\s+(\d\+\d)\s+(\S+)\s+([\d,]+)\s+([\d,]+)\s+([\d,]+)\s+(£[\d ]+\d)\s+(\w+)', l)
        if not m: continue
        t, rooms = tmap(m.group(3), m.group(4))
        add(pid, {'id': f'{m.group(1)}-{m.group(2)}', 'label': f'{m.group(1)}-{m.group(2)}', 'blk': m.group(1), 't': t, 'rooms': rooms,
                  'floor': FLR.get(m.group(4), m.group(4)), 'gross': num(m.group(5)), 'net': num(m.group(6)), 'ter': num(m.group(7)),
                  'price': price(m.group(8)), 'st': st(m.group(9))}, upd)
blocklist('maki.txt', 'mk', lambda r, f: ('l21', '2+1 лофт'), '2026-12-19')
blocklist('oc1.txt', 'o1', lambda r, f: ('a31', '3+1') if r == '3+1' else ('l22', '2+2 лофт'), '2026-12-19')
blocklist('oc2.txt', 'o2', lambda r, f: ('tri', '2+2 триплекс'), '2026-12-19')

# --- Terra Life ---------------------------------------------------------------
for fn in ('terra.txt', 'terra-l2.txt', 'terra-st3.txt'):
    for l in rd(fn):
        m = re.search(r'\b([A-E])\s+(\d+)\s+(STUDIO-LOFT|STUDIO)\s+(GROUND|FIRST)\s+([\d,]+)\s+([\d,]+)\s+(?:([\d,]+)\s+)?(£[\d.]+|\*)\s+(\w+\*?)', l)
        if not m: continue
        loft = m.group(3) == 'STUDIO-LOFT'; s = st(m.group(9)); pr = price(m.group(8))
        note = 'Цена по запросу' if s == 'a' and not pr else None  # "AVAILABLE" with "*" instead of a price (A-21)
        add('tl', {'id': f'{m.group(1)}-{m.group(2)}', 'label': f'{m.group(1)}-{m.group(2)}', 'blk': m.group(1), 't': 'sl' if loft else 'st',
                   'rooms': 'Студия-лофт' if loft else 'Студия', 'floor': ('1 этаж, терраса' if m.group(4) == 'GROUND' else '2 этаж') + (' + лофт' if loft else ''),
                   'gross': num(m.group(5)), 'net': num(m.group(6)), 'ter': num(m.group(7) or ''), 'price': pr if s == 'a' else None, 'st': s, 'note': note}, '2026-12-19')

# --- Sakarya Green 2 ------------------------------------------------------------
for l in rd('sak.txt'):
    m = re.match(r'\s*(\d+)\s+(\d\+1)\s+(\d) KAT\s+([\d,]+)\s+([\d,]+)\s+([\d,]+)\s+(£[\d,]+)\s+(\w+)', l)
    if not m: continue
    add('sg', {'id': m.group(1), 'label': '№ ' + m.group(1), 'blk': '', 't': 'a' + m.group(2).replace('+', ''), 'rooms': m.group(2),
               'floor': m.group(3) + ' этаж', 'gross': num(m.group(4)), 'net': num(m.group(5)), 'ter': num(m.group(6)),
               'price': int(re.sub(r'\D', '', m.group(7))), 'st': st(m.group(8))}, '2026-12-19')

# --- Neo Residence (ground + first floor; shops skipped) --------------------------
NT = {'Studio': ('st', 'Студия'), '1+1': ('a11', '1+1'), '2+1': ('a21', '2+1'), '2+2': ('a22', '2+2'), 'Studio-Loft': ('sl', 'Студия-лофт'), '1+2 Loft': ('l12', '1+2 лофт')}
for fn in ('neo-g.txt', 'neo.txt'):
    lines = rd(fn)
    for i, l in enumerate(lines):
        m = re.match(r'\s*\d+\s+([C-F])\s+(\d+)\s+(Studio-Loft|1\+2 Loft|Studio|1\+1|2\+1|2\+2)\s+(Ground|First)\s+([\d,]+)\s+([\d,]+)\s+([\d+,]+)\s+(.*?)\s*(£[\d.]+|\*)\s+(\w+)', l)
        if not m: continue
        t, rooms = NT[m.group(3)]
        ctx = ' '.join(lines[max(0, i - 2):i + 3])
        feat = [x for x, k in (('сад', 'Private Garden'), ('угловая', 'Corner'), ('терраса на крыше', 'Roof Terrace')) if k in ctx]
        view = 'вид на море' if re.search(r'(?<!Partial )Sea View', lines[i + 1] if i + 1 < len(lines) else '') else 'частичный вид на море' if 'Partial Sea View' in ctx and m.group(4) == 'First' else 'вид на бассейн'
        ter = sum(float(x.replace(',', '.')) for x in m.group(7).split('+'))
        roof = None
        if '+' in m.group(7) and m.group(4) == 'First': a, b = m.group(7).split('+'); ter, roof = float(a), float(b)
        garden = None
        if '+' in m.group(7) and m.group(4) == 'Ground' and 'сад' in feat: a, b = m.group(7).split('+'); ter, garden = float(a), float(b)
        add('ne', {'id': f'{m.group(1)}-{m.group(2)}', 'label': f'{m.group(1)}-{m.group(2)}', 'blk': m.group(1), 't': t, 'rooms': rooms,
                   'floor': ('1 этаж' if m.group(4) == 'Ground' else '2 этаж + лофт' if t in ('sl', 'l12') else '2 этаж'),
                   'gross': num(m.group(5)), 'net': num(m.group(6)), 'ter': ter, 'roof': roof, 'garden': garden,
                   'price': price(m.group(9)), 'st': st(m.group(10)), 'note': ', '.join(feat + [view]).capitalize()}, '2026-12-19')

# --- McKenzie 2 ---------------------------------------------------------------------
for l in rd('mck.txt'):
    m = re.match(r'\s*(\d+)\s+(\d)\s+(\d+) m2\s+(1\+1 penthouse|1\+1|2\+1)\s+(£[\d.]+|\*)\s+(\w+)', l)
    if not m: continue
    ph = 'penthouse' in m.group(4)
    add('m2', {'id': m.group(1), 'label': '№ ' + m.group(1), 'blk': '', 't': 'ph' if ph else 'a' + m.group(4)[:3].replace('+', ''),
               'rooms': '1+1' if ph else m.group(4), 'floor': m.group(2) + ' этаж' + (', пентхаус' if ph else ''),
               'gross': num(m.group(3)), 'price': price(m.group(5)), 'st': st(m.group(6))}, '2026-12-19')

# --- 4Ever Green 3 ------------------------------------------------------------------
for l in rd('eg3.txt'):
    m = re.match(r'\s*([AB])\s+(\d)\s+(\d+) m2\s+(\d+) m2\s+(Ground floor|1st floor)\s+(3\+1|1\+2 \(LOFT\))\s+(£[\d ]+\d|\*)\s+(\w+)', l)
    if not m: continue
    loft = 'LOFT' in m.group(6)
    add('g3', {'id': f'{m.group(1)}-{m.group(2)}', 'label': f'{m.group(1)}-{m.group(2)}', 'blk': m.group(1), 't': 'l12' if loft else 'a31',
               'rooms': '1+2 лофт' if loft else '3+1', 'floor': '2 этаж + лофт' if loft else '1 этаж, сад',
               'gross': num(m.group(3)), 'net': num(m.group(4)), 'price': price(m.group(7)), 'st': st(m.group(8))}, '2026-12-19')

json.dump(OUT, open(os.path.join(here, 'units.json'), 'w'), ensure_ascii=False, indent=0)
for k, v in OUT.items():
    print(k, len(v), 'free', sum(x['st'] == 'a' for x in v), sorted(set(x['t'] for x in v)), 'min', min([x['price'] for x in v if x.get('price')] or [0]))
