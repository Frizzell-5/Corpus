// Speech: turns on-screen captions into natural spoken English, and plays narration.
// The same speakable() is used at build time (scripts/narrate) to pre-record audio with a neural voice,
// and at run time as a fallback through the browser's own speech engine.
(function(root){
// Order matters: longer, more specific patterns first.
const PHRASES = [
  [/Na⁺\/K⁺-ATPases?/g, 'sodium–potassium pump'], [/H⁺\/K⁺-ATPases?/g, 'proton–potassium pump'], [/V-ATPases?/g, 'V-type proton pump'],
  [/Ca²⁺-ATPases?/g, 'calcium pump'], [/ATPases?/g, 'A-T-Pase'],
  [/Na⁺-K⁺-2Cl⁻/g, 'sodium, potassium, two chloride'], [/Na⁺:3 ?HCO₃⁻/g, 'sodium with three bicarbonate'],
  [/PAO₂/g, 'alveolar oxygen'], [/PaO₂/g, 'arterial oxygen'], [/PvO₂/g, 'venous oxygen'], [/PACO₂|PaCO₂/g, 'carbon dioxide level'], [/FiO₂/g, 'inspired oxygen'], [/PO₂/g, 'oxygen pressure'],
  [/HCO₃⁻/g, 'bicarbonate'], [/H₂PO₄⁻/g, 'dihydrogen phosphate'], [/HPO₄²⁻/g, 'phosphate'], [/NH₄⁺/g, 'ammonium'], [/NH₃/g, 'ammonia'],
  [/Na⁺/g, 'sodium'], [/K⁺/g, 'potassium'], [/Cl⁻/g, 'chloride'], [/Ca²⁺/g, 'calcium'], [/Mg²⁺/g, 'magnesium'], [/Fe²⁺/g, 'iron'], [/Fe³⁺/g, 'ferric iron'],
  [/H⁺/g, 'protons'], [/I⁻/g, 'iodide'], [/H₂O₂/g, 'hydrogen peroxide'], [/H₂O/g, 'water'], [/CO₂/g, 'carbon dioxide'], [/HCl/g, 'hydrochloric acid'],
  [/O₂/g, 'oxygen'],
  [/PGE₂/g, 'prostaglandin E2'], [/T₄\/T₃|T₄ and T₃/g, 'T4 and T3'], [/T₄/g, 'T4'], [/T₃/g, 'T3'],
  [/mOsm\/kg/g, 'milli-osmoles per kilogram'], [/mOsm/g, 'milli-osmoles'], [/mmHg/g, 'millimetres of mercury'], [/mL\/min/g, 'millilitres a minute'],
  [/L\/min/g, 'litres a minute'], [/L\/day/g, 'litres a day'], [/µA\/cm²/g, 'microamps per square centimetre'], [/µm/g, 'micrometres'], [/\bmV\b/g, 'millivolts'],
  [/\bms\b/g, 'milliseconds'], [/\bmM\b/g, 'millimolar'], [/\bmL\b/g, 'millilitres'], [/\bnm\b/g, 'nanometres'], [/\/min\b/g, ' per minute'], [/(\d)\s?m\b/g, '$1 metres'],
  [/(\d)\s?s\b/g, '$1 seconds'], [/(\d)\s?g\b/g, '$1 grams'], [/(\d)\s?kg\b/g, '$1 kilograms'], [/(\d) ?mm\b/g, '$1 millimetres'], [/(\d)\s?Hz\b/g, '$1 hertz'],
  [/°C/g, ' degrees'],
  // genes, transporters, channels — spelled the way physiologists say them
  [/\bSGLT(\d)/g, 'S-G-L-T $1'], [/\bGLUT(\d)/g, 'glute $1'], [/\bNKCC(\d)/g, 'N-K-C-C $1'], [/\bNCC\b/g, 'N-C-C'], [/\bENaC\b/g, 'E-nack'], [/\bROMK\b/g, 'rom-K'],
  [/\bAQP(\d)/g, 'aquaporin $1'], [/\bNHE(\d)/g, 'N-H-E $1'], [/\bNBCe1(-[AB])?/g, 'N-B-C-E 1'], [/\bNaPi-II[ac/]*/g, 'sodium-phosphate cotransporter'],
  [/\bB⁰AT1\b/g, 'B-zero-A-T 1'], [/\brBAT\/b⁰⁺AT\b/g, 'the cystine transporter'], [/\bURAT1\b/g, 'U-rat 1'], [/\bOAT1\/3\b/g, 'O-A-T 1 and 3'], [/\bOAT(\d)/g, 'O-A-T $1'],
  [/\bOCT(\d)/g, 'O-C-T $1'], [/\bMRP2\/4\b/g, 'M-R-P 2 and 4'], [/\bMRP(\d)/g, 'M-R-P $1'], [/\bMATE\b/g, 'mate'], [/\bNaDC3\b/g, 'N-A-D-C 3'],
  [/\bCA IV\b/g, 'carbonic anhydrase four'], [/\bCA II\b/g, 'carbonic anhydrase two'], [/\bTRPM6\b/g, 'trip-M 6'], [/\bTRPV5\b/g, 'trip-V 5'],
  [/\bKir4\.1\/5\.1\b/g, 'keer four-one'], [/\bKir2\.1\b/g, 'keer two-one'], [/\bClC-K(b|1)\b/g, (m, x) => 'C-L-C-K ' + (x === 'b' ? 'B' : '1')], [/\bNCX1?\b/g, 'N-C-X'],
  [/\bPMCA1b\b/g, 'P-M-C-A'], [/\bCNNM2\b/g, 'C-N-N-M 2'], [/\bAE(\d)\b/g, 'A-E $1'], [/\bRhcg\b|\bRhbg\b/g, 'the R-H glycoprotein'], [/\bNDCBE\b/g, 'N-D-C-B-E'],
  [/\bUT-A(\d)/g, 'U-T-A $1'], [/\bCaSR\b/g, 'calcium-sensing receptor'], [/\bCOX-2\b/g, 'cox 2'], [/\bnNOS\b/g, 'neuronal nitric oxide synthase'],
  [/\bNav1\.5\b/g, 'nav one-five'], [/\bNav\b/g, 'nav'], [/\bKv4\.3\b/g, 'K-V four-three'], [/\bKv\b/g, 'K-V'], [/\bCav1\.2\b/g, 'cav one-two'], [/\bCav1\.3\b/g, 'cav one-three'],
  [/\bhERG\b/g, 'herg'], [/\bKCNQ1\b/g, 'K-C-N-Q 1'], [/\bIKs\b/g, 'I-K-S'], [/\bIKr\b/g, 'I-K-R'], [/\bIto\b/g, 'I-T-O'], [/\bRyR2\b/g, 'ryanodine receptor'],
  [/\bSERCA2a\b/g, 'serca'], [/\bHCN4\b/g, 'H-C-N 4'], [/\bGIRK\b/g, 'girk'], [/\bβ1\b/g, 'beta-1'], [/\bβ2\b/g, 'beta-2'], [/\bα-/g, 'alpha-'], [/\bβ-/g, 'beta-'], [/β cell/g, 'beta cell'],
  [/\bK_ATP\b/g, 'K-A-T-P'], [/\bGLP-1\b/g, 'G-L-P 1'], [/\bCFTR\b/g, 'C-F-T-R'], [/\bTMEM16A\b/g, 'T-mem 16 A'], [/\bPEPT1\b/g, 'pep-T 1'], [/\bDMT1\b/g, 'D-M-T 1'],
  [/\bNTCP\b/g, 'N-T-C-P'], [/\bBSEP\b/g, 'B-sep'], [/\bOATP1B1\/3\b/g, 'O-A-T-P 1-B'], [/\bMDR3\b/g, 'M-D-R 3'], [/\bNIS\b/g, 'N-I-S'], [/\bTPO\b/g, 'T-P-O'],
  [/\bDUOX2\b/g, 'dew-ox 2'], [/\bMCT8\b/g, 'M-C-T 8'], [/\bTSH\b/g, 'T-S-H'], [/\bH2\b/g, 'H-2'], [/\bM3\b/g, 'M-3'], [/\bCCK2\b/g, 'C-C-K 2'],
  [/\bV2\b/g, 'V-2'], [/\bMR\b/g, 'M-R'], [/\bSGK1\b/g, 'S-G-K 1'], [/\bP50\b/g, 'P-fifty'], [/\bS1\b/g, 'S-one'], [/\bS2\b/g, 'S-two'], [/\bS3\b/g, 'S-three'], [/\bS1–S2\b/g, 'S-one to S-two'],
  [/\bE_Na\b/g, 'the sodium equilibrium potential'], [/\bE_K\b/g, 'the potassium equilibrium potential'], [/\bVm\b/g, 'the membrane potential'],
  [/\bPV loop\b/g, 'pressure–volume loop'], [/\bAng II\b/g, 'angiotensin two'], [/\bTGF\b/g, 'tubulo-glomerular feedback'], [/\btDL\b/g, 'thin descending limb'], [/\btAL\b/g, 'thin ascending limb'],
  [/\bIMCD\b/g, 'inner medullary collecting duct'], [/\bOMCD\b/g, 'outer medullary collecting duct'], [/\bCCD\b/g, 'cortical collecting duct'], [/\bCNT\b/g, 'connecting tubule'],
  [/\bPCT\b/g, 'proximal tubule'], [/\bDCT1\b/g, 'early D-C-T'], [/\bDCT2\b/g, 'late D-C-T'], [/\bTAL\b/g, 'thick ascending limb'], [/\bGFR\b/g, 'G-F-R'],
  [/\bSA node\b/g, 'S-A node'], [/\bAV node\b/g, 'A-V node'], [/\bQRS\b/g, 'Q-R-S'], [/\bECG\b/g, 'E-C-G'], [/\bLV\b/g, 'left ventricle'], [/\bLA\b/g, 'left atrium'],
  [/\bTTX\b/g, 'T-T-X'], [/\bTEA\b/g, 'T-E-A'], [/\bATP\b/g, 'A-T-P'], [/\bADH\b/g, 'A-D-H'], [/\bPTH\b/g, 'P-T-H'], [/\bFGF23\b/g, 'F-G-F 23'], [/\bEGF\b/g, 'E-G-F'], [/\bACh\b/g, 'acetylcholine'],
  [/\b([TLC])(\d+)–([TLC])(\d+)\b/g, '$1 $2 to $3 $4'], [/\bDCT\b/g, 'D-C-T'], [/\bSR(’s|'s)?\b/g, 'sarcoplasmic reticulum$1'], [/\btype IV\b/g, 'type four'], [/\bType II\b/g, 'Type two'], [/\btype II\b/g, 'type two'],
  [/\bType I\b/g, 'Type one'], [/\bNSAIDs\b/g, 'N-sayds'], [/\bACE\b/g, 'ace'], [/\bCO poisoning/g, 'carbon monoxide poisoning'], [/\bPT\b/g, 'proximal tubule'], [/\bE2\b/g, 'E 2'],
  [/\bBK\b/g, 'B-K'], [/\bQT\b/g, 'Q-T'], [/\bUGT1A1\b/g, 'U-G-T 1-A-1'], [/\bSLC26A6\b/g, 'S-L-C 26-A-6'], [/\bGLUT(\d*)\b/g, 'glute $1'], [/\bT([34])\b/g, 'T $1'], [/\bB12\b/g, 'B 12'],
  [/\bSMCT(\d)\b/g, 'S-M-C-T $1'], [/\bMCT(\d)\b/g, 'M-C-T $1'], [/\bDRA\b/g, 'D-R-A'], [/IP₃/g, 'I-P-3'], [/\bP2X(\d)\b/g, 'P-2-X $1'], [/\bAT1\b/g, 'A-T-1'],
  [/\bClC-(\d)\b/g, 'C-L-C $1'], [/\bCav1\.1\b/g, 'cav one-one'], [/\bCav3\.2\b/g, 'cav three-two'], [/\bNav1\.4\b/g, 'nav one-four'], [/\bRyR1\b/g, 'ryanodine receptor 1'],
  [/\bRyRs?\b/g, 'ryanodine receptors'], [/\bSERCA1\b/g, 'serca 1'], [/\bsGC\b/g, 'soluble guanylyl cyclase'], [/\bcGMP\b/g, 'cyclic G-M-P'], [/\bPDE5\b/g, 'P-D-E 5'], [/\bKCNJ(\d)\b/g, 'K-C-N-J $1'],
  [/\bACTH\b/g, 'A-C-T-H'], [/\bMHC\b/g, 'M-H-C'], [/\bStAR\b/g, 'star'], [/\bGC-C\b/g, 'G-C-C'], [/α(\d)/g, 'alpha $1'], [/β(\d)/g, 'beta $1'],
  [/α-/g, 'alpha '], [/β-/g, 'beta '], [/α/g, 'alpha'], [/β/g, 'beta'], [/δ/g, 'delta'], [/\bHb\b/g, 'hemoglobin'], [/µm/g, 'micrometres'],
  // British spellings the US-trained voice stumbles on
  [/haem/g, 'hem'], [/Haem/g, 'Hem'], [/oedema/g, 'edema'], [/aemia/g, 'emia'], [/oesophag/g, 'esophag'], [/Oesophag/g, 'Esophag'],
  // symbols
  [/≈\s?/g, 'about '], [/~/g, 'about '], [/→/g, ' to '], [/↑\s?/g, 'more '], [/↓\s?/g, 'less '], [/×/g, ' times '], [/%/g, ' percent'], [/\+(\d)/g, 'plus $1'],
  [/−(\d)/g, 'minus $1'], [/(\d)–(\d)/g, '$1 to $2'], [/(\d):(\d)/g, '$1 to $2'], [/ & /g, ' and '], [/\//g, ' and '], [/[“”"]/g, ''], [/…/g, '.'],
];
const SUB = {'₀':'0','₁':'1','₂':'2','₃':'3','₄':'4','₅':'5','₆':'6','₇':'7','₈':'8','₉':'9','⁰':'0','¹':'1','²':'2','³':'3','⁺':'','⁻':''};

function plain(html){ return String(html).replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/\s+/g, ' ').trim(); }
function speakable(html){
  let s = plain(html);
  PHRASES.forEach(([re, to]) => { s = s.replace(re, to); });
  s = s.replace(/[₀-₉⁰¹²³⁺⁻]/g, c => SUB[c]);
  return s.replace(/\(\s*/g, ', ').replace(/\s*\)/g, ',').replace(/\s*,\s*([.,])/g, '$1').replace(/\s+/g, ' ').replace(/\s([.,;:!?])/g, '$1').trim().replace(/^[a-z]/, c => c.toUpperCase());
}
// Caption sentences (HTML kept) — the unit of narration and of highlighting.
function sentences(html){ return String(html).split(/(?<=[.!?])\s+(?=[A-Z<(“])/).map(x => x.trim()).filter(Boolean); }
function hash(str){ let h = 0x811c9dc5; for (let i = 0; i < str.length; i++){ h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(36); }
const VOICE_ID = 'kokoro-af_heart-1';
function keyFor(html){ return hash(VOICE_ID + '|' + sentences(html).map(speakable).join(' || ')); }

root.Speech = { speakable, sentences, plain, keyFor, VOICE_ID };
})(typeof window !== 'undefined' ? window : globalThis);
