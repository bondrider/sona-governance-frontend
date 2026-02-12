import { Sprint, Task, TaskStatus } from "./sprints";

// Simulated GitHub API response for demo purposes
// In a real production app, this would fetch from https://api.github.com/repos/bondrider/sonamusic/issues
// using the provided PAT (securely stored in backend)

interface GitHubIssue {
  number: number;
  title: string;
  state: 'open' | 'closed';
  labels: { name: string; color: string }[];
  assignee: { login: string; avatar_url: string } | null;
  created_at: string;
  closed_at: string | null;
}

export async function fetchSprintData(sprintId: string): Promise<Partial<Sprint>> {
  // Simulate network delay
  await new Promise(resolve => setTimeout(resolve, 800));

  // In a real implementation, we would filter issues by milestone or label matching the sprint ID
  // For this demo, we'll return simulated "live" data that might differ slightly from the static plan
  // to demonstrate the "Drift Alert" system.

  const now = new Date();
  const isActive = sprintId === 'S1';

  if (isActive) {
    return {
      progress: 18, // Slightly higher than static 15% to show "live" update
      tasks: [
        { id: 'S1-T1', title: 'Deprecate prismaUnifiedIntentEngine.ts', status: 'completed', assignee: 'Manus' },
        { id: 'S1-T2', title: 'Create new IntentEngineAgentRealtime', status: 'in-progress', assignee: 'Manus' },
        { id: 'S1-T3', title: 'Implement LLM function calling for extraction', status: 'in-progress', assignee: 'Manus' }, // Changed from pending to in-progress
        { id: 'S1-T4', title: 'Integrate IntentEngineAgentRealtime with CreationFlowAgent', status: 'pending', assignee: 'Manus' },
        { id: 'S1-T5', title: 'Write 10 UAT scenarios for extraction accuracy', status: 'pending', assignee: 'QA Bot' },
        // New "emergent" task detected from GitHub
        { id: 'S1-T6', title: '[Emergent] Fix race condition in AgentEventBus', status: 'in-progress', assignee: 'Bondrider' }
      ]
    };
  }

  return {};
}

export function calculateVelocity(completedTasks: number, totalDays: number): number {
  if (totalDays === 0) return 0;
  return completedTasks / totalDays; // Tasks per day
}
