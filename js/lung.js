// Lung: alveolus with gas exchange, oxyhaemoglobin dissociation curve and capillary transit (diffusion vs perfusion limitation).
(function(){
const NS = 'http://www.w3.org/2000/svg';
const N_HILL = 2.7;
// Teaching model. Barometric pressure: West's empirical fit (J Appl Physiol 1996), which matches the measured
// ≈ 253 mmHg on Everest. Alveolar gas equation in its full form. Mixed venous O₂ from the Fick principle
// (VO₂ = CO × (CaO₂ − CvO₂)), solved iteratively because the capillary starts at the venous PO₂.
// Shunt mixes mixed-venous blood into end-capillary blood by O₂ content (the shunt equation).
function calc(p){
  const hkm = p.alt / 1000;
  const patm = Math.exp(6.63268 - 0.1112 * hkm - 0.00149 * hkm * hkm);
  const pio2 = p.fio2 * (patm - 47);
  const R = 0.8;
  const pao2 = Math.max(0, pio2 - p.paco2 * (p.fio2 + (1 - p.fio2) / R));
  const transit = 0.75 / p.co;
  let p50 = (p.hbf ? 19 : 26.8) * Math.pow(10, 0.48*(7.4 - p.ph) + 0.024*(p.temp - 37) + 0.06*Math.log10(p.paco2/40)) * (1 + 0.065*(p.bpg - 5));
  p50 *= (1 - 0.6 * p.cohb);
  const so2 = P => (1 - p.cohb) * Math.pow(Math.max(0, P), N_HILL) / (Math.pow(Math.max(0, P), N_HILL) + Math.pow(p50, N_HILL));
  const content = P => 1.34 * p.hb * so2(P) + 0.003 * P;
  const pOf = C => { let lo = 0, hi = 700; for (let i = 0; i < 50; i++){ const m = (lo + hi) / 2; content(m) < C ? lo = m : hi = m; } return (lo + hi) / 2; };
  // O₂ consumption rises with exercise (cardiac output above rest); 250 mL/min at rest
  const vo2 = 250 * (p.co > 1 ? 1 + 3.5 * (p.co - 1) : 1);
  const qt = 5 * p.co;                        // L/min
  const tau = 0.07 * p.diff * (1 + Math.max(0, 60 - pao2) / 60);
  let pv = 40, pcEnd = pao2, ca = 0, cv = 0, pa = 0;
  for (let it = 0; it < 40; it++){
    const pv0 = Math.min(pv, pao2);
    pcEnd = pao2 - (pao2 - pv0) * Math.exp(-transit / tau);
    const cc = content(pcEnd);
    const cvNow = content(pv0);
    ca = (1 - p.shunt) * cc + p.shunt * cvNow;
    pa = pOf(ca);
    cv = Math.max(0.5, ca - vo2 / (qt * 10));
    pv = 0.5 * pv + 0.5 * pOf(cv);
  }
  const pvF = Math.min(pv, pao2);
  const pc = t => pao2 - (pao2 - pvF) * Math.exp(-t / tau);
  const sa = so2(pa), sv = so2(pvF);
  const cao2 = ca;
  const do2 = qt * cao2 * 10;
  const spo2 = Math.min(1, sa + p.cohb * 0.98);   // pulse oximeters read COHb as oxyhaemoglobin
  return {patm, pio2, pao2, pv: pvF, transit, tau, pc, pa, p50, so2, sa, sv, cao2, cvo2: cv, do2, vo2, spo2, aa: pao2 - pa, avd: cao2 - cv, er: (cao2 - cv) / cao2};
}
function mountLung(stage, api){
  const st = {p:{alt:0, fio2:0.21, paco2:40, ph:7.4, temp:37, bpg:5, diff:1, co:1, cohb:0, hbf:false, hb:15, shunt:0.03}, playing:true, speed:1, parts:[], rbc:[]};
  let C = calc(st.p);
  const wrap = document.createElement('div'); wrap.className = 'view';
  wrap.innerHTML = `<svg class="diagram" viewBox="0 0 1000 660" role="img" aria-label="Alveolus with gas exchange, oxyhaemoglobin dissociation curve and capillary transit graph"></svg>`;
  stage.appendChild(wrap);
  const svg = wrap.querySelector('svg');
  const AC = [265, 260], AR = 180, CR = 204;
  const pt = (deg, r) => [AC[0] + r*Math.cos(deg*Math.PI/180), AC[1] + r*Math.sin(deg*Math.PI/180)];
  const INFO = {
    t1:['Type I pneumocyte','Covers ≈ 95% of the alveolar surface while making up only about a third of alveolar epithelial cells (type II cells are the other two-thirds). Cytoplasm only ≈ 0.1–0.2 µm thick, fused with the capillary endothelium through a shared basement membrane: the blood–gas barrier.'],
    t2:['Type II pneumocyte','Cuboidal cells with lamellar bodies that secrete surfactant (dipalmitoylphosphatidylcholine + SP-A–D), lowering surface tension so small alveoli do not collapse (Laplace: P = 2T/r). They are also the stem cells that regenerate type I cells. Surfactant deficiency → neonatal respiratory distress syndrome (prevent with antenatal steroids).'],
    mac:['Alveolar macrophage','Dust cell that patrols the air space; recycles surfactant (via GM-CSF signalling – defective in pulmonary alveolar proteinosis). "Heart failure cells" are macrophages full of haemosiderin.'],
    cap:['Pulmonary capillary','Red cells spend ≈ 0.75 s here at rest; PO₂ equilibrates within the first ≈ 0.25 s, leaving a large safety margin (perfusion-limited O₂ transfer). In exercise transit time drops to ≈ 0.25 s.'],
    air:['Alveolar gas','Alveolar gas equation: PAO₂ = FiO₂ × (Patm − 47) − PaCO₂ × [FiO₂ + (1 − FiO₂)/R], with R ≈ 0.8. At sea level breathing air this is close to the bedside form 0.21 × 713 − 40/0.8 ≈ 100 mmHg; on 100% O₂ the correction term disappears (PAO₂ = 713 − PaCO₂).'],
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
    s += `<text class="lbl" x="20" y="${AC[1]+CR+52}">← from pulmonary artery · PvO₂ ${C.pv.toFixed(0)}</text><text class="lbl" x="520" y="${AC[1]+CR+52}" text-anchor="end">to pulmonary vein · PaO₂ ${C.pa.toFixed(0)} →</text>`;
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
    const refC = calc({alt:0, fio2:0.21, paco2:40, ph:7.4, temp:37, bpg:5, diff:1, co:1, cohb:0, hbf:false, hb:15, shunt:0.03});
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
      acc += dt * Math.min(10, Math.max(0, C.pao2 - C.pv) / 12); acc2 += dt * 3;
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
      const defs = [['alt','Altitude',0,8848,10,'m'],['fio2','Inspired O₂ (FiO₂)',0.1,1,0.01,''],['paco2','PaCO₂ (ventilation)',20,90,1,'mmHg'],['ph','Blood pH',6.9,7.7,0.01,''],['temp','Temperature',33,42,0.1,'°C'],['bpg','2,3-BPG',2,9,0.1,'mM'],['diff','Barrier thickening (diffusion)',1,6,0.1,'×'],['co','Cardiac output (exercise)',0.5,3,0.05,'× rest'],['cohb','Carboxyhaemoglobin',0,0.6,0.01,''],['hb','Haemoglobin',5,20,0.1,'g/dL'],['shunt','Right-to-left shunt',0,0.5,0.01,'']];
      const fmt = (k, v) => k === 'fio2' || k === 'cohb' || k === 'shunt' ? Math.round(v*100) + '%' : (k === 'alt' ? Math.round(v) + ' m' : v + ' ' + (defs.find(d => d[0] === k)[5]));
      el.innerHTML = `<h3>Scenarios</h3><div class="mods" id="lsc">
        <button class="mod" data-kind="state" data-s="normal">Sea level, rest</button><button class="mod" data-kind="state" data-s="ex">Heavy exercise</button><button class="mod" data-kind="state" data-s="everest">Everest summit</button>
        <button class="mod" data-kind="disease" data-s="ipf">Fibrosis + exercise</button><button class="mod" data-kind="disease" data-s="co">CO poisoning</button><button class="mod" data-kind="disease" data-s="opioid">Opioid hypoventilation</button><button class="mod" data-kind="state" data-s="fever">Fever + acidosis</button><button class="mod" data-kind="state" data-s="fetal">Fetal haemoglobin</button><button class="mod" data-kind="disease" data-s="ards">ARDS / pneumonia (shunt)</button><button class="mod" data-kind="disease" data-s="ardso2">ARDS on 100% O₂</button><button class="mod" data-kind="disease" data-s="anaemia">Anaemia</button></div>
        <div class="moddesc" id="lscd"></div>
        <h3>Variables</h3>${defs.map(([k,l,mn,mx,step]) => `<div class="slider"><label for="l_${k}">${l}</label><output id="l_${k}O">${fmt(k, st.p[k])}</output><input id="l_${k}" type="range" min="${mn}" max="${mx}" step="${step}" value="${st.p[k]}"></div>`).join('')}
        <h3>Output</h3><div class="readout" id="lro"></div>
        <p class="empty" style="margin-top:10px">Model notes: barometric pressure from West’s fit to field measurements; full alveolar gas equation (R = 0.8); Hill curve (n = 2.7, P50 26.8 mmHg) shifted by pH, temperature, CO₂ and 2,3-BPG; mixed venous O₂ solved from the Fick principle with VO₂ 250 mL/min at rest; a 3% physiological shunt (bronchial and Thebesian veins) is included by default.</p>
        <h3>Zoom out</h3><button class="btn ghost" data-go="st:acinus">← Pulmonary acinus</button>`;
      const sync = () => defs.forEach(([k]) => { el.querySelector('#l_'+k).value = st.p[k]; el.querySelector('#l_'+k+'O').textContent = fmt(k, st.p[k]); });
      defs.forEach(([k]) => el.querySelector('#l_'+k).addEventListener('input', e => { st.p[k] = +e.target.value; el.querySelector('#l_'+k+'O').textContent = fmt(k, st.p[k]); drawStatic(); }));
      const base = {alt:0, fio2:0.21, paco2:40, ph:7.4, temp:37, bpg:5, diff:1, co:1, cohb:0, hbf:false, hb:15, shunt:0.03};
      const S = {normal:[{}, 'Breathing air at sea level: PAO₂ ≈ 100, arterial saturation ≈ 97%, and the red cell is fully loaded by a third of the way along the capillary.'],
        ex:[{co:3, paco2:36, temp:39, ph:7.32}, 'Cardiac output triples, so transit time falls to ≈ 0.25 s. A healthy barrier still equilibrates. Warm, acidic, CO₂-rich muscle shifts the curve right (Bohr effect), unloading more O₂ where it is needed.'],
        everest:[{alt:8848, paco2:13.3, ph:7.53, bpg:7}, 'Barometric pressure ≈ 253 mmHg (higher than the standard atmosphere predicts, because Everest is near the equator). Arterial samples taken at 8400 m (Grocott et al., NEJM 2009) showed PaCO₂ ≈ 13 mmHg, PaO₂ ≈ 25 mmHg and pH ≈ 7.53. Hyperventilation is what keeps alveolar PO₂ above ≈ 30 mmHg. The left shift from respiratory alkalosis helps loading, and 2,3-BPG rises. The alveolar–capillary gradient is now tiny and blood sits on the steep part of the curve, so any rise in cardiac output (exercise) makes O₂ transfer diffusion-limited. Raise cardiac output to see it.'],
        ipf:[{diff:4, co:2.5}, 'A thickened barrier (idiopathic pulmonary fibrosis) slows equilibration. At rest the long transit hides the defect; in exercise blood leaves before equilibrating and the patient desaturates. Low DLCO is the hallmark.'],
        co:[{cohb:0.4}, 'CO binds Hb ≈ 240× more avidly than O₂. It cuts carrying capacity and left-shifts the remaining curve, so tissues are starved even though PaO₂ and pulse-oximetry SpO₂ look normal. Treat with 100% or hyperbaric O₂.'],
        opioid:[{paco2:80, ph:7.15}, 'Hypoventilation raises PaCO₂, and by the alveolar gas equation PAO₂ falls (≈ 55 mmHg). The A–a gradient stays normal, which identifies pure hypoventilation. Supplemental O₂ corrects it easily.'],
        fever:[{temp:40, ph:7.25, paco2:50}, 'Right shift (CADET face Right: CO₂, Acid, 2,3-DPG, Exercise, Temperature): P50 rises, so O₂ unloads more readily in tissues.'],
        fetal:[{hbf:true}, 'HbF (α₂γ₂) binds 2,3-BPG poorly → P50 ≈ 19 mmHg, so fetal blood pulls O₂ from maternal blood across the placenta.'],
        ards:[{shunt:0.35, paco2:36}, 'Flooded or collapsed alveoli are perfused but not ventilated: a right-to-left shunt of ≈ 35%. Mixed venous blood passes straight into the arteries, so PaO₂ falls and the A–a gradient widens greatly.'],
        ardso2:[{shunt:0.35, paco2:36, fio2:1}, 'Same shunt on 100% O₂. Alveolar PO₂ rises to ≈ 670 mmHg, but shunted blood never meets it and blood that does is already almost fully saturated, so PaO₂ barely improves. Refractory hypoxaemia is the signature of shunt; PEEP and prone positioning recruit alveoli to reduce it.'],
        anaemia:[{hb:7}, 'Hb 7 g/dL: PaO₂ and SaO₂ stay normal, because they measure pressure and percentage, not amount. O₂ content and delivery fall by half, so tissues extract more and mixed venous PO₂ drops.']};
      el.querySelector('#lsc').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const [v, d] = S[b.dataset.s]; st.p = Object.assign({}, base, v); sync(); drawStatic(); el.querySelectorAll('#lsc button').forEach(x => x.setAttribute('aria-pressed', x === b)); el.querySelector('#lscd').innerHTML = `<div data-kind="${b.dataset.kind}">${d}</div>`; });
      const lro = el.querySelector('#lro');
      ro = () => lro.innerHTML = `<div><small>Barometric P</small><b>${C.patm.toFixed(0)}</b> <small>mmHg</small></div><div><small>Alveolar PO₂</small><b>${C.pao2.toFixed(0)}</b> <small>mmHg</small></div><div class="${C.pa<60?'flag':''}"><small>Arterial PO₂</small><b>${C.pa.toFixed(0)}</b> <small>mmHg</small></div><div class="${C.aa>20?'flag':''}"><small>A–a gradient</small><b>${C.aa.toFixed(0)}</b> <small>mmHg</small></div><div class="${C.sa<0.9?'flag':''}"><small>True SaO₂</small><b>${(C.sa*100).toFixed(0)}%</b></div><div class="${st.p.cohb>0.05?'flag':''}"><small>Pulse-oximeter SpO₂</small><b>${(C.spo2*100).toFixed(0)}%</b></div><div><small>P50</small><b>${C.p50.toFixed(1)}</b> <small>mmHg</small></div><div class="${C.cao2<15?'flag':''}"><small>CaO₂</small><b>${C.cao2.toFixed(1)}</b> <small>mL/dL</small></div><div><small>Mixed venous PO₂ / SvO₂</small><b>${C.pv.toFixed(0)}</b> <small>mmHg · ${(C.sv*100).toFixed(0)}%</small></div><div><small>a–v̄ O₂ difference</small><b>${C.avd.toFixed(1)}</b> <small>mL/dL</small></div><div><small>O₂ delivery / uptake</small><b>${C.do2.toFixed(0)}</b> <small>/ ${C.vo2.toFixed(0)} mL/min</small></div><div class="${C.er>0.5?'flag':''}"><small>O₂ extraction</small><b>${(C.er*100).toFixed(0)}%</b></div>`;
      ro();
    },
    tour: TOURS.lung
  };
}
window.LungViews = { mountLung };
})();
