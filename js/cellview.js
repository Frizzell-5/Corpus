// CellEngine: renders any cell definition from CELLS as an animated SVG.
// Lumen/top compartment at top, epithelium in the middle, blood/bottom compartment below.
// Each transporter runs transport cycles; each cycle spawns particles that travel through it.
(function(){
const NS = 'http://www.w3.org/2000/svg';
const W = 1000, H = 640;
const AP = 178, BL = 478;              // membrane y positions
const CX0 = 205, CX1 = 795;            // centre cell x-range
const PARA_X = [195, 805];

function esc(s){ return String(s ?? '').replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])); }
function rnd(a,b){ return a + Math.random()*(b-a); }

function glyph(t, x, y, side){
  const col = `var(--t-${t.type})`;
  let g = '';
  if (t.type === 'pump'){
    g = `<circle class="gl" cx="${x}" cy="${y}" r="19" fill="${col}" stroke="var(--panel)" stroke-width="2"/>
         <text x="${x}" y="${y+3.5}" text-anchor="middle" font-size="9" font-weight="700" fill="var(--panel)" font-family="var(--font-m)">ATP</text>`;
  } else if (t.type === 'channel'){
    g = `<rect class="gl" x="${x-15}" y="${y-22}" width="12" height="44" rx="5" fill="${col}" stroke="var(--panel)" stroke-width="1.5"/>
         <rect class="gl" x="${x+3}" y="${y-22}" width="12" height="44" rx="5" fill="${col}" stroke="var(--panel)" stroke-width="1.5"/>`;
  } else if (t.type === 'receptor'){
    const o = side === 'ap' ? -1 : 1;
    g = `<rect class="gl" x="${x-9}" y="${y-18}" width="18" height="36" rx="6" fill="${col}" stroke="var(--panel)" stroke-width="1.5"/>
         <path d="M${x-10} ${y+o*18} q10 ${o*16} 20 0" fill="none" stroke="${col}" stroke-width="5" stroke-linecap="round"/>`;
  } else if (t.type === 'enzyme'){
    const yy = y + (side === 'ap' ? -16 : 16);
    g = `<rect class="gl" x="${x-13}" y="${yy-13}" width="26" height="26" rx="4" transform="rotate(45 ${x} ${yy})" fill="${col}" stroke="var(--panel)" stroke-width="1.5"/>
         <line x1="${x}" y1="${yy}" x2="${x}" y2="${y}" stroke="${col}" stroke-width="3"/>`;
  } else if (t.type === 'vesicle'){
    const o = side === 'ap' ? 1 : -1;
    g = `<path class="gl" d="M${x-22} ${y} q0 ${o*30} 22 ${o*30} q22 0 22 ${-o*30}" fill="var(--panel)" fill-opacity=".5" stroke="${col}" stroke-width="4"/>
         <circle cx="${x}" cy="${y+o*14}" r="7" fill="${col}" opacity=".85"/>`;
  } else {
    g = `<rect class="gl" x="${x-16}" y="${y-24}" width="32" height="48" rx="11" fill="${col}" stroke="var(--panel)" stroke-width="2"/>
         <line x1="${x}" y1="${y-15}" x2="${x}" y2="${y+15}" stroke="var(--panel)" stroke-opacity=".45" stroke-width="2"/>`;
  }
  return g;
}

function mount(host, def, ctx){
  const st = {
    playing: true, speed: 1, mods: new Set(), filter: 'all', parts: [], timers: {}, sel: null, focus: null,
    blocked: new Set(), boosted: new Set(), slowed: new Set(), cyc: {apd:1, rate:1, upstroke:1, plateau:0, rest:null}, t: 0, quiz: null
  };
  (def.mods || []).forEach(m => { if (m.default) st.mods.add(m.id); });

  const wrap = document.createElement('div');
  wrap.className = 'view';
  wrap.innerHTML = `<svg class="diagram" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="${esc(def.name)} with membrane transporters"></svg>`;
  host.appendChild(wrap);
  const svg = wrap.querySelector('svg');
  let cyc = null;
  if (def.cycle){
    cyc = document.createElement('div'); cyc.className = 'cycle';
    cyc.innerHTML = `<svg viewBox="0 0 1000 120" preserveAspectRatio="none"></svg>`;
    wrap.appendChild(cyc);
    svg.style.height = 'calc(100% - 120px)';
  }
  // legend + filters overlays
  const leg = document.createElement('div'); leg.className = 'ov bl panelish legend';
  const used = new Set(); def.transporters.forEach(t => t.flux.forEach(f => used.add(f[0]))); (def.para||[]).forEach(p => used.add(p.sp));
  leg.innerHTML = [...used].map(k => `<span><i style="background:${SP[k].c}"></i>${esc(SP[k].l.split(' (')[0])}</span>`).join('') +
    `<span style="margin-left:6px"><i class="g" style="background:var(--tj)"></i>tight junction</span><span><i class="g" style="background:var(--t-pump)"></i>pump</span><span><i class="g" style="background:var(--t-carrier)"></i>carrier</span><span><i class="g" style="background:var(--t-channel)"></i>channel</span><span><i class="g" style="background:var(--t-receptor)"></i>receptor</span>`;
  if (def.cycle) leg.style.bottom = '132px';
  wrap.appendChild(leg);
  let filt = null;
  if (def.filters){
    filt = document.createElement('div'); filt.className = 'ov tl filters';
    filt.innerHTML = def.filters.map(([k,l]) => `<button type="button" data-f="${k}" aria-pressed="${k==='all'}">${esc(l)}</button>`).join('');
    filt.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; st.filter = b.dataset.f; filt.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); render(); });
    wrap.appendChild(filt);
  }

  function visibleList(){
    return def.transporters.filter(t => st.filter === 'all' || !t.grp || t.grp === st.filter);
  }
  function present(t){ return !t.requires || st.mods.has(t.requires); }

  function computeState(){
    st.blocked = new Set(); st.boosted = new Set(); st.slowed = new Set(); st.cyc = {apd:1, rate:1, upstroke:1, plateau:0, rest:null};
    const act = (def.mods||[]).filter(m => st.mods.has(m.id));
    act.forEach(m => { (m.block||[]).forEach(i => st.blocked.add(i)); (m.boost||[]).forEach(i => st.boosted.add(i)); (m.slow||[]).forEach(i => st.slowed.add(i));
      if (m.cycle){ const c = m.cycle; if (c.apd) st.cyc.apd *= c.apd; if (c.rate) st.cyc.rate *= c.rate; if (c.upstroke) st.cyc.upstroke *= c.upstroke; if (c.plateau) st.cyc.plateau += c.plateau; if (c.rest) st.cyc.rest = c.rest; } });
    act.forEach(m => (m.restore||[]).forEach(i => st.blocked.delete(i)));
  }

  // ---------- static drawing ----------
  let pos = {};
  function render(){
    computeState();
    const f = def.features || {};
    const list = visibleList();
    const apL = list.filter(t => t.mem === 'ap'), blL = list.filter(t => t.mem === 'bl');
    pos = {};
    const place = (arr, y, side) => {
      const n = arr.length, x0 = 250, x1 = 750;
      arr.forEach((t, i) => { const x = n === 1 ? 500 : x0 + (x1 - x0) * i / (n - 1); pos[t.id] = {x, y, side, i}; });
    };
    place(apL, AP, 'ap'); place(blL, BL, 'bl');
    const single = f.single;
    const cellTop = AP, cellBot = single ? H - 20 : BL;
    let s = '';
    s += `<defs>
      <linearGradient id="gLum" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--lumen)"/><stop offset="1" stop-color="var(--lumen)" stop-opacity=".6"/></linearGradient>
      <pattern id="chrom" width="9" height="9" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.6" fill="var(--nuc-2)" opacity=".55"/><circle cx="6.5" cy="6" r="1.1" fill="var(--nuc-2)" opacity=".4"/></pattern>
    </defs>`;
    // compartments
    s += `<rect x="0" y="0" width="${W}" height="${AP}" fill="url(#gLum)"/>`;
    if (!single){
      s += `<rect x="0" y="${BL}" width="${W}" height="${H-BL}" fill="var(--interst)"/>`;
      if (!f.sr) s += `<rect x="40" y="${H-58}" width="${W-80}" height="44" rx="22" fill="var(--cap)" opacity=".9"/>` +
        [120,300,520,700,860].map(x => `<ellipse cx="${x}" cy="${H-36}" rx="20" ry="11" fill="var(--eosin)" opacity=".55"/>`).join('');
      else s += `<rect x="${CX0}" y="${BL}" width="${CX1-CX0}" height="${H-BL-16}" fill="var(--hema-soft)" stroke="var(--hema)" stroke-dasharray="5 4"/>`;
      s += `<line x1="0" y1="${BL+12}" x2="${W}" y2="${BL+12}" stroke="var(--muted)" stroke-width="2" opacity=".45" ${f.sr?'hidden':''}/>`;
    }
    s += `<text class="lbl-h" x="20" y="28">${esc(def.top.label)}</text>`;
    if (def.top.conc) s += `<text class="lbl-m" x="20" y="46">${esc(def.top.conc)}</text>`;
    if (!single){
      s += `<text class="lbl-h" x="20" y="${H-72}">${esc(def.bottom.label)}</text>`;
      if (def.bottom.conc) s += `<text class="lbl-m" x="20" y="${H-80+26}">${esc(def.bottom.conc)}</text>`;
    }
    // neighbour cells
    const cellRect = (x0, x1, main) => `<rect class="${main?'':'dimmable'}" x="${x0}" y="${cellTop}" width="${x1-x0}" height="${cellBot-cellTop}" rx="14" fill="var(--cyto)" stroke="var(--mem)" stroke-width="5"/>`;
    s += cellRect(-30, 185, false) + cellRect(815, 1030, false) + cellRect(CX0, CX1, true);
    // striations for myocyte
    if (f.striated){ for (let x = CX0+20; x < CX1-10; x += 34) s += `<line x1="${x}" y1="${cellTop+70}" x2="${x}" y2="${cellBot-10}" stroke="var(--cyto-2)" stroke-width="10"/><line x1="${x}" y1="${cellTop+70}" x2="${x}" y2="${cellBot-10}" stroke="var(--mem)" stroke-width="1.2" opacity=".4"/>`; }
    // brush border / cilia
    if (f.brush){ for (let x = CX0+8; x < CX1-6; x += 9) s += `<rect x="${x}" y="${AP-26}" width="5.5" height="27" rx="2.75" fill="var(--cyto)" stroke="var(--mem)" stroke-width="1.6"/>`;
      for (let x = -20; x < 180; x += 9) s += `<rect class="dimmable" x="${x}" y="${AP-26}" width="5.5" height="27" rx="2.75" fill="var(--cyto)" stroke="var(--mem)" stroke-width="1.6"/>`;
      for (let x = 822; x < 1000; x += 9) s += `<rect class="dimmable" x="${x}" y="${AP-26}" width="5.5" height="27" rx="2.75" fill="var(--cyto)" stroke="var(--mem)" stroke-width="1.6"/>`; }
    if (f.cilia){ for (let x = CX0+14; x < CX1-10; x += 15){ const a = rnd(-8,8); s += `<path class="cil" d="M${x} ${AP} q${a} -30 ${a*1.6+6} -62" stroke="var(--mem)" stroke-width="2.2" fill="none" opacity=".7"/>`; } }
    if (f.cilium && !f.cilia) s += `<path d="M${CX1-22} ${AP} q6 -40 34 -70" stroke="var(--mem)" stroke-width="3" fill="none"/><text class="lbl-m" x="${CX1+16}" y="${AP-76}">primary cilium</text>`;
    // tight junctions + paracellular spaces
    if (!single){
      PARA_X.forEach(x => { s += `<rect x="${x-10}" y="${AP-2}" width="20" height="${BL-AP+4}" fill="var(--interst)" opacity=".8"/>
        <rect x="${x-11}" y="${AP-4}" width="22" height="14" rx="3" fill="var(--tj)"/>`; });
    }
    // basal infoldings / mitochondria
    const nm = f.mito || 0;
    for (let i = 0; i < nm; i++){
      const x = CX0 + 50 + (CX1 - CX0 - 100) * (i + .5) / nm;
      if (f.infold && !single) s += `<line x1="${x}" y1="${BL}" x2="${x}" y2="${BL-70}" stroke="var(--mem)" stroke-width="1.8" opacity=".5"/>`;
      const yy = f.infold && !single ? BL - 44 : (single ? 420 + (i%3)*40 : 300 + (i%3)*45);
      s += `<g transform="translate(${x + (f.infold?12:0)},${yy}) rotate(${f.infold?90:(i*37)%180})"><ellipse rx="16" ry="7.5" fill="var(--mito)"/><path d="M-11 0 q3 -6 6 0 t6 0 t6 0" stroke="var(--mito-2)" stroke-width="1.6" fill="none"/></g>`;
    }
    // nucleus
    const ny = single ? 340 : (f.flat ? 330 : 330);
    s += `<ellipse cx="660" cy="${ny}" rx="${f.flat?90:68}" ry="${f.flat?30:50}" fill="var(--nuc)" opacity=".85"/><ellipse cx="660" cy="${ny}" rx="${f.flat?90:68}" ry="${f.flat?30:50}" fill="url(#chrom)"/><circle cx="675" cy="${ny-8}" r="10" fill="var(--nuc-2)"/>`;
    s += `<text class="lbl-m" x="660" y="${ny + (f.flat?46:68)}" text-anchor="middle">nucleus</text>`;
    if (f.granules) for (let i = 0; i < 16; i++) s += `<circle cx="${rnd(250,560)}" cy="${rnd(AP+30, AP+120)}" r="7" fill="var(--t-vesicle)" opacity=".35" stroke="var(--t-vesicle)"/>`;
    if (f.canaliculi) s += `<path d="M300 ${AP} q30 60 0 110 q-30 40 20 80" fill="none" stroke="var(--lumen)" stroke-width="16"/><path d="M300 ${AP} q30 60 0 110 q-30 40 20 80" fill="none" stroke="var(--mem)" stroke-width="2" stroke-dasharray="3 3"/><text class="lbl-m" x="330" y="${AP+170}">secretory canaliculus</text>`;
    if (f.lysosomes) [[300,380],[340,400]].forEach(([x,y]) => s += `<circle cx="${x}" cy="${y}" r="11" fill="var(--hema-soft)" stroke="var(--hema)" stroke-width="1.5"/>`);
    // reactions
    (def.reactions||[]).filter(r => st.filter==='all' || !r.grp || r.grp===st.filter).forEach((r, i) => {
      const y = (single ? AP + 160 : AP + 96) + i * 30, x = 228;
      const w = Math.min(390, r.text.length * 6.3 + 24);
      s += `<g class="dimmable"><rect x="${x}" y="${y-15}" width="${w}" height="23" rx="11.5" fill="var(--panel)" opacity=".86" stroke="var(--line)"/><text x="${x+12}" y="${y+1}" font-size="11.5" fill="var(--fg)">${esc(r.text)}</text></g>`;
    });
    // membrane labels
    if (def.labels){ s += `<text class="lbl-m" x="${CX0+14}" y="${AP+42}">${esc(def.labels.ap)}</text>`; if (!single && def.labels.bl) s += `<text class="lbl-m" x="${CX0+14}" y="${BL+30}">${esc(def.labels.bl)}</text>`; }
    // transporters
    list.forEach(t => {
      const p = pos[t.id]; if (!p) return;
      const here = present(t);
      const blk = st.blocked.has(t.id), bst = st.boosted.has(t.id);
      const y = here ? p.y : (p.side === 'ap' ? p.y + 72 : p.y - 72);
      const cls = ['tr', blk?'blocked':'', st.sel===t.id?'sel':'', st.focus && st.focus.includes(t.id)?'focus':''].join(' ');
      let g = `<g class="${cls}" data-id="${t.id}" tabindex="0" role="button" aria-label="${esc(t.label)}">`;
      if (!here) g += `<circle cx="${p.x}" cy="${y}" r="30" fill="var(--panel)" fill-opacity=".5" stroke="var(--t-vesicle)" stroke-dasharray="4 3" stroke-width="2"/>`;
      if (bst && !blk) g += `<circle cx="${p.x}" cy="${y}" r="30" fill="none" stroke="var(--ok)" stroke-width="3" opacity=".7"><animate attributeName="r" values="26;33;26" dur="1.6s" repeatCount="indefinite"/></circle>`;
      g += `<rect x="${p.x-26}" y="${y-30}" width="52" height="60" fill="transparent"/>` + glyph(t, p.x, y, p.side);
      if (blk) g += `<path d="M${p.x-16} ${y-16} L${p.x+16} ${y+16} M${p.x+16} ${y-16} L${p.x-16} ${y+16}" stroke="var(--bad)" stroke-width="4.5" stroke-linecap="round"/>`;
      if (!st.quiz){
        const stag = p.i % 2 ? 16 : 0;
        const ly = p.side === 'ap' ? (here ? y - 34 - stag - (def.features.brush?8:0) : y + 46) : (here ? y + 44 + stag : y - 40);
        g += `<text x="${p.x}" y="${ly}" text-anchor="middle" font-size="12" font-weight="700" fill="var(--fg)" paint-order="stroke" stroke="var(--bg)" stroke-width="3.5">${esc(t.label)}</text>`;
      } else if (st.quiz.revealed && st.quiz.answer === t.id){
        g += `<text x="${p.x}" y="${p.side==='ap'?y-36:y+46}" text-anchor="middle" font-size="13" font-weight="700" fill="var(--ok)" paint-order="stroke" stroke="var(--bg)" stroke-width="4">${esc(t.label)}</text>`;
      }
      if (!here) g += `<text x="${p.x}" y="${y+44}" text-anchor="middle" font-size="10" fill="var(--muted)">(in vesicles)</text>`;
      g += `</g>`;
      s += g;
    });
    // paracellular hit areas
    (def.para||[]).forEach((pp, i) => {
      const x = PARA_X[i % 2], blk = st.blocked.has(pp.id);
      s += `<g class="tr ${blk?'blocked':''} ${st.focus && st.focus.includes(pp.id)?'focus':''}" data-pid="${pp.id}" tabindex="0" role="button" aria-label="Paracellular ${esc(SP[pp.sp].l)}">
        <rect x="${x-12}" y="${AP+20 + i*60}" width="24" height="50" rx="6" fill="transparent" class="gl" stroke="${SP[pp.sp].c}" stroke-width="2" stroke-dasharray="3 3"/>
        ${blk?`<path d="M${x-8} ${AP+35+i*60} l16 16 M${x+8} ${AP+35+i*60} l-16 16" stroke="var(--bad)" stroke-width="3.5"/>`:''}</g>`;
    });
    s += `<g id="pl"></g>`;
    svg.innerHTML = s;
    svg.classList.toggle('dim', !!(st.focus && st.focus.length));
    st.parts.forEach(p => p.el = null); st.parts = [];
    if (cyc) drawCycle();
  }

  // ---------- particles ----------
  function spawnFlux(t){
    const p = pos[t.id]; if (!p) return;
    t.flux.forEach(([sp, dir, n], k) => {
      n = n || 1;
      for (let j = 0; j < n; j++){
        const jx = (k - (t.flux.length-1)/2) * 10 + (j - (n-1)/2) * 7;
        let a, b, m = {x: p.x + jx*0.4, y: p.y};
        const lum = {x: p.x + jx + rnd(-18,18), y: rnd(70,138)}, ci = {x: p.x + jx + rnd(-25,25), y: p.side==='ap' ? rnd(235,300) : rnd(355,425)}, bl = {x: p.x + jx + rnd(-30,30), y: rnd(520,566)};
        const outside = p.side === 'ap' ? lum : bl;
        if (dir === 'in'){ a = outside; b = ci; } else { a = ci; b = outside; }
        addPart(sp, [a, m, b], j * 0.08 + k * 0.05);
      }
    });
  }
  function spawnPara(pp, i){
    const x = PARA_X[i % 2] + rnd(-3,3);
    const pts = [{x: x + rnd(-20,20), y: rnd(80,130)}, {x, y: AP+4}, {x, y: BL-10}, {x: x + rnd(-30,30), y: rnd(525,565)}];
    if (pp.dir === 'sec') pts.reverse();
    addPart(pp.sp, pts, 0, 2.2);
  }
  function addPart(sp, pts, delay, durMul = 1){
    if (st.parts.length > 420) return;
    const S = SP[sp]; const r = S.r || 10;
    const g = document.createElementNS(NS, 'g');
    let shape;
    if (S.shape === 'hex'){ const pp = []; for (let i = 0; i < 6; i++){ const a = Math.PI/3*i; pp.push((r+1)*Math.cos(a)+','+(r+1)*Math.sin(a)); } shape = `<polygon points="${pp.join(' ')}" fill="${S.c}" stroke="#0003"/>`; }
    else if (S.vesicle) shape = `<circle r="${r+3}" fill="${S.c}" fill-opacity=".35" stroke="${S.c}" stroke-width="2.5"/><circle r="${r-5}" fill="${S.c}"/>`;
    else shape = `<circle r="${r}" fill="${S.c}" stroke="#0003"/>`;
    const fs = S.s.length > 3 ? 6.5 : (S.s.length > 2 ? 7.5 : 8.5);
    g.innerHTML = shape + `<text text-anchor="middle" y="${fs/2.8}" font-size="${fs}" font-weight="700" fill="#161826" font-family="var(--font-m)">${S.s}</text>`;
    g.style.opacity = 0;
    const layer = svg.querySelector('#pl'); if (!layer) return;
    layer.appendChild(g);
    let L = 0; const seg = []; for (let i = 1; i < pts.length; i++){ const d = Math.hypot(pts[i].x-pts[i-1].x, pts[i].y-pts[i-1].y); seg.push(d); L += d; }
    st.parts.push({el: g, pts, seg, L, age: -delay, dur: (1.5 + L/420) * durMul});
  }
  function stepParts(dt){
    for (let i = st.parts.length - 1; i >= 0; i--){
      const p = st.parts[i]; p.age += dt;
      if (!p.el || !p.el.isConnected){ st.parts.splice(i,1); continue; }
      if (p.age < 0) continue;
      let u = p.age / p.dur;
      if (u >= 1){ p.el.remove(); st.parts.splice(i,1); continue; }
      // ease through membrane: slow in middle
      const e = u < .5 ? 2*u*u : 1 - Math.pow(-2*u+2, 2)/2;
      let d = e * p.L, k = 0; while (k < p.seg.length - 1 && d > p.seg[k]){ d -= p.seg[k]; k++; }
      const A = p.pts[k], B = p.pts[k+1], f = p.seg[k] ? Math.min(1, d / p.seg[k]) : 0;
      const x = A.x + (B.x-A.x)*f, y = A.y + (B.y-A.y)*f;
      p.el.setAttribute('transform', `translate(${x.toFixed(1)},${y.toFixed(1)})`);
      p.el.style.opacity = u < .12 ? u/.12 : (u > .85 ? (1-u)/.15 : 1);
    }
  }

  // ---------- cycle (action potentials) ----------
  function cycleDur(){ return def.cycle.dur * st.cyc.rate; }
  function vm(u){ // u = fraction of cycle 0..1
    const c = st.cyc, k = def.cycle.kind;
    if (k === 'ventricular'){
      const rest = c.rest ?? -90, apd = c.apd, up = 0.006 / c.upstroke;
      const t1 = up, t2 = t1 + 0.035, t3 = 0.3 * apd, t4 = 0.42 * apd;
      const peak = c.rest ? 10 : 22 * Math.min(1, .6 + .4*c.upstroke), plat = 2 + c.plateau;
      if (u < t1) return rest + (peak - rest) * (u / t1);
      if (u < t2) return peak + (plat + 4 - peak) * ((u - t1)/(t2 - t1));
      if (u < t3) return plat + 4 - 10 * ((u - t2)/(t3 - t2));
      if (u < t4){ const z = (u - t3)/(t4 - t3); return (plat - 6) + (rest - plat + 6) * (1 - Math.pow(1 - z, 2)); }
      return rest;
    } else {
      // SA node: phase 4 slope, phase 0 slow Ca upstroke, phase 3 repolarisation
      const mdp = -60, thr = -40, up = 0.15 / c.upstroke;
      if (u < 0.55) return mdp + (thr - mdp) * Math.pow(u/0.55, 1.6);
      if (u < 0.55 + up*0.6) return thr + 50 * ((u - 0.55)/(up*0.6));
      if (u < 0.97){ const z = (u - 0.55 - up*0.6)/(0.97 - 0.55 - up*0.6); return 10 + (mdp - 10) * Math.sin(z*Math.PI/2); }
      return mdp;
    }
  }
  function winActive(t, u){
    if (!t.win) return true;
    const apd = def.cycle.kind === 'ventricular' ? st.cyc.apd : 1;
    return t.win.some(([a,b]) => { const A = a < 0.5 ? a*apd : a, B = b < 0.5 ? b*apd : (b < 1 ? Math.max(b, 0.42*apd + 0.05) : b); return u >= A && u <= B; });
  }
  function drawCycle(){
    const s = cyc.querySelector('svg'), c = def.cycle;
    const y = v => 108 - (v - c.ymin) / (c.ymax - c.ymin) * 92;
    let d = '';
    for (let i = 0; i <= 400; i++){ const u = i/400; d += (i ? 'L' : 'M') + (40 + u*920).toFixed(1) + ' ' + y(vm(u)).toFixed(1); }
    let ph = '';
    if (c.kind === 'ventricular'){
      const a = st.cyc.apd; [[0.004,'0'],[0.03,'1'],[0.16*a,'2'],[0.36*a,'3'],[0.7,'4']].forEach(([u,l]) => ph += `<text x="${40+u*920}" y="34" class="lbl-m" text-anchor="middle">${l}</text>`);
    } else [[0.2,'4 (diastolic depolarisation)'],[0.6,'0'],[0.85,'3']].forEach(([u,l]) => ph += `<text x="${40+u*920}" y="34" class="lbl-m" text-anchor="middle">${l}</text>`);
    const hr = Math.round(60 / cycleDur());
    s.innerHTML = `<line x1="40" x2="960" y1="${y(0)}" y2="${y(0)}" stroke="var(--line)" stroke-dasharray="3 4"/>
      <text x="4" y="${y(0)+4}" class="lbl-m">0</text><text x="4" y="${y(c.ymin+10)+4}" class="lbl-m">${c.ymin+10}</text>
      <path d="${d}" fill="none" stroke="var(--eosin)" stroke-width="2.5"/>${ph}
      <text x="40" y="14" class="lbl-m">${esc(c.label)} · ${hr} beats/min · numbers mark AP phases</text>
      <line id="cur" x1="40" x2="40" y1="20" y2="112" stroke="var(--hema)" stroke-width="2"/><circle id="cdot" r="5" fill="var(--hema)"/>`;
  }

  // ---------- loop ----------
  let last = performance.now(), raf;
  function loop(now){
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (st.playing){
      const dd = dt * st.speed;
      let u = null;
      if (def.cycle){ st.t = (st.t + dd / cycleDur()) % 1; u = st.t;
        const c = def.cycle, x = 40 + u*920, yy = 108 - (vm(u) - c.ymin)/(c.ymax - c.ymin)*92;
        const cur = cyc.querySelector('#cur'), dot = cyc.querySelector('#cdot');
        if (cur){ cur.setAttribute('x1', x); cur.setAttribute('x2', x); dot.setAttribute('cx', x); dot.setAttribute('cy', yy); } }
      visibleList().forEach(t => {
        if (!present(t) || st.blocked.has(t.id) || !t.flux.length || !pos[t.id]) return;
        if (u !== null && !winActive(t, u)) return;
        let r = 0.55 * (t.rate || 1);
        if (st.boosted.has(t.id)) r *= 2.4; if (st.slowed.has(t.id)) r *= 0.3;
        if (st.focus && st.focus.length && !st.focus.includes(t.id)) r *= 0.25;
        st.timers[t.id] = (st.timers[t.id] || Math.random()) + dd * r;
        while (st.timers[t.id] >= 1){ st.timers[t.id] -= 1; spawnFlux(t); }
      });
      (def.para||[]).forEach((pp, i) => {
        if (st.blocked.has(pp.id)) return;
        let r = 0.35 * (pp.n || 1); if (st.boosted.has(pp.id)) r *= 2.4; if (st.slowed.has(pp.id)) r *= .3;
        if (st.focus && st.focus.length && !st.focus.includes(pp.id)) r *= 0.25;
        st.timers[pp.id] = (st.timers[pp.id] || Math.random()) + dd * r;
        while (st.timers[pp.id] >= 1){ st.timers[pp.id] -= 1; spawnPara(pp, i); }
      });
      stepParts(dd);
    }
    raf = requestAnimationFrame(loop);
  }

  // ---------- interaction ----------
  svg.addEventListener('click', e => {
    const g = e.target.closest('.tr'); if (!g) return;
    if (g.dataset.pid){ const pp = def.para.find(p => p.id === g.dataset.pid); ctx.select(paraInfo(pp)); return; }
    const t = def.transporters.find(x => x.id === g.dataset.id); if (!t) return;
    if (st.quiz && !st.quiz.revealed){ quizAnswer(t); return; }
    st.sel = t.id; render(); ctx.select(trInfo(t));
  });
  svg.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.closest('.tr')){ e.preventDefault(); e.target.dispatchEvent(new MouseEvent('click', {bubbles:true})); } });
  svg.addEventListener('mousemove', e => {
    const g = e.target.closest('.tr'); if (!g || st.quiz){ ctx.tip(null); return; }
    if (g.dataset.pid){ const pp = def.para.find(p => p.id === g.dataset.pid); ctx.tip(e, `Paracellular ${SP[pp.sp].l.split(' (')[0]}`, pp.via); return; }
    const t = def.transporters.find(x => x.id === g.dataset.id); ctx.tip(e, t.name || t.label, t.gene);
  });
  svg.addEventListener('mouseleave', () => ctx.tip(null));

  function fluxText(t){
    if (!t.flux.length) return t.type === 'receptor' ? 'Signalling receptor (no transport)' : (t.type === 'enzyme' ? 'Enzyme at the membrane' : '—');
    const side = t.mem === 'ap' ? (def.top.label.split(' ·')[0].split(' (')[0].toLowerCase()) : (def.bottom.label.split(' ·')[0].split(' (')[0].split(' →')[0].toLowerCase());
    return t.flux.map(([sp, dir, n]) => `${n && n > 1 ? n + ' ' : ''}${SP[sp].l.split(' (')[0]} ${dir === 'in' ? '→ into cell from ' + side : '→ out of cell into ' + side}`).join('<br>');
  }
  function trInfo(t){
    const mem = t.mem === 'ap' ? (def.labels?.ap || 'Apical (luminal) membrane') : (def.labels?.bl || 'Basolateral (blood-side) membrane');
    const modsHit = (def.mods||[]).filter(m => (m.block||[]).includes(t.id) || (m.boost||[]).includes(t.id) || (m.slow||[]).includes(t.id) || m.id === t.requires);
    const state = !present(t) ? 'Stored in intracellular vesicles (not in membrane right now)' : st.blocked.has(t.id) ? 'Blocked by the current condition' : st.boosted.has(t.id) ? 'Upregulated by the current condition' : st.slowed.has(t.id) ? 'Reduced activity' : 'Active';
    return { kicker: `${def.short} · ${t.type}`, title: t.name || t.label, gene: t.gene, html:
      `<dl><dt>Location</dt><dd>${esc(mem)} of the ${esc(def.name.toLowerCase())}</dd>
       <dt>Moves</dt><dd>${fluxText(t)}</dd>
       <dt>Now</dt><dd>${esc(state)}</dd>
       ${t.reg ? `<dt>Regulation</dt><dd>${esc(t.reg)}</dd>` : ''}
       ${t.drugs ? `<dt>Drugs</dt><dd>${esc(t.drugs)}</dd>` : ''}
       ${t.dis ? `<dt>Disease</dt><dd>${esc(t.dis)}</dd>` : ''}</dl>
       <p>${esc(t.info || '')}</p>` +
       (modsHit.length ? `<div class="go">${modsHit.map(m => `<button class="btn ghost" data-mod="${m.id}">${st.mods.has(m.id) ? 'Remove' : 'Apply'}: ${esc(m.label)}</button>`).join('')}</div>` : ''),
      onMod: id => toggleMod(id) };
  }
  function paraInfo(pp){
    return { kicker: `${def.short} · paracellular`, title: `Paracellular ${SP[pp.sp].l}`, gene: pp.via, html:
      `<dl><dt>Route</dt><dd>Between cells, through the tight junction (${esc(pp.via)})</dd><dt>Direction</dt><dd>${pp.dir === 'abs' ? 'Reabsorption / absorption (lumen → blood)' : 'Secretion (blood → lumen)'}</dd></dl><p>${esc(pp.info || 'Passive movement driven by concentration and electrical gradients.')}</p>` };
  }

  function toggleMod(id){ if (st.mods.has(id)) st.mods.delete(id); else st.mods.add(id); render(); ctx.modsChanged && ctx.modsChanged(); if (st.sel){ const t = def.transporters.find(x => x.id === st.sel); if (t) ctx.select(trInfo(t)); } }

  // ---------- quiz ----------
  function quizNext(){
    const pool = visibleList().filter(t => present(t));
    const t = pool[Math.floor(Math.random()*pool.length)];
    st.quiz = {answer: t.id, revealed: false, score: st.quiz?.score || 0, n: st.quiz?.n || 0};
    render();
    ctx.select({kicker: 'Quiz', title: `Where is ${t.label}?`, html: `<p>Click the transporter you think is <b>${esc(t.name || t.label)}</b>. Labels are hidden.</p><p class="empty">Score: ${st.quiz.score} / ${st.quiz.n}</p><div class="go"><button class="btn ghost" data-act="quizstop">Stop quiz</button></div>`, onAct: a => { if (a === 'quizstop') quizStop(); }});
  }
  function quizAnswer(t){
    const q = st.quiz, ok = t.id === q.answer; q.n++; if (ok) q.score++; q.revealed = true; render();
    const right = def.transporters.find(x => x.id === q.answer);
    ctx.select({kicker: 'Quiz', title: ok ? 'Correct' : `Not quite: that was ${t.label}`, html: `<p>${esc(right.label)} sits on the <b>${right.mem === 'ap' ? (def.labels?.ap || 'apical') : (def.labels?.bl || 'basolateral')}</b> membrane. ${esc((right.info||'').split('. ')[0])}.</p><p class="empty">Score: ${q.score} / ${q.n}</p><div class="go"><button class="btn" data-act="quiznext">Next question</button><button class="btn ghost" data-act="quizstop">Stop quiz</button></div>`, onAct: a => { if (a === 'quiznext') quizNext(); else quizStop(); }});
  }
  function quizStop(){ st.quiz = null; render(); ctx.select(null); }

  render();
  raf = requestAnimationFrame(loop);

  return {
    el: wrap,
    destroy(){ cancelAnimationFrame(raf); wrap.remove(); ctx.tip(null); },
    setPlaying(v){ st.playing = v; }, setSpeed(v){ st.speed = v; },
    focus(ids){ st.focus = ids && ids.length ? ids : null; render(); },
    mods: () => st.mods, toggleMod, quiz: quizNext,
    selectById(id){ const t = def.transporters.find(x => x.id === id); if (t){ if (st.filter !== 'all' && t.grp && t.grp !== st.filter){ st.filter = 'all'; filt && filt.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.f === 'all')); } st.sel = id; render(); ctx.select(trInfo(t)); } },
    hasMod: id => st.mods.has(id)
  };
}
window.CellEngine = { mount };
})();
