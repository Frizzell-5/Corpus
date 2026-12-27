// Regional anatomy atlas: dissect any body region of the Z-Anatomy model layer by layer.
// Mounted by RegionViews for every region except 'aaw' (the procedural abdominal-wall dissection).
(function(){
const {REG, G, V} = window.RegionalData;
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;'})[c]);
const LABELABLE = new Set(['muscle', 'nerve', 'artery', 'vein', 'bone', 'heart', 'resp', 'gut', 'urinary', 'genital', 'endocrine', 'brain', 'cord', 'sense', 'joint', 'lymph', 'cartilage', 'skin', 'viscera']);
const SIDE = {l:'Left', r:'Right', m:''};
const ACTIONS = [ // Z-Anatomy groups muscles by main action; colour-by-function legend
  [/flexion|flexor/i, '#d9534f', 'Flexion'], [/extension|extensor/i, '#4a90d9', 'Extension'], [/abduct/i, '#e3a33b', 'Abduction'], [/adduct/i, '#8a63d2', 'Adduction'],
  [/internal rot|medial rot|pronat/i, '#3fb07a', 'Medial rotation / pronation'], [/external rot|lateral rot|supinat/i, '#1fb5c2', 'Lateral rotation / supination'],
  [/levator|elevat/i, '#d46fb5', 'Elevation'], [/depress/i, '#8f7a5a', 'Depression'], [/sphinct|constrict|compress/i, '#b07a3f', 'Sphincters & constrictors'],
];
const hex = h => [parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255];
const KB = () => window.RegionalKB || {lookup:() => null, region:() => null, nerveOf:() => [], musclesOf:() => []};

function short(name){ return name.replace(/ muscles?$/i, '').replace(/^\((.*)\)$/, '$1'); }
function title(p){ return (p.side !== 'm' && SIDE[p.side] ? SIDE[p.side] + ' ' : '') + p.name.replace(/^\((.*)\)$/, '$1').replace(/^./, c => c.toLowerCase()).replace(/^./, c => c.toUpperCase()); }

function mount(stage, key, api){
  const D = REG[key]; if (!D) throw new Error('unknown region ' + key);
  if (!window.ZEngine || !ZEngine.supported()) throw new Error('webgl');
  const Z = ZEngine.get();
  const wrap = document.createElement('div'); wrap.className = 'view rx';
  const views = D.side === 'r' ? [['ant', 'Anterior', V.ant], ['post', 'Posterior', V.post], ['lat', 'Lateral', V.rlat], ['med', 'Medial', V.llat], ['sup', 'Superior', V.sup], ['inf', 'Inferior', V.inf]]
    : [['ant', 'Anterior', V.ant], ['post', 'Posterior', V.post], ['lat', 'Right', V.rlat], ['med', 'Left', V.llat], ['sup', 'Superior', V.sup], ['inf', 'Inferior', V.inf]];
  wrap.innerHTML = `<div class="rxc"></div><svg class="rxlines"></svg><div class="rxlab"></div>
    <aside class="rxl">
      <label class="rxs"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg><input type="search" placeholder="Find any structure…" aria-label="Find a structure" autocomplete="off"></label>
      <div class="rxres" hidden></div>
      <nav class="rxnav">${G.map(([g, l]) => `<details ${REG[key].g === g ? 'open' : ''}><summary>${l}</summary>${Object.entries(REG).filter(([, r]) => r.g === g).map(([k, r]) => `<button type="button" data-rg="${k}" class="${k === key ? 'on' : ''}"><b>${esc(r.t)}</b><small>${esc(r.k)}</small></button>`).join('')}${g === 'abdomen' ? '<button type="button" data-go="rg:aaw"><b>Abdominal wall: layer-by-layer dissection</b><small>Procedural 3D plate with incisions and hernias</small></button>' : ''}</details>`).join('')}</nav>
    </aside>
    <div class="rxtop"><div class="rxseg" role="group" aria-label="View">${views.map(([k, l]) => `<button type="button" data-v="${k}">${l}</button>`).join('')}</div>
      <div class="rxseg rxtg"><button type="button" data-t="labels" aria-pressed="true">Labels</button><button type="button" data-t="pins" aria-pressed="false">Landmarks</button><button type="button" data-t="ctx" aria-pressed="true">Context</button></div></div>
    <div class="rxzoom"><button type="button" data-z="in" aria-label="Zoom in">+</button><button type="button" data-z="out" aria-label="Zoom out">−</button><button type="button" data-z="reset" aria-label="Reset view">⟲</button></div>
    <div class="rxbar"><div class="rxdepth"><span>Dissection</span><b>…</b><small></small></div><input type="range" min="0" max="1" value="0" step="1" aria-label="Dissection depth"><div class="rxticks"></div></div>
    <div class="rxquiz" hidden></div>
    <div class="rxload"><div>Loading the 3D atlas <b>0%</b></div><i><s></s></i><small>Z-Anatomy · 3,900 structures</small></div>`;
  stage.appendChild(wrap);
  const $ = s => wrap.querySelector(s);
  Z.attach($('.rxc'));
  const S = {members:new Set(), ctx:new Set(), faded:new Set(), layer:new Map(), steps:[], step:0, sel:-1, hover:-1, hidden:new Set(), iso:null, mode:'normal',
    labels:true, pins:!!D.landmarks, context:true, alive:true, pend:null, sysOff:new Set(), quiz:null, extraTint:new Map(), clip:D.clip ? {axis:D.clip[0], v:D.clip[1]} : null, layoutT:0, labs:[]};
  $('[data-t="pins"]').setAttribute('aria-pressed', S.pins);
  const box = new THREE.Box3(new THREE.Vector3(...D.box[0]), new THREE.Vector3(...D.box[1]));

  // ---------- membership ----------
  function overlap(p){
    const a = p.bounds[0], b = p.bounds[1]; let inter = 1, vol = 1;
    for (let k = 0; k < 3; k++){ const lo = Math.max(a[k], D.box[0][k]), hi = Math.min(b[k], D.box[1][k]), len = Math.max(.004, b[k] - a[k]);
      inter *= Math.max(0, Math.min(hi - lo + .004, len)); vol *= len; }
    return inter / vol;
  }
  function build(){
    S.members.clear(); S.ctx.clear(); S.faded.clear();
    const allow = D.sys ? new Set(D.sys) : null, ctxFade = new Set(D.ctxFade || []);
    const hide = new Set(D.sys ? (D.hideSys || []) : ['resp', 'heart', 'gut', 'urinary', 'genital', 'lymph', 'viscera', 'brain', 'cord', 'sense', 'endocrine', ...(D.hideSys || [])].filter(x => !(D.keep || []).includes(x)));
    const big = box.clone().expandByVector(box.getSize(new THREE.Vector3()).multiplyScalar(.3));
    Z.parts.forEach((p, i) => {
      if (p.sys === 'attach' || /^Cross Section/.test(p.name) || (D.ex && D.ex.test(p.name))) return;
      if (p.sys === 'hair' && !D.hair) return;
      if ((p.sys === 'skin' || p.sys === 'hair') && D.noSkin) return;
      if (D.side === 'r' && (p.side === 'l' || (p.bounds[0][0] + p.bounds[1][0]) / 2 > .006)) return;
      const c = Z.center(i), inside = box.containsPoint(c);
      const okSys = (!allow || allow.has(p.sys) || p.sys === 'skin' || p.sys === 'hair') && !hide.has(p.sys) && !(D.muscleOnly && p.sys === 'muscle' && !D.muscleOnly.includes(p.name));
      if (okSys && (inside || (p.sys !== 'skin' && overlap(p) > .42))){ S.members.add(i); if (ctxFade.has(p.sys)) S.faded.add(i); return; }
      if ((p.sys === 'bone' || p.sys === 'cartilage') && big.containsPoint(c)) S.ctx.add(i);
    });
    // dissection layers: which peelable structures are visible from outside, layer by layer
    const peelSys = new Set((D.peel || []).filter(x => x !== 'fascia'));
    const peelIds = [...S.members].filter(i => peelSys.has(Z.parts[i].sys));
    const dirs = []; for (let a = 0; a < 8; a++) dirs.push(new THREE.Vector3(Math.cos(a * Math.PI / 4), .12, Math.sin(a * Math.PI / 4)));
    dirs.push(new THREE.Vector3(0, 1, .05), new THREE.Vector3(0, -1, .05));
    if (D.view) dirs.push(new THREE.Vector3(...D.view), new THREE.Vector3(...D.view));
    S.layer = peelIds.length ? Z.peel(peelIds, box, dirs, 6) : new Map();
    const L = peelIds.length ? Math.max(...S.layer.values()) + 1 : 0;
    const isMusc = peelSys.has('muscle'), hasSkin = [...S.members].some(i => Z.parts[i].sys === 'skin');
    S.steps = [];
    if (hasSkin) S.steps.push({n:'Skin', d:'The intact surface of the region.', skin:true});
    if ([...S.members].some(i => Z.parts[i].sys === 'fascia')) S.steps.push({n:'Deep fascia', d:'Skin and superficial fascia removed: the deep fascia invests the muscles; cutaneous nerves and superficial veins run on it.', from:0, fascia:true});
    for (let k = 0; k < L; k++) S.steps.push({n:isMusc ? (k === 0 ? 'Superficial muscles' : k === L - 1 ? 'Deepest muscles' : `Muscle layer ${k + 1}`) : (k === 0 ? 'All structures' : `Layer ${k + 1}`),
      d:k === 0 ? (isMusc ? 'Skin and superficial fascia removed: superficial muscles, cutaneous nerves and superficial veins.' : 'Every structure of the region in place.') : `Layer ${k} removed to show the structures beneath.`, from:k});
    S.steps.push({n:isMusc ? 'Bones, joints & ligaments' : peelIds.length ? 'Deepest structures' : 'All structures', d:isMusc ? 'All muscles removed: skeleton, joints, ligaments, deep vessels and nerves.' : 'Only the deepest structures remain.', from:L});
    const rng = $('.rxbar input'); rng.max = S.steps.length - 1;
    $('.rxticks').innerHTML = S.steps.map((s, k) => `<button type="button" data-k="${k}" title="${esc(s.n)}"></button>`).join('');
    setStep(S.steps.findIndex(s => !s.skin && !s.fascia), false);
  }

  // ---------- visibility ----------
  function visible(i){
    if (S.hidden.has(i) || S.sysOff.has(Z.parts[i].sys)) return false;
    if (S.iso) return S.iso.has(i);
    const st = S.steps[S.step] || {}, p = Z.parts[i];
    if (p.sys === 'skin' || p.sys === 'hair') return !!st.skin;
    if (st.skin) return false;
    if (p.sys === 'fascia') return !!st.fascia;
    if (S.layer.has(i)) return S.layer.get(i) >= st.from;
    return true;
  }
  function paint(){
    const att = S.att || null, action = S.mode === 'action', supply = S.supply || null;
    Z.apply((i, p) => {
      if (att && att.has(i)) return {v:true, t:att.get(i), h:0};
      if (S.members.has(i)){
        const v = visible(i); if (!v) return null;
        let t = null;
        if (action && p.sys === 'muscle'){ const a = ACTIONS.find(([re]) => re.test(p.act || '')); t = a ? [...hex(a[1]), .85] : [.55, .55, .55, .6]; }
        if (supply && supply.has(i)) t = [...hex('#f0c419'), .78];
        if (S.extraTint.has(i)) t = S.extraTint.get(i);
        const fade = S.faded.has(i) || (S.fadeOthers && !S.fadeOthers.has(i)) || (att && p.sys === 'muscle' && i !== S.sel);
        return {v:true, f:fade, h:i === S.sel ? 1 : i === S.hover ? .45 : 0, t};
      }
      if (S.context && S.ctx.has(i) && !S.iso) return {v:true, f:true};
      return null;
    });
    if (S.clip) Z.setClip(S.clip.axis, S.clip.v); else Z.setClip(null);
    layoutSoon();
  }
  function setStep(k, fly = false){
    S.step = Math.max(0, Math.min(S.steps.length - 1, k)); const st = S.steps[S.step];
    $('.rxbar input').value = S.step; $('.rxdepth b').textContent = st.n; $('.rxdepth small').textContent = st.d;
    wrap.querySelectorAll('.rxticks button').forEach((b, j) => b.classList.toggle('on', j <= S.step));
    paint(); if (fly) view();
  }

  // ---------- camera ----------
  let curView = D.view;
  function view(dir, ms = 900){ if (dir) curView = dir; Z.resize(); Z.shiftPx = (wrap.querySelector('.rxl').offsetWidth || 0) / 2 * (innerWidth > 860 ? 1 : 0); Z.frameBox(box, new THREE.Vector3(...curView), ms, 1.12); }
  wrap.querySelector('.rxtop .rxseg').addEventListener('click', e => { const b = e.target.closest('[data-v]'); if (!b) return; const v = views.find(x => x[0] === b.dataset.v); view(v[2]); });
  $('.rxzoom').addEventListener('click', e => { const b = e.target.closest('[data-z]'); if (!b) return;
    if (b.dataset.z === 'reset'){ S.iso = null; S.hidden.clear(); S.fadeOthers = null; S.att = null; S.supply = null; S.extraTint.clear(); select(-1); view(D.view); paint(); return; }
    const d = Z.camera.position.clone().sub(Z.controls.target), f = b.dataset.z === 'in' ? .72 : 1.38; Z.flyTo(Z.controls.target.clone().add(d.multiplyScalar(f)), Z.controls.target.clone(), 450); });
  $('.rxtg').addEventListener('click', e => { const b = e.target.closest('[data-t]'); if (!b) return; const t = b.dataset.t;
    if (t === 'labels') S.labels = !S.labels; if (t === 'pins') S.pins = !S.pins; if (t === 'ctx') S.context = !S.context;
    b.setAttribute('aria-pressed', t === 'labels' ? S.labels : t === 'pins' ? S.pins : S.context); paint(); });
  const rng = $('.rxbar input'); rng.addEventListener('input', () => setStep(+rng.value));
  $('.rxticks').addEventListener('click', e => { const b = e.target.closest('[data-k]'); if (b) setStep(+b.dataset.k); });
  const onKey = e => { if (!wrap.isConnected || /input|textarea|select/i.test(document.activeElement.tagName)) return;
    if (e.key === 'ArrowUp' || e.key === ']'){ e.preventDefault(); setStep(S.step + 1); } if (e.key === 'ArrowDown' || e.key === '['){ e.preventDefault(); setStep(S.step - 1); }
    if (e.key === 'Escape'){ select(-1); } if (e.key === 'h' && S.sel >= 0){ S.hidden.add(S.sel); select(-1); paint(); } };
  document.addEventListener('keydown', onKey);

  // ---------- region navigation & search ----------
  $('.rxnav').addEventListener('click', e => { const b = e.target.closest('[data-rg]'), g = e.target.closest('[data-go]');
    if (b && b.dataset.rg !== key) api.go('rg:' + b.dataset.rg); if (g) api.go(g.dataset.go); });
  const inp = $('.rxs input'), res = $('.rxres');
  inp.addEventListener('input', () => {
    const q = inp.value.trim().toLowerCase(); if (q.length < 2 || !Z.loaded){ res.hidden = true; return; }
    const seen = new Set(), hits = [];
    Z.parts.forEach((p, i) => { if (p.sys === 'attach' || p.sys === 'skin' && !/region|fold|line/.test(q)) return; const n = p.name.toLowerCase(), at = n.indexOf(q); if (at < 0) return;
      const k = p.name + '|' + (S.members.has(i) ? 'in' : 'out'); if (seen.has(k)) return; seen.add(k); hits.push([S.members.has(i) ? 0 : 1, at === 0 ? 0 : 1, n.length, i]); });
    hits.sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]);
    res.innerHTML = hits.slice(0, 30).map(([inR,,, i]) => { const p = Z.parts[i]; return `<button type="button" data-part="${i}"><b>${esc(short(p.name))}</b><small>${esc(Z.SYS[p.sys][2])}${inR ? ' · ' + esc(regionFor(i).t) : ' · in this region'}</small></button>`; }).join('') || '<p>No structure found.</p>';
    res.hidden = false;
  });
  res.addEventListener('click', e => { const b = e.target.closest('[data-part]'); if (!b) return; res.hidden = true; inp.value = ''; const i = +b.dataset.part;
    if (S.members.has(i)) focusPart(i); else { const r = regionFor(i); api.go('rg:' + r.key, {select:'z' + i}); } });
  inp.addEventListener('keydown', e => { if (e.key === 'Enter'){ const b = res.querySelector('button'); if (b) b.click(); } if (e.key === 'Escape'){ res.hidden = true; inp.blur(); } });
  function regionFor(i){
    const c = Z.center(i), p = Z.parts[i]; let best = null, bv = 1e9;
    Object.entries(REG).forEach(([k, r]) => { const b = r.box; if (!(c.x >= b[0][0] && c.x <= b[1][0] && c.y >= b[0][1] && c.y <= b[1][1] && c.z >= b[0][2] && c.z <= b[1][2])) return;
      if (r.sys && !r.sys.includes(p.sys)) return; if (r.hideSys && r.hideSys.includes(p.sys)) return; if (r.side === 'r' && c.x > .006) return;
      const v = (b[1][0] - b[0][0]) * (b[1][1] - b[0][1]) * (b[1][2] - b[0][2]); if (v < bv){ bv = v; best = k; } });
    if (!best) best = {muscle:'muscles', fascia:'muscles', bone:'skeleton', cartilage:'skeleton', joint:'skeleton', tooth:'skeleton', nerve:'nerves', brain:'nerves', cord:'nerves', sense:'nerves', artery:'vessels', vein:'vessels', heart:'vessels'}[p.sys] || 'viscera';
    return Object.assign({key:best}, REG[best]);
  }

  // ---------- selection ----------
  function sameStructure(i){ const n = Z.parts[i].name; const out = []; S.members.forEach(j => { if (Z.parts[j].name === n) out.push(j); }); return out; }
  // clip a structure's box to the region (long nerves and vessels would otherwise zoom out to the whole limb)
  function inRegion(b){ const R = new THREE.Box3(new THREE.Vector3(...D.box[0]), new THREE.Vector3(...D.box[1])), c = b.clone().intersect(R); return c.isEmpty() ? b : c; }
  function focusPart(i){
    // make sure it is visible: go to the shallowest step that shows it
    if (!visible(i)){ S.iso = null; S.hidden.delete(i); if (S.layer.has(i)){ const k = S.steps.findIndex(s => !s.skin && !s.fascia && s.from === S.layer.get(i)); if (k >= 0) setStep(k); } else { const k = S.steps.findIndex(s => !s.skin); if (S.steps[S.step].skin && k >= 0) setStep(k); } }
    select(i); Z.frameBox(inRegion(Z.partsBox([i])), Z.camera.position.clone().sub(Z.controls.target), 800, 1.9);
  }
  function select(i){
    S.sel = i; S.att = null; S.supply = null; S.fadeOthers = null;
    if (i < 0){ api.select(null); paint(); return; }
    paint(); card(i);
  }
  function card(i){
    const p = Z.parts[i], kb = KB().lookup(p), sys = Z.SYS[p.sys][2];
    const crumbs = p.path.split(' › ').slice(-2).join(' › ');
    const rows = [];
    if (kb){
      const F = [['o', 'Origin'], ['i', 'Insertion'], ['a', 'Action'], ['n', 'Innervation'], ['b', 'Blood supply'], ['r', 'Roots'], ['m', 'Motor'], ['s', 'Sensory'], ['from', 'Arises from'], ['br', 'Branches'], ['sup', 'Supplies'], ['dr', 'Drains to'], ['tr', 'Tributaries'], ['art', 'Articulations'], ['lm', 'Key landmarks'], ['rel', 'Relations'], ['ty', 'Type'], ['mv', 'Movements'], ['lig', 'Ligaments'], ['fn', 'Function']];
      F.forEach(([k, l]) => { if (kb[k]) rows.push(`<dt>${l}</dt><dd>${kb[k]}</dd>`); });
    }
    const atts = Z.parts.map((q, j) => q.sys === 'attach' && q.of === i ? j : -1).filter(j => j >= 0);
    const twin = Z.parts.findIndex((q, j) => j !== i && q.name === p.name && q.side !== p.side && q.side !== 'm' && p.side !== 'm');
    const ownAtt = atts.length ? atts : (twin >= 0 ? [] : []);
    const nerves = kb && p.sys === 'muscle' ? KB().nerveOf(kb).map(n => partsNamed(n)).flat() : [];
    const supplied = p.sys === 'nerve' ? KB().musclesOf(p.name) : [];
    const acts = [];
    if (ownAtt.length) acts.push(`<button class="btn" data-act="att">Show origin &amp; insertion</button>`);
    if (nerves.length) acts.push(`<button class="btn ghost" data-act="nerve">Show its nerve</button>`);
    if (supplied.length) acts.push(`<button class="btn" data-act="supply">Show muscles it supplies</button>`);
    acts.push(`<button class="btn ghost" data-act="iso">${S.iso ? 'Show all' : 'Isolate'}</button>`, `<button class="btn ghost" data-act="fade">Fade others</button>`, `<button class="btn ghost" data-act="hide">Hide</button>`);
    if (D.deep && /oblique|rectus abdominis|transversus abdominis|inguinal|linea alba|pyramidalis/i.test(p.name)) acts.push(`<button class="btn" data-go="${D.deep}">Layer-by-layer abdominal wall →</button>`);
    const lmk = Z.lms.filter(l => l.of === i).map(l => l.name);
    api.select({kicker:`${sys}${p.side !== 'm' ? ' · ' + SIDE[p.side] + ' side' : ''}`, title:short(p.name.replace(/^\((.*)\)$/, '$1')),
      html:`${kb && kb.d ? `<p>${kb.d}</p>` : `<p class="empty">${esc(sys)} · ${esc(crumbs)}</p>`}${rows.length ? `<dl>${rows.join('')}</dl>` : ''}${kb && kb.c ? `<p><b>Clinical.</b> ${kb.c}</p>` : ''}
        ${supplied.length ? `<p class="empty">Supplies: ${supplied.slice(0, 24).map(esc).join(', ')}${supplied.length > 24 ? '…' : ''}</p>` : ''}
        ${lmk.length ? `<p class="empty">Landmarks: ${lmk.slice(0, 30).map(esc).join(', ')}${lmk.length > 30 ? '…' : ''}</p>` : ''}
        <div class="go">${acts.join('')}</div><p class="empty mono" style="font-size:11px;margin-top:10px">${esc(p.path)}</p>`,
      onAct:a => act(a, i, {atts:ownAtt, nerves, supplied})});
  }
  function partsNamed(n){ const lo = n.toLowerCase(), out = []; Z.parts.forEach((p, j) => { if (p.sys === 'nerve' && p.name.toLowerCase().startsWith(lo) && (S.members.has(j) || true)) out.push(j); }); return out; }
  function act(a, i, x){
    const p = Z.parts[i];
    if (a === 'iso'){ S.iso = S.iso ? null : new Set([i, ...(x.atts || [])]); paint(); card(i); if (S.iso) Z.frameBox(inRegion(Z.partsBox([i])), null, 700, 1.6); }
    if (a === 'hide'){ S.hidden.add(i); select(-1); }
    if (a === 'fade'){ S.fadeOthers = S.fadeOthers ? null : new Set([i]); paint(); }
    if (a === 'att'){
      S.att = new Map(); x.atts.forEach(j => S.att.set(j, Z.parts[j].kind === 'o' ? [.9, .22, .2, .92] : [.22, .45, .95, .92]));
      // bones carrying the attachments must be visible
      x.atts.forEach(j => { const b = Z.parts[j].bone; if (b != null){ S.hidden.delete(b); } });
      paint(); Z.frameBox(inRegion(Z.partsBox([i, ...x.atts])), null, 800, 1.4);
      api.select({kicker:'Attachments', title:short(p.name), html:`<p><span class="rxk o"></span><b>Origin</b> (red) and <span class="rxk e"></span><b>insertion</b> (blue) are painted on the bones; other muscles are faded.</p>${(KB().lookup(p) || {}).o ? `<dl><dt>Origin</dt><dd>${KB().lookup(p).o}</dd><dt>Insertion</dt><dd>${KB().lookup(p).i || ''}</dd></dl>` : ''}<div class="go"><button class="btn ghost" data-act="back">Back</button></div>`, onAct:() => { S.att = null; paint(); card(i); }});
    }
    if (a === 'nerve'){ S.extraTint.clear(); x.nerves.forEach(j => S.extraTint.set(j, [1, .85, .1, .7])); S.fadeOthers = new Set([i, ...x.nerves]); x.nerves.forEach(j => S.hidden.delete(j)); paint(); Z.frameBox(inRegion(Z.partsBox([i, ...x.nerves.filter(j => S.members.has(j))])), null, 800, 1.3); }
    if (a === 'supply'){ const ents = new Set(x.supplied.map(k => KB().entry(k))); S.supply = new Set(); S.members.forEach(j => { if (Z.parts[j].sys !== 'muscle') return; const k = KB().keyOf(Z.parts[j]); if (k && ents.has(KB().entry(k))) S.supply.add(j); });
      if (!S.supply.size){ api.select({kicker:'Nerve supply', title:short(p.name), html:`<p class="empty">None of the muscles it supplies are in this region.</p>`}); return; }
      paint(); }
  }

  // ---------- pointer ----------
  const cv = Z.renderer.domElement; let down = null, lastMove = 0;
  const pd = e => { down = {x:e.clientX, y:e.clientY}; res.hidden = true; };
  const pm = e => { if (e.buttons || performance.now() - lastMove < 45 || !Z.loaded) return; lastMove = performance.now();
    const i = Z.pick(e.clientX, e.clientY); if (i !== S.hover){ const old = S.hover; S.hover = i; if (old >= 0 && old !== S.sel) Z.setHi(old, 0); if (i >= 0 && i !== S.sel) Z.setHi(i, .45); cv.style.cursor = i >= 0 ? 'pointer' : 'grab'; }
    if (i >= 0){ const p = Z.parts[i]; api.tip(e, short(p.name), `${Z.SYS[p.sys][2]}${p.side !== 'm' ? ' · ' + SIDE[p.side] : ''} · click for details`); } else api.tip(null); };
  const pl = () => { if (S.hover >= 0 && S.hover !== S.sel) Z.setHi(S.hover, 0); S.hover = -1; api.tip(null); };
  const pu = e => { if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 5 || !Z.loaded) return; const i = Z.pick(e.clientX, e.clientY);
    if (S.quiz){ quizClick(i); return; } select(i); };
  const dbl = e => { const i = Z.pick(e.clientX, e.clientY); if (i >= 0) Z.frameBox(inRegion(Z.partsBox([i])), null, 700, 1.9); };
  cv.addEventListener('pointerdown', pd); cv.addEventListener('pointermove', pm); cv.addEventListener('pointerleave', pl); cv.addEventListener('pointerup', pu); cv.addEventListener('dblclick', dbl);

  // ---------- labels (leader lines to the side) and landmark pins ----------
  let layoutTimer = 0;
  function layoutSoon(){ clearTimeout(layoutTimer); layoutTimer = setTimeout(layout, 140); }
  function layout(){
    S.labs = []; if (!Z.loaded || !S.alive) { draw(); return; }
    if (S.labels){
      const cands = [];
      S.members.forEach(i => { const p = Z.parts[i]; if (!LABELABLE.has(p.sys) || !Z.isVis(i) || Z.isFaded(i)) return;
        const b = p.bounds, c = Z.project(Z.center(i)); if (c.z > 1 || c.x < 0 || c.y < 0 || c.x > c.w || c.y > c.h) return;
        const a = Z.project(new THREE.Vector3(...b[0])), z = Z.project(new THREE.Vector3(...b[1]));
        const st = S.steps[S.step], top = !S.layer.has(i) || !st || st.from == null || S.layer.get(i) <= st.from; // labels prefer the outermost layer still showing
        cands.push([Math.abs(a.x - z.x) * Math.abs(a.y - z.y) * (p.sys === 'skin' ? .4 : 1) * (p.sys === 'bone' ? .7 : 1) * (top ? 1 : .15), i]); });
      cands.sort((a, b) => b[0] - a[0]);
      const used = new Set(), out = [];
      const add = i => { const p = Z.parts[i], nm = short(p.name); if (used.has(nm)) return; const pt = Z.facing(i), s = Z.project(pt);
        const hit = Z.pick(s.x + Z.renderer.domElement.getBoundingClientRect().left, s.y + Z.renderer.domElement.getBoundingClientRect().top);
        if (hit !== i && i !== S.sel) return; used.add(nm); out.push({i, pt, nm}); };
      if (S.sel >= 0 && Z.isVis(S.sel)) add(S.sel);
      for (const [, i] of cands){ if (out.length >= 12) break; add(i); }
      S.labs = out;
    }
    draw();
  }
  function draw(){
    const svg = $('.rxlines'), box2 = $('.rxlab');
    if (!S.alive) return;
    const r = Z.renderer.domElement.getBoundingClientRect(), W = r.width, H = r.height, panel = wrap.querySelector('.rxl').offsetWidth + 22;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.setAttribute('width', W); svg.setAttribute('height', H);
    let lines = '', html = '';
    const placed = S.labs.map(L => { const s = Z.project(L.pt); return Object.assign({}, L, {sx:s.x, sy:s.y, ok:s.z < 1}); }).filter(L => L.ok);
    const left = placed.filter(L => L.sx < (W + panel) / 2).sort((a, b) => a.sy - b.sy), right = placed.filter(L => L.sx >= (W + panel) / 2).sort((a, b) => a.sy - b.sy);
    const spread = (arr) => { let y = 82; arr.forEach(L => { L.ly = Math.max(L.sy, y); y = L.ly + 25; }); const over = y - (H - 110); if (over > 0) arr.forEach(L => L.ly -= over); let y2 = 82; arr.forEach(L => { L.ly = Math.max(L.ly, y2); y2 = L.ly + 25; }); };
    spread(left); spread(right);
    left.forEach(L => { const lx = panel; lines += `<path d="M${L.sx},${L.sy} L${lx + 160},${L.ly} L${lx + 156},${L.ly}" class="${L.i === S.sel ? 'on' : ''}"/><circle cx="${L.sx}" cy="${L.sy}" r="2.6"/>`; html += `<button type="button" data-i="${L.i}" class="l${L.i === S.sel ? ' on' : ''}" style="left:${lx}px;top:${L.ly}px;width:156px">${esc(L.nm)}</button>`; });
    right.forEach(L => { const lx = W - 186; lines += `<path d="M${L.sx},${L.sy} L${lx - 4},${L.ly}" class="${L.i === S.sel ? 'on' : ''}"/><circle cx="${L.sx}" cy="${L.sy}" r="2.6"/>`; html += `<button type="button" data-i="${L.i}" class="r${L.i === S.sel ? ' on' : ''}" style="left:${lx}px;top:${L.ly}px;width:170px">${esc(L.nm)}</button>`; });
    if (S.pins && Z.loaded){
      let n = 0;
      Z.lms.forEach(l => { if (n > 60 || l.of == null || !Z.isVis(l.of) || Z.isFaded(l.of)) return; if (!S.members.has(l.of)) return;
        const s = Z.project(new THREE.Vector3(...l.at)); if (s.z > 1 || s.x < panel || s.y < 50 || s.x > W - 10 || s.y > H - 100) return; n++;
        html += `<span class="pin" style="left:${s.x}px;top:${s.y}px"><i></i>${esc(l.name)}</span>`; });
    }
    svg.innerHTML = lines; box2.innerHTML = html;
  }
  $('.rxlab').addEventListener('click', e => { const b = e.target.closest('[data-i]'); if (b) select(+b.dataset.i); });
  const onFrame = what => { if (what === 'progress'){ $('.rxload b').textContent = Math.round(Z.progress * 100) + '%'; $('.rxload s').style.width = Z.progress * 100 + '%'; return; } draw(); if (Z.fly == null) layoutSoon(); };
  Z.listeners.add(onFrame);

  // ---------- quiz ----------
  function quizStart(){
    const pool = []; const seen = new Set();
    S.members.forEach(i => { const p = Z.parts[i]; if (!['muscle', 'nerve', 'artery', 'vein', 'bone', 'gut', 'resp', 'heart', 'urinary', 'endocrine', 'brain'].includes(p.sys) || !Z.isVis(i) || Z.isFaded(i)) return; if (seen.has(p.name)) return; seen.add(p.name); pool.push(i); });
    if (pool.length < 4){ api.select({kicker:'Quiz', title:'Not enough structures', html:'<p class="empty">Move the dissection slider to show more structures, then try again.</p>'}); return; }
    for (let k = pool.length - 1; k > 0; k--){ const j = Math.floor(Math.random() * (k + 1)); [pool[k], pool[j]] = [pool[j], pool[k]]; }
    S.quiz = {q:pool.slice(0, 10), k:0, score:0, tries:0}; quizShow();
  }
  function quizShow(){ const Q = S.quiz, el = $('.rxquiz'); if (Q.k >= Q.q.length){ el.innerHTML = `<b>Score: ${Q.score} / ${Q.q.length}</b><button type="button" data-q="again">Again</button><button type="button" data-q="end">Done</button>`; el.hidden = false; return; }
    el.innerHTML = `<small>Question ${Q.k + 1} of ${Q.q.length} · score ${Q.score}</small><b>Click the ${esc(short(Z.parts[Q.q[Q.k]].name).toLowerCase())}</b><button type="button" data-q="skip">Show me</button><button type="button" data-q="end">End quiz</button>`; el.hidden = false; }
  function quizClick(i){ const Q = S.quiz, want = Q.q[Q.k], ok = i >= 0 && Z.parts[i].name === Z.parts[want].name;
    const el = $('.rxquiz'); el.classList.remove('good', 'bad'); void el.offsetWidth; el.classList.add(ok ? 'good' : 'bad');
    if (ok){ if (!Q.tries) Q.score++; Q.k++; Q.tries = 0; S.sel = i; paint(); setTimeout(() => { S.sel = -1; paint(); quizShow(); }, 650); } else Q.tries++; }
  $('.rxquiz').addEventListener('click', e => { const b = e.target.closest('[data-q]'); if (!b) return; const Q = S.quiz;
    if (b.dataset.q === 'skip'){ Q.tries++; const w = Q.q[Q.k]; S.sel = w; paint(); Z.frameBox(inRegion(Z.partsBox([w])), null, 600, 2.2); setTimeout(() => { S.sel = -1; Q.k++; Q.tries = 0; paint(); quizShow(); }, 1600); }
    if (b.dataset.q === 'again') quizStart();
    if (b.dataset.q === 'end'){ S.quiz = null; $('.rxquiz').hidden = true; } });

  // ---------- Explore tab ----------
  function controls(el){
    const present = {}; S.members.forEach(i => { const s = Z.parts[i].sys; present[s] = (present[s] || 0) + 1; });
    const R = KB().region(key);
    el.innerHTML = `${R ? `<h3>About this region</h3><p>${R.o}</p>${R.bd ? `<p><b>Boundaries.</b> ${R.bd}</p>` : ''}${R.ct ? `<p><b>Contents.</b> ${R.ct}</p>` : ''}${R.c ? `<p><b>Clinical.</b> ${R.c}</p>` : ''}` : ''}
      <h3>Dissection</h3><div class="mods">${S.steps.map((s, k) => `<button class="mod${k === S.step ? ' on' : ''}" data-kind="state" data-step="${k}">${k + 1}. ${esc(s.n)}</button>`).join('')}</div>
      <h3>Show</h3><div class="rxsys">${Object.entries(present).filter(([s]) => s !== 'hair').map(([s, n]) => `<label><i style="background:${Z.SYS[s][0]}"></i><span>${Z.SYS[s][2]}</span><small>${n}</small><input type="checkbox" data-sys="${s}" ${S.sysOff.has(s) ? '' : 'checked'}></label>`).join('')}</div>
      <h3>Colour</h3><div class="mods"><button class="mod${S.mode === 'normal' ? ' on' : ''}" data-mode="normal">Natural</button><button class="mod${S.mode === 'action' ? ' on' : ''}" data-mode="action">Muscles by main action</button></div>
      ${S.mode === 'action' ? `<div class="rxlegend">${ACTIONS.map(([, c, l]) => `<span><i style="background:${c}"></i>${l}</span>`).join('')}</div>` : ''}
      <h3>Section</h3><div class="mods">${[['', 'None'], ['x', 'Sagittal'], ['z', 'Coronal'], ['y', 'Transverse']].map(([a, l]) => `<button class="mod${(S.clip ? S.clip.axis : '') === a ? ' on' : ''}" data-clip="${a}">${l}</button>`).join('')}</div>
      ${S.clip ? `<input type="range" class="rxclip" min="0" max="1000" value="${Math.round((S.clip.v - D.box[0]['xyz'.indexOf(S.clip.axis)]) / (D.box[1]['xyz'.indexOf(S.clip.axis)] - D.box[0]['xyz'.indexOf(S.clip.axis)]) * 1000)}" aria-label="Section position">` : ''}
      <h3>Test yourself</h3><div class="mods"><button class="mod" data-kind="drug" data-quiz="1">Quiz: find 10 structures</button></div>
      ${S.hidden.size ? `<div class="mods"><button class="mod" data-unhide="1">Show ${S.hidden.size} hidden</button></div>` : ''}
      <p class="empty" style="font-size:11.5px;margin-top:14px">3D model: <a href="https://github.com/LluisV/Z-Anatomy" target="_blank" rel="noopener">Z-Anatomy</a> (K. Okubo, G. Kervyn et al.), derived from BodyParts3D © DBCLS (CC BY 4.0). The adapted model files are shared under <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener">CC BY-SA 4.0</a>; kidneys from BodyParts3D.</p>`;
    el.onclick = e => { const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.step) setStep(+b.dataset.step);
      if (b.dataset.mode){ S.mode = b.dataset.mode; paint(); }
      if (b.dataset.clip !== undefined){ const a = b.dataset.clip; if (!a) S.clip = null; else { const k = 'xyz'.indexOf(a); S.clip = {axis:a, v:(D.box[0][k] + D.box[1][k]) / 2}; } paint(); }
      if (b.dataset.quiz) quizStart();
      if (b.dataset.unhide){ S.hidden.clear(); paint(); }
      controls(el); };
    el.onchange = e => { const s = e.target.dataset.sys; if (s){ e.target.checked ? S.sysOff.delete(s) : S.sysOff.add(s); paint(); } };
    el.oninput = e => { if (e.target.classList.contains('rxclip')){ const k = 'xyz'.indexOf(S.clip.axis); S.clip.v = D.box[0][k] + (D.box[1][k] - D.box[0][k]) * e.target.value / 1000; paint(); } };
    S.ctlEl = el;
  }

  // ---------- tour ----------
  const tour = (KB().tour && KB().tour(key)) || [{text:`${D.t}: ${D.k}. Drag the slider under the figure to remove one layer at a time, and click any structure for its attachments, nerve and blood supply.`, focus:['@1']}];
  function focus(ids){
    if (!Z.loaded){ S.pend = ['focus', ids]; return; }
    (ids || []).forEach(x => {
      if (/^@\d+$/.test(x)) setStep(+x.slice(1));
      else if (x.startsWith('@v:')){ const v = views.find(w => w[0] === x.slice(3)); if (v) view(v[2]); }
      else { const i = findByName(x); if (i >= 0) focusPart(i); }
    });
  }
  function findByName(n){ const lo = n.toLowerCase(); let best = -1;
    S.members.forEach(i => { if (best >= 0) return; const nm = Z.parts[i].name.toLowerCase(); if (nm === lo || short(nm) === lo) best = i; });
    if (best < 0) S.members.forEach(i => { if (best < 0 && Z.parts[i].name.toLowerCase().includes(lo)) best = i; });
    return best; }

  // ---------- start ----------
  view(D.view, 0);
  Z.ready.then(() => { if (!S.alive) return; $('.rxload').remove(); build(); view(D.view, 0);
    if (S.pend){ const [k, v] = S.pend; S.pend = null; if (k === 'focus') focus(v); else if (k === 'sel') inst.selectById(v); }
    if (S.ctlEl) controls(S.ctlEl); })
    .catch(err => { console.warn('Regional atlas failed to load', err); const l = $('.rxload'); if (l) l.innerHTML = '<div>The 3D atlas could not be loaded. Check your connection and reload.</div>'; });

  const inst = {
    tour, focus, controls,
    selectById(id){ if (!Z.loaded){ S.pend = ['sel', id]; return; } if (/^z\d+$/.test(id)){ const i = +id.slice(1); if (S.members.has(i)) focusPart(i); } else { const i = findByName(id); if (i >= 0) focusPart(i); } },
    destroy(){ S.alive = false; clearTimeout(layoutTimer); document.removeEventListener('keydown', onKey);
      cv.removeEventListener('pointerdown', pd); cv.removeEventListener('pointermove', pm); cv.removeEventListener('pointerleave', pl); cv.removeEventListener('pointerup', pu); cv.removeEventListener('dblclick', dbl);
      Z.listeners.delete(onFrame); Z.detach(); wrap.remove(); api.tip(null); },
  };
  return inst;
}
const META = Object.fromEntries(Object.entries(REG).map(([k, r]) => [k, {title:r.t, kicker:`Regional anatomy · ${G.find(g => g[0] === r.g)[1]}`, sub:r.k + '.', fig:`3D dissection of the ${r.t.toLowerCase()}${r.side === 'r' ? ' (right side)' : ''}: drag to rotate, scroll to zoom, use the slider to remove layers`}]));
window.Regional = {mount, META, has:k => !!REG[k], REG};
if (window.LADDER) Object.keys(REG).forEach(k => { if (!window.LADDER['rg:' + k]) window.LADDER['rg:' + k] = ['body', REG[k].g === 'systems' ? null : 'muscle']; });
})();
