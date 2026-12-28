# แยกบรรทัด "สาย X:" ออกจากคลาสเป็นรายการคลาสย่อย (data.parent) ใช้จาก build.py หรือรันเดี่ยวกับ srd.json ได้ รันซ้ำไม่มีผล
import json,re,sys
SRC='ที่มา D&D 5e SRD 5.2 (CC-BY 4.0) สรุปไทย'
SUB={'Berserker':('Path of the Berserker (วิถีคลั่งศึก)','บาร์บาเรียนที่ปล่อยความคลั่งออกมาเป็นความรุนแรง'),'Lore':('College of Lore (สำนักแห่งความรู้)','บาร์ดผู้รวบรวมความรู้และความลับ ใช้คำพูดขัดจังหวะศัตรู'),
'Life':('Life Domain (อาณาเขตแห่งชีวิต)','เคลอริกสายรักษา ฟื้นพลังให้พวกพ้องได้มากกว่าใคร'),'Land':('Circle of the Land (วงแห่งผืนดิน)','ดรูอิดที่ผูกพันกับผืนดิน ได้เวทตามดินแดนที่เลือก'),
'Champion':('Champion (แชมเปียน)','ไฟท์เตอร์ที่ฝึกร่างกายจนถึงขีดสุด ตีคริติคอลได้ง่ายขึ้น'),'Open Hand':('Warrior of the Open Hand (นักรบมือเปล่า)','มองค์ผู้เชี่ยวชาญการต่อสู้ด้วยมือเปล่า ผลักและล้มศัตรู'),
'Devotion':('Oath of Devotion (คำสาบานแห่งความภักดี)','พาลาดินผู้ยึดมั่นในความยุติธรรมและความซื่อตรง'),'Hunter':('Hunter (นักล่า)','เรนเจอร์ที่ฝึกมาเพื่อล่าสิ่งที่อันตรายที่สุด'),
'Thief':('Thief (หัวขโมย)','โรกมือไว ปีนป่ายเก่ง และใช้ของวิเศษได้หลากหลาย'),'Draconic':('Draconic Sorcery (สายเลือดมังกร)','ซอเซอร์เรอร์ที่พลังเวทมาจากมังกร'),
'Fiend':('Fiend Patron (ผู้อุปถัมภ์ปีศาจ)','วอร์ล็อคที่ทำสัญญากับปีศาจจากภพเบื้องล่าง'),'Evoker':('Evoker (ผู้ปล่อยพลัง)','วิซาร์ดที่เน้นเวทพลังทำลาย เช่น ไฟ น้ำแข็ง สายฟ้า')}
def split(out):
    for c in [c for c in out['class'] if not c['data'].get('parent')]:
        lines=c['description'].split('\n'); mine=[l for l in lines if re.search(r'— สาย [^:]+: ',l)]
        if not mine: continue
        key,=({re.search(r'— สาย ([^:]+): ',l).group(1) for l in mine}); name,intro=SUB[key]
        text={f"เลเวล {l.split(' · ')[0].split()[1]}: {l.split(' · ',1)[1].split(' — ')[0]}" for l in mine}; ups=[]
        for u in c['data']['ups']:
            got=[a for a in u['adds'] if a.get('text') in text]; u['adds']=[a for a in u['adds'] if a not in got]
            if got: ups.append(dict(level=u['level'],adds=got))
        assert sum(len(u['adds']) for u in ups)==len(mine),(name,text)
        c['data']['ups']=[u for u in c['data']['ups'] if u['adds']]
        c['description']='\n'.join(l for l in lines if l not in mine)
        body='\n'.join(re.sub(r'— สาย [^:]+: ','— ',l) for l in mine)
        out['class'].append(dict(name=name,description=f'{intro}\n\nความสามารถตามเลเวล\n{body}\n\n{SRC}',data=dict(pack='srd52',parent=c['name'],ups=ups)))
if __name__=='__main__':
    out=json.load(open(sys.argv[1])); split(out); json.dump(out,open(sys.argv[1],'w'),ensure_ascii=False,separators=(',',':'))
    print(len(out['class']))
