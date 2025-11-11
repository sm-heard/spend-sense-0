import { getDb, closeDb } from "@/lib/db"
import { users, transactions, consentHistory } from "@/db/schema"
import { sql } from "drizzle-orm"

const LOCATIONS = ["New York, NY", "Los Angeles, CA", "Chicago, IL", "Houston, TX", "Phoenix, AZ", "Philadelphia, PA"]
const GENDERS = ["male", "female", "non-binary", "prefer-not-to-say"]
const RACES = ["White", "Black", "Hispanic", "Asian", "Native American", "Pacific Islander", "Multiracial"]
const INCOME_BRACKETS = ["low", "medium", "high"]

// Merchant names by category
const MERCHANTS = {
  rent: ["Property Management Co", "Landlord", "Apartment Complex"],
  groceries: ["Whole Foods", "Trader Joes", "Safeway", "Kroger", "Target"],
  coffee: ["Starbucks", "Peets Coffee", "Local Cafe", "Philz Coffee"],
  restaurant: ["Chipotle", "Panera", "Olive Garden", "Local Restaurant"],
  streaming: ["Netflix", "Spotify", "HBO Max", "Disney+", "Apple Music"],
  software: ["Adobe", "GitHub", "Notion", "Dropbox"],
  gym: ["Planet Fitness", "24 Hour Fitness", "Equinox", "Local Gym"],
  salary: ["Employer Direct Deposit", "Payroll Inc"],
  freelance: ["Client Payment", "Freelance Project", "Consulting Fee"],
  utilities: ["PG&E", "Electric Company", "Water District", "Internet Provider"],
  gas: ["Shell", "Chevron", "Arco", "76"],
  uber: ["Uber", "Lyft"],
}

function generateUserId() {
  return `user_${Math.random().toString(36).substring(2, 15)}`
}

function generateTransactionId() {
  return `txn_${Math.random().toString(36).substring(2, 15)}`
}

function randomElement<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)]
}

function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min
}

function randomFloat(min: number, max: number): number {
  return Math.random() * (max - min) + min
}

// Generate realistic spending patterns based on user profile
function generateUserProfile() {
  const incomeBracket = randomElement(INCOME_BRACKETS)
  const age = randomInt(22, 65)

  let monthlyIncome: number
  let creditLimit: number

  if (incomeBracket === "low") {
    monthlyIncome = randomFloat(2500, 4000)
    creditLimit = randomFloat(1000, 3000)
  } else if (incomeBracket === "medium") {
    monthlyIncome = randomFloat(4000, 8000)
    creditLimit = randomFloat(3000, 10000)
  } else {
    monthlyIncome = randomFloat(8000, 15000)
    creditLimit = randomFloat(10000, 25000)
  }

  return {
    age,
    incomeBracket,
    monthlyIncome,
    creditLimit,
    location: randomElement(LOCATIONS),
    gender: randomElement(GENDERS),
    race: randomElement(RACES),
    hasConsent: Math.random() > 0.2, // 80% consent rate
  }
}

// Generate realistic transactions for a user over 6 months
function generateTransactions(userId: string, profile: ReturnType<typeof generateUserProfile>) {
  const txns = []
  const now = new Date()
  const sixMonthsAgo = new Date(now.getTime() - 180 * 24 * 60 * 60 * 1000)

  let checkingBalance = profile.monthlyIncome * 1.5 // Start with some cushion
  let creditBalance = 0

  // Determine user archetype for realistic patterns
  const archetypes = [
    "high-utilization", // Lives paycheck to paycheck, high credit card usage
    "variable-income", // Freelancer with irregular income
    "subscription-heavy", // Has many subscriptions
    "low-savings", // Spends most of income
    "healthy", // Good financial habits
  ]
  const archetype = randomElement(archetypes)

  // Generate daily transactions for 6 months
  for (let day = 0; day < 180; day++) {
    const date = new Date(sixMonthsAgo.getTime() + day * 24 * 60 * 60 * 1000)
    const dayOfMonth = date.getDate()
    const dayOfWeek = date.getDay()

    // Salary on 1st and 15th for regular income, irregular for variable income
    if (archetype !== "variable-income") {
      if (dayOfMonth === 1 || dayOfMonth === 15) {
        const salaryAmount = profile.monthlyIncome / 2
        checkingBalance += salaryAmount
        txns.push({
          id: generateTransactionId(),
          userId,
          date,
          amount: salaryAmount,
          category: "salary",
          merchantName: randomElement(MERCHANTS.salary),
          description: "Salary deposit",
          accountType: "checking",
          creditLimit: null,
          accountBalance: checkingBalance,
        })
      }
    } else {
      // Variable income: random large deposits
      if (Math.random() < 0.15) {
        const freelanceAmount = randomFloat(1000, profile.monthlyIncome * 1.5)
        checkingBalance += freelanceAmount
        txns.push({
          id: generateTransactionId(),
          userId,
          date,
          amount: freelanceAmount,
          category: "freelance",
          merchantName: randomElement(MERCHANTS.freelance),
          description: "Freelance payment",
          accountType: "checking",
          creditLimit: null,
          accountBalance: checkingBalance,
        })
      }
    }

    // Rent on 1st of month
    if (dayOfMonth === 1) {
      const rentAmount = profile.monthlyIncome * randomFloat(0.25, 0.35)
      checkingBalance -= rentAmount
      txns.push({
        id: generateTransactionId(),
        userId,
        date,
        amount: -rentAmount,
        category: "rent",
        merchantName: randomElement(MERCHANTS.rent),
        description: "Monthly rent",
        accountType: "checking",
        creditLimit: null,
        accountBalance: checkingBalance,
      })
    }

    // Subscriptions on various days
    if (archetype === "subscription-heavy" || Math.random() < 0.5) {
      const subscriptions = [
        { day: 5, category: "streaming", merchant: MERCHANTS.streaming },
        { day: 10, category: "streaming", merchant: MERCHANTS.streaming },
        { day: 15, category: "software", merchant: MERCHANTS.software },
        { day: 20, category: "gym", merchant: MERCHANTS.gym },
      ]

      const numSubs = archetype === "subscription-heavy" ? 4 : randomInt(1, 2)
      subscriptions.slice(0, numSubs).forEach((sub) => {
        if (dayOfMonth === sub.day) {
          const subAmount = randomFloat(10, 50)

          // High utilization users use credit card more
          if (archetype === "high-utilization" && creditBalance < profile.creditLimit * 0.8) {
            creditBalance += subAmount
            txns.push({
              id: generateTransactionId(),
              userId,
              date,
              amount: -subAmount,
              category: sub.category,
              merchantName: randomElement(sub.merchant),
              description: `${sub.category} subscription`,
              accountType: "credit",
              creditLimit: profile.creditLimit,
              accountBalance: creditBalance,
            })
          } else {
            checkingBalance -= subAmount
            txns.push({
              id: generateTransactionId(),
              userId,
              date,
              amount: -subAmount,
              category: sub.category,
              merchantName: randomElement(sub.merchant),
              description: `${sub.category} subscription`,
              accountType: "checking",
              creditLimit: null,
              accountBalance: checkingBalance,
            })
          }
        }
      })
    }

    // Daily expenses (groceries, dining, coffee)
    // Weekdays: coffee and occasional lunch
    if (dayOfWeek >= 1 && dayOfWeek <= 5) {
      if (Math.random() < 0.7) {
        const coffeeAmount = randomFloat(4, 7)
        const useCredit = archetype === "high-utilization" && Math.random() < 0.6

        if (useCredit && creditBalance < profile.creditLimit * 0.85) {
          creditBalance += coffeeAmount
          txns.push({
            id: generateTransactionId(),
            userId,
            date,
            amount: -coffeeAmount,
            category: "coffee",
            merchantName: randomElement(MERCHANTS.coffee),
            description: "Coffee",
            accountType: "credit",
            creditLimit: profile.creditLimit,
            accountBalance: creditBalance,
          })
        } else if (checkingBalance > coffeeAmount) {
          checkingBalance -= coffeeAmount
          txns.push({
            id: generateTransactionId(),
            userId,
            date,
            amount: -coffeeAmount,
            category: "coffee",
            merchantName: randomElement(MERCHANTS.coffee),
            description: "Coffee",
            accountType: "checking",
            creditLimit: null,
            accountBalance: checkingBalance,
          })
        }
      }

      if (Math.random() < 0.4) {
        const lunchAmount = randomFloat(12, 25)
        const useCredit = archetype === "high-utilization" && Math.random() < 0.6

        if (useCredit && creditBalance < profile.creditLimit * 0.85) {
          creditBalance += lunchAmount
          txns.push({
            id: generateTransactionId(),
            userId,
            date,
            amount: -lunchAmount,
            category: "restaurant",
            merchantName: randomElement(MERCHANTS.restaurant),
            description: "Lunch",
            accountType: "credit",
            creditLimit: profile.creditLimit,
            accountBalance: creditBalance,
          })
        } else if (checkingBalance > lunchAmount) {
          checkingBalance -= lunchAmount
          txns.push({
            id: generateTransactionId(),
            userId,
            date,
            amount: -lunchAmount,
            category: "restaurant",
            merchantName: randomElement(MERCHANTS.restaurant),
            description: "Lunch",
            accountType: "checking",
            creditLimit: null,
            accountBalance: checkingBalance,
          })
        }
      }
    }

    // Groceries 2-3 times per week
    if (Math.random() < 0.35) {
      const groceryAmount = randomFloat(50, 150)
      if (checkingBalance > groceryAmount) {
        checkingBalance -= groceryAmount
        txns.push({
          id: generateTransactionId(),
          userId,
          date,
          amount: -groceryAmount,
          category: "groceries",
          merchantName: randomElement(MERCHANTS.groceries),
          description: "Groceries",
          accountType: "checking",
          creditLimit: null,
          accountBalance: checkingBalance,
        })
      }
    }

    // Gas once a week
    if (dayOfWeek === 6 && Math.random() < 0.8) {
      const gasAmount = randomFloat(40, 70)
      if (checkingBalance > gasAmount) {
        checkingBalance -= gasAmount
        txns.push({
          id: generateTransactionId(),
          userId,
          date,
          amount: -gasAmount,
          category: "gas",
          merchantName: randomElement(MERCHANTS.gas),
          description: "Gas",
          accountType: "checking",
          creditLimit: null,
          accountBalance: checkingBalance,
        })
      }
    }

    // Credit card payment (if high utilization, make minimum payments)
    if (dayOfMonth === 20 && creditBalance > 0) {
      let paymentAmount: number
      if (archetype === "high-utilization") {
        paymentAmount = Math.min(creditBalance * 0.1, checkingBalance * 0.3) // Minimum payment
      } else {
        paymentAmount = Math.min(creditBalance, checkingBalance * 0.5) // Pay off most/all
      }

      if (paymentAmount > 0 && checkingBalance > paymentAmount) {
        checkingBalance -= paymentAmount
        creditBalance -= paymentAmount
        txns.push({
          id: generateTransactionId(),
          userId,
          date,
          amount: -paymentAmount,
          category: "credit-payment",
          merchantName: "Credit Card Payment",
          description: "Credit card payment",
          accountType: "checking",
          creditLimit: null,
          accountBalance: checkingBalance,
        })
      }
    }
  }

  return txns
}

async function seedDatabase() {
  console.log("[v0] Starting database seed...")

  const db = getDb()

  // Create tables
  console.log("[v0] Creating tables...")
  db.run(sql`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      age INTEGER NOT NULL,
      income_bracket TEXT NOT NULL,
      location TEXT NOT NULL,
      gender TEXT NOT NULL,
      race TEXT NOT NULL,
      consent_for_recommendations INTEGER NOT NULL DEFAULT 0,
      created_at INTEGER NOT NULL
    )
  `)

  db.run(sql`
    CREATE TABLE IF NOT EXISTS transactions (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id),
      date INTEGER NOT NULL,
      amount REAL NOT NULL,
      category TEXT NOT NULL,
      merchant_name TEXT NOT NULL,
      description TEXT NOT NULL,
      account_type TEXT NOT NULL,
      credit_limit REAL,
      account_balance REAL
    )
  `)

  db.run(sql`
    CREATE TABLE IF NOT EXISTS personas (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id),
      persona_type TEXT NOT NULL,
      assigned_at INTEGER NOT NULL,
      signals TEXT NOT NULL,
      confidence REAL NOT NULL,
      active INTEGER NOT NULL DEFAULT 1
    )
  `)

  db.run(sql`
    CREATE TABLE IF NOT EXISTS recommendations (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id),
      persona_id TEXT NOT NULL REFERENCES personas(id),
      recommendation_type TEXT NOT NULL,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      educational_content TEXT NOT NULL,
      action_steps TEXT NOT NULL,
      priority INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending',
      potential_impact TEXT NOT NULL,
      explainability TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      reviewed_at INTEGER,
      reviewed_by TEXT,
      sent_at INTEGER
    )
  `)

  db.run(sql`
    CREATE TABLE IF NOT EXISTS recommendation_feedback (
      id TEXT PRIMARY KEY,
      recommendation_id TEXT NOT NULL REFERENCES recommendations(id),
      user_id TEXT NOT NULL REFERENCES users(id),
      action TEXT NOT NULL,
      timestamp INTEGER NOT NULL,
      notes TEXT
    )
  `)

  db.run(sql`
    CREATE TABLE IF NOT EXISTS consent_history (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id),
      consent_given INTEGER NOT NULL,
      timestamp INTEGER NOT NULL,
      method TEXT NOT NULL
    )
  `)

  console.log("[v0] Generating 1000 users with realistic financial patterns...")

  const userRecords = []
  const transactionRecords = []
  const consentRecords = []

  for (let i = 0; i < 1000; i++) {
    const profile = generateUserProfile()
    const userId = generateUserId()
    const createdAt = new Date(Date.now() - randomInt(90, 365) * 24 * 60 * 60 * 1000)

    userRecords.push({
      id: userId,
      name: `User ${i + 1}`,
      email: `user${i + 1}@example.com`,
      age: profile.age,
      incomeBracket: profile.incomeBracket,
      location: profile.location,
      gender: profile.gender,
      race: profile.race,
      consentForRecommendations: profile.hasConsent,
      createdAt,
    })

    consentRecords.push({
      id: `consent_${userId}`,
      userId,
      consentGiven: profile.hasConsent,
      timestamp: createdAt,
      method: "initial-signup",
    })

    const userTxns = generateTransactions(userId, profile)
    transactionRecords.push(...userTxns)

    if (i % 100 === 0) {
      console.log(`[v0] Generated ${i}/1000 users...`)
    }
  }

  console.log("[v0] Inserting users into database...")
  for (const user of userRecords) {
    await db.insert(users).values(user)
  }

  console.log("[v0] Inserting consent history...")
  for (const consent of consentRecords) {
    await db.insert(consentHistory).values(consent)
  }

  console.log("[v0] Inserting transactions (this may take a moment)...")
  for (let i = 0; i < transactionRecords.length; i += 1000) {
    const batch = transactionRecords.slice(i, i + 1000)
    for (const txn of batch) {
      await db.insert(transactions).values(txn)
    }
    console.log(
      `[v0] Inserted ${Math.min(i + 1000, transactionRecords.length)}/${transactionRecords.length} transactions...`,
    )
  }

  console.log("[v0] Database seeded successfully!")
  console.log(`[v0] Total users: ${userRecords.length}`)
  console.log(`[v0] Total transactions: ${transactionRecords.length}`)
  console.log(`[v0] Users with consent: ${userRecords.filter((u) => u.consentForRecommendations).length}`)

  closeDb()
}

seedDatabase().catch(console.error)
