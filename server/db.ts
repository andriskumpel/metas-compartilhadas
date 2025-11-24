import { eq, and, gte, lte, desc, inArray } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { 
  InsertUser, 
  users, 
  challenges, 
  InsertChallenge,
  challengeParticipants,
  InsertChallengeParticipant,
  goals,
  InsertGoal,
  dailyChecks,
  InsertDailyCheck
} from "../drizzle/schema";
import { ENV } from './_core/env';

let _db: ReturnType<typeof drizzle> | null = null;

export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }

  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }

  try {
    const values: InsertUser = {
      openId: user.openId,
    };
    const updateSet: Record<string, unknown> = {};

    const textFields = ["name", "email", "loginMethod"] as const;
    type TextField = (typeof textFields)[number];

    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };

    textFields.forEach(assignNullable);

    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== undefined) {
      values.role = user.role;
      updateSet.role = user.role;
    } else if (user.openId === ENV.ownerOpenId) {
      values.role = 'admin';
      updateSet.role = 'admin';
    }

    if (!values.lastSignedIn) {
      values.lastSignedIn = new Date();
    }

    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = new Date();
    }

    await db.insert(users).values(values).onDuplicateKeyUpdate({
      set: updateSet,
    });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return undefined;
  }

  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);

  return result.length > 0 ? result[0] : undefined;
}

// Challenge helpers
export async function createChallenge(challenge: InsertChallenge) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const result = await db.insert(challenges).values(challenge);
  return result[0].insertId;
}

export async function getChallengeById(id: number) {
  const db = await getDb();
  if (!db) return undefined;
  
  const result = await db.select().from(challenges).where(eq(challenges.id, id)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function getChallengesByUser(userId: number) {
  const db = await getDb();
  if (!db) return [];
  
  const result = await db
    .select({
      id: challenges.id,
      title: challenges.title,
      description: challenges.description,
      startDate: challenges.startDate,
      endDate: challenges.endDate,
      createdBy: challenges.createdBy,
      createdAt: challenges.createdAt,
      updatedAt: challenges.updatedAt,
    })
    .from(challenges)
    .innerJoin(challengeParticipants, eq(challenges.id, challengeParticipants.challengeId))
    .where(eq(challengeParticipants.userId, userId))
    .orderBy(desc(challenges.createdAt));
  
  return result;
}

// Challenge participant helpers
export async function addParticipant(participant: InsertChallengeParticipant) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.insert(challengeParticipants).values(participant);
}

export async function getParticipantsByChallengeId(challengeId: number) {
  const db = await getDb();
  if (!db) return [];
  
  const result = await db
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      joinedAt: challengeParticipants.joinedAt,
    })
    .from(challengeParticipants)
    .innerJoin(users, eq(challengeParticipants.userId, users.id))
    .where(eq(challengeParticipants.challengeId, challengeId));
  
  return result;
}

export async function isUserParticipant(userId: number, challengeId: number) {
  const db = await getDb();
  if (!db) return false;
  
  const result = await db
    .select()
    .from(challengeParticipants)
    .where(
      and(
        eq(challengeParticipants.userId, userId),
        eq(challengeParticipants.challengeId, challengeId)
      )
    )
    .limit(1);
  
  return result.length > 0;
}

// Goal helpers
export async function createGoal(goal: InsertGoal) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const result = await db.insert(goals).values(goal);
  return result[0].insertId;
}

export async function getGoalsByChallenge(challengeId: number) {
  const db = await getDb();
  if (!db) return [];
  
  const result = await db
    .select()
    .from(goals)
    .where(eq(goals.challengeId, challengeId))
    .orderBy(desc(goals.createdAt));
  
  return result;
}

export async function getGoalsByUserAndChallenge(userId: number, challengeId: number) {
  const db = await getDb();
  if (!db) return [];
  
  const result = await db
    .select()
    .from(goals)
    .where(
      and(
        eq(goals.userId, userId),
        eq(goals.challengeId, challengeId)
      )
    )
    .orderBy(desc(goals.createdAt));
  
  return result;
}

// Daily check helpers
export async function createDailyCheck(check: InsertDailyCheck) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.insert(dailyChecks).values(check);
}

export async function getDailyChecksByGoal(goalId: number) {
  const db = await getDb();
  if (!db) return [];
  
  const result = await db
    .select()
    .from(dailyChecks)
    .where(eq(dailyChecks.goalId, goalId))
    .orderBy(desc(dailyChecks.checkDate));
  
  return result;
}

export async function getDailyCheckByGoalAndDate(goalId: number, checkDate: Date) {
  const db = await getDb();
  if (!db) return undefined;
  
  const startOfDay = new Date(checkDate);
  startOfDay.setHours(0, 0, 0, 0);
  
  const endOfDay = new Date(checkDate);
  endOfDay.setHours(23, 59, 59, 999);
  
  const result = await db
    .select()
    .from(dailyChecks)
    .where(
      and(
        eq(dailyChecks.goalId, goalId),
        gte(dailyChecks.checkDate, startOfDay),
        lte(dailyChecks.checkDate, endOfDay)
      )
    )
    .limit(1);
  
  return result.length > 0 ? result[0] : undefined;
}

export async function getUsersByEmail(email: string) {
  const db = await getDb();
  if (!db) return [];
  
  const result = await db
    .select()
    .from(users)
    .where(eq(users.email, email));
  
  return result;
}

// Progress calculation helpers
export async function getGoalProgress(goalId: number, startDate: Date, endDate: Date) {
  const db = await getDb();
  if (!db) return { completed: 0, total: 0, percentage: 0, checks: [] };
  
  // Calculate total days in the challenge period
  const start = new Date(startDate);
  const end = new Date(endDate);
  const today = new Date();
  
  // Only count days up to today or end date, whichever is earlier
  const effectiveEnd = today < end ? today : end;
  const totalDays = Math.max(1, Math.ceil((effectiveEnd.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1);
  
  // Count completed checks
  const checks = await db
    .select()
    .from(dailyChecks)
    .where(eq(dailyChecks.goalId, goalId));
  
  const completed = checks.length;
  const percentage = Math.round((completed / totalDays) * 100);
  
  return { completed, total: totalDays, percentage, checks };
}

export async function getChallengeProgress(challengeId: number, userId: number) {
  const db = await getDb();
  if (!db) return { completed: 0, total: 0, percentage: 0 };
  
  const challenge = await getChallengeById(challengeId);
  if (!challenge) return { completed: 0, total: 0, percentage: 0 };
  
  const userGoals = await getGoalsByUserAndChallenge(userId, challengeId);
  if (userGoals.length === 0) return { completed: 0, total: 0, percentage: 0 };
  
  let totalCompleted = 0;
  let totalPossible = 0;
  
  for (const goal of userGoals) {
    const progress = await getGoalProgress(goal.id, challenge.startDate, challenge.endDate);
    totalCompleted += progress.completed;
    totalPossible += progress.total;
  }
  
  const percentage = totalPossible > 0 ? Math.round((totalCompleted / totalPossible) * 100) : 0;
  
  return { completed: totalCompleted, total: totalPossible, percentage };
}

// Update and delete helpers
export async function updateChallenge(id: number, data: Partial<InsertChallenge>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.update(challenges).set(data).where(eq(challenges.id, id));
}

export async function deleteChallenge(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  // Get all goals for this challenge
  const challengeGoals = await db.select({ id: goals.id }).from(goals).where(eq(goals.challengeId, id));
  const goalIds = challengeGoals.map(g => g.id);
  
  // Delete related data first
  if (goalIds.length > 0) {
    await db.delete(dailyChecks).where(inArray(dailyChecks.goalId, goalIds));
  }
  await db.delete(goals).where(eq(goals.challengeId, id));
  await db.delete(challengeParticipants).where(eq(challengeParticipants.challengeId, id));
  await db.delete(challenges).where(eq(challenges.id, id));
}

export async function updateGoal(id: number, data: Partial<InsertGoal>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.update(goals).set(data).where(eq(goals.id, id));
}

export async function deleteGoal(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  // Delete related daily checks first
  await db.delete(dailyChecks).where(eq(dailyChecks.goalId, id));
  await db.delete(goals).where(eq(goals.id, id));
}

export async function getGoalById(id: number) {
  const db = await getDb();
  if (!db) return undefined;
  
  const result = await db.select().from(goals).where(eq(goals.id, id)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

// Share token helpers
export async function generateShareToken(challengeId: number): Promise<string> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  // Generate a random token
  const token = Math.random().toString(36).substring(2) + Date.now().toString(36);
  
  await db.update(challenges).set({ 
    shareToken: token,
    isPublic: "true"
  }).where(eq(challenges.id, challengeId));
  
  return token;
}

export async function getChallengeByShareToken(token: string) {
  const db = await getDb();
  if (!db) return undefined;
  
  const result = await db
    .select()
    .from(challenges)
    .where(
      and(
        eq(challenges.shareToken, token),
        eq(challenges.isPublic, "true")
      )
    )
    .limit(1);
  
  return result.length > 0 ? result[0] : undefined;
}

export async function disableSharing(challengeId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.update(challenges).set({ 
    isPublic: "false"
  }).where(eq(challenges.id, challengeId));
}
