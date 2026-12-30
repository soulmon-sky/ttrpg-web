# คลาส: ไทย, เกริ่น, อาวุธ, เกราะ, เลือกทักษะ, ทักษะที่เลือกได้, AC พิเศษ
CL = {
 'Barbarian':('บาร์บาเรียน','นักรบที่ใช้ความคลั่งเป็นพลัง ทนทานและตีหนัก','พื้นฐานและสงคราม','เบา กลาง และโล่','Animal Handling,Athletics,Intimidation,Nature,Perception,Survival','CON'),
 'Bard':('บาร์ด','ผู้ใช้เสียงดนตรีและคำพูดร่ายเวท ช่วยเพื่อนและทำได้หลายอย่าง','พื้นฐาน','เบา','',''),
 'Cleric':('เคลอริก','ผู้รับใช้เทพ รักษา ปกป้อง และปราบผู้ไม่ตาย','พื้นฐาน','เบา กลาง และโล่','History,Insight,Medicine,Persuasion,Religion',''),
 'Druid':('ดรูอิด','ผู้ใช้พลังธรรมชาติ แปลงร่างเป็นสัตว์ได้','พื้นฐาน','เบาและโล่','Arcana,Animal Handling,Insight,Medicine,Nature,Perception,Religion,Survival',''),
 'Fighter':('ไฟท์เตอร์','ผู้เชี่ยวชาญอาวุธและเกราะทุกแบบ','พื้นฐานและสงคราม','ทุกแบบและโล่','Acrobatics,Animal Handling,Athletics,History,Insight,Intimidation,Perception,Survival',''),
 'Monk':('มองค์','นักสู้มือเปล่าที่ใช้สมาธิ ว่องไวและหลบเก่ง','พื้นฐาน และอาวุธสงครามแบบเบา','ไม่มี','Acrobatics,Athletics,History,Insight,Religion,Stealth','WIS'),
 'Paladin':('พาลาดิน','นักรบศักดิ์สิทธิ์ผู้ยึดคำสาบาน ตีหนักและคุ้มครองเพื่อน','พื้นฐานและสงคราม','ทุกแบบและโล่','Athletics,Insight,Intimidation,Medicine,Persuasion,Religion',''),
 'Ranger':('เรนเจอร์','นักล่าแห่งป่า แกะรอยเก่งและใช้เวทธรรมชาติ','พื้นฐานและสงคราม','เบา กลาง และโล่','Animal Handling,Athletics,Insight,Investigation,Nature,Perception,Stealth,Survival',''),
 'Rogue':('โรก','นักย่องที่โจมตีจุดอ่อน เก่งทักษะหลายด้าน','พื้นฐาน และอาวุธสงครามแบบ Finesse หรือเบา','เบา','Acrobatics,Athletics,Deception,Insight,Intimidation,Investigation,Perception,Performance,Persuasion,Sleight of Hand,Stealth',''),
 'Sorcerer':('ซอเซอร์เรอร์','ผู้มีเวทในสายเลือด ดัดแปลงเวทได้ตามใจ','พื้นฐาน','ไม่มี','Arcana,Deception,Insight,Intimidation,Persuasion,Religion',''),
 'Warlock':('วอร์ล็อค','ผู้ทำสัญญากับผู้มีอำนาจลึกลับเพื่อแลกพลังเวท','พื้นฐาน','เบา','Arcana,Deception,History,Intimidation,Investigation,Nature,Religion',''),
 'Wizard':('วิซาร์ด','ผู้ศึกษาเวทจากสมุดเวท มีเวทให้เลือกมากที่สุด','พื้นฐาน','ไม่มี','Arcana,History,Insight,Investigation,Medicine,Religion',''),
}
MAIN = dict(Barbarian='STR',Bard='CHA',Cleric='WIS',Druid='WIS',Fighter='STR หรือ DEX',Monk='DEX และ WIS',Paladin='STR และ CHA',Ranger='DEX และ WIS',Rogue='DEX',Sorcerer='CHA',Warlock='CHA',Wizard='INT')
G,B='good',''
br=lambda t,th:[(G,f'พ่นลมหายใจ{th}: แทนการตี 1 ครั้ง เป็นกรวย 3 ช่องหรือเส้น 6 ช่อง ทอยป้องกัน DEX (DC 8 + CON + ความชำนาญ) โดน 1d10 {t} ผ่านโดนครึ่ง เพิ่มเป็น 2d10 ที่ Lv5 และ 3d10 ที่ Lv11 ใช้ได้เท่าโบนัสความชำนาญต่อพักยาว'),(G,f'ต้านทานดาเมจ{th} ({t})')]
# เผ่า: ชื่อ, เกริ่น, ความเร็ว, ข้อความ [(สี, ข้อความ, fx, n)], ได้ตามเลเวล
RACE = {
 'Dragonborn':('ดรากอนบอร์น (Dragonborn)','ผู้สืบเชื้อสายมังกร มีเกล็ดและพ่นลมหายใจได้ ขนาด Medium',30,[(G,'มองเห็นในความมืด 60 ฟุต'),(B,'เลือกสายเลือดมังกรที่เผ่าย่อย มีผลกับลมหายใจและการต้านทาน')],{5:'Draconic Flight (ปีกมังกร): Bonus Action บินได้เท่าความเร็วเดิน 10 นาที พักยาวละ 1 ครั้ง'}),
 'Dwarf':('ดวอร์ฟ (Dwarf)','ร่างเตี้ยแข็งแรง ชำนาญหินและงานช่าง ขนาด Medium',30,[(G,'มองเห็นในความมืด 120 ฟุต'),(G,'ต้านทานพิษ และได้เปรียบทอยป้องกันการติดพิษ'),(G,'ทนทานแบบดวอร์ฟ: HP สูงสุด +1 ต่อเลเวล','hplv','1'),(B,'Stonecunning: Bonus Action รู้สึกแรงสั่นสะเทือนบนหิน 60 ฟุต 10 นาที ใช้ได้เท่าโบนัสความชำนาญต่อพักยาว')],{}),
 'Elf':('เอลฟ์ (Elf)','อายุยืน ผูกพันกับเวทและธรรมชาติ ขนาด Medium',30,[(G,'มองเห็นในความมืด 60 ฟุต'),(G,'ได้เปรียบทอยป้องกันการหลงเสน่ห์'),(G,'ชำนาญทักษะ 1 อย่าง: Insight, Perception หรือ Survival (บอก DM)'),(B,'ไม่ต้องนอน เวททำให้หลับไม่ได้ พักยาวเสร็จใน 4 ชั่วโมง')],{}),
 'Gnome':('โนม (Gnome)','ตัวเล็ก ฉลาด ช่างประดิษฐ์ ขนาด Small',30,[(G,'มองเห็นในความมืด 60 ฟุต'),(G,'ได้เปรียบทอยป้องกัน INT, WIS และ CHA')],{}),
 'Goliath':('โกไลแอธ (Goliath)','เชื้อสายยักษ์ ตัวสูงใหญ่ ขนาด Medium',35,[(G,'ได้เปรียบเวลาทอยหลุดจากการถูกจับ และแบกของได้เหมือนตัวใหญ่กว่า 1 ขนาด'),(B,'เลือกเชื้อสายยักษ์ที่เผ่าย่อย ใช้ได้เท่าโบนัสความชำนาญต่อพักยาว')],{5:'Large Form (ร่างใหญ่): Bonus Action ตัวใหญ่เป็น Large 10 นาที ได้เปรียบทอย STR และเดินเพิ่ม 10 ฟุต พักยาวละ 1 ครั้ง'}),
 'Halfling':('ฮาล์ฟลิง (Halfling)','ตัวเล็ก ใจกล้า และโชคดี ขนาด Small',30,[(G,'ได้เปรียบทอยป้องกันความกลัว'),(G,'โชคดี: ทอย d20 ได้ 1 ทอยใหม่ได้ ต้องใช้ผลใหม่'),(G,'เดินผ่านช่องของตัวที่ใหญ่กว่าได้ แต่หยุดในช่องนั้นไม่ได้'),(G,'ซ่อนหลังตัวที่ใหญ่กว่า 1 ขนาดได้')],{}),
 'Human':('มนุษย์ (Human)','ปรับตัวเก่งและหลากหลาย ขนาด Medium หรือ Small',30,[(G,'ได้ Heroic Inspiration ทุกครั้งที่พักยาวเสร็จ'),(G,'ชำนาญทักษะเพิ่ม 1 อย่างที่เลือก (บอก DM)'),(G,'ได้ Origin Feat 1 อย่างที่เลือก')],{}),
 'Orc':('ออร์ค (Orc)','แข็งแกร่งและไม่ยอมล้ม ขนาด Medium',30,[(G,'มองเห็นในความมืด 120 ฟุต'),(G,'Adrenaline Rush: Dash เป็น Bonus Action และได้ HP ชั่วคราวเท่าโบนัสความชำนาญ ใช้ได้เท่าโบนัสความชำนาญ พักแล้วฟื้น'),(G,'Relentless Endurance: HP เหลือ 0 เปลี่ยนเป็น 1 ได้ พักยาวละ 1 ครั้ง')],{}),
 'Tiefling':('ทีฟลิง (Tiefling)','มีสายเลือดจากภพล่าง มักมีเขาและหาง ขนาด Medium หรือ Small',30,[(G,'มองเห็นในความมืด 60 ฟุต'),(G,'รู้ Cantrip Thaumaturgy'),(B,'เลือกสายมรดกปีศาจที่เผ่าย่อย')],{}),
}
DR=[('Black','มังกรดำ','Acid','กรด'),('Blue','มังกรน้ำเงิน','Lightning','สายฟ้า'),('Brass','มังกรทองเหลือง','Fire','ไฟ'),('Bronze','มังกรสำริด','Lightning','สายฟ้า'),('Copper','มังกรทองแดง','Acid','กรด'),('Gold','มังกรทอง','Fire','ไฟ'),('Green','มังกรเขียว','Poison','พิษ'),('Red','มังกรแดง','Fire','ไฟ'),('Silver','มังกรเงิน','Cold','ความเย็น'),('White','มังกรขาว','Cold','ความเย็น')]
free='เตรียมไว้เสมอ ร่ายฟรีพักยาวละ 1 ครั้ง'
SUB=[('Dragonborn',n,th,'เชื้อสาย'+th,None,br(t,d),{}) for n,th,t,d in DR]+[
 ('Elf','Drow','เอลฟ์ดำ','เอลฟ์จากโลกใต้ดิน',None,[(G,'มองเห็นในความมืดเพิ่มเป็น 120 ฟุต'),(G,'รู้ Cantrip Dancing Lights')],{3:'เวท Faerie Fire '+free,5:'เวท Darkness '+free}),
 ('Elf','High Elf','เอลฟ์สูง','เอลฟ์ผู้ผูกพันกับเวทมนตร์',None,[(G,'รู้ Cantrip Prestidigitation เปลี่ยนเป็น Cantrip อื่นของ Wizard ได้หลังพักยาว','cantrip','1')],{3:'เวท Detect Magic '+free,5:'เวท Misty Step '+free}),
 ('Elf','Wood Elf','เอลฟ์ป่า','เอลฟ์ผู้อยู่กับป่า',35,[(G,'ความเร็วเดิน 35 ฟุต'),(G,'รู้ Cantrip Druidcraft')],{3:'เวท Longstrider '+free,5:'เวท Pass without Trace '+free}),
 ('Gnome','Forest Gnome','โนมป่า','โนมผู้เป็นมิตรกับสัตว์',None,[(G,'รู้ Cantrip Minor Illusion'),(G,'เวท Speak with Animals เตรียมไว้เสมอ ร่ายฟรีได้เท่าโบนัสความชำนาญต่อพักยาว')],{}),
 ('Gnome','Rock Gnome','โนมหิน','โนมนักประดิษฐ์',None,[(G,'รู้ Cantrip Mending และ Prestidigitation'),(G,'ใช้เวลา 10 นาทีสร้างของเล่นกลไกเล็กๆ ที่มีผลแบบ Prestidigitation มีได้ 3 ชิ้น อยู่ 8 ชั่วโมง')],{}),
 ('Goliath',"Cloud's Jaunt",'ยักษ์เมฆ','เชื้อสายยักษ์เมฆ',None,[(G,'Bonus Action วาร์ป 30 ฟุตไปที่ว่างที่เห็น')],{}),
 ('Goliath',"Fire's Burn",'ยักษ์ไฟ','เชื้อสายยักษ์ไฟ',None,[(G,'ตีโดนแล้วเพิ่ม 1d10 Fire (ไฟ)')],{}),
 ('Goliath',"Frost's Chill",'ยักษ์น้ำแข็ง','เชื้อสายยักษ์น้ำแข็ง',None,[(G,'ตีโดนแล้วเพิ่ม 1d6 Cold (เย็น) และลดความเร็ว 10 ฟุตจนต้นเทิร์นถัดไป')],{}),
 ('Goliath',"Hill's Tumble",'ยักษ์เขา','เชื้อสายยักษ์เขา',None,[(G,'ตีโดนตัวขนาด Large หรือเล็กกว่า ทำให้ล้มได้')],{}),
 ('Goliath',"Stone's Endurance",'ยักษ์หิน','เชื้อสายยักษ์หิน',None,[(G,'โดนดาเมจ ใช้ Reaction ลดดาเมจ 1d12 + ค่าปรับ CON')],{}),
 ('Goliath',"Storm's Thunder",'ยักษ์พายุ','เชื้อสายยักษ์พายุ',None,[(G,'โดนตัวที่อยู่ใน 60 ฟุตทำดาเมจ ใช้ Reaction ให้มันโดน 1d8 Thunder (ฟ้าร้อง)')],{}),
 ('Tiefling','Abyssal','มรดกอะบิส','สายเลือดจาก Abyss',None,[(G,'ต้านทาน Poison (พิษ)'),(G,'รู้ Cantrip Poison Spray')],{3:'เวท Ray of Sickness '+free,5:'เวท Hold Person '+free}),
 ('Tiefling','Chthonic','มรดกโลกหลังความตาย','สายเลือดจากภพแห่งความตาย',None,[(G,'ต้านทาน Necrotic (พลังความตาย)'),(G,'รู้ Cantrip Chill Touch')],{3:'เวท False Life '+free,5:'เวท Ray of Enfeeblement '+free}),
 ('Tiefling','Infernal','มรดกนรก','สายเลือดจาก Nine Hells',None,[(G,'ต้านทาน Fire (ไฟ)'),(G,'รู้ Cantrip Fire Bolt')],{3:'เวท Hellish Rebuke '+free,5:'เวท Darkness '+free}),
]
BG=[('Acolyte (ผู้รับใช้ศาสนา)','ค่าสถานะที่เพิ่มได้: INT, WIS, CHA\nFeat: Magic Initiate (Cleric)\nทักษะ: Insight, Religion\nเครื่องมือ: Calligrapher\'s Supplies'),('Criminal (อาชญากร)','ค่าสถานะที่เพิ่มได้: DEX, CON, INT\nFeat: Alert\nทักษะ: Sleight of Hand, Stealth\nเครื่องมือ: Thieves\' Tools'),('Sage (นักปราชญ์)','ค่าสถานะที่เพิ่มได้: CON, INT, WIS\nFeat: Magic Initiate (Wizard)\nทักษะ: Arcana, History\nเครื่องมือ: Calligrapher\'s Supplies'),('Soldier (ทหาร)','ค่าสถานะที่เพิ่มได้: STR, DEX, CON\nFeat: Savage Attacker\nทักษะ: Athletics, Intimidation\nเครื่องมือ: ชุดเกม 1 แบบ')]
FT=[('Alert (ตื่นตัว)','Origin Feat: บวกโบนัสความชำนาญในการทอย Initiative และสลับลำดับกับเพื่อนที่ยอมได้ 1 คน'),('Magic Initiate (ผู้เริ่มเวท)','Origin Feat: เลือกรายการ Cleric, Druid หรือ Wizard ได้ Cantrip 2 บท และเวทระดับ 1 อีก 1 บทที่ร่ายฟรีพักยาวละ 1 ครั้ง'),('Savage Attacker (นักโจมตีดุดัน)','Origin Feat: ตีด้วยอาวุธโดนเทิร์นละครั้ง ทอยดาเมจอาวุธ 2 รอบแล้วเลือกใช้'),('Skilled (มากฝีมือ)','Origin Feat: ชำนาญทักษะหรือเครื่องมือเพิ่ม 3 อย่าง'),('Ability Score Improvement (เพิ่มค่าสถานะ)','General Feat (Lv4+): เพิ่ม 1 ค่า +2 หรือ 2 ค่า ค่าละ +1 ไม่เกิน 20'),('Grappler (นักจับล็อก)','General Feat (Lv4+ STR หรือ DEX 13+): STR หรือ DEX +1 หมัดโดนแล้วทั้งทำดาเมจและจับได้ในเทิร์นละครั้ง ตีตัวที่จับอยู่ได้เปรียบ'),('Archery (ยิงธนู)','Fighting Style: ทอยตีด้วยอาวุธระยะไกล +2'),('Defense (ตั้งรับ)','Fighting Style: ใส่เกราะอยู่ AC +1'),('Great Weapon Fighting (อาวุธใหญ่)','Fighting Style: ถืออาวุธประชิดสองมือ ลูกเต๋าดาเมจที่ได้ 1 หรือ 2 นับเป็น 3'),('Two-Weapon Fighting (สองอาวุธ)','Fighting Style: ตีเพิ่มด้วยอาวุธ Light อีกมือ บวกค่าปรับสถานะในดาเมจได้')]
BOON=[('Boon of Combat Prowess (พรแห่งยอดนักรบ)','ทอยตีพลาด เปลี่ยนเป็นโดนได้ เทิร์นละ 1 ครั้ง',0),('Boon of Dimensional Travel (พรแห่งการข้ามมิติ)','ใช้ Attack หรือ Magic Action แล้ววาร์ปได้ 6 ช่องไปที่ว่างที่เห็น',0),
('Boon of Fate (พรแห่งชะตา)','ตัวใดก็ได้ในระยะ 12 ช่องทอย d20 แล้ว ทอย 2d4 มาบวกหรือลบผลนั้นได้ ใช้ใหม่ได้เมื่อทอย Initiative หรือพัก',0),('Boon of Irresistible Offense (พรแห่งการโจมตีที่ต้านไม่อยู่)','ดาเมจกระแทก แทง ฟัน ไม่สนการต้านทาน ทอยตีได้ 20 เพิ่มดาเมจเท่าค่าสถานะที่เพิ่มจากพรนี้',0),
('Boon of Spell Recall (พรแห่งการเรียกคืนเวท)','ร่ายเวทด้วยช่องระดับ 1–4 ทอย 1d4 ถ้าเลขตรงกับระดับช่อง ไม่เสียช่องนั้น',1),('Boon of the Night Spirit (พรแห่งวิญญาณราตรี)','อยู่ในที่สลัวหรือมืด ใช้ Bonus Action ล่องหนได้จนกว่าจะทำแอ็คชัน และต้านทานดาเมจทุกชนิดยกเว้น Psychic และ Radiant',0),
('Boon of Truesight (พรแห่งเนตรแท้)','มองเห็นความจริง (Truesight) ระยะ 12 ช่อง',0)]
