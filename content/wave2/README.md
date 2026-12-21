# Fracturely Wave 2 Content Pack Drafts
Dec 20, 2026. Content first, design last per Mathew. 15 cases, 3 per pack, shelf style per specs/shelf-style-guide.md, schema matched to content/cases/*.json. Images are pending placeholders with attributionId pending-<case-id>. Do not ship until IMAGE-CANDIDATES.md candidates are visually verified, licensed per file, cropped, and entered in ATTRIBUTION.

## Packs
- tibial-plateau-schatzker.json: II split-depression operative, IV medial with vascular and peroneal findings, VI bicondylar dissociation staged fixation.
- hip-intertrochanteric.json: AO/OTA 2018 31-A1 stable either implant, 31-A2 unstable nail, 31-A3 reverse oblique nail. Hemiarthroplasty and cannulated screws are femoral neck traps.
- scaphoid.json: occult suspected immobilize plus MRI, nondisplaced waist athlete shared decision screw, displaced proximal pole B3 fixation. Third case blocked on acute proximal pole film.
- salter-harris.json: II distal radius, Tillaux III distal tibia 3 mm step fixation, presumed occult I distal fibula. Tillaux film gap flagged.
- open-fracture-gustilo.json: type I antibiotics within 1 hour, IIIB coverage flap, IIIC arterial repair. Type I film gap flagged, grade carried by vignette.

## Accuracy decisions and disagreements, 2/3-pass
- Schatzker: operative threshold taught as depression or step over 2 to 3 mm plus widening over 5 mm and instability, cases made unambiguous at 8 mm. Type I depression allowance under 4 mm in original sources noted, avoid borderline keys. Frequency claims vary wildly, not taught as a number.
- Intertrochanteric: AO/OTA 2018 lateral wall competence decides A1 vs A2, not lesser trochanter alone. AAOS stable either implant, unstable or reverse oblique nail. NICE is more sliding-screw leaning except reverse oblique, noted for explanation layer. Surgery 24 to 48 hours, weight-bearing as tolerated.
- Scaphoid: displacement over 1 mm is classic instability marker, but EFORT fixes at 1.5 mm or more and SWIFFT supports cast-first up to 2 mm waist. Operative case uses 2.5 mm proximal pole plus DISI so key is unambiguous. Athlete case states preference explicitly so cast is not marked wrong in principle. Herbert B4 perilunate, B5 comminuted; some sites swap them.
- Salter-Harris: type II most common, textbook about 75 percent vs 54 percent population series, cohort must be named. Risk is type by site by displacement, distal femur II arrest exceeds III in Basener data. Articular step over about 2 mm fixation convention. Follow-up at least 1 year, high-risk 12 to 24 months or to maturity.
- Gustilo: wound length does not override energy, contamination, coverage, or artery. Final grade in OR after debridement. Antibiotics within 1 hour, cefazolin I/II, add gram-negative III, add anaerobic cover farm or fecal. No ED probing, irrigation, or closure. Six-hour rule has no rigid cliff; high-energy debridement within about 12 hours, others within 24, flap target 72 hours. Infection percentages are ranges.

## Uncertainties and blockers
1. Every image needs human visual verification. Captions misclassify: Wikimedia hip file titled stable but comminuted, Tillaux article calls III and IV, scaphoid figure captions conflict.
2. License versions must be rechecked on file pages: Heilman scaphoid, Hellerhoff Salter-Harris, Gilo1969 scaphoid. ShareAlike and NC restrictions matter if paywall returns.
3. Image gaps: acute displaced proximal scaphoid, classic Tillaux, Gustilo type I/II, clean Schatzker IV and VI under CC BY. PlaTiF CC BY 4.0 is best Schatzker pool after label-conflict exclusion.
4. Vignette demographics are fictionalized teaching stems; where a film patient age or mechanism is known and mismatched, either adjust stem or credit separately. A1 hip film patient is 45, stem is 78.
5. Browse reference pages, Compare pairs, pack registration, Rounds pool, and attribution rows are app integration work for Claude Code, not done here.

## Exact next Claude Code paste for Mathew
Copy the block below into a fresh Claude Code session in the fracture-trainer repo after copying content/wave2/*.json into the repo content folder.

---
Read CLAUDE.md and specs/shelf-style-guide.md first. Integrate the 5 wave 2 case packs I copied into content/wave2/ (tibial-plateau-schatzker, hip-intertrochanteric, scaphoid, salter-harris, open-fracture-gustilo, 3 cases each, 15 total) into the app the same way wave 1 packs in content/cases/ are registered: pack list, Learn daily sets, Rounds pool, Browse filters, dashboard pack progress. Keep case IDs, correctIndex, histories, explanations, science cards, pearls, and sources exactly as written. Images are pending placeholders with attributionId pending-<case-id>; use a clearly labeled placeholder film panel for wave 2 cases, keep credits reveal-only, and do not invent attribution rows or download images. Add Browse reference entries for Schatzker, AO/OTA intertrochanteric, Herbert scaphoid, Salter-Harris, and Gustilo-Anderson using the classification tables and pearls in content/wave2/README.md, no em dashes anywhere. Run the full test suite and check:launch, fix validator failures by adjusting code or schema registration only, not case content, and report test count, files changed, and any case that fails validation with the exact error. Commit when green. Do not change design, fonts, or home page in this session.
---
