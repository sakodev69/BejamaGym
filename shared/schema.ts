import { sql } from "drizzle-orm";
import { pgTable, text, varchar, integer, timestamp, boolean, real } from "drizzle-orm/pg-core";
import { createInsertSchema, createSelectSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
  role: text("role").notNull(), // 'admin' or 'member'
  fullName: text("full_name").notNull(),
  phone: text("phone"),
  email: text("email"),
  address: text("address"),
  dateOfBirth: text("date_of_birth"),
  emergencyContact: text("emergency_contact"),
  notes: text("notes"),
  membershipType: text("membership_type"), // 'Monthly', '3-Month', '6-Month', 'Annual'
  daysRemaining: integer("days_remaining").default(0),
  joinDate: text("join_date"),
  lastPaymentDate: text("last_payment_date"),
  status: text("status"), // 'Active', 'Expired', 'Expiring Soon', 'Frozen'
  isFrozen: boolean("is_frozen").default(false),
  frozenAt: text("frozen_at"),
  tag: text("tag"), // 'VIP', 'At Risk', 'New'
  profilePicture: text("profile_picture"),
  theme: text("theme"), // 'light' or 'dark'
  accessibilityMode: boolean("accessibility_mode").default(false),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// Insert schema - omit auto-generated fields
export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const selectUserSchema = createSelectSchema(users);

// Types
export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;

// Activity log for admin actions
export const activityLogs = pgTable("activity_logs", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  adminId: text("admin_id").notNull(),
  memberId: text("member_id").notNull(),
  action: text("action").notNull(), // 'add_days', 'renew', 'delete', 'create', 'edit'
  details: text("details"), // JSON string with action details
  timestamp: timestamp("timestamp").defaultNow().notNull(),
});

export const insertActivityLogSchema = createInsertSchema(activityLogs).omit({
  id: true,
  timestamp: true,
});

export type InsertActivityLog = z.infer<typeof insertActivityLogSchema>;
export type ActivityLog = typeof activityLogs.$inferSelect;

// Check-ins - Track member gym attendance
export const checkIns = pgTable("check_ins", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  memberId: text("member_id").notNull(),
  checkInTime: timestamp("check_in_time").defaultNow().notNull(),
  workoutType: text("workout_type"), // 'push', 'pull', 'legs', 'cardio'
});

export const insertCheckInSchema = createInsertSchema(checkIns).omit({
  id: true,
});

export type InsertCheckIn = z.infer<typeof insertCheckInSchema>;
export type CheckIn = typeof checkIns.$inferSelect;

// Progress entries - Track member physical progress
export const progressEntries = pgTable("progress_entries", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  memberId: text("member_id").notNull(),
  date: text("date").notNull(), // YYYY-MM-DD format
  weight: real("weight"), // in kg
  bodyFatPercentage: real("body_fat_percentage"),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertProgressEntrySchema = createInsertSchema(progressEntries).omit({
  id: true,
  createdAt: true,
});

export type InsertProgressEntry = z.infer<typeof insertProgressEntrySchema>;
export type ProgressEntry = typeof progressEntries.$inferSelect;

// Goals - Member personal goals
export const goals = pgTable("goals", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  memberId: text("member_id").notNull(),
  goalType: text("goal_type").notNull(), // 'fat_loss', 'muscle_gain', 'cardio', 'strength', 'general'
  description: text("description").notNull(),
  targetDate: text("target_date"),
  status: text("status").notNull(), // 'active', 'completed', 'abandoned'
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertGoalSchema = createInsertSchema(goals).omit({
  id: true,
  createdAt: true,
});

export type InsertGoal = z.infer<typeof insertGoalSchema>;
export type Goal = typeof goals.$inferSelect;

// Achievements - Earned badges/achievements
export const achievements = pgTable("achievements", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  memberId: text("member_id").notNull(),
  achievementType: text("achievement_type").notNull(), // '7_day_streak', '30_day_streak', 'comeback_king', 'first_checkin', etc.
  earnedAt: timestamp("earned_at").defaultNow().notNull(),
  xpAwarded: integer("xp_awarded").default(0).notNull(),
});

export const insertAchievementSchema = createInsertSchema(achievements).omit({
  id: true,
  earnedAt: true,
});

export type InsertAchievement = z.infer<typeof insertAchievementSchema>;
export type Achievement = typeof achievements.$inferSelect;

// Member stats - Aggregated member statistics (updated on check-in)
export const memberStats = pgTable("member_stats", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  memberId: text("member_id").notNull().unique(),
  currentStreak: integer("current_streak").default(0).notNull(),
  longestStreak: integer("longest_streak").default(0).notNull(),
  totalCheckIns: integer("total_check_ins").default(0).notNull(),
  totalXp: integer("total_xp").default(0).notNull(),
  level: integer("level").default(1).notNull(),
  lastCheckInDate: text("last_check_in_date"),
  memberTag: text("member_tag"), // 'beginner', 'regular', 'hardcore'
});

export const insertMemberStatsSchema = createInsertSchema(memberStats).omit({
  id: true,
});

export type InsertMemberStats = z.infer<typeof insertMemberStatsSchema>;
export type MemberStats = typeof memberStats.$inferSelect;

// Daily tips - Motivational content/tips
export const dailyTips = pgTable("daily_tips", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  category: text("category").notNull(), // 'motivation', 'sleep', 'hydration', 'recovery', 'workout'
  content: text("content").notNull(),
  isActive: boolean("is_active").default(true).notNull(),
});

export const insertDailyTipSchema = createInsertSchema(dailyTips).omit({
  id: true,
});

export type InsertDailyTip = z.infer<typeof insertDailyTipSchema>;
export type DailyTip = typeof dailyTips.$inferSelect;

// Challenges - Weekly/monthly gym challenges
export const challenges = pgTable("challenges", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  title: text("title").notNull(),
  description: text("description").notNull(),
  startDate: text("start_date").notNull(),
  endDate: text("end_date").notNull(),
  goalType: text("goal_type").notNull(), // 'attendance', 'streak', etc.
  goalValue: integer("goal_value").notNull(),
  xpReward: integer("xp_reward").notNull(),
  isActive: boolean("is_active").default(true).notNull(),
});

export const insertChallengeSchema = createInsertSchema(challenges).omit({
  id: true,
});

export type InsertChallenge = z.infer<typeof insertChallengeSchema>;
export type Challenge = typeof challenges.$inferSelect;

// Challenge participants - Members participating in challenges
export const challengeParticipants = pgTable("challenge_participants", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  challengeId: text("challenge_id").notNull(),
  memberId: text("member_id").notNull(),
  progress: integer("progress").default(0).notNull(),
  completed: boolean("completed").default(false).notNull(),
  joinedAt: timestamp("joined_at").defaultNow().notNull(),
});

export const insertChallengeParticipantSchema = createInsertSchema(challengeParticipants).omit({
  id: true,
  joinedAt: true,
});

export type InsertChallengeParticipant = z.infer<typeof insertChallengeParticipantSchema>;
export type ChallengeParticipant = typeof challengeParticipants.$inferSelect;

// Community posts - Admin announcements/community wall
export const communityPosts = pgTable("community_posts", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  adminId: text("admin_id").notNull(),
  title: text("title").notNull(),
  content: text("content").notNull(),
  isPinned: boolean("is_pinned").default(false).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertCommunityPostSchema = createInsertSchema(communityPosts).omit({
  id: true,
  createdAt: true,
});

export type InsertCommunityPost = z.infer<typeof insertCommunityPostSchema>;
export type CommunityPost = typeof communityPosts.$inferSelect;

// Staff notes - Private admin notes about members
export const staffNotes = pgTable("staff_notes", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  adminId: text("admin_id").notNull(),
  memberId: text("member_id").notNull(),
  note: text("note").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertStaffNoteSchema = createInsertSchema(staffNotes).omit({
  id: true,
  createdAt: true,
});

export type InsertStaffNote = z.infer<typeof insertStaffNoteSchema>;
export type StaffNote = typeof staffNotes.$inferSelect;

// Workouts - Member workout sessions
export const workouts = pgTable("workouts", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  memberId: text("member_id").notNull(),
  name: text("name").notNull(), // e.g., "Push Day", "Leg Day"
  date: text("date").notNull(), // YYYY-MM-DD
  duration: integer("duration"), // minutes
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertWorkoutSchema = createInsertSchema(workouts).omit({
  id: true,
  createdAt: true,
});

export type InsertWorkout = z.infer<typeof insertWorkoutSchema>;
export type Workout = typeof workouts.$inferSelect;

// Workout exercises - Exercises within a workout
export const workoutExercises = pgTable("workout_exercises", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  workoutId: text("workout_id").notNull(),
  exerciseName: text("exercise_name").notNull(),
  sets: integer("sets"),
  reps: integer("reps"),
  weight: real("weight"), // kg or lbs
  notes: text("notes"),
});

export const insertWorkoutExerciseSchema = createInsertSchema(workoutExercises).omit({
  id: true,
});

export type InsertWorkoutExercise = z.infer<typeof insertWorkoutExerciseSchema>;
export type WorkoutExercise = typeof workoutExercises.$inferSelect;

// Personal Records - Track best lifts
export const personalRecords = pgTable("personal_records", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  memberId: text("member_id").notNull(),
  exerciseName: text("exercise_name").notNull(), // "Bench Press", "Squat", "Deadlift"
  weight: real("weight").notNull(), // kg
  reps: integer("reps").default(1), // typically 1 for 1RM
  date: text("date").notNull(),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertPersonalRecordSchema = createInsertSchema(personalRecords).omit({
  id: true,
  createdAt: true,
});

export type InsertPersonalRecord = z.infer<typeof insertPersonalRecordSchema>;
export type PersonalRecord = typeof personalRecords.$inferSelect;

// Body Measurements - Detailed body tracking
export const bodyMeasurements = pgTable("body_measurements", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  memberId: text("member_id").notNull(),
  date: text("date").notNull(),
  weight: real("weight"), // kg
  bodyFat: real("body_fat"), // percentage
  chest: real("chest"), // cm
  waist: real("waist"), // cm
  hips: real("hips"), // cm
  arms: real("arms"), // cm
  thighs: real("thighs"), // cm
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertBodyMeasurementSchema = createInsertSchema(bodyMeasurements).omit({
  id: true,
  createdAt: true,
});

export type InsertBodyMeasurement = z.infer<typeof insertBodyMeasurementSchema>;
export type BodyMeasurement = typeof bodyMeasurements.$inferSelect;
