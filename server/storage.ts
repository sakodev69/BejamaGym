import { drizzle } from "drizzle-orm/node-postgres";
import pkg from "pg";
const { Pool } = pkg;
import { eq, or, ilike, sql, desc } from "drizzle-orm";
import { 
  users, activityLogs, checkIns, memberStats, communityPosts,
  workouts, workoutExercises, personalRecords, bodyMeasurements,
  type User, type InsertUser, type InsertActivityLog, type ActivityLog,
  type CheckIn, type InsertCheckIn, type MemberStats, type InsertMemberStats,
  type CommunityPost, type InsertCommunityPost,
  type Workout, type InsertWorkout, type WorkoutExercise, type InsertWorkoutExercise,
  type PersonalRecord, type InsertPersonalRecord, type BodyMeasurement, type InsertBodyMeasurement
} from "@shared/schema";

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL environment variable is required");
}

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  connectionTimeoutMillis: 10000,
  idleTimeoutMillis: 30000,
  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false,
});

pool.on('error', (err) => {
  console.error('Unexpected database pool error:', err);
});

const db = drizzle(pool);

export interface IStorage {
  // User CRUD
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUser(id: string, updates: Partial<User>): Promise<User | undefined>;
  deleteUser(id: string): Promise<boolean>;
  getAllMembers(): Promise<User[]>;
  searchMembers(query: string): Promise<User[]>;
  
  // Member-specific operations
  addDaysToMember(memberId: string, days: number): Promise<User | undefined>;
  
  // Activity logs
  createActivityLog(log: InsertActivityLog): Promise<ActivityLog>;
  getActivityLogs(memberId?: string): Promise<ActivityLog[]>;

  // Check-ins
  createCheckIn(checkIn: InsertCheckIn): Promise<CheckIn>;
  getCheckInsByMember(memberId: string): Promise<CheckIn[]>;
  getTodayCheckIn(memberId: string): Promise<CheckIn | undefined>;
  getCheckInsToday(): Promise<CheckIn[]>;

  // Member Stats
  getMemberStats(memberId: string): Promise<MemberStats | undefined>;
  createMemberStats(stats: InsertMemberStats): Promise<MemberStats>;
  updateMemberStats(memberId: string, updates: Partial<MemberStats>): Promise<MemberStats | undefined>;

  // Announcements
  createAnnouncement(post: InsertCommunityPost): Promise<CommunityPost>;
  getAnnouncements(): Promise<CommunityPost[]>;
  deleteAnnouncement(id: string): Promise<boolean>;
  updateAnnouncement(id: string, updates: Partial<CommunityPost>): Promise<CommunityPost | undefined>;

  // Workouts
  createWorkout(workout: InsertWorkout): Promise<Workout>;
  getWorkoutsByMember(memberId: string): Promise<Workout[]>;
  getWorkout(id: string): Promise<Workout | undefined>;
  deleteWorkout(id: string): Promise<boolean>;
  
  // Workout Exercises
  createWorkoutExercise(exercise: InsertWorkoutExercise): Promise<WorkoutExercise>;
  getWorkoutExercises(workoutId: string): Promise<WorkoutExercise[]>;
  deleteWorkoutExercise(id: string): Promise<boolean>;
  
  // Personal Records
  createPersonalRecord(record: InsertPersonalRecord): Promise<PersonalRecord>;
  getPersonalRecords(memberId: string): Promise<PersonalRecord[]>;
  getBestPersonalRecord(memberId: string, exerciseName: string): Promise<PersonalRecord | undefined>;
  deletePersonalRecord(id: string): Promise<boolean>;
  
  // Body Measurements
  createBodyMeasurement(measurement: InsertBodyMeasurement): Promise<BodyMeasurement>;
  getBodyMeasurements(memberId: string): Promise<BodyMeasurement[]>;
  
  // Leaderboard
  getLeaderboard(limit?: number): Promise<MemberStats[]>;
}

export class DatabaseStorage implements IStorage {
  async getUser(id: string): Promise<User | undefined> {
    const result = await db.select().from(users).where(eq(users.id, id)).limit(1);
    return result[0];
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const result = await db.select().from(users).where(eq(users.username, username)).limit(1);
    return result[0];
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const result = await db.insert(users).values(insertUser).returning();
    return result[0];
  }

  async updateUser(id: string, updates: Partial<User>): Promise<User | undefined> {
    const result = await db
      .update(users)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(users.id, id))
      .returning();
    return result[0];
  }

  async deleteUser(id: string): Promise<boolean> {
    const result = await db.delete(users).where(eq(users.id, id)).returning();
    return result.length > 0;
  }

  async getAllMembers(): Promise<User[]> {
    return await db.select().from(users).where(eq(users.role, 'member')).orderBy(users.createdAt);
  }

  async searchMembers(query: string): Promise<User[]> {
    const searchPattern = `%${query}%`;
    return await db
      .select()
      .from(users)
      .where(
        or(
          ilike(users.fullName, searchPattern),
          ilike(users.username, searchPattern),
          ilike(users.phone, searchPattern),
          ilike(users.id, searchPattern)
        )
      );
  }

  async addDaysToMember(memberId: string, days: number): Promise<User | undefined> {
    const member = await this.getUser(memberId);
    if (!member) return undefined;

    const newDaysRemaining = Math.max(0, (member.daysRemaining || 0) + days);
    let newStatus = 'Active';
    if (newDaysRemaining <= 0) newStatus = 'Expired';
    else if (newDaysRemaining <= 5) newStatus = 'Expiring Soon';

    const today = new Date().toISOString().split('T')[0];
    
    return await this.updateUser(memberId, {
      daysRemaining: newDaysRemaining,
      status: newStatus,
      lastPaymentDate: today,
    });
  }

  async createActivityLog(log: InsertActivityLog): Promise<ActivityLog> {
    const result = await db.insert(activityLogs).values(log).returning();
    return result[0];
  }

  async getActivityLogs(memberId?: string): Promise<ActivityLog[]> {
    if (memberId) {
      return await db
        .select()
        .from(activityLogs)
        .where(eq(activityLogs.memberId, memberId))
        .orderBy(activityLogs.timestamp);
    }
    return await db.select().from(activityLogs).orderBy(activityLogs.timestamp);
  }

  // Check-in methods
  async createCheckIn(checkIn: InsertCheckIn): Promise<CheckIn> {
    const result = await db.insert(checkIns).values(checkIn).returning();
    return result[0];
  }

  async getCheckInsByMember(memberId: string): Promise<CheckIn[]> {
    return await db
      .select()
      .from(checkIns)
      .where(eq(checkIns.memberId, memberId))
      .orderBy(desc(checkIns.checkInTime));
  }

  async getTodayCheckIn(memberId: string): Promise<CheckIn | undefined> {
    const today = new Date().toISOString().split('T')[0];
    const result = await db
      .select()
      .from(checkIns)
      .where(
        sql`${checkIns.memberId} = ${memberId} AND DATE(${checkIns.checkInTime}) = ${today}`
      )
      .limit(1);
    return result[0];
  }

  async getCheckInsToday(): Promise<CheckIn[]> {
    const today = new Date().toISOString().split('T')[0];
    return await db
      .select()
      .from(checkIns)
      .where(sql`DATE(${checkIns.checkInTime}) = ${today}`)
      .orderBy(desc(checkIns.checkInTime));
  }

  // Member Stats methods
  async getMemberStats(memberId: string): Promise<MemberStats | undefined> {
    const result = await db
      .select()
      .from(memberStats)
      .where(eq(memberStats.memberId, memberId))
      .limit(1);
    return result[0];
  }

  async createMemberStats(stats: InsertMemberStats): Promise<MemberStats> {
    const result = await db.insert(memberStats).values(stats).returning();
    return result[0];
  }

  async updateMemberStats(memberId: string, updates: Partial<MemberStats>): Promise<MemberStats | undefined> {
    const result = await db
      .update(memberStats)
      .set(updates)
      .where(eq(memberStats.memberId, memberId))
      .returning();
    return result[0];
  }

  // Announcement methods
  async createAnnouncement(post: InsertCommunityPost): Promise<CommunityPost> {
    const result = await db.insert(communityPosts).values(post).returning();
    return result[0];
  }

  async getAnnouncements(): Promise<CommunityPost[]> {
    return await db
      .select()
      .from(communityPosts)
      .orderBy(desc(communityPosts.isPinned), desc(communityPosts.createdAt));
  }

  async deleteAnnouncement(id: string): Promise<boolean> {
    const result = await db.delete(communityPosts).where(eq(communityPosts.id, id)).returning();
    return result.length > 0;
  }

  async updateAnnouncement(id: string, updates: Partial<CommunityPost>): Promise<CommunityPost | undefined> {
    const result = await db
      .update(communityPosts)
      .set(updates)
      .where(eq(communityPosts.id, id))
      .returning();
    return result[0];
  }

  // Workouts
  async createWorkout(workout: InsertWorkout): Promise<Workout> {
    const result = await db.insert(workouts).values(workout).returning();
    return result[0];
  }

  async getWorkoutsByMember(memberId: string): Promise<Workout[]> {
    return await db.select().from(workouts).where(eq(workouts.memberId, memberId)).orderBy(desc(workouts.createdAt));
  }

  async getWorkout(id: string): Promise<Workout | undefined> {
    const result = await db.select().from(workouts).where(eq(workouts.id, id)).limit(1);
    return result[0];
  }

  async deleteWorkout(id: string): Promise<boolean> {
    // First delete exercises
    await db.delete(workoutExercises).where(eq(workoutExercises.workoutId, id));
    const result = await db.delete(workouts).where(eq(workouts.id, id)).returning();
    return result.length > 0;
  }

  // Workout Exercises
  async createWorkoutExercise(exercise: InsertWorkoutExercise): Promise<WorkoutExercise> {
    const result = await db.insert(workoutExercises).values(exercise).returning();
    return result[0];
  }

  async getWorkoutExercises(workoutId: string): Promise<WorkoutExercise[]> {
    return await db.select().from(workoutExercises).where(eq(workoutExercises.workoutId, workoutId));
  }

  async deleteWorkoutExercise(id: string): Promise<boolean> {
    const result = await db.delete(workoutExercises).where(eq(workoutExercises.id, id)).returning();
    return result.length > 0;
  }

  // Personal Records
  async createPersonalRecord(record: InsertPersonalRecord): Promise<PersonalRecord> {
    const result = await db.insert(personalRecords).values(record).returning();
    return result[0];
  }

  async getPersonalRecords(memberId: string): Promise<PersonalRecord[]> {
    return await db.select().from(personalRecords).where(eq(personalRecords.memberId, memberId)).orderBy(desc(personalRecords.createdAt));
  }

  async getBestPersonalRecord(memberId: string, exerciseName: string): Promise<PersonalRecord | undefined> {
    const result = await db
      .select()
      .from(personalRecords)
      .where(sql`${personalRecords.memberId} = ${memberId} AND ${personalRecords.exerciseName} = ${exerciseName}`)
      .orderBy(desc(personalRecords.weight))
      .limit(1);
    return result[0];
  }

  async deletePersonalRecord(id: string): Promise<boolean> {
    const result = await db.delete(personalRecords).where(eq(personalRecords.id, id)).returning();
    return result.length > 0;
  }

  // Body Measurements
  async createBodyMeasurement(measurement: InsertBodyMeasurement): Promise<BodyMeasurement> {
    const result = await db.insert(bodyMeasurements).values(measurement).returning();
    return result[0];
  }

  async getBodyMeasurements(memberId: string): Promise<BodyMeasurement[]> {
    return await db.select().from(bodyMeasurements).where(eq(bodyMeasurements.memberId, memberId)).orderBy(desc(bodyMeasurements.createdAt));
  }

  // Leaderboard - get top members by XP
  async getLeaderboard(limit: number = 10): Promise<MemberStats[]> {
    return await db.select().from(memberStats).orderBy(desc(memberStats.totalXp)).limit(limit);
  }
}

export const storage = new DatabaseStorage();
