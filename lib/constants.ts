// Configurable thresholds for persona detection
export const THRESHOLDS = {
  HIGH_UTILIZATION: 0.7, // 70% credit utilization
  LOW_SAVINGS_RATE: 0.05, // 5% savings rate
  SUBSCRIPTION_COUNT: 3, // 3+ subscriptions
  VARIABLE_INCOME_CV: 0.25, // Coefficient of variation > 0.25
  EMERGENCY_FUND_MONTHS: 3, // Less than 3 months of expenses saved
  SPENDING_VOLATILITY_CV: 0.3, // Coefficient of variation > 0.3
} as const

// Time windows for analysis (in days)
export const TIME_WINDOWS = {
  SHORT: 30, // 30 days
  LONG: 180, // 180 days
} as const

// Persona types with priority (lower number = higher priority)
export const PERSONA_TYPES = {
  "high-utilization": { priority: 1, name: "Credit Card Debt Management" },
  "variable-income": { priority: 2, name: "Income Volatility Management" },
  "subscription-heavy": { priority: 3, name: "Subscription Optimization" },
  "low-savings": { priority: 4, name: "Emergency Fund Building" },
  "healthy-finances": { priority: 5, name: "Positive Reinforcement" },
} as const

// Categories for transaction classification
export const CATEGORIES = {
  INCOME: ["salary", "freelance", "bonus", "refund"],
  HOUSING: ["rent", "mortgage", "utilities", "home-insurance"],
  SUBSCRIPTIONS: ["streaming", "software", "gym", "news"],
  GROCERIES: ["groceries", "supermarket"],
  DINING: ["restaurant", "coffee", "bar"],
  TRANSPORTATION: ["gas", "uber", "parking", "car-payment"],
  HEALTHCARE: ["pharmacy", "doctor", "health-insurance"],
  SHOPPING: ["clothing", "electronics", "amazon"],
  ENTERTAINMENT: ["movies", "concerts", "games"],
} as const
