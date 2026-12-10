# Phase II: fresh produce, preferences, and novelty

## What is implemented
- **Fresh Produce Fit** uses 11 raw-food USDA FoodData Central SR Legacy records, each linked to the matching record and the amount per 100 g edible portion. Fibre and vitamin C values are USDA nutrient IDs 1079 and 1162. The browser does not call USDA when a visitor makes a selection.
- Choose a single goal (fibre or vitamin C), filter fruits and culinary vegetables, and compare two foods at equal selected serving mass. The selection stays in page memory; no accounts, personal health details, profiles synced to a server, or medical advice.
- The readout is `min(100, round(100 × nutrient per 100 g / comparison reference))`. References are editorial display scales (6 g fibre, 100 mg vitamin C), not daily needs, legal nutrition claims, clinical thresholds, or part of the packaged-food formula. Order by raw amount so capped ties remain comparable. Do not extrapolate to cooked or branded variants; a missing amount must not be scored.
- Demo: per 100 g, the pear is ahead for fibre (3.1 g vs 2.4 g); the orange is ahead for vitamin C (53.2 mg vs 4.3 mg). The packaged score is unchanged. The pilot uses generic USDA data, not values measured in India.

## Existing work and project contribution

- [Di Noia, 2014](https://www.cdc.gov/pcd/issues/2014/13_0390.htm) already ranks fruits and vegetables by nutrient density using a different calculation.
- [Food Compass 2.0](https://www.nature.com/articles/s43016-024-01053-3) already scores foods on a common scale.
- [Open Food Facts](https://openfoodfacts.github.io/documentation/docs/Product-Opener/dev/explain-personal-search/) already ranks products by user preferences. Its [Robotoff](https://openfoodfacts.github.io/robotoff/) includes OCR-assisted data collection and human validation.
- [Cronometer](https://support.cronometer.com/hc/en-us/articles/31308427612180-Targets-Profile) already sets profile-based targets using inputs including height and weight.

**Defensible contribution:** NutriGuardAI Phase II combines two separately explained paths. For packaged foods, the user checks mandatory label inputs before using the existing score. For fresh produce, a cited raw-food record supports a goal-specific comparison, without reusing the packaged-food grade. Both paths show what the inputs mean and avoid displaying a score for missing required evidence. This is new relative to Phase I; it is not a global first.

**Research question:** Compared with the Phase I workflow for packaged foods, does required-input review lower the rate of grades shown for incomplete labels, while keeping the time to a verified result reasonable? For the new produce pathway, test whether each display is traceable to the correct source, preparation, units, and serving basis. Propose 20 package/photo pairs (clear and missing-field) and at least 20 produce test cases including matched, mismatched and missing evidence. Record grade coverage on complete inputs, erroneous grades on incomplete inputs, traceability, and time to correct. These are proposed evaluations, not reported results.

Future: expand food coverage with approved sources for Indian varieties. Consult [IFCT's reproduction terms](https://nin.res.in/ebooks/IFCT2017_16122024.pdf#page=3) before copying its data. Neither medical conditions nor height/weight are needed for the goal comparison; condition-specific recommendations would require a separate evidence, consent and clinical review process.
