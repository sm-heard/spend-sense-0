import { NextResponse } from "next/server"
import { getDb } from "@/lib/db"
import { users } from "@/db/schema"
import { eq } from "drizzle-orm"

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const id = searchParams.get("id")

    const db = getDb()

    if (id) {
      // Get specific user
      const result = await db.select().from(users).where(eq(users.id, id)).limit(1)

      return NextResponse.json(result[0] || null)
    }

    // Get all users with consent
    const result = await db.select().from(users).where(eq(users.consentForRecommendations, true)).limit(100)

    return NextResponse.json(result)
  } catch (error) {
    console.error("[v0] Error fetching users:", error)
    return NextResponse.json({ error: "Failed to fetch users" }, { status: 500 })
  }
}
