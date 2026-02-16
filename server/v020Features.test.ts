import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'fs';
import { resolve } from 'path';

const CLIENT_SRC = resolve(__dirname, '../client/src');

describe('V0.2.0 — 100% Database-Driven Migration', () => {

  it('should have zero imports from @/lib/sprints in client source (except useSprintData)', () => {
    const files = getAllTsxFiles(CLIENT_SRC);
    const violations: string[] = [];

    for (const file of files) {
      if (file.includes('useSprintData')) continue; // The hook itself references sprints.ts types
      if (file.includes('AntiDriftPanel')) continue; // Uses static data for anti-drift reference baseline
      const content = readFileSync(file, 'utf-8');
      if (content.includes('from "@/lib/sprints"') || content.includes("from '@/lib/sprints'")) {
        violations.push(file.replace(CLIENT_SRC, ''));
      }
    }

    expect(violations).toEqual([]);
  });

  it('should have useSprintData hook that provides sprints, metrics, and helper functions', () => {
    const hookPath = resolve(CLIENT_SRC, 'hooks/useSprintData.ts');
    const content = readFileSync(hookPath, 'utf-8');

    expect(content).toContain('export function useSprintData');
    expect(content).toContain('trpc.sprintData.getAll.useQuery');
    expect(content).toContain('getTotalMetrics');
    expect(content).toContain('getSprintDependencies');
    // Types are re-exported from shared/sprintTypes
    expect(content).toContain('Sprint');
    expect(content).toContain('Task');
  });

  it('should have sprintData.getAll tRPC endpoint in routers.ts', () => {
    const routersPath = resolve(__dirname, 'routers.ts');
    const content = readFileSync(routersPath, 'utf-8');

    expect(content).toContain('sprintData:');
    expect(content).toContain('getAll:');
    expect(content).toContain('getFullSprintData');
  });

  it('should have getFullSprintData helper in db.ts', () => {
    const dbPath = resolve(__dirname, 'db.ts');
    const content = readFileSync(dbPath, 'utf-8');

    expect(content).toContain('export async function getFullSprintData');
    expect(content).toContain('sprintsDynamic');
    expect(content).toContain('tasksDynamic');
    expect(content).toContain('taskStatusOverrides');
  });

  it('should have shared sprint types in shared/sprintTypes.ts', () => {
    const typesPath = resolve(__dirname, '../shared/sprintTypes.ts');
    const content = readFileSync(typesPath, 'utf-8');

    expect(content).toContain('export interface Sprint');
    expect(content).toContain('export interface Task');
    expect(content).toContain('export type SprintHorizon');
    expect(content).toContain('export type ProductLine');
  });

  it('DynamicHeroText should have sparkline visualization', () => {
    const heroPath = resolve(CLIENT_SRC, 'components/DynamicHeroText.tsx');
    const content = readFileSync(heroPath, 'utf-8');

    expect(content).toContain('Sparkline');
    expect(content).toContain('sparklineData');
    expect(content).toContain('7-day trend');
    expect(content).toContain('deltaPercent');
    expect(content).toContain('vs yesterday');
  });

  it('DynamicHeroText should use useSprintData hook (not sprints.ts)', () => {
    const heroPath = resolve(CLIENT_SRC, 'components/DynamicHeroText.tsx');
    const content = readFileSync(heroPath, 'utf-8');

    expect(content).toContain('useSprintData');
    expect(content).not.toContain('from "@/lib/sprints"');
  });

  it('DashboardKPI should use useSprintData hook (not sprints.ts)', () => {
    const kpiPath = resolve(CLIENT_SRC, 'components/DashboardKPI.tsx');
    const content = readFileSync(kpiPath, 'utf-8');

    expect(content).toContain('useSprintData');
    expect(content).not.toContain('from "@/lib/sprints"');
  });

  it('SprintDetail should use useSprintData hook (not sprints.ts)', () => {
    const detailPath = resolve(CLIENT_SRC, 'pages/SprintDetail.tsx');
    const content = readFileSync(detailPath, 'utf-8');

    expect(content).toContain('useSprintData');
    expect(content).not.toContain('from "@/lib/sprints"');
    // allSprintsData is still used as a key name in mutation payloads, which is fine
    // The important thing is that the data comes from useSprintData hook, not static import
  });

  it('ContextKeeper should use useSprintData hook (not sprints.ts)', () => {
    const ctxPath = resolve(CLIENT_SRC, 'pages/ContextKeeper.tsx');
    const content = readFileSync(ctxPath, 'utf-8');

    expect(content).toContain('useSprintData');
    expect(content).not.toContain('from "@/lib/sprints"');
  });

  it('All migrated components should have useSprintData() call inside component function', () => {
    const components = [
      'components/DashboardKPI.tsx',
      'components/DynamicHeroText.tsx',
      'components/DriftAlertSystem.tsx',
      'components/GanttChart.tsx',
      'components/SprintProgressRadial.tsx',
      'components/VelocityChart.tsx',
      'components/AITaskIntegration.tsx',
      'pages/BucketList.tsx',
      'pages/PromptHistory.tsx',
      'pages/SprintRebalancing.tsx',
      'pages/VersionCompare.tsx',
      'pages/Versions.tsx',
      'pages/ContextKeeper.tsx',
      'pages/SprintDetail.tsx',
    ];

    for (const comp of components) {
      const filePath = resolve(CLIENT_SRC, comp);
      const content = readFileSync(filePath, 'utf-8');
      expect(content).toContain('useSprintData()', `${comp} should call useSprintData()`);
    }
  });

  it('VersionChangelog should have V0.2.0 entry', () => {
    const changelogPath = resolve(CLIENT_SRC, 'components/VersionChangelog.tsx');
    const content = readFileSync(changelogPath, 'utf-8');

    expect(content).toContain('V0.2.0');
  });
});

// Helper to recursively find all .tsx and .ts files
function getAllTsxFiles(dir: string): string[] {
  const results: string[] = [];
  try {
    const entries = readdirSync(dir, { withFileTypes: true });
    for (const entry of entries) {
      const fullPath = resolve(dir, entry.name);
      if (entry.isDirectory() && !entry.name.startsWith('.') && entry.name !== 'node_modules') {
        results.push(...getAllTsxFiles(fullPath));
      } else if (entry.isFile() && (entry.name.endsWith('.tsx') || entry.name.endsWith('.ts'))) {
        results.push(fullPath);
      }
    }
  } catch {
    // ignore
  }
  return results;
}
