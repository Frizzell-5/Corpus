// App shell: view router, breadcrumbs, guided-tour player, selection card, search and atlas index.
(function(){
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const stage = $('#stage'), vh = $('#vh'), player = $('#player'), info = $('#info'), ctl = $('#ctl'), tip = $('#tip');

const VIEWS = {
  body:{title:'Human body', kicker:'Level 1 · Whole body', sub:'Rotate, zoom and peel away systems. Click an organ to learn about it; double-click (or use the button) to zoom into its tissue, cells and molecules.', chips:[['Systems','10'],['Deep zoom paths','15+'],['Cells modelled',String(Object.keys(CELLS).length)]], crumbs:() => []},
  kidney:{title:'Kidney', kicker:'Level 2 · Organ', sub:'Coronal section. Click any region, follow the vessels from renal artery to cortical radiate, then dive into a nephron.', chips:[['Mass','≈ 150 g'],['Blood flow','≈ 1.1 L/min'],['Nephrons','≈ 1 million']], crumbs:() => [['Body','body',{organ:'kidney'}]]},
  nephron:{title:'Nephron', kicker:'Level 3 · Functional unit', sub:'Every segment of a juxtamedullary nephron on its real cortico-medullary zone. Moving particles are filtrate: colour = osmolality, disappearing = reabsorbed. Click a segment to see its cells.', chips:[['Filtered','180 L/day'],['Excreted','≈ 1.5 L/day'],['Gradient','300 → 1200 mOsm/kg']], crumbs:() => [['Body','body',{organ:'kidney'}],['Kidney','kidney']]},
  glomerulus:{title:'Glomerular filtration barrier', kicker:'Level 4 · Ultrastructure', sub:'Endothelium, basement membrane and podocytes, with live Starling forces. Change arteriolar tone and pressures and watch GFR respond.', chips:[['GFR','≈ 125 mL/min'],['Barrier','≈ 0.3 µm'],['Albumin sieving','< 0.1%']], crumbs:() => [['Body','body',{organ:'kidney'}],['Kidney','kidney'],['Nephron','nephron']]},
  heart:{title:'Heart & cardiac cycle', kicker:'Level 2 · Organ', sub:'Valves, chamber volumes and the conduction wave, synchronised with a live Wiggers diagram and pressure–volume loop.', chips:[['Cardiac output','≈ 5 L/min'],['EF','55–70%'],['BP','120/80']], crumbs:() => [['Body','body',{organ:'heart'}]]},
  lung:{title:'Alveolus & gas exchange', kicker:'Level 2–3 · Tissue', sub:'O₂ and CO₂ crossing the blood–gas barrier, the oxyhaemoglobin curve and capillary equilibration. Change altitude, ventilation and disease.', chips:[['Alveoli','≈ 480 million'],['Surface','≈ 70 m²'],['Barrier','≈ 0.3 µm']], crumbs:() => [['Body','body',{organ:'lungs'}]]},
  neuron:{title:'Action potential', kicker:'Level 3 · Membrane', sub:'A live Hodgkin–Huxley axon: Na⁺ and K⁺ channel gates, currents and pharmacology.', chips:[['Resting','−65 mV'],['Peak','≈ +40 mV'],['Duration','≈ 1–2 ms']], crumbs:() => [['Body','body',{organ:'brain'}]]},
  library:{title:'Atlas index', kicker:'Everything in Corpus', sub:'Every zoom level, cell and drug, in one place.', chips:[], crumbs:() => []},
};
const ORG_OF = {stomach:'stomach', smallint:'smallint', liver:'liver', pancreas:'pancreas', thyroid:'thyroid'};
function viewMeta(id){
  if (id.startsWith('cell:')){
    const d = CELLS[id.slice(5)];
    const cr = d.parent === 'nephron' ? [['Body','body',{organ:'kidney'}],['Kidney','kidney'],['Nephron','nephron']]
      : d.parent === 'heart' ? [['Body','body',{organ:'heart'}],['Heart','heart']]
      : d.parent === 'lung' ? [['Body','body',{organ:'trachea'}],['Lung','lung']]
      : [['Body','body',{organ:ORG_OF[d.organ] || d.organ}],[Body3D.ORGANS[d.organ]?.name || d.organ,'body',{organ:d.organ}]];
    return {title:d.name, kicker:d.kicker, sub:d.overview, chips:d.chips || [], crumbs:() => cr, cell:d};
  }
  return VIEWS[id];
}

// ---------- shared API for views ----------
const api = {
  select(o){ renderInfo(o); },
  go(id, opts){ go(id, opts); },
  tip(e, title, sub){
    if (!e){ tip.hidden = true; return; }
    tip.hidden = false; tip.innerHTML = `${esc(title)}${sub ? `<small>${esc(sub)}</small>` : ''}`;
    const x = Math.min(window.innerWidth - tip.offsetWidth - 8, e.clientX + 14), y = Math.min(window.innerHeight - tip.offsetHeight - 8, e.clientY + 14);
    tip.style.left = x + 'px'; tip.style.top = y + 'px';
  }
};

let cur = {id:null, inst:null, meta:null}, curInfo = null;
const tour = {i:0, playing:false, timer:null, narrate:false, steps:[], startT:0, dur:0};
let animSpeed = 1, animFrozen = false;

function go(id, opts = {}){
  if (!id) return;
  if (id.startsWith('cell:') && !CELLS[id.slice(5)]) return;
  stopTour();
  if (cur.inst && cur.id !== 'body') cur.inst.destroy();
  if (cur.id === 'body') Body3D.detach();
  stage.innerHTML = '';
  const meta = viewMeta(id); cur = {id, meta, inst:null};
  if (id === 'body'){
    try { cur.inst = Body3D.init(stage, api); }
    catch (err){
      stage.innerHTML = `<div class="view lib"><h2>3D view unavailable</h2><p class="empty">This browser could not start WebGL, so the 3D body cannot be drawn. Every other level still works.</p><div class="grid" style="margin-top:14px">${[['kidney','Kidney'],['heart','Heart'],['lung','Lung'],['neuron','Neuron'],['library','Atlas index']].map(([g,l]) => `<button class="card" data-go="${g}"><b>${l} →</b></button>`).join('')}</div></div>`;
      stage.querySelector('.lib').addEventListener('click', e => { const b = e.target.closest('[data-go]'); if (b) go(b.dataset.go); });
      cur.id = 'body-fallback';
      cur.inst = {destroy(){}};
    }
  }
  else if (id === 'kidney') cur.inst = KidneyViews.mountOrgan(stage, api);
  else if (id === 'nephron') cur.inst = KidneyViews.mountNephron(stage, api);
  else if (id === 'glomerulus') cur.inst = KidneyViews.mountGlom(stage, api);
  else if (id === 'heart') cur.inst = HeartViews.mountHeart(stage, api);
  else if (id === 'lung') cur.inst = LungViews.mountLung(stage, api);
  else if (id === 'neuron') cur.inst = NeuroViews.mountNeuron(stage, api);
  else if (id === 'library') cur.inst = mountLibrary();
  else if (id.startsWith('cell:')) cur.inst = CellEngine.mount(stage, meta.cell, Object.assign({}, api, {modsChanged: renderCellCtl}));
  cur.inst.setSpeed && cur.inst.setSpeed(animSpeed);
  cur.inst.setPlaying && cur.inst.setPlaying(!animFrozen);
  renderHead(); renderCrumbs(); renderPlayer(); renderInfo(null); renderCtl();
  if (cur.id === 'body'){ if (opts.organ) setTimeout(() => cur.inst.select(opts.organ), 30); else cur.inst.resetView && cur.inst.st.sel && cur.inst.select(null, false); }
  if (opts.select && cur.inst.selectById) cur.inst.selectById(opts.select);
  if (opts.mod && cur.inst.toggleMod && !cur.inst.hasMod(opts.mod)) cur.inst.toggleMod(opts.mod);
  try { history.replaceState(null, '', '#' + id.replace(':', '-')); } catch(e){}
  if (window.innerWidth <= 860 && opts.scroll !== false) window.scrollTo({top:0, behavior:'smooth'});
}

function renderHead(){
  const m = cur.meta;
  vh.innerHTML = `<div class="kicker">${esc(m.kicker)}</div><h1>${esc(m.title)}</h1><p>${esc(m.sub)}</p>` +
    (m.chips && m.chips.length ? `<div class="chips">${m.chips.map(([k,v]) => `<span class="chip">${esc(k)} <b>${esc(v)}</b></span>`).join('')}</div>` : '');
}
function renderCrumbs(){
  const cr = cur.meta.crumbs();
  const nav = $('#crumbs');
  nav.innerHTML = [...cr.map(([l, id, o], i) => `<button type="button" data-i="${i}">${esc(l)}</button><span>›</span>`), `<button type="button" aria-current="page">${esc(cur.id === 'body' ? 'Human body' : cur.meta.title)}</button>`].join('');
  nav.onclick = e => { const b = e.target.closest('button[data-i]'); if (!b) return; const [, id, o] = cr[+b.dataset.i]; go(id, o || {}); };
}

// ---------- tour player ----------
const ICON = {prev:'<svg viewBox="0 0 24 24"><path d="M6 5h2v14H6zM20 5v14L9 12z"/></svg>', next:'<svg viewBox="0 0 24 24"><path d="M16 5h2v14h-2zM4 5v14l11-7z"/></svg>', play:'<svg viewBox="0 0 24 24"><path d="M7 4v16l13-8z"/></svg>', pause:'<svg viewBox="0 0 24 24"><path d="M6 4h4v16H6zM14 4h4v16h-4z"/></svg>'};
function renderPlayer(){
  tour.steps = (cur.inst && cur.inst.tour) || (cur.meta.cell && cur.meta.cell.tour) || (cur.id === 'body' ? BODY_TOUR : []);
  tour.i = 0;
  if (!tour.steps.length){ player.hidden = true; return; }
  player.hidden = false;
  player.innerHTML = `<div class="row"><span class="kicker" style="margin-right:6px">Guided tour</span>
      <button class="pbtn" id="tPrev" aria-label="Previous step">${ICON.prev}</button>
      <button class="pbtn main" id="tPlay" aria-label="Play tour">${ICON.play}</button>
      <button class="pbtn" id="tNext" aria-label="Next step">${ICON.next}</button>
      <span class="step" id="tStep"></span></div>
    <div class="cap" id="tCap" aria-live="polite"></div><div class="prog"><i id="tProg"></i></div>
    <div class="row" style="margin-top:10px;gap:14px">
      <label class="tog"><input type="checkbox" id="tNar" ${tour.narrate?'checked':''}> Narrate aloud</label>
      <label class="tog">Speed <select class="sm" id="aSpd">${[0.25,0.5,1,2].map(v => `<option value="${v}" ${v===animSpeed?'selected':''}>${v}×</option>`).join('')}</select></label>
      <label class="tog"><input type="checkbox" id="aFrz" ${animFrozen?'checked':''}> Freeze animation</label></div>`;
  $('#tPrev').onclick = () => showStep(tour.i - 1, true);
  $('#tNext').onclick = () => showStep(tour.i + 1, true);
  $('#tPlay').onclick = () => tour.playing ? stopTour() : startTour();
  $('#tNar').onchange = e => { tour.narrate = e.target.checked; if (!tour.narrate) try { speechSynthesis.cancel(); } catch(_){} };
  $('#aSpd').onchange = e => { animSpeed = +e.target.value; cur.inst.setSpeed && cur.inst.setSpeed(animSpeed); };
  $('#aFrz').onchange = e => { animFrozen = e.target.checked; cur.inst.setPlaying && cur.inst.setPlaying(!animFrozen); };
  showStep(0, false, true);
}
function showStep(i, manual, quiet){
  if (!tour.steps.length) return;
  tour.i = Math.max(0, Math.min(tour.steps.length - 1, i));
  const s = tour.steps[tour.i];
  $('#tCap').innerHTML = s.text;
  $('#tStep').textContent = `${tour.i + 1} / ${tour.steps.length}`;
  if (!quiet && cur.inst.focus) cur.inst.focus(s.focus || []);
  clearTimeout(tour.timer);
  try { speechSynthesis.cancel(); } catch(_){}
  if (tour.playing){
    const plain = s.text.replace(/<[^>]+>/g, '');
    tour.dur = Math.max(5000, plain.length * 62); tour.startT = performance.now();
    let spoke = false;
    if (tour.narrate){ try { const u = new SpeechSynthesisUtterance(plain.replace(/≈/g,'about ').replace(/→/g,' to ')); u.rate = 1.02; u.onend = () => advance(); speechSynthesis.speak(u); spoke = true; } catch(_){} }
    if (!spoke) tour.timer = setTimeout(advance, tour.dur);
    else tour.timer = setTimeout(advance, tour.dur * 2.5);
    prog();
  } else $('#tProg').style.width = ((tour.i + 1) / tour.steps.length * 100) + '%';
}
function advance(){ clearTimeout(tour.timer); if (!tour.playing) return; if (tour.i >= tour.steps.length - 1){ stopTour(); return; } showStep(tour.i + 1); }
function prog(){ if (!tour.playing) return; const el = $('#tProg'); if (!el) return; const u = Math.min(1, (performance.now() - tour.startT) / tour.dur); el.style.width = ((tour.i + u) / tour.steps.length * 100) + '%'; requestAnimationFrame(prog); }
function startTour(){ tour.playing = true; $('#tPlay').innerHTML = ICON.pause; $('#tPlay').setAttribute('aria-label','Pause tour'); showStep(tour.i >= tour.steps.length - 1 ? 0 : tour.i); }
function stopTour(){ tour.playing = false; clearTimeout(tour.timer); try { speechSynthesis.cancel(); } catch(_){} const b = $('#tPlay'); if (b){ b.innerHTML = ICON.play; b.setAttribute('aria-label','Play tour'); } }

const BODY_TOUR = [
  {text:'Welcome to <b>Corpus</b>. Drag to rotate, scroll or pinch to zoom. Use the layer panel to switch whole systems on and off, and the skin slider to see inside.',focus:[]},
  {text:'The <b>kidneys</b> sit behind the abdominal organs at T12–L3; the right one is lower because of the liver. They are the deepest zoom path: organ → nephron → every tubule cell → every transporter.',focus:['kidney']},
  {text:'The <b>heart</b> opens into a live cardiac cycle, then down to the ion channels of a single myocyte.',focus:['heart']},
  {text:'The <b>lungs</b> lead to an alveolus with real gas-exchange physiology.',focus:['lungs']},
  {text:'The <b>stomach</b>, <b>small intestine</b>, <b>liver</b>, <b>pancreas</b> and <b>thyroid</b> each open into a transport-level cell model.',focus:['stomach']},
  {text:'The <b>brain</b> leads to a live action-potential simulator. Or use search (top right) to jump straight to any transporter, drug or disease.',focus:['brain']},
];

// ---------- selection card ----------
function renderInfo(o){
  curInfo = o;
  if (!o){
    info.innerHTML = `<div class="kicker">Selection</div><p class="empty" style="margin-top:6px">${cur.id && cur.id.startsWith('cell:') ? 'Click any pump, channel, carrier or receptor to see its gene, stoichiometry, regulation, drugs and diseases.' : cur.id === 'body' ? 'Click an organ to select it. Double-click to zoom in.' : 'Click any labelled structure for details.'}</p>`;
    return;
  }
  info.innerHTML = `<div class="kicker">${esc(o.kicker || 'Selection')}</div><h2>${esc(o.title)}</h2>${o.gene ? `<div class="gene">${esc(o.gene)}</div>` : ''}${o.html || ''}`;
  if (window.innerWidth <= 860) info.scrollIntoView({behavior:'smooth', block:'nearest'});
}
info.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.go) go(b.dataset.go);
  else if (b.dataset.mod && curInfo && curInfo.onMod) curInfo.onMod(b.dataset.mod);
  else if (b.dataset.act && curInfo && curInfo.onAct) curInfo.onAct(b.dataset.act);
});
ctl.addEventListener('click', e => { const b = e.target.closest('button[data-go]'); if (b) go(b.dataset.go); });

// ---------- controls ----------
function renderCtl(){
  ctl.hidden = false;
  if (cur.meta.cell) return renderCellCtl();
  if (cur.inst.controls){ cur.inst.controls(ctl); return; }
  if (cur.id === 'body'){
    ctl.innerHTML = `<h3>Deep-zoom paths</h3><div class="mods">${[['kidney','Kidney → nephron → cells'],['heart','Heart → cardiac cycle → myocyte'],['lung','Lung → alveolus'],['neuron','Neuron → action potential'],['cell:parietal','Stomach → parietal cell'],['cell:enterocyte','Intestine → enterocyte'],['cell:hepatocyte','Liver → hepatocyte'],['cell:betacell','Pancreas → β cell'],['cell:thyrocyte','Thyroid → follicular cell']].map(([g,l]) => `<button class="mod" data-kind="state" data-go="${g}">${l}</button>`).join('')}</div>
      <p class="empty" style="margin-top:14px">The 3D body is a schematic model built from geometric primitives, so organ positions and proportions are approximate. The organ, tissue and cell levels are where the detailed physiology lives.</p>`;
    return;
  }
  ctl.hidden = true; ctl.innerHTML = '';
}
function renderCellCtl(){
  const d = cur.meta.cell, inst = cur.inst; if (!inst) return;
  const kinds = [['hormone','Hormones & signals'],['drug','Drugs'],['disease','Diseases'],['state','Physiological states']];
  const active = inst.mods();
  let h = '';
  kinds.forEach(([k, l]) => { const ms = (d.mods||[]).filter(m => m.kind === k); if (!ms.length) return; h += `<h3>${l}</h3><div class="mods">${ms.map(m => `<button class="mod" data-kind="${m.kind}" data-mod="${m.id}" aria-pressed="${active.has(m.id)}">${esc(m.label)}</button>`).join('')}</div>`; });
  const act = (d.mods||[]).filter(m => active.has(m.id));
  if (act.length) h += `<div class="moddesc">${act.map(m => `<div data-kind="${m.kind}"><b>${esc(m.label)}.</b> ${esc(m.desc)}</div>`).join('')}</div>`;
  h += `<h3>Every transporter in this cell</h3><div class="mods">${d.transporters.map(t => `<button class="mod" data-tr="${t.id}" data-kind="${t.mem==='ap'?'hormone':'state'}">${esc(t.label)}<span class="mono" style="font-size:10px;color:var(--muted)">${t.mem==='ap'?(d.labels?.ap?'top':'apical'):(d.labels?.bl?'bottom':'basolateral')}</span></button>`).join('')}</div>`;
  h += `<h3>Test yourself</h3><button class="btn ghost" id="cq">Quiz: locate the transporter</button>`;
  const sib = Object.values(CELLS).filter(c => c.parent === d.parent && c.id !== d.id && c.organ === d.organ);
  if (sib.length) h += `<h3>Neighbouring cells</h3><div class="mods">${sib.map(c => `<button class="mod" data-kind="state" data-go="cell:${c.id}">${esc(c.short)}</button>`).join('')}</div>`;
  ctl.innerHTML = h;
  ctl.querySelectorAll('[data-mod]').forEach(b => b.onclick = () => inst.toggleMod(b.dataset.mod));
  ctl.querySelectorAll('[data-tr]').forEach(b => b.onclick = () => inst.selectById(b.dataset.tr));
  $('#cq').onclick = () => inst.quiz();
}

// ---------- library ----------
function mountLibrary(){
  const el = document.createElement('div'); el.className = 'view lib';
  const card = (go, kicker, title, sub) => `<button class="card" data-go="${go}"><span class="kicker">${esc(kicker)}</span><b>${esc(title)}</b><small>${esc(sub)}</small></button>`;
  const groups = [['Kidney', [['kidney','Organ','Kidney section','Cortex, pyramids, calyces, vessels'],['nephron','Functional unit','Nephron','Live osmolality & ADH model'],['glomerulus','Ultrastructure','Filtration barrier','Starling forces & GFR']]],
    ['Heart', [['heart','Organ','Heart & cardiac cycle','Wiggers diagram, PV loop, valves']]], ['Lung', [['lung','Tissue','Alveolus','Gas exchange, O₂–Hb curve']]], ['Nervous system', [['neuron','Membrane','Action potential','Hodgkin–Huxley simulator']]]];
  let h = `<h2>Organs, tissues and simulators</h2>`;
  groups.forEach(([g, items]) => h += `<div class="kicker" style="margin:14px 0 8px">${g}</div><div class="grid">${items.map(i => card(...i)).join('')}</div>`);
  h += `<h2>Cells (${Object.keys(CELLS).length})</h2><div class="grid">${Object.values(CELLS).map(c => card('cell:' + c.id, c.kicker.replace(/^Level \d · /,''), c.name, c.transporters.length + ' transporters · ' + (c.mods||[]).length + ' conditions')).join('')}</div>`;
  const drugs = [];
  Object.values(CELLS).forEach(c => (c.mods||[]).forEach(m => { if (m.kind === 'drug' || m.kind === 'disease') drugs.push({c, m}); }));
  const tab = kind => `<div class="tw"><table class="drugtable"><thead><tr><th>${kind === 'drug' ? 'Drug' : 'Disease'}</th><th>Where it acts</th><th>Mechanism</th></tr></thead><tbody>${drugs.filter(x => x.m.kind === kind).sort((a,b) => a.m.label.localeCompare(b.m.label)).map(({c, m}) => `<tr><td><button data-go="cell:${c.id}" data-mod="${m.id}">${esc(m.label)}</button></td><td>${esc(c.short)}</td><td>${esc(m.desc.split('. ')[0])}.</td></tr>`).join('')}</tbody></table></div>`;
  h += `<h2>Pharmacology index</h2>${tab('drug')}<h2>Disease index</h2>${tab('disease')}`;
  el.innerHTML = h;
  el.addEventListener('click', e => { const b = e.target.closest('[data-go]'); if (b) go(b.dataset.go, b.dataset.mod ? {mod: b.dataset.mod} : {}); });
  stage.appendChild(el);
  return {destroy(){ el.remove(); }};
}

// ---------- search ----------
const INDEX = [];
(function build(){
  Object.entries(Body3D.ORGANS).forEach(([id, o]) => INDEX.push({t:o.name, s:o.desc, k:'organ', go:'body', o:{organ:id}}));
  [['kidney','Kidney section'],['nephron','Nephron'],['glomerulus','Glomerulus / filtration barrier'],['heart','Cardiac cycle / Wiggers diagram'],['lung','Alveolus / gas exchange / oxygen dissociation'],['neuron','Action potential / Hodgkin–Huxley']].forEach(([g, t]) => INDEX.push({t, s:VIEWS[g].sub, k:'level', go:g}));
  KidneyViews.SEGS.forEach(sg => INDEX.push({t:sg.name, s:sg.reab, k:'segment', go:'cell:' + sg.cell}));
  Object.values(CELLS).forEach(c => {
    INDEX.push({t:c.name, s:c.overview, k:'cell', go:'cell:' + c.id});
    c.transporters.forEach(t => INDEX.push({t:t.label + (t.name && t.name !== t.label ? ' · ' + t.name : ''), g:t.gene, s:c.short + ' · ' + (t.mem === 'ap' ? 'apical' : 'basolateral'), x:[t.drugs, t.dis].join(' '), k:'transporter', go:'cell:' + c.id, o:{select:t.id}}));
    (c.mods||[]).forEach(m => INDEX.push({t:m.label, s:c.short + ' · ' + m.desc.split('. ')[0], x:m.desc, k:m.kind, go:'cell:' + c.id, o:{mod:m.id}}));
  });
})();
const q = $('#q'), res = $('#results');
let hits = [], hi = 0;
function search(v){
  v = v.trim().toLowerCase(); if (v.length < 2){ res.hidden = true; return; }
  const sc = it => { const t = it.t.toLowerCase(), g = (it.g || '').toLowerCase(); if (t.startsWith(v)) return 5; if (g.split(/[\s·,]+/).some(w => w.startsWith(v))) return 4.5; if (t.includes(v)) return 4; if (g.includes(v)) return 3.5; if ((it.s || '').toLowerCase().includes(v)) return 2; if ((it.x || '').toLowerCase().includes(v)) return 1; return 0; };
  hits = INDEX.map(it => [sc(it), it]).filter(x => x[0] > 0).sort((a,b) => b[0] - a[0]).slice(0, 24).map(x => x[1]);
  hi = 0;
  res.innerHTML = hits.length ? hits.map((it, i) => `<button type="button" data-i="${i}" class="${i===0?'on':''}"><b>${esc(it.t)}</b><em>${esc(it.k)}</em><small>${esc(it.g ? it.g + ' · ' : '')}${esc((it.s || '').slice(0, 110))}</small></button>`).join('') : `<p class="empty" style="padding:8px 10px">Nothing matches “${esc(v)}”. Try a gene (SLC12A1), a drug (furosemide) or a disease (Bartter).</p>`;
  res.hidden = false;
}
function pick(i){ const it = hits[i]; if (!it) return; res.hidden = true; q.value = ''; q.blur(); go(it.go, it.o || {}); }
q.addEventListener('input', () => search(q.value));
q.addEventListener('keydown', e => { if (res.hidden) return; if (e.key === 'ArrowDown' || e.key === 'ArrowUp'){ e.preventDefault(); hi = (hi + (e.key === 'ArrowDown' ? 1 : -1) + hits.length) % hits.length; res.querySelectorAll('button').forEach((b, i) => b.classList.toggle('on', i === hi)); } else if (e.key === 'Enter'){ e.preventDefault(); pick(hi); } else if (e.key === 'Escape'){ res.hidden = true; } });
res.addEventListener('click', e => { const b = e.target.closest('button[data-i]'); if (b) pick(+b.dataset.i); });
document.addEventListener('click', e => { if (!e.target.closest('.search')) res.hidden = true; });
document.addEventListener('keydown', e => { if (e.key === '/' && document.activeElement !== q && !e.target.closest('input,select,textarea')){ e.preventDefault(); q.focus(); } });

$('#home').onclick = () => go('body');
$('#libBtn').onclick = () => go('library');

// ---------- boot ----------
const h = (location.hash || '').slice(1).replace('-', ':');
const start = h && (VIEWS[h] || (h.startsWith('cell:') && CELLS[h.slice(5)])) ? h : 'body';
if (typeof THREE === 'undefined' && start === 'body'){ go('kidney'); }
else go(start, {scroll:false});
})();
