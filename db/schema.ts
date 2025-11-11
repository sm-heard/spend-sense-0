import { sqliteTable, text, integer, real } from "drizzle-orm/sqlite-core"

// Users table with demographic information for fairness analysis
export const users = sqliteTable("users", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  age: integer("age").notNull(),
  incomeBracket: text("income_bracket").notNull(), // 'low', 'medium', 'high'
  location: text("location").notNull(), // State/city
  gender: text("gender").notNull(), // 'male', 'female', 'non-binary', 'prefer-not-to-say'
  race: text("race").notNull(), // For fairness analysis
  consentForRecommendations: integer("consent_for_recommendations", { mode: "boolean" }).notNull().default(false),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
})

// Transactions table
export const transactions = sqliteTable("transactions", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => users.id),
  date: integer("date", { mode: "timestamp" }).notNull(),
  amount: real("amount").notNull(), // Positive for income, negative for expenses
  category: text("category").notNull(), // 'rent', 'groceries', 'subscriptions', 'dining', 'salary', etc.
  merchantName: text("merchant_name").notNull(),
  description: text("description").notNull(),
  accountType: text("account_type").notNull(), // 'checking', 'credit', 'savings'
  creditLimit: real("credit_limit"), // For credit cards only
  accountBalance: real("account_balance"), // Balance after this transaction
})

// Personas table - tracks current and historical persona assignments
export const personas = sqliteTable("personas", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => users.id),
  personaType: text("persona_type").notNull(), // 'high-utilization', 'variable-income', etc.
  assignedAt: integer("assigned_at", { mode: "timestamp" }).notNull(),
  signals: text("signals", { mode: "json" }).notNull(), // JSON object with detected signals
  confidence: real("confidence").notNull(), // 0-1 score
  active: integer("active", { mode: "boolean" }).notNull().default(true),
})

// Recommendations table
export const recommendations = sqliteTable("recommendations", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => users.id),
  personaId: text("persona_id")
    .notNull()
    .references(() => personas.id),
  recommendationType: text("recommendation_type").notNull(), // 'balance-transfer', 'savings-automation', etc.
  title: text("title").notNull(),
  description: text("description").notNull(),
  educationalContent: text("educational_content").notNull(), // LLM-generated explanation
  actionSteps: text("action_steps", { mode: "json" }).notNull(), // Array of actionable steps
  priority: integer("priority").notNull(), // 1-5, lower is higher priority
  status: text("status").notNull().default("pending"), // 'pending', 'approved', 'rejected', 'sent'
  potentialImpact: text("potential_impact").notNull(), // Human-readable impact estimate
  explainability: text("explainability").notNull(), // Why this recommendation was generated
  createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
  reviewedAt: integer("reviewed_at", { mode: "timestamp" }),
  reviewedBy: text("reviewed_by"), // Operator ID
  sentAt: integer("sent_at", { mode: "timestamp" }),
})

// Recommendation feedback table - tracks user engagement
export const recommendationFeedback = sqliteTable("recommendation_feedback", {
  id: text("id").primaryKey(),
  recommendationId: text("recommendation_id")
    .notNull()
    .references(() => recommendations.id),
  userId: text("user_id")
    .notNull()
    .references(() => users.id),
  action: text("action").notNull(), // 'viewed', 'clicked', 'dismissed', 'completed'
  timestamp: integer("timestamp", { mode: "timestamp" }).notNull(),
  notes: text("notes"),
})

// Consent history table for audit trail
export const consentHistory = sqliteTable("consent_history", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => users.id),
  consentGiven: integer("consent_given", { mode: "boolean" }).notNull(),
  timestamp: integer("timestamp", { mode: "timestamp" }).notNull(),
  method: text("method").notNull(), // 'initial-signup', 'settings-change', 'email-opt-in'
})
