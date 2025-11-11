import { batchAssignPersonas } from "@/lib/personas"
import { batchGenerateRecommendations } from "@/lib/recommendations"
import { closeDb } from "@/lib/db"

async function runBatch() {
  console.log("[v0] Starting batch processing...\n")
  console.log("[v0] Step 1: Persona Assignment")
  console.log("[v0] ================================\n")

  const startTime = Date.now()
  const personaResults = await batchAssignPersonas()
  const personaEndTime = Date.now()

  console.log("\n[v0] Persona assignment complete!")
  console.log(`[v0] Time taken: ${((personaEndTime - startTime) / 1000).toFixed(2)}s`)
  console.log(`[v0] Users processed: ${personaResults.processed}`)
  console.log(`[v0] Errors: ${personaResults.errors}`)
  console.log("\n[v0] Persona Distribution:")

  Object.entries(personaResults.personaDistribution)
    .sort((a, b) => b[1] - a[1])
    .forEach(([persona, count]) => {
      const percentage = ((count / personaResults.processed) * 100).toFixed(1)
      console.log(`  ${persona}: ${count} (${percentage}%)`)
    })

  console.log("\n[v0] Step 2: Recommendation Generation")
  console.log("[v0] ================================\n")

  const recResults = await batchGenerateRecommendations()
  const endTime = Date.now()

  console.log("\n[v0] Recommendation generation complete!")
  console.log(`[v0] Time taken: ${((endTime - personaEndTime) / 1000).toFixed(2)}s`)
  console.log(`[v0] Users processed: ${recResults.processed}`)
  console.log(`[v0] Recommendations generated: ${recResults.generated}`)
  console.log(`[v0] Users skipped (no consent or duplicates): ${recResults.skipped}`)
  console.log(`[v0] Errors: ${recResults.errors}`)

  console.log(`\n[v0] Total time: ${((endTime - startTime) / 1000).toFixed(2)}s`)

  closeDb()
}

runBatch().catch(console.error)
