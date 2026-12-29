import { getJson } from '../api/client.js';
import { CapabilityCard } from './CapabilityCard.js';

type LeaderboardEntry = { teamName: string; totalPoints: number; rank: number };

export async function loadLeaderboard() {
  return getJson<unknown>('/api/leaderboard');
}

export default function Leaderboard() {
  return (
    <CapabilityCard<LeaderboardEntry>
      title="Leaderboard"
      description="Compare team point totals."
      endpoint="/api/leaderboard"
      dataKey="leaderboard"
      emptyMessage="No leaderboard rankings yet."
      renderItem={(entry) => <><strong>#{entry.rank} {entry.teamName}</strong> — {entry.totalPoints} points</>}
    />
  );
}
