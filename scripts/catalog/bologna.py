"""Proliz OIBS Bologna (Gazi, AYBÜ) program sayfalarından bölüm ve ders CSV'si üretir."""
import json, os, re, sys
from collections import Counter, defaultdict
sys.path.insert(0, 'scripts')
from common import title, slugify, write, tr_lower
from parse_bologna import parse

UNI = sys.argv[1]
units = json.load(open(f'dl/{UNI}/units.json'))
SKIP_NAME = re.compile(r'UOLP|ÜCRETLİ|\(TAU\)', re.I)
HAC_MAP = {'312': 'dis-hekimligi', '313': 'eczacilik', '351': 'ingiliz-dilbilimi', '780': 'bilgisayar-ve-ogretim-teknolojileri-ogretmenligi',
           '448': 'egitim-bilimleri', '445': 'egitim-bilimleri', '1114': 'biyoloji', '567': 'hemsirelik', '3160': 'hukuk', '494': 'hukuk',
           '896': 'siyaset-bilimi-ve-kamu-yonetimi', '357': 'elektrik-elektronik-muhendisligi', '1349': 'geomatik-muhendisligi',
           '331': 'kimya', '327': 'kimya-muhendisligi', '386': 'nukleer-enerji-muhendisligi', '765': 'yapay-zeka-ve-veri-muhendisligi',
           '330': 'kimya', '885': 'fizyoterapi-ve-rehabilitasyon', '768': 'beden-egitimi-ve-spor-ogretmenligi'}
HAC_PREFIX = {'MAT': 'matematik', 'İST': 'istatistik', 'FİZ': 'fizik-muhendisligi', 'KİM': 'kimya', 'CMP': 'bilgisayar-muhendisligi',
              'BBM': 'bilgisayar-muhendisligi', 'AID': 'yapay-zeka-ve-veri-muhendisligi', 'ELE': 'elektrik-elektronik-muhendisligi',
              'MTK': 'matematik', 'İNG': 'ortak-dersler', 'TKD': 'ortak-dersler', 'TRK': 'ortak-dersler', 'AİT': 'ortak-dersler',
              'BEB': 'ortak-dersler', 'MÜH': 'ortak-dersler', 'SEC': 'secmeli-dersler'}
POOL = {'hacettepe': {}, 'gazi': {'8664641008': ('alan-disi-secmeli-dersler', 'Alan Dışı Seçmeli Dersler', 'Elective Courses Outside the Field')},
        'aybu': {'0': ('ortak-dersler', 'Ortak Dersler', 'Common Courses')}}[UNI]
ALIAS = {'ENDÜSTRİ ÜRÜNLERİ TASARIMI': 'ENDÜSTRİYEL TASARIM'}
REKTORLUK = ('Rektörlük', 'Rectorate')

def base(name):
    n = re.sub(r'\s*\((?:[^()]*)\)\s*', ' ', name)
    n = re.sub(r'\s+(TOU|İÖ|İ\.Ö)$', '', n.strip())
    n = re.sub(r'\s+', ' ', n).strip()
    return ALIAS.get(n, n)

def fmt_code(c):
    c = c.strip().upper().replace('İ', 'İ')
    m = re.match(r'^([A-ZÇĞİÖŞÜ]+)[\s\-_.]*(\d+[A-Z]?)$', c)
    return f'{m.group(1)} {m.group(2)}' if m else re.sub(r'\s+', ' ', c)

# Programları bölümlere topla (dil / ikinci öğretim / uzaktan eğitim çeşitleri tek bölüm)
progs = []  # (sunit, deptkey)
deps = {}
for u in units:
    if SKIP_NAME.search(u['name_tr']): continue
    if u['sunit'] in POOL:
        code, tr, en = POOL[u['sunit']]
        deps[code] = {'code': code, 'faculty_tr': REKTORLUK[0], 'faculty_en': REKTORLUK[1], 'name_tr': tr, 'name_en': en}
        progs.append((u['sunit'], code)); continue
    if UNI == 'hacettepe':
        import csv as _csv
        if not deps:
            for d in _csv.DictReader(open(os.path.join(os.path.dirname(__file__), '../../seed/departments.hacettepe.csv'), encoding='utf-8')): deps[d['code']] = d
        code = HAC_MAP.get(u['sunit']) or slugify(re.sub(r'\s*\((?:[^()]*)\)\s*', ' ', re.sub(r'\s*\(\d+\)\s*$', '', u['name_tr'])).strip())
        if code not in deps: print('eşleşmedi', u['sunit'], u['name_tr']); continue
        progs.append((u['sunit'], code)); continue
    b = base(u['name_tr'])
    key = (u['faculty_tr'], b)
    if key not in deps:
        deps[key] = {'faculty_tr': title(u['faculty_tr'], 'tr'), 'faculty_en': title(u['faculty_en'], 'en'),
                     'name_tr': title(b, 'tr'), 'name_en': title(base(u['name_en']), 'en'), 'fac_raw': u['faculty_tr']}
    progs.append((u['sunit'], key))
# Aynı adlı bölüm iki fakültedeyse kodu fakülteyle ayır
by_name = Counter() if UNI == 'hacettepe' else Counter(slugify(d['name_tr']) for k, d in deps.items() if isinstance(k, tuple))
for k, d in deps.items():
    if not isinstance(k, tuple): continue
    s = slugify(d['name_tr'])
    if by_name[s] > 1: s += '-' + slugify(d['fac_raw']).split('-')[0]
    d['code'] = s
dcode = {k: d['code'] for k, d in deps.items()}

rows = []  # (dept, code, row)
has_rows = set()
en_names = {}
for sunit, key in progs:
    try:
        tr = parse(f'dl/{UNI}/prog/{sunit}_tr.html')['rows']
        en = parse(f'dl/{UNI}/prog/{sunit}_en.html')['rows']
    except FileNotFoundError:
        continue
    for r in en: en_names.setdefault(fmt_code(r['code']), r['name'])
    for r in tr: rows.append((dcode[key], fmt_code(r['code']), r))
    if tr: has_rows.add(key)

pre = lambda c: c.split(' ')[0]
pool_depts = {v[0] for v in POOL.values()}
cnt = defaultdict(Counter)  # önek -> bölüm -> ders sayısı (farklı dersler)
seen = set()
for d, c, r in rows:
    if d in pool_depts or (d, c) in seen: continue
    seen.add((d, c)); cnt[pre(c)][d] += 1
n_depts = len({d for d, _, _ in rows})
listed = defaultdict(list)
for d, c, r in rows: listed[c].append((d, r))

def home(c):
    if UNI == 'hacettepe' and pre(c) in HAC_PREFIX: return HAC_PREFIX[pre(c)]
    ds = [d for d, _ in listed[c]]
    pools = [d for d in ds if d in pool_depts]
    if pools: return pools[0]
    x = cnt[pre(c)]
    top = x.most_common(2)
    if top and top[0][1] >= 6 and (len(top) == 1 or top[0][1] >= 2 * top[1][1]):
        return top[0][0]
    if len(x) >= max(4, n_depts * 0.2) and top[0][1] <= 6:
        return 'ortak-dersler'
    return max(dict.fromkeys(ds), key=lambda d: x[d])

courses = {}
for c in listed:
    if not re.match(r'^[A-ZÇĞİÖŞÜ]+ \d', c): continue
    d = home(c)
    r = next((r for dd, r in listed[c] if dd == d), listed[c][0][1])
    digits = re.search(r'\d+', c).group(0)
    yl = int(digits[0]) if digits[0] in '1234' and len(digits) >= 3 else ((r['sem'] + 1) // 2 if r['sem'] else '')
    if yl and yl > 6: yl = ''
    ects = r['ects'].replace(',', '.')
    try: ects = str(int(float(ects) + 0.5)) if ects else ''
    except ValueError: ects = ''
    tul = re.findall(r'\d+', r['tul'])
    same = slugify(r['name']) == slugify(en_names.get(c, '')) and not re.search('[ĞŞÇÖÜİ]', r['name'])
    courses[c] = {'department': d, 'code': c, 'name_tr': title(r['name'], 'en' if same else 'tr'),
                  'name_en': title(en_names.get(c, ''), 'en'), 'ects': '' if ects == '0' else ects, 'year_level': yl,
                  'kind': 'zorunlu' if r['type'].startswith('Zorunlu') else 'seçmeli'}
if any(c['department'] == 'ortak-dersler' for c in courses.values()) and 'ortak-dersler' not in deps:
    deps['ortak-dersler'] = {'code': 'ortak-dersler', 'faculty_tr': REKTORLUK[0], 'faculty_en': REKTORLUK[1],
                             'name_tr': 'Ortak Dersler', 'name_en': 'Common Courses'}
dl = [{k: v for k, v in d.items() if k != 'fac_raw'} for k, d in deps.items() if k in has_rows or not isinstance(k, tuple)]
used = {c['department'] for c in courses.values()}
dl = [d for d in dl if d['code'] in used] + [d for d in dl if d['code'] not in used]
print('ortak önekler:', sorted({pre(c) for c, v in courses.items() if v['department'] == 'ortak-dersler'}))
write(UNI, dl, list(courses.values()))
