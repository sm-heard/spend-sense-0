"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { CheckCircle2, XCircle, Clock } from "lucide-react"

interface RecommendationCardProps {
  recommendation: any
  onApprove?: (id: string) => void
  onReject?: (id: string) => void
  compact?: boolean
}

export function RecommendationCard({ recommendation, onApprove, onReject, compact = false }: RecommendationCardProps) {
  const statusConfig = {
    pending: { icon: Clock, color: "text-yellow-600", bg: "bg-yellow-100 dark:bg-yellow-900/30" },
    approved: { icon: CheckCircle2, color: "text-green-600", bg: "bg-green-100 dark:bg-green-900/30" },
    rejected: { icon: XCircle, color: "text-red-600", bg: "bg-red-100 dark:bg-red-900/30" },
    sent: { icon: CheckCircle2, color: "text-blue-600", bg: "bg-blue-100 dark:bg-blue-900/30" },
  }

  const config = statusConfig[recommendation.status as keyof typeof statusConfig] || statusConfig.pending
  const StatusIcon = config.icon

  if (compact) {
    return (
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-start justify-between gap-4">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <Badge variant="outline" className="text-xs">
                  Priority {recommendation.priority}
                </Badge>
                <Badge className={`${config.bg} ${config.color} border-0`}>
                  <StatusIcon className="h-3 w-3 mr-1" />
                  {recommendation.status}
                </Badge>
              </div>
              <CardTitle className="text-base">{recommendation.title}</CardTitle>
              <CardDescription className="text-sm mt-1">{recommendation.description}</CardDescription>
            </div>
          </div>
        </CardHeader>
        {recommendation.status === "pending" && (onApprove || onReject) && (
          <CardContent className="pt-0">
            <div className="flex gap-2">
              {onApprove && (
                <Button size="sm" onClick={() => onApprove(recommendation.id)} className="flex-1">
                  Approve
                </Button>
              )}
              {onReject && (
                <Button size="sm" variant="outline" onClick={() => onReject(recommendation.id)} className="flex-1">
                  Reject
                </Button>
              )}
            </div>
          </CardContent>
        )}
      </Card>
    )
  }

  const actionSteps = JSON.parse(recommendation.actionSteps || "[]")

  return (
    <Card>
      <CardHeader>
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-2">
              <Badge variant="outline">Priority {recommendation.priority}</Badge>
              <Badge className={`${config.bg} ${config.color} border-0`}>
                <StatusIcon className="h-3 w-3 mr-1" />
                {recommendation.status}
              </Badge>
            </div>
            <CardTitle>{recommendation.title}</CardTitle>
            <CardDescription className="mt-2">{recommendation.description}</CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div>
          <h4 className="text-sm font-semibold mb-2">Educational Content</h4>
          <p className="text-sm text-muted-foreground leading-relaxed">{recommendation.educationalContent}</p>
        </div>

        <div>
          <h4 className="text-sm font-semibold mb-2">Potential Impact</h4>
          <p className="text-sm text-muted-foreground">{recommendation.potentialImpact}</p>
        </div>

        <div>
          <h4 className="text-sm font-semibold mb-2">Why This Recommendation?</h4>
          <p className="text-sm text-muted-foreground italic">{recommendation.explainability}</p>
        </div>

        <div>
          <h4 className="text-sm font-semibold mb-2">Action Steps</h4>
          <ol className="list-decimal list-inside space-y-1">
            {actionSteps.map((step: string, idx: number) => (
              <li key={idx} className="text-sm text-muted-foreground">
                {step}
              </li>
            ))}
          </ol>
        </div>

        {recommendation.status === "pending" && (onApprove || onReject) && (
          <div className="flex gap-2 pt-2">
            {onApprove && (
              <Button onClick={() => onApprove(recommendation.id)} className="flex-1">
                <CheckCircle2 className="h-4 w-4 mr-2" />
                Approve
              </Button>
            )}
            {onReject && (
              <Button variant="outline" onClick={() => onReject(recommendation.id)} className="flex-1">
                <XCircle className="h-4 w-4 mr-2" />
                Reject
              </Button>
            )}
          </div>
        )}

        {recommendation.reviewedAt && (
          <div className="text-xs text-muted-foreground pt-2 border-t">
            Reviewed on {new Date(recommendation.reviewedAt).toLocaleDateString()}
            {recommendation.reviewedBy && ` by ${recommendation.reviewedBy}`}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
