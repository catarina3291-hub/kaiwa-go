/* KAIWA GO · jlpt.js — tra một từ hoặc mẫu câu thuộc cấp N mấy, theo kho từ vựng và ngữ pháp trong materials.js.
   Từ ở dạng chia thì ghi cấp của dạng gốc. '≈N3' là cấp ước lượng vì kho không có từ đó; 'Nghề' là từ chuyên ngành, không thuộc JLPT. */
const KAIWA_LEVEL_LIST = {
  N5: 'どちら まで お願いします 弁当 お弁当 要らない 一回 朝ご飯 お持ち お子さん 上の子 一緒に 食べたい どうですか いつから したい 勉強中 十五分 たよ たりたり のが好き',
  N4: 'ところです 一点 迎えに行く ぜひ 承知しました 確かに もちろん ているところ んですが たほうがいい たところ',
  N3: 'ごろ ていただけますか ていただけると助かる ということですか ことを確認する', N2: '温める た上で', N1: 'とりあえず 念のため',
  '≈N4': 'ホット 何番線 レシート', '≈N3': '店内 持ち帰り 前髪 そのまま おすすめ 再確認', '≈N2': 'ちなみに 共有', '≈N1': '進捗 不具合 単価 施工 仮設 撤去 計上',
  'Nghề': '図面 数量 数量計算書 積算基準 積算 歩掛 橋台 橋脚' };
window.KAIWA_LEVEL_EXTRA = Object.fromEntries(Object.entries(KAIWA_LEVEL_LIST).flatMap(([l, s]) => s.split(' ').map(w => [w, l])));
(() => {
const D = window.KAIWA_MATERIALS || { vocab: [], grammar: [] }, W = new Map(), K = new Map(), G = new Map(), EASY = ['N5', 'N4', 'N3', 'N2', 'N1'];
const low = (m, k, l) => { if (k && (!m.has(k) || EASY.indexOf(l) < EASY.indexOf(m.get(k)))) m.set(k, l); };
const cut = s => String(s || '').replace(/[（(][^）)]*[）)]/g, '').replace(/[～〜~…\s。]/g, ''), parts = s => cut(s).split(/[／/・,、]/).filter(Boolean), KJ = /[一-龯々]/;
for (const v of D.vocab) { const a = parts(v.jp), b = parts(v.kana); a.forEach((w, i) => { low(W, w + '|' + (b[i] || b[0]), v.level); low(W, w, v.level); }); b.forEach(k => { if (!KJ.test(v.jp)) low(K, k, v.level); }); }
for (const g of D.grammar) for (const p of parts(g.jp)) low(G, p, g.level);
const word = (w, k) => (KJ.test(w) ? W.get(w + '|' + k) || W.get(w) : W.get(w) || K.get(w)) || '';
window.kaiwaLevel = (jp, kana = '', extra = window.KAIWA_LEVEL_EXTRA || {}) => {
  const w = cut(jp), k = cut(kana); if (!w) return ''; if (extra[w]) return extra[w]; const bare = /[～〜~]/.test(jp); let r = bare ? G.get(w) || word(w, k) : word(w, k) || G.get(w); if (r) return r;
  /* bỏ お/ご lịch sự, bỏ する */
  if (/^[おご御]/.test(w) && w.length > 1) r = word(w.slice(1), k.slice(1)); if (!r && /する$/.test(w)) r = word(w.slice(0, -2), k.replace(/する$/, '')); return r || '';
};
window.kaiwaBadge = (jp, kana) => { const l = window.kaiwaLevel(jp, kana); if (!l) return ''; const b = document.createElement('span'); b.className = 'jlpt ' + (l === 'Nghề' ? 'job' : l.slice(-2)); b.textContent = l; b.title = l === 'Nghề' ? 'Từ chuyên ngành, không thuộc JLPT' : l[0] === '≈' ? 'Cấp độ ước lượng' : 'Cấp độ JLPT ' + l; return b; };
})();
