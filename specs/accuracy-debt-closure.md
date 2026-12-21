# Accuracy debt closure (2026-12-20)

Research only. No case JSON, Browse JSON, or app code was changed in this
pass. Each claim gets a verdict: **supported**, **unsupported**, or
**needs correction**, with the source that settles it (PMID / DOI). Claims
are flagged **REMOVE** where the fix is to cut text, not reword it.

Scope (from specs/build-plan-dec20.md, Researcher paste):
1. Claims in cases that cite StatPearls Ankle Fracture, Smith Fracture, or
   Proximal Humerus Fracture (ankle-weber-002, distal-radius-001,
   distal-radius-002, proximal-humerus-neer-001).
2. Ottawa ankle rule criteria as stated in ankle-weber-001 fieldVariant,
   checked against Stiell 1993.
3. The proximal fibula tenderness transfer trigger in ankle-weber-001
   fieldVariant (Maisonneuve).

Closes the two ankle-weber-001 items logged in DECISIONS.md on 2026-12-20.

## How the full texts were read

- **StatPearls**: NCBI Bookshelf pages and statpearls.com block automated
  fetches (reCAPTCHA / HTTP 403). The full text was read from the NCBI
  Literature Archive open-access bundle
  (ftp.ncbi.nlm.nih.gov/pub/litarch, `statpearls_NBK430685.tar.gz`, dated
  2026-11-29), which carries each chapter's full text as NXML. Chapters
  read, with the "updated" date in the file:
  - Hermena S, Slane VH. Ankle Fracture. NBK542324, PMID 31194464.
    Updated 2025-02-15 (archive article-17597).
  - Schroeder JD, Varacallo MA. Smith Fracture Review. NBK547714, PMID
    31613494. Updated 2024-01-11 (archive article-29158, which is the same
    chapter as statpearls.com viewarticle/29158).
  - Pencle F, Varacallo MA. Proximal Humerus Fracture. NBK470346, PMID
    29262220. Updated 2023-08-04 (archive article-27907).
  StatPearls chapters have no DOI; the PMID is the stable identifier.
- **Stiell 1993** (JAMA 269:1127, PMID 8433468, DOI
  10.1001/jama.269.9.1127): **full text not accessible.** JAMA is
  paywalled (the DOI redirect returns 403), and it is not in PMC. The
  abstract was read via PubMed. The criteria wording was verified instead
  against open-access full texts that reproduce the rule (below).
- **PMC papers**: full text via NCBI E-utilities efetch.

---

## 1. Ottawa ankle rule criteria (ankle-weber-001 fieldVariant)

Claim, as written in the explanation:
> "The Ottawa ankle rule calls for films when there is malleolar pain plus
> bone tenderness at the posterior edge or tip of either malleolus, or
> inability to take four steps. One positive item is enough..."

### What Stiell 1993 can and cannot support
- The abstract (PMID 8433468) supports: refined rules, prospective
  validation, sensitivity 1.0 (95% CI 0.93 to 1.0) for 50 malleolar zone
  fractures, estimated 34% reduction in ankle films. It does **not** list
  the criteria.
- Full text: not read (paywalled). So Stiell 1993 cannot be the citation
  that carries the criteria wording until someone with JAMA access checks
  the rule figure. **The claim still stands** because the criteria are
  reproduced verbatim in open-access full texts.

### Full-text sources that state the criteria
- **Bessen T et al. BMJ 2009;339:b3056. PMID 19675080, DOI
  10.1136/bmj.b3056 (PMC2726279), full text:** "An ankle radiographic
  series is required only if there is pain in the malleolar zone and any of
  these findings: Bone tenderness at the posterior edge or tip of the
  lateral malleolus (distal 6 cm), or Bone tenderness at the posterior edge
  or tip of the medial malleolus (distal 6 cm), or Inability to bear weight
  both immediately and in the emergency department."
- **Archives of Trauma Research 2015, PMID 26101760, DOI
  10.5812/atr.4(2)2015.20969 (PMC4475341), full text:** "bone tenderness
  along the distal 6 cm of the posterior edge of the tibia or tip of the
  medial malleolus; bone tenderness along the distal 6 cm of the posterior
  edge of the fibula or tip of the lateral malleolus; or an inability to
  bear weight both immediately and in the ED for four steps."
- **StatPearls Ankle Fracture (PMID 31194464), full text:** "tenderness at
  the posterior edge or tip (within 6 cm) of the lateral or medial
  malleolus ... unable to bear weight both at the time of injury and upon
  arrival at the emergency department. Weight-bearing is assessed by the
  patient's ability to take at least 4 steps independently."
- Agreeing, also full text: PMID 34730531 (PMC12462878, "unable to bear
  weight for four steps both immediately and at the time of evaluation";
  "posterior edge [6 cm]"); PMID 40041750 (PMC11879485, "immediately after
  the injury and walking four steps in the emergency room").

### Verdicts
| Part of claim | Verdict | Note |
|---|---|---|
| Malleolar pain is the entry condition | Supported | Bessen 2009; PMC4475341 |
| Bone tenderness at posterior edge or tip of either malleolus | Supported, minor correction | All sources add "distal 6 cm". Recommend "posterior edge (distal 6 cm) or tip". |
| "inability to take four steps" | **Needs correction** | The rule is inability to bear weight (four steps) **both immediately after the injury and at the exam**. The case drops "both immediately and when examined". Suggested: "or inability to take four steps both right after the injury and when examined". |
| One positive item is enough | Supported | "any of these findings" (Bessen 2009) |
| Swelling and deformity are not part of the rule | Supported | Not among the criteria in any source |
| Limping still counts as bearing weight (implied by the stem: "takes four steps with a limp", rule not positive on walking) | Unsupported in the texts read | Stiell's original definition is widely quoted as "regardless of limping", but none of the full texts read here says so, and Stiell 1993 full text was not read. Teaching point is safe because her positive item is tenderness, not walking. No change needed; do not add a limping line until the JAMA text is checked. |
| Evidence line: "Across 66 studies ... about 99% sensitive ... specificity only about 35%" | Supported | Beckenkamp 2017, PMID 27884861, DOI 10.1136/bjsports-2016-096858, abstract: 66 studies; ankle rule sensitivity 99.4% (97.9 to 99.8), specificity 35.3% (28.8 to 42.3). |
| Bachmann 2003 as source | Supported (abstract) | PMID 12595378, DOI 10.1136/bmj.326.7386.417: pooled negative LR 0.08 for the ankle; "sensitivity of almost 100% and a modest specificity". PMC returned abstract only. |

**Citation fix:** keep Stiell 1993 as the originating paper, but add Bessen
2009 (PMID 19675080) and StatPearls Ankle Fracture (PMID 31194464) as the
sources that state the criteria in full text, so the wording is traceable
without a JAMA login. Three agreeing full-text sources (Bessen 2009,
PMC4475341, StatPearls) meet the two-source rule.

---

## 2. Proximal fibula tenderness trigger (ankle-weber-001 fieldVariant)

Claim (transferTrigger):
> "Same-day film and review if she cannot take four steps or is tender over
> the medial malleolus or the proximal fibula: proximal fibular pain can
> mean a Maisonneuve injury with an unstable mortise."

Currently cited: Stufkens 2011 (PMID 21172642, DOI
10.1053/j.jfas.2010.08.017). Abstract confirmed: a review of 6 level 4
series (83 patients) on **treatment** (fix medial malleolus, syndesmotic
screws, proximal fibula need not be fixed). It says nothing about
detecting Maisonneuve by proximal fibular tenderness. **Indirect; keep it
only for treatment statements (ankle-weber-003 decide), not for this
trigger.**

### Direct sources found
- **StatPearls Ankle Fracture (Hermena & Slane, PMID 31194464), full
  text:** "A thorough examination of the proximal fibula and the knee joint
  is essential to ensure no higher injuries, such as a Maisonneuve
  fracture, are overlooked." And: "obtaining full-length x-rays of the
  tibia and fibula is valuable for ruling out proximal fibula fractures
  associated with a Maisonneuve injury." It also calls Maisonneuve "an
  unstable ankle injury caused by pronation and external rotation" that
  "requires operative treatment".
- **Taweel NR, Raikin SM, Karanjia HN, Ahmad J. "The proximal fibula
  should be examined in all patients with ankle injury: a case series of
  missed Maisonneuve fractures." J Emerg Med 2013;44(2):e251-5. PMID
  23079149, DOI 10.1016/j.jemermed.2012.09.016.** Abstract: "Most patients
  complain of significant ankle pain but very little pain over the
  fracture ... the proximal fibula is often ignored"; 5 ED patients missed
  despite ankle films, all needed ORIF; "the proximal fibula should be
  examined in all patients with ankle injury." Level 4 (case series), but
  it is the direct source for the exam step. Full text not open access.
- **He JQ et al. Orthop Surg 2020;12(6):1644-51. PMID 32896104, DOI
  10.1111/os.12733 (PMC7767678), full text:** "The proximal fibular
  fracture of the Maisonneuve fracture is prone to be missed at the first
  visit, with a missed diagnosis rate of 14.28%-44.4%. It is mainly because
  of neglecting palpation and X-ray examination of the whole fibula." Also
  notes 21.95% were visible only on the lateral film.
- **Sanchez T et al. Cureus 2023;15(8):e43536. PMID 37719488, DOI
  10.7759/cureus.43536 (PMC10501688), full text:** "tenderness over the
  proximal fibula [is among] findings that indicate a syndesmotic injury
  and potential MF ... additional knee films if an MF is suspected."
- Supporting stability caveat: **Bartoníček J, Rammelt S, Tuček M. JBJS Rev
  2022;10(2). PMID 35180143, DOI 10.2106/JBJS.RVW.21.00160** (abstract):
  Maisonneuve fractures "display a variable injury pattern, ranging from
  stable to highly unstable."

### Verdicts
| Part of claim | Verdict | Note |
|---|---|---|
| Proximal fibular tenderness should prompt a look for Maisonneuve | Supported (grade C: review + case series + cohort) | StatPearls Ankle Fracture; Taweel 2013; He 2020; Sanchez 2023 |
| "Same-day film and review" | **Needs correction** | Ankle films alone miss it (Taweel: all 5 had ankle films). The film must include the **whole fibula / knee** (StatPearls: "full-length x-rays of the tibia and fibula"; He 2020; Sanchez 2023). Suggested: "Same-day films that include the whole fibula, knee to ankle, if she ..." |
| Medial malleolar tenderness or cannot take four steps = same-day film | Supported | These are Ottawa-positive items (section 1); urgency wording is expert judgment, acceptable for a trigger |
| "can mean a Maisonneuve injury with an unstable mortise" | Supported with hedge | "can mean" is accurate; Bartoníček 2022: pattern ranges stable to highly unstable. No change needed. |
| Stufkens 2011 as the citation for this trigger | **Needs correction** | Replace with StatPearls Ankle Fracture (PMID 31194464) and Taweel 2013 (PMID 23079149); He 2020 (PMID 32896104) as a third. Keep Stufkens on ankle-weber-003 for treatment. |

**Adversarial note:** the Ottawa rule does not include the proximal fibula.
A Maisonneuve patient with a deltoid tear and no medial malleolar bone
tenderness who can walk could be Ottawa-negative. This is why the
proximal fibula check must stay as a separate trigger and not be folded
into "Ottawa negative means no film". The current text already keeps it
separate; keep it that way.

---

## 3. StatPearls Ankle Fracture: ankle-weber-002 (Weber B)

Source: Hermena & Slane, PMID 31194464, updated 2025-02-15.

| Claim (where) | Verdict | Full-text basis |
|---|---|---|
| Weber B is at syndesmosis level; A below, C above (classify) | Supported | "Weber type B: The distal fibula fracture occurs at the same level as the syndesmosis." A "below", C "above". |
| Stability depends on the medial side (decide, science card, pearl) | Supported | "may be treated conservatively if stable (ie, without deltoid ligament injury or syndesmotic injury), but unstable Weber Type B fractures require surgical fixation." |
| Medial bruising raises concern for deltoid injury (decide) | Supported | "A deltoid ligament sprain typically presents with tenderness and swelling over the medial malleolus." |
| "a congruent resting mortise does not prove instability" (decide explanation) | **Needs correction (wording)** | Logic is inverted or at best ambiguous. The point is that a congruent resting film does not prove *stability*. Suggested: "Medial bruising raises concern for deltoid injury but does not prove instability, and a congruent resting mortise does not prove stability, so stress or weight-bearing views come before any operative decision." |
| Stress or weight-bearing views before an operative decision (decide key) | Supported | "weight-bearing and external rotation stress views may be indicated to assess fracture stability and to rule out deltoid ligament and syndesmotic injuries." Note: the option says "gravity stress"; StatPearls names external rotation stress, not gravity stress specifically. Acceptable (gravity stress is a form of ER stress view) but not verbatim. |
| ORIF for demonstrated instability, not every Weber B (decide) | Supported | ORIF indicated for "Unimalleolar fractures with talar shift observed on weight-bearing ankle x-rays"; nonoperative for "isolated unimalleolar ankle fracture with no talar shift on weight-bearing ankle x-rays". |
| Syndesmotic fixation requires syndesmotic disruption (decide) | Supported | Fix "If the hook test is positive and there is a syndesmosis diastasis". |
| Mechanism: supination-external rotation, spiral fibula (science card) | Supported | "Supination-external rotation (SER) - most common ankle injury (60% fractures) ... Spiral (or oblique) fracture of the distal fibula". |
| Stability "variable, syndesmosis partly injured" (science card) | Supported | SER stages include AITFL injury; stability per the Weber B line above. |
| "Stable patterns may need shorter immobilization than traditional 6 weeks in selected patients" (science card) | **Unsupported by StatPearls; supported elsewhere** | StatPearls only says stable nonsurgical fractures return to baseline "within approximately 6 to 8 weeks". Direct source: **Kortekangas T et al. BMJ 2019;364:k5432, PMID 30674451, DOI 10.1136/bmj.k5432** (RCT, n=247): 3 weeks in a cast or orthosis was non-inferior to 6 weeks of casting for isolated stable Weber B with a congruent mortise. Add as a source. |
| Missed deltoid injury, talar shift, early arthritis (science card) | Supported | Deltoid sprain: "Weight-bearing ankle x-rays may reveal a shift of the talus"; treatment aims "to restore joint alignment and stability to reduce the risk of post-traumatic ankle arthritis". |

Sources hygiene: ankle-weber-002 lists "Source 1 for Weber B, test
stability" (frcsorth.app). Rename the label to say what it is; a
placeholder label is not traceable.

### Found while reading (not in ankle-weber-002, flag only)
- **ankle-weber-001 science card, "Ring broken in one place only"**:
  StatPearls says the opposite framing: "When the ring is broken, it
  happens in 2 places. A full assessment of the ankle ring is necessary to
  avoid missing any bony or ligamentous injuries." The single-break idea
  is common teaching for an isolated stable fracture, but it now sits
  against the pack's own StatPearls source. **Needs correction**;
  suggested: "Lateral side only: medial side and syndesmosis intact, talus
  centered."
- ankle-weber-001 mechanism "supination-adduction" with a transverse
  fibula below the syndesmosis: supported ("Supination-adduction (SA)
  Distal fibula transverse fracture").
- ankle-weber-003 (Maisonneuve): StatPearls supports PER mechanism,
  instability, operative treatment, and full-length tib/fib films. Worth
  adding as a source to replace its "Source 1 for Maisonneuve trap"
  placeholder label. Caveat for the adversarial pass: Bartoníček 2022
  (PMID 35180143) says the pattern ranges "from stable to highly
  unstable", so "always operative" would overstate it. The case is fine
  because its mortise is widened.

---

## 4. StatPearls Smith Fracture: distal-radius-002 (and distal-radius-001)

Source: Schroeder & Varacallo, PMID 31613494, updated 2024-01-11.

### distal-radius-002 (Smith with median nerve symptoms)
| Claim (where) | Verdict | Full-text basis |
|---|---|---|
| Volar displacement/angulation; reverse Colles (classify) | Supported | "distal radius fracture with volar displacement or angulation of the distal fragment ... also known as a reverse Colles fracture". |
| Mechanism: fall on a flexed wrist or blow to the dorsum (science card) | Supported | "fall onto a flexed wrist or as a direct blow to the dorsal aspect of the wrist." |
| Unstable in a cast, re-displacement common (decide, science card, pearl) | Supported in substance | "Most of these injuries are not amenable to closed reduction and conservative management." Older patients "50% malunion rate after a closed reduction". |
| "because volar ligaments pull the fragment volarly" (decide explanation) | **Unsupported. REMOVE the clause.** | No such mechanism in StatPearls or any source read. Keep the sentence as "Smith fractures are usually unstable after closed reduction, and median-nerve symptoms raise concern for acute carpal tunnel syndrome, so urgent hand evaluation is needed." |
| Likely volar plate fixation (decide key) | Supported | ORIF is "currently the most commonly performed procedure for Smith fractures"; "volar plating appears to be the most suitable for Smith fracture management"; "Dorsal plating has no role". |
| Median nerve symptoms = concern for acute carpal tunnel syndrome, urgent evaluation (stem, decide) | Supported | "Up to 15% of Smith fractures may show symptoms of acute carpal tunnel syndrome (ACTS) from median nerve compression." "Neurovascular compromise warrants immediate surgical treatment." |
| Miss risk: "Permanent median nerve injury, malunion, wrist arthritis" (science card) | Supported with one softening | Malunion and median nerve compression are listed; "Articular step-off of 2 mm or greater ... increases the risk of degenerative arthritis." "Permanent" is not in the source. Suggested: "Median nerve injury, malunion (garden spade), wrist arthritis." |
| "Good metaphyseal supply" (science card, bloodSupply) | Unsupported (low risk) | Not stated. Nearest: volar plating "preserves metaphyseal circulation". Keep only if another source is added; otherwise trim to "The endangered structure is the median nerve at the carpal tunnel, not bone viability." |
| Healing "in weeks" (science card) | Supported | "functional healing around 6 weeks". |
| Pearl "Smith = volar = garden spade" | Supported with nuance | StatPearls calls the fracture deformity an "inverse dinner fork deformity" and uses "garden spade deformity" for the malunion. Common teaching uses garden spade for both; acceptable. |
| Chauffeur = radial styloid (classify) | Supported | "Chauffer's fracture - radial styloid avulsion fracture". |

Sources hygiene: distal-radius-002 lists the same chapter twice
(statpearls.com viewarticle/29158 as "Source 1 for Smith with median
nerve symptoms", and NBK547714/PMID 31613494). Drop the duplicate and add
a second, independent source for the acute carpal tunnel line; Gillig
2016 (PMID 27241382), already cited on distal-radius-001's field variant,
fits.

### distal-radius-001 (Colles) cites the Smith chapter
**Needs correction (citation mismatch).** "Source 2 for Classic Colles"
points to viewarticle/29158, which is the Smith Fracture chapter. What it
does support for the Colles case: Colles is dorsally displaced and arises
from FOOSH; most distal radius fractures in older adults are Colles;
AAOS "recommends weekly radiographs for the first 3 weeks after
reduction" (supports close radiographic follow-up); "Late EPL rupture is
also commonly cited"; stable fractures "immobilized for 4 to 8 weeks". It
does **not** support the post-reduction thresholds (under 3 mm, under 10
degrees, no step-off) or "in patients 65 and older, plating does not
improve long-term function over casting"; those rest on the AAOS CPG,
which this pass did not re-read. Replace the citation with StatPearls
Colles Fracture (statpearls point-of-care 19715, already used on the
Distal Radius Browse page) or Distal Radius Fractures (20616), after a
read of that chapter.

**Outside scope but flagged:** the "65 and older, plating does not beat
casting" claim appears in distal-radius-001's decide and field variant.
It should get a trial-level source in the next pass (two agreeing
sources), not just the CPG PDF.

**Threshold conflict to know about (no change):** StatPearls lists Smith
operative indications as step-off 2 mm or more, angulation over 20
degrees, shortening over 5 mm. distal-radius-003 teaches the AAOS
non-geriatric trio (over 3 mm, over 10 degrees dorsal, over 2 mm). These
are different lists for different questions; distal-radius-003 cites
AAOS, not StatPearls, so it stands.

---

## 5. StatPearls Proximal Humerus Fracture: proximal-humerus-neer-001

Source: Pencle & Varacallo, PMID 29262220, updated 2023-08-04.

| Claim (where) | Verdict | Full-text basis |
|---|---|---|
| Neer counts displaced parts, not lines; displaced = over 1 cm or over 45 degrees (classify, pearl) | Supported | "A segment is considered displaced when separation exceeds 1 cm or angulation exceeds 45°. Fractures are classified according to the number of displaced segments rather than the number of fracture lines." |
| Multiple lines but nothing displaced = 1-part (classify) | Supported | "One-part fracture: Fracture lines may involve 1 to 4 segments ... All minimally displaced proximal humerus fractures are therefore classified as 1-part fractures." |
| Sling with early mobilization (decide key) | Supported | "Sling immobilization followed by gentle, progressive rehabilitation is recommended for minimally displaced surgical and anatomic neck fractures"; pendulums "beginning 10 to 14 days after the injury". |
| "stiffness is the main enemy" (decide explanation) | Unsupported by StatPearls | Not stated. Reasonable teaching, but no traceable source in this case. Either cite Handoll Cochrane 2015/2022 (PMIDs 26560014, 35727196, already on the field variant) or soften to "early motion is the goal". |
| ORIF and arthroplasty reserved for displaced, unstable, or complicated patterns (decide) | Supported | Operative indications all concern displaced, comminuted, head-split, or fracture-dislocation patterns; nonoperative success "approximately 80% to 85%". |
| "A spica cast prolongs immobilization and worsens stiffness" (decide, distractor) | Unsupported (low risk) | Not addressed. Suggested: "A spica cast is not part of standard care and delays motion." Still needs a source if kept as a factual claim. |
| Mechanism: fall, osteoporotic bone (science card) | Supported | "a low-energy fall resulting in a proximal humerus fracture is, by definition, a fragility fracture." |
| Stability: segments in continuity (science card) | Supported | 1-part: no segment displaced; 2-part text: "The remaining segments retain their anatomic relationship." |
| "Head perfusion largely preserved" (science card) | Supported by implication only | Not stated for 1-part fractures. StatPearls says 4-part fractures "commonly disrupt the vascular supply" and names the posterior humeral circumflex as the main supply. Acceptable as worded ("largely"). |
| "Metaphyseal bone heals in about 6 weeks; early motion prevents frozen shoulder" (science card) | **Needs correction. REMOVE "prevents frozen shoulder".** | Neither healing time nor frozen shoulder prevention is in StatPearls. "Prevents" overclaims; the Cochrane review (on the field variant) rates timing evidence low to very low certainty. Suggested: "Usually heals in about 6 to 8 weeks; early gentle motion limits stiffness." The 6-week figure also needs a source. |
| Axillary nerve injury, deltoid and lateral shoulder sensation (science card) | Supported | "The axillary nerve is the most commonly injured nerve in proximal humerus fractures." The "regimental badge" test is standard anatomy, not in this chapter. |

### Found while reading (not in neer-001, flag only)
- proximal-humerus-neer-002 greater tuberosity thresholds: StatPearls
  supports 3 to 5 mm ("displacement of only 3 to 5 mm or more may cause
  subacromial impingement"; ORIF "for greater tuberosity fractures
  displaced by more than 3 to 5 mm"). The "roughly 10 mm in selected older
  low-demand patients" end of the range is not in StatPearls; that
  needs its own source.
- proximal-humerus-neer-001 field variant says gentle motion "at about 1
  week" (Cochrane). StatPearls says pendulums at 10 to 14 days. Not a
  contradiction (different sources, low-certainty evidence), but a
  student who reads both will notice. Consider "in the first 1 to 2 weeks".

---

## Summary: what to change

### Remove
1. distal-radius-002 decide explanation: "because volar ligaments pull the
   fragment volarly" (no source).
2. proximal-humerus-neer-001 science card: "early motion prevents frozen
   shoulder" (overclaim, no source).
3. ankle-weber-001 fieldVariant sources: Stufkens 2011 as the support for
   the proximal fibula trigger (indirect). Keep it on ankle-weber-003.
4. distal-radius-001 sources: the Smith chapter as "Source 2 for Classic
   Colles" (wrong chapter); replace after reading the Colles chapter.
5. distal-radius-002 sources: duplicate listing of the Smith chapter.

### Reword
1. ankle-weber-001 field explanation: Ottawa criteria to "posterior edge
   (distal 6 cm) or tip of either malleolus, or inability to take four
   steps both right after the injury and when examined".
2. ankle-weber-001 transferTrigger: "same-day films that include the
   whole fibula, knee to ankle".
3. ankle-weber-001 science card: "Ring broken in one place only" to
   "Lateral side only: medial side and syndesmosis intact, talus centered".
4. ankle-weber-002 decide explanation: fix "does not prove instability"
   logic (section 3).
5. distal-radius-002 science card: drop "Permanent"; trim the unsourced
   "Good metaphyseal supply".
6. proximal-humerus-neer-001: "stiffness is the main enemy" and spica
   distractor need a source or softer wording.

### Add sources
- ankle-weber-001 field: Bessen 2009 (PMID 19675080, DOI
  10.1136/bmj.b3056); StatPearls Ankle Fracture (PMID 31194464); Taweel
  2013 (PMID 23079149, DOI 10.1016/j.jemermed.2012.09.016); optionally He
  2020 (PMID 32896104, DOI 10.1111/os.12733).
- ankle-weber-002: Kortekangas 2019 (PMID 30674451, DOI
  10.1136/bmj.k5432) for the shorter-immobilization line.
- distal-radius-002: Gillig 2016 (PMID 27241382, DOI
  10.1016/j.ocl.2016.03.005) as an independent acute carpal tunnel source.

### Still open after this pass
- Stiell 1993 full text (JAMA, paywalled) not read. The criteria are
  verified from three other full texts, so the case is not blocked; the
  DECISIONS.md item can be marked resolved by substitution.
- "Limping still counts as weight-bearing" is not verified in any text
  read. The case does not depend on it.
- distal-radius-001 "65 and older, plating does not improve function"
  and the AAOS thresholds: not re-verified here (AAOS CPG not re-read).
- proximal-humerus-neer-002 "roughly 10 mm" low-demand threshold: needs
  a source.
