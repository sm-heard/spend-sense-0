import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Users, BarChart3 } from "lucide-react"

export default function HomePage() {
  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-16">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-12">
            <h1 className="text-4xl font-bold tracking-tight mb-4">SpendSense</h1>
            <p className="text-xl text-muted-foreground">AI-powered financial recommendation system</p>
          </div>

          <div className="grid md:grid-cols-2 gap-6 mb-12">
            <Card>
              <CardHeader>
                <div className="flex items-center gap-3 mb-2">
                  <div className="p-2 bg-primary/10 rounded-lg">
                    <BarChart3 className="h-5 w-5 text-primary" />
                  </div>
                  <CardTitle>Operator Dashboard</CardTitle>
                </div>
                <CardDescription>Review and manage AI-generated recommendations</CardDescription>
              </CardHeader>
              <CardContent>
                <Link href="/dashboard">
                  <Button className="w-full">Open Dashboard</Button>
                </Link>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <div className="flex items-center gap-3 mb-2">
                  <div className="p-2 bg-primary/10 rounded-lg">
                    <Users className="h-5 w-5 text-primary" />
                  </div>
                  <CardTitle>User View</CardTitle>
                </div>
                <CardDescription>See personalized recommendations as an end user</CardDescription>
              </CardHeader>
              <CardContent>
                <Link href="/user">
                  <Button className="w-full bg-transparent" variant="outline">
                    Browse Users
                  </Button>
                </Link>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Setup Instructions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex gap-3">
                <div className="flex-shrink-0 w-8 h-8 bg-primary/10 rounded-full flex items-center justify-center text-sm font-semibold text-primary">
                  1
                </div>
                <div>
                  <h3 className="font-semibold mb-1">Generate Synthetic Data</h3>
                  <p className="text-sm text-muted-foreground">
                    Run the seed script to generate 1000 users with 6 months of realistic transaction data
                  </p>
                  <code className="block mt-2 p-2 bg-muted rounded text-sm">npm run seed</code>
                </div>
              </div>

              <div className="flex gap-3">
                <div className="flex-shrink-0 w-8 h-8 bg-primary/10 rounded-full flex items-center justify-center text-sm font-semibold text-primary">
                  2
                </div>
                <div>
                  <h3 className="font-semibold mb-1">Run Persona Assignment</h3>
                  <p className="text-sm text-muted-foreground">
                    Analyze transactions and assign personas to all users with consent
                  </p>
                  <code className="block mt-2 p-2 bg-muted rounded text-sm">npm run batch</code>
                </div>
              </div>

              <div className="flex gap-3">
                <div className="flex-shrink-0 w-8 h-8 bg-primary/10 rounded-full flex items-center justify-center text-sm font-semibold text-primary">
                  3
                </div>
                <div>
                  <h3 className="font-semibold mb-1">Add OpenAI API Key</h3>
                  <p className="text-sm text-muted-foreground">
                    Set your OpenAI API key as an environment variable for LLM-generated content
                  </p>
                  <code className="block mt-2 p-2 bg-muted rounded text-sm">OPENAI_API_KEY=your_key_here</code>
                </div>
              </div>

              <div className="flex gap-3">
                <div className="flex-shrink-0 w-8 h-8 bg-primary/10 rounded-full flex items-center justify-center text-sm font-semibold text-primary">
                  4
                </div>
                <div>
                  <h3 className="font-semibold mb-1">Generate Recommendations</h3>
                  <p className="text-sm text-muted-foreground">
                    Create personalized recommendations using AI (coming in next task)
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
