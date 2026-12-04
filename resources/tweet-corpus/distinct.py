import re, sys, csv
from collections import Counter
corpus, ranking, out = sys.argv[1:4]
def users(path):
    """{file name: text} from tweets-mk.txt, where each user's tweets follow a '### <n>.txt' line."""
    out, name = {}, None
    for line in open(path, encoding='utf-8', errors='ignore'):
        if line.startswith('### '):
            name = line[4:].strip(); out[name] = ''
        elif name:
            out[name] += line
    return out

te=set()
for r in csv.DictReader(open(ranking),delimiter='\t'):
    a,b=int(r['tetovo_hits']),int(r['other_city_hits'])
    if a>=2 and a>2*b: te.add(r['file'])
cT,cO=Counter(),Counter(); uT=Counter()
for f, text in users(corpus).items():
    toks=re.findall(r"[a-zëç']+",text.lower().replace('’',"'"))
    (cT if f in te else cO).update(toks)
    if f in te: uT.update(set(toks))
nT,nO=sum(cT.values()),sum(cO.values())
rows=[]
for w,n in cT.items():
    if n<5 or uT[w]<3 or len(w)<3: continue
    ratio=(n/nT)/((cO[w]+1)/nO)
    rows.append((ratio,w,n,uT[w],cO[w]))
rows.sort(reverse=True)
with open(out,'w') as o:
    o.write("word\tratio\ttetovo_count\ttetovo_users\trest_of_mk_count\n")
    for r in rows: o.write(f"{r[1]}\t{r[0]:.1f}\t{r[2]}\t{r[3]}\t{r[4]}\n")
print(len(te),'tetovo users',nT,'words vs',nO)
print(' '.join(f"{r[1]}({r[2]}/{r[4]})" for r in rows[:120]))
