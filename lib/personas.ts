import { getDb } from "@/lib/db"
import { users, personas } from "@/db/schema"
import { eq, and } from "drizzle-orm"
import { detectSignals, determinePersona } from "@/lib/features"

export async function assignPersona(userId: string): Promise<string> {
  const db = getDb()

  // Detect financial signals
  const signals = await detectSignals(userId)

  // Determine persona
  const { personaType, confidence, reason } = determinePersona(signals)

  // Deactivate old personas
  await db
    .update(personas)
    .set({ active: false })
    .where(and(eq(personas.userId, userId), eq(personas.active, true)))

  // Create new persona
  const personaId = `persona_${userId}_${Date.now()}`
  await db.insert(personas).values({
    id: personaId,
    userId,
    personaType,
    assignedAt: new Date(),
    signals: JSON.stringify({ ...signals, reason }),
    confidence,
    active: true,
  })

  return personaId
}

// Get active persona for a user
export async function getActivePersona(userId: string) {
  const db = getDb()

  const result = await db
    .select()
    .from(personas)
    .where(and(eq(personas.userId, userId), eq(personas.active, true)))
    .limit(1)

  return result[0] || null
}

// Batch process all users with consent
export async function batchAssignPersonas(): Promise<{
  processed: number
  errors: number
  personaDistribution: Record<string, number>
}> {
  const db = getDb()

  // Get all users with consent
  const usersWithConsent = await db.select().from(users).where(eq(users.consentForRecommendations, true))

  console.log(`[v0] Processing ${usersWithConsent.length} users with consent...`)

  let processed = 0
  let errors = 0
  const personaDistribution: Record<string, number> = {}

  for (const user of usersWithConsent) {
    try {
      const personaId = await assignPersona(user.id)
      const persona = await getActivePersona(user.id)

      if (persona) {
        personaDistribution[persona.personaType] = (personaDistribution[persona.personaType] || 0) + 1
      }

      processed++

      if (processed % 100 === 0) {
        console.log(`[v0] Processed ${processed}/${usersWithConsent.length} users...`)
      }
    } catch (error) {
      console.error(`[v0] Error processing user ${user.id}:`, error)
      errors++
    }
  }

  return { processed, errors, personaDistribution }
}
