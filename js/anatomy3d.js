// Anatomy3D: the full BodyParts3D model (2,234 separately selectable meshes) laid out like a modern anatomy atlas.
// Geometry: BodyParts3D 4.0 © The Database Center for Life Science, CC BY 4.0, as simplified and packed by
// Human Atlas (github.com/ashemag/human-atlas, MIT). Units are metres, Y up, feet at y = 0, patient faces +z.
// Body3D (body3d.js) uses this whenever the page is served over http(s); otherwise it keeps its own schematic body.
(function(){
const BASE = 'assets/anatomy/';
const SYS = [
  ['skeletal','Skeleton','#e2d9ba','Bones support the body, protect organs, anchor muscles, store calcium and phosphate and make blood cells in their marrow.'],
  ['muscular','Muscles','#a85b50','Skeletal muscles move joints by pulling on their attachments, hold posture and produce heat.'],
  ['cardiac','Heart','#b96760','A four-chambered muscular pump. Its valves keep blood moving forward through the lungs and the body.'],
  ['arterial','Arteries','#c05245','Arteries carry blood away from the heart: to the body, or (pulmonary arteries) to the lungs.'],
  ['venous','Veins','#527c9f','Veins return blood to the heart and hold about two-thirds of the blood volume.'],
  ['nervous','Nervous system','#d8b565','The brain, spinal cord and nerves sense, decide and control movement and automatic body functions.'],
  ['sensory','Sense organs','#b0c8ce','The eye and its accessory structures, and other special-sense organs.'],
  ['respiratory','Respiratory','#b98991','Airways carry air to the lungs, where oxygen and carbon dioxide cross between air and blood.'],
  ['digestive','Digestive','#b8916b','The gut breaks food down and absorbs it; the liver, gallbladder and pancreas add bile and enzymes.'],
  ['urinary','Urinary','#b47961','The kidneys filter blood and set fluid, salt and acid–base balance; urine drains to the bladder.'],
  ['endocrine','Endocrine','#c5a09a','Glands that release hormones into the blood to coordinate metabolism, growth, stress and reproduction.'],
  ['lymphatic','Lymphatic & immune','#879f7c','Lymphoid organs and vessels that return tissue fluid and mount immune responses.'],
  ['reproductive','Reproductive','#bda098','Male reproductive organs: sperm production, maturation and transport, and sex hormones.'],
  ['connective','Ligaments & cartilage','#aec3bb','Ligaments, membranes and tendons that bind and support other structures.'],
  ['integumentary','Skin','#ba9b7d','The body surface: a barrier that also senses and helps control temperature.'],
];
const SYSI = Object.fromEntries(SYS.map((s, i) => [s[0], i]));
const LAYERS = [
  ['organs', 'Skeleton & organs', ['skeletal','nervous','sensory','cardiac','respiratory','digestive','urinary','endocrine','lymphatic','reproductive','connective']],
  ['skeleton', 'Skeleton only', ['skeletal','connective']],
  ['muscles', 'Muscles', ['skeletal','muscular','connective']],
  ['vessels', 'Heart & vessels', ['skeletal','cardiac','arterial','venous']],
  ['nerves', 'Brain & nerves', ['skeletal','nervous','sensory']],
  ['viscera', 'Organs only', ['cardiac','respiratory','digestive','urinary','endocrine','lymphatic','reproductive']],
  ['all', 'Everything', SYS.map(s => s[0]).filter(s => s !== 'integumentary')],
];
const REGIONS = [
  ['head','Head & neck', c => c[1] > 1.42 && Math.abs(c[0]) < .16],
  ['arms','Arms & hands', c => Math.abs(c[0]) > .165 && c[1] > .66],
  ['chest','Chest', c => c[1] > 1.12 && c[1] <= 1.42],
  ['abdomen','Abdomen & pelvis', c => c[1] > .76 && c[1] <= 1.12],
  ['legs','Legs & feet', c => c[1] <= .76],
];
// organ cards shown under "Organs in 3D" (Corpus organ ids; each opens the zoom ladder)
const CARDS = ['heart','brain','liver','kidney','stomach','lungs','smallint','colon','pancreas','spleen','bladder','skeleton'];
const ALIAS = {lungs:'trachea'};   // BodyParts3D models the bronchial tree but not lung tissue

// which Corpus organ (body3d ORGANS id) a BodyParts3D part belongs to, and its display system
function classify(name, sys){
  const n = name.toLowerCase();
  if (/hepatovenous segment|lobe of liver/.test(n)) return ['liver','digestive'];
  if (sys === 'cardiac' && /lateral ventricle|third ventricle|fourth ventricle|interventricular foramen/.test(n)) return ['brain','nervous'];
  if (/papillary muscle/.test(n)) return ['heart','cardiac'];
  if (sys === 'cardiac') return ['heart', sys];
  if (/gallbladder|cystic duct/.test(n)) return ['gallbladder', sys];
  if (sys === 'digestive'){
    if (/pancrea/.test(n)) return ['pancreas', sys];
    if (n === 'stomach') return ['stomach', sys];
    if (/esophag/.test(n)) return ['esophagus', sys];
    if (/duodenum|jejunum|ileum|mesentery of small/.test(n)) return ['smallint', sys];
    if (/colon|rectum|appendix|taenia|ileocecal|mesoappendix|mesocolon|anal/.test(n)) return ['colon', sys];
    if (/hepatic|biliary|bile|caudate/.test(n)) return ['liver', sys];
  }
  if (n === 'spleen') return ['spleen', sys];
  if (/thymus/.test(n)) return ['thymus', sys];
  if (/kidney/.test(n)) return ['kidney', sys];
  if (/ureter/.test(n)) return ['ureter', sys];
  if (/urinary bladder|urethra/.test(n)) return ['bladder', sys];
  if (/adrenal/.test(n)) return ['adrenal', sys];
  if (/pituitary/.test(n)) return ['pituitary', sys];
  if (sys === 'respiratory' && /trachea|bronch/.test(n)) return ['trachea', sys];
  if (sys === 'nervous') return [n === 'cerebellum' ? 'cerebellum' : /nerve|ganglion|branch/.test(n) ? 'nerves' : 'brain', sys];
  if (sys === 'arterial') return ['aorta', sys];
  if (sys === 'venous') return ['veins', sys];
  if (sys === 'skeletal') return ['skeleton', sys];
  if (sys === 'muscular') return [n === 'diaphragm' ? null : 'muscle', sys];
  if (n === 'skin') return ['skin', sys];
  return [null, sys];
}

let R = null, atlasP = null;
const supported = () => /^https?:$/.test(location.protocol) && typeof DecompressionStream !== 'undefined' && typeof fetch !== 'undefined';
const getAtlas = () => atlasP || (atlasP = fetch(BASE + 'atlas.json').then(r => { if (!r.ok) throw new Error('atlas'); return r.json(); }));
async function loadChunk(c){
  const r = await fetch(c.url); if (!r.ok) throw new Error('chunk ' + c.url);
  const raw = await r.arrayBuffer(), sig = new Uint8Array(raw, 0, 2);
  // a host may already have undone the gzip (Content-Encoding); only decompress real gzip bytes
  const buf = sig[0] === 0x1f && sig[1] === 0x8b ? await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer() : raw;
  if (buf.byteLength !== c.bytes) throw new Error('incomplete ' + c.url);
  return buf;
}
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]);
const ico = {
  search:'<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg>',
  arrow:'<svg viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
  plus:'<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M11 8v6M8 11h6M20 20l-4-4"/></svg>',
  minus:'<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M8 11h6M20 20l-4-4"/></svg>',
  reset:'<svg viewBox="0 0 24 24"><path d="M4 12a8 8 0 1 0 2.6-5.9"/><path d="M4 4v5h5"/></svg>',
  eye:'<svg viewBox="0 0 24 24"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>',
  info:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/></svg>',
};
// small body silhouette with one region lit, for the Regions list
function regionIcon(k){
  const lit = {head:'M15 2.5a3.6 3.6 0 1 1 0 7.2 3.6 3.6 0 0 1 0-7.2zM13 9.6h4v2.4h-4z', chest:'M10 12h10v8H10z', abdomen:'M10 20h10v8.5H10z', arms:'M5.6 12.4h4.2l-.9 14.6H6.2zM20.2 12.4h4.2l-.6 14.6h-2.7z', legs:'M10.4 28.5h4.2l-.4 16H11zM15.4 28.5h4.2l-.6 16h-3.2z'}[k];
  return `<svg viewBox="0 0 30 46" class="rgi"><path d="M15 2.5a3.6 3.6 0 1 1 0 7.2 3.6 3.6 0 0 1 0-7.2zM13 9.6h4v2.4h-4zM10 12h10v16.5H10zM5.6 12.4h4.2l-.9 14.6H6.2zM20.2 12.4h4.2l-.6 14.6h-2.7zM10.4 28.5h4.2l-.4 16H11zM15.4 28.5h4.2l-.6 16h-3.2z" fill="currentColor" opacity=".28"/><path d="${lit}" fill="#6f7dff"/></svg>`;
}

function init(host, api, ORGANS, onFail){
  if (R && !R.failed){ host.appendChild(R.wrap); try { R.wrap.getAnimations().forEach(a => { if (a.effect && a.effect.getComputedTiming().fill === 'forwards') a.cancel(); }); } catch(_){} R.wrap.style.pointerEvents = ''; R.wrap.style.transformOrigin = '';  R.api = api; R.resize(); R.running = true; R.dirty = true; return R; }
  const wrap = document.createElement('div'); wrap.className = 'view a3';
  wrap.innerHTML = `<div class="a3c"></div>
    <aside class="a3l">
      <label class="a3s">${ico.search}<input type="search" placeholder="Find a structure…" aria-label="Find a structure" autocomplete="off"><kbd>/</kbd></label>
      <div class="a3res" hidden></div>
      <div class="a3h"><span>Organs in 3D</span><b class="a3n">${CARDS.length}</b></div>
      <div class="a3cards">${CARDS.map(k => `<button type="button" class="a3card" data-organ="${k}"><span class="th"></span><span>${esc(k === 'lungs' ? 'Airways' : ORGANS[k].name.replace(/ &.*/, ''))}</span></button>`).join('')}</div>
      <div class="a3tabs" role="tablist"><button type="button" data-tab="regions" aria-selected="true">Regions</button><button type="button" data-tab="systems" aria-selected="false">Systems</button><button type="button" data-tab="layers" aria-selected="false">Layers</button></div>
      <div class="a3pane"></div>
      <div class="a3foot"><button type="button" class="a3pill" data-a="labels" aria-pressed="false">${ico.eye}Smart labels</button><button type="button" class="a3pill" data-a="credits">${ico.info}Source &amp; credits</button></div>
    </aside>
    <div class="a3badge">Visible structures: <b>0</b></div>
    <div class="a3zoom"><button type="button" data-z="out" aria-label="Zoom out">${ico.minus}</button><button type="button" data-z="in" aria-label="Zoom in">${ico.plus}</button><button type="button" data-z="reset" aria-label="Reset view">${ico.reset}</button></div>
    <div class="a3gizmo" aria-label="Orientation"><button type="button" data-v="top" style="left:26px;top:4px">S</button><button type="button" data-v="right" style="left:4px;top:26px">R</button><button type="button" data-v="front" class="on" style="left:26px;top:26px">A</button><button type="button" data-v="left" style="left:48px;top:26px">L</button><button type="button" data-v="bottom" style="left:26px;top:48px">I</button></div>
    <div class="a3bar">
      <div class="a3seg" role="group" aria-label="View">${[['front','Front'],['back','Back'],['side','Side'],['persp','Perspective']].map(([v,l]) => `<button type="button" data-v="${v}" aria-pressed="${v === 'front'}">${l}</button>`).join('')}</div>
      <div class="a3spread"><div><span>Spread structures apart</span><b>0%</b></div><input type="range" min="0" max="100" value="0" aria-label="Spread structures apart"><button type="button" data-a="unspread" aria-label="Reassemble">${ico.reset}</button></div>
    </div>
    <div class="a3load"><div>Loading anatomy <b>0%</b></div><i><s></s></i><small>BodyParts3D · 2,234 structures</small></div>
    <div class="a3labels"></div>`;
  host.appendChild(wrap);
  const $ = s => wrap.querySelector(s);

  const renderer = new THREE.WebGLRenderer({antialias:true, alpha:false, powerPreference:'high-performance'});
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.outputEncoding = THREE.sRGBEncoding; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
  renderer.setClearColor(0x0b0b0c, 1);
  $('.a3c').appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, .01, 60);
  const controls = new THREE.OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true; controls.dampingFactor = .085; controls.minDistance = .08; controls.maxDistance = 9;
  controls.addEventListener('change', () => { S.dirty = true; });
  scene.add(new THREE.HemisphereLight(0xffffff, 0x30343a, .75));
  const key = new THREE.DirectionalLight(0xfff6ec, 1.6); key.position.set(-2, 4, 3); scene.add(key);
  const fill = new THREE.DirectionalLight(0xdfe8ff, .6); fill.position.set(2.5, 1.5, 2); scene.add(fill);
  const rim = new THREE.DirectionalLight(0xe9f0ff, 1.1); rim.position.set(1.5, 2, -3); scene.add(rim);

  const S = {atlas:null, parts:[], center:[], region:[], organ:[], sys:[], on:new Set(LAYERS[0][2]), regionF:null, sel:new Set(), selOrgan:null, hover:-1,
    isolate:false, spread:0, skin:0, dirty:true, ready:false, labels:false, tab:'regions', st:null};
  // per-part state lives in textures the shaders read: xyz = spread offset, w = visible; second texture = highlight
  const TW = 4096, stateA = new Float32Array(TW * 4), stateB = new Uint8Array(TW * 4);
  const texA = new THREE.DataTexture(stateA, TW, 1, THREE.RGBAFormat, THREE.FloatType), texB = new THREE.DataTexture(stateB, TW, 1, THREE.RGBAFormat);
  const shared = {partState:{value:texA}, partHi:{value:texB}, stateW:{value:TW}};
  const VHEAD = 'attribute float partIndex; uniform sampler2D partState; uniform sampler2D partHi; uniform float stateW; varying float vVis; varying float vHi; varying float vGhost;\n';
  const VBODY = 'vec2 sUv = vec2((partIndex + .5) / stateW, .5); vec4 pst = texture2D(partState, sUv); transformed += pst.xyz; vec4 phi = texture2D(partHi, sUv); vVis = pst.w; vHi = phi.r; vGhost = phi.g;';
  const mats = SYS.map(([id,, color]) => {
    const skin = id === 'integumentary';
    const m = new THREE.MeshStandardMaterial({color:new THREE.Color(color).convertSRGBToLinear(), roughness:.56, metalness:.04, side:THREE.DoubleSide, transparent:skin, opacity:skin ? .12 : 1, depthWrite:!skin});
    m.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, shared);
      sh.vertexShader = VHEAD + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + VBODY);
      sh.fragmentShader = 'varying float vVis; varying float vHi; varying float vGhost;\n' + sh.fragmentShader
        .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif (vVis < .5) discard;\nif (vGhost > .5 && mod(floor(gl_FragCoord.x) + 3. * floor(gl_FragCoord.y), 7.) > .5) discard;')
        .replace('#include <color_fragment>', '#include <color_fragment>\nif (vGhost > .5) diffuseColor.rgb *= .55;\ndiffuseColor.rgb = mix(diffuseColor.rgb, vec3(.42, .5, 1.), vHi * .32);');
    };
    return m;
  });
  // GPU picking: every part draws its index as a colour into a 1×1 target under the pointer
  const pickMat = new THREE.ShaderMaterial({uniforms:shared, side:THREE.DoubleSide,
    vertexShader: VHEAD + 'varying float vId; void main(){ vec3 transformed = position; ' + VBODY + ' vId = partIndex + 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(transformed, 1.); }',
    fragmentShader: 'varying float vVis; varying float vHi; varying float vGhost; varying float vId; void main(){ if (vVis < .5 || vGhost > .5) discard; gl_FragColor = vec4(mod(vId, 256.) / 255., floor(vId / 256.) / 255., 0., 1.); }'});
  const pickScene = new THREE.Scene(), pickRT = new THREE.WebGLRenderTarget(1, 1), pickPx = new Uint8Array(4);
  const skinMeshes = [];

  function setView(v, animate = true){
    const t = new THREE.Vector3(0, .8, 0), d = 4.3;
    const pos = {front:[0, .9, d], back:[0, .9, -d], side:[-d, .9, 0], right:[-d, .9, 0], left:[d, .9, 0], persp:[2, 1.45, 3.7], top:[0, d + .8, .02], bottom:[0, -d + .8, .02]}[v] || [0, .9, d];
    wrap.querySelectorAll('.a3seg [data-v]').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === v || (v === 'right' && b.dataset.v === 'side')));
    wrap.querySelectorAll('.a3gizmo [data-v]').forEach(b => b.classList.toggle('on', b.dataset.v === v || (v === 'front' && b.dataset.v === 'front')));
    fly(new THREE.Vector3(...pos), t, animate);
  }
  function fly(to, toT, animate = true){
    if (!animate){ camera.position.copy(to); controls.target.copy(toT); controls.update(); S.dirty = true; return; }
    S.fly = {t0:performance.now(), from:camera.position.clone(), fromT:controls.target.clone(), to, toT};
  }
  function zoomBy(f){ const dir = camera.position.clone().sub(controls.target); const len = THREE.MathUtils.clamp(dir.length() * f, controls.minDistance, controls.maxDistance); fly(controls.target.clone().add(dir.setLength(len)), controls.target.clone()); }
  function frameParts(ids){
    if (!ids.length) return;
    const b = new THREE.Box3(); ids.forEach(i => { const p = S.parts[i]; b.expandByPoint(new THREE.Vector3(...p.bounds[0]).add(off(i))); b.expandByPoint(new THREE.Vector3(...p.bounds[1]).add(off(i))); });
    const c = b.getCenter(new THREE.Vector3()), r = Math.max(.06, b.getSize(new THREE.Vector3()).length() / 2);
    const dir = camera.position.clone().sub(controls.target).normalize(), dist = Math.max(.45, r / Math.sin(THREE.MathUtils.degToRad(camera.fov / 2)) * 1.6);
    fly(c.clone().add(dir.multiplyScalar(dist)), c);
  }
  const off = i => { const c = S.center[i]; return new THREE.Vector3(c[0] * 1.5, (c[1] - .95) * 1.1, c[2] * 1.5).multiplyScalar(S.spread); };

  // ---------- state → textures ----------
  function visible(i){
    if (S.isolate && S.sel.size) return S.sel.has(i);
    if (S.sys[i] === 'integumentary') return S.skin > .02;
    return S.on.has(S.sys[i]) && (!S.regionF || S.region[i] === S.regionF);
  }
  function update(){
    if (!S.ready && !S.parts.length) return;
    let n = 0;
    for (let i = 0; i < S.parts.length; i++){
      const v = visible(i), o = off(i); if (v && S.sys[i] !== 'integumentary') n++;
      stateA[i * 4] = o.x; stateA[i * 4 + 1] = o.y; stateA[i * 4 + 2] = o.z; stateA[i * 4 + 3] = v ? 1 : 0;
      stateB[i * 4] = S.sel.has(i) ? 255 : i === S.hover ? 110 : 0; stateB[i * 4 + 1] = S.ghost && S.sel.size && !S.sel.has(i) ? 255 : 0;
    }
    texA.needsUpdate = texB.needsUpdate = true;
    mats[SYSI.integumentary].opacity = .05 + S.skin * .5; mats[SYSI.integumentary].depthWrite = S.skin > .8;
    $('.a3badge b').textContent = n.toLocaleString();
    S.dirty = true; labels();
  }
  function hi(){ for (let i = 0; i < S.parts.length; i++) stateB[i * 4] = S.sel.has(i) ? 255 : i === S.hover ? 110 : 0; texB.needsUpdate = true; S.dirty = true; }

  // ---------- picking ----------
  function pickAt(x, y){
    if (!S.ready && !S.parts.length) return -1;
    const r = renderer.domElement.getBoundingClientRect(), pr = renderer.getPixelRatio();
    skinMeshes.forEach(m => m.visible = S.skin > .6);
    camera.setViewOffset(r.width * pr, r.height * pr, (x - r.left) * pr, (y - r.top) * pr, 1, 1);
    renderer.setRenderTarget(pickRT); renderer.setClearColor(0, 0); renderer.clear(); renderer.render(pickScene, camera);
    renderer.readRenderTargetPixels(pickRT, 0, 0, 1, 1, pickPx);
    renderer.setRenderTarget(null); renderer.setClearColor(0x0b0b0c, 1); camera.clearViewOffset();
    return pickPx[0] + pickPx[1] * 256 - 1;
  }

  // ---------- selection & info ----------
  const organParts = k => { k = ALIAS[k] || k; const out = []; S.organ.forEach((o, i) => { if (o === k) out.push(i); }); return out; };
  function organCard(k, extra = ''){
    const o = ORGANS[k]; if (!o) return '';
    return `<p>${o.desc}</p>${o.facts && o.facts.length ? `<dl>${o.facts.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl>` : ''}${extra}
      <div class="go">${o.next ? `<button class="btn" data-go="${o.next}">Zoom into ${esc(o.name.toLowerCase())} →</button>` : ''}<button class="btn ghost" data-act="iso">${S.isolate ? 'Show everything' : 'Show only this'}</button></div>`;
  }
  function selectOrgan(k, flyTo = true){
    S.selOrgan = k; S.sel = new Set(k ? organParts(k) : []); S.ghost = !!k && !['skeleton','muscle','aorta','veins','nerves','skin'].includes(k);
    if (!k){ S.isolate = false; S.ghost = false; update(); R.api.select(null); return; }
    new Set([...S.sel].map(i => S.sys[i])).forEach(x => S.on.add(x)); syncPane(); update();
    if (flyTo) frameParts([...S.sel]);
    const o = ORGANS[k];
    R.api.select({kicker:`${(SYS[SYSI[S.sys[[...S.sel][0]]]] || [,'Body'])[1]} · ${S.sel.size} structures`, title:k === 'lungs' ? 'Lungs & airways' : o.name,
      html:organCard(k, k === 'lungs' ? '<p class="empty">The 3D model shows the airway tree; lung tissue itself is not modelled.</p>' : ''), onAct:act});
  }
  function selectPart(i, flyTo = false){
    if (i < 0){ selectOrgan(null); return; }
    const p = S.parts[i], k = S.organ[i], s = SYS[SYSI[S.sys[i]]];
    S.selOrgan = null; S.sel = new Set([i]); S.ghost = flyTo; update();
    if (flyTo) frameParts([i]);
    const o = k && ORGANS[k];
    R.api.select({kicker:`${s[1]}${o ? ' · part of the ' + esc(o.name.toLowerCase()) : ''}`, title:p.name,
      html:(o ? organCard(k, `<p class="empty" style="margin-top:-4px">Select the whole organ: <button class="linkb" data-act="organ">${esc(o.name)}</button></p>`) : `<p>${s[3]}</p><div class="go"><button class="btn ghost" data-act="iso">${S.isolate ? 'Show everything' : 'Show only this'}</button></div>`) +
        (/external oblique|linea alba|epigastric|rectus abdominis|transversus abdominis|internal oblique|inguinal|musculophrenic|subcostal|deep circumflex iliac/i.test(p.name) ? `<div class="go"><button class="btn" data-go="rg:aaw">Open the abdominal wall dissection →</button></div>` : '') +
        `<p class="empty mono" style="font-size:11.5px;margin-top:12px">BodyParts3D ${esc(p.id)} · FMA ${esc((p.conceptId || '').replace('FMA', ''))}</p>`, onAct:a => a === 'organ' ? selectOrgan(k) : act(a)});
  }
  function act(a){ if (a === 'iso'){ S.isolate = !S.isolate; update(); if (S.selOrgan) selectOrgan(S.selOrgan, false); else if (S.sel.size) selectPart([...S.sel][0]); } }

  // ---------- left panel ----------
  function syncPane(){
    const el = $('.a3pane');
    wrap.querySelectorAll('.a3tabs button').forEach(b => b.setAttribute('aria-selected', b.dataset.tab === S.tab));
    const count = id => S.sys.filter(s => s === id).length;
    if (S.tab === 'regions') el.innerHTML = `<p>Choose a body region to explore its anatomical structures.</p><div class="a3list">${S.regionF ? `<button type="button" data-region="" class="on"><span class="rg">${ico.reset}</span><span>Whole body</span>${ico.arrow}</button>` : ''}${REGIONS.map(([k, l]) => `<button type="button" data-region="${k}" class="${S.regionF === k ? 'on' : ''}"><span class="rg">${regionIcon(k)}</span><span>${l}</span>${ico.arrow}</button>`).join('')}</div>
      <p style="margin-top:14px">Regional dissections, layer by layer:</p><div class="a3list"><button type="button" data-goview="rg:shoulder"><span class="rg">${regionIcon('abdomen')}</span><span>Regional 3D atlas: every region, 3,900 structures</span>${ico.arrow}</button><button type="button" data-goview="rg:aaw"><span class="rg">${regionIcon('abdomen')}</span><span>Anterolateral abdominal wall</span>${ico.arrow}</button></div>`;
    if (S.tab === 'systems') el.innerHTML = `<p>Switch body systems on and off.</p><div class="a3list sys">${SYS.filter(s => s[0] !== 'integumentary').map(([k, l, c]) => `<label><i style="background:${c}"></i><span>${l}</span><small>${count(k) || ''}</small><input type="checkbox" role="switch" data-sys="${k}" ${S.on.has(k) ? 'checked' : ''}></label>`).join('')}</div>`;
    if (S.tab === 'layers') el.innerHTML = `<p>Peel the body back layer by layer.</p><div class="a3list">${LAYERS.map(([k, l, s]) => `<button type="button" data-layer="${k}" class="${s.length === S.on.size && s.every(x => S.on.has(x)) ? 'on' : ''}"><span>${l}</span>${ico.arrow}</button>`).join('')}</div>
      <div class="a3skin"><div><span>Skin</span><b>${Math.round(S.skin * 100)}%</b></div><input type="range" min="0" max="100" value="${Math.round(S.skin * 100)}" aria-label="Skin opacity"></div>`;
  }
  wrap.querySelector('.a3tabs').addEventListener('click', e => { const b = e.target.closest('[data-tab]'); if (b){ S.tab = b.dataset.tab; syncPane(); } });
  $('.a3pane').addEventListener('click', e => {
    const gv = e.target.closest('[data-goview]'); if (gv){ R.api.go(gv.dataset.goview); return; }
    const r = e.target.closest('[data-region]'), l = e.target.closest('[data-layer]');
    if (r){ S.regionF = r.dataset.region || null; S.isolate = false; syncPane(); update();
      if (S.regionF) frameParts(S.parts.map((_, i) => i).filter(i => S.region[i] === S.regionF && S.on.has(S.sys[i]))); else setView('front'); }
    if (l){ S.on = new Set(LAYERS.find(x => x[0] === l.dataset.layer)[2]); S.isolate = false; syncPane(); update(); }
  });
  $('.a3pane').addEventListener('change', e => { const k = e.target.dataset.sys; if (k){ e.target.checked ? S.on.add(k) : S.on.delete(k); update(); } });
  $('.a3pane').addEventListener('input', e => { if (e.target.closest('.a3skin')){ S.skin = e.target.value / 100; $('.a3skin b').textContent = e.target.value + '%'; update(); } });
  $('.a3cards').addEventListener('click', e => { const b = e.target.closest('[data-organ]'); if (b) selectOrgan(b.dataset.organ); });
  $('.a3cards').addEventListener('dblclick', e => { const b = e.target.closest('[data-organ]'); const o = b && ORGANS[b.dataset.organ]; if (o && o.next) R.api.go(o.next); });

  // search over every structure name plus Corpus organ names
  const inp = $('.a3s input'), res = $('.a3res');
  inp.addEventListener('input', () => {
    const q = inp.value.trim().toLowerCase(); if (q.length < 2){ res.hidden = true; return; }
    const orgs = Object.entries(ORGANS).filter(([k, o]) => o.name.toLowerCase().includes(q) && organParts(k).length).slice(0, 4);
    const hits = []; S.parts.forEach((p, i) => { const n = p.name.toLowerCase(), at = n.indexOf(q); if (at >= 0) hits.push([at === 0 ? 0 : 1, n.length, i]); });
    hits.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    res.innerHTML = orgs.map(([k, o]) => `<button type="button" data-organ="${k}"><b>${esc(o.name)}</b><small>Organ · ${organParts(k).length} structures</small></button>`).join('') +
      hits.slice(0, 40).map(([,, i]) => `<button type="button" data-part="${i}"><b>${esc(S.parts[i].name)}</b><small>${SYS[SYSI[S.sys[i]]][1]}</small></button>`).join('') || '<p>No structures found. Try a Latin or English anatomical name.</p>';
    res.hidden = false;
  });
  res.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; res.hidden = true; inp.value = '';
    if (b.dataset.organ) selectOrgan(b.dataset.organ); else { const i = +b.dataset.part; S.on.add(S.sys[i]); S.regionF = null; syncPane(); selectPart(i, true); } });
  inp.addEventListener('keydown', e => { if (e.key === 'Enter'){ const b = res.querySelector('button'); if (b) b.click(); } if (e.key === 'Escape'){ res.hidden = true; inp.blur(); } });
  const slash = e => { if (e.key === '/' && wrap.isConnected && !/input|textarea|select/i.test(document.activeElement.tagName)){ e.preventDefault(); inp.focus(); } };
  document.addEventListener('keydown', slash);

  $('.a3foot').addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b) return;
    if (b.dataset.a === 'labels'){ S.labels = !S.labels; b.setAttribute('aria-pressed', S.labels); labels(); }
    if (b.dataset.a === 'credits') R.api.select({kicker:'Source & credits', title:'Anatomy data', html:`<p>The 3D anatomy is <b>BodyParts3D 4.0</b> © The Database Center for Life Science, licensed <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a> (<a href="https://dbarchive.biosciencedbc.jp/en/bodyparts3d/download.html" target="_blank" rel="noopener">dataset</a>; Mitsuhashi et al., <i>Nucleic Acids Res</i> 2009). It is an adult male reference built from MRI and refined by anatomists, with ${S.parts.length.toLocaleString()} separate meshes named with FMA terms.</p><p>Geometry simplified and packed for the browser by <a href="https://github.com/ashemag/human-atlas" target="_blank" rel="noopener">Human Atlas</a> (MIT licence). Corpus regrouped the meshes into its organs and systems and links them to the organ, tissue and cell levels.</p><p class="empty">Not every structure or anatomical variation is included (for example lung tissue, the thyroid gland and lymph nodes are missing). Educational use only.</p>`});
  });
  // smart labels: names of the biggest visible organs pinned to the screen
  function labels(){
    const box = $('.a3labels'); if (!S.labels || !S.parts.length){ box.innerHTML = ''; return; }
    const r = renderer.domElement.getBoundingClientRect(), out = [];
    ['brain','heart','liver','stomach','kidney','spleen','pancreas','smallint','colon','bladder','trachea','esophagus'].forEach(k => {
      const ids = organParts(k).filter(visible); if (!ids.length) return;
      const c = new THREE.Vector3(); ids.forEach(i => c.add(new THREE.Vector3(...S.center[i]).add(off(i)))); c.divideScalar(ids.length).project(camera);
      if (c.z > 1) return; out.push(`<span style="left:${((c.x + 1) / 2 * r.width).toFixed(0)}px;top:${((1 - c.y) / 2 * r.height).toFixed(0)}px">${esc(k === 'trachea' ? 'Trachea' : ORGANS[k].name)}</span>`); });
    box.innerHTML = out.join('');
  }

  // ---------- stage controls ----------
  $('.a3zoom').addEventListener('click', e => { const b = e.target.closest('[data-z]'); if (!b) return; if (b.dataset.z === 'reset'){ S.regionF = null; S.isolate = false; S.ghost = false; S.sel = new Set(); S.selOrgan = null; syncPane(); update(); setView('front'); } else zoomBy(b.dataset.z === 'in' ? .72 : 1.38); });
  wrap.querySelectorAll('.a3seg, .a3gizmo').forEach(el => el.addEventListener('click', e => { const b = e.target.closest('[data-v]'); if (b) setView(b.dataset.v); }));
  const spread = $('.a3spread input');
  spread.addEventListener('input', () => { S.spread = spread.value / 100; $('.a3spread b').textContent = spread.value + '%'; update(); });
  $('.a3spread [data-a]').addEventListener('click', () => { spread.value = 0; spread.dispatchEvent(new Event('input')); });

  const cv = renderer.domElement; let down = null, lastMove = 0;
  cv.addEventListener('pointerdown', e => { down = {x:e.clientX, y:e.clientY}; res.hidden = true; });
  cv.addEventListener('pointermove', e => {
    if (e.buttons || performance.now() - lastMove < 40) return; lastMove = performance.now();
    const i = pickAt(e.clientX, e.clientY);
    if (i !== S.hover){ S.hover = i; hi(); cv.style.cursor = i >= 0 ? 'pointer' : 'grab'; }
    if (i >= 0){ const k = S.organ[i], o = k && ORGANS[k]; R.api.tip(e, S.parts[i].name, o ? `${o.name} · click to select${o.next ? ', double-click to zoom in' : ''}` : 'Click to select'); } else R.api.tip(null);
  });
  cv.addEventListener('pointerleave', () => { if (S.hover >= 0){ S.hover = -1; hi(); } R.api.tip(null); });
  cv.addEventListener('pointerup', e => { if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 5) return; selectPart(pickAt(e.clientX, e.clientY)); });
  cv.addEventListener('dblclick', e => { const i = pickAt(e.clientX, e.clientY), k = i >= 0 && S.organ[i], o = k && ORGANS[k]; if (o && o.next) R.api.go(o.next); });

  function resize(){ const el = $('.a3c'), w = el.clientWidth, h = el.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); cv.style.width = w + 'px'; cv.style.height = h + 'px'; camera.aspect = w / h; camera.updateProjectionMatrix(); S.dirty = true; }
  const ro = new ResizeObserver(resize); ro.observe(wrap);
  function frame(){
    requestAnimationFrame(frame);
    if (!R.running) return;
    if (S.fly){ const u = Math.min(1, (performance.now() - S.fly.t0) / 850), k = 1 - Math.pow(1 - u, 3);
      camera.position.lerpVectors(S.fly.from, S.fly.to, k); controls.target.lerpVectors(S.fly.fromT, S.fly.toT, k); if (u >= 1) S.fly = null; S.dirty = true; }
    controls.update();
    if (S.dirty){ S.dirty = false; renderer.render(scene, camera); if (S.labels) labels(); }
  }

  // ---------- organ thumbnails, rendered from the model itself ----------
  function thumbs(){
    const pr = renderer.getPixelRatio(), N = 112, px = Math.round(N * pr), tc = new THREE.PerspectiveCamera(30, 1, .01, 60);
    const keep = stateA.slice(), keepB = stateB.slice();
    wrap.querySelectorAll('.a3card').forEach(card => {
      const ids = organParts(card.dataset.organ); if (!ids.length){ card.querySelector('.th').classList.add('none'); return; }
      for (let i = 0; i < S.parts.length; i++){ stateA[i * 4] = stateA[i * 4 + 1] = stateA[i * 4 + 2] = 0; stateA[i * 4 + 3] = 0; stateB[i * 4] = 0; }
      const b = new THREE.Box3(); ids.forEach(i => { stateA[i * 4 + 3] = 1; b.expandByPoint(new THREE.Vector3(...S.parts[i].bounds[0])); b.expandByPoint(new THREE.Vector3(...S.parts[i].bounds[1])); });
      texA.needsUpdate = texB.needsUpdate = true;
      const c = b.getCenter(new THREE.Vector3()), rad = b.getSize(new THREE.Vector3()).length() / 2;
      tc.position.copy(c).add(new THREE.Vector3(.35, .15, 1).normalize().multiplyScalar(rad / Math.sin(THREE.MathUtils.degToRad(15)) * 1.02)); tc.lookAt(c);
      renderer.setViewport(0, 0, N, N); renderer.setScissor(0, 0, N, N); renderer.setScissorTest(true); renderer.setClearColor(0x1a1a1c, 1); renderer.clear(); renderer.render(scene, tc);
      const out = document.createElement('canvas'); out.width = out.height = px;
      out.getContext('2d').drawImage(cv, 0, cv.height - px, px, px, 0, 0, px, px);
      card.querySelector('.th').appendChild(out);
    });
    renderer.setScissorTest(false); renderer.setClearColor(0x0b0b0c, 1); resize();
    stateA.set(keep); stateB.set(keepB); texA.needsUpdate = texB.needsUpdate = true; S.dirty = true;
  }

  R = {wrap, api, resize, running:true, st:{get sel(){ return S.selOrgan; }}, S,
    select(id, flyTo = true){ if (!S.parts.length){ S.pending = id; return; } selectOrgan(id, flyTo); if (!id) setView('front'); },
    focus(ids){ if (ids && ids[0]) R.select(ids[0]); else { selectOrgan(null); setView('front'); } },
    resetView(){ setView('front'); }, get dirty(){ return S.dirty; }, set dirty(v){ S.dirty = v; }};
  setView('front', false); syncPane(); resize(); frame();

  // ---------- load ----------
  (async () => {
    const atlas = await getAtlas(); S.atlas = atlas; S.parts = atlas.parts;
    atlas.parts.forEach((p, i) => { const c = [0, 1, 2].map(k => (p.bounds[0][k] + p.bounds[1][k]) / 2); S.center[i] = c; const [o, s] = classify(p.name, p.system); S.organ[i] = o; S.sys[i] = s; S.region[i] = (REGIONS.find(r => r[2](c)) || ['legs'])[0]; });
    update();
    let done = 0;
    const one = async ci => {
      const buf = await loadChunk(atlas.chunks[ci]), groups = {};
      atlas.parts.forEach((p, i) => { if (p.chunk === ci) (groups[S.sys[i]] = groups[S.sys[i]] || []).push(i); });
      Object.entries(groups).forEach(([sys, ids]) => {
        let nv = 0, ni = 0; ids.forEach(i => { nv += atlas.parts[i].vertexCount; ni += atlas.parts[i].indexCount; });
        const pos = new Float32Array(nv * 3), nor = new Int16Array(nv * 3), idx = new Uint32Array(ni), pid = new Float32Array(nv);
        let v0 = 0, i0 = 0;
        ids.forEach(i => { const p = atlas.parts[i];
          pos.set(new Float32Array(buf, p.positions, p.vertexCount * 3), v0 * 3); nor.set(new Int16Array(buf, p.normals, p.vertexCount * 3), v0 * 3);
          const src = new Uint32Array(buf, p.indices, p.indexCount); for (let k = 0; k < src.length; k++) idx[i0 + k] = src[k] + v0;
          pid.fill(i, v0, v0 + p.vertexCount); v0 += p.vertexCount; i0 += p.indexCount; });
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3, true));
        g.setAttribute('partIndex', new THREE.BufferAttribute(pid, 1)); g.setIndex(new THREE.BufferAttribute(idx, 1));
        const m = new THREE.Mesh(g, mats[SYSI[sys]]); m.frustumCulled = false; if (sys === 'integumentary') m.renderOrder = 5; scene.add(m);
        const pm = new THREE.Mesh(g, pickMat); pm.frustumCulled = false; pickScene.add(pm); if (sys === 'integumentary') skinMeshes.push(pm);
      });
      done++; $('.a3load b').textContent = Math.round(done / atlas.chunks.length * 100) + '%'; $('.a3load s').style.width = (done / atlas.chunks.length * 100) + '%'; S.dirty = true;
    };
    let cursor = 0;
    await Promise.all([0, 1, 2, 3].map(async () => { while (cursor < atlas.chunks.length) await one(cursor++); }));
    S.ready = true; $('.a3load').remove(); update();
    try { thumbs(); } catch(_){}
    if (S.pending){ selectOrgan(S.pending); S.pending = null; }
  })().catch(err => {
    console.warn('Anatomy model unavailable, using the schematic body', err);
    R.failed = true; R.running = false; ro.disconnect(); document.removeEventListener('keydown', slash); wrap.remove();
    try { renderer.dispose(); } catch(_){}
    onFail(R);
  });
  return R;
}
function detach(){ if (R && !R.failed){ R.running = false; R.wrap.remove(); R.api.tip(null); } }
window.Anatomy3D = {init, detach, supported, SYS};
})();
