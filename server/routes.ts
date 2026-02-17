import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import bcrypt from "bcryptjs";
import { insertUserSchema } from "@shared/schema";
import { z } from "zod";

// Helper to calculate status based on days remaining
function calculateStatus(days: number): string {
  if (days <= 0) return 'Expired';
  if (days <= 5) return 'Expiring Soon';
  return 'Active';
}

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  
  // ============ HEALTH CHECK ============
  app.get("/api/health", async (_req, res) => {
    try {
      // Check database connection
      const testUser = await storage.getUserByUsername("admin");
      return res.json({ 
        status: "ok", 
        database: testUser ? "connected" : "empty",
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      console.error("Health check failed:", error);
      return res.status(500).json({ status: "error", message: "Database connection failed" });
    }
  });

  // ============ SEED DATABASE (run once to create demo accounts) ============
  app.post("/api/seed", async (_req, res) => {
    try {
      // Check if admin already exists
      const existingAdmin = await storage.getUserByUsername("admin");
      if (existingAdmin) {
        return res.json({ message: "Database already seeded", seeded: false });
      }

      // Create admin account - password: 1234
      const adminPassword = await bcrypt.hash("1234", 10);
      await storage.createUser({
        username: "admin",
        password: adminPassword,
        role: "admin",
        fullName: "System Administrator",
        phone: "+964 770 000 0001",
        membershipType: null,
        daysRemaining: null,
        joinDate: new Date().toISOString().split('T')[0],
        lastPaymentDate: null,
        status: null,
      });

      // Create demo member - password: password
      const memberPassword = await bcrypt.hash("password", 10);
      await storage.createUser({
        username: "john_doe",
        password: memberPassword,
        role: "member",
        fullName: "John Doe",
        phone: "+964 770 123 4567",
        membershipType: "Monthly",
        daysRemaining: 12,
        joinDate: "2025-01-01",
        lastPaymentDate: "2026-01-05",
        status: "Active",
      });

      await storage.createUser({
        username: "sarah_connor",
        password: memberPassword,
        role: "member",
        fullName: "Sarah Connor",
        phone: "+964 750 987 6543",
        membershipType: "Annual",
        daysRemaining: 130,
        joinDate: "2025-06-15",
        lastPaymentDate: "2025-06-15",
        status: "Active",
      });

      return res.json({ message: "Database seeded successfully", seeded: true });
    } catch (error) {
      console.error("Seed error:", error);
      return res.status(500).json({ error: "Failed to seed database" });
    }
  });

  // ============ AUTHENTICATION ============
  
  // Login endpoint
  app.post("/api/auth/login", async (req, res) => {
    try {
      const { username, password } = req.body;
      
      if (!username || !password) {
        return res.status(400).json({ error: "Username and password required" });
      }

      const user = await storage.getUserByUsername(username);
      
      if (!user) {
        return res.status(401).json({ error: "Invalid credentials" });
      }

      // Compare password
      const isValid = await bcrypt.compare(password, user.password);
      
      if (!isValid) {
        return res.status(401).json({ error: "Invalid credentials" });
      }

      // Don't send password back to client
      const { password: _, ...userWithoutPassword } = user;
      
      return res.json({ user: userWithoutPassword });
    } catch (error) {
      console.error("Login error:", error);
      return res.status(500).json({ error: "Login failed" });
    }
  });

  // Get current user (refresh data)
  app.get("/api/auth/me/:userId", async (req, res) => {
    try {
      const { userId } = req.params;
      const user = await storage.getUser(userId);
      
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }

      const { password: _, ...userWithoutPassword } = user;
      return res.json({ user: userWithoutPassword });
    } catch (error) {
      console.error("Get user error:", error);
      return res.status(500).json({ error: "Failed to fetch user" });
    }
  });

  // ============ MEMBER MANAGEMENT ============
  
  // Get all members (admin only)
  app.get("/api/members", async (req, res) => {
    try {
      const members = await storage.getAllMembers();
      
      // Remove passwords from response
      const membersWithoutPasswords = members.map(({ password, ...member }) => member);
      
      return res.json({ members: membersWithoutPasswords });
    } catch (error) {
      console.error("Get members error:", error);
      return res.status(500).json({ error: "Failed to fetch members" });
    }
  });

  // Search members
  app.get("/api/members/search", async (req, res) => {
    try {
      const query = req.query.q as string;
      
      if (!query) {
        return res.status(400).json({ error: "Search query required" });
      }

      const members = await storage.searchMembers(query);
      const membersWithoutPasswords = members.map(({ password, ...member }) => member);
      
      return res.json({ members: membersWithoutPasswords });
    } catch (error) {
      console.error("Search members error:", error);
      return res.status(500).json({ error: "Failed to search members" });
    }
  });

  // Create new member
  app.post("/api/members", async (req, res) => {
    try {
      const { username, password, fullName, phone, email, address, dateOfBirth, emergencyContact, notes, profilePicture, membershipType, daysRemaining, role } = req.body;
      
      // Validate required fields
      if (!username || !password || !fullName || !membershipType) {
        return res.status(400).json({ error: "Missing required fields" });
      }

      // Check if username already exists
      const existing = await storage.getUserByUsername(username);
      if (existing) {
        return res.status(400).json({ error: "Username already exists" });
      }

      // Hash password
      const hashedPassword = await bcrypt.hash(password, 10);
      
      const today = new Date().toISOString().split('T')[0];
      const days = daysRemaining || 0;
      const status = calculateStatus(days);

      const newMember = await storage.createUser({
        username,
        password: hashedPassword,
        fullName,
        phone: phone || null,
        email: email || null,
        address: address || null,
        dateOfBirth: dateOfBirth || null,
        emergencyContact: emergencyContact || null,
        notes: notes || null,
        profilePicture: profilePicture || null,
        membershipType,
        daysRemaining: days,
        role: role || 'member',
        joinDate: today,
        lastPaymentDate: today,
        status,
      });

      const { password: _, ...memberWithoutPassword } = newMember;
      return res.status(201).json({ member: memberWithoutPassword });
    } catch (error) {
      console.error("Create member error:", error);
      return res.status(500).json({ error: "Failed to create member" });
    }
  });

  // Update member
  app.patch("/api/members/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const updates = req.body;

      // If updating password, hash it
      if (updates.password) {
        updates.password = await bcrypt.hash(updates.password, 10);
      }

      // Recalculate status if days are being updated
      if (updates.daysRemaining !== undefined) {
        updates.status = calculateStatus(updates.daysRemaining);
      }

      const updatedMember = await storage.updateUser(id, updates);
      
      if (!updatedMember) {
        return res.status(404).json({ error: "Member not found" });
      }

      const { password: _, ...memberWithoutPassword } = updatedMember;
      return res.json({ member: memberWithoutPassword });
    } catch (error) {
      console.error("Update member error:", error);
      return res.status(500).json({ error: "Failed to update member" });
    }
  });

  // Delete member
  app.delete("/api/members/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const success = await storage.deleteUser(id);
      
      if (!success) {
        return res.status(404).json({ error: "Member not found" });
      }

      return res.json({ success: true });
    } catch (error) {
      console.error("Delete member error:", error);
      return res.status(500).json({ error: "Failed to delete member" });
    }
  });

  // Add days to member (renew)
  app.post("/api/members/:id/add-days", async (req, res) => {
    try {
      const { id } = req.params;
      const { days, adminId } = req.body;
      
      if (!days || days <= 0) {
        return res.status(400).json({ error: "Valid days amount required" });
      }

      const updatedMember = await storage.addDaysToMember(id, days);
      
      if (!updatedMember) {
        return res.status(404).json({ error: "Member not found" });
      }

      // Log activity if adminId provided
      if (adminId) {
        await storage.createActivityLog({
          adminId,
          memberId: id,
          action: 'add_days',
          details: JSON.stringify({ daysAdded: days }),
        });
      }

      const { password: _, ...memberWithoutPassword } = updatedMember;
      return res.json({ member: memberWithoutPassword });
    } catch (error) {
      console.error("Add days error:", error);
      return res.status(500).json({ error: "Failed to add days" });
    }
  });

  // Subtract days from member
  app.post("/api/members/:id/subtract-days", async (req, res) => {
    try {
      const { id } = req.params;
      const { days, adminId } = req.body;
      
      if (!days || days <= 0) {
        return res.status(400).json({ error: "Valid days amount required" });
      }

      const member = await storage.getUser(id);
      if (!member) {
        return res.status(404).json({ error: "Member not found" });
      }

      const newDays = Math.max(0, (member.daysRemaining || 0) - days);
      const updatedMember = await storage.updateUser(id, {
        daysRemaining: newDays,
        status: calculateStatus(newDays),
      });

      if (adminId) {
        await storage.createActivityLog({
          adminId,
          memberId: id,
          action: 'subtract_days',
          details: JSON.stringify({ daysSubtracted: days }),
        });
      }

      const { password: _, ...memberWithoutPassword } = updatedMember!;
      return res.json({ member: memberWithoutPassword });
    } catch (error) {
      console.error("Subtract days error:", error);
      return res.status(500).json({ error: "Failed to subtract days" });
    }
  });

  // Freeze membership
  app.post("/api/members/:id/freeze", async (req, res) => {
    try {
      const { id } = req.params;
      const { adminId } = req.body;

      const updatedMember = await storage.updateUser(id, {
        isFrozen: true,
        frozenAt: new Date().toISOString().split('T')[0],
        status: 'Frozen',
      });

      if (!updatedMember) {
        return res.status(404).json({ error: "Member not found" });
      }

      if (adminId) {
        await storage.createActivityLog({
          adminId,
          memberId: id,
          action: 'freeze',
          details: JSON.stringify({ frozenAt: new Date().toISOString() }),
        });
      }

      const { password: _, ...memberWithoutPassword } = updatedMember;
      return res.json({ member: memberWithoutPassword });
    } catch (error) {
      console.error("Freeze error:", error);
      return res.status(500).json({ error: "Failed to freeze membership" });
    }
  });

  // Unfreeze membership
  app.post("/api/members/:id/unfreeze", async (req, res) => {
    try {
      const { id } = req.params;
      const { adminId } = req.body;

      const member = await storage.getUser(id);
      if (!member) {
        return res.status(404).json({ error: "Member not found" });
      }

      const updatedMember = await storage.updateUser(id, {
        isFrozen: false,
        frozenAt: null,
        status: calculateStatus(member.daysRemaining || 0),
      });

      if (adminId) {
        await storage.createActivityLog({
          adminId,
          memberId: id,
          action: 'unfreeze',
          details: JSON.stringify({ unfrozenAt: new Date().toISOString() }),
        });
      }

      const { password: _, ...memberWithoutPassword } = updatedMember!;
      return res.json({ member: memberWithoutPassword });
    } catch (error) {
      console.error("Unfreeze error:", error);
      return res.status(500).json({ error: "Failed to unfreeze membership" });
    }
  });

  // ============ ACTIVITY LOGS ============
  
  app.get("/api/activity-logs", async (req, res) => {
    try {
      const memberId = req.query.memberId as string | undefined;
      const logs = await storage.getActivityLogs(memberId);
      return res.json({ logs });
    } catch (error) {
      console.error("Get logs error:", error);
      return res.status(500).json({ error: "Failed to fetch logs" });
    }
  });

  // ============ CHECK-INS AND STREAKS ============

  // Helper function to check if a date is yesterday
  function isYesterday(dateStr: string): boolean {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    return dateStr === yesterday.toISOString().split('T')[0];
  }

  // Helper function to process check-in and update stats
  async function processCheckIn(memberId: string, workoutType?: string) {
    const today = new Date().toISOString().split('T')[0];

    // Create check-in record
    const checkIn = await storage.createCheckIn({
      memberId,
      workoutType: workoutType || null,
    });

    // Get or create member stats
    let stats = await storage.getMemberStats(memberId);
    
    if (!stats) {
      stats = await storage.createMemberStats({
        memberId,
        currentStreak: 1,
        longestStreak: 1,
        totalCheckIns: 1,
        totalXp: 10,
        level: 1,
        lastCheckInDate: today,
      });
    } else {
      // Calculate new streak
      let newStreak = 1;
      if (stats.lastCheckInDate && isYesterday(stats.lastCheckInDate)) {
        newStreak = stats.currentStreak + 1;
      }

      // Calculate XP (10 base + 5 bonus for streak > 7)
      const xpGained = newStreak > 7 ? 15 : 10;
      const newTotalXp = stats.totalXp + xpGained;
      const newLevel = Math.floor(newTotalXp / 100) + 1;
      const newLongestStreak = Math.max(stats.longestStreak, newStreak);

      stats = await storage.updateMemberStats(memberId, {
        currentStreak: newStreak,
        longestStreak: newLongestStreak,
        totalCheckIns: stats.totalCheckIns + 1,
        totalXp: newTotalXp,
        level: newLevel,
        lastCheckInDate: today,
      });
    }

    return { checkIn, stats };
  }

  // POST /api/check-in - Member checks in
  app.post("/api/check-in", async (req, res) => {
    try {
      const { memberId, workoutType } = req.body;

      if (!memberId) {
        return res.status(400).json({ error: "Member ID required" });
      }

      // Validate member exists and has active membership
      const member = await storage.getUser(memberId);
      if (!member) {
        return res.status(404).json({ error: "Member not found" });
      }

      if (!member.daysRemaining || member.daysRemaining <= 0) {
        return res.status(400).json({ error: "Membership expired. Please renew to check in." });
      }

      // Check if already checked in today
      const existingCheckIn = await storage.getTodayCheckIn(memberId);
      if (existingCheckIn) {
        return res.status(400).json({ error: "Already checked in today" });
      }

      const result = await processCheckIn(memberId, workoutType);
      return res.json(result);
    } catch (error) {
      console.error("Check-in error:", error);
      return res.status(500).json({ error: "Failed to check in" });
    }
  });

  // GET /api/check-ins/:memberId - Get member's check-in history
  app.get("/api/check-ins/:memberId", async (req, res) => {
    try {
      const { memberId } = req.params;
      const checkIns = await storage.getCheckInsByMember(memberId);
      return res.json({ checkIns });
    } catch (error) {
      console.error("Get check-ins error:", error);
      return res.status(500).json({ error: "Failed to fetch check-ins" });
    }
  });

  // GET /api/member-stats/:memberId - Get member's stats
  app.get("/api/member-stats/:memberId", async (req, res) => {
    try {
      const { memberId } = req.params;
      const stats = await storage.getMemberStats(memberId);
      
      if (!stats) {
        // Return default values if no stats exist
        return res.json({
          stats: {
            memberId,
            currentStreak: 0,
            longestStreak: 0,
            totalCheckIns: 0,
            totalXp: 0,
            level: 1,
            lastCheckInDate: null,
          }
        });
      }

      return res.json({ stats });
    } catch (error) {
      console.error("Get member stats error:", error);
      return res.status(500).json({ error: "Failed to fetch member stats" });
    }
  });

  // GET /api/admin/check-ins/today - Get all today's check-ins (admin)
  app.get("/api/admin/check-ins/today", async (req, res) => {
    try {
      const checkIns = await storage.getCheckInsToday();
      return res.json({ 
        count: checkIns.length,
        checkIns 
      });
    } catch (error) {
      console.error("Get today check-ins error:", error);
      return res.status(500).json({ error: "Failed to fetch today's check-ins" });
    }
  });

  // POST /api/admin/check-in/:memberId - Admin manual check-in for a member
  app.post("/api/admin/check-in/:memberId", async (req, res) => {
    try {
      const { memberId } = req.params;
      const { adminId, workoutType } = req.body;

      // Validate member exists
      const member = await storage.getUser(memberId);
      if (!member) {
        return res.status(404).json({ error: "Member not found" });
      }

      // Check if already checked in today
      const existingCheckIn = await storage.getTodayCheckIn(memberId);
      if (existingCheckIn) {
        return res.status(400).json({ error: "Member already checked in today" });
      }

      const result = await processCheckIn(memberId, workoutType);

      // Log activity if adminId provided
      if (adminId) {
        await storage.createActivityLog({
          adminId,
          memberId,
          action: 'manual_check_in',
          details: JSON.stringify({ workoutType }),
        });
      }

      return res.json(result);
    } catch (error) {
      console.error("Admin check-in error:", error);
      return res.status(500).json({ error: "Failed to process check-in" });
    }
  });

  // ============ ANNOUNCEMENTS ============

  // GET /api/announcements - Get all announcements (pinned first, then by date)
  app.get("/api/announcements", async (_req, res) => {
    try {
      const announcements = await storage.getAnnouncements();
      return res.json({ announcements });
    } catch (error) {
      console.error("Get announcements error:", error);
      return res.status(500).json({ error: "Failed to fetch announcements" });
    }
  });

  // POST /api/announcements - Create new announcement (admin only)
  app.post("/api/announcements", async (req, res) => {
    try {
      const { adminId, title, content, isPinned } = req.body;

      if (!adminId || !title || !content) {
        return res.status(400).json({ error: "adminId, title, and content are required" });
      }

      const announcement = await storage.createAnnouncement({
        adminId,
        title,
        content,
        isPinned: isPinned || false,
      });

      return res.status(201).json({ announcement });
    } catch (error) {
      console.error("Create announcement error:", error);
      return res.status(500).json({ error: "Failed to create announcement" });
    }
  });

  // DELETE /api/announcements/:id - Delete announcement (admin only)
  app.delete("/api/announcements/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const success = await storage.deleteAnnouncement(id);

      if (!success) {
        return res.status(404).json({ error: "Announcement not found" });
      }

      return res.json({ success: true });
    } catch (error) {
      console.error("Delete announcement error:", error);
      return res.status(500).json({ error: "Failed to delete announcement" });
    }
  });

  // PATCH /api/announcements/:id - Update announcement (toggle pin, edit content)
  app.patch("/api/announcements/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const updates = req.body;

      const updatedAnnouncement = await storage.updateAnnouncement(id, updates);

      if (!updatedAnnouncement) {
        return res.status(404).json({ error: "Announcement not found" });
      }

      return res.json({ announcement: updatedAnnouncement });
    } catch (error) {
      console.error("Update announcement error:", error);
      return res.status(500).json({ error: "Failed to update announcement" });
    }
  });

  // ============ WORKOUTS ============
  
  // Create workout with exercises
  app.post("/api/workouts", async (req, res) => {
    try {
      const { memberId, name, date, duration, notes, exercises } = req.body;
      
      if (!memberId || !name || !date) {
        return res.status(400).json({ error: "memberId, name, and date are required" });
      }
      
      const workout = await storage.createWorkout({ memberId, name, date, duration, notes });
      
      // Create exercises if provided
      if (exercises && Array.isArray(exercises)) {
        for (const ex of exercises) {
          await storage.createWorkoutExercise({
            workoutId: workout.id,
            exerciseName: ex.exerciseName,
            sets: ex.sets,
            reps: ex.reps,
            weight: ex.weight,
            notes: ex.notes,
          });
        }
      }
      
      return res.status(201).json({ workout });
    } catch (error) {
      console.error("Create workout error:", error);
      return res.status(500).json({ error: "Failed to create workout" });
    }
  });
  
  // Get member's workouts
  app.get("/api/workouts/:memberId", async (req, res) => {
    try {
      const { memberId } = req.params;
      const workouts = await storage.getWorkoutsByMember(memberId);
      return res.json({ workouts });
    } catch (error) {
      console.error("Get workouts error:", error);
      return res.status(500).json({ error: "Failed to fetch workouts" });
    }
  });
  
  // Get workout with exercises
  app.get("/api/workout/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const workout = await storage.getWorkout(id);
      if (!workout) {
        return res.status(404).json({ error: "Workout not found" });
      }
      const exercises = await storage.getWorkoutExercises(id);
      return res.json({ workout, exercises });
    } catch (error) {
      console.error("Get workout error:", error);
      return res.status(500).json({ error: "Failed to fetch workout" });
    }
  });
  
  // Delete workout
  app.delete("/api/workouts/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const success = await storage.deleteWorkout(id);
      if (!success) {
        return res.status(404).json({ error: "Workout not found" });
      }
      return res.json({ success: true });
    } catch (error) {
      console.error("Delete workout error:", error);
      return res.status(500).json({ error: "Failed to delete workout" });
    }
  });
  
  // ============ PERSONAL RECORDS ============
  
  // Create personal record
  app.post("/api/personal-records", async (req, res) => {
    try {
      const { memberId, exerciseName, weight, reps, date, notes } = req.body;
      
      if (!memberId || !exerciseName || !weight || !date) {
        return res.status(400).json({ error: "memberId, exerciseName, weight, and date are required" });
      }
      
      const record = await storage.createPersonalRecord({ memberId, exerciseName, weight, reps, date, notes });
      return res.status(201).json({ record });
    } catch (error) {
      console.error("Create PR error:", error);
      return res.status(500).json({ error: "Failed to create personal record" });
    }
  });
  
  // Get member's personal records
  app.get("/api/personal-records/:memberId", async (req, res) => {
    try {
      const { memberId } = req.params;
      const records = await storage.getPersonalRecords(memberId);
      return res.json({ records });
    } catch (error) {
      console.error("Get PRs error:", error);
      return res.status(500).json({ error: "Failed to fetch personal records" });
    }
  });
  
  // Delete personal record
  app.delete("/api/personal-records/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const success = await storage.deletePersonalRecord(id);
      if (!success) {
        return res.status(404).json({ error: "Personal record not found" });
      }
      return res.json({ success: true });
    } catch (error) {
      console.error("Delete PR error:", error);
      return res.status(500).json({ error: "Failed to delete personal record" });
    }
  });
  
  // ============ BODY MEASUREMENTS ============
  
  // Create body measurement
  app.post("/api/body-measurements", async (req, res) => {
    try {
      const { memberId, date, weight, bodyFat, chest, waist, hips, arms, thighs, notes } = req.body;
      
      if (!memberId || !date) {
        return res.status(400).json({ error: "memberId and date are required" });
      }
      
      const measurement = await storage.createBodyMeasurement({ 
        memberId, date, weight, bodyFat, chest, waist, hips, arms, thighs, notes 
      });
      return res.status(201).json({ measurement });
    } catch (error) {
      console.error("Create measurement error:", error);
      return res.status(500).json({ error: "Failed to create body measurement" });
    }
  });
  
  // Get member's body measurements
  app.get("/api/body-measurements/:memberId", async (req, res) => {
    try {
      const { memberId } = req.params;
      const measurements = await storage.getBodyMeasurements(memberId);
      return res.json({ measurements });
    } catch (error) {
      console.error("Get measurements error:", error);
      return res.status(500).json({ error: "Failed to fetch body measurements" });
    }
  });
  
  // ============ LEADERBOARD ============
  
  // Get gym leaderboard
  app.get("/api/leaderboard", async (req, res) => {
    try {
      const limit = parseInt(req.query.limit as string) || 10;
      const stats = await storage.getLeaderboard(limit);
      
      // Get user info for each stat
      const leaderboard = await Promise.all(
        stats.map(async (stat) => {
          const user = await storage.getUser(stat.memberId);
          return {
            ...stat,
            fullName: user?.fullName || 'Unknown',
            username: user?.username || 'unknown',
          };
        })
      );
      
      return res.json({ leaderboard });
    } catch (error) {
      console.error("Get leaderboard error:", error);
      return res.status(500).json({ error: "Failed to fetch leaderboard" });
    }
  });

  return httpServer;
}
