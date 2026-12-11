# NutriGuardAI: one app, two phases of development

Phase II is an extension of the original NutriGuard app, not a separate chatbot product. The original routes remain addressable: Home, Products, Scan, Product Detail, About, Method, and FAQs. The Foods view connects fresh produce, the existing packaged-product catalogue, and label review. Chef Leaf is the assistant inside NutriGuardAI and also explains the current weekly plan without asking users to re-enter it.

| Phase I capability | In the unified app |
| --- | --- |
| Search and sort the packaged catalogue | Foods → Packaged foods |
| Product detail and age-band score breakdown | Open a catalogue product |
| Evidence explanations and what-if changes | Product details, with source-linked explanations |
| Scan and compare packages | Scan → enter values from the package, check, then compare |
| Project method, about, help | Existing URLs and footer links |

Phase II adds fresh-produce nutrient comparisons, a session food log, a pantry-and-budget weekly planner, and Chef Leaf. The Phase I browser-key OCR integration is **not activated**; do not put a Gemini secret in a `VITE_*` variable. The in-browser English photo reader can suggest unambiguous nutrient values without uploading the image. Verify the values, units, column basis and ingredients against the package before scoring. Produce scores indicate one nutrient, not an overall or clinical grade. Store prices are manually entered and orders are not submitted.

## Review I demo

From Home, open Plan my week → Load sample basket → Can I spend less? → Apply cheaper option. Stores and prices are fictional. Show the ₹979-to-₹919 result, compare it against ₹950, and show what quantity is already at home. Then open Foods → Packaged foods, choose a product, and use Scan to open the checked-label comparison flow. Return to Plan: the current tab retains the basket until reload.

## Proposed evaluation (not run)

For each dated Coimbatore store quote and household scenario, run the same version of the planner twice with identical recipes, dietary preferences, budget, unit prices, packs, and fees: once ignoring existing pantry quantities, once using them. Score full ingredient coverage and budget feasibility for both against the same quotes, and record basket cost, surplus grams by ingredient (keep pieces separate), and missing quotes. Treat missing quotes as unverified, not free. Predefine basket success as full coverage and total at or below the cap. Publish paired results and disclose convenience sampling; example prices and test fixtures are demonstrations only. Time-to-task and explanation comprehension require a separate consented usability study.

