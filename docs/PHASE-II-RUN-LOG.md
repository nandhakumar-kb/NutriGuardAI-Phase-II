# Phase II run log

## 2026-12-10 · Equal-portion produce comparison

- Fresh Produce Fit compares raw pear and orange for carbohydrates, total sugars and fibre. Same-weight and per-100 g figures are presented together with source links. Missing verified values display as unavailable. No change to ranking or packaged-label scoring.
- Orange and pear carbohydrate and sugar values were checked against USDA SR28 [oranges](https://www.ars.usda.gov/ARSUserFiles/80400535/Data/SR/SR28/reports/sr28fg09.pdf#page=599) and [pears](https://www.ars.usda.gov/ARSUserFiles/80400535/Data/SR/SR28/reports/sr28fg09.pdf#page=707). The existing fibre coverage stays at 11 foods. These are general composition data, not measured local varieties or health targets.
- Prior art: an [Indian randomized field experiment](https://pmc.ncbi.nlm.nih.gov/articles/PMC9370292/) compared front-of-pack designs and measured identification of nutrients of concern and purchase intentions. A [separate randomized study](https://pmc.ncbi.nlm.nih.gov/articles/PMC5764801/) included a quiz comparing two foods. For our paper use objective comparisons and unsupported claims as the endpoints; do not infer intake or health impact.
- Verified: 29 unit tests, production build, Chromium at 390 px (comparison, source link, portion update, missing evidence, invalid input, no overflow). No deployment.
- Next: add packaged-label comparison to the review workflow with explicit source and conversion trace; avoid comparing mass and volume without a documented conversion. Prepare complete and cropped benchmark cases with manually adjudicated ground truth before chatbot work.

## 2026-12-10 · Compare two checked package labels

- In Scan, verify a label and save it for comparison, then enter the second label. Shows the originally declared value, per 100 g, and a user-selected equal portion for total sugars, carbohydrate and fibre. Leaves unreported optional values blank in the data and displays “Not available”. Comparison slots are page memory only.
- Uses the existing verified-label gate and normalizer; not an OCR benchmark or independent verification. It does not retain or link the uploaded photo from a saved slot. Original units and amounts are retained as a numeric trace, not an image region.
- [FSSAI Labelling and Display compendium](https://fssai.gov.in/docs/food-law/regulations/Comp_Labelling_Display_Version_IX_04_12_2026.pdf#page=10) distinguishes mass, volume and serving bases. The pilot only compares declared mass-based columns and refuses to convert mL to g without evidence. This is an app design constraint, not a claim of regulatory compliance.
- Verified: 32 tests, production build, 390 px Chromium manual entry for two labels with different declared bases, zero versus missing, portion update, removal/reset, and no horizontal overflow. Live OCR and clinical outcomes were not tested.
- Next: benchmark complete versus incomplete input and capture source-match and comparison accuracy; then add the local food log, keeping missing values separate from totals.

## 2026-12-10 · Synthetic label evidence benchmark

- Added a runnable 12-case regression and a separate protocol for a future product-grouped holdout. Four eligible cases passed and all eight ineligible cases stopped; eight numeric checks passed. Against the always-forward counterfactual only, not Phase I performance.
- Tested with Node 24 using the exact branch version of the production label-review module. No UI files changed. Photos, OCR accuracy, real correction times, and health outcomes were not evaluated.
- Next: add a local-only consumption log with per-nutrient coverage and clear partial totals, then collect independently adjudicated labels for the study.

## 2026-12-10 · Review explicitly incomplete or conflicting label evidence

- The Scan form requires a separate choice that the full ingredient list is readable and entered. Partial or unconfirmed coverage blocks both scoring and comparison even when the text box is nonempty. Editing ingredients clears this choice and verification. This relies on the user's review; it does not detect cropping from the image.
- Amounts from the same declared column are checked for total sugars above carbohydrates or added sugars above total sugars. The 0.5 g margin is a conservative review heuristic for small differences, not a regulatory or clinical standard. Missing optional values stay unknown. Positive comparison values below 0.01 g are shown as less than 0.01 g instead of zero.
- Verified: 33 unit tests, production build, comparison formatting, and 17 deterministic synthetic cases (5 eligible accepted, 12 ineligible stopped, 9 numeric checks). Chromium at 390 px verified the manual Scan workflow: blocked partial ingredients and contradictory sugars, reset on edit, successful save after corrections, no horizontal overflow. Live OCR, independent holdout photos and clinical outcomes were not tested.
- Next: add a local-only food log with coverage beside any partial totals, then test with independently checked labels before making paper claims.

## 2026-12-10 · Session-only food log for checked packages

- In Scan, save a checked mass-based package label, enter grams eaten, and choose which label to log. No log entries go to a server or browser storage. Removing a comparison slot does not alter portions already logged; each saved portion can be removed, or the full log can be cleared.
- The summary shows grams of carbohydrate, total sugars and fibre known from the logged portions, with a coverage count for each. It says “partial” when only some portions have data and “not available” when none do. This is not a daily total, target, or medical recommendation.
- Verified: 37 unit tests and production build. Chromium at 390 px in Scan verified two checked labels, portion calculations, partial/missing summaries, deletion, clear, invalid amounts, and reload reset. No deployment. The log covers checked packages only; produce logging and longer-term persistence are not implemented.
- Next: add a source-linked explanation assistant, beginning with how to read equal-portion comparisons, missing values and carbohydrate versus sugars, while avoiding medical advice. Real label evaluation is still pending.

## 2026-12-10 · Guided label assistant in Scan

- Four question buttons explain equal-portion sugar amounts, the original serving columns, carbs versus sugars, and the limits of general education for diabetes. Numeric answers use checked labels only, include original declared sugar amounts and bases, and update when portions or labels change. No paid API, free-text collection, external transmission of form data, or health profile.
- General reading links: [FSSAI labelling compendium](https://www.fssai.gov.in/docs/food-law/regulations/Comp_Labelling_Display_Version_IX_04_12_2026.pdf#page=10) for declared basis, [FDA label guide](https://www.fda.gov/food/nutrition-facts-label/how-understand-and-use-nutrition-facts-label) for the distinction between total and added sugars in the US, and [CDC carb guide](https://www.cdc.gov/diabetes/healthy-eating/carb-counting-manage-blood-sugar.html) for carbohydrate basics. No regulatory, clinical, or personal food-suitability conclusion is drawn from those sources.
- The food log explains recorded fibre with coverage from its own saved portions, not the current comparison slots. It does not retain the original label columns or photos and does not claim to report a day’s intake.
- Verified: 41 unit tests, production build, and Chromium at 390 px through Scan, including all four question cards, source links, removing a label without changing logged history, and no mobile overflow. No deployment or independent accuracy study. Next: make the real-label evaluation reproducible and prepare the review demo.

## 2026-12-10 · Reproducible real-label study kit

- Added a Review I rehearsal and five-package capture runbook, blank case/observation/independent-annotation CSVs, and an explicitly synthetic paired example. Separate the draft app preview from the academic documents; Windows rehearsal and physical packages are pending.
- Standard-library runner rejects duplicate decisions, product groups crossing splits, missing capture or arm pairs, and mismatched frozen inputs. Reports by split and by clear/crop condition with numerators, denominators, paired outcomes, unknowns and errors, plus evidence/portion coverage and optional correction/time summaries. It scores recorded decisions; it does not run OCR, certify ground truth, or estimate clinical outcomes.
- Verified: six runner tests, template preview and synthetic example, the existing 17-case gate regression, 41 app unit tests and production build. There were no app UI changes for this run. Nothing deployed or submitted.
- Handoff: the comparison, session log, guided assistant and evaluation materials are available in the draft PR. Start by collecting the five actual packs and running the reviewed manual workflow before making any real-photo claim.
