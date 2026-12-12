# NutriGuardAI v4 • private review build

Use Node 24, npm and Python 3.12 with SQLite JSON support. From the repository root run the following commands. No keys, model download, database account or paid service are required.

    npm ci
    npm test
    npm run build
    node scripts/check_money.mjs
    node --import tsx local/seed.ts | python local/test_local.py
    node --import tsx local/seed.ts | python local/server.py seed
    python local/server.py

Visit http://127.0.0.1:4190/personal and select Try guest demo. Compare two items. Ask “Compare apple and banana”, then “Why?”. Open Plan, select Build my week and review the proposed quantities. Use /hostel/week for the independent lunch workflow. The development alternative is npm run dev. It uses the bundled records and needs no Python process. Browser regression commands are in scripts/personal_qa.py. Run scripts/check_week.py against a separate Vite server on 4188.

## Preview deployment

Optional container from repository root, using a clean checkout without environment secrets

    docker build -f local/Dockerfile -t nutriguard-review .
    docker run --rm -p 127.0.0.1:4190:4190 nutriguard-review

This is a loopback preview. No account service, authentication or public write endpoints are included. Production would require review, a hardened static host with history fallback, HTTPS, private staging and separate approval. The optional existing public catalogue config in local/.env.example is unnecessary. Never put provider keys in client variables. Clear old service workers and site storage in a dedicated test profile if a stale bundle loads. This removes local plans. If the port is occupied, stop the earlier server. A missing database causes HTTP 503. Rerun the seed command.

## Data dictionary and recovery

001.sql creates an indexed, disposable read model. Re-seeding replaces records transactionally. release stores the catalogue label and integer version. foods.id is a stable local string, category and name are searchable labels, data is the complete JSON record including source, preparation, review status and example grams. nutrients stores one row per food and key. Each amount is per 100 g edible food. Energy uses kcal, protein, carbohydrate, fibre, sugars and fats use grams. Sodium, potassium, calcium, iron and vitamin C use mg. SQL NULL means unavailable. exclusions stores declared ingredient tags. A missing tag cannot establish safety.

GET /api/foods returns version and foods. Optional exact filters id and category may be combined, e.g. /api/foods?id=apple. No match returns an empty array. Invalid filters return 400, unknown API paths 404. No write method is supported. The personal UI uses the same source compiled into JavaScript and does not call this API. Keep raw records and the lockfile under version control. To restore the public catalogue, stop the server and regenerate the SQLite file from that revision. Compare output with the test script. No profile backup is collected.

The browser holds one optional RecordBook under nutriguard.personal.v4. Its profile includes consent, preferences and price dates. Saved and recent arrays reference catalogue IDs. The week has 28 nullable {id, grams} slots. Shopping quantities, matches and explanations are derived. Chat, tool events and feedback stay in component memory. Opt-in storage is unencrypted. Avoid shared browsers, clear personal data in Profile, and close other tabs before deletion. The scanner, existing shop and group records have separate data boundaries. Opening external references and loading the existing font stylesheet can contact third parties.

## Version history

Phase I handles packaged labels. Draft #3 adds dated forecasts, #4 links lunch comparison with supplies, #5 adds the price constraint. This branch adds personal tools, a separate optional local catalogue and verification. All upstream reviews still apply.
