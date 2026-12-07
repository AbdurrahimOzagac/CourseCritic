import re, html, glob, sys
from collections import Counter, defaultdict
sys.path.insert(0, 'scripts')
from common import write
F = {'muh': ('Mühendislik Fakültesi', 'Faculty of Engineering'), 'fen': ('Fen-Edebiyat Fakültesi', 'Faculty of Science and Letters'),
     'iibf': ('İktisadi ve İdari Bilimler Fakültesi', 'Faculty of Economics and Administrative Sciences'),
     'mim': ('Mimarlık ve Tasarım Fakültesi', 'Faculty of Architecture and Design'), 'huk': ('Hukuk Fakültesi', 'Faculty of Law'),
     'tip': ('Tıp Fakültesi', 'Faculty of Medicine'), 'rek': ('Rektörlük', 'Rectorate')}
D = {'bilgisayar-muhendisligi': ('muh', 'Bilgisayar Mühendisliği', 'Computer Engineering'),
     'biyomedikal-muhendisligi': ('muh', 'Biyomedikal Mühendisliği', 'Biomedical Engineering'),
     'elektrik-elektronik-muhendisligi': ('muh', 'Elektrik-Elektronik Mühendisliği', 'Electrical and Electronics Engineering'),
     'endustri-muhendisligi': ('muh', 'Endüstri Mühendisliği', 'Industrial Engineering'),
     'makine-muhendisligi': ('muh', 'Makine Mühendisliği', 'Mechanical Engineering'),
     'malzeme-bilimi-ve-nanoteknoloji-muh': ('muh', 'Malzeme Bilimi ve Nanoteknoloji Mühendisliği', 'Materials Science and Nanotechnology Engineering'),
     'yapay-zeka-muhendisligi': ('muh', 'Yapay Zeka Mühendisliği', 'Artificial Intelligence Engineering'),
     'matematik': ('fen', 'Matematik', 'Mathematics'), 'psikoloji': ('fen', 'Psikoloji', 'Psychology'), 'tarih': ('fen', 'Tarih', 'History'),
     'turk-dili-ve-edebiyati': ('fen', 'Türk Dili ve Edebiyatı', 'Turkish Language and Literature'),
     'ingiliz-dili-ve-edebiyati': ('fen', 'İngiliz Dili ve Edebiyatı', 'English Language and Literature'),
     'iktisat': ('iibf', 'İktisat', 'Economics'), 'isletme': ('iibf', 'İşletme', 'Business Administration'),
     'siyaset-bilimi-ve-uluslararasi-iliskiler': ('iibf', 'Siyaset Bilimi ve Uluslararası İlişkiler', 'Political Science and International Relations'),
     'uluslararasi-girisimcilik': ('iibf', 'Uluslararası Girişimcilik', 'International Entrepreneurship'),
     'yonetim-bilisim-sistemleri': ('iibf', 'Yönetim Bilişim Sistemleri', 'Management Information Systems'),
     'endustriyel-tasarim': ('mim', 'Endüstriyel Tasarım', 'Industrial Design'),
     'gorsel-iletisim-tasarimi': ('mim', 'Görsel İletişim Tasarımı', 'Visual Communication Design'),
     'ic-mimarlik-ve-cevre-tasarimi': ('mim', 'İç Mimarlık ve Çevre Tasarımı', 'Interior Architecture and Environmental Design'),
     'mimarlik': ('mim', 'Mimarlık', 'Architecture'), 'hukuk': ('huk', 'Hukuk', 'Law'), 'tip-fakultesi': ('tip', 'Tıp', 'Medicine'),
     'yabanci-diller-bolumu': ('rek', 'Yabancı Diller', 'Foreign Languages')}
clean = lambda x: re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', ' ', x))).strip()
rows = []
for f in sorted(glob.glob('dl/etu/m/*.html')):
    dep = f.split('/')[-1][:-5]
    if dep not in D: continue
    s = open(f, encoding='utf-8').read()
    year = None
    for tok in re.finditer(r'<h2[^>]*>(.*?)</h2>|<tr.*?</tr>', s, re.S):
        if tok.group(1) is not None:
            m = re.match(r'(\d)\.\s*Yıl', clean(tok.group(1))); year = int(m.group(1)) if m else year; continue
        cells = [clean(c) for c in re.findall(r'<td[^>]*>(.*?)</td>', tok.group(0), re.S)]
        if len(cells) < 2: continue
        m = re.match(r'^([A-ZÇĞİÖŞÜ]{2,5})\s?(\d{3}[A-Z]?)$', cells[0])
        if not m: continue
        rows.append((dep, f'{m.group(1)} {m.group(2)}', cells, year))
pre = lambda c: c.split(' ')[0]
cnt = defaultdict(Counter); seen = set()
for d, c, _, _ in rows:
    if (d, c) not in seen: seen.add((d, c)); cnt[pre(c)][d] += 1
listed = defaultdict(list)
for d, c, cells, y in rows: listed[c].append((d, cells, y))
PREFIX = {'BİL': 'bilgisayar-muhendisligi', 'BIL': 'bilgisayar-muhendisligi', 'ING': 'ortak-dersler', 'TAR': 'ortak-dersler',
          'HUK': 'hukuk', 'PSI': 'psikoloji'}
def home(c):
    if pre(c) in PREFIX: return PREFIX[pre(c)]
    x = cnt[pre(c)]; top = x.most_common(2)
    if top[0][1] >= 5 and (len(top) == 1 or top[0][1] >= 2 * top[1][1]): return top[0][0]
    if len(x) >= 5: return 'ortak-dersler'
    return max(dict.fromkeys(d for d, _, _ in listed[c]), key=lambda d: x[d])
courses = {}
for c, ls in listed.items():
    d = home(c); _, cells, y = next((l for l in ls if l[0] == d), ls[0])
    no = c.split(' ')[1]
    courses[c] = {'department': d, 'code': c, 'name_tr': cells[1], 'name_en': '',
                  'credits': cells[2] if len(cells) > 2 and cells[2].isdigit() else '',
                  'ects': cells[3] if len(cells) > 3 and cells[3].isdigit() else '',
                  'year_level': no[0] if no[0] in '1234' else (y or ''), 'kind': 'zorunlu'}
deps = [{'code': k, 'faculty_tr': F[v[0]][0], 'faculty_en': F[v[0]][1], 'name_tr': v[1], 'name_en': v[2]} for k, v in D.items()]
deps.append({'code': 'ortak-dersler', 'faculty_tr': 'Rektörlük', 'faculty_en': 'Rectorate', 'name_tr': 'Ortak Dersler', 'name_en': 'Common Courses'})
print('ortak:', sorted({pre(c) for c, v in courses.items() if v['department'] == 'ortak-dersler'}))
write('tobb-etu', deps, list(courses.values()))
