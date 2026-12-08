// More organ ladders (spleen, bladder, oesophagus, colon, adrenal, pituitary, thymus, lymph node, bone,
// skeletal muscle, skin, blood vessels). Same data format and engine as js/structures.js.
(function(){
const K = window.StructKit, S = window.STRUCT;
const {smooth, ring, lin, rad, hot, wedgeCells, RBC, C, f1, rnd} = K;
const L = window.LADDER;
Object.assign(L, {
  'st:spleen':['body','spleen'], 'st:splenicpulp':['st:spleen'],
  'st:bladder':['body','bladder'], 'st:bladderwall':['st:bladder'], 'cell:detrusor':['st:bladderwall'],
  'st:esophagus':['body','esophagus'], 'st:oesowall':['st:esophagus'],
  'st:colon':['body','colon'], 'st:colcrypt':['st:colon'], 'cell:colonocyte':['st:colcrypt'],
  'st:adrenal':['body','adrenal'], 'st:adrenalzones':['st:adrenal'], 'cell:zg':['st:adrenalzones'],
  'st:pituitary':['body','pituitary'], 'st:pitcells':['st:pituitary'],
  'st:thymus':['body','thymus'], 'st:thymuslobule':['st:thymus'],
  'st:lymphnode':['body','nodes'], 'st:germinal':['st:lymphnode'],
  'st:bone':['body','skeleton'], 'st:osteon':['st:bone'], 'cell:osteoclast':['st:osteon'],
  'st:muscle':['body','muscle'], 'st:sarcomere':['st:muscle'], 'cell:skm':['st:sarcomere'],
  'st:skin':['body','skin'], 'st:epidermis':['st:skin'], 'cell:sweatduct':['st:skin'],
  'st:vessels':['body','aorta'], 'st:arterywall':['st:vessels'], 'cell:vsmc':['st:arterywall'],
});

// scatter n points inside an ellipse and draw each with mk(x, y, i)
const scatter = (n, cx, cy, rx, ry, mk) => { let s = ''; for (let i = 0; i < n; i++){ const a = rnd() * Math.PI * 2, r = Math.sqrt(rnd()); s += mk(cx + Math.cos(a) * rx * r, cy + Math.sin(a) * ry * r, i); } return s; };
const rscatter = (n, x0, y0, w, h, mk) => { let s = ''; for (let i = 0; i < n; i++) s += mk(x0 + rnd() * w, y0 + rnd() * h, i); return s; };
const dot = (x, y, r, fill, extra = '') => `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(r)}" fill="${fill}" ${extra}/>`;
// a lymphocyte: small round cell, nucleus fills it
const lymph = (x, y, r = 5) => `<circle cx="${f1(x)}" cy="${f1(y)}" r="${r}" fill="#5a4aa0"/><circle cx="${f1(x - r * .3)}" cy="${f1(y - r * .3)}" r="${f1(r * .35)}" fill="#7d6fc0"/>`;
// a spindle-shaped smooth-muscle cell with its cigar nucleus
const spindle = (x, y, len, ang, col = '#d98a86', nuc = '#6a4aa0') => `<g transform="translate(${f1(x)} ${f1(y)}) rotate(${f1(ang)})"><path d="M${-len / 2} 0 Q0 -6 ${len / 2} 0 Q0 6 ${-len / 2} 0Z" fill="${col}" stroke="#0002" stroke-width=".6"/><ellipse rx="${f1(len * .16)}" ry="2" fill="${nuc}"/></g>`;
const tube = (d, w, outer, inner, extra = '') => `<path d="${d}" stroke="${outer}" stroke-width="${w}" fill="none" stroke-linecap="round" ${extra}/><path d="${d}" stroke="${inner}" stroke-width="${w * .62}" fill="none" stroke-linecap="round"/>`;
const magnify = (x, y, r, x2, y2a, y2b) => `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="var(--fg)" stroke-width="2.5" stroke-dasharray="4 3" pointer-events="none"/><path d="M${x + r * .7} ${y - r * .7} L${x2} ${y2a} M${x + r * .7} ${y + r * .7} L${x2} ${y2b}" stroke="var(--muted)" stroke-width="1.3" stroke-dasharray="4 3" pointer-events="none"/>`;
const title = (x, y, t) => `<text x="${x}" y="${y}" text-anchor="middle" class="lbl-h" pointer-events="none">${t}</text>`;

// ---------------------------------------------------------------- SPLEEN
S.spleen = {
  title:'Spleen', kicker:'Level 2 · Organ', sub:'The spleen filters blood. Its visceral surface touches the stomach, kidney and colon; vessels enter at the hilum. The cut surface shows red pulp and white pulp.',
  fig:'Spleen seen from its visceral (inner) surface, with a slice of the cut surface enlarged (right)', organ:'spleen',
  draw(){
    K.seed(201);
    const out = [[170,250],[225,175],[320,122],[440,108],[540,136],[588,196],[566,258],[594,304],[566,362],[486,430],[386,478],[284,498],[204,468],[160,400],[148,320]];
    let s = `<defs>${rad('spG',[[0,'#a85366'],[.55,'#7a2e43'],[1,'#4f1a2c']],.42,.38,.85)}${rad('spCut',[[0,'#9b3443'],[1,'#6e1f2e']],.5,.5,.7)}</defs>`;
    // pancreas tail and splenic vessels run in behind, to the hilum
    s += hot('panc', `<path d="${smooth([[560,520],[640,500],[760,512],[900,540],[930,590],[860,612],[720,600],[600,590],[540,566]])}" fill="#e6bb83" stroke="#a87a3f" stroke-width="2" filter="url(#tissue)"/>`);
    s += hot('svein', tube('M940 610 C820 560 640 520 520 420 C480 380 440 330 420 300', 26, '#2f4d9e', '#4f70cc', 'filter="url(#tissue)"'));
    s += hot('sart', tube('M940 560 C860 520 760 470 660 440 C600 420 560 380 520 360 C490 340 470 300 440 270', 16, '#a72a2a', '#dc4a42', 'filter="url(#tissue)"'));
    s += `<path d="${smooth(out)}" fill="url(#spG)" stroke="#3e1424" stroke-width="3" filter="url(#organ)"/>`;
    // impressions (shallow concavities made by neighbouring organs)
    s += hot('gastric', `<ellipse cx="430" cy="214" rx="122" ry="68" transform="rotate(-12 430 214)" fill="#f3c6cf" opacity=".16" stroke="#f3c6cf" stroke-opacity=".35" stroke-dasharray="5 4"/>`);
    s += hot('renal', `<ellipse cx="262" cy="398" rx="88" ry="58" transform="rotate(28 262 398)" fill="#1a0610" opacity=".22" stroke="#f3c6cf" stroke-opacity=".3" stroke-dasharray="5 4"/>`);
    s += hot('colic', `<ellipse cx="452" cy="420" rx="54" ry="30" transform="rotate(-30 452 420)" fill="#1a0610" opacity=".2" stroke="#f3c6cf" stroke-opacity=".3" stroke-dasharray="5 4"/>`);
    // notches on the superior border
    s += hot('notch', [[300,130,8],[392,112,-4],[478,116,-18]].map(([x, y, a]) => `<path d="M${x - 9} ${y - 4} L${x} ${y + 22} L${x + 9} ${y - 4}" transform="rotate(${a} ${x} ${y})" fill="#2a0c18" stroke="#2a0c18" stroke-width="2" stroke-linejoin="round"/>`).join(''));
    // hilum: a slit where 5–6 branches enter
    s += hot('hilum', `<path d="M352 352 C392 320 430 300 476 262" stroke="#2a0c18" stroke-width="16" fill="none" stroke-linecap="round" opacity=".75"/>` +
      [[376,334],[404,314],[430,298],[456,280]].map(([x, y], i) => `<path d="M${x} ${y} L${x + 30 + i * 4} ${y + 40}" stroke="#dc4a42" stroke-width="5" stroke-linecap="round"/><path d="M${x - 6} ${y + 6} L${x + 18 + i * 4} ${y + 52}" stroke="#4f70cc" stroke-width="7" stroke-linecap="round"/>`).join(''));
    // cut-surface inset
    const cx = 800, cy = 250, r = 130;
    s += magnify(250, 250, 22, cx - r, cy - 40, cy + 40);
    s += `<clipPath id="spCl"><circle cx="${cx}" cy="${cy}" r="${r}"/></clipPath><g clip-path="url(#spCl)">`;
    s += hot('red', `<rect x="${cx - r}" y="${cy - r}" width="${2 * r}" height="${2 * r}" fill="url(#spCut)"/>` + scatter(260, cx, cy, r, r, (x, y) => dot(x, y, 1.6, '#c24a58', 'opacity=".7"')));
    s += hot('trab', [[-120,-40,110,30],[-60,90,120,-70],[10,-120,40,120]].map(([x1, y1, x2, y2]) => `<path d="M${cx + x1} ${cy + y1} Q${cx + (x1 + x2) / 2 + 20} ${cy + (y1 + y2) / 2 - 10} ${cx + x2} ${cy + y2}" stroke="#e8b9b5" stroke-width="7" fill="none" opacity=".9"/>`).join(''));
    s += hot('white', [[-70,-60],[40,-80],[80,10],[-20,40],[-80,60],[30,90],[-10,-20],[100,-50]].map(([x, y]) => `<circle cx="${cx + x}" cy="${cy + y}" r="${f1(9 + rnd() * 5)}" fill="#efe6f0" stroke="#bfa7c8" stroke-width="1.5"/><circle cx="${cx + x + 3}" cy="${cy + y - 2}" r="2" fill="#c0303a"/>`).join(''));
    s += `</g>`;
    s += hot('capsule', `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#efd5d3" stroke-width="7"/>`);
    s += `<circle cx="${cx}" cy="${cy}" r="${r + 3.5}" fill="none" stroke="var(--fg)" stroke-width="1.5" pointer-events="none"/>`;
    s += title(cx, cy - r - 18, 'Cut surface (enlarged)');
    return s;
  },
  flows:[
    {d:'M940 560 C860 520 760 470 660 440 C600 420 560 380 520 360 C490 340 470 300 440 270', n:6, r:4, c:'#ff8a8a', speed:.03},
    {d:'M420 300 C440 330 480 380 520 420 C640 520 820 560 940 610', n:6, r:4.5, c:'#8fa8f0', speed:.025},
  ],
  parts:[
    ['notch','Notches (superior border)','The sharp upper border is notched. A notched edge felt below the left ribs means the spleen is enlarged: a normal spleen cannot be felt.',{lab:[180,74],at:[300,138]}],
    ['gastric','Gastric impression','Concave area where the stomach rests against the spleen. The gastrosplenic ligament here carries the short gastric vessels.',{lab:[180,170],at:[352,200]}],
    ['hilum','Hilum','Slit on the visceral surface where 5–6 branches of the splenic artery enter and the splenic veins leave. Branches do not join each other, so the spleen has segments.',{lab:[180,300],at:[384,330]}],
    ['renal','Renal impression','Area facing the upper pole of the left kidney.',{lab:[180,420],at:[248,404]}],
    ['colic','Colic impression','The lower (anterior) end touches the splenic flexure of the colon.',{lab:[300,580],at:[452,424]}],
    ['sart','Splenic artery','A tortuous branch of the coeliac trunk that runs along the top of the pancreas. The spleen receives ≈ 5% of cardiac output (≈ 250 mL/min).',{lab:[930,440],at:[700,452]}],
    ['svein','Splenic vein','Runs behind the pancreas and joins the superior mesenteric vein to form the hepatic portal vein. In portal hypertension, back-pressure enlarges the spleen and it traps platelets (hypersplenism).',{lab:[930,640],at:[800,572]}],
    ['panc','Tail of the pancreas','Reaches the hilum inside the splenorenal ligament, so it can be injured in splenectomy.',{lab:[560,640],at:[640,560]}],
    ['capsule','Capsule','Dense connective tissue with a little smooth muscle. It is thin, so a blow to the left lower ribs can rupture the spleen and cause major internal bleeding.',{lab:[960,110],at:[890,160]}],
    ['red','Red pulp','About 75% of the spleen. Blood flows through cords and narrow venous sinuses; stiff, old or damaged red cells cannot squeeze through and are eaten by macrophages. Zoom in to follow one red cell.',{lab:[960,250],at:[900,250],next:'st:splenicpulp'}],
    ['white','White pulp','Small white nodules (≈ 1 mm) of lymphocytes around central arterioles. They mount immune responses to bacteria in the blood, especially encapsulated ones.',{lab:[960,330],at:[880,300],next:'st:splenicpulp'}],
    ['trab','Trabeculae','Connective-tissue partitions from the capsule that carry larger arteries and veins into the pulp.',{lab:[960,400],at:[860,300]}],
  ],
  tour:[
    {text:'This is the spleen seen from the inside, the surface that faces the stomach and the left kidney. It sits under the ninth to eleventh ribs on the left.', focus:['gastric']},
    {text:'The splenic artery runs along the top of the pancreas and enters the hilum in several branches. The splenic vein leaves the same way and drains into the portal vein.', focus:['sart','hilum']},
    {text:'The notched upper border is how doctors recognise an enlarged spleen when they feel the abdomen.', focus:['notch']},
    {text:'On the right is the cut surface. Most of it is dark red pulp, which filters the blood. The small white dots are white pulp, made of immune cells.', focus:['red','white']},
    {text:'Zoom into the pulp to follow blood through the filter and see how old red cells are removed.', focus:['red']},
  ],
};

// ---------------------------------------------------------------- SPLENIC PULP
S.splenicpulp = {
  light:true, title:'Red & white pulp', kicker:'Level 3 · Tissue', sub:'One white-pulp nodule around its central arteriole, surrounded by red pulp. Blood leaves the arterioles into the cords and must squeeze through slits to re-enter the venous sinuses.',
  fig:'Splenic pulp in section: trabecula (left), white pulp (centre), red pulp cords and sinuses (right)', organ:'spleen',
  draw(){
    K.seed(207);
    let s = `<rect width="1000" height="640" fill="#d98b8b"/>` + rscatter(900, 4, 4, 992, 632, (x, y) => dot(x, y, 2.4, '#c94a52', 'opacity=".55"'));
    // trabecula with artery and vein
    s += hot('trab', `<path d="M0 0 L120 0 C108 200 132 420 112 640 L0 640Z" fill="#f1cfc8" stroke="#d4a39b" stroke-width="2"/>` + Array.from({length:14}, (_, i) => `<path d="M${8 + i * 7} 0 C${4 + i * 7} 220 ${14 + i * 7} 420 ${6 + i * 7} 640" stroke="#e2b2aa" stroke-width="1.2" fill="none"/>`).join(''));
    s += hot('tart', `<circle cx="62" cy="150" r="30" fill="#e48f8a" stroke="#b0453f" stroke-width="2"/><circle cx="62" cy="150" r="16" fill="#f6e3e0"/>${RBC(58, 148, .9)}`);
    s += hot('tvein', `<ellipse cx="60" cy="500" rx="40" ry="28" fill="#f6e3e0" stroke="#5e72b8" stroke-width="2.5"/>${RBC(48, 496, .9, true)}${RBC(70, 506, .9, true)}`);
    // marginal zone, follicle and PALS
    s += hot('mz', `<ellipse cx="430" cy="300" rx="230" ry="170" fill="#ead1df" stroke="#c99ab4" stroke-width="2"/>` + scatter(160, 430, 300, 225, 165, (x, y) => Math.hypot((x - 430) / 225, (y - 300) / 165) > .78 ? lymph(x, y, 3.6) : ''));
    s += hot('ms', `<ellipse cx="430" cy="300" rx="190" ry="138" fill="none" stroke="#f7eef3" stroke-width="5" stroke-dasharray="14 6"/>`);
    s += hot('pals', `<ellipse cx="380" cy="320" rx="150" ry="70" transform="rotate(-6 380 320)" fill="#cfc4ea"/>` + scatter(320, 380, 320, 145, 64, (x, y) => lymph(x, y, 3.8)));
    s += hot('follicle', `<circle cx="470" cy="220" r="96" fill="#d9cdee"/>` + scatter(240, 470, 220, 94, 94, (x, y) => Math.hypot(x - 478, y - 212) > 52 ? lymph(x, y, 3.8) : ''));
    s += hot('gc', `<circle cx="478" cy="212" r="52" fill="#efe9f7"/>` + scatter(40, 478, 212, 48, 48, (x, y) => `<circle cx="${f1(x)}" cy="${f1(y)}" r="6" fill="#9787cf"/>`));
    // central arteriole from the trabecular artery, then penicillar arterioles into the red pulp
    s += hot('carteriole', `<path d="M92 160 C200 190 290 300 400 316 C460 324 520 330 600 360" stroke="#b0453f" stroke-width="13" fill="none"/><path d="M92 160 C200 190 290 300 400 316 C460 324 520 330 600 360" stroke="#f3b7b2" stroke-width="5" fill="none"/>`);
    s += hot('penic', ['M600 360 C640 360 680 330 720 300','M600 360 C650 390 690 430 720 470','M600 360 C640 380 670 380 700 390'].map(d => `<path d="${d}" stroke="#b0453f" stroke-width="5" fill="none" stroke-linecap="round"/>`).join(''));
    // venous sinuses (parallel stave cells) in the red pulp
    const sin = [[760,90,990,140],[730,230,990,250],[760,520,990,560],[700,620,980,420]];
    s += hot('sinus', sin.map(([x1, y1, x2, y2]) => { const d = `M${x1} ${y1} C${(x1 + x2) / 2} ${y1 - 30} ${(x1 + x2) / 2} ${y2 + 30} ${x2} ${y2}`; return `<path d="${d}" stroke="#7a4a64" stroke-width="44" fill="none" stroke-linecap="round"/><path d="${d}" stroke="#f5e4e6" stroke-width="36" fill="none" stroke-linecap="round"/><path d="${d}" stroke="#7a4a64" stroke-width="36" fill="none" stroke-dasharray="3 9" stroke-linecap="round" opacity=".55"/>`; }).join('') +
      [[820,104],[880,118],[790,240],[900,244],[840,540],[930,552],[860,520]].map(([x, y]) => RBC(x, y, .9)).join(''));
    // pulp vein draining the sinuses toward the trabecular vein
    s += hot('pvein', `<path d="M770 545 C620 600 320 610 100 512" stroke="#5e72b8" stroke-width="22" fill="none" stroke-linecap="round" opacity=".9"/><path d="M770 545 C620 600 320 610 100 512" stroke="#e8edf9" stroke-width="13" fill="none" stroke-linecap="round"/>`);
    // splenic cords: macrophages eating red cells
    s += hot('macro', [[700,170],[640,520],[920,380],[810,420]].map(([x, y]) => `<path d="${smooth(ring(x, y, 30, 24, 9, .35))}" fill="#e7c6a8" stroke="#9c6b4c" stroke-width="1.5"/><ellipse cx="${x - 10}" cy="${y - 4}" rx="8" ry="6" fill="#6a4aa0"/>${RBC(x + 10, y + 6, .7)}<circle cx="${x + 6}" cy="${y - 10}" r="3" fill="#8a5a2a"/>`).join(''));
    // magnified slit: a flexible cell squeezes through, a rigid spherocyte is stuck
    const bx = 760, by = 300, bw = 220, bh = 160;
    s += `<rect x="${bx}" y="${by}" width="${bw}" height="${bh}" rx="10" fill="#fff8f6" stroke="var(--fg)" stroke-width="1.5" pointer-events="none"/>`;
    s += hot('slit', [0, 1, 2, 3, 4, 5].map(i => `<rect x="${bx + 14 + i * 36}" y="${by + 70}" width="28" height="14" rx="7" fill="#8a5a78"/>`).join('') +
      `<path d="M${bx + 44} ${by + 52} q4 10 0 22 q-4 12 0 30" stroke="#c9343e" stroke-width="7" fill="none" stroke-linecap="round"/><circle cx="${bx + 118}" cy="${by + 54}" r="11" fill="#b8242f"/><text x="${bx + 44}" y="${by + 130}" text-anchor="middle" class="lbl-m">passes</text><text x="${bx + 140}" y="${by + 130}" text-anchor="middle" class="lbl-m">held back</text>`);
    s += `<text x="${bx + bw / 2}" y="${by + 22}" text-anchor="middle" class="lbl-m" pointer-events="none">Sinus wall (enlarged)</text>`;
    return s;
  },
  flows:[
    {d:'M92 160 C200 190 290 300 400 316 C460 324 520 330 600 360 C650 390 690 430 720 470 C760 520 840 540 930 552', n:7, r:5, c:'#d9434b', speed:.03},
    {d:'M770 545 C620 600 320 610 100 512', n:5, r:5, c:'#7d5aa8', speed:.03},
  ],
  parts:[
    ['trab','Trabecula','Collagen partition from the capsule. It carries the trabecular artery in and the trabecular vein out.',{lab:[200,40],at:[100,60]}],
    ['tart','Trabecular artery','Branch of the splenic artery inside a trabecula. On leaving the trabecula it becomes the central arteriole.',{lab:[200,110],at:[86,146]}],
    ['tvein','Trabecular vein','Collects blood from the pulp veins and drains to the splenic vein.',{lab:[200,600],at:[86,516]}],
    ['carteriole','Central arteriole','Runs through the white pulp, sheathed by T cells. Despite its name it usually sits off-centre in the nodule.',{lab:[200,250],at:[290,282]}],
    ['pals','Periarteriolar sheath (PALS)','Cuff of T lymphocytes around the central arteriole: the T-cell zone of the spleen. Antigen-presenting cells bring blood-borne antigens here.',{lab:[200,410],at:[330,360]}],
    ['follicle','Lymphoid follicle','B-cell zone attached to the sheath.',{lab:[470,30],at:[420,140]}],
    ['gc','Germinal centre','Appears after antigen exposure: B cells proliferate and switch to make high-affinity antibody.',{lab:[650,40],at:[500,186]}],
    ['ms','Marginal sinus','Ring of small vessels where many arterial branches open. Blood-borne antigens and bacteria are first trapped here.',{lab:[650,110],at:[588,240]}],
    ['mz','Marginal zone','Special B cells and macrophages that respond within hours to polysaccharide capsules of bacteria such as pneumococcus, meningococcus and Haemophilus. Without a spleen these infections can become overwhelming, so patients need vaccines.',{lab:[520,520],at:[480,462]}],
    ['penic','Penicillar arterioles','Brush-like branches that open directly into the cords (open circulation). Most blood takes this route.',{lab:[650,620],at:[660,420]}],
    ['macro','Cord macrophages','Splenic cords (of Billroth) are full of macrophages. They eat old or damaged red cells, recycle the iron and turn haem into bilirubin.',{lab:[650,180],at:[672,170]}],
    ['sinus','Venous sinuses','Wide channels lined by long stave-like endothelial cells held by ring fibres. Blood must re-enter through the slits between them.',{lab:[860,20],at:[870,108]}],
    ['slit','Inter-endothelial slits','Slits are only 1–2 µm wide. A healthy 8 µm red cell folds and squeezes through; stiff cells (spherocytosis, sickle cells, malaria-infected cells) are held back and eaten. Inclusions such as Howell–Jolly bodies are pinched out (pitting).',{lab:[860,490],at:[870,380]}],
    ['pvein','Pulp vein','Collects blood from the sinuses toward the trabecular vein.',{lab:[300,640],at:[300,596]}],
  ],
  tour:[
    {text:'Blood arrives in the trabecular artery and enters the white pulp as the central arteriole.', focus:['carteriole']},
    {text:'T cells form a sheath around the arteriole, and B cells form follicles beside it. A germinal centre appears when they respond to an infection.', focus:['pals','follicle']},
    {text:'The marginal zone at the edge traps bacteria from the blood within hours. This is why people without a spleen are at risk from encapsulated bacteria.', focus:['mz']},
    {text:'Most blood is released straight into the red pulp cords. To get back into the circulation, each red cell must squeeze through narrow slits into the venous sinuses.', focus:['penic','sinus']},
    {text:'Healthy red cells fold and pass. Old, stiff or abnormal cells get stuck and are eaten by macrophages, which recycle their iron.', focus:['slit','macro']},
  ],
};

// ---------------------------------------------------------------- BLADDER
S.bladder = {
  title:'Urinary bladder', kicker:'Level 2 · Organ', sub:'The bladder stores urine at low pressure and empties it completely. Ureters enter at the back; the trigone and two sphincters control the outlet.',
  fig:'Bladder opened from the front (coronal section), with the ureters and the urethra', organ:'bladder',
  draw(){
    K.seed(221);
    const out = ring(440, 280, 250, 205, 18, .03, -Math.PI / 2).map(([x, y]) => [x, y > 400 ? y + (y - 400) * .4 : y]);
    out.splice(9, 0, [480, 520], [440, 548], [400, 520]);
    const inn = out.map(([x, y]) => [440 + (x - 440) * .86, 290 + (y - 290) * .84]);
    let s = `<defs>${rad('blW',[[0,'#e7a6a0'],[.6,'#cf827d'],[1,'#a65b58']],.45,.35,.8)}${rad('blIn',[[0,'#fbe2df'],[1,'#f0bfbb']],.5,.4,.8)}</defs>`;
    // urachus (median umbilical ligament)
    s += hot('urachus', `<path d="M440 76 C442 46 438 26 440 4" stroke="#d9b5a8" stroke-width="10" fill="none" stroke-linecap="round"/>`);
    // ureters coming down from the kidneys and entering the back wall obliquely
    s += hot('ureter', tube('M150 10 C170 120 160 250 250 360 C280 396 316 410 350 420', 22, '#d48a7c', '#eab4a6', 'filter="url(#tissue)"') + tube('M730 10 C710 120 720 250 630 360 C600 396 564 410 530 420', 22, '#d48a7c', '#eab4a6', 'filter="url(#tissue)"'));
    s += hot('detrusor', `<path d="${smooth(out)}" fill="url(#blW)" stroke="#8e4744" stroke-width="3" filter="url(#organ)"/>` +
      Array.from({length:22}, (_, i) => { const a = i / 22 * Math.PI * 2; return `<path d="M${f1(440 + Math.cos(a) * 205)} ${f1(280 + Math.sin(a) * 168)} q${f1(Math.cos(a + 1.3) * 26)} ${f1(Math.sin(a + 1.3) * 26)} ${f1(Math.cos(a) * 26)} ${f1(Math.sin(a) * 22)}" stroke="#a65b58" stroke-width="2.5" fill="none" opacity=".6" pointer-events="none"/>`; }).join(''));
    s += hot('uro', `<path d="${smooth(inn)}" fill="url(#blIn)" stroke="#c98682" stroke-width="2"/>` +
      Array.from({length:13}, (_, i) => `<path d="M${260 + rnd() * 40} ${130 + i * 20} C${340 + rnd() * 30} ${110 + i * 20} ${520 + rnd() * 30} ${160 + i * 20} ${600 + rnd() * 30} ${130 + i * 20}" stroke="#e3a29e" stroke-width="3.5" fill="none" opacity=".7" stroke-linecap="round"/>`).join(''));
    s += hot('trigone', `<path d="M350 420 L530 420 L440 512 Z" fill="#f8dcd8" stroke="#d99d98" stroke-width="2" stroke-linejoin="round"/><path d="M350 420 Q440 404 530 420" stroke="#d4867f" stroke-width="5" fill="none"/>`);
    s += hot('orifice', `<ellipse cx="350" cy="420" rx="10" ry="6" fill="#7a3a38"/><ellipse cx="530" cy="420" rx="10" ry="6" fill="#7a3a38"/>`);
    s += hot('internal', `<ellipse cx="440" cy="528" rx="44" ry="18" fill="#b8605c" stroke="#8e4744" stroke-width="2"/><ellipse cx="440" cy="526" rx="10" ry="6" fill="#7a3a38"/>`);
    s += hot('urethra', tube('M440 540 L440 650', 26, '#c98682', '#f3d0cb'));
    s += hot('external', `<rect x="396" y="580" width="88" height="30" rx="10" fill="#b8323a" stroke="#7d1f26" stroke-width="2"/>${Array.from({length:7}, (_, i) => `<line x1="${404 + i * 12}" y1="583" x2="${404 + i * 12}" y2="607" stroke="#7d1f26" stroke-width="1.5"/>`).join('')}`);
    // nerves: pelvic splanchnic (S2–S4), hypogastric (T10–L2), pudendal (S2–S4)
    s += hot('nerves', `<path d="M960 470 C820 470 740 420 690 330" stroke="#e9b93a" stroke-width="4" fill="none"/><path d="M960 500 C820 520 700 520 660 440" stroke="#e9b93a" stroke-width="4" fill="none" stroke-dasharray="9 5"/><path d="M960 600 C700 600 560 600 486 596" stroke="#e9b93a" stroke-width="4" fill="none"/>`);
    s += `<g pointer-events="none"><rect x="780" y="200" width="220" height="104" rx="10" fill="var(--panel)" stroke="var(--line)"/>` +
      [['parasympathetic (S2–S4): empty','',230],['sympathetic (T10–L2): store','9 5',258],['pudendal (S2–S4): hold','',286]].map(([t, da, y]) => `<line x1="794" y1="${y - 4}" x2="826" y2="${y - 4}" stroke="#e9b93a" stroke-width="4" stroke-dasharray="${da}"/><text x="834" y="${y}" class="lbl-m">${t}</text>`).join('') + `</g>`;
    return s;
  },
  flows:[
    {d:'M150 10 C170 120 160 250 250 360 C280 396 316 410 350 420 C400 470 430 500 440 530 L440 650', n:6, r:4.5, c:'#ecd56a', speed:.03},
    {d:'M730 10 C710 120 720 250 630 360 C600 396 564 410 530 420 C480 470 450 500 440 530 L440 650', n:6, r:4.5, c:'#ecd56a', speed:.03},
  ],
  parts:[
    ['ureter','Ureters','Muscular tubes that push urine down in peristaltic waves 1–5 times a minute. Each runs obliquely through the bladder wall for ≈ 2 cm, which acts as a flap valve.',{lab:[140,120],at:[168,170]}],
    ['orifice','Ureteric orifices','Slit-like openings at the two upper corners of the trigone. When the bladder fills or contracts, the oblique tunnel is squeezed shut, preventing reflux. A short tunnel in children causes vesicoureteric reflux.',{lab:[140,440],at:[346,422]}],
    ['trigone','Trigone','Smooth triangle between the ureteric orifices and the urethral opening. It develops from the mesonephric ducts, has no rugae, and is very sensitive to stretch.',{lab:[140,500],at:[420,470]}],
    ['uro','Urothelium & rugae','The lining folds into rugae when empty and flattens as the bladder fills (≈ 400–600 mL). Its surface is waterproof. Zoom in to see the layers.',{lab:[140,240],at:[300,240],next:'st:bladderwall'}],
    ['detrusor','Detrusor muscle','Interlacing smooth-muscle bundles. They relax while filling (sympathetic β3) and contract together to empty (parasympathetic M3). Zoom in to see the wall.',{lab:[140,60],at:[260,150],next:'st:bladderwall'}],
    ['internal','Internal urethral sphincter','Smooth-muscle ring at the bladder neck under sympathetic α1 control. In men it also stops semen entering the bladder during ejaculation. α1-blockers (tamsulosin) relax it.',{lab:[620,560],at:[478,528]}],
    ['external','External urethral sphincter','Skeletal muscle under voluntary control (pudendal nerve). Holding on is a conscious act.',{lab:[620,640],at:[484,600]}],
    ['urethra','Urethra','≈ 4 cm in women and ≈ 20 cm in men. The short female urethra is why urinary infections are more common in women.',{lab:[300,640],at:[440,630]}],
    ['urachus','Median umbilical ligament','The fibrous remnant of the urachus, a fetal channel from the bladder to the umbilicus.',{lab:[280,30],at:[440,40]}],
    ['nerves','Pelvic nerves','Filling is sensed by stretch receptors. The pontine micturition centre coordinates voiding: parasympathetic fibres contract the detrusor while the sphincters relax. Spinal cord injury above the sacrum causes a spastic, uncoordinated bladder.',{lab:[960,420],at:[700,342]}],
  ],
  tour:[
    {text:'The bladder is a muscular bag. Urine arrives from the kidneys through two ureters, pushed down by waves of muscle contraction.', focus:['ureter']},
    {text:'Each ureter crosses the wall at a slant, so when the bladder fills the tunnel is pressed shut. Urine cannot flow back up toward the kidneys.', focus:['orifice']},
    {text:'The trigone is a smooth triangle between the two ureteric openings and the urethra. Elsewhere the lining is folded into rugae that open out as the bladder fills.', focus:['trigone','uro']},
    {text:'The detrusor muscle relaxes while the bladder fills, and contracts to empty it. At the same time the internal and external sphincters relax.', focus:['detrusor','internal','external']},
    {text:'Zoom into the wall to see the waterproof lining and the smooth-muscle cells that do the work.', focus:['detrusor']},
  ],
};

// ---------------------------------------------------------------- BLADDER WALL
S.bladderwall = {
  light:true, title:'Bladder wall', kicker:'Level 3 · Tissue', sub:'Urothelium, a stretchy waterproof lining, sits over loose lamina propria and thick bundles of detrusor smooth muscle threaded with nerve fibres.',
  fig:'Bladder wall in section, from urine (top) to the outer adventitia (bottom)', organ:'bladder',
  draw(){
    K.seed(229);
    let s = `<rect width="1000" height="640" fill="#f6efe2"/>`;
    s += hot('lumen', `<rect x="0" y="0" width="1000" height="56" fill="#f8eeb8"/>`);
    // urothelium: basal row, 2–3 intermediate rows, large dome-shaped umbrella cells
    let u = '';
    for (let i = 0; i < 24; i++) u += `<rect x="${i * 42}" y="146" width="40" height="22" rx="6" fill="#e9b7c6" stroke="#c48aa0"/><ellipse cx="${i * 42 + 20}" cy="157" rx="7" ry="6" fill="#5b4a9e"/>`;
    s += hot('basal', u);
    u = '';
    for (let r = 0; r < 2; r++) for (let i = 0; i < 18; i++){ const x = i * 56 + (r ? 28 : 0) - 10; u += `<path d="M${x} ${142 - r * 36} q28 -10 56 0 l-4 -36 q-24 -8 -48 0z" fill="#efc6d2" stroke="#c48aa0"/><ellipse cx="${x + 28}" cy="${124 - r * 36}" rx="9" ry="7" fill="#6a58ae"/>`; }
    s += hot('intermediate', u);
    u = '';
    for (let i = 0; i < 9; i++){ const x = i * 116 - 20;
      u += `<path d="M${x} 72 Q${x + 58} 52 ${x + 116} 72 L${x + 110} 72 Q${x + 112} 100 ${x + 96} 106 L${x + 20} 106 Q${x + 4} 100 ${x} 72 Z" fill="#f4d6de" stroke="#c48aa0" stroke-width="1.2"/>` +
        `<path d="M${x + 4} 70 Q${x + 58} 52 ${x + 112} 70" stroke="#7d5a8e" stroke-width="3.5" fill="none"/>` +
        `<ellipse cx="${x + 40}" cy="88" rx="9" ry="7" fill="#6a58ae"/><ellipse cx="${x + 74}" cy="88" rx="9" ry="7" fill="#6a58ae"/>` +
        Array.from({length:6}, (_, k) => `<line x1="${x + 26 + k * 12}" y1="${76 + (k % 2) * 6}" x2="${x + 34 + k * 12}" y2="${74 + (k % 2) * 6}" stroke="#7d5a8e" stroke-width="2" stroke-linecap="round"/>`).join(''); }
    s += hot('umbrella', u);
    s += `<line x1="0" y1="170" x2="1000" y2="170" stroke="#b77a8e" stroke-width="2" pointer-events="none"/>`;
    // lamina propria with capillaries
    s += hot('lp', `<rect x="0" y="171" width="1000" height="96" fill="#f7e6dc"/>` + Array.from({length:30}, () => { const x = rnd() * 1000, y = 180 + rnd() * 80; return `<path d="M${f1(x)} ${f1(y)} q20 -6 40 0" stroke="#e2c0b0" stroke-width="1.4" fill="none"/>`; }).join('') +
      [[120,200],[380,214],[640,196],[860,220]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="18" ry="9" fill="#f2c7cc" stroke="#c9434b" stroke-width="1.5"/>${RBC(x, y, .8)}`).join(''));
    s += hot('mm', [[60,250],[300,256],[560,248],[800,254]].map(([x, y]) => Array.from({length:6}, (_, i) => spindle(x + i * 22, y, 26, 0, '#e3a29e')).join('')).join(''));
    // detrusor: bundles of smooth muscle cut in different planes, separated by connective tissue
    s += `<rect x="0" y="268" width="1000" height="330" fill="#f2dfd2" pointer-events="none"/>`;
    const bundles = [[150,350,120,60,0],[420,330,140,50,90],[700,360,150,64,20],[260,500,150,62,90],[560,480,120,58,0],[860,500,110,60,90],[90,560,80,30,0]];
    s += hot('detrusor', bundles.map(([x, y, rx, ry, ang]) => { const cut = ang === 90; let g = `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="#d98a86" stroke="#a65b58" stroke-width="1.5"/>`;
      if (cut) g += scatter(Math.round(rx * ry / 60), x, y, rx * .92, ry * .88, (px, py) => `<circle cx="${f1(px)}" cy="${f1(py)}" r="6" fill="#e3a29e" stroke="#a65b58" stroke-width=".6"/>` + (rnd() < .4 ? `<circle cx="${f1(px)}" cy="${f1(py)}" r="2.2" fill="#6a4aa0"/>` : ''));
      else for (let r = -ry + 10; r < ry - 6; r += 11) for (let c = -rx + 18; c < rx - 18; c += 34) if ((c / rx) ** 2 + (r / ry) ** 2 < .82) g += spindle(x + c + (rnd() - .5) * 8, y + r, 32, ang + (rnd() - .5) * 8);
      return g; }).join(''));
    s += hot('nerve', `<path d="M0 430 C140 410 300 420 420 400 C540 380 700 420 1000 400" stroke="#e9b93a" stroke-width="3" fill="none"/>` + Array.from({length:16}, (_, i) => `<circle cx="${30 + i * 62}" cy="${f1(424 - Math.sin(i * .9) * 14)}" r="5" fill="#f2cf5b" stroke="#b4891d"/>`).join(''));
    s += hot('icc', [[330,420],[640,430],[480,560]].map(([x, y]) => `<path d="M${x - 30} ${y} q15 -8 30 0 q15 8 30 0 M${x} ${y} l-6 -18 M${x} ${y} l8 18" stroke="#6aa58a" stroke-width="3" fill="none" stroke-linecap="round"/><ellipse cx="${x}" cy="${y}" rx="8" ry="5" fill="#3f7f62"/>`).join(''));
    s += hot('adv', `<rect x="0" y="598" width="1000" height="42" fill="#efe3c8"/>` + scatter(18, 500, 620, 500, 16, (x, y) => `<circle cx="${f1(x)}" cy="${f1(y)}" r="8" fill="#f7eec0" stroke="#d9c98a"/>`));
    return s;
  },
  flows:[{d:'M0 430 C140 410 300 420 420 400 C540 380 700 420 1000 400', n:5, r:3.5, c:'#ffe27a', speed:.05, glow:true}],
  parts:[
    ['lumen','Urine','Urine can be very concentrated, acidic or alkaline. The urothelium keeps it from leaking back into the tissue.',{lab:[880,28],at:[800,28]}],
    ['umbrella','Umbrella cells','Huge surface cells, often with two nuclei. Their apical membrane is covered with rigid uroplakin plaques that make it nearly waterproof. As the bladder fills, stored disc-shaped vesicles (shown as dashes) fuse with the surface and add membrane.',{lab:[880,112],at:[760,80]}],
    ['intermediate','Intermediate cells','2–3 layers of cells that slide over each other and flatten as the wall stretches, so the lining can thin from 6 layers to 2–3.',{lab:[100,110],at:[200,108]}],
    ['basal','Basal cells','Stem cells on the basement membrane. They renew the lining slowly, about every 200 days, but quickly after injury or infection.',{lab:[100,190],at:[160,158]}],
    ['lp','Lamina propria','Loose connective tissue with capillaries, lymphatics and sensory nerve endings that report how full the bladder is.',{lab:[100,230],at:[200,224]}],
    ['mm','Muscularis mucosae','Thin, patchy layer of smooth muscle. Pathologists use it to judge how deep a bladder cancer has spread.',{lab:[880,230],at:[820,254]}],
    ['detrusor','Detrusor smooth muscle','Large bundles running in many directions. The cells are joined by gap junctions, so when the nerves fire the whole bag contracts together. Zoom into one cell.',{lab:[880,330],at:[780,360],next:'cell:detrusor'}],
    ['nerve','Nerve varicosities','Beads along autonomic nerve fibres release acetylcholine (with ATP) onto the muscle to start voiding, or noradrenaline to relax it while filling.',{lab:[100,400],at:[154,416]}],
    ['icc','Interstitial cells','Branched cells between bundles that are thought to help coordinate spontaneous activity. Overactivity may contribute to overactive bladder.',{lab:[880,450],at:[670,430]}],
    ['adv','Adventitia / serosa','Outer connective tissue with fat. Only the top of the bladder is covered by peritoneum (serosa).',{lab:[880,620],at:[780,620]}],
  ],
  tour:[
    {text:'Urine is at the top. The lining is urothelium, a special stretchy lining found only in the urinary tract.', focus:['umbrella']},
    {text:'The giant umbrella cells are covered by stiff plaques of uroplakin protein. They make the surface waterproof, so urine cannot leak back into the body.', focus:['umbrella']},
    {text:'As the bladder fills, the cells slide and flatten and add stored membrane to their surface. The lining thins without tearing.', focus:['intermediate','basal']},
    {text:'Below the lining are thick bundles of detrusor smooth muscle, wired by nerve fibres that release acetylcholine.', focus:['detrusor','nerve']},
    {text:'Zoom into one detrusor cell to see the receptors and channels targeted by overactive bladder drugs.', focus:['detrusor']},
  ],
};

// ---------------------------------------------------------------- OESOPHAGUS
S.esophagus = {
  title:'Oesophagus', kicker:'Level 2 · Organ', sub:'A 25 cm muscular tube from the pharynx to the stomach. It is narrowed in three places and closed at both ends by sphincters.',
  fig:'Oesophagus from the front, with its neighbours and a cross-section of the wall (right)', organ:'esophagus',
  draw(){
    K.seed(241);
    let s = `<defs>${lin('oeG',[[0,'#b8323a'],[.33,'#cc5a5a'],[.66,'#d9837c'],[1,'#e3a29e']],0,0,0,1)}</defs>`;
    const path = 'M410 34 C410 120 404 200 400 270 C398 330 404 400 418 466 C432 520 460 548 500 566';
    // trachea in front (pale, cut away below to show the oesophagus behind)
    s += hot('trachea', `<path d="M352 60 L352 236 C352 256 330 276 300 296 M386 60 L386 236 C386 256 410 276 430 290" stroke="#c9dbe6" stroke-width="10" fill="none" opacity=".55"/>${Array.from({length:11}, (_, i) => `<path d="M346 ${70 + i * 16} h46" stroke="#a9c3d4" stroke-width="7" stroke-linecap="round" opacity=".6"/>`).join('')}`);
    s += hot('tube', `<path d="${path}" stroke="#7d2a32" stroke-width="44" fill="none" stroke-linecap="round" filter="url(#tissue)"/><path d="${path}" stroke="url(#oeG)" stroke-width="36" fill="none" stroke-linecap="round"/>`);
    s += hot('ues', `<ellipse cx="410" cy="64" rx="30" ry="12" fill="#9b2630" stroke="#5e141a" stroke-width="2"/>`);
    // aortic arch and left bronchus crossing
    s += hot('arch', `<path d="M300 300 C300 180 520 170 520 260 L520 470" stroke="#a72a2a" stroke-width="34" fill="none" stroke-linecap="round" filter="url(#tissue)"/><path d="M300 300 C300 180 520 170 520 260 L520 470" stroke="#dc4a42" stroke-width="22" fill="none" stroke-linecap="round"/>`);
    s += hot('bronchus', `<path d="M430 290 C460 300 490 316 540 320" stroke="#a9c3d4" stroke-width="22" fill="none" stroke-linecap="round" opacity=".9"/>`);
    // diaphragm dome and hiatus
    s += hot('diaphragm', `<path d="M90 470 C220 410 340 440 396 450 M444 456 C520 450 640 410 760 470" stroke="#b5655f" stroke-width="16" fill="none" stroke-linecap="round" filter="url(#tissue)"/>`);
    s += hot('les', `<ellipse cx="428" cy="500" rx="28" ry="12" transform="rotate(32 428 500)" fill="#9b2630" stroke="#5e141a" stroke-width="2"/>`);
    s += hot('stomach', `<path d="M470 540 C540 482 690 500 730 590 C748 636 730 660 700 660 L470 660 Z" fill="#e8a39b" stroke="#9b4f4c" stroke-width="3" filter="url(#organ)"/>`);
    s += hot('gej', `<path d="M480 548 L516 586" stroke="#fff" stroke-width="3" stroke-dasharray="4 3"/>`);
    // three constrictions with vertebral levels
    [[64,'C6'],[262,'T4'],[456,'T10']].forEach(([y, lv]) => s += `<text x="262" y="${y + 4}" text-anchor="end" class="lbl-m" pointer-events="none">${lv}</text>`);
    // muscle-type key along the tube
    s += `<text x="240" y="150" text-anchor="end" class="lbl-m" pointer-events="none">upper third: skeletal muscle</text><text x="240" y="360" text-anchor="end" class="lbl-m" pointer-events="none">lower third: smooth muscle</text>`;
    // cross-section inset
    const cx = 800, cy = 230, r = 120;
    s += magnify(400, 180, 22, cx - r, cy - 40, cy + 40);
    s += hot('xs', `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#efe1cc" stroke="#c8b08e" stroke-width="2"/><circle cx="${cx}" cy="${cy}" r="${r - 10}" fill="#c25a5a"/><circle cx="${cx}" cy="${cy}" r="${r - 34}" fill="#a8464a"/><circle cx="${cx}" cy="${cy}" r="${r - 52}" fill="#f2d6c8"/>` +
      `<path d="${smooth(ring(cx, cy, 52, 52, 14, 0).map(([x, y], i) => i % 2 ? [cx + (x - cx) * .45, cy + (y - cy) * .45] : [x, y]))}" fill="#f1c6c4" stroke="#d7a0a6" stroke-width="2"/>` +
      `<path d="${smooth(ring(cx, cy, 30, 30, 14, 0).map(([x, y], i) => i % 2 ? [cx + (x - cx) * .3, cy + (y - cy) * .3] : [x, y]))}" fill="#fff6f2" stroke="#e7c1bf"/>`);
    s += title(cx, cy - r - 16, 'Cross-section (enlarged)');
    return s;
  },
  flows:[{d:'M410 34 C410 120 404 200 400 270 C398 330 404 400 418 466 C432 520 460 548 500 566', n:3, r:9, c:'#e9c46a', speed:.025}],
  parts:[
    ['ues','Upper oesophageal sphincter','The cricopharyngeus muscle at C6: the first and narrowest constriction. It is closed at rest so air is not swallowed with each breath. Zenker’s diverticulum bulges just above it.',{lab:[180,40],at:[384,64]}],
    ['tube','Oesophagus','Collapsed when empty. A wave of peristalsis carries a swallowed bolus to the stomach in ≈ 8 seconds, even upside down.',{lab:[180,210],at:[388,210],next:'st:oesowall'}],
    ['trachea','Trachea','Lies directly in front. Tracheo-oesophageal fistula is a birth defect joining the two.',{lab:[180,100],at:[352,120]}],
    ['arch','Aortic arch','Crosses the left side at T4 and makes the second constriction, where swallowed pills or objects can lodge.',{lab:[180,260],at:[310,268]}],
    ['bronchus','Left main bronchus','Crosses just below the arch, also narrowing the oesophagus.',{lab:[700,330],at:[530,320]}],
    ['diaphragm','Diaphragm (hiatus at T10)','The oesophagus passes through a sling of the right crus. This adds to the lower sphincter. A hiatus hernia lets part of the stomach slide up through it.',{lab:[180,450],at:[260,438]}],
    ['les','Lower oesophageal sphincter','A 3–4 cm zone of tonically contracted smooth muscle. It relaxes when you swallow (via nitric oxide and VIP). Too weak → reflux (GORD); fails to relax → achalasia.',{lab:[180,520],at:[408,500]}],
    ['gej','Z line (gastro-oesophageal junction)','Abrupt change from pale squamous lining to red gastric lining. With long-term reflux the squamous lining can be replaced by intestinal-type cells (Barrett’s oesophagus), a risk for adenocarcinoma.',{lab:[180,600],at:[490,560]}],
    ['stomach','Stomach','The oesophagus joins at the cardia.',{lab:[760,640],at:[640,600],next:'st:stomach'}],
    ['xs','Wall layers','Mucosa (folded when empty), submucosa, two muscle coats and an outer adventitia. There is no serosa except for the short abdominal part, which is why cancers spread early. Zoom in.',{lab:[960,380],at:[880,300],next:'st:oesowall'}],
  ],
  tour:[
    {text:'The oesophagus runs from the throat, behind the trachea and the heart, through the diaphragm into the stomach.', focus:['tube']},
    {text:'It is squeezed in three places: at the upper sphincter, where the aortic arch and left bronchus cross, and at the diaphragm. Swallowed objects tend to stick there.', focus:['ues','arch','diaphragm']},
    {text:'The upper third is skeletal muscle and the lower third is smooth muscle, so the start of a swallow is voluntary and the rest is automatic.', focus:['tube']},
    {text:'The lower sphincter stays closed to keep acid out. If it is weak, acid reflux causes heartburn.', focus:['les']},
    {text:'Zoom into the wall to see the protective lining and the muscle layers.', focus:['xs']},
  ],
};

// ---------------------------------------------------------------- OESOPHAGEAL WALL
S.oesowall = {
  light:true, title:'Oesophageal wall', kicker:'Level 3 · Tissue', sub:'A thick, non-keratinised squamous lining resists abrasion from food. Mucous glands lubricate it, and two muscle coats drive peristalsis.',
  fig:'Oesophageal wall in section (left) and the Z line where it meets the stomach (right)', organ:'esophagus',
  draw(){
    K.seed(247);
    const W = 720;
    let s = `<rect width="1000" height="640" fill="#f6efe2"/><rect x="0" y="0" width="${W}" height="30" fill="#f4f0ea"/>`;
    // squamous epithelium with papillae of lamina propria pushing up into it
    const base = x => 196 - 34 * Math.max(0, Math.sin(x / 60) ** 8);
    let pts = []; for (let x = 0; x <= W; x += 6) pts.push(`${x} ${f1(base(x))}`);
    s += hot('epi', `<path d="M0 30 L${W} 30 L${pts.slice().reverse().join(' L')} Z" fill="#f1d3dc"/>` + (() => { let g = '';
      for (let y = 40; y < 190; y += 13) for (let x = 6 + (y % 26 ? 10 : 0); x < W; x += 24){ if (y > base(x) - 14) continue; const flat = 1 - (y - 30) / 160; g += `<ellipse cx="${x}" cy="${y}" rx="${f1(10 + flat * 4)}" ry="${f1(6 - flat * 3)}" fill="#f6dce4" stroke="#d3a6b8" stroke-width=".7"/><ellipse cx="${x}" cy="${y}" rx="${f1(3.4 - flat)}" ry="${f1(3 - flat * 1.6)}" fill="#6a58ae"/>`; }
      return g; })());
    s += hot('basal', Array.from({length:W / 9}, (_, i) => { const x = i * 9 + 4; return `<ellipse cx="${x}" cy="${f1(base(x) - 6)}" rx="4" ry="6" fill="#4a3a8e"/>`; }).join(''));
    s += hot('lp', `<path d="M0 ${f1(base(0))} L${pts.join(' L')} L${W} 250 L0 250 Z" fill="#f7e2d6"/>` + [[120,226],[300,234],[520,222]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="14" ry="7" fill="#f2c7cc" stroke="#c9434b"/>${RBC(x, y, .7)}`).join(''));
    s += hot('mm', `<rect x="0" y="250" width="${W}" height="22" fill="#e6a9a4"/>` + Array.from({length:22}, (_, i) => spindle(16 + i * 32, 261, 30, 0, '#d98a86')).join(''));
    s += hot('sub', `<rect x="0" y="272" width="${W}" height="128" fill="#f5e6d6"/>` + Array.from({length:40}, () => { const x = rnd() * W, y = 280 + rnd() * 110; return `<path d="M${f1(x)} ${f1(y)} q22 -8 44 0" stroke="#e0c3ad" stroke-width="1.5" fill="none"/>`; }).join('') +
      `<circle cx="600" cy="350" r="16" fill="#f2c7cc" stroke="#c9434b" stroke-width="3"/><ellipse cx="640" cy="356" rx="20" ry="13" fill="#e8edf9" stroke="#5e72b8" stroke-width="2"/>`);
    s += hot('glands', [[160,350],[420,340]].map(([x, y]) => `<path d="M${x} ${y - 30} L${x + 10} 200 L${x + 10} 30" stroke="#c9a7b8" stroke-width="5" fill="none"/>` + ring(x, y, 46, 28, 7, .2).map(([gx, gy]) => `<circle cx="${f1(gx)}" cy="${f1(gy)}" r="15" fill="#dde4ef" stroke="#8ea2c4" stroke-width="1.5"/><circle cx="${f1(gx)}" cy="${f1(gy)}" r="4" fill="#fff"/>`).join('')).join(''));
    s += hot('meissner', `<ellipse cx="290" cy="384" rx="22" ry="10" fill="#f2cf5b" stroke="#b4891d"/>`);
    s += hot('circ', `<rect x="0" y="400" width="${W}" height="100" fill="#d98a86"/>` + scatter(160, W / 2, 450, W / 2, 48, (x, y) => `<circle cx="${f1(x)}" cy="${f1(y)}" r="6" fill="#e3a29e" stroke="#a65b58" stroke-width=".5"/>` + (rnd() < .35 ? `<circle cx="${f1(x)}" cy="${f1(y)}" r="2" fill="#6a4aa0"/>` : '')));
    s += hot('auerbach', `<rect x="0" y="500" width="${W}" height="14" fill="#f5e6d6"/>${[90,330,560].map(x => `<ellipse cx="${x}" cy="507" rx="34" ry="11" fill="#f2cf5b" stroke="#b4891d"/><circle cx="${x - 10}" cy="507" r="4" fill="#8a6a1d"/><circle cx="${x + 12}" cy="506" r="4" fill="#8a6a1d"/>`).join('')}`);
    s += hot('long', `<rect x="0" y="514" width="${W}" height="80" fill="#cc7a76"/>` + Array.from({length:6}, (_, r) => Array.from({length:22}, (_, i) => spindle(14 + i * 33 + (r % 2) * 14, 524 + r * 12, 32, 0, '#d98a86')).join('')).join(''));
    s += hot('adv', `<rect x="0" y="594" width="${W}" height="46" fill="#efe3c8"/>` + Array.from({length:30}, () => `<path d="M${f1(rnd() * W)} ${f1(600 + rnd() * 34)} q18 -6 36 0" stroke="#d9c49a" stroke-width="1.5" fill="none"/>`).join(''));
    // Z-line inset
    const bx = 750, by = 360, bw = 230, bh = 270;
    s += `<rect x="${bx}" y="${by}" width="${bw}" height="${bh}" rx="10" fill="#fff8f6" stroke="var(--fg)" stroke-width="1.5" pointer-events="none"/>`;
    s += hot('zline', `<path d="M${bx + 10} ${by + 70} L${bx + 110} ${by + 70} L${bx + 110} ${by + 200} L${bx + 10} ${by + 200} Z" fill="#f1d3dc"/>${Array.from({length:30}, (_, i) => `<ellipse cx="${bx + 20 + (i % 6) * 17}" cy="${by + 84 + Math.floor(i / 6) * 24}" rx="7" ry="4" fill="#6a58ae" opacity=".8"/>`).join('')}` +
      Array.from({length:6}, (_, i) => `<rect x="${bx + 114 + i * 18}" y="${by + 70}" width="14" height="${110}" fill="#f4c0c8" stroke="#c48aa0"/><ellipse cx="${bx + 121 + i * 18}" cy="${by + 166}" rx="4" ry="6" fill="#4a3a8e"/><rect x="${bx + 115 + i * 18}" y="${by + 72}" width="12" height="30" fill="#eef2f7"/>`).join('') +
      `<line x1="${bx + 112}" y1="${by + 56}" x2="${bx + 112}" y2="${by + 214}" stroke="var(--fg)" stroke-width="2" stroke-dasharray="5 4"/>`);
    s += `<text x="${bx + bw / 2}" y="${by + 30}" text-anchor="middle" class="lbl-m" pointer-events="none">At the Z line, enlarged</text><text x="${bx + 60}" y="${by + 230}" text-anchor="middle" class="lbl-m" pointer-events="none">squamous</text><text x="${bx + 170}" y="${by + 230}" text-anchor="middle" class="lbl-m" pointer-events="none">columnar</text><text x="${bx + bw / 2}" y="${by + 254}" text-anchor="middle" class="lbl-m" pointer-events="none">(gastric, mucus-secreting)</text>`;
    return s;
  },
  flows:[],
  parts:[
    ['epi','Stratified squamous epithelium','25–30 layers of non-keratinised cells. Cells flatten as they rise and are shed at the surface, so food can scrape the lining without damage. Acid, however, injures it (reflux oesophagitis).',{lab:[860,70],at:[712,90]}],
    ['basal','Basal layer','Dividing cells on the basement membrane. In reflux this layer thickens (basal-cell hyperplasia) and the papillae grow taller.',{lab:[860,140],at:[714,188]}],
    ['lp','Lamina propria','Connective tissue papillae with capillaries. Eosinophils here in large numbers point to eosinophilic oesophagitis, a food-allergy disease.',{lab:[860,205],at:[700,232]}],
    ['mm','Muscularis mucosae','A thick layer of longitudinal smooth muscle, unusually prominent in the oesophagus.',{lab:[860,255],at:[714,262]}],
    ['sub','Submucosa','Dense connective tissue with vessels. In portal hypertension, submucosal veins at the lower end swell into varices that can bleed massively.',{lab:[860,310],at:[700,310]}],
    ['glands','Oesophageal glands','Mucous glands in the submucosa whose ducts cross the lining. Their mucus and bicarbonate lubricate food and neutralise small amounts of acid.',{lab:[100,300],at:[116,342]}],
    ['meissner','Submucosal plexus','Nerve network that controls secretion and blood flow.',{lab:[100,370],at:[270,384]}],
    ['circ','Inner circular muscle','Squeezes behind the bolus during peristalsis. At the bottom it thickens into the lower oesophageal sphincter.',{lab:[100,440],at:[160,440]}],
    ['auerbach','Myenteric plexus','Ganglia between the two muscle coats coordinate peristalsis. In achalasia its inhibitory (nitric-oxide) neurons are lost, so the lower sphincter cannot relax. Chagas disease destroys them too.',{lab:[100,500],at:[60,507]}],
    ['long','Outer longitudinal muscle','Shortens the tube during swallowing.',{lab:[100,560],at:[160,560]}],
    ['adv','Adventitia','Loose connective tissue that binds the oesophagus to its neighbours. With no serosal barrier, cancers spread easily into the mediastinum.',{lab:[100,620],at:[160,620]}],
    ['zline','Z line','Squamous lining meets the column-shaped, mucus-secreting gastric lining. Chronic reflux can make columnar intestinal-type cells grow above it (Barrett’s oesophagus).',{lab:[620,340],at:[800,452]}],
  ],
  tour:[
    {text:'The oesophagus is lined by many layers of flat cells, like the skin but without the dead keratin layer. It resists scraping by food.', focus:['epi']},
    {text:'Glands in the submucosa make mucus and a little bicarbonate to lubricate the passage of food.', focus:['glands']},
    {text:'Two muscle coats, circular inside and longitudinal outside, make the waves of peristalsis.', focus:['circ','long']},
    {text:'Between them lies the myenteric nerve plexus. If its neurons are lost, the lower sphincter cannot relax. This is achalasia.', focus:['auerbach']},
    {text:'At the Z line the lining changes to the stomach type. Long-term acid reflux can shift this border upward, called Barrett’s oesophagus.', focus:['zline']},
  ],
};


// ---------------------------------------------------------------- COLON
S.colon = {
  title:'Large intestine', kicker:'Level 2 · Organ', sub:'About 1.5 m from the caecum to the anus. It absorbs water and salt, ferments fibre with its bacteria, and stores faeces until a convenient time.',
  fig:'Large intestine framing the abdomen, seen from the front, with a patch of its lining enlarged (centre)', organ:'colon',
  draw(){
    K.seed(261);
    const P = 'M214 520 C214 420 210 300 214 200 C218 150 250 128 300 132 C400 140 450 230 520 226 C600 222 660 130 740 126 C792 124 806 160 806 210 C806 320 810 400 800 460 C790 520 700 520 640 540 C580 560 560 600 540 620 L536 660';
    let s = `<defs>${lin('coG',[[0,'#c78b72'],[.5,'#e2b09a'],[1,'#c78b72']],0,0,1,0)}</defs>`;
    // terminal ileum joining from the right, appendix below the caecum
    s += hot('ileum', tube('M420 560 C360 560 300 520 246 500', 34, '#c9844f', '#eab48a', 'filter="url(#tissue)"'));
    s += hot('appendix', tube('M196 580 C186 616 160 630 132 626', 16, '#b77a62', '#dca58e', 'filter="url(#tissue)"'));
    s += hot('caecum', `<path d="${smooth(ring(206, 548, 54, 46, 12, .06))}" fill="#d9a48c" stroke="#9b6450" stroke-width="2.5" filter="url(#organ)"/>`);
    s += `<path d="${P}" stroke="#9b6450" stroke-width="76" fill="none" stroke-linecap="round" filter="url(#organ)" pointer-events="none"/>`;
    // segments as hotspots (same tube, split)
    const seg = (id, d) => hot(id, `<path d="${d}" stroke="url(#coG)" stroke-width="68" fill="none" stroke-linecap="round"/><path d="${d}" stroke="#9b6450" stroke-width="68" fill="none" stroke-dasharray="3 24" opacity=".45"/>`);
    s += seg('asc', 'M214 520 C214 420 210 300 214 210');
    s += seg('trans', 'M300 132 C400 140 450 230 520 226 C600 222 660 130 740 126');
    s += seg('desc', 'M806 210 C806 320 810 400 800 460');
    s += seg('sig', 'M800 460 C790 520 700 520 640 540 C600 552 572 580 556 600');
    s += hot('hep', `<path d="M214 210 C218 150 250 128 300 132" stroke="url(#coG)" stroke-width="68" fill="none"/><path d="M214 210 C218 150 250 128 300 132" stroke="#9b6450" stroke-width="68" fill="none" stroke-dasharray="3 24" opacity=".45"/>`);
    s += hot('spl', `<path d="M740 126 C792 124 806 160 806 210" stroke="url(#coG)" stroke-width="68" fill="none"/><path d="M740 126 C792 124 806 160 806 210" stroke="#9b6450" stroke-width="68" fill="none" stroke-dasharray="3 24" opacity=".45"/>`);
    s += hot('rectum', tube('M556 600 C544 616 538 630 536 660', 60, '#9b6450', '#d9a48c'));
    // taenia coli: one visible pale band, and epiploic fat tags
    s += hot('taenia', `<path d="${P}" stroke="#f4e2c6" stroke-width="7" fill="none" opacity=".85"/>`);
    s += hot('epiploic', [[252,300],[178,380],[390,184],[612,186],[842,300],[770,520],[180,240],[846,400]].map(([x, y]) => `<path d="${smooth(ring(x, y, 11, 8, 7, .3))}" fill="#f2d27a" stroke="#c9a23e" stroke-width="1.5"/>`).join(''));
    s += hot('icv', `<ellipse cx="248" cy="502" rx="9" ry="14" fill="#7a3a2a"/>`);
    // mucosa inset
    const cx = 500, cy = 390, r = 104;
    s += magnify(520, 224, 18, cx, cy - r, cy - r);
    s += hot('mucosa', `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#efc7b3" stroke="var(--fg)" stroke-width="2"/>` + (() => { let g = ''; for (let y = -92; y <= 92; y += 18) for (let x = -92; x <= 92; x += 18){ const ox = (y / 18) % 2 ? 9 : 0; if (Math.hypot(x + ox, y) < r - 10) g += `<circle cx="${cx + x + ox}" cy="${cy + y}" r="4.5" fill="#b8745e"/>`; } return g; })());
    s += `<text x="${cx}" y="${cy + r + 18}" text-anchor="middle" class="lbl-m" pointer-events="none">crypt openings, no villi</text>`;
    return s;
  },
  flows:[{d:'M214 540 C214 420 210 300 214 200 C218 150 250 128 300 132 C400 140 450 230 520 226 C600 222 660 130 740 126 C792 124 806 160 806 210 C806 320 810 400 800 460 C790 520 700 520 640 540 C580 560 560 600 540 620 L536 660', n:10, r:7, c:'#8a5a2a', speed:.012}],
  parts:[
    ['caecum','Caecum','Blind pouch below the ileocaecal valve. Its wide diameter means it is the part most likely to burst when the colon is blocked further down.',{lab:[100,560],at:[170,540]}],
    ['appendix','Appendix','Narrow tube packed with lymphoid tissue, opening into the caecum. Blockage leads to appendicitis: pain starts around the navel and moves to the right lower abdomen.',{lab:[100,640],at:[140,626]}],
    ['ileum','Terminal ileum','The last part of the small intestine, where vitamin B12 and bile acids are absorbed.',{lab:[620,620],at:[400,560],next:'st:smallint'}],
    ['icv','Ileocaecal valve','A fold that slows emptying of the ileum and limits backflow of colonic bacteria.',{lab:[100,480],at:[244,502]}],
    ['asc','Ascending colon','Fixed to the back wall on the right. Contents are still liquid here; most water absorption happens on the right side.',{lab:[100,400],at:[200,400]}],
    ['hep','Hepatic flexure','Turn under the liver.',{lab:[100,120],at:[228,160]}],
    ['trans','Transverse colon','Hangs freely on its mesentery (transverse mesocolon), so its position varies a lot between people.',{lab:[400,40],at:[400,160]}],
    ['spl','Splenic flexure','Higher and sharper than the hepatic flexure. It lies at the edge between two arterial territories (a "watershed"), so it is vulnerable to ischaemia.',{lab:[920,80],at:[790,150]}],
    ['desc','Descending colon','Fixed to the back wall on the left. The stool becomes semi-solid here.',{lab:[920,300],at:[830,300]}],
    ['sig','Sigmoid colon','S-shaped loop on a mesentery. It is the commonest site of diverticula (pouches pushed out by high pressure) and can twist (volvulus).',{lab:[920,520],at:[700,526]}],
    ['rectum','Rectum & anal canal','Stores faeces. Stretch of the rectal wall gives the urge to defecate; the internal (smooth) and external (skeletal) anal sphincters keep it closed.',{lab:[920,640],at:[548,640]}],
    ['taenia','Taeniae coli','Three ribbons of longitudinal muscle running the length of the colon. Because they are shorter than the tube, the wall bunches into pouches.',{lab:[920,200],at:[804,240]}],
    ['epiploic','Epiploic appendages','Small fat-filled tags on the outside. They can twist and cause local pain (epiploic appendagitis).',{lab:[100,250],at:[180,240]}],
    ['mucosa','Mucosa','Flat lining with millions of straight tubular crypts and no villi. Zoom in to see the crypts and the cells that absorb salt and secrete mucus.',{lab:[680,300],at:[580,330],next:'st:colcrypt'}],
  ],
  tour:[
    {text:'The large intestine starts at the caecum in the lower right, where the small intestine joins at the ileocaecal valve. The appendix hangs from the caecum.', focus:['caecum','appendix']},
    {text:'It climbs as the ascending colon, crosses as the transverse colon, and descends on the left to the sigmoid colon and rectum.', focus:['asc','trans','desc']},
    {text:'Three bands of muscle, the taeniae coli, are shorter than the tube, so the wall bunches into pouches called haustra.', focus:['taenia']},
    {text:'As contents move along, about one and a half litres of water a day are absorbed, turning liquid into solid stool.', focus:['asc','desc']},
    {text:'Zoom into the lining to see the crypts, the mucus barrier, and the bacteria living on it.', focus:['mucosa']},
  ],
};

// ---------------------------------------------------------------- COLONIC CRYPTS
S.colcrypt = {
  light:true, title:'Colonic crypts', kicker:'Level 3 · Tissue', sub:'Straight crypts full of mucus-making goblet cells. Stem cells at the base renew the lining every 5–7 days; surface colonocytes absorb Na⁺, water and short-chain fatty acids made by bacteria.',
  fig:'Colonic mucosa in section: mucus and bacteria (top), crypts, lamina propria, muscularis mucosae and submucosa (bottom)', organ:'colon',
  draw(){
    K.seed(267);
    let s = `<rect width="1000" height="640" fill="#f6efe2"/>`;
    // outer loose mucus with bacteria, inner dense sterile mucus
    s += hot('bact', `<rect x="0" y="0" width="1000" height="52" fill="#e9eef5"/>` + rscatter(110, 6, 6, 988, 40, (x, y) => `<rect x="${f1(x)}" y="${f1(y)}" width="${f1(6 + rnd() * 6)}" height="3.4" rx="1.7" fill="${rnd() < .5 ? '#7a8f4a' : '#a46a8a'}" transform="rotate(${f1(rnd() * 180)} ${f1(x)} ${f1(y)})"/>`));
    s += hot('innermucus', `<rect x="0" y="52" width="1000" height="34" fill="#d6e2f2"/>` + Array.from({length:6}, (_, i) => `<path d="M0 ${58 + i * 5} H1000" stroke="#c0d0e8" stroke-width="1"/>`).join(''));
    // lamina propria background
    s += hot('lp', `<rect x="0" y="86" width="1000" height="392" fill="#f4dccf"/>` + rscatter(70, 10, 100, 980, 360, (x, y) => rnd() < .5 ? `<circle cx="${f1(x)}" cy="${f1(y)}" r="5" fill="#8a6ab8"/><circle cx="${f1(x + 2)}" cy="${f1(y - 1)}" r="2" fill="#f4dccf"/>` : `<ellipse cx="${f1(x)}" cy="${f1(y)}" rx="4" ry="2.5" fill="#b89a8a"/>`));
    // crypts
    const cr = [90, 250, 410, 570, 730, 890];
    let cells = '', gob = '', stem = '', ee = '', surf = '';
    cr.forEach((cx, k) => {
      s += `<rect x="${cx - 7}" y="86" width="14" height="364" fill="#fbf4ec" pointer-events="none"/>`;
      for (let side of [-1, 1]) for (let y = 98, i = 0; y < 446; y += 24, i++){
        const x0 = side < 0 ? cx - 42 : cx + 7, g = i > 1 && i < 12 && (i + k + (side > 0 ? 1 : 0)) % 2 === 0;
        const base = y > 400, isEE = k === 2 && side > 0 && i === 9;
        const cell = `<rect x="${x0}" y="${y}" width="35" height="23" rx="3" fill="${base ? '#c9b6e6' : '#efc4cf'}" stroke="#c99aa8" stroke-width=".8"/><ellipse cx="${side < 0 ? x0 + 8 : x0 + 27}" cy="${y + 11.5}" rx="5" ry="6" fill="${base ? '#3f2f86' : '#5b4a9e'}"/>`;
        if (isEE) ee += cell + Array.from({length:6}, (_, q) => `<circle cx="${side < 0 ? x0 + 4 : x0 + 31 - (q % 2) * 4}" cy="${y + 4 + q * 3}" r="1.6" fill="#c0392b"/>`).join('');
        else if (base) stem += cell;
        else if (g) gob += `<path d="M${x0} ${y} h35 v23 h-35z" fill="#e9f0f9" stroke="#9fb3d1" stroke-width=".8"/><path d="M${side < 0 ? x0 + 14 : x0 + 2} ${y + 2} h19 v19 h-19z" fill="#cddcf0"/><ellipse cx="${side < 0 ? x0 + 6 : x0 + 29}" cy="${y + 11.5}" rx="3.4" ry="7" fill="#5b4a9e"/>`;
        else cells += cell;
      }
      // surface epithelium between crypts
      if (k < cr.length - 1) for (let x = cx + 42; x < cr[k + 1] - 42; x += 22) surf += `<rect x="${x}" y="86" width="21" height="34" rx="3" fill="#efc4cf" stroke="#c99aa8" stroke-width=".8"/><ellipse cx="${x + 10.5}" cy="110" rx="5" ry="6" fill="#5b4a9e"/><path d="M${x + 2} 87 h17" stroke="#d07a90" stroke-width="2.5"/>`;
    });
    s += hot('crypt', cells) + hot('goblet', gob) + hot('stem', stem) + hot('ee', ee) + hot('surface', surf);
    // capillaries near the surface (they carry absorbed salt and water away)
    s += hot('cap', [170, 330, 490, 650, 810].map(x => `<path d="M${x} 130 C${x - 8} 220 ${x + 8} 330 ${x} 440" stroke="#d9434b" stroke-width="7" fill="none" opacity=".75"/>`).join(''));
    s += hot('mm', `<rect x="0" y="478" width="1000" height="22" fill="#e3a29e"/>` + Array.from({length:30}, (_, i) => spindle(16 + i * 33, 489, 30, 0, '#d98a86')).join(''));
    s += hot('sub', `<rect x="0" y="500" width="1000" height="140" fill="#f5e6d6"/>` + Array.from({length:40}, () => `<path d="M${f1(rnd() * 1000)} ${f1(510 + rnd() * 120)} q20 -6 40 0" stroke="#e0c3ad" stroke-width="1.5" fill="none"/>`).join('') + `<circle cx="300" cy="570" r="18" fill="#f2c7cc" stroke="#c9434b" stroke-width="3"/><ellipse cx="344" cy="574" rx="22" ry="14" fill="#e8edf9" stroke="#5e72b8" stroke-width="2"/>`);
    s += hot('galt', `<circle cx="760" cy="560" r="62" fill="#d9cdee"/>` + scatter(110, 760, 560, 60, 60, (x, y) => lymph(x, y, 3.6)));
    return s;
  },
  flows:[
    {d:'M410 440 L410 96 L460 92', n:6, r:4, c:'#9a7fe0', speed:.012},
    {d:'M560 30 L560 70 L560 104', n:4, r:4, c:'#e0b04a', speed:.03},
    {d:'M200 30 L200 70 L200 104', n:4, r:4, c:'#e0b04a', speed:.03},
  ],
  parts:[
    ['bact','Gut bacteria (outer mucus)','≈ 10¹³ bacteria live in the loose outer mucus. They ferment undigested fibre into short-chain fatty acids (butyrate, propionate, acetate), the main fuel of colonocytes (yellow dots).',{lab:[880,30],at:[800,30]}],
    ['innermucus','Inner mucus layer','A dense, firmly attached gel (MUC2), tens to a couple of hundred µm thick, that keeps bacteria away from the cells. When it thins, bacteria touch the lining and drive inflammation, as in ulcerative colitis.',{lab:[880,70],at:[820,70]}],
    ['surface','Surface colonocytes','Absorptive cells on the flat surface between crypts. They absorb Na⁺ (via ENaC, under aldosterone) and Cl⁻, water follows, and they secrete K⁺. Zoom into one.',{lab:[880,150],at:[860,104],next:'cell:colonocyte'}],
    ['goblet','Goblet cells','Far more common than in the small intestine: about half the crypt cells. Each fills with mucin granules and empties them to rebuild the mucus layer.',{lab:[120,160],at:[66,172]}],
    ['crypt','Crypts of Lieberkühn','Straight tubes ≈ 0.5 mm deep. Cells are born at the base and move up to the surface in 5–7 days, then are shed. Crypt cells also secrete Cl⁻ through CFTR to wash the crypt.',{lab:[120,300],at:[218,300]}],
    ['stem','Stem cells (crypt base)','Lgr5⁺ stem cells divide to renew the whole lining. Mutations here (APC, then KRAS, TP53) start most colorectal cancers.',{lab:[120,440],at:[208,430]}],
    ['ee','Enteroendocrine (L) cell','Releases GLP-1 and peptide YY when nutrients or short-chain fatty acids arrive: signals of satiety and insulin release.',{lab:[600,320],at:[448,322]}],
    ['lp','Lamina propria','Connective tissue between crypts full of plasma cells (making IgA), macrophages and lymphocytes.',{lab:[880,270],at:[810,270]}],
    ['cap','Capillaries','Fenestrated capillaries beneath the surface carry away absorbed water, salt and short-chain fatty acids.',{lab:[880,380],at:[810,380]}],
    ['mm','Muscularis mucosae','Thin smooth muscle at the base of the crypts. A cancer that has crossed it into the submucosa is invasive.',{lab:[120,490],at:[160,489]}],
    ['sub','Submucosa','Connective tissue with larger vessels, lymphatics and the submucosal nerve plexus.',{lab:[120,600],at:[280,570]}],
    ['galt','Lymphoid follicle','Part of the gut-associated lymphoid tissue (GALT) that samples bacteria.',{lab:[880,600],at:[820,580]}],
  ],
  tour:[
    {text:'The colon has no villi. Its lining is flat, dotted with straight crypts that dip down into the tissue.', focus:['crypt']},
    {text:'Half the cells are goblet cells. They make a thick mucus layer that keeps the trillions of gut bacteria at a safe distance.', focus:['goblet','innermucus']},
    {text:'The bacteria ferment fibre into short-chain fatty acids, the favourite fuel of the colon’s own cells.', focus:['bact']},
    {text:'Stem cells at the base of each crypt divide constantly. Their daughters climb to the surface in about a week and are shed.', focus:['stem']},
    {text:'Zoom into a surface colonocyte to see how it absorbs sodium and water and secretes potassium.', focus:['surface']},
  ],
};

// ---------------------------------------------------------------- ADRENAL
S.adrenal = {
  title:'Adrenal glands', kicker:'Level 2 · Organ', sub:'Two small glands (≈ 5 g each) on top of the kidneys. Each is really two organs: a steroid-making cortex around a hormone-releasing nerve-derived medulla.',
  fig:'Right adrenal gland on the kidney with its blood supply (left), and a cut slice enlarged (right)', organ:'adrenal',
  draw(){
    K.seed(281);
    let s = `<defs>${rad('adG',[[0,'#f0c66a'],[.6,'#d9a441'],[1,'#a8752a']],.42,.35,.8)}${rad('kdG',[[0,'#b65a48'],[1,'#7a3328']],.4,.35,.8)}</defs>`;
    // kidney upper half
    s += hot('kidney', `<path d="${smooth([[120,660],[110,560],[140,460],[210,410],[290,420],[340,470],[350,540],[330,600],[340,660]])}" fill="url(#kdG)" stroke="#5e241b" stroke-width="3" filter="url(#organ)"/>`);
    // arteries: inferior phrenic → superior suprarenal; aorta → middle; renal → inferior
    s += hot('supa', `<path d="M480 60 C380 60 300 90 260 150 M300 100 L270 180 M330 90 L300 190" stroke="#c0392b" stroke-width="4" fill="none" stroke-linecap="round"/>`);
    s += hot('mida', `<path d="M480 260 C420 262 360 268 316 270" stroke="#c0392b" stroke-width="5" fill="none"/>`);
    s += hot('infa', `<path d="M480 480 C420 480 380 470 340 470 M380 472 C360 420 330 370 300 340" stroke="#c0392b" stroke-width="5" fill="none"/>`);
    // great vessels
    s += hot('ivc', tube('M400 0 L400 660', 46, '#2f4d9e', '#4f70cc', 'filter="url(#tissue)"'));
    s += hot('aorta', tube('M480 0 L480 660', 38, '#a72a2a', '#dc4a42', 'filter="url(#tissue)"'));
    // the gland: pyramid-shaped cap
    s += hot('gland', `<path d="${smooth([[150,420],[160,330],[200,230],[250,160],[290,190],[320,280],[330,370],[300,420],[230,410]])}" fill="url(#adG)" stroke="#8a5d1f" stroke-width="2.5" filter="url(#organ)"/>` + Array.from({length:22}, () => `<circle cx="${f1(180 + rnd() * 130)}" cy="${f1(220 + rnd() * 180)}" r="${f1(2 + rnd() * 3)}" fill="#c48f33" opacity=".5"/>`).join(''));
    s += hot('avein', `<path d="M300 300 C340 300 360 290 380 286" stroke="#2f4d9e" stroke-width="12" fill="none" stroke-linecap="round"/><path d="M300 300 C340 300 360 290 380 286" stroke="#5a7ad0" stroke-width="6" fill="none" stroke-linecap="round"/>`);
    // cut slice inset
    const cx = 780, cy = 300, r = 150;
    s += magnify(250, 300, 22, cx - r, cy - 40, cy + 40);
    const lobe = smooth([[cx - 140, cy + 100],[cx - 90, cy - 40],[cx - 20, cy - 140],[cx + 30, cy - 140],[cx + 100, cy - 20],[cx + 140, cy + 100],[cx + 80, cy + 130],[cx + 20, cy + 60],[cx - 20, cy + 60],[cx - 80, cy + 130]]);
    const med = smooth([[cx - 96, cy + 92],[cx - 52, cy - 10],[cx, cy - 92],[cx + 50, cy - 10],[cx + 96, cy + 92],[cx + 70, cy + 96],[cx + 22, cy + 30],[cx - 22, cy + 30],[cx - 70, cy + 96]]);
    s += hot('capsule', `<path d="${lobe}" fill="#f2dcc4" stroke="#b08a60" stroke-width="2.5" transform="translate(0 0)"/>`);
    s += hot('cortex', `<path d="${lobe}" fill="#e7b54a" transform="translate(${cx} ${cy}) scale(.96) translate(${-cx} ${-cy})"/>`);
    s += hot('medulla', `<path d="${med}" fill="#8f3b34" stroke="#6d2a25" stroke-width="1.5"/>`);
    s += hot('cvein', `<ellipse cx="${cx}" cy="${cy + 10}" rx="16" ry="11" fill="#e8edf9" stroke="#2f4d9e" stroke-width="3"/>`);
    s += title(cx, cy - r - 12, 'Cut slice (enlarged)');
    return s;
  },
  flows:[{d:'M300 300 C340 300 360 290 380 286 L400 286 L400 0', n:4, r:4, c:'#e9c46a', speed:.03}],
  parts:[
    ['gland','Right adrenal gland','Pyramid-shaped on the right, crescent-shaped on the left. It sits in its own fat compartment, so it stays put if the kidney is removed.',{lab:[100,200],at:[220,220]}],
    ['supa','Superior suprarenal arteries','Many small branches from the inferior phrenic artery. The gland has three arterial sources but one vein.',{lab:[100,60],at:[262,150]}],
    ['mida','Middle suprarenal artery','Direct branch of the aorta.',{lab:[620,560],at:[440,262]}],
    ['infa','Inferior suprarenal artery','Branch of the renal artery.',{lab:[620,620],at:[420,476]}],
    ['avein','Adrenal vein','A single vein. The right one is very short and drains straight into the IVC; the left drains into the left renal vein. Sampling it (adrenal vein sampling) shows which gland makes too much aldosterone.',{lab:[100,300],at:[320,298]}],
    ['ivc','Inferior vena cava','Receives the right adrenal vein.',{lab:[620,40],at:[410,40]}],
    ['aorta','Aorta','Gives the middle suprarenal arteries directly.',{lab:[620,100],at:[490,100]}],
    ['kidney','Kidney (upper pole)','The adrenal rests on the upper pole but is a separate organ with its own blood supply and fat compartment.',{lab:[100,560],at:[180,560],next:'kidney'}],
    ['capsule','Capsule','Connective tissue with a network of small arteries that feed the sinusoids.',{lab:[960,120],at:[836,200]}],
    ['cortex','Cortex','≈ 90% of the gland. Yellow from stored cholesterol, the raw material for steroid hormones: aldosterone, cortisol and adrenal androgens. Zoom in to see its three zones.',{lab:[960,250],at:[880,300],next:'st:adrenalzones'}],
    ['medulla','Medulla','Modified sympathetic ganglion. Chromaffin cells release adrenaline (≈ 80%) and noradrenaline into the blood within seconds of stress.',{lab:[960,400],at:[830,370],next:'st:adrenalzones'}],
    ['cvein','Central vein','Collects blood from both cortex and medulla and leaves at the hilum.',{lab:[960,470],at:[796,312]}],
  ],
  tour:[
    {text:'Each adrenal gland sits on top of a kidney. The right one is shaped like a pyramid, the left like a crescent.', focus:['gland']},
    {text:'Blood arrives through many small arteries from three sources but leaves through a single adrenal vein. On the right it runs straight into the inferior vena cava.', focus:['supa','mida','infa','avein']},
    {text:'Cut across, the gland has a yellow cortex around a dark red medulla. They are really two different organs.', focus:['cortex','medulla']},
    {text:'The cortex makes steroid hormones from cholesterol. The medulla is part of the sympathetic nervous system and releases adrenaline.', focus:['cortex','medulla']},
    {text:'Zoom in to see the layers of the cortex and which hormone each one makes.', focus:['cortex']},
  ],
};

// ---------------------------------------------------------------- ADRENAL ZONES
S.adrenalzones = {
  light:true, title:'Adrenal cortex & medulla', kicker:'Level 3 · Tissue', sub:'Three cortical zones make three classes of steroid: "salt, sugar, sex" (aldosterone, cortisol, androgens). Blood flows inward through sinusoids to the medulla, carrying cortisol that helps make adrenaline.',
  fig:'Adrenal gland in section from the capsule (top) to the medulla and central vein (bottom)', organ:'adrenal',
  draw(){
    K.seed(287);
    let s = `<rect width="1000" height="640" fill="#f6efe2"/>`;
    s += hot('capsule', `<rect x="0" y="0" width="1000" height="40" fill="#f1cfc8"/>` + Array.from({length:6}, (_, i) => `<path d="M0 ${6 + i * 6} C300 ${2 + i * 6} 600 ${10 + i * 6} 1000 ${6 + i * 6}" stroke="#e2b2aa" stroke-width="1.2" fill="none"/>`).join('') + `<ellipse cx="200" cy="22" rx="16" ry="9" fill="#f2c7cc" stroke="#c9434b" stroke-width="2.5"/><ellipse cx="700" cy="22" rx="16" ry="9" fill="#f2c7cc" stroke="#c9434b" stroke-width="2.5"/>`);
    // zona glomerulosa: arched clusters of small cells
    let g = '';
    for (let x = 30; x < 1000; x += 92){ g += `<path d="M${x - 40} 132 C${x - 40} 50 ${x + 40} 50 ${x + 40} 132" fill="#efc7a0" stroke="#c9945e" stroke-width="1"/>`; [.78, .42].forEach(k => { for (let a = Math.PI * 1.08; a < Math.PI * 1.95; a += Math.PI / (k > .5 ? 7 : 4)) g += `<circle cx="${f1(x + Math.cos(a) * 40 * k)}" cy="${f1(132 + Math.sin(a) * 82 * k)}" r="4.6" fill="#4a3a8e"/>`; }); }
    s += hot('zg', `<rect x="0" y="40" width="1000" height="92" fill="#f4dcc0"/>` + g);
    // zona fasciculata: long straight columns of pale, foamy (lipid-filled) cells
    g = '';
    for (let x = 22; x < 1000; x += 52) for (let y = 138; y < 370; y += 26) g += `<rect x="${x - 20}" y="${y}" width="40" height="24" rx="4" fill="#fbecd2" stroke="#d8b98c" stroke-width=".8"/>${Array.from({length:4}, (_, k) => `<circle cx="${x - 12 + (k % 2) * 22}" cy="${y + 6 + Math.floor(k / 2) * 12}" r="3.4" fill="#fff8ec" stroke="#e8d3b0" stroke-width=".6"/>`).join('')}<circle cx="${x}" cy="${y + 12}" r="4.6" fill="#5b4a9e"/>`;
    s += hot('zf', `<rect x="0" y="132" width="1000" height="240" fill="#f3e2c6"/>` + g);
    // zona reticularis: anastomosing cords of darker cells with lipofuscin
    g = '';
    for (let i = 0; i < 70; i++){ const x = rnd() * 1000, y = 380 + rnd() * 66; g += `<path d="${smooth(ring(x, y, 12, 10, 6, .3))}" fill="#e4a98a" stroke="#b8775a" stroke-width=".8"/><circle cx="${f1(x)}" cy="${f1(y)}" r="4" fill="#4a3a8e"/><circle cx="${f1(x + 6)}" cy="${f1(y + 4)}" r="1.8" fill="#8a5a2a"/>`; }
    s += hot('zr', `<rect x="0" y="372" width="1000" height="80" fill="#ecc8b0"/>` + g);
    // sinusoids running inward between the columns
    s += hot('sinus', [74, 230, 386, 542, 698, 854].map(x => `<path d="M${x} 40 C${x - 6} 200 ${x + 6} 340 ${x} 452" stroke="#d9434b" stroke-width="6" fill="none" opacity=".7"/>`).join(''));
    // medulla: clusters of large chromaffin cells, central vein, nerve, medullary arteriole
    g = '';
    for (let i = 0; i < 46; i++){ const x = 20 + rnd() * 960, y = 470 + rnd() * 150; if (Math.hypot(x - 500, y - 560) < 90) continue; g += `<path d="${smooth(ring(x, y, 17, 14, 7, .2))}" fill="#c9a3c9" stroke="#8a5f8a" stroke-width=".8"/><circle cx="${f1(x)}" cy="${f1(y)}" r="5" fill="#4a3a8e"/>` + Array.from({length:5}, () => `<circle cx="${f1(x - 10 + rnd() * 20)}" cy="${f1(y - 8 + rnd() * 16)}" r="1.4" fill="#6a3a6a"/>`).join(''); }
    s += hot('medulla', `<rect x="0" y="452" width="1000" height="188" fill="#e2c8de"/>` + g);
    s += hot('cvein', `<ellipse cx="500" cy="560" rx="84" ry="54" fill="#e8edf9" stroke="#2f4d9e" stroke-width="5"/>${RBC(470, 556, 1, true)}${RBC(520, 568, 1, true)}${RBC(500, 540, 1, true)}`);
    s += hot('nerve', `<path d="M1000 600 C900 590 820 560 760 520" stroke="#e9b93a" stroke-width="5" fill="none"/>${[800, 840, 880].map((x, i) => `<circle cx="${x}" cy="${[536, 556, 574][i]}" r="5" fill="#f2cf5b" stroke="#b4891d"/>`).join('')}`);
    s += hot('medart', `<path d="M470 40 C470 200 462 360 450 500" stroke="#b0453f" stroke-width="7" fill="none"/>`);
    s += `<g pointer-events="none">${[['aldosterone',86],['cortisol',252],['androgens (DHEA)',412],['adrenaline / noradrenaline',626]].map(([t, y]) => `<text x="996" y="${y}" text-anchor="end" class="lbl-m" stroke="#f6efe2" stroke-width="5" paint-order="stroke">${t}</text>`).join('')}</g>`;
    return s;
  },
  flows:[
    {d:'M230 40 C224 200 236 340 230 452 C260 500 400 540 430 556', n:5, r:4, c:'#e9c46a', speed:.025},
    {d:'M698 40 C692 200 704 340 698 452 C660 500 600 540 570 556', n:5, r:4, c:'#e9c46a', speed:.025},
    {d:'M1000 600 C900 590 820 560 760 520', n:3, r:3.5, c:'#ffe27a', speed:.06, glow:true},
  ],
  parts:[
    ['capsule','Capsule','Collagen with a plexus of small arteries. Stem/progenitor cells just under it renew the cortex; cells slowly move inward and change zone as they go.',{lab:[100,20],at:[180,20]}],
    ['zg','Zona glomerulosa','Thin outer zone (≈ 15%) of small cells in arched clusters. Only these cells have aldosterone synthase (CYP11B2). They respond to angiotensin II and blood K⁺, not much to ACTH. Zoom into one.',{lab:[100,100],at:[140,100],next:'cell:zg'}],
    ['zf','Zona fasciculata','Thickest zone (≈ 75%): long columns of large pale cells full of lipid droplets (cholesterol esters). Driven by ACTH, they make cortisol (CYP11B1). Steroids are not stored; they are made on demand and diffuse out.',{lab:[100,250],at:[150,250]}],
    ['zr','Zona reticularis','Inner network of smaller, darker cells with lipofuscin pigment. Makes the weak androgen DHEA and its sulphate. It appears around age 6–8 (adrenarche).',{lab:[100,412],at:[140,412]}],
    ['sinus','Sinusoids','Fenestrated capillaries that run from the capsule inward, so blood reaching the medulla is rich in cortisol.',{lab:[600,180],at:[392,180]}],
    ['medulla','Chromaffin cells','Large cells packed with granules of adrenaline or noradrenaline. They are modified postganglionic sympathetic neurons. Phaeochromocytoma, a tumour of these cells, causes surges of high blood pressure, sweating and headache.',{lab:[100,520],at:[160,520]}],
    ['nerve','Preganglionic sympathetic fibre','Releases acetylcholine onto nicotinic receptors on chromaffin cells, which then release their granules within seconds of a threat ("fight or flight").',{lab:[880,630],at:[840,556]}],
    ['cvein','Central vein','Large vein with bundles of smooth muscle in its wall. Cortisol arriving here keeps PNMT switched on, the enzyme that converts noradrenaline into adrenaline.',{lab:[600,630],at:[560,590]}],
    ['medart','Medullary arteriole','Some arteries run straight through the cortex to the medulla, a second blood supply.',{lab:[600,300],at:[466,300]}],
  ],
  tour:[
    {text:'The outer zone, the glomerulosa, makes aldosterone, the salt-retaining hormone. It responds to angiotensin two and potassium.', focus:['zg']},
    {text:'The middle zone, the fasciculata, is the thickest. Its pale lipid-filled cells make cortisol when ACTH arrives from the pituitary.', focus:['zf']},
    {text:'The inner reticularis makes weak androgens. A simple memory aid for the three zones is: salt, sugar, sex.', focus:['zr']},
    {text:'Blood flows inward through sinusoids, so the medulla is bathed in cortisol. Cortisol switches on the enzyme that converts noradrenaline into adrenaline.', focus:['sinus','cvein']},
    {text:'The medulla is really a nerve ganglion. When the sympathetic nerve fires, chromaffin cells flood the blood with adrenaline.', focus:['medulla','nerve']},
  ],
};

// ---------------------------------------------------------------- PITUITARY
S.pituitary = {
  title:'Pituitary & hypothalamus', kicker:'Level 2 · Organ', sub:'A pea-sized gland in a bony cup under the brain. The hypothalamus controls the anterior lobe through a portal blood system and the posterior lobe through nerve fibres.',
  fig:'Midline (sagittal) section through the hypothalamus, pituitary stalk and sella turcica; front of the head is on the left', organ:'pituitary',
  draw(){
    K.seed(301);
    let s = `<defs>${rad('brG',[[0,'#f0cfc8'],[1,'#d9a7a0']],.5,.3,.9)}${rad('apG',[[0,'#e49a88'],[1,'#b8605a']],.4,.35,.8)}${rad('ppG',[[0,'#f1e2c4'],[1,'#d4bc8e']],.4,.35,.8)}</defs>`;
    // brain (hypothalamus and floor of third ventricle)
    s += hot('hypo', `<path d="M0 0 H1000 V150 C840 170 700 180 600 210 C560 222 540 240 520 250 C500 236 470 222 440 214 C340 190 180 170 0 150 Z" fill="url(#brG)" stroke="#a87068" stroke-width="2" filter="url(#tissue)"/>`);
    s += `<path d="M420 40 C460 120 500 170 520 230" stroke="#c9dbe6" stroke-width="22" fill="none" opacity=".6" pointer-events="none"/><text x="470" y="40" class="lbl-m" pointer-events="none">third ventricle</text>`;
    // nuclei
    s += hot('pvn', `<ellipse cx="560" cy="100" rx="34" ry="18" fill="#9d7fd0" opacity=".85"/><ellipse cx="380" cy="150" rx="30" ry="14" fill="#9d7fd0" opacity=".85"/>` + scatter(14, 560, 100, 30, 15, (x, y) => dot(x, y, 3.5, '#5a3f9a')) + scatter(12, 380, 150, 26, 11, (x, y) => dot(x, y, 3.5, '#5a3f9a')));
    s += hot('arc', `<ellipse cx="520" cy="200" rx="28" ry="12" fill="#6f9ad8" opacity=".9"/>` + scatter(10, 520, 200, 24, 9, (x, y) => dot(x, y, 3, '#2f5aa0')));
    // optic chiasm in front of the stalk
    s += hot('chiasm', `<ellipse cx="370" cy="236" rx="70" ry="22" fill="#f4ecd6" stroke="#b8a77a" stroke-width="2" filter="url(#tissue)"/>`);
    // sella turcica, sphenoid sinus
    s += hot('sella', `<path d="M180 330 C260 320 300 330 330 360 C340 470 380 520 480 526 C600 528 660 470 660 360 C690 330 720 320 820 330 L820 660 L180 660 Z" fill="#ede1c8" stroke="#bfa774" stroke-width="3"/>` + rscatter(60, 200, 560, 600, 90, (x, y) => `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(2 + rnd() * 3)}" fill="#d9c79e"/>`));
    s += hot('sphenoid', `<path d="${smooth([[300,580],[400,556],[560,560],[660,580],[650,640],[320,640]])}" fill="#2a2a38" stroke="#bfa774" stroke-width="2" opacity=".85"/>`);
    // stalk with portal vessels and axons
    s += hot('stalk', `<path d="M470 222 C468 270 470 300 478 340" stroke="#e8c9b8" stroke-width="40" fill="none" stroke-linecap="round"/>`);
    s += hot('sha', `<path d="M200 270 C300 270 400 250 444 236" stroke="#c0392b" stroke-width="5" fill="none"/><path d="M820 470 C760 470 680 460 600 450" stroke="#c0392b" stroke-width="5" fill="none"/>`);
    s += hot('me', `<path d="M444 236 c8 -10 16 10 24 0 c8 -10 16 10 24 0" stroke="#d9434b" stroke-width="4" fill="none"/><path d="M448 246 c8 -8 16 8 24 0 c8 -8 16 8 24 0" stroke="#d9434b" stroke-width="3" fill="none"/>`);
    s += hot('portal', `<path d="M458 250 C454 290 450 320 440 360" stroke="#8a5aa8" stroke-width="6" fill="none"/><path d="M476 252 C474 292 468 324 456 366" stroke="#8a5aa8" stroke-width="6" fill="none"/>`);
    s += hot('ant', `<path d="${smooth([[350,370],[420,352],[470,372],[490,420],[470,480],[410,500],[350,480],[330,420]])}" fill="url(#apG)" stroke="#8e4744" stroke-width="2.5" filter="url(#organ)"/>` + Array.from({length:8}, (_, i) => `<path d="M${360 + i * 14} ${400 + (i % 3) * 20} c6 -6 12 6 18 0" stroke="#c9343e" stroke-width="2" fill="none" opacity=".7"/>`).join(''));
    s += hot('inter', `<path d="M490 380 C500 420 500 460 486 490" stroke="#cfa7b8" stroke-width="10" fill="none"/>`);
    s += hot('post', `<path d="${smooth([[500,372],[560,364],[610,390],[624,440],[600,490],[540,500],[500,470],[506,420]])}" fill="url(#ppG)" stroke="#a0875a" stroke-width="2.5" filter="url(#organ)"/>`);
    s += hot('axons', `<path d="M560 110 C540 200 500 260 520 330 C540 380 560 420 560 440" stroke="#e9b93a" stroke-width="3" fill="none"/><path d="M384 158 C420 210 480 250 510 320 C530 370 550 410 548 450" stroke="#e9b93a" stroke-width="3" fill="none"/>${[[560,440],[548,450],[580,420],[530,430]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5" fill="#f2cf5b" stroke="#b4891d"/>`).join('')}<path d="M520 208 C500 220 486 230 476 238" stroke="#6f9ad8" stroke-width="3" fill="none"/>`);
    s += hot('diaphr', `<path d="M300 340 L446 340 M502 340 L690 340" stroke="#9aa8b8" stroke-width="5" stroke-linecap="round"/>`);
    s += `<text x="30" y="200" class="lbl-m" pointer-events="none">← front (nose)</text>`;
    return s;
  },
  flows:[
    {d:'M520 200 C500 220 480 236 466 246 C460 290 452 320 440 360 C420 400 400 430 390 460', n:5, r:4, c:'#6f9ad8', speed:.03},
    {d:'M560 110 C540 200 500 260 520 330 C540 380 560 420 560 440', n:4, r:4, c:'#ffd27f', speed:.03, glow:true},
    {d:'M384 158 C420 210 480 250 510 320 C530 370 550 410 548 450', n:4, r:4, c:'#ffd27f', speed:.03, glow:true},
  ],
  parts:[
    ['hypo','Hypothalamus','Floor of the brain around the third ventricle. It senses blood osmolality, temperature, hormones and stress, and drives the pituitary.',{lab:[160,60],at:[240,110]}],
    ['pvn','Magnocellular nuclei (PVN, SON)','Large (magnocellular) neurons that make ADH (vasopressin) and oxytocin. The paraventricular nucleus also has small neurons that make CRH and TRH.',{lab:[700,150],at:[594,104]}],
    ['arc','Arcuate nucleus','Small (parvocellular) neurons that release GHRH and dopamine into the portal capillaries of the median eminence. Its kisspeptin (KNDy) neurons drive the GnRH pulse generator; most GnRH cell bodies sit further forward, in the preoptic area.',{lab:[860,180],at:[548,200]}],
    ['chiasm','Optic chiasm','Sits just above the pituitary. A pituitary tumour growing upward presses on its crossing fibres and causes loss of both outer visual fields (bitemporal hemianopia).',{lab:[160,236],at:[300,236]}],
    ['me','Median eminence (primary plexus)','Capillary loops outside the blood–brain barrier where hypothalamic releasing hormones enter the blood.',{lab:[860,240],at:[492,240]}],
    ['portal','Hypophyseal portal veins','Carry releasing and inhibiting hormones down the stalk to a second capillary bed in the anterior lobe, at high concentration.',{lab:[160,300],at:[452,300]}],
    ['sha','Hypophyseal arteries','Superior hypophyseal arteries supply the median eminence; inferior ones supply the posterior lobe. The anterior lobe gets most of its blood through the portal veins only, so it can die after massive blood loss (Sheehan syndrome after childbirth).',{lab:[860,500],at:[700,460]}],
    ['ant','Anterior lobe (adenohypophysis)','≈ 80% of the gland. Glandular tissue from the roof of the mouth (Rathke’s pouch) that makes GH, prolactin, ACTH, TSH, FSH and LH. Zoom in to see its cell types.',{lab:[160,420],at:[340,420],next:'st:pitcells'}],
    ['inter','Pars intermedia','Thin, mostly vestigial in adults. May contain colloid-filled cysts.',{lab:[160,520],at:[492,470]}],
    ['post','Posterior lobe (neurohypophysis)','Brain tissue: the axon terminals of hypothalamic neurons, which release ADH and oxytocin into the blood. Appears as a "bright spot" on MRI.',{lab:[860,440],at:[620,430],next:'st:pitcells'}],
    ['axons','Hypothalamo-hypophyseal tract','≈ 100 000 axons carry ADH and oxytocin down the stalk. Damage (head injury, surgery) causes central diabetes insipidus: large volumes of dilute urine.',{lab:[860,330],at:[524,330]}],
    ['stalk','Pituitary stalk','Contains both the portal veins and the nerve fibres. Cutting it lowers most anterior hormones but raises prolactin, because dopamine from the hypothalamus no longer reaches the lactotrophs.',{lab:[860,290],at:[488,286]}],
    ['diaphr','Diaphragma sellae','Dural sheet roofing the sella, with a hole for the stalk.',{lab:[860,380],at:[640,340]}],
    ['sella','Sella turcica','Saddle-shaped hollow in the sphenoid bone. A tumour enlarges it on X-ray or MRI.',{lab:[160,620],at:[260,620]}],
    ['sphenoid','Sphenoid sinus','Air space below the sella. Surgeons reach the pituitary through the nose and this sinus (transsphenoidal surgery).',{lab:[860,620],at:[640,610]}],
  ],
  tour:[
    {text:'The pituitary hangs from the base of the brain on a short stalk and sits in a bony cup called the sella turcica.', focus:['stalk','sella']},
    {text:'It has two parts with different origins. The anterior lobe is glandular tissue; the posterior lobe is made of nerve endings from the brain.', focus:['ant','post']},
    {text:'Hypothalamic neurons release hormones into capillaries in the median eminence. Portal veins carry them down to the anterior lobe, where they switch hormone release on or off.', focus:['arc','me','portal']},
    {text:'Other neurons send their axons all the way down to the posterior lobe and release A-D-H and oxytocin directly into the blood.', focus:['pvn','axons']},
    {text:'The optic chiasm lies just above, so a large pituitary tumour can damage vision. Zoom in to see the hormone-making cells.', focus:['chiasm','ant']},
  ],
};

// ---------------------------------------------------------------- PITUITARY CELLS
S.pitcells = {
  light:true, title:'Pituitary cell types', kicker:'Level 3 · Tissue', sub:'The anterior lobe is cords of hormone-making cells around fenestrated sinusoids. The posterior lobe is axon terminals and glial cells beside capillaries.',
  fig:'Anterior lobe (left) and posterior lobe (right) in section, as in a stained slide',  organ:'pituitary',
  draw(){
    K.seed(307);
    let s = `<rect width="1000" height="640" fill="#f6efe2"/>`;
    // anterior: sinusoids as winding channels; cords of cells between
    const sins = ['M0 120 C160 90 300 160 650 120','M0 300 C200 260 380 340 650 300','M0 480 C160 450 360 520 650 470'];
    s += hot('sinus', sins.map(d => `<path d="${d}" stroke="#e7b9bd" stroke-width="30" fill="none"/><path d="${d}" stroke="#f8e2e2" stroke-width="22" fill="none"/>`).join('') + [[80,112],[250,118],[420,128],[150,288],[360,300],[540,302],[100,470],[320,486],[520,480]].map(([x, y]) => RBC(x, y, .9)).join(''));
    const types = {soma:['#e26a6a','#b8424a'], lacto:['#f09a8a','#c8625a'], cort:['#8d7cc9','#5e4ea0'], thyro:['#6a8fd6','#3f63a8'], gonado:['#b48ad6','#8a5ab8'], chromo:['#f3e6dc','#c9b6a6']};
    const pick = () => { const r = rnd(); return r < .45 ? 'soma' : r < .6 ? 'lacto' : r < .75 ? 'cort' : r < .8 ? 'thyro' : r < .9 ? 'gonado' : 'chromo'; };
    const groups = {soma:'', lacto:'', cort:'', thyro:'', gonado:'', chromo:''};
    for (let y = 30; y < 620; y += 34) for (let x = 20; x < 640; x += 36){
      if ([120, 300, 480].some(sy => Math.abs(y - sy) < 26)) continue;
      const t = pick(), [f, st] = types[t], px = x + (rnd() - .5) * 8, py = y + (rnd() - .5) * 8;
      groups[t] += `<path d="${smooth(ring(px, py, 16, 14, 6, .18))}" fill="${f}" stroke="${st}" stroke-width=".8"/><circle cx="${f1(px)}" cy="${f1(py)}" r="5" fill="#3a2a6e"/>` + (t !== 'chromo' ? Array.from({length:5}, () => `<circle cx="${f1(px - 9 + rnd() * 18)}" cy="${f1(py - 8 + rnd() * 16)}" r="1.5" fill="${st}"/>`).join('') : '');
    }
    Object.entries(groups).forEach(([k, v]) => s += hot(k, v));
    s += hot('fs', [[200,200],[480,390],[300,560]].map(([x, y]) => `<path d="M${x - 28} ${y - 10} L${x} ${y} L${x + 30} ${y - 14} M${x} ${y} L${x + 4} ${y + 26}" stroke="#4f8f6a" stroke-width="3" fill="none" stroke-linecap="round"/><ellipse cx="${x}" cy="${y}" rx="7" ry="5" fill="#2f6f4a"/>`).join(''));
    // divider
    s += `<rect x="660" y="0" width="16" height="640" fill="#cfa7b8" pointer-events="none"/>`;
    // posterior lobe: fibrous background of unmyelinated axons, pituicytes, Herring bodies, capillaries
    s += hot('pax', `<rect x="676" y="0" width="324" height="640" fill="#f1e6d6"/>` + Array.from({length:40}, (_, i) => { const y = i * 16 + rnd() * 6; return `<path d="M676 ${f1(y)} C760 ${f1(y - 10 + rnd() * 20)} 880 ${f1(y - 10 + rnd() * 20)} 1000 ${f1(y)}" stroke="#d9c4a6" stroke-width="1.5" fill="none"/>`; }).join(''));
    s += hot('pcap', [[780,200],[900,430]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="40" ry="18" fill="#f8e2e2" stroke="#d9434b" stroke-width="3"/>${RBC(x - 10, y, .9)}${RBC(x + 14, y + 2, .9)}`).join(''));
    s += hot('herring', [[730,120],[860,250],[740,360],[950,320],[820,520],[940,580]].map(([x, y]) => `<path d="${smooth(ring(x, y, 22, 16, 7, .25))}" fill="#ecd59a" stroke="#b4891d" stroke-width="1.5"/>` + Array.from({length:8}, () => `<circle cx="${f1(x - 12 + rnd() * 24)}" cy="${f1(y - 8 + rnd() * 16)}" r="2" fill="#b4891d"/>`).join('')).join(''));
    s += hot('pituicyte', [[700,240],[800,300],[920,180],[880,380],[760,450],[700,580],[960,480]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="9" ry="6" fill="#5b4a9e"/>`).join(''));
    s += `<text x="330" y="630" text-anchor="middle" class="lbl-m" pointer-events="none">anterior lobe</text><text x="838" y="630" text-anchor="middle" class="lbl-m" pointer-events="none">posterior lobe</text>`;
    return s;
  },
  flows:[
    {d:'M0 300 C200 260 380 340 650 300', n:5, r:4, c:'#e05a5a', speed:.03},
    {d:'M860 250 C840 230 800 214 780 200', n:3, r:4, c:'#ffd27f', speed:.04, glow:true},
    {d:'M820 520 C860 480 890 450 900 430', n:3, r:4, c:'#ffd27f', speed:.04, glow:true},
  ],
  parts:[
    ['soma','Somatotrophs (acidophils)','≈ 50% of cells. Make growth hormone, pulsed mostly in deep sleep. GH acts largely through IGF-1 from the liver. A GH-secreting adenoma causes gigantism in children and acromegaly in adults.',{lab:[80,30],at:[160,30]}],
    ['lacto','Lactotrophs (acidophils)','≈ 15–20%. Make prolactin for milk production. Unusually, they are held back mainly by dopamine from the hypothalamus. Prolactinoma is the commonest pituitary tumour, treated with dopamine agonists (cabergoline).',{lab:[80,210],at:[160,200]}],
    ['cort','Corticotrophs (basophils)','≈ 15–20%. Cut a large precursor (POMC) into ACTH (and MSH, which darkens skin). An ACTH-secreting adenoma causes Cushing disease.',{lab:[80,390],at:[160,392]}],
    ['thyro','Thyrotrophs (basophils)','≈ 5%. Make TSH, which drives the thyroid. Their number rises in long-standing hypothyroidism.',{lab:[80,560],at:[140,560]}],
    ['gonado','Gonadotrophs (basophils)','≈ 10%. Make FSH and LH under pulses of GnRH. Continuous GnRH (as in prostate-cancer treatment) switches them off.',{lab:[620,210],at:[560,210]}],
    ['chromo','Chromophobes','Pale cells with few granules: resting or degranulated hormone cells.',{lab:[620,390],at:[560,400]}],
    ['fs','Folliculostellate cells','Star-shaped support cells that link the hormone cells and pass signals between them.',{lab:[620,560],at:[480,390]}],
    ['sinus','Fenestrated sinusoids','Wide leaky capillaries. They bring releasing hormones from the portal veins and carry pituitary hormones away.',{lab:[620,300],at:[600,300]}],
    ['pax','Unmyelinated axons','Nerve fibres from the supraoptic and paraventricular nuclei of the hypothalamus.',{lab:[880,160],at:[820,130]}],
    ['herring','Herring bodies','Swollen axon terminals full of stored ADH or oxytocin granules, released by nerve impulses into nearby capillaries.',{lab:[880,214],at:[866,240]}],
    ['pituicyte','Pituicytes','Glial cells of the posterior lobe. They wrap the terminals and regulate their access to the capillaries.',{lab:[940,560],at:[960,480]}],
    ['pcap','Capillaries','Fenestrated, outside the blood–brain barrier. ADH released here acts on the kidney within minutes.',{lab:[940,610],at:[900,448]}],
  ],
  tour:[
    {text:'On the left is the anterior lobe: cords of hormone-making cells between wide, leaky capillaries.', focus:['sinus']},
    {text:'On a stained slide, cells making growth hormone and prolactin stain pink. They are called acidophils.', focus:['soma','lacto']},
    {text:'Cells making A-C-T-H, T-S-H, F-S-H and L-H stain blue-purple. They are called basophils.', focus:['cort','thyro','gonado']},
    {text:'On the right is the posterior lobe. It is not glandular at all. It is made of nerve endings from the hypothalamus, held by glial cells.', focus:['pax','pituicyte']},
    {text:'Swollen nerve endings called Herring bodies store A-D-H and oxytocin and release them into the capillaries.', focus:['herring']},
  ],
};


// ---------------------------------------------------------------- THYMUS
S.thymus = {
  title:'Thymus', kicker:'Level 2 · Organ', sub:'The school for T cells, in the upper chest in front of the heart. It is largest in childhood and is slowly replaced by fat after puberty.',
  fig:'Child’s thymus in the upper chest, seen from the front with the sternum removed, and a lobule enlarged (right)', organ:'thymus',
  draw(){
    K.seed(321);
    let s = `<defs>${rad('thyG',[[0,'#f3d4cf'],[.6,'#e2b0aa'],[1,'#b97e78']],.42,.35,.85)}${rad('hrtG',[[0,'#c66a5e'],[1,'#8a3a32']],.45,.3,.9)}</defs>`;
    // lungs at the sides (faint), heart in its pericardium, great vessels
    s += hot('lungs', `<path d="${smooth([[150,60],[200,90],[236,200],[250,360],[240,520],[220,620],[120,640],[50,560],[40,360],[70,170]])}" fill="#d99aa0" opacity=".5"/><path d="${smooth([[640,90],[690,60],[760,170],[790,360],[780,560],[700,640],[620,620],[600,520],[620,360],[624,200]])}" fill="#d99aa0" opacity=".5"/>`);
    s += hot('heart', `<path d="${smooth([[250,420],[330,360],[440,350],[560,380],[620,450],[600,560],[520,630],[400,650],[290,610],[240,520]])}" fill="url(#hrtG)" stroke="#5e241b" stroke-width="3" filter="url(#organ)"/><path d="${smooth([[250,420],[330,360],[440,350],[560,380],[620,450],[600,560],[520,630],[400,650],[290,610],[240,520]])}" fill="none" stroke="#f0d8cc" stroke-width="3" opacity=".6"/>`);
    s += hot('arch', tube('M400 380 C400 150 470 90 540 110 C590 126 600 200 600 380', 40, '#a72a2a', '#dc4a42', 'filter="url(#tissue)"'));
    s += hot('bcv', tube('M200 160 C300 210 380 230 420 250', 30, '#2f4d9e', '#4f70cc', 'filter="url(#tissue)"') + tube('M640 170 C560 200 480 230 430 250', 30, '#2f4d9e', '#4f70cc') + tube('M430 250 L430 360', 36, '#2f4d9e', '#4f70cc'));
    // two lobes, lobulated
    const lobe = (pts, id) => hot(id, `<path d="${smooth(pts)}" fill="url(#thyG)" stroke="#9a6a64" stroke-width="2.5" filter="url(#organ)"/>` + Array.from({length:14}, () => { const [x, y] = pts[Math.floor(rnd() * pts.length)]; const cx = pts.reduce((a, p) => a + p[0], 0) / pts.length, cy = pts.reduce((a, p) => a + p[1], 0) / pts.length; return `<path d="M${f1(x)} ${f1(y)} Q${f1((x + cx) / 2 + 10)} ${f1((y + cy) / 2)} ${f1(cx + (x - cx) * .3)} ${f1(cy + (y - cy) * .3)}" stroke="#b98a84" stroke-width="1.5" fill="none" opacity=".7"/>`; }).join(''));
    s += lobe(ring(372, 310, 74, 165, 22, .1, -Math.PI / 2).map(([x, y]) => [x + (y - 310) * -.08, y]), 'rlobe');
    s += lobe(ring(498, 330, 82, 170, 22, .1, -Math.PI / 2).map(([x, y]) => [x + (y - 330) * .06, y]), 'llobe');
    // lobule inset
    const cx = 830, cy = 300, r = 120;
    s += magnify(370, 300, 20, cx - r, cy - 40, cy + 40);
    s += hot('cortex', `<path d="${smooth(ring(cx, cy, r, r * .92, 12, .12))}" fill="#7d68b5" stroke="#5a4890" stroke-width="2"/>` + scatter(200, cx, cy, r * .95, r * .88, (x, y) => dot(x, y, 2, '#4a3a8e')));
    s += hot('medulla', `<path d="${smooth(ring(cx, cy + 10, 62, 52, 10, .25))}" fill="#d9cbe9"/>` + [[cx - 20, cy],[cx + 22, cy + 22],[cx + 10, cy - 18]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="9" fill="#f0a8b8" stroke="#c86a80" stroke-width="2"/><circle cx="${x}" cy="${y}" r="4" fill="none" stroke="#c86a80"/>`).join(''));
    s += hot('capsule', `<path d="${smooth(ring(cx, cy, r + 6, r * .92 + 6, 12, .05))}" fill="none" stroke="#efd5d3" stroke-width="6"/>`);
    s += title(cx, cy - r - 18, 'One lobule (enlarged)');
    // adult remnant for comparison
    s += hot('adult', `<path d="${smooth([[760,520],[800,500],[840,520],[850,580],[820,620],[780,610],[750,570]])}" fill="#f2d27a" stroke="#c9a23e" stroke-width="2"/>` + scatter(8, 800, 560, 30, 40, (x, y) => `<circle cx="${f1(x)}" cy="${f1(y)}" r="5" fill="#b98a84"/>`));
    s += `<text x="800" y="490" text-anchor="middle" class="lbl-m" pointer-events="none">adult (to scale)</text>`;
    return s;
  },
  flows:[{d:'M200 160 C300 210 380 230 420 250 L430 360', n:4, r:4, c:'#9a7fe0', speed:.03}],
  parts:[
    ['rlobe','Right lobe','Two lobes, joined in the midline, each divided into lobules ≈ 1–2 mm across. In a newborn the thymus weighs ≈ 15 g and is large compared with the chest.',{lab:[160,240],at:[300,240]}],
    ['llobe','Left lobe','Shown on a chest X-ray of a baby as the "sail sign". Its size peaks at puberty (≈ 30–40 g) and then shrinks.',{lab:[640,210],at:[560,250]}],
    ['bcv','Left brachiocephalic vein','Runs just behind the thymus. Thymic veins drain into it.',{lab:[160,140],at:[240,176]}],
    ['arch','Aortic arch','The thymus lies in front of the great vessels in the upper (superior) mediastinum.',{lab:[640,60],at:[560,112]}],
    ['heart','Heart & pericardium','The lower thymus rests on the fibrous pericardium.',{lab:[160,560],at:[270,560]}],
    ['lungs','Lungs','',{lab:[160,420],at:[200,420]}],
    ['capsule','Capsule','Thin connective tissue that sends septa into the gland, dividing it into lobules.',{lab:[960,140],at:[910,200]}],
    ['cortex','Cortex','Dark outer part of each lobule, packed with developing T cells (thymocytes). Here each new T cell must recognise self-MHC to survive (positive selection). ≈ 95% die.',{lab:[960,300],at:[930,300],next:'st:thymuslobule'}],
    ['medulla','Medulla','Paler centre with Hassall’s corpuscles. T cells that react strongly to the body’s own proteins are deleted here (negative selection), preventing autoimmunity.',{lab:[960,420],at:[850,330],next:'st:thymuslobule'}],
    ['adult','Adult thymus','Mostly fat by middle age, though it still makes some new T cells. This decline (involution) partly explains weaker immunity in old age.',{lab:[960,560],at:[848,560]}],
  ],
  tour:[
    {text:'The thymus sits in the upper chest, in front of the great vessels and on top of the heart. In children it is large; in adults it is mostly fat.', focus:['rlobe','llobe']},
    {text:'It has two lobes, divided into many small lobules by thin walls from the capsule.', focus:['capsule']},
    {text:'Each lobule has a dark cortex packed with young T cells and a pale medulla in the centre.', focus:['cortex','medulla']},
    {text:'Young T cells arrive from the bone marrow. Here they learn to recognise the body’s own molecules, and those that would attack the body are destroyed.', focus:['cortex']},
    {text:'Zoom into a lobule to follow a T cell through its education.', focus:['cortex']},
  ],
};
S.thymus.parts.find(p => p[0] === 'lungs')[2] = 'The thymus lies between the two lungs, just behind the sternum.';

// ---------------------------------------------------------------- THYMIC LOBULE
S.thymuslobule = {
  light:true, title:'Thymic lobule', kicker:'Level 3 · Tissue', sub:'Young T cells enter at the corticomedullary junction, move out to the capsule, then back in through the cortex and medulla. Only cells that pass both tests leave as mature T cells.',
  fig:'One thymic lobule in section: capsule (top), dark cortex, pale medulla and the corticomedullary vessels', organ:'thymus',
  draw(){
    K.seed(327);
    let s = `<rect width="1000" height="640" fill="#f2e6dc"/>`;
    s += hot('capsule', `<rect x="0" y="0" width="1000" height="26" fill="#f1cfc8"/>`);
    s += hot('septa', `<path d="M0 0 H60 C50 200 70 420 50 640 H0 Z M1000 0 H940 C950 200 930 420 950 640 H1000 Z" fill="#f1cfc8"/>` + `<circle cx="30" cy="300" r="16" fill="#f2c7cc" stroke="#c9434b" stroke-width="3"/><circle cx="970" cy="360" r="16" fill="#f2c7cc" stroke="#c9434b" stroke-width="3"/>`);
    // cortex packed with small thymocytes; medulla paler
    const med = ring(500, 440, 300, 160, 16, .12);
    s += hot('cortex', `<rect x="60" y="26" width="880" height="614" fill="#8c78c2"/>` + rscatter(2600, 62, 28, 876, 610, (x, y) => dot(x, y, 2.6, rnd() < .5 ? '#3f2f86' : '#5a4aa0')));
    s += hot('medulla', `<path d="${smooth(med)}" fill="#e2d6ee"/>` + scatter(420, 500, 440, 290, 150, (x, y) => dot(x, y, 2.6, '#6a58ae')));
    s += hot('subcap', `<rect x="60" y="26" width="880" height="44" fill="#6c56aa" opacity=".55"/>` + rscatter(60, 70, 30, 860, 36, (x, y) => `<circle cx="${f1(x)}" cy="${f1(y)}" r="5" fill="#2f1f72"/>`));
    // cortical epithelial cells (star-shaped network), macrophages
    s += hot('ctec', [[150,150],[320,110],[520,140],[740,120],[860,220],[200,300],[800,330]].map(([x, y]) => `<path d="M${x - 26} ${y - 12} L${x} ${y} L${x + 24} ${y - 18} M${x} ${y} L${x - 8} ${y + 28} M${x} ${y} L${x + 26} ${y + 14}" stroke="#f2e2c4" stroke-width="5" stroke-linecap="round" fill="none"/><ellipse cx="${x}" cy="${y}" rx="12" ry="9" fill="#f6ead6" stroke="#c9b18a"/><ellipse cx="${x}" cy="${y}" rx="5" ry="4" fill="#8a7ab8"/>`).join(''));
    s += hot('tbm', [[420,200],[640,240],[260,210]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="18" fill="#efe2c8" stroke="#b49a6a" stroke-width="1.5"/><circle cx="${x - 5}" cy="${y - 3}" r="4" fill="#2f1f72"/><circle cx="${x + 6}" cy="${y + 4}" r="3.5" fill="#2f1f72"/><circle cx="${x + 2}" cy="${y - 8}" r="3" fill="#2f1f72"/>`).join(''));
    // medulla: Hassall's corpuscles, mTECs, dendritic cells
    s += hot('hassall', [[420,460],[600,430],[520,520]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="30" fill="#f4b3c2" stroke="#c86a80" stroke-width="2"/><circle cx="${x}" cy="${y}" r="20" fill="none" stroke="#c86a80" stroke-width="1.5"/><circle cx="${x}" cy="${y}" r="10" fill="#f9d6de" stroke="#c86a80"/>`).join(''));
    s += hot('mtec', [[340,400],[700,470],[480,380],[640,540]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="16" ry="11" fill="#f6ead6" stroke="#c9b18a"/><ellipse cx="${x}" cy="${y}" rx="6" ry="5" fill="#8a7ab8"/>`).join(''));
    s += hot('dc', [[380,500],[560,370],[720,410]].map(([x, y]) => `<path d="M${x} ${y} l-22 -10 M${x} ${y} l20 -14 M${x} ${y} l18 16 M${x} ${y} l-14 20" stroke="#4f8f6a" stroke-width="3" stroke-linecap="round" fill="none"/><circle cx="${x}" cy="${y}" r="7" fill="#2f6f4a"/>`).join(''));
    // corticomedullary venules: entry and exit
    s += hot('cmj', [[230,410],[780,380],[500,284]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="22" ry="14" fill="#f8e2e2" stroke="#c9434b" stroke-width="3"/>${RBC(x, y, .8)}`).join(''));
    return s;
  },
  flows:[
    {d:'M230 410 C200 300 160 160 220 60 C300 40 380 80 420 160 C460 240 470 330 470 400 C480 440 520 460 560 430 C620 400 700 380 780 380', n:8, r:4.5, c:'#ffd27f', speed:.012, glow:true},
  ],
  parts:[
    ['capsule','Capsule','Thin connective tissue. It sends septa between lobules that carry blood vessels.',{lab:[300,16],at:[200,14]}],
    ['septa','Septa (trabeculae)','Walls between lobules carrying arteries and veins. The cortex has a blood–thymus barrier, so circulating antigens cannot reach developing T cells there.',{lab:[160,600],at:[56,560]}],
    ['subcap','Subcapsular zone','The youngest thymocytes (double negative: neither CD4 nor CD8) proliferate here after migrating out from the junction.',{lab:[860,64],at:[800,52]}],
    ['cortex','Cortex','Packed with CD4⁺CD8⁺ (double-positive) thymocytes. They test their new T-cell receptor on the cortical epithelial cells. No signal means death by neglect.',{lab:[860,180],at:[780,200]}],
    ['ctec','Cortical epithelial cells','Star-shaped cells forming the scaffold of the cortex. They present self-peptides on MHC I and II; T cells that bind weakly survive and commit to CD8 or CD4 (positive selection).',{lab:[160,140],at:[124,138]}],
    ['tbm','Tingible-body macrophages','Eat the vast numbers of thymocytes that fail selection and die by apoptosis.',{lab:[160,240],at:[242,210]}],
    ['cmj','Corticomedullary venules','Blood-borne progenitors from the bone marrow enter here; mature T cells leave from here into the blood.',{lab:[160,410],at:[208,410]}],
    ['medulla','Medulla','Single-positive (CD4 or CD8) T cells spend 4–5 days here and are tested against the body’s own proteins. Strong binders are deleted or become regulatory T cells (negative selection).',{lab:[860,560],at:[740,520]}],
    ['mtec','Medullary epithelial cells','Express the AIRE gene, which switches on thousands of tissue proteins (insulin, thyroglobulin…) so T cells can be tested against them. AIRE mutations cause autoimmune polyendocrine syndrome type 1.',{lab:[860,460],at:[716,470]}],
    ['dc','Dendritic cells','Also present self-antigens in the medulla and help delete self-reactive cells.',{lab:[860,400],at:[736,410]}],
    ['hassall','Hassall’s corpuscles','Whorls of keratinised epithelial cells, unique to the thymus medulla. They help produce regulatory T cells.',{lab:[160,520],at:[392,470]}],
  ],
  tour:[
    {text:'T cell precursors from the bone marrow enter the thymus through venules at the junction between cortex and medulla.', focus:['cmj']},
    {text:'They travel out to the edge of the cortex, multiply, and build their own unique T-cell receptor.', focus:['subcap']},
    {text:'Moving back in, each cell must recognise the body’s MHC molecules on the cortical epithelial cells. Most fail and die, and macrophages eat them.', focus:['ctec','tbm']},
    {text:'In the medulla, survivors are shown proteins from all over the body. Cells that react strongly to them are destroyed. This prevents autoimmune disease.', focus:['mtec','dc','medulla']},
    {text:'Only about two to five percent pass both tests and leave as mature T cells.', focus:['cmj']},
  ],
};

// ---------------------------------------------------------------- LYMPH NODE
S.lymphnode = {
  title:'Lymph node', kicker:'Level 2 · Organ', sub:'A bean-shaped filter on the lymphatic vessels. Lymph trickles through its sinuses past immune cells, while lymphocytes arrive from the blood to meet antigens.',
  fig:'Lymph node cut in half: afferent lymphatics enter around the edge, vessels and the efferent lymphatic leave at the hilum (right)', organ:'nodes',
  draw(){
    K.seed(341);
    const out = [[180,160],[300,96],[460,80],[600,110],[720,180],[760,260],[700,300],[700,360],[760,420],[720,500],[600,560],[460,580],[300,560],[180,500],[120,400],[110,280]];
    let s = `<defs>${rad('lnG',[[0,'#f2d6cc'],[1,'#d8a89c']],.45,.4,.85)}</defs>`;
    // afferent lymphatics with valves
    const aff = ['M60 120 C110 140 150 160 190 176','M300 0 C300 40 300 70 306 98','M60 560 C110 530 150 510 186 496','M520 660 C510 620 490 600 470 578'];
    s += hot('aff', aff.map(d => `<path d="${d}" stroke="#7fb58a" stroke-width="14" fill="none" stroke-linecap="round" opacity=".9"/><path d="${d}" stroke="#e4f2e6" stroke-width="7" fill="none"/>`).join(''));
    s += hot('capsule', `<path d="${smooth(out)}" fill="url(#lnG)" stroke="#a87a6e" stroke-width="5" filter="url(#organ)"/>`);
    const inner = out.map(([x, y]) => [440 + (x - 440) * .93, 330 + (y - 330) * .92]);
    s += hot('scs', `<path d="${smooth(inner)}" fill="none" stroke="#eaf5ec" stroke-width="12"/>`);
    // paracortex (T zone) and cortex; medulla toward the hilum
    s += hot('para', `<path d="${smooth(out.map(([x, y]) => [450 + (x - 450) * .74, 330 + (y - 330) * .72]))}" fill="#c6b6e2"/>` + scatter(240, 420, 330, 230, 170, (x, y) => dot(x, y, 2.2, '#6a58ae')));
    s += hot('medcords', [[560,240],[600,330],[560,420],[640,280],[640,380]].map(([x, y]) => `<path d="M${x} ${y} C${x + 40} ${y + 6} ${x + 80} ${y - 10} 700 330" stroke="#d6a3b8" stroke-width="16" fill="none" stroke-linecap="round"/>`).join('') + scatter(30, 620, 330, 70, 110, (x, y) => `<circle cx="${f1(x)}" cy="${f1(y)}" r="4" fill="#8a3a6a"/>`));
    s += hot('medsinus', [[540,280],[580,370],[600,250],[610,420]].map(([x, y]) => `<path d="M${x} ${y} C${x + 50} ${y + 10} ${x + 90} ${y - 10} 700 ${y > 330 ? 344 : 316}" stroke="#eaf5ec" stroke-width="7" fill="none" stroke-linecap="round"/>`).join(''));
    s += hot('trab', [[300,130,360,230],[180,330,270,330],[300,530,360,430],[460,110,470,200]].map(([x1, y1, x2, y2]) => `<path d="M${x1} ${y1} L${x2} ${y2}" stroke="#c99c90" stroke-width="7"/><path d="M${x1} ${y1} L${x2} ${y2}" stroke="#eaf5ec" stroke-width="2.5"/>`).join(''));
    // follicles along the outer cortex: primary (dark), secondary (pale centre)
    const fol = [[210,230,0],[330,150,1],[470,130,0],[160,380,1],[250,490,0],[390,520,1],[540,140,0]];
    fol.forEach(([x, y, sec]) => { s += hot(sec ? 'secondary' : 'primary', `<circle cx="${x}" cy="${y}" r="${sec ? 44 : 32}" fill="#5e4a9e"/>` + (sec ? `<circle cx="${x + 4}" cy="${y + 4}" r="28" fill="#d9cdee"/>` : '') + scatter(sec ? 30 : 20, x, y, sec ? 40 : 28, sec ? 40 : 28, (px, py) => Math.hypot(px - x - 4, py - y - 4) > (sec ? 28 : 0) ? dot(px, py, 2, '#2f1f72') : '')); });
    s += hot('hev', [[330,300],[420,400],[460,260],[300,400]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="14" fill="#f2c7cc" stroke="#b0453f" stroke-width="5"/>${RBC(x, y, .6)}`).join(''));
    // hilum: artery in, vein out, efferent lymphatic out
    s += hot('artery', tube('M1000 300 C880 300 800 310 700 320 C620 330 520 320 440 330', 14, '#a72a2a', '#dc4a42'));
    s += hot('vein', tube('M1000 360 C880 360 800 350 700 344', 20, '#2f4d9e', '#4f70cc'));
    s += hot('eff', `<path d="M700 330 C800 380 880 420 1000 440" stroke="#7fb58a" stroke-width="18" fill="none" stroke-linecap="round"/><path d="M700 330 C800 380 880 420 1000 440" stroke="#e4f2e6" stroke-width="10" fill="none"/>`);
    return s;
  },
  flows:[
    {d:'M60 120 C110 140 150 160 190 176 C230 150 320 104 460 96 C600 110 700 190 720 260 C716 290 706 310 700 330 C800 380 880 420 1000 440', n:8, r:4.5, c:'#5fae74', speed:.02},
    {d:'M60 560 C110 530 150 510 186 496 C240 540 340 568 460 566 C600 548 700 480 720 420 C716 380 706 350 700 330 C800 380 880 420 1000 440', n:8, r:4.5, c:'#5fae74', speed:.02},
    {d:'M1000 300 C880 300 800 310 700 320 C620 330 520 320 440 330 C400 340 360 320 330 300', n:5, r:4, c:'#d9434b', speed:.03},
  ],
  parts:[
    ['aff','Afferent lymphatics','Several vessels enter all around the convex surface, with valves so lymph only flows in. They bring fluid, antigens and dendritic cells from the tissues.',{lab:[100,40],at:[90,128]}],
    ['capsule','Capsule','Dense connective tissue. A node swollen by infection stretches it, which is why reactive nodes are tender; cancerous nodes are often hard and painless.',{lab:[100,300],at:[112,300]}],
    ['scs','Subcapsular sinus','Lymph first spreads around the edge in this sinus. Macrophages in its floor catch particles and pass them to B cells.',{lab:[100,450],at:[146,440]}],
    ['primary','Primary follicle','Resting B-cell follicle in the outer cortex.',{lab:[460,30],at:[470,100]}],
    ['secondary','Secondary follicle','A follicle with a germinal centre, formed a few days after an antigen arrives. Zoom in to see how antibodies get better.',{lab:[100,610],at:[360,530],next:'st:germinal'}],
    ['para','Paracortex (T-cell zone)','Deep cortex where T cells meet dendritic cells carrying antigen from the tissues. It enlarges in viral infections.',{lab:[100,220],at:[268,290]}],
    ['hev','High endothelial venules','Special venules with plump cells. Blood lymphocytes roll on them via L-selectin, are activated by chemokines (CCL19/21 on CCR7), stick via LFA-1 and squeeze into the node.',{lab:[620,620],at:[420,410]}],
    ['trab','Trabeculae & sinuses','Connective-tissue partitions with sinuses that guide lymph from the edge toward the medulla.',{lab:[620,40],at:[464,160]}],
    ['medcords','Medullary cords','Cords of plasma cells that pour antibody into the outgoing lymph.',{lab:[900,200],at:[650,280]}],
    ['medsinus','Medullary sinuses','Wide channels lined by macrophages that do a final clean-up before lymph leaves.',{lab:[900,250],at:[630,256]}],
    ['artery','Artery','Enters at the hilum and branches to supply the node, ending in the high endothelial venules.',{lab:[900,280],at:[880,300]}],
    ['vein','Vein','Leaves at the hilum.',{lab:[900,500],at:[880,358]}],
    ['eff','Efferent lymphatic','A single vessel leaves at the hilum carrying filtered lymph, antibodies and activated lymphocytes on to the next node and finally to the blood.',{lab:[900,560],at:[900,424]}],
  ],
  tour:[
    {text:'Lymph from the tissues arrives through several afferent vessels around the edge of the node.', focus:['aff']},
    {text:'It flows around the subcapsular sinus and through the node toward the hilum, where it leaves in one efferent lymphatic.', focus:['scs','eff']},
    {text:'Meanwhile, lymphocytes arrive from the blood. They leave the bloodstream through special high endothelial venules.', focus:['hev','artery']},
    {text:'T cells gather in the paracortex, and B cells gather in follicles near the edge. When a B cell finds its antigen, a germinal centre grows in its follicle.', focus:['para','primary','secondary']},
    {text:'Zoom into a germinal centre to see how B cells improve their antibodies.', focus:['secondary']},
  ],
};

// ---------------------------------------------------------------- GERMINAL CENTRE
S.germinal = {
  light:true, title:'Germinal centre', kicker:'Level 3 · Tissue', sub:'Inside a secondary follicle, B cells mutate their antibody genes in the dark zone and are tested against antigen in the light zone. Only the best binders survive.',
  fig:'A secondary follicle in section: subcapsular sinus (top), mantle zone, light zone, dark zone, and the T-cell zone (bottom)', organ:'nodes',
  draw(){
    K.seed(347);
    let s = `<rect width="1000" height="640" fill="#e8dcef"/>`;
    s += hot('sinus', `<rect x="0" y="0" width="1000" height="40" fill="#eaf5ec"/>` + [[120,22],[420,20],[760,24]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="26" ry="12" fill="#e7c6a8" stroke="#9c6b4c"/><circle cx="${x - 8}" cy="${y}" r="4" fill="#6a4aa0"/>`).join(''));
    s += hot('tzone', `<rect x="0" y="560" width="1000" height="80" fill="#cfc4ea"/>` + rscatter(160, 4, 564, 992, 72, (x, y) => dot(x, y, 3.2, '#6a58ae')) + `<circle cx="820" cy="600" r="20" fill="#f2c7cc" stroke="#b0453f" stroke-width="6"/>`);
    // mantle zone ring
    s += hot('mantle', `<ellipse cx="500" cy="300" rx="420" ry="250" fill="#5e4a9e"/>` + scatter(1100, 500, 300, 416, 246, (x, y) => Math.hypot((x - 500) / 416, (y - 300) / 246) > .82 ? lymph(x, y, 3.6) : ''));
    // light zone (top) with FDC network and Tfh cells; dark zone (bottom) packed with dividing centroblasts
    s += hot('light', `<path d="M160 300 A340 210 0 0 1 840 300 Z" fill="#efe8f6"/>` + scatter(70, 500, 220, 300, 90, (x, y) => y < 296 ? `<circle cx="${f1(x)}" cy="${f1(y)}" r="7" fill="#c9bde6" stroke="#8a7ab8"/><circle cx="${f1(x)}" cy="${f1(y)}" r="3.6" fill="#5a4aa0"/>` : ''));
    s += hot('fdc', [[360,170],[520,150],[660,190],[440,250],[600,250]].map(([x, y]) => `<path d="M${x - 50} ${y - 10} Q${x - 20} ${y - 30} ${x} ${y} Q${x + 30} ${y - 26} ${x + 54} ${y - 6} M${x} ${y} Q${x - 18} ${y + 22} ${x - 36} ${y + 34} M${x} ${y} Q${x + 18} ${y + 22} ${x + 30} ${y + 36}" stroke="#4f9a72" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="${x}" cy="${y}" r="8" fill="#2f7a52"/>${[[-30, -18],[30, -16],[-20, 24],[22, 24]].map(([dx, dy]) => `<circle cx="${x + dx}" cy="${y + dy}" r="3" fill="#e9c46a"/>`).join('')}`).join(''));
    s += hot('tfh', [[400,210],[580,200],[500,270],[700,250],[300,250]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="9" fill="#6fa0d8" stroke="#2f5aa0" stroke-width="1.5"/><circle cx="${x}" cy="${y}" r="5" fill="#2f5aa0"/>`).join(''));
    s += hot('dark', `<path d="M160 300 A340 220 0 0 0 840 300 Z" fill="#b9a9dc"/>` + scatter(140, 500, 390, 300, 100, (x, y) => y > 306 ? `<circle cx="${f1(x)}" cy="${f1(y)}" r="9" fill="#8f7ccc" stroke="#5a4aa0"/><circle cx="${f1(x)}" cy="${f1(y)}" r="5.5" fill="#3f2f86"/>` : '') + [[420,400],[600,420],[520,470]].map(([x, y]) => `<g transform="translate(${x} ${y})"><circle r="11" fill="#8f7ccc" stroke="#5a4aa0"/><path d="M-6 -4 l12 0 M-6 0 l12 0 M-6 4 l12 0" stroke="#2f1f72" stroke-width="2"/></g>`).join(''));
    s += hot('tbm', [[330,380],[660,360]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="22" fill="#efe2c8" stroke="#b49a6a" stroke-width="1.5"/><circle cx="${x - 6}" cy="${y - 4}" r="5" fill="#2f1f72"/><circle cx="${x + 7}" cy="${y + 5}" r="4" fill="#2f1f72"/>`).join(''));
    s += hot('plasma', [[900,420],[940,470],[880,500]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="15" ry="11" fill="#e3a4c4" stroke="#a65a86"/><circle cx="${x - 5}" cy="${y}" r="5" fill="#3f2f86"/><circle cx="${x - 5}" cy="${y}" r="5" fill="none" stroke="#fff" stroke-dasharray="2 2"/>`).join(''));
    s += hot('memory', [[80,420],[110,470]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="9" fill="#a8d0c0" stroke="#4f8a72" stroke-width="1.5"/><circle cx="${x}" cy="${y}" r="5" fill="#2f6a52"/>`).join(''));
    return s;
  },
  flows:[
    {d:'M500 300 C380 330 360 440 500 470 C640 440 620 330 500 300 C440 260 420 190 500 170 C580 190 560 260 500 300', n:8, r:5, c:'#ffd27f', speed:.012, glow:true},
    {d:'M760 400 C820 420 860 440 900 450', n:2, r:4, c:'#e3a4c4', speed:.02},
  ],
  parts:[
    ['sinus','Subcapsular sinus','Macrophages here capture antigen arriving in lymph and hand it to B cells.',{lab:[560,66],at:[440,26]}],
    ['mantle','Mantle zone','Ring of small naïve B cells pushed aside by the expanding germinal centre.',{lab:[100,160],at:[130,200]}],
    ['light','Light zone','B cells (centrocytes) test their new antibody by grabbing antigen from follicular dendritic cells and showing it to helper T cells. Winners return to the dark zone for more rounds or leave.',{lab:[100,100],at:[260,240]}],
    ['fdc','Follicular dendritic cells','Not true immune cells but stromal cells that hold intact antigen (yellow) on their surface for weeks, as immune complexes.',{lab:[900,130],at:[712,184]}],
    ['tfh','T follicular helper cells','Give survival signals (CD40L, IL-21) to the B cells that present the most antigen. Without CD40L (hyper-IgM syndrome), class switching fails.',{lab:[900,250],at:[710,250]}],
    ['dark','Dark zone','Densely packed, rapidly dividing B cells (centroblasts). The enzyme AID mutates their antibody genes (somatic hypermutation) and switches the class from IgM to IgG, IgA or IgE.',{lab:[100,360],at:[230,380]}],
    ['tbm','Tingible-body macrophages','Clear away the many B cells whose mutated antibodies bind poorly and therefore die.',{lab:[900,350],at:[684,360]}],
    ['plasma','Plasma cells','Long-lived antibody factories. Their nucleus has a "clock-face" chromatin pattern. Many move to the bone marrow and secrete antibody for years.',{lab:[900,560],at:[900,490]}],
    ['memory','Memory B cells','Persist after the infection and respond faster and stronger the next time (the basis of vaccine boosters).',{lab:[100,520],at:[104,470]}],
    ['tzone','T-cell zone (paracortex)','Helper T cells activated here migrate into the follicle to become follicular helpers. A high endothelial venule is shown on the right.',{lab:[300,620],at:[400,600]}],
  ],
  tour:[
    {text:'When a B cell meets its antigen and gets T-cell help, it starts a germinal centre inside a follicle.', focus:['mantle']},
    {text:'In the dark zone, B cells divide rapidly and deliberately mutate their antibody genes.', focus:['dark']},
    {text:'They then move to the light zone and try to grab antigen held on follicular dendritic cells.', focus:['light','fdc']},
    {text:'Helper T cells reward the cells that grab the most antigen. Poor binders die and are eaten by macrophages.', focus:['tfh','tbm']},
    {text:'After several rounds, the survivors make high-affinity antibodies. They leave as plasma cells and memory cells. This is why antibodies get better during an infection and after booster vaccines.', focus:['plasma','memory']},
  ],
};

// ---------------------------------------------------------------- BONE
S.bone = {
  title:'Long bone (femur)', kicker:'Level 2 · Organ', sub:'A long bone is a tube of dense compact bone with spongy bone at its ends. Marrow fills the spaces, and a growth plate lets it lengthen until adulthood.',
  fig:'Femur cut lengthwise (coronal section), with a block of compact bone enlarged (right)', organ:'skeleton',
  draw(){
    K.seed(361);
    const out = [[250,60],[290,36],[336,48],[372,72],[420,70],[458,84],[472,124],[440,190],[422,260],[420,480],[446,540],[476,590],[466,636],[420,644],[384,622],[346,644],[300,636],[288,590],[316,540],[344,480],[344,250],[326,214],[300,160],[262,132],[238,96]];
    let s = `<defs><clipPath id="boCl"><path d="${smooth(out)}"/></clipPath>${lin('boC',[[0,'#efe4cc'],[.5,'#f8f0dc'],[1,'#e2d3b2']],0,0,1,0)}</defs>`;
    s += `<path d="${smooth(out)}" fill="#efe4cc" filter="url(#organ)" pointer-events="none"/>`;
    s += `<g clip-path="url(#boCl)">`;
    // spongy bone with red marrow at both ends
    s += hot('spongy', `<rect x="200" y="0" width="300" height="250" fill="#b8504a"/><rect x="260" y="470" width="240" height="200" fill="#b8504a"/>` +
      (() => { let g = ''; const T = (d, w = 3.2) => g += `<path d="${d}" stroke="#f3e8cf" stroke-width="${w}" fill="none" stroke-linecap="round"/>`;
        // proximal: compressive fans from the head into the medial cortex, tensile arcs from the lateral cortex over to the head
        for (let i = 0; i < 9; i++) T(`M${250 + i * 12} ${58 + Math.abs(i - 4) * 6} C${300 + i * 8} ${120 + i * 4} ${330 + i * 4} ${180} ${346 + i * 2} ${250}`);
        for (let i = 0; i < 7; i++) T(`M${430 - i * 6} ${240 - i * 4} C${420 - i * 10} ${150 - i * 8} ${330 - i * 6} ${110 - i * 4} ${262 + i * 6} ${130 - i * 8}`);
        for (let i = 0; i < 6; i++) T(`M${420 + i * 8} ${80 + i * 4} C${430 + i * 6} ${140} ${426} ${200} ${420} ${250}`, 2.6);
        // distal: vertical struts from the condyles with horizontal cross-ties
        for (let i = 0; i < 10; i++) T(`M${300 + i * 17} ${620 - Math.abs(i - 4.5) * 4} C${304 + i * 16} ${570} ${330 + i * 10} ${520} ${352 + i * 6} ${480}`);
        for (let j = 0; j < 7; j++) T(`M${300 + j * 2} ${510 + j * 18} C${360} ${504 + j * 18} ${420} ${504 + j * 18} ${470 - j * 2} ${510 + j * 18}`, 2);
        return g; })());
    s += hot('compact', `<rect x="300" y="220" width="200" height="290" fill="url(#boC)"/>` + Array.from({length:18}, (_, i) => `<line x1="${346 + (i % 3) * 7}" y1="${230 + Math.floor(i / 3) * 46}" x2="${346 + (i % 3) * 7}" y2="${262 + Math.floor(i / 3) * 46}" stroke="#d9c79e" stroke-width="1.5"/><line x1="${404 + (i % 3) * 6}" y1="${230 + Math.floor(i / 3) * 46}" x2="${404 + (i % 3) * 6}" y2="${262 + Math.floor(i / 3) * 46}" stroke="#d9c79e" stroke-width="1.5"/>`).join(''));
    s += hot('cavity', `<path d="M366 230 C364 300 364 420 368 486 L396 486 C400 420 400 300 398 230 Z" fill="#f2d27a"/>` + scatter(24, 382, 360, 12, 110, (x, y) => `<circle cx="${f1(x)}" cy="${f1(y)}" r="3.5" fill="#f8e6a8"/>`));
    s += `</g><path d="${smooth(out)}" fill="none" stroke="#a8946a" stroke-width="2.5" pointer-events="none"/>`;
    // growth plates (epiphyseal lines), articular cartilage, periosteum, nutrient artery
    s += hot('plate', `<path d="M268 118 C290 100 320 80 352 70" stroke="#e8f0f6" stroke-width="7" fill="none"/><path d="M300 552 C350 540 410 540 458 552" stroke="#e8f0f6" stroke-width="7" fill="none"/>`);
    s += hot('cart', `<path d="M244 92 C246 60 280 36 330 44" stroke="#bcd6e6" stroke-width="10" fill="none" stroke-linecap="round"/><path d="M292 600 C294 630 330 650 366 640 M398 640 C430 652 466 636 472 600" stroke="#bcd6e6" stroke-width="10" fill="none" stroke-linecap="round"/>`);
    s += hot('perio', `<path d="M430 240 L428 480 M336 260 L336 480" stroke="#e08f8a" stroke-width="5" fill="none"/>`);
    s += hot('nutr', `<path d="M540 330 C500 334 450 344 422 352 C406 356 392 360 384 362" stroke="#c0392b" stroke-width="5" fill="none" stroke-linecap="round"/>`);
    s += hot('troch', `<path d="M420 70 C450 76 466 96 470 124" stroke="#0000" stroke-width="18" fill="none"/>`);
    s += hot('head', `<circle cx="290" cy="86" r="40" fill="#0000"/>`);
    // compact-bone block inset with osteons
    const bx = 620, by = 150, bw = 330, bh = 300;
    s += magnify(420, 380, 16, bx, by + 60, by + bh - 60);
    s += hot('osteonblk', `<rect x="${bx}" y="${by}" width="${bw}" height="${bh}" fill="#f3e8cf" stroke="#a8946a" stroke-width="2"/>` + (() => { let g = ''; [[bx + 70, by + 90],[bx + 180, by + 70],[bx + 280, by + 110],[bx + 110, by + 210],[bx + 230, by + 230]].forEach(([x, y]) => { for (let r = 46; r > 8; r -= 7) g += `<circle cx="${x}" cy="${y}" r="${r}" fill="${r % 14 ? '#f6eedc' : '#ecdfc0'}" stroke="#d9c79e" stroke-width=".8"/>`; g += `<circle cx="${x}" cy="${y}" r="8" fill="#c0392b" opacity=".8"/>`; for (let k = 0; k < 8; k++){ const a = k / 8 * Math.PI * 2 + .3, rr = 20 + (k % 3) * 9; g += `<ellipse cx="${f1(x + Math.cos(a) * rr)}" cy="${f1(y + Math.sin(a) * rr)}" rx="3.4" ry="1.8" fill="#6a5a3a" transform="rotate(${f1(a * 57.3 + 90)} ${f1(x + Math.cos(a) * rr)} ${f1(y + Math.sin(a) * rr)})"/>`; } }); return g; })() + `<path d="M${bx + 70} ${by + 90} L${bx + 180} ${by + 70}" stroke="#c0392b" stroke-width="4" opacity=".6"/>`);
    s += hot('periblk', `<rect x="${bx}" y="${by - 16}" width="${bw}" height="16" fill="#e08f8a"/>`);
    s += title(bx + bw / 2, by - 30, 'Compact bone (enlarged)');
    return s;
  },
  flows:[{d:'M540 330 C500 334 450 344 422 352 C406 356 392 360 384 362 L382 300', n:4, r:4, c:'#ff8a8a', speed:.03}],
  parts:[
    ['head','Femoral head (epiphysis)','The rounded end that forms the hip joint. Its blood supply comes mainly from vessels along the neck, so a displaced neck fracture can kill the head (avascular necrosis).',{lab:[150,40],at:[270,70]}],
    ['troch','Greater trochanter','Bony prominence where the gluteal muscles attach.',{lab:[580,60],at:[466,104]}],
    ['cart','Articular cartilage','Smooth hyaline cartilage without blood vessels, nourished by joint fluid. Wearing it away causes osteoarthritis.',{lab:[150,110],at:[246,80]}],
    ['plate','Epiphyseal plate (growth plate)','Cartilage disc where bones grow in length by endochondral ossification. It fuses into a thin epiphyseal line after puberty. Defective growth here causes achondroplasia (FGFR3).',{lab:[150,170],at:[290,104]}],
    ['spongy','Spongy (trabecular) bone','Lattice of thin struts lined up along lines of stress, with red marrow between them. Large surface area makes it the first to be lost in osteoporosis (vertebrae, wrist, hip).',{lab:[150,240],at:[300,190]}],
    ['compact','Compact (cortical) bone','Dense outer wall, ≈ 80% of skeletal mass. Built from osteons. Zoom in.',{lab:[150,320],at:[352,320],next:'st:osteon'}],
    ['cavity','Medullary cavity (yellow marrow)','In adults the shaft is filled with fatty yellow marrow; red, blood-forming marrow remains in flat bones and the ends of long bones.',{lab:[150,400],at:[380,420]}],
    ['perio','Periosteum','Tough outer membrane with an inner layer of bone-forming cells. It is richly supplied with nerves (bone pain) and lets bones grow in width and heal fractures.',{lab:[150,470],at:[336,450]}],
    ['nutr','Nutrient artery','Enters the shaft through a nutrient foramen and supplies the marrow and inner two-thirds of the cortex.',{lab:[580,620],at:[500,334]}],
    ['osteonblk','Osteons (Haversian systems)','Cylinders of concentric bone lamellae around a central canal with vessels, about 0.2 mm wide, running along the bone. Zoom in.',{lab:[960,500],at:[850,400],next:'st:osteon'}],
    ['periblk','Periosteum & outer lamellae','',{lab:[980,190],at:[940,146]}],
  ],
  tour:[
    {text:'This is a femur cut lengthwise. The shaft is a hollow tube of dense compact bone; the ends are filled with spongy bone.', focus:['compact','spongy']},
    {text:'Red marrow in the spongy bone makes about two hundred billion red cells a day. The shaft is filled with fatty yellow marrow.', focus:['spongy','cavity']},
    {text:'In children, a cartilage growth plate near each end lets the bone grow longer. After puberty it fuses into a thin line.', focus:['plate']},
    {text:'The ends are capped with smooth articular cartilage for the joints, and the outside is wrapped in periosteum.', focus:['cart','perio']},
    {text:'Compact bone is built from tiny cylinders called osteons. Zoom in to see one, and the cells that constantly rebuild it.', focus:['osteonblk']},
  ],
};
S.bone.parts.find(p => p[0] === 'periblk')[2] = 'Outer circumferential lamellae run around the whole shaft just under the periosteum. Collagen fibres from the periosteum (Sharpey’s fibres) anchor tendons into them.';

// ---------------------------------------------------------------- OSTEON
S.osteon = {
  light:true, title:'Osteon & remodelling', kicker:'Level 3 · Tissue', sub:'An osteon is rings of mineralised collagen around a central canal, with osteocytes trapped between the rings. Osteoclasts and osteoblasts tunnel and rebuild osteons all the time, renewing ≈ 10% of the skeleton each year.',
  fig:'One osteon in cross-section (left) and a remodelling unit tunnelling through bone (right)', organ:'skeleton',
  draw(){
    K.seed(367);
    let s = `<rect width="1000" height="640" fill="#efe4cc"/>`;
    // interstitial lamellae fragments and a neighbouring osteon
    s += hot('inter', Array.from({length:10}, (_, i) => `<path d="M${-20 + i * 14} 0 C${80 + i * 10} 200 ${40 + i * 12} 420 ${-20 + i * 14} 640" stroke="${i % 2 ? '#e2d3b2' : '#f3e8cf'}" stroke-width="12" fill="none"/>`).join('') + Array.from({length:6}, (_, r) => `<circle cx="610" cy="566" r="${74 - r * 12}" fill="${r % 2 ? '#f3e8cf' : '#e9dcbc'}" stroke="#d2bf94"/>`).join(''));
    const cx = 380, cy = 310;
    s += hot('cement', `<circle cx="${cx}" cy="${cy}" r="256" fill="none" stroke="#a8946a" stroke-width="3"/>`);
    let lam = '';
    for (let r = 252, i = 0; r > 46; r -= 22, i++) lam += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${i % 2 ? '#f6eedc' : '#ebdec0'}" stroke="#d9c79e" stroke-width="1"/>`;
    s += hot('lamellae', lam);
    // osteocytes in lacunae with canaliculi
    let oc = '';
    for (let r = 230; r > 60; r -= 44) for (let k = 0, n = Math.round(r / 26); k < n; k++){
      const a = k / n * Math.PI * 2 + r * .01, x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r, deg = a * 57.3 + 90;
      oc += `<g transform="translate(${f1(x)} ${f1(y)}) rotate(${f1(deg)})">${[-10, -4, 4, 10].map(dx => `<path d="M${dx} 0 l${dx * .4} ${-18} M${dx} 0 l${dx * .4} 18" stroke="#8a7a5a" stroke-width=".9"/>`).join('')}<ellipse rx="12" ry="5.5" fill="#7a5a3a"/><ellipse rx="6" ry="3" fill="#4a3a8e"/></g>`;
    }
    s += hot('osteocyte', oc);
    s += hot('canal', `<circle cx="${cx}" cy="${cy}" r="44" fill="#f8efe4" stroke="#a8946a" stroke-width="2"/><circle cx="${cx - 12}" cy="${cy - 8}" r="11" fill="#f2c7cc" stroke="#c9434b" stroke-width="3"/><ellipse cx="${cx + 12}" cy="${cy + 6}" rx="14" ry="10" fill="#e8edf9" stroke="#5e72b8" stroke-width="2.5"/><circle cx="${cx - 4}" cy="${cy + 20}" r="5" fill="#f2cf5b" stroke="#b4891d"/>`);
    s += hot('volk', `<path d="M${cx + 40} ${cy - 10} L660 ${cy - 40}" stroke="#a8946a" stroke-width="18"/><path d="M${cx + 40} ${cy - 10} L660 ${cy - 40}" stroke="#f8efe4" stroke-width="12"/><path d="M${cx + 40} ${cy - 10} L660 ${cy - 40}" stroke="#c9434b" stroke-width="3"/>`);
    // remodelling unit: cutting cone with osteoclasts, closing cone with osteoblasts
    const bx = 680, by = 60;
    s += `<rect x="${bx}" y="${by}" width="300" height="520" rx="12" fill="#f3e8cf" stroke="var(--fg)" stroke-width="1.5" pointer-events="none"/>`;
    s += `<path d="M${bx + 90} ${by + 520} L${bx + 90} ${by + 180} C${bx + 90} ${by + 110} ${bx + 210} ${by + 110} ${bx + 210} ${by + 180} L${bx + 210} ${by + 520} Z" fill="#fbf4ea" pointer-events="none"/>`;
    s += hot('osteoclast', [[bx + 150, by + 132],[bx + 102, by + 200],[bx + 198, by + 200]].map(([x, y], i) => `<path d="${smooth(ring(x, y, i ? 26 : 34, i ? 20 : 22, 10, .2))}" fill="#e6a4b4" stroke="#a6566c" stroke-width="1.5"/>${[-12, 0, 12].map(dx => `<circle cx="${x + dx}" cy="${y + 2}" r="4.4" fill="#4a3a8e"/>`).join('')}`).join('') + `<path d="M${bx + 120} ${by + 108} q30 -14 60 0" stroke="#a6566c" stroke-width="2" stroke-dasharray="2 3" fill="none"/>`);
    s += hot('capillary', `<path d="M${bx + 150} ${by + 520} L${bx + 150} ${by + 170}" stroke="#d9434b" stroke-width="10"/>${RBC(bx + 150, by + 300, .8)}${RBC(bx + 150, by + 420, .8)}`);
    s += hot('osteoid', `<path d="M${bx + 90} ${by + 520} L${bx + 90} ${by + 330} M${bx + 210} ${by + 520} L${bx + 210} ${by + 330}" stroke="#f4d9e4" stroke-width="12"/>`);
    s += hot('osteoblast', Array.from({length:8}, (_, i) => `<rect x="${bx + 98}" y="${by + 336 + i * 22}" width="18" height="20" rx="4" fill="#9aa6dc" stroke="#5a66a8"/><circle cx="${bx + 110}" cy="${by + 346 + i * 22}" r="4" fill="#3f2f86"/><rect x="${bx + 184}" y="${by + 336 + i * 22}" width="18" height="20" rx="4" fill="#9aa6dc" stroke="#5a66a8"/><circle cx="${bx + 190}" cy="${by + 346 + i * 22}" r="4" fill="#3f2f86"/>`).join(''));
    s += `<text x="${bx + 150}" y="${by + 30}" text-anchor="middle" class="lbl-m" pointer-events="none">remodelling unit ↑ tunnels ≈ 25 µm/day</text>`;
    return s;
  },
  flows:[{d:'M830 560 L830 240', n:4, r:4, c:'#e2c25f', speed:.02}],
  parts:[
    ['canal','Haversian (central) canal','Holds an arteriole, a venule and a nerve fibre. Everything the osteocytes need must diffuse from here through the canaliculi, so no osteocyte is more than ≈ 0.2 mm from a vessel.',{lab:[160,40],at:[352,286]}],
    ['lamellae','Concentric lamellae','Rings of mineralised collagen. Fibres run in a different direction in each ring, like plywood, making bone strong against twisting. Mineral is hydroxyapatite, Ca₁₀(PO₄)₆(OH)₂.',{lab:[160,120],at:[230,180]}],
    ['osteocyte','Osteocytes','Former osteoblasts walled up in lacunae, the most common bone cells (≈ 40 billion). They sense strain through fluid flow in canaliculi and steer remodelling by releasing sclerostin and RANKL.',{lab:[160,520],at:[300,470]}],
    ['cement','Cement line','The boundary of each osteon, where a remodelling tunnel stopped. Cracks tend to stop here.',{lab:[160,600],at:[290,548]}],
    ['inter','Interstitial lamellae','Remnants of older osteons that have been partly replaced.',{lab:[240,624],at:[70,600]}],
    ['volk','Volkmann’s canal','Runs at right angles, connecting Haversian canals with each other and with the periosteum and marrow.',{lab:[600,200],at:[560,276]}],
    ['osteoclast','Osteoclasts','Giant multinucleated cells (fused macrophages) at the tip of the tunnel. They seal onto bone and dissolve it with acid and cathepsin K. Zoom into one.',{lab:[600,100],at:[804,190],next:'cell:osteoclast'}],
    ['capillary','Capillary','Grows into the tunnel behind the osteoclasts, bringing precursors and nutrients.',{lab:[600,420],at:[826,420]}],
    ['osteoblast','Osteoblasts','Line the tunnel wall and lay down new collagen (osteoid), then mineralise it. PTH given intermittently (teriparatide) and anti-sclerostin antibody (romosozumab) stimulate them.',{lab:[600,520],at:[778,500]}],
    ['osteoid','Osteoid','Freshly laid unmineralised matrix. In vitamin D deficiency it fails to mineralise: rickets in children, osteomalacia in adults.',{lab:[600,600],at:[772,560]}],
  ],
  tour:[
    {text:'This is one osteon seen end on. A central canal carries blood vessels and a nerve, surrounded by rings of mineralised collagen.', focus:['canal','lamellae']},
    {text:'Osteocytes live trapped between the rings. Thin channels called canaliculi connect them to each other and to the canal.', focus:['osteocyte']},
    {text:'Bone is constantly renewed. On the right, a remodelling unit tunnels through old bone.', focus:['osteoclast']},
    {text:'At the front, giant osteoclasts dissolve bone with acid and enzymes. Behind them, osteoblasts lay down new matrix, which then mineralises.', focus:['osteoclast','osteoblast']},
    {text:'Zoom into an osteoclast to see how it dissolves bone, and how drugs for osteoporosis stop it.', focus:['osteoclast']},
  ],
};


// ---------------------------------------------------------------- SKELETAL MUSCLE
S.muscle = {
  title:'Skeletal muscle (biceps)', kicker:'Level 2 · Organ', sub:'A muscle is bundles within bundles: the whole muscle, fascicles, fibres (cells), myofibrils and sarcomeres, each wrapped in its own connective-tissue sheath that merges into the tendon.',
  fig:'Biceps brachii on the arm, seen from the front, with a cross-section of the belly enlarged (right)', organ:'muscle',
  draw(){
    K.seed(381);
    let s = `<defs>${lin('muG',[[0,'#8e2f2f'],[.45,'#b9473f'],[1,'#7a2626']],0,0,0,1)}${lin('tdG',[[0,'#f4f1ea'],[.5,'#fffdf8'],[1,'#d9d2c4']],0,0,0,1)}</defs>`;
    s += hot('humerus', `<path d="M40 380 C200 372 420 372 640 386" stroke="#e8dcc4" stroke-width="34" fill="none" stroke-linecap="round" opacity=".55"/>`);
    // tendons
    s += hot('ptendon', `<path d="M40 210 C90 214 130 226 170 246" stroke="url(#tdG)" stroke-width="12" fill="none" stroke-linecap="round"/><path d="M40 300 C90 296 130 290 170 284" stroke="url(#tdG)" stroke-width="16" fill="none" stroke-linecap="round"/>`);
    s += hot('dtendon', `<path d="M540 300 C580 310 620 326 660 350" stroke="url(#tdG)" stroke-width="18" fill="none" stroke-linecap="round"/>`);
    s += hot('apon', `<path d="M540 296 L600 330 L640 410 L560 400 Z" fill="#f4f1ea" opacity=".85"/>`);
    // belly with fibre direction
    const belly = [[160,250],[240,200],[340,184],[440,196],[520,240],[548,290],[520,330],[430,350],[330,354],[230,336],[160,300]];
    s += hot('belly', `<path d="${smooth(belly)}" fill="url(#muG)" stroke="#5e1a1a" stroke-width="3" filter="url(#organ)"/>` + Array.from({length:16}, (_, i) => { const y = 206 + i * 9; return `<path d="M${170 + Math.abs(i - 8) * 8} ${f1(y + 40 - i * 2.5)} C300 ${y - 10} 420 ${y - 6} ${530 - Math.abs(i - 8) * 6} ${f1(y + 30 - i * 2)}" stroke="#d76a5e" stroke-width="1.4" fill="none" opacity=".55"/>`; }).join(''));
    s += hot('epi', `<path d="${smooth(belly)}" fill="none" stroke="#f1e4dc" stroke-width="3" stroke-dasharray="10 6" opacity=".9"/>`);
    // nerve and artery entering the belly
    s += hot('nerve', `<path d="M300 40 C300 100 320 160 330 196 M330 196 C320 230 300 250 280 270 M330 196 C350 230 380 250 400 266 M330 196 C330 236 334 260 336 290" stroke="#e9b93a" stroke-width="4" fill="none" stroke-linecap="round"/>` + [[280,270],[400,266],[336,290]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5" fill="#f2cf5b" stroke="#b4891d"/>`).join(''));
    s += hot('art', `<path d="M360 40 C360 100 372 160 380 192" stroke="#c0392b" stroke-width="5" fill="none"/>`);
    // cross-section inset
    const cx = 810, cy = 300, r = 150;
    s += magnify(360, 270, 24, cx - r, cy - 40, cy + 40);
    s += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#f1e4dc" pointer-events="none"/>`;
    const fas = [[cx - 70, cy - 60, 52],[cx + 10, cy - 88, 46],[cx + 82, cy - 40, 50],[cx - 88, cy + 32, 48],[cx - 8, cy + 6, 50],[cx + 78, cy + 56, 48],[cx - 30, cy + 92, 44],[cx + 30, cy - 12, 0]];
    s += hot('fascicle', fas.filter(f => f[2]).map(([x, y, rr]) => `<path d="${smooth(ring(x, y, rr, rr * .9, 8, .12))}" fill="#c25a52" stroke="#f1e4dc" stroke-width="5"/>`).join(''));
    s += hot('fibre', fas.filter(f => f[2]).map(([x, y, rr]) => scatter(Math.round(rr * rr / 50), x, y, rr * .82, rr * .74, (px, py) => `<circle cx="${f1(px)}" cy="${f1(py)}" r="5.6" fill="#b4473f" stroke="#e8c4bc" stroke-width="1"/>`)).join(''));
    s += hot('vessels', [[cx - 20, cy - 40],[cx + 36, cy + 34],[cx - 56, cy + 70]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="7" fill="#d9434b"/><circle cx="${x + 12}" cy="${y + 2}" r="8" fill="#4f70cc"/><circle cx="${x + 4}" cy="${y + 12}" r="4" fill="#f2cf5b"/>`).join(''));
    s += hot('epix', `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#efe2d8" stroke-width="8"/>`);
    s += `<circle cx="${cx}" cy="${cy}" r="${r + 5}" fill="none" stroke="var(--fg)" stroke-width="1.5" pointer-events="none"/>` + title(cx, cy - r - 18, 'Cross-section (enlarged)');
    return s;
  },
  flows:[{d:'M300 40 C300 100 320 160 330 196 C350 230 380 250 400 266', n:4, r:4, c:'#ffe27a', speed:.06, glow:true}],
  parts:[
    ['belly','Muscle belly','The fleshy part, made of ≈ 250 000 fibres in the biceps. It flexes the elbow and turns the palm up (supination).',{lab:[100,140],at:[240,220]}],
    ['ptendon','Tendons of origin','Long head from above the shoulder socket (supraglenoid tubercle), short head from the coracoid process. Tendons are dense parallel collagen that transmits force to bone.',{lab:[100,250],at:[60,212]}],
    ['dtendon','Tendon of insertion','Attaches to the radius. A sudden heavy load can rupture it ("Popeye" bulge if the long head goes).',{lab:[640,460],at:[640,346]}],
    ['apon','Bicipital aponeurosis','Flat sheet from the tendon into the forearm fascia, protecting the brachial artery beneath it.',{lab:[640,520],at:[596,380]}],
    ['humerus','Humerus','The biceps crosses it without attaching, acting across two joints (shoulder and elbow).',{lab:[100,420],at:[120,378]}],
    ['nerve','Motor nerve','The musculocutaneous nerve branches into motor axons. Each motor neuron and the fibres it supplies form a motor unit: a few fibres for fine control (eye muscles), up to 2000 for power (thigh).',{lab:[200,40],at:[300,60]}],
    ['art','Muscle artery','Blood flow can rise 20-fold during exercise.',{lab:[480,40],at:[362,60]}],
    ['epi','Epimysium','Dense connective tissue around the whole muscle, continuous with the tendon.',{lab:[100,340],at:[200,320]}],
    ['epix','Epimysium (section)','',{lab:[960,120],at:[900,186]}],
    ['fascicle','Fascicles & perimysium','Bundles of fibres wrapped in perimysium, which carries the larger vessels and nerves. Fascicles are what you see as the "grain" of meat.',{lab:[960,250],at:[900,250]}],
    ['fibre','Muscle fibres','Each fibre is one huge cell, ≈ 50–100 µm wide and up to many cm long, with hundreds of nuclei. Each is wrapped in endomysium with its own capillaries. Zoom into one.',{lab:[960,380],at:[880,350],next:'st:sarcomere'}],
    ['vessels','Neurovascular bundles','Arteries, veins and nerves run in the perimysium between fascicles.',{lab:[960,480],at:[840,336]}],
  ],
  tour:[
    {text:'The biceps runs from two tendons at the shoulder to one tendon at the elbow. When it shortens, it bends the elbow.', focus:['belly','ptendon','dtendon']},
    {text:'A motor nerve enters the belly and branches. Each motor neuron controls a group of fibres called a motor unit.', focus:['nerve']},
    {text:'Cut across, the muscle is a bundle of bundles. The whole muscle is wrapped in epimysium.', focus:['epix']},
    {text:'Inside are fascicles, each wrapped in perimysium, and inside each fascicle are the muscle fibres.', focus:['fascicle','fibre']},
    {text:'Each fibre is a single giant cell. Zoom into one to see the striped machinery that makes it contract.', focus:['fibre']},
  ],
};
S.muscle.parts.find(p => p[0] === 'epix')[2] = 'Outer sheath of the whole muscle. Inside it, perimysium wraps each fascicle and endomysium wraps each fibre; all three merge into the tendon. If pressure builds inside a closed compartment (compartment syndrome), the muscle can die.';

// ---------------------------------------------------------------- SARCOMERE
// animated: the sarcomere shortens and lengthens with the shared speed control
const SM = {cx:500, thick:160, thin:230, rest:300, short:50, rows:[[452,'k'],[476,'n'],[500,'k'],[524,'n'],[548,'k'],[572,'n'],[596,'k']]};
S.sarcomere = {
  light:true, title:'Muscle fibre & sarcomere', kicker:'Level 3 · Tissue', sub:'A fibre is packed with myofibrils made of repeating sarcomeres. Ca²⁺ released from the SR lets myosin pull actin toward the centre, so every sarcomere shortens a little and the whole muscle shortens a lot.',
  fig:'One muscle fibre cut open (top) and a single sarcomere enlarged and contracting (bottom)', organ:'muscle',
  draw(){
    K.seed(387);
    const X0 = 150, X1 = 850;
    let s = `<rect width="1000" height="640" fill="#f6efe2"/><defs><pattern id="striate" width="60" height="40" patternUnits="userSpaceOnUse" x="${X0}"><rect width="60" height="40" fill="#f2c9c3"/><rect x="13" width="34" height="40" fill="#b9504e"/><rect x="25" width="10" height="40" fill="#cf7470"/><rect x="29.4" width="1.2" height="40" fill="#8e3434"/><rect width="1.6" height="40" fill="#6a2a2a"/></pattern></defs>`;
    // fibre cylinder cut open
    s += hot('sarcolemma', `<rect x="${X0 - 6}" y="44" width="${X1 - X0 + 12}" height="300" rx="40" fill="#f8e6df" stroke="#a65b58" stroke-width="3"/>`);
    s += hot('nucleus', [[230,52],[470,50],[700,54]].map(([x, y]) => `<ellipse cx="${x}" cy="${y + 8}" rx="40" ry="9" fill="#6a58ae" stroke="#3f2f86"/>`).join(''));
    s += hot('satellite', `<path d="M560 40 C580 22 640 22 660 40 Z" fill="#e4d6ee" stroke="#8a7ab8" stroke-width="1.5"/><ellipse cx="610" cy="33" rx="18" ry="5" fill="#3f2f86"/>`);
    const fib = [80, 136, 192, 248];
    s += hot('myofibril', fib.map(y => `<rect x="${X0 + 10}" y="${y}" width="${X1 - X0 - 20}" height="40" rx="8" fill="url(#striate)"/>`).join(''));
    // SR network and T-tubules with terminal cisternae (triads) at each A–I junction
    let sr = '', tt = '', mi = '';
    for (let x = X0 + 10; x < X1 - 20; x += 60) [x + 13, x + 47].forEach(tx => { tt += `<line x1="${tx}" y1="58" x2="${tx}" y2="300" stroke="#3f2f86" stroke-width="2.4"/>`; fib.forEach(y => sr += `<rect x="${tx - 5}" y="${y + 40}" width="3.6" height="16" rx="1.8" fill="#6aa8d8"/><rect x="${tx + 1.4}" y="${y + 40}" width="3.6" height="16" rx="1.8" fill="#6aa8d8"/><path d="M${tx + 5} ${y + 46} H${tx + 30} M${tx + 5} ${y + 50} H${tx + 30}" stroke="#a9cce8" stroke-width="1.4"/>`); });
    fib.forEach((y, i) => { for (let k = 0; k < 6; k++) mi += `<ellipse cx="${f1(X0 + 60 + k * 120 + (i % 2) * 50)}" cy="${y + 48}" rx="15" ry="4.4" fill="#e59a72" stroke="#c4724c"/>`; });
    s += hot('sr', sr) + hot('ttubule', tt) + hot('mito', mi);
    s += `<path d="M${X0 + 10 + 60 * 5} 288 L${SM.cx - SM.rest} 430 M${X0 + 10 + 60 * 6} 288 L${SM.cx + SM.rest} 430" stroke="var(--muted)" stroke-width="1.3" stroke-dasharray="4 3" pointer-events="none"/><rect x="${X0 + 10 + 60 * 5}" y="248" width="60" height="40" fill="none" stroke="var(--fg)" stroke-width="2" pointer-events="none"/>`;
    // enlarged sarcomere: groups moved by anim()
    const {cx, thick, thin, rest, rows} = SM;
    let thk = '', mh = '';
    rows.filter(r => r[1] === 'k').forEach(([y]) => { thk += `<rect x="${cx - thick}" y="${y - 4}" width="${thick * 2}" height="8" rx="4" fill="#7d5aa8"/>`; for (let x = cx - thick + 8; x < cx + thick - 6; x += 14){ if (Math.abs(x - cx) < 22) continue; const d = x < cx ? -1 : 1; mh += `<g class="smh" data-x="${x}" data-y="${y}" data-d="${d}"><line x1="${x}" y1="${y - 4}" x2="${x + 6 * d}" y2="${y - 13}" stroke="#a37dd0" stroke-width="3" stroke-linecap="round"/><line x1="${x}" y1="${y + 4}" x2="${x + 6 * d}" y2="${y + 13}" stroke="#a37dd0" stroke-width="3" stroke-linecap="round"/></g>`; } });
    s += hot('myosin', thk + mh);
    s += hot('mline', `<rect x="${cx - 2}" y="436" width="4" height="176" fill="#4a2f7a"/>`);
    const thinRows = rows.filter(r => r[1] === 'n');
    const actin = side => thinRows.map(([y]) => `<rect x="${side < 0 ? 0 : -thin}" y="${y - 2.5}" width="${thin}" height="5" rx="2.5" fill="#e8846e"/>` + Array.from({length:Math.floor(thin / 9)}, (_, k) => `<circle cx="${(side < 0 ? 4 : -thin + 4) + k * 9}" cy="${y + (k % 2 ? 2 : -2)}" r="3" fill="#d4664e"/>`).join('')).join('');
    s += hot('actin', `<g class="sThinL" transform="translate(${cx - rest} 0)">${actin(-1)}</g><g class="sThinR" transform="translate(${cx + rest} 0)">${actin(1)}</g>`);
    s += hot('zdisc', `<g class="sZL" transform="translate(${cx - rest} 0)"><path d="M0 430 l-6 12 l6 12 l-6 12 l6 12 l-6 12 l6 12 l-6 12 l6 12 l-6 12 l6 12 l-6 12 l6 12 l-6 12 l6 12" stroke="#3a2a2a" stroke-width="5" fill="none"/></g><g class="sZR" transform="translate(${cx + rest} 0)"><path d="M0 430 l6 12 l-6 12 l6 12 l-6 12 l6 12 l-6 12 l6 12 l-6 12 l6 12 l-6 12 l6 12 l-6 12 l6 12 l-6 12" stroke="#3a2a2a" stroke-width="5" fill="none"/></g>`);
    s += hot('titin', `<path class="sTitL" d="" stroke="#6aa58a" stroke-width="2" fill="none"/><path class="sTitR" d="" stroke="#6aa58a" stroke-width="2" fill="none"/>`);
    // band bars that follow the contraction
    s += hot('aband', `<rect x="${cx - thick}" y="614" width="${thick * 2}" height="6" fill="#7d5aa8"/><text x="${cx}" y="634" text-anchor="middle" class="lbl-m">A band (constant length)</text>`);
    s += hot('iband', `<rect class="sIL" y="410" height="8" fill="#e8846e"/><rect class="sIR" y="410" height="8" fill="#e8846e"/>`);
    s += hot('hzone', `<rect class="sH" y="410" height="8" fill="#b9a6dc"/>`);
    s += `<text class="sCa lbl-m" x="${cx}" y="398" text-anchor="middle" pointer-events="none" fill="#b8860b">Ca²⁺ high → contracting</text>`;
    return s;
  },
  anim(g, t){
    const {cx, thick, thin, rest, short} = SM;
    const ph = (t % 2.4) / 2.4, ease = x => x * x * (3 - 2 * x);
    const c = ph < .45 ? ease(ph / .45) : ph < .55 ? 1 : 1 - ease((ph - .55) / .45);
    const L = rest - short * c, zl = cx - L, zr = cx + L;
    const set = (sel, fn) => g.querySelectorAll(sel).forEach(fn);
    set('.sZL,.sThinL', e => e.setAttribute('transform', `translate(${f1(zl)} 0)`));
    set('.sZR,.sThinR', e => e.setAttribute('transform', `translate(${f1(zr)} 0)`));
    const zig = (x0, x1) => { let d = `M${f1(x0)} 440`; const n = 8; for (let i = 1; i <= n; i++) d += ` L${f1(x0 + (x1 - x0) * i / n)} ${i % 2 ? 432 : 448}`; return d; };
    set('.sTitL', e => e.setAttribute('d', zig(zl, cx - thick)));
    set('.sTitR', e => e.setAttribute('d', zig(cx + thick, zr)));
    set('.sIL', e => { e.setAttribute('x', f1(zl)); e.setAttribute('width', f1(cx - thick - zl)); });
    set('.sIR', e => { e.setAttribute('x', f1(cx + thick)); e.setAttribute('width', f1(zr - cx - thick)); });
    set('.sH', e => { const a = zl + thin, b = zr - thin; e.setAttribute('x', f1(a)); e.setAttribute('width', f1(Math.max(0, b - a))); });
    // myosin heads flick during the power stroke while Ca²⁺ is high
    const flick = c > .02 && c < .98 ? Math.sin(t * 40) > 0 : false;
    set('.smh', e => e.setAttribute('transform', flick ? `rotate(${e.dataset.d * 18} ${e.dataset.x} ${e.dataset.y})` : ''));
    set('.sCa', e => { e.setAttribute('opacity', (ph < .55 ? 1 : .35).toFixed(2)); e.textContent = ph < .55 ? 'Ca²⁺ high → cross-bridges cycle → shortening' : 'Ca²⁺ pumped back into SR → relaxing'; });
  },
  flows:[],
  parts:[
    ['sarcolemma','Sarcolemma','The fibre’s plasma membrane. An action potential from the neuromuscular junction spreads along it and dives into the T-tubules. Zoom in to see the channels involved.',{lab:[90,100],at:[146,120],next:'cell:skm'}],
    ['nucleus','Peripheral nuclei','Hundreds of nuclei sit just under the membrane. A fibre forms by fusion of many myoblasts.',{lab:[90,40],at:[192,58]}],
    ['satellite','Satellite cell','Muscle stem cell under the basal lamina. It wakes up after injury or training to repair and enlarge fibres.',{lab:[760,20],at:[660,30]}],
    ['myofibril','Myofibrils','Rods of contractile protein, ≈ 1 µm wide, filling the fibre. Their aligned bands make the fibre look striped.',{lab:[910,100],at:[840,100]}],
    ['ttubule','T-tubules','Inward tubes of sarcolemma at every A–I band junction, carrying the action potential deep into the fibre within milliseconds.',{lab:[910,160],at:[833,160],next:'cell:skm'}],
    ['sr','Sarcoplasmic reticulum','A Ca²⁺ store wrapped around each myofibril. Its terminal cisternae flank each T-tubule (a triad), where voltage sensors in the T-tubule are coupled to Ca²⁺-release channels.',{lab:[910,220],at:[815,234],next:'cell:skm'}],
    ['mito','Mitochondria','Lie between myofibrils. Slow-twitch (type I) fibres have many and are red with myoglobin; fast-twitch (type IIx) fibres have few and rely on glycolysis.',{lab:[910,300],at:[810,296]}],
    ['zdisc','Z disc','Ends of each sarcomere, where thin filaments are anchored. Sarcomere length at rest is ≈ 2.2 µm.',{lab:[100,520],at:[194,520]}],
    ['actin','Thin filaments (actin)','Actin with tropomyosin and troponin. At rest tropomyosin covers myosin-binding sites; Ca²⁺ binding to troponin C moves it aside.',{lab:[100,580],at:[260,572]}],
    ['myosin','Thick filaments (myosin)','Myosin II heads bind actin, release ADP and Pi, and pull (the power stroke), then let go when ATP binds. No ATP means heads cannot release: rigor mortis.',{lab:[900,560],at:[630,548]}],
    ['titin','Titin','A giant spring protein running from the Z disc to the M line. It sets passive stiffness and keeps myosin centred. TTN mutations are a common cause of dilated cardiomyopathy.',{lab:[100,450],at:[250,440]}],
    ['mline','M line','Centre of the sarcomere, where thick filaments are cross-linked.',{lab:[900,620],at:[502,606]}],
    ['aband','A band','Length of the thick filaments, ≈ 1.6 µm. It does not change during contraction.',{lab:[300,622],at:[350,617]}],
    ['iband','I band','Thin filaments only. Shortens during contraction as filaments slide.',{lab:[100,410],at:[230,414]}],
    ['hzone','H zone','Thick filaments only. Almost disappears at full contraction. Filaments slide; neither changes length (the sliding filament theory).',{lab:[900,410],at:[500,414]}],
  ],
  tour:[
    {text:'A muscle fibre is one long cell filled with myofibrils. Their repeating light and dark bands make skeletal muscle look striped.', focus:['myofibril']},
    {text:'T-tubules carry the electrical signal deep into the fibre. Beside each one, the sarcoplasmic reticulum stores calcium.', focus:['ttubule','sr']},
    {text:'Below is one sarcomere, the basic unit of contraction, between two Z discs. Thin actin filaments are anchored to the Z discs; thick myosin filaments sit in the middle.', focus:['zdisc','actin','myosin']},
    {text:'When calcium is released, myosin heads grab actin and pull it toward the centre. Watch the Z discs move in while the A band stays the same length. Slow the speed down to see it clearly.', focus:['myosin','aband']},
    {text:'When calcium is pumped back, the muscle relaxes. Zoom into the membrane to see the channels that start it all.', focus:['sarcolemma']},
  ],
};

// ---------------------------------------------------------------- SKIN
S.skin = {
  clip:true, title:'Skin', kicker:'Level 2 · Organ', sub:'The largest organ: a waterproof, self-renewing barrier with its own glands, hairs, sense organs and blood vessels that control body heat.',
  fig:'A block of hairy skin from the surface (top) to the subcutaneous fat (bottom)', organ:'skin',
  draw(){
    K.seed(401);
    const surf = x => 90 + Math.sin(x / 70) * 6 + Math.sin(x / 23) * 2;
    let top = ''; for (let x = 0; x <= 1000; x += 10) top += `${x ? 'L' : 'M'}${x} ${f1(surf(x))} `;
    const pap = x => 128 + Math.sin(x / 16) * 9;
    const bmPts = []; for (let x = 0; x <= 1000; x += 4) bmPts.push([x, pap(x)]);
    const bm = bmPts.map(([x, y]) => `L${x} ${f1(y)}`).join(' '), bmRev = bmPts.slice().reverse().map(([x, y]) => `L${x} ${f1(y)}`).join(' ');
    let s = `<defs>${lin('epG',[[0,'#d79b7a'],[1,'#eab9a0']],0,0,0,1)}${lin('deG',[[0,'#f2cfc0'],[1,'#e8b8a8']],0,0,0,1)}</defs>`;
    s += hot('hypo', `<rect x="0" y="470" width="1000" height="170" fill="#f0d08a"/>` + rscatter(26, 0, 470, 1000, 170, (x, y) => `<path d="${smooth(ring(x, y, 40, 26, 8, .2))}" fill="#f6dc9a" stroke="#d4b25e" stroke-width="2"/>`));
    s += hot('reticular', `<rect x="0" y="220" width="1000" height="250" fill="url(#deG)"/>` + Array.from({length:60}, () => `<path d="M${f1(rnd() * 1000)} ${f1(230 + rnd() * 230)} q30 ${f1(-10 + rnd() * 20)} 60 0" stroke="#d99c8c" stroke-width="3" fill="none" opacity=".6"/>`).join(''));
    s += hot('papillary', `<path d="M0 128 ${bm} L1000 220 L0 220 Z" fill="#f6dccf"/>`);
    s += hot('epidermis', `<path d="${top} ${bmRev} Z" fill="url(#epG)"/><path d="${top}" stroke="#b97e60" stroke-width="2.5" fill="none"/>`);
    // vessels: superficial and deep plexus with capillary loops into papillae
    s += hot('vessels', `<path d="M0 214 C300 206 700 222 1000 212" stroke="#c0392b" stroke-width="5" fill="none"/><path d="M0 462 C300 452 700 470 1000 458" stroke="#c0392b" stroke-width="7" fill="none"/><path d="M0 224 C300 216 700 232 1000 222" stroke="#4f70cc" stroke-width="5" fill="none"/>` + Array.from({length:20}, (_, i) => { const x = 8 + i * 50.2 + 4; return `<path d="M${f1(x - 3)} 212 C${f1(x - 6)} 180 ${f1(x - 4)} 150 ${f1(x - 2)} ${f1(pap(x) + 6)} Q${f1(x + 1)} ${f1(pap(x) + 1)} ${f1(x + 4)} ${f1(pap(x) + 6)} C${f1(x + 6)} 150 ${f1(x + 2)} 190 ${f1(x + 3)} 222" stroke="#d9434b" stroke-width="1.6" fill="none" opacity=".75"/>`; }).join(''));
    // hair follicle with sebaceous gland and arrector pili
    const hx = 260;
    s += hot('follicle', `<path d="M${hx - 26} 120 C${hx - 40} 260 ${hx - 10} 400 ${hx + 36} 470 L${hx + 72} 466 C${hx + 30} 400 ${hx} 260 ${hx + 6} 120 Z" fill="#e2b496" stroke="#a87458" stroke-width="2"/><ellipse cx="${hx + 54}" cy="474" rx="30" ry="22" fill="#c98a6a" stroke="#8a5a3a" stroke-width="2"/><ellipse cx="${hx + 54}" cy="482" rx="12" ry="9" fill="#f2c7cc"/>`);
    s += hot('hair', `<path d="M${hx - 10} 40 C${hx - 12} 80 ${hx - 12} 100 ${hx - 10} 120 C${hx - 14} 260 ${hx + 10} 400 ${hx + 50} 460" stroke="#4a3022" stroke-width="9" fill="none" stroke-linecap="round"/>`);
    s += hot('sebaceous', `<path d="${smooth(ring(hx + 44, 216, 34, 26, 9, .25))}" fill="#f4e2b0" stroke="#c9a85e" stroke-width="2"/>` + scatter(10, hx + 44, 216, 26, 18, (x, y) => `<circle cx="${f1(x)}" cy="${f1(y)}" r="5" fill="#fff5d8" stroke="#d9c08a"/>`));
    s += hot('arrector', `<path d="M${hx + 8} 300 C${hx + 70} 260 ${hx + 110} 200 ${hx + 130} 150" stroke="#b9473f" stroke-width="8" fill="none" stroke-linecap="round"/>`);
    // eccrine sweat gland: coil in deep dermis, duct spiralling to a pore
    const sx = 560;
    s += hot('sweat', `<path d="M${sx} 90 C${sx + 14} 110 ${sx - 14} 126 ${sx} 146 C${sx + 10} 200 ${sx - 10} 300 ${sx + 4} 400" stroke="#9cb4d8" stroke-width="7" fill="none"/>` + [[-14,412,22,12,-20],[10,420,24,13,25],[-6,432,20,11,60],[14,440,18,10,-35],[-12,446,16,9,10]].map(([dx, y, rx, ry, a]) => `<ellipse cx="${sx + dx}" cy="${y}" rx="${rx}" ry="${ry}" transform="rotate(${a} ${sx + dx} ${y})" fill="none" stroke="#7d96c4" stroke-width="7"/>`).join('') + `<circle cx="${sx}" cy="88" r="5" fill="#4a3a3a"/>`);
    // sensory receptors
    s += hot('meissner', [[700,140],[830,138]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="7" ry="13" fill="#f2cf5b" stroke="#b4891d" stroke-width="1.5"/><path d="M${x - 5} ${y - 6} h10 M${x - 5} ${y} h10 M${x - 5} ${y + 6} h10" stroke="#b4891d" stroke-width="1"/>`).join(''));
    s += hot('pacinian', `<g>${[26, 20, 14, 8].map(r => `<ellipse cx="780" cy="540" rx="${r * 1.5}" ry="${r}" fill="${r === 8 ? '#f2cf5b' : '#f6ead0'}" stroke="#c9a85e" stroke-width="1.5"/>`).join('')}</g>`);
    s += hot('freenerve', `<path d="M920 460 C910 360 900 260 900 180 M900 180 L888 140 M900 180 L912 136 M900 180 L900 130" stroke="#e9b93a" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M780 560 C820 600 880 620 1000 620" stroke="#e9b93a" stroke-width="4" fill="none"/>`);
    return s;
  },
  flows:[
    {d:'M0 214 C300 206 700 222 1000 212', n:8, r:3.5, c:'#ff8a8a', speed:.03},
    {d:'M560 440 C564 400 556 300 560 146 C546 126 574 110 560 90', n:4, r:4, c:'#8fd0f5', speed:.025},
  ],
  parts:[
    ['epidermis','Epidermis','Stratified, keratinised epithelium, 0.1 mm thick (≈ 1.5 mm on the soles). It has no blood vessels and renews itself every ≈ 4 weeks. Zoom in to see its layers.',{lab:[100,40],at:[120,94],next:'st:epidermis'}],
    ['papillary','Papillary dermis','Loose connective tissue in finger-like papillae that interlock with the epidermis, resisting shear. Fingerprints are the surface pattern of these ridges.',{lab:[100,170],at:[140,170]}],
    ['reticular','Reticular dermis','Dense irregular collagen and elastic fibres that give skin its strength. Stretch marks are tears here; ageing and sun damage break down its elastin.',{lab:[100,330],at:[150,330]}],
    ['hypo','Subcutaneous fat (hypodermis)','Fat lobules for insulation, energy storage and padding. Not strictly part of the skin.',{lab:[100,560],at:[150,560]}],
    ['vessels','Dermal vascular plexuses','A superficial and a deep plexus joined by vessels, with capillary loops into each papilla. Skin blood flow can vary 100-fold to dump or save heat.',{lab:[900,246],at:[860,216]}],
    ['hair','Hair','Dead keratin made by the hair bulb. Scalp hairs grow ≈ 1 cm a month for several years.',{lab:[100,110],at:[250,60]}],
    ['follicle','Hair follicle & bulb','An ingrowth of epidermis. Stem cells in the bulge regrow the hair and help heal wounds; the bulb wraps around a vascular dermal papilla.',{lab:[100,420],at:[280,400]}],
    ['sebaceous','Sebaceous gland','Releases oily sebum into the follicle by holocrine secretion (the whole cell breaks down). Androgens enlarge it; a blocked gland is the start of acne.',{lab:[460,246],at:[336,222]}],
    ['arrector','Arrector pili muscle','Smooth muscle under sympathetic control. It pulls the hair upright (goosebumps) and squeezes the sebaceous gland.',{lab:[460,186],at:[370,186]}],
    ['sweat','Eccrine sweat gland','≈ 3 million glands secrete up to 1–2 L of sweat an hour in heat. The coil makes a plasma-like fluid; the duct reabsorbs NaCl so sweat is dilute. Zoom into a duct cell.',{lab:[680,330],at:[574,330],next:'cell:sweatduct'}],
    ['meissner','Meissner’s corpuscles','Touch receptors in the dermal papillae, plentiful in fingertips and lips. They sense light, changing touch.',{lab:[900,100],at:[830,128]}],
    ['pacinian','Pacinian corpuscle','Onion-like layers around a nerve ending deep in the skin. Senses vibration and deep pressure.',{lab:[900,540],at:[820,540]}],
    ['freenerve','Free nerve endings','Bare endings in the epidermis and dermis for pain, temperature and itch.',{lab:[900,372],at:[906,340]}],
  ],
  tour:[
    {text:'Skin has three layers: the thin epidermis on top, the tough dermis beneath, and a layer of fat underneath.', focus:['epidermis','reticular','hypo']},
    {text:'The epidermis has no blood vessels. It is fed by capillary loops in the dermal papillae that dovetail with it.', focus:['papillary','vessels']},
    {text:'Hair follicles dip deep into the dermis. Each has a sebaceous gland and a small muscle that raises the hair.', focus:['follicle','sebaceous','arrector']},
    {text:'Sweat glands coil in the deep dermis. When we overheat, sweat evaporates from the surface and cools the blood flowing through the skin.', focus:['sweat','vessels']},
    {text:'Different receptors sense light touch, vibration, pain and temperature. Zoom into the epidermis to see how it renews itself.', focus:['meissner','pacinian','freenerve']},
  ],
};

// ---------------------------------------------------------------- EPIDERMIS
S.epidermis = {
  light:true, title:'Epidermis', kicker:'Level 3 · Tissue', sub:'Keratinocytes are born in the basal layer, move up, fill with keratin, die, and are shed as flat scales about four weeks later. The dead top layer, glued by lipids, is the real barrier.',
  fig:'Thick skin epidermis in section, from the dermal papillae (bottom) to the cornified surface (top)', organ:'skin',
  draw(){
    K.seed(407);
    let s = `<rect width="1000" height="640" fill="#f6efe2"/>`;
    const bm = x => 520 + Math.sin(x / 80 * Math.PI) * 34;
    const bpts = []; for (let x = 0; x <= 1000; x += 5) bpts.push([x, bm(x)]);
    const bmp = bpts.map(([x, y], i) => `${i ? 'L' : 'M'}${x} ${f1(y)}`).join(' '), bmpRev = bpts.slice().reverse().map(([x, y]) => `L${x} ${f1(y - 26)}`).join(' ');
    s += hot('papilla', `<path d="${bmp} L1000 640 L0 640 Z" fill="#f4d8cc"/>` + Array.from({length:6}, (_, i) => { const x = 80 + i * 160; return `<path d="M${x - 8} 640 L${x - 8} ${f1(bm(x) + 22)} Q${x} ${f1(bm(x) + 8)} ${x + 8} ${f1(bm(x) + 22)} L${x + 8} 640" stroke="#d9434b" stroke-width="5" fill="none"/>`; }).join('') + Array.from({length:30}, () => `<path d="M${f1(rnd() * 1000)} ${f1(580 + rnd() * 50)} q20 -6 40 0" stroke="#e0b8a8" stroke-width="1.5" fill="none"/>`).join(''));
    // stratum corneum: flat anucleate scales, peeling at the top
    s += hot('corneum', `<rect x="0" y="0" width="1000" height="130" fill="#f3d9c8"/>` + Array.from({length:12}, (_, r) => Array.from({length:9}, (_, k) => `<rect x="${f1(k * 118 + (r % 2) * 58 - 20 + (r === 0 ? rnd() * 10 : 0))}" y="${f1(8 + r * 10 - (r === 0 ? 4 : 0))}" width="110" height="7" rx="3.5" fill="#f0c7b0" stroke="#d6a48a" stroke-width=".8" ${r === 0 ? `transform="rotate(${f1(-3 + rnd() * 6)} ${k * 118} 8)"` : ''}/>`).join('')).join(''));
    s += hot('lucidum', `<rect x="0" y="130" width="1000" height="20" fill="#fbecdf"/>`);
    // stratum granulosum: flattened cells with dark keratohyalin granules
    let g = '';
    for (let r = 0; r < 3; r++) for (let x = -20 + r * 30; x < 1020; x += 72) g += `<ellipse cx="${x}" cy="${162 + r * 18}" rx="36" ry="9" fill="#efc6c6" stroke="#c99a9a" stroke-width=".8"/><ellipse cx="${x}" cy="${162 + r * 18}" rx="8" ry="3.4" fill="#5b4a9e"/>` + Array.from({length:7}, () => `<circle cx="${f1(x - 26 + rnd() * 52)}" cy="${f1(162 + r * 18 - 4 + rnd() * 8)}" r="1.7" fill="#3a2a5a"/>`).join('');
    s += hot('granulosum', `<rect x="0" y="150" width="1000" height="56" fill="#f2d6d0"/>` + g);
    // stratum spinosum: polygonal cells joined by spiny desmosomes
    g = '';
    for (let y = 222; y < 460; y += 34) for (let x = ((y / 34) % 2) * 20 - 10; x < 1020; x += 40){ if (y > bm(x) - 40) continue; g += `<path d="${smooth(ring(x, y, 18, 15, 6, .1))}" fill="#f2c9cf" stroke="#c99aa8" stroke-width="1"/><circle cx="${x}" cy="${y}" r="5" fill="#5b4a9e"/>` + Array.from({length:6}, (_, k) => { const a = k / 6 * Math.PI * 2; return `<line x1="${f1(x + Math.cos(a) * 15)}" y1="${f1(y + Math.sin(a) * 13)}" x2="${f1(x + Math.cos(a) * 20)}" y2="${f1(y + Math.sin(a) * 17)}" stroke="#a87a8a" stroke-width="1.4"/>`; }).join(''); }
    s += hot('spinosum', `<path d="M0 206 L1000 206 ${bmpRev} Z" fill="#f4dde0"/>` + g);
    // stratum basale: one row of columnar stem cells on the basement membrane, with melanin caps
    g = '';
    for (let x = 6; x < 1000; x += 18){ const y = bm(x); g += `<rect x="${x - 8}" y="${f1(y - 30)}" width="16" height="28" rx="4" fill="#e8b9c6" stroke="#b98a9a" stroke-width=".8"/><ellipse cx="${x}" cy="${f1(y - 14)}" rx="5" ry="8" fill="#3f2f86"/><path d="M${x - 5} ${f1(y - 23)} q5 -4 10 0" stroke="#5a3a1e" stroke-width="3" fill="none"/>`; }
    s += hot('basale', g);
    s += hot('bm', `<path d="${bmp}" stroke="#9a5a6a" stroke-width="3" fill="none"/>`);
    s += hot('melanocyte', [[240,bm(240) - 18],[700,bm(700) - 18]].map(([x, y]) => `<path d="M${x} ${y} C${x - 40} ${y - 30} ${x - 70} ${y - 60} ${x - 90} ${y - 70} M${x} ${y} C${x + 30} ${y - 40} ${x + 60} ${y - 70} ${x + 80} ${y - 90} M${x} ${y} C${x} ${y - 40} ${x + 6} ${y - 80} ${x + 4} ${y - 110}" stroke="#6a4a2a" stroke-width="4" fill="none" stroke-linecap="round"/><ellipse cx="${x}" cy="${y}" rx="14" ry="12" fill="#c9a37a" stroke="#6a4a2a"/><circle cx="${x}" cy="${y}" r="5" fill="#3f2f86"/>` + Array.from({length:8}, () => `<circle cx="${f1(x - 60 + rnd() * 120)}" cy="${f1(y - 90 + rnd() * 70)}" r="2" fill="#5a3a1e"/>`).join('')).join(''));
    s += hot('langerhans', [[420,300],[860,340]].map(([x, y]) => `<path d="M${x} ${y} l-30 -18 M${x} ${y} l28 -22 M${x} ${y} l26 20 M${x} ${y} l-22 26 M${x} ${y} l2 -34" stroke="#4f8f6a" stroke-width="3.5" stroke-linecap="round" fill="none"/><circle cx="${x}" cy="${y}" r="9" fill="#2f6f4a"/>`).join(''));
    s += hot('merkel', `<ellipse cx="540" cy="${f1(bm(540) - 14)}" rx="10" ry="9" fill="#f2f0d8" stroke="#9a9a6a" stroke-width="1.5"/><path d="M540 ${f1(bm(540) - 4)} C536 ${f1(bm(540) + 30)} 530 600 534 640" stroke="#e9b93a" stroke-width="3" fill="none"/><path d="M528 ${f1(bm(540) - 6)} q12 10 24 0" stroke="#e9b93a" stroke-width="3" fill="none"/>`);
    return s;
  },
  flows:[{d:'M120 540 L120 470 L118 380 L122 280 L120 190 L120 140 L120 60 L130 6', n:7, r:5, c:'#c99a7a', speed:.008}],
  parts:[
    ['corneum','Stratum corneum','15–30 layers (hundreds on the soles) of flat dead cells (corneocytes) filled with keratin and glued by ceramide lipids, like bricks and mortar. It is the main water barrier and is shed as invisible scales. Filaggrin loss weakens it (eczema).',{lab:[860,40],at:[780,60]}],
    ['lucidum','Stratum lucidum','A thin clear layer seen only in the thick skin of palms and soles.',{lab:[860,140],at:[780,140]}],
    ['granulosum','Stratum granulosum','Cells flatten, fill with keratohyalin granules (filaggrin) and release lipid from lamellar bodies. Tight junctions here seal the skin. Then their nuclei break down and they die.',{lab:[860,178],at:[800,180]}],
    ['spinosum','Stratum spinosum','Several layers of cells joined by desmosomes, which look like spines on a slide. Antibodies against desmosome proteins (desmoglein) split this layer in pemphigus vulgaris.',{lab:[860,280],at:[800,280]}],
    ['basale','Stratum basale','A single row of dividing stem cells. Melanin is passed to them and sits as a cap over the nucleus, shielding DNA from UV light. Too-fast division here is psoriasis.',{lab:[100,430],at:[150,(520 + Math.sin(150 / 80 * Math.PI) * 34 - 28)]}],
    ['bm','Basement membrane','Anchors the epidermis to the dermis (hemidesmosomes, type XVII and VII collagen). Defects cause blistering diseases such as bullous pemphigoid and epidermolysis bullosa.',{lab:[100,560],at:[60,(520 + Math.sin(60 / 80 * Math.PI) * 34)]}],
    ['melanocyte','Melanocytes','Neural-crest cells in the basal layer that make melanin and pass it through their branches to ≈ 36 keratinocytes each. Everyone has a similar number; skin colour depends on how much and which melanin they make. Their cancer is melanoma.',{lab:[100,360],at:[176,(520 + Math.sin(240 / 80 * Math.PI) * 34 - 70)]}],
    ['langerhans','Langerhans cells','Dendritic immune cells in the spinosum that catch antigens and carry them to lymph nodes (as in contact dermatitis).',{lab:[100,280],at:[390,282]}],
    ['merkel','Merkel cell','Touch receptor cell in the basal layer, contacting a sensory nerve disc. Important for fine texture and shape.',{lab:[860,470],at:[550,(520 + Math.sin(540 / 80 * Math.PI) * 34 - 14)]}],
    ['papilla','Dermal papillae & capillaries','The epidermis has no vessels; it is fed by diffusion from capillary loops in the papillae.',{lab:[860,600],at:[880,600]}],
  ],
  tour:[
    {text:'New keratinocytes are born in the basal layer. Melanin from melanocytes sits on top of their nuclei like a parasol against UV light.', focus:['basale','melanocyte']},
    {text:'As cells move up, they are held together by desmosomes, which look like tiny spines.', focus:['spinosum']},
    {text:'Higher up, they flatten, fill with granules and release lipids. Then they die on purpose.', focus:['granulosum']},
    {text:'The top layer is dead flat cells glued by lipids, like bricks and mortar. This is what keeps water in and microbes out.', focus:['corneum']},
    {text:'The journey from the basal layer to being shed takes about four weeks. Immune Langerhans cells patrol in between.', focus:['langerhans']},
  ],
};

// ---------------------------------------------------------------- BLOOD VESSELS
S.vessels = {
  title:'Blood vessels', kicker:'Level 2 · Organ system', sub:'One continuous circuit from the aorta to the venae cavae. Wall structure matches each job: elastic arteries damp the pulse, arterioles set resistance, capillaries exchange, veins store blood.',
  fig:'The systemic circulation as one circuit (arteries top, veins bottom), with each vessel’s cross-section to scale and the blood pressure along it (bottom)', organ:'aorta',
  draw(){
    K.seed(421);
    let s = '';
    const xs = {aorta:90, artery:250, arteriole:410, cap:560, venule:700, vein:830, vc:950};
    // arterial row (top) and venous row (bottom), joined by the capillary bed
    s += hot('aorta', tube('M40 160 L170 160', 56, '#a72a2a', '#dc4a42', 'filter="url(#tissue)"'));
    s += hot('artery', tube('M170 160 L330 160', 30, '#a72a2a', '#dc4a42', 'filter="url(#tissue)"'));
    s += hot('arteriole', tube('M330 160 C380 160 420 170 460 190', 12, '#a72a2a', '#dc4a42') + tube('M330 160 C380 160 420 150 460 130', 10, '#a72a2a', '#dc4a42'));
    s += hot('precap', `<circle cx="462" cy="190" r="9" fill="none" stroke="#7a1f1f" stroke-width="4"/><circle cx="462" cy="130" r="8" fill="none" stroke="#7a1f1f" stroke-width="4"/>`);
    s += hot('cap', Array.from({length:7}, (_, i) => `<path d="M470 ${118 + i * 14} C520 ${100 + i * 24} 600 ${130 + i * 28} 650 ${170 + i * 26}" stroke="url(#capG)" stroke-width="3.2" fill="none"/>`).join(''));
    s = `<defs>${lin('capG',[[0,'#dc4a42'],[1,'#7d5aa8']],0,0,1,0)}</defs>` + s;
    s += hot('venule', tube('M650 200 C680 240 700 300 700 330 L690 340', 14, '#3a4d9e', '#6a7ad0') + tube('M650 330 C670 336 680 340 690 340', 12, '#3a4d9e', '#6a7ad0'));
    s += hot('vein', tube('M690 340 C660 340 600 340 330 340', 34, '#2f4d9e', '#4f70cc', 'filter="url(#tissue)"') + [560, 450].map(x => `<path d="M${x} 326 L${x - 16} 340 L${x} 354" stroke="#e8edf9" stroke-width="3" fill="none"/>`).join(''));
    s += hot('vc', tube('M330 340 L40 340', 60, '#2f4d9e', '#4f70cc', 'filter="url(#tissue)"'));
    s += hot('lymph', `<path d="M600 230 C560 260 520 280 480 300" stroke="#7fb58a" stroke-width="8" fill="none" stroke-linecap="round"/><path d="M600 230 C560 260 520 280 480 300" stroke="#e4f2e6" stroke-width="3.5" fill="none"/>`);
    s += `<text x="40" y="112" class="lbl-m" pointer-events="none">from the left ventricle →</text><text x="40" y="402" class="lbl-m" pointer-events="none">← to the right atrium</text>`;
    // cross-sections (scaled) with wall thickness
    const xsec = [['Aorta','25 mm',36,9,'#e3a29e',90],['Muscular artery','4 mm',22,7,'#c25a5a',250],['Arteriole','30 µm',12,5,'#c25a5a',410],['Capillary','8 µm',7,1.2,'#f1c6c4',560],['Venule','20 µm',10,1.6,'#c9a0b0',700],['Vein','5 mm',24,3,'#c9a0b0',830],['Vena cava','30 mm',34,3,'#c9a0b0',950]];
    s += `<g pointer-events="none">` + xsec.map(([n, d, r, w, c, x]) => `<circle cx="${x}" cy="40" r="${r}" fill="${c}"/><circle cx="${x}" cy="40" r="${r - w}" fill="#fbeeee"/><text x="${x}" y="${40 + r + 14 > 92 ? 92 : 40 + r + 14}" text-anchor="middle" class="lbl-m">${d}</text>`).join('') + `</g>`;
    // pressure graph
    const gx0 = 60, gx1 = 980, gy0 = 620, gy1 = 450, P = v => gy0 - v / 130 * (gy0 - gy1);
    s += `<g pointer-events="none"><line x1="${gx0}" y1="${gy0}" x2="${gx1}" y2="${gy0}" stroke="var(--muted)"/><line x1="${gx0}" y1="${gy0}" x2="${gx0}" y2="${gy1 - 10}" stroke="var(--muted)"/>${[0, 40, 80, 120].map(v => `<text x="${gx0 - 6}" y="${f1(P(v) + 4)}" text-anchor="end" class="lbl-m">${v}</text><line x1="${gx0}" x2="${gx1}" y1="${f1(P(v))}" y2="${f1(P(v))}" stroke="var(--line)" stroke-dasharray="2 4"/>`).join('')}<text x="${gx0}" y="${gy1 - 18}" class="lbl-m">mmHg</text>` +
      [['aorta',90],['arteries',250],['arterioles',410],['capillaries',560],['venules',700],['veins',830],['venae cavae',950]].map(([t, x]) => `<text x="${x}" y="${gy0 + 16}" text-anchor="middle" class="lbl-m">${t}</text>`).join('') + `</g>`;
    let pd = '';
    for (let x = gx0; x <= gx1; x += 2){
      const u = (x - gx0) / (gx1 - gx0);
      const mean = u < .25 ? 95 - u * 20 : u < .45 ? 90 - (u - .25) / .2 * 55 : u < .62 ? 35 - (u - .45) / .17 * 20 : u < .78 ? 15 - (u - .62) / .16 * 5 : 10 - (u - .78) / .22 * 8;
      const amp = u < .25 ? 20 + u * 20 : u < .45 ? 25 * (1 - (u - .25) / .2) : 0;
      pd += `${x === gx0 ? 'M' : 'L'}${x} ${f1(P(mean + amp * Math.sin(x / 9)))} `;
    }
    s += hot('pressure', `<path d="${pd}" stroke="#d9434b" stroke-width="2.5" fill="none"/><rect x="${gx0 + .25 * (gx1 - gx0)}" y="${gy1 - 10}" width="${.2 * (gx1 - gx0)}" height="${gy0 - gy1 + 10}" fill="#d9434b" opacity=".06"/>`);
    return s;
  },
  flows:[
    {d:'M40 160 L330 160 C380 160 420 170 460 190 C520 210 600 230 650 250 C680 280 700 310 690 340 C660 340 600 340 330 340 L40 340', n:16, r:4.5, c:'#e05a5a', speed:.02},
  ],
  parts:[
    ['aorta','Aorta (elastic artery)','Its wall is rich in elastic lamellae. It stretches as the heart ejects and recoils in diastole, turning pulsing output into steadier flow (Windkessel effect). Stiffening with age raises systolic pressure.',{lab:[100,230],at:[110,184]}],
    ['artery','Muscular arteries','Distributing arteries such as the radial or coronary arteries, with a thick smooth-muscle media. Zoom into the wall.',{lab:[300,230],at:[260,174],next:'st:arterywall'}],
    ['arteriole','Arterioles','The main resistance vessels: about half the pressure drop happens here. Their smooth muscle sets blood pressure and directs flow (resistance ∝ 1/r⁴: halving the radius raises resistance 16-fold).',{lab:[440,70],at:[400,152]}],
    ['precap','Precapillary sphincters','Rings of smooth muscle at capillary entrances that open and close in response to local metabolites (CO₂, H⁺, adenosine, K⁺). Clearly present in some beds (mesentery, brain); elsewhere terminal arterioles do this job.',{lab:[440,260],at:[464,198]}],
    ['cap','Capillaries','One endothelial cell thick. Their total cross-section is ≈ 1000× that of the aorta, so blood moves slowly (≈ 0.3 mm/s), giving time for exchange.',{lab:[760,180],at:[650,176]}],
    ['lymph','Lymphatic capillary','Picks up the ≈ 2–4 L/day of fluid that filters out of capillaries and is not reabsorbed, returning it to the veins.',{lab:[760,240],at:[590,238]}],
    ['venule','Venules','Where white cells leave the blood in inflammation, and where most leakage occurs.',{lab:[760,300],at:[700,300]}],
    ['vein','Veins','Thin walled and stretchy, holding ≈ 65% of the blood volume. Valves and the calf-muscle pump keep blood moving toward the heart; failed valves give varicose veins.',{lab:[760,380],at:[560,354]}],
    ['vc','Venae cavae','Return blood to the right atrium at near-zero pressure.',{lab:[300,400],at:[200,370]}],
    ['pressure','Pressure along the circuit','Mean pressure falls only a little in large arteries but drops steeply across the arterioles (shaded), and pulsation vanishes before the capillaries.',{lab:[960,450],at:[900,600]}],
  ],
  tour:[
    {text:'Blood leaves the heart in the aorta and flows through ever smaller arteries, then arterioles, capillaries, venules and veins, back to the heart.', focus:['aorta','vein']},
    {text:'The aorta is elastic. It stretches with every heartbeat and recoils, smoothing the flow.', focus:['aorta']},
    {text:'Arterioles have relatively thick muscle for their size. By narrowing or widening they control blood pressure and where blood goes. Look at the graph: pressure drops most here.', focus:['arteriole','pressure']},
    {text:'Capillaries are so thin that oxygen, nutrients and wastes can pass through their walls. Extra fluid is collected by lymphatics.', focus:['cap','lymph']},
    {text:'Veins hold most of the blood at low pressure, with valves to stop backflow. Zoom into an artery wall to see the muscle cells that control its diameter.', focus:['vein','artery']},
  ],
};

// ---------------------------------------------------------------- ARTERY WALL
S.arterywall = {
  light:true, title:'Artery wall', kicker:'Level 3 · Tissue', sub:'Three layers: the intima (endothelium), the media (smooth muscle between elastic laminae) and the adventitia (collagen, nerves and its own small vessels). Endothelium and nerves set the muscle’s tone.',
  fig:'Wall of a muscular artery in section, from the blood (top) to the outer adventitia (bottom), with an atherosclerotic plaque for comparison (right)', organ:'aorta',
  draw(){
    K.seed(427);
    const W = 730;
    let s = `<rect width="1000" height="640" fill="#f6efe2"/>`;
    s += hot('lumen', `<rect x="0" y="0" width="${W}" height="90" fill="#fbe8e6"/>` + [[80,40],[200,56],[330,34],[470,50],[600,38],[680,62]].map(([x, y]) => FX.rbc(x, y, 18, 8)).join(''));
    s += hot('endo', Array.from({length:12}, (_, i) => `<path d="M${i * 62} 98 Q${i * 62 + 31} 86 ${i * 62 + 62} 98 L${i * 62 + 62} 102 L${i * 62} 102Z" fill="#f2c1c8" stroke="#c48aa0"/><ellipse cx="${i * 62 + 31}" cy="95" rx="13" ry="3.6" fill="#5b4a9e"/>`).join(''));
    s += hot('subendo', `<rect x="0" y="102" width="${W}" height="22" fill="#f7e6dc"/>`);
    s += hot('iel', `<path d="${Array.from({length:W / 10 + 1}, (_, i) => `${i ? 'L' : 'M'}${i * 10} ${124 + (i % 2 ? 4 : -4)}`).join(' ')}" stroke="#d98aa8" stroke-width="5" fill="none"/>`);
    let m = '';
    for (let r = 0; r < 9; r++){ const y = 146 + r * 30; for (let x = (r % 2) * 30 - 20; x < W; x += 60) m += spindle(x, y, 58, 0, '#d98a86'); if (r % 3 === 2) m += `<path d="M0 ${y + 15} C200 ${y + 11} 500 ${y + 19} ${W} ${y + 15}" stroke="#e7a6c0" stroke-width="2" fill="none" opacity=".8"/>`; }
    s += hot('media', `<rect x="0" y="130" width="${W}" height="282" fill="#f2c9be"/>` + m);
    s += hot('eel', `<path d="M0 416 C200 412 500 420 ${W} 416" stroke="#d98aa8" stroke-width="4" fill="none"/>`);
    s += hot('adv', `<rect x="0" y="420" width="${W}" height="160" fill="#f5e6d6"/>` + Array.from({length:50}, () => `<path d="M${f1(rnd() * W)} ${f1(430 + rnd() * 140)} q20 ${f1(-8 + rnd() * 16)} 40 0" stroke="#d9b49a" stroke-width="2.5" fill="none"/>`).join('') + [[160,470],[480,520]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="18" ry="5" fill="#8a7ab8"/>`).join(''));
    s += hot('vasa', [[300,480],[600,460]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="10" fill="#f2c7cc" stroke="#c9434b" stroke-width="2.5"/><ellipse cx="${x + 26}" cy="${y + 4}" rx="12" ry="8" fill="#e8edf9" stroke="#5e72b8" stroke-width="2"/>`).join(''));
    s += hot('nervi', `<path d="M0 436 C200 432 400 444 ${W} 434" stroke="#e9b93a" stroke-width="3" fill="none"/>${Array.from({length:10}, (_, i) => `<circle cx="${40 + i * 70}" cy="${f1(436 + Math.sin(i) * 3)}" r="5" fill="#f2cf5b" stroke="#b4891d"/>`).join('')}`);
    s += hot('fat', `<rect x="0" y="580" width="${W}" height="60" fill="#f0d08a"/>` + rscatter(14, 10, 584, W - 20, 50, (x, y) => `<path d="${smooth(ring(x, y, 30, 20, 7, .2))}" fill="#f6dc9a" stroke="#d4b25e" stroke-width="1.5"/>`));
    // plaque inset
    const bx = 750, by = 40, bw = 236, bh = 560;
    s += `<rect x="${bx}" y="${by}" width="${bw}" height="${bh}" rx="12" fill="#fff8f6" stroke="var(--fg)" stroke-width="1.5" pointer-events="none"/><text x="${bx + bw / 2}" y="${by + 26}" text-anchor="middle" class="lbl-m" pointer-events="none">Atherosclerotic plaque</text>`;
    s += `<rect x="${bx + 10}" y="${by + 40}" width="${bw - 20}" height="60" fill="#fbe8e6" pointer-events="none"/><rect x="${bx + 10}" y="${by + 400}" width="${bw - 20}" height="140" fill="#f2c9be" pointer-events="none"/>`;
    s += hot('plaque', `<path d="M${bx + 10} ${by + 100} C${bx + 50} ${by + 60} ${bx + 190} ${by + 60} ${bx + 226} ${by + 100} L${bx + 226} ${by + 400} L${bx + 10} ${by + 400} Z" fill="#f1dcc8"/>` +
      `<path d="M${bx + 30} ${by + 130} C${bx + 70} ${by + 110} ${bx + 170} ${by + 110} ${bx + 206} ${by + 130} C${bx + 210} ${by + 260} ${bx + 180} ${by + 330} ${bx + 118} ${by + 340} C${bx + 60} ${by + 330} ${bx + 26} ${by + 260} ${bx + 30} ${by + 130} Z" fill="#f2df8a" stroke="#c9a23e" stroke-width="1.5"/>` +
      Array.from({length:12}, () => `<rect x="${f1(bx + 60 + rnd() * 110)}" y="${f1(by + 170 + rnd() * 120)}" width="22" height="3" fill="#e9cf6a" transform="rotate(${f1(rnd() * 180)} ${bx + 118} ${by + 240})"/>`).join('') +
      [[bx + 70, by + 180],[bx + 160, by + 200],[bx + 110, by + 280]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="16" fill="#f8efe0" stroke="#b49a6a"/>${Array.from({length:6}, (_, k) => `<circle cx="${x - 8 + (k % 3) * 8}" cy="${y - 5 + Math.floor(k / 3) * 10}" r="3.4" fill="#fffaf0" stroke="#d9c79e"/>`).join('')}<circle cx="${x}" cy="${y}" r="3" fill="#5b4a9e"/>`).join(''));
    s += hot('cap2', `<path d="M${bx + 10} ${by + 100} C${bx + 50} ${by + 60} ${bx + 190} ${by + 60} ${bx + 226} ${by + 100}" stroke="#c98aa0" stroke-width="12" fill="none"/>`);
    s += `<text x="${bx + bw / 2}" y="${by + 56}" text-anchor="middle" class="lbl-m" pointer-events="none">narrowed lumen</text>`;
    return s;
  },
  flows:[
    {d:'M120 104 L120 150 L120 200', n:3, r:3.6, c:'#c8f0c0', speed:.03},
    {d:'M420 104 L420 150 L420 200', n:3, r:3.6, c:'#c8f0c0', speed:.03},
    {d:'M0 436 C200 432 400 444 730 434', n:4, r:3.5, c:'#ffe27a', speed:.05, glow:true},
  ],
  parts:[
    ['lumen','Lumen','Blood under arterial pressure. Shear stress from the flow keeps healthy endothelium producing protective nitric oxide.',{lab:[100,30],at:[30,30]}],
    ['endo','Endothelium','A single layer of flat cells. It releases nitric oxide (green dots) and prostacyclin, which relax the muscle and stop platelets sticking, and endothelin, which constricts. Damage by smoking, diabetes or high LDL starts atherosclerosis.',{lab:[100,100],at:[160,96]}],
    ['subendo','Subendothelial layer','Thin connective tissue under the endothelium. LDL particles trapped and oxidised here attract monocytes that become foam cells.',{lab:[650,112],at:[600,112]}],
    ['iel','Internal elastic lamina','A wavy sheet of elastin with holes in it, marking the boundary between intima and media.',{lab:[650,150],at:[580,124]}],
    ['media','Tunica media','Up to 40 layers of circular smooth-muscle cells with elastic fibres between them. Their contraction narrows the vessel. Zoom into one cell.',{lab:[650,270],at:[560,270],next:'cell:vsmc'}],
    ['eel','External elastic lamina','Outer boundary of the media.',{lab:[650,416],at:[600,416]}],
    ['adv','Tunica adventitia','Collagen and fibroblasts that anchor the artery and stop it over-stretching. Weakness of the wall can let it balloon (aneurysm).',{lab:[100,520],at:[60,520]}],
    ['vasa','Vasa vasorum','Small vessels that feed the outer wall of larger arteries; the inner wall is fed from the lumen.',{lab:[650,470],at:[624,466]}],
    ['nervi','Sympathetic nerve fibres','Varicosities release noradrenaline onto α1 receptors at the outer media, tightening the artery (yellow pulses).',{lab:[100,440],at:[110,437]}],
    ['fat','Perivascular fat','Surrounding fat releases signalling molecules that affect vessel tone and inflammation.',{lab:[100,610],at:[160,610]}],
    ['plaque','Lipid core & foam cells','A plaque grows in the intima: cholesterol crystals, dead cells and lipid-filled macrophages (foam cells). It narrows the lumen and can cause angina. Statins lower LDL and stabilise plaques.',{lab:[870,640],at:[868,380]}],
    ['cap2','Fibrous cap','Smooth-muscle cells and collagen covering the core. If a thin cap ruptures, the exposed core triggers a clot: the cause of most heart attacks and many strokes.',{lab:[870,30],at:[868,96]}],
  ],
  tour:[
    {text:'This is the wall of a muscular artery, with blood at the top.', focus:['lumen']},
    {text:'The inner layer is endothelium, a single sheet of cells. It releases nitric oxide, which relaxes the muscle beneath.', focus:['endo']},
    {text:'The middle layer is circular smooth muscle. When it contracts, the artery narrows and blood pressure rises.', focus:['media']},
    {text:'The outer adventitia carries nerves that release noradrenaline, and small vessels that feed the wall.', focus:['adv','nervi','vasa']},
    {text:'On the right is an atherosclerotic plaque, a fatty core under a fibrous cap. Zoom into a smooth-muscle cell to see how blood-pressure drugs work.', focus:['plaque','cap2']},
  ],
};

})();
