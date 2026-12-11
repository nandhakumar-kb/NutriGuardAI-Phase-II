# NutriGuardAI Phase II: Review I demo

The review build answers three everyday questions: Can I trust this label? What can I cook? What will I need to buy? It is a demonstration of the software, not a completed field or healthcare study.

## Run without an API key

Use Node 24. From this branch, run `npm ci`, `npm test`, `npm run build`, then `npm run preview`. Open the local address printed by Vite, then choose **Try the guided demo**. Do not add a client-side Gemini key. For a network outage, install dependencies before the review and use the local production preview.

## A three-minute walkthrough

1. **Try the guided demo.** Open complete sample A. Verify the practice panel, then click **Check and save sample**. Switch to cropped A and click **Show why scoring stops**. The full ingredients aren’t visible, so scoring is withheld. This example is fictional, not image recognition. For a physical label, use **Check a label** and keep the package beside you while verifying it.
2. **Compare like for like.** Save complete sample B and compare at 30 g. A prints 3 g of sugar for 30 g; B prints 4 g for 50 g. The equal serving contains 3 g for A and 2.4 g for B, so comparing the printed numbers directly reverses the answer. Log 30 g of each: fibre is partial, because B does not declare it.
3. **Ask in plain English.** In **Assistant**, type “Which has more fibre in 80 g, orange or pear?” The answer uses the app’s sourced raw-produce records. Try an unsupported personal health question to see the assistant decline rather than guess.
4. **Plan the shop.** In **Weekly shop**, click **Load sample basket**. The sample has a ₹950 budget and fictional prices. It subtracts 250 g of pantry rice from the 680 g needed, so one 500 g pack covers the 430 g shortfall. It shows the banana swap and the difference in cost. **Use this option** updates the plan and the basket. Clear the example before collecting real quotes.

## Boundaries to state in the review

- The packaged-product scoring formula was not changed. The contribution being demonstrated is a visible input-evidence check, equal-portion explanation, and transparent shopping decision support. Do not present Phase I comparison as new or call this a global first.
- Sample prices are not retailer data; no live catalogue quote, checkout, or order is sent. Pack sizes, prices, and fees come from the inputs.
- The assistant is local and scoped, not an unrestricted medical chatbot. It does not give diabetes diets, weight targets or treatment recommendations.
- The app’s manual flow works without a photo-reading service. The prepared real-label study is still unrun. The demo makes no claim about real OCR accuracy, clinical benefits, or user-study outcomes.
