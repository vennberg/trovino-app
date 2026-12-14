# Lê os seeds SQL de conteúdo (knowledge/data/seed_*.sql) sem precisar de Postgres.
import re, json, sys
def tokens(s, i):
    """parse args of a call starting after '(' ; returns list of raw arg strings and end idx"""
    args=[];depth=0;cur='';inq=False
    while True:
        c=s[i]
        if inq:
            cur+=c
            if c=="'":
                if s[i+1]=="'": cur+="'"; i+=1
                else: inq=False
        elif c=="'": inq=True; cur+=c
        elif c in '([': depth+=1; cur+=c
        elif c in ')]':
            if depth==0: args.append(cur.strip()); return args,i
            depth-=1; cur+=c
        elif c==',' and depth==0: args.append(cur.strip()); cur=''
        else: cur+=c
        i+=1
def sq(x):
    x=x.strip()
    m=re.match(r"^'(.*)'(::\w+(\[\])?)?$",x,re.S)
    return m.group(1).replace("''","'") if m else None
def ntext(x):
    m=re.match(r"pg_temp\.p?n\((.*)\)$",x.strip(),re.S)
    if not m: return sq(x)
    a,_=tokens(m.group(1)+')',0); return sq(a[0])
def arr(x):
    m=re.match(r"array\[(.*)\]",x.strip(),re.S); 
    return [sq(t) for t in re.findall(r"'(?:[^']|'')*'",m.group(1))] if m else []
def parse_exercises(s):
    out = []
    for m in re.finditer(r"select pg_temp\.p?ex\(", s):
        a, _ = tokens(s, m.end())
        out.append(dict(id=sq(a[0]), lesson=sq(a[1]), order=int(a[2]), type=sq(a[3]), prompt=ntext(a[5]),
                        payload=json.loads(sq(a[6])), expl=ntext(a[7]), refs=arr(a[8])))
    return out
def parse_unit(s):
    m = re.search(r"\(pg_temp\.p?ent\('unit','([a-z0-9_]+)'\), pg_temp\.p?eid\('ar'\), pg_temp\.p?eid\('([a-z0-9_]+)'\)", s)
    lessons = []
    for x in re.finditer(r"\(pg_temp\.p?ent\('lesson',", s):
        a, _ = tokens(s, x.start() + 1)
        lessons.append((re.search(r"'lesson','([a-z0-9_]+)'", a[0]).group(1),
                        ntext(a[4]), ntext(a[5]), int(a[6]), int(a[7])))
    return {'code': m.group(1), 'region': m.group(2), 'lessons': lessons}
