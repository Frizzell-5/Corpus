// Regional anatomy knowledge base: lookup API. Entries are added by regional-kb-*.js files via RegionalKB.add(table).
// Muscle fields: o origin, i insertion, a action, n innervation (with roots), nv [nerve names for linking], b blood supply, c clinical, d description.
// Nerve fields: r roots, m motor, s sensory, d course, c lesion. Artery: from, br branches, sup supplies, d course. Vein: dr drains to, tr tributaries.
// Bone: d, art articulations, lm landmarks. Joint: ty type, mv movements, lig ligaments. Organ: d, rel relations, b, n, fn function.
(function(){
const T = {}, REGION = {}, TOURS = {};
// canonical key: lowercase, no side, no "muscle(s)", no brackets
function canon(name){
  return String(name).toLowerCase().replace(/^\((.*)\)$/, '$1').replace(/^(left|right) /, '').replace(/ of (left|right) /, ' of ')
    .replace(/\b(muscles?|musculus)\b/g, '').replace(/\s+/g, ' ').trim();
}
// "Acromial part of deltoid muscle" → deltoid; "Long head of biceps brachii" → biceps brachii
function parent(k){
  const m = k.match(/^(?:.*?\b(?:part|head|belly|portion|fibres|fibers|layer|division|lamina|slip)s? of (?:the )?)(.+)$/);
  return m ? m[1].trim() : null;
}
function keyOf(p){
  const k = canon(p.name || p);
  if (T[k]) return k;
  const par = parent(k); if (par && T[par]) return par;
  const alt = [k.replace(/ colli\b/, ' cervicis'), k.replace(/^set of /, ''), k.replace(/s$/, ''), k.replace(/ of (hand|foot)$/, ''), k.replace(/^(right|left) /, ''), k.replace(/bucinator/, 'buccinator')];
  for (const a of alt) if (T[a]) return a;
  return null;
}
function lookup(p){
  const k = canon(p.name || p), key = keyOf(p);
  if (!key) return null;
  if (key !== k && parent(k) === key) return Object.assign({}, T[key], {d:(T[key].d ? T[key].d + ' ' : '') + `This is the ${k.replace(' of ' + key, '')} of the ${key}.`});
  return T[key];
}
const RX = /([A-Z][a-z]+(?: [a-z]+)*? nerves?)/g;
function nerveOf(e){ if (e.nv) return e.nv; const out = []; String(e.n || '').replace(/<[^>]+>/g, '').replace(/\(.*?\)/g, '').split(/,|;| and | or /).forEach(s => { const m = s.trim().match(/^(?:branches? of the |the )?([a-z' -]+ nerves?)\b/i); if (m) out.push(m[1].replace(/s$/, '').trim()); }); return out; }
// muscles a nerve supplies. "Muscular branches of median nerve" → median; "Deep branch of ulnar nerve" → also ulnar
function musclesOf(nerveName){
  let n = canon(nerveName).replace(/\s*\((?:[ivx]+)\)/, '').replace(/ nerves?$/, '');
  const whole = n; const m = n.match(/^(?:muscular|deep|superficial|motor) branch(?:es)? of (.+)$/); if (m) n = m[1].replace(/ nerves?$/, '');
  if (/branch|cutaneous|digital/.test(n) && !m) return [];
  const seen = new Set(), out = [];
  Object.entries(T).forEach(([k, e]) => { if (!e.o || seen.has(e)) return;
    const ns = nerveOf(e).map(x => canon(x).replace(/ nerves?$/, ''));
    if (ns.some(x => x === n || x === whole || (x.length > 5 && n.length > 5 && (n.startsWith(x + ' ') || x.startsWith(n + ' '))))){ seen.add(e); out.push(k); } });
  return out;
}
window.RegionalKB = {
  add(tab){ Object.entries(tab).forEach(([k, v]) => { k.split('|').forEach(kk => { T[canon(kk)] = v; }); }); },
  addRegions(tab){ Object.assign(REGION, tab); },
  addTours(tab){ Object.assign(TOURS, tab); },
  lookup, keyOf, entry:k => T[k] || null, canon, nerveOf, musclesOf, size:() => Object.keys(T).length,
  region:k => REGION[k] || null, tour:k => TOURS[k] || null,
};
})();
