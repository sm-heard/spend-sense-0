import { Badge } from "@/components/ui/badge"
import { PERSONA_TYPES } from "@/lib/constants"

interface PersonaBadgeProps {
  personaType: string
  className?: string
}

export function PersonaBadge({ personaType, className }: PersonaBadgeProps) {
  const variants: Record<string, string> = {
    "high-utilization": "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400",
    "variable-income": "bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-400",
    "subscription-heavy": "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400",
    "low-savings": "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400",
    "healthy-finances": "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400",
  }

  const name = PERSONA_TYPES[personaType as keyof typeof PERSONA_TYPES]?.name || personaType

  return (
    <Badge variant="outline" className={`${variants[personaType] || ""} ${className || ""}`}>
      {name}
    </Badge>
  )
}
