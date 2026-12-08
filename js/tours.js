// Guided-tour scripts for every non-cell view (cell tours live with each cell in cells-*.js).
// text: caption shown and narrated; focus: ids highlighted in the figure.
window.TOURS = {};

TOURS.body = [
  {text:'Welcome to <b>Corpus</b>. Drag to rotate, scroll or pinch to zoom. Use the layer panel to switch whole systems on and off, and the skin slider to see inside.',focus:[]},
  {text:'The <b>kidneys</b> sit behind the abdominal organs at T12–L3; the right one is lower because of the liver. They are the deepest zoom path: organ → nephron → every tubule cell → every transporter.',focus:['kidney']},
  {text:'The <b>heart</b> opens into a live cardiac cycle, then down to the ion channels of a single myocyte.',focus:['heart']},
  {text:'The <b>lungs</b> lead to an alveolus with real gas-exchange physiology.',focus:['lungs']},
  {text:'The <b>stomach</b>, <b>small intestine</b>, <b>liver</b>, <b>pancreas</b> and <b>thyroid</b> each open into a transport-level cell model.',focus:['stomach']},
  {text:'The <b>brain</b> leads to a live action-potential simulator. Or use search (top right) to jump straight to any transporter, drug or disease.',focus:['brain']},
];

TOURS.kidney = [
      {text:'This is a <b>coronal section</b> through the left kidney. The outer, granular <b>cortex</b> holds every glomerulus.',focus:['cortex']},
      {text:'Inside are the striped <b>medullary pyramids</b>, made of parallel loops of Henle and collecting ducts. That architecture is the concentrating machine.',focus:['pyramid']},
      {text:'Each pyramid tip, the <b>papilla</b>, drips urine into a <b>minor calyx</b>.',focus:['papilla']},
      {text:'Minor calyces join into <b>major calyces</b>, then the <b>renal pelvis</b>, then the ureter.',focus:['major']},
      {text:'Blood enters via the <b>renal artery</b> (≈ 20% of cardiac output) and branches into interlobar, arcuate and cortical radiate arteries, which feed the glomeruli.',focus:['artery']},
      {text:'Tap the magnifier to zoom into one of the ≈ 1 million <b>nephrons</b>.',focus:['zoomneph']},
    ];

TOURS.nephron = [
      {text:'A <b>juxtamedullary nephron</b>, the long-looped kind that builds the concentration gradient. Filtrate is made in the <b>glomerulus</b>.',focus:['glom']},
      {text:'The <b>proximal tubule</b> reclaims two-thirds of the water and salt. Watch particles vanish while their colour stays at 300 mOsm/kg (isosmotic).',focus:['pct','pst']},
      {text:'Down the <b>thin descending limb</b>, water leaves into the salty medulla and the fluid concentrates, turning red.',focus:['tdl']},
      {text:'Coming back up, the <b>thin and thick ascending limbs</b> remove salt but no water. Fluid becomes dilute (blue) while the medulla gets saltier: the countercurrent multiplier.',focus:['tal_thin','tal']},
      {text:'The <b>macula densa</b> tastes the NaCl and reports back to its own glomerulus.',focus:['md']},
      {text:'<b>DCT</b> fine-tunes Na⁺, Ca²⁺ and Mg²⁺ and keeps diluting.',focus:['dct','cnt']},
      {text:'The <b>collecting duct</b> decides. With ADH, water leaves and urine concentrates to as much as 1200. Without ADH, dilute urine pours out. Try the ADH slider.',focus:['ccd','omcd','imcd']},
    ];

TOURS.glomerulus = [
      {text:'This is the <b>filtration barrier</b>, about 0.3 µm thick. Plasma is above and Bowman’s space below.',focus:[]},
      {text:'Layer one: the <b>fenestrated endothelium</b>. Its pores stop cells but not proteins.',focus:['endo']},
      {text:'Layer two: the <b>basement membrane</b> of type IV collagen, a size and charge filter. Alport syndrome and Goodpasture disease attack it.',focus:['gbm']},
      {text:'Layer three: <b>podocyte foot processes</b> joined by the nephrin <b>slit diaphragm</b>. Watch albumin bounce back while water, Na⁺ and glucose pass.',focus:['slit']},
      {text:'Filtration is driven by <b>Starling forces</b>. Try the presets below to see how Ang II, NSAIDs and ACE inhibitors change GFR by squeezing different arterioles.',focus:[]},
    ];

TOURS.heart = [
      {text:'One heartbeat, slowed down. Left: the heart with its valves and conduction system. Right: the <b>Wiggers diagram</b>, with pressures, LV volume, ECG and heart sounds on one time axis.',focus:[]},
      {text:'The <b>SA node</b> fires, a P wave sweeps the atria, and <b>atrial systole</b> tops up the ventricles (the "atrial kick", ≈ 15–20% of filling).',focus:['ph:atr']},
      {text:'The impulse pauses in the <b>AV node</b>, then races down the His–Purkinje system: the QRS complex.',focus:['av']},
      {text:'The ventricle contracts and LV pressure exceeds LA pressure, so the mitral valve closes (<b>S1</b>). All valves are shut: <b>isovolumetric contraction</b>.',focus:['ph:ivc']},
      {text:'When LV pressure passes aortic pressure (≈ 80 mmHg), the aortic valve opens and <b>ejection</b> begins. Volume falls from ≈ 120 to ≈ 50 mL.',focus:['ph:rej']},
      {text:'The aortic valve slams shut (<b>S2</b>, dicrotic notch). LV pressure falls with every valve closed: <b>isovolumetric relaxation</b>.',focus:['ph:ivr']},
      {text:'The mitral valve opens and the ventricle fills fast, then slowly (diastasis). Try the sliders: preload, contractility and afterload reshape the PV loop.',focus:['ph:rf']},
    ];

TOURS.lung = [
      {text:'One <b>alveolus</b>, ≈ 0.2 mm across, wrapped in a pulmonary capillary. Blood arrives blue (PO₂ 40) and leaves red.',focus:['air']},
      {text:'O₂ crosses the <b>type I cell</b>, basement membrane and endothelium, as little as ≈ 0.2–0.3 µm in total. CO₂ moves the other way.',focus:['t1']},
      {text:'<b>Type II cells</b> secrete surfactant, which keeps small alveoli from collapsing.',focus:['t2']},
      {text:'The bottom graph shows equilibrium is reached in ≈ 0.25 s of a 0.75 s transit. Try <b>Fibrosis + exercise</b> to see that reserve run out.',focus:['cap']},
      {text:'The top graph is the <b>oxyhaemoglobin curve</b>. Its sigmoid shape comes from cooperative binding. Try fever, Everest, CO poisoning and fetal Hb.',focus:[]},
    ];

TOURS.neuron = [
      {text:'A patch of <b>axon membrane</b> with voltage-gated Na⁺ (Nav) and K⁺ (Kv) channels. This is a real Hodgkin–Huxley simulation running live.',focus:['mode:single']},
      {text:'A stimulus pushes Vm past threshold. Na⁺ <b>m gates</b> snap open, Na⁺ rushes in, and Vm overshoots toward E_Na.',focus:['nav']},
      {text:'About a millisecond later the <b>h gates</b> inactivate Na⁺ channels and the slower <b>n gates</b> open K⁺ channels, so the cell repolarises and undershoots toward E_K.',focus:['kv']},
      {text:'Fire a second pulse too soon and nothing happens: h has not recovered. That is the <b>refractory period</b>. Use the paired-pulse interval slider to find it.',focus:['mode:pair']},
      {text:'Now try the drugs: <b>tetrodotoxin</b> abolishes spikes, <b>TEA</b> broadens them, and raising extracellular K⁺ depolarises the cell until Na⁺ channels inactivate.',focus:['leak']},
    ];
