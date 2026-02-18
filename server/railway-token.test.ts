import { describe, it, expect } from 'vitest';

describe('Railway API Token Validation', () => {
  it('should have RAILWAY_API_TOKEN set in environment', () => {
    const token = process.env.RAILWAY_API_TOKEN;
    expect(token).toBeDefined();
    expect(token).not.toBe('');
    expect(typeof token).toBe('string');
  });

  it('should authenticate successfully with Railway API', async () => {
    const token = process.env.RAILWAY_API_TOKEN;
    if (!token) {
      console.warn('RAILWAY_API_TOKEN not set, skipping API validation');
      return;
    }

    // Team/project tokens don't support the `me` query, use `projects` instead
    const response = await fetch('https://backboard.railway.app/graphql/v2', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        query: '{ projects { edges { node { id name } } } }',
      }),
    });

    expect(response.status).toBe(200);
    const data = await response.json();

    // If token is valid, data.data.projects should exist
    expect(data.data).toBeDefined();
    expect(data.data.projects).toBeDefined();
    expect(data.data.projects.edges.length).toBeGreaterThan(0);

    // Verify SONAMUSIC project is accessible
    const trackerProject = data.data.projects.edges.find(
      (e: any) => e.node.name === 'SONAMUSIC'
    );
    expect(trackerProject).toBeDefined();
  });
});
