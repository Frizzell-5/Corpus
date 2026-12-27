// App shell: view router, stage bar (diagram / histology), sidebar tabs, guided tour with narration,
// figure keys, selection card, search and atlas index.
(function(){
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const stage = $('#stage'), sbar = $('#sbar'), vh = $('#vh'), player = $('#player'), figkey = $('#figkey'), info = $('#info'), ctl = $('#ctl'), tip = $('#tip');

const VIEWS = {
  body:{title:'Human body', kicker:'Level 1 · Whole body', sub:'Explore the organ systems in 3D, then zoom into any highlighted organ.', fig:'BodyParts3D adult male reference anatomy: 2,234 structures, each one selectable', crumbs:() => []},
  kidney:{title:'Kidney', kicker:'Level 2 · Organ', sub:'The kidney cut in half lengthways. Click a region to learn what it does.', fig:'Coronal section of the left kidney, seen from the front', crumbs:null},
  nephron:{title:'Nephron', kicker:'Level 3 · Functional unit', sub:'One nephron, the kidney’s filtering unit, shown where each part sits in the kidney.', fig:'Juxtamedullary nephron with collecting duct, drawn across the kidney’s depth zones', crumbs:null},
  glomerulus:{title:'Glomerular filter', kicker:'Level 4 · Ultrastructure', sub:'The three-layer filter between blood and urine, and the pressures that drive filtration.', fig:'Cross-section through the glomerular capillary wall (electron-microscope scale)', crumbs:null},
  heart:{title:'Heart & cardiac cycle', kicker:'Level 2 · Organ', sub:'One heartbeat: valves, chambers and electrical wiring, synchronised with pressure and volume graphs.', fig:'Left: heart cut open from the front. Right: Wiggers diagram of one cardiac cycle', crumbs:null},
  lung:{title:'Alveolus & gas exchange', kicker:'Level 2–3 · Tissue', sub:'How oxygen gets from air into blood, and how blood carries it.', fig:'Left: one alveolus and its capillary. Right: oxygen-binding curve and capillary loading graph', crumbs:null},
  neuron:{title:'Action potential', kicker:'Level 3 · Membrane', sub:'How a nerve fires: sodium and potassium channels opening and closing, simulated live.', fig:'Top: patch of axon membrane. Middle: voltage over time. Bottom: channel gate states', crumbs:null},
  library:{title:'Atlas index', kicker:'Everything in Corpus', sub:'Every zoom level, cell, slide, drug and disease in one place.', fig:'Atlas index', crumbs:() => []},
};
function crumbsFor(id){
  const out = []; let v = id, organ = null, guard = 0;
  while (LADDER[v] && guard++ < 12){ const [par, org] = LADDER[v]; if (org) organ = org; out.unshift(par); v = par; }
  return out.map(p => [p === 'body' ? 'Body' : viewMeta(p).title, p, p === 'body' && organ ? {organ} : {}]);
}
function viewMeta(id){
  if (id.startsWith('st:')){
    const D = STRUCT[id.slice(3)];
    return {title:D.title, kicker:D.kicker, sub:D.sub, fig:D.fig, crumbs:() => crumbsFor(id)};
  }
  if (id.startsWith('rg:')){
    const M = RegionViews.META[id.slice(3)];
    return {title:M.title, kicker:M.kicker, sub:M.sub, fig:M.fig, crumbs:() => crumbsFor(id)};
  }
  if (id.startsWith('cell:')){
    const d = CELLS[id.slice(5)];
    const cr = crumbsFor(id);
    return {title:d.name, kicker:d.kicker, sub:d.overview.split('. ')[0] + '.', more:d.overview, chips:d.chips || [], fig:`One ${lc(d.short)}${/(cell|cyte|clast|fibre|SMC)$/i.test(d.short) ? '' : ' cell'} between ${lc(d.top.label.split(' ·')[0])} (top) and ${lc(d.bottom.label.split(' ·')[0].split(' →')[0])} (bottom)`, crumbs:() => cr, cell:d};
  }
  const v = VIEWS[id]; if (v && !v.crumbs) v.crumbs = () => crumbsFor(id);
  return v;
}

// lower-case the first letter unless the word is an acronym (ECF, SR, ZG…) or a Greek-letter name
function lc(x){ return /^[A-Z]{2}|^[αβγδ]/.test(x) ? x : x[0].toLowerCase() + x.slice(1); }

// ---------- how to read each figure ----------
const C_ART = '#d63c3c';
const SW = {
  sq: c => `<svg viewBox="0 0 30 22"><rect x="3" y="3" width="24" height="16" rx="4" fill="${c}"/></svg>`,
  dot: c => `<svg viewBox="0 0 30 22"><circle cx="15" cy="11" r="7" fill="${c}" stroke="#0003"/></svg>`,
  line: (c, dash) => `<svg viewBox="0 0 30 22"><line x1="2" y1="11" x2="28" y2="11" stroke="${c}" stroke-width="3.5" ${dash ? 'stroke-dasharray="4 3"' : ''} stroke-linecap="round"/></svg>`,
  mem: `<svg viewBox="0 0 30 22"><rect x="1" y="6" width="28" height="10" fill="var(--mem)"/><rect x="1" y="9.5" width="28" height="3" fill="var(--cyto)"/></svg>`,
  pump: `<svg viewBox="0 0 30 22"><circle cx="15" cy="11" r="9" fill="var(--t-pump)"/><text x="15" y="14" font-size="7" text-anchor="middle" fill="#fff" font-weight="700">ATP</text></svg>`,
  carrier: `<svg viewBox="0 0 30 22"><rect x="9" y="1" width="12" height="20" rx="5" fill="var(--t-carrier)"/></svg>`,
  channel: `<svg viewBox="0 0 30 22"><rect x="7" y="1" width="6" height="20" rx="2" fill="var(--t-channel)"/><rect x="17" y="1" width="6" height="20" rx="2" fill="var(--t-channel)"/></svg>`,
  receptor: `<svg viewBox="0 0 30 22"><path d="M4 18 L7 4 L10 18 L13 4 L16 18 L19 4 L22 18 L25 4" stroke="var(--t-receptor)" stroke-width="2.6" fill="none"/></svg>`,
  block: `<svg viewBox="0 0 30 22"><path d="M8 4 L22 18 M22 4 L8 18" stroke="var(--bad)" stroke-width="3.5" stroke-linecap="round"/></svg>`,
  boost: `<svg viewBox="0 0 30 22"><circle cx="15" cy="11" r="8" fill="none" stroke="var(--ok)" stroke-width="3"/></svg>`,
  ves: `<svg viewBox="0 0 30 22"><circle cx="15" cy="11" r="8" fill="none" stroke="var(--t-vesicle)" stroke-width="2" stroke-dasharray="3 2"/></svg>`,
  tj: `<svg viewBox="0 0 30 22"><rect x="11" y="2" width="8" height="18" fill="var(--interst)"/><rect x="9" y="2" width="12" height="3" rx="1" fill="var(--tj)"/><rect x="9" y="6" width="12" height="3" rx="1" fill="var(--tj)"/></svg>`,
  hand: `<svg viewBox="0 0 30 22"><path d="M12 19 v-9 a2 2 0 0 1 4 0 v4 l5 1 a2 2 0 0 1 1.6 2.4 l-.6 1.6 z" fill="none" stroke="var(--fg)" stroke-width="1.6"/></svg>`,
};
function figKey(){
  const id = cur.id, m = cur.meta;
  if (cur.mode === 'histo') return HistoUI.figKey(SW);
  if (id.startsWith('rg:')) return RegionViews.figKey(SW, id.slice(3));
  if (id.startsWith('st:')){ const D = STRUCT[id.slice(3)], nz = D.parts.filter(p => p[3].next).length; return [
    [SW.hand, '<b>Each label</b> points to the structure with a thin line. Click a label or the structure for details.'],
    [`<svg viewBox="0 0 30 22"><rect x="2" y="4" width="26" height="14" rx="7" fill="var(--panel)" stroke="var(--eosin)" stroke-width="1.6"/><text x="15" y="15" font-size="10" text-anchor="middle" fill="var(--eosin)">⊕</text></svg>`, `<b>⊕ means you can zoom in.</b> ${nz} part${nz === 1 ? '' : 's'} here lead${nz === 1 ? 's' : ''} to a deeper level. Double-click it, or use the button in Details.`],
    [SW.sq(C_ART), '<b>Red vessels</b> carry oxygen-rich blood; <b>blue or purple</b> carry oxygen-poor blood.'],
    [SW.dot('#e9c46a'), '<b>Moving dots</b> show what flows through the structure: food, blood, bile, air or nerve signals.'],
    [SW.hand, 'Labels can be hidden, and there is a quiz, in the <b>Explore</b> tab.'],
  ]; }
  if (m.cell){ const d = m.cell; return [
    [SW.sq('var(--lumen)'), `<b>Top: ${esc(d.top.label.split(' ·')[0])}.</b> ${d.labels ? '' : 'The apical side: the inside of the tube or duct (urine, gut contents, sweat, airway liquid…).'}`],
    [SW.sq('var(--interst)'), `<b>Bottom: ${esc(d.bottom.label.split(' ·')[0])}.</b> ${d.features?.sr ? (d.features.striated || /muscle|SMC|detrusor/i.test(d.name) ? 'The calcium store inside the muscle cell.' : 'Organelles inside the cell.') : 'The blood side of the cell.'}`],
    [SW.mem, '<b>Pink double line</b> = the cell membrane (a lipid bilayer). Proteins sit in it.'],
    [SW.pump, '<b>Pump</b> (round, ATP): spends energy to push ions uphill.'],
    [SW.carrier, '<b>Carrier</b>: moves two or more things together, or swaps one for another.'],
    [SW.channel, '<b>Channel</b>: a pore that lets one kind of ion flow downhill.'],
    [SW.receptor, '<b>Receptor</b>: receives a hormone or drug signal; moves nothing itself.'],
    [SW.dot(SP.Na.c), '<b>Moving balls</b> = ions and molecules. Each has its own colour; open <b>Colour key</b> at the bottom-left of the figure.'],
    [SW.tj, '<b>Dark bars between cells</b> = tight junctions. Hover the gap below them to see what leaks between cells.'],
    [SW.block, '<b>Red cross</b> = blocked by the drug or disease you switched on (Experiment tab).'],
    [SW.boost, '<b>Green pulsing ring</b> = working harder than normal.'],
    [SW.ves, '<b>Dashed circle</b> = protein stored inside the cell, waiting for a hormone to insert it.'],
    [SW.hand, '<b>Click any protein</b> for its gene, job, drugs and diseases (Details tab).'],
  ]; }
  const K = {
    library: [[SW.hand, '<b>Zoom ladders</b> list every level from organ down to cell. Click any card to open it.'], [SW.hand, '<b>Histology slides</b> open the microscope view for that tissue.'], [SW.hand, '<b>Drug and disease tables</b> open the cell with that drug or disease already switched on.'], [SW.hand, 'Press <b>/</b> anywhere to search for a gene, drug, disease or structure.']],
    body: [[SW.hand, '<b>Drag</b> to rotate, <b>scroll or pinch</b> to zoom, <b>right-drag</b> to move.'], [SW.sq('#c05245'), '<b>Colours are body systems.</b> Switch them in <b>Systems</b>, or peel the body back in <b>Layers</b> (with the skin slider).'], [SW.sq('#e2d9ba'), '<b>Regions</b> show one part of the body; <b>Spread structures apart</b> pulls every piece outward.'], [SW.hand, '<b>Click</b> an organ to read about it. <b>Double-click</b> to zoom into it.']],
    kidney: [[SW.sq('#c8735c'), '<b>Outer brown band</b> = cortex, where blood is filtered.'], [SW.sq('#93413b'), '<b>Striped triangles</b> = medullary pyramids, where urine is concentrated.'], [SW.sq('#ecd9bf'), '<b>Pale cups and funnel</b> = calyces and renal pelvis, which collect urine.'], [SW.sq('#efd08a'), '<b>Yellow</b> = fat around the pelvis.'], [SW.line('#d83a3a'), '<b>Red</b> = arteries, <b>blue</b> = veins.'], [SW.hand, 'Click the <b>magnifier</b> to zoom into one nephron.']],
    nephron: [[SW.sq('var(--zone-im)'), '<b>Background bands</b> are depth zones, cortex at the top to inner medulla at the bottom. Darker orange = saltier tissue.'], [SW.line('#d4783c'), '<b>Coloured tube</b> = one nephron. Each colour is a different segment; the labels name them.'], [SW.dot('#50aaf0'), '<b>Moving dots</b> = fluid inside the tube. <b>Blue</b> is dilute, <b>yellow</b> is like blood (300), <b>red</b> is concentrated.'], [SW.dot('#8fd0f5'), 'A dot that <b>disappears</b> was reabsorbed back into the body.'], [SW.line('var(--eosin)'), '<b>Chart (right):</b> solid line = concentration along the nephron, dashed line = share of filtered water left.']],
    glomerulus: [[SW.sq('var(--cap)'), '<b>Top</b> = blood inside a glomerular capillary.'], [SW.sq('#9d8fd6'), '<b>Middle</b> = the three filter layers: endothelium, basement membrane, podocyte foot processes.'], [SW.sq('var(--lumen)'), '<b>Bottom</b> = Bowman’s space, where filtered fluid (future urine) collects.'], [SW.dot(SP.Prot.c), '<b>Albumin</b> bounces back; water, sodium and glucose pass through.'], [SW.line('#d83a3a'), '<b>Red arrow</b> pushes fluid out of blood; <b>blue arrows</b> pull it back.']],
    heart: [[SW.sq('#7b8fd6'), '<b>Blue chambers</b> (right side of the heart, your left) hold oxygen-poor blood.'], [SW.sq('#e07a7a'), '<b>Red chambers</b> (left side, your right) hold oxygen-rich blood.'], [SW.line('var(--fg)'), '<b>Cream flaps</b> are valve leaflets. White arrows show blood flowing through a valve while it is open.'], [SW.dot('var(--warn)'), '<b>Glowing yellow</b> = the electrical impulse travelling through the heart.'], [SW.line('var(--fg)', true), '<b>Graph (right):</b> every trace shares one time axis. The white line is “now”. MC/AO/AC/MO = mitral closes, aortic opens, aortic closes, mitral opens.']],
    lung: [[SW.sq('var(--lumen)'), '<b>Big circle</b> = one alveolus, a tiny air sac.'], [SW.sq('var(--cap)'), '<b>Pink band</b> = the capillary wrapped around it. Red cells turn from purple to red as they load oxygen.'], [SW.dot(SP.O2.c), '<b>Red dots</b> = oxygen moving into blood; <b>grey</b> = carbon dioxide leaving.'], [SW.line('var(--eosin)'), '<b>Top graph:</b> how saturated haemoglobin is at each oxygen level. Red dot = arteries, blue = veins, dashed = normal.'], [SW.line('var(--hema)'), '<b>Bottom graph:</b> oxygen in the blood as it travels through the capillary.']],
    neuron: [[SW.channel, '<b>Top strip</b> = the nerve membrane. Teal pairs are sodium channels, purple pairs potassium channels; a wider gap means more open.'], [SW.dot('var(--bad)'), '<b>Red dot under a sodium channel</b> = inactivated (it cannot reopen yet).'], [SW.line('var(--eosin)'), '<b>Middle graph</b> = membrane voltage over time. Dashed lines are the sodium and potassium equilibrium voltages.'], [SW.line('#f2a33a'), '<b>Bottom graph</b> = the channel gates (m, h, n) from 0 (closed) to 1 (open).']],
  };
  return K[id] || [];
}

// ---------- shared API for views ----------
const api = {
  select(o){ renderInfo(o); if (o) setTab('details'); },
  go(id, opts){ go(id, opts); },
  tip(e, title, sub){
    if (!e){ tip.hidden = true; return; }
    tip.hidden = false; tip.innerHTML = `${esc(title)}${sub ? `<small>${esc(sub)}</small>` : ''}`;
    const x = Math.min(window.innerWidth - tip.offsetWidth - 8, e.clientX + 14), y = Math.min(window.innerHeight - tip.offsetHeight - 8, e.clientY + 14);
    tip.style.left = x + 'px'; tip.style.top = y + 'px';
  }
};

let cur = {id:null, inst:null, meta:null, mode:'diagram'}, curInfo = null;
const SPEEDS = [0.1, 0.25, 0.5, 0.75, 1, 1.5, 2];
let animSpeed = 1, animFrozen = false;
try { const v = +localStorage.getItem('corpus.speed'); if (SPEEDS.includes(v)) animSpeed = v; } catch(_){}
// one place that changes animation speed / pause, so the on-stage dock and the sidebar stay in sync
function setAnim(speed = animSpeed, frozen = animFrozen){
  animSpeed = speed; animFrozen = frozen;
  try { localStorage.setItem('corpus.speed', String(speed)); } catch(_){}
  if (cur.inst){ cur.inst.setSpeed && cur.inst.setSpeed(speed); cur.inst.setPlaying && cur.inst.setPlaying(!frozen); }
  const sel = $('#aSpd'); if (sel) sel.value = String(speed);
  const frz = $('#aFrz'); if (frz) frz.checked = frozen;
  const dock = stage.querySelector('.spdock'); if (!dock) return;
  dock.querySelectorAll('[data-s]').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.s === speed)));
  const pb = dock.querySelector('.sp-play'); pb.innerHTML = frozen ? ICON.play : ICON.pause; pb.setAttribute('aria-label', frozen ? 'Play animation' : 'Pause animation');
}
const fmtSpeed = v => (v < 1 ? String(v).replace(/^0/, '') : String(v)) + '×';
function renderSpeedDock(){
  if (!cur.inst || !cur.inst.setSpeed || cur.mode === 'histo') return;
  const d = document.createElement('div'); d.className = 'spdock' + (cur.id.startsWith('cell:') ? ' top' : ''); d.setAttribute('role', 'group'); d.setAttribute('aria-label', 'Animation speed');
  d.innerHTML = `<button type="button" class="sp-play"></button><span class="sp-l">Speed</span>${SPEEDS.map(v => `<button type="button" data-s="${v}" aria-label="${v} times speed">${fmtSpeed(v)}</button>`).join('')}`;
  d.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.classList.contains('sp-play')) setAnim(animSpeed, !animFrozen); else setAnim(+b.dataset.s, false); });
  stage.appendChild(d); setAnim();
}
// keyboard: [ slower, ] faster, \ pause
document.addEventListener('keydown', e => {
  if (e.target.closest && e.target.closest('input,select,textarea')) return;
  const i = SPEEDS.indexOf(animSpeed);
  if (e.key === '[') setAnim(SPEEDS[Math.max(0, i - 1)], false);
  else if (e.key === ']') setAnim(SPEEDS[Math.min(SPEEDS.length - 1, i + 1)], false);
  else if (e.key === '\\') setAnim(animSpeed, !animFrozen);
});

function go(id, opts = {}){
  if (!id) return;
  if (id.startsWith('cell:') && !CELLS[id.slice(5)]) return;
  if (id.startsWith('st:') && !STRUCT[id.slice(3)]) return;
  if (id.startsWith('rg:') && !(window.RegionViews && RegionViews.has(id.slice(3)))) return;
  const keepHisto = cur.mode === 'histo' && HistoUI.slidesFor(id).length;
  const mode = opts.mode || (keepHisto ? 'histo' : 'diagram');
  const old = stage.firstElementChild, dOld = cur.id ? ladderDepth(cur.id) : 0, dNew = ladderDepth(id);
  const tok = ++navTok;
  let reduce = false; try { reduce = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch(_){}
  if (old && old.animate && cur.id && id !== cur.id && dNew !== dOld && !reduce){
    // zoom transition: dive into the point that was clicked, or pull back out
    const deeper = dNew > dOld, r = stage.getBoundingClientRect();
    const [ox, oy] = deeper && lastPt ? lastPt : [r.width / 2, r.height / 2];
    old.style.transformOrigin = `${ox}px ${oy}px`; old.style.pointerEvents = 'none';
    let done = false;
    const finish = () => { if (done || tok !== navTok) return; done = true; mount(id, mode, opts); const n = stage.firstElementChild; if (n && n.animate) n.animate([{transform:`scale(${deeper ? .6 : 1.6})`, opacity:0}, {transform:'scale(1)', opacity:1}], {duration:340, easing:'cubic-bezier(.1,.5,.3,1)'}); };
    try { old.animate([{transform:'scale(1)', opacity:1}, {transform:`scale(${deeper ? 2.4 : .55})`, opacity:0}], {duration:320, easing:'cubic-bezier(.5,0,.9,.5)', fill:'forwards'}).finished.then(finish, finish); } catch(_){ finish(); }
    setTimeout(finish, 380);   // never let a stalled animation block navigation
    return;
  }
  mount(id, mode, opts);
}
let navTok = 0, lastPt = null;
stage.addEventListener('pointerdown', e => { const r = stage.getBoundingClientRect(); lastPt = [e.clientX - r.left, e.clientY - r.top]; }, true);
function mount(id, mode, opts = {}){
  Narrator.stop(); stopTour();
  if (cur.inst && cur.instKind !== 'body') cur.inst.destroy();
  if (cur.instKind === 'body') Body3D.detach();
  stage.innerHTML = '';
  const meta = viewMeta(id); cur = {id, meta, inst:null, mode, instKind:null};
  if (mode === 'histo'){
    cur.inst = HistoUI.mount(stage, id, api, opts.slide); cur.instKind = 'histo';
  } else if (id === 'body'){
    try { cur.inst = Body3D.init(stage, api); cur.instKind = 'body'; }
    catch (err){
      stage.innerHTML = `<div class="view lib"><h2>3D view unavailable</h2><p class="empty">This browser could not start WebGL, so the 3D body cannot be drawn. Every other level still works.</p><div class="grid" style="margin-top:14px">${[['kidney','Kidney'],['heart','Heart'],['lung','Lung'],['neuron','Neuron'],['library','Atlas index']].map(([g,l]) => `<button class="card" data-go="${g}"><b>${l} →</b></button>`).join('')}</div></div>`;
      stage.querySelector('.lib').addEventListener('click', e => { const b = e.target.closest('[data-go]'); if (b) go(b.dataset.go); });
      cur.inst = {destroy(){}}; cur.instKind = 'fallback';
    }
  }
  else if (id === 'kidney') cur.inst = KidneyViews.mountOrgan(stage, api);
  else if (id === 'nephron') cur.inst = KidneyViews.mountNephron(stage, api);
  else if (id === 'glomerulus') cur.inst = KidneyViews.mountGlom(stage, api);
  else if (id === 'heart') cur.inst = HeartViews.mountHeart(stage, api);
  else if (id === 'lung') cur.inst = LungViews.mountLung(stage, api);
  else if (id === 'neuron') cur.inst = NeuroViews.mountNeuron(stage, api);
  else if (id === 'library') cur.inst = mountLibrary();
  else if (id.startsWith('st:')) cur.inst = StructViews.mount(stage, id.slice(3), api);
  else if (id.startsWith('rg:')){
    try { cur.inst = RegionViews.mount(stage, id.slice(3), api); }
    catch (err){ stage.innerHTML = `<div class="view lib"><h2>3D view unavailable</h2><p class="empty">This browser could not start WebGL. The 2D views of this region still work.</p><div class="grid" style="margin-top:14px">${[['st:rectsheath','Rectus sheath'],['st:inguinal','Inguinal canal'],['st:spermcord','Spermatic cord']].map(([g,l]) => `<button class="card" data-go="${g}"><b>${l} →</b></button>`).join('')}</div></div>`; stage.querySelector('.lib').addEventListener('click', e => { const b = e.target.closest('[data-go]'); if (b) go(b.dataset.go); }); cur.inst = {destroy(){}}; }
  }
  else if (id.startsWith('cell:')) cur.inst = CellEngine.mount(stage, meta.cell, Object.assign({}, api, {modsChanged: renderCellCtl}));
  renderSpeedDock(); setAnim();
  renderHead(); renderCrumbs(); renderSbar(); renderPlayer(); renderFigKey(); renderInfo(null); renderCtl();
  setTab('guide');
  if (cur.instKind === 'body'){ if (opts.organ) setTimeout(() => cur.inst.select(opts.organ), 30); else if (cur.inst.st.sel) cur.inst.select(null, false); }
  if (opts.select && cur.inst.selectById) cur.inst.selectById(opts.select);
  if (opts.mod && cur.inst.toggleMod && !cur.inst.hasMod(opts.mod)) cur.inst.toggleMod(opts.mod);
  try { history.replaceState(null, '', '#' + id.replace(':', '-') + (mode === 'histo' ? '@' + (opts.slide || HistoUI.slidesFor(id)[0]) : '')); } catch(e){}
  if (window.innerWidth <= 860 && opts.scroll !== false) window.scrollTo({top:0, behavior:'smooth'});
}

function renderHead(){
  const m = cur.meta, h = cur.mode === 'histo' ? HistoUI.meta() : null;
  const lvl = cur.id === 'library' ? m.kicker : `Level ${ladderDepth(cur.id) + 1} · ${m.kicker.replace(/^Level [\d–]+ · /, '')}`;
  vh.innerHTML = `<div class="kicker">${esc(h ? 'Histology · ' + h.kicker : lvl)}</div><h1>${esc(h ? h.title : m.title)}</h1><p>${esc(h ? h.sub : m.sub)}</p>`;
}
function renderCrumbs(){
  const cr = cur.meta.crumbs();
  const nav = $('#crumbs');
  nav.innerHTML = [...cr.map(([l], i) => `<button type="button" data-i="${i}">${esc(l)}</button><span>›</span>`), `<button type="button" aria-current="page">${esc(cur.meta.title)}</button>`].join('');
  nav.onclick = e => { const b = e.target.closest('button[data-i]'); if (!b) return; const [, id, o] = cr[+b.dataset.i]; go(id, Object.assign({mode:'diagram'}, o || {})); };
}
function renderSbar(){
  const slides = HistoUI.slidesFor(cur.id);
  const fig = cur.mode === 'histo' ? HistoUI.meta().fig : cur.meta.fig;
  sbar.hidden = cur.id === 'library';
  sbar.innerHTML = `<div class="cap"><b>Figure</b>${esc(fig)}</div>
    ${slides.length ? `<div class="seg2" role="group" aria-label="View"><button type="button" data-m="diagram" aria-pressed="${cur.mode !== 'histo'}">Diagram</button><button type="button" data-m="histo" aria-pressed="${cur.mode === 'histo'}">Histology</button></div>` : ''}
    <button type="button" class="howbtn" id="howBtn">How to read this</button>`;
  sbar.querySelectorAll('[data-m]').forEach(b => b.onclick = () => { if (b.dataset.m !== cur.mode) mount(cur.id, b.dataset.m); });
  $('#howBtn').onclick = () => { setTab('guide'); figkey.classList.remove('flash'); void figkey.offsetWidth; figkey.classList.add('flash'); figkey.scrollIntoView({behavior:'smooth', block:'start'}); };
}
function renderFigKey(){
  const k = figKey();
  figkey.hidden = !k.length;
  figkey.innerHTML = `<h3>How to read this figure</h3><ul>${k.map(([sw, t]) => `<li><span class="sw">${sw}</span><span>${t}</span></li>`).join('')}</ul>` +
    (cur.meta.more && cur.mode !== 'histo' ? `<h3 style="margin-top:20px">About this cell</h3><p style="margin:0;font-size:14.5px;color:var(--muted)">${esc(cur.meta.more)}</p>` : '') +
    (cur.meta.chips && cur.meta.chips.length && cur.mode !== 'histo' ? `<div class="chips">${cur.meta.chips.map(([k,v]) => `<span class="chip">${esc(k)} <b>${esc(v)}</b></span>`).join('')}</div>` : '');
}

// ---------- sidebar tabs ----------
const TABS = {guide:['#tab-guide','#pane-guide'], details:['#tab-details','#pane-details'], exp:['#tab-exp','#pane-exp']};
function setTab(t){
  Object.entries(TABS).forEach(([k, [b, p]]) => { $(b).setAttribute('aria-selected', k === t); $(p).hidden = k !== t; });
  if (t === 'details') $('#tab-details .dot').hidden = true;
}
Object.entries(TABS).forEach(([k, [b]]) => $(b).onclick = () => setTab(k));

// ---------- narration ----------
const Narrator = (function(){
  let audio = null, utter = null, onSent = null, onEnd = null, raf = 0, voice = null;
  const pickVoice = () => {
    if (voice || !('speechSynthesis' in window)) return voice;
    const vs = speechSynthesis.getVoices().filter(v => /^en(-|_)/i.test(v.lang));
    const pref = [/natural/i, /neural/i, /premium/i, /enhanced/i, /google (us|uk) english/i, /samantha/i, /daniel/i];
    for (const re of pref){ const v = vs.find(x => re.test(x.name)); if (v) return (voice = v); }
    return (voice = vs[0] || null);
  };
  try { speechSynthesis.onvoiceschanged = () => { voice = null; pickVoice(); }; } catch(_){}
  function stop(){ cancelAnimationFrame(raf); if (audio){ audio.onended = null; audio.pause(); audio = null; } try { speechSynthesis.cancel(); } catch(_){} utter = null; onEnd = null; bar(false); }
  function bar(on){ const b = $('#vbar'); if (b) b.classList.toggle('on', on); }
  function speakFallback(sents, i){
    if (i >= sents.length){ const f = onEnd; onEnd = null; bar(false); f && f(); return; }
    onSent && onSent(i);
    try {
      utter = new SpeechSynthesisUtterance(Speech.speakable(sents[i]));
      const v = pickVoice(); if (v) utter.voice = v;
      utter.rate = 0.98; utter.pitch = 1;
      utter.onend = () => { if (utter) setTimeout(() => speakFallback(sents, i + 1), 260); };
      utter.onerror = () => { if (utter) speakFallback(sents, i + 1); };
      speechSynthesis.speak(utter);
    } catch(_){ const f = onEnd; onEnd = null; f && f(); }
  }
  function play(html, sentCb, endCb){
    stop(); onSent = sentCb; onEnd = endCb; bar(true);
    const sents = Speech.sentences(html), key = Speech.keyFor(html), rec = (window.NARR || {})[key];
    if (rec){
      audio = new Audio('audio/' + key + '.mp4');
      audio.playbackRate = 1;
      const tick = () => { if (!audio) return; const t = audio.currentTime; let k = 0; rec.t.forEach((s, j) => { if (t >= s - 0.05) k = j; }); onSent && onSent(k); raf = requestAnimationFrame(tick); };
      audio.onended = () => { cancelAnimationFrame(raf); bar(false); const f = onEnd; onEnd = null; audio = null; f && f(); };
      audio.onerror = () => { cancelAnimationFrame(raf); audio = null; speakFallback(sents, 0); };
      audio.play().then(() => { raf = requestAnimationFrame(tick); }).catch(() => { audio = null; speakFallback(sents, 0); });
      return;
    }
    speakFallback(sents, 0);
  }
  return {play, stop, recorded: html => !!(window.NARR || {})[Speech.keyFor(html)]};
})();

// ---------- tour player ----------
const ICON = {prev:'<svg viewBox="0 0 24 24"><path d="M6 5h2v14H6zM20 5v14L9 12z"/></svg>', next:'<svg viewBox="0 0 24 24"><path d="M16 5h2v14h-2zM4 5v14l11-7z"/></svg>', play:'<svg viewBox="0 0 24 24"><path d="M7 4v16l13-8z"/></svg>', pause:'<svg viewBox="0 0 24 24"><path d="M6 4h4v16H6zM14 4h4v16h-4z"/></svg>'};
const tour = {i:0, playing:false, timer:null, narrate:true, steps:[], startT:0, dur:0};
try { const v = localStorage.getItem('corpus.narrate'); if (v !== null) tour.narrate = v === '1'; } catch(_){}
function renderPlayer(){
  tour.steps = (cur.mode === 'histo' ? HistoUI.tour() : null) || (cur.inst && cur.inst.tour) || (cur.meta.cell && cur.meta.cell.tour) || (cur.id === 'body' ? TOURS.body : []);
  tour.i = 0;
  if (!tour.steps.length){ player.hidden = true; return; }
  player.hidden = false;
  player.innerHTML = `<div class="row"><span class="kicker" style="margin-right:6px">Guided tour</span>
      <button class="pbtn" id="tPrev" aria-label="Previous step">${ICON.prev}</button>
      <button class="pbtn main" id="tPlay" aria-label="Play tour">${ICON.play}</button>
      <button class="pbtn" id="tNext" aria-label="Next step">${ICON.next}</button>
      <span class="step" id="tStep"></span></div>
    <div class="cap" id="tCap" aria-live="polite"></div><div class="prog"><i id="tProg"></i></div>
    <div class="voicebar" id="vbar"><span class="wave"><i></i><i></i><i></i><i></i></span><span id="vtxt"></span></div>
    <div class="row" style="margin-top:10px;gap:14px">
      <label class="tog"><input type="checkbox" id="tNar" ${tour.narrate?'checked':''}> Narration</label>
      <label class="tog">Animation speed <select class="sm" id="aSpd">${SPEEDS.map(v => `<option value="${v}" ${v===animSpeed?'selected':''}>${fmtSpeed(v)}</option>`).join('')}</select></label>
      <label class="tog"><input type="checkbox" id="aFrz" ${animFrozen?'checked':''}> Pause animation</label></div>`;
  $('#tPrev').onclick = () => showStep(tour.i - 1, true);
  $('#tNext').onclick = () => showStep(tour.i + 1, true);
  $('#tPlay').onclick = () => tour.playing ? stopTour() : startTour();
  $('#tNar').onchange = e => { tour.narrate = e.target.checked; try { localStorage.setItem('corpus.narrate', tour.narrate ? '1' : '0'); } catch(_){} if (!tour.narrate) Narrator.stop(); voiceText(); };
  $('#aSpd').onchange = e => setAnim(+e.target.value, false);
  $('#aFrz').onchange = e => setAnim(animSpeed, e.target.checked);
  showStep(0, false, true);
}
function voiceText(){
  const el = $('#vtxt'); if (!el) return;
  const s = tour.steps[tour.i];
  el.textContent = !tour.narrate ? 'Narration off' : (s && Narrator.recorded(s.text) ? 'Recorded narration · press play' : 'Narration uses your browser’s voice');
}
function showStep(i, manual, quiet){
  if (!tour.steps.length) return;
  tour.i = Math.max(0, Math.min(tour.steps.length - 1, i));
  const s = tour.steps[tour.i], sents = Speech.sentences(s.text);
  $('#tCap').innerHTML = sents.map((x, k) => `<span class="snt" data-k="${k}">${x}</span>`).join(' ');
  $('#tStep').textContent = `Step ${tour.i + 1} of ${tour.steps.length}`;
  if (!quiet && cur.inst.focus) cur.inst.focus(s.focus || []);
  clearTimeout(tour.timer); Narrator.stop(); voiceText();
  const hl = k => $('#tCap') && $('#tCap').querySelectorAll('.snt').forEach(e => e.classList.toggle('on', +e.dataset.k === k));
  if (tour.playing){
    tour.startT = performance.now();
    if (tour.narrate){
      const rec = (window.NARR || {})[Speech.keyFor(s.text)];
      tour.dur = rec ? rec.d * 1000 : Math.max(5000, Speech.plain(s.text).length * 70);
      tour.timer = setTimeout(advance, tour.dur * 2 + 4000);   // safety net if audio never ends
      Narrator.play(s.text, hl, () => { hl(-1); tour.timer = setTimeout(advance, 700); });
    } else {
      tour.dur = Math.max(5000, Speech.plain(s.text).length * 62);
      tour.timer = setTimeout(advance, tour.dur);
    }
    prog();
  } else {
    $('#tProg').style.width = ((tour.i + 1) / tour.steps.length * 100) + '%';
    if (manual && tour.narrate) Narrator.play(s.text, hl, () => hl(-1));
  }
}
function advance(){ clearTimeout(tour.timer); if (!tour.playing) return; if (tour.i >= tour.steps.length - 1){ stopTour(); return; } showStep(tour.i + 1); }
function prog(){ if (!tour.playing) return; const el = $('#tProg'); if (!el) return; const u = Math.min(1, (performance.now() - tour.startT) / tour.dur); el.style.width = ((tour.i + u) / tour.steps.length * 100) + '%'; requestAnimationFrame(prog); }
function startTour(){ tour.playing = true; $('#tPlay').innerHTML = ICON.pause; $('#tPlay').setAttribute('aria-label','Pause tour'); showStep(tour.i >= tour.steps.length - 1 ? 0 : tour.i); }
function stopTour(){ tour.playing = false; clearTimeout(tour.timer); Narrator.stop(); const b = $('#tPlay'); if (b){ b.innerHTML = ICON.play; b.setAttribute('aria-label','Play tour'); } }

// ---------- selection card ----------
function renderInfo(o){
  curInfo = o;
  if (!o){
    const hint = cur.mode === 'histo' ? 'Click any structure on the slide to identify it.' : cur.id && cur.id.startsWith('cell:') ? 'Click any pump, channel, carrier or receptor in the figure. Its gene, job, regulation, drugs and diseases will appear here.' : cur.id === 'body' ? 'Click an organ to select it. Double-click to zoom in.' : cur.id && cur.id.startsWith('rg:') ? 'Click any layer, muscle, nerve or vessel in the 3D view for its attachments, supply, actions and clinical notes.' : 'Click any labelled structure in the figure for details.';
    info.innerHTML = `<div class="kicker">Nothing selected</div><p class="empty" style="margin-top:6px">${hint}</p>`;
    return;
  }
  info.innerHTML = `<div class="kicker">${esc(o.kicker || 'Selection')}</div><h2>${esc(o.title)}</h2>${o.gene ? `<div class="gene">${esc(o.gene)}</div>` : ''}${o.html || ''}`;
  const tabD = $('#tab-details'); if (tabD.getAttribute('aria-selected') !== 'true') $('#tab-details .dot').hidden = false;
}
info.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.go) go(b.dataset.go, b.dataset.mode ? {mode: b.dataset.mode} : {});
  else if (b.dataset.mod && curInfo && curInfo.onMod) curInfo.onMod(b.dataset.mod);
  else if (b.dataset.act && curInfo && curInfo.onAct) curInfo.onAct(b.dataset.act);
});
ctl.addEventListener('click', e => { const b = e.target.closest('button[data-go]'); if (b) go(b.dataset.go); });

// ---------- controls ----------
function renderCtl(){
  const tabE = $('#tab-exp');
  tabE.hidden = false; tabE.textContent = 'Experiment';
  if (cur.mode === 'histo'){ tabE.textContent = 'Slide'; HistoUI.controls(ctl); return; }
  if (cur.meta.cell) return renderCellCtl();
  if (cur.inst.controls){ if (cur.id.startsWith('st:') || cur.id.startsWith('rg:')) tabE.textContent = 'Explore'; cur.inst.controls(ctl); return; }
  if (cur.id === 'body'){
    tabE.textContent = 'Explore';
    ctl.innerHTML = `<h3>Zoom in, one level at a time</h3><div class="mods">${[['kidney','Kidney → nephron → cells'],['heart','Heart → heart wall → myocyte'],['st:lungs','Lungs → acinus → alveolus'],['st:cns','Brain → neuron → action potential'],['st:stomach','Stomach → gastric gland → parietal cell'],['st:smallint','Intestine → villus → enterocyte'],['st:liver','Liver → lobule → hepatocyte'],['st:pancreas','Pancreas → lobule → β cell'],['st:thyroid','Thyroid → follicle → thyrocyte']].map(([g,l]) => `<button class="mod" data-kind="state" data-go="${g}">${l}</button>`).join('')}</div>
      <h3>Regional anatomy</h3><div class="mods"><button class="mod" data-kind="drug" data-go="rg:shoulder">Regional 3D atlas: 31 regions, 3,900 structures →</button><button class="mod" data-kind="drug" data-go="rg:aaw">Anterolateral abdominal wall: 3D dissection →</button><button class="mod" data-kind="state" data-go="st:inguinal">Inguinal canal →</button><button class="mod" data-kind="state" data-go="st:rectsheath">Rectus sheath →</button></div>
      <p class="empty" style="margin-top:14px">The 3D body is BodyParts3D, an MRI-based reference anatomy with every bone, muscle, vessel and organ as its own selectable structure (see Source &amp; credits). The organ, tissue and cell levels hold the detailed physiology.</p>`;
    return;
  }
  tabE.hidden = true; ctl.innerHTML = '';
}
function renderCellCtl(){
  const d = cur.meta.cell, inst = cur.inst; if (!inst) return;
  const kinds = [['hormone','Hormones & signals','Switch on a hormone to see what it changes.'],['drug','Drugs','Switch on a drug to see which proteins it blocks or boosts.'],['disease','Diseases','Switch on a disease to see which protein is broken.'],['state','Body states','Change the conditions around the cell.']];
  const active = inst.mods();
  let h = `<p class="empty" style="margin:0 0 6px">Turn these on and off; the figure updates straight away. You can combine them.</p>`;
  kinds.forEach(([k, l, help]) => { const ms = (d.mods||[]).filter(m => m.kind === k); if (!ms.length) return; h += `<h3>${l}</h3><div class="mods">${ms.map(m => `<button class="mod" data-kind="${m.kind}" data-mod="${m.id}" aria-pressed="${active.has(m.id)}">${esc(m.label)}</button>`).join('')}</div>`; });
  const act = (d.mods||[]).filter(m => active.has(m.id));
  if (act.length) h += `<h3>What is happening now</h3><div class="moddesc">${act.map(m => `<div data-kind="${m.kind}"><b>${esc(m.label)}.</b> ${esc(m.desc)}</div>`).join('')}</div>`;
  h += `<h3>Find a protein</h3><div class="mods">${d.transporters.map(t => `<button class="mod" data-tr="${t.id}" data-kind="${t.mem==='ap'?'hormone':'state'}">${esc(t.label)}</button>`).join('')}</div>`;
  h += `<h3>Test yourself</h3><button class="btn ghost" id="cq">Quiz: find the protein</button>`;
  const par = (LADDER['cell:' + d.id] || [])[0];
  const sib = Object.values(CELLS).filter(c => c.id !== d.id && (LADDER['cell:' + c.id] || [])[0] === par);
  if (par) h += `<h3>Zoom out</h3><div class="mods"><button class="mod" data-kind="hormone" data-go="${par}">← ${esc(StructViews.nextName(par))}</button></div>`;
  if (sib.length) h += `<h3>Other cells here</h3><div class="mods">${sib.map(c => `<button class="mod" data-kind="state" data-go="cell:${c.id}">${esc(c.short)}</button>`).join('')}</div>`;
  ctl.innerHTML = h;
  ctl.querySelectorAll('[data-mod]').forEach(b => b.onclick = () => inst.toggleMod(b.dataset.mod));
  ctl.querySelectorAll('[data-tr]').forEach(b => b.onclick = () => inst.selectById(b.dataset.tr));
  $('#cq').onclick = () => inst.quiz();
}

// ---------- library ----------
function mountLibrary(){
  const el = document.createElement('div'); el.className = 'view lib';
  const card = (go, kicker, title, sub, mode, slide) => `<button class="card" data-go="${go}" ${mode ? `data-mode="${mode}"` : ''} ${slide ? `data-slide="${slide}"` : ''}><span class="kicker">${esc(kicker)}</span><b>${esc(title)}</b><small>${esc(sub)}</small></button>`;
  const kids = p => Object.keys(LADDER).filter(k => LADDER[k][0] === p);
  const sub = id => id.startsWith('cell:') ? CELLS[id.slice(5)].transporters.length + ' proteins' : (viewMeta(id).sub || '').split('. ')[0];
  let h = `<h2>Regional anatomy</h2><p class="empty" style="margin:0 0 10px">Dissect a body region layer by layer, then zoom into its key structures.</p><div class="grid">${window.Regional ? Object.entries(Regional.META).map(([k, M]) => card('rg:' + k, M.kicker.replace('Regional anatomy · ', '3D atlas · '), M.title, M.sub.split(', ').slice(0, 3).join(', '))).join('') : ''}${card('rg:aaw', '3D dissection', 'Anterolateral abdominal wall', '10 layers, nerves, vessels, incisions, hernias')}${['st:rectsheath','st:inguinal','st:spermcord'].filter(v => STRUCT[v.slice(3)]).map(v => card(v, '2D section', viewMeta(v).title, sub(v))).join('')}</div>
    <h2>Zoom ladders</h2><p class="empty" style="margin:0 0 10px">Each row goes one level deeper, left to right: organ, then its parts, then cells.</p>`;
  kids('body').filter(t => !t.startsWith('rg:')).forEach(top => {
    const rows = []; const walk = (id, d) => { (rows[d] = rows[d] || []).push(id); kids(id).forEach(k => walk(k, d + 1)); }; walk(top, 0);
    h += `<div class="ladder">${rows.map((r, d) => `<div class="lrow"><span class="kicker">Level ${d + 2}</span><div class="grid">${r.map(id => card(id, '', viewMeta(id).title, sub(id))).join('')}</div></div>`).join('')}</div>`;
  });
  h += `<h2>Histology slides (${Object.keys(HISTO).length})</h2><div class="grid">${Object.entries(HISTO).map(([k, s]) => card(s.view, 'Slide · ' + s.stain, s.title, s.features.length + ' labelled structures', 'histo', k)).join('')}</div>`;
  const drugs = [];
  Object.values(CELLS).forEach(c => (c.mods||[]).forEach(m => { if (m.kind === 'drug' || m.kind === 'disease') drugs.push({c, m}); }));
  const tab = kind => `<div class="tw"><table class="drugtable"><thead><tr><th>${kind === 'drug' ? 'Drug' : 'Disease'}</th><th>Where it acts</th><th>Mechanism</th></tr></thead><tbody>${drugs.filter(x => x.m.kind === kind).sort((a,b) => a.m.label.localeCompare(b.m.label)).map(({c, m}) => `<tr><td><button data-go="cell:${c.id}" data-mod="${m.id}">${esc(m.label)}</button></td><td>${esc(c.short)}</td><td>${esc(m.desc.split('. ')[0])}.</td></tr>`).join('')}</tbody></table></div>`;
  h += `<h2>Pharmacology index</h2>${tab('drug')}<h2>Disease index</h2>${tab('disease')}`;
  el.innerHTML = h;
  el.addEventListener('click', e => { const b = e.target.closest('[data-go]'); if (b){ const o = {}; if (b.dataset.mod) o.mod = b.dataset.mod; if (b.dataset.mode){ o.mode = b.dataset.mode; } if (b.dataset.slide) o.slide = b.dataset.slide; go(b.dataset.go, o); } });
  stage.appendChild(el);
  return {destroy(){ el.remove(); }};
}

// ---------- search ----------
const INDEX = [];
(function build(){
  Object.entries(Body3D.ORGANS).forEach(([id, o]) => INDEX.push({t:o.name, s:o.desc, k:'organ', go:'body', o:{organ:id}}));
  [['kidney','Kidney section'],['nephron','Nephron'],['glomerulus','Glomerulus / filtration barrier'],['heart','Cardiac cycle / Wiggers diagram'],['lung','Alveolus / gas exchange / oxygen dissociation'],['neuron','Action potential / Hodgkin–Huxley']].forEach(([g, t]) => INDEX.push({t, s:VIEWS[g].sub, k:'level', go:g, o:{mode:'diagram'}}));
  Object.entries(STRUCT).forEach(([k, D]) => { INDEX.push({t:D.title, s:D.sub, k:'level', go:'st:' + k, o:{mode:'diagram'}}); D.parts.forEach(([id, name, desc]) => { if (!id.startsWith('zoom')) INDEX.push({t:name, s:D.title + ' · ' + desc.split('. ')[0], x:desc, k:'structure', go:'st:' + k, o:{select:id, mode:'diagram'}}); }); });
  if (window.RegionViews){ Object.entries(RegionViews.META).forEach(([k, M]) => INDEX.push({t:M.title, s:M.sub, k:'region', go:'rg:' + k, o:{}})); RegionViews.INDEX.forEach(it => INDEX.push(it)); }
  KidneyViews.SEGS.forEach(sg => INDEX.push({t:sg.name, s:sg.reab, k:'segment', go:'cell:' + sg.cell, o:{mode:'diagram'}}));
  Object.entries(HISTO).forEach(([k, s]) => { INDEX.push({t:s.title + ' (histology)', s:s.sub, k:'slide', go:s.view, o:{mode:'histo', slide:k}}); s.features.forEach(([fid, label, desc]) => INDEX.push({t:label, s:s.title + ' · ' + desc.split('. ')[0], x:desc, k:'histology', go:s.view, o:{mode:'histo', slide:k, select:fid}})); });
  Object.values(CELLS).forEach(c => {
    INDEX.push({t:c.name, s:c.overview, k:'cell', go:'cell:' + c.id, o:{mode:'diagram'}});
    c.transporters.forEach(t => INDEX.push({t:t.label + (t.name && t.name !== t.label ? ' · ' + t.name : ''), g:t.gene, s:c.short + ' · ' + (t.mem === 'ap' ? 'apical' : 'basolateral'), x:[t.drugs, t.dis].join(' '), k:'transporter', go:'cell:' + c.id, o:{select:t.id, mode:'diagram'}}));
    (c.mods||[]).forEach(m => INDEX.push({t:m.label, s:c.short + ' · ' + m.desc.split('. ')[0], x:m.desc, k:m.kind, go:'cell:' + c.id, o:{mod:m.id, mode:'diagram'}}));
  });
})();
const q = $('#q'), res = $('#results');
let hits = [], hi = 0;
function search(v){
  v = v.trim().toLowerCase(); if (v.length < 2){ res.hidden = true; return; }
  const sc = it => { const t = it.t.toLowerCase(), g = (it.g || '').toLowerCase(); if (t.startsWith(v)) return 5; if (g.split(/[\s·,]+/).some(w => w.startsWith(v))) return 4.5; if (t.includes(v)) return 4; if (g.includes(v)) return 3.5; if ((it.s || '').toLowerCase().includes(v)) return 2; if ((it.x || '').toLowerCase().includes(v)) return 1; return 0; };
  hits = INDEX.map(it => [sc(it), it]).filter(x => x[0] > 0).sort((a,b) => b[0] - a[0]).slice(0, 24).map(x => x[1]);
  hi = 0;
  res.innerHTML = hits.length ? hits.map((it, i) => `<button type="button" data-i="${i}" class="${i===0?'on':''}"><b>${esc(it.t)}</b><em>${esc(it.k)}</em><small>${esc(it.g ? it.g + ' · ' : '')}${esc((it.s || '').slice(0, 110))}</small></button>`).join('') : `<p class="empty" style="padding:8px 10px">Nothing matches “${esc(v)}”. Try a gene (SLC12A1), a drug (furosemide), a disease (Bartter) or a tissue (podocyte).</p>`;
  res.hidden = false;
}
function pick(i){ const it = hits[i]; if (!it) return; res.hidden = true; q.value = ''; q.blur(); go(it.go, it.o || {}); }
q.addEventListener('input', () => search(q.value));
q.addEventListener('keydown', e => { if (res.hidden) return; if (e.key === 'ArrowDown' || e.key === 'ArrowUp'){ e.preventDefault(); hi = (hi + (e.key === 'ArrowDown' ? 1 : -1) + hits.length) % hits.length; res.querySelectorAll('button').forEach((b, i) => b.classList.toggle('on', i === hi)); } else if (e.key === 'Enter'){ e.preventDefault(); pick(hi); } else if (e.key === 'Escape'){ res.hidden = true; } });
res.addEventListener('click', e => { const b = e.target.closest('button[data-i]'); if (b) pick(+b.dataset.i); });
document.addEventListener('click', e => { if (!e.target.closest('.search')) res.hidden = true; });
document.addEventListener('keydown', e => { if (e.key === '/' && document.activeElement !== q && !e.target.closest('input,select,textarea')){ e.preventDefault(); q.focus(); } });

$('#home').onclick = () => go('body', {mode:'diagram'});
$('#libBtn').onclick = () => go('library', {mode:'diagram'});
const rgb = $('#rgBtn'); if (rgb) rgb.onclick = () => go(window.Regional ? 'rg:shoulder' : 'rg:aaw', {mode:'diagram'});
window.CorpusApp = { go, mount, setTab, refreshHead: () => { renderHead(); renderSbar(); renderFigKey(); renderPlayer(); } };

// ---------- boot ----------
const [hv, hs] = decodeURIComponent((location.hash || '').slice(1)).split('@');
const h = hv.replace('-', ':');
const start = h && (VIEWS[h] || (h.startsWith('cell:') && CELLS[h.slice(5)]) || (h.startsWith('st:') && STRUCT[h.slice(3)]) || (h.startsWith('rg:') && window.RegionViews && RegionViews.has(h.slice(3)))) ? h : 'body';
const bootOpts = Object.assign({scroll:false}, hs && HistoUI.slidesFor(start).includes(hs) ? {mode:'histo', slide:hs} : {});
if (typeof THREE === 'undefined' && start === 'body'){ go('kidney'); }
else go(start, bootOpts);
})();
