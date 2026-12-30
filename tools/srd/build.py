# ประกอบชุดข้อมูล D&D 5e (SRD 5.2.1, CC-BY 4.0) เลเวล 1-20 เป็น srd.json ให้ปุ่มในห้อง DM
from load import *
import sys; sys.path.insert(0,'th'); from meta import *
rd=lambda f:[l.split('|') for l in open(f'th/{f}.txt').read().splitlines()]
SRC='ที่มา D&D 5e SRD 5.2 (CC-BY 4.0) สรุปไทย'
cname=lambda c:f'{CL[c][0]} ({c})'
out=dict(prof=[],race=[],cls=[],skill=[],spell=[],item=[],bg=[],origin=[],style=[],feat=[],boon=[])
# ทักษะ
for m in mine:
    if m['k']=='prof': out['prof'].append(dict(name=m['name'],description=re.sub(r' · ที่มา D&D 2024.*',f' · {SRC}',m['d']),data={}))
pn={en(p['name']):p['name'] for p in out['prof']}; assert len(pn)==18
# คลาส
lv={}
for l in L('Levels'):
    if l['level']<=20 and not l.get('subclass'): lv.setdefault(l['class']['name'],{})[l['level']]=l
UP4={'Primal Champion':('STR','CON'),'Body and Mind':('DEX','WIS')}
F={}
for c,n,name,th,x in rd('feats'): F.setdefault(c,[]).append((int(n),name,th,x))
SAVE=lambda k:' และ '.join(s['name'] for s in k['saving_throws'])
for k in L('Classes'):
    c=k['name']; th,intro,wp,ar,prof,plus=CL[c]; T=lv[c]
    ch=next(p for p in k['proficiency_choices'] if 'skill' in p['desc'].lower() or ':' in p['desc'])['choose']
    old=next(m['d'] for m in mine if m['k']=='class' and en(m['name'])==c).split('\n')
    base=[l for l in old if l.startswith('•')]
    early=[l for l in old if re.match(r'เลเวล [23] ·',l)]
    names=lambda ls:[(re.match(r'(?:•|เลเวล \d+ ·) (.+?) \(',l).group(1),re.match(r'(?:•|เลเวล \d+ ·) .+? \((.+?)\)',l).group(1)) for l in ls]
    byL={n:[] for n in range(1,21)}
    for l,(a,b) in zip(early,names(early)): byL[int(l[6])].append((a,b,l))
    for n,a,b,x in F[c]: byL[n].append((a,b,f'เลเวล {n} · {a} ({b}) — {x}'))
    asi=[n for n in range(2,21) if any(f['name']=='Ability Score Improvement' for f in T[n]['features'])]
    for n in asi: byL[n].append(('Ability Score Improvement','เพิ่มค่าสถานะ',f'เลเวล {n} · Ability Score Improvement (เพิ่มค่าสถานะ) — ได้แต้มค่าพลัง 2 แต้ม หรือเลือก Feat แทน'))
    lines=[x[2] for n in range(2,21) for x in byL[n]]
    d=dict(die=str(k['hit_die']),choose=str(ch),pack='srd52')
    if plus: d['acPlus']=plus
    if prof: d['chooseFrom']=[pn[p] for p in prof.split(',')]; 
    else: d['chooseFrom']=[]
    sc={n:(T[n].get('spellcasting') or {}) for n in T}; ups=[]
    slots=[]
    if sc[1].get('prepared_spells'):
        pre=0; last=None
        for n in range(1,21):
            s=sc[n]; use=[s.get(f'spell_slots_level_{i}',0) for i in range(1,10)]; arc=0
            if c=='Warlock':
                for t,at in((6,11),(7,13),(8,15),(9,17)):
                    if n>=at: use[t-1]=1
                arc=n in(11,13,15,17)
            while use and not use[-1]: use.pop()
            pick=s['prepared_spells']-pre+(1 if arc else 0); pre=s['prepared_spells']
            assert pick>=0,(c,n)
            if pick or use!=last: slots.append(dict(level=str(n),pick=str(pick),use=[str(u) if u else '' for u in use]))
            last=use
        d['slots']=slots
    if c=='Druid': sc[16]['cantrips_known']=4 # ต้นฉบับพิมพ์ผิดเป็น 5 เฉพาะเลเวลนี้
    can=sc[1].get('cantrips_known',0)
    d['fields']=[dict(label='สกินที่เลือกได้',value=str(can))]
    for n in range(2,21):
        adds=[dict(fx='text',text=f'เลเวล {n}: {a} ({b})') for a,b,_ in byL[n] if a!='Ability Score Improvement']+[dict(fx=s,n='4') for a,_,_ in byL[n] for s in UP4.get(a,())]
        if n in asi: adds.append(dict(fx='points',n='2'))
        up=sc[n].get('cantrips_known',0)-sc[n-1].get('cantrips_known',0)
        if up: adds.append(dict(fx='skill',n=str(up)))
        if adds: ups.append(dict(level=n,adds=adds))
    d['ups']=ups
    desc='\n'.join([intro,'',f"ลูกเต๋าฮิตพอยต์: D{k['hit_die']} ต่อเลเวล",f'ค่าสถานะหลัก: {MAIN[c]}',f'ชำนาญทอยป้องกัน: {SAVE(k)}',f'อาวุธที่ชำนาญ: {wp}',f'การใช้เกราะ: {ar}',SRC,'','ความสามารถติดตัว',*base,'','ความสามารถตามเลเวล',*lines])
    detail=None
    if len(desc)>4000:
        # ตัดตัวอย่างในวงเล็บเหลี่ยมออกก่อน ถ้ายังยาวจึงหยุด
        desc=re.sub(r' ?\[ตัวอย่าง:[^\]]*\]','',desc)
    assert len(desc)<=4000,(c,len(desc))
    print(c,len(desc),'slots',len(slots),'max',slots and slots[-1])
    out['cls'].append(dict(name=cname(c),description=desc,data=d))
# เผ่า
def race(name,intro,speed,tr,ups,parent=None):
    d=dict(pack='srd52',traits=[dict(color=t[0],text=t[1],**(dict(fx=t[2],n=t[3]) if len(t)>2 else {}),**({'from':cname('Wizard')} if len(t)>2 and t[2]=='cantrip' else {})) for t in tr])
    if speed: d['speed']=str(speed)
    if parent: d['parent']=parent
    if ups: d['ups']=[dict(level=n,adds=[dict(fx='text',text=f'เลเวล {n}: {x}')]) for n,x in ups.items()]
    more=''.join(f'\nเลเวล {n} · {x}' for n,x in ups.items())
    out['race'].append(dict(name=name,description=intro+(('\n'+more) if more else '')+f'\n\n{SRC}',data=d))
assert {s['name'] for s in L('Species')}==set(RACE)
for v in RACE.values(): race(*v)
for p,n,th,intro,sp,tr,ups in SUB: race(f'{n} ({th})',intro,sp or RACE[p][2],tr,ups,RACE[p][0])
assert len(SUB)==24
# เวท
SCH=dict(Abjuration='ป้องกัน',Conjuration='เรียกและเคลื่อนย้าย',Divination='หยั่งรู้',Enchantment='สะกดใจ',Evocation='ปล่อยพลัง',Illusion='ภาพลวง',Necromancy='ความตาย',Transmutation='แปรสภาพ')
CMP=dict(V='พูด (Verbal)',S='ทำท่า (Somatic)',M='ของ (Material)')
MODE=dict(w='【ตีด้วยอาวุธ: ทอยตีโดน เทียบ AC ศัตรู (ใช้ค่าสถานะร่ายเวทแทน STR/DEX)】',a='【โจมตีเวท (Spell Attack): ต้องทอยตีโดน เทียบ AC ศัตรู】',s='【เซฟ (Saving Throw): ศัตรูเป็นคนทอยหลบ】',n='【ไม่ต้องทอย: ใช้ผลได้เลย】')
U=[('minute','นาที'),('hour','ชั่วโมง'),('day','วัน'),('round','รอบ'),('mile','ไมล์')]
def th_t(s):
    s=s.strip(); pre='สูงสุด ' if s.lower().startswith('up to') else ''; s=re.sub('(?i)^up to ','',s)
    if s=='Instantaneous': return 'ผลเกิดทันที (Instantaneous)'
    if s.startswith('Until dispelled'): return 'คงอยู่จนกว่าจะถูกสลาย'+(' หรือทำงาน' if 'trigger' in s else '')
    if s=='Special': return 'คงอยู่ตามที่เวทกำหนด'
    n,u=s.split()[:2]; return f"คงอยู่ {pre}{n} "+next(t for e,t in U if u.startswith(e))
def th_r(s):
    if s.startswith('Touch'): return 'สัมผัส'
    if s.startswith('Self'): return 'ตัวเอง'
    if s=='Sight': return 'เท่าที่มองเห็น'
    if s=='Special': return 'ตามที่เวทกำหนด'
    n,u=s.split()[:2]; return f'{int(n)//5} ช่อง' if u=='feet' else f'{n} ไมล์'
def th_c(s):
    if s=='Action': return 'Action (แอ็คชัน)'
    if s=='Bonus Action': return 'Bonus Action (แอ็คชันเสริม)'
    n,u=s.split()[:2]; return f'{n} '+next(t for e,t in U if u.startswith(e))
X={r[0]:r for r in rd('spells')}; M={en(m['name']):m for m in mine if m['k']=='spell'}
for s in sorted(L('Spells'),key=lambda s:(s['level'],s['name'])):
    n=s['name']; cl=[c['name'] for c in s['classes']]
    if n in X:
        _,th,mode,x=X[n]; name=f'{n} ({th})'
        parts=[f'{MODE[mode]} {x}',f"ร่ายด้วย {th_c(s['casting_time'])}"+(' หรือแบบพิธีกรรม (Ritual)' if s['ritual'] else ''),f"ระยะ {th_r(s['range'])}",th_t(s['duration'])]+(['ต้องใช้สมาธิ (Concentration)'] if s['concentration'] else [])+['ต้อง: '+' + '.join(CMP[c] for c in s['components'] or re.findall('[VSM]',s['range'].split('Component:')[1]))]
        dice=re.search(r'\d+d\d+(?: \+ \d+)?',x) if 'โดน' in x or mode=='a' else None
        desc=' · '.join(parts)+f"\n\n{s['school']['name']} ({SCH[s['school']['name']]})"+(f' · ดาเมจ {dice.group(0)}' if dice else '')+f' · {SRC}'
    else:
        name=M[n]['name']; desc=re.sub(r'\n?คลาสที่ใช้ได้:.*','',M[n]['d']).replace('ที่มา D&D 5e SRD 5.2 (CC-BY 4.0) ข้อความสรุปไทยโดยผู้ช่วย',SRC).strip()
        if SRC not in desc: desc+=f' · {SRC}'
    desc+='\nคลาสที่ใช้ได้: '+', '.join(cname(c) for c in cl)
    assert len(desc)<=4000 and cl,n
    d=dict(pack='srd52',condClasses=[cname(c) for c in cl],fields=[dict(label='เลเวลเวท',value=str(s['level']) if s['level'] else 'เวทเล็ก (0)')])
    out['spell'].append(dict(name=name,description=desc,data=d))
    if not s['level']: out['skill'].append(dict(name=name,description=desc,data=dict(pack='srd52',condClasses=d['condClasses'])))
# ไอเทม
FIX={'Basket':(4,'sp'),'Bedroll':(1,'gp'),'Blanket':(5,'sp'),'Caltrops':(1,'gp'),'Chest':(5,'gp'),"Clothes, Traveler's":(2,'gp'),'Component Pouch':(25,'gp'),'Dart':(5,'cp'),'Javelin':(5,'sp'),'Longbow':(50,'gp'),"Poisoner's Kit":(50,'gp'),'Spear':(1,'gp'),'Parchment':(1,'sp')}
PR=dict(Reach='ระยะ 2 ช่อง (Reach)',Finesse='ใช้ DEX แทน STR ได้ (Finesse)',Versatile='ถือสองมือได้ (Versatile)',Light='เบา (Light)',Loading='ยิงได้ครั้งเดียวต่อ Action (Loading)',Ammunition='ใช้กระสุน (Ammunition)',Heavy='หนัก (Heavy)',Thrown='ปาได้ (Thrown)'); PR['Two-Handed']='ต้องถือสองมือ (Two-Handed)'
DT=dict(Slashing='ฟัน',Piercing='แทง',Bludgeoning='กระแทก')
MS=dict(Cleave='ตีโดนแล้วตีอีกตัวที่ติดกันได้',Graze='พลาดก็ยังทำดาเมจเท่าค่าปรับ',Nick='ตีเพิ่มของอาวุธเบารวมใน Action เดียว',Push='ผลัก 2 ช่อง',Sap='เป้าหมายเสียเปรียบทอยตีครั้งหน้า',Slow='ความเร็วลด 10 ฟุต',Topple='ทอยป้องกัน CON ไม่ผ่านล้ม',Vex='ตีตัวเดิมครั้งหน้าได้เปรียบ')
G={r[0]:r for r in rd('gear')}
for e in L('Equipment'):
    n,th,x=G[e['name']]; q,u=FIX.get(n) or (e['cost']['quantity'],e['cost']['unit']); cat=[c['index'] for c in e['equipment_categories']]
    d=dict(pack='srd52'); d[{'gp':'pg','sp':'ps','cp':'pc'}[u]]=str(q)
    dm=e.get('damage'); ac=e.get('armor_class')
    if dm:
        t=dm['damage_type']['name']; v=(e.get('two_handed_damage') or {}).get('damage_dice'); d['dice']=dm['damage_dice']
        x=('อาวุธพื้นฐาน' if any('simple' in c for c in cat) else 'อาวุธสงคราม')+f" ดาเมจ {dm['damage_dice']} {t} ({DT[t]})"+(f' ถือสองมือ {v}' if v and 'Versatile' in [p['name'] for p in e['properties']] else '')
        r=e.get('range') if 'Ammunition' in [p['name'] for p in e['properties']] else e.get('throw_range')
        if r and r.get('long'): x+=f" ระยะ {r['normal']//5}/{r['long']//5} ช่อง"
        if e.get('properties'): x+=' · '+' · '.join(PR[p['name']] for p in e['properties'])
        if e.get('mastery'): x+=f" · Mastery {e['mastery']['name']}: {MS[e['mastery']['name']]}"
    elif ac:
        if n=='Shield': x='ถือแล้ว AC +2'
        else:
            kind='เกราะหนัก' if 'heavy-armor' in cat else 'เกราะกลาง' if 'medium-armor' in cat or n=='Hide Armor' else 'เกราะเบา'
            x=f"{kind} AC {ac['base']}"+(' + DEX'+(' (ไม่เกิน +2)' if ac.get('max_bonus') else '') if ac['dex_bonus'] else '')+(f" · ต้องมี STR {e['str_minimum']}" if e.get('str_minimum') else '')+(' · เสียเปรียบทอย Stealth' if e.get('stealth_disadvantage') else '')
        x+=' · เว็บไม่บวก AC จากเกราะให้เอง'
    if 'ammunition' in cat or n in('Acid',"Alchemist's Fire",'Antitoxin','Holy Water','Oil','Potion of Healing','Rations','Torch','Candle','Poison, Basic','Paper','Parchment','Caltrops','Ball bearings','Vial','Flask'): d['stack']='1'
    out['item'].append(dict(name=f'{n} ({th})',description=f'{x}\n\n{SRC}',data=d))
RT=dict(Common='ทั่วไป',Uncommon='ไม่ธรรมดา',Rare='หายาก',Legendary='ตำนาน',Artifact='อาร์ติแฟกต์'); RT['Very Rare']='หายากมาก'
MI={r[0]:r for r in rd('magic')}
for m in L('Magic-Items'):
    if m.get('variant'): continue
    n,th,x=MI[m['name']]; r=m['rarity']['name'].strip(); rt=next((f'{k} ({RT[k]})' for k in('Very Rare','Uncommon','Common','Rare','Legendary','Artifact') if r==k),None) or 'ความหายากตามชนิด'
    out['item'].append(dict(name=f'{n} ({th})'[:80],description=f"ของวิเศษ · {rt}{' · ต้องผูกกับผู้ใช้ (Attunement)' if m['attunement'] else ''}\n{x}\n\n{SRC}",data=dict(pack='srd52')))
def feat(kind,n,x,traits=(),**d): out[kind].append(dict(name=n,description=f'{x}\n\n{SRC}',data=dict(pack='srd52',**({'traits':list(traits)} if traits else {}),**d)))
good=lambda t,**k: dict(color='good',text=t,**k)
# ภูมิหลัง: ทักษะ 2 อย่างได้เลย แต้มค่าพลัง 3 แต้ม และเงิน 50 ทอง (ตัวเลือก B ของกติกา)
for n,x in BG:
    v=dict(l.split(': ',1) for l in x.split('\n')); ft=v['Feat']; m=re.search(r'\((\w+)\)',ft)
    feat('bg',n,f'ภูมิหลัง (Background)\n{x}',[good(f"ได้แต้มค่าพลัง 3 แต้ม ลงได้เฉพาะ {v['ค่าสถานะที่เพิ่มได้']} (+2 กับ +1 หรืออย่างละ +1)",fx='points',n='3'),good(f"Feat: {ft}"+(' เลือกเวทเล็ก 2 บท และเวทระดับ 1 อีก 1 บทจากคลาสนี้ (เวทระดับ 1 ร่ายฟรีพักยาวละครั้ง)' if m else ''),**(dict(fx='cantrip',n='2',**{'from':cname(m[1])}) if m else {})),dict(color='',text=f"ชำนาญเครื่องมือ: {v['เครื่องมือ']}")],profs=[pn[p] for p in v['ทักษะ'].split(', ')],mg='50')
hum=[RACE['Human'][0]]; war=[cname(c) for c in('Fighter','Paladin','Ranger')]; cast=[cname(c) for c in('Bard','Cleric','Druid','Paladin','Ranger','Sorcerer','Warlock','Wizard')]
for n,x in FT:
    k=x.split(':')[0]; t=x.split(': ',1)[1]
    if n.startswith('Magic Initiate'):
        for c,h in (('Cleric','เคลอริก'),('Druid','ดรูอิด'),('Wizard','วิซาร์ด')): feat('origin',f'Magic Initiate: {c} (ผู้เริ่มเวท สาย{h})',f'Origin Feat: เวทเล็กของ {c} 2 บท และเวทระดับ 1 ของ {c} อีก 1 บทที่ร่ายฟรีพักยาวละ 1 ครั้ง',[good(f'เลือกเวทเล็กของ {c} ได้ 2 บท',fx='cantrip',n='2',**{'from':cname(c)}),good(f'เวทระดับ 1 ของ {c} 1 บท ร่ายฟรีพักยาวละครั้ง (จดไว้ในสมุด)')],condRaces=hum)
    elif k=='Origin Feat': feat('origin',n,x,[good(t,**(dict(fx='prof',n='3') if n.startswith('Skilled') else {}))],condRaces=hum)
    elif k=='Fighting Style': feat('style',n,x+' (Fighter ได้ตอนเลเวล 1 ส่วน Paladin และ Ranger ได้ตอนเลเวล 2)',[good(t)],condClasses=war)
    elif n.startswith('Grappler'): feat('feat',n,x+'\nเลือกแล้วเว็บหัก 1 แต้มจาก 2 แต้มค่าพลังของเลเวล 4 เพราะได้ STR หรือ DEX +1 แทนการเพิ่มค่าเต็ม',[good('หมัดโดนแล้วทั้งทำดาเมจและจับได้ในเทิร์นละครั้ง ตีตัวที่จับอยู่ได้เปรียบ แลกกับแต้มเลเวล 4',fx='points',n='-1')],condLevel='4')
    else: feat('feat',n,x+'\nแต้ม 2 แต้มนี้เว็บบวกให้ตามเลเวลของคลาสอยู่แล้ว',[good('ใช้ 2 แต้มค่าพลังของเลเวล 4 ตามปกติ')],condLevel='4')
for n,t,c in BOON: feat('boon',n,f'Epic Boon (Lv19+): ค่าสถานะ 1 อย่าง +1 (ไม่เกิน 30)\n{t}',[good(t),good('ค่าสถานะ 1 อย่าง +1',fx='points',n='1')],condLevel='19',**({'condClasses':cast} if c else {}))
assert len(out['bg'])+len({x['name'].split(':')[0] for k in('origin','style','feat','boon') for x in out[k]})==4+len(L('Feats'))
for k,v in out.items():
    assert len({e['name'] for e in v})==len(v),k
    assert all(1<=len(e['name'])<=80 and len(e['description'])<=4000 for e in v),k
    for e in v: e['data'].setdefault('pack','srd52')
out['class']=out.pop('cls')
out=json.loads(json.dumps(out).replace(json.dumps('คลื่นเสียงกรวย 3 ช่อง')[1:-1],json.dumps('คลื่นเสียงเป็นก้อนสี่เหลี่ยม 3×3 ช่องติดตัวเรา')[1:-1])) # ในชีตเดิมเขียนผิดทรง
from subclass import split; split(out)
from a5e import add; add(out)
# ทักษะที่คลาสให้เพิ่มตอนเลเวล 3
for c in out['class']:
    n={'บาร์บาเรียน (Barbarian)':1,'College of Lore (สำนักแห่งความรู้)':3,'Gladiator (นักสู้สังเวียน)':1}.get(c['name'])
    if n: next(u for u in c['data']['ups'] if u['level']==3)['adds'].append(dict(fx='prof',n=str(n)))
    ps={'Minstrel':['Performance'],'Mountebank':['Deception','Persuasion'],'Burglar':['Sleight of Hand'],'Cutthroat':['Deception'],'Investigator':['Insight','Investigation','Perception']}.get(c['name'].split(' (')[0])
    if ps: c['data']['profs']=[pn[p] for p in ps]
json.dump(out,open('/home/claude/ttrpg-web-git/srd.json','w'),ensure_ascii=False,separators=(',',':'))
print({k:len(v) for k,v in out.items()},sum(map(len,out.values())),os.path.getsize('/home/claude/ttrpg-web-git/srd.json'))
