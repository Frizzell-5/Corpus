// Histology tab: procedurally drawn H&E (and PAS) slides for every organ, with numbered, clickable structures,
// pan / zoom, a live scale bar, guided tours and a quiz. Each slide is linked to the diagram levels it belongs to.
(function(){
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
let seed = 1;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const rr = (a, b) => a + rnd() * (b - a);
const f1 = n => (+n).toFixed(1);

// stain palettes (slides are always shown as they look under the microscope: a light, stained section)
const HE = {bg:'#f4cfdd', str:'#f1c2d5', fib:'#e9adc6', cyto:'#e48fb6', cytoD:'#d374a2', cytoL:'#efb6d0', pale:'#f6dbe8', nuc:'#4a2b7c', nucL:'#7a5aa8', chrom:'#2b1452', lumen:'#fdf8fa', rbc:'#e23e55', musc:'#e381aa', coll:'#f7d6e3', cart:'#a990cf', mucus:'#e2dcee', colloid:'#ee9cc0', myel:'#fbf1f6'};
const PAS = Object.assign({}, HE, {bg:'#f6dce8', str:'#f3d0e0', cyto:'#ecb4cf', cytoL:'#f2c9dc', nuc:'#3b3f8f', nucL:'#5a5fb0', bm:'#b0236f'});
let K = HE;

function smooth(pts){
  const n = pts.length, P = i => pts[(i + n) % n];
  let d = `M${f1(pts[0][0])} ${f1(pts[0][1])}`;
  for (let i = 0; i < n; i++){ const p0 = P(i - 1), p1 = P(i), p2 = P(i + 1), p3 = P(i + 2);
    d += `C${f1(p1[0] + (p2[0] - p0[0]) / 6)} ${f1(p1[1] + (p2[1] - p0[1]) / 6)} ${f1(p2[0] - (p3[0] - p1[0]) / 6)} ${f1(p2[1] - (p3[1] - p1[1]) / 6)} ${f1(p2[0])} ${f1(p2[1])}`; }
  return d + 'Z';
}
const ring = (cx, cy, rx, ry, n, j = 0) => Array.from({length:n}, (_, i) => { const a = i / n * Math.PI * 2, k = 1 + (rnd() - .5) * j; return [cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]; });
const blob = (cx, cy, r, j = .12, n = 12, fill = K.cyto, extra = '') => `<path d="${smooth(ring(cx, cy, r, r, n, j))}" fill="${fill}" ${extra}/>`;
function nuc(x, y, rx, ry = rx, rot = 0, c = K.nuc){
  let s = `<ellipse cx="${f1(x)}" cy="${f1(y)}" rx="${f1(rx)}" ry="${f1(ry)}" transform="rotate(${f1(rot)} ${f1(x)} ${f1(y)})" fill="${c}" opacity=".92"/>`;
  if (rx > 3.2) for (let i = 0; i < 2; i++) s += `<circle cx="${f1(x + rr(-.4, .4) * rx)}" cy="${f1(y + rr(-.4, .4) * ry)}" r="${f1(Math.min(rx, ry) * .25)}" fill="${K.chrom}" opacity=".55"/>`;
  return s;
}
const rbc = (x, y, r = 3.6) => `<circle cx="${f1(x)}" cy="${f1(y)}" r="${r}" fill="${K.rbc}"/><circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(r * .4)}" fill="#f06a7c"/>`;
const fibro = (x, y, a = rr(0, 180)) => nuc(x, y, rr(5, 7), 1.6, a, K.nucL);
// greedy random circle packing
function pack(n, rmin, rmax, box, avoid = [], gap = 6, tries = 4000){
  const out = [];
  for (let t = 0; t < tries && out.length < n; t++){
    const r = rr(rmin, rmax), x = rr(box[0] - r * .5, box[2] + r * .5), y = rr(box[1] - r * .5, box[3] + r * .5);
    if ([...avoid, ...out].every(c => Math.hypot(c[0] - x, c[1] - y) > c[2] + r + gap)) out.push([x, y, r]);
  }
  return out;
}
const near = (pts, x, y) => pts.reduce((b, p) => Math.hypot(p[0] - x, p[1] - y) < Math.hypot(b[0] - x, b[1] - y) ? p : b, pts[0]);
// a tubule / duct in cross-section
function tubule(cx, cy, R, type){
  const T = {
    pct:{lr:.36, lj:.5, cy:K.cyto, n:6, nr:.7, ns:4.3, brush:true, borders:false},
    pst:{lr:.4, lj:.4, cy:K.cyto, n:6, nr:.7, ns:4.3, brush:true, borders:false},
    dct:{lr:.5, lj:.12, cy:K.cytoL, n:9, nr:.62, ns:3.7, borders:true},
    tal:{lr:.45, lj:.12, cy:'#e79bbe', n:8, nr:.66, ns:3.6, borders:false},
    cd:{lr:.55, lj:.1, cy:K.pale, n:8, nr:.73, ns:4, borders:true},
    thin:{lr:.74, lj:.1, cy:K.cytoL, n:4, nr:.86, ns:3, flat:true},
    md:{lr:.5, lj:.12, cy:K.cytoL, n:9, nr:.62, ns:3.7, borders:true},
  }[type];
  let s = `<path d="${smooth(ring(cx, cy, R, R, 14, .07))}" fill="${T.cy}" stroke="${K === PAS ? K.bm : '#d590b4'}" stroke-width="${K === PAS ? 2 : 1.2}"/>`;
  const lr = R * T.lr;
  if (T.borders) for (let i = 0; i < T.n; i++){ const a = (i + .5) / T.n * Math.PI * 2; s += `<line x1="${f1(cx + Math.cos(a) * lr)}" y1="${f1(cy + Math.sin(a) * lr)}" x2="${f1(cx + Math.cos(a) * R * .97)}" y2="${f1(cy + Math.sin(a) * R * .97)}" stroke="#d7a0bd" stroke-width="1"/>`; }
  for (let i = 0; i < T.n; i++){ const a = i / T.n * Math.PI * 2 + rr(-.15, .15), rN = R * T.nr;
    s += T.flat ? nuc(cx + Math.cos(a) * rN, cy + Math.sin(a) * rN, T.ns * 1.6, T.ns * .8, a * 180 / Math.PI + 90) : nuc(cx + Math.cos(a) * rN, cy + Math.sin(a) * rN, T.ns); }
  if (type === 'md') for (let i = 0; i < 7; i++){ const a = -Math.PI / 2 + (i - 3) * .17; s += nuc(cx + Math.cos(a) * R * .72, cy + Math.sin(a) * R * .72, 3.4, 4.6, a * 180 / Math.PI + 90); }
  s += `<path d="${smooth(ring(cx, cy, lr, lr, 10, T.lj))}" fill="${K.lumen}" ${T.brush ? `stroke="${K === PAS ? K.bm : '#f3c1d8'}" stroke-width="${K === PAS ? 3.5 : 4}" stroke-dasharray="1 1.4"` : ''}/>`;
  return s;
}
function vessel(cx, cy, R, wall, rbcN = 3, flat = false){
  let s = `<circle cx="${f1(cx)}" cy="${f1(cy)}" r="${f1(R)}" fill="${wall ? K.musc : K.cytoL}"/>`;
  if (wall) for (let i = 0; i < Math.round(R / 2.5); i++){ const a = rr(0, Math.PI * 2), r = R - wall * rr(.2, .8); s += nuc(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 4, 1.5, a * 180 / Math.PI + 90); }
  const lr = R - (wall || 1.5);
  s += `<circle cx="${f1(cx)}" cy="${f1(cy)}" r="${f1(lr)}" fill="${K.lumen}"/>`;
  for (let i = 0; i < rbcN; i++){ const a = rr(0, Math.PI * 2), r = rr(0, lr * .7); s += rbc(cx + Math.cos(a) * r, cy + Math.sin(a) * r, Math.min(3.6, lr * .4)); }
  s += nuc(cx + lr * .96, cy, 3.5, 1.3, 90);
  return s;
}
function stroma(w = 1000, h = 640, n = 120, x0 = 0, y0 = 0){
  let s = '';
  for (let i = 0; i < n / 2; i++){ const x = x0 + rr(0, w), y = y0 + rr(0, h); s += `<path d="M${f1(x)} ${f1(y)} q${f1(rr(10, 30))} ${f1(rr(-10, 10))} ${f1(rr(30, 70))} ${f1(rr(-6, 6))}" stroke="${K.fib}" stroke-width="${f1(rr(1, 2.4))}" fill="none"/>`; }
  for (let i = 0; i < n / 2; i++) s += fibro(x0 + rr(0, w), y0 + rr(0, h));
  return s;
}
const F = (id, inner) => `<g data-f="${id}">${inner}</g>`;

// ======================================================================
//   SLIDES   features: [id, label, description]; pins are placed by draw() via pin(id, x, y)
// ======================================================================
const HISTO = window.HISTO = {};

HISTO.kcortex = {
  title:'Kidney cortex', stain:'H&E', mag:'medium power', um:.8, view:'kidney', seed:7,
  sub:'A glomerulus surrounded by proximal and distal tubules cut in cross-section, with capillaries in between.',
  fig:'H&E section of renal cortex, medium power (field ≈ 0.8 mm across)',
  features:[
    ['glom','Glomerulus','A tuft of capillaries, dense with nuclei (endothelial, mesangial and podocyte cells). It filters ≈ 120 mL of plasma per minute across both kidneys.'],
    ['bowman','Bowman’s space','The clear crescent between the tuft and the capsule, where filtrate collects before flowing into the proximal tubule.'],
    ['capsule','Bowman’s capsule (parietal layer)','Flat squamous cells on a basement membrane. In crescentic glomerulonephritis these cells proliferate and fill Bowman’s space.'],
    ['pct','Proximal convoluted tubule','The most common tubule in the cortex. Big, deep-pink cells (packed with mitochondria), indistinct cell borders, a small fuzzy lumen. They reabsorb ≈ 65% of filtered salt and water.'],
    ['brush','Brush border','The fuzzy lumen edge of the proximal tubule: dense microvilli carrying SGLT2, NHE3 and other transporters. It is lost early in ischaemic acute tubular injury.'],
    ['dct','Distal convoluted tubule','Smaller, paler cells with sharp borders, more nuclei per cross-section, and a clean, open lumen with no brush border.'],
    ['md','Macula densa','A plaque of crowded, tall cells in the distal tubule where it touches its own glomerulus. They sense NaCl and signal the afferent arteriole (tubuloglomerular feedback).'],
    ['aff','Afferent arteriole','Brings blood into the glomerulus at the vascular pole. Its wall contains renin-secreting juxtaglomerular cells.'],
    ['ptc','Peritubular capillaries','Thin capillaries between tubules, full of red cells. They pick up everything the tubules reabsorb.'],
    ['ray','Medullary ray','A bundle of straight tubules and collecting ducts reaching up from the medulla. Collecting ducts have pale cells with very clear borders.'],
  ],
  path:[['Acute tubular injury','Proximal cells lose their brush border, swell and slough into the lumen, forming muddy-brown casts.'],['Diabetic nephropathy','Glomeruli show nodular pink mesangial expansion (Kimmelstiel–Wilson nodules) and thick basement membranes.']],
  draw(pin){
    let s = `<rect width="1000" height="640" fill="${K.bg}"/>`;
    const G = [320, 340, 138];
    // tubules
    const tub = pack(40, 30, 40, [0, 0, 1000, 640], [G, [870, 320, 0]], 7).filter(c => !(c[0] > 820 && c[0] < 940));
    const ray = []; for (let y = 30; y < 640; y += 66) ray.push([880 + rr(-8, 8), y, rr(26, 31)]);
    // capillaries in the gaps
    for (let i = 0; i < 900; i++){ const x = rr(0, 1000), y = rr(0, 640); const all = [...tub, ...ray, G]; const d = Math.min(...all.map(c => Math.hypot(c[0] - x, c[1] - y) - c[2])); if (d > 1.5 && d < 7 && rnd() < .5) s += F('ptc', rbc(x, y, 3.1)); }
    let firstPct = null, firstDct = null;
    tub.forEach(([x, y, r], i) => { if (Math.hypot(x - 410, y - 182) < 50) return; const t = rnd() < .78 ? 'pct' : 'dct'; s += F(t, tubule(x, y, r, t)); if (t === 'pct' && !firstPct && x > 500 && y < 300) firstPct = [x, y, r]; if (t === 'dct' && !firstDct && x > 480) firstDct = [x, y, r]; });
    ray.forEach(([x, y, r], i) => s += F('ray', tubule(x, y, r, i % 3 ? 'cd' : 'pst')));
    // glomerulus
    s += F('capsule', `<circle cx="${G[0]}" cy="${G[1]}" r="${G[2]}" fill="#e9b3cc"/>${Array.from({length:16}, (_, i) => { const a = i / 16 * Math.PI * 2; return nuc(G[0] + Math.cos(a) * (G[2] - 3), G[1] + Math.sin(a) * (G[2] - 3), 4.6, 1.6, a * 180 / Math.PI + 90); }).join('')}`);
    s += F('bowman', `<circle cx="${G[0]}" cy="${G[1]}" r="${G[2] - 7}" fill="${K.lumen}"/>`);
    let tuft = `<path d="${smooth(ring(G[0] + 8, G[1] + 6, 112, 106, 9, .14))}" fill="#e392b8"/>`;
    for (let i = 0; i < 26; i++){ const a = rr(0, Math.PI * 2), r = rr(10, 92); tuft += `<circle cx="${f1(G[0] + 8 + Math.cos(a) * r)}" cy="${f1(G[1] + 6 + Math.sin(a) * r)}" r="${f1(rr(6, 11))}" fill="${K.lumen}"/>`; if (rnd() < .5) tuft += rbc(G[0] + 8 + Math.cos(a) * r, G[1] + 6 + Math.sin(a) * r, 3.3); }
    for (let i = 0; i < 90; i++){ const a = rr(0, Math.PI * 2), r = Math.sqrt(rnd()) * 104; tuft += nuc(G[0] + 8 + Math.cos(a) * r, G[1] + 6 + Math.sin(a) * r, rr(3, 4.2)); }
    s += F('glom', tuft);
    // vascular pole: afferent arteriole + macula densa
    s += F('aff', vessel(262, 196, 26, 9, 3));
    s += F('md', tubule(410, 182, 34, 'md'));
    s += F('ptc', '');
    pin('glom', G[0] + 30, G[1] + 20); pin('bowman', G[0] - 126, G[1] + 30); pin('capsule', G[0] + 8, G[1] + G[2] - 2);
    pin('aff', 262, 196); pin('md', 410, 160);
    if (firstPct){ pin('pct', firstPct[0], firstPct[1] + firstPct[2] * .72); pin('brush', firstPct[0], firstPct[1]); }
    if (firstDct) pin('dct', firstDct[0], firstDct[1] + firstDct[2] * .5);
    pin('ray', 880, 300);
    const cap = (() => { for (let y = 480; y < 640; y += 5) for (let x = 520; x < 800; x += 5){ const d = Math.min(...[...tub, G].map(c => Math.hypot(c[0] - x, c[1] - y) - c[2])); if (d > 2 && d < 6) return [x, y]; } return [600, 500]; })();
    pin('ptc', cap[0], cap[1]);
    return s;
  },
  tour:[
    {text:'This is a slice of kidney cortex stained with H and E. Purple dots are nuclei; pink is protein-rich cytoplasm.', focus:[]},
    {text:'The round, crowded structure is a glomerulus, a ball of capillaries. The clear crescent around it is Bowman’s space.', focus:['glom']},
    {text:'Most tubules around it are proximal tubules: big pink cells with a fuzzy brush border and a small lumen.', focus:['pct']},
    {text:'Distal tubules are paler and smaller, with sharp cell borders and a clean, open lumen.', focus:['dct']},
    {text:'Where the distal tubule touches its glomerulus, its nuclei crowd together. That is the macula densa, the kidney’s salt sensor.', focus:['md']},
    {text:'Red cells squeezed between the tubules mark the peritubular capillaries, which carry reabsorbed fluid away.', focus:['ptc']},
  ],
};

HISTO.kmedulla = {
  title:'Kidney medulla', stain:'H&E', mag:'medium power', um:.6, view:'kidney', seed:17,
  sub:'Collecting ducts, loops of Henle and vasa recta, all cut across as they run in parallel toward the papilla.',
  fig:'H&E section of the outer medulla in cross-section (field ≈ 0.6 mm)',
  features:[
    ['cd','Collecting duct','The largest tubes here: pale cuboidal to columnar cells with crisp borders and a wide lumen. Principal cells (most) and intercalated cells line them. ADH inserts aquaporin-2 into them.'],
    ['thin','Thin limb of Henle','Small tubes lined by flat cells whose nuclei bulge into the lumen. They look like capillaries but contain no red cells.'],
    ['tal','Thick ascending limb','Medium tubes with pinkish cuboidal cells and a clean lumen. They pump NaCl out through NKCC2 to make the medulla salty.'],
    ['vr','Vasa recta','Thin-walled straight capillaries containing red cells. Their hairpin loops act as a countercurrent exchanger so blood flow does not wash out the medullary salt.'],
    ['int','Medullary interstitium','Loose tissue with interstitial cells that make prostaglandins. It becomes very hypertonic (up to ≈ 1200 mOsm/kg).'],
  ],
  path:[['Papillary necrosis','The inner medulla dies when its blood supply fails: in sickle cell disease, diabetes, analgesic abuse or obstruction with infection.'],['Pyelonephritis','Neutrophils fill the interstitium and tubules, forming white-cell casts.']],
  draw(pin){
    let s = `<rect width="1000" height="640" fill="${K.str}"/>` + stroma(1000, 640, 160);
    const cds = pack(12, 34, 42, [30, 30, 970, 610], [], 22);
    const tal = pack(24, 20, 24, [0, 0, 1000, 640], cds, 6);
    const thin = pack(60, 11, 14, [0, 0, 1000, 640], [...cds, ...tal], 4);
    const vr = pack(70, 8, 11, [0, 0, 1000, 640], [...cds, ...tal, ...thin], 3);
    cds.forEach(([x, y, r]) => s += F('cd', tubule(x, y, r, 'cd')));
    tal.forEach(([x, y, r]) => s += F('tal', tubule(x, y, r, 'tal')));
    thin.forEach(([x, y, r]) => s += F('thin', tubule(x, y, r, 'thin')));
    vr.forEach(([x, y, r]) => s += F('vr', vessel(x, y, r, 0, 2)));
    const c = near(cds, 500, 320), t = near(tal, 300, 200), th = near(thin, 640, 420), v = near(vr, 420, 480);
    pin('cd', c[0], c[1]); pin('tal', t[0], t[1]); pin('thin', th[0], th[1]); pin('vr', v[0], v[1]);
    const free = (() => { for (let i = 0; i < 400; i++){ const x = rr(100, 900), y = rr(100, 540); if ([...cds, ...tal, ...thin, ...vr].every(q => Math.hypot(q[0] - x, q[1] - y) > q[2] + 16)) return [x, y]; } return [500, 600]; })();
    s += F('int', `<circle cx="${f1(free[0])}" cy="${f1(free[1])}" r="14" fill="#0000"/>`); pin('int', free[0], free[1]);
    return s;
  },
  tour:[
    {text:'In the medulla, every tube runs in parallel toward the papilla, so in this cross-section they all appear as circles.', focus:[]},
    {text:'The biggest, palest tubes with crisp cell borders are collecting ducts. This is where A-D-H controls how much water is kept.', focus:['cd']},
    {text:'Thick ascending limbs are medium-sized and pinker. They pump salt into the tissue around them.', focus:['tal']},
    {text:'Thin limbs are tiny tubes with flat cells. Vasa recta look similar, but contain red blood cells.', focus:['thin']},
  ],
};

HISTO.glom = {
  title:'Glomerulus (PAS stain)', stain:'PAS', mag:'high power', um:.25, view:'glomerulus', seed:27, pas:true,
  sub:'PAS stains basement membranes magenta, so the filtration barrier around every capillary loop stands out.',
  fig:'Periodic acid–Schiff (PAS) section of one glomerulus at high power (field ≈ 250 µm)',
  features:[
    ['loop','Capillary loops','Open, round capillaries outlined by a thin magenta glomerular basement membrane (GBM). Filtration happens across their walls.'],
    ['gbm','Glomerular basement membrane','≈ 300 nm thick, rich in type IV collagen and negatively charged. PAS shows it as a crisp magenta line. It thickens in diabetes and splits in Alport syndrome.'],
    ['mes','Mesangium','The stalk between loops: mesangial cells in a PAS-positive matrix. They support the loops, contract, and clear trapped proteins. IgA nephropathy deposits here.'],
    ['podo','Podocytes','Large nuclei on the outside of the loops, bulging into Bowman’s space. Their foot processes form the final filtration slit (nephrin). Damage causes nephrotic syndrome.'],
    ['endo','Endothelial cells','Flat nuclei inside the capillary loops. Their cytoplasm is full of fenestrae (≈ 70 nm windows).'],
    ['bs','Bowman’s space','Clear space receiving the filtrate.'],
    ['par','Parietal epithelium','Flat cells lining Bowman’s capsule on a magenta basement membrane.'],
    ['aff','Afferent arteriole & JG cells','At the vascular pole. Granular juxtaglomerular cells in its wall store and release renin.'],
    ['md','Macula densa','Tightly packed nuclei of the distal tubule pressed against the vascular pole.'],
    ['pt','Proximal tubule (urinary pole)','Where Bowman’s space drains. PAS stains its brush border magenta.'],
  ],
  path:[['Diabetic glomerulosclerosis','Thickened GBM and round PAS-positive mesangial nodules (Kimmelstiel–Wilson).'],['Membranous nephropathy','Immune deposits under the podocytes make the GBM thick, with "spikes" on silver stain.'],['Crescentic GN','Parietal cells and macrophages proliferate into Bowman’s space and compress the tuft.']],
  draw(pin){
    let s = `<rect width="1000" height="640" fill="${K.bg}"/>` + stroma(1000, 640, 60);
    const C = [520, 330], RC = 268;
    // outside: macula densa tubule & PT
    s += F('md', tubule(250, 70, 70, 'md'));
    s += F('pt', tubule(850, 590, 90, 'pct'));
    // capsule
    s += F('par', `<circle cx="${C[0]}" cy="${C[1]}" r="${RC}" fill="#efc6d9" stroke="${K.bm}" stroke-width="4"/>${Array.from({length:22}, (_, i) => { const a = i / 22 * Math.PI * 2; return nuc(C[0] + Math.cos(a) * (RC - 6), C[1] + Math.sin(a) * (RC - 6), 9, 3, a * 180 / Math.PI + 90); }).join('')}`);
    s += F('bs', `<circle cx="${C[0]}" cy="${C[1]}" r="${RC - 12}" fill="${K.lumen}"/>`);
    // lobules
    const lob = Array.from({length:6}, (_, i) => { const a = i / 6 * Math.PI * 2 + .3; return [C[0] + Math.cos(a) * 118, C[1] + Math.sin(a) * 112]; }).concat([[C[0], C[1]]]);
    let loops = '', gbm = '', mes = '', podo = '', endo = '';
    const loopList = [];
    lob.forEach(([lx, ly], li) => {
      mes += `<path d="${smooth(ring(lx, ly, 26, 22, 8, .3))}" fill="#d98ab3"/>${[0, 1, 2].map(() => nuc(lx + rr(-12, 12), ly + rr(-10, 10), 5.5)).join('')}`;
      const n = li === 6 ? 6 : 8;
      for (let k = 0; k < n; k++){
        const a = k / n * Math.PI * 2 + li, d = rr(48, 58), x = lx + Math.cos(a) * d, y = ly + Math.sin(a) * d, r = rr(20, 27);
        if (Math.hypot(x - C[0], y - C[1]) + r > RC - 30) continue;
        loopList.push([x, y, r]);
        loops += `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(r)}" fill="${K.lumen}"/>` + (rnd() < .45 ? rbc(x + rr(-6, 6), y + rr(-6, 6), 6) : '');
        gbm += `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(r)}" fill="none" stroke="${K.bm}" stroke-width="2.6"/>`;
        endo += nuc(x + Math.cos(a + 2) * (r - 4), y + Math.sin(a + 2) * (r - 4), 6, 2.2, (a + 2) * 180 / Math.PI + 90);
        const out = Math.atan2(y - C[1], x - C[0]);
        if (Math.hypot(x - C[0], y - C[1]) > 120) podo += `<ellipse cx="${f1(x + Math.cos(out) * (r + 8))}" cy="${f1(y + Math.sin(out) * (r + 8))}" rx="13" ry="9" transform="rotate(${f1(out * 180 / Math.PI + 90)} ${f1(x + Math.cos(out) * (r + 8))} ${f1(y + Math.sin(out) * (r + 8))})" fill="#edc0d6"/>` + nuc(x + Math.cos(out) * (r + 8), y + Math.sin(out) * (r + 8), 8, 6.5, out * 180 / Math.PI, '#5257a8');
      }
    });
    s += `<path d="${smooth(ring(C[0], C[1], 205, 200, 14, .1))}" fill="#e6a3c6"/>`;
    s += F('mes', mes) + F('loop', loops) + F('gbm', gbm) + F('endo', endo) + F('podo', podo);
    // vascular pole arteriole with JG granules
    s += F('aff', vessel(360, 92, 50, 18, 2) + Array.from({length:30}, () => { const a = rr(0, Math.PI * 2), r = rr(36, 46); return `<circle cx="${f1(360 + Math.cos(a) * r)}" cy="${f1(92 + Math.sin(a) * r)}" r="1.6" fill="${K.bm}"/>`; }).join(''));
    const L = near(loopList, 640, 260), L2 = near(loopList, 420, 470), P = near(loopList, 760, 420);
    pin('loop', L[0], L[1]); pin('gbm', L2[0] + L2[2], L2[1]); pin('mes', lob[6][0], lob[6][1]); pin('podo', P[0] + 30, P[1] + 12);
    const E = near(loopList, 400, 420); pin('endo', E[0] - E[2] * .6, E[1] + E[2] * .4); pin('bs', C[0] - 2, C[1] + RC - 34); pin('par', C[0] - RC + 6, C[1] + 20); pin('aff', 360, 92); pin('md', 250, 42); pin('pt', 830, 590);
    return s;
  },
  tour:[
    {text:'This glomerulus is stained with P-A-S, which colours basement membranes and sugars magenta.', focus:[]},
    {text:'Each round white hole is a capillary loop. The thin magenta line around it is the glomerular basement membrane, the core of the filter.', focus:['gbm']},
    {text:'Between the loops is the mesangium, a stalk of cells and matrix that holds the loops together.', focus:['mes']},
    {text:'Podocytes sit on the outside of the loops, bulging into Bowman’s space. Their foot processes form the last layer of the filter.', focus:['podo']},
    {text:'At the top is the vascular pole: the afferent arteriole with its renin-storing cells, and the macula densa.', focus:['aff']},
  ],
};

HISTO.myo = {
  title:'Cardiac muscle', stain:'H&E', mag:'high power', um:.35, view:'st:heartwall', seed:37,
  sub:'Branching striated fibres with one central nucleus each, joined end to end at intercalated discs.',
  fig:'H&E section of ventricular myocardium cut along the fibres (field ≈ 350 µm)',
  features:[
    ['fibre','Cardiac muscle fibres','Long chains of cardiomyocytes, each ≈ 100 µm long and 15 µm wide. Their deep pink colour comes from densely packed myofibrils and mitochondria.'],
    ['nucleus','Central nucleus','One (sometimes two) oval nucleus in the middle of each cell, unlike skeletal muscle, where many nuclei sit at the edge. A pale halo of glycogen and lipofuscin often surrounds it.'],
    ['disc','Intercalated discs','Dark, step-like lines crossing the fibre where two cells meet. They contain desmosomes, adherens junctions and gap junctions.'],
    ['stri','Striations','Fine cross-banding from sarcomeres (A and I bands), the contractile units, each ≈ 2 µm long.'],
    ['branch','Branching','Fibres split and rejoin, forming a 3D network that contracts as one.'],
    ['cap','Capillaries','Nearly one capillary per fibre, which is why the heart extracts ≈ 75% of the oxygen from coronary blood.'],
    ['fib','Interstitial fibroblasts','Thin dark nuclei between the fibres. After a heart attack they lay down the collagen scar.'],
  ],
  path:[['Myocardial infarction','By 12–24 h dead fibres turn hypereosinophilic and lose nuclei; neutrophils arrive; by weeks, collagen scar replaces them.'],['Hypertrophic cardiomyopathy','Fibres are thick and disorganised (myofibre disarray) with big, boxcar nuclei.']],
  draw(pin){
    let s = `<defs><pattern id="hStri" width="5" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(${f1(rr(-4, 4))})"><rect width="5" height="10" fill="#e07aa4"/><rect width="1.7" height="10" fill="#c55d8a" opacity=".7"/></pattern></defs><rect width="1000" height="640" fill="${K.str}"/>`;
    const rows = []; for (let y = 22; y < 640; y += 52) rows.push(y + rr(-4, 4));
    let fibres = '', discs = '', nucs = '', caps = '', fibs = '', branches = '';
    rows.forEach((y0, ri) => {
      const ph = rr(0, 6), wob = x => y0 + Math.sin(x / 140 + ph) * 8;
      const top = [], bot = []; for (let x = -20; x <= 1020; x += 40){ top.push([x, wob(x) - 17]); bot.push([x, wob(x) + 17]); }
      fibres += `<path d="M${top.map(p => p.map(f1).join(' ')).join('L')}L${bot.reverse().map(p => p.map(f1).join(' ')).join('L')}Z" fill="url(#hStri)"/>`;
      let x = rr(-60, 40);
      while (x < 1000){ const L = rr(120, 190), xm = x + L / 2;
        nucs += `<ellipse cx="${f1(xm)}" cy="${f1(wob(xm))}" rx="16" ry="6.5" fill="#f2c4d7"/>` + nuc(xm, wob(xm), 11, 4.2, Math.cos(xm / 140 + ph) * 3);
        x += L; const yd = wob(x);
        discs += `<path d="M${f1(x)} ${f1(yd - 17)} l4 0 l0 7 l-5 0 l0 7 l5 0 l0 7 l-4 0 l0 7 l5 0 l0 6" stroke="#6b1f4a" stroke-width="2.4" fill="none"/>`;
      }
      if (ri < rows.length - 1){ const yc = (y0 + rows[ri + 1]) / 2; for (let k = 0; k < 9; k++){ const xx = rr(0, 1000); caps += rbc(xx, yc + Math.sin(xx / 140) * 6, 3.4) + (rnd() < .3 ? nuc(xx + 8, yc, 6, 1.6, 0, K.nucL) : ''); } fibs += fibro(rr(0, 1000), yc, rr(-8, 8));
        if (rnd() < .7){ const bx = rr(100, 880); branches += `<path d="M${f1(bx)} ${f1(wob(bx) + 12)} L${f1(bx + 40)} ${f1(rows[ri + 1] - 12)} L${f1(bx + 70)} ${f1(rows[ri + 1] - 12)} L${f1(bx + 30)} ${f1(wob(bx) + 12)}Z" fill="url(#hStri)"/>`; } }
    });
    s += F('fibre', fibres) + F('branch', branches) + F('stri', '') + F('nucleus', nucs) + F('disc', discs) + F('cap', caps) + F('fib', fibs);
    const y = rows[5];
    pin('fibre', 140, rows[3]); pin('stri', 330, rows[7] + 8); pin('cap', 520, (rows[4] + rows[5]) / 2);
    const nm = s.match(/<ellipse cx="([\d.]+)" cy="([\d.]+)" rx="16"/g).map(t => t.match(/[\d.]+/g).map(Number)); const nn = near(nm.map(([a, b]) => [a, b]), 700, rows[6]); pin('nucleus', nn[0], nn[1]);
    const dm = [...discs.matchAll(/M([\d.]+) ([\d.]+)/g)].map(m => [+m[1], +m[2] + 17]); const dd = near(dm, 420, rows[2]); pin('disc', dd[0] + 2, dd[1]);
    const bm = [...branches.matchAll(/M([\d.]+) ([\d.]+)/g)].map(m => [+m[1] + 35, +m[2] + 14]); if (bm.length){ const b = near(bm, 800, 400); pin('branch', b[0], b[1]); }
    const fm = [...fibs.matchAll(/cx="([\d.]+)" cy="([\d.]+)"/g)].map(m => [+m[1], +m[2]]); if (fm.length){ const q = near(fm, 860, 200); pin('fib', q[0], q[1]); }
    return s;
  },
  tour:[
    {text:'Heart muscle under the microscope. The pink bands are muscle fibres running left to right.', focus:['fibre']},
    {text:'Each cell has one oval nucleus right in the middle, often with a pale halo around it.', focus:['nucleus']},
    {text:'The dark, stepped lines across the fibres are intercalated discs, where one cell joins the next. Gap junctions in them carry the electrical signal.', focus:['disc']},
    {text:'Fibres branch and rejoin. Red cells in between mark the dense capillary network.', focus:['cap']},
  ],
};

HISTO.alveoli = {
  title:'Lung alveoli', stain:'H&E', mag:'medium power', um:.6, view:'st:acinus', seed:47,
  sub:'Air spaces separated by paper-thin walls full of capillaries, with a bronchiole and its artery in the corner.',
  fig:'H&E section of lung parenchyma (field ≈ 0.6 mm)',
  features:[
    ['alv','Alveolar air spaces','The empty white spaces: air sacs ≈ 200 µm across. Their total surface is ≈ 100 m² (estimates 70–140 m²).'],
    ['sept','Alveolar septa','Thin walls between alveoli containing capillaries, elastic fibres and a few cells. The air–blood barrier is as thin as ≈ 0.2–0.3 µm (harmonic mean ≈ 0.6 µm).'],
    ['cap','Septal capillaries','Red cells lined up single file inside the septa. Blood is exposed to air on both sides of each wall.'],
    ['t1','Type I pneumocytes','Very flat cells covering ≈ 95% of the surface; only their thin dark nuclei are visible. They rarely divide; type II cells replace them after injury.'],
    ['t2','Type II pneumocytes','Plump cuboidal cells at septal corners with foamy cytoplasm (lamellar bodies). They make surfactant and regrow the lining after injury.'],
    ['mac','Alveolar macrophages (dust cells)','Round cells sitting in the air spaces, often holding brown dust or old blood (haemosiderin).'],
    ['br','Bronchiole','Small airway without cartilage, lined by ciliated columnar cells and club cells, ringed by smooth muscle.'],
    ['pa','Pulmonary artery branch','Runs beside the bronchiole carrying oxygen-poor blood. Its thick muscular wall thickens further in pulmonary hypertension.'],
  ],
  path:[['Emphysema','Septa are destroyed, leaving big, empty air spaces and less surface for gas exchange.'],['Pneumonia','Alveoli fill with neutrophils, fibrin and fluid instead of air.'],['Pulmonary oedema','Pale pink fluid fills the air spaces.']],
  draw(pin){
    let s = `<rect width="1000" height="640" fill="#eba7c4"/>`;
    const B = [850, 150, 110], PA = [700, 120, 52];
    const al = []; for (let y = -20; y < 680; y += 92) for (let x = -20 + ((y / 92) % 2) * 50; x < 1040; x += 100){ const c = [x + rr(-12, 12), y + rr(-10, 10), rr(42, 50)]; if (Math.hypot(c[0] - B[0], c[1] - B[1]) > B[2] + c[2] + 8 && Math.hypot(c[0] - PA[0], c[1] - PA[1]) > PA[2] + c[2] + 6) al.push(c); }
    s += F('sept', `<rect width="1000" height="640" fill="#0000"/>`);
    // capillaries along septa (midpoints between neighbouring alveoli)
    let caps = '', t1 = '', t2 = '';
    al.forEach((a, i) => al.forEach((b, j) => { if (j <= i) return; const d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (d > 120) return; const mx = (a[0] * b[2] + b[0] * a[2]) / (a[2] + b[2]), my = (a[1] * b[2] + b[1] * a[2]) / (a[2] + b[2]); const tx = -(b[1] - a[1]) / d, ty = (b[0] - a[0]) / d; for (let k = -1; k <= 1; k++) if (rnd() < .7) caps += rbc(mx + tx * k * 12, my + ty * k * 12, 3.2); if (rnd() < .6) t1 += nuc(mx + tx * 18, my + ty * 18, 5.5, 1.7, Math.atan2(ty, tx) * 180 / Math.PI); }));
    al.forEach(([x, y, r]) => s += F('alv', blob(x, y, r, .16, 11, K.lumen)));
    // type II at corners
    const t2pts = [];
    for (let i = 0; i < 18; i++){ const a = al[Math.floor(rnd() * al.length)], th = rr(0, Math.PI * 2), x = a[0] + Math.cos(th) * (a[2] - 4), y = a[1] + Math.sin(th) * (a[2] - 4); t2pts.push([x, y]); t2 += `<circle cx="${f1(x)}" cy="${f1(y)}" r="8.5" fill="#f3d3e3" stroke="#d590b4"/>${[0, 1, 2].map(() => `<circle cx="${f1(x + rr(-4, 4))}" cy="${f1(y + rr(-4, 4))}" r="1.8" fill="#fff"/>`).join('')}` + nuc(x, y + 2, 3.8); }
    s += F('cap', caps) + F('t1', t1) + F('t2', t2);
    // macrophages
    const macs = [al[7], al[19], al[30]].filter(Boolean).map(([x, y]) => [x + rr(-14, 14), y + rr(-10, 10)]);
    s += F('mac', macs.map(([x, y]) => `<circle cx="${f1(x)}" cy="${f1(y)}" r="11" fill="#e6b4c6"/>${Array.from({length:7}, () => `<circle cx="${f1(x + rr(-6, 6))}" cy="${f1(y + rr(-6, 6))}" r="1.8" fill="#8a5a2a"/>`).join('')}` + nuc(x - 3, y - 2, 4.4, 3.6)).join(''));
    // bronchiole
    let br = `<circle cx="${B[0]}" cy="${B[1]}" r="${B[2]}" fill="${K.coll}"/><circle cx="${B[0]}" cy="${B[1]}" r="${B[2] - 8}" fill="${K.musc}"/>`;
    for (let i = 0; i < 26; i++){ const a = i / 26 * Math.PI * 2; br += nuc(B[0] + Math.cos(a) * (B[2] - 13), B[1] + Math.sin(a) * (B[2] - 13), 5, 1.5, a * 180 / Math.PI + 90); }
    const folds = ring(B[0], B[1], B[2] - 30, B[2] - 30, 16, .22);
    br += `<path d="${smooth(folds)}" fill="${K.cytoL}"/>`;
    folds.forEach(([x, y]) => { const a = Math.atan2(y - B[1], x - B[0]); br += nuc(x - Math.cos(a) * 6, y - Math.sin(a) * 6, 2.2, 4.4, a * 180 / Math.PI + 90); });
    br += `<path d="${smooth(folds.map(([x, y]) => [B[0] + (x - B[0]) * .8, B[1] + (y - B[1]) * .8]))}" fill="${K.lumen}" stroke="#f1c7da" stroke-width="3" stroke-dasharray="1 1.5"/>`;
    s += F('br', br) + F('pa', vessel(PA[0], PA[1], PA[2], 16, 4));
    const A = near(al, 300, 300), T2 = near(t2pts, 480, 420), M = macs[0] || [300, 300];
    pin('alv', A[0], A[1]); pin('t2', T2[0], T2[1]); pin('mac', M[0], M[1]); pin('br', B[0], B[1]); pin('pa', PA[0], PA[1]);
    const m2 = [...caps.matchAll(/cx="([\d.]+)" cy="([\d.]+)"/g)].map(m => [+m[1], +m[2]]); const c = near(m2, 200, 480); pin('cap', c[0], c[1]);
    const m3 = [...t1.matchAll(/cx="([\d.]+)" cy="([\d.]+)"/g)].map(m => [+m[1], +m[2]]); const t = near(m3, 600, 520); pin('t1', t[0], t[1]);
    const n2 = near(al, 520, 220); pin('sept', n2[0] + n2[2] + 3, n2[1]);
    return s;
  },
  tour:[
    {text:'Most of the lung is air. Each white space is an alveolus.', focus:['alv']},
    {text:'The pink walls between them are alveolar septa. The red dots in them are red blood cells, lined up in capillaries.', focus:['cap']},
    {text:'Flat type one cells cover the walls; only their thin nuclei show. Plumper type two cells at the corners make surfactant.', focus:['t2']},
    {text:'Round cells sitting in the air spaces are macrophages, cleaning up dust and microbes.', focus:['mac']},
    {text:'At the top right, a bronchiole with its ring of smooth muscle runs next to a branch of the pulmonary artery.', focus:['br']},
  ],
};

HISTO.bronchus = {
  title:'Bronchus wall', stain:'H&E', mag:'high power', um:.35, view:'st:lungs', seed:57,
  sub:'From the airway lumen down: ciliated epithelium, smooth muscle, mucous glands and a plate of hyaline cartilage.',
  fig:'H&E section through the wall of a bronchus, lumen at the top (field ≈ 350 µm)',
  features:[
    ['cilia','Cilia','A fringe of ≈ 200 cilia per cell beating 10–20 times a second, pushing mucus up toward the throat (the mucociliary escalator). Smoking paralyses them; primary ciliary dyskinesia breaks them.'],
    ['epi','Pseudostratified ciliated epithelium','One layer of cells, but the nuclei sit at different heights, so it looks layered. Every cell touches the basement membrane. Zoom in from the diagram to see their CFTR and ENaC channels.'],
    ['goblet','Goblet cells','Pale, cup-shaped cells full of mucin. They multiply in chronic bronchitis and asthma.'],
    ['bm','Basement membrane','A pink line under the epithelium. In asthma it becomes conspicuously thick.'],
    ['muscle','Smooth muscle','A spiral band whose contraction narrows the airway. It thickens and over-contracts in asthma; β2 agonists relax it.'],
    ['glands','Submucosal glands','Mucous (pale) and serous (pink) acini that add mucus and antimicrobial fluid. CFTR in their serous cells is key in cystic fibrosis.'],
    ['cart','Hyaline cartilage','Blue-purple matrix with chondrocytes in little holes (lacunae). Cartilage plates keep bronchi open; bronchioles have none.'],
    ['peri','Perichondrium','Dense connective tissue around the cartilage that holds the cells that can make new cartilage.'],
  ],
  path:[['Asthma','Thick basement membrane, more goblet cells and mucus plugs, enlarged smooth muscle, and eosinophils.'],['Chronic bronchitis','Enlarged submucosal glands (Reid index > 0.4) and many goblet cells.']],
  draw(pin){
    let s = `<rect width="1000" height="640" fill="${K.str}"/>` + stroma(1000, 640, 70, 0, 200);
    s += `<rect width="1000" height="70" fill="${K.lumen}"/>`;
    s += `<path d="M0 30 C200 50 380 20 560 44 C740 66 860 36 1000 48" stroke="#d4c8e6" stroke-width="5" fill="none" opacity=".8"/>`;
    // epithelium
    let epi = `<rect x="0" y="70" width="1000" height="96" fill="${K.cytoL}"/>`, cil = '', gob = '';
    for (let x = 0; x < 1000; x += 13){ epi += `<line x1="${x}" y1="70" x2="${x + rr(-3, 3)}" y2="166" stroke="#e3a2c1" stroke-width="1"/>`; epi += nuc(x + 6, rr(98, 150), 3.6, 6, rr(-10, 10)); }
    for (let x = 0; x < 1000; x += 2.4) cil += `<line x1="${f1(x)}" y1="70" x2="${f1(x + rr(-1, 1))}" y2="${f1(rr(56, 60))}" stroke="#c98aaa" stroke-width=".9"/>`;
    const gx = []; for (let x = 40; x < 1000; x += rr(70, 120)){ gx.push(x); gob += `<path d="M${f1(x - 11)} 72 C${f1(x - 15)} 110 ${f1(x - 6)} 130 ${f1(x)} 150 C${f1(x + 6)} 130 ${f1(x + 15)} 110 ${f1(x + 11)} 72Z" fill="${K.mucus}" stroke="#bfb3da"/>` + nuc(x, 148, 3.4, 2.2); }
    s += F('epi', epi) + F('cilia', cil) + F('goblet', gob);
    s += F('bm', `<rect x="0" y="166" width="1000" height="6" fill="#e17aa6"/>`);
    // smooth muscle band
    let mu = `<path d="M0 228 C250 214 500 236 1000 222 L1000 262 C600 276 300 256 0 268Z" fill="${K.musc}"/>`;
    for (let i = 0; i < 40; i++) mu += nuc(rr(0, 1000), rr(232, 260), 9, 2, rr(-4, 4));
    s += F('muscle', mu);
    // glands
    let gl = '';
    pack(14, 20, 28, [60, 300, 940, 420], [], 8).forEach(([x, y, r]) => { const muc = rnd() < .55; gl += `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(r)}" fill="${muc ? '#efe6f1' : '#d775a4'}" stroke="#c98aaa"/>`; for (let k = 0; k < 7; k++){ const a = k / 7 * Math.PI * 2; gl += nuc(x + Math.cos(a) * (r - 4), y + Math.sin(a) * (r - 4), muc ? 3.6 : 3.2, muc ? 1.8 : 3.2, a * 180 / Math.PI + 90); } gl += `<circle cx="${f1(x)}" cy="${f1(y)}" r="3" fill="${K.lumen}"/>`; });
    s += F('glands', gl);
    // cartilage
    s += F('peri', `<path d="M-10 470 C300 440 700 450 1010 470 L1010 650 L-10 650Z" fill="#f0c6d8"/>${Array.from({length:22}, () => fibro(rr(0, 1000), rr(458, 470), rr(-4, 4))).join('')}`);
    let ca = `<path d="M-10 486 C300 456 700 466 1010 486 L1010 650 L-10 650Z" fill="${K.cart}"/>`;
    for (let i = 0; i < 46; i++){ const x = rr(0, 1000), y = rr(500, 630); const two = rnd() < .3; ca += `<ellipse cx="${f1(x)}" cy="${f1(y)}" rx="${two ? 13 : 8}" ry="7" fill="#d9cbe9"/>` + nuc(x - (two ? 5 : 0), y, 4) + (two ? nuc(x + 5, y, 4) : ''); }
    s += F('cart', ca);
    pin('cilia', 300, 62); pin('epi', 520, 130); pin('goblet', near(gx.map(x => [x, 110]), 760, 110)[0], 110); pin('bm', 200, 169); pin('muscle', 600, 246); pin('glands', 420, 360); pin('peri', 700, 462); pin('cart', 340, 570);
    return s;
  },
  tour:[
    {text:'This is a slice through the wall of a bronchus. The airway space is at the top.', focus:[]},
    {text:'The lining is pseudostratified: one layer of cells, but with nuclei at different heights. Each cell carries a fringe of cilia.', focus:['epi']},
    {text:'Pale cup-shaped goblet cells between them secrete mucus, which traps dust and germs.', focus:['goblet']},
    {text:'Below are smooth muscle, which narrows the airway in asthma, and glands that add more mucus.', focus:['muscle']},
    {text:'At the bottom is a plate of hyaline cartilage, which keeps the bronchus from collapsing.', focus:['cart']},
  ],
};

HISTO.stomach = {
  title:'Stomach (fundus/body)', stain:'H&E', mag:'medium power', um:.6, view:'st:gastricgland', seed:67,
  sub:'Pits open at the surface; long glands below them hold pink parietal cells higher up and purple chief cells at the base.',
  fig:'H&E section of gastric body mucosa, lumen at the top (field ≈ 0.6 mm)',
  features:[
    ['surf','Surface mucous cells','Tall pale cells all the way along the surface and pits. Their mucus gel protects the lining from acid.'],
    ['pit','Gastric pits','Funnels from the surface; in the body they take up the top quarter of the mucosa.'],
    ['par','Parietal cells','Large round cells with bright pink cytoplasm and a central nucleus ("fried egg"), concentrated in the upper and middle gland. They make HCl and intrinsic factor. Autoimmune gastritis destroys them, causing pernicious anaemia.'],
    ['chief','Chief cells','Purple-blue (basophilic) cells at the gland base, full of rough ER for making pepsinogen.'],
    ['lp','Lamina propria','Thin connective tissue between glands, with capillaries and immune cells.'],
    ['mm','Muscularis mucosae','Thin band of smooth muscle under the glands that squeezes secretions out.'],
  ],
  path:[['H. pylori gastritis','Curved bacteria in the surface mucus, with neutrophils and plasma cells in the lamina propria, mostly in the antrum.'],['Atrophic gastritis','Loss of parietal and chief cells; glands are replaced by intestinal-type cells (metaplasia).']],
  draw(pin){
    let s = `<rect width="1000" height="640" fill="${K.str}"/>` + stroma(1000, 560, 70);
    s += `<rect width="1000" height="40" fill="${K.lumen}"/>`;
    let surf = '', pits = '', par = '', chief = '';
    const W = 64;
    for (let i = 0; i < 16; i++){
      const cx = 32 + i * W, top = 40;
      // pit (from surface)
      pits += `<rect x="${cx - 4}" y="${top}" width="8" height="120" fill="${K.lumen}"/>`;
      for (let y = top; y < 160; y += 14) surf += `<rect x="${cx - 22}" y="${y}" width="16" height="13" fill="#f7e6ee" stroke="#e6bfd2"/><rect x="${cx + 6}" y="${y}" width="16" height="13" fill="#f7e6ee" stroke="#e6bfd2"/>` + nuc(cx - 14, y + 10, 2.6, 3.2) + nuc(cx + 14, y + 10, 2.6, 3.2);
      // gland
      pits += `<rect x="${cx - 2}" y="160" width="4" height="380" fill="${K.lumen}"/>`;
      for (let y = 168; y < 540; y += 20){
        const isChief = y > 400 && rnd() < .8, isPar = !isChief && rnd() < (y < 400 ? .75 : .3);
        [-1, 1].forEach(sd => { const x = cx + sd * 15;
          if (isChief) chief += `<rect x="${f1(x - 10)}" y="${y - 9}" width="20" height="18" rx="3" fill="#a08ad0"/>` + nuc(x + sd * 5, y, 3.8);
          else if (isPar) par += `<circle cx="${f1(x + sd * 3)}" cy="${y}" r="11" fill="#ee86b0"/>` + nuc(x + sd * 3, y, 4.2);
          else surf += `<rect x="${f1(x - 9)}" y="${y - 8}" width="18" height="16" rx="3" fill="#f3d6e4"/>` + nuc(x + sd * 4, y + 3, 3.2, 2.5);
        });
      }
    }
    s += F('lp', `<rect x="0" y="40" width="1000" height="500" fill="#0000"/>`);
    s += F('pit', pits) + F('surf', surf) + F('par', par) + F('chief', chief);
    let mm = `<rect x="0" y="548" width="1000" height="34" fill="${K.musc}"/>`; for (let i = 0; i < 30; i++) mm += nuc(rr(0, 1000), rr(554, 576), 9, 2, rr(-3, 3));
    s += F('mm', mm) + `<rect x="0" y="582" width="1000" height="58" fill="${K.coll}"/>` + stroma(1000, 58, 20, 0, 582);
    const pm = [...par.matchAll(/cx="([\d.]+)" cy="([\d.]+)" r="11"/g)].map(m => [+m[1], +m[2]]), cm = [...chief.matchAll(/x="([\d.]+)" y="([\d.]+)" width="20"/g)].map(m => [+m[1] + 10, +m[2] + 9]);
    const p = near(pm, 420, 300), c = near(cm, 640, 480);
    pin('surf', 64 * 3 + 32 + 14, 80); pin('pit', 64 * 7 + 32, 110); pin('par', p[0], p[1]); pin('chief', c[0], c[1]); pin('lp', 64 * 10, 330); pin('mm', 860, 565);
    return s;
  },
  tour:[
    {text:'This is the lining of the stomach body, with the lumen at the top.', focus:[]},
    {text:'Pale surface mucous cells line the surface and the pits that dip down into the tissue.', focus:['surf']},
    {text:'Below the pits are long glands. The bright pink round cells are parietal cells, which make acid.', focus:['par']},
    {text:'The purple cells at the base are chief cells, which make pepsinogen.', focus:['chief']},
    {text:'A thin band of muscle, the muscularis mucosae, sits under the glands.', focus:['mm']},
  ],
};

HISTO.intestine = {
  title:'Small intestine (jejunum)', stain:'H&E', mag:'low–medium power', um:1.2, view:'st:villus', seed:77,
  sub:'Tall villi covered in absorptive cells and goblet cells, with crypts below them and Paneth cells at the crypt base.',
  fig:'H&E section of jejunal mucosa, villi pointing up into the lumen (field ≈ 1.2 mm)',
  features:[
    ['villus','Villi','Finger-like folds 0.5–1 mm tall. In coeliac disease they flatten (villous atrophy), so absorption fails.'],
    ['ent','Enterocytes','Tall columnar cells with basal nuclei forming a neat palisade, and a pink brush border on top.'],
    ['gob','Goblet cells','Clear, cup-shaped mucus cells scattered between enterocytes.'],
    ['core','Lamina propria core','Loose tissue inside each villus with capillaries, a central lacteal, plasma cells and smooth muscle strands.'],
    ['lact','Lacteal','Central lymphatic of the villus; it carries absorbed fat as chylomicrons.'],
    ['crypt','Crypts of Lieberkühn','Tubular glands between the villus bases where cells divide. Here they are cut across and lengthways.'],
    ['paneth','Paneth cells','Bright red-orange granules at the very base of the crypts: antimicrobial defensins and lysozyme.'],
    ['mm','Muscularis mucosae','Thin smooth-muscle layer under the crypts.'],
  ],
  path:[['Coeliac disease','Flattened villi, deep crypts and many lymphocytes inside the epithelium, triggered by gluten.'],['Crohn’s disease','Patchy inflammation through the whole wall, with granulomas.']],
  draw(pin){
    let s = `<rect width="1000" height="640" fill="${K.lumen}"/>`;
    const base = 400, vill = [];
    let v = '', ent = '', gob = '', core = '', lact = '';
    for (let i = 0; i < 9; i++){
      const cx = 60 + i * 110 + rr(-8, 8), h = rr(280, 340), hw = 36, top = base - h;
      vill.push([cx, top]);
      const out = `M${cx - hw} ${base} C${cx - hw} ${top + 60} ${cx - hw + 6} ${top} ${cx} ${top} C${cx + hw - 6} ${top} ${cx + hw} ${top + 60} ${cx + hw} ${base}Z`;
      v += `<path d="${out}" fill="${K.cytoL}" stroke="#e7b0c9" stroke-width="3"/>`;
      const inn = `M${cx - hw + 16} ${base} C${cx - hw + 16} ${top + 70} ${cx - 8} ${top + 18} ${cx} ${top + 18} C${cx + 8} ${top + 18} ${cx + hw - 16} ${top + 70} ${cx + hw - 16} ${base}Z`;
      core += `<path d="${inn}" fill="${K.str}"/>` + Array.from({length:10}, () => nuc(cx + rr(-12, 12), rr(top + 40, base), 3.4)).join('') + Array.from({length:6}, () => rbc(cx + rr(-14, 14), rr(top + 40, base), 2.6)).join('');
      lact += `<path d="M${cx} ${base} L${cx} ${top + 70}" stroke="#fbeef4" stroke-width="7" stroke-linecap="round"/>`;
      for (let y = top + 24; y < base; y += 9){ const w = y < top + 60 ? (y - top) / 60 * (hw - 6) : hw - 6; ent += nuc(cx - w, y, 2.2, 3.6, 0) + nuc(cx + w, y, 2.2, 3.6, 0); }
      for (let k = 0; k < 4; k++){ const y = rr(top + 60, base - 20), sd = k % 2 ? 1 : -1; gob += `<ellipse cx="${f1(cx + sd * (hw - 6))}" cy="${f1(y)}" rx="6" ry="11" fill="${K.mucus}"/>`; }
    }
    s += F('villus', v) + F('core', core) + F('lact', lact) + F('ent', ent) + F('gob', gob);
    // crypt zone
    s += `<rect x="0" y="${base}" width="1000" height="200" fill="${K.str}"/>`;
    let cr = '', pan = '';
    for (let i = 0; i < 18; i++){
      const cx = 30 + i * 56 + rr(-6, 6);
      cr += `<path d="M${cx - 18} ${base} L${cx - 18} 570 Q${cx} 590 ${cx + 18} 570 L${cx + 18} ${base}Z" fill="${K.cytoD}"/><path d="M${cx - 3} ${base} L${cx - 3} 566 L${cx + 3} 566 L${cx + 3} ${base}Z" fill="${K.lumen}"/>`;
      for (let y = base + 10; y < 560; y += 11) cr += nuc(cx - 11, y, 2.4, 3.6) + nuc(cx + 11, y, 2.4, 3.6);
      pan += [-1, 1].map(sd => `<circle cx="${cx + sd * 9}" cy="576" r="7" fill="#f07a52"/>${[0, 1, 2].map(() => `<circle cx="${f1(cx + sd * 9 + rr(-3, 3))}" cy="${f1(574 + rr(-3, 3))}" r="1.5" fill="#c43a1a"/>`).join('')}`).join('');
    }
    s += F('crypt', cr) + F('paneth', pan);
    let mm = `<rect x="0" y="596" width="1000" height="44" fill="${K.musc}"/>`; for (let i = 0; i < 26; i++) mm += nuc(rr(0, 1000), rr(602, 634), 9, 2, rr(-3, 3));
    s += F('mm', mm);
    const vv = vill[4];
    pin('villus', vill[1][0], vill[1][1] + 30); pin('ent', vv[0] - 30, base - 120); pin('gob', vill[3][0] + 30, base - 210); pin('core', vill[2][0] - 6, base - 90); pin('lact', vill[7][0], base - 110); pin('crypt', 30 + 9 * 56, 500); pin('paneth', 30 + 13 * 56 + 9, 576); pin('mm', 900, 616);
    return s;
  },
  tour:[
    {text:'This is the lining of the jejunum. The tall pink fingers are villi, reaching up into the gut lumen.', focus:['villus']},
    {text:'They are covered by enterocytes, whose nuclei line up near the base of each cell.', focus:['ent']},
    {text:'Clear goblet cells between them make mucus.', focus:['gob']},
    {text:'Below the villi are crypts, where new cells are made. Paneth cells, with bright granules, sit at the very bottom.', focus:['paneth']},
  ],
};

HISTO.liver = {
  title:'Liver', stain:'H&E', mag:'medium power', um:.8, view:'st:lobule', seed:87,
  sub:'Plates of hepatocytes radiate from a central vein, with sinusoids between them and a portal triad in the corner.',
  fig:'H&E section of liver centred on a central vein, portal triad at lower right (field ≈ 0.8 mm)',
  features:[
    ['cv','Central vein','Thin-walled vein at the centre of the lobule, collecting blood from the sinusoids.'],
    ['plates','Hepatocyte plates','Cords of large polygonal cells with round central nuclei, some with two. Plates are one or two cells thick.'],
    ['bin','Binucleate hepatocytes','About a quarter of hepatocytes have two nuclei, a sign of their capacity to regenerate.'],
    ['sin','Sinusoids','Pale channels between plates carrying mixed portal and arterial blood toward the central vein.'],
    ['kup','Kupffer cells','Macrophages lining the sinusoids, recognised by plump nuclei bulging into the channel.'],
    ['pv','Portal vein branch','The largest, thin-walled vessel of the triad, carrying blood from the gut.'],
    ['ha','Hepatic artery branch','A small vessel with a thick muscular wall.'],
    ['bd','Bile ductule','A ring of cuboidal cells around a small lumen.'],
    ['ct','Portal connective tissue','Collagen around the triad. In cirrhosis, scar bands spread out from here and link triads to each other.'],
  ],
  path:[['Fatty liver (steatosis)','Hepatocytes fill with clear fat droplets that push the nucleus aside, from alcohol or metabolic syndrome.'],['Cirrhosis','Bands of fibrous scar divide the liver into regenerating nodules, destroying the lobule architecture.']],
  draw(pin){
    let s = `<rect width="1000" height="640" fill="#f6e2ea"/>`;
    const C = [420, 300], T = [740, 470];
    let plates = '', sin = '', kup = '', bin = '';
    // hepatocytes fill the field; each is turned to face the central vein
    for (let y = -10; y < 660; y += 23) for (let x = -10 + (Math.round(y / 23) % 2) * 11; x < 1020; x += 23){
      const px = x + rr(-2, 2), py = y + rr(-2, 2), d = Math.hypot(px - C[0], py - C[1]);
      if (d < 40 || Math.hypot(px - T[0], py - T[1]) < 110) continue;
      const a = Math.atan2(py - C[1], px - C[0]) * 180 / Math.PI;
      plates += `<rect x="${f1(px - 10.5)}" y="${f1(py - 10.5)}" width="21" height="21" rx="3" transform="rotate(${f1(a)} ${f1(px)} ${f1(py)})" fill="${rnd() < .5 ? K.cyto : '#e89cbf'}" stroke="#d98bb1" stroke-width=".8"/>`;
      if (rnd() < .1){ const r = a * Math.PI / 180 + Math.PI / 2; bin += nuc(px + Math.cos(r) * 4.5, py + Math.sin(r) * 4.5, 3.4) + nuc(px - Math.cos(r) * 4.5, py - Math.sin(r) * 4.5, 3.4); }
      else plates += nuc(px + rr(-1.5, 1.5), py + rr(-1.5, 1.5), 4.4);
    }
    // sinusoids: narrow pale channels running toward the central vein, branching outward
    for (let i = 0; i < 64; i++){
      const a = i / 64 * Math.PI * 2 + rr(-.03, .03), r0 = i % 2 ? rr(120, 220) : 36, wob = rr(-.12, .12);
      const pts = [0, .25, .5, .75, 1].map(u => { const r = r0 + u * 680, aa = a + Math.sin(u * 3 + i) * .04 + wob * u; return [C[0] + Math.cos(aa) * r, C[1] + Math.sin(aa) * r]; });
      sin += `<path d="M${pts.map(p => p.map(f1).join(' ')).join('L')}" stroke="#fbf1f5" stroke-width="${f1(rr(3.5, 5))}" fill="none" stroke-linejoin="round"/>`;
      if (i % 4 === 0){ const u = rr(.1, .4); kup += nuc(pts[0][0] + (pts[1][0] - pts[0][0]) * u * 2, pts[0][1] + (pts[1][1] - pts[0][1]) * u * 2, 5.5, 2.6, a * 180 / Math.PI, '#5a3a8f'); }
    }
    s += F('sin', sin) + F('plates', plates) + F('bin', bin) + F('kup', kup);
    s += F('cv', `<circle cx="${C[0]}" cy="${C[1]}" r="30" fill="${K.lumen}" stroke="#e9b3cc" stroke-width="3"/>${rbc(C[0] - 8, C[1] + 4)}${rbc(C[0] + 6, C[1] - 6)}${nuc(C[0] + 28, C[1], 4, 1.4, 90)}`);
    s += F('ct', `<path d="${smooth(ring(T[0], T[1], 100, 90, 12, .18))}" fill="${K.coll}"/>` + Array.from({length:16}, () => fibro(T[0] + rr(-80, 80), T[1] + rr(-70, 70))).join(''));
    s += F('pv', `<path d="${smooth(ring(T[0] - 22, T[1] - 10, 42, 32, 10, .15))}" fill="${K.lumen}" stroke="#e6aec8" stroke-width="2"/>${rbc(T[0] - 30, T[1] - 4)}${rbc(T[0] - 10, T[1] - 16)}`);
    s += F('ha', vessel(T[0] + 44, T[1] - 52, 14, 6, 1));
    s += F('bd', `<circle cx="${T[0] + 30}" cy="${T[1] + 40}" r="17" fill="${K.cytoL}"/>${Array.from({length:8}, (_, k) => { const a = k / 8 * Math.PI * 2; return nuc(T[0] + 30 + Math.cos(a) * 11, T[1] + 40 + Math.sin(a) * 11, 3); }).join('')}<circle cx="${T[0] + 30}" cy="${T[1] + 40}" r="5" fill="${K.lumen}"/>`);
    pin('cv', C[0], C[1]); pin('plates', C[0] + 150, C[1] - 60);
    const bm = [...bin.matchAll(/cx="([\d.]+)" cy="([\d.]+)"/g)].map(m => [+m[1], +m[2]]); if (bm.length){ const b = near(bm, 260, 420); pin('bin', b[0], b[1]); }
    const sm = [...sin.matchAll(/L([\d.]+) ([\d.]+)/g)].map(m => [+m[1], +m[2]]); const q = near(sm, 300, 460); pin('sin', q[0], q[1]);
    const km = [...kup.matchAll(/cx="([\d.]+)" cy="([\d.]+)"/g)].map(m => [+m[1], +m[2]]); const k = near(km, 260, 170); pin('kup', k[0], k[1]);
    pin('pv', T[0] - 22, T[1] - 10); pin('ha', T[0] + 44, T[1] - 52); pin('bd', T[0] + 30, T[1] + 40); pin('ct', T[0] - 40, T[1] + 70);
    return s;
  },
  tour:[
    {text:'Liver tissue under the microscope. A central vein sits in the middle.', focus:['cv']},
    {text:'Plates of liver cells radiate out from it like spokes. Each hepatocyte has a round nucleus; some have two.', focus:['plates']},
    {text:'Pale channels between the plates are sinusoids, where blood flows toward the central vein.', focus:['sin']},
    {text:'At the lower right is a portal triad: a portal vein, a small artery and a bile duct, wrapped in connective tissue.', focus:['pv']},
  ],
};

HISTO.pancreas = {
  title:'Pancreas', stain:'H&E', mag:'medium power', um:.6, view:'st:panclobule', seed:97,
  sub:'Dark-staining acini make up most of the gland; one pale islet of Langerhans sits among them.',
  fig:'H&E section of pancreas with an islet at the centre (field ≈ 0.6 mm)',
  features:[
    ['acini','Serous acini','Clusters of pyramid-shaped cells: purple (basophilic) at the base, full of rough ER, and pink at the apex, full of zymogen granules.'],
    ['zym','Zymogen granules','Pink apical granules of inactive enzymes (trypsinogen, chymotrypsinogen, procarboxypeptidase), plus amylase and lipase.'],
    ['islet','Islet of Langerhans','A pale, round cluster of endocrine cells with a rich capillary network. Most of its cells are β cells (insulin). In type 1 diabetes, immune cells destroy them.'],
    ['icap','Islet capillaries','Fenestrated capillaries that carry insulin and glucagon away.'],
    ['duct','Intralobular duct','Small duct lined by cuboidal cells, carrying enzyme fluid from the acini.'],
    ['sept','Interlobular septum & duct','Connective tissue between lobules, carrying a larger duct, vessels and nerves.'],
  ],
  path:[['Acute pancreatitis','Enzymes digest the gland and surrounding fat (fat necrosis with chalky calcium soaps).'],['Type 1 diabetes','Lymphocytes infiltrate the islets (insulitis) and β cells disappear.']],
  draw(pin){
    let s = `<rect width="1000" height="640" fill="${K.str}"/>`;
    const I = [470, 320, 120];
    s += F('sept', `<path d="M820 -10 C800 200 860 420 830 650 L900 650 C930 420 870 200 890 -10Z" fill="${K.coll}"/>${Array.from({length:14}, () => fibro(rr(820, 890), rr(0, 640), 90)).join('')}`);
    s += F('sept', `<circle cx="855" cy="300" r="30" fill="${K.cytoL}"/>${Array.from({length:12}, (_, k) => { const a = k / 12 * Math.PI * 2; return nuc(855 + Math.cos(a) * 22, 300 + Math.sin(a) * 22, 3.2, 4, a * 180 / Math.PI + 90); }).join('')}<circle cx="855" cy="300" r="14" fill="${K.lumen}"/>`);
    let ac = '', zy = '';
    pack(170, 20, 27, [0, 0, 820, 640], [I, [855, 300, 60]], 1, 9000).forEach(([x, y, r]) => {
      ac += `<path d="${smooth(ring(x, y, r, r, 9, .14))}" fill="#a86bb8"/>`;
      zy += `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(r * .55)}" fill="#ee8fb8"/>`;
      for (let k = 0; k < 7; k++){ const a = k / 7 * Math.PI * 2; ac += nuc(x + Math.cos(a) * r * .75, y + Math.sin(a) * r * .75, 3.6); }
    });
    s += F('acini', ac) + F('zym', zy);
    let isl = `<path d="${smooth(ring(I[0], I[1], I[2], I[2] * .9, 14, .1))}" fill="#f2d3e2" stroke="#e5b7cd" stroke-width="2"/>`;
    for (let i = 0; i < 160; i++){ const a = rr(0, Math.PI * 2), r = Math.sqrt(rnd()) * (I[2] - 8); isl += nuc(I[0] + Math.cos(a) * r, I[1] + Math.sin(a) * r * .9, 3.7, 3.7, 0, '#6a4c9e'); }
    s += F('islet', isl);
    let ic = ''; for (let i = 0; i < 5; i++){ const y = I[1] - 76 + i * 38, x0 = I[0] - Math.sqrt(Math.max(0, I[2] ** 2 - (y - I[1]) ** 2)) * .85; ic += `<path d="M${f1(x0)} ${y} C${I[0] - 40} ${f1(y + rr(-24, 24))} ${I[0] + 40} ${f1(y + rr(-24, 24))} ${f1(2 * I[0] - x0)} ${f1(y + rr(-8, 8))}" stroke="#fbeff4" stroke-width="3" fill="none"/>` + rbc(I[0] + rr(-60, 60), y, 3); }
    s += F('icap', ic);
    s += F('duct', `<circle cx="180" cy="520" r="24" fill="${K.cytoL}"/>${Array.from({length:10}, (_, k) => { const a = k / 10 * Math.PI * 2; return nuc(180 + Math.cos(a) * 16, 520 + Math.sin(a) * 16, 3.2); }).join('')}<circle cx="180" cy="520" r="9" fill="${K.lumen}"/>`);
    pin('acini', 160, 140); pin('zym', 640, 520); pin('islet', I[0] - 40, I[1] + 30); pin('icap', I[0] + 40, I[1] - 40); pin('duct', 180, 520); pin('sept', 855, 300);
    return s;
  },
  tour:[
    {text:'Most of the pancreas is made of acini, small round clusters of enzyme-making cells.', focus:['acini']},
    {text:'Their bases stain purple because of protein-making machinery; their tips are pink with stored enzyme granules.', focus:['zym']},
    {text:'The pale round area in the middle is an islet of Langerhans, the hormone-making part.', focus:['islet']},
    {text:'Ducts carry the enzymes away; the larger ones run in the connective tissue between lobules.', focus:['sept']},
  ],
};

HISTO.thyroid = {
  title:'Thyroid', stain:'H&E', mag:'medium power', um:.8, view:'st:follicle', seed:107,
  sub:'Follicles of many sizes filled with pink colloid, each lined by a single layer of cuboidal cells.',
  fig:'H&E section of thyroid follicles (field ≈ 0.8 mm)',
  features:[
    ['fol','Follicles','Spheres 50–500 µm across, each a closed sac of epithelium around colloid. They are the functional units of the gland.'],
    ['col','Colloid','Pink, homogeneous store of thyroglobulin. Pale bubbles at its edge (scalloping) show active resorption.'],
    ['thy','Follicular cells','Single layer of cuboidal cells. They are tall when stimulated (Graves’ disease) and flat when inactive.'],
    ['cc','C cells','Pale cells singly or in small groups between follicles, making calcitonin.'],
    ['cap','Capillaries','Dense network between follicles.'],
  ],
  path:[['Graves’ disease','Tall, crowded follicular cells with scant, scalloped colloid; antibodies stimulate the TSH receptor.'],['Hashimoto thyroiditis','Lymphocytes with germinal centres replace follicles; surviving cells turn pink (Hürthle cells).'],['Papillary carcinoma','Clear "Orphan Annie" nuclei with grooves, papillae and psammoma bodies.']],
  draw(pin){
    let s = `<rect width="1000" height="640" fill="${K.str}"/>`;
    const fol = pack(70, 28, 96, [0, 0, 1000, 640], [], 5, 9000).sort((a, b) => b[2] - a[2]);
    let cap = '';
    for (let i = 0; i < 900; i++){ const x = rr(0, 1000), y = rr(0, 640); const d = Math.min(...fol.map(c => Math.hypot(c[0] - x, c[1] - y) - c[2])); if (d > 1 && d < 5 && rnd() < .35) cap += rbc(x, y, 2.8); }
    s += F('cap', cap);
    let th = '', col = '', fo = '';
    fol.forEach(([x, y, r]) => {
      fo += `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(r)}" fill="#e7a5c3"/>`;
      col += `<path d="${smooth(ring(x, y, r - 9, r - 9, 14, .03))}" fill="${K.colloid}"/>`;
      if (r > 60) for (let k = 0; k < 5; k++){ const a = rr(0, Math.PI * 2); col += `<circle cx="${f1(x + Math.cos(a) * (r - 13))}" cy="${f1(y + Math.sin(a) * (r - 13))}" r="${f1(rr(3, 5))}" fill="#fbe7ef"/>`; }
      const n = Math.round(r * 2 * Math.PI / 12); for (let k = 0; k < n; k++){ const a = k / n * Math.PI * 2; th += nuc(x + Math.cos(a) * (r - 4.5), y + Math.sin(a) * (r - 4.5), 3.3, 2.8, a * 180 / Math.PI); }
    });
    s += F('fol', fo) + F('col', col) + F('thy', th);
    const ccs = []; for (let i = 0; i < 300 && ccs.length < 6; i++){ const x = rr(30, 970), y = rr(30, 610); if (fol.every(c => Math.hypot(c[0] - x, c[1] - y) > c[2] + 12)) ccs.push([x, y]); }
    s += F('cc', ccs.map(([x, y]) => `<ellipse cx="${f1(x)}" cy="${f1(y)}" rx="10" ry="8" fill="#f8e8f0"/>` + nuc(x, y, 4)).join(''));
    const big = near(fol.filter(c => c[2] > 55 && c[0] > 150 && c[0] < 850 && c[1] > 150 && c[1] < 490), 500, 320) || fol[0];
    pin('fol', big[0] + big[2] * .7, big[1] - big[2] * .7); pin('col', big[0], big[1]); pin('thy', big[0] - big[2] + 4, big[1]);
    if (ccs[0]) pin('cc', ccs[0][0], ccs[0][1]);
    const cm = [...cap.matchAll(/cx="([\d.]+)" cy="([\d.]+)"/g)].map(m => [+m[1], +m[2]]); if (cm.length){ const c = near(cm, 700, 500); pin('cap', c[0], c[1]); }
    return s;
  },
  tour:[
    {text:'Thyroid tissue is made of follicles, round sacs of many sizes.', focus:['fol']},
    {text:'Each is filled with pink colloid, the store of thyroglobulin carrying the hormone.', focus:['col']},
    {text:'A single layer of follicular cells lines every follicle. Their height tells you how active the gland is.', focus:['thy']},
    {text:'Pale C cells sit between follicles and make calcitonin.', focus:['cc']},
  ],
};

HISTO.nerve = {
  title:'Peripheral nerve', stain:'H&E', mag:'medium power', um:.8, view:'st:neuron', seed:117,
  sub:'A nerve cut across: bundles (fascicles) of myelinated axons, each wrapped in perineurium, inside a fatty epineurium.',
  fig:'H&E cross-section of a peripheral nerve (field ≈ 0.8 mm)',
  features:[
    ['epi','Epineurium','Outer dense connective tissue with fat cells and blood vessels, binding the fascicles together.'],
    ['peri','Perineurium','Layers of flat cells joined by tight junctions around each fascicle: the blood–nerve barrier.'],
    ['fasc','Fascicle','A bundle of axons. Nerve repair surgery aligns fascicles.'],
    ['ax','Myelinated axons','Each appears as a dot (the axon) inside a pale ring (myelin, which partly dissolves during processing).'],
    ['schw','Schwann cell nuclei','Elongated or crescent nuclei hugging the myelin rings.'],
    ['endo','Endoneurium','Delicate tissue between individual axons, with tiny capillaries.'],
    ['ves','Vasa nervorum','Arteries and veins in the epineurium supplying the nerve. Their disease in diabetes causes neuropathy.'],
    ['fat','Adipocytes','Fat cells in the epineurium; they cushion the nerve.'],
  ],
  path:[['Diabetic neuropathy','Loss of myelinated fibres and thickened walls of the endoneurial vessels.'],['Guillain–Barré syndrome','Immune attack strips myelin (segmental demyelination), with macrophages in the endoneurium.']],
  draw(pin){
    let s = `<rect width="1000" height="640" fill="${K.coll}"/>` + stroma(1000, 640, 80);
    const fs = [[330, 300, 190], [700, 220, 130], [720, 500, 100]];
    let fat = ''; pack(20, 26, 40, [0, 0, 1000, 640], fs.map(([x, y, r]) => [x, y, r + 10]), 4).forEach(([x, y, r]) => fat += `<path d="${smooth(ring(x, y, r, r, 9, .1))}" fill="${K.lumen}" stroke="#e9b8cd" stroke-width="2"/>` + nuc(x + r - 2, y, 4, 1.4, 90));
    s += F('epi', `<rect width="1000" height="640" fill="#0000"/>`) + F('fat', fat);
    s += F('ves', vessel(560, 380, 28, 10, 3) + vessel(110, 560, 22, 3, 4));
    let peri = '', endo = '', ax = '', sch = '';
    fs.forEach(([x, y, r]) => {
      peri += `<circle cx="${x}" cy="${y}" r="${r + 7}" fill="#e690b6"/>` + Array.from({length:Math.round(r / 6)}, () => { const a = rr(0, Math.PI * 2); return nuc(x + Math.cos(a) * (r + 3.5), y + Math.sin(a) * (r + 3.5), 5, 1.4, a * 180 / Math.PI + 90); }).join('');
      endo += `<circle cx="${x}" cy="${y}" r="${r}" fill="#f3cddd"/>`;
      pack(Math.round(r * r / 70), 4, 8, [x - r, y - r, x + r, y + r], [], 1.6, 6000).filter(([px, py, pr]) => Math.hypot(px - x, py - y) + pr < r - 3).forEach(([px, py, pr]) => {
        ax += `<circle cx="${f1(px)}" cy="${f1(py)}" r="${f1(pr)}" fill="${K.myel}" stroke="#d98ab0" stroke-width="1.1"/><circle cx="${f1(px)}" cy="${f1(py)}" r="${f1(pr * .32)}" fill="#c25b8c"/>`;
        if (rnd() < .12){ const a = rr(0, Math.PI * 2); sch += nuc(px + Math.cos(a) * (pr + 1.5), py + Math.sin(a) * (pr + 1.5), 3.6, 1.4, a * 180 / Math.PI + 90); }
      });
      endo += rbc(x + r * .3, y - r * .4, 2.6) + rbc(x - r * .5, y + r * .2, 2.6);
    });
    s += F('peri', peri) + F('endo', endo) + F('ax', ax) + F('schw', sch) + F('fasc', '');
    const sm = [...sch.matchAll(/cx="([\d.]+)" cy="([\d.]+)"/g)].map(m => [+m[1], +m[2]]); const q = near(sm, 360, 260);
    pin('fasc', 700, 160); pin('peri', fs[0][0] + fs[0][2] + 4, fs[0][1]); pin('ax', 300, 320); pin('schw', q[0], q[1]); pin('endo', fs[2][0] + 30, fs[2][1] + 20); pin('ves', 560, 380);
    const fm = [...fat.matchAll(/M([\d.]+) ([\d.]+)/g)].map(m => [+m[1], +m[2]]); if (fm.length){ const f = near(fm, 120, 120); pin('fat', f[0] - 20, f[1]); }
    pin('epi', 930, 400);
    return s;
  },
  tour:[
    {text:'This nerve is cut across. Each round bundle is a fascicle, full of axons.', focus:['fasc']},
    {text:'Every little ring is one myelinated axon: a dark dot of axon inside a pale myelin sheath.', focus:['ax']},
    {text:'A sheath of flat cells, the perineurium, wraps each fascicle and forms a barrier.', focus:['peri']},
    {text:'Outside, the epineurium holds fat and the blood vessels that feed the nerve.', focus:['ves']},
  ],
};

// view → slides (first = default)
const MAP = {
  kidney:['kcortex','kmedulla'], nephron:['kcortex','kmedulla'], glomerulus:['glom','kcortex'],
  'cell:pct':['kcortex'], 'cell:pst':['kcortex'], 'cell:dct':['kcortex'], 'cell:md':['glom','kcortex'],
  'cell:tdl':['kmedulla'], 'cell:tal_thin':['kmedulla'], 'cell:tal':['kmedulla'], 'cell:principal':['kmedulla','kcortex'], 'cell:aic':['kmedulla','kcortex'], 'cell:bic':['kcortex'], 'cell:imcd':['kmedulla'],
  heart:['myo'], 'st:heartwall':['myo'], 'cell:myocyte':['myo'], 'cell:sanode':['myo'],
  'st:lungs':['bronchus','alveoli'], 'st:acinus':['alveoli'], lung:['alveoli'], 'cell:airway':['bronchus'],
  'st:stomach':['stomach'], 'st:gastricgland':['stomach'], 'cell:parietal':['stomach'],
  'st:smallint':['intestine'], 'st:villus':['intestine'], 'cell:enterocyte':['intestine'], 'cell:crypt':['intestine'],
  'st:liver':['liver'], 'st:lobule':['liver'], 'cell:hepatocyte':['liver'],
  'st:pancreas':['pancreas'], 'st:panclobule':['pancreas'], 'cell:panduct':['pancreas'], 'cell:betacell':['pancreas'],
  'st:thyroid':['thyroid'], 'st:follicle':['thyroid'], 'cell:thyrocyte':['thyroid'],
  'st:cns':['nerve'], 'st:neuron':['nerve'], neuron:['nerve'],
};
window.HISTO_MAP = MAP;

// ======================================================================
//   VIEWER
// ======================================================================
let curKey = null, curView = null, curFeat = [], curPhoto = null;
const LIC = {'CC0':'https://creativecommons.org/publicdomain/zero/1.0/', 'Public domain':'https://creativecommons.org/publicdomain/mark/1.0/', 'CC BY 2.0':'https://creativecommons.org/licenses/by/2.0/', 'CC BY 4.0':'https://creativecommons.org/licenses/by/4.0/', 'CC BY-SA 2.0':'https://creativecommons.org/licenses/by-sa/2.0/', 'CC BY-SA 3.0':'https://creativecommons.org/licenses/by-sa/3.0/', 'CC BY-SA 4.0':'https://creativecommons.org/licenses/by-sa/4.0/'};
let HM = null;
function hmode(){ if (HM) return HM; try { return localStorage.getItem('corpus.hmode') || 'photo'; } catch(_){ return 'photo'; } }
// photo for this slide, if one exists and the reader hasn't chosen the drawing
function photoFor(key){ const P = (window.HISTO_PHOTO || {})[key], H = HISTO[key]; return P && (!H.draw || hmode() === 'photo') ? P : null; }
function credit(P, long){ const [file, who, lic] = P.credit, page = 'https://commons.wikimedia.org/wiki/File:' + encodeURIComponent(file.replace(/ /g, '_'));
  return long ? `Photo: <a href="${page}" target="_blank" rel="noopener">${esc(file)}</a> by ${esc(who)}, ${LIC[lic] ? `<a href="${LIC[lic]}" target="_blank" rel="noopener">${esc(lic)}</a>` : esc(lic)}, via Wikimedia Commons. Cropped and resized for Corpus${/SA/.test(lic) ? '; this version is shared under the same licence' : ''}.`
    : `Real micrograph · <a href="${page}" target="_blank" rel="noopener">${esc(who.length > 34 ? who.split(',')[0] + ' et al.' : who)} · ${esc(lic)}</a>`; }
function render(key){
  const H = HISTO[key]; K = H.pas ? PAS : HE; seed = H.seed;
  const pins = {};
  if (!H.draw) return {art:'', pins};
  const art = H.draw((id, x, y) => { if (!pins[id]) pins[id] = [Math.max(26, Math.min(974, x)), Math.max(26, Math.min(614, y))]; });
  return {art, pins};
}
function mount(stage, viewId, api, slideKey){
  const list = MAP[viewId] || [];
  const key = list.includes(slideKey) ? slideKey : (slideKey && HISTO[slideKey] ? slideKey : list[0]);
  curKey = key; curView = viewId;
  const H = HISTO[key], P = curPhoto = photoFor(key);
  const FH = P ? Math.round(1000 * P.h / P.w) : 640, MINW = P ? 280 : 160;
  let {art, pins} = P ? {art:'', pins:{}} : render(key);
  const feats = curFeat = P ? [...H.features.filter(f => P.pins[f[0]]), ...(P.extra || [])] : H.features;
  if (P){
    Object.entries(P.pins).forEach(([id, [x, y]]) => pins[id] = [Math.max(26, Math.min(974, x)), Math.max(26, Math.min(FH - 26, y))]);
    // invisible hit areas over each structure (largest first, so small ones stay clickable)
    art = `<image href="${P.src}" width="1000" height="${FH}" preserveAspectRatio="none"/>` + Object.entries(P.pins).filter(([, p]) => p[2]).sort((a, b) => b[1][2] - a[1][2]).map(([id, [x, y, r]]) => `<circle class="hreg" data-f="${id}" cx="${x}" cy="${y}" r="${r}"/>`).join('');
  }
  const FE = {}; feats.forEach(([id, label, desc], i) => FE[id] = {id, label, desc, n: i + 1});
  const tour = P ? (P.tour || H.tour.filter(s => (s.focus || []).every(id => pins[id]))) : H.tour;
  let showLabels = true; try { showLabels = localStorage.getItem('corpus.hlabels') !== '0'; } catch(_){}
  const wrap = document.createElement('div'); wrap.className = 'view histo';
  wrap.innerHTML = `<div class="slide"><svg viewBox="0 0 1000 ${FH}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="${esc(H.fig)}">
      <defs><filter id="hTex" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="1" seed="4"/><feColorMatrix values="0 0 0 0 .55  0 0 0 0 .25  0 0 0 0 .45  0 0 0 .09 0"/></filter>
      <radialGradient id="hVig" cx=".5" cy=".5" r=".75"><stop offset=".7" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#3a1030" stop-opacity=".18"/></radialGradient></defs>
      <clipPath id="hClip"><rect width="1000" height="${FH}"/></clipPath><g class="hart" clip-path="url(#hClip)">${art}</g>${P ? '' : '<rect width="1000" height="640" filter="url(#hTex)" pointer-events="none"/><rect width="1000" height="640" fill="url(#hVig)" pointer-events="none"/>'}
      <g class="hpins"></g></svg></div>
    <div class="hbar"><span class="stain">${esc(P && P.stain || H.stain)} · ${esc(P && P.mag || H.mag)}</span><span class="note">${P ? credit(P) : 'Drawn illustration of the typical appearance, not a photograph'}</span></div>
    <div class="hzoom"><button type="button" data-z="in" aria-label="Zoom in">+</button><button type="button" data-z="out" aria-label="Zoom out">−</button><button type="button" data-z="reset" aria-label="Reset view">⟲</button></div>
    <div class="hscale"><i></i><span></span></div>`;
  stage.appendChild(wrap);
  const svg = wrap.querySelector('svg'), pinsG = svg.querySelector('.hpins');
  // pins: numbered markers with name tags, kept the same on-screen size at any zoom
  pinsG.innerHTML = feats.map(([id, label], i) => { const p = pins[id]; if (!p) return ''; const right = p[0] < 760; const short = label.replace(/\s*\(.*?\)/g, '');
    return `<g class="hpin" data-f="${id}" data-x="${p[0]}" data-y="${p[1]}" tabindex="0" role="button" aria-label="${i + 1}. ${esc(label)}"><g class="pk"><circle r="12" class="pc"/><text y="4.5" text-anchor="middle" class="pn">${i + 1}</text>
      <g class="ptag" transform="translate(${right ? 18 : -18} 0)"><rect x="${right ? 0 : -(short.length * 7 + 16)}" y="-12" width="${short.length * 7 + 16}" height="24" rx="12"/><text x="${right ? 8 : -8}" y="4.5" text-anchor="${right ? 'start' : 'end'}">${esc(short)}</text></g></g></g>`; }).join('');
  pinsG.classList.toggle('nolab', !showLabels);
  // pan & zoom
  const vb = {x:0, y:0, w:1000, h:FH}; let anim = 0;
  const clamp = () => { vb.w = Math.max(MINW, Math.min(1000, vb.w)); vb.h = vb.w * FH / 1000; vb.x = Math.max(0, Math.min(1000 - vb.w, vb.x)); vb.y = Math.max(0, Math.min(FH - vb.h, vb.y)); };
  function apply(){
    clamp(); svg.setAttribute('viewBox', `${f1(vb.x)} ${f1(vb.y)} ${f1(vb.w)} ${f1(vb.h)}`);
    const r = svg.getBoundingClientRect(), k = r.width ? Math.max(vb.w / r.width, vb.h / r.height) : vb.w / 1000; // svg units per screen pixel, so pins keep their size
    pinsG.querySelectorAll('.hpin').forEach(g => g.firstElementChild.setAttribute('transform', `translate(${g.dataset.x} ${g.dataset.y}) scale(${f1(k * 1.05)})`));
    if (P){ wrap.querySelector('.hscale span').textContent = `zoom ${f1(1000 / vb.w)}×`; return; }
    // scale bar: choose a round number of micrometres about 110 screen pixels long
    const pxPerUnit = Math.min(r.width / vb.w, r.height / vb.h) || 1, umPerPx = H.um / pxPerUnit;
    const nice = [5, 10, 20, 25, 50, 100, 200, 250, 500].find(v => v / umPerPx > 70) || 500;
    wrap.querySelector('.hscale i').style.width = f1(nice / umPerPx) + 'px';
    wrap.querySelector('.hscale span').textContent = `${nice} µm · zoom ${f1(1000 / vb.w)}×`;
  }
  function zoomAt(f, cx = vb.x + vb.w / 2, cy = vb.y + vb.h / 2){ const nw = Math.max(MINW, Math.min(1000, vb.w * f)); vb.x = cx - (cx - vb.x) * nw / vb.w; vb.y = cy - (cy - vb.y) * nw / vb.w; vb.w = nw; apply(); }
  function flyTo(x, y, w){ cancelAnimationFrame(anim); const a = {...vb}, b = {w, x: x - w / 2, y: y - w * FH / 2000}, t0 = performance.now();
    const step = now => { const u = Math.min(1, (now - t0) / 600), e = u < .5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2; vb.w = a.w + (b.w - a.w) * e; vb.x = a.x + (b.x - a.x) * e; vb.y = a.y + (b.y - a.y) * e; apply(); if (u < 1) anim = requestAnimationFrame(step); }; anim = requestAnimationFrame(step); }
  const toSvg = e => { const r = svg.getBoundingClientRect(), s = Math.max(vb.w / r.width, vb.h / r.height); const ox = (r.width - vb.w / s) / 2, oy = (r.height - vb.h / s) / 2; return [vb.x + (e.clientX - r.left - ox) * s, vb.y + (e.clientY - r.top - oy) * s]; };
  svg.addEventListener('wheel', e => { e.preventDefault(); const [x, y] = toSvg(e); zoomAt(Math.exp(e.deltaY * .0015), x, y); }, {passive:false});
  let drag = null, moved = false; const ptrs = new Map();
  svg.addEventListener('pointerdown', e => { ptrs.set(e.pointerId, [e.clientX, e.clientY]); if (ptrs.size === 1){ drag = {x:e.clientX, y:e.clientY, vx:vb.x, vy:vb.y}; moved = false; } else drag = {pinch: dist(), w: vb.w}; });
  const dist = () => { const p = [...ptrs.values()]; return p.length > 1 ? Math.hypot(p[0][0] - p[1][0], p[0][1] - p[1][1]) : 0; };
  svg.addEventListener('pointermove', e => { if (!ptrs.has(e.pointerId)) { hover(e); return; } ptrs.set(e.pointerId, [e.clientX, e.clientY]); if (!drag) return;
    if (drag.pinch){ const d = dist(); if (d) { vb.w = drag.w * drag.pinch / d; const c = vb.x + vb.w / 2; apply(); } moved = true; return; }
    const r = svg.getBoundingClientRect(), s = Math.max(vb.w / r.width, vb.h / r.height), dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (Math.abs(dx) + Math.abs(dy) > 4){ moved = true; svg.setPointerCapture(e.pointerId); svg.classList.add('grab'); }
    if (moved){ vb.x = drag.vx - dx * s; vb.y = drag.vy - dy * s; apply(); } });
  const up = e => { ptrs.delete(e.pointerId); if (!ptrs.size){ drag = null; svg.classList.remove('grab'); } };
  svg.addEventListener('pointerup', up); svg.addEventListener('pointercancel', up);
  wrap.querySelector('.hzoom').addEventListener('click', e => { const b = e.target.closest('[data-z]'); if (!b) return; if (b.dataset.z === 'reset'){ flyTo(500, FH / 2, 1000); } else zoomAt(b.dataset.z === 'in' ? .7 : 1.4); });
  // selection
  const fAt = e => { const g = e.target.closest('[data-f]'); return g && FE[g.dataset.f] ? g.dataset.f : null; };
  let quiz = null, sel = null;
  function highlight(id){ pinsG.querySelectorAll('.hpin').forEach(g => { g.classList.toggle('on', g.dataset.f === id); g.classList.toggle('dim', !!id && g.dataset.f !== id); }); svg.querySelectorAll('.hart [data-f]').forEach(g => g.classList.toggle('hl', g.dataset.f === id)); }
  const card = f => ({kicker:`${H.title} · structure ${f.n} of ${feats.length}`, title:f.label, html:`<p>${f.desc}</p><div class="go"><button class="btn ghost" data-go="${viewId}" data-mode="diagram">See the diagram →</button></div>`});
  function select(id, fly){ const f = FE[id]; if (!f) return; sel = id; highlight(id); api.select(card(f)); if (fly && pins[id]) flyTo(pins[id][0], pins[id][1], 520); }
  svg.addEventListener('click', e => { if (moved) return; const id = fAt(e); if (quiz){ if (id) answer(id); return; } if (id) select(id); else { highlight(null); } });
  svg.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && fAt(e)){ e.preventDefault(); select(fAt(e), true); } });
  function hover(e){ const id = fAt(e); if (!id || quiz){ api.tip(null); return; } api.tip(e, `${FE[id].n}. ${FE[id].label}`, 'Click for details'); }
  svg.addEventListener('mouseleave', () => api.tip(null));
  function ask(){ const ids = Object.keys(FE).filter(k => pins[k]); const t = ids[Math.floor(Math.random() * ids.length)]; quiz = Object.assign(quiz || {n:0, score:0}, {t}); pinsG.style.display = 'none'; highlight(null);
    api.select({kicker:'Slide quiz', title:`Click the ${FE[t].label.replace(/\s*\(.*?\)/g, '').toLowerCase()}`, html:`<p class="empty">Labels are hidden. Zoom and pan as you need. Score ${quiz.score} / ${quiz.n}</p><div class="go"><button class="btn ghost" data-act="stop">End quiz</button></div>`, onAct: () => endQuiz()}); }
  function answer(id){ const ok = id === quiz.t; quiz.n++; if (ok) quiz.score++; pinsG.style.display = ''; highlight(quiz.t);
    api.select({kicker:'Slide quiz', title: ok ? 'Correct' : `That was the ${FE[id].label.replace(/\s*\(.*?\)/g, '').toLowerCase()}`, html:`<p>${ok ? '' : `The ${FE[quiz.t].label.toLowerCase()} is marked now. `}${FE[quiz.t].desc}</p><p class="empty">Score ${quiz.score} / ${quiz.n}</p><div class="go"><button class="btn" data-act="next">Next question</button><button class="btn ghost" data-act="stop">End quiz</button></div>`, onAct: a => a === 'next' ? ask() : endQuiz()}); }
  function endQuiz(){ quiz = null; pinsG.style.display = ''; highlight(null); api.select(null); }
  const ro = new ResizeObserver(() => apply()); ro.observe(wrap);
  apply();
  if (P) wrap.querySelector('.hscale i').style.display = 'none';
  return {
    tour,
    destroy(){ ro.disconnect(); cancelAnimationFrame(anim); wrap.remove(); api.tip(null); },
    focus(ids){ const id = ids && ids[0]; if (id && FE[id]){ highlight(id); if (pins[id]) flyTo(pins[id][0], pins[id][1], 560); } else { highlight(null); flyTo(500, FH / 2, 1000); } },
    selectById(id){ select(id, true); },
    setLabels(v){ showLabels = v; pinsG.classList.toggle('nolab', !v); },
    quiz: ask,
  };
}
window.HistoUI = {
  slidesFor: id => MAP[id] || [],
  mount(stage, viewId, api, slide){ const inst = mount(stage, viewId, api, slide); window.HistoUI._inst = inst; return inst; },
  meta(){ const H = HISTO[curKey], P = curPhoto; return {kicker:`${P && P.stain || H.stain} · ${P && P.mag || H.mag}`, title:H.title, sub:P && P.sub || H.sub, fig:P ? P.fig : H.fig}; },
  tour(){ return HistoUI._inst ? HistoUI._inst.tour : HISTO[curKey].tour; },
  figKey(SW){ const H = HISTO[curKey], P = curPhoto;
    const pin = [`<svg viewBox="0 0 30 22"><circle cx="15" cy="11" r="9" fill="var(--hema)"/><text x="15" y="15" font-size="11" text-anchor="middle" fill="#fff" font-weight="700">1</text></svg>`, '<b>Numbered pins</b> mark each structure. Click a pin, or the tissue around it, for details.'];
    if (P) return [...(P.key || []).map(([c, t]) => [SW.sq(c), t]), pin, [SW.hand, '<b>Scroll or pinch</b> to zoom, <b>drag</b> to move around.']];
    return [
    [SW.dot('#4a2b7c'), H.pas ? '<b>Dark blue dots</b> are nuclei (haematoxylin counterstain).' : '<b>Purple dots</b> are cell nuclei. Haematoxylin stains DNA and RNA purple-blue.'],
    [SW.sq('#e48fb6'), H.pas ? '<b>Magenta lines</b> are basement membranes and other sugar-rich material (PAS-positive).' : '<b>Pink</b> is cytoplasm, muscle and collagen. Eosin stains proteins pink.'],
    [SW.sq('#fdf8fa'), '<b>White</b> spaces are empty in life or lost in processing: lumens, air, fat.'],
    [SW.dot('#e23e55'), '<b>Small red discs</b> are red blood cells, which mark the blood vessels.'],
    [`<svg viewBox="0 0 30 22"><circle cx="15" cy="11" r="9" fill="var(--hema)"/><text x="15" y="15" font-size="11" text-anchor="middle" fill="#fff" font-weight="700">1</text></svg>`, '<b>Numbered pins</b> mark each structure. Click a pin or the tissue itself for details.'],
    [SW.hand, '<b>Scroll or pinch</b> to zoom, <b>drag</b> to move around. The scale bar updates as you zoom.'],
  ]; },
  controls(el){
    const H = HISTO[curKey], P = curPhoto, list = MAP[curView] || [], inst = HistoUI._inst, both = (window.HISTO_PHOTO || {})[curKey] && H.draw;
    let lab = true; try { lab = localStorage.getItem('corpus.hlabels') !== '0'; } catch(_){}
    el.innerHTML = (list.length > 1 ? `<h3>Slides for this level</h3><div class="mods">${list.map(k => `<button class="mod" data-kind="state" data-slide="${k}" aria-pressed="${k === curKey}">${esc(HISTO[k].title)}</button>`).join('')}</div>` : '') +
      `<h3>Structures on this slide</h3><ol class="hlist">${curFeat.map(([id, label]) => `<li><button type="button" data-feat="${id}">${esc(label)}</button></li>`).join('')}</ol>
      <h3>Display</h3>${both ? `<div class="seg2" role="group" aria-label="Slide image" style="margin-bottom:10px"><button type="button" data-hm="photo" aria-pressed="${!!P}">Photo</button><button type="button" data-hm="drawing" aria-pressed="${!P}">Drawing</button></div><p class="empty" style="margin:0 0 10px">${P ? 'The drawing is a simplified guide with every structure in one field.' : 'Switch to the photo to see a real section.'}</p>` : ''}<label class="tog"><input type="checkbox" id="hLab" ${lab ? 'checked' : ''}> Show structure names next to the numbers</label>
      <h3>Test yourself</h3><button class="btn ghost" id="hQuiz">Quiz: find the structure</button>
      <h3>When it goes wrong</h3><div class="moddesc">${(H.path || []).map(([t, d]) => `<div data-kind="disease"><b>${esc(t)}.</b> ${esc(d)}</div>`).join('')}</div>
      <p class="empty" style="margin-top:14px">${P ? credit(P, true) : 'This slide is drawn by the app to show the typical appearance and proportions. Real sections vary in stain intensity and plane of cut.'}</p>`;
    el.querySelectorAll('[data-hm]').forEach(b => b.onclick = () => { HM = b.dataset.hm; try { localStorage.setItem('corpus.hmode', HM); } catch(_){} CorpusApp.mount(curView, 'histo', {slide: curKey}); });
    el.querySelectorAll('[data-slide]').forEach(b => b.onclick = () => CorpusApp.mount(curView, 'histo', {slide: b.dataset.slide}));
    el.querySelectorAll('[data-feat]').forEach(b => b.onclick = () => inst.selectById(b.dataset.feat));
    el.querySelector('#hLab').onchange = e => { try { localStorage.setItem('corpus.hlabels', e.target.checked ? '1' : '0'); } catch(_){} inst.setLabels(e.target.checked); };
    el.querySelector('#hQuiz').onclick = () => inst.quiz();
  },
};
})();
