import { getJson } from '../api/client.js';
import { CapabilityCard } from './CapabilityCard.js';

type Activity = { type: string; minutes: number; points: number; occurredAt?: string };

export async function loadActivities() {
  return getJson<unknown>('/api/activities');
}

export default function Activities() {
  return (
    <CapabilityCard<Activity>
      title="Activities"
      description="Track student activity minutes and points."
      endpoint="/api/activities"
      dataKey="activities"
      emptyMessage="No activities yet."
      renderItem={(activity) => <><strong>{activity.type}</strong> — {activity.minutes} min, {activity.points} points</>}
    />
  );
}
