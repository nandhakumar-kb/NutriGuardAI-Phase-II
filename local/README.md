# NutriGuardAI v6 • private review build

Use Node 24, npm and Python 3.12 with SQLite JSON support. From the repository root run the following commands. No keys, model download, database account or paid service are required.

    npm ci
    npm test
    npm run build
    python local/test_chain.py
    node --import tsx scripts/meal-study.mjs
    node scripts/check_money.mjs
    node --import tsx local/seed.ts | python local/test_local.py
    node --import tsx local/seed.ts | python local/server.py seed
    python local/server.py

Start with [the plant-to-plate guide](../docs/PLANT-TO-PLATE.md) for /chain.

Visit http://127.0.0.1:4190/personal and select Try guest demo. Compare two items. Ask “Compare apple and banana”, then “Why?”. Open Plan, select Build my week and review the proposed quantities. Use /hostel/week for the independent lunch workflow. The development alternative is npm run dev. It uses the bundled records and needs no Python process. Browser regression commands are in scripts/personal_qa.py. Run scripts/check_week.py against a separate Vite server on 4188.

## Preview deployment

Optional container from repository root, using a clean checkout without environment secrets

    docker build -f local/Dockerfile -t nutriguard-review .
    docker run --rm -v nutriguard-rooms:/data -p 127.0.0.1:4190:4190 nutriguard-review

This is a loopback preview. Optional local team accounts and operational records are in a separate SQLite database. Initialize the first manager on a trusted machine before anyone else has access. Keep this preview on loopback. Production would require review, a hardened static host with history fallback, HTTPS, private staging and separate approval. The optional existing public catalogue config in local/.env.example is unnecessary. Never put provider keys in client variables. Clear old service workers and site storage in a dedicated test profile if a stale bundle loads. This removes local plans. If the port is occupied, stop the earlier server. A missing foods database causes HTTP 503 for catalogue reads. Rerun the seed command.

## Data dictionary and recovery

001.sql creates an indexed, disposable read model. Re-seeding replaces records transactionally. release stores the catalogue label and integer version. foods.id is a stable local string, category and name are searchable labels, data is the complete JSON record including source, preparation, review status and example grams. nutrients stores one row per food and key. Each amount is per 100 g edible food. Energy uses kcal, protein, carbohydrate, fibre, sugars and fats use grams. Sodium, potassium, calcium, iron and vitamin C use mg. SQL NULL means unavailable. exclusions stores declared ingredient tags. A missing tag cannot establish safety.

GET /api/foods returns version and foods. Optional exact filters id and category may be combined, e.g. /api/foods?id=apple. No match returns an empty array. Invalid filters return 400, unknown API paths 404. The foods endpoint is read-only. The personal UI uses the same source compiled into JavaScript and does not call this API. Keep raw records and the lockfile under version control. To restore the public catalogue, stop the server and regenerate the SQLite file from that revision. Compare output with the test script. No profile backup is collected.

The browser holds one optional RecordBook under nutriguard.personal.v5. Its profile includes consent, preferences and price dates. Saved and recent arrays reference catalogue IDs. The week has 28 nullable {id, grams} slots. Shopping quantities, matches and explanations are derived. Chat, tool events and feedback stay in component memory. Session-only is the default. Opt-in saving uses AES-256-GCM with a fresh nonce per write. PBKDF2-SHA256 uses a random 16-byte salt, 600,000 iterations and a user passphrase (minimum 12 characters). The key is non-exportable and held in memory. There is no recovery. An earlier plaintext v4 record is flagged for optional explicit deletion and never imported. The vault is limited to this personal module. It cannot protect an unlocked browser from another person or code already running in it. Avoid shared browsers, clear personal data in Profile, and close other tabs before deletion. The scanner, existing shop and group records have separate data boundaries. Google font requests have been removed. External links and opt-in browser voice recognition may contact third parties. Typed search needs neither.

## Version history

Phase I handles packaged labels. Draft #3 adds dated forecasts, #4 links lunch comparison with supplies, #5 adds the price constraint. Draft #6 added the personal workspace. Draft #7 added regional records, bilingual follow-ups, encrypted opt-in memory and offline checks. The current branch adds a shared service workflow. All upstream reviews still apply.

## Food provenance

The 128 Indian records represent 63 dishes. Adapted from S. Verma, [Katori Indian food nutrition dataset](https://getkatori.com/data), version 2026.11.17, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Git blob 4f111ac863f4b0777134a34a507880e989e1449e. Retained per-100 g energy and three macronutrients and source serving mass. Region, meal group, Tamil aliases and diet labels are project annotations. These recipe estimates vary by preparation. Other nutrients are unknown. Mixed dishes are excluded with any declared allergy. Sixteen individual foods use rounded USDA SR Legacy values checked through published mirrors. This is an educational tool. No output certifies allergy or medical suitability.

## Additional checks

Run python scripts/private_flow.py against the local production server on port 4190 with Python Playwright and Chromium. This tests encrypted persistence, lock, offline reload after installation, cross-tab invalidation and deletion. The idle test uses a simulated clock. Run python scripts/measure_personal.py for raw local rendering observations. Set CHROMIUM to an existing executable if required. The static cache covers the app shell and Phase II images. A first ever visit still needs the server. Close the previous app tabs and reopen when switching builds. The local API and external services are outside the offline claim.
