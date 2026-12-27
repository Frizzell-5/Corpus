// Regional anatomy: region definitions for the Z-Anatomy atlas.
// box: [[x0,y0,z0],[x1,y1,z1]] in metres (x+ = patient's left, y up from the soles, z+ = anterior).
// side 'r' keeps the right side only (limbs are dissected on the right, as in most atlases).
// view: camera direction (from target towards camera); peel: systems sorted into dissection layers by visibility.
(function(){
const V = {ant:[0, .05, 1], post:[0, .05, -1], rlat:[-1, .05, 0], llat:[1, .05, 0], sup:[0, 1, .02], inf:[0, -1, .02],
  antlat:[-.6, .08, .8], postlat:[-.6, .08, -.8], antmed:[.45, .1, .9], antsup:[0, .55, .85], antinf:[-.3, -.45, .85], latsup:[-.8, .45, .3]};
const MUSC = ['muscle', 'fascia'];
const VISC = ['gut', 'resp', 'heart', 'urinary', 'genital', 'endocrine', 'lymph', 'viscera'];
const G = [
  ['head', 'Head & neck'], ['thorax', 'Thorax'], ['abdomen', 'Abdomen'], ['pelvis', 'Pelvis & perineum'], ['back', 'Back'], ['upper', 'Upper limb'], ['lower', 'Lower limb'], ['systems', 'Whole-body systems'],
];
const REG = {
  // ---------------- head & neck ----------------
  face:{g:'head', t:'Face & scalp', keep:['sense','gut','endocrine'], box:[[-.1, 1.5, -.125], [.1, 1.725, .13]], view:V.ant, peel:MUSC, hair:true,
    k:'Muscles of facial expression, scalp, parotid region, facial nerve and vessels'},
  temporal:{g:'head', t:'Temporal & infratemporal fossae', keep:['gut','sense'], keep:['gut','resp','endocrine'], box:[[-.1, 1.48, -.07], [.0, 1.68, .1]], side:'r', view:V.rlat, peel:MUSC,
    k:'Muscles of mastication, temporomandibular joint, maxillary artery, mandibular nerve'},
  orbit:{g:'head', t:'Orbit & eye', keep:['sense'], box:[[-.066, 1.565, -.01], [.0, 1.655, .115]], side:'r', view:[-.35, .25, .9], peel:['muscle', 'fascia', 'sense'],
    k:'Extraocular muscles, eyeball, optic nerve, ophthalmic vessels and nerves'},
  oral:{g:'head', t:'Oral cavity, tongue & palate', box:[[-.055, 1.48, -.03], [.055, 1.6, .105]], view:[-.75, .1, .65], peel:MUSC, clip:['x', .0015],
    k:'Tongue, palate, floor of mouth, teeth, salivary glands'},
  neck:{g:'head', t:'Neck: triangles & root', keep:['resp','gut','endocrine','lymph'], box:[[-.1, 1.36, -.075], [.1, 1.535, .1]], view:[-.55, .1, .85], peel:MUSC,
    k:'Sternocleidomastoid, anterior and posterior triangles, carotid sheath, thyroid, brachial plexus roots'},
  larynx:{g:'head', t:'Larynx & pharynx', keep:['resp','gut','endocrine'], box:[[-.045, 1.39, -.06], [.045, 1.57, .06]], view:V.postlat, peel:MUSC,
    k:'Laryngeal cartilages and muscles, vocal folds, pharyngeal constrictors'},
  brain:{g:'head', t:'Brain & cranial nerves', box:[[-.085, 1.5, -.12], [.085, 1.725, .105]], view:[-.7, .35, .6],
    sys:['brain', 'cord', 'nerve', 'artery', 'vein', 'sense', 'bone'], peel:['brain'], noSkin:true, ctxFade:['bone'],
    k:'Cerebral hemispheres, deep nuclei, brainstem, cerebellum, cranial nerves, circle of Willis'},
  // ---------------- thorax ----------------
  chestwall:{g:'thorax', t:'Thoracic wall & pectoral region', box:[[-.17, 1.15, -.15], [.17, 1.465, .14]], view:V.ant, peel:MUSC, hideSys:VISC,
    k:'Pectoral muscles, intercostal muscles, ribs, internal thoracic vessels, intercostal nerves'},
  mediastinum:{g:'thorax', t:'Heart, lungs & mediastinum', box:[[-.13, 1.14, -.12], [.13, 1.45, .13]], view:V.ant,
    sys:['heart', 'resp', 'artery', 'vein', 'nerve', 'lymph', 'gut', 'endocrine', 'viscera', 'bone', 'cartilage'], peel:['resp', 'lymph', 'heart', 'gut', 'endocrine', 'viscera'], ctxFade:['bone', 'cartilage'], noSkin:true,
    k:'Lungs, heart and great vessels, trachea and bronchi, oesophagus, vagus and phrenic nerves, thymus'},
  // ---------------- abdomen ----------------
  abwall:{g:'abdomen', t:'Anterolateral abdominal wall', box:[[-.175, .85, -.07], [.175, 1.27, .155]], view:V.ant, peel:MUSC, hideSys:VISC, deep:'rg:aaw',
    k:'External and internal oblique, transversus, rectus sheath, inguinal region'},
  abdomen:{g:'abdomen', t:'Abdominal viscera', box:[[-.15, .86, -.11], [.15, 1.27, .14]], view:V.ant,
    sys:['gut', 'urinary', 'endocrine', 'lymph', 'viscera', 'artery', 'vein', 'nerve', 'bone', 'muscle'], muscleOnly:['Diaphragm'], peel:['gut', 'lymph', 'viscera', 'urinary', 'endocrine'], ctxFade:['bone'], noSkin:true,
    k:'Stomach, liver, gallbladder, pancreas, spleen, intestines, coeliac trunk and mesenteric vessels'},
  postab:{g:'abdomen', t:'Posterior abdominal wall & kidneys', box:[[-.15, .86, -.12], [.15, 1.22, .035]], view:V.ant,
    sys:['muscle', 'urinary', 'endocrine', 'artery', 'vein', 'nerve', 'lymph', 'bone', 'joint', 'fascia'], peel:['urinary', 'endocrine', 'lymph', 'muscle'], noSkin:true,
    k:'Kidneys, ureters, suprarenal glands, aorta and IVC, psoas and quadratus lumborum, lumbar plexus'},
  // ---------------- pelvis ----------------
  pelvis:{g:'pelvis', t:'Pelvis & perineum', keep:['urinary','genital','gut','lymph','viscera'], box:[[-.135, .77, -.125], [.135, .995, .095]], view:[0, .55, .85], peel:['muscle', 'fascia', 'urinary', 'genital', 'gut'], noSkin:true,
    ex:/omentum|jejunum|ileum|transverse colon|descending colon|ascending colon|caecum|appendix|taenia|investing abdominal fascia|transversalis fascia|mesentery|mesocolon/i,
    k:'Pelvic floor, bladder, rectum, male reproductive organs, internal iliac vessels, sacral plexus'},
  // ---------------- back ----------------
  back:{g:'back', t:'Back & vertebral column', box:[[-.21, .84, -.165], [.21, 1.53, .005]], view:V.post, peel:MUSC, hideSys:VISC,
    k:'Superficial, intermediate and deep (erector spinae, transversospinalis) muscles, thoracolumbar fascia'},
  suboccipital:{g:'back', t:'Suboccipital region & nape', box:[[-.065, 1.48, -.115], [.065, 1.625, -.01]], view:[0, -.2, -1], peel:MUSC,
    k:'Suboccipital triangle, vertebral artery, greater occipital nerve, semispinalis and splenius'},
  // ---------------- upper limb (right) ----------------
  shoulder:{g:'upper', t:'Shoulder & scapular region', box:[[-.27, 1.2, -.145], [-.03, 1.48, .075]], side:'r', view:V.postlat, peel:MUSC,
    k:'Deltoid, rotator cuff, scapular anastomosis, quadrangular and triangular spaces'},
  axilla:{g:'upper', t:'Pectoral region & axilla', keep:['lymph'], box:[[-.235, 1.19, -.1], [-.0, 1.465, .135]], side:'r', view:[-.55, -.2, .8], peel:MUSC, hideSys:VISC,
    k:'Walls of the axilla, axillary artery and vein, brachial plexus cords and branches'},
  arm:{g:'upper', t:'Arm', box:[[-.295, 1.04, -.085], [-.125, 1.42, .065]], side:'r', view:V.ant, peel:MUSC,
    k:'Anterior (flexor) and posterior (extensor) compartments, brachial artery, median, ulnar, radial nerves'},
  elbow:{g:'upper', t:'Elbow & cubital fossa', box:[[-.305, 1.01, -.075], [-.17, 1.185, .07]], side:'r', view:V.ant, peel:MUSC,
    k:'Boundaries and contents of the cubital fossa, elbow joint, superficial veins'},
  forearm:{g:'upper', t:'Forearm', box:[[-.335, .84, -.075], [-.175, 1.12, .065]], side:'r', view:V.ant, peel:MUSC,
    k:'Superficial, intermediate and deep flexors; extensors; radial and ulnar vessels; median and ulnar nerves'},
  hand:{g:'upper', t:'Wrist & hand', box:[[-.36, .62, -.07], [-.18, .9, .07]], side:'r', view:V.ant, peel:MUSC,
    k:'Carpal tunnel, thenar and hypothenar muscles, palmar arches, lumbricals and interossei'},
  // ---------------- lower limb (right) ----------------
  gluteal:{g:'lower', t:'Gluteal region', box:[[-.195, .75, -.155], [.0, 1.035, .03]], side:'r', view:V.post, peel:MUSC,
    k:'Gluteal muscles, piriformis, sciatic nerve, superior and inferior gluteal vessels'},
  thigh:{g:'lower', t:'Anterior & medial thigh', keep:['lymph'], box:[[-.185, .43, -.075], [.0, .935, .115]], side:'r', view:V.ant, peel:MUSC,
    k:'Femoral triangle, adductor canal, quadriceps, adductors, femoral artery and nerve'},
  postthigh:{g:'lower', t:'Posterior thigh', box:[[-.185, .41, -.135], [.0, .87, .02]], side:'r', view:V.post, peel:MUSC,
    k:'Hamstrings, sciatic nerve and its division, perforating arteries'},
  knee:{g:'lower', t:'Knee & popliteal fossa', box:[[-.155, .33, -.115], [-.02, .555, .06]], side:'r', view:V.post, peel:MUSC,
    k:'Popliteal fossa, knee joint, menisci and cruciate ligaments'},
  leg:{g:'lower', t:'Leg', box:[[-.155, .05, -.125], [-.02, .465, .065]], side:'r', view:V.antlat, peel:MUSC,
    k:'Anterior, lateral and posterior compartments, tibial and fibular nerves, anterior and posterior tibial arteries'},
  foot:{g:'lower', t:'Ankle & foot', box:[[-.16, -.01, -.115], [-.0, .135, .2]], side:'r', view:[-.45, .6, .65], peel:MUSC,
    k:'Retinacula, dorsum of foot, layers of the sole, arches, ankle and foot joints'},
  // ---------------- systems ----------------
  muscles:{g:'systems', t:'Muscular system', box:[[-.46, -.02, -.26], [.46, 1.76, .26]], view:V.ant, sys:['muscle', 'fascia', 'bone', 'cartilage'], peel:MUSC, noSkin:true,
    k:'Every skeletal muscle, layer by layer'},
  skeleton:{g:'systems', t:'Skeleton & joints', box:[[-.46, -.02, -.26], [.46, 1.76, .26]], view:V.ant, sys:['bone', 'cartilage', 'tooth', 'joint'], noSkin:true, landmarks:true,
    k:'Bones, cartilages, ligaments and bony landmarks'},
  nerves:{g:'systems', t:'Nervous system', box:[[-.46, -.02, -.26], [.46, 1.76, .26]], view:V.ant, sys:['nerve', 'brain', 'cord', 'sense', 'bone'], ctxFade:['bone'], noSkin:true,
    k:'Brain, spinal cord, cranial and spinal nerves, plexuses'},
  vessels:{g:'systems', t:'Cardiovascular system', box:[[-.46, -.02, -.26], [.46, 1.76, .26]], view:V.ant, sys:['heart', 'artery', 'vein', 'bone'], ctxFade:['bone'], noSkin:true,
    k:'Heart, arteries and veins of the whole body'},
  viscera:{g:'systems', t:'Organs & lymphoid system', box:[[-.46, -.02, -.26], [.46, 1.76, .26]], view:V.ant, sys:['gut', 'resp', 'heart', 'urinary', 'genital', 'endocrine', 'lymph', 'viscera', 'bone'], ctxFade:['bone'], noSkin:true,
    k:'Respiratory, digestive, urinary, genital, endocrine and lymphoid organs'},
};
window.RegionalData = {V, G, REG};
})();
