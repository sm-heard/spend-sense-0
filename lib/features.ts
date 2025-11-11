import { getDb } from "@/lib/db"
import { transactions } from "@/db/schema"
import { eq, and, gte } from "drizzle-orm"
import { THRESHOLDS, TIME_WINDOWS } from "@/lib/constants"
import { subDays } from "date-fns"

export interface FinancialSignals {
  creditUtilization: number | null
  subscriptionCount: number
  subscriptions: Array<{ merchant: string; amount: number }>
  incomeVariability: number | null // Coefficient of variation
  savingsRate: number
  emergencyFundMonths: number
  spendingVolatility: number
  averageMonthlyIncome: number
  averageMonthlyExpenses: number
  totalDebt: number | null
}

// Calculate coefficient of variation (std dev / mean)
function calculateCV(values: number[]): number {
  if (values.length < 2) return 0

  const mean = values.reduce((a, b) => a + b, 0) / values.length
  const squaredDiffs = values.map((v) => Math.pow(v - mean, 2))
  const variance = squaredDiffs.reduce((a, b) => a + b, 0) / values.length
  const stdDev = Math.sqrt(variance)

  return mean === 0 ? 0 : stdDev / mean
}

// Detect all financial signals for a user
export async function detectSignals(userId: string): Promise<FinancialSignals> {
  const db = getDb()

  // Get transactions for analysis windows
  const now = new Date()
  const thirtyDaysAgo = subDays(now, TIME_WINDOWS.SHORT)
  const oneEightyDaysAgo = subDays(now, TIME_WINDOWS.LONG)

  // Fetch all transactions in 180-day window
  const allTxns = await db
    .select()
    .from(transactions)
    .where(and(eq(transactions.userId, userId), gte(transactions.date, oneEightyDaysAgo)))
    .orderBy(transactions.date)

  // Separate by account type
  const creditTxns = allTxns.filter((t) => t.accountType === "credit")
  const checkingTxns = allTxns.filter((t) => t.accountType === "checking")

  // 1. Credit Utilization (most recent)
  let creditUtilization: number | null = null
  if (creditTxns.length > 0) {
    const latestCreditTxn = creditTxns[creditTxns.length - 1]
    if (latestCreditTxn.creditLimit && latestCreditTxn.creditLimit > 0) {
      const balance = Math.abs(latestCreditTxn.accountBalance || 0)
      creditUtilization = balance / latestCreditTxn.creditLimit
    }
  }

  // 2. Subscription Detection (recurring charges in 30-day window)
  const thirtyDayTxns = allTxns.filter((t) => t.date >= thirtyDaysAgo)
  const subscriptionCategories = ["streaming", "software", "gym", "news"]
  const subscriptionMap = new Map<string, { count: number; amount: number }>()

  for (const txn of thirtyDayTxns) {
    if (subscriptionCategories.includes(txn.category)) {
      const key = `${txn.merchantName}_${Math.round(Math.abs(txn.amount))}`
      const existing = subscriptionMap.get(key)
      if (existing) {
        existing.count++
      } else {
        subscriptionMap.set(key, { count: 1, amount: Math.abs(txn.amount) })
      }
    }
  }

  const subscriptions = Array.from(subscriptionMap.entries())
    .filter(([_, data]) => data.count >= 1) // At least once in 30 days
    .map(([key, data]) => ({
      merchant: key.split("_")[0],
      amount: data.amount,
    }))

  // 3. Income Variability (CV of monthly income over 180 days)
  const incomeCategories = ["salary", "freelance", "bonus"]
  const monthlyIncome: number[] = []

  // Group by month
  const incomeByMonth = new Map<string, number>()
  for (const txn of allTxns) {
    if (incomeCategories.includes(txn.category) && txn.amount > 0) {
      const monthKey = `${txn.date.getFullYear()}-${txn.date.getMonth()}`
      incomeByMonth.set(monthKey, (incomeByMonth.get(monthKey) || 0) + txn.amount)
    }
  }

  const incomeVariability = incomeByMonth.size > 0 ? calculateCV(Array.from(incomeByMonth.values())) : null
  const averageMonthlyIncome =
    incomeByMonth.size > 0 ? Array.from(incomeByMonth.values()).reduce((a, b) => a + b, 0) / incomeByMonth.size : 0

  // 4. Spending Volatility (CV of monthly expenses)
  const expenseByMonth = new Map<string, number>()
  for (const txn of allTxns) {
    if (txn.amount < 0) {
      const monthKey = `${txn.date.getFullYear()}-${txn.date.getMonth()}`
      expenseByMonth.set(monthKey, (expenseByMonth.get(monthKey) || 0) + Math.abs(txn.amount))
    }
  }

  const spendingVolatility = expenseByMonth.size > 0 ? calculateCV(Array.from(expenseByMonth.values())) : 0
  const averageMonthlyExpenses =
    expenseByMonth.size > 0 ? Array.from(expenseByMonth.values()).reduce((a, b) => a + b, 0) / expenseByMonth.size : 0

  // 5. Savings Rate (income - expenses) / income
  const savingsRate =
    averageMonthlyIncome > 0 ? (averageMonthlyIncome - averageMonthlyExpenses) / averageMonthlyIncome : 0

  // 6. Emergency Fund (current checking balance / monthly expenses)
  const currentCheckingBalance = checkingTxns.length > 0 ? checkingTxns[checkingTxns.length - 1].accountBalance || 0 : 0
  const emergencyFundMonths = averageMonthlyExpenses > 0 ? currentCheckingBalance / averageMonthlyExpenses : 0

  // 7. Total Debt (credit card balance)
  const totalDebt = creditTxns.length > 0 ? Math.abs(creditTxns[creditTxns.length - 1].accountBalance || 0) : null

  return {
    creditUtilization,
    subscriptionCount: subscriptions.length,
    subscriptions,
    incomeVariability,
    savingsRate,
    emergencyFundMonths,
    spendingVolatility,
    averageMonthlyIncome,
    averageMonthlyExpenses,
    totalDebt,
  }
}

// Determine persona based on signals (returns type and confidence)
export function determinePersona(signals: FinancialSignals): {
  personaType: string
  confidence: number
  reason: string
} {
  // Priority order: High Utilization > Variable Income > Subscription Heavy > Low Savings > Healthy

  // 1. High Utilization (highest priority)
  if (signals.creditUtilization !== null && signals.creditUtilization >= THRESHOLDS.HIGH_UTILIZATION) {
    return {
      personaType: "high-utilization",
      confidence: Math.min(signals.creditUtilization / THRESHOLDS.HIGH_UTILIZATION, 1),
      reason: `Credit utilization at ${(signals.creditUtilization * 100).toFixed(0)}% (above ${(THRESHOLDS.HIGH_UTILIZATION * 100).toFixed(0)}% threshold)`,
    }
  }

  // 2. Variable Income
  if (signals.incomeVariability !== null && signals.incomeVariability >= THRESHOLDS.VARIABLE_INCOME_CV) {
    return {
      personaType: "variable-income",
      confidence: Math.min(signals.incomeVariability / THRESHOLDS.VARIABLE_INCOME_CV, 1),
      reason: `Income variability coefficient at ${signals.incomeVariability.toFixed(2)} (above ${THRESHOLDS.VARIABLE_INCOME_CV} threshold)`,
    }
  }

  // 3. Subscription Heavy
  if (signals.subscriptionCount >= THRESHOLDS.SUBSCRIPTION_COUNT) {
    return {
      personaType: "subscription-heavy",
      confidence: Math.min(signals.subscriptionCount / (THRESHOLDS.SUBSCRIPTION_COUNT * 2), 1),
      reason: `${signals.subscriptionCount} active subscriptions (above ${THRESHOLDS.SUBSCRIPTION_COUNT} threshold)`,
    }
  }

  // 4. Low Savings / Emergency Fund
  if (
    signals.savingsRate < THRESHOLDS.LOW_SAVINGS_RATE ||
    signals.emergencyFundMonths < THRESHOLDS.EMERGENCY_FUND_MONTHS
  ) {
    const savingsIssue = signals.savingsRate < THRESHOLDS.LOW_SAVINGS_RATE
    return {
      personaType: "low-savings",
      confidence: savingsIssue
        ? 1 - signals.savingsRate / THRESHOLDS.LOW_SAVINGS_RATE
        : 1 - signals.emergencyFundMonths / THRESHOLDS.EMERGENCY_FUND_MONTHS,
      reason: savingsIssue
        ? `Savings rate at ${(signals.savingsRate * 100).toFixed(1)}% (below ${(THRESHOLDS.LOW_SAVINGS_RATE * 100).toFixed(0)}% threshold)`
        : `Emergency fund covers ${signals.emergencyFundMonths.toFixed(1)} months (below ${THRESHOLDS.EMERGENCY_FUND_MONTHS} months threshold)`,
    }
  }

  // 5. Healthy Finances (default)
  return {
    personaType: "healthy-finances",
    confidence: 0.8,
    reason: "All financial metrics within healthy ranges",
  }
}
