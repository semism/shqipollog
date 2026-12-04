import re, sys, json, subprocess
from collections import Counter
corpus, dicdir, entries, out = sys.argv[1:5]
txt = ''.join(l for l in open(corpus, encoding='utf-8', errors='ignore') if not l.startswith('### ')).lower().replace('’',"'")
toks = re.findall(r"[a-zëç]+", txt)
c = Counter(toks)
known = set()
for e in json.load(open(entries)):
    for k in ('word','std'):
        if e.get(k): known.add(e[k].lower())
    for w in e.get('words',[]) or []:
        for k in ('word','std'):
            if w.get(k): known.add(w[k].lower())
cands = [w for w,n in c.items() if n >= 8 and len(w) > 2]
def variants(w):
    v = {w, w.replace('c','ç'), w+'ë', w.replace('e','ë')}
    if w.endswith('e'): v.add(w[:-1]+'ë')
    return v
allv = sorted({v for w in cands for v in variants(w)})
r = subprocess.run(['hunspell','-d',dicdir+'/sq_AL','-l'], input='\n'.join(allv), capture_output=True, text=True)
bad = set(r.stdout.split())
res = [(c[w], w) for w in cands if variants(w) <= bad]
res.sort(reverse=True)
with open(out,'w') as f:
    for n,w in res:
        f.write(f"{n}\t{w}{'\t(already in shqipollog)' if w in known else ''}\n")
print(len(toks), 'tokens', len(cands), 'frequent types', len(res), 'non-standard candidates')
