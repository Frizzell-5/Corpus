// Heart: animated frontal section (valves, chamber volumes, conduction wave) synchronised with a Wiggers diagram.
(function(){
const NS = 'http://www.w3.org/2000/svg';
const cosI = (a, b, u) => a + (b - a) * (1 - Math.cos(Math.PI * u)) / 2;
function keyed(keys){ return t => { for (let i = 1; i < keys.length; i++){ if (t <= keys[i][0]){ const [t0,v0] = keys[i-1], [t1,v1] = keys[i]; return cosI(v0, v1, t1 > t0 ? (t - t0)/(t1 - t0) : 1); } } return keys[keys.length-1][1]; }; }
const gauss = (t, m, w, a) => a * Math.exp(-((t - m) ** 2) / (2 * w * w));

function build(p){
  const T = 60 / p.hr, sc = T < 0.8 ? Math.pow(T/0.8, 0.8) : Math.pow(T/0.8, 0.3);
  const tP = 0.09*sc, tA0 = 0.06*sc, tA1 = 0.16*sc, tQ = 0.16*sc, tMC = 0.19*sc, tAO = 0.24*sc, ej = 0.27*sc, tAC = tAO + ej, tMO = tAC + 0.07*sc;
  const EDV = 120 * p.preload * (p.hr > 100 ? 1 - (p.hr - 100) / 350 : 1) * (p.hr < 55 ? 1 + (55 - p.hr) / 120 : 1), mr = p.valve === 'mr', as = p.valve === 'as';
  const ESV = Math.max(18, Math.min(EDV - 12, 50 * p.afterload / p.contract * Math.pow(p.preload, 0.3) * (mr ? 0.6 : 1) * (as ? 1.25 : 1)));
  const SV = EDV - ESV, SVf = mr ? SV * 0.55 : SV;
  const edp = 7 * p.preload * p.preload / Math.pow(p.contract, 0.4) + (as ? 6 : 0);
  const aoDia = 78 * p.afterload * Math.pow(p.hr/75, 0.12) * Math.min(1.1, Math.pow(SVf/70, 0.25));
  const aoSys = aoDia + 42 * (SVf / 70) * Math.sqrt(p.afterload) * (as ? 0.75 : 1);
  const lvPk = aoSys + (as ? 60 : 3);
  const la0 = Math.max(3, edp - 1), vwave = mr ? 32 : 8;
  const lv = keyed([[0, edp - 2], [tA0, edp - 2], [tA1, edp + 1], [tMC, edp + 2], [tAO, aoDia], [tAO + (as ? 0.5 : 0.35)*ej, lvPk], [tAO + 0.8*ej, lvPk * 0.93], [tAC, aoSys * 0.84], [tMO, la0 + vwave*0.6], [tMO + 0.05*sc, Math.max(1, edp - 5)], [T, edp - 2]]);
  const aSt = aoSys * (as ? 0.92 : 0.86);
  const aoK = keyed([[tAO, aoDia], [tAO + (as ? 0.6 : 0.35)*ej, aoSys], [tAC - 0.01, aoSys * (as ? 0.92 : 0.88)], [tAC + 0.004, aoSys * 0.82], [tAC + 0.03*sc, aSt]]);
  const t0 = tAC + 0.03*sc, Tend = T + tAO;
  const ao = t => { if (t >= tAO && t <= t0) return aoK(t); const tt = t < tAO ? t + T : t; return aoDia + (aSt - aoDia) * Math.pow(Math.max(0, (Tend - tt) / (Tend - t0)), 1.4); };
  const la = keyed([[0, la0], [tA0, la0], [tP + 0.03*sc, la0 + 5], [tA1 + 0.02*sc, la0 + 1], [tMC + 0.02*sc, la0 + 3], [tAO + 0.05*sc, la0], [tMO, la0 + vwave], [tMO + 0.09*sc, la0 - 1], [T, la0]]);
  const vol = keyed([[0, EDV*0.87], [tA0, EDV*0.87], [tA1, EDV], [tMC, EDV], [tAO, mr ? EDV - 8 : EDV], [tAO + 0.4*ej, ESV + 0.3*SV], [tAC, ESV], [tMO, ESV], [tMO + 0.16*sc, ESV + 0.78*(EDV*0.87 - ESV)], [T, EDV*0.87]]);
  const ecg = t => gauss(t, tP, 0.018*sc, 0.15) + gauss(t, tQ + 0.006, 0.006, -0.1) + gauss(t, tQ + 0.022, 0.008, 1) + gauss(t, tQ + 0.038, 0.008, -0.25) + gauss(t, tAC - 0.05*sc, 0.035*sc, 0.3);
  const phases = [[0, tA0, 'Diastasis', 'dia'], [tA0, tMC, 'Atrial systole', 'atr'], [tMC, tAO, 'Isovolumetric contraction', 'ivc'], [tAO, tAO + 0.4*ej, 'Rapid ejection', 'rej'], [tAO + 0.4*ej, tAC, 'Reduced ejection', 'red'], [tAC, tMO, 'Isovolumetric relaxation', 'ivr'], [tMO, tMO + 0.16*sc, 'Rapid filling', 'rf'], [tMO + 0.16*sc, T, 'Diastasis', 'dia']];
  return {T, sc, tP, tQ, tMC, tAO, tAC, tMO, EDV, ESV, SV, SVf, edp, aoDia, aoSys, lvPk, lv, ao, la, vol, ecg, phases, CO: SVf * p.hr / 1000, EF: SV / EDV, s3: p.contract < 0.75 || p.preload > 1.3, s4: as || p.afterload > 1.4};
}

function mountHeart(stage, api){
  const st = {p: {hr:75, preload:1, contract:1, afterload:1, valve:'normal'}, t: 0, playing: true, speed: 0.5, hl: null};
  let M = build(st.p);
  const wrap = document.createElement('div'); wrap.className = 'view';
  wrap.innerHTML = `<svg class="diagram" viewBox="0 0 1000 660" role="img" aria-label="Heart with valves and conduction system beside a Wiggers diagram"></svg>`;
  stage.appendChild(wrap);
  const svg = wrap.querySelector('svg');
  const X0 = 470, X1 = 985;
  const P = {y0: 40, y1: 280, max: 200}, V = {y0: 300, y1: 395}, E = {y0: 415, y1: 495}, SND = {y: 518}, PH = {y: 545};
  const tx = t => X0 + (X1 - X0) * t / M.T;
  const py = v => P.y1 - Math.min(P.max, v) / P.max * (P.y1 - P.y0);
  const vy = v => V.y1 - (v - 0) / 170 * (V.y1 - V.y0);
  const ey = v => (E.y0 + E.y1) / 2 + 12 - v * 50;

  const PARTS = {
    sa:['Sinoatrial node','Pacemaker at the junction of the SVC and right atrium, supplied by the SA nodal artery (from the RCA in ≈ 60%). Fires at ≈ 60–100/min.','cell:sanode'],
    av:['Atrioventricular node','In the triangle of Koch. Slow Ca²⁺-dependent conduction delays the impulse ≈ 100 ms (the PR segment) so the ventricles fill before they contract. It also protects the ventricles from fast atrial rhythms.','cell:sanode'],
    his:['Bundle of His & bundle branches','The only electrical connection through the fibrous skeleton. Right and left bundle branches (left splits into anterior and posterior fascicles) run down the septum.'],
    purk:['Purkinje fibres','Fastest conduction in the heart (2–4 m/s), spreading activation from endocardium to epicardium, apex to base.','cell:myocyte'],
    lv:['Left ventricle','Thick wall (≈ 10 mm) pumping against systemic pressure. Watch its volume curve: end-diastolic ≈ 120 mL, end-systolic ≈ 50 mL.','cell:myocyte'],
    rv:['Right ventricle','Thin-walled, crescent-shaped; pumps the same stroke volume against a pulmonary pressure of ≈ 25/10 mmHg.','cell:myocyte'],
    la:['Left atrium','Receives four pulmonary veins. Its pressure trace has a, c and v waves. Enlarged in mitral disease and the usual source of AF-related thrombus (appendage).'],
    ra:['Right atrium','Receives the SVC, IVC and coronary sinus. Jugular venous pulse reflects its pressure.'],
    mitral:['Mitral valve','Two leaflets with chordae tendineae and papillary muscles. Closure contributes to S1.'],
    tricuspid:['Tricuspid valve','Three leaflets; closes with S1.'],
    aortic:['Aortic valve','Three semilunar cusps. Closure makes A2 (part of S2) and the dicrotic notch on the aortic trace.'],
    pulmonic:['Pulmonary valve','Closes slightly after the aortic valve (P2), and later still on inspiration – physiological splitting of S2.'],
    aorta:['Aorta','Elastic recoil (Windkessel) keeps blood flowing in diastole. Pulse pressure = systolic − diastolic.'],
  };
  function draw(){
    let s = `<defs><marker id="arr" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L10 5L0 10z" fill="var(--fg)"/></marker></defs>`;
    s += `<g id="hs"></g>`;
    // Wiggers static frame
    s += `<rect x="${X0}" y="${P.y0}" width="${X1-X0}" height="${PH.y+26-P.y0}" fill="var(--panel)" rx="8" stroke="var(--line)"/>`;
    s += `<g id="band"></g>`;
    [0,40,80,120,160,200].forEach(v => s += `<line x1="${X0}" x2="${X1}" y1="${py(v)}" y2="${py(v)}" stroke="var(--line)"/><text class="lbl-m" x="${X0-6}" y="${py(v)+3}" text-anchor="end">${v}</text>`);
    s += `<text class="lbl-m" x="${X0-6}" y="${P.y0-10}" text-anchor="end">mmHg</text>`;
    [50,100,150].forEach(v => s += `<line x1="${X0}" x2="${X1}" y1="${vy(v)}" y2="${vy(v)}" stroke="var(--line)"/><text class="lbl-m" x="${X0-6}" y="${vy(v)+3}" text-anchor="end">${v}</text>`);
    s += `<text class="lbl-m" x="${X0-6}" y="${V.y0}" text-anchor="end">mL</text>`;
    const path = (f, map) => { let d = ''; for (let i = 0; i <= 300; i++){ const t = M.T * i / 300; d += (i ? 'L' : 'M') + tx(t).toFixed(1) + ' ' + map(f(t)).toFixed(1); } return d; };
    s += `<path d="${path(M.ao, py)}" stroke="#d83a3a" stroke-width="2.5" fill="none"/><path d="${path(M.lv, py)}" stroke="var(--hema)" stroke-width="2.5" fill="none"/><path d="${path(M.la, py)}" stroke="#d99a2b" stroke-width="2.2" fill="none"/>`;
    s += `<path d="${path(M.vol, vy)}" stroke="var(--eosin)" stroke-width="2.5" fill="none"/><path d="${path(M.ecg, ey)}" stroke="var(--ok)" stroke-width="2" fill="none"/>`;
    s += `<text x="${X1-6}" y="${py(M.aoSys)-6}" text-anchor="end" font-size="12" fill="#d83a3a" font-weight="700">Aortic</text><text x="${tx(M.tAO + 0.35*(M.tAC-M.tAO))}" y="${py(M.lvPk)-8}" text-anchor="middle" font-size="12" fill="var(--hema)" font-weight="700">Left ventricle</text><text x="${X1-6}" y="${py(M.la(M.T*0.98))-6}" text-anchor="end" font-size="12" fill="#d99a2b" font-weight="700">Left atrium</text>`;
    s += `<text x="${X1-6}" y="${vy(M.EDV)-6}" text-anchor="end" font-size="12" fill="var(--eosin)" font-weight="700">LV volume</text><text x="${X1-6}" y="${E.y0+6}" text-anchor="end" font-size="12" fill="var(--ok)" font-weight="700">ECG</text>`;
    // ECG labels
    s += `<text class="lbl-m" x="${tx(M.tP)}" y="${ey(0.15)-6}" text-anchor="middle">P</text><text class="lbl-m" x="${tx(M.tQ+0.022)}" y="${ey(1)-4}" text-anchor="middle">QRS</text><text class="lbl-m" x="${tx(M.tAC-0.05*M.sc)}" y="${ey(0.3)-6}" text-anchor="middle">T</text>`;
    // valve events
    [[M.tMC,'MC'],[M.tAO,'AO'],[M.tAC,'AC'],[M.tMO,'MO']].forEach(([t,l]) => s += `<line x1="${tx(t)}" x2="${tx(t)}" y1="${P.y0}" y2="${PH.y}" stroke="var(--muted)" stroke-dasharray="2 4"/><text class="lbl-m" x="${tx(t)}" y="${P.y0+12}" text-anchor="middle">${l}</text>`);
    // heart sounds
    s += `<text class="lbl-m" x="${X0+4}" y="${SND.y+4}">sounds</text>`;
    const snd = (t, l) => { let d = ''; for (let i = 0; i < 14; i++) d += `M${tx(t)+i*2.2} ${SND.y - (i%2?8:-8)*Math.exp(-i/7)} `; return `<path d="${d.replace(/M/g,'L').replace(/^L/,'M')}" stroke="var(--fg)" stroke-width="1.5" fill="none"/><text class="lbl" x="${tx(t)+36}" y="${SND.y+4}" font-weight="700">${l}</text>`; };
    s += snd(M.tMC, 'S1') + snd(M.tAC, 'S2') + (M.s3 ? snd(M.tMO + 0.12*M.sc, 'S3') : '') + (M.s4 ? snd(M.tP + 0.06*M.sc, 'S4') : '');
    if (st.p.valve === 'as') s += `<path d="M${tx(M.tAO)} ${SND.y} ${Array.from({length:30},(_,i) => `L${tx(M.tAO + (M.tAC-M.tAO)*i/30)} ${SND.y + (i%2?-1:1)*7*Math.sin(Math.PI*i/30)}`).join(' ')}" stroke="var(--bad)" fill="none"/><text class="lbl-m" x="${tx((M.tAO+M.tAC)/2)}" y="${SND.y+20}" text-anchor="middle">crescendo–decrescendo murmur</text>`;
    if (st.p.valve === 'mr') s += `<path d="M${tx(M.tMC)} ${SND.y} ${Array.from({length:40},(_,i) => `L${tx(M.tMC + (M.tAC-M.tMC)*i/40)} ${SND.y + (i%2?-1:1)*6}`).join(' ')}" stroke="var(--bad)" fill="none"/><text class="lbl-m" x="${tx((M.tMC+M.tAC)/2)}" y="${SND.y+20}" text-anchor="middle">holosystolic murmur</text>`;
    // phase bar
    const pc = {dia:'#8fb5d9', atr:'#d99a2b', ivc:'#b05a8e', rej:'#d83a3a', red:'#e58a8a', ivr:'#7b6cc7', rf:'#5aa9e6'};
    M.phases.forEach(([a,b,l,k]) => s += `<rect x="${tx(a)}" y="${PH.y}" width="${Math.max(0,tx(b)-tx(a))}" height="18" fill="${pc[k]}" opacity=".8"/>`);
    s += `<text class="lbl-m" x="${X0}" y="${PH.y+36}">Phase:</text><text id="phname" class="lbl" x="${X0+50}" y="${PH.y+36}" font-weight="700"></text>`;
    s += `<line id="cur" x1="0" x2="0" y1="${P.y0}" y2="${PH.y+18}" stroke="var(--fg)" stroke-width="2"/>`;
    s += `<circle id="dl" r="5" fill="var(--hema)"/><circle id="da" r="5" fill="#d83a3a"/><circle id="dv" r="5" fill="var(--eosin)"/>`;
    svg.innerHTML = s;
    st.phaseColors = pc;
  }
  function heartSVG(t){
    const vol = M.vol(t), f = vol / 120;
    const valveOpen = {mitral: t > M.tMO || t < M.tMC, tricuspid: t > M.tMO + 0.01 || t < M.tMC - 0.005, aortic: t > M.tAO && t < M.tAC, pulmonic: t > M.tAO - 0.01 && t < M.tAC + 0.015};
    const act = x => t >= x;
    const sa = act(0.02*M.sc) && t < 0.06*M.sc, atr = t > 0.02*M.sc && t < M.tQ, avn = t > 0.08*M.sc && t < M.tQ, his = t >= M.tQ - 0.005 && t < M.tQ + 0.03, purk = t >= M.tQ + 0.01 && t < M.tQ + 0.05, vdep = t >= M.tQ + 0.02 && t < M.tAC - 0.03*M.sc;
    const lvRy = 92 * (0.72 + 0.28*f), lvRx = 70 * (0.78 + 0.22*f), rvR = 0.78 + 0.22*f;
    const atrF = 1 - 0.12*Math.max(0, Math.sin(Math.PI * Math.min(1, Math.max(0, (t - 0.06*M.sc)/(0.1*M.sc)))));
    const wall = d => d ? 'var(--eosin)' : 'var(--mem)';
    let s = '';
    // great vessels
    s += `<path class="hot" data-id="aorta" d="M320 300 C318 220 300 120 270 95 C240 70 200 75 205 110" stroke="#d83a3a" stroke-width="34" fill="none" opacity=".9"/><path d="M262 92 C300 60 360 70 380 120 L392 250" stroke="#d83a3a" stroke-width="30" fill="none" opacity=".9"/>`;
    s += `<path d="M195 320 C190 250 230 190 300 175" stroke="#5c6fd0" stroke-width="26" fill="none" opacity=".9"/>`;
    s += `<path d="M110 60 L118 190" stroke="#3a5fc8" stroke-width="30" fill="none"/><path d="M118 330 L112 560" stroke="#3a5fc8" stroke-width="30" fill="none"/>`;
    s += `<text class="lbl-m" x="70" y="58">SVC</text><text class="lbl-m" x="70" y="560">IVC</text><text class="lbl-m" x="400" y="245">aorta</text><text class="lbl-m" x="312" y="168">pulm. trunk</text>`;
    // atria
    s += `<g class="hot" data-id="ra"><ellipse cx="128" cy="255" rx="${58*atrF}" ry="${68*atrF}" fill="#7b8fd6" stroke="${wall(atr)}" stroke-width="7"/></g>`;
    s += `<g class="hot" data-id="la"><ellipse cx="300" cy="225" rx="${62*atrF}" ry="${46*atrF}" fill="#e07a7a" stroke="${wall(atr)}" stroke-width="7"/></g>`;
    // ventricles
    s += `<g class="hot" data-id="rv"><path d="M${150-60*rvR} 340 Q${140-70*rvR} ${430+40*rvR} 230 ${470+50*rvR} L232 340 Z" fill="#7b8fd6" stroke="${wall(vdep)}" stroke-width="9" stroke-linejoin="round"/></g>`;
    s += `<g class="hot" data-id="lv"><ellipse cx="300" cy="${330+lvRy}" rx="${lvRx}" ry="${lvRy}" fill="#e07a7a" stroke="${wall(vdep)}" stroke-width="16"/></g>`;
    s += `<text class="lbl" x="128" y="259" text-anchor="middle" font-weight="700" pointer-events="none">RA</text><text class="lbl" x="300" y="229" text-anchor="middle" font-weight="700" pointer-events="none">LA</text><text class="lbl" x="180" y="420" text-anchor="middle" font-weight="700" pointer-events="none">RV</text><text class="lbl" x="300" y="${336+lvRy}" text-anchor="middle" font-weight="700" pointer-events="none">LV</text>`;
    // valves
    const valve = (id, x, y, open, rot) => { const a = open ? 70 : 0; return `<g class="hot" data-id="${id}" transform="translate(${x} ${y}) rotate(${rot})"><rect x="-26" y="-10" width="52" height="20" fill="transparent"/><line x1="-22" y1="0" x2="${-22 + 20*Math.cos(a*Math.PI/180)}" y2="${20*Math.sin(a*Math.PI/180)}" stroke="var(--fg)" stroke-width="5" stroke-linecap="round"/><line x1="22" y1="0" x2="${22 - 20*Math.cos(a*Math.PI/180)}" y2="${20*Math.sin(a*Math.PI/180)}" stroke="var(--fg)" stroke-width="5" stroke-linecap="round"/></g>`; };
    s += valve('tricuspid', 150, 330, valveOpen.tricuspid, 0) + valve('mitral', 282, 296, valveOpen.mitral, 0) + valve('aortic', 328, 300, valveOpen.aortic, 180) + valve('pulmonic', 196, 316, valveOpen.pulmonic, 180);
    // flow arrows
    if (valveOpen.mitral) s += `<line x1="282" y1="270" x2="290" y2="340" stroke="var(--fg)" stroke-width="2.5" marker-end="url(#arr)" opacity=".7"/>`;
    if (valveOpen.tricuspid) s += `<line x1="140" y1="300" x2="150" y2="365" stroke="var(--fg)" stroke-width="2.5" marker-end="url(#arr)" opacity=".7"/>`;
    if (valveOpen.aortic) s += `<line x1="326" y1="340" x2="322" y2="250" stroke="var(--fg)" stroke-width="2.5" marker-end="url(#arr)" opacity=".7"/>`;
    if (valveOpen.pulmonic) s += `<line x1="200" y1="350" x2="198" y2="270" stroke="var(--fg)" stroke-width="2.5" marker-end="url(#arr)" opacity=".7"/>`;
    if (st.p.valve === 'mr' && t > M.tMC && t < M.tAC) s += `<line x1="282" y1="330" x2="290" y2="250" stroke="var(--bad)" stroke-width="3" marker-end="url(#arr)"/>`;
    // conduction system
    const glow = on => on ? 'var(--warn)' : 'var(--muted)';
    s += `<g class="hot" data-id="sa"><circle cx="112" cy="196" r="${sa?11:8}" fill="${glow(sa)}" stroke="var(--fg)" stroke-width="1.5"/></g>`;
    s += `<path d="M112 196 Q170 240 210 330 M112 196 Q220 190 300 210" stroke="${glow(atr)}" stroke-width="2" fill="none" stroke-dasharray="4 4" opacity=".9"/>`;
    s += `<g class="hot" data-id="av"><circle cx="212" cy="334" r="${avn?10:7}" fill="${glow(avn)}" stroke="var(--fg)" stroke-width="1.5"/></g>`;
    s += `<g class="hot" data-id="his"><path d="M212 334 L230 370 L224 500 M230 370 L250 400 Q262 470 270 530" stroke="${glow(his)}" stroke-width="5" fill="none" stroke-linecap="round"/></g>`;
    s += `<g class="hot" data-id="purk"><path d="M224 500 Q160 520 110 440 M270 530 Q320 590 370 470 M262 470 Q300 520 350 430" stroke="${glow(purk)}" stroke-width="3" fill="none"/></g>`;
    const L = (x, y, t, a = 'start') => `<text class="lbl-m" x="${x}" y="${y}" text-anchor="${a}" fill="var(--fg)" paint-order="stroke" stroke="var(--bg)" stroke-width="3" pointer-events="none">${t}</text>`;
    s += L(64, 186, 'SA node', 'end') + L(204, 368, 'AV node', 'end') + L(330, 600, 'Purkinje fibres');
    return s;
  }
  let last = performance.now(), raf;
  function loop(now){
    const dt = Math.min(0.05, (now - last)/1000); last = now;
    if (st.playing) st.t = (st.t + dt * st.speed) % M.T;
    const t = st.t;
    svg.querySelector('#hs').innerHTML = heartSVG(t);
    const x = tx(t);
    const c = svg.querySelector('#cur'); c.setAttribute('x1', x); c.setAttribute('x2', x);
    svg.querySelector('#dl').setAttribute('cx', x); svg.querySelector('#dl').setAttribute('cy', py(M.lv(t)));
    svg.querySelector('#da').setAttribute('cx', x); svg.querySelector('#da').setAttribute('cy', py(M.ao(t)));
    svg.querySelector('#dv').setAttribute('cx', x); svg.querySelector('#dv').setAttribute('cy', vy(M.vol(t)));
    const ph = M.phases.find(([a,b]) => t >= a && t < b) || M.phases[0];
    svg.querySelector('#phname').textContent = ph[2];
    pvDot && pvDot(M.vol(t), M.lv(t));
    raf = requestAnimationFrame(loop);
  }
  svg.addEventListener('pointerdown', e => { const g = e.target.closest('.hot'); if (!g) return; const p = PARTS[g.dataset.id]; if (!p) return; api.select({kicker:'Heart', title:p[0], html:`<p>${p[1]}</p>${p[2] ? `<div class="go"><button class="btn" data-go="${p[2]}">Zoom into the cell →</button></div>` : ''}`}); });
  svg.addEventListener('mousemove', e => { const g = e.target.closest('.hot'); if (!g){ api.tip(null); return; } const p = PARTS[g.dataset.id]; if (p) api.tip(e, p[0], 'click for detail'); });
  svg.addEventListener('mouseleave', () => api.tip(null));
  let pvDot = null;
  draw(); raf = requestAnimationFrame(loop);

  function setBand(key){
    const b = svg.querySelector('#band'); b.innerHTML = '';
    if (!key) return;
    M.phases.filter(p => p[3] === key).forEach(([a,bb]) => b.innerHTML += `<rect x="${tx(a)}" y="${P.y0}" width="${tx(bb)-tx(a)}" height="${PH.y+18-P.y0}" fill="var(--hema)" opacity=".12"/>`);
  }
  return {
    destroy(){ cancelAnimationFrame(raf); wrap.remove(); api.tip(null); },
    setPlaying(v){ st.playing = v; }, setSpeed(v){ st.speed = v * 0.5; },
    focus(ids){ const k = ids && ids[0]; setBand(k && k.startsWith('ph:') ? k.slice(3) : null); if (k && PARTS[k]) api.select({kicker:'Heart', title:PARTS[k][0], html:`<p>${PARTS[k][1]}</p>${PARTS[k][2] ? `<div class="go"><button class="btn" data-go="${PARTS[k][2]}">Zoom into the cell →</button></div>` : ''}`}); },
    controls(el){
      const sl = (id, label, min, max, step, val, fmt) => `<div class="slider"><label for="${id}">${label}</label><output id="${id}O">${fmt(val)}</output><input id="${id}" type="range" min="${min}" max="${max}" step="${step}" value="${val}"></div>`;
      const F = {hr: v => v + ' /min', preload: v => '×' + (+v).toFixed(2), contract: v => '×' + (+v).toFixed(2), afterload: v => '×' + (+v).toFixed(2)};
      el.innerHTML = `<h3>Zoom deeper</h3><div class="go" style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn" data-go="cell:myocyte">Ventricular myocyte →</button><button class="btn ghost" data-go="cell:sanode">SA node cell →</button></div>
        <h3>Haemodynamics</h3>${sl('hr','Heart rate',40,180,1,st.p.hr,F.hr)}${sl('preload','Preload (venous return)',0.7,1.5,0.01,st.p.preload,F.preload)}${sl('contract','Contractility (inotropy)',0.4,1.6,0.01,st.p.contract,F.contract)}${sl('afterload','Afterload (arterial resistance)',0.7,1.6,0.01,st.p.afterload,F.afterload)}
        <h3>Valve disease</h3><div class="mods" id="vd"><button class="mod" data-kind="state" data-v="normal" aria-pressed="true">Normal valves</button><button class="mod" data-kind="disease" data-v="as" aria-pressed="false">Aortic stenosis</button><button class="mod" data-kind="disease" data-v="mr" aria-pressed="false">Mitral regurgitation</button></div>
        <div class="moddesc" id="vdd"></div>
        <h3>Pressure–volume loop</h3><svg id="pv" viewBox="0 0 340 200" style="width:100%;height:auto;display:block"></svg>
        <h3>Output</h3><div class="readout" id="hro"></div>`;
      const ro = el.querySelector('#hro'), pv = el.querySelector('#pv');
      const upd = () => {
        M = build(st.p); draw();
        ro.innerHTML = `<div><small>Stroke volume (forward)</small><b>${M.SVf.toFixed(0)}</b> <small>mL</small></div><div class="${M.EF<0.5?'flag':''}"><small>Ejection fraction</small><b>${(M.EF*100).toFixed(0)}%</b></div><div class="${M.CO<4?'flag':''}"><small>Cardiac output</small><b>${M.CO.toFixed(1)}</b> <small>L/min</small></div><div><small>Aortic pressure</small><b>${M.aoSys.toFixed(0)}/${M.aoDia.toFixed(0)}</b></div><div class="${M.edp>15?'flag':''}"><small>LV end-diastolic P</small><b>${M.edp.toFixed(0)}</b> <small>mmHg</small></div><div><small>EDV / ESV</small><b>${M.EDV.toFixed(0)}/${M.ESV.toFixed(0)}</b></div>`;
        const X = v => 30 + v / 180 * 300, Y = p => 185 - Math.min(220, p) / 220 * 175;
        let d = ''; for (let i = 0; i <= 200; i++){ const t = M.T * i / 200; d += (i ? 'L' : 'M') + X(M.vol(t)).toFixed(1) + ' ' + Y(M.lv(t)).toFixed(1); }
        pv.innerHTML = `<line x1="30" x2="330" y1="185" y2="185" stroke="var(--line)"/><line x1="30" x2="30" y1="10" y2="185" stroke="var(--line)"/>
          ${[0,50,100,150].map(v => `<text class="lbl-m" x="${X(v)}" y="198" text-anchor="middle" font-size="9">${v}</text>`).join('')}${[0,100,200].map(p => `<text class="lbl-m" x="26" y="${Y(p)+3}" text-anchor="end" font-size="9">${p}</text>`).join('')}
          <text class="lbl-m" x="330" y="178" text-anchor="end" font-size="9">LV volume (mL)</text><text class="lbl-m" x="34" y="16" font-size="9">LV pressure</text>
          <path d="${d}Z" fill="var(--hema)" fill-opacity=".12" stroke="var(--hema)" stroke-width="2"/><circle id="pvd" r="5" fill="var(--eosin)"/><text class="lbl-m" x="${(X(M.EDV)+X(M.ESV))/2}" y="${Y(M.lvPk)-8}" text-anchor="middle" font-size="10">stroke work = loop area</text>`;
        const dot = pv.querySelector('#pvd'); pvDot = (v, p) => { dot.setAttribute('cx', X(v)); dot.setAttribute('cy', Y(p)); };
      };
      ['hr','preload','contract','afterload'].forEach(k => el.querySelector('#'+k).addEventListener('input', e => { st.p[k] = +e.target.value; el.querySelector('#'+k+'O').textContent = F[k](st.p[k]); upd(); }));
      const VD = {normal:['state',''], as:['disease','Aortic stenosis: a large LV–aortic gradient in systole, slow-rising small-volume pulse (pulsus parvus et tardus), ejection murmur, soft A2, and S4 from a stiff hypertrophied LV. Symptoms (angina, syncope, heart failure) mean valve replacement.'], mr:['disease','Mitral regurgitation: no true isovolumetric contraction (blood leaks back into the LA at once), a giant LA v-wave, holosystolic murmur radiating to the axilla, and reduced forward stroke volume despite a high total EF.']};
      el.querySelector('#vd').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; st.p.valve = b.dataset.v; el.querySelectorAll('#vd button').forEach(x => x.setAttribute('aria-pressed', x === b)); el.querySelector('#vdd').innerHTML = VD[b.dataset.v][1] ? `<div data-kind="disease">${VD[b.dataset.v][1]}</div>` : ''; upd(); });
      upd();
    },
    tour:[
      {text:'One heartbeat, slowed down. Left: the heart with its valves and conduction system. Right: the <b>Wiggers diagram</b>, with pressures, LV volume, ECG and heart sounds on one time axis.',focus:[]},
      {text:'The <b>SA node</b> fires, a P wave sweeps the atria, and <b>atrial systole</b> tops up the ventricles (the "atrial kick", ≈ 15–20% of filling).',focus:['ph:atr']},
      {text:'The impulse pauses in the <b>AV node</b>, then races down the His–Purkinje system: the QRS complex.',focus:['av']},
      {text:'The ventricle contracts and LV pressure exceeds LA pressure, so the mitral valve closes (<b>S1</b>). All valves are shut: <b>isovolumetric contraction</b>.',focus:['ph:ivc']},
      {text:'When LV pressure passes aortic pressure (≈ 80 mmHg), the aortic valve opens and <b>ejection</b> begins. Volume falls from ≈ 120 to ≈ 50 mL.',focus:['ph:rej']},
      {text:'The aortic valve slams shut (<b>S2</b>, dicrotic notch). LV pressure falls with every valve closed: <b>isovolumetric relaxation</b>.',focus:['ph:ivr']},
      {text:'The mitral valve opens and the ventricle fills fast, then slowly (diastasis). Try the sliders: preload, contractility and afterload reshape the PV loop.',focus:['ph:rf']},
    ]
  };
}
window.HeartViews = { mountHeart };
})();
