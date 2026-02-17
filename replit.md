# BEJAMA GYM - Membership Management System

## Overview

BEJAMA GYM is a modern gym membership management platform designed to be a fitness companion, not just a subscription tracker. It features member check-ins with streak tracking, daily motivation, achievement systems, and comprehensive admin tools. The system emphasizes data persistence with all data stored server-side in PostgreSQL.

## User Preferences

Preferred communication style: Simple, everyday language.
Design preferences: Clean, modern, energetic gym vibe with white/light backgrounds and purple/blue accents.

## Recent Changes (February 2026)

- **Mobile-First Admin Redesign**: Complete rewrite with card-based member list, member detail view, and mobile-first responsive design
- **Card-Based Member List**: Members shown as tappable cards with avatar, name, status dot, days remaining (not tables/numbers)
- **Profile Pictures**: Optional photo upload (base64), auto-crop preview, gradient initials as default avatar
- **Member Detail View**: Full profile page with breadcrumbs, sectioned editing (Info, Membership, Attendance, Notes)
- **Day Management**: Quick buttons (+7, +30, -1) plus custom input, instant updates
- **Mobile UX**: Floating action button, sticky bulk action bar, full-screen dialogs, smooth page transitions
- **Premium Animations**: Framer Motion card entrance, hover lift, status dot pulse, expiring member avatar ring
- **Bulk Actions**: Select multiple members, add days, freeze, tag as VIP/At Risk
- **Activity Log**: Full admin action history with filtering
- **Login Page Optimization**: Replaced heavy aurora animations with GPU-accelerated CSS (orbs, pulse rings, floating lines)
- **Workout Tracking**: Members can log workouts with exercises, sets, reps, and weights
- **Personal Records (PRs)**: Track best lifts for Bench Press, Squat, Deadlift and more
- **Body Progress**: Log body measurements (weight, body fat, chest, waist, etc.) with trend charts
- **Leaderboard**: Competitive rankings showing top members by XP, streaks, and check-ins with podium display
- **Check-in System**: Members can check in once per day, with streak tracking and XP rewards
- **Announcements System**: Admins can create/pin/delete announcements visible to all members
- **Dark/Light Mode**: Theme toggle with localStorage persistence

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Routing**: Wouter (lightweight client-side routing)
- **State Management**: TanStack React Query for server state, React Context for auth and theme
- **UI Components**: shadcn/ui component library built on Radix UI primitives
- **Styling**: Tailwind CSS v4 with custom theme variables (supports dark mode)
- **Fonts**: Montserrat (headers) and Inter (body text)
- **Animations**: Framer Motion for smooth UI transitions, CSS keyframes for continuous animations

### Backend Architecture
- **Runtime**: Node.js with Express.js
- **Language**: TypeScript compiled with tsx
- **API Design**: RESTful endpoints under `/api/` prefix
- **Authentication**: Username/password with bcryptjs password hashing
- **Session Storage**: Client-side sessionStorage for auth tokens

### Data Storage
- **Database**: PostgreSQL (required via DATABASE_URL environment variable)
- **ORM**: Drizzle ORM with drizzle-zod for schema validation
- **Schema Location**: `shared/schema.ts` contains all table definitions
- **Tables**:
  - `users` - Members and admins with membership details, theme preferences
  - `activity_logs` - Admin action tracking for audit purposes
  - `check_ins` - Member gym attendance records
  - `member_stats` - Aggregated stats (streak, XP, level, total check-ins)
  - `community_posts` - Admin announcements
  - `workouts` - Workout sessions (name, date, duration, notes)
  - `workout_exercises` - Exercises within workouts (sets, reps, weight)
  - `personal_records` - Personal best lifts (exercise, weight, date)
  - `body_measurements` - Body tracking (weight, body fat, chest, waist, etc.)
  - `progress_entries` - Weight/body fat tracking
  - `goals` - Personal member goals
  - `achievements` - Earned badges
  - `challenges` - Gym challenges
  - `daily_tips` - Motivational content
  - `staff_notes` - Private admin notes

### API Endpoints

**Authentication**
- `POST /api/auth/login` - User login
- `GET /api/auth/me/:userId` - Refresh user data
- `POST /api/seed` - Initialize demo accounts

**Members**
- `GET /api/members` - List all members (admin)
- `POST /api/members` - Create new member (extended: email, address, DOB, emergency contact, notes)
- `PATCH /api/members/:id` - Update member
- `DELETE /api/members/:id` - Delete member
- `POST /api/members/:id/add-days` - Add days to membership
- `POST /api/members/:id/subtract-days` - Subtract days from membership
- `POST /api/members/:id/freeze` - Freeze membership (pause days)
- `POST /api/members/:id/unfreeze` - Unfreeze membership (resume)

**Check-ins**
- `POST /api/check-in` - Member check-in (validates membership, one per day)
- `GET /api/check-ins/:memberId` - Get check-in history
- `GET /api/member-stats/:memberId` - Get streak/XP stats
- `POST /api/admin/check-in/:memberId` - Admin manual check-in
- `GET /api/admin/check-ins/today` - Get today's check-ins count

**Announcements**
- `GET /api/announcements` - Get all announcements
- `POST /api/announcements` - Create announcement (admin)
- `PATCH /api/announcements/:id` - Update announcement
- `DELETE /api/announcements/:id` - Delete announcement

**Workouts**
- `POST /api/workouts` - Create workout with exercises
- `GET /api/workouts/:memberId` - Get member's workouts
- `GET /api/workout/:id` - Get workout with exercises
- `DELETE /api/workouts/:id` - Delete workout

**Personal Records**
- `POST /api/personal-records` - Create personal record
- `GET /api/personal-records/:memberId` - Get member's PRs
- `DELETE /api/personal-records/:id` - Delete personal record

**Body Measurements**
- `POST /api/body-measurements` - Create body measurement
- `GET /api/body-measurements/:memberId` - Get member's measurements

**Leaderboard**
- `GET /api/leaderboard` - Get gym leaderboard (top members by XP)

### Key Design Decisions

1. **Server as Single Source of Truth**: All data must be stored and retrieved from the database. Client-side state is only for temporary UI purposes.

2. **Shared Schema**: Database schema in `shared/schema.ts` is accessible to both client and server for type-safe API contracts.

3. **Role-Based Access**: "admin" and "member" roles with different dashboard views.

4. **Streak Logic**: Check-in on consecutive days increments streak; missed day resets to 1. XP: 10 base + 5 bonus if streak > 7.

5. **Theme System**: Dark/light mode with CSS variables and localStorage persistence.

## Demo Accounts

- **Admin**: username: `admin`, password: `1234`
- **Member**: username: `john_doe`, password: `password`

To seed production database after publishing: `POST https://your-app.replit.app/api/seed`

## External Dependencies

### Database
- **PostgreSQL**: Primary data store, connection via `DATABASE_URL` environment variable
- **Drizzle Kit**: Database migrations with `npm run db:push`

### Third-Party Libraries
- **bcryptjs**: Password hashing
- **date-fns**: Date formatting and manipulation
- **zod**: Runtime validation for API inputs

### UI Dependencies
- **Radix UI**: Accessible UI primitives
- **Lucide React**: Icon library
- **Framer Motion**: Animation library
- **class-variance-authority**: Component variant management
- **tailwind-merge**: Utility class merging
