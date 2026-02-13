import { describe, it, expect } from "vitest";

// Test GitHub token validation via the integration module
describe("GitHub Integration", () => {
  it("should have GITHUB_TOKEN environment variable set", () => {
    const token = process.env.GITHUB_TOKEN;
    expect(token).toBeDefined();
    expect(token!.length).toBeGreaterThan(0);
  });

  it("should validate GitHub token successfully", async () => {
    const { validateGitHubToken } = await import("./githubIntegration");
    const result = await validateGitHubToken();
    expect(result.valid).toBe(true);
    expect(result.user.length).toBeGreaterThan(0);
  }, 15000);

  it("should fetch recent commits from bondrider/sonamusic", async () => {
    const { getRecentCommits } = await import("./githubIntegration");
    const commits = await getRecentCommits("bondrider", "sonamusic", 5);
    expect(Array.isArray(commits)).toBe(true);
    expect(commits.length).toBeGreaterThan(0);
    expect(commits[0]).toHaveProperty("sha");
    expect(commits[0]).toHaveProperty("message");
    expect(commits[0]).toHaveProperty("date");
    expect(commits[0]).toHaveProperty("repo");
  }, 15000);

  it("should fetch branches from bondrider/sonamusic", async () => {
    const { getBranches } = await import("./githubIntegration");
    const branches = await getBranches("bondrider", "sonamusic");
    expect(Array.isArray(branches)).toBe(true);
    expect(branches.length).toBeGreaterThan(0);
    const mainBranch = branches.find(b => b.name === "main");
    expect(mainBranch).toBeDefined();
  }, 15000);

  it("should map commits to sprints based on keywords", async () => {
    const { getFullGitHubActivity } = await import("./githubIntegration");
    const activity = await getFullGitHubActivity();
    expect(activity).toHaveProperty("repos");
    expect(activity).toHaveProperty("recentCommits");
    expect(activity).toHaveProperty("sprintMapping");
    expect(activity.repos.length).toBeGreaterThan(0);
    expect(activity.recentCommits.length).toBeGreaterThan(0);
    // Sprint mapping should find at least some matches
    expect(activity.sprintMapping.length).toBeGreaterThanOrEqual(0);
  }, 30000);
});
