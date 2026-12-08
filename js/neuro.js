// Neuron: live Hodgkin–Huxley simulation with channel gates, ion currents and pharmacology.
(function(){
const NS = 'http://www.w3.org/2000/svg';
function mountNeuron(stage, api){
  const st = {B:0, lido:false, V:-65, m:0.053, h:0.596, n:0.318, t:0, I:10, dur:1, freq:20, mode:'single', ko:4, temp:6.3, gNaF:1, gKF:1, shift:0, playing:true, speed:1, buf:[], drugs:new Set(), ip:[0, 0], gap:12};
  const WIN = 60;   // ms per sweep
  const wrap = document.createElement('div'); wrap.className = 'view';
  wrap.innerHTML = `<svg class="diagram" viewBox="0 0 1000 640" role="img" aria-label="Axon membrane with Na⁺ and K⁺ channels and a live action-potential trace"></svg>`;
  stage.appendChild(wrap);
  const svg = wrap.querySelector('svg');
  const TX0 = 70, TX1 = 980;
  const vY = v => 430 - (v + 100) / 160 * 230;
  const gY = g => 610 - g * 120;
  const tx = t => TX0 + (t % WIN) / WIN * (TX1 - TX0);
  const INFO = {
    nav:['Voltage-gated Na⁺ channel (Nav1.x)','Four domains, each with a voltage sensor (S4). Depolarisation opens the activation gate (m) within ≈ 0.1 ms; the inactivation "ball" (h, the IFM motif) closes it about 1 ms later. Inactivation is what makes the absolute refractory period.\n\nDrugs: local anaesthetics (lidocaine, bupivacaine) bind from inside and prefer open/inactivated channels (use-dependence); tetrodotoxin (puffer fish) and saxitoxin plug the outer pore. Disease: SCN9A (Nav1.7) gain → erythromelalgia; loss → congenital insensitivity to pain; SCN1A → Dravet syndrome.'],
    kv:['Voltage-gated K⁺ channel (delayed rectifier)','Opens slowly (n gate) in response to depolarisation and closes slowly, which repolarises the membrane and causes the after-hyperpolarisation (relative refractory period).\n\nBlocked by tetraethylammonium (TEA) and 4-aminopyridine (dalfampridine, improves walking in multiple sclerosis by prolonging action potentials in demyelinated axons). Disease: KCNA1 (Kv1.1) → episodic ataxia type 1. Related K⁺ channels: KCNQ2/3 carry the M-current, and their loss causes self-limited familial neonatal epilepsy.'],
    leak:['Leak channels & Na⁺/K⁺-ATPase','K2P leak channels set the resting potential close to EK. The pump restores gradients over many spikes; a single action potential lets in only a few pmol of Na⁺ per cm² of membrane (≈ 3–4 × 10⁻¹² mol/cm² in the squid axon), a tiny fraction of the cell’s Na⁺.'],
  };
  function drawStatic(){
    let s = `<rect x="0" y="0" width="1000" height="70" fill="var(--interst)"/><text class="lbl-m" x="12" y="18">EXTRACELLULAR  high Na⁺ · [K⁺]o ${st.ko} mM</text>
      <rect x="0" y="70" width="1000" height="22" fill="var(--mem)" opacity=".35"/><rect x="0" y="92" width="1000" height="58" fill="var(--cyto)"/><text class="lbl-m" x="12" y="142">AXOPLASM  high K⁺ · low Na⁺</text>`;
    [140, 420, 700].forEach((x, i) => s += `<g class="hot" data-id="nav" id="nav${i}" transform="translate(${x} 81)"></g>`);
    [280, 560, 840].forEach((x, i) => s += `<g class="hot" data-id="kv" id="kv${i}" transform="translate(${x} 81)"></g>`);
    s += `<g class="hot" data-id="leak" transform="translate(960 81)"><circle r="14" fill="var(--t-pump)"/><text y="3" text-anchor="middle" font-size="8" font-weight="700" fill="var(--panel)">ATP</text></g>`;
    s += `<g id="ions"></g>`;
    // V trace frame
    s += `<rect x="${TX0}" y="170" width="${TX1-TX0}" height="270" fill="var(--panel)" stroke="var(--line)" rx="6"/>`;
    [-80,-40,0,40].forEach(v => s += `<line x1="${TX0}" x2="${TX1}" y1="${vY(v)}" y2="${vY(v)}" stroke="var(--line)"/><text class="lbl-m" x="${TX0-6}" y="${vY(v)+3}" text-anchor="end">${v}</text>`);
    s += `<text class="lbl-m" x="${TX0-6}" y="184" text-anchor="end">mV</text>`;
    const ENa = 50, EK = ek();
    s += `<line x1="${TX0}" x2="${TX1}" y1="${vY(ENa)}" y2="${vY(ENa)}" stroke="#f2a33a" stroke-dasharray="4 4"/><text class="lbl-m" x="${TX1-4}" y="${vY(ENa)-4}" text-anchor="end" fill="#f2a33a">E_Na +50</text>`;
    s += `<line x1="${TX0}" x2="${TX1}" y1="${vY(EK)}" y2="${vY(EK)}" stroke="#a77de8" stroke-dasharray="4 4"/><text class="lbl-m" x="${TX1-4}" y="${vY(EK)+12}" text-anchor="end" fill="#a77de8">E_K ${EK.toFixed(0)}</text>`;
    s += `<path id="vtr" stroke="var(--eosin)" stroke-width="2.5" fill="none"/><path id="itr" stroke="var(--muted)" stroke-width="1.5" fill="none"/><line id="vcur" y1="170" y2="440" stroke="var(--hema)" stroke-width="1.5"/>`;
    // gates frame
    s += `<rect x="${TX0}" y="470" width="${TX1-TX0}" height="150" fill="var(--panel)" stroke="var(--line)" rx="6"/>`;
    s += `<path id="gm" stroke="#f2a33a" stroke-width="2" fill="none"/><path id="gh" stroke="#e5484d" stroke-width="2" fill="none"/><path id="gn" stroke="#a77de8" stroke-width="2" fill="none"/>`;
    s += `<text x="${TX0+8}" y="488" font-size="12" font-weight="700" fill="#f2a33a">m (Na⁺ activation)</text><text x="${TX0+160}" y="488" font-size="12" font-weight="700" fill="#e5484d">h (Na⁺ inactivation)</text><text x="${TX0+320}" y="488" font-size="12" font-weight="700" fill="#a77de8">n (K⁺ activation)</text><text class="lbl-m" x="${TX1-6}" y="488" text-anchor="end">gating variables 0–1 · ${WIN} ms sweep</text>`;
    svg.innerHTML = s;
  }
  // E_K shifts from the HH value (−77 mV at the reference [K⁺]o) by the Nernst equation at the chosen temperature
  function ek(){ const rtf = 8.314 * (273.15 + st.temp) / 96485 * 1000; return -77 + rtf * Math.log(st.ko / 4); }
  function channels(){
    const pNa = Math.pow(st.m, 3) * st.h * st.gNaF, pK = Math.pow(st.n, 4) * st.gKF;
    const nav = o => `<rect x="-14" y="-14" width="10" height="28" rx="3" fill="var(--t-channel)"/><rect x="${4 + o*6}" y="-14" width="10" height="28" rx="3" fill="var(--t-channel)"/><circle cx="${-2 + o*3}" cy="${18}" r="5" fill="${st.h < 0.3 ? 'var(--bad)' : 'var(--muted)'}"/>${st.drugs.has('ttx') ? '<path d="M-10 -22 l20 0" stroke="var(--bad)" stroke-width="5"/>' : ''}`;
    const kv = o => `<rect x="-14" y="-14" width="10" height="28" rx="3" fill="var(--t-carrier)"/><rect x="${4 + o*6}" y="-14" width="10" height="28" rx="3" fill="var(--t-carrier)"/>${st.drugs.has('tea') ? '<path d="M-10 -22 l20 0" stroke="var(--bad)" stroke-width="5"/>' : ''}`;
    for (let i = 0; i < 3; i++){ const a = svg.querySelector('#nav'+i), b = svg.querySelector('#kv'+i); if (a) a.innerHTML = nav(Math.min(1, pNa*3)) + `<text y="-20" text-anchor="middle" font-size="10" fill="var(--fg)">Nav</text>`; if (b) b.innerHTML = kv(Math.min(1, pK*2)) + `<text y="-20" text-anchor="middle" font-size="10" fill="var(--fg)">Kv</text>`; }
    return {pNa, pK};
  }
  function deriv(V, m, h, n, Iext){
    const phi = Math.pow(3, (st.temp - 6.3) / 10), Vm = V - st.shift;
    const am = Math.abs(Vm + 40) < 1e-6 ? 1 : 0.1*(Vm + 40) / (1 - Math.exp(-(Vm + 40)/10)), bm = 4*Math.exp(-(Vm + 65)/18);
    const ah = 0.07*Math.exp(-(Vm + 65)/20), bh = 1/(1 + Math.exp(-(Vm + 35)/10));
    const an = Math.abs(V + 55) < 1e-6 ? 0.1 : 0.01*(V + 55)/(1 - Math.exp(-(V + 55)/10)), bn = 0.125*Math.exp(-(V + 65)/80);
    const gNa = 120 * st.gNaF * (st.lido ? 0.85 * (1 - st.B) : 1), gK = 36 * st.gKF, EK = ek(), EL = -54.4 + (EK + 77)*0.3;
    const INa = gNa * m*m*m*h * (V - 50), IK = gK * n*n*n*n * (V - EK), IL = 0.3 * (V - EL);
    return {dV: Iext - INa - IK - IL, dm: phi*(am*(1 - m) - bm*m), dh: phi*(ah*(1 - h) - bh*h), dn: phi*(an*(1 - n) - bn*n), INa, IK};
  }
  function stim(t){
    const tt = t % WIN;
    if (st.mode === 'single') return tt >= 5 && tt < 5 + st.dur ? st.I : 0;
    if (st.mode === 'pair') return (tt >= 5 && tt < 5 + st.dur) || (tt >= 5 + st.gap && tt < 5 + st.gap + st.dur) ? st.I : 0;
    if (st.mode === 'train'){ const per = 1000 / st.freq; return (tt % per) < st.dur ? st.I : 0; }
    return st.I * 0.35;
  }
  function step(dtms){
    const h = 0.01; let k = Math.round(dtms / h);
    while (k-- > 0){
      const I = stim(st.t), d = deriv(st.V, st.m, st.h, st.n, I);
      st.V += h * d.dV; st.m += h * d.dm; st.h += h * d.dh; st.n += h * d.dn; st.t += h;
      // use-dependent local-anaesthetic block: binds open (m³h) and inactivated (1 − h) channels, unbinds slowly at rest
      if (st.lido) st.B += h * ((0.5 * st.m * st.m * st.m * st.h + 0.08 * Math.max(0, 0.5 - st.h)) * (1 - st.B) - st.B / 400); else st.B = 0;
      st.lastI = d; st.lastStim = I;
      if (Math.round(st.t / h) % 5 === 0){ st.buf.push([st.t, st.V, st.m, st.h, st.n, I]); }
      if (st.t % WIN < h){ st.buf = []; }
    }
  }
  function render(){
    const b = st.buf; if (!b.length) return;
    let dv = '', dm = '', dh = '', dn = '', di = '';
    b.forEach(([t, V, m, h, n, I], i) => { const x = tx(t).toFixed(1), c = i ? 'L' : 'M'; dv += c + x + ' ' + vY(V).toFixed(1); dm += c + x + ' ' + gY(m).toFixed(1); dh += c + x + ' ' + gY(h).toFixed(1); dn += c + x + ' ' + gY(n).toFixed(1); di += c + x + ' ' + (432 - I*0.6).toFixed(1); });
    svg.querySelector('#vtr').setAttribute('d', dv); svg.querySelector('#gm').setAttribute('d', dm); svg.querySelector('#gh').setAttribute('d', dh); svg.querySelector('#gn').setAttribute('d', dn); svg.querySelector('#itr').setAttribute('d', di);
    const x = tx(st.t); const c = svg.querySelector('#vcur'); c.setAttribute('x1', x); c.setAttribute('x2', x);
    const {pNa, pK} = channels();
    // ions through channels
    const ions = svg.querySelector('#ions');
    if (Math.random() < pNa * 6) addIon('Na', [140, 420, 700][Math.floor(Math.random()*3)], 30, 125);
    if (Math.random() < pK * 3) addIon('K', [280, 560, 840][Math.floor(Math.random()*3)], 125, 30);
    st.ip.forEach(() => {});
    ions.querySelectorAll('g').forEach(g => { const a = +g.dataset.a + 1; g.dataset.a = a; const u = a / 30; if (u >= 1){ g.remove(); return; } const y0 = +g.dataset.y0, y1 = +g.dataset.y1; g.setAttribute('transform', `translate(${g.dataset.x} ${y0 + (y1 - y0)*u})`); g.style.opacity = 1 - u*u; });
    vr && vr();
  }
  function addIon(sp, x, y0, y1){ const S = SP[sp]; const g = document.createElementNS(NS, 'g'); g.dataset.a = 0; g.dataset.x = x + (Math.random()-0.5)*8; g.dataset.y0 = y0; g.dataset.y1 = y1; g.innerHTML = `<circle r="8" fill="${S.c}" stroke="#0003"/><text y="3" text-anchor="middle" font-size="7.5" font-weight="700" fill="#161826" font-family="var(--font-m)">${S.s}</text>`; svg.querySelector('#ions').appendChild(g); }
  let last = performance.now(), raf;
  function loop(now){
    const dt = Math.min(0.05, (now - last)/1000); last = now;
    if (st.playing){ step(dt * 1000 * 0.02 * st.speed * 3); render(); }
    raf = requestAnimationFrame(loop);
  }
  svg.addEventListener('click', e => { const g = e.target.closest('.hot'); if (!g) return; const [t, d] = INFO[g.dataset.id]; api.select({kicker:'Axon membrane', title:t, html: d.split('\n\n').map(p => `<p>${p}</p>`).join('')}); });
  svg.addEventListener('mousemove', e => { const g = e.target.closest('.hot'); if (!g){ api.tip(null); return; } api.tip(e, INFO[g.dataset.id][0], 'click for detail'); });
  svg.addEventListener('mouseleave', () => api.tip(null));
  let vr = null;
  drawStatic(); raf = requestAnimationFrame(loop);
  const DRUGS = {
    ttx:['drug','Tetrodotoxin','Plugs the Na⁺ channel pore from outside. No upstroke at all; the stimulus just produces a passive blip.', () => st.gNaF = st.drugs.has('lido') ? 0 : 0],
    lido:['drug','Lidocaine','Use-dependent Na⁺ channel block, simulated here: the drug binds open and inactivated channels and leaves slowly (τ ≈ 0.4 s) at rest, on top of a small tonic block. At 10 Hz block stays partial and every spike gets through; at 60–100 Hz it builds up within a few spikes until they fail. Try a pulse train at both rates. That is why fast-firing pain fibres and tachyarrhythmias are blocked first (class Ib action in the heart).'],
    tea:['drug','TEA / 4-AP','K⁺ channel block → slow repolarisation, broadened action potential, repetitive firing. 4-AP (dalfampridine) is used in multiple sclerosis; its relative 3,4-diaminopyridine (amifampridine) prolongs presynaptic depolarisation in Lambert–Eaton syndrome.'],
    hypoca:['state','Hypocalcaemia','Less extracellular Ca²⁺ screens fewer surface charges, so Na⁺ channels activate at more negative voltages (gating shift). Nerves fire spontaneously: tetany, Chvostek and Trousseau signs.'],
  };
  function applyDrugs(){
    st.gNaF = st.drugs.has('ttx') ? 0 : 1; st.lido = st.drugs.has('lido');
    st.gKF = st.drugs.has('tea') ? 0.12 : 1;
    st.shift = st.drugs.has('hypoca') ? -12 : 0;
  }
  return {
    destroy(){ cancelAnimationFrame(raf); wrap.remove(); api.tip(null); },
    setPlaying(v){ st.playing = v; }, setSpeed(v){ st.speed = v; },
    focus(ids){ const k = ids && ids[0]; if (k && INFO[k]){ const [t, d] = INFO[k]; api.select({kicker:'Axon membrane', title:t, html: d.split('\n\n').map(p => `<p>${p}</p>`).join('')}); } if (k === 'mode:pair'){ st.mode = 'pair'; st.gap = 4; syncCtl && syncCtl(); } if (k === 'mode:single'){ st.mode = 'single'; syncCtl && syncCtl(); } if (k === 'mode:train'){ st.mode = 'train'; syncCtl && syncCtl(); } },
    controls(el){
      el.innerHTML = `<h3>Stimulus</h3><div class="mods" id="nmode">${[['single','Single pulse'],['pair','Paired pulses (refractory)'],['train','Pulse train'],['dc','Constant current']].map(([k,l]) => `<button class="mod" data-kind="state" data-m="${k}" aria-pressed="${st.mode===k}">${l}</button>`).join('')}</div>
        <div style="margin-top:12px"></div>
        <div class="slider"><label for="nI">Stimulus amplitude</label><output id="nIO">${st.I} µA/cm²</output><input id="nI" type="range" min="0" max="40" step="0.5" value="${st.I}"></div>
        <div class="slider"><label for="ngap">Paired-pulse interval</label><output id="ngapO">${st.gap} ms</output><input id="ngap" type="range" min="2" max="30" step="0.5" value="${st.gap}"></div>
        <div class="slider"><label for="nfreq">Train frequency</label><output id="nfreqO">${st.freq} Hz</output><input id="nfreq" type="range" min="5" max="200" step="1" value="${st.freq}"></div>
        <h3>Environment</h3>
        <div class="slider"><label for="nko">Extracellular K⁺</label><output id="nkoO">${st.ko} mM</output><input id="nko" type="range" min="1" max="12" step="0.1" value="${st.ko}"></div>
        <div class="slider"><label for="ntemp">Temperature (squid axon)</label><output id="ntempO">${st.temp} °C</output><input id="ntemp" type="range" min="0" max="30" step="0.1" value="${st.temp}"></div>
        <h3>Drugs & conditions</h3><div class="mods" id="ndr">${Object.entries(DRUGS).map(([k,[kind,l]]) => `<button class="mod" data-kind="${kind}" data-d="${k}" aria-pressed="false">${l}</button>`).join('')}</div>
        <div class="moddesc" id="ndd"></div>
        <h3>Live readout</h3><div class="readout" id="nro"></div>
        <p class="empty" style="margin-top:10px">Hodgkin–Huxley (1952) squid giant-axon equations (E_Na +50 mV, E_K −77 mV, rest −65 mV at 6.3 °C), integrated at 10 µs steps in your browser; temperature scales the gating rates with Q₁₀ = 3. Changing [K⁺]o shifts E_K by the Nernst equation. Mammalian neurons rest nearer −70 mV with E_K ≈ −90 mV and spike faster at 37 °C, but the mechanism is the same. The grey trace at the bottom of the voltage panel is the stimulus.</p>`;
      const bind = (id, key, unit) => { const i = el.querySelector('#'+id), o = el.querySelector('#'+id+'O'); i.addEventListener('input', () => { st[key] = +i.value; o.textContent = st[key] + ' ' + unit; if (key === 'ko') drawStatic(); }); };
      bind('nI','I','µA/cm²'); bind('ngap','gap','ms'); bind('nfreq','freq','Hz'); bind('nko','ko','mM'); bind('ntemp','temp','°C');
      const modes = el.querySelector('#nmode');
      syncCtl = () => modes.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.m === st.mode)) || (el.querySelector('#ngap').value = st.gap, el.querySelector('#ngapO').textContent = st.gap + ' ms');
      modes.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; st.mode = b.dataset.m; syncCtl(); });
      el.querySelector('#ndr').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const k = b.dataset.d; st.drugs.has(k) ? st.drugs.delete(k) : st.drugs.add(k); b.setAttribute('aria-pressed', st.drugs.has(k)); applyDrugs(); el.querySelector('#ndd').innerHTML = [...st.drugs].map(d => `<div data-kind="${DRUGS[d][0]}"><b>${DRUGS[d][1]}.</b> ${DRUGS[d][2]}</div>`).join(''); });
      const nro = el.querySelector('#nro');
      let f = 0; vr = () => { if (f++ % 6) return; const d = st.lastI || {INa:0, IK:0}; nro.innerHTML = `<div><small>Membrane potential</small><b>${st.V.toFixed(1)}</b> <small>mV</small></div><div><small>Na⁺ open probability (m³h)</small><b>${(Math.pow(st.m,3)*st.h).toFixed(3)}</b></div><div><small>I<sub>Na</sub></small><b>${d.INa.toFixed(0)}</b> <small>µA/cm²</small></div><div><small>I<sub>K</sub></small><b>${d.IK.toFixed(0)}</b> <small>µA/cm²</small></div><div><small>E<sub>K</sub></small><b>${ek().toFixed(0)}</b> <small>mV</small></div><div><small>h (available Na⁺ channels)</small><b>${st.h.toFixed(2)}</b></div>${st.lido ? `<div class="${st.B > 0.4 ? 'flag' : ''}"><small>Na⁺ channels blocked by lidocaine</small><b>${Math.round((1 - 0.85 * (1 - st.B)) * 100)}%</b></div>` : ''}`; };
    },
    tour: TOURS.neuron
  };
  var syncCtl;
}
window.NeuroViews = { mountNeuron };
})();
