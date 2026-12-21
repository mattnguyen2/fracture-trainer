# Fracturely underserved / rural integration spec

Drafted Dec 20, 2026 evening from three inputs: researcher bot literature
report (specs/underserved-ortho-research.md on Mathew's Mac, PubMed
citations with PMIDs), Mathew's Perplexity deep-dive summary pasted in
chat Dec 20, and the starter brief. Status: proposal for Mathew's pick,
nothing built.

## The idea in one line

Same injury, limited resources. The classification skill stays the core;
a Field Setting layer teaches what changes when there is no CT, no ortho
on call, transfer is hours away, and the patient cannot miss work.

Why it adds quality value, not just theme:
- Burden is documented: about 1.71 billion people live with a
  musculoskeletal condition; low back pain is the leading cause of
  disability in 160 countries (WHO, via Perplexity summary, verify
  primary source before teaching). Farmers' 1-year musculoskeletal
  disorder rate about 77% (PMID 22069159). Construction workers about
  51% low back pain, 37% knee symptoms in a year (PMID 29090335).
  Physically demanding jobs raise knee OA odds about 1.5x
  (PMID 32638548). Vietnam knee OA on X-ray in 34% of Ho Chi Minh City
  adults 40+ (PMID 24722559).
- Detection depends on the scarcest resource: junior doctors reading
  trauma films pooled sensitivity about 0.65 (Perplexity summary,
  verify). That is exactly the skill Fracturely trains.
- Cheap treatments that work exist and are teachable: topical NSAIDs
  for sprains/strains NNT about 2 (Cochrane, PMID 26068955); topical
  NSAIDs rank best for acute pain ahead of oral NSAIDs, opioids no
  better and more harmful (PMID 32805127); exercise modestly helps knee
  OA pain/function (Cochrane 2024, PMID 39625083); Ottawa ankle rules
  can safely skip 30-40% of ankle films (PMIDs 27884861, 12595378).
- Transfer judgment is a real, measurable skill: 49% of interhospital
  transfers in one Australian registry were potentially avoidable, 71%
  of those patients went straight home (PMID 38806305). Small LMIC
  hospitals mostly cannot fix fractures, largely implant cost
  (PMID 41510526). Telemedicine satisfaction matches in-person ortho
  visits (PMID 33009231).

## Honest gaps, taught as gaps

- Bone stress injury in manual laborers is essentially unstudied;
  literature is military/athletic. Do not invent prevalence. This is a
  future VnHOPE screening-study question, not app content yet.
- No clinical evidence on Vietnamese traditional bone setting or herbal
  treatments; PubMed has lab chemistry only. Bone-setter complication
  data are Nigeria/Turkey and must not be applied to Vietnam.
- Traditional practices get respectful framing and an evidence label,
  never mockery and never proven-efficacy claims.
- Perplexity-summary numbers without PMIDs (workforce counts, transfer
  delay percentages, hip fracture mortality) stay out of teaching
  content until verified against primary sources.

## Phase 1: Field Setting layer on existing cases (build first)

No new films needed. Reuses all 30 cases.

UX:
- Optional toggle on Learn setup and case screen: "Field setting".
  Off by default; core flow unchanged for existing users.
- When on, Q1 locate and Q2 classify stay identical. Q3 decide is
  swapped for a resource-aware variant: same patient, constrained
  setting stated in one line (distance to hospital, imaging available,
  supplies, work constraint).
- Reveal adds a short "Field notes" card under the science card:
  what changes, what does not, one evidence line with citation,
  one red-flag / transfer trigger.
- Dashboard: field-setting accuracy tracked separately, same
  weakness logic. Rounds and Compare unchanged in v1 of the layer.

Content model:
- Optional per-case `fieldVariant` block: setting line, Q3 stem,
  options, key, explanation, fieldNotes, sources (PMID/DOI required),
  evidenceGrade (A-D, matching researcher report grades).
- Validator rules: fieldVariant sources required, no em dashes (existing
  rule), key must differ in reasoning from standard Q3 or variant is
  rejected as cosmetic, setting constraints must be explicit.
- Authoring order, highest teaching value first:
  1. Gustilo open fracture: wound cover, splint, antibiotics timing,
     tetanus, transfer now vs stabilize first.
  2. Ankle Weber / Ottawa: do you need the film at all, splint and
     weight-bearing call without ortho backup.
  3. Distal radius: splint position, neurovascular checks, what makes
     a 3-hour transfer urgent vs safe to wait.
  4. Hip intertrochanteric: pain control, traction basics, transfer
     priority, cost/delay barriers (Vietnam hip fracture qualitative
     evidence, PMID 35678318).
  5. Salter-Harris no-film case: already field-shaped; add boot/WBAT
     and follow-up access reasoning.
  6. Remaining packs as variants prove out. Target 10 variants for
     launch of the layer, one per condition.

Quality bar:
- Every field claim cited like case content; anecdotal flagged.
- A variant ships only if a clinician in that setting would defend the
  key. When evidence is thin, the key teaches escalation, not improvisation.
- No invented local methods. Improvised techniques only where published
  (for example crutch traction splint literature) and labeled as such.

## Phase 2: Underserved MSK pack (new content)

New pack, chronic/occupational rather than acute classification:
knee OA in a farmworker who cannot stop working (topical NSAID +
structured exercise + cane vs oral NSAID vs opioid vs unreachable
referral), low back pain in a laborer, tendinopathy, occult physeal
injury follow-up access. Browse reference page: burden, barriers,
what works cheaply, with the verified numbers above. Films only where
licensed and needed; several cases can be exam/history-shaped like
salter-harris-003.

## Phase 3: research layer (later, not app code)

Bone stress injury prevalence in manual laborers via VnHOPE screening:
the documented gap plus field access is a publishable question and the
strongest interview story. Needs protocol, ethics/IRB check, and
faculty input at the right time. Park until Phase 1 ships and first
users exist.

## Interview framing (defensible numbers only)

"I built Fracturely to teach fracture classification, then asked what
happens where there is no ortho down the hall. Farmers have about a
77% one-year musculoskeletal disorder rate, and the evidence-based core
of care, topical NSAIDs, exercise, splinting, Ottawa rules, transfer
judgment, is mostly low-cost. VnHOPE mobile clinics see up to 2,000
patients a day; that gap between what works and what people can reach
is the medicine I want to practice. The honest gap I found: bone stress
injury in manual laborers is essentially unstudied. That is a study I
want to run."

## Builder paste (after Mathew approves this spec)

```
Build Phase 1 Field Setting layer per specs/underserved-integration-spec.md
(drop this file there first). Optional toggle, off by default, core Learn
flow unchanged when off. When on, Q3 swaps to the case fieldVariant decide
question, reveal adds Field notes card with citation and transfer trigger.
Schema: optional fieldVariant block with setting, stem, options, key,
explanation, fieldNotes, sources with PMID or DOI, evidenceGrade A-D.
Validator: sources required, no em dashes, variant key reasoning must
differ from standard Q3. Dashboard tracks field accuracy separately.
Author first 3 variants only (Gustilo, ankle/Ottawa, distal radius) from
specs/underserved-ortho-research.md evidence, flag any claim you cannot
cite. Tests for toggle off/on, validator rejections, offline. No design
changes beyond toggle and card. Run tests and check:launch, commit, do
not push until Mathew reviews the 3 variants.
```

## Open picks for Mathew

1. Approve Phase 1 shape, or change the toggle concept?
2. First 3 variants as listed, or swap one?
3. Spec file dropped into Mac repo specs/, or keep in chat until
   after dinner review?
