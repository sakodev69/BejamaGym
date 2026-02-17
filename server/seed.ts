import { drizzle } from "drizzle-orm/node-postgres";
import pkg from "pg";
const { Pool } = pkg;
import { users } from "@shared/schema";
import bcrypt from "bcryptjs";

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

const db = drizzle(pool);

async function seed() {
  console.log("🌱 Seeding database...");

  // Hash passwords
  const adminPassword = await bcrypt.hash("1234", 10);
  const memberPassword = await bcrypt.hash("password", 10);

  const today = new Date().toISOString().split('T')[0];

  // Insert admin user
  await db.insert(users).values({
    username: "admin",
    password: adminPassword,
    role: "admin",
    fullName: "System Administrator",
    phone: "+964 770 000 0001",
    membershipType: null,
    daysRemaining: null,
    joinDate: today,
    lastPaymentDate: null,
    status: null,
  }).onConflictDoNothing();

  // Insert demo members
  const demoMembers = [
    {
      username: "john_doe",
      password: memberPassword,
      role: "member",
      fullName: "John Doe",
      phone: "+964 770 123 4567",
      membershipType: "Monthly",
      daysRemaining: 12,
      status: "Active",
      joinDate: "2025-01-01",
      lastPaymentDate: "2026-01-05",
    },
    {
      username: "sarah_connor",
      password: memberPassword,
      role: "member",
      fullName: "Sarah Connor",
      phone: "+964 750 987 6543",
      membershipType: "Annual",
      daysRemaining: 130,
      status: "Active",
      joinDate: "2025-06-15",
      lastPaymentDate: "2025-06-15",
    },
    {
      username: "mike_tyson",
      password: memberPassword,
      role: "member",
      fullName: "Mike Tyson",
      phone: "+964 780 555 1212",
      membershipType: "3-Month",
      daysRemaining: 3,
      status: "Expiring Soon",
      joinDate: "2025-11-01",
      lastPaymentDate: "2025-11-01",
    },
    {
      username: "expired_user",
      password: memberPassword,
      role: "member",
      fullName: "Expired User",
      phone: "+964 770 000 0000",
      membershipType: "Monthly",
      daysRemaining: 0,
      status: "Expired",
      joinDate: "2025-01-01",
      lastPaymentDate: "2025-12-01",
    },
  ];

  for (const member of demoMembers) {
    await db.insert(users).values(member).onConflictDoNothing();
  }

  console.log("✅ Database seeded successfully!");
  console.log("\nDefault credentials:");
  console.log("  Admin: username=admin, password=1234");
  console.log("  Member: username=john_doe, password=password");
  
  await pool.end();
  process.exit(0);
}

seed().catch((error) => {
  console.error("❌ Seed failed:", error);
  process.exit(1);
});
