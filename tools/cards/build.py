# วาดไพ่ยิปซี 3 ธีม (หลัง + หน้า) เป็นรูป: python3 tools/cards/build.py  -> img/tarot_<ธีม>_<b|f>.webp (ลายวาดด้วยสูตร ไม่ได้คัดลอกภาพของใคร)
import io, math, random
from playwright.sync_api import sync_playwright
from PIL import Image
W, H = 228, 405
P = dict(
  fantasy=dict(gold=('#fff3c0', '#d9a441', '#8a5a1c', '#f7dc8a', '#a8742a'), ink='#2b1a08', stone=('#eef0f2', '#c6ccd6', '#9aa3b2'), win=('#3a2b3f', '#1a1420'), crack='#1d1a22', holo=.55, plate=('#fbf3dc', '#e2cc98'), dark='#241a26', sky=('#5b2238', '#22121f')),
  horror=dict(gold=('#efe3c4', '#9d8d6b', '#4b3f2c', '#cfc09a', '#6b5c42'), ink='#0c0806', stone=('#4a4442', '#2a2625', '#141110'), win=('#4a0a0d', '#100304'), crack='#b3141b', holo=.0, plate=('#d6c8a8', '#a08f6c'), dark='#120606', sky=('#6d0c10', '#140405')),
  scifi=dict(gold=('#f2ffff', '#6fd3da', '#1e6a78', '#c8fbfa', '#2b8c99'), ink='#03161c', stone=('#23505c', '#0f2d37', '#071a21'), win=('#0e4350', '#04161d'), crack='#7ff1ee', holo=.5, plate=('#eefafa', '#b9d9da'), dark='#04161d', sky=('#125563', '#04161d')),
)
def bez(a, b, c, t): return tuple((1 - t) ** 2 * a[i] + 2 * t * (1 - t) * b[i] + t * t * c[i] for i in (0, 1))
def petal(x, y, a, L, w, bend=0.0):
    # กลีบใบ: โคนที่ (x,y) ชี้ไปมุม a
    ux, uy = math.cos(a), math.sin(a); nx, ny = -uy, ux
    tip = (x + ux * L + nx * bend * L, y + uy * L + ny * bend * L)
    c1 = (x + ux * L * .35 + nx * w, y + uy * L * .35 + ny * w); c2 = (x + ux * L * .35 - nx * w * .55, y + uy * L * .35 - ny * w * .55)
    m = (x + ux * L * .8 + nx * bend * L * .7, y + uy * L * .8 + ny * bend * L * .7)
    return (f'<path d="M{x:.1f} {y:.1f}Q{c1[0]:.1f} {c1[1]:.1f} {tip[0]:.1f} {tip[1]:.1f}Q{c2[0]:.1f} {c2[1]:.1f} {x:.1f} {y:.1f}z" fill="url(#g)" stroke="var(--ink)" stroke-width=".7"/>'
            f'<path d="M{x:.1f} {y:.1f}Q{(x + ux * L * .4 + nx * w * .2):.1f} {(y + uy * L * .4 + ny * w * .2):.1f} {m[0]:.1f} {m[1]:.1f}" fill="none" stroke="var(--ink)" stroke-width=".4" opacity=".7"/>')
def scroll(x, y, a, L, size, curl=1, n=8):
    # ใบอะแคนทัส: ก้านโค้งม้วนปลาย มีกลีบซ้อนไล่ขนาดข้างนอกโค้ง
    pts, ang, px, py = [], a, x, y; S = 46
    for i in range(S + 1):
        pts.append((px, py, ang)); t = i / S; ang += curl * (.012 + .16 * t ** 3.2); px += math.cos(ang) * L / S * (1 - .45 * t); py += math.sin(ang) * L / S * (1 - .45 * t)
    out = ''
    for i in range(n, 0, -1):
        k = int(S * (.03 + .74 * (i - 1) / n)); X, Y, A = pts[k]; f = math.sin(math.pi * (.22 + .66 * (i - 1) / n))
        out += petal(X, Y, A - curl * .85, size * f, size * .62 * f, -.3 * curl)
        if i % 2: out += petal(X, Y, A + curl * .62, size * .62 * f, size * .42 * f, .28 * curl)
    d = 'M' + 'L'.join(f'{q[0]:.1f} {q[1]:.1f}' for q in pts)
    e = pts[-1]
    return out + f'<path d="{d}" fill="none" stroke="var(--ink)" stroke-width="{size * .17:.1f}" stroke-linecap="round" stroke-linejoin="round"/><path d="{d}" fill="none" stroke="url(#g)" stroke-width="{size * .11:.1f}" stroke-linecap="round" stroke-linejoin="round"/><circle cx="{e[0]:.1f}" cy="{e[1]:.1f}" r="{size * .1:.1f}" fill="url(#g)" stroke="var(--ink)" stroke-width=".6"/>'
def rosette(x, y, R, n=8, long=1.7, w=.2):
    o = ''
    for i in sorted(range(n * 2), key=lambda i: i % 2 == 0):
        a = math.pi * i / n; L = R * (long if i % (n // 2) == 0 and n >= 8 else 1.05 if i % 2 == 0 else .72); hw = w if i % 2 == 0 else w * .75
        tip = (x + math.cos(a) * L, y + math.sin(a) * L); b = [(x + math.cos(a + s * .5) * R * hw * 1.7, y + math.sin(a + s * .5) * R * hw * 1.7) for s in (-1, 1)]
        o += f'<path d="M{x} {y}L{b[0][0]:.1f} {b[0][1]:.1f}L{tip[0]:.1f} {tip[1]:.1f}L{b[1][0]:.1f} {b[1][1]:.1f}z" fill="url(#g)" stroke="var(--ink)" stroke-width=".6"/><path d="M{x} {y}L{tip[0]:.1f} {tip[1]:.1f}L{b[1][0]:.1f} {b[1][1]:.1f}z" fill="var(--ink)" opacity=".28"/>'
    return o + f'<circle cx="{x}" cy="{y}" r="{R * .2:.1f}" fill="url(#g)" stroke="var(--ink)" stroke-width=".7"/>'
def cracks(seed, n, th):
    q = random.Random(seed); o = ''
    def run(x, y, a, L, w, depth):
        nonlocal o; d = f'M{x:.1f} {y:.1f}'
        for _ in range(int(L / 7)):
            if th == 'scifi': a = round((a + q.choice([0, 0, 0, .785, -.785])) / .785) * .785
            else: a += q.uniform(-.75, .75)
            x += math.cos(a) * 7; y += math.sin(a) * 7; d += f'L{x:.1f} {y:.1f}'
            if depth and q.random() < .16: run(x, y, a + q.choice([-1, 1]) * q.uniform(.6, 1.2), L * .4, w * .6, depth - 1)
        o += f'<path d="{d}" fill="none" stroke="var(--crack)" stroke-width="{w:.2f}" stroke-linejoin="bevel"/>' + (f'<circle cx="{x:.1f}" cy="{y:.1f}" r="1.6" fill="var(--crack)"/>' if th == 'scifi' else '')
    for i in range(n):
        s = i % 4; x, y, a = [(12, q.uniform(40, 360), 0), (216, q.uniform(40, 360), math.pi), (q.uniform(30, 200), 12, 1.57), (q.uniform(30, 200), 393, -1.57)][s]
        run(x, y, a, q.uniform(40, 95), q.uniform(.6, 1.2), 2)
    return o
flipx = lambda s: s + f'<g transform="translate({W} 0) scale(-1 1)">{s}</g>'
def corner(th):
    s = scroll(18, 16, .2, 74, 25, 1, 5) + scroll(16, 18, 1.37, 104, 28, -1, 6) + rosette(27, 27, 13, 6, 1, .3)
    return s
def crown(y, up, r=22):
    # เหรียญกลางบน/ล่าง มีใบแผ่ออกสองข้าง
    k = 1 if up else -1
    side = scroll(114 + r * .6, y + 8 * k, .5 * k, 40, 21, 1 if up else -1, 4) + scroll(114 + r * .7, y + 1 * k, .12 * k, 66, 23, -1 if up else 1, 5)
    fan = ''.join(petal(114, y + r * .6 * k, k * (math.pi / 2 + (i - 3) * .27), 34 - abs(i - 3) * 5, 5) for i in (0, 6, 1, 5, 2, 4, 3))
    return fan + flipx(side) + f'<circle cx="114" cy="{y}" r="{r}" fill="url(#g)" stroke="var(--ink)" stroke-width="1"/><circle cx="114" cy="{y}" r="{r * .78:.1f}" fill="var(--dark)" stroke="var(--ink)" stroke-width=".8"/>' + ''.join(f'<circle cx="{114 + math.cos(a * .3927) * r * .89:.1f}" cy="{y + math.sin(a * .3927) * r * .89:.1f}" r="1" fill="var(--ink)"/>' for a in range(16))
def rail(x0, y0, x1, y1): # กรอบเส้นทองคู่ ปลายม้วน
    def ln(d, w): return f'<path d="{d}" fill="none" stroke="var(--ink)" stroke-width="{w + 1.4}"/><path d="{d}" fill="none" stroke="url(#g)" stroke-width="{w}"/>'
    c = 13; d = lambda i: f'M{x0 + c + i} {y0 + i}H{x1 - c - i}Q{x1 - c - i} {y0 + c + i} {x1 - i} {y0 + c + i}V{y1 - c - i}Q{x1 - c - i} {y1 - c - i} {x1 - c - i} {y1 - i}H{x0 + c + i}Q{x0 + c + i} {y1 - c - i} {x0 + i} {y1 - c - i}V{y0 + c + i}Q{x0 + c + i} {y0 + c + i} {x0 + c + i} {y0 + i}z'
    return ln(d(0), 2.4) + ln(d(4.5), .8), d(1)
def page(th, back):
    p = P[th]; g = p['gold']
    stops = ''.join(f'<stop offset="{i / 7:.2f}" stop-color="{g[k]}"/>' for i, k in enumerate((1, 0, 3, 2, 1, 0, 4, 3)))
    defs = f'''<linearGradient id="g" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="150" y2="240" spreadMethod="reflect">{stops}</linearGradient>
<linearGradient id="st" x2=".9" y2="1"><stop stop-color="{p['stone'][0]}"/><stop offset=".45" stop-color="{p['stone'][1]}"/><stop offset=".7" stop-color="{p['stone'][0]}"/><stop offset="1" stop-color="{p['stone'][2]}"/></linearGradient>
<radialGradient id="wn" cx=".5" cy=".42" r=".75"><stop stop-color="{p['win'][0]}"/><stop offset="1" stop-color="{p['win'][1]}"/></radialGradient><radialGradient id="sk" cx=".5" cy=".5" r=".62"><stop stop-color="{p['sky'][0]}"/><stop offset="1" stop-color="{p['sky'][1]}"/></radialGradient>
<linearGradient id="pl" x2="0" y2="1"><stop stop-color="{p['plate'][0]}"/><stop offset="1" stop-color="{p['plate'][1]}"/></linearGradient>
<filter id="foil" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency=".5 .16" numOctaves="3" seed="4"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 .95  0 0 0 0 .8  1 0 0 0 -.52"/><feComposite in2="SourceGraphic" operator="in" result="n"/><feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="n"/></feMerge></filter>
<filter id="mar" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency=".014 .02" numOctaves="5" seed="{ {'fantasy': 8, 'horror': 3, 'scifi': 5}[th]}"/><feColorMatrix values="0 0 0 0 {.25 if th == 'fantasy' else .0}  0 0 0 0 {.27 if th == 'fantasy' else .0}  0 0 0 0 {.34 if th == 'fantasy' else .02}  2.6 0 0 0 -1.25"/><feComposite in2="SourceGraphic" operator="in"/></filter>
<filter id="sh" x="-.1" y="-.1" width="1.2" height="1.2"><feDropShadow dx=".8" dy="1.6" stdDeviation="1.3" flood-color="#000" flood-opacity=".6"/></filter><filter id="bl" x="-1" y="-1" width="3" height="3"><feGaussianBlur stdDeviation="11"/></filter><filter id="b2" x="-1" y="-1" width="3" height="3"><feGaussianBlur stdDeviation="1.6"/></filter><clipPath id="cl"><rect width="{W}" height="{H}" rx="12"/></clipPath>'''
    q = random.Random(11)
    holo = ''.join(f'<ellipse cx="{q.uniform(10, 218):.0f}" cy="{q.uniform(20, 385):.0f}" rx="{q.uniform(14, 40):.0f}" ry="{q.uniform(22, 60):.0f}" transform="rotate({q.uniform(20, 50):.0f} 114 200)" fill="{c}"/>' for c in ('#ff9ad5', '#8fe3ff', '#b6ffcf', '#ffe48f', '#c7a6ff', '#8fd0ff', '#ffb2a1', '#a8fff0') * 2)
    beam = '<path d="M-20 60L150 -30L250 -30L-20 170zM40 440L250 250V330L120 440z" fill="#fff"/>'
    base = f'<rect width="{W}" height="{H}" fill="url(#st)"/><rect width="{W}" height="{H}" fill="#000" filter="url(#mar)"/><g filter="url(#bl)" opacity="{p["holo"]}" style="mix-blend-mode:{"color-burn" if th == "fantasy" else "screen"}">{holo}</g><g opacity="{.3 if th == "fantasy" else .07}">{beam}</g>{cracks(9 if th != "horror" else 21, 14 if th != "horror" else 18, th)}'
    rim = f'<path fill-rule="evenodd" d="M0 0H{W}V{H}H0zM11 20Q20 20 20 11H208Q208 20 217 20V385Q208 385 208 394H20Q20 385 11 385z" fill="url(#g)" stroke="var(--ink)" stroke-width="1.2"/><rect x="3" y="3" width="222" height="399" rx="10" fill="none" stroke="var(--ink)" stroke-width=".8"/>'
    four = flipx(corner(th)); corners = four + f'<g transform="translate(0 {H}) scale(1 -1)">{four}</g>'
    sides = rosette(20, 202, 14) + rosette(208, 202, 14)
    if back:
        r, clip = rail(38, 40, 190, 365)
        rays = ''.join(petal(114, 202, 2 * math.pi * i / 32 - math.pi / 2, (92, 58, 74, 52)[i % 4], (4.6, 3, 3.8, 2.6)[i % 4]) for i in range(32))
        stars = ''.join(f'<circle cx="{q.uniform(46, 182):.0f}" cy="{q.uniform(50, 355):.0f}" r="{q.choice([.6, .9, 1.3])}" fill="{g[0]}"/>' for _ in range(60))
        cres = lambda x, y, r_, f: f'<path transform="translate({x} {y}) scale({f} 1)" d="M{r_ * .35:.1f} {-r_}A{r_} {r_} 0 1 0 {r_ * .35:.1f} {r_}A{r_ * .82:.1f} {r_ * .82:.1f} 0 1 1 {r_ * .35:.1f} {-r_}z" fill="url(#g)" stroke="var(--ink)" stroke-width=".6"/>'
        phase = lambda y, s: cres(88, y, 7, 1) + cres(140, y, 7, -1) + f'<circle cx="114" cy="{y}" r="8" fill="url(#g)" stroke="var(--ink)" stroke-width=".7"/>'
        inner = flipx(scroll(122, 104, -.35, 50, 19, 1, 4) + f'<g transform="translate(0 {H}) scale(1 -1)">' + scroll(122, 104, -.35, 50, 19, 1, 4) + '</g>')
        eye = f'<circle cx="114" cy="202" r="33" fill="url(#g)" stroke="var(--ink)" stroke-width="1"/><circle cx="114" cy="202" r="28" fill="var(--dark)" stroke="var(--ink)"/>' + '<g fill="url(#g)" stroke="var(--ink)" stroke-width=".7" stroke-linejoin="round"><path d="M114 178L135 190V214L114 226L93 214V190z"/><path d="M114 188L127 210H101z" fill="var(--dark)" stroke="url(#g)" stroke-width="1.4"/><path d="M114 178V188L93 190M114 188L135 190M93 190L101 210L93 214M135 190L127 210L135 214M101 210L114 226L127 210" fill="none"/></g>'
        mid = f'<path d="{clip}" fill="url(#sk)"/>{stars}<g filter="url(#foil)">{r}</g><g filter="url(#sh)"><g filter="url(#foil)">{inner}{rays}</g>{phase(84, 1)}{phase(321, 1)}{eye}</g>'
        orn = crown(24, True, 17) + f'<g transform="rotate(180 114 {H / 2})">{crown(24, True, 17)}</g>'
    else:
        r, clip = rail(30, 36, 198, 234)
        base = f'<clipPath id="hole"><path clip-rule="evenodd" d="M0 0H{W}V{H}H0z{clip}"/></clipPath><g clip-path="url(#hole)">{base}</g>'  # ช่องรูปโปร่ง รูปที่ DM ใส่อยู่ข้างใต้ ลายใบไม้ทับขอบได้
        mid = f'<g filter="url(#foil)">{r}</g>'
        plate = f'<path d="M34 243H194Q194 251 202 251V326Q194 326 194 334H34Q34 326 26 326V251Q34 251 34 243z" fill="url(#pl)" stroke="var(--ink)" stroke-width="1"/><path d="M37 246H191Q191 254 199 254V323Q191 323 191 331H37Q37 323 29 323V254Q37 254 37 246z" fill="none" stroke="url(#g)" stroke-width="1.6"/>'
        name = f'<path d="M24 343Q114 334 204 343L214 359L204 375Q114 384 24 375L14 359z" fill="url(#pl)" stroke="var(--ink)" stroke-width="1.2"/><path d="M27 346Q114 337.500 201 346L209 359L201 372Q114 380.500 27 372L19 359z" fill="none" stroke="url(#g)" stroke-width="1.8"/>'
        mid += plate
        orn = crown(24, True, 17) + f'<g transform="translate(0 {H}) scale(1 -1)">' + flipx(scroll(120, 10, .12, 72, 19, -1, 5)) + '</g>'
        sides = rosette(20, 142, 13) + rosette(208, 142, 13)
        return svg(th, defs, base, rim, mid, corners, orn, sides, name)
    return svg(th, defs, base, rim, mid, corners, orn, sides, '')
def svg(th, defs, base, rim, mid, corners, orn, sides, name):
    p = P[th]; q = random.Random(2)
    glint = ''.join(f'<path d="M{x} {y - s}L{x + s * .12} {y - s * .12}L{x + s} {y}L{x + s * .12} {y + s * .12}L{x} {y + s}L{x - s * .12} {y + s * .12}L{x - s} {y}L{x - s * .12} {y - s * .12}z" fill="#fff" opacity=".9"/>' for x, y, s in ((206, 268, 7), (24, 96, 5), (190, 60, 5), (40, 330, 6), (215, 120, 4))) if th != 'horror' else ''
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}" style="--ink:{p["ink"]};--crack:{p["crack"]};--dark:{p["dark"]};display:block"><defs>{defs}</defs><g clip-path="url(#cl)">{base}{mid}<g filter="url(#sh)"><g filter="url(#foil)">{rim}</g></g><g filter="url(#sh)"><g filter="url(#foil)">{corners}{orn}{sides}</g></g><g filter="url(#sh)">{name}</g>{glint}</g></svg>'
if __name__ == '__main__':
    with sync_playwright() as pw:
        b = pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox']); g = b.new_page(viewport=dict(width=W, height=H), device_scale_factor=2)
        for th in P:
            for k in 'bf':
                g.set_content(f'<style>body{{margin:0;background:transparent}}</style>{page(th, k == "b")}'); g.wait_for_timeout(300)
                im = Image.open(io.BytesIO(g.screenshot(omit_background=True))); im.save(f'img/tarot_{th}_{k}.webp', quality=86, method=6)
