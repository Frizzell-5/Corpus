// Collects every narrated caption (view tours + cell tours) and prints jobs as JSON for narrate.py.
const fs = require('fs'), path = require('path'), vm = require('vm');
const ctx = { window: {}, console }; ctx.globalThis = ctx.window; vm.createContext(ctx);
for (const f of ['species.js', 'cells-kidney.js', 'cells-other.js', 'cells-more.js', 'tours.js', 'structures.js', 'structures-more.js', 'structures-regional.js', 'regions.js', 'histology.js', 'histo-photos.js', 'speech.js']){
  const p = path.join(__dirname, '..', 'js', f); if (!fs.existsSync(p)) continue;
  vm.runInContext(`with (window) { ${fs.readFileSync(p, 'utf8')} }`, Object.assign(ctx, ctx.window));
}
const W = ctx.window, S = W.Speech, jobs = new Map();
const add = steps => (steps || []).forEach(st => { const k = S.keyFor(st.text); jobs.set(k, {key: k, sentences: S.sentences(st.text).map(S.speakable)}); });
Object.values(W.TOURS).forEach(add);
Object.values(W.CELLS).forEach(c => add(c.tour));
Object.values(W.HISTO || {}).forEach(h => add(h.tour));
Object.values(W.HISTO_PHOTO || {}).forEach(p => add(p.tour));
Object.values(W.STRUCT || {}).forEach(d => add(d.tour));
Object.values((W.RegionViews || {}).TOURS || {}).forEach(add);
process.stdout.write(JSON.stringify([...jobs.values()], null, 1));
