import { describe, it, expect } from 'vitest';

describe('Railway API Token Validation', () => {
  it('should have RAILWAY_API_TOKEN environment variable set', () => {
    const token = process.env.RAILWAY_API_TOKEN;
    expect(token).toBeDefined();
    expect(token).not.toBe('');
    expect(token!.length).toBeGreaterThan(10);
  });

  it('should authenticate with Railway API successfully', async () => {
    const token = process.env.RAILWAY_API_TOKEN;
    if (!token) {
      throw new Error('RAILWAY_API_TOKEN not set');
    }

    // Use Railway GraphQL API to list projects — workspace-scoped token
    const response = await fetch('https://backboard.railway.app/graphql/v2', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
      },
      body: JSON.stringify({
        query: `query { projects { edges { node { id name } } } }`,
      }),
    });

    expect(response.status).toBe(200);
    const data = await response.json();
    // Token is valid if we don't get errors
    expect(data.errors).toBeUndefined();
    expect(data.data).toBeDefined();
    expect(data.data.projects).toBeDefined();
  }, 15000);
});
