import { calculateMetrics, generateReport } from "@/lib/evaluation"
import { closeDb } from "@/lib/db"
import fs from "fs"
import path from "path"

async function runEvaluation() {
  console.log("[v0] Starting evaluation harness...\n")

  const startTime = Date.now()
  const metrics = await calculateMetrics()
  const endTime = Date.now()

  console.log("\n[v0] Evaluation complete!")
  console.log(`[v0] Time taken: ${((endTime - startTime) / 1000).toFixed(2)}s\n`)

  // Print key metrics
  console.log("[v0] Key Metrics:")
  console.log(`  Coverage: ${metrics.coverage.coveragePercentage.toFixed(2)}%`)
  console.log(`  Total Recommendations: ${metrics.processing.totalRecommendations}`)
  console.log(`  Users with Personas: ${metrics.coverage.usersWithPersonas}`)
  console.log(`  Users with Recommendations: ${metrics.coverage.usersWithRecommendations}\n`)

  console.log("[v0] Persona Distribution:")
  Object.entries(metrics.personaDistribution)
    .sort((a, b) => b[1].count - a[1].count)
    .forEach(([persona, data]) => {
      console.log(`  ${persona}: ${data.count} (${data.percentage.toFixed(1)}%)`)
    })

  console.log("\n[v0] Fairness Check (Coverage by Demographics):")
  console.log("  Age Groups:")
  Object.entries(metrics.fairness.byDemographic.age).forEach(([group, data]) => {
    console.log(`    ${group}: ${data.coverage.toFixed(1)}%`)
  })

  console.log("  Gender:")
  Object.entries(metrics.fairness.byDemographic.gender).forEach(([group, data]) => {
    console.log(`    ${group}: ${data.coverage.toFixed(1)}%`)
  })

  console.log("  Income Bracket:")
  Object.entries(metrics.fairness.byDemographic.incomeBracket).forEach(([group, data]) => {
    console.log(`    ${group}: ${data.coverage.toFixed(1)}%`)
  })

  // Generate markdown report
  const report = generateReport(metrics)
  const reportPath = path.join(process.cwd(), "evaluation-report.md")
  fs.writeFileSync(reportPath, report)
  console.log(`\n[v0] Full report saved to: ${reportPath}`)

  // Generate JSON for programmatic access
  const jsonPath = path.join(process.cwd(), "evaluation-metrics.json")
  fs.writeFileSync(jsonPath, JSON.stringify(metrics, null, 2))
  console.log(`[v0] JSON metrics saved to: ${jsonPath}`)

  closeDb()
}

runEvaluation().catch(console.error)
