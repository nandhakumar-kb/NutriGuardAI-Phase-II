# Plant to plate · review guide

[Build and start the local server](../local/README.md), then open [Supply](http://127.0.0.1:4190/chain). The example is fictional and runs in one tab. Reloading clears it. Static hosting also offers the separate device workspace below. The personal food workspace, the original hostel and farm planners and the separate Phase I scanner keep their own data.

## Browser workspace on Vercel

Open [Supply](https://nutriguardagent.vercel.app/chain) and choose **Use this device**. This opens Lunch1 with blank inputs on first use. Create a distinct named service under **Saved services** for each meal. Reopen the same browser and origin to resume. Use **Trace → Export records** before clearing site data. Unpublished drafts are temporary. Anyone with browser access can inspect or edit these local records. Use aliases, avoid personal information and use a private device. The selector describes an activity, without proving identity. Each role has a single alias. Student responses represent one example student. Enter additional attendance as aggregate counts.

1. Act as student to respond, then manager to publish. The manager’s plan fixes the delivery date and required quantities.
2. Act as farmer to list a crop and quote. Return to manager and open Market to book. Download the order for an offline conversation. Switching to processor allows a separate offer for unreserved stock.
3. Act as driver to dispatch and store to weigh a hostel receipt. Processor receipts are separate. A buyer can report a full payment already made externally. The farmer can acknowledge it after checking. The balance changes only after acknowledgement. There is no payment processor, transfer, authenticated signature or external order submission.
4. Act as cook for batches and waste review. Add student feedback and inspect Trace. Refresh before editing a service changed in another tab.

### Market data

Market → Daily mandi prices offers the [e-NAM dashboard](https://www.enam.gov.in/web/dashboard/live_price), a direct optional [OGD India](https://www.data.gov.in/apis/9ef84268-d588-465a-a308-a864a43d0070) request for up to 100 matching observations, and CSV or JSON import. Queries require your own data.gov.in key and provider support for browser requests. The key travels in the provider URL. Use exported files if that is unsuitable. No key is bundled. A result may be historical. Check variety and grade before saving. The parser expects Commodity, Market, Arrival_Date and Modal_Price in rupees per quintal. It divides by 100 and rejects missing, invalid or future prices. Imported files have user-supplied provenance. A saved observation does not automatically change a recipe price or contract.

## Walk through one lunch

1. **Plan.** Select a day and meal. Enter the Monday date, input date, source, recipe, raw edible grams, availability, costs and nutrient estimates per 100 g. Use a common source description that identifies the underlying records. Add only attendance counts outside recorded votes. The latest vote per alias and service counts. Requests are advisory. Export week saves a JSON snapshot before publication. Drafts stay in the tab and there is no import. Publish one selected service per room.
2. **Market.** Compare dated wholesale observations with local prices on a like-for-like basis. Record a saleable lot, harvest window, asking price, production and freight costs. A quote reserves nothing. Confirm the firm commitment and any top-up separately. Only an order reserves the crop. A processor can quote for the remaining quantity and the grower can accept it. The pack calculator uses estimated output, labour and inputs, packaging, distribution and sales. Its margin assumes every whole pack sells.
3. **Delivery.** A driver records dispatch. The store or quoting processor records accepted and rejected weights. Their sum must match dispatch. A short shipment can leave a gap. Obtain another quote for the gap. Enter zero firm kg to order only a top-up. A buyer records a settlement against the accepted quantity. No external communication or money movement occurs.
4. **Kitchen.** Verify supply. Each ingredient needs enough accepted hostel receipts for the selected date after stock. Processor deliveries cannot cover the hostel. Record individual batches up to the remaining servings and equipment limit.
5. **Review.** Enter actual servings, unfilled requests, pan discard, plate returns, redistribution and the composted subset. Closure stops cooking. Students can rate the meal. The next demand scenario uses served plus unfilled requests. Inspect the projected crop requirement before committing future supply. Opening another service lets a manager reuse that demand as one comparable observation.
6. **Trace.** Expand records or download JSON. References run from a batch to the accepted deliveries and onward through dispatch, order, quote and lot. Existing stock has no lot identity. The links establish service-level associations only. They do not prove which ingredients were on an individual plate.

## Calculation checks

The forecast takes the larger of confirmations and the nonnegative historical median after absences, then adds guests. The planner rounds buffered portions up and blocks an over-capacity service. With 1,040 expected diners and 5% buffer, the example needs 1,092 portions. At 30 g edible tomato and 90% usable yield it requires 36.4 kg before stock. With 16.4 kg on hand, booking 20 kg and receiving 15 kg leaves 5 kg to source.

Cost uses full purchased-equivalent mass at the plan price. Opening stock reduces purchase quantity only. The estimator assumes yield loss before cooking. Each candidate replaces the first ingredient with an approved equal-weight alternative. Only a cheaper candidate that preserves or increases protein and fibre qualifies. Weekly averages weight each plate equally. The optional group score adds up to 40 points for budget compliance and 30 each for protein and fibre coverage, with each ratio capped at 1. Missing goals leave the score unknown. It is separate from packaged food scoring. This calculation does not validate dietary or allergy suitability.

The 28-service example represents 30,576 plates. Its calculated ingredient cost changes from ₹261,941.93 to ₹252,817.66. This is a hypothetical difference of ₹9,124.27 before labour and fuel. The Tuesday lunch keeps its original recipe. In the separate 100 kg delivery case, 63.6 kg remains above that lunch requirement. Four batches of 300, 300, 300 and 192 feed the service. At 1,040 served, 7 kg pan and 6 kg plate discard give 12.5 g per serving. The 52 unserved portions are a count and have no automatic waste conversion.

## Local team and limits

Choose Team sign in, create the first manager, then use Service rooms & team to add aliases. Use separate browser profiles to test roles. Refresh before acting on another user's changes. A stale write is rejected. Only rooms with records appear in the list. The manager publishes, books and logs hostel payments. Students vote and rate. Farmers list and offer lots and approve processor bookings. Processors offer, receive and log processing purchases. Drivers dispatch. Store staff receive for the hostel. Cooks record batches and closure.

The server uses a local SQLite file selected by CHAIN_DB, defaulting to local/workspace.sqlite. Stop the server before copying or restoring the file. Restrict copies to the operator. They contain account verifiers, sessions and unencrypted service records. All signed-in users of this one installation can see the room history. Avoid personal details. Session cookies are HttpOnly, scoped to the local API and expire after eight hours. This test server accepts localhost or 127.0.0.1. Do not expose it as a public service.

Operational checks assume one dispatch, receipt and settlement per order. Agree on the final receipt and payment before recording them. Resolve any pending orders before closure. There is no automatic reconciliation between rooms, provider identity check, payment gateway, live price feed, crop yield model or agronomic advice. The decision tools use explicit rules. Printed numbers and examples are software checks, never measured campus improvements.

## Reproduce

Run the following commands after building. The browser checks require Python Playwright and Chromium. Set CHROMIUM to a custom executable if necessary. AXE_PATH can point to a local axe.min.js. QA_DIR can point to an existing directory for captures. Both scripts start isolated loopback servers.

    python local/test_chain.py
    python scripts/device_flow.py
    python scripts/team_flow.py
    python scripts/chain_flow.py
    node --import tsx scripts/meal-study.mjs
    node scripts/check_money.mjs

The study compares three policies on 1,215 constructed combinations per policy. The original seven-lunch planner can prioritize its score or enforce a daily cost limit. The new paired comparison additionally preserves protein and fibre. See the script for the independent 27-case perturbation and the full 28-service fixture. No cases represent field observations.
