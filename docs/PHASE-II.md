# Farmeasy: A Plant-to-Plate Decision Support System for Agricultural Supply–Demand Matching

## Review goal

A shopper should be able to see what the label says, fix a wrong reading, and know when the information is too incomplete to score. Keep the Phase I scoring function and the evaluation dataset unchanged, so differences can be attributed to the input and verification workflow.

## First milestone: a trustworthy demo

- Open **Scan** on a phone. Use a clear label photo with an arbitrary filename, or enter values manually if photo extraction is unavailable. Review the draft before calculating a score.
- Show the same product with a cropped or unreadable label next. Leave the missing values blank. Show why the app will not issue a grade yet rather than guessing or silently using catalog data.
- Open the bundled **Products** catalogue with no integration keys and select two different products. Check that their detail pages open and that sugar citations stay category-appropriate when navigating between a drink and a biscuit in either order.
- In **Scan** save two checked labels, then log a portion from each. Enter optional fibre for only one label and show that the food log marks the known fibre amount as partial and reports 1 of 2 portions with data. Reload to confirm the log is session-only.
- The published Phase I evaluation uses structured product records; it does not establish OCR accuracy, clinical validity, food safety, or dietary suitability for a particular person.

## Next milestones

1. **Server-side photo reading:** Keep AI credentials on the server. Validate uploads, set time and usage limits, strip unnecessary metadata, do not store photos by default, and retain manual entry. Use a small representative holdout set (start with 20 paired photos with consent and permission), independently transcribe it, and report field accuracy, missing-field rate, annotation disagreement and latency separately from score accuracy.
2. **Evidence per field:** Highlight the matching text and label region where available. Preserve original units and serving basis and show any conversion. Label uncertain or missing fields explicitly. Require confirmation for classification signals such as NOVA; do not treat “unreadable” as zero or “no allergens.”
3. **Compare and shop:** Compare two verified records on the same basis; explain the largest measurable tradeoffs. Add a shareable list and verified merchant links only after catalogue checks pass. Disclose affiliate links; no checkout integration in the review MVP.
4. **Optional profiles:** Start with user-chosen preferences and age bands, with clear consent and delete/reset controls. Consider fresh produce separately using cited composition data; the packaged-product score is not automatically valid for produce. Height, weight, and medical conditions are sensitive; any condition-specific guidance needs evidence, privacy review, and clinical review before launch. No diagnosis, treatment or “safe to eat” promises.

## Developer setup

Use Node 24 and run `npm ci`, then `npm run dev`; run `npm test` and `npm run build` before merging. The catalogue and manual entry are intended to run without API keys. Do not copy production `.env`, upload credentials, or deploy the legacy browser-side Gemini integration with a real key. Use test fixtures or manual entry for the review until the server integration is ready.

See [Fresh Produce Fit and the prior-art comparison](PRODUCE-AND-NOVELTY.md) for the implemented produce pilot.
