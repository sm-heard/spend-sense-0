import { NextResponse } from "next/server"
import { calculateMetrics } from "@/lib/evaluation"

export async function GET() {
  try {
    const metrics = await calculateMetrics()
    return NextResponse.json(metrics)
  } catch (error) {
    console.error("[v0] Error calculating evaluation metrics:", error)
    return NextResponse.json({ error: "Failed to calculate metrics" }, { status: 500 })
  }
}
