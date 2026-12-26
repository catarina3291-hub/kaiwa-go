/* KAIWA GO (bản chia sẻ) · profile.js — tên và mục tiêu của từng người học.
   Chỉ lưu trong trình duyệt của người đó (khóa kaiwa-profile-v1). Tải trước app.js. */
(() => {
const KEY = 'kaiwa-profile-v1', $ = id => document.getElementById(id), LV = ['N5', 'N4', 'N3', 'N2', 'N1'];
/* JLPT ở Nhật thường thi Chủ nhật đầu tiên của tháng 7 và tháng 12 */
const examDay = (y, m) => { const d = new Date(y, m - 1, 1); d.setDate(1 + (7 - d.getDay()) % 7); return d; };
const today = () => { const n = new Date(); return new Date(n.getFullYear(), n.getMonth(), n.getDate()); };
const coming = () => { const l = [], y = today().getFullYear(); for (let i = 0; i < 4 && l.length < 5; i++) for (const m of [7, 12]) if (examDay(y + i, m) >= today() && l.length < 5) l.push([y + i, m]); return l; };
const clean = v => String(v ?? '').replace(/[\r\n「」<>{}]/g, ' ').trim().slice(0, 24);
let p = { name: '', goal: '', exam: '' }, asked = false;
try { const s = JSON.parse(localStorage.getItem(KEY)); if (s) { asked = true; p = { name: clean(s.name), goal: LV.includes(s.goal) ? s.goal : '', exam: /^\d{4}-(7|12)$/.test(s.exam) ? s.exam : '' }; } } catch {}
const exam = () => { if (!p.goal || !p.exam) return null; const [y, m] = p.exam.split('-').map(Number), d = examDay(y, m); return d >= today() ? d : null; };
window.KaiwaProfile = {
  get name() { return p.name; }, get goal() { return p.goal; }, get exam() { return exam(); },
  get level() { return p.goal || 'N3'; },
  get aiLevel() { return { N5: 'N4', N4: 'N4', N3: 'N3', N2: 'N3', N1: 'N2' }[p.goal] || 'N3'; },
  /* mô tả người học cho AI */
  get ja() { return 'ベトナム語を話す学習者' + (p.goal ? `、JLPT ${p.goal}を目標に勉強中` : ''); }
};
function paint() {
  const d = exam(); $('pfAvatar').textContent = (p.name || 'B')[0].toUpperCase(); $('pfName').textContent = p.name || 'Người học';
  $('pfGoal').textContent = p.goal ? 'Mục tiêu ' + p.goal + (d ? ' · ' + (d.getMonth() + 1) + '/' + d.getFullYear() : '') : 'Đặt tên và mục tiêu';
  $('hello').textContent = p.name ? 'Chào ' + p.name + '!' : 'Chào bạn!'; $('planExam').hidden = !d;
  if (d) $('examText').textContent = `ngày tới kỳ JLPT ${p.goal} (dự kiến ${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()})`;
  $('planN2').textContent = '🃏 Flashcard từ mới ' + (p.goal || 'N3');
}
function open() {
  $('pfInName').value = p.name; $('pfInGoal').value = p.goal; const s = $('pfInExam'); s.replaceChildren(new Option('Chưa định ngày thi', '')); for (const [y, m] of coming()) s.add(new Option(`Tháng ${m}/${y}`, y + '-' + m)); s.value = p.exam; if (s.selectedIndex < 0) s.value = '';
  const d = $('profileDialog'); if (!d.open) d.showModal();
}
function store() { asked = true; try { localStorage.setItem(KEY, JSON.stringify(p)); } catch {} paint(); window.dispatchEvent(new Event('kaiwa-profile')); }
$('pfForm').addEventListener('submit', e => { e.preventDefault(); p = { name: clean($('pfInName').value), goal: $('pfInGoal').value, exam: $('pfInExam').value }; $('profileDialog').close(); });
$('pfSkip').onclick = () => $('profileDialog').close(); $('profileDialog').addEventListener('close', store); $('profileBtn').onclick = open;
paint(); if (!asked) window.addEventListener('load', open);
})();
