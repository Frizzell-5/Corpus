// Organ- and tissue-level structure views: one data-driven engine draws each level, labels every part with
// a leader line, and links each part to the next zoom level. LADDER defines the zoom chain for the whole app.
(function(){
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

// ---------- zoom ladder: view → [parent view, organ to highlight in the 3D body] ----------
window.LADDER = {
  kidney:['body','kidney'], nephron:['kidney'], glomerulus:['nephron'],
  heart:['body','heart'], 'st:heartwall':['heart'], 'cell:myocyte':['st:heartwall'], 'cell:sanode':['st:heartwall'],
  'st:lungs':['body','lungs'], 'st:acinus':['st:lungs'], lung:['st:acinus'], 'cell:airway':['st:lungs'],
  'st:stomach':['body','stomach'], 'st:gastricgland':['st:stomach'], 'cell:parietal':['st:gastricgland'],
  'st:smallint':['body','smallint'], 'st:villus':['st:smallint'], 'cell:enterocyte':['st:villus'], 'cell:crypt':['st:villus'],
  'st:liver':['body','liver'], 'st:lobule':['st:liver'], 'cell:hepatocyte':['st:lobule'],
  'st:pancreas':['body','pancreas'], 'st:panclobule':['st:pancreas'], 'cell:panduct':['st:panclobule'], 'cell:betacell':['st:panclobule'],
  'st:thyroid':['body','thyroid'], 'st:follicle':['st:thyroid'], 'cell:thyrocyte':['st:follicle'],
  'st:cns':['body','brain'], 'st:neuron':['st:cns'], neuron:['st:neuron'],
};
['pct','pst','tdl','tal_thin','tal','md','dct','principal','aic','bic','imcd'].forEach(c => LADDER['cell:' + c] = ['nephron']);
window.ladderDepth = id => { let d = 0; while (id && LADDER[id] && d < 12){ id = LADDER[id][0]; d++; } return d; };

// ---------- drawing helpers ----------
let seed = 1;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const f1 = n => n.toFixed(1);
// smooth closed curve through points (Catmull-Rom → cubic Bézier)
function smooth(pts, closed = true){
  const n = pts.length, P = i => pts[closed ? (i + n) % n : Math.max(0, Math.min(n - 1, i))];
  let d = `M${f1(pts[0][0])} ${f1(pts[0][1])}`;
  for (let i = 0; i < (closed ? n : n - 1); i++){
    const p0 = P(i - 1), p1 = P(i), p2 = P(i + 1), p3 = P(i + 2);
    d += `C${f1(p1[0] + (p2[0] - p0[0]) / 6)} ${f1(p1[1] + (p2[1] - p0[1]) / 6)} ${f1(p2[0] - (p3[0] - p1[0]) / 6)} ${f1(p2[1] - (p3[1] - p1[1]) / 6)} ${f1(p2[0])} ${f1(p2[1])}`;
  }
  return d + (closed ? 'Z' : '');
}
// ring of n points around an ellipse, with jitter
const ring = (cx, cy, rx, ry, n, j = 0, a0 = 0) => Array.from({length:n}, (_, i) => { const a = a0 + i / n * Math.PI * 2, k = 1 + (rnd() - .5) * j; return [cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]; });
const lin = (id, stops, x1 = 0, y1 = 0, x2 = 0, y2 = 1) => `<linearGradient id="${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${stops.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}" ${a != null ? `stop-opacity="${a}"` : ''}/>`).join('')}</linearGradient>`;
const rad = (id, stops, cx = .4, cy = .35, r = .75) => `<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${r}">${stops.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}" ${a != null ? `stop-opacity="${a}"` : ''}/>`).join('')}</radialGradient>`;
const hot = (id, inner) => `<g class="hot" data-p="${id}">${inner}</g>`;
// a polygonal epithelial cell wedge between two radii of a circle (for acini, follicles, glands)
function wedgeCells(cx, cy, r0, r1, n, fill, nuc, a0 = 0, a1 = Math.PI * 2, part = null, nucAt = .6){
  let s = '';
  for (let i = 0; i < n; i++){
    const a = a0 + (a1 - a0) * i / n, b = a0 + (a1 - a0) * (i + 1) / n, m = (a + b) / 2;
    const P = (r, t) => [cx + Math.cos(t) * r, cy + Math.sin(t) * r];
    const p = [P(r0, a), P(r1, a), P(r1, b), P(r0, b)];
    const g = `<path d="M${p.map(q => f1(q[0]) + ' ' + f1(q[1])).join('L')}Z" fill="${fill}" stroke="#0002" stroke-width="1"/>` +
      (nuc ? `<ellipse cx="${f1(P(r0 + (r1 - r0) * nucAt, m)[0])}" cy="${f1(P(r0 + (r1 - r0) * nucAt, m)[1])}" rx="${f1(Math.max(3, (r1 - r0) * .17))}" ry="${f1(Math.max(3, (r1 - r0) * .17))}" fill="${nuc}"/>` : '');
    s += part ? hot(part, g) : g;
  }
  return s;
}
const RBC = (x, y, s = 1, v = false) => `<ellipse cx="${f1(x)}" cy="${f1(y)}" rx="${7 * s}" ry="${4.4 * s}" fill="${v ? '#7d5aa8' : '#c9343e'}" stroke="#0003" stroke-width=".6"/>`;

// shared palette (tissue colours that read on both themes)
const C = {
  muc:'#e7a3a8', muc2:'#d27f88', sub:'#f3d2c4', msc:'#c25a5a', msc2:'#a8464a', ser:'#f2e2d0', fat:'#f0d58c',
  art:'#d63c3c', vein:'#4062c4', lymph:'#9ad0a8', bile:'#7fae3a', nerve:'#f0c24b', liver:'#9c4a3a', liver2:'#7f3a2d',
  panc:'#e8c08a', panc2:'#c99a5f', thy:'#b9473f', colloid:'#f0a7b8', cart:'#bcd3e0', lungp:'#f0b5b9', lungd:'#d98f96',
  grey:'#8f7c7a', white:'#f1e9dc', myel:'#f4efe2', cyto:'#f6d8d4', nuc:'#5b4a9e'
};

// ======================================================================
//   STRUCTURE DEFINITIONS
//   parts: [id, name, desc, {next, facts, lab:[labelX, labelY], at:[anchorX, anchorY]}]
// ======================================================================
const S = window.STRUCT = {};

// ---------------------------------------------------------------- STOMACH
S.stomach = {
  title:'Stomach', kicker:'Level 2 · Organ', sub:'The regions of the stomach and the layers of its wall. Zoom into the wall to see the acid-making glands.',
  fig:'Stomach opened from the front, with a slice of the wall enlarged (right)', organ:'stomach',
  draw(){
    seed = 11;
    const out = [[300,120],[350,96],[420,104],[470,150],[540,170],[610,210],[650,290],[660,380],[640,450],[590,505],[520,530],[460,520],[420,480],[390,420],[350,380],[300,360],[255,330],[230,270],[240,190],[262,140]];
    let s = `<defs>${rad('stG',[[0,'#f3b6a8'],[.6,'#e08f84'],[1,'#b8605c']],.45,.4,.8)}${lin('stIn',[[0,'#f7c9c0'],[1,'#e8a49c']])}${lin('stWall',[[0,C.muc],[.3,C.muc2],[.32,C.sub],[.55,C.sub],[.57,C.msc],[.92,C.msc2],[.94,C.ser],[1,C.ser]],0,0,1,0)}</defs>`;
    // oesophagus & duodenum
    s += hot('oeso', `<path d="M318 20 C318 60 312 90 304 124" stroke="#c97a6e" stroke-width="44" fill="none" stroke-linecap="round"/><path d="M318 20 C318 60 312 90 304 124" stroke="#e9a497" stroke-width="30" fill="none" stroke-linecap="round"/>`);
    s += hot('duod', `<path d="M420 492 C380 520 330 540 290 560 C250 580 250 630 290 640" stroke="#d99a6a" stroke-width="40" fill="none" stroke-linecap="round"/><path d="M420 492 C380 520 330 540 290 560 C250 580 250 630 290 640" stroke="#f0bd8c" stroke-width="26" fill="none" stroke-linecap="round"/>`);
    // outer stomach + inner mucosa (opened)
    s += `<path d="${smooth(out)}" fill="url(#stG)" stroke="#9b4f4c" stroke-width="3" filter="url(#organ)"/>`;
    const inner = out.map(([x, y]) => [450 + (x - 450) * .9, 330 + (y - 330) * .9]);
    s += `<path d="${smooth(inner)}" fill="url(#stIn)" stroke="#c77f7a" stroke-width="2"/>`;
    // region hotspots (inside clip of the inner shape)
    s += `<clipPath id="stClip"><path d="${smooth(inner)}"/></clipPath><g clip-path="url(#stClip)">`;
    s += hot('fundus', `<path d="M200 60 L470 60 L420 170 L250 220 Z" fill="#f4c7bd" opacity=".9"/>`);
    s += hot('cardia', `<circle cx="318" cy="150" r="34" fill="#f8d5c9"/>`);
    s += hot('body', `<path d="M250 220 L420 170 L620 230 L660 360 L470 420 L330 380 Z" fill="#efb0a6" opacity=".55"/>`);
    s += hot('antrum', `<path d="M470 420 L660 360 L680 560 L430 560 Z" fill="#eaa69a" opacity=".7"/>`);
    // rugae
    for (let i = 0; i < 9; i++){ const y0 = 200 + i * 26; s += `<path d="M${270 + i * 14} ${y0} C${360 + i * 6} ${y0 - 18 + rnd() * 10} ${470} ${y0 + 20} ${580 - i * 6} ${y0 + 6 + i * 8}" stroke="#d68b86" stroke-width="5" fill="none" stroke-linecap="round" opacity=".85" pointer-events="none"/>`; }
    s += `</g>`;
    s += hot('pylorus', `<ellipse cx="436" cy="488" rx="20" ry="26" fill="#b85e58" transform="rotate(-38 436 488)"/><ellipse cx="436" cy="488" rx="8" ry="12" fill="#f7c9c0" transform="rotate(-38 436 488)"/>`);
    s += hot('lesser', `<path d="M300 122 C300 210 330 330 420 395" stroke="#0000" stroke-width="18" fill="none"/>`);
    s += hot('greater', `<path d="M470 150 C600 190 670 300 650 420" stroke="#0000" stroke-width="18" fill="none"/>`);
    // wall magnifier block
    s += `<circle cx="635" cy="300" r="20" fill="none" stroke="var(--fg)" stroke-width="2.5" stroke-dasharray="4 3" pointer-events="none"/><path d="M655 300 L700 160 M655 300 L700 520" stroke="var(--muted)" stroke-width="1.3" stroke-dasharray="4 3" pointer-events="none"/>`;
    const bx = 700, by = 120, bw = 190, bh = 420;
    const lay = [['mucosa',C.muc,.22],['submucosa',C.sub,.2],['muscularis',C.msc,.42],['serosa',C.ser,.06]];
    let y = by;
    lay.forEach(([id, col, h]) => { const hh = bh * h; s += hot(id, `<rect x="${bx}" y="${y}" width="${bw}" height="${hh}" fill="${col}" stroke="#0002"/>`); y += hh; });
    // glands in mucosa
    for (let i = 0; i < 9; i++){ const gx = bx + 12 + i * 21.5; s += hot('glands', `<path d="M${gx} ${by} L${gx} ${by + bh * .2} " stroke="#b3576a" stroke-width="9" stroke-linecap="round"/><path d="M${gx} ${by} L${gx} ${by + bh * .19}" stroke="#f7d2d6" stroke-width="3"/>`); }
    // muscle fibre directions
    for (let i = 0; i < 8; i++) s += `<line x1="${bx + 6}" y1="${by + bh * .44 + i * 7}" x2="${bx + bw - 6}" y2="${by + bh * .44 + i * 7}" stroke="${C.msc2}" stroke-width="2" pointer-events="none"/>`;
    for (let i = 0; i < 12; i++) s += `<ellipse cx="${bx + 10 + i * 16.5}" cy="${by + bh * .76}" rx="6" ry="13" fill="${C.msc2}" pointer-events="none"/>`;
    // vessels in submucosa
    s += `<circle cx="${bx + 50}" cy="${by + bh * .32}" r="7" fill="${C.art}"/><circle cx="${bx + 70}" cy="${by + bh * .33}" r="9" fill="${C.vein}"/><circle cx="${bx + 140}" cy="${by + bh * .31}" r="6" fill="${C.art}"/>`;
    s += `<rect x="${bx}" y="${by}" width="${bw}" height="${bh}" fill="none" stroke="var(--fg)" stroke-width="2" rx="2" pointer-events="none"/>`;
    s += `<text x="${bx + bw / 2}" y="${by - 14}" text-anchor="middle" class="lbl-h">Stomach wall (enlarged)</text>`;
    return s;
  },
  flows:[{d:'M318 30 C318 60 312 90 304 124 C360 220 420 330 436 488 C380 520 330 540 290 560 C250 580 250 630 290 640', n:6, r:5, c:'#e9c46a', speed:.035}],
  parts:[
    ['oeso','Oesophagus','Delivers swallowed food. The lower oesophageal sphincter keeps acid out; when it is weak, acid reflux causes heartburn (GORD).',{lab:[200,40],at:[316,50]}],
    ['cardia','Cardia','Small zone around the entry of the oesophagus. Its glands make mostly mucus.',{lab:[160,140],at:[300,150]}],
    ['fundus','Fundus','Dome above the oesophageal opening. Its glands are the same acid-making (oxyntic) glands as the body. Swallowed air collects here (the gastric bubble on an X-ray).',{lab:[150,92],at:[285,170]}],
    ['body','Body (corpus)','The largest part, packed with oxyntic glands full of parietal cells (acid, intrinsic factor) and chief cells (pepsinogen). It stores food and mixes it with gastric juice.',{lab:[150,300],at:[330,300],next:'st:gastricgland'}],
    ['antrum','Pyloric antrum','Lower part that grinds food into chyme with strong contractions. Its glands contain G cells that release gastrin, which stimulates acid secretion in the body.',{lab:[560,600],at:[560,470]}],
    ['pylorus','Pyloric sphincter','Thick ring of smooth muscle that lets only small particles (< 2 mm) through to the duodenum. Hypertrophic pyloric stenosis in babies causes projectile vomiting.',{lab:[150,470],at:[420,488]}],
    ['duod','Duodenum','First part of the small intestine. Acid arriving here triggers secretin, which makes the pancreas release bicarbonate to neutralise it.',{lab:[150,600],at:[270,600]}],
    ['lesser','Lesser curvature','Short concave right border. The left and right gastric arteries run along it. A common site for gastric ulcers.',{lab:[150,380],at:[352,330]}],
    ['greater','Greater curvature','Long convex left border; the gastroepiploic arteries and the greater omentum hang from it.',{lab:[700,600],at:[652,410]}],
    ['mucosa','Mucosa','Inner layer: surface mucous cells and millions of gastric pits that open into tubular glands. Zoom in to see the cells of one gland.',{lab:[700,64],at:[780,150],next:'st:gastricgland'}],
    ['glands','Gastric glands','About 35 million tubular glands, 3–7 opening into each gastric pit. They make ≈ 2 litres of gastric juice per day.',{lab:[915,100],at:[880,140],next:'st:gastricgland'}],
    ['submucosa','Submucosa','Loose connective tissue with larger blood vessels, lymphatics and Meissner’s nerve plexus.',{lab:[915,230],at:[880,240]}],
    ['muscularis','Muscularis externa','Three smooth-muscle layers (inner oblique, middle circular, outer longitudinal), found only in the stomach. They churn food. Auerbach’s myenteric plexus lies between them.',{lab:[915,390],at:[880,390]}],
    ['serosa','Serosa','Thin outer peritoneal covering.',{lab:[915,560],at:[880,535]}],
  ],
  tour:[
    {text:'This is the stomach, cut open from the front. Food enters from the oesophagus at the top left and leaves through the pylorus into the duodenum.', focus:['oeso']},
    {text:'The body of the stomach is the biggest region. Its lining is folded into ridges called rugae, which flatten out as the stomach fills.', focus:['body']},
    {text:'The antrum at the bottom grinds food into a thick liquid called chyme, and the pyloric sphincter lets it out a little at a time.', focus:['antrum']},
    {text:'On the right, a slice of the wall is enlarged. There are four layers: mucosa, submucosa, a thick muscle coat, and the serosa.', focus:['muscularis']},
    {text:'The mucosa is packed with tubular glands. Zoom into a gland to see the cells that make acid and digestive enzymes.', focus:['glands']},
  ],
};

// ---------------------------------------------------------------- GASTRIC GLAND
S.gastricgland = {
  light:true, title:'Gastric gland', kicker:'Level 3 · Tissue', sub:'One oxyntic gland from the stomach body. Each cell type sits at a typical depth and makes something different.',
  fig:'One gastric pit and its gland, lumen at the top. Cells are drawn about 600 times life size', organ:'stomach',
  draw(){
    seed = 21;
    let s = `<defs>${lin('ggBg',[[0,'#fbe9e4'],[1,'#f3d6cf']])}</defs><rect x="0" y="0" width="1000" height="640" fill="url(#ggBg)"/>`;
    // lamina propria with capillaries
    for (let i = 0; i < 6; i++){ const x = 120 + i * 150; s += `<path d="M${x} 60 C${x + 40} 200 ${x - 30} 400 ${x + 20} 620" stroke="#e18a8a" stroke-width="6" fill="none" opacity=".55"/>`; }
    s += `<text x="70" y="610" class="lbl-m">lamina propria with capillaries</text>`;
    // surface epithelium & pit
    const cx = 500, top = 60;
    s += `<rect x="0" y="0" width="1000" height="${top}" fill="#dfeaf5"/>`;
    s += hot('surface', `<rect x="0" y="${top}" width="${cx - 50}" height="36" fill="#f8f1e6" stroke="#0002"/><rect x="${cx + 50}" y="${top}" width="${1000 - cx - 50}" height="36" fill="#f8f1e6" stroke="#0002"/>${Array.from({length:30}, (_, i) => { const x = 10 + i * 33; return Math.abs(x - cx) < 60 ? '' : `<line x1="${x}" y1="${top}" x2="${x}" y2="${top + 36}" stroke="#0002"/><ellipse cx="${x + 16}" cy="${top + 28}" rx="5" ry="4" fill="${C.nuc}"/>`; }).join('')}`);
    // gland tube: lumen path
    const lum = `M${cx} ${top} L${cx} 600`;
    s += `<path d="${lum}" stroke="#f5e8e2" stroke-width="20" fill="none"/>`;
    s += hot('pit', `<rect x="${cx - 50}" y="${top}" width="100" height="120" fill="#0000"/>${[0, 1, 2, 3].map(i => `<rect x="${cx - 50}" y="${top + 4 + i * 29}" width="38" height="27" rx="4" fill="#f8f1e6" stroke="#0003"/><rect x="${cx + 12}" y="${top + 4 + i * 29}" width="38" height="27" rx="4" fill="#f8f1e6" stroke="#0003"/><ellipse cx="${cx - 38}" cy="${top + 22 + i * 29}" rx="5" ry="4" fill="${C.nuc}"/><ellipse cx="${cx + 38}" cy="${top + 22 + i * 29}" rx="5" ry="4" fill="${C.nuc}"/>`).join('')}`);
    // cell stack down both sides
    const row = (y, h, kind) => {
      const draw = (side) => {
        const x = side < 0 ? cx - 62 : cx + 12, w = 50;
        if (kind === 'neck') return hot('neck', `<rect x="${x}" y="${y}" width="${w}" height="${h - 2}" rx="5" fill="#eef0f8" stroke="#0003"/>${Array.from({length:5}, (_, k) => `<circle cx="${x + 10 + (k % 3) * 14}" cy="${y + 8 + Math.floor(k / 3) * 10}" r="3.5" fill="#c9cde6"/>`).join('')}<ellipse cx="${x + w / 2}" cy="${y + h - 10}" rx="7" ry="4.5" fill="${C.nuc}"/>`);
        if (kind === 'parietal') return hot('parietal', `<path d="${smooth(ring(x + w / 2 + side * 12, y + h / 2, 34, h / 2 - 2, 10, .08))}" fill="#f4a0a8" stroke="#a5444f" stroke-width="1.2"/><circle cx="${x + w / 2 + side * 14}" cy="${y + h / 2}" r="8" fill="${C.nuc}"/><path d="M${x + w / 2 + side * 2} ${y + h / 2 - 8} q${side * -8} 8 0 16" stroke="#fff" stroke-width="2.4" fill="none"/>`);
        if (kind === 'chief') return hot('chief', `<rect x="${x}" y="${y}" width="${w}" height="${h - 2}" rx="5" fill="#a59ad6" stroke="#0003"/>${Array.from({length:6}, (_, k) => `<circle cx="${x + 10 + (k % 3) * 14}" cy="${y + 9 + Math.floor(k / 3) * 9}" r="3.4" fill="#e8c56a"/>`).join('')}<ellipse cx="${x + w / 2}" cy="${y + h - 10}" rx="7" ry="5" fill="#3f327a"/>`);
        if (kind === 'stem') return hot('stem', `<rect x="${x}" y="${y}" width="${w}" height="${h - 2}" rx="5" fill="#f2ead2" stroke="#0003"/><ellipse cx="${x + w / 2}" cy="${y + h / 2}" rx="10" ry="8" fill="${C.nuc}"/><circle cx="${x + w / 2 + 3}" cy="${y + h / 2 - 2}" r="2.5" fill="#d0c3ef"/>`);
        if (kind === 'ecl') return hot('ecl', `<rect x="${x}" y="${y}" width="${w}" height="${h - 2}" rx="5" fill="#f2e6d0" stroke="#0003"/>${Array.from({length:8}, (_, k) => `<circle cx="${x + 8 + (k % 4) * 11}" cy="${y + h - 8 - Math.floor(k / 4) * 8}" r="2.6" fill="#8a6a3a"/>`).join('')}<ellipse cx="${x + w / 2}" cy="${y + 12}" rx="7" ry="5" fill="${C.nuc}"/>`);
        if (kind === 'd') return hot('dcell', `<rect x="${x}" y="${y}" width="${w}" height="${h - 2}" rx="5" fill="#d9eadf" stroke="#0003"/>${Array.from({length:6}, (_, k) => `<circle cx="${x + 10 + (k % 3) * 14}" cy="${y + h - 8 - Math.floor(k / 3) * 8}" r="2.6" fill="#3f8a63"/>`).join('')}<ellipse cx="${x + w / 2}" cy="${y + 12}" rx="7" ry="5" fill="${C.nuc}"/>`);
      };
      return draw(-1) + draw(1);
    };
    s += row(184, 36, 'stem');
    s += row(222, 36, 'neck') + row(260, 36, 'neck');
    s += row(298, 52, 'parietal') + row(352, 52, 'parietal');
    s += row(406, 38, 'ecl');
    s += row(446, 52, 'parietal');
    s += row(500, 38, 'chief') + row(540, 38, 'd');
    // base cap
    s += `<path d="M${cx - 62} 580 Q${cx} 640 ${cx + 62} 580" fill="#a59ad6" stroke="#0003"/>`;
    // secreted things in lumen (static, plus flow layer)
    s += `<g pointer-events="none"><rect x="${cx - 8}" y="${top + 40}" width="16" height="530" fill="#fff" opacity=".25"/></g>`;
    // depth zones ruler
    const zone = (y0, y1, t) => `<path d="M60 ${y0 + 2} L52 ${y0 + 2} L52 ${y1 - 2} L60 ${y1 - 2}" stroke="var(--muted)" fill="none"/><text x="44" y="${(y0 + y1) / 2 + 4}" text-anchor="end" class="lbl-m">${t}</text>`;
    s += `<g pointer-events="none" transform="translate(70 0)">${zone(top, 180, 'pit')}${zone(184, 222, 'isthmus')}${zone(222, 300, 'neck')}${zone(300, 600, 'base')}</g>`;
    // a capillary beside the parietal cells, for the alkaline tide
    s += hot('capillary', `<path d="M650 120 C690 260 610 380 680 620" stroke="#d9434b" stroke-width="16" fill="none" opacity=".75"/>${[0, 1, 2, 3, 4].map(i => RBC(660 + Math.sin(i) * 12, 170 + i * 95)).join('')}`);
    return s;
  },
  flows:[{d:'M500 590 L500 70', n:10, r:4.5, c:'#ef5a5f', speed:.05, label:'H⁺'}, {d:'M500 560 L500 70', n:5, r:4, c:'#e8c56a', speed:.04}],
  parts:[
    ['surface','Surface mucous cells','Line the stomach surface and pits. They secrete thick alkaline mucus and bicarbonate, a protective gel that keeps the epithelium near pH 7 while the lumen is at pH 1–2. Prostaglandins maintain this barrier; NSAIDs weaken it.',{lab:[160,40],at:[300,78]}],
    ['pit','Gastric pit (foveola)','A funnel from the surface into which 3–7 glands open. Secretions rise up the gland and pour out here.',{lab:[650,40],at:[540,110]}],
    ['stem','Stem (isthmus) cells','Dividing cells in the narrow isthmus. They replace surface cells every 3–5 days and gland cells over months.',{lab:[820,190],at:[562,202]}],
    ['neck','Mucous neck cells','Secrete a thinner, soluble mucus. They are also the precursors of chief cells.',{lab:[820,240],at:[562,252]}],
    ['parietal','Parietal (oxyntic) cells','Large pink cells with a folded membrane (canaliculus) packed with H⁺/K⁺-ATPase pumps. They secrete hydrochloric acid and intrinsic factor, which is needed to absorb vitamin B12. Zoom in to see the pumps.',{lab:[820,330],at:[600,324],next:'cell:parietal'}],
    ['ecl','Enterochromaffin-like (ECL) cells','Endocrine cells that release histamine onto parietal cells (H2 receptors) when gastrin arrives. H2 blockers such as famotidine act here.',{lab:[820,420],at:[562,424]}],
    ['chief','Chief (zymogenic) cells','At the base. Purple cells full of pepsinogen granules; acid converts pepsinogen to pepsin, which digests protein. They also make gastric lipase.',{lab:[820,515],at:[562,518]}],
    ['dcell','D cells','Release somatostatin, the brake on acid secretion. It inhibits G cells, ECL cells and parietal cells.',{lab:[820,560],at:[562,558]}],
    ['capillary','Capillary (alkaline tide)','For every H⁺ secreted into the gland, the parietal cell sends one HCO₃⁻ into the blood, so venous blood leaving the stomach after a meal is alkaline.',{lab:[820,620],at:[680,560]}],
  ],
  tour:[
    {text:'This is one gastric gland, a tube running down from a pit in the stomach lining. The lumen, where acid collects, runs down the middle.', focus:['pit']},
    {text:'Surface mucous cells cover the lining with an alkaline gel. It protects the cells from their own acid.', focus:['surface']},
    {text:'The big pink cells are parietal cells. They pump hydrogen ions into the gland, making hydrochloric acid, and they also secrete intrinsic factor.', focus:['parietal']},
    {text:'Chief cells at the base release pepsinogen, which acid switches on to become pepsin.', focus:['chief']},
    {text:'Endocrine cells control the gland: E-C-L cells release histamine to speed acid up, and D cells release somatostatin to slow it down.', focus:['ecl']},
    {text:'Zoom into a parietal cell to see the proton pumps that drugs like omeprazole block.', focus:['parietal']},
  ],
};

// ---------------------------------------------------------------- SMALL INTESTINE
S.smallint = {
  title:'Small intestine', kicker:'Level 2 · Organ', sub:'Three segments in sequence, and the wall folds that multiply its surface. Zoom into a villus to see the absorbing cells.',
  fig:'Small intestine laid out from duodenum to ileum (left), with a cut segment of wall showing folds and villi (right)', organ:'smallint',
  draw(){
    seed = 31;
    let s = `<defs>${lin('siG',[[0,'#f3c39a'],[1,'#d9935e']])}</defs>`;
    // duodenum C-loop around pancreas head
    s += hot('duod', `<path d="M110 120 C200 110 230 170 220 240 C210 320 140 330 110 300" stroke="#c9844f" stroke-width="44" fill="none" stroke-linecap="round" filter="url(#tissue)"/><path d="M110 120 C200 110 230 170 220 240 C210 320 140 330 110 300" stroke="url(#siG)" stroke-width="32" fill="none" stroke-linecap="round"/>`);
    s += `<ellipse cx="150" cy="215" rx="34" ry="52" fill="${C.panc}" stroke="${C.panc2}" stroke-width="2" pointer-events="none"/><text x="150" y="219" text-anchor="middle" class="lbl-m">pancreas</text>`;
    s += hot('ampulla', `<circle cx="210" cy="250" r="9" fill="#7fae3a" stroke="#4d7a1d" stroke-width="2"/>`);
    // jejunum coils
    const jej = 'M110 300 C60 360 120 400 200 380 C300 350 330 420 260 450 C190 480 230 540 330 520 C420 500 430 430 380 400';
    s += hot('jej', `<path d="${jej}" stroke="#c9844f" stroke-width="40" fill="none" stroke-linecap="round" filter="url(#tissue)"/><path d="${jej}" stroke="#eab48a" stroke-width="28" fill="none" stroke-linecap="round"/>`);
    const ile = 'M380 400 C330 360 360 300 430 320 C500 340 520 420 470 470 C430 510 470 580 540 560';
    s += hot('ileum', `<path d="${ile}" stroke="#c9844f" stroke-width="36" fill="none" stroke-linecap="round" filter="url(#tissue)"/><path d="${ile}" stroke="#f0c8a4" stroke-width="24" fill="none" stroke-linecap="round"/>`);
    s += hot('icv', `<circle cx="545" cy="560" r="16" fill="#a8664a" stroke="#6b3a24" stroke-width="2"/><path d="M560 560 C600 560 620 520 600 480" stroke="#b78a6a" stroke-width="30" fill="none" stroke-linecap="round" opacity=".8"/>`);
    s += `<text x="615" y="470" class="lbl-m">colon</text>`;
    // Peyer's patch dots on ileum
    s += hot('peyer', `${[[440,326],[492,380],[486,452]].map(([x,y]) => `<ellipse cx="${x}" cy="${y}" rx="12" ry="7" fill="#b9dcb9" stroke="#5e9a6a"/>`).join('')}`);
    // magnified wall segment
    const bx = 640, by = 70, bw = 330, bh = 500;
    s += `<path d="M300 380 L${bx} ${by + 40} M300 380 L${bx} ${by + bh - 40}" stroke="var(--muted)" stroke-dasharray="4 3" stroke-width="1.2" pointer-events="none"/><circle cx="300" cy="380" r="18" fill="none" stroke="var(--fg)" stroke-width="2.5" stroke-dasharray="4 3" pointer-events="none"/>`;
    s += `<rect x="${bx}" y="${by}" width="${bw}" height="${bh}" fill="var(--lumen)" rx="4"/>`;
    // wall layers at bottom, plicae rising
    const base = by + bh - 120;
    s += hot('muscle', `<rect x="${bx}" y="${base + 60}" width="${bw}" height="60" fill="${C.msc}"/>${Array.from({length:9}, (_, i) => `<line x1="${bx}" y1="${base + 66 + i * 6}" x2="${bx + bw}" y2="${base + 66 + i * 6}" stroke="${C.msc2}" stroke-width="1.6"/>`).join('')}`);
    s += hot('submuc', `<rect x="${bx}" y="${base + 10}" width="${bw}" height="50" fill="${C.sub}"/><circle cx="${bx + 80}" cy="${base + 36}" r="7" fill="${C.art}"/><circle cx="${bx + 98}" cy="${base + 38}" r="9" fill="${C.vein}"/><circle cx="${bx + 230}" cy="${base + 34}" r="7" fill="${C.art}"/>`);
    // plicae (folds) with villi
    const folds = [[bx + 70, 210], [bx + 200, 250]];
    folds.forEach(([fx, fh]) => {
      s += hot('plica', `<path d="M${fx - 50} ${base + 14} C${fx - 40} ${base - fh * .6} ${fx - 30} ${base - fh} ${fx} ${base - fh} C${fx + 30} ${base - fh} ${fx + 40} ${base - fh * .6} ${fx + 50} ${base + 14} Z" fill="${C.sub}" stroke="#d7a99a"/>`);
    });
    // villi along the surface (on and between folds)
    const vill = [];
    for (let x = bx + 8; x < bx + bw - 6; x += 15){
      let y = base + 10;
      folds.forEach(([fx, fh]) => { const d = Math.abs(x - fx); if (d < 50) y = Math.min(y, base + 10 - fh * Math.cos(d / 50 * Math.PI / 2) ** 1.2); });
      vill.push([x, y]);
    }
    vill.forEach(([x, y], i) => { const h = 34 + (i % 3) * 5; s += hot('villi', `<path d="M${x - 6} ${y + 4} C${x - 7} ${y - h * .8} ${x - 4} ${y - h} ${x} ${y - h} C${x + 4} ${y - h} ${x + 7} ${y - h * .8} ${x + 6} ${y + 4} Z" fill="${C.muc}" stroke="#b9696f" stroke-width="1"/><line x1="${x}" y1="${y}" x2="${x}" y2="${y - h + 6}" stroke="#f3e3a0" stroke-width="1.6"/>`); });
    s += `<rect x="${bx}" y="${by}" width="${bw}" height="${bh}" fill="none" stroke="var(--fg)" stroke-width="2" rx="4" pointer-events="none"/>`;
    s += `<text x="${bx + bw / 2}" y="${by - 14}" text-anchor="middle" class="lbl-h">Wall of the jejunum (enlarged)</text>`;
    s += `<text x="${bx + 14}" y="${by + 26}" class="lbl-m">lumen (digested food)</text>`;
    return s;
  },
  flows:[{d:'M110 120 C200 110 230 170 220 240 C210 320 140 330 110 300 C60 360 120 400 200 380 C300 350 330 420 260 450 C190 480 230 540 330 520 C420 500 430 430 380 400 C330 360 360 300 430 320 C500 340 520 420 470 470 C430 510 470 580 540 560', n:9, r:5, c:'#e9c46a', speed:.02}],
  parts:[
    ['duod','Duodenum (≈ 25 cm)','C-shaped first segment wrapped around the head of the pancreas. Brunner’s glands secrete alkaline mucus. Iron and calcium are absorbed mainly here.',{lab:[60,60],at:[160,118]}],
    ['ampulla','Ampulla of Vater','Where the common bile duct and the main pancreatic duct open into the duodenum, through the sphincter of Oddi. Bile and pancreatic enzymes enter the gut here.',{lab:[300,210],at:[218,248]}],
    ['jej','Jejunum (≈ 2.5 m)','Main site of nutrient absorption: tall villi and many circular folds (plicae). Most sugars, amino acids and fats are absorbed here.',{lab:[60,560],at:[220,500],next:'st:villus'}],
    ['ileum','Ileum (≈ 3.5 m)','Shorter villi, more lymphoid tissue. Absorbs vitamin B12 (bound to intrinsic factor) and recycles bile acids (ASBT). Removing it causes B12 deficiency and bile-acid diarrhoea.',{lab:[560,300],at:[500,360]}],
    ['peyer','Peyer’s patches','Clusters of lymphoid follicles in the ileum. M cells over them sample antigens from the gut.',{lab:[560,250],at:[492,380]}],
    ['icv','Ileocaecal valve','Junction with the large intestine; it limits backflow of colonic bacteria.',{lab:[460,615],at:[540,575]}],
    ['plica','Circular folds (plicae circulares)','Permanent folds of mucosa and submucosa that slow the chyme and triple the surface area.',{lab:[980,180],at:[890,250]}],
    ['villi','Villi','Finger-like projections, 0.5–1 mm tall, that raise the surface area about 10-fold. Each holds a capillary network and a central lymph vessel (lacteal). Zoom in to see one.',{lab:[980,120],at:[904,190],next:'st:villus'}],
    ['submuc','Submucosa','Connective tissue with blood vessels, lymphatics and Meissner’s nerve plexus.',{lab:[980,480],at:[940,486]}],
    ['muscle','Muscularis externa','Inner circular and outer longitudinal smooth muscle produce segmentation (mixing) and peristalsis (propulsion).',{lab:[980,540],at:[940,540]}],
  ],
  tour:[
    {text:'The small intestine is about six metres long. It has three parts in a row: the duodenum, the jejunum and the ileum.', focus:['duod']},
    {text:'Bile and pancreatic juice enter the duodenum through one opening, the ampulla of Vater.', focus:['ampulla']},
    {text:'The jejunum does most of the absorbing. On the right, its wall is enlarged: big circular folds are covered in tiny finger-like villi.', focus:['plica']},
    {text:'The ileum, the last part, takes up vitamin B12 and recycles bile acids before food passes into the colon.', focus:['ileum']},
    {text:'Zoom into a villus to see the cells that absorb sugar, amino acids, salt and water.', focus:['villi']},
  ],
};

// ---------------------------------------------------------------- VILLUS
S.villus = {
  light:true, title:'Villus & crypt', kicker:'Level 3 · Tissue', sub:'One villus and the crypts at its base. Cells are born in the crypt, climb the villus over 3–5 days, then are shed from the tip.',
  fig:'One intestinal villus cut lengthways, with two crypts below. Lumen at the top', organ:'smallint',
  draw(){
    seed = 41;
    let s = `<rect width="1000" height="640" fill="#dfeaf5"/>`;
    const cx = 500, top = 70, base = 470, hw = 92;
    // lamina propria core
    const outer = `M${cx - hw} ${base} C${cx - hw} ${top + 140} ${cx - hw + 10} ${top} ${cx} ${top} C${cx + hw - 10} ${top} ${cx + hw} ${top + 140} ${cx + hw} ${base}`;
    const inner = `M${cx - hw + 34} ${base} C${cx - hw + 34} ${top + 160} ${cx - hw + 40} ${top + 36} ${cx} ${top + 36} C${cx + hw - 40} ${top + 36} ${cx + hw - 34} ${top + 160} ${cx + hw - 34} ${base}`;
    // floor of mucosa + crypts
    s += `<rect x="0" y="${base}" width="1000" height="${640 - base}" fill="#f4dcd2"/>`;
    s += hot('muscmuc', `<rect x="0" y="600" width="1000" height="40" fill="${C.msc}" opacity=".85"/>`);
    // epithelium along the villus (enterocytes + goblet)
    s += hot('epi', `<path d="${outer}" fill="#f6dcc8" stroke="#c49a84" stroke-width="2"/>`);
    s += `<path d="${inner} Z" fill="#f2c4b6" stroke="#c49a84" stroke-width="1.5"/>`;
    // lamina propria label region hit
    s += hot('lp', `<path d="${inner} Z" fill="#0000"/>`);
    // cell boundaries: radial ticks between outer and inner; approximate along parametric
    const P = (t, off) => { // t 0..1 along left side bottom→tip→right side bottom
      const side = t < .5 ? -1 : 1, u = t < .5 ? t * 2 : (1 - t) * 2; // u 0 at base,1 at tip
      const y = base - (base - top - off) * Math.pow(u, .9), w = (hw - off) * Math.sqrt(Math.max(0, 1 - Math.pow(u, 6)));
      return [cx + side * w, y];
    };
    for (let i = 1; i < 40; i++){ const t = i / 40; const a = P(t, 0), b = P(t, 34); s += `<line x1="${f1(a[0])}" y1="${f1(a[1])}" x2="${f1(b[0])}" y2="${f1(b[1])}" stroke="#c49a84" stroke-width="1" pointer-events="none"/>`;
      const n = P(t + .012, 22); s += `<ellipse cx="${f1(n[0])}" cy="${f1(n[1])}" rx="4" ry="5" fill="${C.nuc}" pointer-events="none"/>`; }
    // brush border
    s += hot('brush', `<path d="${outer}" fill="none" stroke="#e8b9d0" stroke-width="5" stroke-dasharray="1.4 1.6"/>`);
    // goblet cells
    [.18, .33, .64, .8].forEach(t => { const a = P(t, 12); s += hot('goblet', `<ellipse cx="${f1(a[0])}" cy="${f1(a[1])}" rx="12" ry="16" fill="#e6eefa" stroke="#7d93c8" stroke-width="1.4"/>${[0, 1, 2].map(k => `<circle cx="${f1(a[0] - 4 + k * 4)}" cy="${f1(a[1] - 4 + (k % 2) * 6)}" r="3" fill="#b9c7e8"/>`).join('')}`); });
    // capillary loop & lacteal
    s += hot('caps', `<path d="M${cx - 34} ${base} C${cx - 40} ${top + 120} ${cx - 30} ${top + 60} ${cx} ${top + 58} C${cx + 30} ${top + 60} ${cx + 40} ${top + 120} ${cx + 34} ${base}" stroke="#d9434b" stroke-width="8" fill="none"/>`);
    s += hot('lacteal', `<path d="M${cx} ${base} L${cx} ${top + 110}" stroke="${C.lymph}" stroke-width="16" stroke-linecap="round"/><path d="M${cx} ${base} L${cx} ${top + 110}" stroke="#e8f6ea" stroke-width="7" stroke-linecap="round"/>`);
    // crypts on each side
    [[cx - 230, 'L'], [cx + 230, 'R'], [cx - 400, 'L2'], [cx + 400, 'R2']].forEach(([x], k) => {
      s += hot('crypt', `<path d="M${x - 34} ${base} L${x - 34} 570 Q${x} 606 ${x + 34} 570 L${x + 34} ${base}" fill="#f6dcc8" stroke="#c49a84" stroke-width="2"/><path d="M${x - 8} ${base} L${x - 8} 566 Q${x} 576 ${x + 8} 566 L${x + 8} ${base}" fill="#dfeaf5"/>${[0, 1, 2, 3].map(i => `<ellipse cx="${x - 22}" cy="${base + 18 + i * 22}" rx="4" ry="5" fill="${C.nuc}"/><ellipse cx="${x + 22}" cy="${base + 18 + i * 22}" rx="4" ry="5" fill="${C.nuc}"/>`).join('')}`);
      s += hot('paneth', `<circle cx="${x - 14}" cy="580" r="8" fill="#f0a35a"/><circle cx="${x + 14}" cy="580" r="8" fill="#f0a35a"/><circle cx="${x - 14}" cy="580" r="3" fill="#b8562a"/><circle cx="${x + 14}" cy="580" r="3" fill="#b8562a"/>`);
      s += hot('stemc', `<circle cx="${x}" cy="590" r="5" fill="#5b4a9e"/>`);
    });
    // tip shedding cell
    s += hot('tip', `<ellipse cx="${cx + 8}" cy="${top - 14}" rx="12" ry="9" fill="#f6dcc8" stroke="#c49a84" opacity=".8"/>`);
    // arrow showing migration
    s += `<path d="M${cx - hw - 30} ${base + 70} C${cx - hw - 40} 300 ${cx - hw - 20} 160 ${cx - 40} ${top - 12}" stroke="var(--muted)" stroke-width="2" fill="none" stroke-dasharray="6 5" marker-end="url(#stArr)" pointer-events="none"/>`;
    s += `<text x="${cx - hw - 50}" y="300" text-anchor="end" class="lbl-m">cells climb ≈ 3–5 days</text>`;
    return s;
  },
  flows:[{d:'M500 140 L500 470', n:5, r:4, c:'#f5efc8', speed:.03}, {d:'M466 470 C460 190 470 130 500 128 C530 130 540 190 534 470', n:8, r:3.5, c:'#c9343e', speed:.035}],
  parts:[
    ['epi','Enterocytes (absorptive cells)','Tall column-shaped cells forming most of the villus surface. They absorb sugars (SGLT1, GLUT5, GLUT2), amino acids, peptides, fats, iron, salt and water. Zoom in to see their transporters.',{lab:[160,140],at:[436,200],next:'cell:enterocyte'}],
    ['brush','Brush border (microvilli)','≈ 3000 microvilli per cell add another 20-fold to the surface. Enzymes such as lactase and sucrase sit here. Lactase falls after childhood in most people (lactose intolerance).',{lab:[760,90],at:[560,118]}],
    ['goblet','Goblet cells','Secrete mucus (MUC2) that lubricates and protects the lining. They become more common toward the ileum and colon.',{lab:[760,180],at:[580,280]}],
    ['lp','Lamina propria','Loose connective tissue core with immune cells (plasma cells making IgA), nerves and vessels.',{lab:[760,350],at:[540,380]}],
    ['caps','Capillary network','Absorbed sugars and amino acids enter these fenestrated capillaries and travel to the liver in the portal vein.',{lab:[160,250],at:[466,250]}],
    ['lacteal','Lacteal','Central blind-ended lymph vessel. Fats leave the enterocyte as chylomicrons, which are too big for capillaries, so they enter the lacteal and bypass the liver.',{lab:[760,260],at:[500,250]}],
    ['tip','Villus tip (extrusion zone)','Old cells are shed here, so the whole lining renews every 3–5 days, one of the fastest-renewing tissues. This is why chemotherapy causes diarrhoea.',{lab:[760,40],at:[512,56]}],
    ['crypt','Crypts of Lieberkühn','Tubular pits between villi. Crypt cells secrete chloride and water through CFTR, which keeps the lumen fluid. Cholera toxin overstimulates them. Zoom in to see a crypt cell.',{lab:[160,530],at:[236,520],next:'cell:crypt'}],
    ['stemc','Intestinal stem cells (Lgr5⁺)','At the crypt base. They divide to make all the epithelial cell types.',{lab:[160,620],at:[266,590]}],
    ['paneth','Paneth cells','Granule-filled cells at the crypt base that secrete antimicrobial defensins and lysozyme, and support the stem cells.',{lab:[840,620],at:[744,580]}],
    ['muscmuc','Muscularis mucosae','Thin smooth-muscle layer under the crypts that moves the villi.',{lab:[840,560],at:[880,606]}],
  ],
  tour:[
    {text:'This is one villus, a finger of tissue sticking up into the gut. The lumen with digested food is at the top.', focus:['epi']},
    {text:'Its surface is covered by enterocytes. Each one has a brush border of microvilli where the final digestive enzymes sit.', focus:['brush']},
    {text:'Absorbed sugars and amino acids enter the capillaries, shown in red, and go to the liver. Fats enter the central lacteal, shown in green, as chylomicrons.', focus:['lacteal']},
    {text:'Between villi are crypts. Stem cells at the bottom make new cells, which climb to the tip and are shed after a few days.', focus:['crypt']},
    {text:'Zoom into an enterocyte to see how glucose is absorbed with sodium, or into a crypt cell to see how chloride is secreted.', focus:['epi']},
  ],
};

// ---------------------------------------------------------------- LIVER
S.liver = {
  title:'Liver & biliary tree', kicker:'Level 2 · Organ', sub:'The liver’s lobes, its two blood supplies, and the ducts that carry bile to the gut. Zoom into the tissue to see a lobule.',
  fig:'Liver seen from the front, lifted to show the gallbladder and bile ducts', organ:'liver',
  draw(){
    seed = 51;
    let s = `<defs>${rad('lvG',[[0,'#b65a47'],[.7,'#8f3f31'],[1,'#6e2c22']],.35,.3,.9)}${rad('gbG',[[0,'#a8cf6a'],[1,'#5f8f2a']])}</defs>`;
    const R = [[110,250],[200,150],[360,110],[520,110],[680,130],[820,180],[880,240],[830,290],[700,330],[560,380],[430,430],[300,440],[180,400],[120,330]];
    s += hot('right', `<path d="${smooth(R)}" fill="url(#lvG)" stroke="#5e241b" stroke-width="3" filter="url(#organ)"/>`);
    s += hot('left', `<path d="${smooth([[480,118],[620,112],[760,150],[860,210],[880,250],[820,292],[690,330],[560,370],[520,240]])}" fill="#9d4a3a" stroke="#5e241b" stroke-width="2" filter="url(#organ)"/>`);
    s += hot('falc', `<path d="M500 110 C505 200 515 300 530 390" stroke="#e8c8b8" stroke-width="7" fill="none"/>`);
    // surface sheen & lobular texture
    s += `<clipPath id="lvClip"><path d="${smooth(R)}"/></clipPath><g clip-path="url(#lvClip)" pointer-events="none">`;
    for (let i = 0; i < 160; i++){ const x = 160 + rnd() * 680, y = 150 + rnd() * 260; if ((x - 500) ** 2 / 380 ** 2 + (y - 270) ** 2 / 170 ** 2 > 1) continue; s += `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(2 + rnd() * 2)}" fill="#7a3328" opacity=".35"/>`; }
    s += `</g>`;
    // gallbladder below
    s += hot('gb', `<path d="M300 400 C280 470 300 540 350 545 C400 548 410 480 380 420 Z" fill="url(#gbG)" stroke="#3f6a17" stroke-width="2"/>`);
    // ducts
    const duct = (d, w = 9) => `<path d="${d}" stroke="#4d7a1d" stroke-width="${w + 4}" fill="none" stroke-linecap="round"/><path d="${d}" stroke="${C.bile}" stroke-width="${w}" fill="none" stroke-linecap="round"/>`;
    s += hot('hepduct', duct('M420 380 L440 440') + duct('M500 380 L470 440') + duct('M455 440 L455 480', 11));
    s += hot('cystic', duct('M372 430 C400 460 430 470 455 480', 8));
    s += hot('cbd', duct('M455 480 L470 600', 12));
    // portal vein & hepatic artery
    s += hot('pv', `<path d="M600 620 C580 540 540 470 470 420" stroke="#5a3d8a" stroke-width="24" fill="none" stroke-linecap="round"/><path d="M600 620 C580 540 540 470 470 420" stroke="#8a66c4" stroke-width="16" fill="none" stroke-linecap="round"/>`);
    s += hot('ha', `<path d="M690 620 C660 540 580 480 500 430" stroke="#a62626" stroke-width="10" fill="none" stroke-linecap="round"/><path d="M690 620 C660 540 580 480 500 430" stroke="${C.art}" stroke-width="6" fill="none" stroke-linecap="round"/>`);
    s += hot('ivc', `<rect x="560" y="30" width="44" height="120" rx="20" fill="${C.vein}" stroke="#25408a" stroke-width="2"/><path d="M582 120 L540 170 M582 120 L582 175 M582 120 L630 168" stroke="${C.vein}" stroke-width="10" stroke-linecap="round"/>`);
    // magnifier → lobule
    s += `<g class="hot" data-p="tissue"><circle cx="250" cy="290" r="42" fill="#fff" fill-opacity=".14" stroke="var(--fg)" stroke-width="3"/>${[0,1,2,3,4,5].map(i => { const a = i * Math.PI / 3; return `<line x1="250" y1="290" x2="${f1(250 + 30 * Math.cos(a))}" y2="${f1(290 + 30 * Math.sin(a))}" stroke="#f3cfc0" stroke-width="1.5"/>`; }).join('')}<circle cx="250" cy="290" r="5" fill="${C.vein}"/><line x1="280" y1="320" x2="306" y2="346" stroke="var(--fg)" stroke-width="6" stroke-linecap="round"/></g>`;
    return s;
  },
  flows:[{d:'M600 620 C580 540 540 470 470 420', n:5, r:4.5, c:'#c3a6ea', speed:.04}, {d:'M690 620 C660 540 580 480 500 430', n:4, r:3, c:'#ffb0b0', speed:.06}, {d:'M420 380 L440 440 L455 480 L470 600', n:4, r:3.5, c:'#d9f0a0', speed:.03}],
  parts:[
    ['right','Right lobe','The larger lobe. Functionally the liver is split into 8 Couinaud segments, each with its own portal pedicle, which is what allows surgeons to remove segments.',{lab:[60,170],at:[200,240]}],
    ['left','Left lobe','Separated from the right lobe on the surface by the falciform ligament.',{lab:[940,150],at:[760,190]}],
    ['falc','Falciform ligament','Peritoneal fold attaching the liver to the front abdominal wall; it carries the round ligament (the remnant of the umbilical vein).',{lab:[400,60],at:[508,190]}],
    ['tissue','Liver tissue (zoom)','Made of ≈ 1 million hexagonal lobules. Zoom in to see how blood and bile flow through one.',{lab:[60,330],at:[208,290],next:'st:lobule'}],
    ['gb','Gallbladder','Stores ≈ 50 mL of bile and concentrates it 5–10-fold. Cholecystokinin (released after a fatty meal) makes it contract. Gallstones form when bile is supersaturated with cholesterol.',{lab:[60,500],at:[300,480]}],
    ['hepduct','Right and left hepatic ducts → common hepatic duct','Collect bile from the two halves of the liver and join at the porta hepatis.',{lab:[60,420],at:[430,420]}],
    ['cystic','Cystic duct','Connects the gallbladder; bile flows in and out of it through spiral valves.',{lab:[60,560],at:[400,458]}],
    ['cbd','Common bile duct','Runs behind the duodenum, through the head of the pancreas, to the ampulla of Vater. A stone here blocks bile and causes jaundice with pale stools and dark urine.',{lab:[300,620],at:[466,580]}],
    ['pv','Hepatic portal vein (≈ 75% of inflow)','Brings nutrient-rich, oxygen-poor blood from the gut, spleen and pancreas. Cirrhosis raises the pressure in it (portal hypertension), causing varices and ascites.',{lab:[940,520],at:[580,540]}],
    ['ha','Hepatic artery proper (≈ 25% of inflow)','Brings oxygen-rich blood. Bile ducts depend on it, so arterial thrombosis after transplant damages the ducts.',{lab:[940,600],at:[680,600]}],
    ['ivc','Hepatic veins → inferior vena cava','Three hepatic veins drain all of the liver’s blood straight into the IVC just below the heart. Blocking them causes Budd–Chiari syndrome.',{lab:[740,50],at:[604,70]}],
  ],
  tour:[
    {text:'The liver is the largest internal organ, at about one and a half kilograms. It has a big right lobe and a smaller left lobe.', focus:['right']},
    {text:'It gets blood from two sources. The portal vein, in purple, brings blood from the gut, full of absorbed nutrients. The hepatic artery, in red, brings oxygen.', focus:['pv']},
    {text:'All of that blood leaves through the hepatic veins into the inferior vena cava.', focus:['ivc']},
    {text:'Bile flows the other way, through green ducts, into the gallbladder for storage, and down the common bile duct to the gut.', focus:['cbd']},
    {text:'Zoom into the liver tissue to see a lobule, where blood and bile flow past each liver cell in opposite directions.', focus:['tissue']},
  ],
};

// ---------------------------------------------------------------- LIVER LOBULE
S.lobule = {
  title:'Liver lobule', kicker:'Level 3 · Tissue', sub:'Blood flows inward from the portal triads to the central vein; bile flows outward in the opposite direction.',
  fig:'One hexagonal classic lobule with portal triads at its corners and a central vein in the middle', organ:'liver',
  draw(){
    seed = 61;
    const cx = 470, cy = 320, R = 270;
    const V = Array.from({length:6}, (_, i) => { const a = Math.PI / 6 + i * Math.PI / 3; return [cx + R * Math.cos(a), cy + R * Math.sin(a)]; });
    let s = `<defs>${rad('lobG',[[0,'#d79a8a'],[.6,'#e5b2a0'],[1,'#f0c7b2']],.5,.5,.6)}</defs>`;
    s += `<path d="M${V.map(p => p.map(f1).join(' ')).join('L')}Z" fill="url(#lobG)" stroke="#c48a7a" stroke-width="2"/>`;
    // acinar zones (rings)
    s += hot('z1', `<path d="M${V.map(p => p.map(f1).join(' ')).join('L')}Z" fill="#0000" stroke="#f3d7a8" stroke-width="40" stroke-opacity=".45"/>`);
    s += hot('z3', `<circle cx="${cx}" cy="${cy}" r="70" fill="#b86a6a" opacity=".28"/>`);
    // hepatocyte plates (radial cords) and sinusoids between them
    for (let i = 0; i < 36; i++){
      const a = i / 36 * Math.PI * 2, a2 = a + Math.PI / 36;
      const ex = cx + Math.cos(a) * R * .95, ey = cy + Math.sin(a) * R * .95;
      s += hot('plates', `<path d="M${f1(cx + Math.cos(a) * 26)} ${f1(cy + Math.sin(a) * 26)} Q${f1(cx + Math.cos(a + .05) * R * .5)} ${f1(cy + Math.sin(a + .05) * R * .5)} ${f1(ex)} ${f1(ey)}" stroke="#c97867" stroke-width="10" fill="none" stroke-linecap="round"/>`);
      s += hot('sinusoid', `<path d="M${f1(cx + Math.cos(a2) * 28)} ${f1(cy + Math.sin(a2) * 28)} Q${f1(cx + Math.cos(a2 + .05) * R * .5)} ${f1(cy + Math.sin(a2 + .05) * R * .5)} ${f1(cx + Math.cos(a2) * R * .93)} ${f1(cy + Math.sin(a2) * R * .93)}" stroke="#f5e0da" stroke-width="5" fill="none" stroke-linecap="round"/>`);
      for (let k = 1; k < 5; k++){ const r = 40 + k * 46; s += `<circle cx="${f1(cx + Math.cos(a + .02) * r)}" cy="${f1(cy + Math.sin(a + .02) * r)}" r="3" fill="${C.nuc}" pointer-events="none"/>`; }
    }
    // Kupffer & stellate examples
    s += hot('kupffer', `<ellipse cx="${cx + 120}" cy="${cy - 58}" rx="9" ry="5" fill="#4e7fbf" stroke="#22477a"/><ellipse cx="${cx - 140}" cy="${cy + 30}" rx="9" ry="5" fill="#4e7fbf" stroke="#22477a"/>`);
    s += hot('stellate', `<circle cx="${cx + 60}" cy="${cy + 140}" r="6" fill="#f0d26a" stroke="#a8862a"/><circle cx="${cx - 80}" cy="${cy - 150}" r="6" fill="#f0d26a" stroke="#a8862a"/>`);
    // central vein
    s += hot('cv', `<circle cx="${cx}" cy="${cy}" r="24" fill="${C.vein}" stroke="#25408a" stroke-width="2.5"/><circle cx="${cx - 6}" cy="${cy - 6}" r="8" fill="#fff" opacity=".2"/>`);
    // portal triads at corners
    V.forEach(([x, y]) => {
      s += hot('triad', `<circle cx="${f1(x)}" cy="${f1(y)}" r="34" fill="#f6efe2" stroke="#d4c4a8" stroke-width="1.5"/><ellipse cx="${f1(x - 8)}" cy="${f1(y - 6)}" rx="14" ry="11" fill="#8a66c4" stroke="#5a3d8a"/><circle cx="${f1(x + 12)}" cy="${f1(y - 10)}" r="6" fill="${C.art}" stroke="#8a2020"/><circle cx="${f1(x + 8)}" cy="${f1(y + 14)}" r="6.5" fill="${C.bile}" stroke="#4d7a1d"/><circle cx="${f1(x + 8)}" cy="${f1(y + 14)}" r="2.5" fill="#f2f7e6"/>`);
    });
    // canaliculi (dashed green) along a few plates
    for (let i = 0; i < 36; i += 3){ const a = i / 36 * Math.PI * 2 + .015; s += hot('canal', `<path d="M${f1(cx + Math.cos(a) * 40)} ${f1(cy + Math.sin(a) * 40)} Q${f1(cx + Math.cos(a + .05) * R * .5)} ${f1(cy + Math.sin(a + .05) * R * .5)} ${f1(cx + Math.cos(a) * R * .88)} ${f1(cy + Math.sin(a) * R * .88)}" stroke="${C.bile}" stroke-width="1.8" stroke-dasharray="3 3" fill="none"/>`); }
    // legend of directions
    s += `<g pointer-events="none" transform="translate(800 470)"><text class="lbl-h" x="0" y="0">Flow directions</text><line x1="0" y1="22" x2="40" y2="22" stroke="${C.art}" stroke-width="4"/><text class="lbl" x="50" y="26">Blood → centre</text><line x1="0" y1="48" x2="40" y2="48" stroke="${C.bile}" stroke-width="3" stroke-dasharray="3 3"/><text class="lbl" x="50" y="52">Bile → corners</text></g>`;
    return s;
  },
  flows:(() => { const cx = 470, cy = 320, R = 270; const f = []; for (let i = 0; i < 6; i++){ const a = Math.PI / 6 + i * Math.PI / 3; f.push({d:`M${f1(cx + R * .86 * Math.cos(a))} ${f1(cy + R * .86 * Math.sin(a))} L${f1(cx + 30 * Math.cos(a))} ${f1(cy + 30 * Math.sin(a))}`, n:3, r:3.5, c:'#e86a6a', speed:.03}); } return f; })(),
  parts:[
    ['cv','Central vein','Drains the lobule. Many central veins join to form the hepatic veins. Zone 3 cells around it get the least oxygen.',{lab:[100,110],at:[452,304]}],
    ['triad','Portal triad','At each corner: a branch of the portal vein (purple), a hepatic arteriole (red) and a bile ductule (green), plus a lymphatic. Blood from the vein and arteriole mixes as it enters the sinusoids.',{lab:[880,90],at:[728,180]}],
    ['plates','Hepatocyte plates','Liver cells arranged in plates one cell thick, radiating from the central vein. Every hepatocyte touches blood on two sides and bile in between. Zoom in to see a hepatocyte.',{lab:[100,560],at:[330,420],next:'cell:hepatocyte'}],
    ['sinusoid','Sinusoids','Leaky capillaries with large holes (fenestrae) and no basement membrane, so plasma proteins reach the hepatocytes easily. Mixed portal and arterial blood flows through them to the central vein.',{lab:[100,200],at:[340,245]}],
    ['canal','Bile canaliculi','Tiny channels between neighbouring hepatocytes, sealed by tight junctions. Bile flows outward in them, opposite to the blood, to the bile ductules in the portal triads.',{lab:[100,470],at:[340,390]}],
    ['kupffer','Kupffer cells','Resident macrophages in the sinusoids. They remove bacteria from portal blood and clear old red cells.',{lab:[880,230],at:[598,262]}],
    ['stellate','Hepatic stellate (Ito) cells','Sit in the space of Disse between sinusoid and hepatocyte, storing vitamin A. When the liver is injured they turn into myofibroblasts and lay down scar, which leads to cirrhosis.',{lab:[880,420],at:[536,460]}],
    ['z1','Zone 1 (periportal)','Closest to the triads: most oxygen. Specialised for gluconeogenesis, β-oxidation and urea synthesis. First hit by toxins that arrive in the blood.',{lab:[880,330],at:[690,330]}],
    ['z3','Zone 3 (centrilobular)','Least oxygen, most cytochrome P450. Damaged first by ischaemia, paracetamol (acetaminophen) overdose and alcohol.',{lab:[100,330],at:[400,330]}],
  ],
  tour:[
    {text:'This hexagon is one liver lobule, seen in cross-section. A central vein sits in the middle.', focus:['cv']},
    {text:'At each corner is a portal triad: a portal vein branch, a small artery and a bile duct.', focus:['triad']},
    {text:'Blood from the triads flows inward through leaky capillaries called sinusoids, past plates of liver cells, to the central vein.', focus:['sinusoid']},
    {text:'Bile flows the opposite way, outward in tiny canals between liver cells, to the bile ducts at the corners.', focus:['canal']},
    {text:'Cells near the centre get the least oxygen. That is why paracetamol overdose and poor blood flow damage this zone first.', focus:['z3']},
    {text:'Zoom into a hepatocyte to see the pumps that move bile acids and bilirubin into bile.', focus:['plates']},
  ],
};

// ---------------------------------------------------------------- PANCREAS
S.pancreas = {
  title:'Pancreas', kicker:'Level 2 · Organ', sub:'Head, body and tail, with the duct system that drains digestive juice into the duodenum.',
  fig:'Pancreas seen from the front, nestled in the curve of the duodenum, with its duct cut open', organ:'pancreas',
  draw(){
    seed = 71;
    let s = `<defs>${lin('pG',[[0,'#f0cf9c'],[1,'#d9a868']])}</defs>`;
    // duodenum C
    s += hot('duod', `<path d="M150 130 C80 140 60 260 80 380 C100 470 180 500 260 480" stroke="#c9844f" stroke-width="56" fill="none" stroke-linecap="round"/><path d="M150 130 C80 140 60 260 80 380 C100 470 180 500 260 480" stroke="#f0bd8c" stroke-width="42" fill="none" stroke-linecap="round"/>`);
    // pancreas lobulated outline
    const out = [[120,250],[150,200],[210,180],[300,200],[400,210],[520,190],[640,170],[760,150],[860,140],[920,170],[900,220],[800,240],[680,260],[560,290],[440,320],[330,360],[240,420],[160,430],[110,380],[100,310]];
    s += `<clipPath id="pcClip"><path d="${smooth(out)}"/></clipPath>`;
    s += `<g filter="url(#organ)"><g clip-path="url(#pcClip)">`;
    s += hot('head', `<rect x="60" y="150" width="240" height="320" fill="url(#pG)"/>`);
    s += hot('neckb', `<rect x="300" y="150" width="120" height="320" fill="#ebc48e"/>`);
    s += hot('bodyp', `<rect x="420" y="120" width="300" height="320" fill="url(#pG)"/>`);
    s += hot('tail', `<rect x="720" y="100" width="240" height="200" fill="#e6bb83"/>`);
    // lobulation texture
    for (let i = 0; i < 140; i++){ const x = 100 + rnd() * 820, y = 140 + rnd() * 300; s += `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(5 + rnd() * 7)}" fill="#c9965a" opacity=".25" pointer-events="none"/>`; }
    // main duct with side branches
    const md = 'M880 175 C760 190 620 220 500 255 C400 285 300 320 230 360 C190 382 160 390 128 392';
    s += hot('mduct', `<path d="${md}" stroke="#d7b077" stroke-width="16" fill="none"/><path d="${md}" stroke="#fff6e4" stroke-width="9" fill="none"/>`);
    for (let i = 0; i < 16; i++){ const t = .06 + i * .057; const x = 880 - t * 750, y = 175 + t * 215 + (t > .8 ? 20 : 0); const up = i % 2 ? -1 : 1; s += `<path d="M${f1(x)} ${f1(y)} l${f1(-12)} ${f1(up * 28)}" stroke="#fff6e4" stroke-width="3" stroke-linecap="round" pointer-events="none"/>`; }
    s += `</g></g>`;
    s += `<path d="${smooth(out)}" fill="none" stroke="#a87a3f" stroke-width="3" pointer-events="none"/>`;
    // islets as pale spots
    [[260,300],[480,250],[620,230],[780,190],[850,180],[700,215]].forEach(([x, y]) => s += hot('islets', `<circle cx="${x}" cy="${y}" r="9" fill="#fbf2df" stroke="#c9a46a" stroke-width="1.5"/>`));
    // CBD joining at ampulla
    s += hot('cbd', `<path d="M210 40 C200 140 170 300 135 388" stroke="#4d7a1d" stroke-width="12" fill="none" stroke-linecap="round"/><path d="M210 40 C200 140 170 300 135 388" stroke="${C.bile}" stroke-width="7" fill="none" stroke-linecap="round"/>`);
    s += hot('ampulla', `<circle cx="118" cy="394" r="12" fill="#b36a3a" stroke="#6b3a1a" stroke-width="2"/>`);
    // splenic vessels behind & spleen at tail
    s += `<path d="M300 520 C450 470 650 380 900 290" stroke="${C.vein}" stroke-width="10" fill="none" opacity=".55" pointer-events="none"/><text x="560" y="455" class="lbl-m" transform="rotate(-22 560 455)">splenic vein (behind)</text>`;
    s += `<path d="M930 130 C990 150 990 250 940 270 C910 240 910 160 930 130Z" fill="#8d3b5a" opacity=".85" pointer-events="none"/><text x="960" y="300" text-anchor="middle" class="lbl-m">spleen</text>`;
    // magnifier
    s += `<g class="hot" data-p="tissue"><circle cx="560" cy="300" r="40" fill="#fff" fill-opacity=".18" stroke="var(--fg)" stroke-width="3"/>${[0,1,2,3,4,5,6].map(i => { const a = i / 7 * Math.PI * 2; return `<circle cx="${f1(560 + 22 * Math.cos(a))}" cy="${f1(300 + 22 * Math.sin(a))}" r="8" fill="#e2b273"/>`; }).join('')}<circle cx="560" cy="300" r="10" fill="#fbf2df"/><line x1="588" y1="328" x2="614" y2="354" stroke="var(--fg)" stroke-width="6" stroke-linecap="round"/></g>`;
    return s;
  },
  flows:[{d:'M880 175 C760 190 620 220 500 255 C400 285 300 320 230 360 C190 382 160 390 128 392', n:7, r:3.5, c:'#5fb0ea', speed:.03}],
  parts:[
    ['head','Head','Sits in the C-curve of the duodenum. The common bile duct runs through it, so a tumour here blocks bile and causes painless jaundice.',{lab:[60,560],at:[180,420]}],
    ['neckb','Neck','The narrow part in front of the portal vein and superior mesenteric vessels.',{lab:[360,560],at:[360,350]}],
    ['bodyp','Body','Crosses the spine behind the stomach, so pain from pancreatitis often goes through to the back.',{lab:[560,100],at:[560,220]}],
    ['tail','Tail','Reaches the spleen. It holds the highest density of islets.',{lab:[790,80],at:[840,165]}],
    ['mduct','Main pancreatic duct (of Wirsung)','Runs the length of the gland collecting juice from side branches. It joins the common bile duct at the ampulla. About 1.5 litres of alkaline, enzyme-rich juice per day.',{lab:[740,330],at:[690,215]}],
    ['cbd','Common bile duct','Passes through the head to join the pancreatic duct. A gallstone stuck at the junction is a common cause of acute pancreatitis.',{lab:[300,40],at:[204,120]}],
    ['ampulla','Ampulla of Vater & sphincter of Oddi','The shared opening into the duodenum. The sphincter relaxes after a meal under the hormone CCK.',{lab:[60,480],at:[110,400]}],
    ['duod','Duodenum','Receives the pancreatic juice. Its acid-sensing S cells release secretin, which tells the pancreatic ducts to pour out bicarbonate.',{lab:[60,100],at:[90,200]}],
    ['islets','Islets of Langerhans','≈ 1 million clusters of endocrine cells, only 1–2% of the gland, making insulin, glucagon and somatostatin directly into the blood.',{lab:[920,380],at:[780,195]}],
    ['tissue','Pancreatic tissue (zoom)','Most of the gland is exocrine acini that make enzymes. Zoom in to see an acinus, its duct and an islet side by side.',{lab:[420,620],at:[560,340],next:'st:panclobule'}],
  ],
  tour:[
    {text:'The pancreas lies behind the stomach. Its head sits in the curve of the duodenum and its tail reaches the spleen.', focus:['head']},
    {text:'It is two glands in one. Most of it is exocrine: it makes digestive enzymes and bicarbonate, which flow down the main duct.', focus:['mduct']},
    {text:'The pancreatic duct and the common bile duct join and open into the duodenum together, at the ampulla of Vater.', focus:['ampulla']},
    {text:'Scattered through the gland are about a million islets, the endocrine part, which release insulin and glucagon into the blood.', focus:['islets']},
    {text:'Zoom into the tissue to see an acinus, a duct and an islet side by side.', focus:['tissue']},
  ],
};

// ---------------------------------------------------------------- PANCREATIC LOBULE
S.panclobule = {
  light:true, title:'Pancreatic lobule', kicker:'Level 3 · Tissue', sub:'Exocrine acini drain into ducts (left); an endocrine islet sits among them and drains into the blood (right).',
  fig:'A small field of pancreas: grape-like acini, a branching duct, and one islet of Langerhans', organ:'pancreas',
  draw(){
    seed = 81;
    let s = `<rect width="1000" height="640" fill="#f6e7da"/>`;
    // duct tree
    const duct = 'M40 600 C120 520 200 470 300 420 C360 390 380 330 420 280';
    s += hot('duct', `<path d="${duct}" stroke="#cfe3f0" stroke-width="30" fill="none" stroke-linecap="round"/><path d="${duct}" stroke="#8fc6ea" stroke-width="24" fill="none" stroke-linecap="round" stroke-dasharray="2 9"/><path d="${duct}" stroke="#dfeaf5" stroke-width="10" fill="none" stroke-linecap="round"/>`);
    const acini = [[440,220],[330,200],[520,330],[230,340],[420,450],[180,220],[300,560],[540,480],[120,440],[560,180]];
    acini.forEach(([x, y], i) => {
      const n = 9, r1 = 60, r0 = 16;
      s += wedgeCells(x, y, r0, r1, n, '#c78fb4', '#3f327a', 0, Math.PI * 2, 'acinar', .7);
      // zymogen granules near lumen
      for (let k = 0; k < n; k++){ const a = (k + .5) / n * Math.PI * 2; s += `<circle cx="${f1(x + Math.cos(a) * 26)}" cy="${f1(y + Math.sin(a) * 26)}" r="4" fill="#f0c65a" pointer-events="none"/><circle cx="${f1(x + Math.cos(a + .12) * 31)}" cy="${f1(y + Math.sin(a + .12) * 31)}" r="3" fill="#f0c65a" pointer-events="none"/>`; }
      s += `<circle cx="${x}" cy="${y}" r="${r0}" fill="#dfeaf5" pointer-events="none"/>`;
      if (i < 4) s += hot('centro', `<circle cx="${x + 2}" cy="${y + 2}" r="9" fill="#e6eef6" stroke="#7d93c8"/><circle cx="${x + 2}" cy="${y + 2}" r="3.5" fill="${C.nuc}"/>`);
      // intercalated duct connecting acinus to main duct
      if (i < 5) s += hot('intercal', `<path d="M${x} ${y} L${f1(300 + (x - 300) * .3)} ${f1(420 + (y - 420) * .3)}" stroke="#a9d1ea" stroke-width="6" stroke-linecap="round" opacity=".9"/>`);
    });
    // islet with capillaries
    const ix = 790, iy = 320, IR = 150;
    s += `<circle cx="${ix}" cy="${iy}" r="${IR + 8}" fill="#f9f0e6" stroke="#d8c3a8" stroke-width="2"/>`;
    const cells = [];
    for (let i = 0; i < 130; i++){ const a = rnd() * Math.PI * 2, r = Math.sqrt(rnd()) * IR; cells.push([ix + Math.cos(a) * r, iy + Math.sin(a) * r, r / IR]); }
    cells.forEach(([x, y, rr]) => { const type = rr > .78 ? (rnd() < .55 ? 'alpha' : 'delta') : (rnd() < .86 ? 'beta' : rnd() < .5 ? 'alpha' : 'delta'); const col = type === 'beta' ? '#9fd8c4' : type === 'alpha' ? '#f2b56a' : '#b9a6e8'; s += hot(type, `<circle cx="${f1(x)}" cy="${f1(y)}" r="9.5" fill="${col}" stroke="#0002"/><circle cx="${f1(x)}" cy="${f1(y)}" r="3.4" fill="${C.nuc}" opacity=".8"/>`); });
    s += hot('icap', `<path d="M${ix - 150} ${iy - 40} C${ix - 60} ${iy - 90} ${ix + 30} ${iy + 40} ${ix + 150} ${iy - 10}" stroke="#d9434b" stroke-width="9" fill="none" opacity=".85"/><path d="M${ix - 40} ${iy + 150} C${ix - 20} ${iy + 40} ${ix + 20} ${iy - 60} ${ix + 20} ${iy - 150}" stroke="#d9434b" stroke-width="7" fill="none" opacity=".85"/>`);
    s += `<text x="${ix}" y="${iy + IR + 34}" text-anchor="middle" class="lbl-h">Islet of Langerhans</text>`;
    // key for islet cell colours
    s += `<g pointer-events="none" transform="translate(640 560)">${[['#9fd8c4','β cells – insulin'],['#f2b56a','α cells – glucagon'],['#b9a6e8','δ cells – somatostatin']].map(([c, t], i) => `<circle cx="${i * 120}" cy="34" r="8" fill="${c}"/><text class="lbl" x="${i * 120 + 13}" y="38" font-size="11">${t}</text>`).join('')}</g>`;
    return s;
  },
  flows:[{d:'M420 280 C380 330 360 390 300 420 C200 470 120 520 40 600', n:7, r:3.5, c:'#3f8fd8', speed:.03}],
  parts:[
    ['acinar','Acinar cells','Pyramid-shaped cells arranged in grape-like clusters. Their tips are packed with yellow zymogen granules: trypsinogen, amylase, lipase and others, released when CCK or acetylcholine arrive. Trypsin activated too early inside the gland causes pancreatitis.',{lab:[40,60],at:[180,190]}],
    ['centro','Centroacinar cells','Pale cells where the duct begins inside the acinus. With duct cells, they secrete bicarbonate.',{lab:[40,120],at:[330,200]}],
    ['intercal','Intercalated ducts','Small ducts lined by flat cells; they lead from each acinus into larger ducts.',{lab:[620,620],at:[370,330]}],
    ['duct','Interlobular duct','Duct cells secrete bicarbonate-rich fluid through CFTR when secretin arrives, flushing the enzymes out and neutralising stomach acid. In cystic fibrosis the juice is too thick and plugs the ducts. Zoom in to see a duct cell.',{lab:[40,620],at:[150,510],next:'cell:panduct'}],
    ['beta','β cells (≈ 50–60%)','Insulin-secreting cells. In rodents they form the islet core; human islets are more intermingled, with β cells lining the vessels. They sense glucose through GLUT1 (GLUT2 in rodents), glucokinase and K_ATP channels. Zoom in to see how.',{lab:[960,140],at:[800,320],next:'cell:betacell'}],
    ['alpha','α cells (≈ 30–40% in humans)','At the rim in rodents, mixed throughout human islets. Release glucagon when glucose is low, raising blood glucose via the liver.',{lab:[960,210],at:[922,280]}],
    ['delta','δ cells (≈ 10%)','Release somatostatin, which damps both insulin and glucagon release.',{lab:[960,470],at:[900,430]}],
    ['icap','Islet capillaries','Islets get about ten times more blood per gram than the rest of the gland, through fenestrated capillaries, so hormones reach the blood fast. Insulin reaching α cells locally (paracrine signalling) suppresses glucagon; in rodents, blood flows from the β-cell core outward.',{lab:[960,60],at:[920,312]}],
  ],
  tour:[
    {text:'This is a small piece of pancreas. Most of it is made of grape-like clusters called acini.', focus:['acinar']},
    {text:'Acinar cells store digestive enzymes as yellow granules and release them into the tiny central lumen.', focus:['acinar']},
    {text:'The enzymes flow into ducts. Duct cells add bicarbonate-rich fluid to flush them out and neutralise stomach acid.', focus:['duct']},
    {text:'On the right is an islet. It has no duct; its hormones go straight into the capillaries.', focus:['icap']},
    {text:'Beta cells, in green, make insulin. Alpha cells, in orange, make glucagon. Delta cells make somatostatin.', focus:['beta']},
    {text:'Zoom into a beta cell to see how a rise in blood glucose triggers insulin release.', focus:['beta']},
  ],
};

// ---------------------------------------------------------------- THYROID
S.thyroid = {
  title:'Thyroid gland', kicker:'Level 2 · Organ', sub:'The butterfly-shaped gland in the front of the neck, its neighbours and its blood supply.',
  fig:'Front view of the neck with the thyroid, larynx, trachea and the parathyroid glands behind', organ:'thyroid',
  draw(){
    seed = 91;
    let s = `<defs>${rad('thG',[[0,'#d8675c'],[.7,'#b9473f'],[1,'#8a2f2a']],.4,.35,.8)}</defs>`;
    // larynx & trachea
    s += hot('larynx', `<path d="M430 40 L570 40 L590 120 C560 160 440 160 410 120 Z" fill="#dfe8ee" stroke="#8aa2b2" stroke-width="2"/><path d="M500 60 L470 120 M500 60 L530 120" stroke="#8aa2b2" stroke-width="2"/>`);
    s += hot('cricoid', `<rect x="440" y="160" width="120" height="28" rx="10" fill="${C.cart}" stroke="#7d98aa" stroke-width="2"/>`);
    s += hot('trachea', `<rect x="452" y="188" width="96" height="430" fill="#d4e2ea"/>${Array.from({length:14}, (_, i) => `<rect x="446" y="${196 + i * 30}" width="108" height="16" rx="7" fill="${C.cart}" stroke="#7d98aa"/>`).join('')}`);
    s += hot('rln', `<path d="M438 620 C440 500 440 300 440 150" stroke="${C.nerve}" stroke-width="5" fill="none" stroke-dasharray="7 3"/><path d="M562 620 C560 500 560 300 560 150" stroke="${C.nerve}" stroke-width="5" fill="none" stroke-dasharray="7 3"/>`);
    // lobes
    const L = [[470,200],[440,180],[380,200],[340,260],[330,340],[350,420],[400,450],[450,430],[470,370]];
    const Rr = L.map(([x, y]) => [1000 - x, y]);
    s += hot('lobe', `<path d="${smooth(L)}" fill="url(#thG)" stroke="#6e2420" stroke-width="2.5" filter="url(#organ)"/><path d="${smooth(Rr)}" fill="url(#thG)" stroke="#6e2420" stroke-width="2.5" filter="url(#organ)"/>`);
    s += hot('isthmus', `<path d="M460 330 C480 320 520 320 540 330 L540 380 C520 390 480 390 460 380 Z" fill="#b9473f" stroke="#6e2420" stroke-width="2"/>`);
    s += hot('pyramidal', `<path d="M520 330 C525 280 528 230 520 190" stroke="#b9473f" stroke-width="12" fill="none" stroke-linecap="round" opacity=".9"/>`);
    // follicle texture
    for (let i = 0; i < 80; i++){ const side = i % 2 ? 1 : -1, x = 500 + side * (60 + rnd() * 90), y = 210 + rnd() * 220; s += `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(3 + rnd() * 4)}" fill="#e88a90" opacity=".45" pointer-events="none"/>`; }
    // parathyroids (dashed = behind)
    s += hot('para', [[352,250],[356,410],[648,250],[644,410]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="15" ry="11" fill="#e8c06a" stroke="#9a7a2a" stroke-width="2" stroke-dasharray="4 2"/>`).join(''));
    // arteries & recurrent laryngeal nerve
    s += hot('sta', `<path d="M250 40 C300 90 350 140 380 200" stroke="${C.art}" stroke-width="7" fill="none"/><path d="M750 40 C700 90 650 140 620 200" stroke="${C.art}" stroke-width="7" fill="none"/>`);
    s += hot('ita', `<path d="M230 560 C300 520 330 470 360 440" stroke="${C.art}" stroke-width="7" fill="none"/><path d="M770 560 C700 520 670 470 640 440" stroke="${C.art}" stroke-width="7" fill="none"/>`);
    // magnifier
    s += `<g class="hot" data-p="tissue"><circle cx="390" cy="330" r="36" fill="#fff" fill-opacity=".2" stroke="var(--fg)" stroke-width="3"/>${[[378,318],[402,322],[386,344],[406,344]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="9" fill="${C.colloid}" stroke="#a5444f" stroke-width="2"/>`).join('')}<line x1="364" y1="356" x2="340" y2="380" stroke="var(--fg)" stroke-width="6" stroke-linecap="round"/></g>`;
    return s;
  },
  flows:[],
  parts:[
    ['lobe','Right and left lobes','Each ≈ 5 cm tall, made of millions of follicles. The gland weighs ≈ 20 g and moves up when you swallow because it is attached to the larynx.',{lab:[100,300],at:[340,310]}],
    ['isthmus','Isthmus','Bridge across the 2nd–4th tracheal rings, the landmark during a tracheostomy.',{lab:[700,620],at:[530,380]}],
    ['pyramidal','Pyramidal lobe','Present in about half of people: a remnant of the thyroglossal duct along which the gland descended from the tongue.',{lab:[700,140],at:[524,240]}],
    ['tissue','Thyroid tissue (zoom)','Zoom in to see the follicles, the hormone factories of the gland.',{lab:[100,420],at:[358,342],next:'st:follicle'}],
    ['para','Parathyroid glands (behind)','Four pea-sized glands on the back of the thyroid. They secrete PTH to raise blood calcium. Accidental removal during thyroid surgery causes hypocalcaemia.',{lab:[880,250],at:[662,250]}],
    ['sta','Superior thyroid arteries','First branches of the external carotid arteries.',{lab:[120,60],at:[300,90]}],
    ['ita','Inferior thyroid arteries','From the thyrocervical trunk; they also supply the parathyroids.',{lab:[100,600],at:[260,544]}],
    ['rln','Recurrent laryngeal nerves','Run up in the groove beside the trachea, close to the inferior thyroid arteries. Injury during surgery causes a hoarse voice.',{lab:[880,600],at:[562,560]}],
    ['larynx','Larynx (thyroid cartilage)','The Adam’s apple; the gland is named after this shield-shaped cartilage (thyreos = shield).',{lab:[700,60],at:[580,80]}],
    ['cricoid','Cricoid cartilage','The only complete cartilage ring of the airway; the thyroid isthmus sits just below it.',{lab:[880,175],at:[562,174]}],
    ['trachea','Trachea','Held open by C-shaped cartilage rings.',{lab:[880,500],at:[548,500]}],
  ],
  tour:[
    {text:'The thyroid is a butterfly-shaped gland that wraps around the front of the windpipe, just below the voice box.', focus:['lobe']},
    {text:'Its two lobes are joined by a narrow bridge called the isthmus.', focus:['isthmus']},
    {text:'Four small parathyroid glands sit behind it. They control calcium, not thyroid hormone.', focus:['para']},
    {text:'The recurrent laryngeal nerves, which move the vocal cords, run right behind the gland, so surgeons must protect them.', focus:['rln']},
    {text:'Zoom into the tissue to see the follicles that make and store thyroid hormone.', focus:['tissue']},
  ],
};

// ---------------------------------------------------------------- THYROID FOLLICLE
S.follicle = {
  light:true, title:'Thyroid follicles', kicker:'Level 3 · Tissue', sub:'Spheres of cells around stored colloid. Hormone is built on thyroglobulin inside the colloid, then taken back up and released into the blood.',
  fig:'Several thyroid follicles in section, with capillaries and C cells between them', organ:'thyroid',
  draw(){
    seed = 101;
    let s = `<rect width="1000" height="640" fill="#f7e4de"/>`;
    const fol = [[330,300,150,'act'],[640,190,110],[700,450,120],[160,520,90],[120,150,80],[880,300,70],[470,560,70]];
    // capillaries between follicles
    s += hot('cap', `<path d="M0 420 C150 400 220 470 330 470 C450 470 520 360 590 330 C660 300 760 300 1000 360" stroke="#d9434b" stroke-width="10" fill="none" opacity=".8"/><path d="M520 0 C500 120 520 210 500 300 C480 420 560 520 560 640" stroke="#d9434b" stroke-width="9" fill="none" opacity=".8"/>${[[180,412],[300,470],[470,430],[700,306],[850,322],[505,140],[515,250],[528,540]].map(([x, y]) => RBC(x, y, .9)).join('')}`);
    fol.forEach(([x, y, r, act]) => {
      const n = Math.round(r / 7.5), h = act ? 26 : 14;
      s += hot('colloid', `<circle cx="${x}" cy="${y}" r="${r - h}" fill="${C.colloid}" stroke="#cf7c90" stroke-width="1"/>`);
      if (act) for (let k = 0; k < 14; k++){ const a = rnd() * Math.PI * 2, rr = r - h - 6; s += `<circle cx="${f1(x + Math.cos(a) * rr)}" cy="${f1(y + Math.sin(a) * rr)}" r="${f1(3 + rnd() * 3)}" fill="#fbe7ee" pointer-events="none"/>`; }
      s += wedgeCells(x, y, r - h, r, n, act ? '#e6a0a8' : '#eab5b8', C.nuc, 0, Math.PI * 2, 'thyrocyte', .5);
    });
    // C cells between follicles
    [[490,300],[260,160],[820,180],[600,580]].forEach(([x, y]) => s += hot('ccell', `<ellipse cx="${x}" cy="${y}" rx="16" ry="12" fill="#e6eef6" stroke="#7d93c8" stroke-width="1.5"/><circle cx="${x}" cy="${y}" r="5" fill="${C.nuc}"/>`));
    s += `<text x="330" y="300" text-anchor="middle" class="lbl-m" pointer-events="none">colloid (thyroglobulin)</text>`;
    s += `<text x="330" y="318" text-anchor="middle" class="lbl-m" pointer-events="none">pale bubbles = resorption</text>`;
    return s;
  },
  flows:[{d:'M330 470 C450 470 520 360 590 330 C660 300 760 300 1000 360', n:4, r:3.5, c:'#b88ce8', speed:.03}],
  parts:[
    ['thyrocyte','Follicular cells (thyrocytes)','A single layer of cells around each follicle. Under TSH they become tall and active (left follicle); at rest they are flat. They take up iodide, make thyroglobulin, iodinate it at the apical surface, and later digest it to release T₄ and T₃. Zoom in to see the transporters.',{lab:[80,320],at:[192,300],next:'cell:thyrocyte'}],
    ['colloid','Colloid','Store of thyroglobulin with T₄ and T₃ already built into it, enough for 2–3 months. In an active gland the colloid shows scalloped pale bubbles where cells are taking it back up.',{lab:[880,560],at:[700,470]}],
    ['cap','Fenestrated capillaries','A dense network around every follicle carries iodide in and hormone out. The thyroid has one of the highest blood flows per gram in the body.',{lab:[80,400],at:[160,412]}],
    ['ccell','Parafollicular (C) cells','Pale cells between follicles, derived from neural crest. They secrete calcitonin, which lowers blood calcium a little. Their tumour (medullary carcinoma) is part of MEN2 and is monitored with calcitonin.',{lab:[880,100],at:[820,168]}],
  ],
  tour:[
    {text:'Thyroid tissue is made of follicles: hollow balls of cells filled with a pink protein gel called colloid.', focus:['colloid']},
    {text:'The cells around each follicle trap iodide from the blood and build thyroid hormone onto a large protein, thyroglobulin, stored in the colloid.', focus:['thyrocyte']},
    {text:'When T-S-H arrives, the cells grow taller and take colloid back up, releasing T 4 and T 3 into the capillaries.', focus:['cap']},
    {text:'The pale C cells between follicles make a different hormone, calcitonin.', focus:['ccell']},
    {text:'Zoom into a follicular cell to see the iodide pumps and enzymes, and the drugs that block them.', focus:['thyrocyte']},
  ],
};

// ---------------------------------------------------------------- LUNGS
S.lungs = {
  title:'Lungs & airways', kicker:'Level 2 · Organ', sub:'The airway tree branches about 23 times, from the trachea down to microscopic air sacs. Zoom into an acinus at the end of the tree.',
  fig:'Front view of both lungs with the bronchial tree drawn inside them', organ:'lungs',
  draw(){
    seed = 111;
    let s = `<defs>${rad('luG',[[0,'#f8c9cc'],[.7,'#ec9fa6'],[1,'#c96f79']],.4,.35,.85)}</defs>`;
    const RL = [[430,120],[380,140],[320,200],[280,300],[260,420],[270,530],[330,575],[420,570],[460,520],[470,400],[465,250],[455,150]];
    const LL = [[570,120],[620,140],[680,200],[720,300],[740,420],[730,530],[670,575],[600,570],[560,540],[580,470],[545,420],[540,250],[548,150]];
    s += hot('rlung', `<path d="${smooth(RL)}" fill="url(#luG)" stroke="#a8505a" stroke-width="3" filter="url(#organ)"/>`);
    s += hot('llung', `<path d="${smooth(LL)}" fill="url(#luG)" stroke="#a8505a" stroke-width="3" filter="url(#organ)"/>`);
    // fissures
    s += hot('fiss', `<path d="M280 330 C340 320 400 300 465 290" stroke="#a8505a" stroke-width="3" fill="none"/><path d="M300 470 C360 420 420 380 465 330" stroke="#a8505a" stroke-width="3" fill="none"/><path d="M725 340 C680 340 620 320 545 280" stroke="#a8505a" stroke-width="3" fill="none"/>`);
    // heart notch shadow
    s += `<path d="M560 540 C600 520 620 470 580 440" fill="none" stroke="#a8505a" stroke-width="2" pointer-events="none"/>`;
    // trachea
    s += hot('trachea', `<rect x="478" y="20" width="44" height="200" rx="14" fill="#dfe8ee" stroke="#7d98aa" stroke-width="2"/>${Array.from({length:8}, (_, i) => `<rect x="474" y="${30 + i * 23}" width="52" height="11" rx="5" fill="${C.cart}" stroke="#7d98aa"/>`).join('')}`);
    // bronchial tree (recursive)
    let tree = '', tree2 = '';
    const br = (x, y, a, len, w, d, side) => {
      if (d > 6) return;
      const x2 = x + Math.sin(a) * len, y2 = y + Math.cos(a) * len;
      const seg = `<line x1="${f1(x)}" y1="${f1(y)}" x2="${f1(x2)}" y2="${f1(y2)}" stroke="${d < 2 ? '#c6d6e0' : '#e7eef3'}" stroke-width="${f1(w)}" stroke-linecap="round"/>`;
      if (d < 2) tree += seg; else tree2 += seg;
      const sp = .38 + rnd() * .14;
      br(x2, y2, a - sp, len * .76, w * .7, d + 1, side); br(x2, y2, a + sp * (d === 0 ? .8 : 1), len * .74, w * .7, d + 1, side);
    };
    br(500, 220, -.62, 80, 18, 0, 'R'); br(500, 220, .72, 86, 16, 0, 'L');
    s += hot('bronchi', tree);
    s += hot('bronchiole', tree2);
    // pleura outline
    s += hot('pleura', `<path d="${smooth(RL.map(([x, y]) => [x + (x - 400) * .04, y + (y - 350) * .03]))}" fill="none" stroke="#7e8fb8" stroke-width="2" stroke-dasharray="5 4"/><path d="${smooth(LL.map(([x, y]) => [x + (x - 640) * .04, y + (y - 350) * .03]))}" fill="none" stroke="#7e8fb8" stroke-width="2" stroke-dasharray="5 4"/>`);
    // diaphragm
    s += hot('diaph', `<path d="M230 600 C300 540 420 560 500 590 C580 560 700 540 770 600" stroke="#b5534f" stroke-width="12" fill="none" stroke-linecap="round"/>`);
    // magnifier → acinus
    s += `<g class="hot" data-p="acinus"><circle cx="680" cy="430" r="38" fill="#fff" fill-opacity=".22" stroke="var(--fg)" stroke-width="3"/>${ring(680, 430, 18, 18, 7).map(([x, y]) => `<circle cx="${f1(x)}" cy="${f1(y)}" r="8" fill="#f6d6d8" stroke="#c96f79"/>`).join('')}<line x1="707" y1="457" x2="732" y2="482" stroke="var(--fg)" stroke-width="6" stroke-linecap="round"/></g>`;
    return s;
  },
  flows:[{d:'M500 30 L500 220 L450 285 L410 350', n:4, r:4, c:'#8fd0f5', speed:.04}, {d:'M500 30 L500 220 L558 280 L600 340', n:4, r:4, c:'#8fd0f5', speed:.04}],
  parts:[
    ['trachea','Trachea','≈ 12 cm tube held open by 16–20 C-shaped cartilage rings. It splits into two main bronchi at the carina (level of T4–T5). The lining is ciliated epithelium that sweeps mucus up. Zoom in to see an airway cell.',{lab:[620,40],at:[522,90],next:'cell:airway'}],
    ['bronchi','Main & lobar bronchi','The right main bronchus is wider, shorter and more vertical, so inhaled objects usually go right. Cartilage plates and ciliated epithelium line them. Zoom in to see the ciliated cells and their CFTR channel.',{lab:[120,160],at:[440,270],next:'cell:airway'}],
    ['bronchiole','Bronchioles','Smaller airways (< 1 mm) with no cartilage, held open by the lung around them. Their smooth muscle constricts in asthma; β2 agonists relax it.',{lab:[120,240],at:[350,370]}],
    ['rlung','Right lung (3 lobes)','Upper, middle and lower lobes, separated by the horizontal and oblique fissures. ≈ 55% of total lung volume.',{lab:[120,460],at:[300,460]}],
    ['llung','Left lung (2 lobes)','Upper and lower lobes; the lingula is the tongue of the upper lobe. A notch accommodates the heart.',{lab:[880,200],at:[700,260]}],
    ['fiss','Fissures','Folds of pleura that divide the lobes: oblique fissures in both lungs, plus a horizontal fissure in the right lung.',{lab:[120,320],at:[300,328]}],
    ['pleura','Pleura','Two thin membranes with a film of fluid between them, so the lung slides inside the chest wall. Air in this space (pneumothorax) lets the lung collapse.',{lab:[880,120],at:[668,170]}],
    ['diaph','Diaphragm','The main breathing muscle (phrenic nerve, C3–C5). It flattens on inspiration, lowering pressure in the chest.',{lab:[880,620],at:[720,575]}],
    ['acinus','Acinus (zoom)','The gas-exchange unit beyond a terminal bronchiole. There are ≈ 30 000 acini, each with on average ≈ 15 000 alveoli. Zoom in to see it.',{lab:[880,430],at:[718,430],next:'st:acinus'}],
  ],
  tour:[
    {text:'Air enters through the trachea, which splits into two main bronchi, one for each lung.', focus:['trachea']},
    {text:'The airways keep branching, about twenty-three times in all. The larger ones have cartilage and a lining of cells with cilia.', focus:['bronchi']},
    {text:'The right lung has three lobes and the left lung has two, making room for the heart.', focus:['rlung']},
    {text:'Each lung is wrapped in pleura. The diaphragm below pulls down to draw air in.', focus:['diaph']},
    {text:'Zoom into an acinus, the cluster of air sacs at the end of the smallest airway, where gas exchange happens.', focus:['acinus']},
  ],
};

// ---------------------------------------------------------------- ACINUS
S.acinus = {
  light:true, title:'Pulmonary acinus', kicker:'Level 3 · Tissue', sub:'The last airways and their grape-like alveoli, wrapped in capillaries. This is where air meets blood.',
  fig:'One acinus: terminal bronchiole, respiratory bronchioles, alveolar ducts and alveolar sacs, with arteriole and venule', organ:'lungs',
  draw(){
    seed = 121;
    let s = `<rect width="1000" height="640" fill="#fbeff0"/>`;
    // terminal bronchiole
    s += hot('tb', `<path d="M60 320 L250 320" stroke="#d9a7ad" stroke-width="54" stroke-linecap="round"/><path d="M60 320 L250 320" stroke="#fbeff0" stroke-width="34" stroke-linecap="round"/>${Array.from({length:10}, (_, i) => `<line x1="${70 + i * 18}" y1="300" x2="${70 + i * 18}" y2="296" stroke="#c96f79" stroke-width="2"/>`).join('')}`);
    // smooth muscle bands
    s += `<g pointer-events="none">${[90,140,190,240].map(x => `<rect x="${x}" y="291" width="10" height="58" rx="4" fill="${C.msc}" opacity=".6"/>`).join('')}</g>`;
    // branches
    const ends = [];
    const br = (x, y, a, len, d) => {
      const x2 = x + Math.cos(a) * len, y2 = y + Math.sin(a) * len;
      s += hot(d < 1 ? 'rb' : 'duct', `<line x1="${f1(x)}" y1="${f1(y)}" x2="${f1(x2)}" y2="${f1(y2)}" stroke="#e6b5ba" stroke-width="${26 - d * 5}" stroke-linecap="round"/><line x1="${f1(x)}" y1="${f1(y)}" x2="${f1(x2)}" y2="${f1(y2)}" stroke="#fbeff0" stroke-width="${16 - d * 3}" stroke-linecap="round"/>`);
      if (d < 1) for (let k = 1; k < 3; k++){ const t = k / 3; s += hot('alv', `<circle cx="${f1(x + (x2 - x) * t + Math.sin(a) * 18)}" cy="${f1(y + (y2 - y) * t - Math.cos(a) * 18)}" r="13" fill="#f8d9dc" stroke="#c96f79" stroke-width="1.5"/>`); }
      if (d >= 2){ ends.push([x2, y2, a]); return; }
      br(x2, y2, a - .45, len * .85, d + 1); br(x2, y2, a + .45, len * .85, d + 1);
    };
    br(250, 320, -.08, 150, 0);
    // capillary meshwork behind sacs
    ends.forEach(([x, y, a]) => { const cx = x + Math.cos(a) * 60, cy = y + Math.sin(a) * 60; s += `<circle cx="${f1(cx)}" cy="${f1(cy)}" r="78" fill="none" stroke="#e05a63" stroke-width="2.4" stroke-dasharray="10 5" opacity=".55" pointer-events="none"/>`; });
    // alveolar sacs (clusters)
    ends.forEach(([x, y, a], i) => {
      const cx = x + Math.cos(a) * 60, cy = y + Math.sin(a) * 60;
      const cl = ring(cx, cy, 44, 44, 8, .2, rnd()).concat([[cx, cy]]);
      s += hot('sac', cl.map(([px, py], k) => `<circle cx="${f1(px)}" cy="${f1(py)}" r="${k === 8 ? 22 : 24}" fill="${k === 8 ? '#fde7ea' : '#f8d4d8'}" stroke="#c96f79" stroke-width="1.6"/><circle cx="${f1(px - 7)}" cy="${f1(py - 7)}" r="6" fill="#fff" opacity=".45"/>`).join(''));
      if (i === 2) s += hot('pores', `<circle cx="${f1(cl[1][0] + (cl[2][0] - cl[1][0]) / 2)}" cy="${f1(cl[1][1] + (cl[2][1] - cl[1][1]) / 2)}" r="5" fill="#fbeff0" stroke="#7a4a52" stroke-width="1.5"/>`);
    });
    // pulmonary arteriole (blue: deoxygenated) & venule (red)
    s += hot('pa', `<path d="M60 380 C200 380 280 400 360 420 C460 450 560 470 700 470" stroke="#5a6fc6" stroke-width="16" fill="none" stroke-linecap="round" opacity=".9"/>`);
    s += hot('pvn', `<path d="M980 600 C860 600 760 560 680 520 C620 490 540 470 470 520" stroke="${C.art}" stroke-width="16" fill="none" stroke-linecap="round" opacity=".85"/>`);
    // magnifier to alveolus
    s += `<g class="hot" data-p="zoomalv"><circle cx="840" cy="210" r="44" fill="#fff" fill-opacity=".3" stroke="var(--fg)" stroke-width="3"/><circle cx="840" cy="210" r="24" fill="#f8d4d8" stroke="#c96f79" stroke-width="2"/><path d="M816 210 a24 24 0 0 0 48 0" fill="none" stroke="#e05a63" stroke-width="5"/><line x1="871" y1="241" x2="898" y2="268" stroke="var(--fg)" stroke-width="6" stroke-linecap="round"/></g>`;
    return s;
  },
  flows:[{d:'M60 320 L250 320 L400 308', n:5, r:4, c:'#8fd0f5', speed:.04}, {d:'M60 380 C200 380 280 400 360 420 C460 450 560 470 700 470', n:6, r:4, c:'#7d5aa8', speed:.03}, {d:'M680 520 C760 560 860 600 980 600', n:5, r:4, c:'#c9343e', speed:.03}],
  parts:[
    ['tb','Terminal bronchiole','The last purely conducting airway, with a ring of smooth muscle and club cells (which secrete protective proteins). Everything before this point is "dead space": no gas exchange.',{lab:[60,200],at:[150,300]}],
    ['rb','Respiratory bronchiole','The first airway with a few alveoli budding from its wall, the start of gas exchange. Smoking damages here first (centriacinar emphysema).',{lab:[300,120],at:[330,290]}],
    ['alv','Alveoli on the bronchiole wall','Scattered alveoli opening directly off the respiratory bronchiole.',{lab:[300,60],at:[330,280]}],
    ['duct','Alveolar ducts','Corridors whose walls are made entirely of alveolar openings.',{lab:[300,600],at:[470,380]}],
    ['sac','Alveolar sacs','Grape-like clusters of alveoli, each about 0.2 mm across. ≈ 480 million alveoli give ≈ 100 m² of gas-exchange surface (estimates range from ≈ 70 to 140 m² depending on the method).',{lab:[880,350],at:[790,330]}],
    ['pores','Pores of Kohn','Small holes between neighbouring alveoli that let air pass sideways (collateral ventilation), and also let bacteria spread in pneumonia.',{lab:[880,40],at:[700,140]}],
    ['pa','Pulmonary arteriole (oxygen-poor)','Carries blue, oxygen-poor blood from the right heart. It runs beside the airway. Low oxygen makes these arterioles constrict (hypoxic vasoconstriction), steering blood away from poorly ventilated areas.',{lab:[60,460],at:[200,384]}],
    ['pvn','Pulmonary venule (oxygen-rich)','Collects freshly oxygenated blood and runs separately at the edges of the lobule, back to the left atrium.',{lab:[880,620],at:[860,598]}],
    ['zoomalv','One alveolus (zoom)','Zoom in to watch oxygen cross into a capillary and load onto haemoglobin.',{lab:[880,140],at:[880,190],next:'lung'}],
  ],
  tour:[
    {text:'This is an acinus, the breathing unit at the end of the airway tree. Air enters from the left through the terminal bronchiole.', focus:['tb']},
    {text:'Respiratory bronchioles are the first airways with a few air sacs on their walls, so gas exchange begins here.', focus:['rb']},
    {text:'The airways end in clusters of alveoli, tiny air sacs with very thin walls.', focus:['sac']},
    {text:'Oxygen-poor blood arrives in the pulmonary arteriole, in blue, spreads through the capillary net around the sacs, and leaves oxygen-rich in the venule, in red.', focus:['pa']},
    {text:'Zoom into one alveolus to watch oxygen cross into the blood.', focus:['zoomalv']},
  ],
};

// ---------------------------------------------------------------- HEART WALL
S.heartwall = {
  title:'Heart wall & conduction tissue', kicker:'Level 3 · Tissue', sub:'The three layers of the ventricle wall, and the specialised muscle that generates and spreads each heartbeat.',
  fig:'Left: block of left-ventricle wall. Right: cardiac muscle fibres joined by intercalated discs, and the conduction pathway', organ:'heart',
  draw(){
    seed = 131;
    let s = '';
    // wall block
    const x0 = 60, y0 = 80, w = 360, h = 480;
    s += hot('epi', `<rect x="${x0}" y="${y0}" width="${w}" height="56" fill="#f2dfa0"/>${Array.from({length:10}, (_, i) => `<circle cx="${x0 + 18 + i * 36}" cy="${y0 + 30}" r="12" fill="#f8e9b6" stroke="#d9c27a"/>`).join('')}`);
    s += hot('coronary', `<circle cx="${x0 + 120}" cy="${y0 + 40}" r="16" fill="${C.art}" stroke="#8a2020" stroke-width="3"/><circle cx="${x0 + 160}" cy="${y0 + 42}" r="18" fill="${C.vein}" stroke="#25408a" stroke-width="2"/>`);
    s += hot('myo', `<rect x="${x0}" y="${y0 + 56}" width="${w}" height="${h - 110}" fill="#c25a5a"/>${Array.from({length:22}, (_, i) => { const yy = y0 + 70 + i * 16.5, rot = -30 + i * 3; return `<line x1="${x0 + 10}" y1="${yy}" x2="${x0 + w - 10}" y2="${yy + Math.tan(rot * Math.PI / 180) * 60}" stroke="#a8464a" stroke-width="5" stroke-linecap="round"/>`; }).join('')}`);
    s += hot('endo', `<rect x="${x0}" y="${y0 + h - 54}" width="${w}" height="18" fill="#efe3e6"/>`);
    s += hot('purkwall', `${Array.from({length:6}, (_, i) => `<ellipse cx="${x0 + 30 + i * 60}" cy="${y0 + h - 64}" rx="22" ry="8" fill="#f0c3c8" stroke="#c4848c"/>`).join('')}`);
    s += `<rect x="${x0}" y="${y0 + h - 36}" width="${w}" height="36" fill="#7a1f2a" opacity=".85"/><text x="${x0 + w / 2}" y="${y0 + h - 13}" text-anchor="middle" class="lbl" fill="#fff" style="fill:#fff">blood in the left ventricle</text>`;
    s += `<rect x="${x0}" y="${y0}" width="${w}" height="${h}" fill="none" stroke="var(--fg)" stroke-width="2" pointer-events="none"/>`;
    s += `<text x="${x0 + w / 2}" y="${y0 - 16}" text-anchor="middle" class="lbl-h">Ventricle wall (≈ 10 mm thick)</text>`;
    // fibres panel
    const fx = 520, fy = 80;
    s += `<text x="${fx + 210}" y="${fy - 16}" text-anchor="middle" class="lbl-h">Cardiac muscle fibres</text>`;
    const cellPath = (x, y, l, hgt, k) => `M${x} ${y} L${x + l} ${y + k} L${x + l} ${y + hgt + k} L${x} ${y + hgt}Z`;
    for (let r = 0; r < 4; r++){
      for (let c = 0; c < 3; c++){
        const x = fx + c * 140 + (r % 2) * 40, y = fy + 20 + r * 62, l = 128;
        s += hot('cm', `<path d="${cellPath(x, y, l, 44, 0)}" fill="#d97f84" stroke="#a8464a" stroke-width="1.2"/>${Array.from({length:16}, (_, k) => `<line x1="${x + 6 + k * 7.6}" y1="${y + 3}" x2="${x + 6 + k * 7.6}" y2="${y + 41}" stroke="#b5565c" stroke-width="${k % 2 ? 1 : 2}"/>`).join('')}<ellipse cx="${x + l / 2}" cy="${y + 22}" rx="11" ry="6" fill="${C.nuc}"/>`);
        s += hot('disc', `<path d="M${x + l} ${y} l4 6 l-4 6 l4 6 l-4 6 l4 6 l-4 6 l4 6 l-4 2" stroke="#2c2c54" stroke-width="3.5" fill="none"/>`);
      }
      // branch
      if (r < 3) s += hot('cm', `<path d="M${fx + 200 + (r % 2) * 40} ${fy + 64 + r * 62} l30 18 l20 -6 l-30 -18z" fill="#d97f84" stroke="#a8464a" stroke-width="1.2"/>`);
    }
    // conduction pathway mini heart
    const hx = 730, hy = 470;
    s += `<path d="M${hx - 120} ${hy - 80} C${hx - 160} ${hy - 20} ${hx - 120} ${hy + 90} ${hx} ${hy + 140} C${hx + 120} ${hy + 90} ${hx + 160} ${hy - 20} ${hx + 120} ${hy - 80} C${hx + 60} ${hy - 120} ${hx - 60} ${hy - 120} ${hx - 120} ${hy - 80}Z" fill="#f6d6d6" stroke="#c96f79" stroke-width="2" pointer-events="none"/>`;
    s += hot('sa', `<circle cx="${hx - 90}" cy="${hy - 88}" r="12" fill="#f2c94c" stroke="#9a7a1a" stroke-width="2"/>`);
    s += hot('avn', `<circle cx="${hx - 10}" cy="${hy - 10}" r="10" fill="#f2a33a" stroke="#9a5a1a" stroke-width="2"/>`);
    s += hot('his', `<path d="M${hx - 10} ${hy - 2} L${hx} ${hy + 30} M${hx} ${hy + 30} C${hx - 40} ${hy + 60} ${hx - 60} ${hy + 90} ${hx - 30} ${hy + 120} M${hx} ${hy + 30} C${hx + 40} ${hy + 60} ${hx + 60} ${hy + 90} ${hx + 30} ${hy + 120}" stroke="#e8842a" stroke-width="5" fill="none" stroke-linecap="round"/>`);
    s += hot('purk', `${[-1, 1].map(sd => `<path d="M${hx + sd * 30} ${hy + 120} C${hx + sd * 80} ${hy + 90} ${hx + sd * 120} ${hy + 20} ${hx + sd * 110} ${hy - 40}" stroke="#f0b05a" stroke-width="3" fill="none"/>`).join('')}`);
    s += `<path d="M${hx - 90} ${hy - 88} Q${hx - 60} ${hy - 50} ${hx - 10} ${hy - 10}" stroke="#f2c94c" stroke-width="2" stroke-dasharray="4 3" fill="none" pointer-events="none"/>`;
    return s;
  },
  flows:[{d:'M640 382 Q670 420 720 460 L730 492 C690 522 670 552 700 582 C780 552 820 482 810 422', n:3, r:5, c:'#ffe066', speed:.05}],
  parts:[
    ['epi','Epicardium','Outer layer (the visceral pericardium): a thin mesothelium over fat in which the coronary vessels run.',{lab:[60,40],at:[120,110]}],
    ['coronary','Coronary artery & vein','Coronary arteries run on the surface and send branches inward. The inner (subendocardial) muscle is perfused last and mostly in diastole, so it is the first to become ischaemic.',{lab:[300,40],at:[220,120]}],
    ['myo','Myocardium','Thick layer of cardiac muscle cells whose fibres spiral at changing angles through the wall, wringing the ventricle like a towel when they contract. Zoom in to see a myocyte.',{lab:[440,330],at:[420,300],next:'cell:myocyte'}],
    ['purkwall','Purkinje fibres (subendocardial)','Big, pale, glycogen-rich conducting cells just under the endocardium. They spread the impulse at 2–4 m/s.',{lab:[440,500],at:[400,496]}],
    ['endo','Endocardium','Smooth endothelial lining continuous with the vessels and valves.',{lab:[440,540],at:[420,516]}],
    ['cm','Cardiomyocytes','Branched, striated cells with one or two central nuclei. They renew at only ≈ 1% a year in young adults (less with age) and there are no satellite-like stem cells, so a heart attack leaves scar. Zoom in to see the ion channels and calcium handling inside one.',{lab:[960,40],at:[880,120],next:'cell:myocyte'}],
    ['disc','Intercalated discs','Step-like junctions between cells. Desmosomes hold the cells together and gap junctions (connexin 43) let current pass straight through, so the heart contracts as one unit (a functional syncytium).',{lab:[960,340],at:[930,290]}],
    ['sa','Sinoatrial (SA) node','Pacemaker cells in the right atrium. Their intrinsic rate is ≈ 100 a minute; vagal tone slows this to ≈ 60–80 at rest. Zoom in to see the funny current and calcium channels that make them tick.',{lab:[520,370],at:[628,382],next:'cell:sanode'}],
    ['avn','Atrioventricular (AV) node','Slows the impulse by ≈ 0.1 s so the atria finish emptying before the ventricles contract.',{lab:[960,420],at:[730,460]}],
    ['his','Bundle of His & bundle branches','The only electrical path through the fibrous skeleton between atria and ventricles. It splits into right and left bundle branches down the septum.',{lab:[960,520],at:[740,500]}],
    ['purk','Purkinje network','Activates the endocardium of both ventricles almost at once, septum and apex first; the whole ventricular mass is depolarised within ≈ 80–100 ms (the QRS duration).',{lab:[960,600],at:[830,520]}],
  ],
  tour:[
    {text:'Here is a block of the left ventricle wall. It has three layers: epicardium outside, a thick myocardium, and a thin endocardium lining the chamber.', focus:['myo']},
    {text:'Coronary vessels run on the outside surface. The innermost muscle is supplied last, so it suffers first when blood flow falls.', focus:['coronary']},
    {text:'Under the microscope, heart muscle cells are striped and branched. They are joined end to end at intercalated discs.', focus:['cm']},
    {text:'Gap junctions in those discs let electric current pass directly from cell to cell, so the whole heart contracts together.', focus:['disc']},
    {text:'Each beat starts in the S-A node, is delayed in the A-V node, then races down the bundle of His and Purkinje fibres.', focus:['sa']},
    {text:'Zoom into a myocyte to see how calcium makes it contract, or into an S-A node cell to see how it sets the heart rate.', focus:['cm']},
  ],
};

// ---------------------------------------------------------------- CNS
S.cns = {
  title:'Brain & spinal cord', kicker:'Level 2 · Organ', sub:'The central nervous system seen from the side, with the main regions and a spinal nerve branching out. Zoom in to see a neuron.',
  fig:'Brain and spinal cord from the left side (left), and a cross-section of the spinal cord (right)', organ:'brain',
  draw(){
    seed = 141;
    let s = `<defs>${rad('brG',[[0,'#f6d3cf'],[.7,'#e9b2ae'],[1,'#c98a88']],.45,.4,.8)}</defs>`;
    const B = [[120,260],[140,170],[220,100],[340,70],[460,80],[560,130],[610,210],[600,300],[540,340],[440,350],[330,350],[220,330],[150,310]];
    // lobes via clip
    s += `<clipPath id="brClip"><path d="${smooth(B)}"/></clipPath><g filter="url(#organ)"><g clip-path="url(#brClip)">`;
    s += hot('frontal', `<rect x="80" y="40" width="260" height="330" fill="#f2c4c0"/>`);
    s += hot('parietal_l', `<rect x="340" y="40" width="200" height="270" fill="#efd0b8"/>`);
    s += hot('occipital', `<rect x="540" y="40" width="120" height="330" fill="#e0c8e2"/>`);
    s += hot('temporal', `<path d="M240 260 C300 230 420 230 540 250 L540 380 L240 380Z" fill="#cfe0ef"/>`);
    // gyri
    for (let i = 0; i < 26; i++){ const x = 140 + rnd() * 440, y = 100 + rnd() * 220; s += `<path d="M${f1(x)} ${f1(y)} q${f1(10 + rnd() * 18)} ${f1(-8 - rnd() * 10)} ${f1(26 + rnd() * 14)} ${f1(rnd() * 8)}" stroke="#a87674" stroke-width="2" fill="none" opacity=".55" pointer-events="none"/>`; }
    s += `</g></g><path d="${smooth(B)}" fill="none" stroke="#9a5c5a" stroke-width="3" pointer-events="none"/>`;
    s += `<path d="M340 72 C330 150 350 220 330 300" stroke="#9a5c5a" stroke-width="3" fill="none" pointer-events="none"/><path d="M230 260 C320 225 420 228 540 252" stroke="#9a5c5a" stroke-width="3" fill="none" pointer-events="none"/>`;
    s += hot('cerebellum', `<path d="${smooth([[470,350],[540,330],[600,350],[610,400],[560,430],[490,420]])}" fill="#d9a7b0" stroke="#9a5c5a" stroke-width="2" filter="url(#tissue)"/>${Array.from({length:6}, (_, i) => `<path d="M${490 + i * 4} ${360 + i * 10} C530 ${350 + i * 10} 570 ${355 + i * 10} 600 ${370 + i * 8}" stroke="#a8707a" stroke-width="1.5" fill="none"/>`).join('')}`);
    s += hot('stem', `<path d="M400 340 C420 360 430 400 440 440 L470 440 C470 400 470 370 480 340Z" fill="#e8c8a8" stroke="#9a7a5a" stroke-width="2"/>`);
    s += hot('cord', `<path d="M440 440 C442 500 446 560 450 640 L466 640 C468 560 470 500 470 440Z" fill="#f0e2c4" stroke="#9a7a5a" stroke-width="2"/>`);
    s += hot('pnerve', `<path d="M462 520 C520 520 560 540 620 560 C680 580 720 600 780 620" stroke="${C.nerve}" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M462 580 C510 590 540 600 580 630" stroke="${C.nerve}" stroke-width="5" fill="none" stroke-linecap="round"/>`);
    // spinal cord cross-section
    const cx = 830, cy = 300, R = 110;
    s += `<text x="${cx}" y="${cy + R * .82 + 30}" text-anchor="middle" class="lbl-h">Spinal cord in cross-section</text>`;
    s += hot('white', `<ellipse cx="${cx}" cy="${cy}" rx="${R}" ry="${R * .82}" fill="${C.white}" stroke="#b8a888" stroke-width="2"/>`);
    s += hot('grey', `<path d="M${cx} ${cy - 10} C${cx - 20} ${cy - 30} ${cx - 50} ${cy - 80} ${cx - 40} ${cy - 70} C${cx - 30} ${cy - 50} ${cx - 30} ${cy - 30} ${cx - 20} ${cy - 6} C${cx - 50} ${cy + 10} ${cx - 80} ${cy + 50} ${cx - 50} ${cy + 64} C${cx - 30} ${cy + 50} ${cx - 16} ${cy + 20} ${cx} ${cy + 16} C${cx + 16} ${cy + 20} ${cx + 30} ${cy + 50} ${cx + 50} ${cy + 64} C${cx + 80} ${cy + 50} ${cx + 50} ${cy + 10} ${cx + 20} ${cy - 6} C${cx + 30} ${cy - 30} ${cx + 30} ${cy - 50} ${cx + 40} ${cy - 70} C${cx + 50} ${cy - 80} ${cx + 20} ${cy - 30} ${cx} ${cy - 10}Z" fill="#b9a2a0" stroke="#8a7270" stroke-width="1.5"/><circle cx="${cx}" cy="${cy + 4}" r="4" fill="var(--lumen)"/>`);
    s += hot('motor', `${[[cx - 52, cy + 48], [cx + 52, cy + 48], [cx - 40, cy + 34]].map(([x, y]) => `<path d="${smooth(ring(x, y, 7, 6, 6, .3))}" fill="#6b4a8a"/>`).join('')}<path d="M${cx + 52} ${cy + 48} C${cx + 90} ${cy + 80} ${cx + 120} ${cy + 110} ${cx + 150} ${cy + 140}" stroke="${C.nerve}" stroke-width="4" fill="none"/>`);
    s += hot('drg', `<ellipse cx="${cx + 136}" cy="${cy - 60}" rx="20" ry="14" fill="#e8c06a" stroke="#9a7a2a" stroke-width="2"/><path d="M${cx + 40} ${cy - 70} C${cx + 80} ${cy - 80} ${cx + 110} ${cy - 66} ${cx + 118} ${cy - 62}" stroke="${C.nerve}" stroke-width="4" fill="none"/><path d="M${cx + 154} ${cy - 54} C${cx + 160} ${cy} ${cx + 156} ${cy + 80} ${cx + 150} ${cy + 140}" stroke="${C.nerve}" stroke-width="5" fill="none"/>`);
    // magnifier → neuron
    s += `<g class="hot" data-p="zoomn"><circle cx="${cx - 40}" cy="${cy + 220}" r="40" fill="#fff" fill-opacity=".2" stroke="var(--fg)" stroke-width="3"/><path d="M${cx - 60} ${cy + 208} l14 6 l6 -12 M${cx - 46} ${cy + 214} q10 10 6 30 l26 0" stroke="#6b4a8a" stroke-width="3" fill="none"/><circle cx="${cx - 46}" cy="${cy + 214}" r="7" fill="#6b4a8a"/><line x1="${cx - 12}" y1="${cy + 248}" x2="${cx + 14}" y2="${cy + 274}" stroke="var(--fg)" stroke-width="6" stroke-linecap="round"/></g>`;
    return s;
  },
  flows:[{d:'M916 284 C946 314 976 344 1006 374', n:3, r:4, c:'#ffe066', speed:.05}, {d:'M462 520 C520 520 560 540 620 560 C680 580 720 600 780 620', n:3, r:4, c:'#ffe066', speed:.04}],
  parts:[
    ['frontal','Frontal lobe','Planning, decision-making, personality and voluntary movement (primary motor cortex in front of the central sulcus). Broca’s speech area is usually on the left.',{lab:[60,60],at:[200,170]}],
    ['parietal_l','Parietal lobe','Touch, position sense and spatial attention (primary somatosensory cortex behind the central sulcus).',{lab:[440,30],at:[440,130]}],
    ['occipital','Occipital lobe','Vision. Each side sees the opposite half of the visual field.',{lab:[700,70],at:[592,210]}],
    ['temporal','Temporal lobe','Hearing, language comprehension (Wernicke’s area) and memory (hippocampus on its inner side).',{lab:[60,330],at:[300,300]}],
    ['cerebellum','Cerebellum','Coordinates movement and balance. Damage causes an unsteady, wide-based gait and intention tremor on the same side.',{lab:[700,470],at:[600,390]}],
    ['stem','Brainstem','Midbrain, pons and medulla: breathing and heart-rate centres, cranial nerve nuclei, and every pathway between brain and cord.',{lab:[260,430],at:[430,400]}],
    ['cord','Spinal cord','≈ 45 cm long, ending at L1–L2. It carries signals up and down and runs reflexes on its own.',{lab:[260,560],at:[446,560]}],
    ['pnerve','Peripheral (spinal) nerve','Bundles of axons wrapped in connective tissue. Myelinated motor axons can conduct at up to 120 m/s.',{lab:[620,640],at:[640,568]}],
    ['grey','Grey matter','The butterfly-shaped core: neuron cell bodies, dendrites and synapses.',{lab:[700,150],at:[812,262]}],
    ['white','White matter','Myelinated axon tracts running up and down the cord; myelin makes them pale.',{lab:[990,150],at:[920,280]}],
    ['motor','Motor neurons (ventral horn)','Large cells whose axons leave through the ventral root to skeletal muscle. They die in ALS and polio.',{lab:[990,500],at:[882,350]}],
    ['drg','Dorsal root ganglion','Cell bodies of sensory neurons, with one axon going to the skin and another into the cord.',{lab:[990,200],at:[966,240]}],
    ['zoomn','One neuron (zoom)','Zoom in to see the parts of a neuron, from dendrites to synapse.',{lab:[880,630],at:[790,550],next:'st:neuron'}],
  ],
  tour:[
    {text:'This is the central nervous system: the brain and the spinal cord, seen from the left side.', focus:['frontal']},
    {text:'The cerebrum has four lobes. Frontal for planning and movement, parietal for touch, temporal for hearing and memory, and occipital for vision.', focus:['temporal']},
    {text:'Below are the cerebellum, which coordinates movement, and the brainstem, which keeps you breathing.', focus:['cerebellum']},
    {text:'On the right is a slice through the spinal cord. Grey matter in the middle holds nerve cell bodies; white matter around it carries signals up and down.', focus:['grey']},
    {text:'Motor neurons in the front of the cord send axons out through spinal nerves to the muscles.', focus:['motor']},
    {text:'Zoom in to see a single neuron and how it is built.', focus:['zoomn']},
  ],
};

// ---------------------------------------------------------------- NEURON ANATOMY
S.neuron = {
  light:true, title:'Neuron', kicker:'Level 3 · Cell', sub:'A motor neuron from dendrites to synapse. Signals travel left to right. Zoom into the axon membrane to see an action potential.',
  fig:'One myelinated motor neuron, drawn much shorter than real life (its axon can be a metre long)', organ:'brain',
  draw(){
    seed = 151;
    let s = `<rect width="1000" height="640" fill="#f6f1f8"/>`;
    const sx = 170, sy = 320;
    // dendrites
    let den = '';
    const dbr = (x, y, a, len, w, d) => { if (d > 3) return; const x2 = x + Math.cos(a) * len, y2 = y + Math.sin(a) * len; den += `<path d="M${f1(x)} ${f1(y)} Q${f1((x + x2) / 2 + rnd() * 10 - 5)} ${f1((y + y2) / 2 + rnd() * 10 - 5)} ${f1(x2)} ${f1(y2)}" stroke="#8a6ab8" stroke-width="${f1(w)}" fill="none" stroke-linecap="round"/>`; if (d === 3) for (let k = 0; k < 3; k++) den += `<circle cx="${f1(x + (x2 - x) * (.3 + k * .25))}" cy="${f1(y + (y2 - y) * (.3 + k * .25) - 3)}" r="2" fill="#8a6ab8"/>`; dbr(x2, y2, a - .5, len * .7, w * .62, d + 1); dbr(x2, y2, a + .45, len * .7, w * .62, d + 1); };
    [Math.PI * .8, Math.PI * 1.05, Math.PI * 1.3, Math.PI * .55, Math.PI * 1.55].forEach(a => dbr(sx + Math.cos(a) * 40, sy + Math.sin(a) * 40, a, 70, 10, 0));
    s += hot('dend', den);
    // soma
    s += hot('soma', `<path d="${smooth(ring(sx, sy, 52, 48, 9, .12))}" fill="#a98bd2" stroke="#6b4a8a" stroke-width="2"/>${Array.from({length:14}, () => `<circle cx="${f1(sx - 30 + rnd() * 60)}" cy="${f1(sy - 28 + rnd() * 56)}" r="2.6" fill="#5c3f84"/>`).join('')}`);
    s += hot('nucleus', `<circle cx="${sx - 4}" cy="${sy - 4}" r="18" fill="#f1ecfa" stroke="#6b4a8a" stroke-width="1.5"/><circle cx="${sx}" cy="${sy - 8}" r="5" fill="#5c3f84"/>`);
    // axon hillock & initial segment
    s += hot('hillock', `<path d="M${sx + 46} ${sy - 18} C${sx + 70} ${sy - 10} ${sx + 80} ${sy - 6} ${sx + 100} ${sy - 5} L${sx + 100} ${sy + 5} C${sx + 80} ${sy + 6} ${sx + 70} ${sy + 10} ${sx + 46} ${sy + 18}Z" fill="#a98bd2" stroke="#6b4a8a" stroke-width="1.5"/>`);
    s += hot('ais', `<rect x="${sx + 100}" y="${sy - 5}" width="50" height="10" fill="#e8842a" rx="3"/>`);
    // axon with myelin & nodes
    const ax0 = sx + 150, ax1 = 820, n = 5, segw = (ax1 - ax0) / n;
    s += `<line x1="${ax0}" y1="${sy}" x2="${ax1}" y2="${sy}" stroke="#8a6ab8" stroke-width="7"/>`;
    for (let i = 0; i < n; i++){
      const x = ax0 + i * segw + 8, w = segw - 16;
      s += hot('myelin', `<rect x="${f1(x)}" y="${sy - 20}" width="${f1(w)}" height="40" rx="18" fill="${C.myel}" stroke="#bfb08a" stroke-width="1.5"/>${Array.from({length:4}, (_, k) => `<line x1="${f1(x + 10)}" y1="${sy - 14 + k * 9}" x2="${f1(x + w - 10)}" y2="${sy - 14 + k * 9}" stroke="#d9cfae" stroke-width="1"/>`).join('')}`);
      if (i === 1) s += hot('schwann', `<ellipse cx="${f1(x + w / 2)}" cy="${sy - 22}" rx="16" ry="6" fill="#d8c9f0" stroke="#6b4a8a"/>`);
      if (i > 0) s += hot('node', `<rect x="${f1(x - 10)}" y="${sy - 7}" width="12" height="14" rx="3" fill="#2fb3a3"/>`);
    }
    // collateral
    s += `<path d="M${ax0 + segw * 2 - 4} ${sy} C${ax0 + segw * 2 + 20} ${sy + 60} ${ax0 + segw * 2 + 80} ${sy + 110} ${ax0 + segw * 2 + 130} ${sy + 120}" stroke="#8a6ab8" stroke-width="3" fill="none" pointer-events="none"/><text x="${ax0 + segw * 2 + 136}" y="${sy + 124}" class="lbl-m">collateral branch</text>`;
    // terminals
    let term = '';
    [[-70, -60], [-20, -30], [40, 10], [10, 60], [-40, 80]].forEach(([dy, dx2]) => { term += `<path d="M${ax1} ${sy} C${ax1 + 30} ${sy + dy * .3} ${ax1 + 60 + dx2 * .2} ${sy + dy} ${ax1 + 90} ${sy + dy}" stroke="#8a6ab8" stroke-width="3" fill="none"/><circle cx="${ax1 + 94}" cy="${sy + dy}" r="8" fill="#a98bd2" stroke="#6b4a8a"/>`; });
    s += hot('terminal', term);
    // synapse inset
    const ix = 860, iy = 520;
    s += `<g pointer-events="none"><circle cx="${ax1 + 94}" cy="${sy + 40}" r="13" fill="none" stroke="var(--fg)" stroke-dasharray="3 3"/><path d="M${ax1 + 94} ${sy + 53} L${ix - 40} ${iy - 70}" stroke="var(--muted)" stroke-dasharray="3 3"/></g>`;
    s += hot('synapse', `<path d="M${ix - 90} ${iy - 70} C${ix - 40} ${iy - 90} ${ix + 40} ${iy - 90} ${ix + 90} ${iy - 70} L${ix + 80} ${iy - 6} L${ix - 80} ${iy - 6}Z" fill="#c9b6e8" stroke="#6b4a8a" stroke-width="2"/>${Array.from({length:10}, (_, k) => `<circle cx="${ix - 60 + (k % 5) * 30}" cy="${iy - 50 + Math.floor(k / 5) * 22}" r="7" fill="#fff" stroke="#6b4a8a"/>`).join('')}<rect x="${ix - 90}" y="${iy + 10}" width="180" height="40" rx="6" fill="#d9817f" stroke="#a8464a" stroke-width="2"/>${Array.from({length:6}, (_, k) => `<rect x="${ix - 66 + k * 24}" y="${iy + 4}" width="8" height="12" rx="2" fill="#2fb3a3"/>`).join('')}`);
    s += `<text x="${ix}" y="${iy + 70}" text-anchor="middle" class="lbl-m">muscle fibre</text>`;
    // magnifier on a node → AP
    s += `<g class="hot" data-p="zoomap"><circle cx="${f1(ax0 + segw * 3)}" cy="${sy}" r="30" fill="#fff" fill-opacity=".15" stroke="var(--fg)" stroke-width="3"/><line x1="${f1(ax0 + segw * 3 + 21)}" y1="${sy + 21}" x2="${f1(ax0 + segw * 3 + 42)}" y2="${sy + 42}" stroke="var(--fg)" stroke-width="6" stroke-linecap="round"/></g>`;
    return s;
  },
  flows:[{d:'M320 320 L820 320', n:1, r:7, c:'#ffe066', speed:.12, glow:true}],
  parts:[
    ['dend','Dendrites','Branched inputs covered in spines, receiving thousands of synapses. Small voltage changes spread from them to the cell body.',{lab:[60,60],at:[120,200]}],
    ['soma','Cell body (soma)','Holds the nucleus and lots of rough ER (Nissl bodies, the dark specks), which makes the proteins for the whole cell.',{lab:[60,500],at:[150,356]}],
    ['nucleus','Nucleus','Large and pale with a prominent nucleolus: a sign of very active protein synthesis.',{lab:[60,560],at:[166,316]}],
    ['hillock','Axon hillock','Cone where the axon leaves the soma. Inputs are summed here.',{lab:[260,430],at:[236,326]}],
    ['ais','Axon initial segment','Packed with voltage-gated Na⁺ channels, so this is where the action potential starts once the membrane reaches threshold (≈ −55 mV).',{lab:[360,470],at:[300,326]}],
    ['myelin','Myelin sheath','Many wraps of Schwann-cell membrane (oligodendrocytes in the brain and cord). It insulates the axon so current jumps between nodes. It is lost in multiple sclerosis and Guillain–Barré syndrome.',{lab:[540,220],at:[540,300]}],
    ['schwann','Schwann cell','Each Schwann cell makes one segment of myelin in a peripheral nerve.',{lab:[420,180],at:[420,296]}],
    ['node','Nodes of Ranvier','Short gaps in the myelin crowded with Na⁺ channels. The action potential jumps from node to node (saltatory conduction): up to 120 m/s instead of ≈ 1 m/s. Zoom in to see the channels open.',{lab:[430,560],at:[536,328],next:'neuron'}],
    ['terminal','Axon terminals','Branches ending in boutons that hold vesicles of neurotransmitter.',{lab:[960,170],at:[904,250]}],
    ['synapse','Neuromuscular junction','The action potential opens voltage-gated Ca²⁺ channels; Ca²⁺ triggers release of acetylcholine, which opens nicotinic receptors (teal) on the muscle. Myasthenia gravis attacks these receptors; botulinum toxin blocks release.',{lab:[680,600],at:[780,500]}],
    ['zoomap','Axon membrane (zoom)','Zoom in to see the sodium and potassium channels generate an action potential, simulated live.',{lab:[760,220],at:[652,300],next:'neuron'}],
  ],
  tour:[
    {text:'A neuron is a cell built to carry signals. Inputs arrive on the branched dendrites on the left.', focus:['dend']},
    {text:'The cell body holds the nucleus and makes the proteins for the whole cell.', focus:['soma']},
    {text:'Signals add up at the axon initial segment. If they reach threshold, an action potential fires.', focus:['ais']},
    {text:'The axon is wrapped in myelin. The signal jumps between gaps called nodes of Ranvier, which makes it very fast.', focus:['node']},
    {text:'At the end, the axon releases acetylcholine onto a muscle fibre, making it contract.', focus:['synapse']},
    {text:'Zoom into a node to see the ion channels that create the action potential.', focus:['zoomap']},
  ],
};

// drawing kit shared with js/structures-more.js (more organ ladders)
window.StructKit = { smooth, ring, lin, rad, hot, wedgeCells, RBC, C, f1, rnd, seed: n => { seed = n; } };

// ======================================================================
//   ENGINE
// ======================================================================
const NS = 'http://www.w3.org/2000/svg';
// realistic tissue rendering: soft 3D shading from the shape's own outline, moist specular highlights,
// fine mottled texture and a contact shadow. Applied with filter="url(#organ)" (big organs) or url(#tissue) (small parts).
const ORGAN_FILTERS = `
  <filter id="organ" x="-12%" y="-12%" width="124%" height="130%" color-interpolation-filters="sRGB">
    <feOffset in="SourceAlpha" dy="10" result="o"/><feGaussianBlur in="o" stdDeviation="10" result="ob"/><feFlood flood-color="#000" flood-opacity=".32"/><feComposite in2="ob" operator="in" result="shadow"/>
    <feGaussianBlur in="SourceAlpha" stdDeviation="12" result="bump"/>
    <feDiffuseLighting in="bump" surfaceScale="9" diffuseConstant="1.05" lighting-color="#fff" result="diff"><feDistantLight azimuth="230" elevation="52"/></feDiffuseLighting>
    <feComposite in="SourceGraphic" in2="diff" operator="arithmetic" k1=".95" k2=".22" k3="0" k4="0" result="lit"/>
    <feSpecularLighting in="bump" surfaceScale="9" specularConstant=".55" specularExponent="24" lighting-color="#fff6f0" result="spec"><feDistantLight azimuth="230" elevation="40"/></feSpecularLighting>
    <feComposite in="spec" in2="SourceAlpha" operator="in" result="specIn"/>
    <feTurbulence type="fractalNoise" baseFrequency=".022 .03" numOctaves="4" seed="11" result="n"/>
    <feColorMatrix in="n" type="matrix" values="0 0 0 0 .22  0 0 0 0 .04  0 0 0 0 .08  0 0 0 -1.5 .78" result="mot"/>
    <feComposite in="mot" in2="SourceAlpha" operator="in" result="motIn"/>
    <feTurbulence type="fractalNoise" baseFrequency=".6" numOctaves="1" seed="3" result="g"/>
    <feColorMatrix in="g" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 .14 -.04" result="grain"/>
    <feComposite in="grain" in2="SourceAlpha" operator="in" result="grainIn"/>
    <feMerge><feMergeNode in="shadow"/><feMergeNode in="lit"/><feMergeNode in="motIn"/><feMergeNode in="grainIn"/><feMergeNode in="specIn"/></feMerge>
  </filter>
  <filter id="tissue" x="-15%" y="-15%" width="130%" height="135%" color-interpolation-filters="sRGB">
    <feGaussianBlur in="SourceAlpha" stdDeviation="4" result="bump"/>
    <feDiffuseLighting in="bump" surfaceScale="4" diffuseConstant="1.05" lighting-color="#fff" result="diff"><feDistantLight azimuth="230" elevation="55"/></feDiffuseLighting>
    <feComposite in="SourceGraphic" in2="diff" operator="arithmetic" k1=".9" k2=".25" k3="0" k4="0" result="lit"/>
    <feSpecularLighting in="bump" surfaceScale="4" specularConstant=".45" specularExponent="20" lighting-color="#fff" result="spec"><feDistantLight azimuth="230" elevation="42"/></feSpecularLighting>
    <feComposite in="spec" in2="SourceAlpha" operator="in" result="specIn"/>
    <feMerge><feMergeNode in="lit"/><feMergeNode in="specIn"/></feMerge>
  </filter>`;
function mount(stage, key, api){
  const D = S[key];
  const wrap = document.createElement('div'); wrap.className = 'view stview' + (D.light ? ' light' : '');
  const P = {}; D.parts.forEach(([id, name, desc, o]) => P[id] = {id, name, desc, ...o});
  let showLabels = true;
  try { showLabels = localStorage.getItem('corpus.labels') !== '0'; } catch(_){}
  const labelSVG = () => D.parts.map(([id, name, , o]) => {
    if (!o.lab) return '';
    const [lx, ly] = o.lab, [ax, ay] = o.at, right = lx > ax;
    const short = name.replace(/\s*\(.*?\)\s*/g, ' ').replace(/ → .*/, '').trim();
    const txt = short + (o.next ? '  ⊕' : '');
    const tw = Math.min(250, txt.length * 7.3 + 16);
    const bx = right ? Math.min(lx, 1012 - tw) : Math.max(lx - tw, -12), by = ly - 13;
    return `<g class="slab ${o.next ? 'zoomable' : ''}" data-p="${id}" tabindex="0" role="button" aria-label="${esc(name)}${o.next ? ' (can zoom in)' : ''}">
      <line x1="${ax}" y1="${ay}" x2="${f1(ax < bx ? bx : ax > bx + tw ? bx + tw : bx + tw / 2)}" y2="${ax >= bx && ax <= bx + tw ? (ay < ly ? by : by + 24) : ly}" class="lead"/><circle cx="${ax}" cy="${ay}" r="3.2" class="dotA"/>
      <rect x="${f1(bx)}" y="${by}" width="${f1(tw)}" height="24" rx="12" class="pill"/>
      <text x="${f1(bx + tw / 2)}" y="${ly + 4}" text-anchor="middle" class="ptxt">${esc(short)}${o.next ? '<tspan class="zi">  ⊕</tspan>' : ''}</text></g>`;
  }).join('');
  wrap.innerHTML = `<svg class="diagram" viewBox="-20 0 1040 660" role="img" aria-label="${esc(D.fig)}">
      <defs>${FX.commonDefs()}${ORGAN_FILTERS}<clipPath id="stFrame"><rect x="0" y="0" width="1000" height="640"/></clipPath><marker id="stArr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" fill="var(--muted)"/></marker></defs>
      <g class="art" ${D.light || D.clip ? 'clip-path="url(#stFrame)"' : ''}>${D.draw()}</g><g class="flows"></g><g class="labels" ${showLabels ? '' : 'style="display:none"'}>${labelSVG()}</g></svg>
    <div class="hzoom"><button type="button" data-z="in" aria-label="Zoom in">+</button><button type="button" data-z="out" aria-label="Zoom out">−</button><button type="button" data-z="reset" aria-label="Reset view">⟲</button></div>`;
  stage.appendChild(wrap);
  const svg = wrap.querySelector('svg'), flowsG = svg.querySelector('.flows');
  // particles along paths
  const flows = (D.flows || []).map(f => {
    const p = document.createElementNS(NS, 'path'); p.setAttribute('d', f.d); p.setAttribute('fill', 'none'); p.setAttribute('stroke', 'none'); flowsG.appendChild(p);
    const L = p.getTotalLength(), dots = [];
    for (let i = 0; i < f.n; i++){ const c = document.createElementNS(NS, 'circle'); c.setAttribute('r', f.r); c.setAttribute('fill', f.c); c.setAttribute('stroke', '#0004'); c.setAttribute('stroke-width', '.8'); if (f.glow) c.setAttribute('filter', 'url(#fx-glow)'); c.setAttribute('pointer-events', 'none'); flowsG.appendChild(c); dots.push({c, u: i / f.n}); }
    return {f, p, L, dots};
  });
  let playing = true, speed = 1, raf = 0, last = performance.now(), clock = 0;
  const artG = svg.querySelector('.art');
  if (D.anim) D.anim(artG, 0);
  const tick = now => { const dt = Math.min(.05, (now - last) / 1000); last = now;
    // optional per-view animation (e.g. a contracting sarcomere), driven by the same speed control as the flows
    if (playing && D.anim){ clock += dt * speed; D.anim(artG, clock); }
    if (playing) flows.forEach(({f, p, L, dots}) => dots.forEach(d => { d.u = (d.u + dt * f.speed * speed * (400 / Math.max(200, L)) ) % 1; const q = p.getPointAtLength(d.u * L); d.c.setAttribute('cx', q.x.toFixed(1)); d.c.setAttribute('cy', q.y.toFixed(1)); const fade = Math.min(1, d.u * 12, (1 - d.u) * 12); d.c.setAttribute('opacity', fade.toFixed(2)); }));
    raf = requestAnimationFrame(tick); };
  raf = requestAnimationFrame(tick);

  // pan & zoom (scroll, pinch, drag, buttons) so small labels stay readable on phones
  const B = {x:-20, y:0, w:1040, h:660}, vb = {...B};
  const apply = () => { vb.w = Math.max(260, Math.min(B.w, vb.w)); vb.h = vb.w * B.h / B.w; vb.x = Math.max(B.x, Math.min(B.x + B.w - vb.w, vb.x)); vb.y = Math.max(B.y, Math.min(B.y + B.h - vb.h, vb.y)); svg.setAttribute('viewBox', `${vb.x.toFixed(1)} ${vb.y.toFixed(1)} ${vb.w.toFixed(1)} ${vb.h.toFixed(1)}`); wrap.classList.toggle('zoomed', vb.w < B.w - 1); };
  const toSvg = e => { const r = svg.getBoundingClientRect(), k = Math.max(vb.w / r.width, vb.h / r.height); return [vb.x + (e.clientX - r.left - (r.width - vb.w / k) / 2) * k, vb.y + (e.clientY - r.top - (r.height - vb.h / k) / 2) * k]; };
  const zoomAt = (f, cx = vb.x + vb.w / 2, cy = vb.y + vb.h / 2) => { const nw = Math.max(260, Math.min(B.w, vb.w * f)), q = nw / vb.w; vb.x = cx - (cx - vb.x) * q; vb.y = cy - (cy - vb.y) * q; vb.w = nw; apply(); };
  svg.addEventListener('wheel', e => { if (!e.ctrlKey && vb.w >= B.w - 1 && e.deltaY > 0) return; e.preventDefault(); const [x, y] = toSvg(e); zoomAt(Math.exp(e.deltaY * .0015), x, y); }, {passive:false});
  const ptrs = new Map(); let drag = null, moved = false;
  const pdist = () => { const p = [...ptrs.values()]; return p.length > 1 ? Math.hypot(p[0][0] - p[1][0], p[0][1] - p[1][1]) : 0; };
  svg.addEventListener('pointerdown', e => { ptrs.set(e.pointerId, [e.clientX, e.clientY]); moved = false; drag = ptrs.size === 1 ? {x:e.clientX, y:e.clientY, vx:vb.x, vy:vb.y} : {pinch:pdist(), w:vb.w}; });
  svg.addEventListener('pointermove', e => { if (!ptrs.has(e.pointerId) || !drag) return; ptrs.set(e.pointerId, [e.clientX, e.clientY]);
    if (drag.pinch){ const d = pdist(); if (d){ zoomAt(drag.w * drag.pinch / d / vb.w); } moved = true; return; }
    if (vb.w >= B.w - 1) return;
    const r = svg.getBoundingClientRect(), k = Math.max(vb.w / r.width, vb.h / r.height), dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (Math.abs(dx) + Math.abs(dy) > 5) moved = true;
    if (moved){ vb.x = drag.vx - dx * k; vb.y = drag.vy - dy * k; apply(); } });
  const pup = e => { ptrs.delete(e.pointerId); if (!ptrs.size) drag = null; };
  svg.addEventListener('pointerup', pup); svg.addEventListener('pointercancel', pup);
  svg.addEventListener('click', e => { if (moved){ e.stopImmediatePropagation(); moved = false; } }, true);
  wrap.querySelector('.hzoom').addEventListener('click', e => { const b = e.target.closest('[data-z]'); if (!b) return; if (b.dataset.z === 'reset'){ Object.assign(vb, B); apply(); } else zoomAt(b.dataset.z === 'in' ? .7 : 1.4); });
  const card = p => ({kicker: D.title + (p.next ? ' · can zoom in' : ''), title: p.name, html: `<p>${p.desc}</p>${p.facts ? `<div class="chips">${p.facts.map(([k, v]) => `<span class="chip">${esc(k)} <b>${esc(v)}</b></span>`).join('')}</div>` : ''}${p.next ? `<div class="go"><button class="btn" data-go="${p.next}">Zoom into ${esc(nextName(p.next))} →</button></div>` : ''}`});
  let sel = null;
  function highlight(ids){
    const set = new Set(ids || []);
    svg.querySelectorAll('.hot').forEach(g => g.classList.toggle('dim', set.size > 0 && !set.has(g.dataset.p)));
    svg.querySelectorAll('.slab').forEach(g => { g.classList.toggle('on', set.has(g.dataset.p)); g.classList.toggle('dim', set.size > 0 && !set.has(g.dataset.p)); });
  }
  function select(id, open = true){ sel = id; const p = P[id]; if (!p) return; highlight([id]); if (open) api.select(card(p)); }
  const partAt = e => { const g = e.target.closest('[data-p]'); return g && P[g.dataset.p] ? g.dataset.p : null; };
  let quiz = null;
  svg.addEventListener('click', e => { const id = partAt(e); if (!id){ highlight([]); return; } if (quiz) return quizAnswer(id); select(id); });
  svg.addEventListener('dblclick', e => { const id = partAt(e); if (id && P[id].next) api.go(P[id].next); });
  svg.addEventListener('keydown', e => { if (e.key !== 'Enter' && e.key !== ' ') return; const id = partAt(e); if (!id) return; e.preventDefault(); if (P[id].next && sel === id) api.go(P[id].next); else select(id); });
  svg.addEventListener('mousemove', e => { const id = partAt(e); if (!id){ api.tip(null); return; } api.tip(e, P[id].name, P[id].next ? 'Click for details · double-click to zoom in' : 'Click for details'); });
  svg.addEventListener('mouseleave', () => api.tip(null));

  function quizNext(){ const ids = Object.keys(P).filter(k => !k.startsWith('zoom')); const t = ids[Math.floor(Math.random() * ids.length)]; quiz = Object.assign(quiz || {n:0, score:0}, {t}); svg.querySelector('.labels').style.display = 'none'; highlight([]); api.select({kicker:'Quiz · find the structure', title:`Click the ${P[t].name.replace(/\s*\(.*?\)/g, '').toLowerCase()}`, html:`<p class="empty">Labels are hidden. Score ${quiz.score} / ${quiz.n}</p><div class="go"><button class="btn ghost" data-act="stop">End quiz</button></div>`, onAct: () => endQuiz()}); }
  function quizAnswer(id){ const ok = id === quiz.t; quiz.n++; if (ok) quiz.score++; highlight([quiz.t]); api.select({kicker:'Quiz', title: ok ? 'Correct' : `Not quite: that was the ${P[id].name.replace(/\s*\(.*?\)/g, '').toLowerCase()}`, html:`<p>${ok ? '' : `The ${P[quiz.t].name.toLowerCase()} is highlighted now. `}${P[quiz.t].desc}</p><p class="empty">Score ${quiz.score} / ${quiz.n}</p><div class="go"><button class="btn" data-act="next">Next question</button><button class="btn ghost" data-act="stop">End quiz</button></div>`, onAct: a => a === 'next' ? quizNext() : endQuiz()}); }
  function endQuiz(){ quiz = null; if (showLabels) svg.querySelector('.labels').style.display = ''; highlight([]); api.select(null); }

  return {
    tour: D.tour,
    destroy(){ cancelAnimationFrame(raf); wrap.remove(); api.tip(null); },
    setPlaying(v){ playing = v; }, setSpeed(v){ speed = v; },
    focus(ids){ const id = ids && ids[0]; if (id && P[id]) select(id, false); else highlight([]); },
    selectById(id){ select(id); },
    controls(el){
      const deeper = D.parts.filter(([, , , o]) => o.next);
      const seen = new Set();
      const up = LADDER['st:' + key] && LADDER['st:' + key][0];
      el.innerHTML = `<h3>Zoom deeper</h3><p class="empty" style="margin:0 0 8px">Parts marked ⊕ in the figure can be zoomed into.</p><div class="mods">${deeper.filter(([, , , o]) => !seen.has(o.next) && seen.add(o.next)).map(([id, name, , o]) => `<button class="mod" data-kind="state" data-go="${o.next}">${esc(nextName(o.next))} →</button>`).join('')}</div>
        ${up ? `<h3>Zoom out</h3><div class="mods"><button class="mod" data-kind="hormone" data-go="${up}">← ${esc(nextName(up))}</button></div>` : ''}
        <h3>Display</h3><label class="tog"><input type="checkbox" id="stLab" ${showLabels ? 'checked' : ''}> Show labels</label>
        <h3>Test yourself</h3><button class="btn ghost" id="stQuiz">Quiz: find the structure</button>
        <h3>All parts</h3><div class="mods">${D.parts.filter(([id]) => !id.startsWith('zoom')).map(([id, name]) => `<button class="mod" data-kind="${P[id].next ? 'drug' : 'state'}" data-sel="${id}">${esc(name.replace(/\s*\(.*?\)/g, ''))}</button>`).join('')}</div>`;
      el.querySelector('#stLab').onchange = e => { showLabels = e.target.checked; try { localStorage.setItem('corpus.labels', showLabels ? '1' : '0'); } catch(_){} svg.querySelector('.labels').style.display = showLabels ? '' : 'none'; };
      el.querySelector('#stQuiz').onclick = () => quizNext();
      el.querySelectorAll('[data-sel]').forEach(b => b.onclick = () => select(b.dataset.sel));
    },
  };
}
function nextName(v){
  if (v.startsWith('st:')) return S[v.slice(3)].title.toLowerCase();
  if (v.startsWith('cell:')) return (CELLS[v.slice(5)] || {}).short || v;
  if (v.startsWith('rg:')) return window.RegionViews ? RegionViews.META[v.slice(3)].title.toLowerCase() + ' (3D)' : v;
  return ({kidney:'kidney', nephron:'nephron', glomerulus:'glomerulus', heart:'heart & cardiac cycle', lung:'one alveolus', neuron:'action potential', body:'whole body'})[v] || v;
}
window.StructViews = { mount, nextName, STRUCT: S };
})();
