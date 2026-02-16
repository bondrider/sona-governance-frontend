/**
 * Shared Sprint & Task type definitions.
 * 
 * These types are the canonical contract between server (sprintData.getAll)
 * and all frontend components. They replace the types previously exported
 * from client/src/lib/sprints.ts.
 */

export type TaskStatus = 'pending' | 'new' | 'in-progress' | 'completed' | 'blocked';

export type SprintHorizon = 'stabilization' | 'consolidation' | 'evolution';

export type ProductLine = 'sona-music' | 'sona-tracker';

export interface Task {
  id: string;
  title: string;
  status: TaskStatus;
  assignee?: string;
  source?: string;
}

export interface Sprint {
  id: string;
  name: string;
  focus: string;
  gapsResolved: string[];
  status: 'planned' | 'active' | 'completed';
  startDate?: string;
  endDate?: string;
  tasks: Task[];
  progress: number;
  horizon: SprintHorizon;
  priority: 'critical' | 'high' | 'medium' | 'low';
  dependencies?: string[];
  productLine: ProductLine;
}

export interface SprintMetrics {
  totalSprints: number;
  totalTasks: number;
  completedTasks: number;
  blockedTasks: number;
  inProgressTasks: number;
  pendingTasks: number;
  overallProgress: number;
  horizonCount: number;
  horizonBreakdown: {
    stabilization: number;
    consolidation: number;
    evolution: number;
  };
  productLineBreakdown: {
    'sona-music': number;
    'sona-tracker': number;
  };
  completedSprints: number;
  criticalSprints: number;
  highSprints: number;
  newTasks: number;
}

export interface SprintDataResponse {
  sprints: Sprint[];
  metrics: SprintMetrics;
}
