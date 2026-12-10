# NutriGuardAI Phase II — label evidence benchmark

## Run the development check

From the repository root with Node 24:

    node scripts/benchmark_label_review.mts

No dependency installation, network call, API key, or package photos are required. Each authored synthetic case tests the production scoring-input and comparison gates. Incorrect acceptance, refusal, or expected calculation exits non-zero.

| Gate | Eligible accepted (of 5) | Ineligible accepted (of 12) |
| --- | ---: | ---: |
| Always-forward counterfactual | 5 | 12 |
| Phase II review gate | 5 | 0 |

Nine reference amounts matched their normalization checks. The 17 cases include cropped rows simulated as missing fields, nonempty but explicitly incomplete ingredients, unset ingredient coverage, contradictory sugars and a small rounding difference, unconfirmed input, unsupported volume basis, missing serving mass, an out-of-range value, a qualified sugar declaration, optional missing fibre, and true declared zero. These are deliberately selected development cases, not a representative estimate, a completed study, clinical evidence, or a test of a Phase I executable. Always-forward simply models removal of the eligibility gate. It does not run a score formula or show what Phase I actually did.

## Proposed independent evaluation (not run)

1. Freeze rules and the evaluation manifest before collecting results. Pilot at least 20 distinct products with a clear image and a controlled crop per product; preserve the raw review/holdout assignment by product or barcode so variants of one product never cross partitions. Use photos the team owns and may share, or licensed data with attribution and documented provenance. Record capture conditions, exact crop or missing fields, and declared mass or volume. Have two annotators independently transcribe the full label and mark visible evidence for each variant; adjudicate disagreements without access to app output.
2. Keep ingestion results from the same extraction path fixed across a verified-review arm and a matched no-review/always-forward arm. Reproduce the actual Phase I commit separately if it runs under the same inputs; otherwise report it as unavailable. Do not present a simulated baseline as the historical app. Preserve zero, missing, trace and qualifiers as distinct states. Do not convert mL to grams without independently documented density.
3. Report eligible coverage (eligible cases forwarded / eligible cases), unsupported-forward rate (ineligible cases forwarded / ineligible cases), and erroneous grades separately. Include denominators by clear/cropped condition, cluster or pair by product, and count failures rather than dropping them. For evidence match, check the asserted value, units, basis, and supporting region against the adjudicated source; mark missing regions as unavailable. Measure numeric comparison accuracy for equal grams with a prespecified 0.01 g display tolerance. Keep time-to-correct and correction count separate; collect human timing only with approved consent. Report these as workflow outcomes, not dietary or clinical outcomes.
4. [El-Yaniv and Wiener (JMLR)](https://jmlr.org/papers/v11/el-yaniv10a.html) formalize the trade-off between coverage and error when abstaining. This project uses an explicit review rule and checks coverage separately; it does not claim novelty for abstention. [Open Food Facts' nutrient detection dataset](https://huggingface.co/datasets/openfoodfacts/nutrient-detection-layout) provides token and layout annotations derived partly from precomputed OCR and lists CC BY-SA 3.0 for the dataset/images. Confirm reuse and attribution before incorporating any rows. That dataset is useful for an extraction benchmark but does not replace the product-grouped human review study.

The [real-label study kit](../evaluation/label-study/README.md) provides the capture runbook, blank manifests, labelled synthetic input, and a paired-outcome analysis runner. It does not contain observations from real packages.
