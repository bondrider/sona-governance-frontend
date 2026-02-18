# SONAMUSIC Auto-Versioning System — Technical Reference

**Document ID:** DOC-VERS-001  
**Version:** v1.0  
**Status:** Current  
**Date:** 2026-02-16  
**Related Sprints:** ST1  
**Related Tasks:** ST1-T31, ST1-T32  

---

## 1. Executive Summary

The SONAMUSIC project uses a **dual-strategy auto-versioning system** that ensures every commit receives a unique, traceable version number. The system combines a local **Husky v9 pre-commit hook** with a planned **GitHub Action CI/CD pipeline** to provide defense-in-depth versioning. The Single Source of Truth (SSOT) for version information is `shared/version.ts`.

---

## 2. Version Format

```
SONA v{MAJOR}.{MINOR}.{PATCH}-{STAGE} | {DATE} UTC | {COMMIT_HASH}
```

**Example:** `SONA v0.2.36-alpha | 2026-02-16 01:36 UTC | 76a54ea`

| Field | Description | Current Value |
|-------|-------------|---------------|
| MAJOR | Breaking architectural changes | 0 |
| MINOR | Feature milestones | 2 |
| PATCH | Auto-incremented per commit | 36 |
| STAGE | Release maturity | alpha |
| DATE | UTC timestamp of commit | 2026-02-16 01:36 |
| COMMIT_HASH | Short git SHA | 76a54ea |

---

## 3. Architecture Overview

```mermaid
graph TB
    subgraph "Developer Workflow"
        A[Developer writes code] --> B[git commit]
        B --> C{Husky v9 Pre-Commit Hook}
        C --> D[bump-version.sh]
        D --> E[Read current patch from version.ts]
        E --> F[Increment patch +1]
        F --> G[Update version.ts]
        F --> H[Update package.json]
        G --> I[git add version.ts package.json]
        H --> I
        I --> J[Commit proceeds with bumped version]
    end
    
    subgraph "CI/CD Safety Net"
        J --> K[git push origin main]
        K --> L{GitHub Action version-bump.yml}
        L --> M{Version matches HEAD?}
        M -->|Yes| N[Skip - already bumped]
        M -->|No| O[Bump version + commit with skip-ci]
    end
    
    subgraph "Deployment"
        K --> P[Railway auto-deploy]
        P --> Q[Production reflects new version]
    end
    
    style C fill:#10b981,color:#fff
    style L fill:#6366f1,color:#fff
    style Q fill:#f59e0b,color:#000
```

---

## 4. Dual-Strategy Design

```mermaid
graph LR
    subgraph "Strategy A: Local Hook"
        A1[Husky v9] --> A2[.husky/pre-commit]
        A2 --> A3[scripts/bump-version.sh]
        A3 --> A4[version.ts + package.json]
    end
    
    subgraph "Strategy B: CI/CD"
        B1[GitHub Action] --> B2[version-bump.yml]
        B2 --> B3[Detect mismatch]
        B3 --> B4[Bump + push with skip-ci]
    end
    
    A4 --> C[SSOT: shared/version.ts]
    B4 --> C
    
    C --> D[Railway Deploy]
    C --> E[Quantum Tracker Display]
    
    style A1 fill:#10b981,color:#fff
    style B1 fill:#6366f1,color:#fff
    style C fill:#f59e0b,color:#000
```

### Why Dual Strategy?

| Scenario | Strategy A (Husky) | Strategy B (GitHub Action) |
|----------|-------------------|---------------------------|
| Local commit | Fires pre-commit hook | N/A until push |
| Direct push to main | May not fire (no local hook) | Catches and fixes |
| CI/CD environment | Not available | Primary mechanism |
| Merge via PR | Fires on merge commit | Backup if hook missed |
| Railway deploy | N/A | Version already correct |

---

## 5. File Architecture

```mermaid
graph TD
    subgraph "Version SSOT"
        V[shared/version.ts]
    end
    
    subgraph "Hook Infrastructure"
        H1[.husky/pre-commit]
        H2[.husky/_/pre-commit]
        H3[.husky/_/h]
        H1 --> S[scripts/bump-version.sh]
        H2 --> H3
        H3 --> H1
    end
    
    subgraph "CI/CD Infrastructure"
        G[.github/workflows/version-bump.yml]
    end
    
    subgraph "Package Metadata"
        P[package.json]
    end
    
    S --> V
    S --> P
    G --> V
    G --> P
    
    style V fill:#f59e0b,color:#000
    style S fill:#10b981,color:#fff
    style G fill:#6366f1,color:#fff
```

### Key Files

| File | Purpose | Editable? |
|------|---------|-----------|
| `shared/version.ts` | SSOT — exports SONA_VERSION object | Auto-updated only |
| `scripts/bump-version.sh` | Reads, increments, writes version | Yes (infra) |
| `.husky/pre-commit` | Calls bump-version.sh | Yes (infra) |
| `package.json` | npm version field (synced) | Auto-updated only |
| `.github/workflows/version-bump.yml` | CI/CD safety net | Yes (infra) |

---

## 6. bump-version.sh Logic Flow

```mermaid
flowchart TD
    A[Start: pre-commit hook fires] --> B[Read VERSION_FILE]
    B --> C[Extract CURRENT_PATCH via grep]
    C --> D[NEW_PATCH = CURRENT_PATCH + 1]
    D --> E[Get COMMIT_HASH via git rev-parse --short HEAD]
    E --> F[Get DATE via date -u]
    F --> G[sed -i: update patch in version.ts]
    G --> H[sed -i: update date in version.ts]
    H --> I[sed -i: update commitHash in version.ts]
    I --> J[sed -i: update version in package.json]
    J --> K[git add version.ts package.json]
    K --> L[Echo: SONA version bumped to v0.2.NEW_PATCH-alpha]
    L --> M[End: commit proceeds with updated files]
    
    style A fill:#10b981,color:#fff
    style M fill:#6366f1,color:#fff
```

---

## 7. Version History Reconstruction

```mermaid
gantt
    title SONAMUSIC Version History (v0.2.27 → v0.2.36)
    dateFormat YYYY-MM-DD
    section Pre-Unification
    v0.2.27 (manual)        :done, v27, 2026-02-14, 1d
    v0.2.28 (manual)        :done, v28, 2026-02-14, 1d
    v0.2.29 (manual)        :done, v29, 2026-02-15, 1d
    section Unification
    v0.2.30 (ace9669)       :done, v30, 2026-02-15, 1d
    section Missed Bumps
    v0.2.31 (db6fc70) DKI   :crit, v31, 2026-02-15, 1d
    v0.2.32 (7c0dfd7) merge :crit, v32, 2026-02-15, 1d
    v0.2.33 (e223db6) RAG   :crit, v33, 2026-02-15, 1d
    section Fixed
    v0.2.34 (hook test 1)   :active, v34, 2026-02-16, 1d
    v0.2.35 (hook test 2)   :active, v35, 2026-02-16, 1d
    v0.2.36 (76a54ea)       :active, v36, 2026-02-16, 1d
```

---

## 8. Root Cause Analysis

```mermaid
graph TD
    A[Problem: Version stuck at v0.2.30] --> B[Why? Pre-commit hook not firing]
    B --> C[Why? Husky not installed]
    C --> D[Why? No 'prepare' script in package.json]
    D --> E[Why? Husky v9 requires explicit init]
    E --> F[Why? Migration from husky v4 to v9 was incomplete]
    
    F --> G[Root Cause: Incomplete husky v9 migration]
    
    G --> H1[Fix 1: Add prepare script]
    G --> H2[Fix 2: Run npx husky init]
    G --> H3[Fix 3: Create GitHub Action backup]
    
    H1 --> I[Result: Auto-versioning restored]
    H2 --> I
    H3 --> I
    
    style A fill:#ef4444,color:#fff
    style G fill:#f59e0b,color:#000
    style I fill:#10b981,color:#fff
```

---

## 9. Cross-Project Version Independence

```mermaid
graph LR
    subgraph "SONAMUSIC (sonamusic repo)"
        SM[v0.2.36-alpha]
        SM_AUTO[Auto-incremented per commit]
        SM --> SM_AUTO
    end
    
    subgraph "Quantum Tracker (quantum-tracker)"
        ST[V0.2.32]
        ST_MANUAL[Manually bumped per release]
        ST --> ST_MANUAL
    end
    
    SM -.->|Read-only display| ST
    
    subgraph "SONA Governance Frontend"
        SG[Independent version]
    end
    
    style SM fill:#6366f1,color:#fff
    style ST fill:#10b981,color:#fff
    style SG fill:#f59e0b,color:#000
```

**Critical distinction:** SONAMUSIC and Quantum Tracker have **independent version lines**. The Tracker reads the Music version for display purposes only — there is no write dependency.

---

## 10. Husky v9 Hook Execution Chain

```mermaid
sequenceDiagram
    participant Dev as Developer
    participant Git as Git
    participant Husky as .husky/_/pre-commit
    participant Handler as .husky/_/h
    participant Script as .husky/pre-commit
    participant Bump as scripts/bump-version.sh
    participant FS as File System
    
    Dev->>Git: git commit -m "..."
    Git->>Husky: Execute pre-commit hook
    Husky->>Handler: Source handler script
    Handler->>Handler: Check HUSKY env var
    Handler->>Handler: Add node_modules/.bin to PATH
    Handler->>Script: sh -e .husky/pre-commit
    Script->>Bump: bash scripts/bump-version.sh
    Bump->>FS: Read shared/version.ts
    Bump->>Bump: PATCH = PATCH + 1
    Bump->>FS: Write shared/version.ts
    Bump->>FS: Write package.json
    Bump->>Git: git add version.ts package.json
    Bump-->>Dev: Echo "SONA version bumped to v0.2.XX"
    Git->>Git: Commit includes bumped files
```

---

## 11. Anti-Drift Versioning Principles

```mermaid
mindmap
    root((Anti-Drift Versioning))
        Traceability
            Every commit has unique version
            Commit hash embedded in version
            UTC timestamp for audit trail
        Automation
            No manual version management
            Pre-commit hook fires automatically
            CI/CD backup catches misses
        SSOT
            shared/version.ts is the truth
            package.json mirrors it
            No version in multiple places
        Defense in Depth
            Strategy A: Local Husky hook
            Strategy B: GitHub Action
            Both update same SSOT file
        Independence
            Music version != Tracker version
            Read-only cross-project display
            No circular dependencies
```

---

## 12. IP Protection Elements

| Element | Protection Type | Status |
|---------|----------------|--------|
| Dual-strategy versioning pattern | Trade secret | Active |
| Anti-drift version audit trail | Operational IP | Active |
| SSOT version.ts architecture | Architectural IP | Active |
| bump-version.sh automation | Process IP | Active |
| Cross-project version independence model | Design pattern IP | Active |

---

## 13. Stakeholder Impact Analysis

| Stakeholder | Impact | Benefit |
|-------------|--------|---------|
| Developers | Auto-versioning eliminates manual work | Consistent version tracking |
| Project Manager | Every commit is traceable | Audit trail for governance |
| Investors | Version progression shows momentum | Transparent development velocity |
| Artists/Users | Consistent version display | Trust in product maturity |
| AI Agents (AEGIS-1) | Version context for analysis | Anti-drift detection |
| QA/Testing | Version-tagged test results | Regression tracking |

---

## 14. Patent Potential Assessment

| Concept | Patentability | Notes |
|---------|--------------|-------|
| Dual-strategy auto-versioning (hook + CI/CD) | Low — prior art exists | Common pattern, but specific implementation is novel |
| Anti-drift version audit with AI analysis | Medium | Novel combination of versioning + AI drift detection |
| Cross-project version independence with read-only sync | Low | Standard microservices pattern |
| SSOT TypeScript version object with embedded metadata | Low | Common practice |

**Recommendation:** Focus IP protection on the **combination** of auto-versioning + AI anti-drift analysis as a trade secret rather than individual patents.

---

## 15. Five Additional Strategic Points

1. **Version Attestation with GPG Signing**: Consider signing version bump commits with GPG keys to create a tamper-proof audit trail. This is particularly important for investor-facing governance reports where version integrity must be verifiable.

2. **Semantic Commit Analysis**: The GitHub Action could analyze commit messages for conventional commit prefixes (`feat:`, `fix:`, `BREAKING:`) and auto-determine whether to increment patch, minor, or major version — enabling automatic semantic versioning without developer intervention.

3. **Version Rollback Safety Net**: The `bump-version.sh` script should create a `.version.bak` file before modifying `version.ts`, enabling atomic rollback if the commit fails mid-process. This prevents version file corruption in edge cases.

4. **Cross-Repo Version Coordination Events**: When SONAMUSIC reaches milestone versions (e.g., v0.3.0-beta), the Quantum Tracker should auto-create a context snapshot documenting the state of all sprints at that point — creating a permanent record of project state at each milestone.

5. **Version Health Dashboard Widget**: The Quantum Tracker should display a "Version Health" indicator showing: (a) time since last version bump, (b) commit count vs version count delta, (c) hook execution success rate — providing early warning if the auto-versioning system fails again.

---

## 16. Troubleshooting Guide

| Symptom | Cause | Fix |
|---------|-------|-----|
| Version not incrementing on commit | Husky not installed | Run `pnpm install` (triggers `prepare` script) |
| `core.hooksPath` not set | Husky init not run | Run `npx husky init` then restore `.husky/pre-commit` |
| GitHub Action creates infinite loop | Missing `[skip ci]` in commit message | Ensure commit message contains `[skip ci]` |
| package.json version out of sync | Old bump-version.sh | Update script to also sed package.json |
| Version shows wrong commit hash | Hash captured before commit | Expected behavior — hash is from previous commit |

---

## Appendix: Current Version State

```
SONAMUSIC:   v0.2.36-alpha (shared/version.ts, auto-incremented)
Quantum Tracker: V0.2.32 (manual release versioning)
Last commit:  76a54ea (2026-02-16)
Hook status:  Active (Husky v9)
CI/CD status: Pending (GitHub Action needs workflows permission)
```
