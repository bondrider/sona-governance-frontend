import { ENV } from "./_core/env";
import { execSync } from "child_process";
import { readFileSync } from "fs";
import { join } from "path";
import { homedir } from "os";

const GITHUB_API = "https://api.github.com";
const REPOS = [
  { owner: "bondrider", repo: "sonamusic", label: "sonamusic" },
  { owner: "bondrider", repo: "sona-governance-frontend", label: "sona-governance-frontend" },
];

let _cachedToken: string | null = null;

export function getGitHubTokenPublic(): string { return getGitHubToken(); }

function getGitHubToken(): string {
  if (_cachedToken) return _cachedToken;
  // Try ENV first
  const envToken = ENV.githubToken || '';
  if (envToken.length > 20) {
    _cachedToken = envToken;
    console.log(`[GitHub] Using ENV token`);
    return _cachedToken;
  }
  // Fallback: read directly from gh CLI config file
  try {
    const configPath = join(homedir(), '.config', 'gh', 'hosts.yml');
    const content = readFileSync(configPath, 'utf-8');
    // Parse the oauth_token from the YAML-like config
    const match = content.match(/oauth_token:\s*(gh[a-z]_[a-zA-Z0-9]+)/);
    if (match && match[1] && match[1].length > 20) {
      _cachedToken = match[1];
      console.log(`[GitHub] Using gh config file token (${_cachedToken.length} chars)`);
      return _cachedToken;
    }
  } catch (e) {
    console.log(`[GitHub] gh config file fallback failed: ${e}`);
  }
  // Last resort: try execSync
  try {
    const token = execSync('gh auth token 2>/dev/null', { encoding: 'utf-8' }).trim();
    if (token && token.length > 20) {
      _cachedToken = token;
      console.log(`[GitHub] Using gh CLI token`);
      return _cachedToken;
    }
  } catch { /* gh CLI not available */ }
  return envToken;
}

function headers() {
  const token = getGitHubToken();
  return {
    Authorization: `Bearer ${token}`,
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
    "User-Agent": "SONA-Sprint-Tracker/0.1.1",
  };
}

export interface GitHubCommit {
  sha: string;
  message: string;
  author: string;
  date: string;
  repo: string;
  url: string;
}

export interface GitHubIssue {
  number: number;
  title: string;
  state: string;
  labels: string[];
  createdAt: string;
  updatedAt: string;
  repo: string;
  url: string;
  body: string | null;
}

export interface GitHubPR {
  number: number;
  title: string;
  state: string;
  createdAt: string;
  updatedAt: string;
  mergedAt: string | null;
  repo: string;
  url: string;
  body: string | null;
  headBranch: string;
}

export interface GitHubBranch {
  name: string;
  sha: string;
  repo: string;
}

export interface GitHubRepoSummary {
  repo: string;
  description: string;
  defaultBranch: string;
  stars: number;
  forks: number;
  openIssues: number;
  lastPush: string;
  language: string | null;
}

export interface GitHubActivity {
  repos: GitHubRepoSummary[];
  recentCommits: GitHubCommit[];
  issues: GitHubIssue[];
  pullRequests: GitHubPR[];
  branches: GitHubBranch[];
  sprintMapping: SprintCommitMapping[];
}

export interface SprintCommitMapping {
  sprintId: string;
  commits: GitHubCommit[];
  relevanceScore: number;
}

async function fetchJSON<T>(url: string): Promise<T> {
  const res = await fetch(url, { headers: headers() });
  if (!res.ok) {
    throw new Error(`GitHub API error: ${res.status} ${res.statusText} for ${url}`);
  }
  return res.json() as Promise<T>;
}

export async function getRepoInfo(owner: string, repo: string): Promise<GitHubRepoSummary> {
  const data = await fetchJSON<any>(`${GITHUB_API}/repos/${owner}/${repo}`);
  return {
    repo: `${owner}/${repo}`,
    description: data.description || "",
    defaultBranch: data.default_branch,
    stars: data.stargazers_count,
    forks: data.forks_count,
    openIssues: data.open_issues_count,
    lastPush: data.pushed_at,
    language: data.language,
  };
}

export async function getRecentCommits(
  owner: string,
  repo: string,
  perPage = 30
): Promise<GitHubCommit[]> {
  const data = await fetchJSON<any[]>(
    `${GITHUB_API}/repos/${owner}/${repo}/commits?per_page=${perPage}`
  );
  return data.map((c) => ({
    sha: c.sha.slice(0, 8),
    message: c.commit.message.split("\n")[0],
    author: c.commit.author?.name || c.author?.login || "unknown",
    date: c.commit.author?.date || "",
    repo: `${owner}/${repo}`,
    url: c.html_url,
  }));
}

export async function getIssues(
  owner: string,
  repo: string,
  state: "open" | "closed" | "all" = "all",
  perPage = 30
): Promise<GitHubIssue[]> {
  const data = await fetchJSON<any[]>(
    `${GITHUB_API}/repos/${owner}/${repo}/issues?state=${state}&per_page=${perPage}`
  );
  return data
    .filter((i: any) => !i.pull_request) // Exclude PRs from issues
    .map((i: any) => ({
      number: i.number,
      title: i.title,
      state: i.state,
      labels: (i.labels || []).map((l: any) => l.name),
      createdAt: i.created_at,
      updatedAt: i.updated_at,
      repo: `${owner}/${repo}`,
      url: i.html_url,
      body: i.body?.slice(0, 500) || null,
    }));
}

export async function getPullRequests(
  owner: string,
  repo: string,
  state: "open" | "closed" | "all" = "all",
  perPage = 30
): Promise<GitHubPR[]> {
  const data = await fetchJSON<any[]>(
    `${GITHUB_API}/repos/${owner}/${repo}/pulls?state=${state}&per_page=${perPage}`
  );
  return data.map((pr: any) => ({
    number: pr.number,
    title: pr.title,
    state: pr.state,
    createdAt: pr.created_at,
    updatedAt: pr.updated_at,
    mergedAt: pr.merged_at,
    repo: `${owner}/${repo}`,
    url: pr.html_url,
    body: pr.body?.slice(0, 500) || null,
    headBranch: pr.head?.ref || "",
  }));
}

export async function getBranches(owner: string, repo: string): Promise<GitHubBranch[]> {
  const data = await fetchJSON<any[]>(`${GITHUB_API}/repos/${owner}/${repo}/branches`);
  return data.map((b: any) => ({
    name: b.name,
    sha: b.commit.sha.slice(0, 8),
    repo: `${owner}/${repo}`,
  }));
}

// Sprint keyword mapping for commit analysis
const SPRINT_KEYWORDS: Record<string, string[]> = {
  S1: ["intent engine", "nexus", "unified intent", "model-agnostic", "llm gateway", "S1"],
  S2: ["vora", "emotional analysis", "valence", "arousal", "S2"],
  S3: ["vora", "emotional", "cultural resonance", "temporal dynamics", "S3"],
  S4: ["socratic", "dialogue", "pnl", "modality", "S4"],
  S5: ["emotional processing", "sentiment", "emotion consolidation", "S5"],
  S6: ["episodic memory", "agent memory", "temporal context", "S6"],
  S7: ["architecture", "ip audit", "data model", "foundation", "S7"],
  S8: ["emotional arc", "api contract", "schema registry", "S8"],
  S9: ["proactive intent", "user profiling", "S9"],
  S10: ["observability", "opentelemetry", "quorum", "S10"],
  S11: ["ip documentation", "prior art", "patent", "S11"],
  S12: ["cell taxonomy", "deprecation", "changelog", "naming", "ontology", "S12"],
  S13: ["shared component", "component library", "S13"],
  S14: ["cognitive architecture", "swarm", "orchestrator", "S14"],
  S15: ["evolutionary fitness", "governance", "autopoietic", "S15"],
  S16: ["self-governance", "autonomous", "S16"],
};

function mapCommitsToSprints(commits: GitHubCommit[]): SprintCommitMapping[] {
  const mappings: Record<string, { commits: GitHubCommit[]; score: number }> = {};

  for (const [sprintId, keywords] of Object.entries(SPRINT_KEYWORDS)) {
    const matched = commits.filter((c) => {
      const msg = c.message.toLowerCase();
      return keywords.some((kw) => msg.includes(kw.toLowerCase()));
    });
    if (matched.length > 0) {
      mappings[sprintId] = {
        commits: matched,
        score: Math.min(1, matched.length / 5),
      };
    }
  }

  return Object.entries(mappings)
    .map(([sprintId, data]) => ({
      sprintId,
      commits: data.commits,
      relevanceScore: data.score,
    }))
    .sort((a, b) => b.relevanceScore - a.relevanceScore);
}

export async function getFullGitHubActivity(): Promise<GitHubActivity> {
  const results = await Promise.allSettled(
    REPOS.map(async ({ owner, repo }) => {
      const [repoInfo, commits, issues, prs, branches] = await Promise.all([
        getRepoInfo(owner, repo),
        getRecentCommits(owner, repo, 50),
        getIssues(owner, repo, "all", 30),
        getPullRequests(owner, repo, "all", 30),
        getBranches(owner, repo),
      ]);
      return { repoInfo, commits, issues, prs, branches };
    })
  );

  const repos: GitHubRepoSummary[] = [];
  const allCommits: GitHubCommit[] = [];
  const allIssues: GitHubIssue[] = [];
  const allPRs: GitHubPR[] = [];
  const allBranches: GitHubBranch[] = [];

  for (const result of results) {
    if (result.status === "rejected") {
      console.error(`[GitHub] Repo fetch failed:`, result.reason?.message || result.reason);
    }
    if (result.status === "fulfilled") {
      repos.push(result.value.repoInfo);
      allCommits.push(...result.value.commits);
      allIssues.push(...result.value.issues);
      allPRs.push(...result.value.prs);
      allBranches.push(...result.value.branches);
    }
  }

  // Sort commits by date descending
  allCommits.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  const sprintMapping = mapCommitsToSprints(allCommits);

  return {
    repos,
    recentCommits: allCommits.slice(0, 50),
    issues: allIssues,
    pullRequests: allPRs,
    branches: allBranches,
    sprintMapping,
  };
}

// Lightweight validation function for testing the token
export async function validateGitHubToken(): Promise<{ valid: boolean; user: string }> {
  try {
    const data = await fetchJSON<any>(`${GITHUB_API}/user`);
    return { valid: true, user: data.login };
  } catch {
    return { valid: false, user: "" };
  }
}

// ═══════════════════════════════════════════════════════
// GITHUB TAGS & RELEASES — For changelog sync (ST4-T7)
// ═══════════════════════════════════════════════════════

export interface GitHubTag {
  name: string;
  sha: string;
  date: string;
  repo: string;
}

export interface GitHubRelease {
  tagName: string;
  name: string;
  body: string | null;
  publishedAt: string;
  repo: string;
  url: string;
}

export interface ChangelogEntry {
  version: string;
  date: string;
  commitHash: string;
  repo: string;
  commits: GitHubCommit[];
  releaseNotes: string | null;
}

export async function getTags(owner: string, repo: string): Promise<GitHubTag[]> {
  try {
    const data = await fetchJSON<any[]>(`${GITHUB_API}/repos/${owner}/${repo}/tags?per_page=20`);
    return data.map((t: any) => ({
      name: t.name,
      sha: t.commit.sha.slice(0, 8),
      date: '', // Tags don't have dates directly, need commit info
      repo: `${owner}/${repo}`,
    }));
  } catch {
    return [];
  }
}

export async function getReleases(owner: string, repo: string): Promise<GitHubRelease[]> {
  try {
    const data = await fetchJSON<any[]>(`${GITHUB_API}/repos/${owner}/${repo}/releases?per_page=20`);
    return data.map((r: any) => ({
      tagName: r.tag_name,
      name: r.name || r.tag_name,
      body: r.body?.slice(0, 2000) || null,
      publishedAt: r.published_at,
      repo: `${owner}/${repo}`,
      url: r.html_url,
    }));
  } catch {
    return [];
  }
}

/**
 * Generate changelog entries by grouping commits between tags/releases.
 * Falls back to grouping by date if no tags exist.
 */
export async function generateChangelog(owner: string, repo: string): Promise<ChangelogEntry[]> {
  const [commits, releases] = await Promise.all([
    getRecentCommits(owner, repo, 100),
    getReleases(owner, repo),
  ]);

  const entries: ChangelogEntry[] = [];

  if (releases.length > 0) {
    // Group commits by release dates
    const sortedReleases = [...releases].sort(
      (a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
    );

    for (let i = 0; i < sortedReleases.length; i++) {
      const release = sortedReleases[i];
      const releaseDate = new Date(release.publishedAt).getTime();
      const prevReleaseDate = i + 1 < sortedReleases.length
        ? new Date(sortedReleases[i + 1].publishedAt).getTime()
        : 0;

      const releaseCommits = commits.filter(c => {
        const commitDate = new Date(c.date).getTime();
        return commitDate <= releaseDate && commitDate > prevReleaseDate;
      });

      entries.push({
        version: release.tagName,
        date: new Date(release.publishedAt).toISOString().split('T')[0],
        commitHash: releaseCommits[0]?.sha || '',
        repo: release.repo,
        commits: releaseCommits,
        releaseNotes: release.body,
      });
    }
  } else {
    // No releases — group commits by week
    const weekGroups: Record<string, GitHubCommit[]> = {};
    for (const commit of commits) {
      const d = new Date(commit.date);
      const weekStart = new Date(d);
      weekStart.setDate(d.getDate() - d.getDay());
      const key = weekStart.toISOString().split('T')[0];
      if (!weekGroups[key]) weekGroups[key] = [];
      weekGroups[key].push(commit);
    }

    const sortedWeeks = Object.entries(weekGroups).sort(
      (a, b) => new Date(b[0]).getTime() - new Date(a[0]).getTime()
    );

    for (const [weekDate, weekCommits] of sortedWeeks) {
      entries.push({
        version: `Week of ${weekDate}`,
        date: weekDate,
        commitHash: weekCommits[0]?.sha || '',
        repo: `${owner}/${repo}`,
        commits: weekCommits,
        releaseNotes: null,
      });
    }
  }

  return entries;
}

/**
 * Get full changelog across all tracked repos.
 */
export async function getFullChangelog(): Promise<ChangelogEntry[]> {
  const results = await Promise.allSettled(
    REPOS.map(({ owner, repo }) => generateChangelog(owner, repo))
  );

  const allEntries: ChangelogEntry[] = [];
  for (const result of results) {
    if (result.status === 'fulfilled') {
      allEntries.push(...result.value);
    }
  }

  // Sort by date descending
  allEntries.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  return allEntries;
}
