import { Activity, Team, User, Workout } from '../models/index.js';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isObjectId(value: unknown): value is string {
  return typeof value === 'string' && /^[a-f\d]{24}$/i.test(value);
}

function isObjectIdArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every(isObjectId);
}

function httpError(status: number, message: string): Error & { status: number } {
  return Object.assign(new Error(message), { status });
}

export async function listActivities() {
  return Activity.find().lean();
}

export async function createActivity(input: unknown) {
  if (!isRecord(input)) throw httpError(400, 'Activity details are required');
  const { userId, teamId, type, minutes } = input;
  if (!isObjectId(userId) || !isObjectId(teamId)) {
    throw httpError(400, 'Valid userId and teamId are required');
  }
  if (typeof type !== 'string' || !type.trim()) {
    throw httpError(400, 'Activity type is required');
  }
  if (typeof minutes !== 'number' || !Number.isFinite(minutes) || minutes < 1) {
    throw httpError(400, 'Minutes must be a positive number');
  }

  const [user, team] = await Promise.all([User.exists({ _id: userId }), Team.exists({ _id: teamId })]);
  if (!user || !team) throw httpError(404, 'User or team not found');

  return Activity.create({
    user: userId,
    team: teamId,
    type: type.trim(),
    minutes,
    points: minutes,
    occurredAt: new Date(),
  });
}

export async function listTeams() {
  return Team.find().lean();
}

export async function createTeam(input: unknown) {
  if (!isRecord(input)) throw httpError(400, 'Team details are required');
  const { name, mascot } = input;
  const rawMembers = input.members;
  if (typeof name !== 'string' || !name.trim()) throw httpError(400, 'Team name is required');
  if (typeof mascot !== 'string' || !mascot.trim()) throw httpError(400, 'Team mascot is required');
  if (rawMembers !== undefined && !isObjectIdArray(rawMembers)) {
    throw httpError(400, 'Members must be an array of valid user IDs');
  }

  const memberIds = [...new Set(rawMembers ?? [])];
  if (memberIds.length) {
    const existingMembers = await User.countDocuments({ _id: { $in: memberIds } });
    if (existingMembers !== memberIds.length) throw httpError(404, 'One or more team members were not found');
  }

  return Team.create({ name: name.trim(), mascot: mascot.trim(), members: memberIds });
}

export async function getLeaderboard() {
  const [teams, totals] = await Promise.all([
    Team.find().lean(),
    Activity.aggregate<{ _id: unknown; totalPoints: number }>([
      { $group: { _id: '$team', totalPoints: { $sum: '$points' } } },
    ]),
  ]);
  const pointsByTeam = new Map(totals.map(({ _id, totalPoints }) => [String(_id), totalPoints]));
  return teams
    .map(({ _id, name }) => ({
      teamName: name,
      totalPoints: pointsByTeam.get(String(_id)) ?? 0,
    }))
    .sort((a, b) => b.totalPoints - a.totalPoints || a.teamName.localeCompare(b.teamName))
    .map((entry, index) => ({ ...entry, rank: index + 1 }));
}

function activityFocus(type: string): string {
  const normalized = type.toLowerCase();
  if (['run', 'running', 'cycle', 'cycling', 'walk', 'walking', 'swim', 'swimming', 'cardio'].includes(normalized)) {
    return 'endurance';
  }
  if (['strength', 'weights', 'weightlifting', 'resistance'].includes(normalized)) return 'strength';
  if (['yoga', 'stretch', 'mobility'].includes(normalized)) return 'mobility';
  return normalized;
}

export async function suggestWorkouts(userEmail: string) {
  const normalizedEmail = userEmail.trim().toLowerCase();
  const user = await User.findOne({ email: normalizedEmail }).lean();
  if (!user) throw httpError(404, 'User not found');

  const [workouts, recentActivities] = await Promise.all([
    Workout.find().lean(),
    Activity.find({ user: user._id }).sort({ occurredAt: -1 }).limit(10).lean(),
  ]);
  const availableFocuses = new Set(workouts.map(({ focus }) => focus.toLowerCase()));
  const goal = user.fitnessGoal?.trim().toLowerCase();
  const recent = recentActivities[0] ? activityFocus(recentActivities[0].type) : undefined;
  const preferredFocus = [goal, recent].find((focus) => focus && availableFocuses.has(focus));
  const selectedFocus = preferredFocus ?? workouts[0]?.focus.toLowerCase();
  const selectedActivity = recentActivities[0];

  return workouts
    .map((workout) => {
      const focus = workout.focus.toLowerCase();
      const reason = focus === goal
        ? `Recommended for your ${workout.focus} fitness goal.`
        : focus === recent && selectedActivity
          ? `Recommended based on your recent ${selectedActivity.type} activity.`
          : `A ${workout.focus} workout to support your training.`;
      return { ...workout, reason, matchesPreference: focus === selectedFocus };
    })
    .sort((a, b) => Number(b.matchesPreference) - Number(a.matchesPreference) || a.title.localeCompare(b.title))
    .map(({ matchesPreference: _matchesPreference, ...workout }) => workout);
}

export { User };
