# SpendSense - AI-Powered Financial Recommendation System

A comprehensive financial recommendation engine that analyzes transaction data, assigns user personas, and generates personalized AI-powered recommendations.

## Features

- **Synthetic Data Generation**: Creates 1000 realistic users with 6 months of transaction history
- **Feature Detection**: Analyzes credit utilization, subscriptions, income variability, savings rates, and more
- **Persona Assignment**: Automatically categorizes users into financial personas with priority hierarchy
- **AI-Powered Recommendations**: Generates personalized financial advice using GPT-4o-mini
- **Operator Dashboard**: Professional interface for reviewing and managing recommendations
- **User-Facing Views**: End-user interface showing personalized recommendations
- **Evaluation Harness**: Comprehensive metrics including coverage, fairness analysis, and explainability

## Tech Stack

- **Next.js 16** with App Router and TypeScript
- **SQLite** with Drizzle ORM
- **Vercel AI SDK** with GPT-4o-mini
- **shadcn/ui** components
- **Recharts** for data visualization
- **Tailwind CSS** for styling

## Getting Started

### Prerequisites

- Node.js 18+ installed
- OpenAI API key (for LLM-generated content)

### Installation

1. Clone the repository and install dependencies:

\`\`\`bash
npm install
\`\`\`

2. Set up your OpenAI API key as an environment variable:

\`\`\`bash
export OPENAI_API_KEY=your_key_here
\`\`\`

Or add it to your `.env.local` file:

\`\`\`
OPENAI_API_KEY=your_key_here
\`\`\`

### Running the System

#### Step 1: Generate Synthetic Data

Create 1000 users with realistic transaction patterns:

\`\`\`bash
npm run seed
\`\`\`

This generates:
- 1000 users with demographics (age, income, location, gender, race)
- 6 months of transaction history per user
- Realistic spending patterns (rent on 1st, weekday coffee, subscriptions, etc.)
- Different financial archetypes (high utilization, variable income, etc.)

#### Step 2: Run Batch Processing

Analyze users and generate recommendations:

\`\`\`bash
npm run batch
\`\`\`

This will:
- Detect financial signals for all consented users
- Assign personas based on priority hierarchy
- Generate personalized recommendations using AI
- Display persona distribution and processing statistics

#### Step 3: View Evaluation Metrics

Run the evaluation harness:

\`\`\`bash
npm run evaluate
\`\`\`

This generates:
- Coverage metrics (% of users receiving recommendations)
- Persona distribution statistics
- Fairness analysis across demographics (age, gender, race, income)
- Explainability samples
- Markdown report (`evaluation-report.md`)
- JSON metrics file (`evaluation-metrics.json`)

#### Step 4: Start the Development Server

\`\`\`bash
npm run dev
\`\`\`

Open [http://localhost:3000](http://localhost:3000) to access:
- **Operator Dashboard**: Review and approve/reject recommendations
- **User View**: Browse users and see their personalized recommendations

## System Architecture

### Persona Types (Priority Order)

1. **High Utilization** - Credit card debt management (>70% utilization)
2. **Variable Income** - Income volatility management (CV > 0.25)
3. **Subscription Heavy** - Subscription optimization (3+ subscriptions)
4. **Low Savings** - Emergency fund building (<5% savings rate)
5. **Healthy Finances** - Positive reinforcement (good financial health)

### Recommendation Flow

1. **Signal Detection** - Analyze transactions over 30-day and 180-day windows
2. **Persona Assignment** - Match user to highest-priority persona based on signals
3. **Recommendation Generation** - Create 1-2 recommendations per persona with AI-generated content
4. **Guardrails** - Verify consent, check for duplicates, validate content quality
5. **Operator Review** - Human review and approval before sending
6. **User Delivery** - Display approved recommendations in user interface

### Configurable Thresholds

All persona detection thresholds are configurable in `lib/constants.ts`:

- High credit utilization: 70%
- Low savings rate: 5%
- Subscription count: 3+
- Variable income CV: 0.25
- Emergency fund months: 3
- Spending volatility CV: 0.3

### Time Windows

- **Short window**: 30 days (for recent patterns like subscriptions)
- **Long window**: 180 days (for income trends and long-term analysis)

## Cost Optimization

The system uses GPT-4o-mini ($0.15/1M input tokens) and includes:
- Template-based fallbacks if no API key is provided
- 100ms delay between API calls to avoid rate limiting
- Concise prompts optimized for minimal token usage
- Estimated cost: ~$0.50 for 1000 users

## Evaluation Metrics

### Coverage
- Percentage of users receiving recommendations
- Users with assigned personas
- Users with generated recommendations

### Fairness
- Coverage by age group (Under 30, 30-49, 50+)
- Coverage by gender
- Coverage by race
- Coverage by income bracket

### Explainability
- Every recommendation includes "why" explanation
- Sample recommendations with full context
- Transparent signal-based reasoning

## Development

### Project Structure

\`\`\`
/app
  /api                  # API routes
  /dashboard            # Operator dashboard
  /user                 # User-facing views
/lib
  /db.ts                # Database singleton
  /features.ts          # Signal detection
  /personas.ts          # Persona assignment
  /recommendations.ts   # Recommendation engine
  /ai-content.ts        # LLM integration
  /guardrails.ts        # Consent & validation
  /evaluation.ts        # Metrics calculation
  /constants.ts         # Configurable thresholds
/db
  /schema.ts            # Drizzle schema
/scripts
  /generate-data.ts     # Synthetic data generator
  /run-batch.ts         # Batch processing
  /evaluate.ts          # Evaluation harness
/components
  /recommendation-card.tsx
  /persona-badge.tsx
\`\`\`

### Database Schema

- **users** - User demographics and consent
- **transactions** - Financial transactions
- **personas** - User persona assignments (historical)
- **recommendations** - Generated recommendations
- **recommendation_feedback** - User engagement tracking
- **consent_history** - Audit trail

## License

MIT
