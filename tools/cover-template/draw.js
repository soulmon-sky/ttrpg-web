// วาดแม่แบบปก (พื้นใส วางเป็นชั้นบนสุดได้) ตัวเลขตรงกับ tools/lorebook/book.js: W 3, D .64, H 4.2 ที่ 500 px ต่อหน่วย
// เปิดหน้าเว็บที่มีฟอนต์ Chonburi/Taviraj แล้วเรียก template('front') หรือ template('wrap') ได้ dataURL ของ png
export function template(kind) {
  const U = 500, H = 2100, W = 1500, D = 320, wrap = kind === 'wrap', w = wrap ? W * 2 + D : W, fx = wrap ? W + D : 0;
  const c = Object.assign(document.createElement('canvas'), { width: w, height: H }), g = c.getContext('2d');
  const text = (t, x, y, size, color = '#3a1a10', font = 'Taviraj', weight = 600) => { g.font = `${weight} ${size}px ${font}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = size * 0.28; g.lineJoin = 'round'; g.strokeStyle = 'rgba(255,250,235,.92)'; g.strokeText(t, x, y); g.fillStyle = color; g.fillText(t, x, y); };
  const edge = 65, safe = 150;
  const cover = (x, title, back) => {
    // ขอบที่โค้งหาย / โดนสีขอบทับ
    g.fillStyle = 'rgba(190,30,40,.28)'; g.beginPath(); g.rect(x, 0, W, H); g.rect(x + edge, edge, W - edge * 2, H - edge * 2); g.fill('evenodd');
    // ร่องบานพับข้างสัน
    g.fillStyle = 'rgba(200,120,20,.3)'; g.fillRect(back ? x + W - 90 : x, 0, 90, H);
    g.setLineDash([26, 16]); g.lineWidth = 7; g.strokeStyle = '#1f7a35'; g.strokeRect(x + safe, safe, W - safe * 2, H - safe * 2); g.setLineDash([]);
    text(title, x + W / 2, 330, 104, '#3a1a10', 'Chonburi', 400);
    text('ของสำคัญอยู่ในกรอบเขียว', x + W / 2, 470, 58, '#1f5f2c');
    text('แถบแดงคือขอบปก พื้นหลังต้องวาดให้ถึง', x + W / 2, 108, 40, '#9a1620');
    if (!back) {
      g.lineWidth = 6; g.strokeStyle = '#2b4f8c'; g.setLineDash([12, 12]); g.strokeRect(x + W * 0.16, H * 0.63 - 210, W * 0.72, 470); g.setLineDash([]);
      text('ชื่อบนปกอยู่ตรงนี้', x + W * 0.52, H * 0.63 - 20, 72, '#24447a'); text('ย้ายหรือปิดได้ในเว็บ', x + W * 0.52, H * 0.63 + 90, 50, '#24447a');
      text('มุมนี้โค้งมน', x + W - 330, 215, 40); text('มุมนี้โค้งมน', x + W - 330, H - 215, 40);
    }
  };
  if (wrap) {
    cover(0, 'ปกหลัง', true);
    g.fillStyle = 'rgba(240,190,60,.36)'; g.fillRect(W, 0, D, H);
    g.save(); g.translate(W + D / 2, H * 0.405); g.rotate(Math.PI / 2); g.lineWidth = 5; g.strokeStyle = '#2b4f8c'; g.setLineDash([12, 12]); g.strokeRect(-175, -65, 350, 130); g.setLineDash([]); text('ชื่อบนสัน', 0, 0, 56, '#24447a'); g.restore();
    text('สัน', W + D / 2, 330, 92, '#3a1a10', 'Chonburi', 400); text('กว้าง 320', W + D / 2, 440, 50);
  }
  cover(fx, 'หน้าปก', false);
  g.lineWidth = 6; g.strokeStyle = '#3a1a10'; g.strokeRect(3, 3, w - 6, H - 6);
  text(wrap ? 'ทั้งเล่ม 3320 × 2100 px' : 'หน้าปก 1500 × 2100 px', fx + W / 2, H - 330, 64); text('ลบชั้นแม่แบบนี้ก่อนบันทึก', fx + W / 2, H - 235, 50, '#9a1620');
  return c.toDataURL('image/png');
}
