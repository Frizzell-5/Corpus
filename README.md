<p align="center"><img src="icons/icon.svg" width="88" alt=""></p>

<h1 align="center">Corpus Atlas</h1>

<p align="center"><b>Zoom from the whole human body to a single ion channel.</b><br>
An interactive anatomy and physiology atlas that goes past the organ level: into the nephron, onto the membrane of one cell, down to each transporter, with live physiology, drugs and diseases.</p>

<p align="center"><img src="assets/shots/pct.jpg" width="820" alt="Proximal tubule cell in Corpus"></p>

## What it does

| Level | Example | What you can do |
|---|---|---|
| 1 · Body | 3D model, 10 systems | Rotate, peel back skin, isolate organs, quiz yourself |
| 2 · Organ | Kidney coronal section, heart, alveolus | Click every region; follow vessels; run the cardiac cycle |
| 2 · Region | Anterolateral abdominal wall (3D dissection) | Peel skin to peritoneum, step dissection, inside view, hernias, incisions |
| 3 · Functional unit | Nephron, glomerular barrier, axon membrane | Live osmolality, Starling forces, Hodgkin–Huxley |
| 4 · Cell | 21 cell types | Watch ions move through each pump, channel and carrier |
| 5 · Transporter | 176 transporters | Gene, stoichiometry, regulation, drugs, inherited diseases |

- **90+ drug, hormone and disease switches** (furosemide, ADH, aldosterone, Bartter, Gitelman, Liddle, cystic fibrosis, cholera toxin, SGLT2 inhibitors…) that block, boost or insert the right transporters.
- **6 simulators:** cardiac cycle (Wiggers diagram + PV loop), urine concentration, glomerular filtration, gas exchange and O₂–Hb curve, action potential, and AP-driven myocyte and pacemaker cells.
- **Regional 3D atlas:** 31 regions (head and neck, thorax, abdomen, pelvis, back, upper and lower limb, and whole-body systems) built on about 3,900 structures from the Z-Anatomy model. Each region can be dissected layer by layer, from skin and deep fascia through each muscle layer to bones and ligaments. Labels have leader lines. Clicking a structure gives a card with origin, insertion, action, innervation with roots, blood supply and a clinical note (about 470 entries). Origin and insertion patches are painted on the bone, and a nerve can highlight the muscles it supplies. Muscles can be coloured by action. The atlas also has section planes, landmarks, a quiz, and an overview of each region with its boundaries and contents.
- **Abdominal wall:** a 3D layer-by-layer dissection of the anterolateral abdominal wall (skin, Camper's and Scarpa's fascia, the three flat muscles, rectus sheath, transversalis fascia, peritoneum) with fibre directions, nerves T7–L1, epigastric vessels, umbilical folds and fossae from inside, surface regions, dermatomes, landmarks, incisions, 7 hernias and muscle actions. Linked 2D views cover the rectus sheath above and below the arcuate line, the inguinal canal with hernia routes, and the spermatic cord.
- **Narrated guided tours** on every level, quiz modes, and search by gene, drug or disease.

## Run it

- **Online:** open `app.html` from the website.
- **Offline:** download `Corpus.zip` from the website or the latest release, unzip, and double-click `Corpus.html`.
- **From source:** `./scripts/build.sh`, then serve `dist/` (for example `cd dist && python3 -m http.server`).

## Project layout

```
atlas.html            the app (an HTML fragment, also published as a claude.ai artifact)
index.html            project page
js/species.js         ion/molecule registry
js/cells-*.js         cell definitions: transporters, paracellular routes, conditions, tours
js/cellview.js        engine that draws and animates any cell definition
js/body3d.js          procedural 3D body (Three.js)
js/regions.js         abdominal wall dissection; dispatches the other rg: views
js/zengine.js         Z-Anatomy model loader and renderer (per-part state textures, picking, peeling)
js/regional*.js       regional atlas UI, region definitions and knowledge base
js/structures-regional.js   rectus sheath, inguinal canal, spermatic cord views
js/kidney.js          kidney section, nephron model, glomerulus
js/heart.js · lung.js · neuro.js   simulators
js/app.js             navigation, tours, search, atlas index
vendor/               Three.js 0.147 (MIT)
scripts/build.sh      builds dist/ (site + offline zip)
scripts/deploy.sh     builds and deploys dist/ to Cloudflare Pages
```

### Adding a cell

Add a `defCell({...})` block to `js/cells-kidney.js` or `js/cells-other.js`. Each transporter is
`T(id, label, 'ap'|'bl', type, [[species, 'in'|'out', count]], {gene, info, reg, drugs, dis})`.
Conditions list the transporter ids they `block`, `boost`, `slow` or `restore`. The engine,
search and atlas index pick the new cell up automatically.

## Accuracy

Transporter placement, stoichiometry, genes and pharmacology follow standard physiology teaching. The
quantitative models are simplified teaching models tuned to textbook values. The 3D body is schematic.
Corpus is for education only and is not medical advice.

© 2026 Shadan Alrawi. All rights reserved, except third-party material:

- `assets/anatomy/`: adapted from BodyParts3D, © DBCLS, CC BY 4.0. See `assets/anatomy/ATTRIBUTION.md`.
- `assets/zanatomy/`: the regional anatomy model, adapted from Z-Anatomy. These model files are licensed CC BY-SA 4.0. See `assets/zanatomy/ATTRIBUTION.md`.
- Three.js is © its authors, MIT licence.
