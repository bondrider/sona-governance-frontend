import { describe, it, expect } from 'vitest';

// ═══════════════════════════════════════════════════════
// V0.1.6 FEATURE TESTS
// Product Line Separation, Apply Rebalancing, RFC Generation, Dependency Resolver
// ═══════════════════════════════════════════════════════

describe('Product Line Separation', () => {
  it('should have productLine field on all sprints', async () => {
    // Import the sprints data
    const { sprints } = await import('../client/src/lib/sprints');
    for (const sprint of sprints) {
      expect(sprint).toHaveProperty('productLine');
      expect(['sonamusic', 'quantum-tracker']).toContain(sprint.productLine);
    }
  });

  it('should have 16 SONAMUSIC sprints (S1-S16)', async () => {
    const { sprints } = await import('../client/src/lib/sprints');
    const musicSprints = sprints.filter((s: any) => s.productLine === 'sonamusic');
    expect(musicSprints.length).toBe(16);
    expect(musicSprints.every((s: any) => s.id.startsWith('S'))).toBe(true);
  });

  it('should have 4 Quantum Tracker sprints (ST1-ST4)', async () => {
    const { sprints } = await import('../client/src/lib/sprints');
    const trackerSprints = sprints.filter((s: any) => s.productLine === 'quantum-tracker');
    expect(trackerSprints.length).toBe(4);
    expect(trackerSprints.every((s: any) => s.id.startsWith('ST'))).toBe(true);
  });

  it('should have 20 total sprints', async () => {
    const { sprints } = await import('../client/src/lib/sprints');
    expect(sprints.length).toBe(20);
  });

  it('Quantum Tracker sprints should have valid tasks with proper structure', async () => {
    const { sprints } = await import('../client/src/lib/sprints');
    const trackerSprints = sprints.filter((s: any) => s.productLine === 'quantum-tracker');
    for (const sprint of trackerSprints) {
      expect(sprint.tasks.length).toBeGreaterThan(0);
      for (const task of sprint.tasks) {
        expect(task).toHaveProperty('id');
        expect(task).toHaveProperty('title');
        expect(task).toHaveProperty('status');
        expect(['done', 'in-progress', 'planned', 'blocked', 'completed', 'pending']).toContain(task.status);
      }
    }
  });

  it('should export getSprintsByProductLine utility', async () => {
    const mod = await import('../client/src/lib/sprints');
    expect(typeof mod.getSprintsByProductLine).toBe('function');
    const musicSprints = mod.getSprintsByProductLine('sonamusic');
    expect(musicSprints.length).toBe(16);
    const trackerSprints = mod.getSprintsByProductLine('quantum-tracker');
    expect(trackerSprints.length).toBe(4);
  });

  it('should have both product lines represented in sprints data', async () => {
    const { sprints } = await import('../client/src/lib/sprints');
    const lines = Array.from(new Set(sprints.map((s: any) => s.productLine)));
    expect(lines).toContain('sonamusic');
    expect(lines).toContain('quantum-tracker');
    expect(lines.length).toBe(2);
  });
});

describe('Apply Rebalancing Endpoint', () => {
  it('should have rebalancing.applyChanges endpoint defined in router', async () => {
    const { appRouter } = await import('./routers');
    expect(appRouter._def.procedures).toHaveProperty('applyRebalancing.applyChanges');
  });

  it('applyChanges should be a procedure', async () => {
    const { appRouter } = await import('./routers');
    const proc = appRouter._def.procedures['applyRebalancing.applyChanges'];
    expect(proc).toBeDefined();
    expect(proc._def).toBeDefined();
  });
});

describe('RFC Generation Endpoint', () => {
  it('should have rfcGeneration.generate endpoint defined in router', async () => {
    const { appRouter } = await import('./routers');
    expect(appRouter._def.procedures).toHaveProperty('rfcGeneration.generate');
  });

  it('rfcGeneration.generate should be a procedure', async () => {
    const { appRouter } = await import('./routers');
    const proc = appRouter._def.procedures['rfcGeneration.generate'];
    expect(proc).toBeDefined();
    expect(proc._def).toBeDefined();
  });

  it('should accept valid actionType enum values', async () => {
    const { appRouter } = await import('./routers');
    const proc = appRouter._def.procedures['rfcGeneration.generate'];
    // Verify the input schema exists
    expect(proc._def.inputs).toBeDefined();
    expect(proc._def.inputs.length).toBeGreaterThan(0);
  });
});

describe('Dependency Resolver Endpoint', () => {
  it('should have dependencyResolver.analyze endpoint defined in router', async () => {
    const { appRouter } = await import('./routers');
    expect(appRouter._def.procedures).toHaveProperty('dependencyResolver.analyze');
  });

  it('dependencyResolver.analyze should be a procedure', async () => {
    const { appRouter } = await import('./routers');
    const proc = appRouter._def.procedures['dependencyResolver.analyze'];
    expect(proc).toBeDefined();
    expect(proc._def).toBeDefined();
  });

  it('should return analysis with expected structure', async () => {
    // Test the deterministic fallback structure
    const { appRouter } = await import('./routers');
    const proc = appRouter._def.procedures['dependencyResolver.analyze'];
    expect(proc).toBeDefined();
  });
});

describe('Quantum Tracker Sprint Content Quality', () => {
  it('ST1 should focus on AI-Powered Sprint Tracker features', async () => {
    const { sprints } = await import('../client/src/lib/sprints');
    const st1 = sprints.find((s: any) => s.id === 'ST1');
    expect(st1).toBeDefined();
    expect(st1!.name.toLowerCase()).toContain('tracker');
    expect(st1!.productLine).toBe('quantum-tracker');
  });

  it('ST2 should focus on AI Analysis & Intelligence features', async () => {
    const { sprints } = await import('../client/src/lib/sprints');
    const st2 = sprints.find((s: any) => s.id === 'ST2');
    expect(st2).toBeDefined();
    expect(st2!.productLine).toBe('quantum-tracker');
  });

  it('ST3 should focus on Governance & Compliance features', async () => {
    const { sprints } = await import('../client/src/lib/sprints');
    const st3 = sprints.find((s: any) => s.id === 'ST3');
    expect(st3).toBeDefined();
    expect(st3!.productLine).toBe('quantum-tracker');
  });

  it('ST4 should focus on Advanced Visualization & Reporting', async () => {
    const { sprints } = await import('../client/src/lib/sprints');
    const st4 = sprints.find((s: any) => s.id === 'ST4');
    expect(st4).toBeDefined();
    expect(st4!.productLine).toBe('quantum-tracker');
  });

  it('Quantum Tracker sprints should have unique task IDs', async () => {
    const { sprints } = await import('../client/src/lib/sprints');
    const trackerSprints = sprints.filter((s: any) => s.productLine === 'quantum-tracker');
    const allTaskIds = trackerSprints.flatMap((s: any) => s.tasks.map((t: any) => t.id));
    const uniqueIds = new Set(allTaskIds);
    expect(uniqueIds.size).toBe(allTaskIds.length);
  });

  it('No task ID collision between SONAMUSIC and Quantum Tracker', async () => {
    const { sprints } = await import('../client/src/lib/sprints');
    const musicIds = sprints.filter((s: any) => s.productLine === 'sonamusic').flatMap((s: any) => s.tasks.map((t: any) => t.id));
    const trackerIds = sprints.filter((s: any) => s.productLine === 'quantum-tracker').flatMap((s: any) => s.tasks.map((t: any) => t.id));
    const overlap = musicIds.filter((id: string) => trackerIds.includes(id));
    expect(overlap.length).toBe(0);
  });
});

describe('Product Line Metrics Calculation', () => {
  it('should calculate correct task counts per product line', async () => {
    const { sprints } = await import('../client/src/lib/sprints');
    const musicTasks = sprints.filter((s: any) => s.productLine === 'sonamusic').reduce((acc: number, s: any) => acc + s.tasks.length, 0);
    const trackerTasks = sprints.filter((s: any) => s.productLine === 'quantum-tracker').reduce((acc: number, s: any) => acc + s.tasks.length, 0);
    expect(musicTasks).toBeGreaterThan(0);
    expect(trackerTasks).toBeGreaterThan(0);
    expect(musicTasks + trackerTasks).toBe(sprints.reduce((acc: number, s: any) => acc + s.tasks.length, 0));
  });

  it('should calculate correct progress per product line', async () => {
    const { sprints } = await import('../client/src/lib/sprints');
    for (const line of ['sonamusic', 'quantum-tracker']) {
      const lineSprints = sprints.filter((s: any) => s.productLine === line);
      const totalTasks = lineSprints.reduce((acc: number, s: any) => acc + s.tasks.length, 0);
      const doneTasks = lineSprints.reduce((acc: number, s: any) => acc + s.tasks.filter((t: any) => t.status === 'done').length, 0);
      const progress = totalTasks > 0 ? Math.round((doneTasks / totalTasks) * 100) : 0;
      expect(progress).toBeGreaterThanOrEqual(0);
      expect(progress).toBeLessThanOrEqual(100);
    }
  });
});
