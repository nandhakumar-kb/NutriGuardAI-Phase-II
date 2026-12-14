# Reviewing the weekly comparison

Start with /hostel/week in a clean browser. The sample is fictional. My local week opens a separate editable record. Existing weeks keep the original scoring rule until the manager switches on the price limit. The limit excludes a candidate before scoring if its raw ingredient cost exceeds the current plate for that day. It does not enforce the target rupees per plate. Costs omit labour, fuel and delivery charges.

For a quick check open Carrot in the sample, change price to 60.84 and compare. The unrestricted proposal costs ₹177.60 more per week. Enable the limit. The current week stays in place. Reload to check persistence. Reset the price to 36 for the standard sample. Review pan discard and plate returns separately at the end.

After npm ci, run npm test and npm run build. With Node 24 run node scripts/check_money.mjs for 1,215 paired scenarios. Expected weekly cost direction counts (less, equal, more) are 1,122 / 9 / 84 with the limit off and 1,122 / 93 / 0 with it on. These are deterministic checks, not field results. The browser procedure in WEEKLY-LUNCH.md also exercises both states of the price limit and reduced motion on desktop.

The interface uses teal for completed steps, amber with text for trade-offs and missing deliveries, and blue for context. Users who prefer reduced motion see immediate changes. No third-party data is sent by the weekly form.
