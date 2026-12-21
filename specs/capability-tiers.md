# Capability tiers: verification (2026-12-20, rechecked 2026-12-21)

Research only. No case JSON, walkthrough JSON, or app code changed. Scope: what
a **health post**, **district hospital** and **regional hospital** can offer for
13 fracture-care capabilities, so walkthrough and Rural-mode options stay
tier-honest. Checks the provisional `TIER_CAPABILITIES` in
`src/lib/walkthrough.ts` (DECISIONS.md 2026-12-20, "provisional").

## Read this first: reconciled with the treatment reference

Reconciled cell by cell on 2026-12-21 in specs/treatment-reference.md section 3, which
lists every disagreement and verdict. No cell in the matrix below changed. That file adds
rows this one lacks: standard nailing, plates, arthroplasty and a field hospital column.
One tightening affects code: `internal-fixation` at regional should be **modeled**, not a
default, because implant supply limits plates as much as SIGN nails.

## Primary source and tier mapping

**Guidelines for Essential Trauma Care, 2nd edition (2026)**, WHO and IATSIC.
Mock C, Hardcastle TC, Gaarder C, et al. World J Surg 2026.
PMID 42008664, PMC13242067, [10.1002/wjs.70321](https://doi.org/10.1002/wjs.70321).
Read in full text (PMC). Grade D (guideline consensus), but it is the global
reference for which trauma resources belong at which facility level.

Its four levels map to ours:

| EsTC level | EsTC definition (quoted/paraphrased) | Fracturely tier |
|---|---|---|
| Clinic | Outpatient, staffed by nurses or mid-level providers (clinical officers). The 2026 edition **excludes** "village health posts staffed by providers with a few months training". | Health post (only if nurse-staffed; a lay-staffed post sits below EsTC) |
| First-level hospital | Smaller hospital, general doctors, "may or may not have operating theater capabilities". | District hospital |
| Second-level (referral) | At least a general surgeon; "may also include orthopedic surgeons"; has operating theaters. | Regional hospital |
| Tertiary | Broad subspecialty, usually teaching. | Standard clinical (roughly) |

EsTC ratings: **Co** (core) = "assured at that level in all cases, even where
resources are most severely restricted"; **Ex** (extended) = improves outcome,
"not likely to be affordable or practical for all facilities of a given level";
**NA** = not applicable at that level.

Correction checked: PMID 42400540,
[10.1002/wjs.70471](https://doi.org/10.1002/wjs.70471) changes one cell only, the
mechanical ventilator at clinic level (now NA). No row here is affected. PMC has no
text for it; this was read from a search extract of the Wiley page, not the page itself.

## Cell verdicts

- **supported**: a source places it at this tier (EsTC Core, or consistent
  field data). Safe to key as available without saying so in the tierLine.
- **modeled**: EsTC Extended, or no source names this tier. Allowed only if the
  case's tierLine **stipulates** it ("this district hospital has a surgeon who
  does fasciotomies"). Never the silent default.
- **unsupported**: EsTC NA at this tier, or field data show it is absent.
  Do not offer as an on-site option; only as a transfer reason.

Grades use the repo scale: A meta-analysis of RCTs; B meta-analysis of
observational / Cochrane low certainty / one large RCT; C single observational
study; D guideline consensus, expert opinion, review.

## Matrix

Bracketed letters are the sources for that cell, listed under the table.

| Capability | Health post | District hospital | Regional hospital |
|---|---|---|---|
| Analgesia | **supported** for oral paracetamol, ibuprofen, aspirin (Co) [E]. Opioid **modeled** (Ex) [E] | **supported** (morphine, codeine Co) [E]; in stock at 60% of Malawi districts [M] | **supported** (Co) [E, M] |
| Haematoma block | **modeled** (local anaesthetic Co, closed reduction Ex; block not named) [E, H] | **modeled** (same ratings) [E, H] | **supported** by extension (closed reduction Co) [E, H] |
| Splint | **supported** (Co) [E] | **supported** (Co) [E] | **supported** (Co) [E] |
| Cast | **unsupported** (not listed for clinics) [E] | **supported** on field data [M, S, D], though EsTC says Ex [E] | **supported** (Co) [E, M] |
| Traction (skin / skeletal) | **unsupported** (NA / NA) [E] | **modeled** (Ex / Ex) [E]; present at 80% / 60%, barriers at 76% / 96% [M] | **supported** (Co / Co) [E], field caveat [M] |
| External fixation (incl. pins and plaster) | **unsupported** (NA) [E] | **modeled** (Ex) [E]; fixator at 40% [M], not recommended for non-operative providers [D] | **supported** (Co) [E, D], field caveat [R] |
| SIGN nail | **unsupported** (internal fixation NA) [E] | **unsupported** as default (internal fixation Ex [E]; nails at 0 of 25 [M]; not recommended for non-operative providers [D]) | **modeled** (essential for a specialist provider [D], but sustainable implants at about 10% of referral hospitals [S]) |
| Fasciotomy | **unsupported** (NA) [E] | **modeled** (Ex) [E] | **supported** (Co) [E] |
| IV antibiotics | IV route **modeled** (IV access Ex; benzylpenicillin Co). Cefazolin, gentamicin, clindamycin **unsupported** (NA) [E] | **supported** (Co) [E]; in stock at 76% [M] | **supported** (Co) [E, M] |
| Tetanus toxoid | **supported** if there is refrigeration (Co, footnoted) [E] | **supported** (Co) [E] | **supported** (Co) [E] |
| Tetanus immune globulin | **unsupported** (NA) [E] | **supported** by guideline (Co) [E], global shortage [T] | **supported** by guideline (Co) [E], same caveat [T] |
| Oxygen | **unsupported** as default (Ex; "beyond the realm of feasibility for many clinics") [E], absent in the field [O1] | **supported** by guideline (Co) [E], field reliability poor [O2] | **supported** (Co) [E] |
| Pulse oximetry (context for oxygen) | **supported** (Co) [E] | **supported** (Co) [E]; 80% [M] | **supported** (Co) [E] |

| Key | Source | PMID | DOI | Grade |
|---|---|---|---|---|
| E | Mock 2026, Essential Trauma Care 2nd ed. | 42008664 | [10.1002/wjs.70321](https://doi.org/10.1002/wjs.70321) | D |
| M | Agarwal-Harding 2019, all 25 district and 4 central hospitals in Malawi (full text, Table 1) | 31747420 | [10.1371/journal.pone.0225254](https://doi.org/10.1371/journal.pone.0225254) | C |
| S | Chokotho 2016, 267 hospitals in 10 East, Central and Southern African countries (abstract; 27% response) | 27178767 | [10.1016/j.injury.2015.10.036](https://doi.org/10.1016/j.injury.2015.10.036) | C |
| D | Chan 2018, Delphi equipment lists by provider level, sub-Saharan Africa (full text) | 30224399 | [10.1136/bmjopen-2018-023473](https://doi.org/10.1136/bmjopen-2018-023473) | D |
| R | Tiondi 2026, systematic review, 488 LMIC facilities, no meta-analysis (full text) | 41510526 | [10.1097/OI9.0000000000000461](https://doi.org/10.1097/OI9.0000000000000461) | C |
| H | Handoll 2002, Cochrane, block vs IVRA (abstract; efficacy, not tier) | 12137688 | [10.1002/14651858.CD003320](https://doi.org/10.1002/14651858.CD003320) | B |
| T | Liang 2025, phase 3 RCT (cited only for its background line on supply) | 40628965 | [10.1038/s41591-025-03791-8](https://doi.org/10.1038/s41591-025-03791-8) | D |
| O1 | Shittu 2020, Nigeria (abstract) | 31990146 | [10.1002/ppul.24660](https://doi.org/10.1002/ppul.24660) | C |
| O2 | Bakare 2020, Nigeria (abstract) | 30916340 | [10.1093/inthealth/ihz009](https://doi.org/10.1093/inthealth/ihz009) | C |

Chan's levels are staffing-based: "non-operative provider" (general doctors or
orthopaedic clinical officers, no T&O surgeon) is read here as our district, and
"specialist provider" (1 to 3 surgeons trained in operative fracture care) as our
regional. That mapping is ours, not theirs.

## Evidence per row

EsTC table references are to the 2026 edition (PMID 42008664,
[10.1002/wjs.70321](https://doi.org/10.1002/wjs.70321)), grade D, unless noted.

**Analgesia.** Table 12: acetylsalicylic acid, ibuprofen, paracetamol Co/Co/Co/Co;
morphine and codeine Ex at clinic, Co at hospitals. Text: international narcotic
controls "prevent effective analgesics from reaching those who need them,
especially in rural, low-income areas". Field: western Kenya, 50% of higher-level
facilities had morphine; lower-level facilities "typically lacked other basic
trauma supplies" (Burke 2014, PMID 25260371,
[10.1136/bmjopen-2014-006132](https://doi.org/10.1136/bmjopen-2014-006132), C).
Splinting is itself named as pain control (Table 12 text).

**Haematoma block.** Table 12: local anaesthetic Co at all levels; spinal/regional
anaesthetic NA clinic, Ex first-level. Table 8: closed reduction Ex / Ex / Co / Co.
EsTC does not name the haematoma block. Handoll 2002 Cochrane: haematoma block
"less resource intensive" than IVRA (PMID 12137688,
[10.1002/14651858.CD003320](https://doi.org/10.1002/14651858.CD003320), B), already
cited in specs/walkthrough-basic-medicine.md 4a. So the drug is at every tier; the
reduction skill is only assured at regional. Feasibility outside big centres: at two
Australian hospitals, one a district hospital, the block used the least staff and
money but had the lowest first-attempt success, 76.2% vs 94.4% with sedation (Pitman
2024, PMID 39019579,
[10.1136/emermed-2023-213591](https://doi.org/10.1136/emermed-2023-213591), C). High-income
setting, so it does not upgrade the health post or district cell.

**Splint.** Table 8: basic immobilization (sling, splint) Co everywhere; text: "It
is core that necessary immobilization devices for major extremity injuries ... be
made available at the clinic level", and femoral shaft splinting helps blood
loss and pain "particularly in settings where transportation times are long".
Table 3A: splinting for haemorrhage control Co everywhere.

**Cast.** Section 5.8 text: closed manipulation and casting, skeletal traction,
external fixation, internal fixation and open-fracture debridement are "core at
second-level hospitals" and "deemed extended" at first-level "in some rural,
low-income circumstances". Clinics are not listed. **District upgraded from modeled
to supported on 2026-12-21** because three other sources agree: plaster of Paris
available at 20/25 Malawi district hospitals (PMID 31747420, C); closed fracture
treatment offered at 72% of 267 hospitals in 10 African countries (PMID 27178767, C;
the 2015 Lancet abstract of the same survey gives 75% for districts alone, PMID
26313063, [10.1016/S0140-6736(15)60812-1](https://doi.org/10.1016/S0140-6736(15)60812-1));
and plaster saws are essential for non-operative providers (Chan 2018, PMID 30224399, D).
EsTC still says Ex, so this is a judgement call.

**Traction.** Table 8: skin traction NA / Ex / Co / Co; skeletal traction NA / Ex /
Co / Co. Field: all 25 Malawi district hospitals offered only non-operative care
and 24/25 reported barriers to skeletal traction; all 4 central hospitals also
reported barriers (Agarwal-Harding 2019, PMID 31747420,
[10.1371/journal.pone.0225254](https://doi.org/10.1371/journal.pone.0225254), C).
Teaching link: nailing beats traction on union and bed cost
(PMIDs 40053064, 30094638, already in specs/underserved-ortho-research.md).

District availability in the prior 7 days: skin traction 20/25 (barriers at 19),
skeletal 15/25. Chan 2018 lists traction pulleys and a Braun frame as essential for
non-operative providers (PMID 30224399, D). Kept modeled because working traction,
not just a frame, is what a case would need.

**External fixation.** Table 8: NA / Ex / Co / Co ("or its functional equivalent:
pins and plaster"). Field: 15 of 25 Malawi district hospitals lacked
external fixators (PMID 31747420, C). Systematic review of 488 LMIC facilities:
"little to no capability of performing internal or external fixation at small,
community hospitals"; tertiary hospitals also often inadequate (PMID 41510526,
[10.1097/OI9.0000000000000461](https://doi.org/10.1097/OI9.0000000000000461), C).

**SIGN nail.** EsTC lists internal fixation generically: NA / Ex / Co / Co, and
requires a sterile theatre "whenever internal fixation itself is considered
core". One source does place SIGN at a level: Chan 2018 rates the SIGN nailing set
essential for specialist and tertiary providers and not recommended for non-operative
providers (PMID 30224399, D). Supply is the limit: only 4% of district and 10% of
referral hospitals had a sustainable supply of fracture implants (PMID 27178767, C).
The outcome evidence does not say which hospital level: meta-analysis of 14 studies, 47,169 cases, 58 LMICs, >90%
full weight-bearing where outcome measured, follow-up only ~23% (PMID 30277978,
[10.1097/BOT.0000000000001328](https://doi.org/10.1097/BOT.0000000000001328), B);
infection 1.0% overall, 3.2% femur with registered follow-up (PMID 23052810,
[10.1007/s00268-012-1817-4](https://doi.org/10.1007/s00268-012-1817-4), C);
Zimbabwe: 9 SIGN hospitals, mean 22 days to surgery, 61% no follow-up
(PMID 34424393, [10.1007/s00264-021-05167-2](https://doi.org/10.1007/s00264-021-05167-2), C).
Malawi: operative femur fixation with reliable implants at 3/4 central hospitals,
2/3 of those dependent on donations; districts non-operative only (PMID 31747420).
So "SIGN nail at the regional hospital" is a stipulation, not a default.

**Fasciotomy.** Table 8: fasciotomy NA / Ex / Co / Co; compartment pressure
measurement NA / Ex / Ex / Co; recognition of neurovascular compromise Co
everywhere. South African series: "In an environment with long prehospital times
there seems to be little role for expectant treatment of ACS" (Bok 2025,
PMID 40162727, no DOI in PubMed, C). This upgrades DECISIONS.md's
"open-fracture-gustilo-002: fasciotomy by the district general surgeon ... not
cited": it now has a D-grade tier source, as **modeled** (Ex), so the tierLine
must stipulate the surgeon.

**IV antibiotics.** Table 3A: peripheral IV access Ex at clinic, Co at hospitals.
Table 12: cefazolin, gentamicin, clindamycin NA at clinic, Co at hospitals;
benzylpenicillin, amoxicillin, amoxicillin-clavulanate, cefalexin, cloxacillin,
metronidazole Co everywhere; ceftriaxone (Watch) NA / Ex / Co / Co.

Clinic cell split on 2026-12-21: the earlier "modeled" verdict hid that cefazolin
itself is NA there, which is **unsupported** by this file's own definition.

**Tetanus toxoid.** Table 10 and Table 12: Co at all levels; footnote "core at any
clinic facility at which there is refrigeration".

**Tetanus immune globulin.** Table 10 ("Tetanus prophylaxis (immunoglobulin)")
and Table 12 ("Anti-tetanus immunoglobulin"): NA / Co / Co / Co. **Internal
inconsistency:** the Section 5.10 text says toxoid and "tetanus antiserum" are
"core at all levels". I follow the two tables (more specific, and they agree).
Supply: plasma-derived HTIG "faces a global supply shortage" (Nat Med 2025 phase 3
RCT, PMID 40628965,
[10.1038/s41591-025-03791-8](https://doi.org/10.1038/s41591-025-03791-8));
antitoxin "shortages and high costs persist" (Lancet seminar 2026, PMID 41544646,
[10.1016/S0140-6736(25)01579-X](https://doi.org/10.1016/S0140-6736(25)01579-X), D).
This closes the open item in specs/walkthrough-basic-medicine.md row 2h: **do not
key "give TIG" at health-post tier.**

**Oxygen.** Table 2 and Table 12: oxygen supply and administration Ex at clinic,
Co at hospitals; pulse oximetry Co everywhere. Text: oxygen at clinics "is
currently beyond the realm of feasibility for many clinics in low-income
countries". Field, all C:
- Nigeria (Jigawa): none of 8 primary facilities had oxygen or oximetry (PMID
  31990146, [10.1002/ppul.24660](https://doi.org/10.1002/ppul.24660)).
- Nigeria, 12 secondary hospitals: 2 of 57 concentrators "fit for use" (PMID
  30916340, [10.1093/inthealth/ihz009](https://doi.org/10.1093/inthealth/ihz009)).
- Cameroon: oxygen concentrator supply among the largest gaps across 12
  hospitals, 7 of them district (PMID 26496762,
  [10.1186/s12913-015-1147-y](https://doi.org/10.1186/s12913-015-1147-y)).
- Afghanistan: oxygen limited and irregular in 30% of 17 facilities (PMID
  20087587, [10.1007/s00268-010-0406-7](https://doi.org/10.1007/s00268-010-0406-7)).
- Cross River, Nigeria, 205 primary/secondary facilities: 7 of 18 areas had no
  facility with both oxygen supply and delivery devices; oximeters in 15.1%
  (PMID 36845239, [10.11604/pamj.2022.42.225.35452](https://doi.org/10.11604/pamj.2022.42.225.35452)).

So "district hospital has oxygen" is guideline-true and often field-false; a case
that hinges on oxygen should stipulate it in the tierLine.

**General district vs sub-district gap** (context, C): Bangladesh, open fracture
treatment offered by 8% of sub-district vs 77% of district/general hospitals
(PMID 28275833, [10.1007/s00268-017-3918-6](https://doi.org/10.1007/s00268-017-3918-6)).
Vietnam (future Vietnamese version): deficits at district hospitals "and
especially at commune health stations" (Son 2007, PMID 17659288,
[10.1016/j.injury.2007.04.010](https://doi.org/10.1016/j.injury.2007.04.010), C).

## Conflicts with shipped code and content

`TIER_CAPABILITIES` (src/lib/walkthrough.ts:44-60), checked:

| Code says | Verdict | Fix suggested (not applied) |
|---|---|---|
| health post: analgesia, dressing, splint, local-anesthetic, phone, transfer | supported | none |
| health post: tetanus-vaccine | supported if refrigerated | tierLine should say vaccine is in stock (gustilo-health-post already does) |
| health post: **parenteral-antibiotics** | route **modeled**, cefazolin **unsupported** | Drop from the health-post default; let a case stipulate it in the tierLine |
| district: xray | supported (Co), but available at only 8 of 25 Malawi districts (PMID 31747420) | Keep; say it in the tierLine |
| district: procedural-sedation | supported (sedation Co at first-level) | none |
| district: plaster | supported on field data (EsTC Ex) | none |
| district: **operating-room** | **modeled** ("may or may not"; 19 of 25 in Malawi) | Stipulate in the tierLine, or accept as a modeled default and log it in DECISIONS |
| regional: internal-fixation | **modeled** (Co, but sustainable implants at about 10% of referral hospitals, PMID 27178767); was "supported" until 2026-12-21 | Done 2026-12-21: moved to MODELED_CAPABILITIES |
| regional: **orthopedist** | **modeled** ("may include"; at 2 of 4 Malawi central hospitals) | Same as operating-room |
| regional: **ct** | **modeled** (CT Ex at second-level, Co only at tertiary) | Move CT to standard, or stipulate per case |
| (missing) traction, external fixation, fasciotomy, oxygen, TIG, closed reduction | not modeled at all | Add as Capability values so the validator can catch, e.g., TIG keyed at a health post |

Content:
- **content/walkthroughs/gustilo-health-post.json** tierLine stipulates "IV
  cefazolin ... in stock" at a health post. EsTC rates cefazolin NA and IV access
  Ex at clinic level. DECISIONS.md labels it a stipulation, but by the
  definitions above an NA item should not be offered on site, so this is a **real
  conflict**. Options: keep and add "this health post
  is unusually well stocked", or switch to benzylpenicillin (Co at clinic). Clinical
  adequacy of benzylpenicillin alone for open fractures is **not checked here**;
  needs its own pass before swapping.
- No pilot keys TIG or oxygen at a health post. Good.

## Not verified / gaps

1. Closed 2026-12-21: the treatment reference is in the repo and reconciled.
2. EsTC correction PMID 42400540: read from a search extract only; open the Wiley page once to confirm.
3. WHO 2017 tetanus position paper (PMID 28185446): no abstract, not read.
4. No source places the haematoma block at a named tier; it rests on EsTC's local
   anaesthetic and closed reduction rows.
5. Field data are Africa/South Asia heavy; one old Vietnam study. Tier defaults
   for the Vietnamese version need Vietnam-specific data.
6. Bok 2025 (PMID 40162727) has no DOI in PubMed.
7. Sources other than E, M, D and R were read as abstracts only.
