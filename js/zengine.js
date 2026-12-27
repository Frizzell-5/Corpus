// ZEngine: renderer for the Z-Anatomy model (CC BY-SA 4.0, derived from BodyParts3D) used by the Regional anatomy atlas.
// One WebGL renderer for the whole session, re-parented into whichever view needs it.
// Geometry: assets/zanatomy/zatlas.json + z-<n>.bin.gz (int16 positions in a shared box, int8 normals, uint8 tissue, indices).
// Per-part state lives in textures read by the shaders: visibility, highlight, fade (ghost), tint, fibre axis.
(function(){
const BASE = 'assets/zanatomy/';
// display systems: [colour, roughness, label]
const SYS = {
  bone:['#e6dcc4', .62, 'Bones'], cartilage:['#b8d2d6', .4, 'Cartilage'], tooth:['#f4f0e4', .3, 'Teeth'], attach:['#e6dcc4', .62, 'Attachments'],
  muscle:['#a3433a', .5, 'Muscles'], fascia:['#d8d0bf', .55, 'Fasciae'], bursa:['#a9c3d4', .35, 'Bursae'], sheath:['#c3d4d8', .4, 'Tendon sheaths'],
  nerve:['#e9c64a', .45, 'Nerves'], brain:['#e5c2b3', .6, 'Brain'], cord:['#ead39a', .55, 'Spinal cord'], sense:['#d9cbb9', .45, 'Eye & ear'],
  artery:['#c8362d', .42, 'Arteries'], vein:['#3d68ad', .42, 'Veins'], heart:['#b3463d', .48, 'Heart'],
  resp:['#d69aa1', .6, 'Airways & lungs'], gut:['#c99872', .55, 'Digestive'], urinary:['#b5705a', .5, 'Urinary'], genital:['#c69d98', .55, 'Genital'],
  endocrine:['#c98a6c', .55, 'Endocrine'], viscera:['#c7a48c', .6, 'Cavities'], joint:['#cfd9d0', .5, 'Ligaments & joints'], lymph:['#97bd82', .55, 'Lymphoid'],
  skin:['#d4a184', .7, 'Skin'], hair:['#3a2a20', .9, 'Hair'], other:['#bbbbbb', .6, 'Other'],
};
const TISSUE = ['#000000', '#ece5d4', '#b9d5d8', '#f4f0e4'];   // 0 keep, 1 tendon, 2 cartilage, 3 enamel
let E = null;

function create(){
  const wrap = document.createElement('div'); wrap.className = 'zeng';
  const renderer = new THREE.WebGLRenderer({antialias:true, alpha:false, powerPreference:'high-performance', preserveDrawingBuffer:false});
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.outputEncoding = THREE.sRGBEncoding; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.setClearColor(0x0b0b0c, 1); renderer.localClippingEnabled = true;
  wrap.appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(28, 1, .01, 40);
  const controls = new THREE.OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true; controls.dampingFactor = .09; controls.minDistance = .05; controls.maxDistance = 6; controls.screenSpacePanning = true;
  scene.add(new THREE.HemisphereLight(0xffffff, 0x2a2e34, .62));
  const key = new THREE.DirectionalLight(0xfff4e6, 1.55); key.position.set(-1.6, 3.2, 2.6);
  const fill = new THREE.DirectionalLight(0xdbe6ff, .55); fill.position.set(2.4, 1.2, 1.8);
  const rim = new THREE.DirectionalLight(0xeef3ff, .95); rim.position.set(1.2, 1.8, -2.8);
  const head = new THREE.DirectionalLight(0xffffff, .35); camera.add(head); scene.add(camera);
  scene.add(key, fill, rim);

  const TW = 4096;
  const stA = new Uint8Array(TW * 4), stB = new Uint8Array(TW * 4), stC = new Uint8Array(TW * 4);
  const mk = a => { const t = new THREE.DataTexture(a, TW, 1, THREE.RGBAFormat); t.needsUpdate = true; return t; };
  const texA = mk(stA), texB = mk(stB), texC = mk(stC);
  const clipPlane = new THREE.Plane(new THREE.Vector3(0, -1, 0), 99);
  const U = {zA:{value:texA}, zB:{value:texB}, zC:{value:texC}, zW:{value:TW}, zTis:{value:TISSUE.map(c => new THREE.Color(c).convertSRGBToLinear())}, zTime:{value:0}};
  const VHEAD = 'attribute float partIndex; attribute float tissue; uniform sampler2D zA; uniform sampler2D zB; uniform sampler2D zC; uniform float zW;\nvarying float vVis; varying float vHi; varying float vFade; varying vec4 vTint; varying float vTis; varying vec3 vAxis; varying vec3 vWPos;\n';
  const VBODY = 'vec2 zuv = vec2((partIndex + .5) / zW, .5); vec4 za = texture2D(zA, zuv); vec4 zb = texture2D(zB, zuv); vec4 zc = texture2D(zC, zuv);\nvVis = za.r; vHi = za.g; vFade = za.b; vTint = vec4(zb.rgb, za.a); vTis = tissue; vAxis = zc.rgb * 2. - 1.; vWPos = (modelMatrix * vec4(transformed, 1.)).xyz;';
  const FHEAD = 'varying float vVis; varying float vHi; varying float vFade; varying vec4 vTint; varying float vTis; varying vec3 vAxis; varying vec3 vWPos; uniform vec3 zTis[4]; uniform float zFibre;\n';
  const mats = {};
  Object.entries(SYS).forEach(([k, [col, rough]]) => {
    const m = new THREE.MeshStandardMaterial({color:new THREE.Color(col).convertSRGBToLinear(), roughness:rough, metalness:.02, side:THREE.DoubleSide, clippingPlanes:[clipPlane]});
    const fibre = k === 'muscle' ? 1 : 0;
    m.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, U, {zFibre:{value:fibre}});
      sh.vertexShader = VHEAD + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + VBODY);
      sh.fragmentShader = FHEAD + sh.fragmentShader
        .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif (vVis < .5) discard;\nif (vFade > .5 && mod(floor(gl_FragCoord.x) + 2. * floor(gl_FragCoord.y), 4.) > .5) discard;')
        .replace('#include <color_fragment>', `#include <color_fragment>
int ti = int(vTis + .5);
if (ti == 1) diffuseColor.rgb = zTis[1]; else if (ti == 2) diffuseColor.rgb = zTis[2]; else if (ti == 3) diffuseColor.rgb = zTis[3];
if (zFibre > .5 && ti == 0 && length(vAxis) > .5){
  vec3 a = normalize(vAxis); vec3 q = vWPos - a * dot(vWPos, a);
  vec3 u = normalize(cross(a, abs(a.y) < .9 ? vec3(0., 1., 0.) : vec3(1., 0., 0.))); vec3 w = cross(a, u);
  float s = sin(dot(q, u) * 1150. + sin(dot(vWPos, a) * 90.) * 1.3) * .5 + sin(dot(q, w) * 1530.) * .5;
  diffuseColor.rgb *= .9 + .1 * s;
}
diffuseColor.rgb = mix(diffuseColor.rgb, vTint.rgb, vTint.a);
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.45, .56, 1.), vHi * .42);`)
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(.10, .14, .32) * vHi;');
    };
    mats[k] = m;
  });
  const pickMat = new THREE.ShaderMaterial({uniforms:Object.assign({}, U), side:THREE.DoubleSide, clipping:true, clippingPlanes:[clipPlane],
    vertexShader: VHEAD + '#include <clipping_planes_pars_vertex>\nvarying float vId; void main(){ vec3 transformed = position; ' + VBODY + ' vId = partIndex + 1.; vec4 mvPosition = modelViewMatrix * vec4(transformed, 1.); gl_Position = projectionMatrix * mvPosition;\n#include <clipping_planes_vertex>\n}',
    fragmentShader: '#include <clipping_planes_pars_fragment>\nvarying float vVis; varying float vHi; varying float vFade; varying vec4 vTint; varying float vTis; varying vec3 vAxis; varying vec3 vWPos; varying float vId; uniform float zPickFade; void main(){\n#include <clipping_planes_fragment>\nif (vVis < .5 || (vFade > .5 && zPickFade < .5)) discard; gl_FragColor = vec4(mod(vId, 256.) / 255., floor(vId / 256.) / 255., 0., 1.); }'});
  pickMat.uniforms.zPickFade = {value:0};
  const pickScene = new THREE.Scene(), pickRT = new THREE.WebGLRenderTarget(1, 1), px = new Uint8Array(4);

  const Z = {wrap, renderer, scene, camera, controls, SYS, parts:[], lms:[], samples:[], dirty:true, running:false, listeners:new Set(), fly:null, clip:null,
    progress:0, ready:null, stA, stB, stC};
  controls.addEventListener('change', () => { Z.dirty = true; });

  // ---------- state ----------
  // fn(i, part) → {v:bool, h:0..1, f:bool, t:[r,g,b,a 0..1]}
  Z.apply = fn => {
    for (let i = 0; i < Z.parts.length; i++){
      const s = fn(i, Z.parts[i]) || {}; const o = i * 4;
      stA[o] = s.v ? 255 : 0; stA[o + 1] = Math.round((s.h || 0) * 255); stA[o + 2] = s.f ? 255 : 0;
      if (s.t){ stB[o] = s.t[0] * 255; stB[o + 1] = s.t[1] * 255; stB[o + 2] = s.t[2] * 255; stA[o + 3] = Math.round((s.t[3] ?? .8) * 255); } else stA[o + 3] = 0;
    }
    texA.needsUpdate = texB.needsUpdate = true; Z.dirty = true;
  };
  Z.setHi = (i, h) => { stA[i * 4 + 1] = Math.round(h * 255); texA.needsUpdate = true; Z.dirty = true; };
  Z.isVis = i => stA[i * 4] > 0;
  Z.isFaded = i => stA[i * 4 + 2] > 0;

  // ---------- camera ----------
  Z.flyTo = (pos, target, ms = 900) => { if (!ms){ camera.position.copy(pos); controls.target.copy(target); controls.update(); Z.dirty = true; return; }
    Z.fly = {t0:performance.now(), ms, from:camera.position.clone(), fromT:controls.target.clone(), to:pos.clone(), toT:target.clone()}; };
  Z.frameBox = (box, dir, ms = 900, pad = 1.18) => {
    const c = box.getCenter(new THREE.Vector3()), sz = box.getSize(new THREE.Vector3());
    const d = (dir || camera.position.clone().sub(controls.target)).clone().normalize();
    // fit the box's extent seen across the view direction
    const up = new THREE.Vector3(0, 1, 0), right = new THREE.Vector3().crossVectors(up, d).normalize(); if (right.lengthSq() < .01) right.set(1, 0, 0);
    const up2 = new THREE.Vector3().crossVectors(d, right).normalize();
    const half = new THREE.Vector3(sz.x / 2, sz.y / 2, sz.z / 2);
    const ext = v => Math.abs(v.x) * half.x + Math.abs(v.y) * half.y + Math.abs(v.z) * half.z;
    const w = ext(right), h = ext(up2), depth = ext(d);
    const fovV = THREE.MathUtils.degToRad(camera.fov), fovH = 2 * Math.atan(Math.tan(fovV / 2) * camera.aspect);
    const dist = Math.max(h / Math.tan(fovV / 2), w / Math.tan(fovH / 2)) * pad + depth;
    // keep the subject centred in the part of the canvas not covered by side panels
    const H = renderer.domElement.clientHeight || 600, wpp = 2 * dist * Math.tan(fovV / 2) / H, sh = (Z.shiftPx || 0) * wpp;
    const t = c.clone().add(right.clone().multiplyScalar(-sh));
    Z.flyTo(t.clone().add(d.multiplyScalar(Math.max(.12, dist))), t, ms);
  };
  Z.partsBox = ids => { const b = new THREE.Box3(); ids.forEach(i => { const p = Z.parts[i]; b.expandByPoint(new THREE.Vector3(...p.bounds[0])); b.expandByPoint(new THREE.Vector3(...p.bounds[1])); }); return b; };
  Z.setClip = (axis, v) => { Z.clip = axis ? {axis, v} : null;
    if (!axis){ clipPlane.set(new THREE.Vector3(0, -1, 0), 99); }
    else { const n = {x:[-1, 0, 0], y:[0, -1, 0], z:[0, 0, -1], '-x':[1, 0, 0], '-z':[0, 0, 1]}[axis]; clipPlane.normal.set(...n); clipPlane.constant = axis[0] === '-' ? -v : v; }
    Z.dirty = true; };
  Z.project = v => { const p = v.clone().project(camera), r = renderer.domElement.getBoundingClientRect(); return {x:(p.x + 1) / 2 * r.width, y:(1 - p.y) / 2 * r.height, z:p.z, w:r.width, h:r.height}; };
  // surface point of a part facing the camera (from a sample of its vertices)
  Z.facing = (i, extra) => { const s = Z.samples[i]; if (!s || !s.length) return new THREE.Vector3(...Z.parts[i].bounds[0].map((v, k) => (v + Z.parts[i].bounds[1][k]) / 2));
    const d = camera.position.clone().sub(controls.target).normalize(); let best = -1e9, bi = 0;
    const c = Z.center(i);
    for (let k = 0; k < s.length; k += 3){ const sc = (s[k] - c.x) * d.x + (s[k + 1] - c.y) * d.y + (s[k + 2] - c.z) * d.z - (extra ? Math.hypot(s[k] - c.x, s[k + 1] - c.y, s[k + 2] - c.z) * .7 : 0); if (sc > best){ best = sc; bi = k; } }
    return new THREE.Vector3(s[bi], s[bi + 1], s[bi + 2]); };
  Z.center = i => { const b = Z.parts[i].bounds; return new THREE.Vector3((b[0][0] + b[1][0]) / 2, (b[0][1] + b[1][1]) / 2, (b[0][2] + b[1][2]) / 2); };

  // ---------- picking ----------
  Z.pick = (x, y, withFaded) => {
    if (!Z.parts.length) return -1;
    const r = renderer.domElement.getBoundingClientRect(), pr = renderer.getPixelRatio();
    pickMat.uniforms.zPickFade.value = withFaded ? 1 : 0;
    camera.setViewOffset(r.width * pr, r.height * pr, (x - r.left) * pr, (y - r.top) * pr, 1, 1);
    renderer.setRenderTarget(pickRT); renderer.setClearColor(0, 0); renderer.clear(); renderer.render(pickScene, camera);
    renderer.readRenderTargetPixels(pickRT, 0, 0, 1, 1, px);
    renderer.setRenderTarget(null); renderer.setClearColor(0x0b0b0c, 1); camera.clearViewOffset();
    return px[0] + px[1] * 256 - 1;
  };
  // depth peeling by visibility: which of `ids` can be seen from each direction, layer by layer
  Z.peel = (ids, box, dirs, maxLayers = 7) => {
    const N = 200, rt = new THREE.WebGLRenderTarget(N, N), buf = new Uint8Array(N * N * 4), cam = new THREE.PerspectiveCamera(28, 1, .01, 40);
    const keep = stA.slice(), layer = new Map(), left = new Set(ids);
    for (let i = 0; i < Z.parts.length; i++){ stA[i * 4] = 0; stA[i * 4 + 2] = 0; }
    ids.forEach(i => stA[i * 4] = 255); texA.needsUpdate = true;
    const c = box.getCenter(new THREE.Vector3()), rad = box.getSize(new THREE.Vector3()).length() / 2;
    for (let L = 0; L < maxLayers && left.size; L++){
      const seen = new Map();
      dirs.forEach(d => { cam.position.copy(c).add(d.clone().normalize().multiplyScalar(rad / Math.sin(THREE.MathUtils.degToRad(14)) * 1.05)); cam.lookAt(c); cam.updateMatrixWorld();
        renderer.setRenderTarget(rt); renderer.setClearColor(0, 0); renderer.clear(); renderer.render(pickScene, cam); renderer.readRenderTargetPixels(rt, 0, 0, N, N, buf);
        for (let k = 0; k < buf.length; k += 4){ const id = buf[k] + buf[k + 1] * 256 - 1; if (id >= 0) seen.set(id, (seen.get(id) || 0) + 1); } });
      const now = [...left].filter(i => (seen.get(i) || 0) > 6);
      if (!now.length){ [...left].forEach(i => layer.set(i, L)); break; }
      now.forEach(i => { layer.set(i, L); left.delete(i); stA[i * 4] = 0; }); texA.needsUpdate = true;
    }
    [...left].forEach(i => layer.set(i, maxLayers - 1));
    renderer.setRenderTarget(null); renderer.setClearColor(0x0b0b0c, 1); rt.dispose();
    stA.set(keep); texA.needsUpdate = true; Z.dirty = true;
    return layer;
  };

  // ---------- frame loop ----------
  function resize(){ const el = wrap.parentElement; if (!el) return; const w = el.clientWidth, h = el.clientHeight; if (!w || !h) return;
    renderer.setSize(w, h, false); renderer.domElement.style.width = w + 'px'; renderer.domElement.style.height = h + 'px'; camera.aspect = w / h; camera.updateProjectionMatrix(); Z.dirty = true; }
  Z.resize = resize;
  const ro = new ResizeObserver(resize);
  function frame(t){
    requestAnimationFrame(frame);
    if (!Z.running) return;
    if (Z.fly){ const u = Math.min(1, (performance.now() - Z.fly.t0) / Z.fly.ms), k = u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
      camera.position.lerpVectors(Z.fly.from, Z.fly.to, k); controls.target.lerpVectors(Z.fly.fromT, Z.fly.toT, k); if (u >= 1) Z.fly = null; Z.dirty = true; }
    controls.update();
    if (Z.dirty){ Z.dirty = false; renderer.render(scene, camera); Z.listeners.forEach(f => f()); }
  }
  Z.attach = host => { host.appendChild(wrap); ro.observe(host); Z.running = true; resize(); Z.dirty = true; };
  Z.detach = () => { Z.running = false; try { ro.unobserve(wrap.parentElement); } catch(_){} wrap.remove(); Z.listeners.clear(); };
  requestAnimationFrame(frame);

  // ---------- load ----------
  Z.ready = (async () => {
    const r = await fetch(BASE + 'zatlas.json'); if (!r.ok) throw new Error('zatlas');
    const A = await r.json(); Z.atlas = A; Z.parts = A.parts; Z.lms = A.landmarks; Z.box = A.box;
    const groups = {}; let done = 0;
    const one = async ci => {
      const c = A.chunks[ci]; const res = await fetch(BASE + c.url); if (!res.ok) throw new Error('chunk');
      const raw = await res.arrayBuffer(), sig = new Uint8Array(raw, 0, 2);
      const buf = sig[0] === 0x1f && sig[1] === 0x8b ? await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer() : raw;
      const by = {}; A.parts.forEach((p, i) => { if (p.chunk === ci) (by[p.sys] = by[p.sys] || []).push(i); });
      const bmin = A.box.min, bsz = A.box.max.map((v, k) => v - bmin[k]);
      Object.entries(by).forEach(([sys, ids]) => {
        let nv = 0, ni = 0; ids.forEach(i => { nv += A.parts[i].vc; ni += A.parts[i].ic; });
        const pos = new Float32Array(nv * 3), nor = new Int8Array(nv * 3), tis = new Uint8Array(nv), pid = new Float32Array(nv), idx = new Uint32Array(ni);
        let v0 = 0, i0 = 0;
        ids.forEach(i => { const p = A.parts[i];
          const q = new Int16Array(buf, p.p, p.vc * 3);
          for (let k = 0; k < p.vc * 3; k++){ const ax = k % 3; pos[v0 * 3 + k] = (q[k] + 32767) / 65534 * bsz[ax] + bmin[ax]; }
          nor.set(new Int8Array(buf, p.n, p.vc * 3), v0 * 3);
          if (p.t !== undefined) tis.set(new Uint8Array(buf, p.t, p.vc), v0);
          const src = p.i32 ? new Uint32Array(buf, p.i, p.ic) : new Uint16Array(buf, p.i, p.ic); for (let k = 0; k < p.ic; k++) idx[i0 + k] = src[k] + v0;
          pid.fill(i, v0, v0 + p.vc);
          // a sample of surface points (label anchors) and the fibre axis (principal direction) for muscles
          const step = Math.max(1, Math.floor(p.vc / 160)), smp = [];
          for (let k = 0; k < p.vc; k += step) smp.push(pos[(v0 + k) * 3], pos[(v0 + k) * 3 + 1], pos[(v0 + k) * 3 + 2]);
          Z.samples[i] = new Float32Array(smp);
          if (p.sys === 'muscle') axisOf(i, smp);
          v0 += p.vc; i0 += p.ic; });
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3, true));
        g.setAttribute('tissue', new THREE.BufferAttribute(tis, 1)); g.setAttribute('partIndex', new THREE.BufferAttribute(pid, 1)); g.setIndex(new THREE.BufferAttribute(idx, 1));
        const m = new THREE.Mesh(g, mats[sys] || mats.other); m.frustumCulled = false; scene.add(m);
        const pm = new THREE.Mesh(g, pickMat); pm.frustumCulled = false; pickScene.add(pm);
        (groups[sys] = groups[sys] || []).push(m);
      });
      texC.needsUpdate = true;
      done++; Z.progress = done / A.chunks.length; Z.listeners.forEach(f => f('progress')); Z.dirty = true;
    };
    let cur = 0; await Promise.all([0, 1, 2].map(async () => { while (cur < A.chunks.length) await one(cur++); }));
    Z.loaded = true; Z.dirty = true; return Z;
  })();
  // principal axis by power iteration on the covariance of the sample points
  function axisOf(i, s){
    const n = s.length / 3; if (n < 4) return; let cx = 0, cy = 0, cz = 0; for (let k = 0; k < s.length; k += 3){ cx += s[k]; cy += s[k + 1]; cz += s[k + 2]; } cx /= n; cy /= n; cz /= n;
    let xx = 0, xy = 0, xz = 0, yy = 0, yz = 0, zz = 0;
    for (let k = 0; k < s.length; k += 3){ const x = s[k] - cx, y = s[k + 1] - cy, z = s[k + 2] - cz; xx += x * x; xy += x * y; xz += x * z; yy += y * y; yz += y * z; zz += z * z; }
    let v = [.3, 1, .2]; for (let it = 0; it < 24; it++){ const w = [xx * v[0] + xy * v[1] + xz * v[2], xy * v[0] + yy * v[1] + yz * v[2], xz * v[0] + yz * v[1] + zz * v[2]]; const l = Math.hypot(...w) || 1; v = w.map(x => x / l); }
    const o = i * 4; stC[o] = (v[0] * .5 + .5) * 255; stC[o + 1] = (v[1] * .5 + .5) * 255; stC[o + 2] = (v[2] * .5 + .5) * 255;
  }
  return Z;
}
const supported = () => /^https?:$/.test(location.protocol) && typeof DecompressionStream !== 'undefined' && typeof THREE !== 'undefined';
window.ZEngine = { get: () => E || (E = create()), supported, SYS, peek: () => E };
})();
