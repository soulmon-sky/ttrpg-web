// สีปกสมุด: สีสำเร็จรูปใช้รูปที่มีอยู่ สีที่เลือกเองย้อมหนังด้วย canvas (มุมทองเหลืองคงเดิม)
export const COVERS = { red: ['#6d121d', '#921929', 'แดง'], navy: ['#17243c', '#233858', 'น้ำเงิน'], green: ['#173a2b', '#22523c', 'เขียว'], brown: ['#623015', '#87431e', 'น้ำตาล'], purple: ['#351645', '#4d2064', 'ม่วง'], black: ['#171413', '#34302d', 'ดำ'] };
const isHex = (c) => /^#[0-9a-f]{6}$/.test(c);
export const coverKey = (c) => (Object.hasOwn(COVERS, c) || isHex(c) ? c : 'red');
export const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
export function coverEdge(c) {
  if (COVERS[c]) return COVERS[c];
  return [`#${rgb(c).map((v) => Math.round(v * 0.7).toString(16).padStart(2, '0')).join('')}`, c];
}

// ย้อมหนึ่งจุด: ความสว่างของลายหนังคูณกับสีที่เลือก, จุดสีทอง (เขียว/แดงสูง) คงไว้
export function tintPixel(r, g, b, [tr, tg, tb]) {
  const gold = Math.min(1, Math.max(0, (g / (r || 1) - 0.35) / 0.2)) * Math.min(1, Math.max(0, (r - 60) / 40));
  const lum = (0.3 * r + 0.59 * g + 0.11 * b) / 36 * 0.5 + 0.5; // 36 = ความสว่างเฉลี่ยของหนังแดง, ลดลายลงครึ่งหนึ่ง
  return [tr, tg, tb].map((t, i) => Math.round(Math.min(255, t * lum + 10 * (lum - 1)) * (1 - gold) + [r, g, b][i] * gold));
}

const done = new Map();
function tinted(hex) {
  if (!done.has(hex)) {
    done.set(hex, new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        const c = Object.assign(document.createElement('canvas'), { width: img.width / 2, height: img.height / 2 });
        const x = c.getContext('2d');
        x.drawImage(img, 0, 0, c.width, c.height);
        const d = x.getImageData(0, 0, c.width, c.height);
        const to = rgb(hex);
        for (let i = 0; i < d.data.length; i += 4) d.data.set(tintPixel(d.data[i], d.data[i + 1], d.data[i + 2], to), i);
        x.putImageData(d, 0, 0);
        resolve(c.toDataURL('image/webp', 0.85));
      };
      img.src = 'img/plain-red.webp';
    }));
  }
  return done.get(hex);
}

export const coverSrc = (c) => `img/plain-${COVERS[c] ? c : 'red'}.webp`;
// เรียกหลังวาดหน้า: ย้อมทุกจุดที่มี data-tint
export function paintCovers(root) {
  root.querySelectorAll('[data-tint]').forEach(async (n) => {
    if (!isHex(n.dataset.tint)) return;
    const url = await tinted(n.dataset.tint);
    if (n.tagName === 'IMG') n.src = url;
    else n.style.backgroundImage = `url(${url})`;
  });
}
