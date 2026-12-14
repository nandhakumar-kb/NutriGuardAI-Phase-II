# Weekly hostel lunch review

Open /hostel → Compare weekly lunches. The separate daily workspace retains its dated forecast and archive. No weekly entry rewrites a daily forecast. The weekly headcount is a manager decision applied to seven lunches. No farm orders or student records are transmitted.

## Reproduce the example

In a clean browser select the fictional sample. For 100 diners, enter 40 plates per batch and three batches per day. Keep 90 g rice and 40 g dal fixed. Use 80 g beans on Mon/Wed/Fri/Sun and 80 g carrot otherwise. Price/kg, yield %, stock kg, kcal, protein and fibre per 100 raw edible grams are fictional.

|Crop|₹/kg|Yield %|Stock kg|kcal|Protein g|Fibre g|
|---|---:|---:|---:|---:|---:|---:|
|Rice|50|100|10|360|7|1|
|Dal|110|100|3|340|24|11|
|Beans|60|80|2|30|2|3|
|Carrot|36|90|4|40|1|3|

Each candidate replaces one complete portion with an absent crop of the same approved group. Fixed crops stay. Score each plate with 40 × min(1,12/cost) + 30 × min(1,protein/18) + 30 × min(1,fibre/8). Free plates earn 40 cost points. The three targets are editable. Higher scores win, then lower costs. Weekly fit averages daily scores. No clinical interpretation or Phase I scoring. This greedy rule can repeat a dish and reduce protein. A manager must review variety, allergies and suitability.

Example weekly ingredient cost falls from ₹9,590 to ₹8,470 for 700 plates. The change is 400 × (₹3.20 − ₹6.00). Protein falls from 17.157 to 16.700 g per plate. These are computed scenarios, not measured effects. Choose either menu. Locking keeps the selected grams separate from service counts.

## Reconcile and review

Total gross kg = sum(daily raw edible g × diners) / (1000 × yield fraction). For the proposed carrots this gives 62.222… kg. Deduct 4 kg on hand. The planner rounds purchase need up to 58.223 kg for display. Compare receipts and bookings separately against unrounded need. The quote is informational. A 60 kg booking with 55 kg received still leaves 3.223 kg to cover at gram precision. Record all confirmed receipts before opening the kitchen. This assumes one weekly delivery pool, with manual stock checks and one aggregate booking reference per crop.

Prepare two batches of 40 and a final 20. Enter cooked, served, short, edible leftovers and plate returns for every lunch. The sample records 665 served, 0 short and 13.3 kg edible waste, or 20 g per serving. Use the JSON download before resetting. Records are local and editable. No invoices, live procurement, medical advice or evidence of actual waste reduction.

## Verification

Run npm ci, npm test and npm run build. Serve with npm run preview -- --host 127.0.0.1 --port 4188. With Python Playwright and Chromium installed, run python scripts/check_week.py from a temporary output directory using an absolute script path. CHROMIUM optionally selects a browser binary. Tests save screenshots in the working directory. The script checks both viewports, a fresh local entry, sample export, missing values, receipt gate, daily snapshot, route loading and scanner URL using a stub. It does not test the external scanning service.

Local check used the PR #3 source, lockfile, Phase II images and build configuration. Unchanged packaged product images and document archives were not mirrored. Repeat with the full asset tree in CI. No production deployment.
