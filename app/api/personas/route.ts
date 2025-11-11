import { NextResponse } from "next/server"
import { getDb } from "@/lib/db"
import { personas } from "@/db/schema"
import { eq, sql } from "drizzle-orm"

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const userId = searchParams.get("userId")

    const db = getDb()

    if (userId) {
      // Get persona for specific user
      const result = await db
        .select()
        .from(personas)
        .where(eq(personas.userId, userId))
        .orderBy(sql`${personas.assignedAt} DESC`)

      return NextResponse.json(result)
    }

    // Get persona distribution statistics
    const distribution = await db
      .select({
        personaType: personas.personaType,
        count: sql<number>`count(*)`,
      })
      .from(personas)
      .where(eq(personas.active, true))
      .groupBy(personas.personaType)

    return NextResponse.json(distribution)
  } catch (error) {
    console.error("[v0] Error fetching personas:", error)
    return NextResponse.json({ error: "Failed to fetch personas" }, { status: 500 })
  }
}
