import * as api from './api.js';
import { esc, busy, toast, iconImg } from './ui.js';
import { optionsFor, prunePicks, missingPicks, cleanName, coverRect } from './logic.js';

const ICON = 256;
const MAX_BYTES = 500 * 1024; // ตรงกับเพดานของที่เก็บรูป (512 KB)

// ย่อ/ตัดรูปเป็นสี่เหลี่ยมจัตุรัส 256×256 PNG
async function toIcon(file) {
  const bmp = await createImageBitmap(file);
  const { sx, sy, s } = coverRect(bmp.width, bmp.height);
  const cv = document.createElement('canvas');
  cv.width = cv.height = ICON;
  const g = cv.getContext('2d');
  g.imageSmoothingEnabled = s > ICON; // รูปพิกเซลเล็กกว่า 256 ขยายแบบคมๆ
  g.drawImage(bmp, sx, sy, s, s, 0, 0, ICON, ICON);
  const blob = await new Promise((ok) => cv.toBlob(ok, 'image/png'));
  if (!blob) throw new Error('แปลงรูปไม่ได้');
  if (blob.size > MAX_BYTES) throw new Error('รูปไฟล์ใหญ่เกินไปหลังย่อ ลองใช้รูปที่สีน้อยกว่านี้');
  return blob;
}

export async function render({ el, ctx, alive, go, roomId, npc, charId }) {
  let ch = null;
  if (charId) { ch = await api.getCharacter(charId); roomId = ch.room_id; npc = ch.is_npc; }
  const role = await api.myRole(roomId, ctx.user.id);
  if (!role) throw new Error('คุณไม่ได้อยู่ในห้องนี้');
  if (npc && role !== 'dm') throw new Error('เฉพาะ DM ที่สร้าง NPC ได้');
  const [cats, ents] = await Promise.all([api.categories(roomId), api.entries(roomId)]);
  if (!alive()) return;
  const pickCats = cats.filter((c) => c.is_character_pick);

  const st = { name: ch?.name || '', bio: ch?.bio || '', picks: ch?.picks || {}, iconUrl: ch?.icon_url || null, blob: null, preview: null };
  const back = charId ? `#/char/${charId}` : `#/room/${roomId}`;

  const grab = () => {
    st.name = el.querySelector('[name=name]')?.value ?? st.name;
    st.bio = el.querySelector('[name=bio]')?.value ?? st.bio;
  };

  const draw = () => {
    const shown = st.preview || st.iconUrl;
    el.innerHTML = `
      <p class="tag"><a href="${back}">← กลับ</a></p>
      <h1>${charId ? 'แก้ตัวละคร' : npc ? 'เพิ่ม NPC' : 'สร้างตัวละคร'}</h1>
      <form id="f" class="creator">
        <div class="slot">
          <div class="slotbox">${iconImg(shown, 'round')}</div>
          <p><b>ไอคอนวงกลม</b><br><span class="size">256 × 256 px</span><br><small class="muted">(ใช้เป็นโทเคนใน Owlbear) เลือกรูปอะไรก็ได้ ระบบตัดตรงกลางและย่อให้เอง · PNG พื้นโปร่งใสจะสวยสุด</small></p>
          <input type="file" id="file" accept="image/png,image/jpeg,image/webp">
        </div>
        <div class="form">
          <label>ชื่อตัวละคร<input name="name" maxlength="60" required value="${esc(st.name)}"></label>
          ${pickCats.length ? pickCats.map((c) => {
            const opts = optionsFor(c, ents, st.picks, pickCats);
            const hint = opts.length ? '' : (c.field_defs || []).some((f) => f.type === 'link') && !Object.keys(st.picks).length
              ? ' <small class="muted">(เลือกหมวดก่อนหน้าก่อน)</small>' : ' <small class="muted">(DM ยังไม่ได้เพิ่ม)</small>';
            return `<label>${esc(c.name)}${hint}
              <select data-p="${esc(c.id)}" ${opts.length ? '' : 'disabled'}>
                <option value="">— เลือก —</option>
                ${opts.map((o) => `<option value="${esc(o.id)}" ${st.picks[c.id] === o.id ? 'selected' : ''}>${esc(o.name)}</option>`).join('')}
              </select></label>`;
          }).join('') : '<p class="muted">DM ยังไม่ได้ตั้งหมวดสำหรับเลือก (เผ่า/คลาส) — ไปที่ "ข้อมูลเกม" แล้วติ๊ก "ใช้เลือกตอนสร้างตัวละคร"</p>'}
          <label>เรื่องราว / บันทึก<textarea name="bio" rows="5" maxlength="4000">${esc(st.bio)}</textarea></label>
          <div class="actions"><button class="btn" type="submit">บันทึก</button><a class="btn ghost" href="${back}">ยกเลิก</a></div>
        </div>
      </form>`;

    el.querySelector('#file').addEventListener('change', async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      try {
        grab();
        st.blob = await toIcon(file);
        if (st.preview) URL.revokeObjectURL(st.preview);
        st.preview = URL.createObjectURL(st.blob);
        draw();
      } catch (err) { toast(err.message || 'อ่านรูปไม่ได้', true); e.target.value = ''; }
    });
    el.querySelectorAll('[data-p]').forEach((s) => s.addEventListener('change', () => {
      grab();
      if (s.value) st.picks[s.dataset.p] = s.value; else delete st.picks[s.dataset.p];
      st.picks = prunePicks(st.picks, pickCats, ents);
      draw();
    }));
    el.querySelector('#f').addEventListener('submit', (e) => {
      e.preventDefault();
      grab();
      busy(e.target.querySelector('[type=submit]'), async () => {
        const name = cleanName(st.name);
        if (!name) throw new Error('ใส่ชื่อตัวละครก่อน');
        if (!npc) {
          const miss = missingPicks(st.picks, pickCats, ents);
          if (miss.length) throw new Error('ยังไม่ได้เลือก: ' + miss.map((c) => c.name).join(', '));
        }
        let icon_url = st.iconUrl;
        if (st.blob) icon_url = await api.uploadIcon(st.blob, ctx.user.id);
        const row = { name, picks: st.picks, bio: st.bio.trim(), icon_url };
        if (charId) { await api.updateCharacter(charId, row); go('#/char/' + charId); }
        else {
          const c = await api.addCharacter({ ...row, room_id: roomId, owner_id: ctx.user.id, is_npc: !!npc, visible: !npc });
          go('#/char/' + c.id);
        }
        toast('บันทึกแล้ว');
      });
    });
  };
  draw();
}
