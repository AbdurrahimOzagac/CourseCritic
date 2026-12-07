import re, html, unicodedata
SMALL_TR = {'ve', 'ile', 'için', 'veya', 'da', 'de', 'ya', 'ki'}
SMALL_EN = {'and', 'of', 'in', 'for', 'the', 'to', 'with', 'on', 'a', 'an', 'or', 'by', 'at', 'from', 'into', 'as', 'via'}
ROMAN = {'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'}
ACR = {'GAP', 'MATLAB', 'R', 'C', 'C++', 'CAD', 'CAM', 'GIS', 'GPS', 'AI', 'VLSI', 'CNC', 'PLC', 'HVAC', 'IT', 'TV',
       'UML', 'SQL', 'BIM', 'ISO', 'EU', 'AB', 'USA', 'ABD', 'NATO', 'II.', 'I.', 'İSG', 'XML', 'HTML', 'DNA', 'RNA', 'PCR',
       'ICT', 'STEM', 'NMR', 'IR', 'UV', 'FEM', 'CFD', 'MEMS', 'RF', 'DC', 'AC', 'IOT', 'IoT', 'SPSS', 'ERP', 'PR'}
def clean(x): return re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', ' ', x))).strip()
def tr_lower(s): return s.replace('I', 'ı').replace('İ', 'i').lower()
def tr_cap(w): return (('İ' if w[0] == 'i' else 'I' if w[0] == 'ı' else w[0].upper()) + w[1:]) if w else w
def title(s, lang):
    s = re.sub(r'\s+', ' ', s.replace('\u0307', '')).strip()
    if lang == 'en': s = s.replace('İ', 'I').replace('ı', 'i')
    if not s: return s
    words = s.split(' '); out = []
    for i, w in enumerate(words):
        core = w.strip(',:;()-')
        if core in ROMAN or core.upper() in ACR and len(core) > 1 and core.isupper() and lang == 'en' and core in ACR or core in ROMAN:
            out.append(w); continue
        if core.upper() in {'II', 'III', 'IV'}: out.append(w.upper()); continue
        lw = tr_lower(w) if lang == 'tr' else w.lower()
        small = SMALL_TR if lang == 'tr' else SMALL_EN
        if i > 0 and lw.strip(',') in small: out.append(lw); continue
        parts = re.split(r'([-./:(&])', lw); orig = re.split(r'([-./:(&])', w)
        out.append(''.join(o if o.strip(',;)') in ROMAN and (i > 0 or j > 0) else (tr_cap(p) if lang == 'tr' else p[:1].upper() + p[1:]) if p and p[0].isalpha() else p
                           for j, (p, o) in enumerate(zip(parts, orig))))
    return ' '.join(out)
def slugify(s):
    s = tr_lower(s)
    for a, b in zip('çğıöşüâîû', 'cgiosuaiu'): s = s.replace(a, b)
    s = unicodedata.normalize('NFD', s); s = ''.join(c for c in s if unicodedata.category(c) != 'Mn')
    return re.sub(r'[^a-z0-9]+', '-', s).strip('-')
COLS = ['department', 'code', 'name_tr', 'name_en', 'credits', 'ects', 'year_level', 'kind', 'prerequisites', 'description_tr', 'description_en']
DCOLS = ['code', 'faculty_tr', 'faculty_en', 'name_tr', 'name_en']
def write(uni, deps, courses):
    import csv
    used = {c['department'] for c in courses}
    with open(f'out/departments.{uni}.csv', 'w', encoding='utf-8', newline='') as f:
        w = csv.DictWriter(f, DCOLS); w.writeheader()
        for d in sorted(deps, key=lambda d: (d['faculty_tr'], d['name_tr'])): w.writerow(d)
    with open(f'out/courses.{uni}.csv', 'w', encoding='utf-8', newline='') as f:
        w = csv.DictWriter(f, COLS); w.writeheader()
        for c in sorted(courses, key=lambda c: (c['department'], c['code'])): w.writerow({k: c.get(k, '') for k in COLS})
    codes = {d['code'] for d in deps}
    assert used <= codes, used - codes
    from collections import Counter
    print(uni, len(deps), 'bölüm', len(courses), 'ders', 'boş bölüm:', sorted(codes - used))
