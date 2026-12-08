// Body3D: procedurally modelled human body (Three.js). Patient faces +z; patient's right = −x.
// Units ≈ metres, height 1.75. Organs are tagged with an id (for info/zoom) and a system (for layer toggles).
(function(){
const SYSTEMS = [
  ['skin','Skin & surface','#d9ab8f'], ['skeletal','Skeletal','#e8e0cc'], ['muscular','Muscular','#b5534f'], ['cardiovascular','Cardiovascular','#c8323c'],
  ['respiratory','Respiratory','#e795a6'], ['digestive','Digestive','#d8925a'], ['urinary','Urinary','#9b4f3a'],
  ['nervous','Nervous','#f0c24b'], ['endocrine','Endocrine','#8e7cc3'], ['lymphatic','Lymphatic & immune','#57b08d']
];

const ORGANS = {
  brain:{name:'Brain',sys:'nervous',next:'st:cns',desc:'≈ 1.4 kg, 86 billion neurons, 2% of body mass but 20% of resting O₂ use. Cerebrum, cerebellum and brainstem.',facts:[['Blood flow','≈ 750 mL/min'],['Glucose use','≈ 120 g/day']]},
  cerebellum:{name:'Cerebellum',sys:'nervous',next:'st:cns',desc:'Coordinates movement, posture and motor learning. Contains more than half of all neurons (granule cells).',facts:[]},
  spinalcord:{name:'Spinal cord',sys:'nervous',next:'st:cns',desc:'≈ 45 cm, ends at L1–L2 (conus medullaris); 31 pairs of spinal nerves.',facts:[]},
  nerves:{name:'Peripheral nerves',sys:'nervous',next:'st:cns',desc:'Brachial plexus (C5–T1) to the arm; lumbosacral plexus to the leg; the sciatic nerve (L4–S3) is the largest nerve in the body.',facts:[['Fastest conduction','≈ 120 m/s (Aα)']]},
  heart:{name:'Heart',sys:'cardiovascular',next:'heart',desc:'Four-chambered pump, ≈ 300 g. Pumps ≈ 5 L/min at rest and up to 25 L/min in exercise.',facts:[['Stroke volume','≈ 70 mL'],['Ejection fraction','55–70%']]},
  aorta:{name:'Aorta & arteries',sys:'cardiovascular',next:'st:vessels',desc:'Elastic arteries damp pulsatile flow (Windkessel effect). Aortic pressure ≈ 120/80 mmHg.',facts:[]},
  veins:{name:'Venae cavae & veins',sys:'cardiovascular',next:'st:vessels',desc:'Veins hold ≈ 65% of blood volume (capacitance vessels).',facts:[]},
  lungs:{name:'Lungs',sys:'respiratory',next:'st:lungs',desc:'Right lung has 3 lobes, left has 2 (plus the lingula). ≈ 480 million alveoli give ≈ 100 m² of gas-exchange surface (estimates 70–140 m²).',facts:[['Tidal volume','≈ 500 mL'],['Blood–gas barrier','≈ 0.3 µm']]},
  trachea:{name:'Trachea & bronchi',sys:'respiratory',next:'st:lungs',desc:'C-shaped cartilage rings, ciliated pseudostratified epithelium. The right main bronchus is wider and more vertical, so aspirated objects usually go right.',facts:[]},
  esophagus:{name:'Oesophagus',sys:'digestive',next:'st:esophagus',desc:'≈ 25 cm muscular tube; upper third skeletal, lower third smooth muscle. Lower oesophageal sphincter prevents reflux.',facts:[]},
  stomach:{name:'Stomach',sys:'digestive',next:'st:stomach',desc:'Secretes ≈ 2 L/day of gastric juice (HCl, pepsinogen, intrinsic factor, mucus). Parietal cells in the body/fundus make acid.',facts:[['pH','1–2'],['Capacity','≈ 1.5 L']]},
  liver:{name:'Liver',sys:'digestive',next:'st:liver',desc:'≈ 1.5 kg; dual blood supply (75% portal vein, 25% hepatic artery). Metabolism, plasma proteins, detoxification, bile.',facts:[['Bile','≈ 600 mL/day']]},
  gallbladder:{name:'Gallbladder',sys:'digestive',next:'st:liver',desc:'Stores and concentrates bile 5–10×; CCK makes it contract.',facts:[]},
  pancreas:{name:'Pancreas',sys:'digestive',next:'st:pancreas',desc:'Exocrine (acini + ducts: enzymes and HCO₃⁻) and endocrine (≈ 1 million islets: insulin, glucagon, somatostatin).',facts:[]},
  spleen:{name:'Spleen',sys:'lymphatic',next:'st:spleen',desc:'Filters blood: removes old red cells (red pulp) and mounts immune responses to blood-borne antigens (white pulp). Asplenia → risk from encapsulated bacteria.',facts:[]},
  smallint:{name:'Small intestine',sys:'digestive',next:'st:smallint',desc:'≈ 6 m (duodenum, jejunum, ileum). Villi and microvilli give an absorptive area of ≈ 30 m².',facts:[['Fluid absorbed','≈ 7 L/day']]},
  colon:{name:'Large intestine',sys:'digestive',next:'st:colon',desc:'Absorbs ≈ 1.5 L water/day, ferments fibre into short-chain fatty acids, secretes K⁺.',facts:[]},
  kidney:{name:'Kidneys',sys:'urinary',next:'kidney',desc:'Two 150 g organs receiving ≈ 20% of cardiac output. ≈ 1 million nephrons each filter 180 L/day of plasma and return all but ≈ 1.5 L.',facts:[['GFR','≈ 125 mL/min'],['Renal plasma flow','≈ 600 mL/min']]},
  ureter:{name:'Ureters',sys:'urinary',next:'st:bladder',desc:'≈ 25–30 cm, peristaltic. Three narrowings where stones lodge: pelviureteric junction, pelvic brim, vesicoureteric junction.',facts:[]},
  bladder:{name:'Urinary bladder',sys:'urinary',next:'st:bladder',desc:'Detrusor smooth muscle (M3 contraction, β3 relaxation). The urge to void begins around 150–300 mL.',facts:[]},
  adrenal:{name:'Adrenal glands',sys:'endocrine',next:'st:adrenal',desc:'Cortex: aldosterone (glomerulosa), cortisol (fasciculata), androgens (reticularis). Medulla: adrenaline and noradrenaline.',facts:[]},
  thyroid:{name:'Thyroid',sys:'endocrine',next:'st:thyroid',desc:'Follicles make T₄/T₃; parafollicular C cells make calcitonin.',facts:[]},
  pituitary:{name:'Pituitary',sys:'endocrine',next:'st:pituitary',desc:'The master gland: anterior lobe (GH, PRL, ACTH, TSH, FSH, LH), posterior lobe (ADH, oxytocin from hypothalamic neurons).',facts:[]},
  thymus:{name:'Thymus',sys:'lymphatic',next:'st:thymus',desc:'T-cell education (positive and negative selection). Largest in childhood, involutes in adults.',facts:[]},
  nodes:{name:'Lymph nodes',sys:'lymphatic',next:'st:lymphnode',desc:'≈ 600 nodes filter lymph; cervical, axillary and inguinal groups shown.',facts:[]},
  skeleton:{name:'Skeleton',sys:'skeletal',next:'st:bone',desc:'206 bones in adults. Stores 99% of body calcium and 85% of phosphate; marrow makes ≈ 200 billion red cells per day.',facts:[]},
  muscle:{name:'Skeletal muscle',sys:'muscular',next:'st:muscle',desc:'≈ 40% of body mass. Major groups shown: pectoralis, rectus abdominis, deltoid, biceps, quadriceps, gastrocnemius.',facts:[]},
  skin:{name:'Skin',sys:'skin',next:'st:skin',desc:'Largest organ (≈ 1.8 m²). Barrier, thermoregulation, vitamin D synthesis.',facts:[]},
};

let R = null;

// Use the full BodyParts3D model when it can load (served over http); fall back to the schematic body otherwise.
let active = null;
function init(host, api){
  if (window.Anatomy3D && Anatomy3D.supported() && active !== 'schematic'){
    active = 'model';
    return Anatomy3D.init(host, api, ORGANS, failed => { active = 'schematic'; Object.assign(failed, initProcedural(host, failed.api), {failed:true}); });
  }
  active = 'schematic';
  return initProcedural(host, api);
}
function initProcedural(host, api){
  if (R){ host.appendChild(R.wrap); try { R.wrap.getAnimations().forEach(a => { if (a.effect && a.effect.getComputedTiming().fill === 'forwards') a.cancel(); }); } catch(_){} R.wrap.style.pointerEvents = ''; R.wrap.style.transformOrigin = '';  R.api = api; R.resize(); R.running = true; return R; }
  const wrap = document.createElement('div'); wrap.className = 'view';
  host.appendChild(wrap);
  const renderer = new THREE.WebGLRenderer({antialias:true, alpha:true});
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  // filmic tone mapping and sRGB output give soft, photographic highlights instead of flat plastic colours
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15; renderer.outputEncoding = THREE.sRGBEncoding;
  wrap.appendChild(renderer.domElement);
  renderer.domElement.style.display = 'block';
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.01, 50);
  camera.position.set(0, 1.15, 3.1);
  const controls = new THREE.OrbitControls(camera, renderer.domElement);
  controls.target.set(0, 1.0, 0); controls.enableDamping = true; controls.dampingFactor = 0.08;
  controls.minDistance = 0.25; controls.maxDistance = 6; controls.update();
  scene.add(new THREE.HemisphereLight(0xffffff, 0x445066, 0.85));
  const d1 = new THREE.DirectionalLight(0xffffff, 0.8); d1.position.set(1.5, 3, 2.5); scene.add(d1);
  const d2 = new THREE.DirectionalLight(0xc8d0ff, 0.35); d2.position.set(-2, 1, -2); scene.add(d2);
  const rim = new THREE.DirectionalLight(0xffe2d6, 0.45); rim.position.set(0, 2, -3); scene.add(rim);
  // shared procedural surface detail: a fine noise bump map so tissue looks moist and textured, not plastic
  const bump = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), img = g.createImageData(256, 256);
    let seed = 7; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const grid = Array.from({length:33}, () => Array.from({length:33}, r));
    for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++){
      const gx = x / 8, gy = y / 8, ix = Math.floor(gx), iy = Math.floor(gy), fx = gx - ix, fy = gy - iy, sm = t => t * t * (3 - 2 * t);
      const a = grid[iy % 32][ix % 32], b = grid[iy % 32][(ix + 1) % 32], c2 = grid[(iy + 1) % 32][ix % 32], d = grid[(iy + 1) % 32][(ix + 1) % 32];
      const v = (a + (b - a) * sm(fx)) * (1 - sm(fy)) + (c2 + (d - c2) * sm(fx)) * sm(fy), n = Math.round((v * .75 + r() * .25) * 255), i = (y * 256 + x) * 4;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = n; img.data[i + 3] = 255; }
    g.putImageData(img, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 3); return t; })();

  const root = new THREE.Group(); scene.add(root);
  const meshes = [], byId = {}, bySys = {};
  const V = (x,y,z) => new THREE.Vector3(x,y,z);
  const sysColor = Object.fromEntries(SYSTEMS.map(s => [s[0], s[2]]));
  function mat(color, op = 1){
    const c = new THREE.Color(color), hsl = {}; c.getHSL(hsl); c.setHSL(hsl.h, hsl.s * .82, hsl.l);   // slightly less saturated, more natural
    return new THREE.MeshPhysicalMaterial({color:c, roughness:.48, metalness:0, clearcoat:.35, clearcoatRoughness:.35, sheen:.3, sheenRoughness:.6, sheenColor:new THREE.Color(0xffd9d0),
      bumpMap:bump, bumpScale:.0025, transparent: op < 1, opacity: op, depthWrite: op >= 1}); }
  function add(id, geo, color, p = [0,0,0], r = [0,0,0], sys){
    sys = sys || ORGANS[id]?.sys;
    const m = new THREE.Mesh(geo, mat(color));
    m.position.set(...p); m.rotation.set(...r);
    m.userData = {id, sys, base: new THREE.Color(color)};
    root.add(m); meshes.push(m);
    (byId[id] = byId[id] || []).push(m); (bySys[sys] = bySys[sys] || []).push(m);
    return m;
  }
  const ell = (rx,ry,rz,s=28) => { const g = new THREE.SphereGeometry(1, s, Math.max(10, s*0.7|0)); g.scale(rx,ry,rz); return g; };
  const tube = (pts, r, seg = 64, rs = 10) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => V(...p))), seg, r, rs, false);
  function limb(id, a, b, r, color, sys){
    const A = V(...a), B = V(...b), len = A.distanceTo(B);
    const g = new THREE.CapsuleGeometry(r, Math.max(0.001, len), 6, 14);
    const m = add(id, g, color, [(A.x+B.x)/2, (A.y+B.y)/2, (A.z+B.z)/2], [0,0,0], sys);
    m.quaternion.setFromUnitVectors(V(0,1,0), B.clone().sub(A).normalize());
    return m;
  }
  const mirror = (f) => { f(1); f(-1); };

  // ---------- skin ----------
  const torsoProf = [[0.001,0.86],[0.10,0.87],[0.155,0.92],[0.168,0.98],[0.155,1.05],[0.138,1.11],[0.145,1.18],[0.165,1.27],[0.182,1.35],[0.19,1.40],[0.17,1.44],[0.11,1.465],[0.055,1.48],[0.05,1.50]].map(([r,y]) => new THREE.Vector2(r,y));
  const torso = new THREE.LatheGeometry(torsoProf, 48); torso.scale(1, 1, 0.6);
  const skinC = '#e0b498';
  add('skin', torso, skinC, [0,0,0], [0,0,0], 'skin');
  limb('skin', [0,1.47,0], [0,1.56,0.005], 0.05, skinC, 'skin');
  add('skin', ell(0.092,0.118,0.105), skinC, [0,1.655,0.01], [0,0,0], 'skin');
  mirror(s => {
    limb('skin', [s*0.19,1.405,0], [s*0.245,1.13,-0.01], 0.043, skinC, 'skin');
    limb('skin', [s*0.245,1.13,-0.01], [s*0.285,0.88,0.03], 0.034, skinC, 'skin');
    add('skin', ell(0.022,0.06,0.04), skinC, [s*0.295,0.80,0.04], [0,0,s*0.08], 'skin');
    limb('skin', [s*0.095,0.90,0], [s*0.105,0.50,0], 0.072, skinC, 'skin');
    limb('skin', [s*0.105,0.50,0], [s*0.105,0.09,-0.01], 0.05, skinC, 'skin');
    add('skin', ell(0.042,0.028,0.11), skinC, [s*0.105,0.03,0.045], [0,0,0], 'skin');
  });

  // ---------- skeleton ----------
  const bone = '#ece4d0';
  add('skeleton', ell(0.083,0.098,0.095), bone, [0,1.665,0], [0,0,0], 'skeletal');
  add('skeleton', ell(0.058,0.03,0.055), bone, [0,1.565,0.035], [0.25,0,0], 'skeletal');
  for (let i = 0; i < 24; i++){
    const u = i / 23, y = 1.53 - u * 0.56;
    const z = -0.055 - 0.02 * Math.sin(u * Math.PI * 1.6) + (u > 0.8 ? 0.01 : 0);
    const r = 0.012 + u * 0.01;
    const g = new THREE.CylinderGeometry(r, r, 0.017, 12);
    add('skeleton', g, bone, [0, y, z], [0,0,0], 'skeletal');
  }
  add('skeleton', ell(0.05,0.06,0.025), bone, [0,0.93,-0.07], [-0.4,0,0], 'skeletal');
  for (let k = 0; k < 12; k++){
    const y = 1.405 - k * 0.026, w = 0.72 + 0.32 * Math.sin(Math.PI * (k + 2) / 15);
    const front = k < 7 ? 0.085 : (k < 10 ? 0.07 : 0.02);
    mirror(s => {
      const pts = k < 10 ? [[s*0.015,y,-0.065],[s*0.10*w,y-0.005,-0.06],[s*0.15*w,y-0.03,0.0],[s*0.12*w,y-0.06,0.06],[s*0.03,y-0.075+(k>6?0.03:0),front]]
                         : [[s*0.015,y,-0.065],[s*0.10*w,y-0.01,-0.055],[s*0.14*w,y-0.04,0.0]];
      add('skeleton', tube(pts, 0.0065, 40, 6), bone, [0,0,0], [0,0,0], 'skeletal');
    });
  }
  add('skeleton', new THREE.BoxGeometry(0.03,0.16,0.012), bone, [0,1.31,0.088], [0.12,0,0], 'skeletal');
  mirror(s => {
    add('skeleton', tube([[s*0.02,1.44,0.07],[s*0.09,1.452,0.06],[s*0.17,1.45,-0.01]], 0.007, 20, 6), bone, [0,0,0], [0,0,0], 'skeletal');
    add('skeleton', ell(0.06,0.075,0.012), bone, [s*0.105,1.355,-0.095], [0,s*0.35,0], 'skeletal');
    add('skeleton', ell(0.075,0.065,0.022), bone, [s*0.095,1.0,-0.02], [0.2,s*0.75,0], 'skeletal');
    add('skeleton', tube([[s*0.03,0.9,0.05],[s*0.07,0.89,0.035],[s*0.095,0.92,0.0]], 0.012, 16, 8), bone, [0,0,0], [0,0,0], 'skeletal');
    limb('skeleton', [s*0.19,1.40,-0.005], [s*0.245,1.135,-0.015], 0.012, bone, 'skeletal');
    limb('skeleton', [s*0.24,1.12,-0.01], [s*0.275,0.875,0.04], 0.008, bone, 'skeletal');
    limb('skeleton', [s*0.255,1.12,-0.02], [s*0.295,0.875,0.02], 0.007, bone, 'skeletal');
    add('skeleton', new THREE.BoxGeometry(0.03,0.08,0.012), bone, [s*0.295,0.81,0.04], [0,0,s*0.08], 'skeletal');
    add('skeleton', new THREE.SphereGeometry(0.022,16,12), bone, [s*0.095,0.92,0.0], [0,0,0], 'skeletal');
    limb('skeleton', [s*0.1,0.915,0.0], [s*0.105,0.515,0.0], 0.015, bone, 'skeletal');
    add('skeleton', ell(0.02,0.022,0.01), bone, [s*0.105,0.5,0.05], [0,0,0], 'skeletal');
    limb('skeleton', [s*0.1,0.49,0.005], [s*0.103,0.085,-0.01], 0.012, bone, 'skeletal');
    limb('skeleton', [s*0.125,0.48,-0.01], [s*0.123,0.09,-0.015], 0.006, bone, 'skeletal');
    add('skeleton', new THREE.BoxGeometry(0.06,0.02,0.17), bone, [s*0.105,0.02,0.04], [0,0,0], 'skeletal');
  });

  // ---------- muscles (simplified major groups) ----------
  const mus = '#b5534f';
  mirror(s => {
    add('muscle', ell(0.085,0.055,0.022), mus, [s*0.085,1.34,0.085], [0,s*-0.25,s*0.15], 'muscular');
    add('muscle', ell(0.045,0.07,0.045), mus, [s*0.195,1.37,0.0], [0,0,s*0.35], 'muscular');
    limb('muscle', [s*0.205,1.32,0.025], [s*0.24,1.16,0.015], 0.03, mus, 'muscular');
    limb('muscle', [s*0.09,0.86,0.04], [s*0.105,0.56,0.045], 0.05, mus, 'muscular');
    limb('muscle', [s*0.105,0.42,-0.04], [s*0.105,0.24,-0.04], 0.04, mus, 'muscular');
  });
  add('muscle', new THREE.BoxGeometry(0.13,0.3,0.02), mus, [0,1.07,0.085], [0.03,0,0], 'muscular');

  // ---------- nervous ----------
  const nerv = '#f0c24b';
  mirror(s => add('brain', ell(0.04,0.06,0.087), '#e9b7a8', [s*0.037,1.685,0.0], [0,0,0], 'nervous'));
  add('cerebellum', ell(0.052,0.03,0.035), '#d99f8f', [0,1.615,-0.06], [0,0,0], 'nervous');
  add('spinalcord', tube([[0,1.60,-0.03],[0,1.53,-0.05],[0,1.35,-0.075],[0,1.15,-0.068],[0,1.0,-0.05]], 0.0065, 60, 8), nerv);
  mirror(s => {
    add('nerves', tube([[s*0.01,1.46,-0.04],[s*0.12,1.43,-0.02],[s*0.2,1.38,0],[s*0.245,1.12,0.0],[s*0.285,0.88,0.035],[s*0.3,0.79,0.04]], 0.0035, 60, 6), nerv);
    add('nerves', tube([[s*0.02,1.0,-0.06],[s*0.07,0.92,-0.05],[s*0.1,0.75,-0.035],[s*0.105,0.5,-0.03],[s*0.11,0.1,-0.02]], 0.005, 60, 6), nerv);
  });
  // ---------- endocrine ----------
  add('pituitary', new THREE.SphereGeometry(0.008,12,10), '#8e7cc3', [0,1.63,0.02]);
  mirror(s => add('thyroid', ell(0.012,0.022,0.01), '#8e7cc3', [s*0.017,1.49,0.04], [0,0,s*0.2]));
  mirror(s => add('adrenal', new THREE.ConeGeometry(0.018,0.025,12), '#a68bd1', [s*0.06,1.115+(s<0?-0.012:0),-0.05], [0,0,0]));
  // ---------- lymphatic ----------
  add('thymus', ell(0.025,0.03,0.012), '#57b08d', [0,1.39,0.07]);
  [[0.05,1.5,0.02],[0.17,1.35,-0.01],[0.09,0.9,0.06]].forEach(([x,y,z]) => mirror(s => add('nodes', new THREE.SphereGeometry(0.008,10,8), '#57b08d', [s*x,y,z])));
  add('spleen', ell(0.028,0.05,0.022), '#7a3b5e', [0.11,1.135,-0.045], [0.2,0,-0.4]);
  // ---------- respiratory ----------
  add('trachea', tube([[0,1.53,0.025],[0,1.44,0.015],[0,1.37,0.0]], 0.009, 20, 12), '#d9a0aa');
  mirror(s => add('trachea', tube([[0,1.37,0],[s*0.03,1.345,-0.005],[s*0.06,1.32,-0.01]], 0.006, 12, 8), '#d9a0aa'));
  mirror(s => { const m = add('lungs', ell(s < 0 ? 0.075 : 0.068, 0.135, 0.085), '#e795a6', [s*0.085,1.295,-0.005], [0,0,s*-0.06]); m.material.transparent = true; m.material.opacity = 0.82; m.material.depthWrite = false; });
  // ---------- cardiovascular ----------
  add('heart', ell(0.05,0.065,0.045), '#b8303a', [0.018,1.28,0.045], [0.2,0.2,0.55]);
  const art = '#c8323c', vein = '#3a5fc8';
  add('aorta', tube([[0.005,1.29,0.04],[0.0,1.36,0.03],[0.018,1.385,0.0],[0.025,1.36,-0.04],[0.02,1.25,-0.045],[0.012,1.1,-0.04],[0.0,0.98,-0.025]], 0.011, 80, 10), art);
  mirror(s => {
    add('aorta', tube([[0,0.98,-0.025],[s*0.05,0.93,-0.005],[s*0.085,0.88,0.025],[s*0.1,0.7,0.03],[s*0.105,0.5,-0.02],[s*0.1,0.1,-0.005]], 0.006, 60, 8), art);
    add('aorta', tube([[s*0.01,1.37,0.015],[s*0.02,1.5,0.025],[s*0.025,1.6,0.03]], 0.004, 20, 6), art);
    add('aorta', tube([[s*0.012,1.38,0.0],[s*0.1,1.43,0.0],[s*0.2,1.38,0.01],[s*0.245,1.12,0.01],[s*0.285,0.9,0.045]], 0.0045, 50, 6), art);
    add('aorta', tube([[0.01,1.06,-0.04],[s*0.045,1.055,-0.05],[s*0.06,1.05+(s<0?-0.015:0),-0.055]], 0.0045, 10, 6), art);
    add('veins', tube([[-0.02,1.0,-0.02],[s*0.045,0.93,0.0],[s*0.075,0.88,0.035],[s*0.09,0.7,0.035],[s*0.095,0.5,-0.01],[s*0.09,0.1,0.0]], 0.0065, 60, 8), vein);
    add('veins', tube([[s*0.03,1.6,0.025],[s*0.032,1.5,0.02],[s*0.03,1.42,0.02],[-0.022,1.38,0.025]], 0.005, 20, 6), vein);
    add('veins', tube([[-0.022,1.06,-0.03],[s*0.045,1.055,-0.04],[s*0.062,1.05+(s<0?-0.015:0),-0.05]], 0.005, 10, 6), vein);
  });
  add('veins', tube([[-0.024,1.42,0.025],[-0.026,1.33,0.035],[-0.022,1.27,0.03],[-0.024,1.15,-0.02],[-0.02,1.0,-0.02]], 0.012, 60, 10), vein);
  add('aorta', tube([[0.025,1.29,0.06],[0.03,1.34,0.05],[0.0,1.35,0.03]], 0.009, 20, 8), '#5c6fd0', [0,0,0], [0,0,0], 'cardiovascular');
  // ---------- digestive ----------
  add('esophagus', tube([[0,1.54,0.0],[0.0,1.4,-0.025],[0.01,1.25,-0.025],[0.035,1.16,0.0]], 0.0085, 40, 10), '#d58a7a');
  add('liver', ell(0.125,0.065,0.085), '#8b3a2b', [-0.045,1.155,0.025], [0.1,0,0.28]);
  add('gallbladder', ell(0.015,0.028,0.015), '#5a8a3a', [-0.05,1.1,0.08], [0.5,0,0.3]);
  add('stomach', ell(0.072,0.05,0.045), '#d8925a', [0.065,1.125,0.035], [0,0,-0.6]);
  add('pancreas', tube([[-0.035,1.075,0.02],[0.02,1.09,-0.005],[0.07,1.1,-0.02],[0.105,1.11,-0.03]], 0.014, 20, 10), '#e8b26a');
  const si = []; for (let i = 0; i <= 140; i++){ const t = i/140, a = t * Math.PI * 14, rr = 0.06 * (0.4 + 0.6*Math.abs(Math.sin(t*Math.PI*3.5))); si.push([Math.cos(a)*rr, 1.03 - t*0.12 + Math.sin(a*0.5)*0.008, 0.04 + Math.sin(a)*rr*0.5]); }
  add('smallint', tube(si, 0.011, 500, 8), '#e4a888');
  add('colon', tube([[-0.085,0.9,0.03],[-0.105,0.98,0.03],[-0.105,1.07,0.03],[-0.05,1.085,0.06],[0.05,1.085,0.06],[0.105,1.08,0.02],[0.11,0.98,0.02],[0.09,0.9,0.03],[0.03,0.89,0.0],[0.0,0.87,-0.04]], 0.019, 120, 12), '#c88a5e');
  // ---------- urinary ----------
  mirror(s => {
    add('kidney', ell(0.03,0.055,0.022), '#9b4f3a', [s*0.065,1.06+(s<0?-0.015:0),-0.055], [0,s*0.4,s*-0.2]);
    add('ureter', tube([[s*0.055,1.03+(s<0?-0.015:0),-0.045],[s*0.05,0.98,-0.04],[s*0.045,0.92,0.0],[s*0.02,0.9,0.04]], 0.003, 30, 6), '#c9a26a');
  });
  add('bladder', ell(0.04,0.033,0.035), '#c9a26a', [0,0.9,0.05]);

  // ---------- state ----------
  const st = {visible: Object.fromEntries(SYSTEMS.map(s => [s[0], !['muscular'].includes(s[0])])), skin: 0.16, hover: null, sel: null, isolate: false, running: true, fly: null, quiz: null};
  function applyVis(){
    meshes.forEach(m => {
      const sys = m.userData.sys; m.visible = !!st.visible[sys];
      const isSkin = sys === 'skin';
      const sel = st.sel && m.userData.id === st.sel, hov = st.hover && m.userData.id === st.hover;
      let op = isSkin ? st.skin : (m.userData.id === 'lungs' ? 0.82 : 1);
      if (st.isolate && st.sel && !sel && !isSkin) op = 0.08;
      m.material.opacity = op; m.material.transparent = op < 1; m.material.depthWrite = op >= 0.99;
      m.material.emissive = new THREE.Color(sel ? 0x553366 : (hov ? 0x332244 : 0x000000));
      m.material.needsUpdate = true;
      if (isSkin) m.visible = m.visible && st.skin > 0.02;
    });
  }
  applyVis();

  const ray = new THREE.Raycaster(), ptr = new THREE.Vector2();
  function pick(e){
    const r = renderer.domElement.getBoundingClientRect();
    ptr.x = ((e.clientX - r.left) / r.width) * 2 - 1; ptr.y = -((e.clientY - r.top) / r.height) * 2 + 1;
    ray.setFromCamera(ptr, camera);
    const cand = meshes.filter(m => m.visible && (m.userData.sys !== 'skin' || st.skin > 0.6) && m.material.opacity > 0.1);
    const hit = ray.intersectObjects(cand, false)[0];
    return hit ? hit.object.userData.id : null;
  }
  let down = null;
  renderer.domElement.addEventListener('pointerdown', e => down = {x:e.clientX, y:e.clientY});
  renderer.domElement.addEventListener('pointermove', e => {
    const id = pick(e);
    if (id !== st.hover){ st.hover = id; applyVis(); renderer.domElement.style.cursor = id ? 'pointer' : 'grab'; }
    if (id && !st.quiz){ const o = ORGANS[id]; R.api.tip(e, o.name, o.next ? 'Click to select · double-click to zoom in' : 'Click to select'); } else R.api.tip(null);
  });
  renderer.domElement.addEventListener('pointerleave', () => { st.hover = null; applyVis(); R.api.tip(null); });
  renderer.domElement.addEventListener('pointerup', e => {
    if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 5) return;
    const id = pick(e);
    if (st.quiz && id){ quizAnswer(id); return; }
    select(id);
  });
  renderer.domElement.addEventListener('dblclick', e => { const id = pick(e); if (id && ORGANS[id].next) R.api.go(ORGANS[id].next); });

  function centerOf(id){ const b = new THREE.Box3(); (byId[id]||[]).forEach(m => b.expandByObject(m)); return b; }
  function flyTo(id){
    const b = centerOf(id); if (b.isEmpty()) return;
    const c = b.getCenter(new THREE.Vector3()), size = b.getSize(new THREE.Vector3()).length();
    const dist = Math.max(0.35, size * 2.4);
    const dir = camera.position.clone().sub(controls.target).normalize();
    st.fly = {t0: performance.now(), from: camera.position.clone(), fromT: controls.target.clone(), to: c.clone().add(dir.multiplyScalar(dist)), toT: c};
  }
  function resetView(){ st.fly = {t0: performance.now(), from: camera.position.clone(), fromT: controls.target.clone(), to: V(0,1.15,3.1), toT: V(0,1.0,0)}; }
  function select(id, fly = true){
    st.sel = id; applyVis();
    if (!id){ R.api.select(null); return; }
    const o = ORGANS[id];
    if (fly) flyTo(id);
    const sys = SYSTEMS.find(s => s[0] === o.sys);
    R.api.select({kicker: `${sys ? sys[1] : ''} system`, title: o.name, html:
      `<p>${o.desc}</p>${o.facts.length ? `<dl>${o.facts.map(([k,v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>` : ''}
       <div class="go">${o.next ? `<button class="btn" data-go="${o.next}">Zoom into ${o.name.toLowerCase()} →</button>` : '<span class="empty">No deeper level for this structure yet.</span>'}
       ${(o.alt||[]).map(([v,l]) => `<button class="btn ghost" data-go="${v}">${l} →</button>`).join('')}</div>`});
  }

  // overlays
  const sysPanel = document.createElement('div'); sysPanel.className = 'ov tl panelish sys';
  sysPanel.innerHTML = SYSTEMS.map(([k,l,c]) => `<label><input type="checkbox" data-sys="${k}" ${st.visible[k]?'checked':''}><i style="background:${c}"></i>${l}</label>`).join('') +
    `<div class="sl"><label for="skinOp">Skin opacity (X-ray)</label><input id="skinOp" type="range" min="0" max="1" step="0.01" value="${st.skin}"></div>`;
  sysPanel.addEventListener('change', e => { const k = e.target.dataset.sys; if (k){ st.visible[k] = e.target.checked; applyVis(); } });
  sysPanel.querySelector('#skinOp').addEventListener('input', e => { st.skin = +e.target.value; applyVis(); });
  wrap.appendChild(sysPanel);
  const tools = document.createElement('div'); tools.className = 'ov br tools';
  tools.innerHTML = `<button type="button" data-t="reset">Reset view</button><button type="button" data-t="iso" aria-pressed="false">Isolate selection</button><button type="button" data-t="spin" aria-pressed="false">Auto-rotate</button><button type="button" data-t="quiz" aria-pressed="false">Quiz me</button>`;
  tools.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const t = b.dataset.t;
    if (t === 'reset'){ resetView(); select(null, false); }
    if (t === 'iso'){ st.isolate = !st.isolate; b.setAttribute('aria-pressed', st.isolate); applyVis(); }
    if (t === 'spin'){ controls.autoRotate = !controls.autoRotate; controls.autoRotateSpeed = 1.2; b.setAttribute('aria-pressed', controls.autoRotate); }
    if (t === 'quiz'){ if (st.quiz){ st.quiz = null; b.setAttribute('aria-pressed', false); R.api.select(null); } else { b.setAttribute('aria-pressed', true); quizNext(); } }
  });
  wrap.appendChild(tools);

  function quizNext(){
    const ids = Object.keys(ORGANS).filter(id => byId[id] && st.visible[ORGANS[id].sys] && id !== 'skin');
    const id = ids[Math.floor(Math.random()*ids.length)];
    st.quiz = {target: id, score: st.quiz?.score || 0, n: st.quiz?.n || 0};
    R.api.select({kicker:'Quiz', title:`Find the ${ORGANS[id].name.toLowerCase()}`, html:`<p>Click it on the model. Rotate and use the system toggles if it is hidden.</p><p class="empty">Score ${st.quiz.score} / ${st.quiz.n}</p>`});
  }
  function quizAnswer(id){
    const q = st.quiz, ok = id === q.target; q.n++; if (ok) q.score++;
    select(q.target, true);
    R.api.select({kicker:'Quiz', title: ok ? 'Correct' : `That was the ${ORGANS[id].name.toLowerCase()}`, html:`<p>${ok ? '' : `The ${ORGANS[q.target].name.toLowerCase()} is highlighted now. `}${ORGANS[q.target].desc}</p><p class="empty">Score ${q.score} / ${q.n}</p><div class="go"><button class="btn" data-act="q3next">Next</button></div>`, onAct: () => quizNext()});
  }

  function resize(){ const w = wrap.clientWidth, h = wrap.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); renderer.domElement.style.width = w + 'px'; renderer.domElement.style.height = h + 'px'; camera.aspect = w / h; camera.updateProjectionMatrix(); }
  const ro = new ResizeObserver(resize); ro.observe(wrap);
  function frame(){
    requestAnimationFrame(frame);
    if (!R.running) return;
    if (st.fly){ const u = Math.min(1, (performance.now() - st.fly.t0) / 900), e = 1 - Math.pow(1-u, 3);
      camera.position.lerpVectors(st.fly.from, st.fly.to, e); controls.target.lerpVectors(st.fly.fromT, st.fly.toT, e); if (u >= 1) st.fly = null; }
    controls.update(); renderer.render(scene, camera);
  }
  R = {wrap, api, resize, running: true, select, flyTo, resetView, st, applyVis, ORGANS, focus(ids){ if (ids && ids[0]) select(ids[0]); else { select(null, false); resetView(); } }};
  resize(); frame();
  return R;
}
function detach(){ if (active === 'model'){ Anatomy3D.detach(); return; } if (R){ R.running = false; R.wrap.remove(); R.api.tip(null); } }
window.Body3D = { init, detach, ORGANS, SYSTEMS };
})();
