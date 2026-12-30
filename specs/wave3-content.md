# Wave 3 content research: nine conditions
Version 0.2, Dec 26, 2026. Status: DRAFT for Mathew's review. Research only: no app code, case JSON, image or ATTRIBUTION.md line was changed.

**Build note, Dec 27, 2026.** Supracondylar, humeral shaft, Monteggia, Galeazzi and Jones are built on branch `preview-wave3`. `content/cases/` is now the source for those five, and the changes made while building are in DECISIONS.md. Femoral shaft, Maisonneuve, Bennett and Lisfranc are still held.

Changed since v0.1: every flagged threshold now has a second source or a softer wording (section 6), the femoral AO/OTA and Lisfranc Myerson questions have no key, and the films were re-checked, CC BY only (section 3).

Covers supracondylar humerus, humeral shaft, femoral shaft, Monteggia, Galeazzi, Maisonneuve, Bennett, Lisfranc and Jones. One full case each: locate, classify, decide, science card, pearl and a rural field variant.

## 1. Read this first
- **Five cases have a film and a full set of keys.** Supracondylar, humeral shaft, Monteggia, Galeazzi and Jones, and Jones still needs its zone confirmed. The other four are blocked: femoral shaft and Lisfranc have no Q2 key, and the Maisonneuve and Bennett films have arrows over bone.
- **Two Q2s are unkeyed on purpose.** No option is bold in the femoral shaft AO/OTA and Lisfranc Myerson questions. The source authors give no grade for either film. Do not key them, or ship those cases, until a qualified reader grades the film.
- **What was read.** Of the 50 original references, the relevant passages of 19 were read in full text. The other 31 were read as abstracts only, mostly because they are paywalled. Section 7 marks which is which. PubMed flags no retraction among the 50. It lists an erratum for Oliver 2025, which was not read.
- **Films were read by an AI.** All nine crops, plus the Lisfranc and Bennett alternatives, were viewed at full size and compared with their captions. That is not an expert read. Mathew needs to look at each one.
- **Histories are teaching vignettes.** Age, sex and mechanism follow the source where it gives them. Exam details are often added. The Bennett history is fully invented because its article describes no patient.
- **Muse's candidate list is not on this machine.** `specs/build-plan-dec20.md` points to `images-candidates/wave3-candidates.md` in Muse's workspace. It was not compared. The newer candidates in `specs/content-batch-next.md` were.
- **One case per condition, nine in total.** Wave 2 had three per pack, so each pack needs more cases before it can stand alone.

## 2. Decisions for Mathew
1. **Expert read for two grades.** A radiologist or orthopedic surgeon needs to grade the femoral shaft film (AO/OTA 32A, 32B or 32C) and the Lisfranc film (Myerson type). My recommendation: hold both cases until then.
2. **Maisonneuve and Bennett films.** Retouching is acceptable only where an arrow lies over soft tissue or background, never over bone. At full size, one Maisonneuve arrow crosses the fibula and one Bennett arrow crosses the edge of the trapezium, so neither film can be cleaned under that rule. My recommendation: use both in the reveal only and hold the cases until an arrow-free CC BY film is found. The app already teaches Maisonneuve with an arrow-free film (`ankle-weber-003`).
3. **Femoral shaft arrow.** It lies over soft tissue, so it can be retouched. Write "arrow removed" in the attribution line.
4. **Jones zone.** The authors' label is used, but the line is near the zone 2 to 3 border. Confirm it in the same expert read.
5. **Lisfranc film swap.** v0.2 uses PMC13159756 in place of PMC10302150. It has about 2.5 times the width, shows a clear gap and a second metatarsal base fracture, and comes with a real patient. The history was rewritten to match her.
6. **Q1 wording.** Maisonneuve asks "Which part of the fibula is fractured?" because the ankle is injured too. Lisfranc asks "Which joint complex is disrupted?" because the injury spans several joints. Both depart from the style guide's standard prompt.

## 3. Films
CC BY only. No CC BY-SA, NC or ND film is a candidate, including as a fallback. On Dec 26, 2026 every article in the first table was re-checked in two places: the license text in the article itself and the license code in the PubMed Central open-access file set. All nine passed both, and none is marked retracted.

| Condition | Source figure | License | Arrows | Status |
|---|---|---|---|---|
| Supracondylar humerus | [PMC13318381](https://pmc.ncbi.nlm.nih.gov/articles/PMC13318381/), Figure 2, panels A and B | CC BY 4.0 | No | Strong |
| Humeral shaft | [PMC13110351](https://pmc.ncbi.nlm.nih.gov/articles/PMC13110351/), Figure 1 (AP and lateral) | CC BY 4.0 | No | Good, low resolution |
| Femoral shaft | [PMC11625105](https://pmc.ncbi.nlm.nih.gov/articles/PMC11625105/), Figure 1, panel A only | CC BY 4.0 | Yes, 1, over soft tissue | Usable once retouched, one view. **Q2 unkeyed** |
| Monteggia | [PMC13726549](https://pmc.ncbi.nlm.nih.gov/articles/PMC13726549/), Figure 1, panels a and b | CC BY 4.0 | No | Strong |
| Galeazzi | [PMC8476194](https://pmc.ncbi.nlm.nih.gov/articles/PMC8476194/), Figure 1, right-arm panels of a and b | CC BY 4.0 | No | Good |
| Maisonneuve | [PMC12809104](https://pmc.ncbi.nlm.nih.gov/articles/PMC12809104/), Figure 3, panels A and B (case 1) | CC BY 4.0 | Yes, 5, one over the fibula | **Reveal only.** No question film yet |
| Bennett | [PMC4519440](https://pmc.ncbi.nlm.nih.gov/articles/PMC4519440/), Figure 7 | CC BY 4.0 | Yes, 2, one over the trapezium | **Reveal only.** No question film yet |
| Lisfranc | [PMC13159756](https://pmc.ncbi.nlm.nih.gov/articles/PMC13159756/), Figure 1 | CC BY 4.0 | No | Strong, one view. **Q2 unkeyed** |
| Jones | [PMC6854976](https://pmc.ncbi.nlm.nih.gov/articles/PMC6854976/), Figure 1, panel (a) | CC BY 4.0 | No | Good, zone needs confirming |

### Rejected or held back
| Film | Why |
|---|---|
| PMC3981324, Maisonneuve | Indexed as CC BY, but the article itself says CC BY-NC 3.0 |
| PMC10145241, Maisonneuve | CC BY 4.0 and arrow-free, but already shipped as `ankle-weber-003` from the larger publisher figure (422 px a view). Reusing it would repeat a case. The v0.1 note of about 140 px described the smaller PubMed Central copy |
| RotorMotor2, Wikimedia Commons, Maisonneuve | CC BY-SA 3.0, so it is out. It was the v0.1 fallback |
| PMC7537486, Maisonneuve | Arrows, and the ankle view does not show the medial gap |
| PMC10111643, femoral shaft | Shows the hip, but is about 240 px wide and has unexplained dense specks beside the fracture |
| PMC10804219, humeral shaft | Clear film, but the patient is 13, so the adult bracing evidence does not apply |
| PMC10720763, humeral shaft | Already splinted, with a second crack higher up that muddies the grade |
| PMC8278589 Figure 4, panels a and b, Bennett | CC BY 4.0, two views, no arrows. At full size (about 193 px a view) the small fragment still cannot be made out, so it cannot carry Q1 or Q2 alone |
| PMC10302150 Figure 6A, Lisfranc | CC BY 4.0. The v0.1 film. About 242 px wide and no patient described. Keep as a backup |
| PMC8762863 Figure 1, Lisfranc | CC BY 4.0. The authors label a fleck sign, but the film is dark, has tubing in one corner and describes no patient. Good for a second case |
| PMC10302150 Figure 1, Lisfranc | Compares both feet standing, but the gap is subtle and has an arrow. Good for the reveal |
| PMC10611907, Lisfranc | Dramatic dislocation without fracture. Good for a second case |
| PMC7036254, Jones | The zone 2 panel looks close to zone 1 to me, so it could teach the wrong line |

## 4. Cases
Correct answers are in bold. A question marked **UNKEYED** has no bold option and no answer yet. Evidence grades follow the existing A to D scale: A is a meta-analysis of trials, B is a pooled review of observational studies or one large trial, C is a single observational study, and D is expert review or consensus.

### 4.1 Supracondylar humerus (`supracondylar-humerus-001`)
System: Gartland. Difficulty: 2.

**Film.** Right elbow. Transverse metaphyseal break above the condyles with comminution. On the lateral the distal fragment sits wholly behind the shaft with no cortical contact.

- File and crop: `cureus-0018-00000109999-i02.jpg`. AP (0,0,345,850); lateral (347,0,750,850) of 750x946. Stopping at y=850 drops the burned-in A/B tags.
- Caution: The abstract calls both cases left-sided; the case text, the caption and the film's R marker all say right. Right is used.
- Draft attribution: Kazemtash M et al., Cureus 2026, Figure 2, panels A and B, doi:10.7759/cureus.109999, CC BY 4.0, cropped.

**History.** An 11-year-old girl is brought to the emergency department 2 hours after falling from a trampoline onto her outstretched right hand. The elbow is swollen and deformed, and she will not move it. The skin is closed. The hand is pale and cool, capillary refill is 5 seconds, and the radial and ulnar pulses cannot be felt. She reports numb fingers but can flex and extend them. AP and lateral radiographs are shown.

**Q1 Locate.** Which structure is fractured?

- A. Lateral condyle of the humerus
- B. Olecranon process of the ulna
- C. **Distal humerus above the condyles**
- D. Neck of the proximal radius

The break crosses the humeral metaphysis above both condyles. A lateral condyle fracture would run obliquely down into the joint. The olecranon and radial neck keep their outlines and move with the distal fragment.

**Q2 Classify.** Which classification best applies to this injury?

- A. **Gartland type III**
- B. Gartland type II
- C. Gartland type I
- D. Flexion-type injury

The distal fragment is fully displaced backward with no cortical contact, which is type III. Type II is angulated but hinged on an intact posterior cortex, and type I is not displaced. A flexion-type injury pushes the distal fragment forward.

**Q3 Decide.** Which of the following is the most appropriate immediate next step in management?

- A. CT angiography of the arm before any attempt at reduction
- B. Long-arm splint with the elbow flexed to 120 degrees
- C. Overnight arm traction, with pinning on the next elective list
- D. **Emergency closed reduction and pinning, then recheck the hand**

A pale, pulseless hand is an ischemic limb, and the displaced fracture is the likely cause, so reduce and pin now and explore the artery if the hand stays pale. Angiography delays the reduction that may restore flow. Tight flexion raises forearm pressure, and overnight traction leaves the hand ischemic.

Evidence for the decision, grade B: Haoyang C 2026 (PMID 41689724); Itte VN 2026 (PMID 42378950); Battaglia TC 2002 (PMID 12131436); Vaquero-Picado A 2018 (PMID 30662761).

**Science card**

- Mechanism: Fall on an outstretched hand with the elbow extended. The olecranon levers the thin metaphysis and the distal fragment goes backward.
- Stability: Type III has no intact cortex to hinge on, so a cast alone holds it poorly.
- Blood supply: The brachial artery drapes over the sharp proximal fragment and can be kinked, trapped or torn.
- Healing: Children usually unite within weeks. The lasting problems are malunion (cubitus varus), stiffness and missed ischemia.
- Miss risk: Recording a missing pulse but not hand color. Pale and pulseless is a different emergency from pink and pulseless.

**Pearl.** Pulse tells you about the artery. Color tells you about the hand. Pale means now.

**Rural variant.** Constraints: `no-orthopedics`, `transfer-delay`

Setting: Health post with a nurse, splints, oral analgesia and a phone. No X-ray. The nearest hospital that can operate is 4 hours by road.

The same girl is seen here first, 1 hour after the fall. The elbow is deformed and the hand is pale with no radial pulse. A vehicle is available. What should be done before and during the trip?

- A. Splint flexed past 90 degrees to hold the bone, then transfer now
- B. **Splint at 30 to 40 degrees, loose wraps, call ahead, transfer now**
- C. Splint at 30 to 40 degrees and transfer in the morning if still pale
- D. Wrap firmly to limit the swelling, call ahead, and transfer now

Distance does not change the emergency, so the vehicle leaves now and the phone call saves time at the other end. In children with these fractures, flexing the elbow beyond 90 degrees raised forearm compartment pressure, and a review advises a splint at 30 to 40 degrees until surgery. A firm circumferential wrap adds pressure to a limb that is already short of blood. Waiting for morning spends the hours that matter.

- What changes: Reduction is hours away, so splint position and departure time are the treatment you control.
- What does not: A pale, pulseless hand still needs emergency reduction, and exploration if it stays pale.
- Evidence: In children with supracondylar fractures, elbow flexion beyond 90 degrees produced significant rises in forearm compartment pressure. Two reviews repeat the 90 degree limit. Sources: Battaglia TC 2002; Vaquero-Picado A 2018; Chomba D 2026.
- Transfer trigger: Leave at once for a pale or cold hand, a missing pulse, rising pain, or pain on passive finger extension. Recheck color, refill and pulse through the trip, because a pulse can fade over hours.

Grade C: Battaglia TC 2002 (PMID 12131436); Haoyang C 2026 (PMID 41689724); Chomba D 2026 (PMID 41557466); Vaquero-Picado A 2018 (PMID 30662761).

### 4.2 Humeral shaft (`humeral-shaft-001`)
System: AO/OTA. Difficulty: 2.

**Film.** Left arm. Transverse midshaft break, no wedge fragment seen, ends side by side (bayonet). The authors measured about 35 degrees apex anterior.

- File and crop: `CRO-2026-9111506-g010.jpg`. AP (0,0,300,359); lateral (305,0,600,359) of 600x359.
- Caution: Low resolution, about 300 px a view. The source patient had NO nerve deficit; the wrist drop is added for teaching. She was braced, went on to nonunion, then had failed fixation, so do not present the film as a bracing success.
- Draft attribution: Cannon DJ et al., Case Reports in Orthopedics 2026, Figure 1 (AP and lateral), doi:10.1155/cro/9111506, CC BY 4.0, cropped.

**History.** A 73-year-old woman is evaluated in the emergency department 3 hours after a fall at home onto her left arm. The mid-arm is swollen, tender and deformed, and the skin is closed. The radial pulse is 2+. She cannot extend her wrist or fingers, and sensation is reduced over the dorsal first web space. Median and ulnar function is intact. She lives independently and does not smoke. AP and lateral radiographs are shown.

**Q1 Locate.** Which structure is fractured?

- A. Surgical neck of the humerus
- B. **Middle third of the humeral shaft**
- C. Distal humerus above the condyles
- D. Greater tuberosity of the humerus

The break is in the middle third of the diaphysis, well clear of either end. The surgical neck and greater tuberosity are intact near the shoulder. A supracondylar fracture would sit in the flared bone just above the elbow.

**Q2 Classify.** Which classification best applies to this injury?

- A. AO/OTA 12B, wedge pattern
- B. AO/OTA 12C, multifragmentary
- C. AO/OTA 11A, proximal humerus
- D. **AO/OTA 12A, simple pattern**

One transverse line with two main fragments is a simple shaft fracture, 12A. A wedge (12B) has a third fragment but the main ends still meet once reduced. A multifragmentary pattern (12C) has no contact between the main ends. The 11 codes are for the proximal end.

**Q3 Decide.** Which of the following is the most appropriate next step in management?

- A. **Functional bracing with observation of the radial nerve**
- B. Immediate radial nerve exploration with plate fixation
- C. Nerve conduction studies today to decide on exploration
- D. Shoulder spica cast until the radial nerve has recovered

In a closed fracture with a palsy present from the start, the nerve usually recovers, and pooled recovery was similar with observation and early exploration (about 91% and 98%, not significantly different). Another review found better recovery with exploration within 3 weeks, so this is debated. The usual plan is still to brace, protect the wrist and follow the nerve. Conduction studies on day one cannot yet show the extent of injury. A spica adds stiffness and does not help the nerve.

Evidence for the decision, grade B: Hendrickx LAM 2021 (PMID 32285189); Zavras AG 2023 (PMID 37224234); Oliver WM 2025 (PMID 40136271); Shao YC 2005 (PMID 16326879). Against: Ilyas AM 2020 (PMID 31714418).

**Science card**

- Mechanism: A bending force from a direct fall gives a transverse break. Muscle pull then overlaps the ends.
- Stability: The arm tolerates some angulation and shortening. A brace works by squeezing soft tissue around the bone.
- Blood supply: The main nutrient artery enters around the middle third. The radial nerve runs against the bone nearby.
- Healing: Bracing trials show nonunion in roughly 15 to 25%, more than with surgery, with similar function by 1 year.
- Miss risk: Not recording wrist extension before splinting. A palsy found afterward is then hard to interpret.

**Pearl.** Closed fracture, wrist drop from the start: brace the bone, splint the wrist, watch the nerve.

**Rural variant.** Constraints: `no-orthopedics`, `limited-supplies`, `transfer-delay`

Setting: District hospital with X-ray and plaster. No functional braces and no orthopedic surgeon. The referral hospital is a day's travel.

The film shows the same closed fracture and she has the same wrist drop. The pulse is normal. No brace can be bought locally. What is the best plan?

- A. Send her today for urgent radial nerve exploration
- B. Give a broad arm sling alone and review it at 3 months
- C. **Apply a U-slab and wrist splint, with regular review**
- D. Apply a hanging cast and review once at 12 weeks

Plaster can stand in for the brace. In a Rwandan cohort of 73 adults treated with a U-shaped slab, about 89% united by 12 weeks. Her own odds may be lower: 4 of the 7 transverse fractures and 3 of the 4 patients over 65 had not united by then. The plan depends on review, because slabs loosen as swelling falls. A sling alone gives little control, and one visit at 12 weeks finds problems late. A closed fracture with a palsy from the start is not by itself a reason for a same-day trip.

- What changes: A U-slab replaces the brace, and scheduled review replaces easy access to a surgeon.
- What does not: The nerve is still watched, not explored, when the fracture is closed and the palsy was there from the start.
- Evidence: In 73 adults treated with a U-slab at Rwandan public tertiary hospitals, 89% united by 12 weeks. All 3 patients with a radial palsy recovered, which is too few to predict her nerve. Source: Nshimiyimana A 2024.
- Transfer trigger: Refer now for an open fracture, a lost pulse, or a palsy that appears after manipulation. Check the fracture by hand at 6 weeks and refer if it still moves. Refer early enough that a surgeon sees her by about 3 months if the nerve shows no recovery.

Grade C: Nshimiyimana A 2024 (PMID 38807217); Hendrickx LAM 2021 (PMID 32285189); Driesman AS 2017 (PMID 28708781); Dekker AP 2021 (PMID 33480643); Niver GE 2013 (PMID 23827843).

### 4.3 Femoral shaft (`femoral-shaft-001`)
System: AO/OTA. Difficulty: 3.

**Film.** Right femur, AP only. Displaced midshaft break with separate fragments at the fracture. The femoral neck is not shown well enough to clear.

- File and crop: `gr1.jpg`. Panel A (0,0,310,644) of 683x644. Panel B is the postoperative film: do not ship it in the question.
- Caution: A white arrow points at the fracture. The authors give no AO/OTA grade (they say only 'femoral shaft fracture with medial displacement'), and one view cannot fully separate a wedge from a multifragmentary pattern. **Q2 stays unkeyed until a qualified reader grades the film.**
- Draft attribution: Gholipour M et al., Radiology Case Reports 2025, Figure 1, panel A only, doi:10.1016/j.radcr.2024.10.126, CC BY 4.0, cropped.

**History.** A 40-year-old man is brought to a trauma center 1 hour after a car crash. He has severe right thigh pain, a swollen and shortened thigh, and cannot lift the leg. The skin is closed. Blood pressure is 124/78 mm Hg and heart rate is 96/min. Foot pulses are 2+, and sensation and ankle movement are intact. Chest, abdomen and pelvis CT shows no other injury, and he is cleared for surgery. An AP radiograph is shown.

**Q1 Locate.** Which structure is fractured?

- A. Femoral neck
- B. Intertrochanteric region
- C. Distal femoral metaphysis
- D. **Femoral shaft**

The break crosses the diaphysis in the middle of the thigh. The intertrochanteric region above it is intact, and the distal metaphysis is not involved. The neck is not seen well on this view, which matters for the next question.

**Q2 Classify.** Which classification best applies to this injury?

- A. AO/OTA 32A, simple pattern
- B. AO/OTA 32B, wedge pattern
- C. AO/OTA 32C, multifragmentary
- D. AO/OTA 31A, trochanteric region

**UNKEYED: expert read needed.** Draft explanation, true whichever grade is chosen: A simple pattern (32A) has only two fragments. In a wedge (32B) there is a third piece, but the main proximal and distal pieces still touch once reduced. In 32C the main pieces do not meet at all. The 31 codes are for the proximal end of the femur. Add the sentence that names the answer after the read. Q3 does not depend on the grade.

**Q3 Decide.** Which of the following is the most appropriate next step in management?

- A. Antegrade nailing now, with hip films only if he has groin pain
- B. Skeletal traction for 6 weeks with weekly films of the thigh
- C. **Thin-cut CT of the femoral neck, then nailing if the neck is intact**
- D. External fixation now, with conversion to a nail after 2 weeks

He is stable, so an intramedullary nail is the plan, but first look for a neck fracture on the same side. They occur in up to 9% of shaft fractures, are easy to miss and change the fixation. Thigh pain hides groin pain, so symptoms are a poor screen. Traction is inferior to nailing in adults, and temporary external fixation is for patients too unwell for a nail.

Evidence for the decision, grade C: Rogers NB 2020 (PMID 31725122); Neville S 2024 (PMID 38538883); Park YC 2021 (PMID 33830965); Huang X 2022 (PMID 34303590); Jones CB 2018 (PMID 30130355).

**Science card**

- Mechanism: High-energy bending with axial load. The same force can travel up the shaft and crack the neck.
- Stability: Strong thigh muscles shorten and angulate the bone, so it needs a nail or traction to hold length.
- Blood supply: The shaft has a rich muscle envelope. The neck does not, so a missed neck fracture risks avascular necrosis.
- Healing: Union is reliable after reamed nailing, with fewer nonunions than unreamed nailing in pooled trials.
- Miss risk: The neck fracture on the same side. Even thin-cut CT missed 4 of 33 (12%) in one series.

**Pearl.** Broken shaft? Prove the neck is intact before the nail goes in.

**Rural variant.** Constraints: `no-orthopedics`, `transfer-delay`, `limited-supplies`

Setting: District hospital with X-ray, plaster and morphine. Skeletal traction is available and staff are trained to use it. No nails. A hospital that nails femurs is 7 hours away.

The same man is stable with a closed fracture and a normal foot pulse. The referral hospital can take him in 3 days. What is the best plan?

- A. **Traction as a bridge, films of the hip, and transfer for nailing**
- B. Traction here for 6 to 8 weeks, with transfer only if it fails
- C. Long-leg cast today and discharge home with crutches
- D. Splint only, no traction, and transfer when a bed opens

Traction controls pain and length, but in adults it is better as a bridge than a destination. In Malawi, 40 of 132 patients treated with traction failed and were converted to surgery, against 1 nonunion in 55 who were nailed. A cast cannot hold a displaced adult femur. For a wait of days, splinting alone gives poorer control when traction is already available.

- What changes: Traction has a real role here: it buys comfort and length until transfer.
- What does not: Nailing is still the goal for an adult, and the neck still has to be checked.
- Evidence: In a prospective Malawian study, 40 of 132 traction patients needed conversion to surgery and 1 of 55 nailed patients had a nonunion. Function was better early after nailing but not at 1 year. Source: Chokotho L 2020.
- Transfer trigger: Go now, not in 3 days, for an open wound, an absent pulse, shock, or new confusion or breathlessness that could mean fat embolism.

Grade C: Chokotho L 2020 (PMID 32698707); Kramer EJ 2016 (PMID 26744164); Birkenhead P 2025 (PMID 40053064); Agarwal-Harding KJ 2019 (PMID 31747420).

### 4.4 Monteggia (`monteggia-001`)
System: Bado. Difficulty: 2.

**Film.** Right forearm of a child. Displaced ulnar shaft fracture with an oblique, fragmented line. On the lateral the radial head lies in front of the capitellum.

- File and crop: `sicotj-12-82-fig1.webp`. AP (0,0,396,630); lateral (400,0,796,630) of 1600x1262. Panels c to h show treatment: do not ship them.
- Caution: Cleanest film of the nine: two views, no arrows. Small blue a/b tags in the lower corners.
- Draft attribution: Fan Y et al., SICOT-J 2026, Figure 1, panels a and b, doi:10.1051/sicotj/2026078, CC BY 4.0, cropped.

**History.** A 6-year-old girl is brought to the emergency department 3 hours after falling from playground bars onto her right hand. The forearm is swollen and bent, and she cries when anyone tries to rotate it. The front of the elbow looks full. The skin is closed, the radial pulse is 2+, and capillary refill is normal. She can extend her thumb and fingers, and sensation is intact. AP and lateral radiographs are shown.

**Q1 Locate.** Which structure is fractured?

- A. **Ulnar shaft**
- B. Radial neck
- C. Olecranon
- D. Distal radius

The broken bone is the ulnar shaft. The radius is not fractured at its neck or distal end, but its head is out of place, which is the second half of this injury. The olecranon is intact above the break.

**Q2 Classify.** Which classification best applies to this injury?

- A. Bado type II
- B. Bado type III
- C. **Bado type I**
- D. Bado type IV

The radial head points forward and the ulna is angulated the same way, which is Bado I. Type II is posterior and type III is lateral. Type IV adds a fracture of the radial shaft, which is intact here.

**Q3 Decide.** Which of the following is the most appropriate next step in management?

- A. Long-arm cast now, with the radial head reduced at 2 weeks
- B. **Restore ulnar length and alignment, then confirm the head is reduced**
- C. Open reduction of the radial head, leaving the ulna in a cast
- D. Forearm splint and routine fracture clinic review in 3 weeks

The radial head usually follows the ulna. Restore ulnar length, hold it, and then check the head on true AP and lateral views. How to hold it is debated: some surgeons fix every complete ulnar fracture, while others try a cast first at this age. Going to the radial head first treats the result and not the cause, and leaving it for weeks risks a late reconstruction.

Evidence for the decision, grade C: Ramski DE 2015 (PMID 24978320); Schaibley C 2025 (PMID 40130374); Thompson HE 2025 (PMID 41141577); David-West KS 2005 (PMID 16214464).

**Science card**

- Mechanism: Fall on an outstretched hand with the forearm forced into pronation, or a direct blow. The ulna breaks and shortens, and the radial head is pushed out.
- Stability: The ulna is the key. If it shortens again, the head comes out again.
- Blood supply: Rarely the problem. The posterior interosseous nerve, close to the radial head, is the structure to test.
- Healing: Children do well when it is caught early. In one series of 80, closed reduction and casting worked in 72.5%, less often over age 6.
- Miss risk: Calling it an isolated ulna fracture. In one series 8 of 39 Monteggia injuries were missed, and in 7 of the 8 the ulna was bent, not broken.

**Pearl.** Never accept an isolated ulna fracture until the radial head points at the capitellum.

**Rural variant.** Constraints: `no-orthopedics`, `transfer-delay`

Setting: District hospital with X-ray and plaster. A clinical officer reads the films. No orthopedic surgeon; the referral hospital is 5 hours away and takes phone calls.

A forearm film of the same child is read as an isolated ulna fracture. The elbow sits at the edge of the film and is hard to judge. The hand is normal. What is the best next step?

- A. Apply a long-arm cast and repeat the forearm film in 4 weeks
- B. Apply a short-arm cast and teach the family finger exercises
- C. Refer only if the elbow is still stiff when the cast comes off
- D. **Film the elbow in true AP and lateral views before casting**

One more film decides this. Follow a line up the radial neck: it should meet the capitellum on every view, though that line is less exact in young children. If it misses, splint, call and transfer. Days count: in one study in a recent review, closed reduction worked in over 90% within 3 days of injury and in 33% after that. Waiting for stiffness finds the injury after the easy window.

- What changes: The skill that matters here is recognition. A dedicated elbow film can be taken on site and decides who travels.
- What does not: A dislocated radial head still needs prompt reduction by someone who can hold the ulna out to length.
- Evidence: Of 8 missed injuries in one series, the 2 diagnosed within 4 weeks were treated closed and the other 6 needed ulnar osteotomy and open reconstruction. Seven of the 8 had a bent ulna with no break, unlike this child. Sources: David-West KS 2005; Thompson HE 2025.
- Transfer trigger: Transfer now, aiming for treatment within about 3 days, if the radial head is off the capitellum on any view, or if you cannot get a clear view. Go the same day if she cannot extend the thumb or fingers, or if the hand is pale.

Grade C: David-West KS 2005 (PMID 16214464); Choi MH 2025 (PMID 40870502); Kunkel S 2011 (PMID 21841436); Thompson HE 2025 (PMID 41141577); Zivanovic D 2022 (PMID 35892603).

### 4.5 Galeazzi (`galeazzi-001`)
System: Galeazzi (distance from the wrist joint). Difficulty: 2.

**Film.** Right forearm. Simple displaced fracture of the distal radial shaft, ulna intact, ulnar head out of line with the radius at the wrist.

- File and crop: `cureus-0013-00000017491-i01.jpg`. Right AP (0,0,234,509); right lateral (412,0,592,509) of 750x509.
- Caution: The source patient had BOTH forearms injured. The case uses the right arm only, so the stem is not his full history. The view labelled lateral shows the elbow nearly AP. License is 4.0, per the article PDF. PMC's 3.0 tag is wrong (corrected 2026-12-29).
- Draft attribution: Panagopoulos A et al., Cureus 2021, Figure 1, right-arm panels of a and b, doi:10.7759/cureus.17491, CC BY 4.0, cropped.

**History.** A 31-year-old man is evaluated in the emergency department 2 hours after his bicycle hit the side of a car and he fell onto his right hand. The distal forearm is swollen and angulated, and the ulnar side of the wrist is prominent and tender. The skin is closed. The radial pulse is 2+, and median, ulnar and radial nerve function is intact. The forearm is soft. He works as a mechanic. Radiographs are shown.

**Q1 Locate.** Which structure is fractured?

- A. Shaft of the ulna
- B. Styloid process of the radius
- C. **Distal third of the radial shaft**
- D. Neck of the proximal radius

The break crosses the radial shaft in its distal third. The ulna is unbroken, although its head is out of line at the wrist. The radial styloid and radial neck are intact.

**Q2 Classify.** Which classification best applies to this injury?

- A. **Galeazzi fracture-dislocation**
- B. Monteggia fracture-dislocation
- C. Essex-Lopresti injury
- D. Isolated radial shaft fracture

A radial shaft fracture with disruption of the distal radioulnar joint is a Galeazzi injury. Monteggia is the reverse: a broken ulna with a dislocated radial head. Essex-Lopresti pairs a radial head fracture with a torn interosseous membrane. The displaced ulnar head means this is not an isolated fracture.

**Q3 Decide.** Which of the following is the most appropriate next step in management?

- A. Long-arm cast in supination with weekly films for 6 weeks
- B. **Plate the radius, then test the distal radioulnar joint**
- C. Pin the distal radioulnar joint and cast the radius
- D. Excise the ulnar head, then plate the radial shaft

In adults this is a surgical fracture. Plating restores the length and bow of the radius, which often reduces the joint, and the joint is then tested on the table and stabilized only if it stays loose. Casting failed in 80 to 92% of adults in two older series. Pinning without a plate gave poor function, and removing the ulnar head destroys a joint that can be saved.

Evidence for the decision, grade C: Mikić ZD 1975 (PMID 1201989); Takemoto R 2014 (PMID 23989858); Yepie A 2025 (PMID 40878733); Dmour A 2026 (PMID 41900956); Atesok KI 2011 (PMID 21980027); Alajmi TAS 2020 (PMID 33708708, which cites the 92% figure).

**Science card**

- Mechanism: Fall on an outstretched hand with the forearm rotating. The radius breaks and shortens, and the joint at the wrist gives way.
- Stability: Unstable in adults. The thumb muscles, brachioradialis and pronator quadratus shorten and rotate the distal radius, so a cast rarely holds it.
- Blood supply: Good on both sides of the break. Healing depends more on holding length and rotation.
- Healing: After plating, union averaged about 75 days in one series of 32 adults. Lost forearm rotation is the usual complaint.
- Miss risk: Stopping at the radius. In one series about 4 in 10 of 50 patients still had an unstable wrist joint after fixation, and distance from the joint did not predict which.

**Pearl.** Radius broken, ulna fine? Look at the wrist before you call it simple.

**Rural variant.** Constraints: `no-orthopedics`, `transfer-delay`, `work-constraint`

Setting: District hospital with X-ray, plaster, morphine and a clinical officer trained in casting. No plates. The surgical hospital is 6 hours away and can operate within the week.

The same man wants to avoid the trip because he will lose wages. The hand is normal and the skin is closed. What is the best advice?

- A. Long-arm cast here for 6 weeks, since the skin is closed
- B. Short-arm cast here, and refer if the wrist aches later
- C. Reduce it here, and refer only if the films look poor
- D. **Long-arm splint now, and refer for plating this week**

This is a fracture where the trip changes the result. Casting failed in 80 to 92% of adults in two older series, while plating did much better. A splint that includes the elbow controls rotation on the way. A reduction that looks good today can still slip in plaster, and a short-arm cast leaves the forearm free to rotate. Tell him plainly: one trip now is meant to avoid permanent loss of rotation in a working hand.

- What changes: The splint is for travel, not treatment. The honest conversation about wages and lost rotation is part of the care.
- What does not: Adults still need a plate and a test of the wrist joint in the operating room.
- Evidence: In the classic series, conservative treatment succeeded only in children and failed in 80% of adults. After plating, motion was lost in 6 of 12 patients operated on after 10 days and 3 of 24 operated on sooner. That is an association, not proof. Sources: Mikić ZD 1975; Moore TM 1985.
- Transfer trigger: Go the same day for an open wound, numb fingers, a weak pulse, or rising pain with a tense forearm. Otherwise aim for surgery within about a week, and before 10 days.

Grade C: Mikić ZD 1975 (PMID 1201989); Yepie A 2025 (PMID 40878733); Moore TM 1985 (PMID 4030820); Takemoto R 2014 (PMID 23989858).

### 4.6 Maisonneuve (`maisonneuve-001`)
System: Ankle fracture patterns (Weber and Maisonneuve). Difficulty: 3.

**Film.** Right leg, knee to ankle on one film. Oblique proximal fibula fracture, wide medial clear space, posterior malleolus fragment.

- File and crop: `cureus-0017-00000099427-i03.jpg`. AP (0,0,446,1300); lateral (471,0,750,1300) of 750x1300.
- Caution: Five solid red arrows mark every finding and give away Q1. One crosses the fibula, so it cannot be retouched without inventing bone. **Reveal only: this case has no question film yet** (see Decisions). If a new film is chosen, rewrite the history to match it.
- Draft attribution: Sato M et al., Cureus 2025, Figure 3, panels A and B (case 1), doi:10.7759/cureus.99427, CC BY 4.0, cropped.

**History.** A 53-year-old man is evaluated in clinic 1 day after he slipped on a slope while swinging a golf club, with his right foot planted and turned outward. The ankle is swollen and tender on the inner side, and he cannot bear weight. He is also tender just below the outer side of the knee. The skin is closed, the foot pulses are 2+, and he can lift his foot and toes. Radiographs are shown.

**Q1 Locate.** Which part of the fibula is fractured?

- A. Fibular tip, below the joint line
- B. Distal fibula, at the joint line
- C. Middle third of the fibular shaft
- D. **Proximal fibula, below its neck**

The oblique line is in the proximal fibula, a long way from the painful ankle. The distal fibula and middle shaft are intact, so an ankle-only film would have shown no fibular fracture at all.

**Q2 Classify.** Which classification best applies to this injury?

- A. Weber type A
- B. Isolated proximal fibula fracture
- C. **Maisonneuve injury**
- D. Weber type B

A proximal fibula fracture with a wide medial clear space is a Maisonneuve injury: the force tore through the ankle ligaments and left through the upper fibula. Weber A and B fractures are at or below the syndesmosis. An isolated fibula fracture from a direct blow would leave the ankle joint normal.

**Q3 Decide.** Which of the following is the most appropriate next step in management?

- A. **Ankle CT, then reduce and fix the syndesmosis**
- B. Walking boot with weight-bearing as tolerated
- C. Plate the proximal fibula and leave the ankle
- D. Below-knee cast and new films at 6 weeks

The wide medial clear space shows that the ankle is unstable. CT maps the posterior fragment and the position of the fibula in its notch, and surgery then restores the ankle. The proximal fracture itself seldom needs a plate, and fixing it alone leaves the ankle loose. A boot or an unmonitored cast suits only the stable, undisplaced form, which this is not.

Evidence for the decision, grade D: Bartoníček J 2022 (PMID 35180143); Frühauf J 2026 (PMID 42257851); Hoskins W 2026 (PMID 42924391); Gianakos AL 2025 (PMID 39894618).

**Science card**

- Mechanism: External rotation on a planted foot. Force enters at the inner ankle, tears the syndesmosis and leaves through the upper fibula.
- Stability: It ranges from stable to very unstable. The ankle decides, not the fibula fracture.
- Blood supply: The fibula heals well. The common peroneal nerve wraps around its neck, so test foot and toe lift.
- Healing: Results follow how accurately the fibula sits in its notch. Suture-button and screw fixation differ little in ways patients notice.
- Miss risk: Filming only the ankle. Late diagnosis of a syndesmosis injury is linked to worse results and more reoperation.

**Pearl.** Every twisted ankle gets a hand on the upper fibula.

**Rural variant.** Constraints: `imaging-is-a-trip`, `no-orthopedics`, `transfer-delay`

Setting: Health post with splints and a phone. No X-ray. The district hospital 2 hours away films only the part written on the request form.

Before any film, the same man arrives with a swollen inner ankle and no tenderness over the outer ankle bone. He cannot take four steps. What gives the trip its best chance of finding the injury?

- A. Ask for ankle films only, since the ankle is what hurts
- B. **Press along the whole fibula and ask for knee-to-ankle films**
- C. Send him for knee films only if the knee is swollen
- D. Rest it for a week, then send him if he still limps

The request form decides what gets filmed. Pressing along the whole fibula takes seconds, and tenderness near the knee is the reason to write knee to ankle. Ankle views alone can look close to normal. The knee is often not swollen, so waiting for that misses the injury. He cannot take four steps, so the ankle needs filming now and not in a week.

- What changes: The exam has to order the right film, because a second trip may not happen.
- What does not: A high fibula fracture with an injured inner ankle still means a possibly unstable ankle and a surgical opinion.
- Evidence: Expert review describes Maisonneuve injuries as ranging from stable to highly unstable and advises CT before surgery. In a series of 5 missed Maisonneuve fractures, all had ankle films, and the authors advise examining the proximal fibula in every ankle injury. No study was found that tests this as a rural triage rule. Sources: Bartoníček J 2022; Taweel NR 2013.
- Transfer trigger: Splint the leg, keep weight off it and send him today if he is tender over the upper fibula or cannot bear weight. Mark it urgent if the foot is pale or he cannot lift his toes.

Grade D: Bartoníček J 2022 (PMID 35180143); Gianakos AL 2025 (PMID 39894618); Taweel NR 2013 (PMID 23079149); Lock TR 1987 (PMID 3592337).

### 4.7 Bennett (`bennett-001`)
System: First metacarpal base patterns. Difficulty: 2.

**Film.** Thumb, one view. One oblique line enters the joint at the first metacarpal base and separates a single fragment on the index-finger side.

- File and crop: `12245_2015_75_Fig7_HTML.jpg`. Whole figure, 287x483.
- Caution: Two white arrows mark the line. One crosses the edge of the trapezium, so it cannot be retouched without inventing bone. **Reveal only: this case has no question film yet** (see Decisions). The step looks small on this view and there is no scale, so the 3 mm step in Q3 is a stated finding from a view not shown. The article gives no patient details: the history is invented.
- Draft attribution: Wong PK-W et al., International Journal of Emergency Medicine 2015, Figure 7, doi:10.1186/s12245-015-0075-2, CC BY 4.0, cropped.

**History.** A 30-year-old man is evaluated in urgent care 1 day after punching a wall with his right, dominant hand. He has pain and swelling at the base of the thumb and cannot pinch or grip. The skin is closed with no cuts over the knuckles. Capillary refill is normal, sensation is intact in the thumb, and he can flex and extend its tip. The wrist is not tender. He works as a carpenter. A thumb radiograph is shown.

**Q1 Locate.** Which structure is fractured?

- A. Waist of the scaphoid
- B. **Base of the first metacarpal**
- C. Body of the trapezium
- D. Shaft of the first metacarpal

The line is at the base of the first metacarpal and runs into the joint with the trapezium. The trapezium and scaphoid keep their outlines. The metacarpal shaft is intact beyond the base.

**Q2 Classify.** Which classification best applies to this injury?

- A. Rolando fracture
- B. Extra-articular base fracture
- C. Trapezium fracture
- D. **Bennett fracture**

One oblique line into the joint with a single fragment is a Bennett fracture. A Rolando fracture has three or more pieces, often in a T or Y shape. An extra-articular fracture stays out of the joint. The trapezium is intact.

**Q3 Decide.** A true lateral view (not shown) measures a 3 mm step in the joint surface. Which of the following is the most appropriate next step in management?

- A. **Closed reduction and pinning by a hand surgeon**
- B. Thumb spica cast for 6 weeks without repeat films
- C. Buddy taping to the index finger and early motion
- D. Early fusion of the joint at the base of the thumb

The small fragment stays put on its ligament while muscles pull the shaft away, so a displaced fracture tends to slip in a cast. A step over about 2 mm is a common reason to operate, though it is a convention and not a proven cut-off. Closed pinning had similar or less arthritis than open fixation in pooled studies, but one found better strength and motion after open surgery. Taping does not control the base of the thumb. Fusion is for a painful, worn joint, not a fresh fracture.

Evidence for the decision, grade B: Greeven APA 2019 (PMID 31288938); Middleton SD 2015 (PMID 26130360); Velásquez-Girón E 2025 (PMID 39886346); Wong PK 2015 (PMID 26223984); Kamphuis SJM 2019 (PMID 30639054); Daher M 2023 (PMID 37929064). Against a strict 2 mm rule: Cullen JP 1997 (PMID 9070532); Cannon SR 1986 (PMID 3794490).

**Science card**

- Mechanism: Axial load on a partly flexed thumb, as in a punch or a fall from a bike.
- Stability: The palmar oblique ligament holds the small fragment while the abductor pollicis longus and adductor displace the shaft.
- Blood supply: Good. Nonunion is uncommon; a joint that heals with a step is the concern.
- Healing: In one long-term series of pinned fractures, 62 patients reported little disability at a mean of 11.5 years.
- Miss risk: Calling it a sprained thumb, or accepting a hand film with no true thumb views.

**Pearl.** The small piece stays home. The thumb is what moves.

**Rural variant.** Constraints: `imaging-is-a-trip`, `no-orthopedics`, `work-constraint`

Setting: Health post with splints, oral analgesia and a phone. No X-ray. The district hospital has X-ray, and a visiting surgeon who can pin a thumb comes there every week.

The same carpenter is seen here first. The base of his thumb is swollen and pinching is very painful. He wants to go back to work today. What is the best plan?

- A. Tape it, return to work, and refer if it hurts in 6 weeks
- B. Splint the wrist only and send him for films next month
- C. **Thumb spica splint, thumb films, and this week's surgeon**
- D. Thumb spica splint for 6 weeks here, with no films needed

Swelling at the base of the thumb with a painful pinch is a fracture until a film says otherwise. A splint protects it, but it does not hold a displaced Bennett fracture for weeks, so he needs thumb views and a surgeon while the fracture is still fresh. Waiting until it still hurts at 6 weeks risks a fracture that has healed out of place or not healed. A splint that leaves the thumb free misses the injured part.

- What changes: The splint protects a suspected fracture during the wait. The plan is built around the day the surgeon is there.
- What does not: A displaced fracture into this joint still needs reduction and pinning.
- Evidence: A narrative review supports casting only for minimally displaced fractures and calls it often inadequate once displaced. In a systematic review of surgery, the average wait was about 6 days. That describes practice and does not prove a deadline. No rural or delayed-treatment trial was found. Sources: Sain A 2024; Velásquez-Girón E 2025.
- Transfer trigger: Go the same day for a cut over the knuckles that could be from teeth, a pale thumb, or numbness. Otherwise reach films and a surgeon within about a week.

Grade D: Sain A 2024 (PMID 39724899); Greeven APA 2019 (PMID 31288938); Velásquez-Girón E 2025 (PMID 39886346); Brownlie C 2011 (PMID 21655486); Vaz R 2026 (PMID 41189437).

### 4.8 Lisfranc (`lisfranc-001`)
System: Myerson (modified Hardcastle). Difficulty: 3.

**Film.** Left foot, AP. Wide gap between the first and second metatarsal bases, with a displaced fracture at the base of the second metatarsal.

- File and crop: `cureus-0018-00000106848-i01.jpg`. (60,180,680,1000) of 750x1434.
- Caution: One view, no arrows. The authors confirm the gap and the fracture, and CT showed a comminuted joint fracture and a medial cuneiform avulsion. They give no Myerson type. **Q2 stays unkeyed until a qualified reader grades the film.** The time since injury and the bruise on the sole are added for teaching. Weight-bearing status is not stated, so the stem does not claim it.
- Draft attribution: Jihad Y et al., Cureus 2026, Figure 1, doi:10.7759/cureus.106848, CC BY 4.0, cropped.

**History.** A woman in her early 60s is evaluated in the emergency department 5 hours after falling from a ladder and landing on her left foot. The midfoot is swollen and tender on top, and there is a bruise on the sole. She cannot bear weight. The skin is closed, the foot is soft, pulses are 2+, and sensation is intact. An AP radiograph is shown.

**Q1 Locate.** Which joint complex is disrupted?

- A. **Tarsometatarsal joints**
- B. Talonavicular joint
- C. Calcaneocuboid joint
- D. First metatarsophalangeal joint

The gap is at the tarsometatarsal level, between the first and second rays, and the second metatarsal is broken at its base. The talonavicular and calcaneocuboid joints further back are in line. The big toe joint is not involved.

**Q2 Classify.** Which classification best applies to this injury?

- A. Type A, total incongruity
- B. Type C, divergent
- C. Type B1, partial medial
- D. Type B2, partial lateral

**UNKEYED: expert read needed.** Draft explanation, true whichever type is chosen: Type A moves all five metatarsals the same way. B1 moves the first ray alone. B2 moves one or more of the lesser rays laterally while the first stays in line. Type C splits the first ray and the lesser rays in opposite directions. Add the sentence that names the answer after the read. Q3 does not depend on the type.

**Q3 Decide.** Which of the following is the most appropriate next step in management?

- A. Stiff-soled shoe with weight-bearing as tolerated
- B. Non-weight-bearing cast for 6 weeks, then a boot
- C. **Operative reduction with stable midfoot fixation**
- D. Closed reduction and a cast, without any fixation

A wide gap with a displaced fracture means the joint that locks the midfoot has failed, so it needs accurate reduction that is held in place. A cast without surgery is for injuries that stay undisplaced under load. Closed reduction alone tends to slip, and early loading spreads the gap. Whether to fuse or fix is still debated: pooled trials found less pain at 2 years after fusion, but one trial found no difference at 10 years.

Evidence for the decision, grade C: Seow D 2023 (PMID 38012651); Mactier L 2024 (PMID 39444525); Grün W 2026 (PMID 42424434); Graef J 2021 (PMID 34357433); Yan A 2021 (PMID 35097425); Stødle AH 2022 (PMID 33832813, for casting stable injuries).

**Science card**

- Mechanism: Axial load or twist on a planted, pointed foot. The second metatarsal base is locked between the cuneiforms, so its ligament takes the strain.
- Stability: No ligament joins the first and second metatarsal bases, so losing the Lisfranc ligament opens a gap.
- Blood supply: An artery dives between the first and second metatarsals. In high-energy injuries check the foot for compartment syndrome.
- Healing: Slow. Arthritis is common even after good surgery, so reduction quality matters.
- Miss risk: About 20 to 33% are missed at first. A film taken without weight can look normal.

**Pearl.** Bruise on the sole means Lisfranc until proven otherwise.

**Rural variant.** Constraints: `no-orthopedics`, `imaging-is-a-trip`, `transfer-delay`

Setting: District hospital with X-ray and plaster. No CT and no orthopedic surgeon. A regional hospital with CT is 5 hours away.

A different patient, a 27-year-old, twisted a planted foot. The midfoot is swollen, with the same bruise on the sole. The non-weight-bearing film looks normal, and standing on the foot is too painful today. The foot is soft and warm. What is the best plan?

- A. Call it a sprain, since the film is normal, and let her walk
- B. **Splint, no weight on it, and refer for CT within days**
- C. Walking cast for 6 weeks, then a standing film
- D. Force a standing film today, and discharge if normal

A normal film taken without weight does not clear this foot. In one study of 33 subtle injuries, patients could not load the injured foot early on, and CT showed a small avulsion in about 94%. Protect the foot and get the better test within days. CT is also taken without load, so a normal scan does not fully clear a pure ligament injury. A walking cast loads a joint that may be unstable, and a standing film on a foot she cannot load gives false comfort.

- What changes: Without CT, the bruise and the exam carry the decision, and the foot is treated as unstable until proven otherwise.
- What does not: A displaced midfoot still needs accurate surgical reduction, whatever the distance.
- Evidence: In 33 subtle Lisfranc injuries, patients did not load the injured foot in the acute phase, and CT showed avulsion fragments in 93.9%. Reviews put repeat standing films at about 10 days to 3 weeks. Sources: Ukita H 2025; Yan A 2021; Ren W 2019; Sain A 2023.
- Transfer trigger: Go the same day for a tense, very painful foot, a pale or cold foot, broken skin, or bones visibly out of line. If CT cannot be reached, or is normal, take a standing film of both feet at about 2 weeks. Refer if she still cannot stand on it or still has pain, swelling and the bruise.

Grade C: Ukita H 2025 (PMID 40379546); Seow D 2023 (PMID 38012651); Sharma S 2026 (PMID 42462327); Yan A 2021 (PMID 35097425); Ren W 2019 (PMID 31235287); Sain A 2023 (PMID 37692589); Hammad A 2026 (PMID 41522288); Ross G 1996 (PMID 8932671).

### 4.9 Jones (`jones-001`)
System: Lawrence and Botte zones. Difficulty: 2.

**Film.** Left fifth metatarsal, one view. Transverse line at the junction of the base and shaft, beyond the tuberosity, near the joint between the fourth and fifth metatarsals.

- File and crop: `CRIOR2019-9051327.001.jpg`. Panel a (0,0,216,612) of 689x658. Panel (b) is the 9-month nonunion and (c) is late union: good reveal images.
- Caution: The authors call it a Jones fracture, but the line sits near the zone 2 to 3 border and they report periosteal thickening, so there may be a stress component. Zone 2 follows their label: confirm it.
- Draft attribution: Hoshino T et al., Case Reports in Orthopedics 2019, Figure 1, panel (a), doi:10.1155/2019/9051327, CC BY 4.0, cropped.

**History.** A 19-year-old male college wrestler is evaluated in clinic for pain along the outer side of his left foot. It began 2 weeks ago when he twisted the foot in training, and he has kept wrestling with a limp. He is tender over the outer midfoot, just beyond the bony bump at the base of the little toe ray. The ankle is not tender. The skin is closed, pulses are 2+, and sensation is intact. He hopes to compete this season. A radiograph is shown.

**Q1 Locate.** Which structure is fractured?

- A. Cuboid
- B. Base of the fourth metatarsal
- C. **Proximal fifth metatarsal**
- D. Neck of the fifth metatarsal

The line crosses the proximal fifth metatarsal where the base meets the shaft. The neck is at the far end near the toe. The cuboid and the fourth metatarsal base are intact.

**Q2 Classify.** Which classification best applies to this injury?

- A. Zone 1, avulsion
- B. **Zone 2, Jones fracture**
- C. Zone 3, proximal shaft stress fracture
- D. Spiral fracture of the distal shaft

The line is beyond the tuberosity, at the level of the joint between the fourth and fifth metatarsals, which is zone 2. Zone 1 pulls off the tuberosity tip. Zone 3 lies just beyond that joint, and readers often disagree on zone 2 against zone 3. A distal spiral fracture runs along the shaft near the toe.

**Q3 Decide.** Which of the following is the most appropriate next step in management?

- A. Hard-soled shoe and return to wrestling at 2 weeks
- B. Excision of the proximal fragment and tendon repair
- C. Elastic bandage with early return to weight training
- D. **Intramedullary screw fixation of the metatarsal**

Healing is less reliable here, and he wants to compete. In pooled studies of athletes, about 99% returned to play after a screw against about 72% without surgery, though that second figure is uncertain. Early loading in a shoe or bandage suits a tuberosity avulsion, not this fracture in an athlete. Excision is for small painful tuberosity fragments. A non-weight-bearing cast is a fair choice for a less active patient, with a higher chance of nonunion.

Evidence for the decision, grade B: Attia AK 2021 (PMID 33740393); Rikken QGH 2021 (PMID 32474612); Encinas R 2026 (PMID 42319275); Herterich V 2021 (PMID 34789369); Noori N 2022 (PMID 35081080).

**Science card**

- Mechanism: Sideways load on the outer foot with the heel up. Repeated load can weaken the bone first.
- Stability: It may look undisplaced, but every step bends the bone at this level.
- Blood supply: A watershed: the shaft's nutrient artery and the vessels of the base meet here, so healing is slower.
- Healing: Pooled union in zone 2 was about 77% without surgery and 96% with it. A newer review found a smaller gap (nonunion about 12% against 3%).
- Miss risk: Treating it as a tuberosity avulsion. One heals in a shoe and the other may not.

**Pearl.** At the bump, a boot. Past the bump, beware.

**Rural variant.** Constraints: `no-orthopedics`, `transfer-delay`, `work-constraint`

Setting: District hospital with X-ray, plaster and crutches. No screws and no orthopedic surgeon. The referral hospital is a day's travel and charges for surgery.

A 38-year-old farmer has the same fracture, 2 days old and not displaced. He does not play sport and cannot pay for surgery now. What is the best plan?

- A. **Non-weight-bearing cast, crutches, and films until it heals**
- B. Hard-soled shoe and farm work as pain allows, with no films
- C. Walking cast for 2 weeks, then return to full farm work
- D. Refer today, since this fracture will not heal in a cast

Most of these heal without a screw: about 77% in pooled studies. That makes a cast a reasonable first plan for someone who is not an athlete, as long as he stays off the foot and healing is checked on film. Going back to farm work early loads the weak spot. Same-day referral for everyone overstates the risk, but he should know that about 1 in 4 may need surgery later.

- What changes: Without a pressing need to return to sport, and with surgery far away and costly, a cast becomes the sensible first step.
- What does not: The blood supply is just as poor, so weight stays off the foot and union has to be proven on film.
- Evidence: Pooled union for acute zone 2 fractures was 77.4% without surgery and 96.3% with it, mostly from retrospective studies. Source: Rikken QGH 2021.
- Transfer trigger: Call the referral hospital if there is no callus on film by 6 to 8 weeks. Refer for a screw if there is no union by about 3 months, if the fracture displaces, or if the line has hard white edges suggesting an old stress fracture.

Grade B: Rikken QGH 2021 (PMID 32474612); Encinas R 2026 (PMID 42319275); Kingery MT 2024 (PMID 38546126); Chloros GD 2022 (PMID 35073515); Cheung CN 2016 (PMID 28144601).

## 5. Where sources disagree
| Topic | Disagreement | How the case handles it |
|---|---|---|
| Jones, zone 2 | Rikken 2021 and Encinas 2026 find fewer nonunions with surgery. Herterich 2021 advises early functional treatment for zones 1 and 2. Kingery 2024 found 96% healing either way and calls zone 3 the true Jones fracture | The screw is keyed for an athlete only. The rural variant keys a cast |
| Jones, return to play | The 71.6% without surgery has a wide interval (45.6 to 97.6%) | The explanation calls the figure uncertain |
| Monteggia in children | Ramski 2015 supports fixing complete ulnar fractures. Schaibley 2025 had 82% success with a cast at age 6 or under, whatever the pattern | The key is to restore the ulna and check the head, which holds either way |
| Lisfranc, fuse or fix | Mactier 2024 favors fusion for pain at 2 years. Grün 2026 found no difference at 10 years | The key is stable fixation, without naming a method |
| Jones, weight in a boot | Look 2022 allowed weight in a boot: 3 of 47 needed surgery for nonunion. Chloros 2022 links early weight to nonunion | The rural key keeps weight off. The small casting group in Look (8 patients) cannot settle it |
| Radial palsy, explore early or watch | Hendrickx 2021 and Shao 2005 found no clear gain from early exploration. Ilyas 2020 found 90% recovery with exploration within 3 weeks and 77% without surgery | The key stays with observation. The explanation says it is debated |
| Bennett, open or closed | Greeven 2019 found less arthritis with closed pinning. Velásquez-Girón 2025 found similar rates. Daher 2023 found better strength and motion after open surgery, with more complications | The explanation states both sides |
| Bennett, the 2 mm step | Kamphuis 2019 linked more than 2 mm left after surgery to arthritis at 10 years. Cullen 1997 (cadaver) found no mechanical reason for arthritis at 2 mm. Cannon 1986 found symptoms did not track reduction. Thurston 1993 favors 1 mm or less | The stem uses 3 mm, and the explanation calls 2 mm a convention |
| Lisfranc, surgery deadline | Yan 2021 cites advice to operate within 6 weeks, and also a study with no difference after late diagnosis | No deadline is stated in the case |
| Supracondylar, pink and pulseless | Exploration restores a pulse more often, but later function is similar (Itte 2026) | The case uses a pale hand, where the answer is clear |
| Ankle fixation within 24 hours | Edelstein 2025 found fewer wound problems. Farhan-Alanie 2025 found no difference | Left out of the case |

## 6. Gaps to close before build

**Flagged thresholds, checked Dec 26, 2026**

| Threshold | Verdict | Sources | What changed |
|---|---|---|---|
| Bennett step over 2 mm | Supported as a convention, not a proven cut-off | Wong 2015 (full text), Kamphuis 2019. Against: Cullen 1997, Cannon 1986 | Explanation softened. The 3 mm stem stands |
| Bennett surgery "this week" | Usual practice only. No study tests a deadline | Velásquez-Girón 2025 (full text), Brownlie 2011 | Evidence line says so |
| Galeazzi surgery "this week" | Supported by association | Moore 1985 (10 days), Takemoto 2014 (full text: 27 of 50 fixed within 48 hours, the rest at 5 days on average) | "Within about a week, and before 10 days" |
| Galeazzi casting fails in about 80% | Supported, all old | Mikić 1975, Hughston (92%, as cited by Alajmi 2020), Atesok 2011 | "80 to 92% in two older series" |
| Humerus check at 6 to 8 weeks | Supported at 6 weeks | Driesman 2017 (82% sensitive, 99% specific), Dekker 2021 (67% and 77%) | "At 6 weeks" |
| Radial nerve at about 3 months | Supported by review | Niver 2013 (3 to 6 months), Shao 2005 | Seen by a surgeon by 3 months |
| Lisfranc repeat standing film | Corrected | Yan 2021 (2 weeks, full text), Ren 2019 (10 to 14 days), Sain 2023 (2 to 3 weeks) | "About 2 weeks", was 1 to 2 weeks |
| Jones referral at about 3 months | Supported by convention | Chloros 2022 (callus by 6 to 8 weeks), Rikken 2021 (mean union 11 weeks), Cheung 2016 | Earlier call added at 6 to 8 weeks |
| Supracondylar flexion under 90 degrees | Supported | Battaglia 2002, Vaquero-Picado 2018, Chomba 2026 | Splint angle given, 30 to 40 degrees |
| Monteggia transfer "promptly" | One study inside a review | Thompson 2025 (full text). Zivanovic 2022: the head may not reduce after 3 weeks | "Within about 3 days". **Needs a second source** |

**Still open**

- **Expert reads.** Femoral shaft AO/OTA and Lisfranc Myerson are unkeyed. The Jones zone needs confirming.
- **Question films.** Maisonneuve and Bennett need an arrow-free CC BY film.
- **Monteggia 3 days.** This rests on one study, read through a review. A second source is needed before build.
- **Femoral rural variant.** No second source was found for "splinting alone gives poorer control" or for the fat embolism trigger. The film article itself describes breathlessness and a rash after surgery, usually 1 to 3 days after injury.
- **Paywalled papers.** 31 references were read as abstracts only. The ones carrying the most weight are Mikić 1975, Greeven 2019, Battaglia 2002, Moore 1985, Driesman 2017 and Encinas 2026.
- **Source error.** Takemoto 2014 reports 20 of 50 unstable wrists in the abstract and 21 of 50 in the text. The card says "about 4 in 10".
- **Anatomy statements.** Now sourced: Galeazzi muscle pull (Alajmi T 2020), Jones watershed (Smith 1992, Chloros 2022), Bennett ligament and muscles (Wong 2015, Daher 2023), the missing ligament between the first and second metatarsals (Yan 2021), the radial nerve branch near the radial head (Chomba 2026) and the brachial artery at the fracture (Vaquero-Picado 2018). Still uncited: humeral nutrient artery, femoral blood supply, common peroneal nerve, and the artery between the first and second metatarsals.
- **Old evidence.** The Galeazzi casting figures are decades old. No modern comparison was found.
- **Thin rural evidence.** No rural trial was found for Bennett or Maisonneuve, so both variants are grade D and teach protection and referral.
- **Setting check.** Traction, procedural skills and visiting surgeons are written into the settings because `capability-tiers.md` does not let a case assume them.
- **App changes needed.** Nine new packs and classification systems, neutral image filenames, and `pending-<case-id>` attribution IDs until films are approved.

## 7. References
Titles, journals and DOIs were pulled from the PubMed record, not typed by hand. **FT** marks a paper whose relevant passages were read in full text. All others were read as abstracts.

| PMID | Reference | DOI |
|---|---|---|
| [31747420](https://pubmed.ncbi.nlm.nih.gov/31747420/) | **FT** Agarwal-Harding KJ 2019. Assessing the capacity of Malawi's district and central hospitals to manage traumatic diaphyseal femoral fractures in adults. PLoS One | 10.1371/journal.pone.0225254 |
| [32850236](https://pubmed.ncbi.nlm.nih.gov/32850236/) | **FT** Alajmi T 2020. Galeazzi Fracture Dislocations: An Illustrated Review. Cureus | 10.7759/cureus.9367 |
| [33708708](https://pubmed.ncbi.nlm.nih.gov/33708708/) | **FT** Alajmi TAS 2020. Chronic Galeazzi Fracture-Dislocation: A Case Report. J Orthop Case Rep | 10.13107/jocr.2020.v10.i08.1850 |
| [21980027](https://pubmed.ncbi.nlm.nih.gov/21980027/) | Atesok KI 2011. Galeazzi fracture. J Am Acad Orthop Surg | 10.5435/00124635-201110000-00006 |
| [33740393](https://pubmed.ncbi.nlm.nih.gov/33740393/) | Attia AK 2021. Return to Play and Fracture Union After the Surgical Management of Jones Fractures in Athletes: A Systematic Review and Meta-analysis. Am J Sports Med | 10.1177/0363546521990020 |
| [35180143](https://pubmed.ncbi.nlm.nih.gov/35180143/) | Bartoníček J 2022. Maisonneuve Fractures of the Ankle: A Critical Analysis Review. JBJS Rev | 10.2106/jbjs.rvw.21.00160 |
| [12131436](https://pubmed.ncbi.nlm.nih.gov/12131436/) | Battaglia TC 2002. Factors affecting forearm compartment pressures in children with supracondylar fractures of the humerus. J Pediatr Orthop | 10.1097/00004694-200207000-00004 |
| [40053064](https://pubmed.ncbi.nlm.nih.gov/40053064/) | Birkenhead P 2025. Outcomes of femoral shaft fractures in Sub-Saharan Africa: A systematic review. Int Orthop | 10.1007/s00264-025-06407-5 |
| [21655486](https://pubmed.ncbi.nlm.nih.gov/21655486/) | Brownlie C 2011. Bennett fracture dislocation - review and management. Aust Fam Physician | none listed |
| [3794490](https://pubmed.ncbi.nlm.nih.gov/3794490/) | Cannon SR 1986. A long-term study following Bennett's fracture. J Hand Surg Br | 10.1016/0266-7681(86)90172-5 |
| [28144601](https://pubmed.ncbi.nlm.nih.gov/28144601/) | **FT** Cheung CN 2016. Proximal Fifth Metatarsal Fractures: Anatomy, Classification, Treatment and Complications. Arch Trauma Res | 10.5812/atr.33298 |
| [35073515](https://pubmed.ncbi.nlm.nih.gov/35073515/) | **FT** Chloros GD 2022. Fifth metatarsal fractures: an update on management, complications, and outcomes. EFORT Open Rev | 10.1530/eor-21-0025 |
| [40870502](https://pubmed.ncbi.nlm.nih.gov/40870502/) | **FT** Choi MH 2025. Challenges in Diagnosing Pediatric Monteggia Fractures: Role of Clinical Experience and Imaging. Medicina (Kaunas) | 10.3390/medicina61081457 |
| [32698707](https://pubmed.ncbi.nlm.nih.gov/32698707/) | **FT** Chokotho L 2020. Outcome at 1 year in patients with femoral shaft fractures treated with intramedullary nailing or skeletal traction in a low-income country: a prospective observational study of 187 patients in Malawi. Acta Orthop | 10.1080/17453674.2020.1794430 |
| [41557466](https://pubmed.ncbi.nlm.nih.gov/41557466/) | **FT** Chomba D 2026. Pediatric Supracondylar Humerus Fractures: Evaluation and Management Approach in Resource-limited Settings. J Am Acad Orthop Surg Glob Res Rev | 10.5435/jaaosglobal-d-23-00270 |
| [9070532](https://pubmed.ncbi.nlm.nih.gov/9070532/) | Cullen JP 1997. Simulated Bennett fracture treated with closed reduction and percutaneous pinning. A biomechanical analysis of residual incongruity of the joint. J Bone Joint Surg Am | 10.2106/00004623-199703000-00015 |
| [37929064](https://pubmed.ncbi.nlm.nih.gov/37929064/) | Daher M 2023. Management of Bennett's fracture: A systematic review and meta-analysis. JPRAS Open | 10.1016/j.jpra.2023.09.010 |
| [16214464](https://pubmed.ncbi.nlm.nih.gov/16214464/) | David-West KS 2005. Missed Monteggia injuries. Injury | 10.1016/j.injury.2004.12.033 |
| [33480643](https://pubmed.ncbi.nlm.nih.gov/33480643/) | Dekker AP 2021. Predicting the Behavior of Humeral Shaft Fractures: An Independent Validation Study of the Radiographic Union Score for HUmeral Fractures and Value of Assessing Fracture Mobility. J Orthop Trauma | 10.1097/bot.0000000000002063 |
| [41900956](https://pubmed.ncbi.nlm.nih.gov/41900956/) | **FT** Dmour A 2026. Prognostic Value of Intraoperative Distal Radioulnar Joint Instability Grading in Distal Radius and Galeazzi Fractures: A Prospective Multicenter Cohort Study. Life (Basel) | 10.3390/life16030437 |
| [28708781](https://pubmed.ncbi.nlm.nih.gov/28708781/) | Driesman AS 2017. Fracture Site Mobility at 6 Weeks After Humeral Shaft Fracture Predicts Nonunion Without Surgery. J Orthop Trauma | 10.1097/bot.0000000000000960 |
| [40285875](https://pubmed.ncbi.nlm.nih.gov/40285875/) | Edelstein A 2025. The impact of surgical timing in ankle fracture on postoperative wound complications: a critical 24-hour cutoff point through systematic review and meta-analysis. Arch Orthop Trauma Surg | 10.1007/s00402-025-05896-8 |
| [42319275](https://pubmed.ncbi.nlm.nih.gov/42319275/) | Encinas R 2026. Clinical Outcomes and Complications of Surgical and Conservative Treatment for Jones Fractures: A Systematic Review. J Am Acad Orthop Surg | 10.5435/jaaos-d-25-01516 |
| [41766548](https://pubmed.ncbi.nlm.nih.gov/41766548/) | Farhan-Alanie MM 2025. Impact of timing of surgery on wound complications and re-operations following closed ankle fracture fixation: a systematic review and meta-analysis. Acta Orthop Belg | 10.52628/91.3.12971 |
| [42257851](https://pubmed.ncbi.nlm.nih.gov/42257851/) | **FT** Frühauf J 2026. Nonoperative treatment of Maisonneuve fractures. Eur J Trauma Emerg Surg | 10.1007/s00068-026-03229-x |
| [39894618](https://pubmed.ncbi.nlm.nih.gov/39894618/) | Gianakos AL 2025. Delayed Diagnosis of Syndesmotic Injury: A Treatment Algorithm. Foot Ankle Clin | 10.1016/j.fcl.2023.09.003 |
| [34357433](https://pubmed.ncbi.nlm.nih.gov/34357433/) | **FT** Graef J 2021. Retrospective analysis of treatment decisions and clinical outcome of Lisfranc injuries: operative vs. conservative treatment. Int Orthop | 10.1007/s00264-021-05135-w |
| [31288938](https://pubmed.ncbi.nlm.nih.gov/31288938/) | Greeven APA 2019. Open reduction and internal fixation versus closed reduction and percutaneous fixation in the treatment of Bennett fractures: A systematic review. Injury | 10.1016/j.injury.2019.06.027 |
| [42424434](https://pubmed.ncbi.nlm.nih.gov/42424434/) | Grün W 2026. A Randomized Controlled Trial of Primary Arthrodesis Versus Temporary Bridge Plating in Unstable Lisfranc Injuries: A Concise Follow-up, at 10 Years, of a Previous Report. J Bone Joint Surg Am | 10.2106/jbjs.26.00020 |
| [41522288](https://pubmed.ncbi.nlm.nih.gov/41522288/) | **FT** Hammad A 2026. Lisfranc Injuries: Latest Updates on Diagnostics and Management. Transl Sports Med | 10.1155/tsm2/3933956 |
| [41689724](https://pubmed.ncbi.nlm.nih.gov/41689724/) | **FT** Haoyang C 2026. Is there a need for exploration in pulseless supracondylar fractures of the humerus? A systematic review and individual patient data meta-analysis. J Orthop Traumatol | 10.1186/s10195-026-00908-8 |
| [32285189](https://pubmed.ncbi.nlm.nih.gov/32285189/) | **FT** Hendrickx LAM 2021. Radial nerve palsy associated with closed humeral shaft fractures: a systematic review of 1758 patients. Arch Orthop Trauma Surg | 10.1007/s00402-020-03446-y |
| [34789369](https://pubmed.ncbi.nlm.nih.gov/34789369/) | Herterich V 2021. Fifth Metatarsal Fracture: A Systematic Review of the Treatment of Fractures of the Base of the Fifth Metatarsal Bone. Dtsch Arztebl Int | 10.3238/arztebl.m2021.0231 |
| [42924391](https://pubmed.ncbi.nlm.nih.gov/42924391/) | **FT** Hoskins W 2026. Suture-Button Fixation Provides a Statistically But Not Clinically Important Improvement in Function for Syndesmotic Injuries in Unstable Ankle Fractures: A Systematic Review and Network Meta-Analysis of Randomized Controlled Trials. JB JS Open Access | 10.2106/jbjs.oa.26.00303 |
| [34303590](https://pubmed.ncbi.nlm.nih.gov/34303590/) | Huang X 2022. Reamed versus unreamed intramedullary nailing for the treatment of femoral shaft fractures among adults: A meta-analysis of randomized controlled trials. J Orthop Sci | 10.1016/j.jos.2021.03.022 |
| [31714418](https://pubmed.ncbi.nlm.nih.gov/31714418/) | Ilyas AM 2020. Radial Nerve Palsy Recovery With Fractures of the Humerus: An Updated Systematic Review. J Am Acad Orthop Surg | 10.5435/jaaos-d-18-00142 |
| [42378950](https://pubmed.ncbi.nlm.nih.gov/42378950/) | Itte VN 2026. The management of pink pulseless hands in paediatric supracondylar humerus fractures: A systematic review and meta-analysis. Injury | 10.1016/j.injury.2026.113461 |
| [42124775](https://pubmed.ncbi.nlm.nih.gov/42124775/) | **FT** Jihad Y 2026. Delayed Dorsalis Pedis Artery Pseudoaneurysm Following Open Reduction and Internal Fixation of a Lisfranc Injury: A Case Report. Cureus | 10.7759/cureus.106848 |
| [30130355](https://pubmed.ncbi.nlm.nih.gov/30130355/) | Jones CB 2018. Diagnosis and Management of Ipsilateral Femoral Neck and Shaft Fractures. J Am Acad Orthop Surg | 10.5435/jaaos-d-17-00497 |
| [30639054](https://pubmed.ncbi.nlm.nih.gov/30639054/) | Kamphuis SJM 2019. Bennett's fracture: Comparative study between open and closed surgical techniques. Hand Surg Rehabil | 10.1016/j.hansur.2018.11.003 |
| [38546126](https://pubmed.ncbi.nlm.nih.gov/38546126/) | Kingery MT 2024. Clinical and Radiographic Healing of Nonoperative and Operative Treatment of Jones Fractures. Foot Ankle Int | 10.1177/10711007241227931 |
| [26744164](https://pubmed.ncbi.nlm.nih.gov/26744164/) | Kramer EJ 2016. The use of traction for treating femoral shaft fractures in low- and middle-income countries: a systematic review. Int Orthop | 10.1007/s00264-015-3081-3 |
| [21841436](https://pubmed.ncbi.nlm.nih.gov/21841436/) | Kunkel S 2011. Limitations of the radiocapitellar line for assessment of pediatric elbow radiographs. J Pediatr Orthop | 10.1097/bpo.0b013e3182210988 |
| [3592337](https://pubmed.ncbi.nlm.nih.gov/3592337/) | Lock TR 1987. Maisonneuve fracture: case report of a missed diagnosis. Ann Emerg Med | 10.1016/s0196-0644(87)80580-2 |
| [35219132](https://pubmed.ncbi.nlm.nih.gov/35219132/) | Look N 2022. Conservative management of Jones fractures with immediate weight-bearing in a walking boot demonstrates healing. Foot (Edinb) | 10.1016/j.foot.2021.101870 |
| [39444525](https://pubmed.ncbi.nlm.nih.gov/39444525/) | **FT** Mactier L 2024. Primary Arthrodesis or Open Reduction and Internal Fixation for Lisfranc Injuries: A Systematic Review and Meta-analysis of Randomized Controlled Trials. Foot Ankle Orthop | 10.1177/24730114241286892 |
| [26130360](https://pubmed.ncbi.nlm.nih.gov/26130360/) | Middleton SD 2015. Long-term patient-reported outcomes following Bennett's fractures. Bone Joint J | 10.1302/0301-620x.97b7.35493 |
| [1201989](https://pubmed.ncbi.nlm.nih.gov/1201989/) | Mikić ZD 1975. Galeazzi fracture-dislocations. J Bone Joint Surg Am | none listed |
| [4030820](https://pubmed.ncbi.nlm.nih.gov/4030820/) | Moore TM 1985. Results of compression-plating of closed Galeazzi fractures. J Bone Joint Surg Am | none listed |
| [38538883](https://pubmed.ncbi.nlm.nih.gov/38538883/) | Neville S 2024. MRI characteristics of radiographically occult femoral neck fractures in trauma patients with ipsilateral femoral shaft fractures. Emerg Radiol | 10.1007/s10140-024-02221-5 |
| [23827843](https://pubmed.ncbi.nlm.nih.gov/23827843/) | Niver GE 2013. Management of radial nerve palsy following fractures of the humerus. Orthop Clin North Am | 10.1016/j.ocl.2013.03.012 |
| [35081080](https://pubmed.ncbi.nlm.nih.gov/35081080/) | Noori N 2022. What Is the Interrater and Intrarater Reliability of the Lawrence and Botte Classification System of Fifth Metatarsal Base Fractures?. Clin Orthop Relat Res | 10.1097/corr.0000000000002131 |
| [38807217](https://pubmed.ncbi.nlm.nih.gov/38807217/) | **FT** Nshimiyimana A 2024. The outcome of nonoperative treatment for adult humeral shaft fractures using a U-shaped slab in resource-limited settings: a prospective cohort study. J Orthop Surg Res | 10.1186/s13018-024-04794-w |
| [40136271](https://pubmed.ncbi.nlm.nih.gov/40136271/) | Oliver WM 2025. Operative vs Nonoperative Management of Fractures of the Humeral Diaphysis: The Humeral Shaft Fracture Fixation Randomized Clinical Trial. JAMA Surg | 10.1001/jamasurg.2025.0301 |
| [33830965](https://pubmed.ncbi.nlm.nih.gov/33830965/) | Park YC 2021. Prevention of Unplanned Surgery Due to Delayed Diagnosis of Occult Ipsilateral Femoral Neck Fractures Associated with Femoral Shaft Fractures: A Study of the CT Capsular Sign with Lipohemarthrosis. J Bone Joint Surg Am | 10.2106/jbjs.20.02033 |
| [24978320](https://pubmed.ncbi.nlm.nih.gov/24978320/) | Ramski DE 2015. Pediatric monteggia fractures: a multicenter examination of treatment strategy and early clinical and radiographic results. J Pediatr Orthop | 10.1097/bpo.0000000000000213 |
| [31235287](https://pubmed.ncbi.nlm.nih.gov/31235287/) | **FT** Ren W 2019. Undisplaced subtle ligamentous Lisfranc injuries, conservative or surgical treatment with percutaneous position screws?. Chin J Traumatol | 10.1016/j.cjtee.2019.03.005 |
| [32474612](https://pubmed.ncbi.nlm.nih.gov/32474612/) | **FT** Rikken QGH 2021. Adequate union rates for the treatment of acute proximal fifth metatarsal fractures. Knee Surg Sports Traumatol Arthrosc | 10.1007/s00167-020-06072-8 |
| [31725122](https://pubmed.ncbi.nlm.nih.gov/31725122/) | Rogers NB 2020. Improving the Diagnosis of Ipsilateral Femoral Neck and Shaft Fractures: A New Imaging Protocol. J Bone Joint Surg Am | 10.2106/jbjs.19.00568 |
| [8932671](https://pubmed.ncbi.nlm.nih.gov/8932671/) | Ross G 1996. Plantar ecchymosis sign: a clinical aid to diagnosis of occult Lisfranc tarsometatarsal injuries. J Orthop Trauma | 10.1097/00005131-199602000-00008 |
| [37692589](https://pubmed.ncbi.nlm.nih.gov/37692589/) | **FT** Sain A 2023. Lisfranc Injury: Recent Trends in Management. Cureus | 10.7759/cureus.43182 |
| [39724899](https://pubmed.ncbi.nlm.nih.gov/39724899/) | Sain A 2024. BENNETT'S FRACTURE: A NARRATIVE REVIEW OF CURRENT LITERATURE. Georgian Med News | none listed |
| [40130374](https://pubmed.ncbi.nlm.nih.gov/40130374/) | Schaibley C 2025. The Role of Closed Reduction in the Treatment of Pediatric Monteggia Fractures. J Pediatr Orthop | 10.1097/bpo.0000000000002958 |
| [38012651](https://pubmed.ncbi.nlm.nih.gov/38012651/) | **FT** Seow D 2023. Inconsistent radiographic diagnostic criteria for lisfranc injuries: a systematic review. BMC Musculoskelet Disord | 10.1186/s12891-023-07043-z |
| [16326879](https://pubmed.ncbi.nlm.nih.gov/16326879/) | Shao YC 2005. Radial nerve palsy associated with fractures of the shaft of the humerus: a systematic review. J Bone Joint Surg Br | 10.1302/0301-620x.87b12.16132 |
| [42462327](https://pubmed.ncbi.nlm.nih.gov/42462327/) | Sharma S 2026. Functional outcomes and complications following surgical management of neglected Lisfranc injuries: A systematic review and meta-analysis. Foot (Edinb) | 10.1016/j.foot.2026.102283 |
| [1601342](https://pubmed.ncbi.nlm.nih.gov/1601342/) | Smith JW 1992. The intraosseous blood supply of the fifth metatarsal: implications for proximal fracture healing. Foot Ankle | 10.1177/107110079201300306 |
| [33832813](https://pubmed.ncbi.nlm.nih.gov/33832813/) | Stødle AH 2022. Outcome after nonoperative treatment of stable Lisfranc injuries. A prospective cohort study. Foot Ankle Surg | 10.1016/j.fas.2021.03.017 |
| [23989858](https://pubmed.ncbi.nlm.nih.gov/23989858/) | **FT** Takemoto R 2014. Ulnar variance as a predictor of persistent instability following Galeazzi fracture-dislocations. J Orthop Traumatol | 10.1007/s10195-013-0266-7 |
| [23079149](https://pubmed.ncbi.nlm.nih.gov/23079149/) | Taweel NR 2013. The proximal fibula should be examined in all patients with ankle injury: a case series of missed maisonneuve fractures. J Emerg Med | 10.1016/j.jemermed.2012.09.016 |
| [41141577](https://pubmed.ncbi.nlm.nih.gov/41141577/) | **FT** Thompson HE 2025. Surgical and Nonsurgical Treatment of Pediatric Monteggia Fractures: A Systematic Review. J Pediatr Soc North Am | 10.1016/j.jposna.2025.100264 |
| [8297298](https://pubmed.ncbi.nlm.nih.gov/8297298/) | Thurston AJ 1993. Bennett's fracture: a medium to long-term review. Aust N Z J Surg | 10.1111/j.1445-2197.1993.tb00058.x |
| [40379546](https://pubmed.ncbi.nlm.nih.gov/40379546/) | Ukita H 2025. Diagnosis and assessment of subtle Lisfranc injuries: Comparison of computed tomography and weight-bearing radiography. J Orthop Sci | 10.1016/j.jos.2025.04.004 |
| [30662761](https://pubmed.ncbi.nlm.nih.gov/30662761/) | **FT** Vaquero-Picado A 2018. Management of supracondylar fractures of the humerus in children. EFORT Open Rev | 10.1302/2058-5241.3.170049 |
| [41189437](https://pubmed.ncbi.nlm.nih.gov/41189437/) | Vaz R 2026. Neglected Bennett Fracture: An Expanded Approach. Hand (N Y) | 10.1177/15589447251387285 |
| [39886346](https://pubmed.ncbi.nlm.nih.gov/39886346/) | **FT** Velásquez-Girón E 2025. Outcomes of Patients with Bennett Fracture Treated with Three Different Surgical Techniques: A Systematic Review. Arch Bone Jt Surg | 10.22038/abjs.2024.81116.3702 |
| [26223984](https://pubmed.ncbi.nlm.nih.gov/26223984/) | **FT** Wong PK 2015. What's in a name? Upper extremity fracture eponyms (Part 1). Int J Emerg Med | 10.1186/s12245-015-0075-2 |
| [35097425](https://pubmed.ncbi.nlm.nih.gov/35097425/) | **FT** Yan A 2021. Updates on Lisfranc Complex Injuries. Foot Ankle Orthop | 10.1177/2473011420982275 |
| [40878733](https://pubmed.ncbi.nlm.nih.gov/40878733/) | Yepie A 2025. Results of surgical treatment of Galeazzi fractures in adults about 32 cases. Acta Orthop Belg | 10.52628/91.1.13243 |
| [37224234](https://pubmed.ncbi.nlm.nih.gov/37224234/) | Zavras AG 2023. Conservative Management with Functional Brace Versus Various Surgical Fixation Techniques for Humeral Shaft Fractures: A Network Meta-Analysis. J Bone Joint Surg Am | 10.2106/jbjs.22.01374 |
| [35892603](https://pubmed.ncbi.nlm.nih.gov/35892603/) | **FT** Zivanovic D 2022. Neglected Monteggia Fractures in Children-A Retrospective Study. Children (Basel) | 10.3390/children9081100 |
