import re, glob, sys, csv
from collections import defaultdict
sys.path.insert(0, 'scripts')
from common import clean, write, slugify
F = {'fen': ('Fen Fakültesi', 'Faculty of Science'), 'muh': ('Mühendislik Fakültesi', 'Faculty of Engineering'),
     'isl': ('İşletme Fakültesi', 'Faculty of Business Administration'),
     'iisb': ('İktisadi, İdari ve Sosyal Bilimler Fakültesi', 'Faculty of Economics, Administrative and Social Sciences'),
     'ins': ('İnsani Bilimler ve Edebiyat Fakültesi', 'Faculty of Humanities and Letters'),
     'gsf': ('Güzel Sanatlar, Tasarım ve Mimarlık Fakültesi', 'Faculty of Art, Design and Architecture'),
     'egt': ('Eğitim Fakültesi', 'Faculty of Education'), 'huk': ('Hukuk Fakültesi', 'Faculty of Law'),
     'mss': ('Müzik ve Sahne Sanatları Fakültesi', 'Faculty of Music and Performing Arts'),
     'thm': ('Turizm ve Otel İşletmeciliği Yüksekokulu', 'School of Tourism and Hotel Management'),
     'ctis': ('Uygulamalı Teknoloji ve İşletmecilik Yüksekokulu', 'School of Applied Technology and Management'),
     'rek': ('Rektörlük', 'Rectorate')}
D = {'01': ('fen', 'fizik', 'Fizik', 'Physics'), '02': ('fen', 'kimya', 'Kimya', 'Chemistry'), '03': ('fen', 'matematik', 'Matematik', 'Mathematics'),
     '04': ('fen', 'molekuler-biyoloji-ve-genetik', 'Moleküler Biyoloji ve Genetik', 'Molecular Biology and Genetics'),
     '05': ('muh', 'malzeme-bilimi-ve-nanoteknoloji', 'Malzeme Bilimi ve Nanoteknoloji', 'Materials Science and Nanotechnology'),
     '08': ('fen', 'sinirbilim', 'Sinirbilim', 'Neuroscience'), '09': ('egt', 'temel-egitim', 'Temel Eğitim', 'Basic Education'),
     '10': ('muh', 'genel-muhendislik', 'Genel Mühendislik (GE)', 'General Engineering (GE)'),
     '11': ('muh', 'bilgisayar-muhendisligi', 'Bilgisayar Mühendisliği', 'Computer Engineering'),
     '12': ('muh', 'elektrik-elektronik-muhendisligi', 'Elektrik-Elektronik Mühendisliği', 'Electrical and Electronics Engineering'),
     '13': ('muh', 'endustri-muhendisligi', 'Endüstri Mühendisliği', 'Industrial Engineering'),
     '15': ('mss', 'muzik', 'Müzik', 'Music'), '16': ('muh', 'makine-muhendisligi', 'Makine Mühendisliği', 'Mechanical Engineering'),
     '18': ('ctis', 'bilgisayar-teknolojisi-ve-bilisim-sistemleri', 'Bilgisayar Teknolojisi ve Bilişim Sistemleri', 'Information Systems and Technologies'),
     '19': ('thm', 'turizm-ve-otel-isletmeciligi', 'Turizm ve Otel İşletmeciliği', 'Tourism and Hotel Management'),
     '21': ('ins', 'ingiliz-dili-ve-edebiyati', 'İngiliz Dili ve Edebiyatı', 'English Language and Literature'),
     '22': ('ins', 'amerikan-kulturu-ve-edebiyati', 'Amerikan Kültürü ve Edebiyatı', 'American Culture and Literature'),
     '23': ('ins', 'arkeoloji', 'Arkeoloji', 'Archaeology'), '25': ('ins', 'felsefe', 'Felsefe', 'Philosophy'),
     '26': ('ins', 'turk-edebiyati', 'Türk Edebiyatı', 'Turkish Literature'),
     '27': ('rek', 'ikinci-yabanci-dil', 'İkinci Yabancı Dil Programı', 'Second Foreign Language Program'),
     '28': ('rek', 'kultur-uygarlik-ve-dusunce', 'Kültürler, Uygarlıklar ve Düşünceler (HUM)', 'Cultures, Civilizations and Ideas (HUM)'),
     '29': ('egt', 'egitim-bilimleri', 'Eğitim Bilimleri', 'Educational Sciences'), '31': ('isl', 'isletme', 'İşletme', 'Management'),
     '32': ('iisb', 'iktisat', 'İktisat', 'Economics'), '33': ('iisb', 'uluslararasi-iliskiler', 'Uluslararası İlişkiler', 'International Relations'),
     '34': ('iisb', 'siyaset-bilimi-ve-kamu-yonetimi', 'Siyaset Bilimi ve Kamu Yönetimi', 'Political Science and Public Administration'),
     '35': ('iisb', 'tarih', 'Tarih', 'History'), '42': ('mss', 'sahne-sanatlari', 'Sahne Sanatları', 'Performing Arts'),
     '45': ('huk', 'hukuk', 'Hukuk', 'Law'), '70': ('gsf', 'mimarlik', 'Mimarlık', 'Architecture'),
     '71': ('gsf', 'ic-mimarlik-ve-cevre-tasarimi', 'İç Mimarlık ve Çevre Tasarımı', 'Interior Architecture and Environmental Design'),
     '72': ('gsf', 'grafik-tasarim', 'Grafik Tasarım', 'Graphic Design'), '74': ('gsf', 'guzel-sanatlar', 'Güzel Sanatlar', 'Fine Arts'),
     '75': ('gsf', 'kentsel-tasarim-ve-peyzaj-mimarligi', 'Kentsel Tasarım ve Peyzaj Mimarlığı', 'Urban Design and Landscape Architecture'),
     '77': ('gsf', 'iletisim-ve-tasarim', 'İletişim ve Tasarım', 'Communication and Design'),
     '82': ('rek', 'akademik-ingilizce', 'Akademik İngilizce (ENG)', 'Academic English (ENG)'),
     '89': ('ins', 'mutercim-tercumanlik', 'Mütercim-Tercümanlık', 'Translation and Interpretation'),
     '92': ('iisb', 'psikoloji', 'Psikoloji', 'Psychology'), '95': ('rek', 'turkce-birimi', 'Türkçe Birimi (TURK)', 'Turkish Unit (TURK)')}
in_cur = defaultdict(set)
for f in glob.glob('dl/bilkent/d/d*.html'):
    did = f[-7:-5]
    for c in re.findall(r'course/c(\d{5})\.html', open(f, encoding='utf-8', errors='replace').read()): in_cur[did].add(c)
deps, courses = {}, {}
for f in sorted(glob.glob('dl/bilkent/dc/*.html')):
    did = f[-7:-5]
    if did not in D: print('bilinmeyen', did); continue
    fk, code, tr, en = D[did]
    deps[code] = {'code': code, 'faculty_tr': F[fk][0], 'faculty_en': F[fk][1], 'name_tr': tr, 'name_en': en}
    s = open(f, encoding='utf-8', errors='replace').read()
    for row in re.findall(r'<TR>(.*?)</TR>', s, re.S | re.I):
        m = re.search(r'course/c(\d{5})\.html">\s*([A-Z]+) ?(\d{3}[A-Z]?)\s*<', row)
        if not m: continue
        cid, pre, no = m.groups()
        if no[0] not in '1234': continue
        tds = [clean(x).replace('\xa0', '').strip() for x in re.findall(r'<TD[^>]*>(.*?)</TD>', row, re.S | re.I)]
        cc = f'{pre} {no}'
        if cc in courses: continue
        ects = tds[-1] if tds else ''
        try: ects = str(int(float(ects) + 0.5)) if ects else ''
        except ValueError: ects = ''
        courses[cc] = {'department': code, 'code': cc, 'name_tr': tds[1], 'name_en': tds[1],
                       'credits': tds[2] if len(tds) > 2 and tds[2].isdigit() else '', 'ects': '' if ects == '0' else ects,
                       'year_level': no[0], 'kind': 'zorunlu' if cid in in_cur.get(did, ()) else 'seçmeli'}
used = {c['department'] for c in courses.values()}
write('bilkent', [d for d in deps.values() if d['code'] in used], list(courses.values()))
# Hocalar: STARS, 2025-26 Bahar ve 2026-27 Güz
ins = defaultdict(set)
for f in glob.glob('dl/bilkent/stars/*.html'):
    s = open(f, encoding='utf-8', errors='replace').read()
    for row in re.findall(r'<tr>(.*?)</tr>', s, re.S):
        m = re.search(r'<td>([A-Z]+) (\d{3}[A-Z]?)-\d+</td>', row)
        n = re.search(r"width:150px;display:table-cell'>([^<]+)<", row)
        if not m or not n: continue
        cc = f'{m.group(1)} {m.group(2)}'
        name = clean(n.group(1))
        if cc in courses and len(name) > 4 and not re.search(r'staff|tba|\d', name, re.I): ins[name].add(cc)
with open('out/instructors.bilkent.csv', 'w', encoding='utf-8', newline='') as fh:
    w = csv.writer(fh); w.writerow(['name', 'courses'])
    for n in sorted(ins): w.writerow([n, ';'.join(sorted(ins[n]))])
print(len(ins), 'hoca', sum(len(v) for v in ins.values()), 'bağ')
