import re, sys
from collections import Counter
corpus, out = sys.argv[1:3]
def users(path):
    """{file name: text} from tweets-mk.txt, where each user's tweets follow a '### <n>.txt' line."""
    out, name = {}, None
    for line in open(path, encoding='utf-8', errors='ignore'):
        if line.startswith('### '):
            name = line[4:].strip(); out[name] = ''
        elif name:
            out[name] += line
    return out

# Tetovo area: TE plates = Tetovo, Jegunovcë, Tearcë, Bogovinë, Zhelinë, Brvenicë
TE = {
 'tetov':r'tetov|teto\b|tetovar|tetovë', 'kalkandelen':r'kalkandel',
 'shkendija':r'shk[eë]ndij|shkendia|\bksh\b', 'sharr':r'\bsharr|popov[ae] shapk|kodr[ae] e diellit',
 'jegunovc':r'jegunov', 'tearc':r'tearc|tearç', 'bogovin':r'bogovin', 'zhelin':r'zhelin',
 'brvenic':r'brvenic|bërvenic', 'villages':r'poroj|xhepçisht|xhepcisht|shipkovic|sellc|neproshten|gajre|\blisec|pirok|\bodri\b|kamjan|\bfalisht|çellopek|celopek|\bdobroshte|\bshemshov|\blerov|\bgjermo|\bvejc|\bbozovc|\bsiniçan|\bnegotin|\bkopanic|\bsedllarc|\brogle|\bshipkovic|\bvesall|\bbrodec|\bvaltin|\bmallçisht|\breçic|\bstrimnic|\bglogj|\bpallatic|\bjazhinc|\bbrezno|\bnerashte|\bpërshefc|\bgurgurnic|\bhotinj|\bsiniqan|\bzhelino|\bllarc|\blarc|\bmerovc|\btrebosh|\bçajlan',
}
OTHER = {
 'shkup':r'shkup|skopj|çair|cair|saraj|\bgazi baba|\bbutel|\bkaradak|\bstudenichan',
 'kumanov':r'kumanov|lipkov|\bslupçan', 'gostivar':r'gostivar|\bvrapçisht|\bdebresh', 
 'kercov':r'kërçov|kercov|kicev|kiçev', 'struga':r'strug|\bdibër|\bdiber|\bdebar|\bohri',
}
rows=[]
for f, t in users(corpus).items():
    t=t.lower()
    te=Counter({k:len(re.findall(p,t)) for k,p in TE.items()})
    ot=Counter({k:len(re.findall(p,t)) for k,p in OTHER.items()})
    st,so=sum(te.values()),sum(ot.values())
    rows.append((st-so, st, so, f, len(t.split()), +te, +ot))
rows.sort(key=lambda r:(-r[0],-r[1],int(r[3].split('.')[0])))
with open(out,'w') as o:
    o.write("file\twords\ttetovo_hits\tother_city_hits\tdetail\n")
    for d,st,so,f,n,te,ot in rows:
        if st or so: o.write(f"{f}\t{n}\t{st}\t{so}\t{dict(te)} | {dict(ot)}\n")
strong=[r for r in rows if r[1]>=2 and r[1]>r[2]*2]
any_=[r for r in rows if r[1]>=1 and r[1]>r[2]]
print('users',len(rows),'| tetovo-leaning (>=1 hit, more than other towns):',len(any_),'| strong (>=2, 2x others):',len(strong))
print('strong words total',sum(r[4] for r in strong))
for r in rows[:25]: print(r[3],r[4],'TE',r[1],'other',r[2],dict(r[5]),dict(r[6]))
