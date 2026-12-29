import { getJson } from '../api/client.js';
import { CapabilityCard } from './CapabilityCard.js';

type Team = { name: string; mascot: string; members: string[] };

export async function loadTeams() {
  return getJson<unknown>('/api/teams');
}

export default function Teams() {
  return (
    <CapabilityCard<Team>
      title="Teams"
      description="Manage teams and members."
      endpoint="/api/teams"
      dataKey="teams"
      emptyMessage="No teams yet."
      renderItem={(team) => <><strong>{team.name}</strong> — {team.mascot}; {team.members.length} members</>}
    />
  );
}
