import re, html, sys, json
def clean(x):
    return re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', ' ', x))).strip()
def parse(path):
    s = open(path, encoding='utf-8').read()
    s = re.sub(r'<script.*?</script>|<style.*?</style>', '', s, flags=re.S)
    sel = re.search(r'<option[^>]*selected[^>]*>(.*?)</option>', s, re.S)
    out = {'curriculum': clean(sel.group(1)) if sel else None, 'rows': []}
    parts = re.split(r'(\d+)\.Yarıyıl Ders Planı', s)
    # parts: [önce, sem1, metin1, sem2, metin2, ...]
    chunks = [(None, parts[0])] + [(int(parts[i]), parts[i + 1]) for i in range(1, len(parts), 2)]
    for sem, chunk in chunks:
        for tr in re.findall(r'<tr[^>]*>((?:(?!<tr).)*?btnDersKod.*?)</tr>', chunk, re.S):
            code = clean(re.search(r'btnDersKod[^>]*>(.*?)</a>', tr, re.S).group(1))
            def lab(name):
                m = re.search(r'id="grdBolognaDersler_%s_\d+"[^>]*>(.*?)</span>' % name, tr, re.S)
                return clean(m.group(1)) if m else ''
            out['rows'].append({'sem': sem, 'code': code, 'name': lab('lblDersAd'), 'tul': lab('Label3'),
                                'type': lab('Label5'), 'ects': lab('lblAKTS')})
    return out
if __name__ == '__main__':
    r = parse(sys.argv[1])
    if len(sys.argv) > 2 and sys.argv[2] == 'json':
        print(json.dumps(r, ensure_ascii=False))
    else:
        print(r['curriculum'], len(r['rows']))
        for x in r['rows']: print(x['sem'], '|', x['code'], '|', x['name'], '|', x['tul'], '|', x['type'], '|', x['ects'])
