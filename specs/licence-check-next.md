# Licence check: film candidates, Smith, Barton and fat pad

2026-12-29. **Record only.** No film was imported, no ATTRIBUTION.md row was added, and no app code changed. Films were opened from temporary copies outside the repo.

This is a fresh recheck of `specs/film-candidates-2.md` and `specs/film-candidates-3.md`.

## Result

| Question | Answer |
|---|---|
| Are the candidate articles CC BY 4.0? | **Yes, all 47.** None is NC or ND, and none is marked retracted in PMC's store |
| New Barton lead | **27M, PMC13817193 Fig. 4.** The article PDF holds a copy nearly twice as tall as PMC's, so it now clears the size floor |
| New Smith lead | **Smith2019Frac**, opened for the first time. Usable as a pair only |
| New fat pad lead | **None.** The last two unopened films both have arrows on the sign |
| Attribution wording | Close to right. Four fixes below, one of them to a film already in the app |

## 1. CC BY version

47 articles: 31 from list 2, 12 from the list 3 licence table, and 4 Barton near misses from list 3.

Checked for each one on 2026-12-29:
1. The licence sentence and link in PMC's article file
2. The licence line in the article's own PDF
3. The publisher's licence link in Crossref, where there is one
4. Figure captions, for a separate permission or copyright note. **None found on any figure**

| What the PDF shows | Articles |
|---|---|
| Prints "4.0" | 42 |
| Says "CC BY" and links to by/4.0 | 3: PMC13026497, PMC13817193, PMC13830607 |
| Gives no version | 2: PMC4987468, PMC8993176. PMC's file and Crossref both say by/4.0 |

DOI landing pages were not opened. List 3 found most of them block automated checks.

### PMC tags three Cureus articles as 3.0, and the PDFs say 4.0

| Article | DOI | PMC file | Cureus PDF |
|---|---|---|---|
| PMC8900723 | 10.7759/cureus.21932 | by/3.0 | CC-BY 4.0 |
| PMC9921627 | 10.7759/cureus.33693 | by/3.0 | CC-BY 4.0 |
| PMC9946760 | 10.7759/cureus.34110 | by/3.0 | CC-BY 4.0. **Newly settled.** List 3 had it as open |

The first two were settled on 2026-12-27, and this check agrees. **For any Cureus article tagged 3.0, read the PDF before writing the row.**

### Other sources

- **Commons:** all 20 candidate files still carry the licence recorded in lists 2 and 3. All are marked "own work", which is the uploader's word, not proof.
- **Zenodo 7885948** (dorsal Barton): the record says CC BY 4.0, but the PDF prints no licence.
- **Zenodo 11193199** (volar Barton series): the record and PDF both say CC BY 4.0.

## 2. Smith, Barton and fat pad leads

Claude looked at these by eye. **That is a screen, not a medical reading.** Crops are x then y, in pixels of the file named.

### Opened for the first time

| Lead | Verdict | Why |
|---|---|---|
| **Barton type, 27M.** [PMC13817193](https://pmc.ncbi.nlm.nih.gov/articles/PMC13817193/) Fig. 4A, 4B. CC BY 4.0 | **Pass, best new lead** | Clean AP and lateral, no arrows or side marker. Displaced palm-side piece on the lateral, subtle on the AP |
| **Volar fracture, 56M, left.** Same article, Fig. 5A, 5B | **Hold for the checker** | Clean, with a plain L on each view. Bright line across the radius. The type is unclear: it could be read as Smith or Barton |
| **Smith, left.** [Smith2019Frac](https://commons.wikimedia.org/wiki/File:Smith2019Frac.jpg). CC BY-SA 4.0 | **Pass, as a pair only** | Lateral and PA, no arrows. Palm-side shift on the lateral. Several fracture lines, and they may enter the joint |
| Barton, 69M. [PMC8993176](https://pmc.ncbi.nlm.nih.gov/articles/PMC8993176/) Fig. 5. CC BY 4.0 | **Reject for questions** | White arrow on the fracture. No crop avoids it. Reveal picture at most |
| Dorsal Barton, 27M. [Zenodo 7885948](https://doi.org/10.5281/zenodo.7885948) | **Reject** | Arrow on both views, and it looks like a photo of a screen |
| Volar Barton series. [Zenodo 11193199](https://doi.org/10.5281/zenodo.11193199) | **Reject** | No film found in the PDF |
| Dorsal and volar Barton. [PMC4519440](https://pmc.ncbi.nlm.nih.gov/articles/PMC4519440/) Fig. 6. CC BY 4.0 | **Reject, too small** | 778x316 over four panels. Clear examples, so worth asking the authors for originals |
| Fat pad, child. [Sailsign](https://commons.wikimedia.org/wiki/File:Sailsign.PNG). CC BY-SA 3.0 | **Reject for questions** | Two black arrows on the pads |
| Fat pad, left. [RSatUSZ](https://commons.wikimedia.org/wiki/File:CR._Anterior_and_posterior_fat_pad_sign..jpg). CC BY-SA 3.0 | **Reject for questions** | Two red arrows on the pads, burned-in hospital name, no cause given |

### Crops for the new leads

| Film | File | Crop |
|---|---|---|
| 27M, Fig. 4 | Image inside the article PDF, page 5, 2903x601 | AP x66-532, y8-592 (466x584). Lateral x657-1123, y8-592 (466x584) |
| 56M, Fig. 5 | Image inside the article PDF, page 5, 2907x603 | AP x74-540, y10-592 (466x582). Lateral x655-1121, y10-592 (466x582) |
| Smith2019Frac | Commons original, 667x507 | Keep the full pair. The views alone are about 298 and 368 px wide, and the lateral shows a cut-off marker |

### Questions for the checker

- **27M:** fair to call this a volar Barton? **The source never uses the word.** It says "simple fracture of the volar aspect". Side is not given, so do not state one.
- **56M:** Smith or Barton? The source's 3D view is described as a fracture-dislocation.
- **Smith2019Frac:** does it enter the joint? If so, it is a poor plain Smith. Age and sex are not given.

### Shortlist by topic

Films marked "list 3" passed there and were not opened again today. Only their licences were rechecked.

| Topic | First choice | Backup |
|---|---|---|
| Smith | 14M, PMC6890271 (list 3). Growth plate injury, so the stem must say so | Smith2019Frac, as a pair |
| Barton | 27M, PMC13817193, if the checker agrees. Two views, and no size waiver needed | 33M, Häggström, CC0 (list 3). Lateral only, real phone check still owed |
| Fat pad | 65M, Hellerhoff (list 3) | Undisplaced fracture, Hellerhoff (list 3). Faint sign |

## 3. Attribution wording

The rule comes from the licence texts: [CC BY 4.0 section 3(a)](https://creativecommons.org/licenses/by/4.0/legalcode), [CC BY 3.0 section 4(b)](https://creativecommons.org/licenses/by/3.0/legalcode), and the ShareAlike sections of [BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/legalcode) and [BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/legalcode). This is a careful reading, not legal advice.

| Needed | Now | Verdict |
|---|---|---|
| Creator, source link, licence and version | In every row | Good |
| Licence link | On the credits page. **Missing from the reveal credit line**, though ATTRIBUTION.md's own format asks for it | Probably fine, since 4.0 lets a link carry the details. Worth fixing |
| Changes made | In every row | Good. Say "cropped" and "converted" in plain words |
| Copyright notice, if the source gives one | Not in the PMC rows | **Add it for new rows** |
| Title of the work (required by 3.0) | Some rows describe the film instead of naming the article | **Use the article title plus figure number** |
| ShareAlike: our cropped copy under the same licence | Stated in the BY-SA rows | Good. Keep it |
| No implied endorsement | On the credits page | Good |

### Fixes to make later

1. **attr-0144 (Galeazzi, already in the app) says CC BY 3.0. Its Cureus PDF says CC-BY 4.0.** PMC8476194 has the same wrong PMC tag. Change the licence and link to 4.0. `specs/wave3-content.md` repeats the 3.0.
2. Add the licence link to the reveal credit line (`creditLine` in `src/lib/attribution.ts`).
3. Put the copyright notice in the author cell of new rows.
4. Use article titles in new rows.

**Other article rows in the app:** the 18 PMC articles behind rows marked CC BY 4.0 were also checked, and 4.0 holds for all of them. attr-0118 is right as written, although PMC tags that article 3.0. attr-0130 is right at 3.0: PMC's file says so, and its PDF gives no version. Not checked today: attr-0115, the two BTXRD rows, PlaTiF, and the Commons rows other than attr-0102, which holds.

### Draft rows, not added

Give each a real ID, file name and date at import, and edit "Changes" to match what was actually done.

| Film | Title | Author cell | Source | Licence | Changes |
|---|---|---|---|---|---|
| Smith, 14M | Entrapment of the extensor pollicis longus tendon in a pediatric Smith fracture, Fig. 1A and 1B | Lee YM, Kim YH, Kim Y, Sur YJ. Medicine (Baltimore) 2019;98(48):e18186, doi:10.1097/MD.0000000000018186. Copyright © 2019 the Author(s). Published by Wolters Kluwer Health, Inc. | https://pmc.ncbi.nlm.nih.gov/articles/PMC6890271/ | CC BY 4.0, https://creativecommons.org/licenses/by/4.0/ | Panels A and B cropped into separate views, panel letters removed, converted to WebP, no metadata |
| Barton type, 27M | Analysis of the three-dimensional distribution of fracture lines in distal radius fractures, Fig. 4A and 4B | Zhang X, Shao W, Yin Y, Lee Y, Fan J. Front Surg 2026;13:1952305, doi:10.3389/fsurg.2026.1952305. © 2026 Zhang, Shao, Yin, Lee and Fan | https://pmc.ncbi.nlm.nih.gov/articles/PMC13817193/ | CC BY 4.0, https://creativecommons.org/licenses/by/4.0/ | Panels A and B cropped into separate views from the figure in the article PDF, panel letters removed, converted to WebP, no metadata |
| Barton, 33M | Radiograph of Barton's fracture | Mikael Häggström, M.D. | https://commons.wikimedia.org/wiki/File:Radiograph_of_Barton%27s_fracture.jpg | CC0 1.0, https://creativecommons.org/publicdomain/zero/1.0/ | Converted to WebP, no metadata, not cropped or resized |
| Smith, pair | Smith2019Frac | James Heilman, MD | https://commons.wikimedia.org/wiki/File:Smith2019Frac.jpg | CC BY-SA 4.0, https://creativecommons.org/licenses/by-sa/4.0/ | Converted to WebP, no metadata, not cropped or resized; adaptation shared under CC BY-SA 4.0 |
| Fat pad, 65M | Fettpolsterzeichen bei Radiusköpchenfraktur 65M - CR seitlich und schräg - 001 | Hellerhoff | https://commons.wikimedia.org/wiki/File:Fettpolsterzeichen_bei_Radiuskoepchenfraktur_65M_-_CR_seitlich_und_schraeg_-_001.jpg | CC BY-SA 4.0, https://creativecommons.org/licenses/by-sa/4.0/ | Cropped into separate views, converted to WebP, no metadata; adaptation shared under CC BY-SA 4.0 |
| Fat pad, spare | Fat-Pad-Sign Ellenbogen bei unverschobenen Radiusköpfchenfraktur | Hellerhoff | https://commons.wikimedia.org/wiki/File:Fat-Pad-Sign_Ellenbogen_bei_unverschobenen_Radiuskoepfchenfraktur.png | CC BY-SA 3.0, https://creativecommons.org/licenses/by-sa/3.0/ | Cropped, converted to WebP, no metadata; adaptation shared under CC BY-SA 3.0 |

**These titles name the diagnosis.** Keep credits on the reveal and the credits page only, as the app does now.

## 4. Limits

- An open licence does not prove patient consent. For the 27M and 56M films, the hospital's ethics committee waived consent because the data were anonymised.
- No phone check was done on the new leads.
- No new search was run. This covers leads already on the lists, plus one more figure from the same article.

## 5. For Mathew

1. Ask the film checker about the 27M: is it fair to teach as a volar Barton?
2. Approve the attr-0144 change from 3.0 to 4.0.
