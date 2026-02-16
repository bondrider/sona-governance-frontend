import { describe, it, expect } from "vitest";
import fs from "fs";
import path from "path";
import { execSync } from "child_process";

const ROOT = path.resolve(__dirname, "..");

describe("ST1-T32: Version Bump Script & GitHub Action", () => {
  // ── Script existence & permissions ────────────────────────
  it("bump-version.sh exists and is executable", () => {
    const scriptPath = path.join(ROOT, "bump-version.sh");
    expect(fs.existsSync(scriptPath)).toBe(true);
    const stats = fs.statSync(scriptPath);
    // Check executable bit (owner)
    expect(stats.mode & 0o100).toBeTruthy();
  });

  it("bump-version.sh contains correct version extraction logic", () => {
    const content = fs.readFileSync(path.join(ROOT, "bump-version.sh"), "utf-8");
    expect(content).toContain("TRACKER_VERSION_TAG");
    expect(content).toContain("TRACKER_VERSION =");
    expect(content).toContain("TRACKER_VERSION_DATE");
    expect(content).toContain("package.json");
    expect(content).toContain("set -euo pipefail");
  });

  it("bump-version.sh supports patch, minor, and major bump types", () => {
    const content = fs.readFileSync(path.join(ROOT, "bump-version.sh"), "utf-8");
    expect(content).toContain("patch)");
    expect(content).toContain("minor)");
    expect(content).toContain("major)");
  });

  // ── Dry-run test (backup → bump → verify → revert) ───────
  it("bump-version.sh correctly bumps patch version", () => {
    const versionFile = path.join(ROOT, "shared/version.ts");
    const pkgFile = path.join(ROOT, "package.json");

    // Backup
    const origVersion = fs.readFileSync(versionFile, "utf-8");
    const origPkg = fs.readFileSync(pkgFile, "utf-8");

    try {
      // Execute bump
      const output = execSync("bash bump-version.sh patch", {
        cwd: ROOT,
        encoding: "utf-8",
      });
      expect(output).toContain("Bumping version:");
      expect(output).toContain("→");

      // Verify version.ts was updated
      const newVersion = fs.readFileSync(versionFile, "utf-8");
      const versionMatch = newVersion.match(/TRACKER_VERSION = "V(\d+\.\d+\.\d+)"/);
      expect(versionMatch).toBeTruthy();

      // Verify package.json was updated
      const newPkg = JSON.parse(fs.readFileSync(pkgFile, "utf-8"));
      expect(newPkg.version).toMatch(/^\d+\.\d+\.\d+$/);
    } finally {
      // Always revert
      fs.writeFileSync(versionFile, origVersion);
      fs.writeFileSync(pkgFile, origPkg);
    }
  });

  // ── GitHub Action workflow ────────────────────────────────
  it("version-bump.yml workflow exists", () => {
    const workflowPath = path.join(ROOT, ".github/workflows/version-bump.yml");
    expect(fs.existsSync(workflowPath)).toBe(true);
  });

  it("version-bump.yml has correct structure", () => {
    const content = fs.readFileSync(
      path.join(ROOT, ".github/workflows/version-bump.yml"),
      "utf-8"
    );
    expect(content).toContain("name: Version Bump");
    expect(content).toContain("branches: [main]");
    expect(content).toContain("contents: write");
    expect(content).toContain("bump-version.sh");
    expect(content).toContain("pnpm test");
    // Anti-loop guard
    expect(content).toContain("chore(release):");
  });

  it("version-bump.yml has infinite loop prevention", () => {
    const content = fs.readFileSync(
      path.join(ROOT, ".github/workflows/version-bump.yml"),
      "utf-8"
    );
    // Must skip when commit message is a version bump
    expect(content).toContain("!startsWith(github.event.head_commit.message");
  });

  // ── Version consistency ───────────────────────────────────
  it("shared/version.ts and VersionChangelog are in sync", () => {
    const versionTs = fs.readFileSync(path.join(ROOT, "shared/version.ts"), "utf-8");
    const versionMatch = versionTs.match(/TRACKER_VERSION = "(V[\d.]+)"/);
    expect(versionMatch).toBeTruthy();

    const changelog = fs.readFileSync(
      path.join(ROOT, "client/src/components/VersionChangelog.tsx"),
      "utf-8"
    );
    const firstChangelogVersion = changelog.match(/version:\s*"(V[\d.]+)"/);
    expect(firstChangelogVersion).toBeTruthy();
    expect(firstChangelogVersion![1]).toBe(versionMatch![1]);
  });
});
