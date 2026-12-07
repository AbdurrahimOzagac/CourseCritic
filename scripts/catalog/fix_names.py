#!/usr/bin/env python3
"""Ders adlarındaki ayrıştırma bozukluklarını düzeltir (Aralık 2026).

- İngilizce öğretilen derslerde Türkçe ad, İngilizce adın Türkçe kurallarla küçültülmüş hâli olmuş ("Socıology") →
  İngilizce ad kullanılır.
- Kısaltma noktasından sonra boşluk ("Langu.And" → "Langu. and"), bağlaçlar küçük harf.
- Roma rakamları ("Iı" → "II").

Kullanım: python3 -I scripts/catalog/fix_names.py <uni> seed/courses.<dosya>.csv ... > fix.sql
CSV dosyaları yerinde güncellenir; SQL sadece adı hâlâ eski (üretilmiş) değerde olan satırları değiştirir, yani
admin ya da öğrenci düzeltmelerinin üstüne yazmaz.
"""

import csv
import re
import sys

COLS = None
SMALL = {
    'tr': {'ve', 'ile', 'veya', 'için'},
    'en': {'and', 'to', 'of', 'in', 'for', 'the', 'on', 'with', 'a', 'an', 'or', 'at', 'by'},
}
ROMAN = {'Iı': 'II', 'Iıı': 'III', 'Iv': 'IV', 'Vı': 'VI', 'Vıı': 'VII', 'Vııı': 'VIII', 'Ii': 'II', 'Iii': 'III'}


def tr_lower(w):
    return w.replace('I', 'ı').replace('İ', 'i').lower()


def fix(name, lang):
    if not name:
        return name
    # Kısaltma noktasından sonra boşluk (sayılar ve "Ph.D." gibi tek harfli parçalar hariç).
    name = re.sub(r'(?<=[A-Za-zçğıöşüÇĞİÖŞÜ][a-zçğıöşü])\.(?=[A-Za-zÇĞİÖŞÜ])', '. ', name)
    # Türkçe kurallarla küçültülmüş Roma rakamları: "Xııı" → "XIII".
    name = re.sub(r'(?<![^\W\d_])[IVX][IVXivxı]+(?![^\W\d_])',
                  lambda m: norm(m[0]).upper() if ROMAN_RE.match(norm(m[0])) else m[0], name)
    name = re.sub(r'\(\s+', '(', name)
    words = name.split(' ')
    out = []
    for i, w in enumerate(words):
        core = w.strip(',:;().')
        if core in ROMAN:
            w = w.replace(core, ROMAN[core])
        elif i > 0 and not out[-1].endswith(':') and (tr_lower(core) if lang == 'tr' else core.lower()) in SMALL[lang] and core[:1].isupper() \
                and not core.isupper() and not w.startswith('('):
            w = w.replace(core, tr_lower(core) if lang == 'tr' else core.lower())
        out.append(w)
    return ' '.join(out)


ROMAN_RE = re.compile(r'^x{0,3}(ix|iv|v?i{0,3})$')


def norm(s):
    return s.replace('ı', 'i').replace('İ', 'I').lower()


EN_WORDS = {'and', 'of', 'to', 'in', 'the', 'for', 'with', 'on', 'an'}
EN_END = re.compile(r'(tion|sion|ment|ity|ics|ing|ical|ive|ogy|ance|ence|ure|ism|ship|ness|ies)$')


def is_english(s):
    """Kaynakta tek dil varken TR ve EN alanına aynı ad yazılmış; ad İngilizce mi Türkçe mi?"""
    words = [w for w in re.findall(r'[^\W\d_]+', norm(s)) if not ROMAN_RE.match(w)]
    if any(w in EN_WORDS for w in words) or re.search(r'[qwx]|th|ph|ck|ou|ee|oo', ' '.join(words)):
        return True
    if any(w in {'ve', 'ile', 'için'} for w in words) or re.search(r'[çğöşü]', ' '.join(words)):
        return False
    long = [w for w in words if len(w) > 3]
    return bool(long) and sum(bool(EN_END.search(w)) for w in long) * 2 >= len(long)


def q(s):
    return "'" + s.replace("'", "''") + "'"


def main():
    uni, files = sys.argv[1], sys.argv[2:]
    changed = 0
    for path in files:
        with open(path, encoding='utf-8', newline='') as f:
            reader = csv.DictReader(f)
            cols, rows = reader.fieldnames, list(reader)
        for r in rows:
            old_tr, old_en = r['name_tr'], r['name_en']
            if old_en and norm(old_tr) == norm(old_en):
                # Aynı ad iki alana yazılmış; bir alan yanlış dil kurallarıyla büyük/küçük harfe çevrilmiş.
                tr = en = fix(old_en, 'en') if is_english(old_en) else fix(old_tr, 'tr')
            else:
                tr, en = fix(old_tr, 'tr'), fix(old_en, 'en')
            if (tr, en) == (old_tr, old_en):
                continue
            changed += 1
            r['name_tr'], r['name_en'] = tr, en
            print(
                f"UPDATE courses SET name_tr = {q(tr)}, name_en = {q(en)} WHERE university_id = {q(uni)} "
                f"AND code = {q(r['code'])} AND name_tr = {q(old_tr)} AND name_en = {q(old_en)};"
            )
        with open(path, 'w', encoding='utf-8', newline='') as f:
            w = csv.DictWriter(f, cols)
            w.writeheader()
            w.writerows(rows)
    print(f'-- {changed} satır', file=sys.stderr)


if __name__ == '__main__':
    main()
