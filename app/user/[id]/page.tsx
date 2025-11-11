"use client"

import { useEffect, useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { RecommendationCard } from "@/components/recommendation-card"
import { PersonaBadge } from "@/components/persona-badge"
import { ArrowLeft, User, TrendingUp, TrendingDown, DollarSign, CreditCard, Inbox } from "lucide-react"
import Link from "next/link"
import { use } from "react"

export default function UserDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const [user, setUser] = useState<any>(null)
  const [persona, setPersona] = useState<any>(null)
  const [recommendations, setRecommendations] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchUserData()
  }, [id])

  async function fetchUserData() {
    setLoading(true)
    try {
      const [userRes, personaRes, recRes] = await Promise.all([
        fetch(`/api/users?id=${id}`),
        fetch(`/api/personas?userId=${id}`),
        fetch(`/api/recommendations?userId=${id}`),
      ])

      const userData = await userRes.json()
      const personaData = await personaRes.json()
      const recData = await recRes.json()

      setUser(userData)
      setPersona(personaData.find((p: any) => p.active) || null)
      setRecommendations(recData.filter((r: any) => r.recommendation.status === "approved"))
    } catch (error) {
      console.error("[v0] Error fetching user data:", error)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading user data...</p>
        </div>
      </div>
    )
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <p className="text-muted-foreground">User not found</p>
          <Link href="/user">
            <Button className="mt-4">Back to User Selection</Button>
          </Link>
        </div>
      </div>
    )
  }

  const signals = persona ? JSON.parse(persona.signals) : null

  return (
    <div className="min-h-screen bg-background">
      <div className="border-b bg-card">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center gap-4">
            <Link href="/user">
              <Button variant="ghost" size="icon">
                <ArrowLeft className="h-4 w-4" />
              </Button>
            </Link>
            <div className="flex-1">
              <h1 className="text-2xl font-bold">Your Financial Recommendations</h1>
              <p className="text-sm text-muted-foreground">Personalized insights to help you reach your goals</p>
            </div>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 py-8">
        {/* User Profile */}
        <Card className="mb-8">
          <CardHeader>
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-primary/10 rounded-full">
                  <User className="h-6 w-6 text-primary" />
                </div>
                <div>
                  <CardTitle>{user.email}</CardTitle>
                  <CardDescription className="mt-1">
                    {user.age} years old • {user.location}
                  </CardDescription>
                </div>
              </div>
              {persona && <PersonaBadge personaType={persona.personaType} />}
            </div>
          </CardHeader>
          {signals && (
            <CardContent>
              <div className="grid md:grid-cols-4 gap-4">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-muted rounded-lg">
                    <DollarSign className="h-4 w-4 text-muted-foreground" />
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Monthly Income</p>
                    <p className="text-sm font-semibold">${signals.averageMonthlyIncome?.toFixed(0) || "N/A"}</p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div className="p-2 bg-muted rounded-lg">
                    <TrendingDown className="h-4 w-4 text-muted-foreground" />
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Monthly Expenses</p>
                    <p className="text-sm font-semibold">${signals.averageMonthlyExpenses?.toFixed(0) || "N/A"}</p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div className="p-2 bg-muted rounded-lg">
                    <TrendingUp className="h-4 w-4 text-muted-foreground" />
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Savings Rate</p>
                    <p className="text-sm font-semibold">
                      {signals.savingsRate ? `${(signals.savingsRate * 100).toFixed(1)}%` : "N/A"}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div className="p-2 bg-muted rounded-lg">
                    <CreditCard className="h-4 w-4 text-muted-foreground" />
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Credit Utilization</p>
                    <p className="text-sm font-semibold">
                      {signals.creditUtilization ? `${(signals.creditUtilization * 100).toFixed(0)}%` : "N/A"}
                    </p>
                  </div>
                </div>
              </div>
            </CardContent>
          )}
        </Card>

        {/* Recommendations */}
        <div className="mb-6">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-2 bg-primary/10 rounded-lg">
              <Inbox className="h-5 w-5 text-primary" />
            </div>
            <div>
              <h2 className="text-xl font-bold">Your Recommendations</h2>
              <p className="text-sm text-muted-foreground">
                {recommendations.length} personalized {recommendations.length === 1 ? "insight" : "insights"} to improve
                your financial health
              </p>
            </div>
          </div>
        </div>

        {recommendations.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center">
              <Inbox className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">No recommendations yet</h3>
              <p className="text-sm text-muted-foreground mb-4">Check back soon for personalized financial insights</p>
              {!user.consentForRecommendations && (
                <Badge variant="outline" className="bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30">
                  You have not opted in to receive recommendations
                </Badge>
              )}
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-6">
            {recommendations.map((item) => (
              <RecommendationCard key={item.recommendation.id} recommendation={item.recommendation} />
            ))}
          </div>
        )}

        {/* Financial Snapshot */}
        {signals && (
          <Card className="mt-8">
            <CardHeader>
              <CardTitle>Financial Snapshot</CardTitle>
              <CardDescription>Overview of your current financial health</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid md:grid-cols-2 gap-4">
                <div className="p-4 border rounded-lg">
                  <h4 className="text-sm font-semibold mb-2">Emergency Fund</h4>
                  <p className="text-2xl font-bold mb-1">{signals.emergencyFundMonths?.toFixed(1) || "0"} months</p>
                  <p className="text-xs text-muted-foreground">
                    {signals.emergencyFundMonths < 3 ? "Below recommended 3-6 months" : "Good coverage"}
                  </p>
                </div>

                <div className="p-4 border rounded-lg">
                  <h4 className="text-sm font-semibold mb-2">Active Subscriptions</h4>
                  <p className="text-2xl font-bold mb-1">{signals.subscriptionCount || 0}</p>
                  <p className="text-xs text-muted-foreground">
                    {signals.subscriptions?.length > 0
                      ? signals.subscriptions.map((s: any) => s.merchant).join(", ")
                      : "No subscriptions detected"}
                  </p>
                </div>

                {signals.totalDebt !== null && (
                  <div className="p-4 border rounded-lg">
                    <h4 className="text-sm font-semibold mb-2">Credit Card Balance</h4>
                    <p className="text-2xl font-bold mb-1">${signals.totalDebt.toFixed(0)}</p>
                    <p className="text-xs text-muted-foreground">
                      {signals.creditUtilization > 0.7 ? "High utilization - consider paydown" : "Manageable"}
                    </p>
                  </div>
                )}

                {signals.incomeVariability !== null && (
                  <div className="p-4 border rounded-lg">
                    <h4 className="text-sm font-semibold mb-2">Income Stability</h4>
                    <p className="text-2xl font-bold mb-1">
                      {signals.incomeVariability > 0.25 ? "Variable" : "Stable"}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {signals.incomeVariability > 0.25
                        ? "Consider building income buffer"
                        : "Consistent income pattern"}
                    </p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  )
}
