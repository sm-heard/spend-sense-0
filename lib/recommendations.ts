import { getDb } from "@/lib/db"
import { users, personas, recommendations } from "@/db/schema"
import { eq, and } from "drizzle-orm"
import { generateEducationalContent } from "@/lib/ai-content"

interface RecommendationTemplate {
  type: string
  title: string
  description: string
  priority: number
  potentialImpact: string
  actionSteps: string[]
}

// Recommendation templates for each persona
const RECOMMENDATION_TEMPLATES: Record<string, RecommendationTemplate[]> = {
  "high-utilization": [
    {
      type: "balance-transfer",
      title: "Consider a Balance Transfer",
      description: "Transfer high-interest debt to a lower-rate card",
      priority: 1,
      potentialImpact: "Could save $500-2000/year in interest",
      actionSteps: [
        "Research balance transfer cards with 0% intro APR",
        "Calculate potential savings vs. transfer fees",
        "Apply for a card that fits your credit profile",
        "Transfer balance and create paydown plan",
      ],
    },
    {
      type: "debt-paydown-plan",
      title: "Create a Debt Paydown Strategy",
      description: "Structured plan to reduce credit card balances",
      priority: 2,
      potentialImpact: "Reduce debt by 20-30% within 12 months",
      actionSteps: [
        "List all debts with balances and interest rates",
        "Choose avalanche (high interest first) or snowball (small balance first) method",
        "Allocate extra payments to priority debt",
        "Track progress monthly",
      ],
    },
  ],
  "variable-income": [
    {
      type: "income-smoothing",
      title: "Implement Income Smoothing",
      description: "Create a buffer account for irregular income",
      priority: 1,
      potentialImpact: "Eliminate financial stress during low-income months",
      actionSteps: [
        "Calculate your average monthly income over 6 months",
        'Open a separate "income smoothing" account',
        "Deposit excess during high-income months",
        "Withdraw to meet baseline expenses during low months",
      ],
    },
    {
      type: "emergency-fund",
      title: "Build an Emergency Fund",
      description: "Create financial cushion for income volatility",
      priority: 2,
      potentialImpact: "Reduce reliance on credit cards by 50%+",
      actionSteps: [
        "Set initial goal of $1000 emergency fund",
        "Automate $50-100 monthly transfers to savings",
        "Gradually increase to 3-6 months expenses",
        "Keep funds in high-yield savings account",
      ],
    },
  ],
  "subscription-heavy": [
    {
      type: "subscription-audit",
      title: "Audit Your Subscriptions",
      description: "Review and eliminate unused recurring charges",
      priority: 1,
      potentialImpact: "Save $50-200/month on unused services",
      actionSteps: [
        "List all recurring subscriptions and their costs",
        "Mark which you actively use (used in past 30 days)",
        "Cancel or downgrade unused subscriptions",
        "Set calendar reminder to review quarterly",
      ],
    },
    {
      type: "savings-automation",
      title: "Automate Savings from Freed-Up Funds",
      description: "Redirect subscription savings to financial goals",
      priority: 2,
      potentialImpact: "Build $600-2400/year in savings automatically",
      actionSteps: [
        "Calculate monthly savings from canceled subscriptions",
        "Set up automatic transfer to savings account",
        "Allocate 50% to emergency fund, 50% to goals",
        "Review and adjust quarterly",
      ],
    },
  ],
  "low-savings": [
    {
      type: "savings-automation",
      title: "Start Automatic Savings",
      description: "Pay yourself first with automated transfers",
      priority: 1,
      potentialImpact: "Build $1000-3000 emergency fund within 12 months",
      actionSteps: [
        "Start with 5% of each paycheck to savings",
        "Set up automatic transfer on payday",
        "Increase by 1% every 3 months",
        "Keep savings in separate account to avoid spending",
      ],
    },
    {
      type: "emergency-fund",
      title: "Establish Emergency Fund Goal",
      description: "Build financial cushion for unexpected expenses",
      priority: 2,
      potentialImpact: "Eliminate need for high-interest debt in emergencies",
      actionSteps: [
        "Calculate 3 months of essential expenses",
        "Set this as your emergency fund target",
        "Break into quarterly milestones",
        "Celebrate progress to stay motivated",
      ],
    },
  ],
  "healthy-finances": [
    {
      type: "investment-start",
      title: "Consider Starting to Invest",
      description: "Put your strong savings to work for long-term growth",
      priority: 1,
      potentialImpact: "Potential 7-10% annual returns on investments",
      actionSteps: [
        "Research low-cost index funds or ETFs",
        "Open a brokerage or retirement account",
        "Start with 10-15% of savings in diversified portfolio",
        "Consider meeting with financial advisor",
      ],
    },
    {
      type: "financial-goals",
      title: "Set Long-Term Financial Goals",
      description: "Plan for major life milestones and retirement",
      priority: 2,
      potentialImpact: "Clear roadmap for wealth building",
      actionSteps: [
        "Define 5-year and 10-year financial objectives",
        "Calculate required monthly savings for each goal",
        "Open separate accounts for different goals",
        "Review and adjust annually",
      ],
    },
  ],
}

// Guardrail: Check if user has consent
async function checkConsent(userId: string): Promise<boolean> {
  const db = getDb()
  const user = await db.select().from(users).where(eq(users.id, userId)).limit(1)
  return user[0]?.consentForRecommendations || false
}

// Guardrail: Check if recommendation already exists
async function checkDuplicateRecommendation(userId: string, recommendationType: string): Promise<boolean> {
  const db = getDb()
  const existing = await db
    .select()
    .from(recommendations)
    .where(
      and(
        eq(recommendations.userId, userId),
        eq(recommendations.recommendationType, recommendationType),
        eq(recommendations.status, "pending"),
      ),
    )
    .limit(1)

  return existing.length > 0
}

// Generate recommendations for a user based on their persona
export async function generateRecommendations(userId: string): Promise<number> {
  // Guardrail: Check consent
  const hasConsent = await checkConsent(userId)
  if (!hasConsent) {
    console.log(`[v0] User ${userId} has not consented to recommendations`)
    return 0
  }

  const db = getDb()

  // Get active persona
  const persona = await db
    .select()
    .from(personas)
    .where(and(eq(personas.userId, userId), eq(personas.active, true)))
    .limit(1)

  if (!persona[0]) {
    console.log(`[v0] No active persona found for user ${userId}`)
    return 0
  }

  const personaData = persona[0]
  const signals = JSON.parse(personaData.signals as string)

  // Get recommendation templates for this persona
  const templates = RECOMMENDATION_TEMPLATES[personaData.personaType] || []

  let generatedCount = 0

  for (const template of templates) {
    // Guardrail: Check for duplicates
    const isDuplicate = await checkDuplicateRecommendation(userId, template.type)
    if (isDuplicate) {
      console.log(`[v0] Skipping duplicate recommendation ${template.type} for user ${userId}`)
      continue
    }

    // Generate AI content with context
    const userContext = `
      Credit Utilization: ${signals.creditUtilization ? (signals.creditUtilization * 100).toFixed(0) + "%" : "N/A"}
      Monthly Income: $${signals.averageMonthlyIncome?.toFixed(0) || "N/A"}
      Monthly Expenses: $${signals.averageMonthlyExpenses?.toFixed(0) || "N/A"}
      Savings Rate: ${signals.savingsRate ? (signals.savingsRate * 100).toFixed(1) + "%" : "N/A"}
      Emergency Fund: ${signals.emergencyFundMonths?.toFixed(1) || "N/A"} months
      Active Subscriptions: ${signals.subscriptionCount || 0}
      Income Variability: ${signals.incomeVariability?.toFixed(2) || "N/A"}
    `

    const { content: educationalContent, explainability } = await generateEducationalContent({
      recommendationType: template.type,
      personaType: personaData.personaType,
      userContext,
      signals,
    })

    // Create recommendation
    const recommendationId = `rec_${userId}_${Date.now()}_${generatedCount}`
    await db.insert(recommendations).values({
      id: recommendationId,
      userId,
      personaId: personaData.id,
      recommendationType: template.type,
      title: template.title,
      description: template.description,
      educationalContent,
      actionSteps: JSON.stringify(template.actionSteps),
      priority: template.priority,
      status: "pending",
      potentialImpact: template.potentialImpact,
      explainability,
      createdAt: new Date(),
      reviewedAt: null,
      reviewedBy: null,
      sentAt: null,
    })

    generatedCount++

    // Add small delay to avoid rate limiting
    await new Promise((resolve) => setTimeout(resolve, 100))
  }

  return generatedCount
}

// Batch generate recommendations for all users with personas
export async function batchGenerateRecommendations(): Promise<{
  processed: number
  generated: number
  skipped: number
  errors: number
}> {
  const db = getDb()

  // Get all users with active personas
  const activePersonas = await db.select().from(personas).where(eq(personas.active, true))

  console.log(`[v0] Generating recommendations for ${activePersonas.length} users...`)

  let processed = 0
  let generated = 0
  let skipped = 0
  let errors = 0

  for (const persona of activePersonas) {
    try {
      const count = await generateRecommendations(persona.userId)
      generated += count
      if (count === 0) skipped++
      processed++

      if (processed % 50 === 0) {
        console.log(`[v0] Processed ${processed}/${activePersonas.length} users...`)
      }
    } catch (error) {
      console.error(`[v0] Error generating recommendations for user ${persona.userId}:`, error)
      errors++
    }
  }

  return { processed, generated, skipped, errors }
}
