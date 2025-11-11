import { getDb } from "@/lib/db"
import { users, personas, recommendations } from "@/db/schema"
import { eq } from "drizzle-orm"

export interface EvaluationMetrics {
  coverage: {
    totalUsers: number
    usersWithPersonas: number
    usersWithRecommendations: number
    coveragePercentage: number
  }
  personaDistribution: Record<string, { count: number; percentage: number }>
  recommendationsPerPersona: Record<string, { avg: number; min: number; max: number }>
  processing: {
    avgTimePerUser: number
    totalRecommendations: number
  }
  fairness: {
    byDemographic: {
      age: Record<string, { coverage: number; avgRecommendations: number }>
      gender: Record<string, { coverage: number; avgRecommendations: number }>
      race: Record<string, { coverage: number; avgRecommendations: number }>
      incomeBracket: Record<string, { coverage: number; avgRecommendations: number }>
    }
  }
  explainability: {
    sampleRecommendations: Array<{
      userId: string
      personaType: string
      recommendationType: string
      explainability: string
    }>
  }
}

export async function calculateMetrics(): Promise<EvaluationMetrics> {
  const db = getDb()

  console.log("[v0] Calculating evaluation metrics...")

  // Get all users with consent
  const allUsers = await db.select().from(users).where(eq(users.consentForRecommendations, true))

  const totalUsers = allUsers.length

  // Get active personas
  const activePersonas = await db.select().from(personas).where(eq(personas.active, true))

  const usersWithPersonas = new Set(activePersonas.map((p) => p.userId)).size

  // Get all recommendations
  const allRecommendations = await db
    .select({
      recommendation: recommendations,
      persona: personas,
      user: users,
    })
    .from(recommendations)
    .leftJoin(personas, eq(recommendations.personaId, personas.id))
    .leftJoin(users, eq(recommendations.userId, users.id))

  const usersWithRecommendations = new Set(allRecommendations.map((r) => r.recommendation.userId)).size

  // Coverage metrics
  const coveragePercentage = totalUsers > 0 ? (usersWithRecommendations / totalUsers) * 100 : 0

  // Persona distribution
  const personaDistribution: Record<string, { count: number; percentage: number }> = {}
  activePersonas.forEach((persona) => {
    if (!personaDistribution[persona.personaType]) {
      personaDistribution[persona.personaType] = { count: 0, percentage: 0 }
    }
    personaDistribution[persona.personaType].count++
  })

  Object.keys(personaDistribution).forEach((key) => {
    personaDistribution[key].percentage = (personaDistribution[key].count / usersWithPersonas) * 100
  })

  // Recommendations per persona
  const recommendationsPerPersona: Record<string, { avg: number; min: number; max: number }> = {}
  const recsByPersona: Record<string, number[]> = {}

  allRecommendations.forEach((item) => {
    const personaType = item.persona?.personaType
    if (personaType) {
      if (!recsByPersona[personaType]) {
        recsByPersona[personaType] = []
      }
      recsByPersona[personaType].push(1)
    }
  })

  Object.keys(recsByPersona).forEach((personaType) => {
    const counts = recsByPersona[personaType]
    const sum = counts.reduce((a, b) => a + b, 0)
    recommendationsPerPersona[personaType] = {
      avg: sum / counts.length,
      min: Math.min(...counts),
      max: Math.max(...counts),
    }
  })

  // Fairness analysis
  const fairnessByAge: Record<string, { users: any[]; recommendations: any[] }> = {}
  const fairnessByGender: Record<string, { users: any[]; recommendations: any[] }> = {}
  const fairnessByRace: Record<string, { users: any[]; recommendations: any[] }> = {}
  const fairnessByIncome: Record<string, { users: any[]; recommendations: any[] }> = {}

  // Group users by demographics
  allUsers.forEach((user) => {
    const ageGroup = user.age < 30 ? "Under 30" : user.age < 50 ? "30-49" : "50+"

    if (!fairnessByAge[ageGroup]) fairnessByAge[ageGroup] = { users: [], recommendations: [] }
    fairnessByAge[ageGroup].users.push(user)

    if (!fairnessByGender[user.gender]) fairnessByGender[user.gender] = { users: [], recommendations: [] }
    fairnessByGender[user.gender].users.push(user)

    if (!fairnessByRace[user.race]) fairnessByRace[user.race] = { users: [], recommendations: [] }
    fairnessByRace[user.race].users.push(user)

    if (!fairnessByIncome[user.incomeBracket]) fairnessByIncome[user.incomeBracket] = { users: [], recommendations: [] }
    fairnessByIncome[user.incomeBracket].users.push(user)
  })

  // Add recommendations to groups
  allRecommendations.forEach((item) => {
    const user = item.user
    if (!user) return

    const ageGroup = user.age < 30 ? "Under 30" : user.age < 50 ? "30-49" : "50+"
    if (fairnessByAge[ageGroup]) fairnessByAge[ageGroup].recommendations.push(item)
    if (fairnessByGender[user.gender]) fairnessByGender[user.gender].recommendations.push(item)
    if (fairnessByRace[user.race]) fairnessByRace[user.race].recommendations.push(item)
    if (fairnessByIncome[user.incomeBracket]) fairnessByIncome[user.incomeBracket].recommendations.push(item)
  })

  // Calculate fairness metrics
  const calculateFairnessForGroup = (group: Record<string, { users: any[]; recommendations: any[] }>) => {
    const result: Record<string, { coverage: number; avgRecommendations: number }> = {}
    Object.keys(group).forEach((key) => {
      const data = group[key]
      const usersWithRecs = new Set(data.recommendations.map((r) => r.recommendation.userId)).size
      result[key] = {
        coverage: data.users.length > 0 ? (usersWithRecs / data.users.length) * 100 : 0,
        avgRecommendations: usersWithRecs > 0 ? data.recommendations.length / usersWithRecs : 0,
      }
    })
    return result
  }

  // Explainability samples (5 random recommendations)
  const sampleRecommendations = allRecommendations.slice(0, 5).map((item) => ({
    userId: item.recommendation.userId,
    personaType: item.persona?.personaType || "unknown",
    recommendationType: item.recommendation.recommendationType,
    explainability: item.recommendation.explainability,
  }))

  return {
    coverage: {
      totalUsers,
      usersWithPersonas,
      usersWithRecommendations,
      coveragePercentage,
    },
    personaDistribution,
    recommendationsPerPersona,
    processing: {
      avgTimePerUser: 0, // Would need to track timing in production
      totalRecommendations: allRecommendations.length,
    },
    fairness: {
      byDemographic: {
        age: calculateFairnessForGroup(fairnessByAge),
        gender: calculateFairnessForGroup(fairnessByGender),
        race: calculateFairnessForGroup(fairnessByRace),
        incomeBracket: calculateFairnessForGroup(fairnessByIncome),
      },
    },
    explainability: {
      sampleRecommendations,
    },
  }
}

// Generate evaluation report
export function generateReport(metrics: EvaluationMetrics): string {
  let report = "# SpendSense Evaluation Report\n\n"
  report += `Generated: ${new Date().toLocaleString()}\n\n`

  // Coverage
  report += "## Coverage Metrics\n\n"
  report += `- **Total Users with Consent**: ${metrics.coverage.totalUsers}\n`
  report += `- **Users with Personas**: ${metrics.coverage.usersWithPersonas}\n`
  report += `- **Users with Recommendations**: ${metrics.coverage.usersWithRecommendations}\n`
  report += `- **Coverage Percentage**: ${metrics.coverage.coveragePercentage.toFixed(2)}%\n\n`

  // Persona Distribution
  report += "## Persona Distribution\n\n"
  Object.entries(metrics.personaDistribution)
    .sort((a, b) => b[1].count - a[1].count)
    .forEach(([persona, data]) => {
      report += `- **${persona}**: ${data.count} users (${data.percentage.toFixed(1)}%)\n`
    })
  report += "\n"

  // Recommendations per Persona
  report += "## Recommendations per Persona\n\n"
  Object.entries(metrics.recommendationsPerPersona).forEach(([persona, data]) => {
    report += `- **${persona}**: Avg ${data.avg.toFixed(1)}, Min ${data.min}, Max ${data.max}\n`
  })
  report += "\n"

  // Fairness Analysis
  report += "## Fairness Analysis\n\n"

  report += "### By Age Group\n\n"
  Object.entries(metrics.fairness.byDemographic.age).forEach(([group, data]) => {
    report += `- **${group}**: ${data.coverage.toFixed(1)}% coverage, ${data.avgRecommendations.toFixed(2)} avg recommendations\n`
  })
  report += "\n"

  report += "### By Gender\n\n"
  Object.entries(metrics.fairness.byDemographic.gender).forEach(([group, data]) => {
    report += `- **${group}**: ${data.coverage.toFixed(1)}% coverage, ${data.avgRecommendations.toFixed(2)} avg recommendations\n`
  })
  report += "\n"

  report += "### By Race\n\n"
  Object.entries(metrics.fairness.byDemographic.race).forEach(([group, data]) => {
    report += `- **${group}**: ${data.coverage.toFixed(1)}% coverage, ${data.avgRecommendations.toFixed(2)} avg recommendations\n`
  })
  report += "\n"

  report += "### By Income Bracket\n\n"
  Object.entries(metrics.fairness.byDemographic.incomeBracket).forEach(([group, data]) => {
    report += `- **${group}**: ${data.coverage.toFixed(1)}% coverage, ${data.avgRecommendations.toFixed(2)} avg recommendations\n`
  })
  report += "\n"

  // Explainability
  report += "## Explainability Samples\n\n"
  metrics.explainability.sampleRecommendations.forEach((sample, idx) => {
    report += `### Sample ${idx + 1}\n\n`
    report += `- **User ID**: ${sample.userId}\n`
    report += `- **Persona**: ${sample.personaType}\n`
    report += `- **Recommendation Type**: ${sample.recommendationType}\n`
    report += `- **Explanation**: ${sample.explainability}\n\n`
  })

  return report
}
