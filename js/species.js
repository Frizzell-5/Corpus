// Shared registry: molecular species that move through the cell views, and the cell catalogue.
// s = text drawn inside the particle, l = full name, c = fill colour (chosen to read on light and dark grounds).
window.SP = {
  Na:{s:'Na',l:'Na⁺ (sodium)',c:'#f2a33a'},
  K:{s:'K',l:'K⁺ (potassium)',c:'#a77de8'},
  Cl:{s:'Cl',l:'Cl⁻ (chloride)',c:'#4cc27a'},
  H:{s:'H',l:'H⁺ (proton)',c:'#ef5a5f'},
  HCO3:{s:'HCO₃',l:'HCO₃⁻ (bicarbonate)',c:'#45b4ea',r:12},
  Ca:{s:'Ca',l:'Ca²⁺ (calcium)',c:'#e2c25f'},
  Mg:{s:'Mg',l:'Mg²⁺ (magnesium)',c:'#a3b85a'},
  Glc:{s:'Glc',l:'glucose / galactose',c:'#f7dc6f',shape:'hex'},
  Fru:{s:'Fru',l:'fructose',c:'#f9c86a',shape:'hex'},
  AA:{s:'AA',l:'neutral amino acid',c:'#ea8fc1'},
  Cys:{s:'Cys',l:'cystine / dibasic amino acid',c:'#d56aa6'},
  Pep:{s:'Pep',l:'di/tripeptide',c:'#e6a0c4'},
  Pi:{s:'Pi',l:'phosphate (HPO₄²⁻)',c:'#c49a74'},
  H2O:{s:'H₂O',l:'water',c:'#8fd0f5',r:9},
  Urea:{s:'Ur',l:'urea',c:'#b4bcc6'},
  NH4:{s:'NH₄',l:'NH₄⁺ (ammonium)',c:'#cfa8e0',r:11},
  NH3:{s:'NH₃',l:'NH₃ (ammonia)',c:'#dcc2ea',r:11},
  OA:{s:'OA',l:'organic anion (PAH, penicillin, furosemide, urate…)',c:'#e39a6c'},
  OC:{s:'OC',l:'organic cation (metformin, creatinine, cimetidine…)',c:'#7d93e0'},
  aKG:{s:'αKG',l:'α-ketoglutarate',c:'#d4b277',r:11},
  Urate:{s:'UA',l:'urate',c:'#e2cf95'},
  Ox:{s:'Ox',l:'oxalate / formate',c:'#bfa0ff'},
  Prot:{s:'Pr',l:'filtered protein (albumin, β2-microglobulin, light chains)',c:'#f0a58a'},
  CO2:{s:'CO₂',l:'CO₂',c:'#c8ced6'},
  O2:{s:'O₂',l:'O₂',c:'#ff8a8a'},
  I:{s:'I',l:'I⁻ (iodide)',c:'#9a73d6'},
  Fe:{s:'Fe',l:'Fe²⁺ (ferrous iron)',c:'#d08a5a'},
  BA:{s:'BA',l:'bile acid (conjugated)',c:'#c9d65a'},
  Bili:{s:'BG',l:'bilirubin glucuronide (conjugated bilirubin)',c:'#e8c547'},
  UBili:{s:'UCB',l:'unconjugated bilirubin',c:'#f0b030',r:12},
  PC:{s:'PC',l:'phosphatidylcholine',c:'#a8d5a2'},
  Chol:{s:'Ch',l:'cholesterol / plant sterols',c:'#d8d8a0'},
  Drug:{s:'Rx',l:'drug / xenobiotic',c:'#9fb4c8'},
  Ins:{s:'Ins',l:'insulin granule',c:'#6fd1b6',r:13,vesicle:true},
  Tg:{s:'Tg',l:'thyroglobulin',c:'#d2a7f0',r:13,vesicle:true},
  T4:{s:'T₄',l:'thyroxine / triiodothyronine',c:'#b88ce8'},
  H2O2:{s:'H₂O₂',l:'hydrogen peroxide',c:'#c0e8ff',r:12},
  ATP:{s:'ATP',l:'ATP (paracrine signal)',c:'#ffd27f',r:12},
  Ado:{s:'Ado',l:'adenosine',c:'#ffe3a8',r:12},
  PGE2:{s:'PG',l:'prostaglandin E₂',c:'#ffb3c7'},
  NO:{s:'NO',l:'nitric oxide',c:'#c8f0c0'},
  IF:{s:'IF',l:'intrinsic factor',c:'#9ee0d0',r:12,vesicle:true},
  THP:{s:'UMOD',l:'uromodulin (Tamm–Horsfall protein)',c:'#e7c6a0',r:14,vesicle:true},
  AQP:{s:'AQP2',l:'AQP2 vesicle',c:'#8fd0f5',r:13,vesicle:true},
};

// T(id, label, membrane, type, flux, extras)  membrane: 'ap' (top) | 'bl' (bottom)
// type: pump | carrier | channel | receptor | enzyme | vesicle
// flux: [[species, 'in'|'out', count]]  in = into the cytosol, out = out of the cytosol
window.T = (id, label, mem, type, flux, x = {}) => Object.assign({ id, label, mem, type, flux: flux || [] }, x);
window.CELLS = {};
window.defCell = d => { CELLS[d.id] = d; return d; };
