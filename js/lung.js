// Lung: alveolus with gas exchange, oxyhaemoglobin dissociation curve and capillary transit (diffusion vs perfusion limitation).
(function(){
const NS = 'http://www.w3.org/2000/svg';
const N_HILL = 2.7;
function calc(p){
  const patm = 760 * Math.exp(-p.alt / 8434);
  const pio2 = p.fio2 * (patm - 47);
  const pao2 = Math.max(0, pio2 - p.paco2 / 0.8);
  const pv = p.co > 1.6 ? 28 : 40;
  const transit = 0.75 / p.co;
  const tau = 0.07 * p.diff * (1 + Math.max(0, 60 - pao2) / 60);
  const pc = t => pao2 - (pao2 - Math.min(pv, pao2)) * Math.exp(-t / tau);
  const pa = Math.max(0, pc(transit) - 5);
  let p50 = (p.hbf ? 19 : 26.8) * Math.pow(10, 0.48*(7.4 - p.ph) + 0.024*(p.temp - 37) + 0.06*Math.log10(p.paco2/40)) * (1 + 0.065*(p.bpg - 5));
  p50 *= (1 - 0.6 * p.cohb);
  const so2 = P => (1 - p.cohb) * Math.pow(P, N_HILL) / (Math.pow(P, N_HILL) + Math.pow(p50, N_HILL));
  const sa = so2(pa), sv = so2(Math.min(pv, pa));
  const cao2 = 1.34 * p.hb * sa + 0.003 * pa;
  const do2 = 5 * p.co * cao2 * 10;
  return {patm, pao2, pv, transit, tau, pc, pa, p50, so2, sa, sv, cao2, do2};
}
function mountLung(stage, api){
  const st = {p:{alt:0, fio2:0.21, paco2:40, ph:7.4, temp:37, bpg:5, diff:1, co:1, cohb:0, hbf:false, hb:15}, playing:true, speed:1, parts:[], rbc:[]};
  let C = calc(st.p);
  const wrap = document.createElement('div'); wrap.className = 'view';
  wrap.innerHTML = `<svg class="diagram" viewBox="0 0 1000 660" role="img" aria-label="Alveolus with gas exchange, oxyhaemoglobin dissociation curve and capillary transit graph"></svg>`;
  stage.appendChild(wrap);
  const svg = wrap.querySelector('svg');
  const AC = [265, 260], AR = 180, CR = 204;
  const pt = (deg, r) => [AC[0] + r*Math.cos(deg*Math.PI/180), AC[1] + r*Math.sin(deg*Math.PI/180)];
  const INFO = {
    t1:['Type I pneumocyte','Covers ≈ 95% of the alveolar surface while making up only ≈ 40% of alveolar cells. Cytoplasm only ≈ 0.1–0.2 µm thick, fused with the capillary endothelium through a shared basement membrane: the blood–gas barrier.'],
    t2:['Type II pneumocyte','Cuboidal cells with lamellar bodies that secrete surfactant (dipalmitoylphosphatidylcholine + SP-A–D), lowering surface tension so small alveoli do not collapse (Laplace: P = 2T/r). They are also the stem cells that regenerate type I cells. Surfactant deficiency → neonatal respiratory distress syndrome (prevent with antenatal steroids).','cell:airway'],
    mac:['Alveolar macrophage','Dust cell that patrols the air space; recycles surfactant (via GM-CSF signalling – defective in pulmonary alveolar proteinosis). "Heart failure cells" are macrophages full of haemosiderin.'],
    cap:['Pulmonary capillary','Red cells spend ≈ 0.75 s here at rest; PO₂ equilibrates within the first ≈ 0.25 s, leaving a large safety margin (perfusion-limited O₂ transfer). In exercise transit time drops to ≈ 0.25 s.'],
    air:['Alveolar gas','Alveolar gas equation: PAO₂ = FiO₂ × (Patm − 47) − PaCO₂/0.8. At sea level breathing air: 0.21 × 713 − 40/0.8 ≈ 100 mmHg.'],
  };
  function drawStatic(){
    C = calc(st.p);
    let s = '';
    // capillary
    const c0 = pt(165, CR), c1 = pt(15, CR);
    s += `<path class="hot" data-id="cap" d="M${c0[0]} ${c0[1]} A${CR} ${CR} 0 0 0 ${c1[0]} ${c1[1]}" stroke="var(--cap)" stroke-width="36" fill="none" stroke-linecap="round"/>`;
    s += `<path id="capP" d="M${c0[0]} ${c0[1]} A${CR} ${CR} 0 0 0 ${c1[0]} ${c1[1]}" stroke="none" fill="none"/>`;
    // alveolus
    s += `<g class="hot" data-id="air"><circle cx="${AC[0]}" cy="${AC[1]}" r="${AR}" fill="var(--lumen)"/></g>`;
    s += `<g class="hot" data-id="t1"><circle cx="${AC[0]}" cy="${AC[1]}" r="${AR}" fill="none" stroke="var(--mem)" stroke-width="5"/></g>`;
    [215, 320].forEach(a => { const [x,y] = pt(a, AR - 6); s += `<g class="hot" data-id="t2" transform="translate(${x} ${y}) rotate(${a+90})"><rect x="-30" y="-6" width="60" height="34" rx="10" fill="var(--cyto)" stroke="var(--mem)" stroke-width="3"/><circle cx="-12" cy="12" r="6" fill="var(--hema-soft)" stroke="var(--hema)"/><circle cx="4" cy="16" r="5" fill="var(--hema-soft)" stroke="var(--hema)"/><circle cx="16" cy="9" r="5" fill="var(--hema-soft)" stroke="var(--hema)"/></g>`; });
    s += `<g class="hot" data-id="mac"><path d="M180 170 q30 -30 60 -5 q25 20 5 45 q-30 25 -60 5 q-25 -20 -5 -45z" fill="var(--cyto-2)" stroke="var(--mem)" stroke-width="2"/><circle cx="210" cy="185" r="10" fill="var(--nuc)"/></g>`;
    s += `<text class="lbl-m" x="168" y="236">macrophage</text>`;
    { const [x,y] = pt(215, AR + 22); s += `<text class="lbl-m" x="${x-10}" y="${y}" text-anchor="end">type II cell</text>`; }
    { const [x,y] = pt(270, AR + 14); s += `<text class="lbl-m" x="${x}" y="${y}" text-anchor="middle">type I cell (0.1–0.2 µm)</text>`; }
    s += `<text class="lbl-h" x="${AC[0]}" y="${AC[1]-20}" text-anchor="middle" dy="56">PAO₂ ${C.pao2.toFixed(0)} mmHg</text><text class="lbl" x="${AC[0]}" y="${AC[1]+60}" text-anchor="middle">PACO₂ ${st.p.paco2} mmHg</text>`;
    s += `<text class="lbl" x="20" y="${AC[1]+CR+52}">← from pulmonary artery · PvO₂ ${C.pv}</text><text class="lbl" x="520" y="${AC[1]+CR+52}" text-anchor="end">to pulmonary vein · PaO₂ ${C.pa.toFixed(0)} →</text>`;
    s += `<g id="lp"></g>`;
    // ODC chart
    const X0 = 590, X1 = 980, Y0 = 40, Y1 = 290;
    const ox = P => X0 + P / 120 * (X1 - X0), oy = S => Y1 - S * (Y1 - Y0);
    s += `<rect x="${X0-50}" y="${Y0-30}" width="${X1-X0+64}" height="${Y1-Y0+70}" rx="12" fill="var(--panel)" stroke="var(--line)"/>`;
    s += `<text class="lbl" x="${X0}" y="${Y0-10}" font-weight="700">Oxyhaemoglobin dissociation curve</text>`;
    [0,20,40,60,80,100,120].forEach(v => s += `<line x1="${ox(v)}" x2="${ox(v)}" y1="${Y0}" y2="${Y1}" stroke="var(--line)"/><text class="lbl-m" x="${ox(v)}" y="${Y1+14}" text-anchor="middle">${v}</text>`);
    [0,0.25,0.5,0.75,1].forEach(v => s += `<line x1="${X0}" x2="${X1}" y1="${oy(v)}" y2="${oy(v)}" stroke="var(--line)"/><text class="lbl-m" x="${X0-6}" y="${oy(v)+3}" text-anchor="end">${v*100}%</text>`);
    s += `<text class="lbl-m" x="${X1}" y="${Y1+28}" text-anchor="end">PO₂ (mmHg)</text>`;
    const ref = P => Math.pow(P, N_HILL) / (Math.pow(P, N_HILL) + Math.pow(26.8, N_HILL));
    let dr = '', dc = '';
    for (let i = 0; i <= 120; i++){ dr += (i ? 'L' : 'M') + ox(i).toFixed(1) + ' ' + oy(ref(i)).toFixed(1); dc += (i ? 'L' : 'M') + ox(i).toFixed(1) + ' ' + oy(C.so2(i)).toFixed(1); }
    s += `<path d="${dr}" stroke="var(--muted)" stroke-dasharray="4 4" fill="none" stroke-width="1.5"/><path d="${dc}" stroke="var(--eosin)" stroke-width="3" fill="none"/>`;
    s += `<line x1="${ox(C.p50)}" x2="${ox(C.p50)}" y1="${oy(0)}" y2="${oy(C.so2(C.p50))}" stroke="var(--hema)" stroke-dasharray="3 3"/><text class="lbl-m" x="${ox(C.p50)+4}" y="${oy(0.08)}">P50 ${C.p50.toFixed(1)}</text>`;
    s += `<circle cx="${ox(Math.min(120,C.pa))}" cy="${oy(C.sa)}" r="7" fill="#d83a3a" stroke="var(--panel)" stroke-width="2"/><text class="lbl" x="${ox(Math.min(120,C.pa))-10}" y="${oy(C.sa)-12}" text-anchor="end" font-weight="700">arterial ${(C.sa*100).toFixed(0)}%</text>`;
    s += `<circle cx="${ox(Math.min(C.pv,C.pa))}" cy="${oy(C.sv)}" r="7" fill="#3b62c9" stroke="var(--panel)" stroke-width="2"/><text class="lbl" x="${ox(Math.min(C.pv,C.pa))+10}" y="${oy(C.sv)+18}" font-weight="700">venous ${(C.sv*100).toFixed(0)}%</text>`;
    // capillary transit chart
    const T0 = 590, T1 = 980, U0 = 380, U1 = 610;
    const tx = t => T0 + t / 0.75 * (T1 - T0), ty = P => U1 - Math.min(150, P) / 150 * (U1 - U0);
    s += `<rect x="${T0-50}" y="${U0-36}" width="${T1-T0+64}" height="${U1-U0+76}" rx="12" fill="var(--panel)" stroke="var(--line)"/>`;
    s += `<text class="lbl" x="${T0}" y="${U0-14}" font-weight="700">Capillary PO₂ during transit</text>`;
    [0,0.25,0.5,0.75].forEach(v => s += `<line x1="${tx(v)}" x2="${tx(v)}" y1="${U0}" y2="${U1}" stroke="var(--line)"/><text class="lbl-m" x="${tx(v)}" y="${U1+14}" text-anchor="middle">${v}</text>`);
    [0,50,100,150].forEach(v => s += `<line x1="${T0}" x2="${T1}" y1="${ty(v)}" y2="${ty(v)}" stroke="var(--line)"/><text class="lbl-m" x="${T0-6}" y="${ty(v)+3}" text-anchor="end">${v}</text>`);
    s += `<text class="lbl-m" x="${T1}" y="${U1+28}" text-anchor="end">time in capillary (s)</text>`;
    const refC = calc({alt:0, fio2:0.21, paco2:40, ph:7.4, temp:37, bpg:5, diff:1, co:1, cohb:0, hbf:false, hb:15});
    let dn = '', dd = '';
    for (let i = 0; i <= 75; i++){ const t = i / 100; dn += (i ? 'L' : 'M') + tx(t).toFixed(1) + ' ' + ty(refC.pc(t)).toFixed(1); dd += (i ? 'L' : 'M') + tx(t).toFixed(1) + ' ' + ty(C.pc(t)).toFixed(1); }
    s += `<path d="${dn}" stroke="var(--muted)" stroke-dasharray="4 4" fill="none" stroke-width="1.5"/><path d="${dd}" stroke="var(--hema)" stroke-width="3" fill="none"/>`;
    s += `<line x1="${tx(C.pao2 ? 0 : 0)}" x2="${T1}" y1="${ty(C.pao2)}" y2="${ty(C.pao2)}" stroke="var(--eosin)" stroke-dasharray="2 3"/><text class="lbl-m" x="${T1-4}" y="${ty(C.pao2)-5}" text-anchor="end">alveolar PO₂</text>`;
    s += `<line x1="${tx(Math.min(0.75,C.transit))}" x2="${tx(Math.min(0.75,C.transit))}" y1="${U0}" y2="${U1}" stroke="var(--bad)" stroke-width="2"/><text class="lbl-m" x="${tx(Math.min(0.75,C.transit))-4}" y="${U0+12}" text-anchor="end">blood leaves at ${C.transit.toFixed(2)} s</text>`;
    svg.innerHTML = s;
    const cp = svg.querySelector('#capP'); st.capL = cp.getTotalLength(); st.capP = cp;
    st.parts = []; st.rbc = [];
    for (let i = 0; i < 7; i++) addRBC(i / 7);
    ro && ro();
  }
  function addRBC(u){ const g = document.createElementNS(NS, 'ellipse'); g.setAttribute('rx', 13); g.setAttribute('ry', 8); g.setAttribute('stroke', '#0003'); svg.querySelector('#lp').appendChild(g); st.rbc.push({el:g, u}); }
  function gas(sp, from, to){ const S = SP[sp], g = document.createElementNS(NS, 'g'); g.innerHTML = `<circle r="9" fill="${S.c}" stroke="#0003"/><text text-anchor="middle" y="3" font-size="7" font-weight="700" fill="#161826" font-family="var(--font-m)">${S.s}</text>`; svg.querySelector('#lp').appendChild(g); st.parts.push({el:g, from, to, age:0, dur:1.4}); }
  const colS = s0 => { const s = Math.max(0, Math.min(1, (s0 - 0.6) / 0.4)); const a = [70,90,200], b = [215,40,50]; return `rgb(${a.map((x,i) => Math.round(x + (b[i]-x)*s)).join(',')})`; };
  let acc = 0, acc2 = 0, last = performance.now(), raf;
  function loop(now){
    const dt = Math.min(0.05, (now - last)/1000) * st.speed; last = now;
    if (st.playing && st.capP){
      st.rbc.forEach(r => { r.u = (r.u + dt / (2.6 / st.p.co)) % 1; const q = st.capP.getPointAtLength(r.u * st.capL); r.el.setAttribute('cx', q.x); r.el.setAttribute('cy', q.y); const P = C.pc(r.u * C.transit); r.el.setAttribute('fill', colS(C.so2(P) / Math.max(0.01, 1 - st.p.cohb))); });
      acc += dt * Math.max(0, C.pao2 - C.pv) / 12; acc2 += dt * 3;
      while (acc > 1){ acc--; const a = 25 + Math.random()*130, f = pt(a, AR - 40 - Math.random()*60), t = pt(a + (Math.random()-0.5)*10, CR); gas('O2', f, t); }
      while (acc2 > 1){ acc2--; const a = 25 + Math.random()*130, t = pt(a, AR - 40 - Math.random()*60), f = pt(a, CR); gas('CO2', f, t); }
      for (let i = st.parts.length - 1; i >= 0; i--){ const p = st.parts[i]; p.age += dt; const u = p.age / p.dur; if (u >= 1){ p.el.remove(); st.parts.splice(i,1); continue; } const x = p.from[0] + (p.to[0]-p.from[0])*u, y = p.from[1] + (p.to[1]-p.from[1])*u; p.el.setAttribute('transform', `translate(${x} ${y})`); p.el.style.opacity = u < .15 ? u/.15 : (u > .8 ? (1-u)/.2 : 1); }
    }
    raf = requestAnimationFrame(loop);
  }
  svg.addEventListener('click', e => { const g = e.target.closest('.hot'); if (!g) return; const [t, d, go] = INFO[g.dataset.id]; api.select({kicker:'Alveolus', title:t, html:`<p>${d}</p>${go ? `<div class="go"><button class="btn" data-go="${go}">Airway epithelial cell →</button></div>` : ''}`}); });
  svg.addEventListener('mousemove', e => { const g = e.target.closest('.hot'); if (!g){ api.tip(null); return; } api.tip(e, INFO[g.dataset.id][0], 'click for detail'); });
  svg.addEventListener('mouseleave', () => api.tip(null));
  let ro = null;
  drawStatic(); raf = requestAnimationFrame(loop);
  return {
    destroy(){ cancelAnimationFrame(raf); wrap.remove(); api.tip(null); },
    setPlaying(v){ st.playing = v; }, setSpeed(v){ st.speed = v; },
    focus(ids){ const k = ids && ids[0]; if (k && INFO[k]) api.select({kicker:'Alveolus', title:INFO[k][0], html:`<p>${INFO[k][1]}</p>`}); },
    controls(el){
      const defs = [['alt','Altitude',0,8848,10,'m'],['fio2','Inspired O₂ (FiO₂)',0.1,1,0.01,''],['paco2','PaCO₂ (ventilation)',20,90,1,'mmHg'],['ph','Blood pH',6.9,7.7,0.01,''],['temp','Temperature',33,42,0.1,'°C'],['bpg','2,3-BPG',2,9,0.1,'mM'],['diff','Barrier thickening (diffusion)',1,6,0.1,'×'],['co','Cardiac output (exercise)',0.5,3,0.05,'× rest'],['cohb','Carboxyhaemoglobin',0,0.6,0.01,''],['hb','Haemoglobin',5,20,0.1,'g/dL']];
      const fmt = (k, v) => k === 'fio2' || k === 'cohb' ? Math.round(v*100) + '%' : (k === 'alt' ? Math.round(v) + ' m' : v + ' ' + (defs.find(d => d[0] === k)[5]));
      el.innerHTML = `<h3>Scenarios</h3><div class="mods" id="lsc">
        <button class="mod" data-kind="state" data-s="normal">Sea level, rest</button><button class="mod" data-kind="state" data-s="ex">Heavy exercise</button><button class="mod" data-kind="state" data-s="everest">Everest summit</button>
        <button class="mod" data-kind="disease" data-s="ipf">Fibrosis + exercise</button><button class="mod" data-kind="disease" data-s="co">CO poisoning</button><button class="mod" data-kind="disease" data-s="opioid">Opioid hypoventilation</button><button class="mod" data-kind="state" data-s="fever">Fever + acidosis</button><button class="mod" data-kind="state" data-s="fetal">Fetal haemoglobin</button></div>
        <div class="moddesc" id="lscd"></div>
        <h3>Variables</h3>${defs.map(([k,l,mn,mx,step]) => `<div class="slider"><label for="l_${k}">${l}</label><output id="l_${k}O">${fmt(k, st.p[k])}</output><input id="l_${k}" type="range" min="${mn}" max="${mx}" step="${step}" value="${st.p[k]}"></div>`).join('')}
        <h3>Output</h3><div class="readout" id="lro"></div>
        <h3>Zoom deeper</h3><button class="btn ghost" data-go="cell:airway">Airway epithelial cell (CFTR, ENaC) →</button>`;
      const sync = () => defs.forEach(([k]) => { el.querySelector('#l_'+k).value = st.p[k]; el.querySelector('#l_'+k+'O').textContent = fmt(k, st.p[k]); });
      defs.forEach(([k]) => el.querySelector('#l_'+k).addEventListener('input', e => { st.p[k] = +e.target.value; el.querySelector('#l_'+k+'O').textContent = fmt(k, st.p[k]); drawStatic(); }));
      const base = {alt:0, fio2:0.21, paco2:40, ph:7.4, temp:37, bpg:5, diff:1, co:1, cohb:0, hbf:false, hb:15};
      const S = {normal:[{}, 'Breathing air at sea level: PAO₂ ≈ 100, arterial saturation ≈ 97%, and the red cell is fully loaded by a third of the way along the capillary.'],
        ex:[{co:3, paco2:36, temp:39, ph:7.32}, 'Cardiac output triples, so transit time falls to ≈ 0.25 s. A healthy barrier still equilibrates. Warm, acidic, CO₂-rich muscle shifts the curve right (Bohr effect), unloading more O₂ where it is needed.'],
        everest:[{alt:8848, paco2:13, ph:7.7, bpg:7}, 'Barometric pressure ≈ 253 mmHg. Extreme hyperventilation drives PaCO₂ to ≈ 13 mmHg, which buys alveolar PO₂ (≈ 35 mmHg). Respiratory alkalosis shifts the curve left, which helps loading; 2,3-BPG rises. Diffusion now limits uptake because the driving gradient is tiny.'],
        ipf:[{diff:4, co:2.5}, 'A thickened barrier (idiopathic pulmonary fibrosis) slows equilibration. At rest the long transit hides the defect; in exercise blood leaves before equilibrating and the patient desaturates. Low DLCO is the hallmark.'],
        co:[{cohb:0.4}, 'CO binds Hb ≈ 240× more avidly than O₂. It cuts carrying capacity and left-shifts the remaining curve, so tissues are starved even though PaO₂ and pulse-oximetry SpO₂ look normal. Treat with 100% or hyperbaric O₂.'],
        opioid:[{paco2:80, ph:7.15}, 'Hypoventilation raises PaCO₂, and by the alveolar gas equation PAO₂ falls (≈ 50 mmHg). The A–a gradient stays normal, which identifies pure hypoventilation. Supplemental O₂ corrects it easily.'],
        fever:[{temp:40, ph:7.25, paco2:50}, 'Right shift (CADET face Right: CO₂, Acid, 2,3-DPG, Exercise, Temperature): P50 rises, so O₂ unloads more readily in tissues.'],
        fetal:[{hbf:true}, 'HbF (α₂γ₂) binds 2,3-BPG poorly → P50 ≈ 19 mmHg, so fetal blood pulls O₂ from maternal blood across the placenta.']};
      el.querySelector('#lsc').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const [v, d] = S[b.dataset.s]; st.p = Object.assign({}, base, v); sync(); drawStatic(); el.querySelectorAll('#lsc button').forEach(x => x.setAttribute('aria-pressed', x === b)); el.querySelector('#lscd').innerHTML = `<div data-kind="${b.dataset.kind}">${d}</div>`; });
      const lro = el.querySelector('#lro');
      ro = () => lro.innerHTML = `<div><small>Alveolar PO₂</small><b>${C.pao2.toFixed(0)}</b> <small>mmHg</small></div><div class="${C.pa<60?'flag':''}"><small>Arterial PO₂</small><b>${C.pa.toFixed(0)}</b> <small>mmHg</small></div><div class="${C.sa<0.9?'flag':''}"><small>True SaO₂</small><b>${(C.sa*100).toFixed(0)}%</b></div><div><small>P50</small><b>${C.p50.toFixed(1)}</b> <small>mmHg</small></div><div class="${C.cao2<15?'flag':''}"><small>O₂ content</small><b>${C.cao2.toFixed(1)}</b> <small>mL/dL</small></div><div><small>O₂ delivery</small><b>${C.do2.toFixed(0)}</b> <small>mL/min</small></div>`;
      ro();
    },
    tour:[
      {text:'One <b>alveolus</b>, ≈ 0.2 mm across, wrapped in a pulmonary capillary. Blood arrives blue (PO₂ 40) and leaves red.',focus:['air']},
      {text:'O₂ crosses the <b>type I cell</b>, basement membrane and endothelium, only ≈ 0.3 µm in total. CO₂ moves the other way.',focus:['t1']},
      {text:'<b>Type II cells</b> secrete surfactant, which keeps small alveoli from collapsing.',focus:['t2']},
      {text:'The bottom graph shows equilibrium is reached in ≈ 0.25 s of a 0.75 s transit. Try <b>Fibrosis + exercise</b> to see that reserve run out.',focus:['cap']},
      {text:'The top graph is the <b>oxyhaemoglobin curve</b>. Its sigmoid shape comes from cooperative binding. Try fever, Everest, CO poisoning and fetal Hb.',focus:[]},
    ]
  };
}
window.LungViews = { mountLung };
})();
