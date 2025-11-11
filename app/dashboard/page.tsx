"use client"

import { useEffect, useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { RecommendationCard } from "@/components/recommendation-card"
import { PersonaBadge } from "@/components/persona-badge"
import { BarChart3, CheckCircle2, Clock, TrendingUp, Search, ArrowLeft } from "lucide-react"
import Link from "next/link"
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from "recharts"

export default function DashboardPage() {
  const [recommendations, setRecommendations] = useState<any[]>([])
  const [personas, setPersonas] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState("")
  const [selectedRec, setSelectedRec] = useState<any>(null)

  useEffect(() => {
    fetchData()
  }, [])

  async function fetchData() {
    setLoading(true)
    try {
      const [recRes, personaRes] = await Promise.all([fetch("/api/recommendations"), fetch("/api/personas")])

      const recData = await recRes.json()
      const personaData = await personaRes.json()

      setRecommendations(recData)
      setPersonas(personaData)
    } catch (error) {
      console.error("[v0] Error fetching dashboard data:", error)
    } finally {
      setLoading(false)
    }
  }

  async function handleUpdateStatus(id: string, status: string) {
    try {
      await fetch("/api/recommendations", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status, reviewedBy: "Operator" }),
      })
      await fetchData()
      setSelectedRec(null)
    } catch (error) {
      console.error("[v0] Error updating recommendation:", error)
    }
  }

  const pendingRecs = recommendations.filter((r) => r.recommendation.status === "pending")
  const approvedRecs = recommendations.filter((r) => r.recommendation.status === "approved")
  const rejectedRecs = recommendations.filter((r) => r.recommendation.status === "rejected")

  const totalUsers = new Set(recommendations.map((r) => r.recommendation.userId)).size
  const usersWithRecs = totalUsers
  const coverage = totalUsers > 0 ? ((usersWithRecs / totalUsers) * 100).toFixed(1) : "0"

  // Prepare chart data
  const personaChartData = personas.map((p) => ({
    name: p.personaType
      .split("-")
      .map((w: string) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(" "),
    count: p.count,
  }))

  const statusChartData = [
    { name: "Pending", value: pendingRecs.length },
    { name: "Approved", value: approvedRecs.length },
    { name: "Rejected", value: rejectedRecs.length },
  ]

  const COLORS = ["#fb923c", "#22c55e", "#ef4444"]

  const filteredRecs = selectedRec
    ? [selectedRec]
    : recommendations.filter((r) => {
        if (!searchTerm) return true
        const term = searchTerm.toLowerCase()
        return (
          r.recommendation.title.toLowerCase().includes(term) ||
          r.user?.email.toLowerCase().includes(term) ||
          r.persona?.personaType.toLowerCase().includes(term)
        )
      })

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading dashboard...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="border-b bg-card">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Link href="/">
                <Button variant="ghost" size="icon">
                  <ArrowLeft className="h-4 w-4" />
                </Button>
              </Link>
              <div>
                <h1 className="text-2xl font-bold">Operator Dashboard</h1>
                <p className="text-sm text-muted-foreground">Review and manage AI-generated recommendations</p>
              </div>
            </div>
            <Button onClick={fetchData} variant="outline">
              Refresh Data
            </Button>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 py-8">
        {/* Metrics Overview */}
        <div className="grid md:grid-cols-4 gap-6 mb-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Total Recommendations</CardTitle>
              <BarChart3 className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{recommendations.length}</div>
              <p className="text-xs text-muted-foreground mt-1">Across all users</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Pending Review</CardTitle>
              <Clock className="h-4 w-4 text-yellow-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{pendingRecs.length}</div>
              <p className="text-xs text-muted-foreground mt-1">Awaiting approval</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Approved</CardTitle>
              <CheckCircle2 className="h-4 w-4 text-green-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{approvedRecs.length}</div>
              <p className="text-xs text-muted-foreground mt-1">Ready to send</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Coverage</CardTitle>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{coverage}%</div>
              <p className="text-xs text-muted-foreground mt-1">
                {usersWithRecs} of {totalUsers} users
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Charts */}
        <div className="grid md:grid-cols-2 gap-6 mb-8">
          <Card>
            <CardHeader>
              <CardTitle>Persona Distribution</CardTitle>
              <CardDescription>Active personas across user base</CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={personaChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis
                    dataKey="name"
                    tick={{ fill: "hsl(var(--muted-foreground))" }}
                    angle={-45}
                    textAnchor="end"
                    height={100}
                    fontSize={12}
                  />
                  <YAxis tick={{ fill: "hsl(var(--muted-foreground))" }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "hsl(var(--card))",
                      border: "1px solid hsl(var(--border))",
                      borderRadius: "6px",
                    }}
                  />
                  <Bar dataKey="count" fill="hsl(var(--primary))" />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Recommendation Status</CardTitle>
              <CardDescription>Current review pipeline</CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={statusChartData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={(entry) => `${entry.name}: ${entry.value}`}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {statusChartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "hsl(var(--card))",
                      border: "1px solid hsl(var(--border))",
                      borderRadius: "6px",
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </div>

        {/* Recommendations Management */}
        <Card>
          <CardHeader>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <CardTitle>Recommendations</CardTitle>
                <CardDescription>Review and manage AI-generated recommendations</CardDescription>
              </div>
              <div className="relative flex-1 max-w-sm">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search by title, email, or persona..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {selectedRec ? (
              <div className="space-y-4">
                <Button variant="outline" size="sm" onClick={() => setSelectedRec(null)}>
                  <ArrowLeft className="h-4 w-4 mr-2" />
                  Back to List
                </Button>
                <div className="grid md:grid-cols-3 gap-4 mb-4">
                  <Card>
                    <CardHeader className="pb-3">
                      <CardTitle className="text-sm">User</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-sm font-medium">{selectedRec.user?.email}</p>
                      <p className="text-xs text-muted-foreground mt-1">
                        {selectedRec.user?.age} years old • {selectedRec.user?.incomeBracket} income
                      </p>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardHeader className="pb-3">
                      <CardTitle className="text-sm">Persona</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <PersonaBadge personaType={selectedRec.persona?.personaType} />
                      <p className="text-xs text-muted-foreground mt-2">
                        Confidence: {((selectedRec.persona?.confidence || 0) * 100).toFixed(0)}%
                      </p>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardHeader className="pb-3">
                      <CardTitle className="text-sm">Created</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-sm">{new Date(selectedRec.recommendation.createdAt).toLocaleDateString()}</p>
                      <p className="text-xs text-muted-foreground mt-1">
                        {new Date(selectedRec.recommendation.createdAt).toLocaleTimeString()}
                      </p>
                    </CardContent>
                  </Card>
                </div>
                <RecommendationCard
                  recommendation={selectedRec.recommendation}
                  onApprove={(id) => handleUpdateStatus(id, "approved")}
                  onReject={(id) => handleUpdateStatus(id, "rejected")}
                />
              </div>
            ) : (
              <Tabs defaultValue="pending">
                <TabsList className="mb-4">
                  <TabsTrigger value="pending">
                    Pending{" "}
                    <Badge className="ml-2 bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30">
                      {pendingRecs.length}
                    </Badge>
                  </TabsTrigger>
                  <TabsTrigger value="approved">
                    Approved{" "}
                    <Badge className="ml-2 bg-green-100 text-green-800 dark:bg-green-900/30">
                      {approvedRecs.length}
                    </Badge>
                  </TabsTrigger>
                  <TabsTrigger value="all">
                    All <Badge className="ml-2">{recommendations.length}</Badge>
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="pending" className="space-y-4">
                  {pendingRecs.length === 0 ? (
                    <div className="text-center py-12">
                      <CheckCircle2 className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                      <p className="text-muted-foreground">No pending recommendations</p>
                    </div>
                  ) : (
                    <div className="grid gap-4">
                      {pendingRecs.map((item) => (
                        <div
                          key={item.recommendation.id}
                          className="cursor-pointer hover:opacity-80 transition-opacity"
                          onClick={() => setSelectedRec(item)}
                        >
                          <Card className="hover:border-primary transition-colors">
                            <CardHeader className="pb-3">
                              <div className="flex items-start justify-between gap-4">
                                <div className="flex-1 min-w-0">
                                  <div className="flex items-center gap-2 mb-2">
                                    <Badge variant="outline">Priority {item.recommendation.priority}</Badge>
                                    <PersonaBadge personaType={item.persona?.personaType} />
                                  </div>
                                  <CardTitle className="text-base">{item.recommendation.title}</CardTitle>
                                  <CardDescription className="text-sm mt-1">{item.user?.email}</CardDescription>
                                </div>
                              </div>
                            </CardHeader>
                            <CardContent className="pt-0">
                              <div className="flex gap-2">
                                <Button
                                  size="sm"
                                  onClick={(e) => {
                                    e.stopPropagation()
                                    handleUpdateStatus(item.recommendation.id, "approved")
                                  }}
                                  className="flex-1"
                                >
                                  Approve
                                </Button>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={(e) => {
                                    e.stopPropagation()
                                    handleUpdateStatus(item.recommendation.id, "rejected")
                                  }}
                                  className="flex-1"
                                >
                                  Reject
                                </Button>
                              </div>
                            </CardContent>
                          </Card>
                        </div>
                      ))}
                    </div>
                  )}
                </TabsContent>

                <TabsContent value="approved" className="space-y-4">
                  {approvedRecs.length === 0 ? (
                    <div className="text-center py-12">
                      <Clock className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                      <p className="text-muted-foreground">No approved recommendations yet</p>
                    </div>
                  ) : (
                    <div className="grid gap-4">
                      {approvedRecs.map((item) => (
                        <div
                          key={item.recommendation.id}
                          className="cursor-pointer hover:opacity-80 transition-opacity"
                          onClick={() => setSelectedRec(item)}
                        >
                          <Card className="hover:border-primary transition-colors">
                            <CardHeader className="pb-3">
                              <div className="flex items-start justify-between gap-4">
                                <div className="flex-1 min-w-0">
                                  <div className="flex items-center gap-2 mb-2">
                                    <Badge variant="outline">Priority {item.recommendation.priority}</Badge>
                                    <PersonaBadge personaType={item.persona?.personaType} />
                                  </div>
                                  <CardTitle className="text-base">{item.recommendation.title}</CardTitle>
                                  <CardDescription className="text-sm mt-1">{item.user?.email}</CardDescription>
                                </div>
                              </div>
                            </CardHeader>
                          </Card>
                        </div>
                      ))}
                    </div>
                  )}
                </TabsContent>

                <TabsContent value="all" className="space-y-4">
                  <div className="grid gap-4">
                    {filteredRecs.map((item) => (
                      <div
                        key={item.recommendation.id}
                        className="cursor-pointer hover:opacity-80 transition-opacity"
                        onClick={() => setSelectedRec(item)}
                      >
                        <Card className="hover:border-primary transition-colors">
                          <CardHeader className="pb-3">
                            <div className="flex items-start justify-between gap-4">
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2 mb-2">
                                  <Badge variant="outline">Priority {item.recommendation.priority}</Badge>
                                  <PersonaBadge personaType={item.persona?.personaType} />
                                  <Badge
                                    className={
                                      item.recommendation.status === "pending"
                                        ? "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30"
                                        : item.recommendation.status === "approved"
                                          ? "bg-green-100 text-green-800 dark:bg-green-900/30"
                                          : "bg-red-100 text-red-800 dark:bg-red-900/30"
                                    }
                                  >
                                    {item.recommendation.status}
                                  </Badge>
                                </div>
                                <CardTitle className="text-base">{item.recommendation.title}</CardTitle>
                                <CardDescription className="text-sm mt-1">{item.user?.email}</CardDescription>
                              </div>
                            </div>
                          </CardHeader>
                        </Card>
                      </div>
                    ))}
                  </div>
                </TabsContent>
              </Tabs>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
