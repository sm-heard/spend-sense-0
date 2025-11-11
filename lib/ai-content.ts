import { generateText } from "ai"

// Check if OpenAI API key is available
function hasOpenAIKey(): boolean {
  return !!process.env.OPENAI_API_KEY
}

// Generate educational content using LLM (with cost optimization)
export async function generateEducationalContent(params: {
  recommendationType: string
  personaType: string
  userContext: string
  signals: any
}): Promise<{ content: string; explainability: string }> {
  if (!hasOpenAIKey()) {
    // Fallback to template-based content if no API key
    return generateTemplateContent(params)
  }

  try {
    const prompt = `You are a financial advisor creating personalized, actionable advice. Be concise, empathetic, and specific.

User Context:
- Persona: ${params.personaType}
- Recommendation Type: ${params.recommendationType}
- Financial Signals: ${params.userContext}

Generate:
1. A clear, actionable explanation (2-3 sentences) of WHY this recommendation matters for this user
2. The specific BENEFIT they'll get from taking action

Keep it under 150 words total. Be encouraging and specific to their situation.`

    const { text } = await generateText({
      model: "openai/gpt-4o-mini", // Cheapest model
      prompt,
      maxTokens: 200,
      temperature: 0.7,
    })

    // Generate explainability separately to keep it factual
    const explainPrompt = `Given these financial signals: ${params.userContext}

Explain in ONE sentence why the system recommended "${params.recommendationType}" for a user with "${params.personaType}" persona. Be factual and data-driven.`

    const { text: explainability } = await generateText({
      model: "openai/gpt-4o-mini",
      prompt: explainPrompt,
      maxTokens: 50,
      temperature: 0.3,
    })

    return { content: text.trim(), explainability: explainability.trim() }
  } catch (error) {
    console.error("[v0] Error generating AI content:", error)
    return generateTemplateContent(params)
  }
}

// Template-based fallback content
function generateTemplateContent(params: {
  recommendationType: string
  personaType: string
  userContext: string
}): { content: string; explainability: string } {
  const templates: Record<string, { content: string; explainability: string }> = {
    "balance-transfer": {
      content:
        "Consider transferring your high-interest credit card balance to a lower-rate card or consolidation loan. This can significantly reduce the amount you pay in interest each month, allowing more of your payment to go toward the principal balance. Even a few percentage points difference can save you hundreds of dollars over time.",
      explainability: "High credit utilization detected with significant interest charges",
    },
    "debt-paydown-plan": {
      content:
        'Create a structured debt paydown strategy by focusing on your highest-interest debt first while making minimum payments on others. This "avalanche method" minimizes total interest paid. Consider automating extra payments after each paycheck to build momentum and stay consistent.',
      explainability: "Credit card debt above recommended thresholds",
    },
    "subscription-audit": {
      content:
        "Review your recurring subscriptions and identify which ones you actively use. Many people pay for services they rarely access. Canceling just 2-3 unused subscriptions can free up $30-100 per month for savings or debt paydown without impacting your lifestyle.",
      explainability: "Multiple recurring subscriptions detected in transaction history",
    },
    "emergency-fund": {
      content:
        "Build an emergency fund covering 3-6 months of essential expenses. Start small by automatically transferring $50-100 per paycheck to a separate high-yield savings account. This financial cushion protects you from unexpected expenses and reduces reliance on credit cards during emergencies.",
      explainability: "Emergency fund below recommended 3-month coverage",
    },
    "income-smoothing": {
      content:
        "Create a baseline budget based on your lowest expected monthly income. During higher-income months, set aside the excess in a separate account to supplement leaner months. This approach smooths out income volatility and reduces financial stress.",
      explainability: "High income variability detected over analysis period",
    },
    "savings-automation": {
      content:
        'Set up automatic transfers to savings immediately after receiving income. By automating savings, you "pay yourself first" before discretionary spending can reduce available funds. Even starting with 5-10% of income builds significant savings over time.',
      explainability: "Low savings rate identified in spending patterns",
    },
  }

  return (
    templates[params.recommendationType] || {
      content: "Review your financial situation and consider consulting with a financial advisor.",
      explainability: "Based on overall financial profile analysis",
    }
  )
}
