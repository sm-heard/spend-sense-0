import { getDb } from "@/lib/db"
import { recommendations, users } from "@/db/schema"
import { eq } from "drizzle-orm"

// Guardrail: Verify user eligibility for recommendations
export async function checkEligibility(userId: string): Promise<{
  eligible: boolean
  reason?: string
}> {
  const db = getDb()

  // Check if user exists
  const user = await db.select().from(users).where(eq(users.id, userId)).limit(1)

  if (!user[0]) {
    return { eligible: false, reason: "User not found" }
  }

  // Check consent
  if (!user[0].consentForRecommendations) {
    return { eligible: false, reason: "User has not consented to recommendations" }
  }

  return { eligible: true }
}

// Guardrail: Validate recommendation before sending
export function validateRecommendation(recommendation: any): {
  valid: boolean
  issues: string[]
} {
  const issues: string[] = []

  // Check required fields
  if (!recommendation.title || recommendation.title.trim().length === 0) {
    issues.push("Missing title")
  }

  if (!recommendation.description || recommendation.description.trim().length === 0) {
    issues.push("Missing description")
  }

  if (!recommendation.educationalContent || recommendation.educationalContent.trim().length === 0) {
    issues.push("Missing educational content")
  }

  // Check content quality
  if (recommendation.educationalContent && recommendation.educationalContent.length < 50) {
    issues.push("Educational content too short (minimum 50 characters)")
  }

  if (recommendation.educationalContent && recommendation.educationalContent.length > 2000) {
    issues.push("Educational content too long (maximum 2000 characters)")
  }

  // Check action steps
  try {
    const steps = JSON.parse(recommendation.actionSteps)
    if (!Array.isArray(steps) || steps.length === 0) {
      issues.push("Action steps must be a non-empty array")
    }
  } catch {
    issues.push("Invalid action steps format")
  }

  return {
    valid: issues.length === 0,
    issues,
  }
}

// Get recommendations pending review
export async function getPendingRecommendations() {
  const db = getDb()
  return await db
    .select()
    .from(recommendations)
    .where(eq(recommendations.status, "pending"))
    .orderBy(recommendations.createdAt)
}
