// API client for BEJAMA GYM backend

export interface User {
  id: string;
  username: string;
  role: 'admin' | 'member';
  fullName: string;
  phone?: string | null;
  email?: string | null;
  address?: string | null;
  dateOfBirth?: string | null;
  emergencyContact?: string | null;
  notes?: string | null;
  membershipType?: string | null;
  daysRemaining?: number | null;
  joinDate?: string | null;
  lastPaymentDate?: string | null;
  status?: string | null;
  isFrozen?: boolean | null;
  frozenAt?: string | null;
  tag?: string | null;
  profilePicture?: string | null;
}

export interface Member extends User {
  role: 'member';
  membershipType: string;
  daysRemaining: number;
  joinDate: string;
  lastPaymentDate: string;
  status: string;
}

export interface ActivityLog {
  id: string;
  adminId: string;
  memberId: string;
  action: string;
  details?: string | null;
  timestamp: string;
}

// Auth API
export async function login(username: string, password: string): Promise<User> {
  const response = await fetch('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Login failed');
  }

  const data = await response.json();
  return data.user;
}

export async function refreshUser(userId: string): Promise<User> {
  const response = await fetch(`/api/auth/me/${userId}`);
  
  if (!response.ok) {
    throw new Error('Failed to fetch user');
  }

  const data = await response.json();
  return data.user;
}

// Members API
export async function getAllMembers(): Promise<Member[]> {
  const response = await fetch('/api/members');
  
  if (!response.ok) {
    throw new Error('Failed to fetch members');
  }

  const data = await response.json();
  return data.members;
}

export async function getActivityLogs(memberId?: string): Promise<ActivityLog[]> {
  const url = memberId ? `/api/activity-logs?memberId=${memberId}` : '/api/activity-logs';
  const response = await fetch(url);
  if (!response.ok) throw new Error('Failed to fetch activity logs');
  const data = await response.json();
  return data.logs;
}

export async function subtractDaysFromMember(memberId: string, days: number, adminId?: string): Promise<Member> {
  const response = await fetch(`/api/members/${memberId}/subtract-days`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ days, adminId }),
  });
  if (!response.ok) throw new Error('Failed to subtract days');
  const data = await response.json();
  return data.member;
}

export async function freezeMember(memberId: string, adminId?: string): Promise<Member> {
  const response = await fetch(`/api/members/${memberId}/freeze`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ adminId }),
  });
  if (!response.ok) throw new Error('Failed to freeze membership');
  const data = await response.json();
  return data.member;
}

export async function unfreezeMember(memberId: string, adminId?: string): Promise<Member> {
  const response = await fetch(`/api/members/${memberId}/unfreeze`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ adminId }),
  });
  if (!response.ok) throw new Error('Failed to unfreeze membership');
  const data = await response.json();
  return data.member;
}

export async function createMember(memberData: {
  username: string;
  password: string;
  fullName: string;
  phone?: string;
  email?: string;
  address?: string;
  dateOfBirth?: string;
  emergencyContact?: string;
  notes?: string;
  profilePicture?: string;
  membershipType: string;
  daysRemaining: number;
}): Promise<Member> {
  const response = await fetch('/api/members', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...memberData, role: 'member' }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Failed to create member');
  }

  const data = await response.json();
  return data.member;
}

export async function updateMember(id: string, updates: Partial<Member>): Promise<Member> {
  const response = await fetch(`/api/members/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(updates),
  });

  if (!response.ok) {
    throw new Error('Failed to update member');
  }

  const data = await response.json();
  return data.member;
}

export async function deleteMember(id: string): Promise<void> {
  const response = await fetch(`/api/members/${id}`, {
    method: 'DELETE',
  });

  if (!response.ok) {
    throw new Error('Failed to delete member');
  }
}

export async function addDaysToMember(memberId: string, days: number, adminId?: string): Promise<Member> {
  const response = await fetch(`/api/members/${memberId}/add-days`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ days, adminId }),
  });

  if (!response.ok) {
    throw new Error('Failed to add days');
  }

  const data = await response.json();
  return data.member;
}

// Check-in types
export interface CheckIn {
  id: string;
  memberId: string;
  checkInTime: string;
  workoutType?: string | null;
}

export interface MemberStats {
  id: string;
  memberId: string;
  currentStreak: number;
  longestStreak: number;
  totalCheckIns: number;
  totalXp: number;
  level: number;
  lastCheckInDate?: string | null;
  memberTag?: string | null;
}

// Check-in API
export async function checkIn(memberId: string, workoutType?: string): Promise<{ checkIn: CheckIn; stats: MemberStats }> {
  const response = await fetch('/api/check-in', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ memberId, workoutType }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Check-in failed');
  }

  return response.json();
}

export async function getCheckInHistory(memberId: string): Promise<CheckIn[]> {
  const response = await fetch(`/api/check-ins/${memberId}`);
  
  if (!response.ok) {
    throw new Error('Failed to fetch check-in history');
  }

  const data = await response.json();
  return data.checkIns;
}

export async function getMemberStats(memberId: string): Promise<MemberStats> {
  const response = await fetch(`/api/member-stats/${memberId}`);
  
  if (!response.ok) {
    throw new Error('Failed to fetch member stats');
  }

  const data = await response.json();
  return data.stats;
}

// Admin check-in
export async function adminCheckIn(memberId: string, adminId: string): Promise<{ checkIn: CheckIn; stats: MemberStats }> {
  const response = await fetch(`/api/admin/check-in/${memberId}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ adminId }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Admin check-in failed');
  }

  return response.json();
}

export async function getTodayCheckIns(): Promise<{ count: number; checkIns: CheckIn[] }> {
  const response = await fetch('/api/admin/check-ins/today');
  
  if (!response.ok) {
    throw new Error('Failed to fetch today check-ins');
  }

  return response.json();
}

// Announcements types
export interface Announcement {
  id: string;
  adminId: string;
  title: string;
  content: string;
  isPinned: boolean;
  createdAt: string;
}

// Workout types
export interface Workout {
  id: string;
  memberId: string;
  name: string;
  date: string;
  duration?: number | null;
  notes?: string | null;
  createdAt: string;
}

export interface WorkoutExercise {
  id: string;
  workoutId: string;
  exerciseName: string;
  sets?: number | null;
  reps?: number | null;
  weight?: number | null;
  notes?: string | null;
}

export interface PersonalRecord {
  id: string;
  memberId: string;
  exerciseName: string;
  weight: number;
  reps?: number;
  date: string;
  notes?: string | null;
  createdAt: string;
}

export interface BodyMeasurement {
  id: string;
  memberId: string;
  date: string;
  weight?: number | null;
  bodyFat?: number | null;
  chest?: number | null;
  waist?: number | null;
  hips?: number | null;
  arms?: number | null;
  thighs?: number | null;
  notes?: string | null;
  createdAt: string;
}

export interface LeaderboardEntry extends MemberStats {
  fullName: string;
  username: string;
}

// Announcements API
export async function getAnnouncements(): Promise<Announcement[]> {
  const response = await fetch('/api/announcements');
  
  if (!response.ok) {
    throw new Error('Failed to fetch announcements');
  }

  const data = await response.json();
  return data.announcements;
}

export async function createAnnouncement(adminId: string, title: string, content: string, isPinned?: boolean): Promise<Announcement> {
  const response = await fetch('/api/announcements', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ adminId, title, content, isPinned }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Failed to create announcement');
  }

  const data = await response.json();
  return data.announcement;
}

export async function deleteAnnouncement(id: string): Promise<void> {
  const response = await fetch(`/api/announcements/${id}`, {
    method: 'DELETE',
  });

  if (!response.ok) {
    throw new Error('Failed to delete announcement');
  }
}

export async function updateAnnouncement(id: string, updates: Partial<Announcement>): Promise<Announcement> {
  const response = await fetch(`/api/announcements/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(updates),
  });

  if (!response.ok) {
    throw new Error('Failed to update announcement');
  }

  const data = await response.json();
  return data.announcement;
}

// Workouts API
export async function createWorkout(data: {
  memberId: string;
  name: string;
  date: string;
  duration?: number;
  notes?: string;
  exercises?: Array<{
    exerciseName: string;
    sets?: number;
    reps?: number;
    weight?: number;
    notes?: string;
  }>;
}): Promise<Workout> {
  const response = await fetch('/api/workouts', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Failed to create workout');
  }
  const result = await response.json();
  return result.workout;
}

export async function getWorkouts(memberId: string): Promise<Workout[]> {
  const response = await fetch(`/api/workouts/${memberId}`);
  if (!response.ok) throw new Error('Failed to fetch workouts');
  const data = await response.json();
  return data.workouts;
}

export async function getWorkoutWithExercises(id: string): Promise<{ workout: Workout; exercises: WorkoutExercise[] }> {
  const response = await fetch(`/api/workout/${id}`);
  if (!response.ok) throw new Error('Failed to fetch workout');
  return response.json();
}

export async function deleteWorkout(id: string): Promise<void> {
  const response = await fetch(`/api/workouts/${id}`, { method: 'DELETE' });
  if (!response.ok) throw new Error('Failed to delete workout');
}

// Personal Records API
export async function createPersonalRecord(data: {
  memberId: string;
  exerciseName: string;
  weight: number;
  reps?: number;
  date: string;
  notes?: string;
}): Promise<PersonalRecord> {
  const response = await fetch('/api/personal-records', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Failed to create personal record');
  }
  const result = await response.json();
  return result.record;
}

export async function getPersonalRecords(memberId: string): Promise<PersonalRecord[]> {
  const response = await fetch(`/api/personal-records/${memberId}`);
  if (!response.ok) throw new Error('Failed to fetch personal records');
  const data = await response.json();
  return data.records;
}

export async function deletePersonalRecord(id: string): Promise<void> {
  const response = await fetch(`/api/personal-records/${id}`, { method: 'DELETE' });
  if (!response.ok) throw new Error('Failed to delete personal record');
}

// Body Measurements API
export async function createBodyMeasurement(data: {
  memberId: string;
  date: string;
  weight?: number;
  bodyFat?: number;
  chest?: number;
  waist?: number;
  hips?: number;
  arms?: number;
  thighs?: number;
  notes?: string;
}): Promise<BodyMeasurement> {
  const response = await fetch('/api/body-measurements', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Failed to create body measurement');
  }
  const result = await response.json();
  return result.measurement;
}

export async function getBodyMeasurements(memberId: string): Promise<BodyMeasurement[]> {
  const response = await fetch(`/api/body-measurements/${memberId}`);
  if (!response.ok) throw new Error('Failed to fetch body measurements');
  const data = await response.json();
  return data.measurements;
}

// Leaderboard API
export async function getLeaderboard(limit?: number): Promise<LeaderboardEntry[]> {
  const url = limit ? `/api/leaderboard?limit=${limit}` : '/api/leaderboard';
  const response = await fetch(url);
  if (!response.ok) throw new Error('Failed to fetch leaderboard');
  const data = await response.json();
  return data.leaderboard;
}
