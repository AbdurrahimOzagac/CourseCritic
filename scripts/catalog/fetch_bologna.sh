#!/bin/bash
# $1 = gazi|aybu, $2 = host
U=$1; H=$2
mkdir -p dl/$U/prog
python3 -c "import json;[print(r['sunit']) for r in json.load(open('dl/$U/units.json'))]" | \
  xargs -P 6 -I{} sh -c "for l in tr en; do f=dl/$U/prog/{}_\$l.html; [ -s \$f ] || curl -s -m 90 --retry 2 'https://$H/oibs/bologna/progCourses.aspx?lang='\$l'&curSunit={}' -o \$f; done"
