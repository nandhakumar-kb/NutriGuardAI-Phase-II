# NutriGuardAI Phase II: real-label study kit

**Status: collection protocol and analysis runner ready; no physical photos have been evaluated.** The bundled example is invented. The separate Node regression still checks the actual implementation against 17 deliberately constructed cases.

## 1. Make the Review I demonstration tangible

- Open a **separate checkout of the draft PR head**, not default main or the Phase I checkout. Install dependencies beforehand with Node 24 and npm ci. Build, then open Scan. The app requires no API key for manual entry and the new comparison, log and question buttons.
- Test on the actual Windows review laptop with Wi-Fi off after dependencies are installed. Try one completely readable label, then a crop of the **same physical package** that hides the ingredient tail. In the second case select “No, part or all of the list is missing or unreadable.” Show the withheld grade and comparison. This is user-confirmed verification, not automatic crop detection.
- If photo suggestions are unavailable or the panels sit on different faces, show the photos and type the checked values manually. Verify the result and keep two screenshots as a presentation backup. The academic ZIP contains documentation; it does not contain the running app.
- Open two checked labels at the same grams and show the partial food-log example. Label any mock values as examples. Do not present the demo as an OCR test.

## 2. Capture a five-package pilot

Borrow five packs the team already has: two easy single-view solids, two with panels on opposite faces and one volume-only or ambiguous-basis example. For each physical pack capture a readable nutrition panel and full ingredients panel, then the single view the app can actually accept. Create one controlled crop, recording exactly what it excludes. Record crop and clear cases with the same pack/photo reference IDs. A clear image need not be eligible, e.g. for an unsupported basis.

Use the paired full source photos to adjudicate what the package says. Separately note which evidence was visible in the exact image supplied to both arms. Two transcribers independently record the printed token, amount, unit, basis and visible region; disagreements are resolved independently of app outcomes. Use the blank gold-fields.csv with coded reviewers only. Do not enter emails, medical details or personal photos. Preserve rights/attribution in the capture manifest. Open Food Facts documents separate nutrition and ingredient photos; it is precedent, not a novelty claim: https://openfoodfacts.github.io/openfoodfacts-server/api/tutorial-uploading-photo-to-a-product/

## 3. Freeze the held-out study

Finalize the rubric, measurement fields, product grouping, exclusions, outcomes and matching rules after the pilot. Use at least 20 distinct held-out product groups; link pack versions and barcode variants of one product to the same product group so they never cross splits. Keep a clear/crop pair for each physical pack. Do not promote pilot labels to the holdout. Freeze gold eligibility before looking at predictions; record whether a volume-only or cropped case should be explicitly withheld.

For each case, freeze one input bundle containing supplied image IDs and bytes/digests, extractor version/configuration and the raw extraction/transcription seed used by both arms. Hash the frozen bundle once (SHA-256) and use that digest for each arm. Same digest does not stand in for the bundle: retain the matching source files and version securely. The current single-photo workflow cannot establish OCR accuracy across two sides. Do not compare a one-photo baseline and a two-photo review arm and attribute the difference to verification.

- **no_review:** Defined matched counterfactual that forwards the frozen input without verification. If it is implemented simply as always-forward, label it accordingly. This is not historical Phase I. Reproduce Phase I separately only if comparable.
- **verified_review:** Record what the Phase II gate actually does after the reviewer checks or corrects the draft. Verification may use only the source-view policy frozen for both arms. Do not show gold annotations to the reviewer.
- Record exactly one decision per arm. A blocked input is withheld; a crash or unusable run is error. Keep those rows, including eligible errors. Do not silently exclude unsupported or inconvenient inputs.

## 4. Record data and run

Copy templates/ into a new private study directory. Keep raw pack photos and licensed inputs separate from the report and do not publish them without permission.

- cases.csv: one clear/crop case per row; physical identity, grouping, view, basis, gold eligibility, reason and evidence record ID fixed before the comparison. Record what was actually supplied, not the entire photo set.
- gold-fields.csv: human adjudication worksheet; original printed string plus parsed value, units and basis if exact, visibility, source region or “unavailable”. The runner does not inspect crops or validate these annotations.
- observations.csv: outcome per arm; evidence_match is yes/no only when an independent assessor can check the prespecified amount, unit, basis and supporting region. Leave it blank if not assessable; this app does not automatically store evidence regions. Provide the same independently computed expected amount in both arms if measuring one named nutrient at a fixed portion mass (record nutrient and portion mass in gold worksheet decision_note). Record only values in grams; no observation means blank, not zero. Report correction counts and timing only when collected under appropriate consent and reviewed separately.

From the repo root, Python 3 standard library only:

    python scripts/evaluate_label_study.py evaluation/label-study/templates --kind template
    python scripts/evaluate_label_study.py evaluation/label-study/synthetic --kind synthetic
    python scripts/evaluate_label_study.py path/to/private/study --kind physical > study-summary.json

The runner audits case/arm pairing, matching input digests, product-disjoint splits, clear/crop pairing, and denominators. It reports eligible coverage, unsupported forwards, evidence assessment coverage and match, portion-display coverage and 0.01 g agreement, paired outcomes by eligibility, and optional correction/timing summaries. Empty denominators are null. The physical flag is operator-declared; it does not certify photos, labels, or analyses. Report denominators and paired/product group design, results by capture condition, failures, and unmeasured outcomes. Use the counts for descriptive reporting; compute any uncertainty intervals separately with a method prespecified for paired product groups. Unsupported forwarding is not automatically a wrong grade. No OCR, personal suitability, or health outcome claim follows from any metric.
