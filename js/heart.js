// Heart: animated frontal section (valves, chamber volumes, conduction wave) synchronised with a Wiggers diagram.
(function(){
const NS = 'http://www.w3.org/2000/svg';
const cosI = (a, b, u) => a + (b - a) * (1 - Math.cos(Math.PI * u)) / 2;
function keyed(keys){ return t => { for (let i = 1; i < keys.length; i++){ if (t <= keys[i][0]){ const [t0,v0] = keys[i-1], [t1,v1] = keys[i]; return cosI(v0, v1, t1 > t0 ? (t - t0)/(t1 - t0) : 1); } } return keys[keys.length-1][1]; }; }
const gauss = (t, m, w, a) => a * Math.exp(-((t - m) ** 2) / (2 * w * w));

function build(p){
  const T = 60 / p.hr, sc = T < 0.8 ? Math.pow(T/0.8, 0.8) : Math.pow(T/0.8, 0.3);
  const tP = 0.09*sc, tA0 = 0.06*sc, tA1 = 0.16*sc, tQ = 0.16*sc, tMC = 0.19*sc, tAO = 0.24*sc, ej = 0.27*sc, tAC = tAO + ej, tMO = tAC + 0.07*sc;
  const mr = p.valve === 'mr', as = p.valve === 'as';
  // chronic MR is a volume overload: the LV dilates (eccentric hypertrophy) to keep forward output up
  const EDV = 120 * p.preload * (p.hr > 100 ? 1 - (p.hr - 100) / 350 : 1) * (p.hr < 55 ? 1 + (55 - p.hr) / 120 : 1) * (mr ? 1.3 : 1);
  // Time-varying elastance coupling (Suga & Sagawa; Sunagawa): the end-systolic point lies on the ESPVR,
  // Pes = Ees·(ESV − V0), and on the arterial line, Pes = Ea·SV. Ees = contractility, Ea ≈ SVR × HR = afterload.
  const V0 = 10;
  const Ees = 2.52 * p.contract * Math.pow(p.hr / 75, 0.15) * (as ? 1.15 : 1);   // force–frequency (Bowditch) effect; AS: concentric hypertrophy raises Ees
  const Ea = 1.44 * p.afterload * (p.hr / 75);
  const edp = 7 * p.preload * p.preload / Math.pow(p.contract, 0.4) + (as ? 6 : 0) + (mr ? 3 : 0);
  let EaEff, ESV, SV, SVf, Pes, map, pp, aoSys, aoDia;
  const aorta = sv => { map = Ea * sv / 1.09; pp = 42 * (sv / 70) * Math.sqrt(p.afterload) * (as ? 0.75 : 1); aoSys = map + 2 * pp / 3; aoDia = Math.max(20, map - pp / 3); };
  if (as){
    // Aortic stenosis: the valve gradient is flow-dependent and vanishes as ejection ends, so the end-systolic
    // point still sits on the ESPVR at the aortic closure pressure. Solve that fixed point.
    Pes = 100;
    for (let i = 0; i < 30; i++){ ESV = Math.max(15, Math.min(EDV - 8, V0 + Pes / Ees)); SV = EDV - ESV; aorta(SV); Pes = aoSys * 0.92; }
    SVf = SV; EaEff = Pes / SV;
  } else {
    // Aortic pressure: MAP = forward CO × SVR (Ea·SV ≈ R·CO, Pes ≈ 1.09 × MAP); pulse pressure ∝ SV / arterial compliance
    EaEff = Ea * (mr ? 0.65 : 1);                                         // MR: low-impedance leak into the LA
    ESV = Math.max(15, Math.min(EDV - 8, (EaEff * EDV + Ees * V0) / (EaEff + Ees)));
    SV = EDV - ESV; SVf = mr ? SV * 0.6 : SV;                            // MR: regurgitant fraction 40%
    Pes = Ees * (ESV - V0);
    aorta(SVf);
  }
  const lvPk = as ? aoSys + 50 * Math.sqrt(p.contract) * (SV / 70) : Math.max(aoSys + 3, Pes + 4);
  const la0 = Math.max(3, edp - 1), vwave = mr ? 32 : 8;
  const lv = keyed([[0, edp - 2], [tA0, edp - 2], [tA1, edp + 1], [tMC, edp + 2], [tAO, aoDia], [tAO + (as ? 0.5 : 0.35)*ej, lvPk], [tAO + 0.8*ej, as ? Math.max(Pes, lvPk * 0.88) : lvPk * 0.93], [tAC, Pes], [tMO, la0 + vwave*0.6], [tMO + 0.05*sc, Math.max(1, edp - 5)], [T, edp - 2]]);
  const aSt = aoSys * (as ? 0.92 : 0.86);
  const aoK = keyed([[tAO, aoDia], [tAO + (as ? 0.6 : 0.35)*ej, aoSys], [tAC - 0.01, aoSys * (as ? 0.92 : 0.88)], [tAC + 0.004, aoSys * 0.82], [tAC + 0.03*sc, aSt]]);
  const t0 = tAC + 0.03*sc, Tend = T + tAO;
  const ao = t => { if (t >= tAO && t <= t0) return aoK(t); const tt = t < tAO ? t + T : t; return aoDia + (aSt - aoDia) * Math.pow(Math.max(0, (Tend - tt) / (Tend - t0)), 1.4); };
  const la = keyed([[0, la0], [tA0, la0], [tP + 0.03*sc, la0 + 5], [tA1 + 0.02*sc, la0 + 1], [tMC + 0.02*sc, la0 + 3], [tAO + 0.05*sc, la0], [tMO, la0 + vwave], [tMO + 0.09*sc, la0 - 1], [T, la0]]);
  const vol = keyed([[0, EDV*0.87], [tA0, EDV*0.87], [tA1, EDV], [tMC, EDV], [tAO, mr ? EDV - 8 : EDV], [tAO + 0.4*ej, ESV + 0.3*SV], [tAC, ESV], [tMO, ESV], [tMO + 0.16*sc, ESV + 0.78*(EDV*0.87 - ESV)], [T, EDV*0.87]]);
  const ecg = t => gauss(t, tP, 0.018*sc, 0.15) + gauss(t, tQ + 0.006, 0.006, -0.1) + gauss(t, tQ + 0.022, 0.008, 1) + gauss(t, tQ + 0.038, 0.008, -0.25) + gauss(t, tAC - 0.05*sc, 0.035*sc, 0.3);
  const phases = [[0, tA0, 'Diastasis', 'dia'], [tA0, tMC, 'Atrial systole', 'atr'], [tMC, tAO, 'Isovolumetric contraction', 'ivc'], [tAO, tAO + 0.4*ej, 'Rapid ejection', 'rej'], [tAO + 0.4*ej, tAC, 'Reduced ejection', 'red'], [tAC, tMO, 'Isovolumetric relaxation', 'ivr'], [tMO, tMO + 0.16*sc, 'Rapid filling', 'rf'], [tMO + 0.16*sc, T, 'Diastasis', 'dia']];
  return {T, sc, tP, tQ, tMC, tAO, tAC, tMO, EDV, ESV, SV, SVf, edp, V0, Ees, Ea, EaEff, Pes, aoDia, aoSys, lvPk, lv, ao, la, vol, ecg, phases, CO: SVf * p.hr / 1000, EF: SV / EDV, s3: p.contract < 0.75 || p.preload > 1.3 || mr, s4: as || p.afterload > 1.4};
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
    sa:['Sinoatrial node','Pacemaker at the junction of the SVC and right atrium, supplied by the SA nodal artery (from the RCA in ≈ 60%). Fires at ≈ 60–100/min.','st:heartwall'],
    av:['Atrioventricular node','In the triangle of Koch. Slow Ca²⁺-dependent conduction delays the impulse ≈ 100 ms (the PR segment) so the ventricles fill before they contract. It also protects the ventricles from fast atrial rhythms.','st:heartwall'],
    his:['Bundle of His & bundle branches','The only electrical connection through the fibrous skeleton. Right and left bundle branches (left splits into anterior and posterior fascicles) run down the septum.'],
    purk:['Purkinje fibres','Fastest conduction in the heart (2–4 m/s), spreading activation from endocardium to epicardium, apex to base.','st:heartwall'],
    lv:['Left ventricle','Thick wall (≈ 10 mm) pumping against systemic pressure. Watch its volume curve: end-diastolic ≈ 120 mL, end-systolic ≈ 50 mL.','st:heartwall'],
    rv:['Right ventricle','Thin-walled, crescent-shaped; pumps the same stroke volume against a pulmonary pressure of ≈ 25/10 mmHg.','st:heartwall'],
    la:['Left atrium','Receives four pulmonary veins. Its pressure trace has a, c and v waves. Enlarged in mitral disease and the usual source of AF-related thrombus (appendage).'],
    ra:['Right atrium','Receives the SVC, IVC and coronary sinus. Jugular venous pulse reflects its pressure.'],
    mitral:['Mitral valve','Two leaflets with chordae tendineae and papillary muscles. Closure contributes to S1.'],
    tricuspid:['Tricuspid valve','Three leaflets; closes with S1.'],
    aortic:['Aortic valve','Three semilunar cusps. Closure makes A2 (part of S2) and the dicrotic notch on the aortic trace.'],
    pulmonic:['Pulmonary valve','Closes slightly after the aortic valve (P2), and later still on inspiration – physiological splitting of S2.'],
    pa:['Pulmonary trunk','Carries oxygen-poor blood from the right ventricle to the lungs at low pressure (≈ 25/10 mmHg). It splits into right and left pulmonary arteries under the aortic arch.'],
    pveins:['Pulmonary veins','Four veins bringing oxygen-rich blood from the lungs into the left atrium. Atrial fibrillation often starts from muscle sleeves around their openings, the target of catheter ablation.'],
    vc:['Superior & inferior venae cavae','Return oxygen-poor blood from the upper and lower body to the right atrium. Neither has a functional valve at its opening (the IVC has only a rudimentary Eustachian valve), so right atrial pressure is transmitted straight back into the veins: the basis of the jugular venous pulse.'],
    septum:['Interventricular septum','Thick muscular wall between the ventricles that carries the bundle branches. A defect here (VSD) lets blood shunt left to right.','st:heartwall'],
    aorta:['Aorta','Elastic recoil (Windkessel) keeps blood flowing in diastole. Pulse pressure = systolic − diastolic.'],
  };
  function draw(){
    let s = `<defs><marker id="arr" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L10 5L0 10z" fill="var(--fg)"/></marker><marker id="harr" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="3.2" markerHeight="3.2" orient="auto"><path d="M0 0L10 5L0 10z" fill="context-stroke"/></marker>${FX.commonDefs()}<radialGradient id="hMyo" cx=".42" cy=".4" r=".75"><stop offset="0" stop-color="#d7676c"/><stop offset=".6" stop-color="#b44650"/><stop offset="1" stop-color="#7d2532"/></radialGradient><radialGradient id="hBlueB" cx=".4" cy=".35" r=".8"><stop offset="0" stop-color="#8fa0e6"/><stop offset="1" stop-color="#4c5fb8"/></radialGradient><radialGradient id="hRedB" cx=".4" cy=".35" r=".8"><stop offset="0" stop-color="#f07b80"/><stop offset="1" stop-color="#b8323d"/></radialGradient></defs>`;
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
  // smooth closed/open curve through points (Catmull-Rom)
  const sm = (pts, closed = true) => { const n = pts.length, Q = i => pts[closed ? (i + n) % n : Math.max(0, Math.min(n - 1, i))]; let d = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
    for (let i = 0; i < (closed ? n : n - 1); i++){ const p0 = Q(i - 1), p1 = Q(i), p2 = Q(i + 1), p3 = Q(i + 2); d += `C${(p1[0] + (p2[0] - p0[0]) / 6).toFixed(1)} ${(p1[1] + (p2[1] - p0[1]) / 6).toFixed(1)} ${(p2[0] - (p3[0] - p1[0]) / 6).toFixed(1)} ${(p2[1] - (p3[1] - p1[1]) / 6).toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`; } return d + (closed ? 'Z' : ''); };
  const scaleAbout = (pts, c, k) => pts.map(([x, y]) => [c[0] + (x - c[0]) * k, c[1] + (y - c[1]) * k]);
  const vessel = (d, w, c1, c2, extra = '') => `<path d="${d}" stroke="${c2}" stroke-width="${w + 5}" fill="none" stroke-linecap="round" ${extra}/><path d="${d}" stroke="${c1}" stroke-width="${w}" fill="none" stroke-linecap="round" ${extra}/><path d="${d}" stroke="#fff" stroke-opacity=".18" stroke-width="${w * .28}" fill="none" stroke-linecap="round" transform="translate(-${w * .18} -${w * .12})" ${extra}/>`;
  const HEART = [[104,182],[70,236],[58,300],[78,366],[112,430],[170,500],[250,560],[330,598],[372,592],[414,540],[440,450],[438,350],[424,272],[398,212],[346,180],[280,186],[214,196],[160,176]];
  const RV0 = [[132,368],[188,352],[236,356],[256,404],[268,468],[262,516],[226,508],[178,470],[140,420]];
  const LV0 = [[296,312],[336,306],[372,336],[386,400],[384,470],[366,528],[342,556],[318,540],[302,476],[290,404]];
  function heartSVG(t){
    const vol = M.vol(t), f = vol / 120;
    const valveOpen = {mitral: t > M.tMO || t < M.tMC, tricuspid: t > M.tMO + 0.01 || t < M.tMC - 0.005, aortic: t > M.tAO && t < M.tAC, pulmonic: t > M.tAO - 0.01 && t < M.tAC + 0.015};
    const sa = t >= 0.02*M.sc && t < 0.06*M.sc, atr = t > 0.02*M.sc && t < M.tQ, avn = t > 0.08*M.sc && t < M.tQ, his = t >= M.tQ - 0.005 && t < M.tQ + 0.03, purk = t >= M.tQ + 0.01 && t < M.tQ + 0.05, vdep = t >= M.tQ + 0.02 && t < M.tAC - 0.03*M.sc;
    const atrF = 1 - 0.13*Math.max(0, Math.sin(Math.PI * Math.min(1, Math.max(0, (t - 0.06*M.sc)/(0.1*M.sc)))));
    const vK = 0.62 + 0.38 * Math.min(1.25, f);           // ventricular cavity size follows LV volume
    const hK = 0.975 + 0.025 * Math.min(1.2, f);          // whole heart squeezes a little in systole
    let s = '';
    // vessels behind the heart: descending aorta, pulmonary veins, right pulmonary artery
    s += vessel('M392 96 C410 130 412 200 404 300', 26, '#c8373f', '#8e2028', 'opacity=".55"');
    s += `<g class="hot" data-id="pveins">${vessel('M448 196 C430 200 410 206 392 214', 16, '#d9545c', '#9b2c35')}${vessel('M448 252 C430 250 412 248 396 246', 16, '#d9545c', '#9b2c35')}</g>`;
    s += `<g class="hot" data-id="vc">${vessel('M118 30 L120 214', 32, '#5a6fc6', '#2f3f86')}${vessel('M104 330 C100 420 98 520 100 612', 34, '#5a6fc6', '#2f3f86')}</g>`;
    // heart body (myocardium)
    s += `<g transform="translate(250 390) scale(${hK.toFixed(3)}) translate(-250 -390)">`;
    s += `<path d="${sm(HEART)}" fill="url(#hMyo)" stroke="#5e1a24" stroke-width="2.5" filter="url(#fx-soft)"/>`;
    s += `<g class="hot" data-id="septum"><path d="M252 352 C276 420 296 500 330 586 L350 586 C320 500 300 420 290 340Z" fill="#0000"/></g>`;
    // atria
    const RA = scaleAbout([[92,214],[120,198],[160,214],[186,262],[184,320],[160,346],[118,350],[86,320],[76,264]], [130,275], atrF);
    const LA = scaleAbout([[268,214],[312,196],[364,200],[398,222],[400,252],[372,272],[318,280],[280,270],[262,244]], [330,238], atrF);
    s += `<g class="hot" data-id="ra"><path d="${sm(RA)}" fill="url(#hBlueB)" stroke="${atr ? 'var(--warn)' : '#4b2030'}" stroke-width="${atr ? 3 : 1.5}"/></g>`;
    s += `<g class="hot" data-id="la"><path d="${sm(LA)}" fill="url(#hRedB)" stroke="${atr ? 'var(--warn)' : '#4b2030'}" stroke-width="${atr ? 3 : 1.5}"/></g>`;
    // ventricles + outflow tracts
    const RV = scaleAbout(RV0, [200, 430], vK), LV = scaleAbout(LV0, [338, 430], vK);
    s += `<g class="hot" data-id="rv"><path d="M206 356 C204 320 210 270 214 228 L246 228 C244 270 246 320 242 360Z" fill="url(#hBlueB)"/><path d="${sm(RV)}" fill="url(#hBlueB)" stroke="#4b2030" stroke-width="1.5"/></g>`;
    s += `<g class="hot" data-id="lv"><path d="M278 258 C282 280 290 300 300 322 L328 312 C316 292 306 276 302 256Z" fill="url(#hRedB)"/><path d="${sm(LV)}" fill="url(#hRedB)" stroke="#4b2030" stroke-width="1.5"/></g>`;
    // trabeculae & papillary muscles, chordae tendineae
    s += `<g pointer-events="none" opacity=".9"><path d="M186 470 q10 -14 22 -6" stroke="#8e2f3a" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M330 520 q-6 -20 6 -30" stroke="#8e2f3a" stroke-width="9" fill="none" stroke-linecap="round"/><path d="M372 478 q-12 -14 -2 -30" stroke="#8e2f3a" stroke-width="9" fill="none" stroke-linecap="round"/>`;
    s += `<path d="M150 352 L194 464 M182 352 L198 462 M300 296 L334 492 M336 294 L372 450" stroke="#f3e6d8" stroke-width="1.2" opacity=".75"/></g>`;
    // vessels in front: SVC, IVC, aorta, pulmonary trunk
    s += `<g class="hot" data-id="aorta">${vessel('M290 262 C284 200 268 140 280 100 C292 64 340 50 372 64 C392 74 396 92 392 100', 30, '#d43d45', '#8e2028')}${vessel('M300 66 L292 24 M330 54 L330 18 M358 58 L368 22', 10, '#d43d45', '#8e2028')}</g>`;
    s += `<g class="hot" data-id="pa">${vessel('M230 222 C228 180 236 150 262 132 C290 116 322 120 352 130 C372 136 392 140 420 142', 28, '#5f74d0', '#34428f')}</g>`;
    s += `</g>`;
    // valves: two leaflets hinged at the annulus; open = swung downstream
    const valve = (id, cx, cy, w, rot, open, dir) => { const a = open ? 72 * dir : 0, L = w * .5 - 2;
      const leaf = side => { const hx = side * w / 2, ang = (side < 0 ? 0 : 180) + (side < 0 ? a : -a); const ex = hx + Math.cos(ang * Math.PI / 180) * L, ey = Math.sin(ang * Math.PI / 180) * L; return `<path d="M${hx.toFixed(1)} 0 Q${((hx + ex) / 2 + 3 * side * (open ? -1 : 0)).toFixed(1)} ${(ey / 2 + (open ? 0 : 5 * dir)).toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}" stroke="#fbf3e8" stroke-width="5" stroke-linecap="round" fill="none"/><path d="M${hx.toFixed(1)} 0 Q${((hx + ex) / 2).toFixed(1)} ${(ey / 2).toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}" stroke="#3a2232" stroke-width="1.2" fill="none"/>`; };
      return `<g class="hot" data-id="${id}" transform="translate(${cx} ${cy}) rotate(${rot})"><rect x="${-w / 2 - 6}" y="-14" width="${w + 12}" height="28" fill="#0000"/><line x1="${-w / 2 - 4}" y1="0" x2="${-w / 2 + 2}" y2="0" stroke="#f3dcc0" stroke-width="7" stroke-linecap="round"/><line x1="${w / 2 - 2}" y1="0" x2="${w / 2 + 4}" y2="0" stroke="#f3dcc0" stroke-width="7" stroke-linecap="round"/>${leaf(-1)}${leaf(1)}</g>`; };
    s += valve('tricuspid', 165, 350, 64, 4, valveOpen.tricuspid, 1) + valve('mitral', 318, 292, 56, -10, valveOpen.mitral, 1) + valve('aortic', 290, 258, 34, 8, valveOpen.aortic, -1) + valve('pulmonic', 230, 226, 34, 0, valveOpen.pulmonic, -1);
    // flow arrows through open valves
    const arrow = (d, c) => `<path d="${d}" stroke="${c}" stroke-width="5" fill="none" stroke-linecap="round" marker-end="url(#harr)" opacity=".9"/>`;
    if (valveOpen.tricuspid) s += arrow('M150 300 C156 330 162 370 172 404', '#e8eeff');
    if (valveOpen.mitral) s += arrow('M330 246 C326 290 330 330 338 372', '#ffe9e9');
    if (valveOpen.aortic) s += arrow('M316 330 C300 300 292 260 286 200', '#ffe9e9');
    if (valveOpen.pulmonic) s += arrow('M226 330 C228 290 228 250 230 186', '#e8eeff');
    if (st.p.valve === 'mr' && t > M.tMC && t < M.tAC) s += arrow('M328 330 C326 300 322 270 318 236', 'var(--bad)');
    if (st.p.valve === 'as' && valveOpen.aortic) s += `<circle cx="290" cy="244" r="14" fill="none" stroke="var(--warn)" stroke-width="3" stroke-dasharray="3 3"/>`;
    // conduction system (glows while it is active)
    const glow = on => on ? '#ffd23f' : '#c9a227';
    const gf = on => on ? 'filter="url(#fx-glow)"' : 'opacity=".75"';
    s += `<path d="M120 200 Q170 250 232 344 M120 200 Q220 196 300 214" stroke="${glow(atr)}" stroke-width="${atr ? 3 : 2}" fill="none" stroke-dasharray="5 4" ${gf(atr)}/>`;
    s += `<g class="hot" data-id="sa"><circle cx="120" cy="200" r="${sa ? 12 : 8}" fill="${glow(sa)}" stroke="#5e3a00" stroke-width="1.5" ${gf(sa)}/></g>`;
    s += `<g class="hot" data-id="av"><circle cx="234" cy="346" r="${avn ? 10 : 7}" fill="${glow(avn)}" stroke="#5e3a00" stroke-width="1.5" ${gf(avn)}/></g>`;
    s += `<g class="hot" data-id="his"><path d="M234 346 L262 392 M262 392 C272 450 292 520 330 576 M262 392 C256 440 240 480 224 498 L176 456" stroke="${glow(his || purk)}" stroke-width="${his ? 6 : 4}" fill="none" stroke-linecap="round" ${gf(his)}/></g>`;
    s += `<g class="hot" data-id="purk"><path d="M330 576 C380 560 410 500 418 420 M330 576 C360 540 380 500 392 452 M176 456 C140 420 104 380 90 340 M224 498 C196 480 160 470 128 440" stroke="${glow(purk || vdep)}" stroke-width="${purk ? 3.5 : 2.4}" fill="none" stroke-linecap="round" ${gf(purk)}/></g>`;
    // labels
    const C = (x, y, txt) => `<text x="${x}" y="${y}" text-anchor="middle" font-weight="800" font-size="16" fill="#fff" stroke="#0007" stroke-width="3" paint-order="stroke" pointer-events="none" font-family="var(--font-d)">${txt}</text>`;
    s += C(128, 282, 'RA') + C(338, 244, 'LA') + C(206, 440, 'RV') + C(340, 440, 'LV');
    const L = (x, y, txt, a = 'start') => `<text class="lbl-m" x="${x}" y="${y}" text-anchor="${a}" fill="var(--fg)" paint-order="stroke" stroke="var(--bg)" stroke-width="3" pointer-events="none">${txt}</text>`;
    s += L(140, 26, 'SVC') + L(124, 612, 'IVC') + L(232, 20, 'aorta', 'end') + L(446, 168, 'pulm. trunk', 'end') + L(446, 280, 'pulm. veins', 'end');
    s += L(102, 196, 'SA node', 'end') + L(226, 368, 'AV node', 'end') + L(392, 612, 'Purkinje fibres', 'end');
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
  svg.addEventListener('pointerdown', e => { const g = e.target.closest('.hot'); if (!g) return; const p = PARTS[g.dataset.id]; if (!p) return; api.select({kicker:'Heart', title:p[0], html:`<p>${p[1]}</p>${p[2] ? `<div class="go"><button class="btn" data-go="${p[2]}">Zoom into the heart wall →</button></div>` : ''}`}); });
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
    focus(ids){ const k = ids && ids[0]; setBand(k && k.startsWith('ph:') ? k.slice(3) : null); if (k && PARTS[k]) api.select({kicker:'Heart', title:PARTS[k][0], html:`<p>${PARTS[k][1]}</p>${PARTS[k][2] ? `<div class="go"><button class="btn" data-go="${PARTS[k][2]}">Zoom into the heart wall →</button></div>` : ''}`}); },
    controls(el){
      const sl = (id, label, min, max, step, val, fmt) => `<div class="slider"><label for="${id}">${label}</label><output id="${id}O">${fmt(val)}</output><input id="${id}" type="range" min="${min}" max="${max}" step="${step}" value="${val}"></div>`;
      const F = {hr: v => v + ' /min', preload: v => '×' + (+v).toFixed(2), contract: v => '×' + (+v).toFixed(2), afterload: v => '×' + (+v).toFixed(2)};
      el.innerHTML = `<h3>Zoom deeper</h3><div class="go" style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn" data-go="st:heartwall">Heart wall & conduction tissue →</button></div>
        <h3>Haemodynamics</h3>${sl('hr','Heart rate',40,180,1,st.p.hr,F.hr)}${sl('preload','Preload (venous return)',0.7,1.5,0.01,st.p.preload,F.preload)}${sl('contract','Contractility (inotropy)',0.4,1.6,0.01,st.p.contract,F.contract)}${sl('afterload','Afterload (arterial resistance)',0.7,1.6,0.01,st.p.afterload,F.afterload)}
        <h3>Valve disease</h3><div class="mods" id="vd"><button class="mod" data-kind="state" data-v="normal" aria-pressed="true">Normal valves</button><button class="mod" data-kind="disease" data-v="as" aria-pressed="false">Aortic stenosis</button><button class="mod" data-kind="disease" data-v="mr" aria-pressed="false">Mitral regurgitation</button></div>
        <div class="moddesc" id="vdd"></div>
        <h3>Pressure–volume loop</h3><svg id="pv" viewBox="0 0 340 200" style="width:100%;height:auto;display:block"></svg>
        <h3>Output</h3><div class="readout" id="hro"></div>
        <p class="empty" style="margin-top:10px">Teaching model. Dashed lines on the PV loop: the end-systolic pressure–volume relationship (ESPVR, slope Ees = contractility, V₀ ≈ 10 mL) and the exponential end-diastolic relationship (EDPVR, compliance). The arterial elastance Ea = end-systolic pressure / stroke volume stands for afterload; Ea/Ees near 0.5–1 is efficient coupling.</p>`;
      const ro = el.querySelector('#hro'), pv = el.querySelector('#pv');
      const upd = () => {
        M = build(st.p); draw();
        const V0 = M.V0, Pes = M.Pes, Ees = M.Ees, Ea = M.EaEff;
        const kD = 0.028, Ad = Math.max(0.05, M.edp) / (Math.exp(kD * (M.EDV - V0)) - 1);
        const map = M.aoDia + (M.aoSys - M.aoDia) / 3;
        let area = 0; { const N = 400; let px = M.vol(0), pp = M.lv(0); for (let i = 1; i <= N; i++){ const t = M.T * i / N, x = M.vol(t), y = M.lv(t); area += (px * y - x * pp) / 2; px = x; pp = y; } area = Math.abs(area); }
        const sw = area * 1.333e-4;   // mmHg·mL → J
        const grad = st.p.valve === 'as' ? M.lvPk - M.aoSys : 0;
        ro.innerHTML = `<div><small>Stroke volume (forward)</small><b>${M.SVf.toFixed(0)}</b> <small>mL${st.p.valve === 'mr' ? ` · total ${M.SV.toFixed(0)}` : ''}</small></div><div class="${M.EF<0.5?'flag':''}"><small>Ejection fraction</small><b>${(M.EF*100).toFixed(0)}%</b></div><div class="${M.CO<4?'flag':''}"><small>Cardiac output (forward)</small><b>${M.CO.toFixed(1)}</b> <small>L/min</small></div><div><small>Aortic pressure</small><b>${M.aoSys.toFixed(0)}/${M.aoDia.toFixed(0)}</b> <small>MAP ${map.toFixed(0)}</small></div><div class="${M.edp>15?'flag':''}"><small>LV end-diastolic P</small><b>${M.edp.toFixed(0)}</b> <small>mmHg</small></div><div><small>EDV / ESV</small><b>${M.EDV.toFixed(0)}/${M.ESV.toFixed(0)}</b> <small>mL</small></div><div><small>Ees (contractility)</small><b>${Ees.toFixed(2)}</b> <small>mmHg/mL</small></div><div><small>Ea (afterload)</small><b>${Ea.toFixed(2)}</b> <small>mmHg/mL</small></div><div class="${Ea/Ees>1.3?'flag':''}"><small>Coupling Ea/Ees</small><b>${(Ea/Ees).toFixed(2)}</b></div><div><small>Stroke work</small><b>${sw.toFixed(2)}</b> <small>J/beat</small></div><div><small>SVR (relative)</small><b>${(map / Math.max(0.5, M.CO) / (93 / 5.25)).toFixed(2)}</b> <small>× normal</small></div>${grad ? `<div class="flag"><small>Peak LV–aortic gradient</small><b>${grad.toFixed(0)}</b> <small>mmHg</small></div>` : ''}`;
        const X = v => 30 + v / 200 * 300, Y = p => 185 - Math.min(220, p) / 220 * 175;
        let d = ''; for (let i = 0; i <= 200; i++){ const t = M.T * i / 200; d += (i ? 'L' : 'M') + X(M.vol(t)).toFixed(1) + ' ' + Y(M.lv(t)).toFixed(1); }
        const vMaxE = Math.min(200, M.ESV + 60); const es = `M${X(V0)} ${Y(0)} L${X(vMaxE)} ${Y(Ees * (vMaxE - V0))}`;
        let ed = ''; for (let v = V0; v <= Math.min(200, M.EDV + 35); v += 2){ ed += (v === V0 ? 'M' : 'L') + X(v).toFixed(1) + ' ' + Y(Ad * (Math.exp(kD * (v - V0)) - 1)).toFixed(1); }
        const ea = `M${X(M.EDV)} ${Y(0)} L${X(M.ESV)} ${Y(Pes)}`;
        pv.innerHTML = `<line x1="30" x2="330" y1="185" y2="185" stroke="var(--line)"/><line x1="30" x2="30" y1="10" y2="185" stroke="var(--line)"/>
          ${[0,50,100,150,200].map(v => `<text class="lbl-m" x="${X(v)}" y="198" text-anchor="middle" font-size="9">${v}</text>`).join('')}${[0,100,200].map(p => `<text class="lbl-m" x="26" y="${Y(p)+3}" text-anchor="end" font-size="9">${p}</text>`).join('')}
          <text class="lbl-m" x="330" y="178" text-anchor="end" font-size="9">LV volume (mL)</text><text class="lbl-m" x="34" y="16" font-size="9">LV pressure</text>
          <path d="${es}" stroke="var(--eosin)" stroke-width="1.5" stroke-dasharray="5 4" fill="none"/><text class="lbl-m" x="${X(vMaxE) - 4}" y="${Math.max(18, Y(Ees * (vMaxE - V0))) + 2}" text-anchor="end" font-size="9" fill="var(--eosin)">ESPVR</text>
          <path d="${ed}" stroke="var(--muted)" stroke-width="1.5" stroke-dasharray="5 4" fill="none"/><text class="lbl-m" x="${X(Math.min(200, M.EDV + 35))}" y="${Y(Ad * (Math.exp(kD * (Math.min(200, M.EDV + 35) - V0)) - 1)) - 14}" text-anchor="end" font-size="9">EDPVR</text>
          <path d="${ea}" stroke="#d99a2b" stroke-width="1.2" stroke-dasharray="2 3" fill="none"/><text class="lbl-m" x="${X(M.EDV) - 2}" y="180" text-anchor="end" font-size="9" fill="#d99a2b">Ea</text>
          <path d="${d}Z" fill="var(--hema)" fill-opacity=".12" stroke="var(--hema)" stroke-width="2"/><circle id="pvd" r="5" fill="var(--eosin)"/><text class="lbl-m" x="${(X(M.EDV)+X(M.ESV))/2}" y="${Y(M.lvPk)-8}" text-anchor="middle" font-size="10">stroke work = loop area</text>`;
        const dot = pv.querySelector('#pvd'); pvDot = (v, p) => { dot.setAttribute('cx', X(v)); dot.setAttribute('cy', Y(p)); };
      };
      ['hr','preload','contract','afterload'].forEach(k => el.querySelector('#'+k).addEventListener('input', e => { st.p[k] = +e.target.value; el.querySelector('#'+k+'O').textContent = F[k](st.p[k]); upd(); }));
      const VD = {normal:['state',''], as:['disease','Aortic stenosis: a large LV–aortic gradient in systole (severe when the mean gradient is ≥ 40 mmHg), slow-rising small-volume pulse (pulsus parvus et tardus), ejection murmur, soft A2, and S4 from a stiff, concentrically hypertrophied LV with a raised end-diastolic pressure. The gradient depends on flow: lower contractility and it shrinks even though the valve is just as narrow (low-flow, low-gradient AS). Symptoms (angina, syncope, heart failure) mean valve replacement.'], mr:['disease','Chronic mitral regurgitation (regurgitant fraction 40% here): no true isovolumetric contraction (blood leaks back into the LA at once), a giant LA v-wave, holosystolic murmur radiating to the axilla, and an S3 from the large early-diastolic inflow. The LV dilates (volume overload, eccentric hypertrophy), so total stroke volume and EF rise while forward stroke volume falls. Because the LA is a low-pressure outlet, a "normal" EF of 60% already signals LV dysfunction in MR.']};
      el.querySelector('#vd').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; st.p.valve = b.dataset.v; el.querySelectorAll('#vd button').forEach(x => x.setAttribute('aria-pressed', x === b)); el.querySelector('#vdd').innerHTML = VD[b.dataset.v][1] ? `<div data-kind="disease">${VD[b.dataset.v][1]}</div>` : ''; upd(); });
      upd();
    },
    tour: TOURS.heart
  };
}
window.HeartViews = { mountHeart };
})();
