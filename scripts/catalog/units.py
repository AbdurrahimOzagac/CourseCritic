import re, html, sys, json
def clean(x): return re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', ' ', x))).strip()
def parse(p):
    s = open(p, encoding='utf-8').read()
    out = {}
    for fac in re.split(r'<div class="panel-heading">', s)[1:]:
        t = re.search(r'<h5 class="panel-title">(.*?)</h5>', fac, re.S)
        fname = clean(t.group(1)) if t else ''
        for h, n in re.findall(r'href="[^"]*curUnit=(\d+)&amp;curSunit=(\d+)"[^>]*>(.*?)</a>'.replace('(\\d+)&amp;curSunit=(\\d+)"', '\\d+&amp;curSunit=(\\d+)"'), fac, re.S):
            out[h] = (fname, clean(n))
        for h, n in re.findall(r'curSunit=(\d+)"[^>]*>(.*?)</a>', fac, re.S):
            out[h] = (fname, clean(n))
    return out
tr, en = parse(sys.argv[1]), parse(sys.argv[2])
rows = [{'sunit': k, 'faculty_tr': v[0], 'name_tr': v[1], 'faculty_en': en.get(k, ('', ''))[0], 'name_en': en.get(k, ('', ''))[1]} for k, v in tr.items()]
json.dump(rows, open(sys.argv[3], 'w'), ensure_ascii=False, indent=1)
for r in rows: print(r['sunit'], '|', r['faculty_tr'][:30], '|', r['name_tr'], '|', r['name_en'])
