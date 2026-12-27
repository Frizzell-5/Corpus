// Regional anatomy, 2D levels below the abdominal wall dissection (js/regions.js):
// rectus sheath above and below the arcuate line, the inguinal canal with hernia routes, and the spermatic cord.
// Same data format and engine as js/structures.js.
(function(){
const K = window.StructKit, S = window.STRUCT;
const {smooth, lin, hot, C, f1} = K;
Object.assign(window.LADDER, {
  'rg:aaw':['body','muscle'],
  'st:rectsheath':['rg:aaw'], 'st:inguinal':['rg:aaw'], 'st:spermcord':['st:inguinal'],
});
const T = {skin:'#e3b49a', fat:'#f0d58c', msc:'#c25a5a', msc2:'#9c3f42', apo:'#eeebe3', apoE:'#cfcac0', tf:'#c9b7a8', per:'#e2a9a0', nerve:'#f0c24b', art:'#d63c3c', vein:'#4062c4', bone:'#ece4d0', cord:'#d99b84', lig:'#f6f1e4'};
const lerp = (a, b, t) => a + (b - a) * t;
const stp = (x, a, b) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const title = (x, y, t, anchor = 'middle') => `<text x="${x}" y="${y}" text-anchor="${anchor}" class="lbl-h" pointer-events="none">${t}</text>`;
const note = (x, y, t, anchor = 'start') => `<text x="${x}" y="${y}" text-anchor="${anchor}" class="lbl" pointer-events="none" style="font-size:13px;fill:var(--muted)">${t}</text>`;
const pathOf = (f, a, b, dx = 4) => { let d = ''; for (let x = a; x <= b + .01; x += dx) d += (d ? 'L' : 'M') + f1(x) + ' ' + f1(f(x)); return d; };
// filled band between two curves top(x) and bot(x) for x in [a, b]
const band = (top, bot, a, b, dx = 4) => { const P = []; for (let x = a; x <= b + .01; x += dx) P.push([x, top(x)]); for (let x = b; x >= a - .01; x -= dx) P.push([x, bot(x)]); return 'M' + P.map(p => f1(p[0]) + ' ' + f1(p[1])).join('L') + 'Z'; };

// ---------------------------------------------------------------- RECTUS SHEATH
// Two transverse sections of the right half of the wall (patient's right; lateral on the left, midline on the right).
function sheathSection(oy, above, sfx){
  const KK = 1.75, Y = v => oy + v * KK, X0 = 150, XL = 574;
  const eo = x => Y(lerp(42, above ? 47 : 46.5, stp(x, 330, 400)));
  const ioA = x => Y(lerp(58, above ? 49.6 : 49.2, stp(x, 380, 410)));
  const ioP = x => Y(lerp(58, 103.4, stp(x, 384, 414)));
  const ta = x => Y(above ? lerp(74, 105.6, stp(x, 384, 420)) : lerp(74, 51.8, stp(x, 380, 414)));
  const tf = x => Y(lerp(84, above ? 109.6 : 104, stp(x, 385, 420)));
  const raTop = x => Y((above ? 52.5 : 55) - 1.6 * Math.sin(Math.PI * stp(x, 404, 548)));
  const raBot = x => Y((above ? 100.5 : 100.5) + 1.6 * Math.sin(Math.PI * stp(x, 404, 548)));
  let s = '';
  s += `<path d="${band(() => Y(0), () => Y(4), X0, 600)}" fill="${T.skin}"/>`;
  s += hot('fat' + sfx, `<path d="${band(() => Y(4), () => Y(33), X0, 600)}" fill="${T.fat}" opacity=".85"/>`);
  if (sfx === 1) s = s.replace(`<path d="${band(() => Y(0), () => Y(4), X0, 600)}" fill="${T.skin}"/>`, hot('skin1', `<path d="${band(() => Y(0), () => Y(4), X0, 600)}" fill="${T.skin}"/>`));
  // flat muscles (fleshy parts) with fibre hints
  const th = (x, w, a, b) => lerp(w, 1.2, stp(x, a, b));
  s += hot('eo' + sfx, `<path d="${band(x => eo(x) - th(x, 6.5, 290, 336) * KK, x => eo(x) + th(x, 6.5, 290, 336) * KK, X0, 336)}" fill="${T.msc}" stroke="${T.msc2}" stroke-width=".8"/>`);
  s += hot('io' + sfx, `<path d="${band(x => Y(58) - th(x, 7, 340, 382) * KK, x => Y(58) + th(x, 7, 340, 382) * KK, X0, 382)}" fill="${T.msc}" stroke="${T.msc2}" stroke-width=".8"/>`);
  s += hot('ta' + sfx, `<path d="${band(x => ta(x) - th(x, 5.5, 352, 392) * KK, x => ta(x) + th(x, 5.5, 352, 392) * KK, X0, 392)}" fill="${T.msc}" stroke="${T.msc2}" stroke-width=".8"/>`);
  for (let x = X0 + 12; x < 330; x += 22) s += `<line x1="${x}" y1="${f1(eo(x) - 8)}" x2="${x + 10}" y2="${f1(eo(x) + 8)}" stroke="${T.msc2}" stroke-width="1.2" opacity=".6" pointer-events="none"/>`;
  for (let x = X0 + 12; x < 360; x += 22) s += `<line x1="${x + 10}" y1="${f1(Y(58) - 9)}" x2="${x}" y2="${f1(Y(58) + 9)}" stroke="${T.msc2}" stroke-width="1.2" opacity=".6" pointer-events="none"/>`;
  for (let x = X0 + 12; x < 380; x += 14) s += `<circle cx="${x}" cy="${f1(ta(x))}" r="1.6" fill="${T.msc2}" opacity=".7" pointer-events="none"/>`;
  // extraperitoneal fat, transversalis fascia, peritoneum
  s += hot('epf' + sfx, `<path d="${band(x => tf(x) + 2, x => tf(x) + 11, X0, XL)}" fill="${T.fat}" opacity=".7"/>`);
  s += hot('tf' + sfx, `<path d="${pathOf(tf, X0, XL)}" stroke="${T.tf}" stroke-width="3.2" fill="none"/>`);
  s += hot('per' + sfx, `<path d="${pathOf(x => tf(x) + 13, X0, XL)}" stroke="${T.per}" stroke-width="2.6" fill="none"/>`);
  // rectus
  s += hot('ra' + sfx, `<path d="${band(raTop, raBot, 404, 548, 4)}" fill="${T.msc}" stroke="${T.msc2}" stroke-width="1"/>`);
  for (let x = 418; x < 540; x += 15) for (let v = 60; v < 98; v += 11) s += `<circle cx="${x + (v % 2) * 6}" cy="${f1(Y(v))}" r="2" fill="${T.msc2}" opacity=".55" pointer-events="none"/>`;
  // aponeuroses
  const apo = (id, f, a, b, w = 3.4) => hot(id, `<path d="${pathOf(f, a, b)}" stroke="${T.apoE}" stroke-width="${w + 1.6}" fill="none"/><path d="${pathOf(f, a, b)}" stroke="${T.apo}" stroke-width="${w}" fill="none"/>`);
  s += apo('eoapo' + sfx, eo, 334, XL);
  if (above){ s += apo('ioant', ioA, 380, XL); s += apo('iopost', ioP, 380, XL); s += apo('taapo1', ta, 390, XL); }
  else { s += apo('ioapo2', ioA, 380, XL); s += apo('taapo2', ta, 390, XL); }
  // linea alba
  s += hot('la' + sfx, `<rect x="548" y="${f1(Y(above ? 46 : 46))}" width="${XL - 548}" height="${f1((above ? 61 : 56.5) * KK)}" rx="4" fill="${T.lig}" stroke="${T.apoE}"/>`);
  // epigastric vessels behind the rectus
  const vy = above ? Y(102.2) : Y(102.2);
  s += hot(above ? 'sepi' : 'iepi', `<circle cx="470" cy="${f1(vy)}" r="5.2" fill="${T.art}" stroke="#0004"/><circle cx="458" cy="${f1(vy)}" r="4.2" fill="${T.vein}" stroke="#0004"/><circle cx="482" cy="${f1(vy)}" r="4.2" fill="${T.vein}" stroke="#0004"/>`);
  // segmental nerve: in the neurovascular plane, through the sheath and rectus to the skin
  s += hot('nerve' + sfx, `<path d="M${X0} ${f1(Y(66))} L390 ${f1(Y(66.5))} C405 ${f1(Y(70))} 415 ${f1(Y(above ? 96 : 92))} 432 ${f1(Y(above ? 97 : 93))} C455 ${f1(Y(96))} 462 ${f1(Y(70))} 468 ${f1(Y(52))} L474 ${f1(Y(30))} L480 ${f1(Y(10))}" stroke="${T.nerve}" stroke-width="2.6" fill="none" stroke-linecap="round"/>`);
  s += hot('ls' + sfx, `<circle cx="402" cy="${f1(Y(76))}" r="9" fill="#0000" stroke="var(--fg)" stroke-dasharray="3 3" stroke-width="1.4"/>`);
  // fades at the cut edges
  s += `<rect x="${X0 - 1}" y="${oy - 4}" width="22" height="${f1(130 * KK)}" fill="url(#rsFadeL)" pointer-events="none"/><rect x="${XL - 2}" y="${oy - 4}" width="34" height="${f1(130 * KK)}" fill="url(#rsFadeR)" pointer-events="none"/>`;
  s += note(X0, oy + 128 * KK, 'Lateral (flank)') + note(XL + 2, oy + 128 * KK, 'Midline', 'end');
  return s;
}
S.rectsheath = {
  title:'Rectus sheath', kicker:'Regional anatomy · Cross-section', sub:'How the three flat-muscle aponeuroses wrap the rectus abdominis, and how that changes at the arcuate line.',
  fig:'Transverse sections through the right half of the wall: above the arcuate line (top) and below it (bottom); front of the body is up', light:false, clip:true,
  draw(){
    let s = `<defs>${lin('rsFadeL', [[0, 'var(--bg)', 1], [1, 'var(--bg)', 0]], 0, 0, 1, 0)}${lin('rsFadeR', [[0, 'var(--bg)', 0], [1, 'var(--bg)', 1]], 0, 0, 1, 0)}</defs>`;
    s += title(362, 30, 'Above the arcuate line (e.g. at the umbilicus)');
    s += sheathSection(48, true, 1);
    s += title(362, 352, 'Below the arcuate line');
    s += sheathSection(368, false, 2);
    return s;
  },
  parts:[
    ['skin1','Skin','Thin skin over a variable layer of subcutaneous fat.',{lab:[140,40],at:[170,50]}],
    ['fat1','Subcutaneous tissue','Fatty (Camper’s) layer with the membranous (Scarpa’s) layer in its deep part below the umbilicus.',{lab:[140,78],at:[200,80]}],
    ['eo1','External oblique','Outermost flat muscle. Its fleshy part stops lateral to the rectus; the rest is aponeurosis.',{lab:[140,118],at:[200,122]}],
    ['io1','Internal oblique','Middle flat muscle. Its aponeurosis splits at the lateral border of the rectus.',{lab:[140,150],at:[210,150]}],
    ['ta1','Transversus abdominis','Deepest flat muscle, fibres running horizontally (seen end-on as dots).',{lab:[140,180],at:[230,178]}],
    ['nerve1','Thoracoabdominal nerve (T7–T11)','Runs between internal oblique and transversus (the neurovascular plane), pierces the posterior sheath, runs behind the rectus, then pierces the rectus and anterior sheath to reach the skin.',{lab:[140,210],at:[260,163]}],
    ['tf1','Transversalis fascia','Lines the deep surface of transversus and, behind the rectus, the posterior sheath.',{lab:[140,236],at:[250,196]}],
    ['per1','Parietal peritoneum','Innermost layer; extraperitoneal fat lies between it and the transversalis fascia.',{lab:[140,262],at:[280,208]}],
    ['eoapo1','External oblique aponeurosis','Passes in front of the rectus, forming the anterior layer of the sheath together with the anterior lamina of the internal oblique.',{lab:[660,52],at:[470,130]}],
    ['ioant','Internal oblique: anterior lamina','Above the arcuate line the internal oblique aponeurosis splits; this lamina fuses with the external oblique aponeurosis in front of the rectus.',{lab:[660,82],at:[440,135]}],
    ['la1','Linea alba','All six aponeuroses (three on each side) interlace in the midline. 1–2 cm wide at this level.',{lab:[660,112],at:[562,150]}],
    ['ra1','Rectus abdominis','Inside the sheath. Free to slide on the posterior layer; fused to the anterior layer only at its tendinous intersections.',{lab:[660,142],at:[520,180]}],
    ['sepi','Superior epigastric vessels','Run inside the sheath behind the rectus, on the posterior layer, and anastomose with the inferior epigastric vessels near the umbilicus.',{lab:[660,172],at:[470,227]}],
    ['iopost','Internal oblique: posterior lamina','Passes behind the rectus and fuses with the transversus aponeurosis to form the posterior layer of the sheath.',{lab:[660,202],at:[500,229]}],
    ['taapo1','Transversus aponeurosis (posterior sheath)','Above the arcuate line it passes behind the rectus.',{lab:[660,232],at:[530,234]}],
    ['ls1','Linea semilunaris','Lateral border of the rectus sheath, where the internal oblique aponeurosis splits. Spigelian hernias appear just lateral to it.',{lab:[660,262],at:[402,181]}],
    ['epf1','Extraperitoneal fat','Between transversalis fascia and peritoneum.',{lab:[140,290],at:[300,202]}],
    ['eo2','External oblique (below the arcuate line)','Same muscle at a lower level.',{lab:[140,440],at:[200,442]}],
    ['io2','Internal oblique (below the arcuate line)','Its whole aponeurosis now passes in front of the rectus.',{lab:[140,470],at:[210,470]}],
    ['ta2','Transversus abdominis (below the arcuate line)','Its aponeurosis now also passes in front of the rectus.',{lab:[140,500],at:[230,498]}],
    ['tf2','Transversalis fascia (behind the rectus)','Below the arcuate line it is the only layer between the rectus and the extraperitoneal fat and peritoneum.',{lab:[660,560],at:[470,551]}],
    ['eoapo2','Anterior sheath: all three aponeuroses','External oblique, internal oblique and transversus aponeuroses all pass in front of the rectus below the arcuate line.',{lab:[660,420],at:[470,451]}],
    ['ioapo2','Internal oblique aponeurosis (in front)','Entirely anterior to the rectus at this level.',{lab:[660,450],at:[430,455]}],
    ['taapo2','Transversus aponeurosis (in front)','Entirely anterior to the rectus at this level.',{lab:[660,480],at:[425,461]}],
    ['ra2','Rectus abdominis (below the arcuate line)','Rests directly on transversalis fascia.',{lab:[660,510],at:[520,505]}],
    ['iepi','Inferior epigastric vessels','Enter the sheath at the arcuate line and lie on the transversalis fascia behind the rectus.',{lab:[660,535],at:[470,547]}],
    ['la2','Linea alba (below the umbilicus)','Narrow below the umbilicus.',{lab:[660,390],at:[562,470]}],
    ['per2','Parietal peritoneum (lower)','Lies on extraperitoneal fat behind the transversalis fascia.',{lab:[660,590],at:[520,563]}],
    ['nerve2','Lower segmental nerves (T11, T12)','Same course: neurovascular plane, then through the rectus to the skin.',{lab:[140,530],at:[260,483]}],
    ['fat2','Subcutaneous tissue (lower)','Scarpa’s membranous layer is well developed here.',{lab:[140,400],at:[200,398]}],
    ['epf2','Extraperitoneal fat (lower)','Thicker low in the abdomen: the preperitoneal space used in laparoscopic hernia repair.',{lab:[140,560],at:[300,521]}],
    ['ls2','Linea semilunaris (lower)','Lateral edge of the rectus sheath.',{lab:[140,590],at:[402,501]}],
  ],
  tour:[
    {text:'These are two horizontal slices through the right half of the abdominal wall, with the front of the body at the top and the midline on the right.', focus:['ra1']},
    {text:'Laterally there are three flat muscles: external oblique, internal oblique and transversus abdominis. Their aponeuroses wrap the rectus.', focus:['io1']},
    {text:'Above the arcuate line, the internal oblique aponeurosis splits. Its anterior lamina joins the external oblique in front of the rectus; its posterior lamina joins the transversus behind it.', focus:['iopost']},
    {text:'The superior epigastric vessels run inside the sheath, behind the rectus, and the segmental nerves enter from the side between the internal oblique and the transversus.', focus:['sepi']},
    {text:'Below the arcuate line, all three aponeuroses pass in front of the rectus. Behind it there is only transversalis fascia, with the inferior epigastric vessels lying on it.', focus:['tf2']},
  ],
};

// ---------------------------------------------------------------- INGUINAL CANAL
// Anterior view of the right groin: lateral (ASIS) at the left, medial (pubic tubercle) at the right.
const ligY = x => 150 + (x - 110) * 0.485 + 30 * Math.sin(Math.PI * Math.min(1, Math.max(0, (x - 110) / 660)));
S.inguinal = {
  title:'Inguinal canal', kicker:'Regional anatomy · Inguinal region', sub:'The oblique canal through the lower wall, its walls and rings, the spermatic cord, and the routes taken by inguinal and femoral hernias.',
  fig:'Right inguinal region from the front, external oblique aponeurosis opened; lateral is left, medial is right. Moving dots show hernia routes', clip:true,
  draw(){
    let s = `<defs>
      <pattern id="igEO" width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(28)"><rect width="14" height="14" fill="${T.apo}"/><line x1="0" y1="7" x2="14" y2="7" stroke="${T.apoE}" stroke-width="2"/></pattern>
      <pattern id="igIO" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(-20)"><rect width="10" height="10" fill="${T.msc}"/><line x1="0" y1="5" x2="10" y2="5" stroke="${T.msc2}" stroke-width="2.2"/></pattern>
      <pattern id="igTA" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(-8)"><rect width="10" height="10" fill="#a94a4c"/><line x1="0" y1="5" x2="10" y2="5" stroke="#7d3036" stroke-width="2.2"/></pattern>
      <pattern id="igCr" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(60)"><rect width="12" height="12" fill="${T.cord}"/><path d="M0 6 Q3 2 6 6 T12 6" stroke="#b56f5c" stroke-width="1.6" fill="none"/></pattern>
      <mask id="igWin"><rect x="0" y="0" width="1000" height="640" fill="#fff"/><path d="${smooth([[215,190],[380,140],[560,120],[700,105],[742,240],[748,352],[690,376],[600,350],[470,316],[300,262]])}" fill="#000"/><ellipse cx="703" cy="408" rx="20" ry="14" transform="rotate(30 703 408)" fill="#000"/></mask>
    </defs>`;
    // thigh below the ligament and the abdominal wall above (transversalis fascia = posterior wall)
    s += `<path d="M0 640 L0 ${f1(ligY(110))} ${Array.from({length:23}, (_, i) => { const x = 110 + i * 30; return `L${x} ${f1(ligY(x))}`; }).join(' ')} L1000 ${f1(ligY(770) + 20)} L1000 640Z" fill="#e7cbb9" opacity=".55"/>`;
    s += hot('tf', `<path d="M0 0 L1000 0 L1000 ${f1(ligY(770) + 10)} ${Array.from({length:23}, (_, i) => { const x = 770 - i * 30; return `L${x} ${f1(ligY(x))}`; }).join(' ')} L0 ${f1(ligY(110))}Z" fill="${T.tf}"/>`);
    // rectus sheath medially
    s += hot('rsheath', `<path d="M712 0 C705 60 700 110 700 150 C705 240 716 330 738 452 L1000 470 L1000 0Z" fill="#e8e2d8"/>`);
    // Hesselbach's triangle
    s += hot('hess', `<path d="M478 338 L700 150 C705 240 716 330 738 452 Z" fill="#ffb35c" opacity=".28" stroke="#e08a2c" stroke-width="2" stroke-dasharray="6 4"/>`);
    // inferior epigastric vessels (from the external iliac, up medial to the deep ring)
    s += `<path d="M470 360 L478 338" stroke="${T.art}" stroke-width="10" opacity=".5" pointer-events="none"/>`;
    s += hot('iev', `<path d="M478 338 C520 290 560 250 610 210 C650 180 690 150 730 40 L745 0" stroke="${T.vein}" stroke-width="9" fill="none" stroke-linecap="round"/><path d="M478 338 C520 290 560 250 610 210 C650 180 690 150 730 40 L745 0" stroke="${T.art}" stroke-width="5" fill="none" stroke-linecap="round"/>`);
    // deep ring
    s += hot('dring', `<ellipse cx="430" cy="265" rx="26" ry="18" fill="#6b4b45" stroke="#a88f80" stroke-width="5"/>`);
    // transversus and internal oblique arching over the canal into the conjoint tendon
    s += hot('ta', `<path d="M110 92 C210 140 300 165 430 165 C560 168 650 240 715 330 L760 420 L742 438 C700 360 640 280 520 222 C430 205 330 222 200 175 L110 130Z" fill="url(#igTA)" opacity=".95"/>`);
    s += hot('io', `<path d="M110 130 C210 190 320 222 440 228 C570 236 660 300 715 380 L742 438 L722 448 C690 380 610 300 500 262 C420 246 330 262 230 222 L110 160Z" fill="url(#igIO)"/>`);
    s += hot('conjoint', `<path d="M700 350 C720 380 740 410 760 462 L776 470 L790 455 C770 410 750 380 730 345Z" fill="${T.apo}" stroke="${T.apoE}" stroke-width="1.5"/>`);
    // spermatic cord, nerves
    const cordD = 'M430 265 C500 300 580 345 700 410 C712 430 716 470 718 520 L722 640';
    s += hot('cord', `<path d="${cordD}" stroke="#b56f5c" stroke-width="30" fill="none" stroke-linecap="round"/><path d="${cordD}" stroke="url(#igCr)" stroke-width="25" fill="none" stroke-linecap="round"/>`);
    s += hot('iin', `<path d="M140 190 C260 230 360 270 430 282 C520 312 600 358 700 422 C716 460 724 520 735 600" stroke="${T.nerve}" stroke-width="3.6" fill="none" stroke-linecap="round"/>`);
    s += hot('ihn', `<path d="M130 120 C260 140 420 160 560 205 C620 225 660 255 690 300 L700 300" stroke="${T.nerve}" stroke-width="3.6" fill="none" stroke-linecap="round"/>`);
    // femoral structures below the ligament
    s += hot('fnerve', `<path d="M432 ${f1(ligY(432) + 8)} C428 420 420 520 404 640" stroke="${T.nerve}" stroke-width="9" fill="none"/>`);
    s += hot('fart', `<path d="M516 ${f1(ligY(516) + 6)} C512 440 506 540 498 640" stroke="${T.art}" stroke-width="16" fill="none"/>`);
    s += hot('fvein', `<path d="M570 ${f1(ligY(570) + 6)} C568 460 562 540 556 640" stroke="${T.vein}" stroke-width="20" fill="none"/>`);
    s += hot('fcanal', `<ellipse cx="628" cy="${f1(ligY(628) + 22)}" rx="16" ry="12" fill="#4a3b52" stroke="#b38cff" stroke-width="3" stroke-dasharray="4 3"/>`);
    // external oblique aponeurosis with a window cut into it and the superficial ring
    s += hot('eoapo', `<path d="M0 0 L1000 0 L1000 ${f1(ligY(770) + 8)} ${Array.from({length:23}, (_, i) => { const x = 770 - i * 30; return `L${x} ${f1(ligY(x) - 4)}`; }).join(' ')} L0 ${f1(ligY(110) - 6)}Z" fill="url(#igEO)" mask="url(#igWin)" opacity=".96"/>`);
    s += `<path d="${smooth([[215,190],[380,140],[560,120],[700,105],[742,240],[748,352],[690,376],[600,350],[470,316],[300,262]])}" fill="none" stroke="${T.apoE}" stroke-width="3" stroke-dasharray="7 4" pointer-events="none"/>`;
    s += hot('sring', `<ellipse cx="703" cy="408" rx="22" ry="16" transform="rotate(30 703 408)" fill="none" stroke="#a69d8a" stroke-width="5"/>`);
    // inguinal and lacunar ligaments
    const lig = Array.from({length:23}, (_, i) => { const x = 110 + i * 30; return `${i ? 'L' : 'M'}${x} ${f1(ligY(x))}`; }).join(' ');
    s += hot('inglig', `<path d="${lig}" stroke="#bdb3a0" stroke-width="15" fill="none" stroke-linecap="round"/><path d="${lig}" stroke="${T.lig}" stroke-width="10" fill="none" stroke-linecap="round"/>`);
    s += hot('lacunar', `<path d="M742 ${f1(ligY(742))} C760 ${f1(ligY(742) + 10)} 770 ${f1(ligY(770) + 8)} 790 ${f1(ligY(770) + 14)} L800 ${f1(ligY(770) + 24)} C770 ${f1(ligY(770) + 26)} 740 ${f1(ligY(740) + 22)} 712 ${f1(ligY(712) + 12)}Z" fill="${T.lig}" stroke="#bdb3a0" stroke-width="1.5"/>`);
    // bones
    s += hot('asis', `<circle cx="110" cy="150" r="17" fill="${T.bone}" stroke="#b8ad90" stroke-width="2"/>`);
    s += hot('pt', `<circle cx="772" cy="${f1(ligY(770) + 2)}" r="13" fill="${T.bone}" stroke="#b8ad90" stroke-width="2"/><path d="M772 ${f1(ligY(770) + 2)} L1000 ${f1(ligY(770) + 12)}" stroke="${T.bone}" stroke-width="16" stroke-linecap="round"/>`);
    // legend
    s += `<g transform="translate(830 520)" pointer-events="none"><text class="lbl-h" x="0" y="0">Hernia routes</text>
      <circle cx="6" cy="22" r="6" fill="#ff6b8a"/><text class="lbl" x="18" y="27">Indirect</text>
      <circle cx="6" cy="46" r="6" fill="#ffb35c"/><text class="lbl" x="18" y="51">Direct</text>
      <circle cx="6" cy="70" r="6" fill="#b38cff"/><text class="lbl" x="18" y="75">Femoral</text></g>`;
    s += note(20, 632, '← Lateral (ASIS)') + note(990, 632, 'Medial (midline) →', 'end');
    return s;
  },
  flows:[
    {d:'M430 265 C500 300 580 345 700 410 C712 430 716 470 718 520 L722 600', n:5, r:6.5, c:'#ff6b8a', speed:.035},
    {d:'M640 300 C660 340 680 375 702 405 C708 420 712 440 714 470', n:3, r:6.5, c:'#ffb35c', speed:.03},
    {d:`M628 ${f1(ligY(628) - 30)} L628 ${f1(ligY(628) + 22)} C630 500 640 540 660 600`, n:3, r:6.5, c:'#b38cff', speed:.03},
  ],
  parts:[
    ['asis','Anterior superior iliac spine','Lateral attachment of the inguinal ligament.',{lab:[150,42],at:[110,150]}],
    ['eoapo','External oblique aponeurosis (opened)','Forms the anterior wall of the whole canal. Here a window has been cut in it (dashed edge) to show the canal. Its fibres run inferomedially.',{lab:[200,72],at:[300,110]}],
    ['ihn','Iliohypogastric nerve (L1)','Runs between internal and external oblique, then pierces the external oblique aponeurosis above the superficial ring to supply suprapubic skin.',{lab:[200,116],at:[400,157]}],
    ['ta','Transversus abdominis (arching fibres)','Its lowest fibres arch over the canal (part of the roof) and end in the conjoint tendon.',{lab:[200,160],at:[330,178]}],
    ['io','Internal oblique (arching fibres)','Arises from the lateral half of the inguinal ligament, so it is in front of the deep ring (lateral part of the anterior wall). Its fibres then arch over the cord (roof) and descend behind the superficial ring as the conjoint tendon (medial part of the posterior wall). It gives the cremaster.',{lab:[200,206],at:[360,240]}],
    ['dring','Deep inguinal ring','Opening in the transversalis fascia above the midpoint of the inguinal ligament, lateral to the inferior epigastric vessels. Gives the internal spermatic fascia.',{lab:[200,256],at:[430,265]}],
    ['tf','Transversalis fascia (posterior wall)','The posterior wall of the canal along its length, reinforced medially by the conjoint tendon. A weak posterior wall allows a direct hernia.',{lab:[200,300],at:[380,300]}],
    ['cord','Spermatic cord','Runs from the deep ring through the canal and out of the superficial ring into the scrotum. Zoom in to see its coverings and contents.',{lab:[200,346],at:[560,332],next:'st:spermcord'}],
    ['iin','Ilioinguinal nerve (L1)','Travels through the canal on the front of the cord (not inside it) and leaves through the superficial ring. The nerve most at risk in open hernia repair.',{lab:[200,392],at:[600,367]}],
    ['inglig','Inguinal ligament (floor)','Its in-rolled upper surface forms the gutter-shaped floor of the canal.',{lab:[200,438],at:[300,ligY(300)]}],
    ['fnerve','Femoral nerve','Passes under the inguinal ligament lateral to the femoral sheath (outside it).',{lab:[200,486],at:[426,480]}],
    ['fart','Femoral artery','Enters the thigh at the mid-inguinal point inside the lateral compartment of the femoral sheath.',{lab:[200,532],at:[510,520]}],
    ['rsheath','Lateral border of rectus (rectus sheath)','Medial boundary of the inguinal (Hesselbach’s) triangle.',{lab:[830,96],at:[745,80]}],
    ['iev','Inferior epigastric vessels','Run up from the external iliac vessels, medial to the deep ring. They separate indirect (lateral) from direct (medial) hernias.',{lab:[830,170],at:[640,190]}],
    ['hess','Inguinal (Hesselbach’s) triangle','Bounded by the inferior epigastric vessels (lateral), the lateral border of rectus (medial) and the inguinal ligament (below). Its floor is transversalis fascia: where direct hernias come through.',{lab:[830,300],at:[650,320]}],
    ['sring','Superficial inguinal ring','Triangular gap in the external oblique aponeurosis above and lateral to the pubic tubercle; exit of the canal. Gives the external spermatic fascia.',{lab:[830,380],at:[703,408]}],
    ['conjoint','Conjoint tendon','Lowest fibres of internal oblique and transversus, inserting into the pubic crest and pecten behind the superficial ring: reinforces the posterior wall where the anterior wall is weakest.',{lab:[830,422],at:[758,440]}],
    ['pt','Pubic tubercle','Medial attachment of the inguinal ligament. Inguinal hernias appear above and medial to it; femoral hernias below and lateral.',{lab:[830,462],at:[772,ligY(770) + 2]}],
    ['lacunar','Lacunar ligament','Medial end of the inguinal ligament turning back to the pecten pubis: the sharp medial edge of the femoral ring, which makes femoral hernias strangulate.',{lab:[830,498],at:[770,ligY(770) + 18]}],
    ['fcanal','Femoral canal & ring','The medial compartment of the femoral sheath, medial to the femoral vein, containing lymphatics and a lymph node (Cloquet’s). Femoral hernias pass through its ring.',{lab:[200,578],at:[628,ligY(628) + 22]}],
    ['fvein','Femoral vein','Middle compartment of the femoral sheath, between the artery and the canal.',{lab:[200,620],at:[562,590]}],
  ],
  tour:[
    {text:'This is the right groin seen from the front. The ASIS is on the left, the pubic tubercle on the right, and the inguinal ligament runs between them.', focus:['inglig']},
    {text:'The canal is about 4 centimetres long. It starts at the deep ring, an opening in the transversalis fascia above the middle of the ligament.', focus:['dring']},
    {text:'It ends at the superficial ring, a gap in the external oblique aponeurosis above the pubic tubercle. The spermatic cord passes through both rings.', focus:['sring']},
    {text:'Its walls: the external oblique aponeurosis in front, the arching internal oblique and transversus fibres above, the inguinal ligament below, and transversalis fascia and the conjoint tendon behind.', focus:['io']},
    {text:'Indirect hernias, the pink dots, enter the deep ring lateral to the inferior epigastric vessels and follow the cord, sometimes into the scrotum.', focus:['dring']},
    {text:'Direct hernias, the orange dots, push straight through the posterior wall in Hesselbach’s triangle, medial to those vessels.', focus:['hess']},
    {text:'Femoral hernias, the purple dots, pass below the inguinal ligament through the femoral ring, medial to the femoral vein.', focus:['fcanal']},
  ],
};

// ---------------------------------------------------------------- SPERMATIC CORD
S.spermcord = {
  title:'Spermatic cord', kicker:'Regional anatomy · Cross-section', sub:'Each layer of the abdominal wall contributes one covering to the cord as it passes through the inguinal canal.',
  fig:'Cross-section of the spermatic cord in the inguinal canal; front is up', clip:true,
  draw(){
    const cx = 420, cy = 330;
    let s = '';
    s += hot('esf', `<circle cx="${cx}" cy="${cy}" r="252" fill="#e9e3d6" stroke="#bdb3a0" stroke-width="3"/>`);
    s += hot('crem', `<circle cx="${cx}" cy="${cy}" r="236" fill="#c86b5f"/>`);
    for (let a = 0; a < 360; a += 9) { const r1 = 222, r2 = 236, t = a * Math.PI / 180; s += `<path d="M${f1(cx + Math.cos(t) * r1)} ${f1(cy + Math.sin(t) * r1)} Q${f1(cx + Math.cos(t + .04) * (r2 + 2))} ${f1(cy + Math.sin(t + .04) * (r2 + 2))} ${f1(cx + Math.cos(t + .08) * r1)} ${f1(cy + Math.sin(t + .08) * r1)}" stroke="#9c4a44" stroke-width="2" fill="none" pointer-events="none"/>`; }
    s += hot('isf', `<circle cx="${cx}" cy="${cy}" r="220" fill="#d8c9b8" stroke="#bba48f" stroke-width="2"/>`);
    s += `<circle cx="${cx}" cy="${cy}" r="210" fill="#f3e6d2" pointer-events="none"/>`;
    // contents
    s += hot('pv', `<path d="M${cx - 60} ${cy - 160} C${cx - 20} ${cy - 175} ${cx + 30} ${cy - 170} ${cx + 70} ${cy - 150}" stroke="#bfae9c" stroke-width="5" fill="none" stroke-dasharray="2 5" stroke-linecap="round"/>`);
    const pp = []; for (let i = 0; i < 11; i++){ const t = i / 11 * Math.PI * 2; pp.push(`<circle cx="${f1(cx - 10 + Math.cos(t) * 62)}" cy="${f1(cy - 40 + Math.sin(t) * 52)}" r="${i % 3 ? 13 : 16}" fill="${T.vein}" stroke="#2c4590" stroke-width="2"/>`); }
    s += hot('pamp', pp.join(''));
    s += hot('tart', `<circle cx="${cx - 10}" cy="${cy - 40}" r="15" fill="${T.art}" stroke="#8f2626" stroke-width="3"/><circle cx="${cx - 10}" cy="${cy - 40}" r="5" fill="#7a1f1f"/>`);
    s += hot('symp', [[-40, -10], [22, -8], [-30, -78], [30, -70]].map(([x, y]) => `<circle cx="${cx - 10 + x}" cy="${cy - 40 + y}" r="3.2" fill="${T.nerve}"/>`).join(''));
    s += hot('vas', `<circle cx="${cx + 20}" cy="${cy + 120}" r="34" fill="#f6f0e2" stroke="#c9bba0" stroke-width="3"/><circle cx="${cx + 20}" cy="${cy + 120}" r="22" fill="#d77b7b" opacity=".55"/><circle cx="${cx + 20}" cy="${cy + 120}" r="5" fill="#fff"/>`);
    s += hot('vasart', `<circle cx="${cx + 70}" cy="${cy + 120}" r="7" fill="${T.art}"/><circle cx="${cx + 84}" cy="${cy + 112}" r="5" fill="${T.vein}"/>`);
    s += hot('lymph', [[-110, 60], [-130, 20], [120, 40], [-80, 130]].map(([x, y]) => `<circle cx="${cx + x}" cy="${cy + y}" r="6" fill="#9ad0a8" stroke="#5e9a6d"/>`).join(''));
    s += hot('cremart', `<circle cx="${cx + 175}" cy="${cy + 140}" r="7" fill="${T.art}"/><circle cx="${cx + 188}" cy="${cy + 128}" r="5" fill="${T.vein}"/>`);
    s += hot('gfn', `<circle cx="${cx + 160}" cy="${cy + 160}" r="5" fill="${T.nerve}" stroke="#b88a1d"/>`);
    s += hot('iin', `<circle cx="${cx - 40}" cy="${cy - 272}" r="10" fill="${T.nerve}" stroke="#b88a1d" stroke-width="2"/>`);
    // origin of each covering
    const rows = [['Peritoneum','Processus vaginalis → tunica vaginalis', T.per], ['Transversalis fascia','Internal spermatic fascia', '#d8c9b8'], ['Internal oblique','Cremaster muscle & fascia', '#c86b5f'], ['External oblique aponeurosis','External spermatic fascia', '#e9e3d6']];
    s += `<g transform="translate(690 40)" pointer-events="none"><text class="lbl-h" x="0" y="0">Wall layer → cord covering</text>${rows.map(([a, b, c], i) => `<rect x="0" y="${16 + i * 46}" width="16" height="36" rx="4" fill="${c}" stroke="#0003"/><text class="lbl" x="26" y="${31 + i * 46}" style="font-weight:600">${a}</text><text class="lbl" x="26" y="${48 + i * 46}" style="font-size:12.5px;fill:var(--muted)">${b}</text>`).join('')}</g>`;
    return s;
  },
  parts:[
    ['iin','Ilioinguinal nerve','Lies on the cord in the canal but outside its coverings.',{lab:[690,262],at:[380,58]}],
    ['esf','External spermatic fascia','From the margins of the superficial ring (external oblique aponeurosis).',{lab:[110,80],at:[240,150]}],
    ['crem','Cremaster muscle & fascia','Loops of skeletal muscle from the lowest fibres of internal oblique. Innervated by the genital branch of the genitofemoral nerve; it lifts the testis (cremasteric reflex) and helps regulate its temperature.',{lab:[110,130],at:[216,210]}],
    ['isf','Internal spermatic fascia','From the margins of the deep ring (transversalis fascia). It forms the sac around an indirect hernia’s contents together with the processus vaginalis.',{lab:[110,180],at:[216,280]}],
    ['pv','Processus vaginalis remnant','A fibrous strand: the obliterated stalk of the peritoneal pouch that preceded the testis into the scrotum. If it stays open, it is the path of an indirect hernia or a communicating hydrocele.',{lab:[690,300],at:[440,163]}],
    ['tart','Testicular artery','From the abdominal aorta at about L2. Its long, narrow course and the surrounding venous plexus keep the testis cool.',{lab:[690,340],at:[410,290]}],
    ['pamp','Pampiniform venous plexus','8–12 veins around the testicular artery acting as a countercurrent heat exchanger. They join into the testicular vein near the deep ring.',{lab:[690,380],at:[470,258]}],
    ['symp','Autonomic nerve fibres','Sympathetic fibres on the testicular artery (T10–T11), with visceral afferents: testicular pain is referred to the periumbilical region.',{lab:[110,240],at:[360,280]}],
    ['vas','Ductus (vas) deferens','A thick muscular tube with a tiny lumen, felt as a firm cord at the back of the spermatic cord. Divided in vasectomy.',{lab:[690,430],at:[474,450]}],
    ['vasart','Artery & vein to the ductus deferens','From the superior or inferior vesical artery; it can keep the testis alive if the testicular artery is lost.',{lab:[690,470],at:[490,450]}],
    ['lymph','Lymphatic vessels','Testicular lymph drains with the testicular vessels to the para-aortic nodes at L1–L2, not to the inguinal nodes (unlike scrotal skin).',{lab:[110,300],at:[290,350]}],
    ['cremart','Cremasteric artery & vein','From the inferior epigastric artery; run in the cremasteric layer.',{lab:[690,510],at:[595,470]}],
    ['gfn','Genital branch of the genitofemoral nerve','Motor to cremaster and sensory to the front of the scrotum: the motor limb of the cremasteric reflex.',{lab:[690,550],at:[580,490]}],
  ],
  tour:[
    {text:'This is the spermatic cord cut across inside the inguinal canal, with the front at the top.', focus:['vas']},
    {text:'It has three coverings, one from each layer it passes through: external spermatic fascia, cremaster, and internal spermatic fascia.', focus:['crem']},
    {text:'Inside are the ductus deferens at the back, the testicular artery, the pampiniform venous plexus, lymphatics, nerves, and the remnant of the processus vaginalis.', focus:['pamp']},
    {text:'The ilioinguinal nerve travels with the cord through the canal, but outside its coverings.', focus:['iin']},
  ],
};
})();
