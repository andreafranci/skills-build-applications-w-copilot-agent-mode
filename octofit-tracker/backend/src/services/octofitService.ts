import { Activity, Team, User, Workout } from '../models/index.js';

export async function listActivities() {
  return Activity.find().lean();
}

export async function createActivity(input: unknown) {
  if (!input || typeof input !== 'object') {
    throw Object.assign(new Error('Invalid activity input'), { status: 400 });
  }

  const { userId, teamId, type, minutes } = input as Record<string, unknown>;

  // Validate required fields
  if (!userId || !teamId || !type || minutes === undefined) {
    throw Object.assign(new Error('Missing required fields: userId, teamId, type, minutes'), { status: 400 });
  }

  // Validate that userId and teamId are valid MongoDB ObjectIds
  if (typeof userId !== 'string' || !userId.match(/^[0-9a-f]{24}$/i)) {
    throw Object.assign(new Error('Invalid userId format'), { status: 400 });
  }

  if (typeof teamId !== 'string' || !teamId.match(/^[0-9a-f]{24}$/i)) {
    throw Object.assign(new Error('Invalid teamId format'), { status: 400 });
  }

  // Validate that the user and team exist
  const user = await User.findById(userId);
  if (!user) {
    throw Object.assign(new Error('User not found'), { status: 400 });
  }

  const team = await Team.findById(teamId);
  if (!team) {
    throw Object.assign(new Error('Team not found'), { status: 400 });
  }

  // Create activity with points calculation and timestamp
  const pointsMap: Record<string, number> = { run: 25, cycle: 20, strength: 15 };
  const points = pointsMap[type as string] || 10;

  const activity = await Activity.create({
    user: userId,
    team: teamId,
    type,
    minutes,
    points,
    occurredAt: new Date(),
  });

  return activity.toObject();
}

export async function listTeams() {
  return Team.find().lean();
}

export async function createTeam(input: unknown) {
  if (!input || typeof input !== 'object') {
    throw Object.assign(new Error('Invalid team input'), { status: 400 });
  }

  const { name, mascot, members } = input as Record<string, unknown>;

  // Validate required fields
  if (!name || !mascot) {
    throw Object.assign(new Error('Missing required fields: name, mascot'), { status: 400 });
  }

  // Create team
  const team = await Team.create({
    name,
    mascot,
    members: members || [],
  });

  return team.toObject();
}

export async function getLeaderboard() {
  // Aggregate activities by team to calculate total points
  const teamStats = await Activity.aggregate([
    {
      $group: {
        _id: '$team',
        totalPoints: { $sum: '$points' },
      },
    },
    {
      $lookup: {
        from: 'teams',
        localField: '_id',
        foreignField: '_id',
        as: 'team',
      },
    },
    {
      $unwind: '$team',
    },
    {
      $sort: { totalPoints: -1 },
    },
  ]);

  // Map to response format with ranks
  return teamStats.map((entry, index) => ({
    teamName: entry.team.name,
    totalPoints: entry.totalPoints,
    rank: index + 1,
  }));
}

export async function suggestWorkouts(userEmail: string) {
  // Decode the email parameter (URL-encoded in the request)
  const decodedEmail = decodeURIComponent(userEmail);

  // Find the user by email
  const user = await User.findOne({ email: decodedEmail });
  if (!user) {
    throw Object.assign(new Error('User not found'), { status: 404 });
  }

  // Get the user's fitness goal
  const fitnessGoal = user.fitnessGoal;

  // Get the user's most recent activities to understand their pattern
  const activities = await Activity.find({ user: user._id }).sort({ occurredAt: -1 }).limit(5);

  // Determine the focus from fitness goal and activity pattern
  let suggestedFocus = fitnessGoal;
  if (activities.length > 0) {
    // Map activity types to focus areas
    const activityTypeToFocus: Record<string, string> = {
      run: 'endurance',
      cycle: 'endurance',
      strength: 'strength',
    };

    const mostRecentType = activities[0].type;
    suggestedFocus = activityTypeToFocus[mostRecentType] || fitnessGoal;
  }

  // Find workouts matching the suggested focus
  const workouts = await Workout.find({ focus: suggestedFocus }).lean();

  // Add reason to each workout
  return workouts.map((workout) => ({
    ...workout,
    reason: `Based on your ${activities.length > 0 ? activities[0].type + ' activity and ' : ''}${fitnessGoal} goal, we recommend ${workout.focus} workouts.`,
  }));
}

export { User };
