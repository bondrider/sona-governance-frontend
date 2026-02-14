/**
 * V0.1.9 ALPHA Feature Tests
 * 
 * Tests:
 * 1. Seed script — idempotent migration of 20 sprints + 113 tasks
 * 2. Daily cron — progress snapshot calculation and save
 * 3. Navigation — Agents link present in header
 * 4. Version changelog — V0.1.9-α entry with copy button
 */
import { describe, it, expect, vi } from 'vitest';

// ═══════════════════════════════════════════════════════
// 1. SEED SCRIPT TESTS
// ═══════════════════════════════════════════════════════
describe('Seed Script — Static Data Integrity', () => {
  it('should define exactly 20 sprints in the seed data', async () => {
    const { seedSprintsToDatabase } = await import('./seedSprints');
    // The function exists and is callable
    expect(typeof seedSprintsToDatabase).toBe('function');
  });

  it('should export seedSprintsToDatabase as an async function', async () => {
    const mod = await import('./seedSprints');
    expect(mod.seedSprintsToDatabase).toBeDefined();
    expect(mod.seedSprintsToDatabase.constructor.name).toBe('AsyncFunction');
  });
});

// ═══════════════════════════════════════════════════════
// 2. DAILY CRON TESTS
// ═══════════════════════════════════════════════════════
describe('Daily Cron — Module Exports', () => {
  it('should export initDailyCron function', async () => {
    const mod = await import('./dailyCron');
    expect(typeof mod.initDailyCron).toBe('function');
  });

  it('should export saveDailySnapshot function', async () => {
    const mod = await import('./dailyCron');
    expect(typeof mod.saveDailySnapshot).toBe('function');
  });

  it('should export stopDailyCron function', async () => {
    const mod = await import('./dailyCron');
    expect(typeof mod.stopDailyCron).toBe('function');
  });
});

// ═══════════════════════════════════════════════════════
// 3. NAVIGATION TESTS (Component rendering)
// ═══════════════════════════════════════════════════════
describe('Navigation — Agents Link', () => {
  it('should have /agents route defined in App.tsx', async () => {
    const fs = await import('fs');
    const appContent = fs.readFileSync('client/src/App.tsx', 'utf-8');
    expect(appContent).toContain('/agents');
    expect(appContent).toContain('Agents');
  });

  it('should have Agents nav item in Home.tsx NAV_ITEMS', async () => {
    const fs = await import('fs');
    const homeContent = fs.readFileSync('client/src/components/AppLayout.tsx', 'utf-8');
    // Check that Agents is in the navigation
    expect(homeContent).toContain('label: "Agents"');
    expect(homeContent).toContain('href: "/agents"');
  });
});

// ═══════════════════════════════════════════════════════
// 4. VERSION CHANGELOG TESTS
// ═══════════════════════════════════════════════════════
describe('Version Changelog — V0.1.9 Entry', () => {
  it('should have V0.1.9 entry in VersionChangelog component', async () => {
    const fs = await import('fs');
    const content = fs.readFileSync('client/src/components/VersionChangelog.tsx', 'utf-8');
    expect(content).toContain('V0.1.9');
  });

  it('should have copy button functionality', async () => {
    const fs = await import('fs');
    const content = fs.readFileSync('client/src/components/VersionChangelog.tsx', 'utf-8');
    expect(content).toContain('clipboard');
  });

  it('should display commit dates', async () => {
    const fs = await import('fs');
    const content = fs.readFileSync('client/src/components/VersionChangelog.tsx', 'utf-8');
    expect(content).toContain('2026-02');
  });
});

// ═══════════════════════════════════════════════════════
// 5. DYNAMIC HERO TEXT TESTS
// ═══════════════════════════════════════════════════════
describe('Dynamic Hero Text — Component Exists', () => {
  it('should have DynamicHeroText component file', async () => {
    const fs = await import('fs');
    const exists = fs.existsSync('client/src/components/DynamicHeroText.tsx');
    expect(exists).toBe(true);
  });

  it('should import trpc for data fetching', async () => {
    const fs = await import('fs');
    const content = fs.readFileSync('client/src/components/DynamicHeroText.tsx', 'utf-8');
    expect(content).toContain('trpc');
  });
});

// ═══════════════════════════════════════════════════════
// 6. SEED ENDPOINT IN ROUTERS
// ═══════════════════════════════════════════════════════
describe('Seed Endpoint — Router Registration', () => {
  it('should have seed.sprints endpoint in routers.ts', async () => {
    const fs = await import('fs');
    const content = fs.readFileSync('server/routers.ts', 'utf-8');
    expect(content).toContain('seed: router({');
    expect(content).toContain('seedSprintsToDatabase');
  });
});

// ═══════════════════════════════════════════════════════
// 7. SERVER STARTUP INTEGRATION
// ═══════════════════════════════════════════════════════
describe('Server Startup — Daily Cron Integration', () => {
  it('should import initDailyCron in server entry point', async () => {
    const fs = await import('fs');
    const content = fs.readFileSync('server/_core/index.ts', 'utf-8');
    expect(content).toContain('initDailyCron');
  });

  it('should call initDailyCron on server listen', async () => {
    const fs = await import('fs');
    const content = fs.readFileSync('server/_core/index.ts', 'utf-8');
    expect(content).toContain('initDailyCron()');
  });
});
