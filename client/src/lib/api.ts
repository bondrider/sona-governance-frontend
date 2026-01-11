// Mock API client for demonstration purposes
// In a real production environment, this would connect to the backend endpoints

export interface SystemStatus {
  core: string;
  creative: string;
  visual: string;
  market: string;
  user: string;
  technical: string;
}

export interface Metric {
  label: string;
  value: string | number;
  trend: 'up' | 'down' | 'stable';
}

export const api = {
  getSystemStatus: async (): Promise<SystemStatus> => {
    // Simulate API latency
    await new Promise(resolve => setTimeout(resolve, 200));
    return {
      core: 'OPERATIONAL',
      creative: 'OPERATIONAL',
      visual: 'PROCESSING',
      market: 'IDLE',
      user: 'OPERATIONAL',
      technical: 'MAINTENANCE',
    };
  },

  getMetrics: async (): Promise<Metric[]> => {
    await new Promise(resolve => setTimeout(resolve, 200));
    return [
      { label: 'Active Agents', value: 30, trend: 'stable' },
      { label: 'Task Velocity', value: '1,240/hr', trend: 'up' },
      { label: 'Token Usage', value: '45.2M', trend: 'up' },
      { label: 'Avg Latency', value: '124ms', trend: 'down' },
    ];
  },
  
  getEvolutionData: async () => {
    await new Promise(resolve => setTimeout(resolve, 200));
    return [
      { id: 1, fitness: 0.75, mutations: 2, status: "ARCHIVED" },
      { id: 2, fitness: 0.82, mutations: 4, status: "ARCHIVED" },
      { id: 3, fitness: 0.89, mutations: 1, status: "ACTIVE" },
      { id: 4, fitness: 0.91, mutations: 3, status: "CANDIDATE" },
    ];
  }
};
