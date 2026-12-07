import re, glob, sys
sys.path.insert(0, 'scripts')
from common import clean, title, write
FAC = {'1': ('Mimarlık Fakültesi', 'Faculty of Architecture'), '2': ('Fen-Edebiyat Fakültesi', 'Faculty of Arts and Sciences'),
       '3': ('İktisadi ve İdari Bilimler Fakültesi', 'Faculty of Economic and Administrative Sciences'),
       '4': ('Eğitim Fakültesi', 'Faculty of Education'), '5': ('Mühendislik Fakültesi', 'Faculty of Engineering'),
       '6': ('Yabancı Diller Yüksekokulu', 'School of Foreign Languages'), '8': ('Enstitüler', 'Graduate Schools'),
       '9': ('Enstitüler', 'Graduate Schools')}
DEPT = {  # ders numarasının ilk 3 hanesi: (kod, tr, en)
 '120': ('mimarlik', 'Mimarlık', 'Architecture'), '121': ('sehir-ve-bolge-planlama', 'Şehir ve Bölge Planlama', 'City and Regional Planning'),
 '125': ('endustriyel-tasarim', 'Endüstriyel Tasarım', 'Industrial Design'),
 '219': ('molekuler-biyoloji-ve-genetik', 'Moleküler Biyoloji ve Genetik', 'Molecular Biology and Genetics'),
 '230': ('fizik', 'Fizik', 'Physics'), '232': ('sosyoloji', 'Sosyoloji', 'Sociology'), '233': ('psikoloji', 'Psikoloji', 'Psychology'),
 '234': ('kimya', 'Kimya', 'Chemistry'), '236': ('matematik', 'Matematik', 'Mathematics'), '238': ('biyoloji', 'Biyoloji', 'Biology'),
 '240': ('tarih', 'Tarih', 'History'), '241': ('felsefe', 'Felsefe', 'Philosophy'), '246': ('istatistik', 'İstatistik', 'Statistics'),
 '310': ('siyaset-bilimi-ve-kamu-yonetimi', 'Siyaset Bilimi ve Kamu Yönetimi', 'Political Science and Public Administration'),
 '311': ('iktisat', 'İktisat', 'Economics'), '312': ('isletme', 'İşletme', 'Business Administration'),
 '314': ('uluslararasi-iliskiler', 'Uluslararası İlişkiler', 'International Relations'),
 '411': ('okul-oncesi-egitimi', 'Okul Öncesi Eğitimi', 'Early Childhood Education'),
 '430': ('bilgisayar-ve-ogretim-teknolojileri-egitimi', 'Bilgisayar ve Öğretim Teknolojileri Eğitimi', 'Computer Education and Instructional Technology'),
 '450': ('yabanci-diller-egitimi', 'Yabancı Diller Eğitimi', 'Foreign Language Education'),
 '453': ('beden-egitimi-ve-spor', 'Beden Eğitimi ve Spor', 'Physical Education and Sports'),
 '454': ('egitim-bilimleri', 'Eğitim Bilimleri', 'Educational Sciences'),
 '460': ('matematik-ve-fen-bilimleri-egitimi', 'Matematik ve Fen Bilimleri Eğitimi', 'Mathematics and Science Education'),
 '560': ('cevre-muhendisligi', 'Çevre Mühendisliği', 'Environmental Engineering'),
 '561': ('muhendislik-bilimleri', 'Mühendislik Bilimleri', 'Engineering Sciences'),
 '562': ('insaat-muhendisligi', 'İnşaat Mühendisliği', 'Civil Engineering'), '563': ('kimya-muhendisligi', 'Kimya Mühendisliği', 'Chemical Engineering'),
 '564': ('jeoloji-muhendisligi', 'Jeoloji Mühendisliği', 'Geological Engineering'), '565': ('maden-muhendisligi', 'Maden Mühendisliği', 'Mining Engineering'),
 '566': ('petrol-ve-dogal-gaz-muhendisligi', 'Petrol ve Doğal Gaz Mühendisliği', 'Petroleum and Natural Gas Engineering'),
 '567': ('elektrik-elektronik-muhendisligi', 'Elektrik-Elektronik Mühendisliği', 'Electrical and Electronics Engineering'),
 '568': ('endustri-muhendisligi', 'Endüstri Mühendisliği', 'Industrial Engineering'), '569': ('makina-muhendisligi', 'Makina Mühendisliği', 'Mechanical Engineering'),
 '570': ('metalurji-ve-malzeme-muhendisligi', 'Metalurji ve Malzeme Mühendisliği', 'Metallurgical and Materials Engineering'),
 '571': ('bilgisayar-muhendisligi', 'Bilgisayar Mühendisliği', 'Computer Engineering'),
 '572': ('havacilik-ve-uzay-muhendisligi', 'Havacılık ve Uzay Mühendisliği', 'Aerospace Engineering'),
 '573': ('gida-muhendisligi', 'Gıda Mühendisliği', 'Food Engineering'),
 '6': ('modern-diller', 'Modern Diller (İngilizce ve diğer diller)', 'Modern Languages (English and other languages)'),
 '642': ('turk-dili', 'Türk Dili', 'Turkish Language'), '643': ('muzik-ve-guzel-sanatlar', 'Müzik ve Güzel Sanatlar', 'Music and Fine Arts'),
 '651': ('muzik-ve-guzel-sanatlar', 'Müzik ve Güzel Sanatlar', 'Music and Fine Arts'),
 '877': ('is-sagligi-ve-guvenligi', 'İş Sağlığı ve Güvenliği (OHS)', 'Occupational Health and Safety (OHS)'),
 '901': ('bilisim-sistemleri', 'Bilişim Sistemleri (IS)', 'Information Systems (IS)'),
}
SKIP = {'315', '316', '451', '575', '864'}
def dept_of(n):
    if n in SKIP: return None
    if n.startswith('6') and n not in DEPT: return DEPT['6'], '6'
    return (DEPT[n], n[0]) if n in DEPT else None
# Kendi programının müfredatında adı geçen dersler zorunlu sayılır
in_cur = set()
for f in glob.glob('dl/metu/cur/*.html'):
    p = f.split('/')[-1][:3]
    for c in re.findall(r'course_code=(\d+)"', open(f, encoding='iso-8859-9').read()):
        if c[:3] == p: in_cur.add(c)
courses, deps, missing = {}, {}, set()
for f in sorted(glob.glob('dl/metu/pc/*.html')):
    s = open(f, encoding='iso-8859-9').read()
    for row in re.findall(r'<tr><td class="short_course">(.*?)</tr>', s, re.S):
        m = re.search(r'course_code=(\d+)">([A-Z]+)(\d+)<', row)
        if not m: continue
        num, pre, no = m.groups()
        tds = [clean(x) for x in re.findall(r'<td[^>]*>(.*?)</td>', row, re.S)]
        if not ('1' <= no[0] <= '4') or len(no) not in (3, 4): continue
        d = dept_of(num[:3])
        if not d: missing.add(num[:3]); continue
        (code, tr, en), fk = d
        deps[code] = {'code': code, 'faculty_tr': FAC[fk][0], 'faculty_en': FAC[fk][1], 'name_tr': tr, 'name_en': en}
        cc = f'{pre} {no}'
        if cc in courses: continue
        name = title(tds[0], 'en')
        ects = tds[4] if len(tds) > 4 else ''
        try: ects = str(int(float(ects) + 0.5)) if ects else ''
        except ValueError: ects = ''
        courses[cc] = {'department': code, 'code': cc, 'name_tr': name, 'name_en': name, 'credits': tds[1] if tds[1].isdigit() else '',
                       'ects': ects if ects != '0' else '', 'year_level': no[0], 'kind': 'zorunlu' if num in in_cur else 'seçmeli'}
print('atlanan birimler', missing)
write('odtu', list(deps.values()), list(courses.values()))
