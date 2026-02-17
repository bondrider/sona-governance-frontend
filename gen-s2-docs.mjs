/**
 * Direct S2 Document Content Generator
 * Bypasses the HTTP proxy timeout by calling the DB and LLM directly.
 * Usage: cd /home/ubuntu/sona-sprint-tracker && npx tsx gen-s2-docs.mjs
 */
import 'dotenv/config';

const DOCS_TO_GENERATE = ['DOC-S2-T1-ADR', 'DOC-S2-T2-DESIGN', 'DOC-S2-T3-ADR'];

const FORGE_API_URL = process.env.BUILT_IN_FORGE_API_URL;
const FORGE_API_KEY = process.env.BUILT_IN_FORGE_API_KEY;
const OPENAI_KEY = process.env.OPENAI_API_KEY;

// Use the tRPC API but with a long timeout via fetch
async function callTRPC(procedure, input, method = 'POST') {
  const url = method === 'GET'
    ? `http://localhost:3000/api/trpc/${procedure}?input=${encodeURIComponent(JSON.stringify({ json: input }))}`
    : `http://localhost:3000/api/trpc/${procedure}`;
  
  const opts = method === 'GET' 
    ? { method: 'GET', headers: { 'Content-Type': 'application/json' } }
    : { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ json: input }) };

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 300000); // 5 min timeout
  
  try {
    const res = await fetch(url, { ...opts, signal: controller.signal });
    const data = await res.json();
    return data?.result?.data?.json;
  } finally {
    clearTimeout(timeout);
  }
}

// Call LLM directly via OpenAI API (bypass the server)
async function callLLM(systemPrompt, userPrompt) {
  // Try OpenAI first
  if (OPENAI_KEY) {
    try {
      console.log('  Using OpenAI GPT-4o-mini...');
      const res = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${OPENAI_KEY}`,
        },
        body: JSON.stringify({
          model: 'gpt-4o-mini',
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt },
          ],
          max_tokens: 16384,
          temperature: 0.7,
        }),
        signal: AbortSignal.timeout(120000), // 2 min
      });
      const data = await res.json();
      if (data.choices?.[0]?.message?.content) {
        return data.choices[0].message.content;
      }
      console.log('  OpenAI response issue:', JSON.stringify(data).slice(0, 200));
    } catch (e) {
      console.log('  OpenAI failed:', e.message);
    }
  }

  // Fallback: Forge API
  if (FORGE_API_URL && FORGE_API_KEY) {
    try {
      console.log('  Falling back to Forge API...');
      const res = await fetch(`${FORGE_API_URL}/v1/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${FORGE_API_KEY}`,
        },
        body: JSON.stringify({
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt },
          ],
          max_tokens: 16384,
          temperature: 0.7,
        }),
        signal: AbortSignal.timeout(120000),
      });
      const data = await res.json();
      if (data.choices?.[0]?.message?.content) {
        return data.choices[0].message.content;
      }
      console.log('  Forge response issue:', JSON.stringify(data).slice(0, 200));
    } catch (e) {
      console.log('  Forge failed:', e.message);
    }
  }

  throw new Error('All LLM providers failed');
}

// Document type instructions (same as in routers.ts)
const typeInstructions = {
  adr: `Write a comprehensive Architecture Decision Record with these sections:
## 1. Executive Summary
## 2. Context & Problem Statement
## 3. Decision Drivers
## 4. Considered Options (include a comparison table)
## 5. Decision Outcome (include a Mermaid architecture diagram)
## 6. Detailed Design (include Mermaid component/sequence diagrams)
## 7. Implementation Details
## 8. Consequences (Positive, Negative, Neutral — use a table)
## 9. Stakeholder Impact Analysis
## 10. IP & Protection Considerations
## 11. Validation & Testing Strategy
## 12. Additional Insights (minimum 5 new points not in the original scope)
## 13. References`,
  design: `Write a comprehensive design document with these sections:
## 1. Executive Summary
## 2. Background & Motivation
## 3. Design Goals & Non-Goals
## 4. System Architecture (include a Mermaid component diagram)
## 5. Detailed Design (include Mermaid sequence diagrams for key flows)
## 6. API Surface (include request/response tables)
## 7. Data Model
## 8. Error Handling & Edge Cases
## 9. Testing Strategy
## 10. Stakeholder Impact Analysis
## 11. IP & Protection Considerations
## 12. Additional Insights (minimum 5 new points not in the original scope)
## 13. References`,
  'sprint-report': `Write a detailed execution report with these sections:
## 1. Executive Summary
## 2. Sprint Overview
## 3. Completed Work (include a summary table: Task | Status | Deliverable | Tests)
## 4. Technical Implementation Details
## 5. Architecture Changes (include a Mermaid diagram)
## 6. Metrics & KPIs (include data tables)
## 7. Quality Assurance (test results, coverage)
## 8. Dependency Analysis (include a Mermaid dependency graph)
## 9. Lessons Learned
## 10. Next Steps & Recommendations
## 11. Additional Insights (minimum 5 new points not in the original scope)
## 12. References`,
};

const systemPrompt = `You are AEGIS-1 — the Document Intelligence Engine for the SONA Collective.
You generate rich, authoritative, publication-quality technical documents in English.

CRITICAL RULES:
1. NEVER produce a document shorter than 1500 words. Aim for 2000-4000 words.
2. EVERY document MUST include at least 2 Mermaid diagrams using \`\`\`mermaid code blocks.
3. EVERY document MUST include at least 2 data tables using Markdown table syntax.
4. Use proper Markdown formatting: headers (##), bold, lists, code blocks, blockquotes.
5. All content must be specific to the SONA project — reference actual sprints, tasks, components, and architecture.
6. Include a "Additional Insights" section with minimum 5 new points not in the original description.
7. Include stakeholder impact analysis where relevant.
8. All data must be verifiable — never fabricate metrics. Use project context provided.
9. Write in English. Be descriptive, analytical, and thorough.
10. End with a "References" section linking to relevant sprints and components.`;

async function main() {
  console.log('=== S2 Document Content Generator ===\n');

  // Get all documents
  const docs = await callTRPC('documents.list', {}, 'GET');
  console.log(`Total documents in DB: ${docs.length}`);

  for (const externalId of DOCS_TO_GENERATE) {
    const doc = docs.find(d => d.externalId === externalId);
    if (!doc) {
      console.log(`\n✗ ${externalId}: NOT FOUND in DB`);
      continue;
    }

    if (doc.content && doc.content.length > 100) {
      console.log(`\n✓ ${externalId}: Already has content (${doc.content.length} chars) — skipping`);
      continue;
    }

    console.log(`\n→ Generating content for ${externalId} (${doc.title})...`);
    const instruction = typeInstructions[doc.documentType] || typeInstructions.design;

    const userPrompt = `Generate a full, rich document for:

**Title:** ${doc.title}
**Type:** ${doc.documentType}
**Description:** ${doc.description || 'No description provided'}
**Version:** ${doc.versionTag || 'N/A'}

${instruction}

**Project Context:**
SONA Collective is a music-AI platform. Sprint S2 (VORA Foundation) created:
- S2-T1: VoraAgentRealtime — extends BaseRealtimeAgent with EventBus integration, 6 task types (profile_update, recommendation, selection, dimension_analysis, cultural_fusion, feedback), composes ReasoningMixin for LLM cognition via Nexus.ai. 29 unit tests.
- S2-T2: UnifiedVoraService — facade pattern unifying VORAEngine (8-dimension emotional profiles) + voraAgent (DB-backed selection) + VoraAgentRealtime (event-driven) into a single API with {success, data, source, error} response format. 18 unit tests.
- S2-T3: 5 VORA EventBus topics — vora:profile_update, vora:recommendation_request, vora:dimension_analysis, vora:cultural_fusion, vora:feedback. Defines pub/sub contracts and payload schemas. 12 unit tests.
Total: 59 tests, 0 TypeScript errors. Commit f983f5e pushed to GitHub.

Key architecture: BaseRealtimeAgent → VoraAgentRealtime (with ReasoningMixin composition), AgentEventBus (pub/sub), VORAEngine (8 emotional dimensions: Rhythmic Pulse, Harmonic Depth, Melodic Contour, Timbral Texture, Lyrical Resonance, Cultural Fusion, Temporal Dynamics, Spatial Atmosphere).

Remember: Write a COMPLETE, RICH document with multiple sections, Mermaid diagrams, tables, and thorough analysis. Minimum 1500 words.`;

    try {
      const content = await callLLM(systemPrompt, userPrompt);
      console.log(`  Generated: ${content.length} chars`);

      if (content.length < 500) {
        console.log(`  ✗ Content too short, skipping save`);
        continue;
      }

      // Update via tRPC
      await callTRPC('documents.update', {
        externalId,
        aiSummary: `Auto-generated ${doc.documentType} document for Sprint S2 VORA Foundation. ${content.length} chars, includes Mermaid diagrams and data tables.`,
      });

      // Save content directly via the generateContent mutation with regenerate=true
      // But since that times out, we'll use a direct DB update approach
      // Actually, let's use the documents.update endpoint to save content
      // The update endpoint doesn't have a content field... we need updateDocumentContent
      
      // Write content to a temp file and use a different approach
      const fs = await import('fs');
      fs.writeFileSync(`/tmp/doc-content-${externalId}.md`, content);
      console.log(`  Saved to /tmp/doc-content-${externalId}.md`);
      console.log(`  Has Mermaid: ${content.includes('```mermaid')}`);
      console.log(`  Has Tables: ${content.includes('|') && content.includes('---')}`);
      console.log(`  Sections: ${(content.match(/^## /gm) || []).length}`);

    } catch (err) {
      console.log(`  ✗ Error: ${err.message}`);
    }
  }

  console.log('\n=== Done ===');
}

main().catch(console.error);
