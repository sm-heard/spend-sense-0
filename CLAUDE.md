# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

SpendSense is an AI-powered financial recommendation system that analyzes transaction data, assigns user personas based on financial behavior patterns, and generates personalized recommendations using GPT-4o-mini. The system includes operator dashboards for human review and user-facing interfaces for viewing recommendations.

## Development Commands

### Essential Commands
- `npm install` or `pnpm install` - Install dependencies (uses pnpm lock file)
- `npm run dev` - Start Next.js development server on http://localhost:3000
- `npm run build` - Build production bundle
- `npm run start` - Start production server
- `npm run lint` - Run Next.js linter

### Data Pipeline Commands (Run in Order)
1. `npm run seed` - Generate 1000 synthetic users with 6 months of transaction history
2. `npm run batch` - Process users, detect signals, assign personas, and generate recommendations
3. `npm run evaluate` - Run evaluation harness and generate metrics reports

### Script Execution
All scripts use `tsx` (TypeScript Execute) for direct `.ts` file execution without compilation.

## Architecture Overview

### Core Data Flow
1. **Data Generation** (`scripts/generate-data.ts`) - Creates synthetic users and transactions
2. **Signal Detection** (`lib/features.ts`) - Analyzes transactions to detect financial patterns
3. **Persona Assignment** (`lib/personas.ts`) - Categorizes users based on detected signals with priority hierarchy
4. **Recommendation Engine** (`lib/recommendations.ts`) - Generates personalized recommendations per persona
5. **AI Content Generation** (`lib/ai-content.ts`) - Uses Vercel AI SDK with GPT-4o-mini for educational content
6. **Guardrails** (`lib/guardrails.ts`) - Enforces consent checks and prevents duplicate recommendations
7. **Evaluation** (`lib/evaluation.ts`) - Calculates coverage, fairness, and explainability metrics

### Persona Priority System
Personas are assigned in strict priority order (highest to lowest):
1. `high-utilization` - Credit utilization >70%
2. `variable-income` - Income CV >0.25
3. `subscription-heavy` - 3+ active subscriptions
4. `low-savings` - Savings rate <5% OR emergency fund <3 months
5. `healthy-finances` - Default when no issues detected

Users match the **first** persona where threshold criteria are met.

### Time Windows for Analysis
- **Short window (30 days)**: Subscription detection, recent spending patterns
- **Long window (180 days)**: Income variability, savings rate, spending volatility

All thresholds are defined in `lib/constants.ts` for easy configuration.

### Database Layer
- Uses **SQLite** with **Drizzle ORM**
- Database singleton pattern in `lib/db.ts` prevents multiple connections
- Schema defined in `db/schema.ts` with 6 tables:
  - `users` - Demographics and consent (includes age, gender, race for fairness analysis)
  - `transactions` - Financial transactions with account balances
  - `personas` - Historical persona assignments with signals JSON
  - `recommendations` - Generated recommendations with status workflow
  - `recommendation_feedback` - User engagement tracking
  - `consent_history` - Audit trail for consent changes

### AI Integration
- Uses Vercel AI SDK (`ai` package) with OpenAI provider
- Model: `gpt-4o-mini` for cost optimization (~$0.50 per 1000 users)
- Rate limiting: 100ms delay between API calls
- Fallback: Template-based content if no API key provided
- Content generation in `lib/ai-content.ts` includes educational explanations and action steps

## Next.js App Router Structure

```
/app
  /api                          # API endpoints
    /users/route.ts             # User listing
    /recommendations/route.ts   # Recommendation CRUD
  /dashboard                    # Operator dashboard
    /page.tsx                   # Review pending recommendations
  /user
    /page.tsx                   # User listing
    /[id]/page.tsx              # Individual user view with recommendations
  page.tsx                      # Landing/home page
  layout.tsx                    # Root layout with theme provider
  globals.css                   # Tailwind styles
```

### Path Aliases
- `@/*` maps to repository root (configured in `tsconfig.json`)
- Example: `import { getDb } from "@/lib/db"`

## Key Implementation Details

### Signal Detection (`lib/features.ts`)
The `detectSignals()` function returns a `FinancialSignals` object containing:
- Credit utilization from most recent credit card transaction
- Subscription count by detecting recurring merchants in 30-day window
- Income variability using coefficient of variation across months
- Savings rate: (income - expenses) / income
- Emergency fund months: checking balance / monthly expenses
- Spending volatility across months

Uses date-fns `subDays()` for time window calculations.

### Persona Assignment (`lib/personas.ts`)
- `assignPersona()` - Detects signals, determines persona, deactivates old personas, creates new active persona
- `getActivePersona()` - Retrieves current active persona for a user
- `batchAssignPersonas()` - Processes all consented users and returns distribution stats

### Recommendation Engine (`lib/recommendations.ts`)
- Generates 1-2 recommendations per persona type
- Each recommendation includes: title, description, educational content, action steps, explainability
- Status workflow: `pending` → `approved`/`rejected` → `sent`
- Prevents duplicates within 30 days for same recommendation type

### Guardrails (`lib/guardrails.ts`)
- `checkConsent()` - Verifies user has opted in
- `checkDuplicateRecommendation()` - Prevents spam within 30-day window
- All recommendation generation must pass guardrail checks

## UI Components

Built with **shadcn/ui** and **Tailwind CSS**:
- `components/recommendation-card.tsx` - Displays recommendation with approve/reject actions
- `components/persona-badge.tsx` - Visual badge for persona types
- `components/ui/*` - shadcn/ui primitives (select, tabs, cards, etc.)
- `components/theme-provider.tsx` - Dark mode support with next-themes

Uses **Recharts** for data visualization in evaluation views.

## Environment Variables

Required in `.env.local`:
```
OPENAI_API_KEY=your_key_here
```

Optional: System works with template fallbacks if API key not provided.

## Testing and Evaluation

The evaluation harness (`scripts/evaluate.ts`) generates:
- `evaluation-report.md` - Human-readable markdown report
- `evaluation-metrics.json` - Machine-readable metrics

Metrics include:
- Coverage rates (overall and by persona)
- Fairness analysis across demographics (age, gender, race, income)
- Explainability samples showing reasoning
- Persona distribution statistics

## Important Conventions

- All IDs use string format with prefixes (e.g., `persona_${userId}_${timestamp}`)
- Timestamps stored as integers in SQLite using Drizzle's `{ mode: "timestamp" }`
- JSON columns stored as text with `{ mode: "json" }` for Drizzle type safety
- Console logs use `[v0]` prefix for batch processing visibility
- Signal data stored as JSON in personas table for auditability

## When Modifying Thresholds

1. Update values in `lib/constants.ts`
2. Re-run `npm run batch` to reprocess all users
3. Re-run `npm run evaluate` to see impact on fairness metrics
4. Changes affect persona assignment immediately via `determinePersona()` logic

## Common Development Workflows

### Adding a New Persona Type
1. Add threshold to `lib/constants.ts`
2. Add detection logic to `detectSignals()` in `lib/features.ts`
3. Add persona check to `determinePersona()` in correct priority order in `lib/features.ts`
4. Add recommendation templates to `lib/recommendations.ts`
5. Update `PERSONA_TYPES` constant with priority and name

### Modifying Recommendation Templates
Recommendations are generated in `lib/recommendations.ts` with persona-specific logic. Each persona has 1-2 recommendation types with configurable templates passed to AI content generation.

### Database Schema Changes
1. Modify `db/schema.ts`
2. Generate migration with `npx drizzle-kit generate`
3. Apply migration (or re-seed for development)
4. Update TypeScript types automatically via Drizzle inference
