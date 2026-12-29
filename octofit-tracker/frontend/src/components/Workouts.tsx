import { getJson } from '../api/client.js';
import { CapabilityCard } from './CapabilityCard.js';

type WorkoutSuggestion = { title: string; focus: string; minutes: number; difficulty: string; reason: string };

export async function loadWorkouts() {
  return getJson<unknown>('/api/workouts/suggestions/mona@example.com');
}

export default function Workouts() {
  return (
    <CapabilityCard<WorkoutSuggestion>
      title="Workout suggestions"
      description="Recommend workouts from activity patterns."
      endpoint={`/api/workouts/suggestions/${encodeURIComponent('mona@example.com')}`}
      dataKey="suggestions"
      emptyMessage="No workout suggestions available."
      renderItem={(workout) => (
        <>
          <strong>{workout.title}</strong> — {workout.focus}, {workout.minutes} min, {workout.difficulty}.
          <p className="mb-0">{workout.reason}</p>
        </>
      )}
    />
  );
}
