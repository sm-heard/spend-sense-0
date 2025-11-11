import { NextResponse } from "next/server"
import { getDb } from "@/lib/db"
import { recommendations, users, personas } from "@/db/schema"
import { eq, sql } from "drizzle-orm"

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const userId = searchParams.get("userId")
    const status = searchParams.get("status")

    const db = getDb()

    if (userId) {
      // Get recommendations for specific user
      const query = db
        .select({
          recommendation: recommendations,
          persona: personas,
          user: users,
        })
        .from(recommendations)
        .leftJoin(personas, eq(recommendations.personaId, personas.id))
        .leftJoin(users, eq(recommendations.userId, users.id))
        .where(eq(recommendations.userId, userId))

      const result = await query.orderBy(sql`${recommendations.priority}, ${recommendations.createdAt} DESC`)

      return NextResponse.json(result)
    }

    // Get all recommendations with optional status filter
    let query = db
      .select({
        recommendation: recommendations,
        persona: personas,
        user: users,
      })
      .from(recommendations)
      .leftJoin(personas, eq(recommendations.personaId, personas.id))
      .leftJoin(users, eq(recommendations.userId, users.id))

    if (status) {
      query = query.where(eq(recommendations.status, status))
    }

    const result = await query.orderBy(sql`${recommendations.priority}, ${recommendations.createdAt} DESC`)

    return NextResponse.json(result)
  } catch (error) {
    console.error("[v0] Error fetching recommendations:", error)
    return NextResponse.json({ error: "Failed to fetch recommendations" }, { status: 500 })
  }
}

export async function PATCH(request: Request) {
  try {
    const body = await request.json()
    const { id, status, reviewedBy } = body

    if (!id || !status) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
    }

    const db = getDb()

    await db
      .update(recommendations)
      .set({
        status,
        reviewedAt: status !== "pending" ? new Date() : null,
        reviewedBy: reviewedBy || null,
        sentAt: status === "sent" ? new Date() : null,
      })
      .where(eq(recommendations.id, id))

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("[v0] Error updating recommendation:", error)
    return NextResponse.json({ error: "Failed to update recommendation" }, { status: 500 })
  }
}
