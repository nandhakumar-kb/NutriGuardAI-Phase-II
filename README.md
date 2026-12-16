# Farmeasy: A Plant-to-Plate Decision Support System for Agricultural Supply–Demand Matching

One app extending the Phase I packaged-food scoring project. Search products, review a label, compare equal portions, or use Chef Leaf to plan meals and shop against a weekly budget.

- **Phase I foundation:** packaged-food catalogue, individual product scoring, age-band and four-pillar breakdown, alternatives, and what-if scenarios.
- **Phase II additions:** checked-label comparison, fruit and vegetable nutrient scores, a session food log, pantry-aware weekly shopping and the embedded Chef Leaf assistant.
- **Boundaries:** no medical advice, live pricing, checkout, or active cloud OCR. The Scan a product button opens the separate Phase I scanner; Phase II compares manually entered values. Missing quantities are never treated as confirmed zero.

See the [unified workflow and paper evaluation protocol](docs/UNIFIED-PHASE-II.md) and the [three-minute demo](docs/REVIEW-I-DEMO.md).

## 🧮 How It Works (The Engine)

### The V1 Scoring Framework
The score is calculated via the Master Formula:
`NGS_raw = (0.20 * I) + (0.15 * P) + (0.30 * A)`
`Final Score = NOVA_Scale_Multiplier * NGS_raw + (0.35 * N_capped)`

1. **N (Nutrition):** Evaluates negative nutrients (Sugar, Sodium, Saturated Fats) against positive nutrients (Protein, Fiber).
2. **I (Ingredients):** Rewards whole foods while penalizing refined flours and added sugars.
3. **P (Processing):** Penalizes category-specific processing methods.
4. **A (Additives):** Scans for E-numbers and maps them against health-risk thresholds.

## 📁 Detailed Project Structure

```text
nutriguard/
├── public/                     # High-quality graphical assets, icons, and fonts
├── scripts/                    # Scripts for algorithm evaluation and dataset generation
│   ├── evaluation/             # Test suites for scoring engine validation
│   └── results/                # Output analysis, CSVs, and generated charts
├── src/                        # Main source code directory
│   ├── components/             # Shared, generic UI components
│   │   ├── layout/             # Structural application components
│   │   │   ├── Footer.tsx      # Global footer component
│   │   │   └── Navbar.tsx      # Global navigation bar component
│   │   └── index.ts            # Component exports barrel file
│   │
│   ├── data/                   # Static JSON databases acting as local APIs & fallbacks
│   │   ├── additives.json      # Health-risk mappings for E-numbers and additives
│   │   ├── citations.json      # Reference sources and literature (WHO, ICMR-NIN)
│   │   ├── ingredients.json    # Nutritional details of specific ingredients
│   │   ├── products.json       # 100+ mapped retail products with detailed info
│   │   └── knowledge_base/     # Authoritative medical guidelines (PDFs)
│   │       ├── FSSAI/          # FSSAI Additives and Prohibition Regulations
│   │       │   ├── Food_Additives_Regulations.pdf
│   │       │   └── Prohibition_Regulations.pdf
│   │       ├── ICMR/           # ICMR-NIN 2020 Dietary Guidelines for Indians
│   │       │   └── ICMR.pdf
│   │       └── WHO/            # WHO guidelines on Fat, Sodium, Sugar, and Carbs
│   │           ├── WHO carbohydrate.pdf
│   │           ├── WHO Fat.pdf
│   │           ├── WHO sodium.pdf
│   │           └── WHO sugar.pdf
│   │
│   ├── features/               # Feature-based modular architecture (Domain Logic)
│   │   ├── home/               # Landing page feature
│   │   │   ├── components/     # Home-specific components
│   │   │   │   ├── FeatureCard.tsx
│   │   │   │   ├── Hero.tsx
│   │   │   │   ├── StatsBar.tsx
│   │   │   │   └── index.ts
│   │   │   └── Landing.tsx     # Main Landing Page view
│   │   ├── products/           # Product catalog feature
│   │   │   ├── components/     # Catalog-specific components
│   │   │   │   ├── ProductCard.tsx
│   │   │   │   ├── SearchBar.tsx
│   │   │   │   └── index.ts
│   │   │   └── Products.tsx    # Main Product Catalog view
│   │   └── scan/               # Barcode/Label scanner & AI explainability feature
│   │       ├── components/     # Scan-specific interactive cards
│   │       │   ├── AgeScoreCard.tsx       # Dynamic scoring per age group
│   │       │   ├── AllergenBanner.tsx     # Highlights detected allergens
│   │       │   ├── CompareTable.tsx       # Side-by-side alternative comparison
│   │       │   ├── ComparisonCard.tsx     # Suggests healthier alternatives
│   │       │   ├── ExplainabilityCard.tsx # Gemini AI RAG explanation UI
│   │       │   ├── IngredientChip.tsx     # Color-coded ingredient pill
│   │       │   ├── RecommendationCard.tsx # Dietitian-style verdict
│   │       │   ├── ScoreBreakdown.tsx     # 4-pillar equation visualization
│   │       │   ├── UploadBox.tsx          # Drag-and-drop OCR upload zone
│   │       │   └── index.ts
│   │       └── Scan.tsx        # Main Scanner & Analysis view
│   │
│   ├── pages/                  # Static React Router views
│   │   ├── About.tsx           # About the mission and team
│   │   ├── FAQs.tsx            # Frequently Asked Questions
│   │   ├── HowItWorks.tsx      # Deep dive into the scoring framework
│   │   └── index.ts            
│   │
│   ├── services/               # External API integrations
│   │   ├── geminiService.ts    # Direct Gemini 1.5 Flash SDK integration for OCR & RAG
│   │   └── supabaseClient.ts   # Supabase DB connection and queries
│   │
│   ├── store/                  # Global state management
│   │   └── useAppStore.ts      # Zustand store for app-wide state
│   │
│   ├── types/                  # TypeScript interfaces
│   │   └── index.ts            # Type definitions for products, scores, and APIs
│   │
│   ├── utils/                  # Core algorithmic engine and helper functions
│   │   ├── counterfactual.ts   # Logic for dynamic "What-If" score tweaking
│   │   ├── index.ts            # Utils barrel file
│   │   ├── normalizeNutrient.ts # Unified nutrient extraction and aliasing logic
│   │   ├── scoreCalculator.test.ts # Unit tests for the scoring engine
│   │   └── scoreCalculator.ts  # The primary master formula calculation logic
│   │
│   ├── App.tsx                 # Root React component containing the Router
│   ├── index.css               # Global stylesheet and Tailwind CSS directives
│   └── main.tsx                # Vite entry point
│
├── package.json                # Defines dependencies, scripts, and metadata
└── vite.config.ts              # Vite bundler configuration
```

## Local setup

From the Phase II checkout:

```sh
npm ci
npm test
npm run dev
```

The bundled catalogue and demo need no API key. Never put a private key in a Vite client environment variable. Run `npm run build` to verify the production bundle.
