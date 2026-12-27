// Regional anatomy: layer-by-layer 3D dissections. First region: the anterolateral abdominal wall.
// The wall is modelled as a set of curved sheets, one per tissue layer, wrapped around an elliptical trunk.
// Each sheet is painted procedurally: its outline, aponeurosis/muscle boundary, fibre direction and the
// holes in it (rings, umbilicus) all come from the anatomical functions below, measured in metres in an
// "unrolled" frame: h = distance from the midline along the surface, y = height above the pubic symphysis.
(function(){
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
const sm = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;
const D2R = Math.PI / 180;

// ---------------------------------------------------------------- frame and landmarks
const SMAX = 0.27, Y0 = -0.045, Y1 = 0.47;
const TW = 1024, HALF = TW / 2, TH = Math.round(TW * (Y1 - Y0) / (2 * SMAX));
const UMB = 0.15;                                     // umbilicus (L3/L4 disc, supine adult)
const cm = h => h <= 0.15 ? 0.335 - 0.98 * h : 0.188 - 0.15 * (h - 0.15);          // costal margin (7th–10th cartilages, then 11th/12th ribs)
function lo(h){                                       // lower attachment: pubic crest → inguinal ligament → iliac crest
  if (h < 0.025) return 0.2 * h;
  if (h < 0.125){ const t = (h - 0.025) / 0.1; return 0.005 + 0.065 * t - 0.008 * Math.sin(Math.PI * t); }
  if (h < 0.17) return 0.07 + (h - 0.125) * 1.1;
  return 0.1195 + (h - 0.17) * 0.25;
}
const hrs = y => 0.032 + 0.05 * sm(y / 0.33);         // linea semilunaris (lateral edge of rectus)
const hla = y => y > UMB ? 0.0065 : 0.0025 + 0.004 * (y / UMB);   // half-width of linea alba
const yArc = h => 0.098 + 0.006 * Math.cos(Math.PI * clamp(h / 0.06, 0, 1));   // arcuate line
const ASIS = [0.125, 0.07], PT = [0.026, 0.004];
const DR = [0.072, lo(0.072) + 0.016];                // deep inguinal ring: midpoint of the ligament, a finger-breadth above
const SR = [0.034, 0.017];                            // superficial inguinal ring: above and lateral to the pubic tubercle
const SRA = 33 * D2R;
function srMetric(h, y){ const dx = h - SR[0], dy = y - SR[1], c = Math.cos(SRA), s = Math.sin(SRA); const u = dx * c + dy * s, v = -dx * s + dy * c; return Math.hypot(u / 0.0085, v / 0.0042); }
const rTop = h => 0.35 + 0.55 * h;                    // rectus: xiphoid and 5th–7th costal cartilages
const eoTop = h => {
  let base = 0.345;
  if (h >= 0.06) base = 0.345 + 0.08 * sm((h - 0.06) / 0.06) - 0.21 * sm((h - 0.12) / 0.13) + 0.012 * Math.abs(Math.sin((h - 0.06) / 0.0225 * Math.PI));   // digitations from ribs 5–12
  return h < 0.085 ? Math.max(base, rTop(h) + 0.005) : base;    // the anterior sheath covers the rectus up to its insertion
};
const jEO = y => 0.09 + (y < 0.17 ? (0.17 - y) * 0.5 : 0);                         // muscle–aponeurosis junction of EO
const hMed = y => 0.006 + 0.05 * Math.pow(clamp(1 - y / UMB, 0, 1), 1.3);           // medial umbilical fold
const hLat = y => 0.075 - (y - 0.045) * 0.55;         // lateral umbilical fold (inferior epigastric vessels), y 0.045–0.10

// ---------------------------------------------------------------- noise and fibres
const hash = (i, j) => { let n = Math.imul(i, 374761393) + Math.imul(j, 668265263) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
function vnoise(x, y){ const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy); const a = hash(i, j), b = hash(i + 1, j), c = hash(i, j + 1), d = hash(i + 1, j + 1); return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy; }
// striations that follow a fibre-direction field: four locally straight patterns blended across a grid,
// so fibres stay crisp even where the direction field curves (fan-shaped muscles).
function fibres(h, y, ang, per){
  const cs = 0.016, gx = h / cs - .5, gy = y / cs - .5, i = Math.floor(gx), j = Math.floor(gy), fx = gx - i, fy = gy - j;
  let v = 0;
  for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++){
    const ci = i + a, cj = j + b, cx = (ci + .5) * cs, cy = (cj + .5) * cs, t = ang(cx, cy), ct = Math.cos(t), st = Math.sin(t);
    const along = (h - cx) * ct + (y - cy) * st, q = -(h - cx) * st + (y - cy) * ct;
    const w = (a ? fx : 1 - fx) * (b ? fy : 1 - fy);
    v += w * Math.sin(q / per * 6.2832 + hash(ci, cj) * 6.2832 + 1.4 * vnoise(along * 55 + ci * 3.1, q * 300));
  }
  return Math.tanh(v * 1.8);
}
// fibre axes (radians, measured in the h–y plane; patient's left side, mirrored for the right)
const A = {
  eo: (h) => (45 + 27 * sm((h - 0.17) / 0.08)) * D2R,                                // inferomedial: "hands in pockets"
  io: (h, y) => h > 0.19 ? 112 * D2R : (y >= 0.15 ? 135 : y > 0.09 ? lerp(180, 135, (y - 0.09) / 0.06) : lerp(200, 180, (y - 0.04) / 0.05)) * D2R,
  ta: (h, y) => (y < 0.06 ? 190 : 180) * D2R,
  ra: () => 90 * D2R,
  pec: (h, y) => Math.atan2(0.56 - y, 0.22 - h),
  ser: () => 18 * D2R,
  ic: () => 52 * D2R,
  lig: () => 33 * D2R,
  pyr: (h, y) => Math.atan2(0.065 - y, -h),
};

// ---------------------------------------------------------------- tissue looks
//                 base colour        stripe colour      rough  bump  stripe period
const LOOK = {
  skin:   {c:[214,164,134], d:[196,140,112], r:.62, b:.25},
  umb:    {c:[150,96,80],   d:[120,70,60],   r:.7,  b:.4},
  fat:    {c:[232,190,96],  d:[214,160,62],  r:.5,  b:.6},
  fascia: {c:[218,208,192], d:[196,184,166], r:.38, b:.35, p:.0012},
  muscle: {c:[176,66,58],   d:[112,30,30],   r:.55, b:1,   p:.0021},
  apo:    {c:[218,216,208], d:[168,176,188], r:.26, b:.7,  p:.0017},
  lig:    {c:[236,230,212], d:[192,184,162], r:.3,  b:.7,  p:.0012},
  tf:     {c:[210,194,180], d:[186,166,152], r:.35, b:.3,  p:.0014},
  perit:  {c:[214,182,174], d:[196,156,150], r:.22, b:.15},
  hole:   {c:[60,40,40],    d:[40,26,26],    r:.8,  b:0},
};

// ---------------------------------------------------------------- parts (what you can click)
// f: facts shown as a definition list; clin: clinical relevance; next: deeper views
const P = {};
const part = (k, o) => (P[k] = Object.assign({k}, o));
part('skin', {name:'Skin', look:'skin', at:[0.16, 0.25], desc:'Thin, mobile skin, loosely attached except at the umbilicus, where it is tethered to the linea alba. Its cleavage (Langer’s) lines run almost horizontally across the abdomen, so transverse incisions gape less and leave finer scars than vertical ones.',
  f:{'Innervation':'Anterior and lateral cutaneous branches of T7–T11 (thoracoabdominal), T12 (subcostal) and L1 (iliohypogastric, ilioinguinal)', 'Dermatomes':'T7 at the xiphoid · T10 at the umbilicus · L1 over the groin and pubis', 'Lymph':'Above the umbilicus → axillary (pectoral) nodes; below → superficial inguinal nodes', 'Blood':'Superficial epigastric, superficial circumflex iliac and external pudendal (from the femoral artery) below; intercostal and musculocutaneous perforators above'},
  clin:'Referred pain uses these dermatomes: early appendicitis is felt at the umbilicus (T10) because the appendix shares that spinal level. A watershed of lymph drainage at the umbilicus decides which nodes a skin cancer spreads to.'});
part('umbilicus', {name:'Umbilicus', look:'umb', at:[0.0, UMB], desc:'The scar of the umbilical cord, sitting in the linea alba at about the L3–L4 disc in a supine adult (lower in the obese and in older people). Skin, the umbilical ring of the linea alba, and peritoneum are fused here with almost no fat between them.',
  f:{'Level':'L3–L4 (T10 dermatome)', 'Embryology':'Cord vessels, vitelline duct and urachus all passed through the umbilical ring'},
  clin:'Umbilical hernias in infants usually close by 3–5 years. In adults, paraumbilical hernias push through the linea alba beside the ring. A patent vitelline duct can discharge faeces; a patent urachus discharges urine. In portal hypertension the paraumbilical veins dilate into a caput medusae.'});
part('camper', {name:'Camper’s fascia (fatty layer)', look:'fat', at:[0.15, 0.20], desc:'The superficial, fatty layer of the subcutaneous tissue. It is continuous with the superficial fat of the thorax and thigh and varies from a few millimetres to more than 10 cm thick. Superficial vessels and cutaneous nerves run within it.',
  f:{'Continuity':'Thigh and trunk superficial fat; over the penis and scrotum the fat is replaced by the smooth muscle of the dartos', 'Contents':'Superficial epigastric, superficial circumflex iliac and superficial external pudendal vessels; thoracoepigastric vein; cutaneous nerves'},
  clin:'Its thickness decides how hard it is to reach the deeper layers (port placement, abdominal examination) and contributes to wound infection risk.'});
part('scarpa', {name:'Scarpa’s fascia (membranous layer)', look:'fascia', at:[0.1, 0.06], desc:'The deep, membranous layer of the subcutaneous tissue, well developed only below the umbilicus. Laterally it fuses with the fascia lata about a finger-breadth below the inguinal ligament; medially it continues over the penis and scrotum as the superficial (dartos) fascia and into the perineum as Colles’ fascia.',
  f:{'Attachments':'Fascia lata of the thigh (just below the inguinal ligament), linea alba, pubic symphysis', 'Continuity':'Colles’ fascia (superficial perineal fascia), superficial fascia of penis and scrotum'},
  clin:'After rupture of the spongy urethra, urine collects deep to this layer: it spreads into the scrotum, penis and up the lower abdominal wall, but cannot enter the thigh because of the fusion with the fascia lata. Surgeons close it as a separate layer in lower abdominal incisions.'});
part('fundiform', {name:'Fundiform ligament of the penis', look:'fascia', at:[0.006, 0.02], desc:'A midline thickening of the membranous layer that splits to sling around the root of the penis. Deep to it, the suspensory ligament runs from the pubic symphysis to the deep fascia of the penis.'});
part('eo', {name:'External oblique', look:'muscle', ang:A.eo, at:[0.17, 0.2], desc:'The largest and most superficial flat muscle of the wall. Its fibres run inferomedially (like hands in the front pockets). The fleshy part is lateral; medially and below a line from the 9th costal cartilage to the anterior superior iliac spine it becomes a broad aponeurosis.',
  f:{'Origin':'External surfaces of ribs 5–12, interdigitating with serratus anterior and latissimus dorsi', 'Insertion':'Linea alba, pubic tubercle and crest, anterior half of the iliac crest (outer lip)', 'Innervation':'T7–T11 thoracoabdominal nerves and T12 subcostal nerve', 'Blood':'Lower posterior intercostal and subcostal arteries, superior and inferior epigastric, deep circumflex iliac', 'Actions':'Compresses and supports the viscera; flexes the trunk; contralateral rotation (the right EO turns the trunk to the left); lateral flexion; forced expiration'},
  clin:'Its free posterior border forms the anterior edge of the inferior lumbar (Petit’s) triangle, with latissimus dorsi behind and the iliac crest below: the site of a rare lumbar hernia.'});
part('eoapo', {name:'External oblique aponeurosis', look:'apo', ang:A.eo, at:[0.085, 0.08], desc:'The glistening tendinous sheet of the external oblique. It passes in front of the rectus abdominis to the linea alba, and its lower border folds back on itself as the inguinal ligament.',
  f:{'Forms':'Anterior wall of the rectus sheath; inguinal, lacunar and reflected inguinal ligaments; superficial inguinal ring and its crura; external spermatic fascia'},
  clin:'It is opened along its fibres to reach the inguinal canal in open hernia repair, taking care of the ilioinguinal nerve lying directly beneath it.', next:[['st:inguinal','Inguinal canal']]});
part('rsant', {name:'Anterior layer of the rectus sheath', look:'apo', ang:A.eo, at:[0.045, 0.21], desc:'Covers the rectus abdominis along its whole length. Above the arcuate line it is formed by the external oblique aponeurosis and the anterior lamina of the internal oblique aponeurosis; below it, all three flat-muscle aponeuroses pass in front of the rectus.',
  f:{'Adhesion':'Firmly fused to the tendinous intersections of the rectus, but free elsewhere'}, next:[['st:rectsheath','Rectus sheath in cross-section']]});
part('inglig', {name:'Inguinal ligament', look:'lig', ang:A.lig, at:[0.09, 0.034], desc:'The thickened, in-rolled lower border of the external oblique aponeurosis, running from the anterior superior iliac spine to the pubic tubercle. Its upper surface is a gutter that forms the floor of the inguinal canal. Medially it sends the lacunar ligament back to the pecten pubis, which continues along the pecten as the pectineal (Cooper’s) ligament.',
  f:{'Attachments':'ASIS → pubic tubercle; fascia lata pulls it into a downward curve', 'Beneath it':'Lateral to medial: femoral nerve, femoral artery, femoral vein, femoral canal (NAVEL)', 'Surface marking':'Skin crease of the groin'},
  clin:'Hernias above and medial to the pubic tubercle are inguinal; those below and lateral to it are femoral. The mid-inguinal point (halfway between ASIS and symphysis) marks the femoral pulse; the deep ring lies above the midpoint of the ligament itself.', next:[['st:inguinal','Inguinal canal']]});
part('sring', {name:'Superficial inguinal ring', look:'lig', ang:A.lig, at:SR, desc:'A triangular gap in the external oblique aponeurosis, just above and lateral to the pubic tubercle, bounded by a medial and a lateral crus and rounded off above by intercrural fibres. It is the exit of the inguinal canal.',
  f:{'Transmits':'Spermatic cord (or round ligament of the uterus) and the ilioinguinal nerve', 'Gives':'External spermatic fascia, from its margins'},
  clin:'Examined by invaginating scrotal skin with a little finger: a cough impulse here suggests an inguinal hernia. A direct hernia bulges forward near it; an indirect one descends through it into the scrotum.', next:[['st:inguinal','Inguinal canal'],['st:spermcord','Spermatic cord']]});
part('lineaalba', {name:'Linea alba', look:'lig', ang:A.ra, at:[0.0, 0.24], desc:'A tendinous raphe formed by the interlacing aponeuroses of the three flat muscles of both sides, running from the xiphoid process to the pubic symphysis. It is 1–2 cm wide above the umbilicus and almost a line below it.',
  f:{'Contains':'Umbilical ring', 'Blood supply':'Poor, which makes it nearly bloodless to divide'},
  clin:'Midline laparotomy goes through it: quick, bloodless, nerve-sparing and extensible, but its poor blood supply means incisional hernia in roughly 10–20%. Epigastric hernias (often extraperitoneal fat) push through gaps above the umbilicus. Diastasis recti is a widening of the linea alba, common after pregnancy.'});
part('lsemi', {name:'Linea semilunaris', look:'lig', ang:A.ra, at:[hrs(0.2) + 0.003, 0.2], desc:'The curved lateral border of the rectus sheath, from the tip of the 9th costal cartilage to the pubic tubercle. It is visible as a groove in lean, muscular people.',
  clin:'On the right, where it meets the costal margin is the surface marking of the gallbladder fundus (Murphy’s point). Spigelian hernias protrude through the band of aponeurosis just lateral to it, usually near the arcuate line.'});
part('pec', {name:'Pectoralis major (abdominal part)', look:'muscle', ang:A.pec, at:[0.07, 0.43], desc:'Its lowest fibres arise from the anterior layer of the rectus sheath and the 5th–6th costal cartilages and sweep up to the humerus, overlapping the top of the abdominal wall.',
  f:{'Innervation':'Medial and lateral pectoral nerves (C5–T1)'}});
part('serratus', {name:'Serratus anterior', look:'muscle', ang:A.ser, at:[0.2, 0.35], desc:'Its lower digitations interlock with those of the external oblique along a zig-zag line on ribs 5–9.',
  f:{'Innervation':'Long thoracic nerve (C5–C7)'}, clin:'Long thoracic nerve injury (axillary surgery) causes winging of the scapula.'});
part('io', {name:'Internal oblique', look:'muscle', ang:A.io, at:[0.15, 0.13], desc:'The middle flat muscle. Its fibres fan out from the lateral attachments: upper fibres run superomedially at right angles to the external oblique, middle fibres almost horizontally, and the lowest fibres arch medially over the spermatic cord.',
  f:{'Origin':'Thoracolumbar fascia, anterior two-thirds of the iliac crest (intermediate line), lateral half of the inguinal ligament', 'Insertion':'Inferior borders of ribs 10–12, linea alba via its aponeurosis, pubic crest and pecten via the conjoint tendon', 'Innervation':'T7–T12 and L1 (iliohypogastric and ilioinguinal)', 'Actions':'As the external oblique, but ipsilateral rotation: the right internal oblique and left external oblique together turn the trunk to the right'},
  clin:'Gridiron (McBurney) incisions split each flat muscle along its own fibres, so the three layers cross like plywood when they close, which makes the repair strong.'});
part('ioapo', {name:'Internal oblique aponeurosis', look:'apo', ang:A.io, at:[0.05, 0.16], desc:'Above the arcuate line it splits around the rectus: the anterior lamina joins the external oblique aponeurosis in front, the posterior lamina joins the transversus aponeurosis behind. Below the arcuate line the whole aponeurosis passes in front of the rectus.',
  next:[['st:rectsheath','Rectus sheath in cross-section']]});
part('conjoint', {name:'Conjoint tendon (falx inguinalis)', look:'apo', ang:A.io, at:[0.022, 0.03], desc:'The lowest aponeurotic fibres of the internal oblique and transversus abdominis inserting together into the pubic crest and the medial pecten pubis, behind the superficial ring.',
  f:{'Function':'Reinforces the posterior wall of the inguinal canal exactly where the superficial ring weakens the anterior wall'},
  clin:'A truly fused tendon is found in only a minority of people; usually the two aponeuroses insert separately. Weakness lateral to it allows a direct inguinal hernia.', next:[['st:inguinal','Inguinal canal']]});
part('ra', {name:'Rectus abdominis', look:'muscle', ang:A.ra, at:[0.035, 0.26], desc:'A long, strap-like muscle on each side of the linea alba, enclosed in the rectus sheath. Three (sometimes four) tendinous intersections, at the xiphoid, at the umbilicus and halfway between, divide it into the bellies of the “six-pack”.',
  f:{'Origin':'Pubic symphysis and pubic crest', 'Insertion':'Xiphoid process and costal cartilages 5–7', 'Innervation':'T7–T12 (ventral rami), entering its lateral border', 'Blood':'Superior epigastric (internal thoracic) and inferior epigastric (external iliac), anastomosing in the muscle above the umbilicus, plus lower intercostals', 'Actions':'Flexes the trunk (and lumbar spine), compresses the viscera, steadies the pelvis'},
  clin:'Because its nerves enter laterally, a paramedian incision that retracts the rectus laterally preserves its innervation. Its blood supply makes it the basis of the TRAM flap; the DIEP flap takes skin and fat on perforators of the deep inferior epigastric artery and spares the muscle. A rectus sheath haematoma (anticoagulation, violent coughing) below the arcuate line can spread into the prevesical space because there is no posterior sheath there.', next:[['st:rectsheath','Rectus sheath in cross-section']]});
part('tendint', {name:'Tendinous intersection', look:'lig', ang:() => 0, at:[0.04, 0.225], desc:'Transverse fibrous bands across the rectus at the level of the xiphoid, the umbilicus and halfway between them. They are fused to the anterior layer of the sheath but not to the posterior layer.',
  f:{'Embryology':'Thought to mark the original segmental (myotomal) boundaries of the muscle'},
  clin:'Because they bind the anterior sheath, pus or blood in front of the rectus is confined to one segment, while a collection behind it can track up and down.'});
part('pyr', {name:'Pyramidalis', look:'muscle', ang:A.pyr, at:[0.012, 0.035], desc:'A small triangular muscle in front of the lower rectus, inside the sheath, running from the pubic crest to the linea alba.',
  f:{'Innervation':'Subcostal nerve (T12), sometimes iliohypogastric', 'Action':'Tenses the linea alba', 'Variation':'Absent on one or both sides in about one person in five'},
  clin:'A useful landmark for the midline when opening a Pfannenstiel incision.'});
part('ta', {name:'Transversus abdominis', look:'muscle', ang:A.ta, at:[0.17, 0.13], desc:'The deepest flat muscle. Its fibres run horizontally around the abdomen like a corset; contracting it is the main way intra-abdominal pressure is raised and the lumbar spine is stiffened.',
  f:{'Origin':'Internal surfaces of costal cartilages 7–12 (interdigitating with the diaphragm), thoracolumbar fascia, anterior two-thirds of the iliac crest (inner lip), lateral third of the inguinal ligament', 'Insertion':'Linea alba via its aponeurosis, pubic crest and pecten via the conjoint tendon', 'Innervation':'T7–T12 and L1', 'Actions':'Compresses the abdomen (coughing, vomiting, defecation, parturition, forced expiration); stabilises the trunk, contracting just before limb movement'},
  clin:'The nerves of the wall run in the plane between it and the internal oblique (the neurovascular plane). Injecting local anaesthetic into this plane under ultrasound, at the midaxillary line, is the transversus abdominis plane (TAP) block, which numbs roughly T10–L1.'});
part('taapo', {name:'Transversus abdominis aponeurosis', look:'apo', ang:A.ta, at:[0.075, 0.2], desc:'Passes behind the rectus above the arcuate line and in front of it below. Lateral to the linea semilunaris, the band of aponeurosis between the muscle fibres and the rectus sheath is the Spigelian aponeurosis.',
  clin:'Spigelian hernias come through the Spigelian aponeurosis, usually just above the arcuate line. They often lie beneath the intact external oblique aponeurosis, so they can be hard to feel.'});
part('rspost', {name:'Posterior layer of the rectus sheath', look:'apo', ang:A.ta, at:[0.035, 0.22], desc:'Formed by the posterior lamina of the internal oblique aponeurosis and the transversus aponeurosis. It exists only between the costal margin and the arcuate line: above the margin the rectus lies directly on the costal cartilages, and below the arcuate line it lies on transversalis fascia.',
  f:{'On its surface':'Superior and inferior epigastric vessels, and the terminal parts of the T7–T12 nerves before they pierce the rectus'}, next:[['st:rectsheath','Rectus sheath in cross-section']]});
part('arcuate', {name:'Arcuate line (semicircular line of Douglas)', look:'lig', ang:() => 0, at:[0.03, yArc(0.03)], desc:'The crescentic lower edge of the posterior rectus sheath, about one-third of the way from the umbilicus to the pubic crest (roughly at the level of the anterior superior iliac spines). Below it, all aponeuroses pass in front of the rectus.',
  f:{'Landmark':'Inferior epigastric vessels enter the rectus sheath here'},
  clin:'Spigelian hernias cluster where it meets the linea semilunaris. Below it, bleeding behind the rectus is limited only by transversalis fascia.', next:[['st:rectsheath','Rectus sheath in cross-section']]});
part('tf', {name:'Transversalis fascia', look:'tf', ang:A.ta, at:[0.13, 0.16], desc:'The part of the endoabdominal fascia that lines the deep surface of transversus abdominis. It is continuous with the fascia on the diaphragm, quadratus lumborum, psoas and iliacus, and pelvic fascia.',
  f:{'Forms':'Deep inguinal ring, internal spermatic fascia, posterior wall of the inguinal canal, anterior wall of the femoral sheath, iliopubic tract'},
  clin:'Its integrity in the inguinal (Hesselbach’s) triangle is what direct hernias break through. Most modern repairs place mesh on or behind it.', next:[['st:inguinal','Inguinal canal']]});
part('deepring', {name:'Deep inguinal ring', look:'tf', ang:A.ta, at:DR, desc:'An oval opening in the transversalis fascia above the midpoint of the inguinal ligament (about 1.25 cm above it), immediately lateral to the inferior epigastric vessels. It is the entrance of the inguinal canal.',
  f:{'Transmits':'Contents of the spermatic cord (ductus deferens, testicular vessels, genital branch of the genitofemoral nerve) or the round ligament', 'Gives':'Internal spermatic fascia, from its margins'},
  clin:'Indirect inguinal hernias enter here, lateral to the inferior epigastric vessels, usually along a patent processus vaginalis.', next:[['st:inguinal','Inguinal canal']]});
part('iliopubic', {name:'Iliopubic tract', look:'lig', ang:A.lig, at:[0.105, lo(0.105) + 0.002], desc:'A thickened band of transversalis fascia running parallel to, and deep to, the inguinal ligament, from the iliopectineal arch to the pecten pubis.',
  clin:'A key landmark in laparoscopic hernia repair: below it, laterally, lie the “triangle of pain” (lateral femoral cutaneous nerve and femoral branch of the genitofemoral) and, medially between the ductus deferens and testicular vessels, the “triangle of doom” (external iliac vessels). No tacks are placed below it.'});
part('epf', {name:'Extraperitoneal (preperitoneal) fat', look:'fat', at:[0.13, 0.13], desc:'Loose fatty tissue between the transversalis fascia and the parietal peritoneum, thickest low down and around the kidneys.',
  f:{'Spaces':'Retropubic space of Retzius (in front of the bladder) and the lateral space of Bogros'},
  clin:'This is the plane opened in laparoscopic TEP and TAPP hernia repairs, where a large mesh covers all the hernia sites (direct, indirect and femoral) at once.'});
part('perit', {name:'Parietal peritoneum', look:'perit', at:[0.13, 0.22], desc:'A single layer of mesothelium on loose connective tissue that lines the inner surface of the wall. From the inside it shows five umbilical folds below the umbilicus and the falciform ligament above it.',
  f:{'Innervation':'Somatic, from the same nerves as the overlying wall (T7–L1)', 'Sensation':'Sharp, well-localised pain'},
  clin:'Inflammation of the parietal peritoneum produces localised pain, tenderness, guarding and rigidity of the overlying muscles, and rebound tenderness: why appendicitis pain moves from the umbilicus (visceral, T10) to McBurney’s point (parietal) once the peritoneum is involved.'});
part('medumb', {name:'Median umbilical fold', look:'perit', at:[0.0, 0.07], inside:true, desc:'Peritoneum raised over the median umbilical ligament, the fibrous remnant of the urachus, which ran from the apex of the bladder to the umbilicus.',
  clin:'A patent urachus leaks urine from the umbilicus; partial persistence gives a urachal cyst, sinus or diverticulum, and rarely urachal carcinoma.'});
part('medfold', {name:'Medial umbilical fold', look:'perit', at:[hMed(0.07), 0.07], inside:true, desc:'Peritoneum raised over the medial umbilical ligament, the obliterated distal part of the umbilical artery. Its proximal part stays open as the superior vesical artery.'});
part('latfold', {name:'Lateral umbilical fold', look:'perit', at:[hLat(0.07), 0.07], inside:true, desc:'Peritoneum raised over the inferior epigastric artery and veins. Unlike the other folds it contains living vessels.',
  clin:'It divides the groin into the medial inguinal fossa (direct hernias) and the lateral inguinal fossa (indirect hernias).'});
part('svfossa', {name:'Supravesical fossa', look:'perit', at:[0.02, 0.06], inside:true, desc:'Between the median and medial umbilical folds, above the bladder. Its depth changes as the bladder fills.', clin:'Site of the rare external supravesical hernia.'});
part('mifossa', {name:'Medial inguinal fossa', look:'perit', at:[0.052, 0.04], inside:true, desc:'Between the medial and lateral umbilical folds. It corresponds to the inguinal (Hesselbach’s) triangle seen from inside: bounded by the inferior epigastric vessels laterally, the lateral border of rectus medially and the inguinal ligament below.',
  clin:'Direct inguinal hernias push forward through this area, medial to the inferior epigastric vessels.', next:[['st:inguinal','Inguinal canal']]});
part('lifossa', {name:'Lateral inguinal fossa', look:'perit', at:[0.095, 0.055], inside:true, desc:'Lateral to the lateral umbilical fold; it overlies the deep inguinal ring.', clin:'Indirect inguinal hernias begin here.', next:[['st:inguinal','Inguinal canal']]});
part('falciform', {name:'Falciform ligament & ligamentum teres', look:'perit', at:[0.0, 0.25], inside:true, desc:'A sickle-shaped double fold of peritoneum from the anterior wall above the umbilicus to the liver. Its free lower edge holds the ligamentum teres (round ligament of the liver), the obliterated left umbilical vein, with paraumbilical veins alongside.',
  clin:'The paraumbilical veins link the portal and systemic circulations; in portal hypertension they recanalise and dilate.'});
part('extic', {name:'Intercostal muscles', look:'muscle', ang:A.ic, at:[0.16, 0.34], desc:'Above the costal margin the wall is the thoracic wall: ribs with external intercostal muscles (fibres running inferomedially, like the external oblique) and internal intercostals deep to them (fibres at right angles).',
  f:{'Innervation':'Intercostal nerves'}});
// skeletal landmarks and neurovascular structures (tubes)
const TUBEPARTS = {
  costal:{name:'Costal margin', at:[0.1, cm(0.1)], desc:'The lower edge of the thoracic cage, formed by the 7th–10th costal cartilages. The lowest point (10th cartilage) is the subcostal plane, at L3.', f:{'Attachments':'Rectus (5–7), external oblique (outer surfaces of ribs 5–12), internal oblique (ribs 10–12), transversus (inner surfaces of cartilages 7–12), diaphragm'}},
  ribs:{name:'Ribs 7–12', at:[0.2, 0.3], desc:'The lower ribs. The 11th and 12th are floating ribs whose free tips lie in the flank.'},
  sternum:{name:'Sternum (body)', at:[0.0, 0.4], desc:'Lies just under the skin in the midline; the pectoralis major arises from its anterior surface on each side.'},
  xiphoid:{name:'Xiphoid process', at:[0.0, 0.31], desc:'The cartilaginous (later bony) tip of the sternum at T9–T10. The linea alba and the rectus abdominis attach to it. The xiphisternal joint lies at T9 and marks the T7 dermatome.'},
  crest:{name:'Iliac crest', at:[0.2, lo(0.2)], desc:'The upper border of the ilium. The external oblique inserts on its outer lip, the internal oblique on its intermediate line and the transversus on its inner lip. The supracristal plane through its highest points passes through L4 (used for lumbar puncture).'},
  asis:{name:'Anterior superior iliac spine', at:ASIS, desc:'The front end of the iliac crest, easily felt. Lateral attachment of the inguinal ligament; sartorius and tensor fasciae latae arise from it.', clin:'McBurney’s point lies one-third of the way from the right ASIS to the umbilicus. The lateral femoral cutaneous nerve passes just medial to it (meralgia paraesthetica).'},
  pubic:{name:'Pubic crest & tubercle', at:PT, desc:'The pubic tubercle is the medial attachment of the inguinal ligament; the pubic crest medial to it gives origin to rectus and pyramidalis and receives the conjoint tendon.', clin:'Inguinal hernias appear above and medial to the tubercle, femoral hernias below and lateral to it.'},
  cord:{name:'Spermatic cord', at:[0.05, 0.03], desc:'Begins at the deep ring and runs through the inguinal canal and superficial ring to the testis, picking up a covering from each layer it passes: internal spermatic fascia (transversalis fascia), cremaster muscle and fascia (internal oblique) and external spermatic fascia (external oblique aponeurosis).', f:{'Contents':'Ductus deferens and its artery, testicular artery, pampiniform venous plexus, cremasteric artery, genital branch of the genitofemoral nerve, sympathetic fibres, lymphatics, processus vaginalis remnant'}, clin:'In females the round ligament of the uterus takes the same course and ends in the labium majus.', next:[['st:spermcord','Spermatic cord in cross-section'],['st:inguinal','Inguinal canal']]},
  ta7:{name:'Thoracoabdominal nerves (T7–T11)', at:[0.16, 0.26], desc:'Continuations of the lower intercostal nerves. They pass from the intercostal spaces into the plane between the internal oblique and transversus abdominis, then pierce the posterior rectus sheath and the rectus to end as anterior cutaneous branches. Each also gives a lateral cutaneous branch at about the midaxillary line.', f:{'Supply':'All three flat muscles and the rectus, the overlying skin and the parietal peritoneum', 'Dermatomes':'T7 xiphoid · T10 umbilicus'}, clin:'Their segmental, overlapping arrangement means one nerve can be cut without obvious weakness, but cutting several (long vertical incisions lateral to the rectus, or a long subcostal incision) denervates the rectus and invites a bulge or hernia.'},
  t12:{name:'Subcostal nerve (T12)', at:[0.17, 0.12], desc:'Ventral ramus of T12, running below the 12th rib, then in the neurovascular plane to the lower rectus and pyramidalis, ending in skin above the pubis.'},
  ih:{name:'Iliohypogastric nerve (L1)', at:[0.085, 0.06], desc:'From L1 (with T12 fibres). It pierces the internal oblique just above the anterior superior iliac spine, runs between the internal and external obliques and pierces the external oblique aponeurosis about 3 cm above the superficial ring to supply suprapubic skin.', clin:'At risk in Pfannenstiel, gridiron and inguinal incisions; entrapment causes burning suprapubic and groin pain.'},
  ii:{name:'Ilioinguinal nerve (L1)', at:[0.058, 0.036], desc:'From L1. It pierces the internal oblique near the ASIS and travels through the inguinal canal (outside the spermatic cord, on its anterior surface) to emerge through the superficial ring.', f:{'Supply':'Lowest fibres of internal oblique and transversus; skin of the upper medial thigh, root of penis and anterior scrotum (mons pubis and labium majus in females)'}, clin:'The nerve most often injured or trapped in open hernia repair, giving chronic groin pain or numbness. It carries the sensory limb of the cremasteric reflex (L1–L2), together with the femoral branch of the genitofemoral nerve.'},
  gf:{name:'Genital branch of the genitofemoral nerve (L1–L2)', at:[0.062, 0.04], desc:'Enters the deep ring and runs inside the spermatic cord.', f:{'Supply':'Cremaster muscle (motor limb of the cremasteric reflex); skin of the scrotum or labium majus'}, clin:'The cremasteric reflex (stroking the upper medial thigh lifts the testis) is usually absent in testicular torsion.'},
  supepi:{name:'Superior epigastric artery', at:[0.042, 0.27], desc:'One of the two terminal branches of the internal thoracic artery, entering the rectus sheath behind the 7th costal cartilage and running down behind the rectus to anastomose with the inferior epigastric artery above the umbilicus.', clin:'This anastomosis links the subclavian and external iliac systems and enlarges in coarctation of the aorta, carrying blood to the lower body.'},
  musphren:{name:'Musculophrenic artery', at:[0.12, 0.245], desc:'The other terminal branch of the internal thoracic artery, running along the costal margin behind the cartilages to supply the diaphragm and upper wall.'},
  infepi:{name:'Inferior epigastric artery', at:[0.06, 0.07], desc:'Arises from the external iliac just above the inguinal ligament, runs up medial to the deep ring on the transversalis fascia, enters the rectus sheath at the arcuate line and ascends behind the rectus. It gives the cremasteric artery and a pubic branch.', f:{'Lies in':'Lateral umbilical fold', 'Landmark':'Lateral border of the inguinal (Hesselbach’s) triangle'}, clin:'Damaged by laparoscopic ports placed too close to the rectus (place lateral ports lateral to the linea semilunaris, under vision). Its deep inferior epigastric perforators supply the DIEP breast reconstruction flap. An abnormal obturator artery from its pubic branch (corona mortis) crosses the lacunar ligament and can bleed in femoral hernia repair.'},
  dci:{name:'Deep circumflex iliac artery', at:[0.15, 0.1], desc:'From the external iliac artery, it runs laterally behind the inguinal ligament to the ASIS and along the iliac crest; an ascending branch climbs between the internal oblique and transversus.', clin:'Basis of the iliac crest bone flap. The ascending branch can bleed in lateral port placement and gridiron incisions.'},
  postic:{name:'Lower posterior intercostal & subcostal arteries', at:[0.22, 0.2], desc:'Accompany the T10–T12 nerves into the neurovascular plane from behind.'},
  supf:{name:'Superficial epigastric & circumflex iliac arteries', at:[0.05, 0.1], desc:'Small branches of the femoral artery that cross the inguinal ligament into the fatty superficial fascia, running toward the umbilicus and the ASIS respectively. The superficial external pudendal artery runs medially to the genitals.', clin:'Basis of the superficial inferior epigastric artery (SIEA) and groin (SCIA) flaps. Cut and tied in groin and Pfannenstiel incisions.'},
  thoracoepi:{name:'Thoracoepigastric vein', at:[0.13, 0.26], desc:'A long superficial vein joining the superficial epigastric vein (to the femoral vein) with the lateral thoracic vein (to the axillary vein).', clin:'A caval–caval collateral: it becomes visibly enlarged when the inferior vena cava (or superior vena cava) is obstructed, with blood flowing upward below the umbilicus. In portal hypertension, by contrast, dilated veins radiate from the umbilicus (caput medusae).'},
  extiliac:{name:'External iliac vessels', at:[0.075, -0.005], desc:'Run along the pelvic brim deep to the peritoneum and pass beneath the inguinal ligament at the mid-inguinal point to become the femoral vessels.', clin:'In laparoscopic hernia repair they lie in the “triangle of doom” between the ductus deferens (medially) and the testicular vessels (laterally).'},
  vas:{name:'Ductus deferens', at:[0.05, 0.028], desc:'Leaves the spermatic cord at the deep ring, hooks around the lateral side of the inferior epigastric artery and runs medially and down over the external iliac vessels into the pelvis to reach the back of the bladder.'},
  testv:{name:'Testicular vessels', at:[0.088, 0.09], desc:'Testicular artery (from the aorta at L2) and the testicular vein (left → left renal vein, right → IVC) run down on psoas behind the peritoneum to the deep ring.', clin:'Because the left testicular vein drains at right angles into the left renal vein, varicoceles are much commoner on the left; a new right-sided varicocele should prompt imaging for a retroperitoneal mass.'},
};
// hernia and incision catalogues (shown in Explore)
const HERNIA = [
  ['indirect','Indirect inguinal', DR, 7, 'Enters the deep ring lateral to the inferior epigastric vessels and runs along the inguinal canal inside the coverings of the spermatic cord; it may reach the scrotum. It usually follows a patent processus vaginalis, so it is congenital in origin and the commonest hernia in both sexes and at all ages, especially in young males. It is more likely to strangulate at the narrow deep ring than a direct hernia.'],
  ['direct','Direct inguinal', [0.045, 0.03], 7, 'Pushes forward through the posterior wall of the canal in the inguinal (Hesselbach’s) triangle, medial to the inferior epigastric vessels. It is acquired (weak transversalis fascia), commonest in older men, has a wide neck and rarely enters the scrotum or strangulates.'],
  ['femoral','Femoral', [0.045, -0.018], 8, 'Passes through the femoral ring into the femoral canal, below the inguinal ligament and below and lateral to the pubic tubercle, medial to the femoral vein. Commoner in women, though inguinal hernias are still the most common hernia in women. Its rigid neck (lacunar ligament medially) makes strangulation likely, so it is repaired urgently.'],
  ['umbilical','Umbilical / paraumbilical', [0.006, UMB + 0.008], 3, 'Congenital umbilical hernias of infants close spontaneously in most by 3–5 years. Adult paraumbilical hernias protrude through the linea alba next to the umbilicus, often with a narrow neck, and are associated with obesity, pregnancy and ascites.'],
  ['epigastric','Epigastric', [0.0, 0.25], 3, 'A small protrusion, often of extraperitoneal fat alone, through a gap in the linea alba between the xiphoid and the umbilicus.'],
  ['spigelian','Spigelian', [hrs(0.1) + 0.006, 0.1], 6, 'Comes through the Spigelian aponeurosis just lateral to the linea semilunaris, usually near the arcuate line. It typically stays beneath the external oblique aponeurosis (interparietal), so it is often missed on examination; ultrasound or CT helps.'],
  ['incisional','Incisional', [0.0, 0.2], 3, 'Through a previous incision: about 10–20% after midline laparotomy. Risk factors are wound infection, obesity, smoking, steroids and the suture technique (small-bite closure lowers the risk).'],
];
const INCISIONS = [
  ['midline','Midline laparotomy', [[0, 0.31], [0, 0.04]], 'Through the linea alba. Quick, almost bloodless, spares nerves and can be extended from the xiphoid to the pubis, so it is the standard emergency incision. The trade-off is incisional hernia in about 10–20%.', 'Skin → fat → linea alba → transversalis fascia → extraperitoneal fat → peritoneum'],
  ['paramedian','Paramedian', [[-0.04, 0.29], [-0.04, 0.05]], 'Vertical, 2–5 cm from the midline. The anterior sheath is opened and the rectus retracted laterally (preserving its nerves), then the posterior sheath and peritoneum are opened. Fewer hernias, but slower; now uncommon.', 'Skin → fat → anterior sheath → (rectus retracted) → posterior sheath → transversalis fascia → peritoneum'],
  ['kocher','Subcostal (Kocher)', [[-0.015, 0.29], [-0.08, 0.235], [-0.145, 0.175]], 'About 2–3 cm below and parallel to the right costal margin; used for open liver and biliary surgery (a bilateral “rooftop” version for liver transplant). It divides the rectus and the flat muscles.', 'Risk: cutting more than one of T7–T9 can denervate part of the rectus'],
  ['gridiron','Gridiron (McBurney)', [[-0.065, 0.12], [-0.1, 0.075]], 'Centred on McBurney’s point, at right angles to the line from the ASIS to the umbilicus, for open appendicectomy. Each flat muscle is split along its own fibres and retracted, not cut.', 'Risk: iliohypogastric and ilioinguinal nerves'],
  ['lanz','Lanz', [[-0.055, 0.095], [-0.115, 0.095]], 'A transverse variant of the gridiron incision placed in a skin crease, for a better scar. Muscles are still split along their fibres.', 'Risk: iliohypogastric nerve'],
  ['pfannenstiel','Pfannenstiel', [[-0.075, 0.035], [-0.04, 0.026], [0, 0.024], [0.04, 0.026], [0.075, 0.035]], 'A curved transverse incision about two finger-breadths above the pubic symphysis, in the skin crease: caesarean section and pelvic surgery. The anterior sheath is cut transversely and lifted off the recti, which are separated in the midline rather than cut. Strong and cosmetic, but access is limited.', 'Risk: iliohypogastric and ilioinguinal nerve entrapment at the lateral ends'],
  ['lap','Laparoscopic ports', [[0, UMB]], 'The camera port is usually at the umbilicus (open Hasson technique), where the wall is thinnest. Lateral working ports go lateral to the rectus sheath, under direct vision, to avoid the inferior epigastric vessels.', 'Risk: inferior epigastric vessels, bowel and great vessels at entry'],
];
const ACTIONS = [
  ['flex','Flex the trunk (sit-up)', {L:['ra','pyr','eo','io'], R:['ra','pyr','eo','io']}, 'Rectus abdominis is the prime flexor of the trunk and lumbar spine; both obliques help. Hip flexors (iliopsoas) take over once the trunk is lifted beyond about 30°, which is why curl-ups target the abdominals better than full sit-ups.'],
  ['rotR','Rotate the trunk to the right', {R:['io'], L:['eo']}, 'Right internal oblique plus left external oblique: the fibres of the two muscles line up as one continuous diagonal sling across the front of the abdomen.'],
  ['latR','Bend to the right', {R:['eo','io','ra'], L:[]}, 'The obliques and rectus of one side (with quadratus lumborum, not shown) bend the trunk to that side.'],
  ['press','Cough, strain or forced expiration', {L:['ta','io','eo','ra'], R:['ta','io','eo','ra']}, 'All four muscles raise intra-abdominal pressure, transversus most of all. In forced expiration this pushes the diaphragm up; with a closed glottis (Valsalva) it aids defecation, micturition, vomiting and childbirth. Quiet expiration is passive.'],
];

// ---------------------------------------------------------------- layers
// step: dissection depth at which the layer is removed (layers with step >= depth are shown)
// d: depth below skin (m); win: whether the step-dissection window cuts it
function inUmb(h, y, r){ return h * h + (y - UMB) * (y - UMB) < r * r; }
const LAYERS = [
  {id:'skin', name:'Skin', step:0, d:0, win:0, region(h, y){ if (inUmb(h, y, 0.0075)) return 'umbilicus'; return 'skin'; }},
  {id:'camper', name:'Camper’s fascia', step:1, d:0.0035, win:1, region(h, y){ if (inUmb(h, y, 0.005)) return null; return 'camper'; }},
  {id:'scarpa', name:'Scarpa’s fascia', step:2, d:0.007, win:2, region(h, y){
    if (inUmb(h, y, 0.005)) return null;
    if (y > 0.165 + 0.03 * vnoise(h * 40, 3)) return null;
    if (y < (h < 0.04 ? Y0 : lo(h) - 0.012)) return null;
    if (h < 0.01 && y < 0.04) return 'fundiform';
    return 'scarpa'; }},
  {id:'eo', name:'External oblique', step:3, d:0.0102, win:3, region(h, y){
    const L = lo(h);
    if (h > 0.25 || y < L) return null;
    if (h > 0.012 && h < 0.135 && y > 0.385 + 0.6 * h) return 'pec';
    const top = eoTop(h);
    if (y > top) return h > 0.12 && y < top + 0.05 && y < 0.44 ? 'serratus' : null;
    const m = srMetric(h, y);
    if (m < 1) return null;
    if (m < 1.4) return 'sring';
    if (inUmb(h, y, 0.0045)) return null;
    if (h < hla(y)) return 'lineaalba';
    if (y - L < 0.0035 && h > 0.024 && h < 0.126) return 'inglig';
    const ls = hrs(y) + 0.003;
    if (Math.abs(h - ls) < 0.0016 && y < cm(h) + 0.01 && y > L + 0.01) return 'lsemi';
    if (h < ls) return 'rsant';
    return h > jEO(y) ? 'eo' : 'eoapo'; }},
  {id:'io', name:'Internal oblique', step:4, d:0.0145, win:4, region(h, y){
    const L = lo(h);
    if (h > 0.26 || y < L) return null;
    let bot = L;
    if (h > 0.03 && h <= 0.075) bot = L + 0.013 * Math.sin(Math.PI * (h - 0.03) / 0.045);   // arches over the cord
    if (y < bot) return null;
    const top = cm(h) + (h < 0.12 ? 0.006 : 0);
    if (y > top) return null;
    if (inUmb(h, y, 0.0045)) return null;
    if (h < hla(y)) return 'lineaalba';
    if (h < 0.042 && y < L + 0.03) return 'conjoint';
    return h < hrs(y) + 0.008 ? 'ioapo' : 'io'; }},
  {id:'ra', name:'Rectus abdominis', step:5, d:0.0195, win:-1, bulge:true, region(h, y){
    if (y < lo(h) + 0.001 || h < hla(y) || h > hrs(y) || y > rTop(h)) return null;
    for (const t of [UMB, 0.225, 0.30]) if (Math.abs(y - t - 0.006 * Math.sin(h * 160)) < 0.0035) return 'tendint';
    return 'ra'; }},
  {id:'pyr', name:'Pyramidalis', step:5, d:0.0168, win:-1, region(h, y){
    if (h < 0.0028 || h > 0.026 || y < lo(h)) return null;
    return y < 0.065 * (1 - h / 0.026) ? 'pyr' : null; }},
  {id:'ta', name:'Transversus abdominis', step:6, d:0.0245, win:5, region(h, y){
    const L = lo(h);
    if (h > 0.265 || y < L) return null;
    let bot = L;
    if (h > 0.03 && h <= 0.1) bot = L + 0.022 * Math.sin(Math.PI * (h - 0.03) / 0.07);
    if (y < bot) return null;
    if (y > cm(h) + (h > 0.05 ? 0.004 : 0)) return null;
    const rs = hrs(y);
    if (h < rs && y < yArc(h) && h > 0.042) return null;                  // no posterior sheath below the arcuate line
    if (h < 0.042 && y < yArc(h)) return y < L + 0.03 ? 'conjoint' : null;
    if (inUmb(h, y, 0.0045)) return null;
    if (h < rs && Math.abs(y - yArc(h)) < 0.0022) return 'arcuate';
    if (h < hla(y)) return 'lineaalba';
    if (h < rs) return 'rspost';
    return h < rs + (y > 0.24 ? 0.004 : 0.022) ? 'taapo' : 'ta'; }},
  {id:'tf', name:'Transversalis fascia', step:7, d:0.0275, win:6, region(h, y){
    if (h > 0.265 || y < lo(h) - 0.006 || y > cm(h) + 0.004) return null;
    const r = Math.hypot(h - DR[0], (y - DR[1]) * 1.25);
    if (r < 0.0055) return null;
    if (r < 0.0085) return 'deepring';
    if (h > 0.025 && h < 0.12 && y - lo(h) < 0.004) return 'iliopubic';
    return 'tf'; }},
  {id:'epf', name:'Extraperitoneal fat', step:8, d:0.030, win:7, region(h, y){
    if (h > 0.265 || y < lo(h) - 0.006 || y > cm(h) + 0.004) return null;
    return 'epf'; }},
  {id:'perit', name:'Parietal peritoneum', step:9, d:0.033, win:-1, region(h, y){
    if (h > 0.265 || y < lo(h) - 0.006 || y > cm(h) + 0.004) return null;
    if (y > UMB + 0.004 && h < 0.006) return 'falciform';
    if (y < UMB && y > -0.006){
      if (h < 0.006) return 'medumb';
      const hm = hMed(y);
      if (Math.abs(h - hm) < 0.004) return 'medfold';
      if (h < hm) return 'svfossa';
      if (y > 0.035 && y < 0.105){ const hl = hLat(y); if (Math.abs(h - hl) < 0.004) return 'latfold'; if (h < hl) return 'mifossa'; if (h < hl + 0.05) return 'lifossa'; }
      else if (y <= 0.035 && h < 0.08) return 'mifossa';
    }
    return 'perit'; }},
  {id:'thor', name:'Thoracic wall', step:99, d:0.027, win:-1, context:true, region(h, y){
    if (h < 0.018 && y > 0.3) return null;
    return y > cm(h) - 0.004 && h < 0.265 ? 'extic' : null; }},
];
const STEPS = ['Skin', 'Camper’s fascia', 'Scarpa’s fascia', 'External oblique', 'Internal oblique', 'Rectus abdominis', 'Transversus abdominis', 'Transversalis fascia', 'Extraperitoneal fat', 'Parietal peritoneum'];
const STEP_NOTE = ['Intact skin with surface landmarks.', 'Skin removed: the fatty superficial fascia.', 'Fatty layer removed: the membranous layer and the superficial vessels in it.', 'Superficial fascia removed: external oblique, its aponeurosis and the inguinal ligament.', 'External oblique removed: internal oblique, its aponeurosis over the rectus, and the inguinal canal contents.', 'Anterior rectus sheath opened: rectus abdominis with its tendinous intersections; transversus laterally.', 'Rectus removed: posterior rectus sheath, arcuate line and the epigastric vessels; nerves in the neurovascular plane.', 'All muscles removed: transversalis fascia with the deep inguinal ring.', 'Fascia removed: the preperitoneal fat (the plane of laparoscopic hernia repair).', 'Only the peritoneum remains. Use “Inside” to see the umbilical folds from the abdominal cavity.'];
// step-dissection windows: nested, rounded rectangles cut through successive layers (both sides)
const WC = [0.115, 0.13];
function inWin(k, h, y){
  const rx = 0.14 - 0.012 * k, ry = 0.165 - 0.016 * k, rr = 0.016;
  const dx = Math.max(0, Math.abs(h - WC[0]) - (rx - rr)), dy = Math.max(0, Math.abs(y - WC[1]) - (ry - rr));
  return dx * dx + dy * dy < rr * rr;
}

// ---------------------------------------------------------------- geometry of the trunk
function trunk(y){
  const Aw = 0.15 + 0.02 * Math.exp(-(((y + 0.01) / 0.07) ** 2)) - 0.012 * Math.exp(-(((y - 0.2) / 0.08) ** 2)) + 0.006 * sm((y - 0.3) / 0.12);
  const B = 0.1 + 0.012 * Math.exp(-(((y - 0.12) / 0.09) ** 2)) + 0.008 * sm((y - 0.3) / 0.12);
  return [Aw, B];
}
// point on the trunk at signed surface distance s, height y, depth d (inward); returns THREE.Vector3
function surf(s, y, d, out){
  const [a, b] = trunk(y), th = s / ((a + b) / 2);
  out = out || new THREE.Vector3();
  return out.set((a - d) * Math.sin(th), y, (b - d) * Math.cos(th));
}

// ---------------------------------------------------------------- tubes (bones, nerves, vessels)
const COL = {bone:'#e9e0c8', cart:'#c9d6dc', nerve:'#e6c04a', art:'#c8473e', vein:'#4f6fb0', cord:'#c98f7a', vas:'#e8dccb', fold:'#d8b2a8'};
function tubeDefs(){
  const T = [];
  const add = (k, pts, r, col, grp, opt = {}) => T.push(Object.assign({k, pts, r, col, grp}, opt));
  // costal margin and ribs
  add('costal', Array.from({length:16}, (_, i) => { const h = 0.012 + i * 0.0092; return [h, cm(h) + 0.002, 0.026]; }), 0.0048, COL.cart, 'bone');
  [[0.03, 0.06], [0.075, 0.06], [0.115, 0.07], [0.15, 0.075]].forEach(([h0, rise]) => add('ribs', [[h0, cm(h0) + 0.004, 0.026], [(h0 + 0.27) / 2, cm(h0) + rise * .6, 0.026], [0.27, cm(h0) + rise, 0.026]], 0.0052, COL.bone, 'bone'));
  add('ribs', [[0.2, 0.172, 0.026], [0.235, 0.19, 0.026], [0.27, 0.22, 0.026]], 0.0045, COL.bone, 'bone');
  add('ribs', [[0.24, 0.158, 0.026], [0.27, 0.18, 0.026]], 0.0042, COL.bone, 'bone');
  [[0.37, 0.1], [0.405, 0.095], [0.44, 0.09]].forEach(([y0, hc]) => add('ribs', [[0.016, y0, 0.026], [hc, y0 - 0.025, 0.026], [0.27, y0 + 0.02, 0.026]], 0.0052, COL.bone, 'bone'));
  add('crest', Array.from({length:12}, (_, i) => { const h = 0.125 + i * 0.0132; return [h, lo(h) - 0.004, 0.022]; }), 0.0055, COL.bone, 'bone');
  add('pubic', [[0.002, -0.004, 0.03], [0.015, -0.002, 0.03], [0.028, 0.0, 0.03], [0.06, -0.006, 0.055], [0.085, -0.01, 0.08]], 0.0068, COL.bone, 'bone');
  // nerves T7–T12 (thoracoabdominal and subcostal) in the neurovascular plane
  [[0.30, 'ta7'], [0.262, 'ta7'], [0.215, 'ta7'], [UMB, 'ta7'], [0.112, 'ta7'], [0.078, 't12']].forEach(([yM, k]) => {
    const hr = hrs(yM);
    add(k, [[0.27, yM + 0.085, 0.022], [0.2, yM + 0.06, 0.022], [0.13, yM + 0.03, 0.022], [hr + 0.006, yM + 0.006, 0.0225], [hr - 0.012, yM + 0.002, 0.0225], [0.016, yM, 0.0225]], 0.0012, COL.nerve, 'nerve');
    add(k, [[0.016, yM, 0.0225], [0.014, yM, 0.012], [0.02, yM - 0.004, 0.004]], 0.0009, COL.nerve, 'nerve');     // anterior cutaneous branch
    add(k, [[0.2, yM + 0.06, 0.022], [0.198, yM + 0.06, 0.008], [0.17, yM + 0.05, 0.0045]], 0.0009, COL.nerve, 'nerve'); // lateral cutaneous branch
    if (yM < 0.17) add('postic', [[0.27, yM + 0.089, 0.0222], [0.2, yM + 0.064, 0.0222], [0.15, yM + 0.044, 0.0222]], 0.0011, COL.art, 'art');
  });
  add('ih', [[0.27, 0.16, 0.022], [0.17, 0.115, 0.022], [0.12, 0.088, 0.0185], [0.08, 0.062, 0.0123], [0.045, 0.04, 0.0123], [0.036, 0.037, 0.005]], 0.0011, COL.nerve, 'nerve');
  add('ii', [[0.27, 0.142, 0.022], [0.16, 0.1, 0.022], [0.116, 0.072, 0.0185], [0.085, 0.05, 0.0121], [0.055, 0.032, 0.0121], [SR[0], SR[1] - 0.001, 0.0105], [0.036, 0.0, 0.0075], [0.038, -0.03, 0.0075]], 0.0011, COL.nerve, 'nerve');
  add('gf', [[DR[0] + 0.002, DR[1], 0.028], [0.065, 0.04, 0.019], [0.05, 0.03, 0.014], [SR[0] + 0.002, SR[1], 0.012]], 0.0008, COL.nerve, 'nerve');
  // arteries and venae comitantes
  const supepi = [[0.048, 0.37, 0.026], [0.046, 0.31, 0.0232], [0.043, 0.24, 0.0232], [0.04, 0.17, 0.0232]];
  const infepi = [[0.082, -0.01, 0.05], [DR[0] - 0.008, DR[1] - 0.004, 0.0285], [0.056, 0.098, 0.0237], [0.046, 0.13, 0.0232], [0.04, 0.17, 0.0232]];
  add('supepi', supepi, 0.0016, COL.art, 'art'); add('supepi', supepi.map(([h, y, d]) => [h + 0.004, y, d + 0.0003]), 0.0011, COL.vein, 'vein');
  add('infepi', infepi, 0.0019, COL.art, 'art'); add('infepi', infepi.map(([h, y, d]) => [h + 0.004, y + 0.001, d + 0.0003]), 0.0013, COL.vein, 'vein');
  add('musphren', [[0.048, 0.37, 0.026], [0.1, 0.27, 0.0285], [0.16, 0.2, 0.0285]], 0.0012, COL.art, 'art');
  add('dci', [[0.09, -0.006, 0.05], [0.11, 0.045, 0.028], [ASIS[0] + 0.006, ASIS[1] + 0.006, 0.0255], [0.2, lo(0.2) + 0.008, 0.0235]], 0.0014, COL.art, 'art');
  add('dci', [[0.13, 0.085, 0.022], [0.14, 0.13, 0.022], [0.145, 0.18, 0.022]], 0.001, COL.art, 'art');
  // superficial vessels in the fatty layer
  add('supf', [[0.075, -0.04, 0.0052], [0.06, 0.03, 0.0052], [0.04, 0.09, 0.0052], [0.025, 0.14, 0.0052]], 0.0011, COL.art, 'art', {sup:true});
  add('supf', [[0.08, -0.04, 0.0052], [0.1, 0.01, 0.0052], [0.125, 0.055, 0.0052]], 0.001, COL.art, 'art', {sup:true});
  add('supf', [[0.07, -0.04, 0.0052], [0.04, -0.03, 0.0052], [0.012, -0.022, 0.0052]], 0.001, COL.art, 'art', {sup:true});
  add('thoracoepi', [[0.075, -0.045, 0.0048], [0.07, 0.03, 0.0048], [0.08, 0.12, 0.0048], [0.12, 0.22, 0.0048], [0.17, 0.33, 0.0048], [0.2, 0.44, 0.0048]], 0.0016, COL.vein, 'vein', {sup:true});
  // spermatic cord, inside structures
  add('cord', [[DR[0], DR[1], 0.0255], [0.06, 0.035, 0.0175], [0.045, 0.024, 0.0128], [SR[0], SR[1], 0.0112], [0.032, 0.0, 0.0078], [0.03, -0.044, 0.0078]], 0.0042, COL.cord, 'cord');
  add('vas', [[DR[0], DR[1], 0.0285], [DR[0] - 0.004, DR[1] - 0.012, 0.035], [0.05, 0.018, 0.045], [0.03, 0.012, 0.065]], 0.0019, COL.vas, 'deep');
  add('testv', [[DR[0], DR[1], 0.0285], [0.085, 0.06, 0.055], [0.092, 0.095, 0.1], [0.09, 0.13, 0.15]], 0.0022, COL.vein, 'deep');
  add('extiliac', [[0.08, -0.012, 0.04], [0.092, 0.012, 0.085], [0.1, 0.035, 0.15]], 0.0042, COL.art, 'deep');
  add('extiliac', [[0.066, -0.014, 0.042], [0.078, 0.008, 0.087], [0.086, 0.03, 0.152]], 0.0048, COL.vein, 'deep');
  // umbilical folds (seen from inside)
  add('medumb', [[0.0, 0.0, 0.0345], [0.0, 0.07, 0.0345], [0.0, UMB - 0.004, 0.0345]], 0.0022, COL.fold, 'fold');
  add('medfold', Array.from({length:9}, (_, i) => { const y = -0.004 + i * (UMB - 0.004) / 8; return [hMed(y), y, 0.0345]; }), 0.0024, COL.fold, 'fold');
  add('latfold', [[hLat(0.045), 0.045, 0.0345], [hLat(0.075), 0.075, 0.0345], [hLat(0.1), 0.1, 0.0345]], 0.0026, COL.fold, 'fold');
  add('falciform', [[0.0, UMB + 0.004, 0.0345], [0.0, 0.22, 0.036], [0.0, 0.3, 0.038]], 0.0028, COL.fold, 'fold', {mid:true});
  return T;
}

// ---------------------------------------------------------------- painting
function paintLayer(L){
  const W = HALF, H = TH, n = W * H;
  const col = new Uint8ClampedArray(n * 4), ids = new Uint8Array(n), bump = new Uint8Array(n), rough = new Uint8Array(n);
  const keys = [null];
  const kidx = {};
  for (let r = 0; r < H; r++){
    const y = Y1 - (r + .5) * (Y1 - Y0) / H;
    for (let c = 0; c < W; c++){
      const h = (c + .5) * SMAX / W;
      const k = L.region(h, y);
      const i = r * W + c;
      if (!k) continue;
      let id = kidx[k]; if (id === undefined){ id = kidx[k] = keys.length; keys.push(k); }
      ids[i] = id;
      const p = P[k], lk = LOOK[p.look];
      let t = 0.5, b = 0.5;
      if (lk.p && p.ang){ const f = fibres(h, y, p.ang, lk.p); t = 0.5 + 0.5 * f; b = t; }
      else if (p.look === 'fat'){ const v = vnoise(h * 260, y * 260) * .65 + vnoise(h * 900, y * 900) * .35; t = sm((v - .35) / .4); b = t; }
      else { const v = vnoise(h * 700, y * 700) * .6 + vnoise(h * 90, y * 90) * .4; t = v; b = v; }
      let mul = 1;
      if (p.look === 'muscle'){ mul = 0.86 + 0.28 * vnoise(h * 45, y * 45); }   // fascicle shading
      if (p.look === 'skin'){ mul = 0.95 + 0.1 * vnoise(h * 30, y * 30); }
      const o = i * 4, lt = 1 - t;
      col[o] = (lk.c[0] * lt + lk.d[0] * t) * mul; col[o + 1] = (lk.c[1] * lt + lk.d[1] * t) * mul; col[o + 2] = (lk.c[2] * lt + lk.d[2] * t) * mul; col[o + 3] = 255;
      bump[i] = 128 + (b - .5) * 255 * lk.b;
      rough[i] = lk.r * 255;
    }
  }
  return {col, ids, bump, rough, keys};
}

// ---------------------------------------------------------------- the view
  // ---- tour
const TOURS = {}; TOURS.aaw = [
    {text:'This is the anterolateral abdominal wall, from the costal margin above to the inguinal ligament and iliac crest below. Use the slider under the figure to dissect it one layer at a time.', focus:['@0', '@front']},
    {text:'Under the skin, the superficial fascia has a fatty layer, Camper’s fascia, and below the umbilicus a membranous layer, Scarpa’s fascia, which fuses with the fascia lata of the thigh.', focus:['@2', 'scarpa']},
    {text:'The external oblique is the outermost muscle. Its fibres run down and forward, like hands in your front pockets, and become a broad aponeurosis whose lower edge is the inguinal ligament.', focus:['@3', 'eo']},
    {text:'Just above the pubic tubercle, a gap in the aponeurosis forms the superficial inguinal ring, where the spermatic cord emerges.', focus:['@3', 'sring']},
    {text:'The internal oblique lies beneath it, with its fibres fanning upward and forward, roughly at right angles to the external oblique.', focus:['@4', 'io']},
    {text:'Opening the rectus sheath shows the rectus abdominis, crossed by tendinous intersections at the xiphoid, the umbilicus and halfway between.', focus:['@5', 'ra']},
    {text:'Behind the rectus, the posterior sheath stops at the arcuate line. The inferior epigastric vessels enter the sheath there, and the segmental nerves run between the internal oblique and the transversus.', focus:['@6', 'arcuate']},
    {text:'The transversalis fascia lines the transversus. The deep inguinal ring, the entrance of the inguinal canal, is an opening in it above the midpoint of the inguinal ligament.', focus:['@7', 'deepring']},
    {text:'From inside the abdomen, five umbilical folds divide the lower wall into fossae. Indirect hernias begin lateral to the inferior epigastric vessels, direct hernias medial to them.', focus:['@9', '@inside', 'latfold']},
  ];

function mount(stage, key, api){
  if (key !== 'aaw'){ if (window.Regional && Regional.has(key)) return Regional.mount(stage, key, api); throw new Error('unknown region'); }
  const wrap = document.createElement('div'); wrap.className = 'view rgv';
  wrap.innerHTML = `<div class="rgc"></div><div class="rglabels"></div>
    <div class="rgload">Preparing the dissection…</div>
    <div class="rgtop"><div class="seg2" role="group" aria-label="Viewpoint">${[['front','Front'],['oblique','Oblique'],['side','Side'],['inside','Inside']].map(([v, l]) => `<button type="button" data-v="${v}" aria-pressed="${v === 'front'}">${l}</button>`).join('')}</div>
      <div class="seg2" role="group" aria-label="Dissection style"><button type="button" data-m="peel" aria-pressed="true">Peel</button><button type="button" data-m="step" aria-pressed="false">Step dissection</button></div></div>
    <div class="rgbar"><div class="rgdepth"><span>Depth</span><b></b><small></small></div><input type="range" min="0" max="9" step="1" value="0" aria-label="Dissection depth"><div class="rgticks">${STEPS.map((s, i) => `<button type="button" data-k="${i}" title="${esc(s)}"></button>`).join('')}</div></div>
    <div class="rgzoom"><button type="button" data-z="in" aria-label="Zoom in">+</button><button type="button" data-z="out" aria-label="Zoom out">−</button><button type="button" data-z="reset" aria-label="Reset view">⟲</button></div>`;
  stage.appendChild(wrap);
  const $ = s => wrap.querySelector(s);
  const st = {depth:0, mode:'peel', view:'front', show:{nerve:true, art:true, vein:true, bone:true, cord:true, deep:true, fold:true}, labels:true, overlay:new Set(), incision:null, hernia:null, sel:{L:new Set(), R:new Set()}, selKey:null, quiz:null, dirty:true, alive:true};
  try { st.labels = localStorage.getItem('corpus.labels') !== '0'; } catch(_){}

  const renderer = new THREE.WebGLRenderer({antialias:true, powerPreference:'high-performance'});
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.outputEncoding = THREE.sRGBEncoding; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.setClearColor(0x0b0b0c, 1);
  $('.rgc').appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.01, 20);
  const controls = new THREE.OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true; controls.dampingFactor = 0.085; controls.minDistance = 0.12; controls.maxDistance = 2.6;
  controls.addEventListener('change', () => { st.dirty = true; });
  scene.add(new THREE.HemisphereLight(0xfff4ee, 0x2a2d33, 0.7));
  const key1 = new THREE.DirectionalLight(0xffffff, 1.15); key1.position.set(0.6, 1.2, 1.4); scene.add(key1);
  const fill = new THREE.DirectionalLight(0xbfd0ff, 0.35); fill.position.set(-1.2, 0.3, 0.8); scene.add(fill);
  const back = new THREE.DirectionalLight(0xffe6dc, 0.55); back.position.set(0, 0.6, -1.5); scene.add(back);
  const root = new THREE.Group(); root.position.y = -0.17; scene.add(root);

  // ---- layer meshes
  const NS = 150, NY = 150;
  function layerGeo(L){
    const pos = new Float32Array((NS + 1) * (NY + 1) * 3), uv = new Float32Array((NS + 1) * (NY + 1) * 2), idx = [];
    const v = new THREE.Vector3();
    for (let j = 0; j <= NY; j++){
      const y = Y0 + (Y1 - Y0) * j / NY;
      for (let i = 0; i <= NS; i++){
        const s = -SMAX + 2 * SMAX * i / NS, h = Math.abs(s);
        let d = L.d;
        if (L.bulge){ const a = hla(y), b = hrs(y); if (h > a && h < b && y > lo(h) && y < rTop(h)) d -= 0.0045 * Math.sin(Math.PI * (h - a) / (b - a)) * sm((y - lo(h)) / 0.03) * sm((rTop(h) - y) / 0.03); }
        surf(s, y, d, v);
        const o = j * (NS + 1) + i; pos.set([v.x, v.y, v.z], o * 3); uv.set([i / NS, j / NY], o * 2);
      }
    }
    for (let j = 0; j < NY; j++) for (let i = 0; i < NS; i++){ const a = j * (NS + 1) + i, b = a + 1, c = a + NS + 1, d2 = c + 1; idx.push(a, b, d2, a, d2, c); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    return g;
  }
  const mkCanvas = () => { const c = document.createElement('canvas'); c.width = TW; c.height = TH; return c; };
  const LS = LAYERS.map(L => {
    const cv = mkCanvas(), bv = mkCanvas(), rv = mkCanvas();
    const tex = new THREE.CanvasTexture(cv); tex.encoding = THREE.sRGBEncoding; tex.anisotropy = 4;
    const btex = new THREE.CanvasTexture(bv), rtex = new THREE.CanvasTexture(rv);
    const mat = new THREE.MeshPhysicalMaterial({map:tex, bumpMap:btex, bumpScale:0.0006, roughnessMap:rtex, roughness:1, metalness:0, clearcoat:0.18, clearcoatRoughness:0.5, alphaTest:0.5, side:THREE.DoubleSide, transparent:false});
    const mesh = new THREE.Mesh(layerGeo(L), mat); mesh.visible = false; mesh.userData.L = L; root.add(mesh);
    return {L, cv, bv, rv, tex, btex, rtex, mat, mesh, data:null, alpha:null};
  });
  const byId = Object.fromEntries(LS.map(x => [x.L.id, x]));

  // composite one layer's painted half into its full textures (mirror, window, highlight, overlays)
  function compose(X){
    if (!X.data) X.data = paintLayer(X.L);
    const {col, ids, bump, rough, keys} = X.data;
    const g = X.cv.getContext('2d'), gb = X.bv.getContext('2d'), gr = X.rv.getContext('2d');
    const im = g.createImageData(TW, TH), ib = gb.createImageData(TW, TH), ir = gr.createImageData(TW, TH);
    const alpha = X.alpha || (X.alpha = new Uint8Array(TW * TH));
    const step = st.mode === 'step' && X.L.win >= 0, win = X.L.win;
    const selL = new Set([...st.sel.L].map(k => keys.indexOf(k)).filter(i => i > 0)), selR = new Set([...st.sel.R].map(k => keys.indexOf(k)).filter(i => i > 0));
    const derm = X.L.id === 'skin' && st.overlay.has('derm');
    const winCache = step ? new Uint8Array(HALF * TH) : null;
    if (step) for (let r = 0; r < TH; r++){ const y = Y1 - (r + .5) * (Y1 - Y0) / TH; for (let c = 0; c < HALF; c++) winCache[r * HALF + c] = inWin(win, (c + .5) * SMAX / HALF, y) ? 1 : 0; }
    for (let r = 0; r < TH; r++){
      for (let c = 0; c < TW; c++){
        const left = c >= HALF, hc = left ? c - HALF : HALF - 1 - c, i = r * HALF + hc, o = (r * TW + c) * 4, q = r * TW + c;
        const id = ids[i];
        if (!id || (step && winCache[i])){ im.data[o + 3] = 0; alpha[q] = 0; continue; }
        alpha[q] = id;
        let R = col[i * 4], G = col[i * 4 + 1], B = col[i * 4 + 2];
        if ((left ? selL : selR).has(id)){ R = R * .55 + 40; G = G * .55 + 150; B = B * .55 + 150; }
        if (derm){ const y = Y1 - (r + .5) * (Y1 - Y0) / TH, k = dermatome(hc * SMAX / HALF, y); if (k >= 0){ const tint = DERM_C[k % DERM_C.length]; R = R * .58 + tint[0] * .42; G = G * .58 + tint[1] * .42; B = B * .58 + tint[2] * .42; } }
        im.data[o] = R; im.data[o + 1] = G; im.data[o + 2] = B; im.data[o + 3] = 255;
        ib.data[o] = ib.data[o + 1] = ib.data[o + 2] = bump[i]; ib.data[o + 3] = 255;
        ir.data[o + 1] = rough[i]; ir.data[o + 3] = 255;
      }
    }
    g.putImageData(im, 0, 0); gb.putImageData(ib, 0, 0); gr.putImageData(ir, 0, 0);
    if (X.L.id === 'skin') drawOverlays(g);
    X.tex.needsUpdate = X.btex.needsUpdate = X.rtex.needsUpdate = true; st.dirty = true;
  }
  const px = (s, y) => [(s + SMAX) / (2 * SMAX) * TW, (Y1 - y) / (Y1 - Y0) * TH];
  // nerve paths define dermatome bands: T7, T8 … T12, L1 between successive nerves
  const DERM_Y = [0.30, 0.262, 0.215, UMB, 0.112, 0.078, 0.035];
  const DERM_C = [[236,120,120],[236,176,96],[216,214,96],[130,206,120],[100,190,210],[120,140,236],[190,120,226]];
  function nerveY(k, h){ const yM = DERM_Y[k]; const hr = hrs(yM); if (h < hr) return yM + (h / hr) * 0.006; if (h < 0.13) return yM + 0.006 + (h - hr) / (0.13 - hr) * 0.024; return yM + 0.03 + (h - 0.13) / 0.14 * 0.055; }
  function dermatome(h, y){ if (y < lo(h) - 0.03) return -1; for (let k = 0; k < DERM_Y.length; k++){ const a = nerveY(k, h); if (y > a + (k === 0 ? 0.03 : 0)) return k === 0 ? -1 : k - 1; } return 6; }
  function drawOverlays(g){
    g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
    const line = (pts, color, w = 3, dash = null) => { g.beginPath(); pts.forEach(([s, y], i) => { const [x, yy] = px(s, y); i ? g.lineTo(x, yy) : g.moveTo(x, yy); }); g.strokeStyle = color; g.lineWidth = w; g.setLineDash(dash || []); g.stroke(); };
    const text = (s, y, t, color = '#fff', size = 22) => { const [x, yy] = px(s, y); g.font = `600 ${size}px Inter, system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 5; g.strokeStyle = '#0009'; g.setLineDash([]); g.strokeText(t, x, yy); g.fillStyle = color; g.fillText(t, x, yy); };
    const dot = (s, y, color, r = 7) => { const [x, yy] = px(s, y); g.beginPath(); g.arc(x, yy, r, 0, 7); g.fillStyle = color; g.fill(); g.lineWidth = 2.5; g.strokeStyle = '#0008'; g.setLineDash([]); g.stroke(); };
    if (st.overlay.has('regions') || st.overlay.has('planes')){
      const mcl = [[0.095, 0.44], [0.08, 0.2], [0.068, 0.0]];
      if (st.overlay.has('regions')){
        line(mcl, '#ffffffd0', 3, [10, 8]); line(mcl.map(([h, y]) => [-h, y]), '#ffffffd0', 3, [10, 8]);
        line([[-0.25, 0.188], [0.25, 0.188]], '#ffffffd0', 3, [10, 8]); line([[-0.25, 0.112], [0.25, 0.112]], '#ffffffd0', 3, [10, 8]);
        [['R hypochondrium', -0.135, 0.245], ['Epigastric', 0, 0.255], ['L hypochondrium', 0.135, 0.245], ['R flank', -0.13, 0.15], ['Umbilical', 0, 0.172], ['L flank', 0.13, 0.15], ['R groin', -0.115, 0.08], ['Pubic', 0, 0.06], ['L groin', 0.115, 0.08]].forEach(([t, s, y]) => text(s, y, t, '#fff', 19));
      }
      if (st.overlay.has('planes')){
        [['Transpyloric plane · L1', 0.27, '#9fd3ff'], ['Subcostal plane · L3', 0.188, '#ffd27f'], ['Transumbilical · L3/4', UMB, '#ffffff'], ['Transtubercular · L5', 0.112, '#b6f09a']].forEach(([t, y, c]) => { line([[-0.26, y], [0.26, y]], c, 3, [14, 8]); text(0.17, y + 0.009, t, c, 17); });
        line([[0, -0.04], [0, 0.46]], '#ffffff90', 2.5, [6, 6]); text(-0.11, UMB + 0.03, 'RUQ', '#fff', 21); text(0.11, UMB + 0.03, 'LUQ', '#fff', 21); text(-0.11, UMB - 0.035, 'RLQ', '#fff', 21); text(0.11, UMB - 0.035, 'LLQ', '#fff', 21);
      }
    }
    if (st.overlay.has('derm')) DERM_Y.slice(0, 7).forEach((yM, k) => { const lab = ['T7','T8','T9','T10','T11','T12','L1'][k]; text(0.215, nerveY(k, 0.215) - 0.012, lab, '#fff', 20); text(-0.215, nerveY(k, 0.215) - 0.012, lab, '#fff', 20); });
    if (st.overlay.has('marks')){
      const mc = [-(ASIS[0] - (ASIS[0]) / 3), ASIS[1] + (UMB - ASIS[1]) / 3];
      line([[-ASIS[0], ASIS[1]], [0, UMB]], '#ffffff80', 2, [5, 5]);
      dot(mc[0], mc[1], '#ff6b6b'); text(mc[0] - 0.005, mc[1] - 0.016, 'McBurney', '#ffd0d0', 18);
      const mp = [-(hrs(0.26) + 0.003), cm(hrs(0.26) + 0.003)]; dot(mp[0], mp[1], '#7fe08a'); text(mp[0] - 0.01, mp[1] - 0.016, 'Murphy', '#c8f5cd', 18);
      dot(ASIS[0], ASIS[1], '#ffffff', 6); dot(-ASIS[0], ASIS[1], '#ffffff', 6); text(ASIS[0] + 0.03, ASIS[1] + 0.005, 'ASIS', '#fff', 17);
      dot(PT[0], PT[1], '#ffffff', 6); text(PT[0] + 0.03, PT[1] - 0.006, 'Pubic tubercle', '#fff', 16);
      const mi = [(ASIS[0] + 0) / 2, ASIS[1] / 2 - 0.022]; dot(mi[0], mi[1], '#ff9f6b', 6); text(mi[0] + 0.035, mi[1] - 0.012, 'Mid-inguinal pt', '#ffd8c2', 16);
      dot(0, 0.30, '#fff', 5); text(0.035, 0.3, 'Xiphoid', '#fff', 16);
    }
    if (st.incision){
      const I = INCISIONS.find(x => x[0] === st.incision);
      if (I[2].length === 1){ [[0, UMB], [-0.12, 0.11], [0.12, 0.11], [-0.075, 0.03]].forEach(([s, y], i) => dot(s, y, i ? '#ffd166' : '#ff5c7a', i ? 9 : 12)); }
      else { line(I[2], '#2b0a10', 11); line(I[2], '#ff5c7a', 6); }
    }
    g.restore();
  }

  // ---- tubes
  const TUBES = tubeDefs();
  const tubeMeshes = [];
  const tmpV = new THREE.Vector3();
  TUBES.forEach(T => {
    [1, -1].forEach(side => {
      if (T.mid && side < 0) return;
      const pts = T.pts.map(([h, y, d]) => surf(side * h, y, d, new THREE.Vector3()));
      const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
      const geo = new THREE.TubeGeometry(curve, Math.max(8, T.pts.length * 10), T.r, 10, false);
      const m = new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({color:T.col, roughness:T.grp === 'bone' ? .55 : .35, clearcoat:.4, clearcoatRoughness:.4}));
      m.userData = {T, side: side > 0 ? 'L' : 'R'};
      root.add(m); tubeMeshes.push(m);
    });
  });
  // sternum and xiphoid
  const sternMat = new THREE.MeshPhysicalMaterial({color:COL.bone, roughness:.55, clearcoat:.3});
  function plate(y0, y1, w0, w1, d, th, kk){
    const g = new THREE.BufferGeometry(), N = 12, pos = [], idx = [];
    for (let j = 0; j <= N; j++){ const y = y0 + (y1 - y0) * j / N, w = w0 + (w1 - w0) * j / N; for (const s of [-w, -w / 2, 0, w / 2, w]){ const v = surf(s, y, d); pos.push(v.x, v.y, v.z); } }
    for (let j = 0; j < N; j++) for (let i = 0; i < 4; i++){ const a = j * 5 + i, b = a + 1, c = a + 5, e = c + 1; idx.push(a, b, e, a, e, c); }
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.Mesh(g, sternMat.clone()); m.material.side = THREE.DoubleSide; m.userData = {T:{k:kk, grp:'bone'}, side:'L'}; root.add(m); tubeMeshes.push(m);
  }
  plate(0.335, 0.47, 0.017, 0.019, 0.011, 0, 'sternum');
  plate(0.298, 0.335, 0.004, 0.012, 0.018, 0, 'xiphoid');
  // ASIS & pubic tubercle knobs
  [[ASIS, 0.021, 0.0072, 'asis'], [PT, 0.026, 0.0052, 'pubic']].forEach(([[h, y], d, r, kk]) => [1, -1].forEach(sd => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), sternMat.clone()); surf(sd * h, y, d, m.position); m.userData = {T:{k:kk, grp:'bone'}, side: sd > 0 ? 'L' : 'R'}; root.add(m); tubeMeshes.push(m); }));
  // hernia marker
  const marker = new THREE.Mesh(new THREE.TorusGeometry(0.009, 0.0016, 10, 40), new THREE.MeshBasicMaterial({color:0xff5c7a}));
  marker.visible = false; root.add(marker);

  // ---- visibility
  function applyVis(){
    LS.forEach(X => {
      const L = X.L;
      const vis = L.context ? true : (st.mode === 'step' ? true : L.step >= st.depth);
      X.mesh.visible = vis;
      if (vis && !X.data) compose(X);
    });
    tubeMeshes.forEach(m => { const T = m.userData.T; m.visible = !!st.show[T.grp] && !(T.sup && st.mode === 'peel' && st.depth >= 3); });
    updateHud(); st.dirty = true;
  }
  function recompose(ids){ LS.forEach(X => { if ((!ids || ids.includes(X.L.id)) && X.data) compose(X); }); }

  // ---- camera
  const VIEWS = {front:[[0, 0.0, 1.15], [0, -0.02, 0.05]], oblique:[[0.66, 0.1, 0.86], [0, -0.02, 0.03]], side:[[1.08, 0.02, 0.1], [0, -0.02, 0.0]], inside:[[0, -0.125, -0.38], [0, -0.125, 0.08]]};
  let fly = null;
  function setView(v, instant){
    st.view = v; const [p, t] = VIEWS[v];
    const from = {p:camera.position.clone(), t:controls.target.clone()}, to = {p:new THREE.Vector3(...p), t:new THREE.Vector3(...t)};
    if (instant){ camera.position.copy(to.p); controls.target.copy(to.t); controls.update(); }
    else fly = {from, to, t0:performance.now()};
    wrap.querySelectorAll('[data-v]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === v)));
    st.dirty = true;
  }

  // ---- picking
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  function pick(e){
    const r = renderer.domElement.getBoundingClientRect();
    ndc.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const objs = LS.filter(X => X.mesh.visible).map(X => X.mesh).concat(tubeMeshes.filter(m => m.visible));
    const hits = ray.intersectObjects(objs, false);
    for (const hit of hits){
      const m = hit.object;
      if (m.userData.T) return {k:m.userData.T.k, side:m.userData.side, tube:true};
      const X = LS.find(x => x.mesh === m), uv = hit.uv;
      const c = Math.min(TW - 1, Math.floor(uv.x * TW)), r2 = Math.min(TH - 1, Math.floor((1 - uv.y) * TH));
      const id = X.alpha[r2 * TW + c];
      if (!id) continue;
      return {k:X.data.keys[id], side: c >= HALF ? 'L' : 'R', layer:X.L.id};
    }
    return null;
  }
  const cv = renderer.domElement;
  let down = null;
  cv.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; });
  cv.addEventListener('pointermove', e => {
    if (e.buttons) return;
    const p = pick(e);
    if (p){ const info = P[p.k] || TUBEPARTS[p.k]; api.tip(e, info.name, (p.side === 'L' ? 'Left' : 'Right') + ' side · click for details'); cv.style.cursor = 'pointer'; }
    else { api.tip(null); cv.style.cursor = 'grab'; }
  });
  cv.addEventListener('pointerleave', () => api.tip(null));
  cv.addEventListener('pointerup', e => {
    if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 5) return;
    const p = pick(e);
    if (st.quiz){ if (p) quizAnswer(p.k); return; }
    if (!p){ select(null); return; }
    select(p.k);
  });

  // ---- selection & cards
  function card(k){
    const I = P[k] || TUBEPARTS[k]; if (!I) return null;
    const facts = I.f ? `<dl class="rgf">${Object.entries(I.f).map(([a, b]) => `<dt>${esc(a)}</dt><dd>${esc(b)}</dd>`).join('')}</dl>` : '';
    const L = P[k] ? LAYERS.find(L => !L.context && paintsKey(L, k)) : null;
    const layer = L ? (I.inside ? 'Seen from inside' : STEPS[Math.min(9, L.step)]) : ({bone:'Skeleton', nerve:'Nerve', art:'Artery', vein:'Vein', cord:'Inguinal canal', deep:'Deep to the peritoneum', fold:'Seen from inside'})[(TUBES.find(t => t.k === k) || {grp:'bone'}).grp];
    return {kicker:'Anterolateral abdominal wall · ' + layer, title:I.name,
      html:`<p>${esc(I.desc)}</p>${facts}${I.clin ? `<h4 class="rgh">Clinical</h4><p>${esc(I.clin)}</p>` : ''}<div class="go">${(I.next || []).map(([g, l]) => `<button class="btn" data-go="${g}">${esc(l)} →</button>`).join('')}${L && P[k] ? `<button class="btn ghost" data-act="expose">Show this layer</button>` : ''}</div>`,
      onAct:a => { if (a === 'expose' && L) expose(k); }};
  }
  const KEYS_OF = {};
  function paintsKey(L, k){
    if (!KEYS_OF[L.id]){ const s = new Set(); for (let y = Y0; y < Y1; y += 0.0025) for (let h = 0; h < SMAX; h += 0.0025){ const r = L.region(h, y); if (r) s.add(r); } KEYS_OF[L.id] = s; }
    return KEYS_OF[L.id].has(k);
  }
  function layerOf(k){ return LAYERS.find(L => !L.context && paintsKey(L, k)); }
  function expose(k){
    const L = layerOf(k); if (!L) return;
    if (st.mode === 'step') setMode('peel');
    setDepth(Math.min(9, L.step));
    if (P[k] && P[k].inside) setView('inside');
    else if (st.view === 'inside') setView('front');
  }
  function select(k, open = true){
    st.selKey = k;
    const prev = [...st.sel.L, ...st.sel.R];
    st.sel = {L:new Set(k && P[k] ? [k] : []), R:new Set(k && P[k] ? [k] : [])};
    tubeMeshes.forEach(m => { const on = k && m.userData.T.k === k; m.material.emissive = new THREE.Color(on ? 0x2a8fa0 : 0x000000); });
    recompose(LAYERS.filter(L => prev.some(p => paintsKey(L, p)) || (k && paintsKey(L, k))).map(L => L.id));
    if (open) api.select(k ? card(k) : null);
    renderLabels(); st.dirty = true;
  }
  function highlightAction(a){
    const A2 = ACTIONS.find(x => x[0] === a); if (!A2) return;
    st.sel = {L:new Set(A2[2].L), R:new Set(A2[2].R)};
    if (st.mode !== 'step') setMode('step'); else recompose();
    api.select({kicker:'Muscle action', title:A2[1], html:`<p>${esc(A2[3])}</p><p class="empty">Highlighted muscles (step dissection shows every layer at once). Remember the patient’s right is on your left in the front view.</p>`});
  }

  // ---- labels
  const lab = $('.rglabels');
  const ANCH = new Map();
  function anchorsForStep(){
    // peel: the parts painted in the shallowest visible layer group (and rectus/pyramidalis together)
    const out = [];
    if (st.mode === 'peel'){
      LAYERS.filter(L => !L.context && L.step === st.depth).forEach(L => KEYS_OF[L.id] || paintsKey(L, 'x'));
      const keys = new Set(); LAYERS.filter(L => !L.context && L.step === st.depth).forEach(L => KEYS_OF[L.id].forEach(k => keys.add(k)));
      if (st.view === 'inside') LAYERS.filter(L => L.id === 'perit').forEach(L => KEYS_OF[L.id].forEach(k => keys.add(k)));
      keys.forEach(k => { const I = P[k]; if (!I || !I.at || (I.inside && st.view !== 'inside') || (!I.inside && st.view === 'inside' && st.depth < 9)) return; const L = layerOf(k); out.push({k, h:I.at[0], y:I.at[1], d:L.d - (L.bulge ? 0.004 : 0)}); });
    } else {
      // step: find where each layer is the topmost visible one, on the patient's left side
      const best = {};
      for (let y = 0.0; y < 0.36; y += 0.006) for (let h = 0.004; h < 0.25; h += 0.005){
        for (const L of LAYERS){ if (L.context) continue; const k = L.region(h, y); if (!k) continue; if (L.win >= 0 && inWin(L.win, h, y)) continue;
          const bb = best[L.id] || (best[L.id] = {n:0, h:0, y:0, pts:[]}); bb.pts.push([h, y, k]); break; }
      }
      Object.entries(best).forEach(([id, b]) => { const L = LAYERS.find(x => x.id === id); const cx = b.pts.reduce((a, p) => a + p[0], 0) / b.pts.length, cy = b.pts.reduce((a, p) => a + p[1], 0) / b.pts.length; let pb = b.pts[0], bd = 1e9; b.pts.forEach(p => { const dd = (p[0] - cx) ** 2 + (p[1] - cy) ** 2; if (dd < bd){ bd = dd; pb = p; } }); out.push({k:pb[2], h:pb[0], y:pb[1], d:L.d - (L.bulge ? 0.004 : 0), title:L.name}); });
    }
    if (st.show.nerve && st.mode === 'peel' && st.depth >= 4 && st.depth <= 6 && st.view !== 'inside') [['ta7', 0.21, 0.215 + 0.045, 0.022], ['ih', 0.08, 0.062, 0.0123], ['ii', 0.065, 0.038, 0.0121]].forEach(([k, h, y, d]) => out.push({k, h, y, d, tube:true}));
    if (st.mode === 'peel' && st.depth === 6 && st.view !== 'inside' && st.show.art) [['supepi', 0.043, 0.27, 0.0232], ['infepi', 0.052, 0.115, 0.0235]].forEach(([k, h, y, d]) => out.push({k, h, y, d, tube:true}));
    if (st.view === 'inside' && st.show.deep) [['vas', 0.05, 0.018, 0.045], ['testv', 0.088, 0.07, 0.07], ['extiliac', 0.092, 0.012, 0.085]].forEach(([k, h, y, d]) => out.push({k, h, y, d, tube:true}));
    if (st.mode === 'peel' && st.depth >= 4 && st.depth <= 6 && st.show.cord && st.view !== 'inside') out.push({k:'cord', h:0.05, y:0.028, d:0.012, tube:true});
    return out;
  }
  let labelSet = [];
  function renderLabels(){
    lab.innerHTML = ''; labelSet = [];
    if (!st.labels || st.quiz) return;
    anchorsForStep().forEach(a => {
      const I = P[a.k] || TUBEPARTS[a.k]; if (!I) return;
      const side = st.view === 'inside' ? -1 : 1;    // labels on the side that faces the camera's right
      const el = document.createElement('button'); el.type = 'button'; el.className = 'rglab' + (st.selKey === a.k ? ' on' : '');
      el.innerHTML = `<i></i><span>${esc((a.title && st.mode === 'step' ? a.title : I.name).replace(/\s*\(.*?\)\s*/g, ' ').trim())}</span>`;
      el.onclick = () => select(a.k);
      lab.appendChild(el);
      labelSet.push({el, p:surf(side * a.h, a.y, a.d - 0.001), k:a.k});
    });
    placeLabels();
  }
  const proj = new THREE.Vector3();
  function placeLabels(){
    const w = cv.clientWidth, h = cv.clientHeight; const boxes = [];
    labelSet.forEach(L => {
      proj.copy(L.p); proj.y += root.position.y; proj.project(camera);
      const camDir = camera.position.clone().sub(new THREE.Vector3(L.p.x, L.p.y + root.position.y, L.p.z));
      const nrm = new THREE.Vector3(L.p.x, 0, L.p.z).normalize();
      const facing = st.view === 'inside' ? nrm.dot(camDir) < 0 : nrm.dot(camDir) > 0;
      if (proj.z > 1 || !facing){ L.el.style.display = 'none'; return; }
      let x = (proj.x + 1) / 2 * w, y = (1 - proj.y) / 2 * h;
      L.el.style.display = '';
      const sp = L.el.lastElementChild, bw = (sp && sp.offsetWidth || 110) + 12, bh = (sp && sp.offsetHeight || 22) + 4;
      let ly = y - bh / 2;
      for (let tries = 0; tries < 12; tries++){ const hit = boxes.find(b => x + 10 < b.x + b.w && x + 10 + bw > b.x && ly < b.y + b.h && ly + bh > b.y); if (!hit) break; ly = hit.y + hit.h + 4; }
      boxes.push({x:x + 10, y:ly, w:bw, h:bh});
      L.el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
      L.el.style.setProperty('--dy', (ly - (y - bh / 2)).toFixed(1) + 'px');
    });
  }

  // ---- HUD
  const range = $('.rgbar input');
  function updateHud(){
    range.value = st.depth; range.disabled = st.mode === 'step';
    $('.rgdepth b').textContent = st.mode === 'step' ? 'Step dissection' : STEPS[st.depth];
    $('.rgdepth small').textContent = st.mode === 'step' ? 'Each layer is cut back a little further than the one above it, so every layer shows at once.' : STEP_NOTE[st.depth];
    wrap.querySelectorAll('.rgticks button').forEach(b => b.classList.toggle('on', +b.dataset.k <= st.depth));
    wrap.querySelectorAll('[data-m]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.m === st.mode)));
  }
  function setDepth(k){ st.depth = clamp(k | 0, 0, 9); applyVis(); renderLabels(); syncCtl(); }
  function setMode(m){ st.mode = m; if (m === 'step' && st.view === 'inside') setView('front'); LS.forEach(X => { if (X.data) compose(X); }); applyVis(); renderLabels(); syncCtl(); }
  range.addEventListener('input', () => setDepth(+range.value));
  wrap.querySelector('.rgticks').addEventListener('click', e => { const b = e.target.closest('[data-k]'); if (b){ if (st.mode === 'step') setMode('peel'); setDepth(+b.dataset.k); } });
  wrap.querySelector('.rgtop').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.v){ setView(b.dataset.v); setTimeout(renderLabels, 650); } if (b.dataset.m) setMode(b.dataset.m); });
  wrap.querySelector('.rgzoom').addEventListener('click', e => { const b = e.target.closest('[data-z]'); if (!b) return; if (b.dataset.z === 'reset'){ setView(st.view); return; } const dir = camera.position.clone().sub(controls.target).multiplyScalar(b.dataset.z === 'in' ? .75 : 1.33); camera.position.copy(controls.target).add(dir); controls.update(); st.dirty = true; });
  document.addEventListener('keydown', onKey);
  function onKey(e){ if (!st.alive || (e.target.closest && e.target.closest('input,select,textarea'))) return; if (e.key === 'ArrowDown' || e.key === 'PageDown'){ if (st.mode === 'peel'){ e.preventDefault(); setDepth(st.depth + 1); } } else if (e.key === 'ArrowUp' || e.key === 'PageUp'){ if (st.mode === 'peel'){ e.preventDefault(); setDepth(st.depth - 1); } } }

  // ---- loop
  function resize(){ const w = wrap.clientWidth, h = wrap.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); cv.style.width = w + 'px'; cv.style.height = h + 'px'; camera.aspect = w / h; camera.fov = w / h < 0.9 ? 42 : 30; camera.updateProjectionMatrix(); st.dirty = true; }
  const ro = new ResizeObserver(resize); ro.observe(wrap);
  let raf = 0;
  function frame(now){
    if (!st.alive) return;
    raf = requestAnimationFrame(frame);
    if (fly){ const t = sm((now - fly.t0) / 600); camera.position.lerpVectors(fly.from.p, fly.to.p, t); controls.target.lerpVectors(fly.from.t, fly.to.t, t); if (t >= 1) fly = null; st.dirty = true; }
    controls.update();
    if (marker.visible){ marker.scale.setScalar(1 + 0.18 * Math.sin(now / 220)); st.dirty = true; }
    if (!st.dirty) return;
    st.dirty = false; renderer.render(scene, camera); placeLabels();
  }

  // ---- start (paint the first layer straight away, the rest in idle time)
  resize(); setView('front', true);
  requestAnimationFrame(() => { applyVis(); renderLabels(); $('.rgload').remove(); raf = requestAnimationFrame(frame);
    const idle = window.requestIdleCallback || (f => setTimeout(f, 60));
    const queue = LS.filter(X => !X.data);
    const next = () => { if (!st.alive) return; const X = queue.shift(); if (!X) return; if (!X.data){ X.data = paintLayer(X.L); if (X.mesh.visible) compose(X); } idle(next); };
    idle(next);
  });

  // ---- quiz
  function quizNext(){
    const pool = anchorsForStep().filter(a => P[a.k]);
    if (!pool.length){ api.select({kicker:'Quiz', title:'Nothing to ask here', html:'<p>Move to a layer with labelled structures first.</p>'}); return; }
    const t = pool[Math.floor(Math.random() * pool.length)].k;
    st.quiz = Object.assign(st.quiz || {n:0, score:0}, {t}); renderLabels();
    api.select({kicker:`Quiz · ${st.quiz.score}/${st.quiz.n}`, title:`Click the ${P[t].name.replace(/\s*\(.*?\)/g, '')}`, html:'<p class="empty">Labels are hidden. Click the structure in the 3D view.</p><div class="go"><button class="btn ghost" data-act="skip">Skip</button><button class="btn ghost" data-act="stop">End quiz</button></div>', onAct:a => a === 'skip' ? quizNext() : endQuiz()});
  }
  function quizAnswer(k){
    const ok = k === st.quiz.t; st.quiz.n++; if (ok) st.quiz.score++;
    const t = st.quiz.t; select(t, false);
    api.select({kicker:`Quiz · ${st.quiz.score}/${st.quiz.n}`, title: ok ? 'Correct' : `Not quite: that was the ${(P[k] || TUBEPARTS[k]).name.replace(/\s*\(.*?\)/g, '')}`, html:`<p>${ok ? '' : `The ${esc(P[t].name)} is highlighted now. `}${esc(P[t].desc.split('. ')[0])}.</p><div class="go"><button class="btn" data-act="next">Next question</button><button class="btn ghost" data-act="stop">End quiz</button></div>`, onAct:a => a === 'next' ? quizNext() : endQuiz()});
  }
  function endQuiz(){ st.quiz = null; select(null); renderLabels(); }

  // ---- Explore panel
  let ctlEl = null;
  function syncCtl(){ if (!ctlEl || !ctlEl.isConnected) return; ctlEl.querySelectorAll('[data-depth]').forEach(b => b.setAttribute('aria-pressed', String(st.mode === 'peel' && +b.dataset.depth === st.depth))); }
  function renderControls(el){
    ctlEl = el;
    const mods = (arr, attr, kind) => `<div class="mods">${arr.map(([v, l]) => `<button class="mod" data-kind="${kind}" ${attr}="${v}">${esc(l)}</button>`).join('')}</div>`;
    el.innerHTML = `<h3>Dissect layer by layer</h3><p class="empty" style="margin:0 0 8px">Also: the slider under the figure, or the ↑ ↓ keys.</p><div class="mods">${STEPS.map((s, i) => `<button class="mod" data-kind="state" data-depth="${i}" aria-pressed="${st.mode === 'peel' && i === st.depth}">${i + 1}. ${esc(s)}</button>`).join('')}</div>
      <h3>Show</h3><div class="rgtogs">${[['nerve','Nerves'],['art','Arteries'],['vein','Veins'],['bone','Bones'],['cord','Spermatic cord'],['deep','Deep structures (inside view)'],['fold','Umbilical folds']].map(([k, l]) => `<label class="tog"><input type="checkbox" data-show="${k}" ${st.show[k] ? 'checked' : ''}> ${l}</label>`).join('')}<label class="tog"><input type="checkbox" id="rgLab" ${st.labels ? 'checked' : ''}> Labels</label></div>
      <h3>Surface anatomy</h3><p class="empty" style="margin:0 0 8px">Drawn on the skin (switches to the skin layer).</p><div class="rgtogs">${[['regions','Nine regions'],['planes','Planes & quadrants'],['derm','Dermatomes T7–L1'],['marks','Landmarks & clinical points']].map(([k, l]) => `<label class="tog"><input type="checkbox" data-ov="${k}" ${st.overlay.has(k) ? 'checked' : ''}> ${l}</label>`).join('')}</div>
      <h3>Surgical incisions</h3>${mods(INCISIONS.map(i => [i[0], i[1]]), 'data-inc', 'drug')}
      <h3>Hernias</h3>${mods(HERNIA.map(i => [i[0], i[1]]), 'data-her', 'disease')}
      <h3>What the muscles do</h3>${mods(ACTIONS.map(a => [a[0], a[1]]), 'data-act2', 'hormone')}
      <h3>Go deeper</h3><div class="mods"><button class="mod" data-kind="state" data-go="st:rectsheath">Rectus sheath in cross-section →</button><button class="mod" data-kind="state" data-go="st:inguinal">Inguinal canal →</button><button class="mod" data-kind="state" data-go="st:spermcord">Spermatic cord →</button></div>
      <h3>Test yourself</h3><button class="btn ghost" id="rgQuiz">Quiz: find the structure</button>`;
    el.querySelectorAll('[data-depth]').forEach(b => b.onclick = () => { if (st.mode === 'step') setMode('peel'); if (st.view === 'inside' && +b.dataset.depth < 9) setView('front'); setDepth(+b.dataset.depth); });
    el.querySelectorAll('[data-show]').forEach(b => b.onchange = () => { st.show[b.dataset.show] = b.checked; applyVis(); renderLabels(); });
    el.querySelector('#rgLab').onchange = e => { st.labels = e.target.checked; try { localStorage.setItem('corpus.labels', st.labels ? '1' : '0'); } catch(_){} renderLabels(); };
    el.querySelectorAll('[data-ov]').forEach(b => b.onchange = () => { b.checked ? st.overlay.add(b.dataset.ov) : st.overlay.delete(b.dataset.ov); if (b.checked){ if (st.mode === 'step') setMode('peel'); setDepth(0); if (st.view === 'inside') setView('front'); } recompose(['skin']); });
    el.querySelectorAll('[data-inc]').forEach(b => b.onclick = () => showIncision(b.dataset.inc));
    el.querySelectorAll('[data-her]').forEach(b => b.onclick = () => showHernia(b.dataset.her));
    el.querySelectorAll('[data-act2]').forEach(b => b.onclick = () => highlightAction(b.dataset.act2));
    el.querySelector('#rgQuiz').onclick = () => quizNext();
  }
  function showIncision(id){
    const I = INCISIONS.find(x => x[0] === id); st.incision = id; marker.visible = false;
    if (st.mode === 'step') setMode('peel');
    if (st.view === 'inside') setView('front');
    setDepth(0); recompose(['skin']);
    api.select({kicker:'Surgical incision', title:I[1], html:`<p>${esc(I[3])}</p><dl class="rgf"><dt>Layers / risks</dt><dd>${esc(I[4])}</dd></dl><div class="go"><button class="btn ghost" data-act="clear">Clear incision</button><button class="btn ghost" data-act="deeper">Peel back the layers</button></div>`, onAct:a => { if (a === 'clear'){ st.incision = null; recompose(['skin']); api.select(null); } if (a === 'deeper') setDepth(3); }});
  }
  function showHernia(id){
    const H = HERNIA.find(x => x[0] === id); st.incision = null; recompose(['skin']);
    if (st.mode === 'step') setMode('peel');
    const inside = ['indirect', 'direct', 'femoral'].includes(id);
    setDepth(inside ? 9 : H[3]);
    setView(inside ? 'inside' : 'front');
    const side = inside ? -1 : 1;
    surf(side * H[2][0], H[2][1], inside ? 0.036 : -0.002, marker.position);
    marker.lookAt(surf(side * H[2][0], H[2][1], inside ? 0.1 : -0.1).add(root.position));
    marker.visible = true;
    setTimeout(renderLabels, 650);
    api.select({kicker:'Hernia', title:H[1] + ' hernia', html:`<p>${esc(H[4])}</p>${inside ? '<p class="empty">Shown from inside the abdomen (laparoscopic view): the patient’s right groin is on your right.</p>' : ''}<div class="go">${['indirect','direct','femoral'].includes(id) ? '<button class="btn" data-go="st:inguinal">Inguinal canal & hernia routes →</button>' : ''}<button class="btn ghost" data-act="clear">Hide marker</button></div>`, onAct:a => { if (a === 'clear'){ marker.visible = false; st.dirty = true; } }});
  }

  const tour = TOURS.aaw;
  function focus(ids){
    ids = ids || [];
    let view = null, sel = null;
    ids.forEach(x => { if (/^@\d$/.test(x)){ if (st.mode === 'step') setMode('peel'); setDepth(+x.slice(1)); } else if (x.startsWith('@')) view = x.slice(1); else sel = x; });
    setView(view || (st.depth === 9 && sel && P[sel] && P[sel].inside ? 'inside' : 'front'));
    setTimeout(renderLabels, 650);
    if (sel) select(sel, false); else select(null, false);
  }

  return {
    tour,
    destroy(){ st.alive = false; cancelAnimationFrame(raf); ro.disconnect(); document.removeEventListener('keydown', onKey); controls.dispose();
      scene.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material){ ['map','bumpMap','roughnessMap'].forEach(k => o.material[k] && o.material[k].dispose()); o.material.dispose(); } });
      renderer.dispose(); renderer.forceContextLoss && renderer.forceContextLoss(); wrap.remove(); api.tip(null); },
    focus, controls: renderControls,
    selectById(k){ if (P[k] || TUBEPARTS[k]){ if (P[k]) expose(k); select(k); } },
    st,
  };
}

// ---------------------------------------------------------------- metadata for the app shell
const META = {
  aaw:{title:'Anterolateral abdominal wall', kicker:'Regional anatomy · 3D dissection', sub:'Peel the wall from skin to peritoneum: muscles, fibre directions, rectus sheath, inguinal region, nerves, vessels, surface anatomy, incisions and hernias.', fig:'3D layered dissection of the anterior and lateral abdominal wall (adult male), viewed from the front'},
};
function figKey(SW, k){
  if (k && k !== 'aaw') return [
    [SW.hand, '<b>Drag</b> to rotate, <b>scroll or pinch</b> to zoom, <b>right-drag</b> to move. <b>Double-click</b> a structure to zoom to it.'],
    [SW.hand, '<b>Dissection slider</b> (or ↑ ↓) removes one layer at a time, from skin to bone. Layers are worked out from the model itself: whatever can be seen from outside is removed first.'],
    [SW.sq('#a3433a'), '<b>Red, finely striated</b> = muscle belly (stripes follow the fibres); <b>off-white</b> = tendon or aponeurosis.'],
    [SW.sq('#e6dcc4'), '<b>Ivory</b> = bone; <b>pale blue</b> = cartilage; <b>grey-green</b> = ligaments and joint capsules.'],
    [SW.line('#e9c64a'), '<b>Yellow</b> = nerves; <b>red</b> = arteries; <b>blue</b> = veins.'],
    [SW.sq('#e0473c'), '<b>Origin & insertion:</b> select a muscle and press the button to paint its origin (red) and insertion (blue) on the bones.'],
    [SW.hand, '<b>Click anything</b> for origin, insertion, action, innervation and blood supply. <b>Explore</b> has systems, colour by action, section planes and a quiz.'],
  ];
  return [
    [SW.hand, '<b>Drag</b> to rotate, <b>scroll or pinch</b> to zoom, <b>right-drag</b> to move. <b>Inside</b> shows the wall from the abdominal cavity.'],
    [SW.hand, '<b>Depth slider</b> (or ↑ ↓) removes one layer at a time. <b>Step dissection</b> cuts each layer back further than the one above it, so all layers show at once.'],
    [SW.sq('#b0423a'), '<b>Red with fine stripes</b> = muscle. The stripes show the direction of its fibres.'],
    [SW.sq('#e2e0d8'), '<b>Glistening white</b> = aponeurosis, ligament or tendinous intersection.'],
    [SW.sq('#e6bd60'), '<b>Yellow</b> = fat (superficial fatty layer, preperitoneal fat).'],
    [SW.line('#e6c04a'), '<b>Yellow cords</b> = nerves; <b>red</b> = arteries; <b>blue</b> = veins; <b>pink cord</b> = spermatic cord.'],
    [SW.hand, '<b>Click anything</b> for its attachments, nerve supply, blood supply, actions and clinical notes. More in <b>Explore</b>: surface anatomy, incisions, hernias, actions and a quiz.'],
  ];
}
// search index entries
const INDEX = [...Object.entries(P).map(([k, p]) => ({t:p.name, s:'Abdominal wall · ' + p.desc.split('. ')[0], x:[p.desc, p.clin || '', Object.values(p.f || {}).join(' ')].join(' '), k:'region', go:'rg:aaw', o:{select:k}})),
  ...Object.entries(TUBEPARTS).map(([k, p]) => ({t:p.name, s:'Abdominal wall · ' + p.desc.split('. ')[0], x:[p.desc, p.clin || ''].join(' '), k:'region', go:'rg:aaw', o:{select:k}})),
  ...HERNIA.map(h => ({t:h[1] + ' hernia', s:'Abdominal wall · ' + h[4].split('. ')[0], x:h[4], k:'region', go:'rg:aaw', o:{select:'inglig'}})),
  ...INCISIONS.map(i => ({t:i[1] + ' incision', s:'Abdominal wall · ' + i[3].split('. ')[0], x:i[3], k:'region', go:'rg:aaw', o:{select:'skin'}}))];

const ALL = Object.assign({}, window.Regional ? Regional.META : {}, META);
window.RegionViews = { mount, META:ALL, figKey, INDEX, TOURS, has: k => !!ALL[k] };
})();
