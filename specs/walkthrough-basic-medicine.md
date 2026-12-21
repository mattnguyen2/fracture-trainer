# Walkthrough basic-medicine claims: verification (2026-12-20)

Research only. No case JSON, Browse JSON, or app code changed. Scope: the
basic-medicine gate claims the three Walkthrough pilots (specs/walkthrough.md)
are likely to teach: analgesia choices for fractures, tetanus prophylaxis for
open fractures, oxygen indications in trauma, and haematoma block for distal
radius reduction. The pilots are not authored yet, so each claim below is the
teaching line a builder would plausibly write; the verdict says whether it can
ship as worded.

Verdicts: **supported**, **unsupported**, **needs correction**. Grades use the
repo scale (specs/underserved-ortho-research.md, plus the 2026-12-20 DECISIONS
entry that a single large RCT directly testing the decision grades B):
A = meta-analysis of RCTs or Cochrane moderate/high certainty; B = meta-analysis
of observational studies, Cochrane low certainty, or one large RCT; C = single
observational study or small RCT; D = guideline consensus, expert opinion,
narrative review, case series.

## How sources were read

- **ACIP 2018 tetanus** (PMC5919600): full text via PMC (E-utilities). Table 6
  and its footnotes quoted verbatim below. cdc.gov returned Access Denied to
  automated fetches.
- **BTS 2017 oxygen guideline**: full text from the BTS-hosted PDF
  (brit-thoracic.org.uk document library), text extracted locally. Thorax
  (thorax.bmj.com) returned 403.
- **BMJ 2018 oxygen rapid recommendation** (Siemieniuk, PMID 30355567):
  bmj.com returned 403; PubMed has no abstract. **Not read. Not used as a
  citation.**
- **WHO 2017 tetanus position paper** (PMID 28185446): no abstract in PubMed,
  full text not fetched. **Not read. Not used.**
- Everything else: PubMed abstracts only. Numbers below are from abstracts.

---

## 1. Analgesia choices for fractures

| # | Claim as a builder would write it | Verdict | Evidence | Grade |
|---|---|---|---|---|
| 1a | In children with an uncomplicated limb fracture, oral ibuprofen relieves pain as well as oral morphine, with fewer side effects. | **Supported** | Poonai 2014 RCT, 134 children: no difference in pain score change at any of 4 doses (p = 0.6); adverse effects 56.1% morphine vs 30.9% ibuprofen (p < 0.01). PMID 25349008, [10.1503/cmaj.140907](https://doi.org/10.1503/cmaj.140907) | C (single RCT, n = 134, outpatient after discharge; too small for the "large RCT = B" rule) |
| 1b | For acute musculoskeletal injury, NSAIDs and paracetamol work about as well as opioids with less harm. | **Supported for soft-tissue injury; extension for fractures** | Busse 2020 NMA, 207 RCTs: topical NSAIDs best net benefit, then oral NSAIDs and acetaminophen; opioids no better than NSAIDs and most harm (moderate certainty). PMID 32805127, [10.7326/M19-3601](https://doi.org/10.7326/M19-3601). Already in specs/underserved-ortho-research.md. | A for the population studied. **Flag:** confirm from full text whether fractures were in the included population before citing it for a fracture case; if not, cite only as supporting 1a. |
| 1c | "Avoid NSAIDs after a fracture because they cause nonunion." | **Needs correction** | Evidence is mixed and dose/duration dependent. Short courses show no signal: Komargodski 2026 umbrella review + reconstructed MA (38 studies): nonunion OR 1.56 (1.18 to 2.11) overall, higher in adults and long bones, **not elevated with use ≤14 days**, not in children (OR 0.77). PMID 42489592, [10.5435/JAAOS-D-25-01579](https://doi.org/10.5435/JAAOS-D-25-01579). Wheatley 2019 MA: OR 2.07 overall, no effect in children or with low-dose/short exposure. PMID 30260913, [10.5435/JAAOS-D-17-00727](https://doi.org/10.5435/JAAOS-D-17-00727). Al Farii 2021 MA of 6 RCTs (609 pts): no significant risk with <2 weeks; signal driven by indomethacin. PMID 34746650, [10.1097/OI9.0000000000000092](https://doi.org/10.1097/OI9.0000000000000092). Chuang 2024 MA (20 studies): adjusted OR 1.11 (0.99 to 1.23), no significant difference. PMID 39319252, [10.3389/fendo.2024.1428240](https://doi.org/10.3389/fendo.2024.1428240). | B |
| 1c fix | Suggested wording: "A short NSAID course for fracture pain is reasonable; the nonunion signal shows up with longer, higher-dose use in adult long bones." | Supported as reworded | Same sources | B |
| 1d | "NSAIDs have no effect on bone healing." | **Needs correction** | Overstates. Komargodski 2026 and Wheatley 2019 both find an overall signal in adults. Use 1c fix instead. | B |
| 1e | Splinting the fracture is itself analgesia. | **Unsupported this pass** | Standard teaching; no source was found or read this session. Flag: do not teach as a cited claim; it can appear as an action (splint) without a claimed effect size. | n/a |
| 1f | Chronic opioid use is linked to nonunion. | **Supported, but do not teach in the gate** | Rajha 2026 MA of 7 retrospective cohorts: chronic opioid use OR 5.10 (3.28 to 7.93) for nonunion. PMID 42858953, [10.1016/j.otsr.2026.104918](https://doi.org/10.1016/j.otsr.2026.104918). About chronic use, confounded; says nothing about a few doses in the ED. Out of scope for the gate. | B (observational, confounded) |

Exception check: none of the sources address NSAIDs in renal impairment,
GI bleed risk, pregnancy, or anticoagulated patients. If a pilot patient is
elderly or on an anticoagulant, the gate cannot key an NSAID as correct
without a separate source.

## 2. Tetanus prophylaxis for open fractures

Source: Liang et al, ACIP 2018, MMWR Recomm Rep 67(2):1-44. PMID 29702631,
PMC5919600, [10.15585/mmwr.rr6702a1](https://doi.org/10.15585/mmwr.rr6702a1).
US national guideline. **Grade D** (consensus guideline) on our scale; it is
the standard of care reference, not trial evidence.

Table 6, verbatim ("Guide to tetanus prophylaxis in routine wound management"):

| Doses of tetanus toxoid vaccine | Clean and minor wound: DTaP, Tdap, or Td | TIG | All other wounds*: DTaP, Tdap, or Td | TIG |
|---|---|---|---|---|
| Unknown or <3 | Yes | No | Yes | Yes |
| ≥3 | No¶ | No | No** | No |

- \* "Such as, but not limited to, wounds contaminated with dirt, feces, soil,
  and saliva; puncture wounds; avulsions; and wounds resulting from missiles,
  crushing, burns, and frostbite."
- ¶ "Yes, if ≥10 years since the last tetanus toxoid–containing vaccine dose."
- \** "Yes, if ≥5 years since the last tetanus toxoid–containing vaccine dose."
- § "Persons with HIV infection or severe immunodeficiency who have
  contaminated wounds should also receive TIG, regardless of their history of
  tetanus immunization."
- Text: "Persons with unknown or uncertain previous tetanus vaccination
  histories should be considered to have had no" prior doses (per text; table
  row "Unknown or <3" agrees).

| # | Claim | Verdict | Notes |
|---|---|---|---|
| 2a | Tetanus-prone wound, ≥3 prior doses: booster if last dose ≥5 years ago. | **Supported** | Table 6, footnote **. |
| 2b | Existing shipped copy (open-fracture-gustilo-001 explanation): "tetanus booster for a tetanus-prone wound over 5 years". | **Needs correction (minor)** | ACIP says **≥5 years**, not "over 5". Suggested: "5 years or more since the last dose". Case outcome unchanged (patient's last booster was 7 years ago). Not edited in this pass. |
| 2c | Unknown or incomplete history (<3 doses) with a dirty/tetanus-prone wound: give vaccine **and** TIG. | **Supported** | Table 6. Teaching point the pilots should include, because the rural pilot patient may not know their history. |
| 2d | An open fracture counts as a tetanus-prone ("all other") wound. | **Supported by extension** | Footnote * does not name open fractures. Crush, puncture, and soil contamination are named, which covers most open fractures. Teach as "treat it as tetanus-prone" and cite Table 6; do not claim ACIP names open fractures. |
| 2e | Clean minor wound, ≥3 doses: booster only if ≥10 years. | **Supported** | Footnote ¶. Not an open-fracture scenario; only useful as a distractor. |
| 2f | TIG dose (e.g. 250 units IM). | **Unsupported this pass** | ACIP Table 6 gives no dose. Do not teach a dose without another source. |
| 2g | Same rule applies worldwide (UK, WHO, Vietnam). | **Unsupported / likely wrong** | ACIP is US guidance. UK and WHO schedules differ (UK counts a 5-dose course as complete and does not re-boost on the 5-year rule). Neither was read this pass. For the Rural tier, either label the rule as US ACIP or verify WHO 2017 (PMID 28185446) before teaching. |
| 2h | Health post has TIG in stock. | **Tier claim, not verified** | TIG availability at a health post is a capability-tier assumption, not a medical claim. Check against Mathew's Dec 20 treatment reference (see specs/walkthrough-accuracy.md scope) before keying "give TIG" at health-post tier. |

## 3. Oxygen indications in trauma

| # | Claim | Verdict | Evidence | Grade |
|---|---|---|---|---|
| 3a | A patient with an isolated limb fracture and SpO2 ≥94% does not need oxygen. | **Supported** | BTS 2017 section 8.3: "Patients do not require oxygen therapy if their oxygen saturation is 94% or above (exceptions are carbon monoxide poisoning, cyanide poisoning and pneumothorax)." O'Driscoll 2017, Thorax 72(Suppl 1):ii1-ii90, PMID 28507176, [10.1136/thoraxjnl-2016-209729](https://doi.org/10.1136/thoraxjnl-2016-209729) | D (BTS rates its own recommendations grade D here) |
| 3b | Target SpO2 for acutely ill patients is 94-98%; 88-92% if at risk of hypercapnic respiratory failure (e.g. COPD). | **Supported** | BTS recommendations A2 and A3, verbatim: "The recommended target saturation range for acutely ill patients not at risk of hypercapnic respiratory failure is 94–98% (grade D)." | D |
| 3c | Giving oxygen "just in case" to well-saturated patients is not harmless. | **Supported, with scope** | IOTA (Chu 2018), 25 RCTs, 16,037 acutely ill adults incl. trauma: liberal oxygen raised in-hospital mortality RR 1.21 (1.03 to 1.43), high quality; "might become unfavourable above an SpO2 range of 94-96%". PMID 29726345, [10.1016/S0140-6736(18)30479-3](https://doi.org/10.1016/S0140-6736(18)30479-3) | A for mixed acutely ill adults. Do not attribute the mortality effect to trauma specifically (see 3e). |
| 3d | Major trauma: start high-flow oxygen by reservoir mask at 15 L/min, then titrate to 94-98% once oximetry is reliable. | **Supported** | BTS recommendation E2, verbatim: "In critical illness, including major trauma, sepsis, shock and anaphylaxis, initiate treatment with a reservoir mask at 15 L/min and aim at a saturation range of 94–98%." BTS states this rests on "expert opinion guided by physiology and observational data (evidence level 4)". | D |
| 3e | "Liberal oxygen harms trauma patients" or "restrictive oxygen saves lives in trauma". | **Needs correction** | TRAUMOX2 RCT, 1,508 trauma patients (median ISS 14): restrictive (SpO2 target 94%) vs liberal (12-15 L/min) for 8 h, death or major respiratory complication 16.1% vs 16.7%, OR 1.01 (0.75 to 1.37). Only difference: atelectasis 27.6% vs 34.7%. Arleth 2025, JAMA 333(6):479-489, PMID 39657224, [10.1001/jama.2024.25786](https://doi.org/10.1001/jama.2024.25786). Correct line: "In major trauma, a restrictive target was neither better nor worse for death or major lung complications; titrate down once saturation is reliable." | B (single large RCT, per 2026-12-20 decision) |

Gate design note: for the three pilots, oxygen is a distractor, not a key,
unless the presentation includes SpO2 below 94% or major-trauma physiology.
Only the sparse rural Gustilo pilot could plausibly be major trauma; if its
stem gives normal saturation and a single-limb injury, "no oxygen needed" is
the keyed answer (3a). Health-post oxygen supply is a tier assumption to check.

## 4. Haematoma block for distal radius reduction

| # | Claim | Verdict | Evidence | Grade |
|---|---|---|---|---|
| 4a | Haematoma block is quick, easy, and low-resource, which is why it suits a health post or busy ED. | **Supported** | Handoll 2002 Cochrane (18 trials, ≥1,200 pts): "haematoma block was quicker and easier to perform and less resource intensive". PMID 12137688, [10.1002/14651858.CD003320](https://doi.org/10.1002/14651858.CD003320) | B (Cochrane; all trials had serious methodological limitations) |
| 4b | Haematoma block gives the best analgesia for reduction. | **Needs correction** | Same Cochrane review: IV regional anaesthesia (Bier block) gave better analgesia during manipulation and "better and easier reduction", with "some indication that haematoma block provides poorer analgesia than IVRA, and can compromise reduction". Ultrasound-guided nerve blocks: Jones 2026 MA (4 studies, 538 pts) better post-block analgesia (SMD -0.57) and higher reduction success (RR 1.47 (1.19 to 1.82)), same pain **during** reduction. PMID 42218071, [10.1016/j.jos.2026.05.006](https://doi.org/10.1016/j.jos.2026.05.006). Pisljagic 2024 (6 trials): very low certainty. PMID 39039732, [10.1111/aas.14474](https://doi.org/10.1111/aas.14474) | B (Cochrane), B (Jones MA incl. observational) |
| 4b fix | Suggested wording: "Haematoma block is the simple, low-resource option. Bier block or an ultrasound-guided nerve block can give better analgesia and an easier reduction where the skills and kit exist." | Supported as reworded | Same | B |
| 4c | Haematoma block is a safe alternative to procedural sedation, without worse pain. | **Supported** | Tseng 2018 MA (4 RCTs + 1 non-randomised): adults, post-reduction pain better with HB (Hedges g -0.60), no difference during reduction; children, HB better (g -0.40); sedation carried most nausea, vomiting, respiratory adverse events in adults; reduction failure no different. PMID 29580286, [10.1186/s13018-018-0772-7](https://doi.org/10.1186/s13018-018-0772-7) | B (small pooled sample, heterogeneity) |
| 4d | Haematoma block avoids sedation risk, so it fits a setting without monitoring or airway backup. | **Supported by extension** | Follows from 4c adverse event data; no study was done in a low-resource setting. Teach as reasoning, not as a cited outcome. | B (by extension) |
| 4e | Lidocaine from a haematoma block stays well below toxic levels at standard doses. | **Supported, weakly** | Meinig 1989, 8 patients, 2.2-2.4 mg/kg plain lidocaine: rapid absorption, peak 100-1,100 ng/mL at 20-30 min, "well below the toxic threshold of 5,000 ng/ml". PMID 2809817, [10.1097/00005131-198909000-00001](https://doi.org/10.1097/00005131-198909000-00001) | C/D (8 patients). Do not teach a maximum dose (mg/kg) from this; no dosing source was verified. |
| 4f | Haematoma block can convert a closed fracture into an open one / causes infection. | **Unsupported this pass** | Common teaching (aseptic technique matters), but no source found or read. Flag: do not ship a cited infection-rate claim. "Use sterile technique" as an action is fine. |
| 4g | Haematoma block in children. | **Supported, limited** | Tseng 2018 paediatric subgroup (2 studies). Pilot 2 is an adult; not needed. | B |

## Flags for the builder (uncitable or out of scope; do not ship as claims)

1. Splint as analgesia (1e): no source.
2. TIG dose (2f): no source.
3. Non-US tetanus rules (2g): WHO 2017 and UK Green Book not read; label the
   rule as US ACIP or verify first.
4. Haematoma block infection risk (4f) and lidocaine maximum dose (4e): no source.
5. Busse 2020 population (1b): confirm fractures were included before citing
   it for a fracture case.
6. BMJ 2018 oxygen guideline (PMID 30355567, [10.1136/bmj.k4169](https://doi.org/10.1136/bmj.k4169)): not read (403); not cited.
7. Tier assumptions (TIG, oxygen, NSAIDs, lidocaine stocked at a health post)
   are capability claims; check them against Mathew's Dec 20 treatment
   reference, not against this file.
8. Shipped copy correction (2b): open-fracture-gustilo-001 says "over 5 years";
   ACIP says "≥5 years". Small edit, not made here.

## Summary

| Topic | Supported | Needs correction | Unsupported / flagged |
|---|---|---|---|
| Analgesia | 1a, 1b (with scope check), 1f (not for gate) | 1c, 1d | 1e |
| Tetanus | 2a, 2c, 2d (extension), 2e | 2b (shipped copy) | 2f, 2g, 2h |
| Oxygen | 3a, 3b, 3c (scope), 3d | 3e | BMJ 2018 not read |
| Haematoma block | 4a, 4c, 4d (extension), 4e (weak), 4g | 4b | 4f, lidocaine max dose |
