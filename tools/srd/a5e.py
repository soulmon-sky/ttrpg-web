# ใส่คลาสย่อยจาก A5E SRD (a5e.txt) ลง srd.json: python3 tools/srd/a5e.py srd.json รันซ้ำไม่มีผล ใช้จาก build.py ด้วย
import json,os,sys
SRC='ที่มา A5E SRD โดย EN Publishing (a5esrd.com, CC-BY 4.0) สรุปและแปลไทย'
def add(out):
    top={c['name'].split('(')[1][:-1]:c['name'] for c in out['class'] if not c['data'].get('parent')}
    out['class']=[c for c in out['class'] if c['data'].get('pack')!='a5e']
    for block in open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'a5e.txt')).read().split('\n@')[1:]:
        head,*rows=block.strip().split('\n'); cls,name,intro,note=head.split('|'); lines=[]; ups={}
        for r in rows:
            lv,en,th,text=r.split('|'); lines.append(f'เลเวล {lv} · {en} ({th}) — {text}')
            ups.setdefault(int(lv),[]).append(dict(fx='text',text=f'เลเวล {lv}: {en} ({th})'))
        body='\n'.join(lines); tail=f'{SRC}\nปรับจากต้นฉบับ: '+' · '.join(x for x in (note,'ใส่ถึงเลเวล 15') if x)
        out['class'].append(dict(name=name,description=f'{intro}\n\nความสามารถตามเลเวล\n{body}\n\n{tail}',data=dict(pack='a5e',parent=top[cls],ups=[dict(level=l,adds=a) for l,a in ups.items()])))
if __name__=='__main__':
    out=json.load(open(sys.argv[1])); add(out); json.dump(out,open(sys.argv[1],'w'),ensure_ascii=False,separators=(',',':')); print(len(out['class']))
