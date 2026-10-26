// Real photomicrographs for the histology slides, with pins placed on the structures they show,
// plus slides for the organs added in 1.2 (these exist only as photos).
// Pin coordinates are in a frame 1000 units wide (height follows the photo): [x, y, hit-radius?].
// Photos are from Wikimedia Commons, cropped and resized; credit = [file, author, licence, width, height].
(() => {
const HISTO = window.HISTO, MAP = window.HISTO_MAP;
const HE = [['#5b3d8f', '<b>Purple-blue</b> is haematoxylin: nuclei (DNA) and RNA-rich cytoplasm.'], ['#e48fb6', '<b>Pink</b> is eosin: cytoplasm, muscle fibres and collagen.'], ['#f6f1f0', '<b>White</b> spaces are lumens, air, or fat dissolved during processing.']];
const C = {
  kcortex:['Benign kidney -- intermed mag.jpg','Nephron','CC BY-SA 3.0',1071,933],
  kmedulla:['Renal medulla.jpg','Pathologist without beard','CC BY 4.0',1400,1168],
  glom:['Renal corpuscle.jpg','Ed Uthman','CC BY-SA 2.0',1400,1087],
  myo:['Muscle Tissue Cardiac Muscle (28184529378).jpg','Berkshire Community College Bioscience Image Library','CC0',1400,789],
  alveoli:['Alveolar sac.JPG','Jpogi','CC BY-SA 4.0',1106,1050],
  bronchus:['Normal lung (5414785258).jpg','Yale Rosen','CC BY-SA 2.0',1400,952],
  stomach:['Normal gastric mucosa low mag.jpg','Nephron','CC BY-SA 3.0',1400,933],
  intestine:['Small intestine low mag.jpg','Nephron','CC BY-SA 3.0',1232,961],
  liver:['Histopathology of liver zones.jpg','Alexander Boyd, Owen Cain, Abhishek Chauhan, Gwilym James Webb','CC BY 4.0',1151,957],
  pancreas:['Larger Islets of Langerhans Near the Main Interlobular Ducts in the Human Pancreas (32757253077).jpg','Berkshire Community College Bioscience Image Library','CC0',1400,789],
  thyroid:['Colloid Filled Lumens in Human Thyroid Gland (32546734627).jpg','Berkshire Community College Bioscience Image Library','CC0',1400,789],
  nerve:['Nervous Tissue Nerve Bundle (40106758500).jpg','Berkshire Community College Bioscience Image Library','CC0',1400,789],
  spleen:['Testicular-splenic fusion - alt -- low mag.jpg','Nephron','CC BY-SA 3.0',880,933],
  bladder:['Microscopic maze.jpg','Pathologist without beard','CC BY 4.0',1400,1168],
  oeso:['Thuc quan.jpg','Nva1991','CC BY-SA 3.0',1400,952],
  colon:['Colon, intermed. mag.jpg','CoRus13','CC BY-SA 4.0',1400,933],
  adrenal:['Adrenal gland (cortex).JPG','Jpogi','Public domain',1398,900],
  pituitary:['High magnification histology of pars distalis of the anterior pituitary gland.png','Mikael Häggström','CC0',1400,1034],
  thymus:['Thymic corpuscle.jpg','Nephron','CC BY-SA 3.0',946,1022],
  node:['Normal Lymph Node.jpg','Ed Uthman','CC BY-SA 2.0',1400,1154],
  bone:['Connective Tissue Compact Bone (39978304920).jpg','Berkshire Community College Bioscience Image Library','CC0',1400,789],
  skm:['Muscle Tissue Cross Section Whole Skeletal Muscle (28089119578).jpg','Berkshire Community College Bioscience Image Library','CC0',1400,789],
  skin:['Normal Epidermis and Dermis with Intradermal Nevus 10x.JPG','Kilbad','Public domain',1400,1050],
  artery:['Artery.png','Lord of Konrad','CC0',1400,1197],
};

// ---------------------------------------------------------------- new slides (photo only)
const S = (key, o) => { HISTO[key] = Object.assign({seed:1, um:1}, o); };
S('spleen', {
  title:'Spleen', stain:'H&E', mag:'low–medium power', view:'st:splenicpulp',
  sub:'Purple islands of white pulp (lymphocytes) sit in a sea of blood-filled red pulp, under a pink fibrous capsule.',
  fig:'H&E section of spleen with its capsule on the right',
  features:[
    ['wp','White pulp','Dense purple islands of lymphocytes wrapped around a central arteriole: T cells in the sheath next to the vessel, B cells in follicles. Blood-borne antigens are met here.'],
    ['mz','Marginal zone','The paler rim around the white pulp where blood first pours out of the arterioles. Its B cells and macrophages trap encapsulated bacteria, which is why people without a spleen are at risk from pneumococcus.'],
    ['rp','Red pulp','Most of the spleen: blood-filled cords and sinusoids. Red cells must squeeze through slits in the sinus walls; old or rigid ones get stuck and are eaten by macrophages.'],
    ['cap','Capsule','A dense fibrous coat. It is thin and has little smooth muscle in humans, so an enlarged spleen can rupture after a blow to the left upper abdomen.'],
  ],
  path:[['Splenomegaly','A big spleen (portal hypertension, malaria, leukaemia, haemolysis) traps and destroys too many cells: anaemia, low platelets and low white cells.'],['Asplenia','After splenectomy or sickle-cell infarcts, Howell–Jolly bodies stay in red cells and the risk of overwhelming pneumococcal sepsis rises.']],
  tour:[
    {text:'This is the spleen stained with H and E. The capsule runs down the right side.', focus:['cap']},
    {text:'The dark purple islands are white pulp: lymphocytes clustered around small arteries.', focus:['wp']},
    {text:'Around each island is a paler marginal zone, where blood is filtered for bacteria.', focus:['mz']},
    {text:'Everything else is red pulp. Here old red cells are squeezed through narrow slits and the stiff ones are destroyed.', focus:['rp']},
  ],
});
S('bladder', {
  title:'Urinary bladder', stain:'H&E', mag:'low power', view:'st:bladderwall',
  sub:'An empty bladder: the urothelium is thrown into folds over a loose, vascular lamina propria.',
  fig:'H&E section of bladder mucosa (empty, so the lining is folded)',
  features:[
    ['uro','Urothelium','Transitional epithelium, several cells thick. Cells flatten as the bladder fills and stack up again when it empties. It is the tightest epithelium in the body, so urine cannot leak back into the blood.'],
    ['umb','Umbrella cells','Large surface cells, some with two nuclei, covered in rigid plaques of uroplakin protein. The plaques form the barrier and unfold as the bladder stretches.'],
    ['fold','Mucosal folds','In an empty bladder the lining falls into folds, which flatten out as urine fills it.'],
    ['lp','Lamina propria','Loose connective tissue under the urothelium. Whether a cancer has reached it, or the muscle below, sets its stage and treatment.'],
    ['ves','Blood vessels','Venules and capillaries packed with red cells in the lamina propria.'],
  ],
  path:[['Urothelial carcinoma','The commonest bladder cancer, linked to smoking and aromatic amines; it usually presents with painless blood in the urine.'],['Cystitis','Bacterial infection (usually E. coli) brings neutrophils into a swollen, reddened lining.']],
  tour:[
    {text:'This is the lining of an empty bladder. It is thrown into folds that flatten as the bladder fills.', focus:['fold']},
    {text:'The dark band is the urothelium, a stretchy epithelium several cells thick.', focus:['uro']},
    {text:'Its surface layer is the umbrella cells. Their uroplakin plaques keep urine from leaking back into the body.', focus:['umb']},
    {text:'Underneath is the lamina propria, a loose connective tissue with many small blood vessels.', focus:['lp','ves']},
  ],
});
S('oeso', {
  title:'Oesophagus', stain:'H&E', mag:'high power', view:'st:oesowall',
  sub:'Thick non-keratinised stratified squamous epithelium resting on connective-tissue papillae.',
  fig:'H&E section of oesophageal mucosa, lumen at the top (the label in the photo is the photographer’s)',
  features:[
    ['surf','Superficial cells','Flattened cells at the surface that still keep their nuclei. The oesophagus is non-keratinised, unlike skin.'],
    ['sq','Stratified squamous epithelium','Many layers of cells that withstand the friction of swallowed food. Cells made at the base move up and are shed in about a week.'],
    ['basal','Basal layer','Dark, crowded dividing cells on the basement membrane. In acid reflux this zone thickens to more than 15% of the epithelium.'],
    ['pap','Connective-tissue papillae','Fingers of lamina propria that push up into the epithelium, bringing capillaries close. In reflux they grow taller than two-thirds of its height.'],
    ['lp','Lamina propria','Loose connective tissue with fibroblasts and small vessels under the epithelium.'],
  ],
  path:[['Reflux oesophagitis and Barrett’s','Acid thickens the basal layer and lengthens the papillae; long-term, the squamous lining can turn into intestinal-type columnar cells with goblet cells, a precursor of adenocarcinoma.'],['Eosinophilic oesophagitis','An allergic disorder with more than 15 eosinophils per high-power field, causing food to stick.']],
  tour:[
    {text:'This is the lining of the oesophagus at high power. The lumen is at the top.', focus:['sq']},
    {text:'Surface cells are flat but keep their nuclei: this epithelium is not keratinised like skin.', focus:['surf']},
    {text:'At the bottom of the epithelium is the dark basal layer, where new cells are made.', focus:['basal']},
    {text:'Fingers of connective tissue, the papillae, push up into the epithelium. They grow longer in acid reflux.', focus:['pap']},
  ],
});
S('colon', {
  title:'Colon', stain:'H&E', mag:'medium power', view:'st:colcrypt',
  sub:'No villi: a flat surface over straight crypts packed with goblet cells.',
  fig:'H&E section of colonic mucosa, lumen at the top',
  features:[
    ['surf','Surface epithelium','The flat surface between crypt openings, lined by colonocytes that absorb Na⁺ and water. The colon has no villi.'],
    ['crypt','Crypts of Lieberkühn','Straight, test-tube glands side by side like a rack. Stem cells at each base renew the lining about every 5 days.'],
    ['gob','Goblet cells','Clear, mucus-filled cells, far more numerous than in the small intestine. The mucus lubricates the drying stool.'],
    ['lp','Lamina propria','Connective tissue between the crypts with plasma cells, lymphocytes and capillaries.'],
    ['mm','Muscularis mucosae','A thin band of smooth muscle under the crypt bases. A cancer that crosses it into the submucosa can spread.'],
    ['sm','Submucosa','Looser connective tissue with larger vessels and the submucosal nerve plexus.'],
  ],
  path:[['Ulcerative colitis','Continuous inflammation from the rectum upward, with neutrophils in the crypts (crypt abscesses), branching distorted crypts and loss of goblet cells.'],['Colorectal adenoma','Crowded crypts with dark elongated nuclei; most colon cancers grow from these polyps over years.']],
  tour:[
    {text:'This is the colon. Unlike the small intestine it has no villi, just a flat surface.', focus:['surf']},
    {text:'Below the surface, straight crypts stand side by side like test tubes.', focus:['crypt']},
    {text:'The clear bubbles are goblet cells, which make mucus to lubricate the stool.', focus:['gob']},
    {text:'Under the crypt bases is the thin muscularis mucosae, and then the submucosa.', focus:['mm']},
  ],
});
S('adrenal', {
  title:'Adrenal cortex', stain:'H&E', mag:'low power', view:'st:adrenalzones',
  sub:'Three zones from the capsule inward: glomerulosa, fasciculata and reticularis, draining to central veins.',
  fig:'H&E section of adrenal gland cortex at low power, capsule along the edge',
  features:[
    ['cap','Capsule','A thin fibrous coat. Arteries pierce it and run inward through the cortex as sinusoids.'],
    ['zg','Zona glomerulosa','A thin outer layer of small cells in arches. Only these make aldosterone (they have CYP11B2), in response to angiotensin II and high K⁺.'],
    ['zf','Zona fasciculata','The thickest zone: long columns of pale cells full of lipid. Makes cortisol under the control of ACTH.'],
    ['zr','Zona reticularis','An inner network of smaller, darker cells that make adrenal androgens such as DHEA.'],
    ['cv','Central vessels','Blood that has crossed the cortex collects into veins in the centre. It carries cortisol to the medulla, where cortisol switches on the enzyme that makes adrenaline.'],
  ],
  path:[['Addison disease','Autoimmune destruction of the cortex: low cortisol and aldosterone, salt loss, low blood pressure and dark skin from high ACTH.'],['Cushing syndrome','Too much cortisol, from a pituitary tumour, an adrenal adenoma or steroid drugs.']],
  tour:[
    {text:'This is the adrenal cortex at low power. The thin capsule runs along the edge.', focus:['cap']},
    {text:'Just inside it is the zona glomerulosa, which makes aldosterone.', focus:['zg']},
    {text:'The broad middle layer of columns is the zona fasciculata, the cortisol factory.', focus:['zf']},
    {text:'Deepest is the zona reticularis, which makes androgens, and then the central vessels.', focus:['zr','cv']},
  ],
});
S('pituitary', {
  title:'Anterior pituitary', stain:'H&E', mag:'very high power', view:'st:pitcells',
  sub:'Nests of hormone-making cells, pink acidophils and purple basophils, around sinusoidal capillaries.',
  fig:'H&E section of the pars distalis at very high power',
  features:[
    ['acid','Acidophils','Cells with pink, granular cytoplasm: somatotrophs (growth hormone) and lactotrophs (prolactin). About half of the cells here.'],
    ['baso','Basophils','Cells with blue-purple cytoplasm: corticotrophs (ACTH), thyrotrophs (TSH) and gonadotrophs (FSH and LH).'],
    ['sin','Sinusoidal capillaries','Wide, leaky capillaries full of red cells. Releasing hormones from the hypothalamus arrive by portal veins; pituitary hormones leave the same way.'],
    ['ct','Connective tissue','A fine fibrous framework that divides the cells into nests and cords.'],
  ],
  path:[['Prolactinoma','The commonest pituitary tumour: high prolactin stops periods and causes milk production; treated with dopamine agonists.'],['Sheehan syndrome','The pituitary, enlarged in pregnancy, dies after severe blood loss at delivery: no breast milk, then failure of other hormones.']],
  tour:[
    {text:'This is the anterior pituitary at very high power. The cells sit in nests around capillaries.', focus:['ct']},
    {text:'Cells with pink cytoplasm are acidophils. They make growth hormone or prolactin.', focus:['acid']},
    {text:'Cells with purple cytoplasm are basophils. They make ACTH, TSH, FSH and LH.', focus:['baso']},
    {text:'Red cells mark the sinusoidal capillaries that carry the hormones away.', focus:['sin']},
  ],
});
S('thymus', {
  title:'Thymus medulla', stain:'H&E', mag:'high power', view:'st:thymuslobule',
  sub:'A Hassall’s corpuscle, a whorl of epithelial cells, among densely packed developing T cells.',
  fig:'H&E section of thymic medulla with a large Hassall’s corpuscle',
  features:[
    ['hc','Hassall’s corpuscle','Concentric whorls of flattened epithelial cells, found only in the medulla. They release TSLP, which helps regulatory T cells develop.'],
    ['ker','Keratinised core','The centre of the whorl turns into pink keratin and cell debris as the corpuscle ages.'],
    ['lym','Thymocytes','Developing T cells with small, round, dark nuclei. Those in the medulla survived positive selection and are now tested against self-proteins (negative selection).'],
    ['erc','Epithelial reticular cells','Larger, paler nuclei among the thymocytes. Medullary ones use AIRE to display proteins from the whole body, so self-reactive T cells can be removed.'],
  ],
  path:[['Thymoma and myasthenia gravis','Tumours of thymic epithelium are linked to autoimmune myasthenia gravis, with antibodies against the acetylcholine receptor.'],['DiGeorge syndrome','A 22q11 deletion stops the thymus forming: few T cells and repeated viral and fungal infections.']],
  tour:[
    {text:'This is the thymus medulla. The big pink whorl is a Hassall’s corpuscle.', focus:['hc']},
    {text:'Its centre has turned into keratin.', focus:['ker']},
    {text:'All around are thymocytes, developing T cells with small dark nuclei.', focus:['lym']},
    {text:'The larger pale nuclei are epithelial cells that test each T cell against the body’s own proteins.', focus:['erc']},
  ],
});
S('node', {
  title:'Lymph node', stain:'H&E', mag:'low power', view:'st:lymphnode',
  sub:'A whole small node: follicles in the cortex, T-cell paracortex below, sinuses under the capsule, all set in fat.',
  fig:'H&E section through a whole small lymph node in fat',
  features:[
    ['cap','Capsule','A thin fibrous coat. Afferent lymphatic vessels pierce it all around.'],
    ['sinus','Subcapsular sinus','Lymph arrives under the capsule and seeps through the node along sinuses, past macrophages and dendritic cells.'],
    ['fol','Lymphoid follicles','B-cell follicles in the outer cortex. After an antigen arrives they form pale germinal centres where antibodies are refined.'],
    ['para','Paracortex','The deeper cortex, full of T cells. Lymphocytes enter from blood through its high endothelial venules.'],
    ['hilum','Hilum','Where the artery enters and the vein and efferent lymphatic leave.'],
    ['fat','Fat','Lymph nodes sit in fat, along the lymphatic vessels.'],
  ],
  path:[['Reactive lymphadenitis','Infection makes follicles grow large germinal centres, and the node swells and hurts.'],['Lymphoma','Sheets of one type of lymphocyte efface the normal follicles and sinuses; the node is usually painless and rubbery.']],
  tour:[
    {text:'This is a whole small lymph node, surrounded by fat.', focus:['fat']},
    {text:'Lymph enters through the capsule and flows in the subcapsular sinus just under it.', focus:['cap','sinus']},
    {text:'The rounded nodules in the outer cortex are B-cell follicles.', focus:['fol']},
    {text:'Deeper is the paracortex, the T-cell zone, and the hilum where vessels leave.', focus:['para','hilum']},
  ],
});
S('bone', {
  title:'Compact bone', stain:'ground section (unstained)', mag:'medium power', view:'st:osteon',
  sub:'Osteons: rings of lamellae around a central canal, with dark lacunae linked by fine canaliculi.',
  fig:'Ground section of compact bone, cut across the osteons',
  features:[
    ['hc','Haversian canal','The central canal of each osteon, carrying blood vessels and nerves along the bone. In this dried section it is empty and black.'],
    ['lam','Concentric lamellae','Rings of mineralised collagen around the canal. Fibres in neighbouring rings run in different directions, like plywood.'],
    ['lac','Lacunae','Small dark spaces that held osteocytes. In a ground section they fill with debris and look black.'],
    ['can','Canaliculi','Hair-thin channels radiating from each lacuna. Osteocyte processes run through them and connect by gap junctions to sense strain.'],
  ],
  path:[['Osteoporosis','Normal bone, but less of it: thin trabeculae and cortex, so it breaks easily.'],['Osteomalacia','Too little vitamin D: new matrix is not mineralised, leaving wide unmineralised seams.']],
  tour:[
    {text:'This is a thin slice of dried bone, ground down until light passes through. It is unstained.', focus:[]},
    {text:'The black hole is a Haversian canal, which carries blood vessels down the middle of an osteon.', focus:['hc']},
    {text:'Around it run the rings of lamellae.', focus:['lam']},
    {text:'The dark spaces are lacunae where osteocytes lived, connected by tiny canaliculi.', focus:['lac','can']},
  ],
});
S('skm', {
  title:'Skeletal muscle', stain:'H&E', mag:'medium power', view:'st:muscle',
  sub:'Muscle cut across: polygonal fibres grouped into fascicles by connective-tissue septa.',
  fig:'H&E cross-section of skeletal muscle',
  features:[
    ['fibre','Muscle fibres','Each pink polygon is one fibre, a single cell up to several centimetres long with hundreds of nuclei pushed to its edge.'],
    ['myo','Myofibrils','The fine stippling inside each fibre is its myofibrils cut across, each made of sarcomeres in series.'],
    ['endo','Endomysium','A delicate sheath of connective tissue and capillaries around every fibre.'],
    ['fasc','Fascicle','A bundle of fibres. The whole muscle is made of many fascicles.'],
    ['peri','Perimysium','Thicker connective-tissue septa between fascicles, carrying bigger vessels and nerves.'],
  ],
  path:[['Duchenne muscular dystrophy','No dystrophin: fibres tear, die and are replaced by fat and fibrous tissue; fibres vary widely in size.'],['Neurogenic atrophy','When a nerve dies, its fibres shrink into small angular groups.']],
  tour:[
    {text:'This is skeletal muscle cut across its fibres.', focus:['fibre']},
    {text:'Each fibre is packed with myofibrils, seen end-on as fine dots.', focus:['myo']},
    {text:'Fibres are grouped into fascicles.', focus:['fasc']},
    {text:'Thin endomysium wraps each fibre, and thicker perimysium separates the fascicles.', focus:['endo','peri']},
  ],
});
S('skin', {
  title:'Skin', stain:'H&E', mag:'low power', view:'st:epidermis',
  sub:'Keratinised epidermis with rete ridges over a collagen-rich dermis.',
  fig:'H&E section of skin (a small, harmless naevus sits in the deeper dermis)',
  features:[
    ['corn','Stratum corneum','Dead, flattened cells full of keratin, the waterproof outer layer. Its basket-weave look is normal.'],
    ['spin','Stratum spinosum','Several layers of keratinocytes joined by desmosomes, which appear as "spines" between cells.'],
    ['basal','Stratum basale','A single row of dividing cells on the basement membrane, with melanocytes among them.'],
    ['rete','Rete ridge','Downward ridges of epidermis that interlock with the dermis, so the layers do not slide apart.'],
    ['pap','Dermal papilla','Upward fingers of dermis between the rete ridges, carrying capillary loops.'],
    ['pd','Papillary dermis','Fine, loose collagen just under the epidermis.'],
    ['rd','Reticular dermis','Thick, dense bundles of collagen that give skin its strength.'],
    ['ves','Blood vessel','A small vessel in the dermis. Skin vessels widen to lose heat.'],
    ['nev','Naevus cells','A small nest of benign melanocytes, a common mole, in the dermis.'],
  ],
  path:[['Psoriasis','Fast turnover thickens the epidermis with long, even rete ridges and nuclei kept in the stratum corneum.'],['Melanoma','Malignant melanocytes spread up through the epidermis and down into the dermis; depth of invasion predicts outcome.']],
  tour:[
    {text:'This is skin at low power. The top layer is the stratum corneum, made of dead keratin-filled cells.', focus:['corn']},
    {text:'Below it, living keratinocytes form the stratum spinosum, and the basal layer at the bottom divides.', focus:['spin','basal']},
    {text:'The epidermis dips down in rete ridges, which interlock with dermal papillae.', focus:['rete','pap']},
    {text:'The dermis below is collagen: fine in the papillary layer and thick in the reticular layer.', focus:['pd','rd']},
  ],
});
S('artery', {
  title:'Muscular artery', stain:'elastic stain', mag:'low power', view:'st:arterywall',
  sub:'Three layers: wavy internal elastic lamina, a thick smooth-muscle media, and a collagen adventitia.',
  fig:'Muscular artery cut across, stained for elastic fibres (blood cells in the lumen are orange)',
  features:[
    ['lum','Lumen','The channel for blood. Here it still holds red cells.'],
    ['iel','Internal elastic lamina','A wavy sheet of elastin just under the endothelium. It is wavy because the artery contracted when it was removed.'],
    ['media','Tunica media','Circular smooth-muscle cells. Their tone sets the diameter of the artery and so the blood flow.'],
    ['eel','External elastic lamina','A thinner elastic layer at the outer edge of the media.'],
    ['adv','Tunica adventitia','Collagen (blue here) anchoring the artery, with its own small vessels and nerves.'],
    ['vv','Small vessel','A small vessel in the surrounding tissue; large arteries feed their own walls with vasa vasorum.'],
  ],
  path:[['Atherosclerosis','Lipid, foam cells and fibrous caps build up in the intima, narrowing the lumen.'],['Hypertensive arteriolosclerosis','Thick, glassy walls in small arteries from long-standing high blood pressure.']],
  tour:[
    {text:'This is a muscular artery cut across, stained for elastic fibres.', focus:['lum']},
    {text:'The wavy dark line is the internal elastic lamina.', focus:['iel']},
    {text:'Outside it is the tunica media, a thick ring of smooth muscle.', focus:['media']},
    {text:'The blue outer layer is the adventitia, made of collagen.', focus:['adv']},
  ],
});

Object.assign(MAP, {
  'st:spleen':['spleen'], 'st:splenicpulp':['spleen'],
  'st:bladder':['bladder'], 'st:bladderwall':['bladder'], 'cell:detrusor':['bladder'],
  'st:esophagus':['oeso'], 'st:oesowall':['oeso'],
  'st:colon':['colon'], 'st:colcrypt':['colon'], 'cell:colonocyte':['colon'],
  'st:adrenal':['adrenal'], 'st:adrenalzones':['adrenal'], 'cell:zg':['adrenal'],
  'st:pituitary':['pituitary'], 'st:pitcells':['pituitary'],
  'st:thymus':['thymus'], 'st:thymuslobule':['thymus'],
  'st:lymphnode':['node'], 'st:germinal':['node'],
  'st:bone':['bone'], 'st:osteon':['bone'], 'cell:osteoclast':['bone'],
  'st:muscle':['skm'], 'st:sarcomere':['skm'], 'cell:skm':['skm'],
  'st:skin':['skin'], 'st:epidermis':['skin'], 'cell:sweatduct':['skin'],
  'st:vessels':['artery'], 'st:arterywall':['artery'], 'cell:vsmc':['artery'],
});

// ---------------------------------------------------------------- photos
const P = {
  kcortex:{mag:'medium power', fig:'H&E photo of renal cortex: a glomerulus, tubules and an arteriole on the left',
    pins:{glom:[430,400,140], bowman:[262,470], capsule:[330,556], pct:[700,160,40], brush:[862,545], dct:[478,646], md:[622,372], ptc:[858,312]},
    extra:[['art','Small artery','A small artery with a thick ring of smooth muscle (an interlobular artery or arteriole). Afferent arterioles branch from these to feed each glomerulus.']], pinsX:{art:[70,360,70]}},
  kmedulla:{mag:'high power', fig:'H&E photo of renal medulla: collecting ducts cut across',
    pins:{cd:[465,465,70], int:[530,390], vr:[150,575]},
    sub:'Collecting ducts, lined by cuboidal cells with crisp borders, packed in a thin interstitium with capillaries.'},
  glom:{stain:'PAS', mag:'high power', fig:'PAS-stained photo of a normal glomerulus with proximal tubules around it',
    pins:{loop:[560,290], gbm:[330,372], mes:[445,400], podo:[625,452], bs:[372,182], par:[288,430], pt:[150,340,80]},
    key:[['#c2187a','<b>Magenta</b> is PAS: sugar-rich basement membranes and brush borders.'], ['#7d6fb3', '<b>Blue-grey dots</b> are nuclei (haematoxylin).']]},
  myo:{mag:'high power', fig:'H&E photo of cardiac muscle cut along the fibres, with red cells in the capillaries between them',
    pins:{fibre:[250,452], nucleus:[176,150], stri:[880,330], cap:[330,420], fib:[622,100]}},
  alveoli:{mag:'low power', fig:'H&E photo of lung: alveoli opening off an alveolar sac',
    pins:{alv:[240,240,40], sept:[350,405]},
    extra:[['sac','Alveolar sac','A space at the end of an alveolar duct that several alveoli open into.']], pinsX:{sac:[600,230]},
    tour:[
      {text:'Most of the lung is air. Each white space is an alveolus.', focus:['alv']},
      {text:'Several alveoli open into a shared space called an alveolar sac.', focus:['sac']},
      {text:'The thin walls between them are the septa. Each carries capillaries only a fraction of a micrometre from the air.', focus:['sept']},
    ]},
  bronchus:{mag:'low power', fig:'H&E photo of a bronchiole in lung, alveoli all around',
    sub:'A small bronchiole: folded epithelium, a ring of smooth muscle, and no cartilage or glands (those are only in bronchi).',
    pins:{muscle:[628,362]},
    extra:[['bep','Ciliated epithelium','Simple columnar to cuboidal ciliated cells, thrown into folds. Club (Clara) cells among them secrete protective proteins and detoxify inhaled chemicals; goblet cells become rare this far down.'], ['brl','Bronchiole','A small airway under about 1 mm. Unlike a bronchus it has no cartilage plates and no glands, so it relies on surrounding lung tissue to stay open.'], ['alv','Alveoli','The gas-exchange air spaces that surround every airway.'], ['pa','Small pulmonary artery','Arteries run alongside the airways and carry deoxygenated blood to the alveoli.']],
    pinsX:{bep:[440,425], brl:[470,345,60], alv:[150,150], pa:[935,130]},
    tour:[
      {text:'This is a small bronchiole in the lung, cut across, with alveoli all around it.', focus:['brl']},
      {text:'Its lining is a folded, ciliated epithelium.', focus:['bep']},
      {text:'Around it is a ring of smooth muscle. In asthma this muscle squeezes the airway shut.', focus:['muscle']},
      {text:'Bronchioles have no cartilage or glands. Those appear only in the larger bronchi.', focus:[]},
    ]},
  stomach:{mag:'low power', fig:'H&E photo of gastric body mucosa, lumen at the top',
    pins:{surf:[130,150], pit:[255,170], par:[300,330], chief:[430,420], lp:[530,140], mm:[450,525]}},
  intestine:{mag:'low power', fig:'H&E photo of small-intestine mucosa: villi above, crypts below',
    pins:{villus:[548,120,50], ent:[592,165], gob:[455,255], core:[340,110], crypt:[380,450,40], paneth:[140,590], mm:[500,748]}},
  liver:{stain:'reticulin stain', mag:'low power', fig:'Reticulin-stained photo of liver from a portal triad (top left) to a central vein (right); the zone labels are the authors’',
    sub:'A reticulin stain outlines the hepatocyte plates in black, from a portal triad (zone 1) to the central vein (zone 3).',
    pins:{pv:[100,130], ha:[228,262], bd:[340,118], plates:[560,300], sin:[610,440], cv:[690,700]},
    key:[['#222', '<b>Black lines</b> are reticulin fibres (type III collagen) lining the sinusoids.'], ['#ead0d4', '<b>Pink</b> is the hepatocyte cytoplasm.']]},
  pancreas:{mag:'low power', fig:'Photo of pancreas: dark acini, pale islets and an interlobular duct',
    pins:{acini:[150,262], islet:[440,215,50], sept:[630,175], duct:[870,520]}},
  thyroid:{mag:'medium power', fig:'H&E photo of thyroid follicles of many sizes',
    pins:{fol:[630,240,60], col:[420,140], thy:[262,300]}},
  nerve:{mag:'low power', fig:'H&E photo of a peripheral nerve cut across: one large fascicle and several small ones',
    pins:{epi:[870,170], peri:[298,140], fasc:[450,300,120], ax:[640,380], ves:[230,280]}},
  spleen:{mag:'low–medium power', pins:{wp:[540,262,70], mz:[640,330], rp:[150,560], cap:[905,500]}},
  bladder:{pins:{uro:[520,470], umb:[700,262], fold:[430,430], lp:[330,200], ves:[620,740]}},
  oeso:{pins:{surf:[720,62], sq:[560,170], basal:[540,450], pap:[400,330], lp:[500,590]}},
  colon:{pins:{surf:[400,100], crypt:[260,330,40], gob:[560,180], lp:[595,330], mm:[500,490], sm:[300,560]}},
  adrenal:{pins:{cap:[480,548], zg:[420,522], zf:[450,440], zr:[420,340], cv:[880,222]}},
  pituitary:{pins:{acid:[420,460], baso:[550,240], sin:[330,340], ct:[200,200]}},
  thymus:{pins:{hc:[600,650,150], ker:[420,230], lym:[100,300], erc:[840,440]}},
  node:{pins:{cap:[42,330], sinus:[900,560], fol:[230,170,60], para:[520,330], hilum:[765,665], fat:[70,700]}},
  bone:{pins:{hc:[590,215,45], lam:[720,300], lac:[464,148], can:[330,250]},
    key:[['#222', '<b>Black</b> marks empty spaces filled with debris: canals, lacunae and canaliculi.'], ['#e9e6dc', '<b>Pale</b> areas are mineralised bone matrix.']]},
  skm:{pins:{fibre:[150,450], myo:[720,450], endo:[380,160], fasc:[300,350,90], peri:[470,330]}},
  skin:{pins:{corn:[500,140], spin:[350,250], basal:[450,295], rete:[230,370], pap:[640,250], pd:[700,330], rd:[300,650], ves:[420,425], nev:[470,550]}},
  artery:{pins:{lum:[520,420,90], iel:[805,330], media:[860,470], eel:[902,580], adv:[175,480], vv:[390,140]},
    key:[['#4a2e6e', '<b>Dark purple</b> wavy lines are elastic laminae.'], ['#3b6fc4', '<b>Blue</b> is collagen.'], ['#d9a63a', '<b>Orange</b> dots are red blood cells.'], ['#c9c3d6', '<b>Grey-violet</b> is smooth muscle.']]},
};
window.HISTO_PHOTO = {};
for (const [k, p] of Object.entries(P)){
  const [file, who, lic, w, h] = C[k];
  Object.assign(p.pins, p.pinsX || {});
  window.HISTO_PHOTO[k] = Object.assign({src:`assets/histo/${k}.jpg`, w, h, credit:[file, who, lic], fig:HISTO[k].fig, key:HE}, p);
}
})();
