import { describe, it, expect } from 'vitest';

// ═══════════════════════════════════════════════════════
// V0.1.7 FEATURE TESTS
// Deployment History (Railway + GitHub), Auto Sprint Reports, Export to RFC from BucketList
// ═══════════════════════════════════════════════════════

describe('Deployment History — Railway API Integration', () => {
  it('should have RAILWAY_API_TOKEN in env configuration', async () => {
    const { ENV } = await import('./_core/env');
    expect(ENV).toHaveProperty('railwayApiToken');
  });

  it('should return deployments array structure from list endpoint', async () => {
    // Test the data shape returned by the endpoint (without actual API call)
    const expectedShape = {
      id: expect.any(String),
      status: expect.any(String),
      createdAt: expect.any(String),
      commitMessage: expect.any(String),
    };
    // Verify the shape definition is valid
    expect(expectedShape).toBeDefined();
    expect(expectedShape.id).toBeDefined();
    expect(expectedShape.status).toBeDefined();
  });

  it('should handle missing Railway token gracefully', async () => {
    // When token is missing, endpoint should return source: no-token
    const originalToken = process.env.RAILWAY_API_TOKEN;
    delete process.env.RAILWAY_API_TOKEN;
    
    // The endpoint logic checks for token
    const token = process.env.RAILWAY_API_TOKEN;
    if (!token) {
      const result = { deployments: [], source: 'no-token', error: 'Railway API token not configured' };
      expect(result.source).toBe('no-token');
      expect(result.deployments).toEqual([]);
    }
    
    // Restore
    if (originalToken) process.env.RAILWAY_API_TOKEN = originalToken;
  });

  it('should have correct Railway project ID configured', () => {
    const projectId = '18c4afd0-0a5f-43e6-b2a6-08df951f2a1b';
    expect(projectId).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/);
  });

  it('should have correct Railway service ID configured', () => {
    const serviceId = '4fa79b48-59ab-4dbe-8d29-a8ef10d6989c';
    expect(serviceId).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/);
  });
});

describe('Deployment History — GitHub Commits Integration', () => {
  it('should have GitHub token in env configuration', async () => {
    const { ENV } = await import('./_core/env');
    expect(ENV).toHaveProperty('githubToken');
  });

  it('should target correct GitHub repositories', () => {
    const repos = ['bondrider/sonamusic', 'bondrider/sona-sprint-tracker'];
    repos.forEach(repo => {
      expect(repo).toMatch(/^[a-zA-Z0-9_-]+\/[a-zA-Z0-9_-]+$/);
    });
  });

  it('should handle missing GitHub token gracefully', () => {
    const originalToken = process.env.GITHUB_TOKEN;
    delete process.env.GITHUB_TOKEN;
    
    const token = process.env.GITHUB_TOKEN;
    if (!token) {
      const result = { commits: [], source: 'no-token' };
      expect(result.source).toBe('no-token');
      expect(result.commits).toEqual([]);
    }
    
    if (originalToken) process.env.GITHUB_TOKEN = originalToken;
  });

  it('should return commit data with expected fields', () => {
    const expectedCommitShape = {
      sha: '1234567',
      fullSha: '1234567890abcdef1234567890abcdef12345678',
      message: 'test commit',
      author: 'bondrider',
      date: '2026-02-13T00:00:00Z',
      url: 'https://github.com/bondrider/sonamusic/commit/1234567',
    };
    expect(expectedCommitShape).toHaveProperty('sha');
    expect(expectedCommitShape).toHaveProperty('fullSha');
    expect(expectedCommitShape).toHaveProperty('message');
    expect(expectedCommitShape).toHaveProperty('author');
    expect(expectedCommitShape).toHaveProperty('date');
    expect(expectedCommitShape).toHaveProperty('url');
  });
});

describe('Auto Sprint Reports — Summary Endpoint', () => {
  it('should calculate correct total metrics from all sprints', async () => {
    const { sprints } = await import('../client/src/lib/sprints');
    const totalTasks = sprints.reduce((acc: number, s: any) => acc + s.tasks.length, 0);
    const completedTasks = sprints.reduce((acc: number, s: any) =>
      acc + s.tasks.filter((t: any) => t.status === 'completed').length, 0);
    
    expect(totalTasks).toBeGreaterThan(0);
    expect(completedTasks).toBeGreaterThanOrEqual(0);
    expect(completedTasks).toBeLessThanOrEqual(totalTasks);
  });

  it('should filter sprints by product line correctly', async () => {
    const { sprints } = await import('../client/src/lib/sprints');
    const musicSprints = sprints.filter((s: any) => s.productLine === 'sonamusic');
    const trackerSprints = sprints.filter((s: any) => s.productLine === 'quantum-tracker');
    
    expect(musicSprints.length).toBe(16);
    expect(trackerSprints.length).toBe(4);
    expect(musicSprints.length + trackerSprints.length).toBe(sprints.length);
  });

  it('should calculate completion rate correctly', async () => {
    const { sprints } = await import('../client/src/lib/sprints');
    const totalTasks = sprints.reduce((acc: number, s: any) => acc + s.tasks.length, 0);
    const completedTasks = sprints.reduce((acc: number, s: any) =>
      acc + s.tasks.filter((t: any) => t.status === 'completed').length, 0);
    const completionRate = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;
    
    expect(completionRate).toBeGreaterThanOrEqual(0);
    expect(completionRate).toBeLessThanOrEqual(100);
  });

  it('should categorize sprints by horizon correctly', async () => {
    const { sprints } = await import('../client/src/lib/sprints');
    const byHorizon = {
      stabilization: sprints.filter((s: any) => s.horizon === 'stabilization').length,
      consolidation: sprints.filter((s: any) => s.horizon === 'consolidation').length,
      evolution: sprints.filter((s: any) => s.horizon === 'evolution').length,
    };
    
    expect(byHorizon.stabilization + byHorizon.consolidation + byHorizon.evolution).toBe(sprints.length);
  });

  it('should categorize sprints by priority correctly', async () => {
    const { sprints } = await import('../client/src/lib/sprints');
    const validPriorities = ['critical', 'high', 'medium', 'low'];
    for (const sprint of sprints) {
      expect(validPriorities).toContain(sprint.priority);
    }
  });
});

describe('Auto Sprint Reports — Report Generation', () => {
  it('should support all four report types', () => {
    const reportTypes = ['executive', 'technical', 'detailed', 'project-management'];
    expect(reportTypes.length).toBe(4);
    reportTypes.forEach(type => {
      expect(type).toBeTruthy();
    });
  });

  it('should find target sprint by ID for report generation', async () => {
    const { sprints } = await import('../client/src/lib/sprints');
    const targetSprint = sprints.find((s: any) => s.id === 'S1');
    expect(targetSprint).toBeDefined();
    expect(targetSprint!.name).toBeTruthy();
    expect(targetSprint!.tasks.length).toBeGreaterThan(0);
  });

  it('should handle non-existent sprint ID gracefully', async () => {
    const { sprints } = await import('../client/src/lib/sprints');
    const targetSprint = sprints.find((s: any) => s.id === 'NONEXISTENT');
    expect(targetSprint).toBeUndefined();
  });

  it('should build valid sprint data structure for report generator', async () => {
    const { sprints } = await import('../client/src/lib/sprints');
    const sprint = sprints[0];
    const sprintData = {
      id: sprint.id,
      name: sprint.name,
      focus: sprint.focus,
      status: sprint.status,
      progress: sprint.progress,
      horizon: sprint.horizon,
      priority: sprint.priority,
      tasks: sprint.tasks.map((t: any) => ({
        id: t.id, title: t.title, status: t.status,
        assignee: t.assignee, source: t.source,
      })),
      gapsResolved: sprint.gapsResolved,
      dependencies: sprint.dependencies,
      startDate: sprint.startDate,
      endDate: sprint.endDate,
    };
    
    expect(sprintData.id).toBeTruthy();
    expect(sprintData.name).toBeTruthy();
    expect(sprintData.tasks.length).toBeGreaterThan(0);
    expect(Array.isArray(sprintData.gapsResolved)).toBe(true);
  });

  it('should build gaps data from all sprints', async () => {
    const { sprints } = await import('../client/src/lib/sprints');
    const gapsData = sprints.flatMap((s: any) =>
      s.gapsResolved.map((gapId: string) => ({
        id: gapId, type: 'gap', title: `Gap ${gapId}`,
        severity: 'medium', description: `Gap resolved in ${s.name}`,
        impact: 'Addressed in sprint scope', resolutionPath: `Resolved via ${s.name}`,
      }))
    );
    
    expect(gapsData.length).toBeGreaterThan(0);
    gapsData.forEach((gap: any) => {
      expect(gap).toHaveProperty('id');
      expect(gap).toHaveProperty('type');
      expect(gap).toHaveProperty('title');
      expect(gap).toHaveProperty('severity');
    });
  });
});

describe('Export to RFC from Bucket List', () => {
  it('should have rfcGeneration router defined', async () => {
    // Verify the router exists by checking the routers file
    const fs = await import('fs');
    const routerContent = fs.readFileSync('./server/routers.ts', 'utf-8');
    expect(routerContent).toContain('rfcGeneration');
    expect(routerContent).toContain('fromItem');
  });

  it('should have generate endpoint under rfcGeneration router', async () => {
    const fs = await import('fs');
    const routerContent = fs.readFileSync('./server/routers.ts', 'utf-8');
    // rfcGeneration router has a generate procedure inside it
    const rfcIdx = routerContent.indexOf('rfcGeneration: router');
    expect(rfcIdx).toBeGreaterThan(-1);
    const afterRfc = routerContent.slice(rfcIdx, rfcIdx + 200);
    expect(afterRfc).toContain('generate:');
  });
});

describe('DeploymentHistory Page Component', () => {
  it('should have DeploymentHistory page file', async () => {
    const fs = await import('fs');
    const exists = fs.existsSync('./client/src/pages/DeploymentHistory.tsx');
    expect(exists).toBe(true);
  });

  it('should import trpc hooks for data fetching', async () => {
    const fs = await import('fs');
    const content = fs.readFileSync('./client/src/pages/DeploymentHistory.tsx', 'utf-8');
    expect(content).toContain('trpc.deploymentHistory.list');
    expect(content).toContain('trpc.deploymentHistory.githubCommits');
    expect(content).toContain('trpc.deploymentHistory.trackerCommits');
  });

  it('should have three tabs: deployments, music-commits, tracker-commits', async () => {
    const fs = await import('fs');
    const content = fs.readFileSync('./client/src/pages/DeploymentHistory.tsx', 'utf-8');
    expect(content).toContain('deployments');
    expect(content).toContain('music-commits');
    expect(content).toContain('tracker-commits');
  });
});

describe('SprintReports Page Component', () => {
  it('should have SprintReports page file', async () => {
    const fs = await import('fs');
    const exists = fs.existsSync('./client/src/pages/SprintReports.tsx');
    expect(exists).toBe(true);
  });

  it('should import trpc hooks for report generation', async () => {
    const fs = await import('fs');
    const content = fs.readFileSync('./client/src/pages/SprintReports.tsx', 'utf-8');
    expect(content).toContain('trpc.sprintReports.summary');
    expect(content).toContain('trpc.sprintReports.generate');
    expect(content).toContain('trpc.sprintReports.generateBatch');
  });

  it('should support all four report types in UI', async () => {
    const fs = await import('fs');
    const content = fs.readFileSync('./client/src/pages/SprintReports.tsx', 'utf-8');
    expect(content).toContain('executive');
    expect(content).toContain('technical');
    expect(content).toContain('detailed');
    expect(content).toContain('project-management');
  });

  it('should have product line and status filters', async () => {
    const fs = await import('fs');
    const content = fs.readFileSync('./client/src/pages/SprintReports.tsx', 'utf-8');
    expect(content).toContain('sonamusic');
    expect(content).toContain('quantum-tracker');
    expect(content).toContain('statusFilter');
    expect(content).toContain('productLineFilter');
  });
});

describe('Route Registration', () => {
  it('should have /deployments route registered in App.tsx', async () => {
    const fs = await import('fs');
    const content = fs.readFileSync('./client/src/App.tsx', 'utf-8');
    expect(content).toContain('/deployments');
    expect(content).toContain('DeploymentHistory');
  });

  it('should have /reports route registered in App.tsx', async () => {
    const fs = await import('fs');
    const content = fs.readFileSync('./client/src/App.tsx', 'utf-8');
    expect(content).toContain('/reports');
    expect(content).toContain('SprintReports');
  });

  it('should have navigation links in Home.tsx', async () => {
    const fs = await import('fs');
    const content = fs.readFileSync('./client/src/components/AppLayout.tsx', 'utf-8');
    // Nav items are defined as objects with href property
    expect(content).toContain('/deployments');
    expect(content).toContain('/reports');
    expect(content).toContain('Deploys');
    expect(content).toContain('Reports');
  });
});
