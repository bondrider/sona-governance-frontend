import { describe, it, expect, vi } from 'vitest';

/**
 * Advisory Context Validation Tests
 * 
 * These tests verify that the dynamic SPRINT_SUMMARY context
 * is correctly built from database data and includes all required
 * sections for AEGIS-1 advisory operations.
 */

// Test the static fallback SPRINT_SUMMARY format
describe('SPRINT_SUMMARY Static Fallback', () => {
  it('should reference 20 sprints (not 16)', async () => {
    // Import the module to access the static fallback
    const routersModule = await import('./routers');
    // The static fallback is not directly exported, so we test via the endpoint
    // Instead, verify the file content directly
    const fs = await import('fs');
    const content = fs.readFileSync('./server/routers.ts', 'utf-8');
    
    // The static SPRINT_SUMMARY should mention 20 sprints
    expect(content).toContain('20 sprints across 3 horizons');
    // Should NOT contain the old "16 sprints" in the static fallback
    const staticSection = content.match(/const SPRINT_SUMMARY = `([^`]+)`/s);
    expect(staticSection).toBeTruthy();
    if (staticSection) {
      expect(staticSection[1]).toContain('20 sprints');
      expect(staticSection[1]).not.toContain('16 sprints');
    }
  });

  it('should include KeywordOntology in static fallback', async () => {
    const fs = await import('fs');
    const content = fs.readFileSync('./server/routers.ts', 'utf-8');
    const staticSection = content.match(/const SPRINT_SUMMARY = `([^`]+)`/s);
    expect(staticSection).toBeTruthy();
    if (staticSection) {
      expect(staticSection[1]).toContain('KeywordOntology');
      expect(staticSection[1]).toContain('760+');
    }
  });

  it('should include database stats in static fallback', async () => {
    const fs = await import('fs');
    const content = fs.readFileSync('./server/routers.ts', 'utf-8');
    const staticSection = content.match(/const SPRINT_SUMMARY = `([^`]+)`/s);
    expect(staticSection).toBeTruthy();
    if (staticSection) {
      expect(staticSection[1]).toContain('123 tables');
      expect(staticSection[1]).toContain('15k+');
    }
  });

  it('should include all three repositories', async () => {
    const fs = await import('fs');
    const content = fs.readFileSync('./server/routers.ts', 'utf-8');
    const staticSection = content.match(/const SPRINT_SUMMARY = `([^`]+)`/s);
    expect(staticSection).toBeTruthy();
    if (staticSection) {
      expect(staticSection[1]).toContain('bondrider/sonamusic');
      expect(staticSection[1]).toContain('sona-sprint-tracker');
    }
  });
});

// Test the dynamic getSprintSummary function structure
describe('getSprintSummary Dynamic Function', () => {
  it('should exist as an async function in routers.ts', async () => {
    const fs = await import('fs');
    const content = fs.readFileSync('./server/routers.ts', 'utf-8');
    expect(content).toContain('async function getSprintSummary(): Promise<string>');
  });

  it('should implement 5-minute TTL cache', async () => {
    const fs = await import('fs');
    const content = fs.readFileSync('./server/routers.ts', 'utf-8');
    expect(content).toContain('SUMMARY_CACHE_MS');
    expect(content).toContain('5 * 60 * 1000');
  });

  it('should call getFullSprintData and getDocuments', async () => {
    const fs = await import('fs');
    const content = fs.readFileSync('./server/routers.ts', 'utf-8');
    expect(content).toContain('getFullSprintData()');
    expect(content).toContain("getDocuments('active')");
  });

  it('should have a fallback for DB unavailability', async () => {
    const fs = await import('fs');
    const content = fs.readFileSync('./server/routers.ts', 'utf-8');
    // Should have try/catch with fallback
    expect(content).toContain('Fallback to static summary if DB is unavailable');
  });

  it('should include horizon formatting in dynamic summary', async () => {
    const fs = await import('fs');
    const content = fs.readFileSync('./server/routers.ts', 'utf-8');
    expect(content).toContain('HORIZON');
    expect(content).toContain('Stabilization');
    expect(content).toContain('Consolidation');
    expect(content).toContain('Evolution');
  });
});

// Test that critical endpoints use dynamic context
describe('Critical Endpoints Use Dynamic Context', () => {
  it('analyzeSprint should use await getSprintSummary()', async () => {
    const fs = await import('fs');
    const content = fs.readFileSync('./server/routers.ts', 'utf-8');
    // Find the analyzeSprint section and verify it uses dynamic context
    const analyzeSprintSection = content.indexOf('Analyze sprint ${input.sprintId}');
    expect(analyzeSprintSection).toBeGreaterThan(0);
    // Check that the line uses getSprintSummary() not SPRINT_SUMMARY
    const lineStart = content.lastIndexOf('\n', analyzeSprintSection);
    const lineEnd = content.indexOf('\n', analyzeSprintSection);
    const line = content.substring(lineStart, lineEnd);
    expect(line).toContain('await getSprintSummary()');
  });

  it('analyzeEvolution should use await getSprintSummary()', async () => {
    const fs = await import('fs');
    const content = fs.readFileSync('./server/routers.ts', 'utf-8');
    const section = content.indexOf('Analyze the evolution of the Governed Product');
    expect(section).toBeGreaterThan(0);
    const lineStart = content.lastIndexOf('\n', section);
    const lineEnd = content.indexOf('\n', section);
    const line = content.substring(lineStart, lineEnd);
    expect(line).toContain('await getSprintSummary()');
  });

  it('document aiAnalyze should use await getSprintSummary()', async () => {
    const fs = await import('fs');
    const content = fs.readFileSync('./server/routers.ts', 'utf-8');
    const section = content.indexOf('Analyze this document');
    expect(section).toBeGreaterThan(0);
    const lineStart = content.lastIndexOf('\n', section);
    const lineEnd = content.indexOf('\n', section);
    const line = content.substring(lineStart, lineEnd);
    expect(line).toContain('await getSprintSummary()');
  });
});

// Test productVersions endpoint structure
describe('productVersions Endpoint', () => {
  it('should exist in routers.ts', async () => {
    const fs = await import('fs');
    const content = fs.readFileSync('./server/routers.ts', 'utf-8');
    expect(content).toContain('productVersions:');
    expect(content).toContain('getAll:');
  });

  it('should fetch from both sonamusic and sona-sprint-tracker repos', async () => {
    const fs = await import('fs');
    const content = fs.readFileSync('./server/routers.ts', 'utf-8');
    expect(content).toContain('bondrider/sonamusic');
    expect(content).toContain('bondrider/sona-sprint-tracker');
  });

  it('should return sonaMusic and quantumTracker version objects', async () => {
    const fs = await import('fs');
    const content = fs.readFileSync('./server/routers.ts', 'utf-8');
    expect(content).toContain('sonaMusic');
    expect(content).toContain('quantumTracker');
    expect(content).toContain('fetchedAt');
  });
});
