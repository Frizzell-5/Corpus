# Regional anatomy model attribution

The files in this folder (`zatlas.json`, `z-*.bin.gz`) are an adaptation of **Z-Anatomy** and are licensed under **CC BY-SA 4.0** (https://creativecommons.org/licenses/by-sa/4.0/). This licence covers these model files only, not the rest of Corpus.

- Source: Z-Anatomy, "The libre 3D atlas of anatomy", https://www.z-anatomy.com
- Repository: https://github.com/LluisV/Z-Anatomy, branch `PC-Version`, commit `6c7f9016bd5899ac8edafd31b9900c151df42ed6` (2024-12-25). The models were downloaded on 2026-12-27.
- Files used: `Resources/Models/FBX/` MuscularSystem100, SkeletalSystem100, NervousSystem100, CardioVascular41, VisceralSystem100, Joints100, LymphoidOrgans100, "Regions of human body100".
- Licence statement: Z-Anatomy says its content shared before 2027 is CC BY-SA 4.0. Content shared from 2027 is CC BY-NC-SA 4.0. The commit above is from before 2027.
- Authors (human model): Kousaku Okubo, Gauthier Kervyn. Unity development: Lluis Vinent, Gauthier Kervyn, Morgan Le Chénéchal, Colline Brassard, Christophe Céleste.
- Z-Anatomy is based on **BodyParts3D**, © The Database Center for Life Science, CC BY 4.0. Z-Anatomy also lists these reference models: "Brainder" and "White matter" (University of Washington), and "Cranial Nerves and Foramina" (University of Dundee, CAHID, CC BY 4.0).

## Parts left out

Z-Anatomy's attribution list also names two non-commercial reference models:

- "Anatomy of the Inner Ear", University of Dundee School of Medicine, CC BY-NC-SA 4.0
- "Kidney", Lissie Cowley, CC BY-NC 4.0

Z-Anatomy does not say which of its meshes come from these, so the meshes that could come from them were excluded at conversion:

- Kidney (left and right)
- Renal pelvis (left and right)
- Intrarenal arteries and veins of each kidney
- Cochlea (left and right)
- Vestibule (left and right)

The two kidneys in this build come from **BodyParts3D** (CC BY 4.0), the same source as `assets/anatomy/`. They were moved onto the position of the Z-Anatomy kidneys.

Every part in `zatlas.json` has a `lic` field naming its source licence.

## Adaptations

- Each mesh's world transform was baked in and units converted from centimetres to metres.
- Coincident vertices were welded, and the geometry was simplified with meshoptimizer (target about 12% of triangles, error limit 0.35–0.5%, borders locked).
- Positions were quantised to 16-bit integers, normals to 8-bit, and the result packed into gzip chunks.
- Material groups were turned into per-vertex tissue codes (tendon, cartilage, enamel).
- Label pins were converted into landmark points.
- Origin and insertion patches were linked to their muscles.
- Structures were sorted into display systems, and display colours were assigned.

The descriptive text in the regional knowledge base (`js/regional-kb*.js`) was written for Corpus and is not taken from Z-Anatomy.

The conversion scripts (`zconvert.mjs`, `zpost.mjs`) are kept outside this repository.

Corpus is an educational interface, not a clinical tool.
