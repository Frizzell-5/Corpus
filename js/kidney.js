// Kidney: organ (coronal section) → nephron (with live osmolality model) → glomerulus (Starling forces).
(function(){
const NS = 'http://www.w3.org/2000/svg';
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const TIS = {cortex:'#c8735c', cortex2:'#b5604b', med:'#93413b', med2:'#7a3330', fat:'#efd08a', calyx:'#ecd9bf', calyxS:'#a8896a', art:'#d83a3a', vein:'#3b62c9', caps:'#6b2f25'};

// ========================= ORGAN =========================
const KPARTS = {
  capsule:{t:'Renal capsule',d:'Tough fibrous coat of collagen. Limits swelling, so acute inflammation (pyelonephritis, obstruction) stretches it and causes flank pain. Outside it lie perirenal fat and Gerota’s fascia.'},
  cortex:{t:'Renal cortex',d:'Outer ≈ 1 cm. Contains all glomeruli, proximal and distal convoluted tubules, and cortical collecting ducts. Receives ≈ 90% of renal blood flow. Medullary rays (straight tubules) project up into it.',go:'nephron'},
  column:{t:'Renal column (of Bertin)',d:'Cortical tissue that dips between pyramids and carries the interlobar vessels. A hypertrophied column can mimic a tumour on imaging.'},
  pyramid:{t:'Medullary pyramid',d:'8–18 cone-shaped pyramids made of loops of Henle, vasa recta and collecting ducts running in parallel – the anatomy of the countercurrent system. Osmolality rises from 300 at the base to ≈ 1200 mOsm/kg at the tip.',go:'nephron'},
  papilla:{t:'Renal papilla',d:'Tip of a pyramid. Ducts of Bellini (papillary ducts) open on its surface (area cribrosa), dripping urine into a minor calyx. Vulnerable to ischaemia: papillary necrosis in analgesic abuse, sickle cell disease, diabetes, and obstruction with infection.'},
  minor:{t:'Minor calyx',d:'Cup that receives urine from one (sometimes several) papillae. Smooth muscle in its wall begins peristalsis. Pacemaker cells in the calyces start the waves.'},
  major:{t:'Major calyx',d:'2–3 major calyces each collect several minor calyces and join to form the renal pelvis.'},
  pelvis:{t:'Renal pelvis',d:'Funnel-shaped expansion of the upper ureter in the renal sinus. Staghorn calculi (struvite, cystine) fill the pelvis and calyces. Pelviureteric junction obstruction is the commonest pathological cause of antenatal hydronephrosis (most antenatal dilatation is transient).'},
  ureter:{t:'Ureter',d:'Carries urine to the bladder by peristalsis (2–6 waves/min). It crosses the iliac vessels at the pelvic brim and passes under the uterine artery / vas deferens ("water under the bridge").'},
  sinus:{t:'Renal sinus fat',d:'Fat-filled space around the pelvis, calyces and branching vessels, opening at the hilum.'},
  artery:{t:'Renal artery → segmental arteries',d:'Branch of the abdominal aorta at L1–L2. Divides into 5 segmental arteries that are END arteries (no anastomoses), so occlusion causes a wedge-shaped infarct. Renal blood flow ≈ 1.1 L/min, about 20% of cardiac output.'},
  vein:{t:'Renal vein',d:'Drains to the IVC. The left renal vein is longer, crosses in front of the aorta under the SMA (compression = "nutcracker"), and receives the left gonadal and adrenal veins – why a left renal tumour can cause a left varicocele.'},
  interlobar:{t:'Interlobar arteries',d:'Run through the renal columns between pyramids toward the cortex.'},
  arcuate:{t:'Arcuate arteries & veins',d:'Arch over the base of each pyramid at the corticomedullary junction.'},
  radiate:{t:'Cortical radiate (interlobular) arteries',d:'Climb through the cortex and give off the afferent arterioles, one per glomerulus. Then come two capillary beds in series: glomerular capillaries (high pressure, filtration) and peritubular capillaries / vasa recta (low pressure, reabsorption).',go:'glomerulus'},
  adrenal:{t:'Adrenal gland',d:'Sits on the upper pole inside Gerota’s fascia. The zona glomerulosa makes aldosterone, which acts on the principal cells of this kidney.'},
};
function bean(cx, cy, rx, ry, k = 1){
  const pts = [];
  for (let i = 0; i < 160; i++){
    const th = -Math.PI + 2*Math.PI*i/160;
    const notch = 1 - 0.3*Math.exp(-(th*th)/0.16);
    pts.push([cx + k*rx*Math.cos(th)*notch, cy + k*ry*Math.sin(th)]);
  }
  return pts;
}
const pathOf = (pts, close = true) => 'M' + pts.map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('L') + (close ? 'Z' : '');
function beanAt(cx, cy, rx, ry, th, k){ const notch = 1 - 0.3*Math.exp(-(th*th)/0.16); return [cx + k*rx*Math.cos(th)*notch, cy + k*ry*Math.sin(th)]; }

function mountOrgan(stage, api){
  const wrap = document.createElement('div'); wrap.className = 'view';
  const cx = 440, cy = 330, rx = 220, ry = 285;
  const S = [570, 335];
  let s = `<svg class="diagram" viewBox="0 0 1000 660" role="img" aria-label="Coronal section of the kidney">`;
  // soft lighting and a contact shadow so the cut kidney reads as a solid organ
  s += `<defs><radialGradient id="kShade" cx=".36" cy=".28" r=".85"><stop offset="0" stop-color="#fff" stop-opacity=".16"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".32"/></radialGradient>
    <filter id="kTex" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".03 .04" numOctaves="4" seed="7"/><feColorMatrix type="matrix" values="0 0 0 0 .25  0 0 0 0 .05  0 0 0 0 .05  0 0 0 -1.4 .62"/><feComposite in2="SourceAlpha" operator="in"/></filter>
    <filter id="kDrop" x="-10%" y="-10%" width="120%" height="125%"><feDropShadow dx="0" dy="12" stdDeviation="12" flood-color="#000" flood-opacity=".35"/></filter></defs>`;
  // adrenal
  s += `<g class="hot" data-id="adrenal"><path d="M330 52 q60 -40 140 -10 q20 10 10 30 q-80 -10 -150 -20z" fill="#d9b25a" stroke="#9b7a2a" stroke-width="2"/></g>`;
  // capsule/cortex
  const outer = bean(cx, cy, rx, ry, 1);
  s += `<g class="hot" data-id="capsule"><path d="${pathOf(bean(cx,cy,rx,ry,1.025))}" fill="${TIS.caps}" filter="url(#kDrop)"/></g>`;
  s += `<g class="hot" data-id="cortex"><path d="${pathOf(outer)}" fill="${TIS.cortex}"/></g>`;
  // granular cortex texture
  for (let i = 0; i < 260; i++){ const th = -Math.PI + Math.random()*2*Math.PI; if (Math.abs(th) < 0.5) continue; const k = 0.82 + Math.random()*0.15; const p = beanAt(cx,cy,rx,ry,th,k); s += `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="${(1+Math.random()*1.4).toFixed(1)}" fill="${TIS.cortex2}" pointer-events="none"/>`; }
  // sinus
  s += `<g class="hot" data-id="sinus"><ellipse cx="${S[0]-5}" cy="${S[1]}" rx="85" ry="165" fill="${TIS.fat}"/></g>`;
  // pyramids
  const angs = [62, 100, 138, 180, 222, 260, 298].map(a => a * Math.PI/180).map(a => a > Math.PI ? a - 2*Math.PI : a);
  const tips = [];
  angs.forEach((a, i) => {
    const b1 = beanAt(cx,cy,rx,ry,a-0.2,0.8), b2 = beanAt(cx,cy,rx,ry,a+0.2,0.8), bm = beanAt(cx,cy,rx,ry,a,0.84);
    const tip = [S[0] + (bm[0]-S[0])*0.38, S[1] + (bm[1]-S[1])*0.38];
    tips.push({tip, a, bm});
    s += `<g class="hot" data-id="pyramid"><path d="M${b1[0]} ${b1[1]} Q${bm[0]} ${bm[1]} ${b2[0]} ${b2[1]} Q${(b2[0]+tip[0])/2 + (S[0]-bm[0])*0.02} ${(b2[1]+tip[1])/2} ${tip[0]} ${tip[1]} Q${(b1[0]+tip[0])/2} ${(b1[1]+tip[1])/2} ${b1[0]} ${b1[1]}Z" fill="${TIS.med}"/>`;
    for (let j = 1; j < 9; j++){ const f = j/9; const bx = b1[0] + (b2[0]-b1[0])*f, by = b1[1] + (b2[1]-b1[1])*f; s += `<line x1="${bx}" y1="${by}" x2="${tip[0]+(bx-tip[0])*0.12}" y2="${tip[1]+(by-tip[1])*0.12}" stroke="${TIS.med2}" stroke-width="1.6"/>`; }
    s += `</g>`;
    s += `<g class="hot" data-id="papilla"><circle cx="${tip[0]}" cy="${tip[1]}" r="9" fill="${TIS.med2}"/></g>`;
  });
  // columns (hotspot between pyramids)
  for (let i = 0; i < angs.length - 1; i++){ const am = (angs[i] + angs[i+1]) / 2 + (angs[i+1] < angs[i] ? Math.PI : 0); const p = beanAt(cx,cy,rx,ry,am,0.62); s += `<g class="hot" data-id="column"><circle cx="${p[0]}" cy="${p[1]}" r="16" fill="transparent"/></g>`; }
  // calyces
  const P = [628, 345];
  const majU = [592, 230], majL = [592, 455];
  let cal = '';
  tips.forEach(({tip, a, bm}, i) => {
    const dir = [S[0] - bm[0], S[1] - bm[1]], L = Math.hypot(...dir), ux = dir[0]/L, uy = dir[1]/L;
    const c = [tip[0] + ux*14, tip[1] + uy*14];
    const tgt = i < 3 ? majU : (i === 3 ? P : majL);
    cal += `<path d="M${c[0]} ${c[1]} Q${(c[0]+tgt[0])/2} ${(c[1]+tgt[1])/2 + (i===3?0:0)} ${tgt[0]} ${tgt[1]}" stroke="${TIS.calyxS}" stroke-width="22" fill="none" stroke-linecap="round"/>`;
    cal += `<path d="M${c[0]} ${c[1]} Q${(c[0]+tgt[0])/2} ${(c[1]+tgt[1])/2} ${tgt[0]} ${tgt[1]}" stroke="${TIS.calyx}" stroke-width="17" fill="none" stroke-linecap="round" class="hot" data-id="minor"/>`;
    // cup around papilla
    const px = -uy, py = ux;
    cal += `<path class="hot" data-id="minor" d="M${tip[0]+px*20-ux*6} ${tip[1]+py*20-uy*6} Q${tip[0]+ux*26} ${tip[1]+uy*26} ${tip[0]-px*20-ux*6} ${tip[1]-py*20-uy*6}" stroke="${TIS.calyxS}" stroke-width="7" fill="none" stroke-linecap="round"/>`;
  });
  cal += `<path class="hot" data-id="major" d="M${majU[0]} ${majU[1]} Q615 290 ${P[0]} ${P[1]} Q615 400 ${majL[0]} ${majL[1]}" stroke="${TIS.calyxS}" stroke-width="30" fill="none" stroke-linecap="round"/>`;
  cal += `<path class="hot" data-id="major" d="M${majU[0]} ${majU[1]} Q615 290 ${P[0]} ${P[1]} Q615 400 ${majL[0]} ${majL[1]}" stroke="${TIS.calyx}" stroke-width="24" fill="none" stroke-linecap="round"/>`;
  cal += `<g class="hot" data-id="pelvis"><path d="M${P[0]-8} ${P[1]-50} Q700 330 690 400 L668 410 Q640 380 ${P[0]-8} ${P[1]+50} Z" fill="${TIS.calyx}" stroke="${TIS.calyxS}" stroke-width="3"/></g>`;
  cal += `<g class="hot" data-id="ureter"><path d="M680 405 Q700 470 690 540 Q684 600 700 660" stroke="${TIS.calyxS}" stroke-width="22" fill="none"/><path d="M680 405 Q700 470 690 540 Q684 600 700 660" stroke="${TIS.calyx}" stroke-width="16" fill="none"/></g>`;
  s += cal;
  // vessels
  let ves = '';
  const vtree = (color, off, id) => {
    let v = `<path class="hot" data-id="${id}" d="M1000 ${290+off} Q800 ${285+off} 650 ${300+off}" stroke="${color}" stroke-width="14" fill="none" stroke-linecap="round"/>`;
    for (let i = 0; i < angs.length - 1; i++){
      let am = (angs[i] + angs[i+1]) / 2; if (angs[i+1] < angs[i]) am += Math.PI;
      const q = beanAt(cx,cy,rx,ry,am,0.8), m = beanAt(cx,cy,rx,ry,am,0.5);
      v += `<path class="hot" data-id="${id==='artery'?'interlobar':id}" d="M650 ${300+off} Q${m[0]} ${m[1]+off} ${q[0]} ${q[1]+off*0.5}" stroke="${color}" stroke-width="4" fill="none"/>`;
      // arcuate both directions
      const a1 = beanAt(cx,cy,rx,ry,am-0.2,0.81), a2 = beanAt(cx,cy,rx,ry,am+0.2,0.81);
      v += `<path class="hot" data-id="${id==='artery'?'arcuate':id}" d="M${a1[0]} ${a1[1]+off*0.5} Q${q[0]} ${q[1]+off*0.5} ${a2[0]} ${a2[1]+off*0.5}" stroke="${color}" stroke-width="3" fill="none"/>`;
      for (const da of [-0.12, 0, 0.12]){ const r0 = beanAt(cx,cy,rx,ry,am+da,0.81), r1 = beanAt(cx,cy,rx,ry,am+da,0.97); v += `<line class="hot" data-id="${id==='artery'?'radiate':id}" x1="${r0[0]}" y1="${r0[1]+off*0.5}" x2="${r1[0]}" y2="${r1[1]+off*0.5}" stroke="${color}" stroke-width="2"/>`; }
    }
    return v;
  };
  ves += vtree(TIS.vein, 16, 'vein') + vtree(TIS.art, 0, 'artery');
  s += ves;
  s += `<g pointer-events="none"><path d="${pathOf(bean(cx,cy,rx,ry,1.025))}" fill="#000" filter="url(#kTex)" opacity=".8"/><path d="${pathOf(bean(cx,cy,rx,ry,1.025))}" fill="url(#kShade)"/></g>`;
  // magnifier → nephron
  const mg = beanAt(cx,cy,rx,ry,Math.PI*0.98,0.78);
  s += `<g class="hot" data-id="zoomneph" tabindex="0" role="button" aria-label="Zoom into a nephron">
    <circle cx="${mg[0]}" cy="${mg[1]}" r="46" fill="var(--panel)" fill-opacity=".25" stroke="var(--fg)" stroke-width="3"/>
    <path d="M${mg[0]-14} ${mg[1]-28} q-14 10 0 20 l0 34 q8 14 16 0 l0 -40 q10 -6 2 -14" stroke="var(--fg)" stroke-width="3" fill="none"/>
    <circle cx="${mg[0]-12}" cy="${mg[1]-30}" r="7" fill="var(--eosin)"/>
    <line x1="${mg[0]-33}" y1="${mg[1]+33}" x2="${mg[0]-62}" y2="${mg[1]+62}" stroke="var(--fg)" stroke-width="6" stroke-linecap="round"/>
    <text x="${mg[0]-70}" y="${mg[1]+88}" class="lbl" font-weight="700">Zoom into a nephron →</text></g>`;
  // labels
  const lab = (x,y,t,lx,ly) => `<line x1="${x}" y1="${y}" x2="${lx}" y2="${ly}" stroke="var(--muted)" stroke-width="1"/><text class="lbl" x="${lx + (lx > x ? 4 : -4)}" y="${ly+4}" text-anchor="${lx > x ? 'start' : 'end'}">${t}</text>`;
  const pc = beanAt(cx,cy,rx,ry,-2.2,0.9), py = beanAt(cx,cy,rx,ry,-1.7,0.7);
  s += `<g pointer-events="none">${lab(pc[0],pc[1],'Cortex',150,40)}${lab(py[0],py[1],'Medullary pyramid',120,120)}${lab(tips[0].tip[0],tips[0].tip[1],'Papilla',860,520)}${lab(majU[0],majU[1],'Major calyx',860,150)}${lab(P[0]+40,P[1],'Renal pelvis',860,360)}${lab(690,560,'Ureter',860,600)}${lab(900,290,'Renal artery',900,250)}${lab(900,306,'Renal vein',940,330)}${lab(400,40,'Adrenal gland',600,24)}</g>`;
  s += `</svg>`;
  wrap.innerHTML = s;
  stage.appendChild(wrap);
  const svg = wrap.querySelector('svg');
  svg.addEventListener('click', e => { const g = e.target.closest('.hot'); if (!g) return; const id = g.dataset.id; if (id === 'zoomneph'){ api.go('nephron'); return; } const p = KPARTS[id]; if (!p) return;
    highlight(id);
    api.select({kicker:'Kidney · coronal section', title:p.t, html:`<p>${p.d}</p><div class="go">${p.go ? `<button class="btn" data-go="${p.go}">Zoom in →</button>` : ''}</div>`}); });
  svg.addEventListener('mousemove', e => { const g = e.target.closest('.hot'); if (!g){ api.tip(null); return; } const p = KPARTS[g.dataset.id]; api.tip(e, p ? p.t : 'Zoom into a nephron', p && p.go ? 'click for detail' : ''); });
  svg.addEventListener('mouseleave', () => api.tip(null));
  svg.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.closest('[data-id="zoomneph"]')) api.go('nephron'); });
  function highlight(id){ svg.querySelectorAll('.hot').forEach(g => g.style.opacity = id && g.dataset.id !== id && g.dataset.id !== 'zoomneph' && g.dataset.id !== 'cortex' && g.dataset.id !== 'capsule' ? 0.45 : 1); }
  return { destroy(){ wrap.remove(); api.tip(null); }, focus(ids){ highlight(ids && ids[0]); if (ids && ids[0] && KPARTS[ids[0]]) api.select({kicker:'Kidney · coronal section', title:KPARTS[ids[0]].t, html:`<p>${KPARTS[ids[0]].d}</p>`}); },
    tour: TOURS.kidney};
}

// ========================= NEPHRON =========================
const SEGS = [
  {id:'pct', name:'Proximal convoluted tubule (S1–S2)', color:'#d4783c', d:'M352 132 C318 162 262 150 268 112 C274 72 214 58 200 104 C190 140 232 168 250 196', cell:'pct', perm:'water: high (AQP1)', reab:'≈ 65% Na⁺/H₂O, ~all glucose & amino acids', zone:'cortex'},
  {id:'pst', name:'Proximal straight tubule (S3)', color:'#c46a32', d:'M250 196 L250 330', cell:'pst', perm:'water: high', reab:'remaining glucose; organic anion secretion', zone:'medullary ray / outer stripe'},
  {id:'tdl', name:'Thin descending limb', color:'#6aa7d8', d:'M250 330 L250 625', cell:'tdl', perm:'water: high, NaCl: low', reab:'≈ 15% of water', zone:'medulla'},
  {id:'tal_thin', name:'Thin ascending limb', color:'#5bb5a2', d:'M250 625 C250 680 320 680 320 625 L320 455', cell:'tal_thin', perm:'water: 0, NaCl: high (passive)', reab:'passive NaCl', zone:'inner medulla'},
  {id:'tal', name:'Thick ascending limb', color:'#3e8f6a', d:'M320 455 L320 150 C320 116 362 88 404 84', cell:'tal', perm:'water: 0', reab:'≈ 25% Na⁺ (NKCC2), Ca²⁺, Mg²⁺', zone:'outer medulla → cortex'},
  {id:'md', name:'Macula densa', color:'#e0b13a', d:'M404 84 L428 84', cell:'md', perm:'—', reab:'NaCl sensing (TGF, renin)', zone:'vascular pole'},
  {id:'dct', name:'Distal convoluted tubule', color:'#8b6cc9', d:'M428 84 C470 82 482 140 520 122 C560 104 540 62 584 72', cell:'dct', perm:'water: 0', reab:'≈ 5% Na⁺ (NCC), Mg²⁺, Ca²⁺', zone:'cortex'},
  {id:'cnt', name:'Connecting tubule', color:'#a066b0', d:'M584 72 C624 82 642 110 680 112', cell:'principal', perm:'water: ADH', reab:'Ca²⁺ (TRPV5), ENaC', zone:'cortex'},
  {id:'ccd', name:'Cortical collecting duct', color:'#b05a8e', d:'M680 112 L680 330', cell:'principal', alt:[['aic','α-intercalated'],['bic','β-intercalated']], perm:'water: ADH', reab:'Na⁺/K⁺ (aldosterone), H⁺/HCO₃⁻', zone:'cortex / outer stripe'},
  {id:'omcd', name:'Outer medullary collecting duct', color:'#a34d80', d:'M680 330 L680 455', cell:'aic', alt:[['principal','Principal cell']], perm:'water: ADH', reab:'H⁺ secretion', zone:'outer medulla'},
  {id:'imcd', name:'Inner medullary collecting duct', color:'#923f72', d:'M680 455 L680 690', cell:'imcd', perm:'water + urea: ADH', reab:'urea recycling, final concentration', zone:'inner medulla / papilla'},
];
const ZONES = [['Cortex',0,230,'zone-c'],['Outer medulla, outer stripe',230,330,'zone-o'],['Outer medulla, inner stripe',330,455,'zone-i'],['Inner medulla',455,700,'zone-im']];

function model(adh, loop){
  // Teaching model of tubular fluid osmolality (mOsm/kg) and fraction of filtered water remaining.
  const gmax = loop ? 340 : 600 + 600*adh;                 // papillary interstitial osmolality
  const omB = 300 + (gmax - 300) * 0.38;                    // inner/outer medulla border
  const tdlEnd = gmax, talThinEnd = loop ? 320 : 300 + (gmax - 300) * 0.45;
  const talEnd = loop ? 300 : 110, dctEnd = loop ? 290 : 85;
  const cntEnd = dctEnd + adh * (290 - dctEnd) * 0.6, ccdEnd = dctEnd + adh * (295 - dctEnd);
  const omcdEnd = ccdEnd + adh * (omB - ccdEnd), urine = loop ? 300 : Math.max(50, 50 + adh * (gmax - 50) - (1 - adh) * 0);
  const osm = {pct:[300,300], pst:[300,300], tdl:[300,tdlEnd], tal_thin:[tdlEnd,talThinEnd], tal:[talThinEnd,talEnd], md:[talEnd,talEnd], dct:[talEnd,dctEnd], cnt:[dctEnd,cntEnd], ccd:[cntEnd,ccdEnd], omcd:[ccdEnd,omcdEnd], imcd:[omcdEnd,urine]};
  const v = {};
  v.pct = [1, 0.4]; v.pst = [0.4, 0.33];
  const tdlV = loop ? 0.31 : 0.33 - 0.15 * (gmax - 300) / 900;
  v.tdl = [0.33, tdlV]; v.tal_thin = [tdlV, tdlV]; v.tal = [tdlV, tdlV]; v.md = [tdlV, tdlV]; v.dct = [tdlV, tdlV];
  const retain = 0.35;   // fraction of distal solute still in the tubule at the end
  let cur = tdlV;
  ['cnt','ccd','omcd','imcd'].forEach(k => { const [a,b] = osm[k]; const solFrac = Math.pow(retain, 0.25); const nv = loop ? cur * 0.8 : cur * (a / b) * solFrac; v[k] = [cur, Math.min(cur, nv)]; cur = Math.min(cur, nv); });
  const flow = 125 * cur;   // mL/min
  return {gmax, osm, v, urine, flow, daily: flow * 1.44};  // daily in L/day
}

function mountNephron(stage, api){
  const st = {adh: 0.6, loop: false, playing: true, speed: 1, parts: [], focus: null, sel: null};
  const wrap = document.createElement('div'); wrap.className = 'view';
  wrap.innerHTML = `<svg class="diagram" viewBox="0 0 1000 700" role="img" aria-label="Juxtamedullary nephron with collecting duct and medullary osmotic gradient"></svg>`;
  stage.appendChild(wrap);
  const svg = wrap.querySelector('svg');
  let segEls = {}, lens = {};
  function draw(){
    const M = model(st.adh, st.loop);
    let s = `<defs><linearGradient id="osmG" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#f0a040" stop-opacity="0"/><stop offset="${230/700}" stop-color="#f0a040" stop-opacity="0.02"/>
      <stop offset="1" stop-color="#e06a20" stop-opacity="${(0.08 + 0.42*(M.gmax-300)/900).toFixed(2)}"/></linearGradient></defs>`;
    ZONES.forEach(([n,y0,y1,c]) => s += `<rect x="0" y="${y0}" width="1000" height="${y1-y0}" fill="var(--${c})"/><text class="lbl-m" x="12" y="${y0+18}">${n.toUpperCase()}</text>`);
    s += `<rect x="0" y="0" width="760" height="700" fill="url(#osmG)"/>`;
    // osmolality axis
    const yOf = o => o <= 300 ? 230 : 230 + (o - 300) / (M.gmax - 300 || 1) * 460;
    [300, 600, 900, 1200].filter(o => o <= M.gmax + 1).forEach(o => s += `<line x1="150" x2="164" y1="${yOf(o)}" y2="${yOf(o)}" stroke="var(--fg)" opacity=".6"/><text class="lbl-m" x="168" y="${yOf(o)+4}" fill="var(--fg)">${o}</text>`);
    s += `<text class="lbl-m" x="150" y="${yOf(M.gmax)-22}">interstitium, mOsm/kg</text>`;
    // arterioles + vasa recta
    s += `<path d="M470 0 C460 40 430 70 400 98" stroke="${TIS.art}" stroke-width="9" fill="none"/><text class="lbl-m" x="476" y="22">afferent arteriole</text>`;
    s += `<path d="M396 92 C400 60 420 30 430 0" stroke="#b44a72" stroke-width="6" fill="none" opacity=".9"/><text class="lbl-m" x="360" y="16" text-anchor="end">efferent arteriole</text>`;
    s += `<path d="M290 100 L290 640 C290 668 300 668 300 640 L300 120" stroke="${TIS.art}" stroke-width="3" fill="none" opacity=".55"/><text class="lbl-m" x="306" y="660" text-anchor="start">vasa recta</text>`;
    // other collecting ducts joining
    s += `<path d="M740 120 C720 300 700 400 683 470" stroke="#923f72" stroke-width="10" fill="none" opacity=".35"/><path d="M620 140 C650 320 670 400 678 470" stroke="#923f72" stroke-width="10" fill="none" opacity=".35"/>`;
    // glomerulus
    s += `<g class="seg" data-id="glom" tabindex="0" role="button" aria-label="Glomerulus"><circle cx="378" cy="108" r="38" fill="var(--panel)" stroke="#d4783c" stroke-width="5"/>`;
    for (let i = 0; i < 9; i++){ const a = i * 0.7; s += `<circle cx="${378 + Math.cos(a)*15}" cy="${108 + Math.sin(a)*15}" r="9" fill="none" stroke="${TIS.art}" stroke-width="3.5"/>`; }
    s += `<text class="lbl" x="378" y="164" text-anchor="middle" font-weight="700">Glomerulus</text></g>`;
    // segments
    SEGS.forEach(sg => {
      const f = st.focus && st.focus.includes(sg.id);
      s += `<g class="seg ${f?'focus':''}" data-id="${sg.id}" tabindex="0" role="button" aria-label="${esc(sg.name)}">
        <path d="${sg.d}" stroke="transparent" stroke-width="30" fill="none"/>
        <path class="segw" d="${sg.d}" stroke="${sg.color}" stroke-width="${sg.id==='md'?22:16}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
        <path id="sp-${sg.id}" d="${sg.d}" stroke="var(--lumen)" stroke-width="${sg.id.match(/tdl|tal_thin/)?5:8}" fill="none" stroke-linecap="round" opacity=".9"/></g>`;
    });
    // segment labels
    const L = [['PCT',190,72],['S3',230,270],['tDL',236,500,'end'],['tAL',332,560],['TAL',332,300],['MD',418,70],['DCT',520,150],['CNT',620,64],['CCD',692,230],['OMCD',692,400],['IMCD',692,600]];
    L.forEach(([t,x,y,a]) => s += `<text class="lbl" x="${x}" y="${y}" font-weight="700" ${a?'text-anchor="end"':''} pointer-events="none" paint-order="stroke" stroke="var(--bg)" stroke-width="3">${t}</text>`);
    s += `<text class="lbl-m" x="690" y="694">→ papilla / minor calyx</text>`;
    // right panel: chart + readouts
    const X0 = 780, X1 = 985, Y0 = 60, Y1 = 330;
    const order = SEGS.map(x => x.id);
    const ox = i => X0 + (X1 - X0) * i / order.length;
    const oy = o => Y1 - (Math.min(1250, o) - 0) / 1250 * (Y1 - Y0);
    s += `<rect x="${X0-14}" y="20" width="${X1-X0+26}" height="${Y1+120}" rx="12" fill="var(--panel)" stroke="var(--line)"/>`;
    s += `<text class="lbl" x="${X0}" y="44" font-weight="700">Tubular fluid osmolality</text>`;
    [0,300,600,900,1200].forEach(o => s += `<line x1="${X0}" x2="${X1}" y1="${oy(o)}" y2="${oy(o)}" stroke="var(--line)"/><text class="lbl-m" x="${X0-4}" y="${oy(o)+3}" text-anchor="end" font-size="9">${o}</text>`);
    let d = '', dv = '';
    order.forEach((k, i) => { const [a,b] = M.osm[k]; d += `${i?'L':'M'}${ox(i).toFixed(1)} ${oy(a).toFixed(1)} L${ox(i+1).toFixed(1)} ${oy(b).toFixed(1)}`; const [va,vb] = M.v[k]; dv += `${i?'L':'M'}${ox(i).toFixed(1)} ${(Y1 - va*(Y1-Y0)).toFixed(1)} L${ox(i+1).toFixed(1)} ${(Y1 - vb*(Y1-Y0)).toFixed(1)}`; });
    s += `<path d="${dv}" stroke="var(--hema)" stroke-width="2" stroke-dasharray="4 3" fill="none"/>`;
    s += `<path d="${d}" stroke="var(--eosin)" stroke-width="3" fill="none"/>`;
    order.forEach((k, i) => s += `<rect x="${ox(i)}" y="${Y1+4}" width="${(X1-X0)/order.length - 1}" height="8" fill="${SEGS[i].color}"/>`);
    s += `<text class="lbl-m" x="${X0}" y="${Y1+28}">PCT → … → IMCD</text>`;
    s += `<line x1="${X0}" x2="${X0+18}" y1="${Y1+44}" y2="${Y1+44}" stroke="var(--eosin)" stroke-width="3"/><text class="lbl-m" x="${X0+24}" y="${Y1+48}">mOsm/kg</text>`;
    s += `<line x1="${X0+90}" x2="${X0+108}" y1="${Y1+44}" y2="${Y1+44}" stroke="var(--hema)" stroke-width="2" stroke-dasharray="4 3"/><text class="lbl-m" x="${X0+114}" y="${Y1+48}">% water left</text>`;
    s += `<text class="lbl-m" x="${X0}" y="${Y1+76}">urine</text><text x="${X0}" y="${Y1+96}" font-family="var(--font-m)" font-size="17" fill="var(--fg)" font-weight="600">${Math.round(M.urine)} mOsm/kg</text>`;
    s += `<text x="${X0}" y="${Y1+116}" font-family="var(--font-m)" font-size="13" fill="var(--muted)">${M.flow.toFixed(1)} mL/min · ${M.daily.toFixed(1)} L/day</text>`;
    s += `<g id="np"></g>`;
    svg.innerHTML = s;
    segEls = {}; lens = {};
    SEGS.forEach(sg => { const p = svg.querySelector('#sp-' + sg.id); segEls[sg.id] = p; lens[sg.id] = p.getTotalLength(); });
    svg.classList.toggle('dim', false);
    st.parts.forEach(p => p.el.remove()); st.parts = [];
    st.M = M;
    readout && readout(M);
  }
  let readout = null;
  const col = o => { const t = Math.max(0, Math.min(1, (o - 50) / 1150)); const a = [80,170,240], b = [240,180,60], c = [220,70,40]; const m = t < .25 ? a.map((x,i) => x + (b[i]-x)*t/.25) : b.map((x,i) => x + (c[i]-x)*(t-.25)/.75); return `rgb(${m.map(Math.round).join(',')})`; };
  function spawn(){
    const g = document.createElementNS(NS, 'circle'); g.setAttribute('r', 3.6); g.setAttribute('stroke', '#0004');
    svg.querySelector('#np').appendChild(g);
    st.parts.push({el: g, seg: 0, s: 0});
  }
  function drip(x, y, dx){ const g = document.createElementNS(NS, 'circle'); g.setAttribute('r', 2.4); g.setAttribute('fill', '#8fd0f5'); svg.querySelector('#np').appendChild(g); st.parts.push({el: g, drip: true, x, y, dx, age: 0}); }
  let acc = 0, last = performance.now(), raf;
  function loop(now){
    const dt = Math.min(0.05, (now - last)/1000) * st.speed; last = now;
    if (st.playing && st.M){
      acc += dt * 9; while (acc > 1){ acc--; spawn(); }
      for (let i = st.parts.length - 1; i >= 0; i--){
        const p = st.parts[i];
        if (p.drip){ p.age += dt; p.x += p.dx * dt * 30; p.el.setAttribute('cx', p.x); p.el.setAttribute('cy', p.y); p.el.setAttribute('opacity', Math.max(0, 1 - p.age/1.2)); if (p.age > 1.2){ p.el.remove(); st.parts.splice(i,1); } continue; }
        const sg = SEGS[p.seg], L = lens[sg.id];
        p.s += dt * 70 * (sg.id === 'md' ? 0.6 : 1);
        if (p.s >= L){
          const [va, vb] = st.M.v[sg.id];
          if (vb < va && Math.random() > vb / va){ const pt = segEls[sg.id].getPointAtLength(L); drip(pt.x, pt.y, sg.id.match(/ccd|omcd|imcd|cnt/) ? -1 : 1); p.el.remove(); st.parts.splice(i,1); continue; }
          p.seg++; p.s = 0;
          if (p.seg >= SEGS.length){ p.el.remove(); st.parts.splice(i,1); continue; }
          continue;
        }
        const pt = segEls[sg.id].getPointAtLength(p.s);
        const [oa, ob] = st.M.osm[sg.id]; const o = oa + (ob - oa) * (p.s / L);
        p.el.setAttribute('cx', pt.x); p.el.setAttribute('cy', pt.y); p.el.setAttribute('fill', col(o));
      }
    }
    raf = requestAnimationFrame(loop);
  }
  function segInfo(id){
    if (id === 'glom') return {kicker:'Nephron · renal corpuscle', title:'Glomerulus & Bowman’s capsule', html:`<p>A tuft of fenestrated capillaries between afferent and efferent arterioles, wrapped by podocytes. Filters ≈ 125 mL/min (180 L/day) of protein-free plasma. Filtration fraction ≈ 20%.</p><div class="go"><button class="btn" data-go="glomerulus">Open the filtration barrier →</button></div>`};
    const sg = SEGS.find(x => x.id === id), M = st.M, [a,b] = M.osm[id], [va,vb] = M.v[id];
    return {kicker:'Nephron segment', title: sg.name, html:`<dl><dt>Zone</dt><dd>${sg.zone}</dd><dt>Permeability</dt><dd>${sg.perm}</dd><dt>Job</dt><dd>${sg.reab}</dd><dt>Fluid</dt><dd>${Math.round(a)} → ${Math.round(b)} mOsm/kg; ${(va*100).toFixed(va<0.1?1:0)}% → ${(vb*100).toFixed(vb<0.1?1:0)}% of filtered water remaining</dd></dl>
      <div class="go"><button class="btn" data-go="cell:${sg.cell}">Zoom into the cell →</button>${(sg.alt||[]).map(([c,l]) => `<button class="btn ghost" data-go="cell:${c}">${l} →</button>`).join('')}</div>`};
  }
  svg.addEventListener('click', e => { const g = e.target.closest('.seg'); if (!g) return; st.sel = g.dataset.id; api.select(segInfo(g.dataset.id)); });
  svg.addEventListener('dblclick', e => { const g = e.target.closest('.seg'); if (!g) return; if (g.dataset.id === 'glom') api.go('glomerulus'); else api.go('cell:' + SEGS.find(x => x.id === g.dataset.id).cell); });
  svg.addEventListener('keydown', e => { if (e.key === 'Enter'){ const g = e.target.closest('.seg'); if (g) api.select(segInfo(g.dataset.id)); } });
  svg.addEventListener('mousemove', e => { const g = e.target.closest('.seg'); if (!g){ api.tip(null); return; } const sg = SEGS.find(x => x.id === g.dataset.id); api.tip(e, sg ? sg.name : 'Glomerulus', 'click: details · double-click: zoom to cell'); });
  svg.addEventListener('mouseleave', () => api.tip(null));
  draw(); raf = requestAnimationFrame(loop);

  return {
    destroy(){ cancelAnimationFrame(raf); wrap.remove(); api.tip(null); },
    setPlaying(v){ st.playing = v; }, setSpeed(v){ st.speed = v; },
    focus(ids){ st.focus = ids; svg.querySelectorAll('.seg').forEach(g => { const on = !ids || !ids.length || ids.includes(g.dataset.id); g.style.opacity = on ? 1 : 0.25; g.classList.toggle('focus', !!(ids && ids.includes(g.dataset.id))); }); if (ids && ids.length === 1) api.select(segInfo(ids[0])); },
    controls(el){
      el.innerHTML = `<h3>Hormones & drugs</h3>
        <div class="slider"><label for="adh">ADH (vasopressin)</label><output id="adhO"></output><input id="adh" type="range" min="0" max="1" step="0.01" value="${st.adh}"></div>
        <label class="tog"><input type="checkbox" id="loopD"> Loop diuretic (furosemide)</label>
        <h3>Output of this model</h3><div class="readout" id="ro"></div>
        <p class="empty" style="margin-top:10px">Teaching model with a roughly fixed solute load (≈ 0.7–0.8 mOsm/min, ≈ 1000 mOsm/day) and plasma osmolality 290 mOsm/kg. Free-water clearance C<sub>H₂O</sub> = V × (1 − U<sub>osm</sub>/P<sub>osm</sub>): positive when dilute urine sheds water, negative when ADH makes the kidney keep it. Because solute excretion is fixed, maximal concentration (≈ 1200) sets the minimum urine volume (obligatory ≈ 0.8 L/day here); a low solute intake (“tea and toast”, beer potomania) limits how much water can be excreted even with zero ADH.</p>
        <p class="empty" style="margin-top:10px">Teaching model of a juxtamedullary nephron. The particles are filtrate: each one that vanishes was reabsorbed, and its colour shows osmolality (blue dilute → red concentrated).</p>`;
      const adh = el.querySelector('#adh'), o = el.querySelector('#adhO'), ld = el.querySelector('#loopD'), ro = el.querySelector('#ro');
      const lab = v => v < 0.05 ? 'none (water diuresis)' : v > 0.9 ? 'maximal' : Math.round(v*100) + '%';
      o.textContent = lab(st.adh);
      readout = M => { ro.innerHTML = `<div><small>Urine osmolality</small><b>${Math.round(M.urine)}</b> <small>mOsm/kg</small></div><div><small>Urine flow</small><b>${M.flow.toFixed(1)}</b> <small>mL/min</small></div><div><small>Daily volume</small><b>${M.daily.toFixed(1)}</b> <small>L/day</small></div><div class="${M.gmax<500?'flag':''}"><small>Papillary interstitium</small><b>${Math.round(M.gmax)}</b> <small>mOsm/kg</small></div><div><small>Osmolar excretion (U×V)</small><b>${(M.urine * M.flow / 1000).toFixed(2)}</b> <small>mOsm/min</small></div><div><small>Free-water clearance (+ excretes, − retains)</small><b>${(M.flow * (1 - M.urine / 290)).toFixed(1)}</b> <small>mL/min</small></div>`; };
      readout(st.M);
      adh.addEventListener('input', () => { st.adh = +adh.value; o.textContent = lab(st.adh); draw(); });
      ld.addEventListener('change', () => { st.loop = ld.checked; draw(); });
    },
    tour: TOURS.nephron
  };
}

// ========================= GLOMERULUS =========================
function mountGlom(stage, api){
  const st = {pgc:55, pbs:15, pi0:25, kf:11.5, aff:1, eff:1, playing:true, speed:1, parts:[]};
  const wrap = document.createElement('div'); wrap.className = 'view';
  wrap.innerHTML = `<svg class="diagram" viewBox="0 0 1000 640" role="img" aria-label="Glomerular filtration barrier"></svg>`;
  stage.appendChild(wrap);
  const svg = wrap.querySelector('svg');
  const Y = {cap0:0, endo:200, gbm:226, pod:262, bs:300};
  function calc(){
    const rpf = 600 * 2 / (st.aff + st.eff);
    const pgc = st.pgc - 14*(st.aff - 1) + 10*(st.eff - 1);
    let gfr = 125;
    for (let i = 0; i < 30; i++){ const ff = Math.min(0.6, gfr / rpf); const piE = st.pi0 / (1 - ff); const piA = (st.pi0 + piE) / 2; const nfp = Math.max(0, pgc - st.pbs - piA); gfr = 0.5*gfr + 0.5*st.kf * nfp; }
    const ff = gfr / rpf, piE = st.pi0/(1-ff);
    return {rpf, pgc, gfr, ff, piA:(st.pi0+piE)/2, piE, nfp: pgc - st.pbs - (st.pi0+piE)/2};
  }
  function draw(){
    let s = '';
    s += `<defs>${FX.commonDefs()}<linearGradient id="gCapL" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="color-mix(in srgb, var(--cap) 70%, var(--bg))"/><stop offset="1" stop-color="var(--cap)"/></linearGradient>
      <linearGradient id="gBS" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="color-mix(in srgb, var(--lumen) 70%, var(--hema-soft))"/><stop offset="1" stop-color="var(--lumen)"/></linearGradient>
      <linearGradient id="gGBM" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d9d0f2"/><stop offset=".3" stop-color="#a596dc"/><stop offset=".7" stop-color="#8f7fd0"/><stop offset="1" stop-color="#d9d0f2"/></linearGradient>
      <radialGradient id="gPod" cx=".4" cy=".3" r=".8"><stop offset="0" stop-color="#f3cadb"/><stop offset="1" stop-color="#d18aa8"/></radialGradient></defs>`;
    s += `<rect x="0" y="0" width="1000" height="${Y.endo}" fill="url(#gCapL)"/><text class="lbl-h" x="20" y="30">Blood: inside a glomerular capillary</text><text class="lbl-m" x="20" y="48">plasma · albumin 40 g/L · red cells</text>`;
    [[160,110],[420,140],[690,105],[900,150]].forEach(([x, y]) => s += FX.rbc(x, y, 44, 20));
    // 1 · endothelium: thin continuous cytoplasm with open fenestrae, glycocalyx fuzz on top
    let en = `<rect x="0" y="${Y.endo}" width="1000" height="13" fill="#e2aab4"/>`;
    for (let x = 18; x < 1000; x += 44) en += `<rect x="${x}" y="${Y.endo - 1}" width="11" height="15" rx="4" fill="url(#gCapL)"/>`;
    for (let x = 4; x < 1000; x += 7) en += `<line x1="${x}" y1="${Y.endo}" x2="${x + 1}" y2="${Y.endo - 5}" stroke="#c4859a" stroke-width="1"/>`;
    en += `<path d="M600 ${Y.endo + 1} q40 -26 90 -4 q30 10 50 4 v12 h-140z" fill="#e2aab4"/><ellipse cx="670" cy="${Y.endo - 6}" rx="34" ry="9" fill="var(--nuc)" opacity=".85"/>`;
    s += `<g class="hot" data-id="endo">${en}</g>`;
    // 2 · glomerular basement membrane: lamina rara interna, densa, externa
    let gb = `<rect x="0" y="${Y.endo + 14}" width="1000" height="32" fill="url(#gGBM)"/>`;
    for (let i = 0; i < 70; i++){ const x = Math.random() * 1000, y = Y.endo + 22 + Math.random() * 16; gb += `<path d="M${x.toFixed(0)} ${y.toFixed(0)} q8 ${(Math.random() * 6 - 3).toFixed(1)} 18 0" stroke="#7565b8" stroke-width="1" fill="none" opacity=".6"/>`; }
    s += `<g class="hot" data-id="gbm">${gb}</g>`;
    s += `<rect x="0" y="${Y.gbm + 20}" width="1000" height="${640 - Y.gbm - 20}" fill="url(#gBS)"/>`;
    // 3 · podocyte foot processes with slit diaphragms, cell bodies and primary processes below
    let fp = '';
    for (let x = 0; x < 1000; x += 28) fp += `<path class="hot" data-id="pod" d="M${x + 3} ${Y.gbm + 22} q0 -2 3 -2 h16 q3 0 3 2 v16 q-11 8 -22 0z" fill="url(#gPod)" stroke="color-mix(in srgb, var(--mem) 70%, black)" stroke-width="1"/><line class="hot" data-id="slit" x1="${x + 25}" y1="${Y.gbm + 24}" x2="${x + 31}" y2="${Y.gbm + 24}" stroke="var(--hema)" stroke-width="2.5"/>`;
    s += fp;
    s += `<g class="hot" data-id="podbody"><path d="M70 ${Y.pod + 18} C120 ${Y.pod + 4} 170 ${Y.pod + 30} 200 ${Y.pod + 22} C240 ${Y.pod + 10} 300 ${Y.pod + 20} 330 ${Y.pod + 30} C360 ${Y.pod + 70} 300 ${Y.pod + 96} 220 ${Y.pod + 92} C140 ${Y.pod + 90} 80 ${Y.pod + 70} 70 ${Y.pod + 18}Z" fill="url(#gPod)" stroke="var(--mem)" stroke-width="2"/><ellipse cx="215" cy="${Y.pod + 60}" rx="42" ry="20" fill="var(--nuc)" opacity=".85"/>
      <path d="M690 ${Y.pod + 22} C740 ${Y.pod + 8} 800 ${Y.pod + 26} 850 ${Y.pod + 18} C900 ${Y.pod + 12} 940 ${Y.pod + 30} 940 ${Y.pod + 54} C930 ${Y.pod + 90} 860 ${Y.pod + 96} 790 ${Y.pod + 90} C730 ${Y.pod + 84} 680 ${Y.pod + 60} 690 ${Y.pod + 22}Z" fill="url(#gPod)" stroke="var(--mem)" stroke-width="2"/><ellipse cx="815" cy="${Y.pod + 58}" rx="38" ry="18" fill="var(--nuc)" opacity=".85"/></g>`;
    s += `<text class="lbl-h" x="20" y="${Y.bs + 92}">Bowman’s space: filtrate on its way to the proximal tubule</text><text class="lbl-m" x="20" y="${Y.bs + 110}">ultrafiltrate: like plasma but almost protein-free</text>`;
    s += `<path d="M40 ${Y.bs + 200} C200 ${Y.bs + 200} 360 ${Y.bs + 210} 560 ${Y.bs + 230}" stroke="var(--muted)" stroke-width="2" stroke-dasharray="6 5" fill="none" marker-end="url(#ahbs)"/><text class="lbl-m" x="40" y="${Y.bs + 190}">to the proximal tubule</text>`;
    // numbered layer tags on the right edge
    const tag = (n, y, t) => `<g pointer-events="none"><circle cx="${1000 - 214}" cy="${y}" r="10" fill="var(--hema)"/><text x="${1000 - 214}" y="${y + 4}" text-anchor="middle" font-size="11" font-weight="700" fill="var(--panel)">${n}</text><rect x="${1000 - 200}" y="${y - 11}" width="196" height="22" rx="11" fill="var(--panel)" stroke="var(--line)"/><text x="${1000 - 192}" y="${y + 4}" font-size="12" font-weight="700" fill="var(--fg)">${t}</text></g>`;
    s += tag(1, Y.endo + 6, 'Fenestrated endothelium') + tag(2, Y.endo + 30, 'Basement membrane') + tag(3, Y.gbm + 32, 'Podocyte foot processes');
    s += `<text class="lbl-m" x="20" y="${Y.endo - 8}">three layers in series: water and small solutes pass, albumin and cells do not</text>`;
    // force arrows panel
    const C = calc();
    const ax = 640, ay = 470;
    const arr = (x, y, len, up, col, lab, val) => `<line x1="${x}" y1="${y}" x2="${x}" y2="${y + (up?-1:1)*len}" stroke="${col}" stroke-width="10" marker-end="url(#ah${col.replace(/\W/g,'')})"/><text class="lbl" x="${x+12}" y="${y + (up?-1:1)*len/2 + 4}">${lab} <tspan font-family="var(--font-m)" font-weight="700">${val}</tspan></text>`;
    s += `<defs><marker id="ahbs" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0 L10 5 L0 10z" fill="var(--muted)"/></marker>${['#d83a3a','#3b62c9'].map(c => `<marker id="ah${c.replace(/\W/g,'')}" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="3" markerHeight="3" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10z" fill="${c}"/></marker>`).join('')}</defs>`;
    s += `<rect x="${ax-20}" y="${ay-90}" width="380" height="${640-ay+80}" rx="12" fill="var(--panel)" stroke="var(--line)" opacity=".95"/>`;
    s += `<text class="lbl" x="${ax}" y="${ay-64}" font-weight="700">Starling forces (mmHg)</text>`;
    s += arr(ax+10, ay-40, Math.max(12, C.pgc*1.2), false, '#d83a3a', 'P<tspan font-size="9" dy="3">GC</tspan><tspan dy="-3"> out</tspan>', C.pgc.toFixed(0));
    s += arr(ax+150, ay+40, Math.max(12, st.pbs*1.2), true, '#3b62c9', 'P<tspan font-size="9" dy="3">BS</tspan><tspan dy="-3"> back</tspan>', st.pbs.toFixed(0));
    s += arr(ax+250, ay+60, Math.max(12, C.piA*1.2), true, '#3b62c9', 'π<tspan font-size="9" dy="3">GC</tspan><tspan dy="-3"> in</tspan>', C.piA.toFixed(0));
    s += `<text x="${ax}" y="${ay+110}" font-family="var(--font-m)" font-size="13" fill="var(--fg)">NFP = ${C.pgc.toFixed(0)} − ${st.pbs} − ${C.piA.toFixed(0)} = <tspan font-weight="700" fill="${C.nfp>0?'var(--ok)':'var(--bad)'}">${C.nfp.toFixed(1)}</tspan></text>`;
    s += `<text x="${ax}" y="${ay+132}" font-family="var(--font-m)" font-size="13" fill="var(--fg)">GFR = K<tspan font-size="9" dy="3">f</tspan><tspan dy="-3"> × NFP ≈ </tspan><tspan font-weight="700">${C.gfr.toFixed(0)} mL/min</tspan></text>`;
    s += `<g id="gp"></g>`;
    svg.innerHTML = s;
    st.C = C; ro && ro(C);
  }
  const INFO = {endo:['Fenestrated endothelium','Pores of 70–100 nm let plasma through but keep cells back. The glycocalyx (heparan sulfate) adds a negative charge barrier. Preeclampsia and VEGF inhibitors (bevacizumab) injure it (endotheliosis, TMA).'],
    gbm:['Glomerular basement membrane','≈ 300–350 nm of type IV collagen (α3α4α5 network), laminin-521 and heparan sulfate proteoglycans. Size and charge barrier. Alport syndrome (COL4A5 X-linked, COL4A3/4): split, laminated GBM, haematuria, deafness, lens changes. Anti-GBM (Goodpasture) antibodies target the α3 NC1 domain.'],
    pod:['Podocyte foot processes','Interdigitating processes from neighbouring podocytes, anchored to the GBM by α3β1 integrin. Effacement (flattening) is the hallmark of minimal change disease and FSGS on electron microscopy.'],
    slit:['Slit diaphragm','Zipper-like protein bridge (nephrin, NEPH1, podocin, CD2AP, TRPC6) – the final size barrier, about 40 nm. NPHS1 (nephrin) → congenital nephrotic syndrome of the Finnish type; NPHS2 (podocin) → steroid-resistant nephrotic syndrome.'],
    podbody:['Podocyte cell body','Terminally differentiated visceral epithelial cell that barely regenerates. Podocyte loss drives glomerulosclerosis. Membranous nephropathy: anti-PLA2R antibodies bind podocyte antigens (subepithelial deposits, "spike and dome").']};
  svg.addEventListener('click', e => { const g = e.target.closest('.hot'); if (!g) return; const [t,d] = INFO[g.dataset.id]; api.select({kicker:'Filtration barrier', title:t, html:`<p>${d}</p>`}); });
  svg.addEventListener('mousemove', e => { const g = e.target.closest('.hot'); if (!g){ api.tip(null); return; } api.tip(e, INFO[g.dataset.id][0], 'click for detail'); });
  svg.addEventListener('mouseleave', () => api.tip(null));
  // particles: water, Na, glucose pass; albumin bounces; RBC stays
  const kinds = [['H2O',1],['Na',0.8],['Glc',0.4],['Urea',0.3],['Prot',0.35]];
  function spawn(){
    const r = Math.random()*kinds.reduce((a,k) => a + k[1], 0); let acc = 0, sp = 'H2O'; for (const [k,w] of kinds){ acc += w; if (r <= acc){ sp = k; break; } }
    const x = 30 + Math.random()*580, S = SP[sp];
    const g = document.createElementNS(NS, 'g');
    g.innerHTML = `<circle r="${sp==='Prot'?11:8}" fill="${S.c}" stroke="#0003"/><text text-anchor="middle" y="3" font-size="${sp==='Prot'?7:7.5}" font-weight="700" fill="#161826" font-family="var(--font-m)">${sp==='Prot'?'Alb':S.s}</text>`;
    svg.querySelector('#gp').appendChild(g);
    st.parts.push({el:g, x, y: 60 + Math.random()*90, vy: 60 + Math.random()*40, sp, bounce: sp === 'Prot', age: 0});
  }
  let acc = 0, last = performance.now(), raf;
  function loop(now){
    const dt = Math.min(0.05, (now - last)/1000) * st.speed; last = now;
    if (st.playing && st.C){
      acc += dt * st.C.gfr / 125 * 6; while (acc > 1){ acc--; spawn(); }
      for (let i = st.parts.length - 1; i >= 0; i--){
        const p = st.parts[i]; p.age += dt;
        p.y += p.vy * dt;
        if (p.bounce && p.y > Y.endo + 20 && p.vy > 0) p.vy = -p.vy * 0.8;
        p.el.setAttribute('transform', `translate(${p.x.toFixed(1)},${p.y.toFixed(1)})`);
        if (p.y > 600 || p.y < 0 || p.age > 9){ p.el.remove(); st.parts.splice(i,1); }
      }
    }
    raf = requestAnimationFrame(loop);
  }
  let ro = null;
  draw(); raf = requestAnimationFrame(loop);
  return {
    destroy(){ cancelAnimationFrame(raf); wrap.remove(); api.tip(null); },
    setPlaying(v){ st.playing = v; }, setSpeed(v){ st.speed = v; },
    focus(ids){ if (ids && ids[0] && INFO[ids[0]]) api.select({kicker:'Filtration barrier', title: INFO[ids[0]][0], html:`<p>${INFO[ids[0]][1]}</p>`}); },
    controls(el){
      const sl = (id, label, min, max, step, val, unit) => `<div class="slider"><label for="${id}">${label}</label><output id="${id}O">${val} ${unit}</output><input id="${id}" type="range" min="${min}" max="${max}" step="${step}" value="${val}"></div>`;
      el.innerHTML = `<h3>Presets</h3><div class="mods" id="pre">
        <button class="mod" data-kind="state" data-p="normal">Normal</button><button class="mod" data-kind="hormone" data-p="ang2">Angiotensin II</button>
        <button class="mod" data-kind="drug" data-p="nsaid">NSAID</button><button class="mod" data-kind="drug" data-p="acei">ACE inhibitor</button>
        <button class="mod" data-kind="disease" data-p="obst">Ureteric obstruction</button><button class="mod" data-kind="disease" data-p="hypo">Hypoalbuminaemia</button><button class="mod" data-kind="drug" data-p="sglt2">SGLT2 inhibitor (TGF)</button></div>
        <div class="moddesc" id="pdesc"></div>
        <h3>Forces</h3>
        ${sl('aff','Afferent arteriole resistance',0.5,2,0.05,st.aff,'×')}${sl('eff','Efferent arteriole resistance',0.5,2,0.05,st.eff,'×')}
        ${sl('pbs','Bowman’s space pressure',5,45,1,st.pbs,'mmHg')}${sl('pi0','Plasma oncotic pressure',10,35,1,st.pi0,'mmHg')}${sl('kf','Filtration coefficient Kf',3,15,0.5,st.kf,'mL/min/mmHg')}
        <h3>Result</h3><div class="readout" id="gro"></div>`;
      const ids = ['aff','eff','pbs','pi0','kf'], units = {aff:'×',eff:'×',pbs:'mmHg',pi0:'mmHg',kf:'mL/min/mmHg'};
      const sync = () => ids.forEach(k => { el.querySelector('#'+k).value = st[k]; el.querySelector('#'+k+'O').textContent = st[k] + ' ' + units[k]; });
      ids.forEach(k => el.querySelector('#'+k).addEventListener('input', e => { st[k] = +e.target.value; el.querySelector('#'+k+'O').textContent = st[k] + ' ' + units[k]; draw(); }));
      const P = {normal:[{aff:1,eff:1,pbs:15,pi0:25,kf:11.5},'Baseline: GFR ≈ 125 mL/min, RPF ≈ 600 mL/min, filtration fraction ≈ 20%.'],
        ang2:[{aff:1.2,eff:1.8,pbs:15,pi0:25,kf:10.5},'Ang II constricts the efferent more than the afferent arteriole → glomerular pressure rises, RPF falls, GFR is preserved and filtration fraction rises. This keeps GFR up in volume depletion and renal artery stenosis.'],
        nsaid:[{aff:1.7,eff:1,pbs:15,pi0:25,kf:11.5},'Prostaglandins normally dilate the afferent arteriole. NSAIDs remove them → afferent constriction → GFR falls, which matters when renal perfusion is already low (heart failure, cirrhosis, dehydration). Add an ACE inhibitor and a diuretic and you get the "triple whammy" AKI.'],
        acei:[{aff:1,eff:0.65,pbs:15,pi0:25,kf:11.5},'ACE inhibitors/ARBs dilate the efferent arteriole → glomerular pressure and GFR fall (an expected creatinine rise of up to 30%). This lowers hyperfiltration and proteinuria: renoprotection in diabetic CKD. Dangerous in bilateral renal artery stenosis.'],
        obst:[{aff:1,eff:1,pbs:35,pi0:25,kf:11.5},'Obstruction raises pressure in Bowman’s space and opposes filtration → GFR falls (post-renal AKI).'],
        hypo:[{aff:1,eff:1,pbs:15,pi0:14,kf:11.5},'Low plasma oncotic pressure favours filtration, but in nephrotic syndrome Kf is also reduced. Systemic oedema comes from capillary leak and renal Na⁺ retention.'],
        sglt2:[{aff:1.35,eff:1,pbs:15,pi0:25,kf:11.5},'More NaCl reaches the macula densa → adenosine constricts the afferent arteriole → intraglomerular pressure and hyperfiltration fall (expected initial GFR dip of ≈ 3–5 mL/min), which protects nephrons over years.']};
      el.querySelector('#pre').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const [v, d] = P[b.dataset.p]; Object.assign(st, v); sync(); draw(); el.querySelectorAll('#pre button').forEach(x => x.setAttribute('aria-pressed', x === b)); el.querySelector('#pdesc').innerHTML = `<div data-kind="${b.dataset.kind}">${d}</div>`; });
      const gro = el.querySelector('#gro');
      ro = C => gro.innerHTML = `<div class="${C.gfr<90?'flag':''}"><small>GFR</small><b>${C.gfr.toFixed(0)}</b> <small>mL/min</small></div><div><small>Renal plasma flow</small><b>${C.rpf.toFixed(0)}</b> <small>mL/min</small></div><div><small>Filtration fraction</small><b>${(C.ff*100).toFixed(0)}%</b></div><div><small>Glomerular capillary P</small><b>${C.pgc.toFixed(0)}</b> <small>mmHg</small></div><div><small>π at efferent end</small><b>${C.piE.toFixed(0)}</b> <small>mmHg</small></div><div><small>Net filtration P</small><b>${C.nfp.toFixed(1)}</b> <small>mmHg</small></div>`;
      ro(st.C);
    },
    tour: TOURS.glomerulus
  };
}

window.KidneyViews = { mountOrgan, mountNephron, mountGlom, SEGS };
})();
