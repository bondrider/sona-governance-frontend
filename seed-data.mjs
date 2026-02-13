/**
 * Seed script for SONA Sprint Tracker — Documents & Versions
 * Run: node seed-data.mjs
 */
import 'dotenv/config';
import mysql from 'mysql2/promise';

const DATABASE_URL = process.env.DATABASE_URL;
if (!DATABASE_URL) {
  console.error('DATABASE_URL not set');
  process.exit(1);
}

async function seed() {
  const connection = await mysql.createConnection(DATABASE_URL);
  console.log('Connected to database');

  // ═══════════════════════════════════════════════════════
  // VERSIONS — Real SONA project versions
  // ═══════════════════════════════════════════════════════
  const versions = [
    {
      versionTag: 'v1.0-mvp',
      name: 'SONA MVP — Core Music Creation',
      description: 'Minimum Viable Product: basic music creation flow with IntentEngine, CreationFlowAgent, and VORA emotional analysis. Single-user experience with 3 musical styles.',
      status: 'released',
      releaseDate: '2025-08-15',
      targetDate: '2025-08-01',
      sprintIds: JSON.stringify([]),
      dependencies: JSON.stringify([]),
      features: JSON.stringify([
        'Basic Intent Engine (monolithic)',
        'CreationFlowAgent v1',
        'VORA 4-dimension emotional analysis',
        'Single-user music creation',
        '3 musical styles (Pop, Rock, Jazz)',
        'Basic audio preview'
      ]),
      sortOrder: 1,
      createdBy: 'system-seed'
    },
    {
      versionTag: 'v1.5-agents',
      name: 'SONA Agent Ecosystem — Multi-Agent Foundation',
      description: 'Introduction of the multi-agent architecture with NexusAgent as LLM gateway, MaestroSquadCoordinator for orchestration, and the first 12 autonomous agents.',
      status: 'released',
      releaseDate: '2025-11-20',
      targetDate: '2025-11-01',
      sprintIds: JSON.stringify([]),
      dependencies: JSON.stringify(['v1.0-mvp']),
      features: JSON.stringify([
        'NexusAgent — unified LLM gateway',
        'MaestroSquadCoordinator — agent orchestration',
        '12 autonomous agents deployed',
        'SharedOntology v1 — common vocabulary',
        'Agent communication protocol',
        'Basic governance dashboard',
        'VORA expanded to 6 dimensions'
      ]),
      sortOrder: 2,
      createdBy: 'system-seed'
    },
    {
      versionTag: 'v2.0-collective',
      name: 'SONA Collective — Governance & Intelligence',
      description: 'Full collective intelligence with 38 agents, governance framework, SwarmHealingManager, and the PRISMA HiC (Human in Control) governance model. This is the version being stabilized by the current sprint roadmap.',
      status: 'in-progress',
      releaseDate: null,
      targetDate: '2026-06-30',
      sprintIds: JSON.stringify(['S1','S2','S3','S4','S5','S6','S7','S8','S9','S10','S11','S12','S13','S14','S15','S16']),
      dependencies: JSON.stringify(['v1.5-agents']),
      features: JSON.stringify([
        '38 autonomous agents',
        'VORA 8-dimension emotional engine',
        'IntentEngine v2 (unified, model-agnostic)',
        'SwarmHealingManager — self-healing',
        'PRISMA HiC governance model',
        'Collective Observability Platform',
        'IP & Patent documentation',
        'Canonical Agent Taxonomy',
        'Autopoietic self-governance',
        'Shared Component Library'
      ]),
      sortOrder: 3,
      createdBy: 'system-seed'
    },
    {
      versionTag: 'v2.1-prisma',
      name: 'PRISMA HiC — Human in Control Governance',
      description: 'Dedicated governance release implementing the PRISMA HiC (Human in Control) framework. Ensures human oversight over all autonomous agent decisions with audit trails, veto mechanisms, and transparency dashboards.',
      status: 'planned',
      releaseDate: null,
      targetDate: '2026-09-01',
      sprintIds: JSON.stringify(['S9','S15','S16']),
      dependencies: JSON.stringify(['v2.0-collective']),
      features: JSON.stringify([
        'PRISMA HiC governance dashboard v2',
        'Human veto mechanism for agent decisions',
        'Full audit trail for all agent actions',
        'Transparency dashboard for stakeholders',
        'Evolutionary fitness scoring',
        'Autopoietic self-governance protocols'
      ]),
      sortOrder: 4,
      createdBy: 'system-seed'
    },
    {
      versionTag: 'v3.0-evolution',
      name: 'SONA Evolution — Cognitive Architecture',
      description: 'Next-generation cognitive architecture with enhanced agent memory, cross-agent learning, and advanced musical intelligence. Planned for post-stabilization.',
      status: 'planned',
      releaseDate: null,
      targetDate: '2026-12-31',
      sprintIds: JSON.stringify(['S14']),
      dependencies: JSON.stringify(['v2.0-collective', 'v2.1-prisma']),
      features: JSON.stringify([
        'Enhanced cognitive architecture',
        'Cross-agent learning protocols',
        'Advanced musical intelligence',
        'User preference learning',
        'Collaborative creation modes',
        'Real-time performance optimization'
      ]),
      sortOrder: 5,
      createdBy: 'system-seed'
    }
  ];

  // ═══════════════════════════════════════════════════════
  // DOCUMENTS — Real SONA project documents
  // ═══════════════════════════════════════════════════════
  const documents = [
    {
      externalId: 'DOC-001',
      title: 'SONA Collective — Strategic Audit Report (AEGIS-1)',
      description: 'Comprehensive 360° audit of the SONA Collective codebase identifying 8 architectural drifts, 22 naming inconsistencies, 3 parallel Intent Engines, and 4 Socratic Engine variants. Produced by AEGIS-1 AI analysis.',
      documentType: 'analysis',
      url: null,
      filePath: null,
      status: 'current',
      supersededBy: null,
      versionTag: 'v2.0-collective',
      relatedSprints: JSON.stringify(['S1','S2','S3','S4','S5','S6','S7','S8','S9','S10','S11','S12']),
      tags: JSON.stringify(['audit', 'architecture', 'drift-analysis', 'AEGIS-1']),
      aiSummary: 'Identified 8 critical architectural drifts, 22 naming inconsistencies across Intelligence Cells, 3 parallel Intent Engine implementations, and 4 Socratic Engine variants. Recommends 12 consolidated sprints across 3 horizons for systematic resolution.',
      createdBy: 'AEGIS-1'
    },
    {
      externalId: 'DOC-002',
      title: 'Anti-Drift Roadmap — 16 Sprint Consolidation Plan',
      description: 'The definitive anti-drift roadmap organizing 16 sprints across 3 horizons (Stabilization, Consolidation, Evolution) with 74 tasks, dependency graphs, and Gantt timelines.',
      documentType: 'specification',
      url: null,
      filePath: null,
      status: 'current',
      supersededBy: null,
      versionTag: 'v2.0-collective',
      relatedSprints: JSON.stringify(['S1','S2','S3','S4','S5','S6','S7','S8','S9','S10','S11','S12','S13','S14','S15','S16']),
      tags: JSON.stringify(['roadmap', 'sprints', 'anti-drift', 'planning']),
      aiSummary: '16 sprints across 3 horizons: Stabilization (S1-S3), Consolidation (S4-S8), Evolution (S9-S16). 74 total tasks with 40 from strategic audit. Critical path: S1→S3→S4→S5.',
      createdBy: 'AEGIS-1'
    },
    {
      externalId: 'DOC-003',
      title: 'PRISMA HiC — Human in Control Governance Framework',
      description: 'Complete governance framework specification for the PRISMA HiC (Human in Control) model, defining human oversight mechanisms, veto protocols, audit trails, and transparency requirements for autonomous agent decisions.',
      documentType: 'specification',
      url: null,
      filePath: null,
      status: 'current',
      supersededBy: null,
      versionTag: 'v2.1-prisma',
      relatedSprints: JSON.stringify(['S9','S15','S16']),
      tags: JSON.stringify(['governance', 'PRISMA', 'HiC', 'human-oversight', 'ethics']),
      aiSummary: 'Defines the PRISMA HiC governance model ensuring human oversight over all 38 autonomous agents. Includes veto mechanisms, audit trails, transparency dashboards, and evolutionary fitness scoring.',
      createdBy: 'system'
    },
    {
      externalId: 'DOC-004',
      title: 'VORA Engine — 8-Dimension Emotional Analysis Specification',
      description: 'Technical specification for the VORA (Voice-Oriented Resonance Analysis) Engine covering all 8 emotional dimensions: Valence, Arousal, Dominance, Novelty, Complexity, Familiarity, Cultural Resonance, and Temporal Dynamics.',
      documentType: 'specification',
      url: null,
      filePath: null,
      status: 'current',
      supersededBy: null,
      versionTag: 'v2.0-collective',
      relatedSprints: JSON.stringify(['S2','S3','S5']),
      tags: JSON.stringify(['VORA', 'emotional-analysis', 'technical-spec', 'NLP']),
      aiSummary: 'Specifies the VORA 8-dimension emotional engine: Valence, Arousal, Dominance, Novelty, Complexity, Familiarity, Cultural Resonance, Temporal Dynamics. Integrates with IntentEngine and CreationFlowAgent.',
      createdBy: 'system'
    },
    {
      externalId: 'DOC-005',
      title: 'Agent Taxonomy — Canonical Classification of 38 Agents',
      description: 'Canonical taxonomy classifying all 38 autonomous agents by function, tier, communication protocol, and governance level. Resolves the 22 naming inconsistencies identified in the strategic audit.',
      documentType: 'architecture',
      url: null,
      filePath: null,
      status: 'draft',
      supersededBy: null,
      versionTag: 'v2.0-collective',
      relatedSprints: JSON.stringify(['S12']),
      tags: JSON.stringify(['agents', 'taxonomy', 'architecture', 'naming']),
      aiSummary: 'Classifies 38 agents into 5 tiers: Core (NexusAgent, MaestroSquad), Intelligence (IntentEngine, VORA), Creative (CreationFlow, MusicGen), Governance (PRISMA, SwarmHealing), Support (QA, Monitoring). Resolves 22 naming inconsistencies.',
      createdBy: 'AEGIS-1'
    },
    {
      externalId: 'DOC-006',
      title: 'SharedOntology — Common Vocabulary & Type System',
      description: 'Definition of the SharedOntology module providing a unified vocabulary, type system, and semantic contracts across all 38 agents. Ensures consistent communication and reduces integration drift.',
      documentType: 'architecture',
      url: null,
      filePath: null,
      status: 'current',
      supersededBy: null,
      versionTag: 'v2.0-collective',
      relatedSprints: JSON.stringify(['S4','S6','S12','S13']),
      tags: JSON.stringify(['ontology', 'types', 'contracts', 'integration']),
      aiSummary: 'Defines the SharedOntology module with 150+ type definitions, 38 agent interface contracts, and semantic validation rules. Central to preventing integration drift across the collective.',
      createdBy: 'system'
    },
    {
      externalId: 'DOC-007',
      title: 'IP & Patent Strategy — SONA Collective Innovations',
      description: 'Intellectual property strategy document identifying 12 patentable innovations in the SONA Collective including the multi-agent music creation architecture, VORA emotional engine, and autopoietic governance model.',
      documentType: 'whitepaper',
      url: null,
      filePath: null,
      status: 'draft',
      supersededBy: null,
      versionTag: 'v2.0-collective',
      relatedSprints: JSON.stringify(['S11']),
      tags: JSON.stringify(['IP', 'patents', 'innovation', 'legal', 'strategy']),
      aiSummary: 'Identifies 12 patentable innovations: multi-agent music creation (PCT), VORA 8D emotional analysis, autopoietic governance, swarm healing, intent extraction pipeline, and 7 more. Recommends PCT filing strategy.',
      createdBy: 'system'
    },
    {
      externalId: 'DOC-008',
      title: 'SONA Sprint Tracker — Technical Architecture',
      description: 'Technical architecture document for the SONA Sprint Tracker application itself, covering the React + tRPC + Drizzle stack, SSOT sprint data model, AI-powered insights engine, and anti-drift monitoring.',
      documentType: 'architecture',
      url: null,
      filePath: null,
      status: 'current',
      supersededBy: null,
      versionTag: 'v2.0-collective',
      relatedSprints: JSON.stringify([]),
      tags: JSON.stringify(['tracker', 'architecture', 'React', 'tRPC', 'meta']),
      aiSummary: 'Documents the Sprint Tracker architecture: React 19 + Tailwind 4 frontend, tRPC 11 + Express 4 backend, Drizzle ORM + TiDB, SSOT sprint data model with 16 sprints and 74 tasks, AEGIS-1 AI analysis engine.',
      createdBy: 'system'
    },
    {
      externalId: 'DOC-009',
      title: 'Executive Summary — SONA Collective for Investors',
      description: 'Executive summary presentation for potential investors covering the SONA Collective vision, market opportunity, technical differentiation, team, and funding requirements.',
      documentType: 'presentation',
      url: null,
      filePath: null,
      status: 'current',
      supersededBy: null,
      versionTag: 'v2.0-collective',
      relatedSprints: JSON.stringify([]),
      tags: JSON.stringify(['executive', 'investors', 'pitch', 'business']),
      aiSummary: 'Investor-facing executive summary: AI-powered collective music creation platform with 38 autonomous agents, 8D emotional analysis, and autopoietic governance. Target market: $26.2B global music creation industry.',
      createdBy: 'system'
    },
    {
      externalId: 'DOC-010',
      title: 'Context Keeper — Anti-Drift Monitoring Protocol',
      description: 'Operational protocol for the Context Keeper system that monitors architectural drift, generates realignment prompts, and maintains session continuity across Manus AI interactions.',
      documentType: 'guide',
      url: null,
      filePath: null,
      status: 'current',
      supersededBy: null,
      versionTag: 'v2.0-collective',
      relatedSprints: JSON.stringify(['S1','S2','S3','S4']),
      tags: JSON.stringify(['context-keeper', 'anti-drift', 'monitoring', 'protocol']),
      aiSummary: 'Defines the Context Keeper protocol: pre-session context injection, real-time drift detection, post-session snapshot capture, and realignment prompt generation using CoT + ToT + ReAct methodologies.',
      createdBy: 'AEGIS-1'
    }
  ];

  // Insert versions (upsert to avoid duplicates)
  console.log('Seeding versions...');
  for (const v of versions) {
    try {
      await connection.execute(
        `INSERT INTO versions (versionTag, name, description, status, releaseDate, targetDate, sprintIds, dependencies, features, sortOrder, createdBy)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE name=VALUES(name), description=VALUES(description), status=VALUES(status), releaseDate=VALUES(releaseDate), targetDate=VALUES(targetDate), sprintIds=VALUES(sprintIds), dependencies=VALUES(dependencies), features=VALUES(features), sortOrder=VALUES(sortOrder)`,
        [v.versionTag, v.name, v.description, v.status, v.releaseDate, v.targetDate, v.sprintIds, v.dependencies, v.features, v.sortOrder, v.createdBy]
      );
      console.log(`  ✓ ${v.versionTag}: ${v.name}`);
    } catch (err) {
      console.error(`  ✗ ${v.versionTag}: ${err.message}`);
    }
  }

  // Insert documents (upsert to avoid duplicates)
  console.log('Seeding documents...');
  for (const d of documents) {
    try {
      await connection.execute(
        `INSERT INTO documents (externalId, title, description, documentType, url, filePath, status, supersededBy, versionTag, relatedSprints, tags, aiSummary, createdBy)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE title=VALUES(title), description=VALUES(description), documentType=VALUES(documentType), status=VALUES(status), versionTag=VALUES(versionTag), relatedSprints=VALUES(relatedSprints), tags=VALUES(tags), aiSummary=VALUES(aiSummary)`,
        [d.externalId, d.title, d.description, d.documentType, d.url, d.filePath, d.status, d.supersededBy, d.versionTag, d.relatedSprints, d.tags, d.aiSummary, d.createdBy]
      );
      console.log(`  ✓ ${d.externalId}: ${d.title}`);
    } catch (err) {
      console.error(`  ✗ ${d.externalId}: ${err.message}`);
    }
  }

  console.log('\\nSeed complete!');
  console.log(`  Versions: ${versions.length}`);
  console.log(`  Documents: ${documents.length}`);

  await connection.end();
}

seed().catch(err => {
  console.error('Seed failed:', err);
  process.exit(1);
});
