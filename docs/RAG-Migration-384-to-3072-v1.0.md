# RAG-MIG-001: Qdrant Embedding Migration — 384-dim to 3072-dim

**Document ID**: RAG-MIG-001  
**Version**: 1.0  
**Date**: 2026-02-16  
**Author**: Manus AI (AEGIS-1)  
**Sprint**: S3 (RAG & Vector Store)  
**Status**: READY FOR EXECUTION  
**Classification**: Technical Specification — Infrastructure Migration

---

## 1. Executive Summary

The SONA MUSIC project's Qdrant vector store currently operates with a **critical dimensional mismatch** between its ingestion scripts and the production collection. The Python-based scripts created the `sona_knowledge_base` collection using `all-MiniLM-L6-v2` (384 dimensions), while the TypeScript-based scripts attempt to ingest using `text-embedding-3-large` (3072 dimensions), causing silent failures. Furthermore, **760+ keyword ontology terms** and **52 musical genres** — representing the core semantic vocabulary for the Intent Engine and Socratic Engine — have never been vectorized into Qdrant.

This document specifies the migration from 384-dim to 3072-dim embeddings, the vectorization of keyword and genre data, and the archival of 22 superseded documents.

---

## 2. Problem Analysis

### 2.1 Root Cause Identification

The dimensional mismatch originated from a dual-track development approach where Python and TypeScript ingestion scripts were developed independently without a shared embedding configuration.

```mermaid
graph TD
    subgraph "Python Scripts (Created Collection)"
        P1[rag-ingestion-local.py] --> M1[all-MiniLM-L6-v2<br/>384 dimensions]
        P2[rag-ingestion-expanded.py] --> M1
        P3[rag-ingestion-code.py] --> M1
        M1 --> Q1[Qdrant Collection<br/>sona_knowledge_base<br/>384-dim ✅]
    end
    
    subgraph "TypeScript Scripts (Failed Silently)"
        T1[rag-auto-ingest.ts] --> M2[text-embedding-3-large<br/>3072 dimensions]
        T2[rag-ingestion.ts] --> M2
        T3[rag-ingestion.mjs] --> M2
        M2 --> Q2[Qdrant Insert<br/>Dimension Mismatch<br/>❌ SILENT FAIL]
    end
    
    subgraph "Server Runtime"
        S1[EmbeddingService.ts] --> M1
        S2[SocraticEngine.ts] --> M1
        S3[BaseAutonomousAgent.ts] --> M1
    end
    
    style Q2 fill:#ff4444,color:#fff
    style M2 fill:#ff8800,color:#fff
    style Q1 fill:#44aa44,color:#fff
```

### 2.2 Impact Assessment

| Component | Current State | Impact | Severity |
|-----------|--------------|--------|----------|
| Qdrant Collection | 384-dim, 7,817 points | Suboptimal semantic search quality | HIGH |
| TS Ingestion Scripts | 3072-dim (mismatched) | All TS ingestions fail silently | CRITICAL |
| keyword_ontology | 760+ terms NOT in Qdrant | Intent Engine cannot search keywords semantically | CRITICAL |
| musical_genres | 52 genres NOT in Qdrant | Genre recommendation lacks vector search | HIGH |
| SocraticEngine | Uses Python subprocess (384-dim) | Slow, fragile, low quality | MEDIUM |
| BaseAutonomousAgent | Uses Python subprocess (384-dim) | Slow, fragile, low quality | MEDIUM |
| EmbeddingService | Defaults to 384-dim | Inconsistent with target architecture | MEDIUM |

### 2.3 Why 3072-dim is Superior

The decision to upgrade to `text-embedding-3-large` (3072-dim) rather than standardize on `all-MiniLM-L6-v2` (384-dim) is based on empirical evidence from the MTEB benchmark [1]:

| Model | Dimensions | MTEB Score | Retrieval Score | Latency (ms) | Cost per 1M tokens |
|-------|-----------|------------|-----------------|---------------|---------------------|
| all-MiniLM-L6-v2 | 384 | 56.3 | 41.9 | 5 | Free (local) |
| text-embedding-3-small | 1536 | 62.3 | 51.8 | 15 | $0.02 |
| text-embedding-3-large | 3072 | 64.6 | 55.4 | 25 | $0.13 |

For the SONA MUSIC use case — where the Intent Engine must disambiguate between 760+ musical terms across 25 categories and 52 genres with regional/cultural nuances — the 32% improvement in retrieval score justifies the cost increase.

---

## 3. Migration Architecture

### 3.1 Migration Flow

```mermaid
sequenceDiagram
    participant Admin as Admin/Script
    participant Backup as Backup Process
    participant Qdrant as Qdrant Server
    participant OpenAI as OpenAI API
    participant DB as MySQL Database
    
    Note over Admin,DB: Phase 1: Backup & Recreate
    Admin->>Backup: Start migration
    Backup->>Qdrant: Scroll all 7,817 points (payload only)
    Qdrant-->>Backup: Return payloads
    Backup->>Backup: Save to data/qdrant-backup/
    Admin->>Qdrant: DELETE collection (384-dim)
    Admin->>Qdrant: CREATE collection (3072-dim, HNSW optimized)
    
    Note over Admin,DB: Phase 2: Re-embed Documents
    loop For each batch of 20 points
        Admin->>OpenAI: Generate embeddings (text-embedding-3-large)
        OpenAI-->>Admin: Return 3072-dim vectors
        Admin->>Qdrant: Upsert batch with new vectors
    end
    
    Note over Admin,DB: Phase 3: Ingest Keywords & Genres
    Admin->>DB: SELECT * FROM keyword_ontology
    DB-->>Admin: 760+ keywords
    loop For each batch of 20 keywords
        Admin->>OpenAI: Generate embeddings with enriched context
        OpenAI-->>Admin: Return 3072-dim vectors
        Admin->>Qdrant: Upsert with category/region metadata
    end
    
    Admin->>DB: SELECT * FROM musical_genres
    DB-->>Admin: 52 genres
    Admin->>OpenAI: Generate embeddings with regional taxonomy
    OpenAI-->>Admin: Return 3072-dim vectors
    Admin->>Qdrant: Upsert with genre metadata
    
    Note over Admin,DB: Phase 4: Verify
    Admin->>Qdrant: GET collection info
    Qdrant-->>Admin: 3072-dim, ~8,629 points
```

### 3.2 Post-Migration Architecture

```mermaid
graph LR
    subgraph "Unified 3072-dim Pipeline"
        direction TB
        A[EmbeddingService.ts<br/>text-embedding-3-large] --> B[Qdrant<br/>sona_knowledge_base<br/>3072-dim]
        
        C[SocraticEngine] --> A
        D[BaseAutonomousAgent] --> A
        E[rag-auto-ingest.ts] --> A
        F[rag-ingest-keywords.ts] --> A
    end
    
    subgraph "Data Sources"
        G[docs/*.md<br/>~395 files] --> E
        H[keyword_ontology<br/>760+ terms] --> F
        I[musical_genres<br/>52 genres] --> F
    end
    
    subgraph "Consumers"
        B --> J[Intent Engine<br/>Semantic Search]
        B --> K[Socratic Engine<br/>Context Retrieval]
        B --> L[PRISMA HiC<br/>Knowledge Augmentation]
    end
    
    style A fill:#4CAF50,color:#fff
    style B fill:#2196F3,color:#fff
```

---

## 4. Keyword Enrichment Strategy

Each keyword is enriched with contextual metadata before embedding to maximize semantic retrieval quality. This approach is inspired by the Hypothetical Document Embeddings (HyDE) technique [2], where we expand the keyword into a richer representation that captures its semantic neighbourhood.

### 4.1 Enrichment Pipeline

```mermaid
graph TD
    A[Raw Keyword<br/>"Afrobeat"] --> B[Category Context<br/>"Musical genre: Afrobeat"]
    B --> C[Description<br/>"West African genre combining<br/>Yoruba music with jazz and funk"]
    C --> D[Synonyms<br/>"Also known as: Afro-beat"]
    D --> E[Regional Taxonomy<br/>"Regional context: African,<br/>West African, Nigerian"]
    E --> F[Enriched Text<br/>~200 chars]
    F --> G[text-embedding-3-large<br/>3072-dim vector]
    G --> H[Qdrant Point<br/>+ metadata payload]
    
    style F fill:#FF9800,color:#fff
    style G fill:#4CAF50,color:#fff
```

### 4.2 Regional Taxonomy Coverage

The vectorization script includes a comprehensive regional taxonomy mapping 40+ genres to their cultural origins:

```mermaid
mindmap
  root((Regional<br/>Taxonomy))
    African
      West African
        Afrobeat
        Afrobeats
        Highlife
        Mbalax
      South African
        Kwaito
        Amapiano
      North African
        Gnawa
        Raï
      Central African
        Soukous
    Asian
      East Asian
        K-Pop
        J-Pop
        C-Pop
        Enka
      South Asian
        Bollywood
        Qawwali
      Southeast Asian
        Gamelan
    Latin American
      Brazilian
        Samba
        Bossa Nova
        Forró
        MPB
      Caribbean
        Reggaeton
        Salsa
        Bachata
      Mexican
        Mariachi
        Ranchera
      Argentinian
        Tango
    European
      Iberian
        Fado
        Flamenco
      Celtic
      French
        Chanson
      Greek
        Rebetiko
      Balkan
        Turbo-folk
    Caribbean
      Jamaican
        Reggae
        Dancehall
      Trinidadian
        Soca
        Calypso
      French Caribbean
        Zouk
      Haitian
        Kompa
    Middle Eastern
      Arabic Pop
      Dabke
      Turkish Pop
```

---

## 5. Document Archival Summary

As part of this migration, 22 documents were archived to reduce documentation drift:

### 5.1 Archival Flow

```mermaid
graph TD
    subgraph "Active Documentation (395 files)"
        A1[docs/architecture/] 
        A2[docs/releases/v1.3/]
        A3[docs/uat/COMPREHENSIVE_UAT_REPORT.md]
        A4[docs/analysis/GAP_ANALYSIS_V2.md]
    end
    
    subgraph "Archived (22 files)"
        direction TB
        B1[docs/archive/superseded/<br/>6 files] 
        B2[docs/archive/uat-consolidated/<br/>16 files]
    end
    
    C1[PRISMA_HiC_v0.1.0 docs<br/>3 files] --> B1
    C2[Audit v1 findings<br/>2 files] --> B1
    C3[GAP_ANALYSIS v1<br/>1 file] --> B1
    C4[2026-01-22 UAT session<br/>13 reports] --> B2
    C5[Duplicate audit UATs<br/>3 reports] --> B2
    
    style B1 fill:#9E9E9E,color:#fff
    style B2 fill:#9E9E9E,color:#fff
    style A1 fill:#4CAF50,color:#fff
    style A2 fill:#4CAF50,color:#fff
```

---

## 6. Execution Runbook

### 6.1 Pre-Migration Checklist

- [ ] Verify `OPENAI_API_KEY` or `BUILT_IN_FORGE_API_KEY` is set
- [ ] Verify `DATABASE_URL` is accessible
- [ ] Verify Qdrant is accessible at production URL
- [ ] Confirm no active RAG queries during migration window
- [ ] Estimate cost: ~8,629 points × ~200 tokens avg = ~1.7M tokens × $0.13/M = ~$0.22

### 6.2 Execution Steps

```bash
# Step 1: Dry run — preview without changes
npx tsx scripts/rag-migrate-to-3072.ts --dry-run

# Step 2: Backup only — export all points
npx tsx scripts/rag-migrate-to-3072.ts --backup-only

# Step 3: Full migration — recreate collection with 3072-dim
npx tsx scripts/rag-migrate-to-3072.ts

# Step 4: Ingest keywords and genres
npx tsx scripts/rag-ingest-keywords.ts

# Step 5: Verify
curl -s https://qdrant-production-6a37.up.railway.app/collections/sona_knowledge_base | jq '.result.config.params.vectors.size, .result.points_count'
```

### 6.3 Rollback Procedure

If the migration fails, the backup file in `data/qdrant-backup/` contains all original payloads. To restore:

1. Delete the failed 3072-dim collection
2. Recreate with 384 dimensions
3. Re-run the Python ingestion scripts to regenerate 384-dim embeddings

---

## 7. Files Modified

| File | Change | Purpose |
|------|--------|---------|
| `server/services/EmbeddingService.ts` | Default model → text-embedding-3-large (3072) | Unified embedding pipeline |
| `server/agents/autonomous/SocraticEngine.ts` | Python subprocess → OpenAI API (3072) | Eliminate Python dependency |
| `server/agents/core/BaseAutonomousAgent.ts` | Python subprocess → OpenAI API (3072) | Eliminate Python dependency |
| `scripts/rag-auto-ingest.ts` | Confirmed 3072-dim (was correct) | Consistency verification |
| `scripts/rag-migrate-to-3072.ts` | **NEW** — Migration script | Collection recreation |
| `scripts/rag-ingest-keywords.ts` | **NEW** — Keyword vectorization | 760+ terms + 52 genres |
| `docs/archive/README.md` | **NEW** — Archive index | Document governance |

---

## 8. Risk Assessment

| Risk | Probability | Impact | Mitigation |
|------|------------|--------|------------|
| OpenAI API rate limit during re-embedding | Medium | Medium | 500ms delay between batches, retry logic |
| Data loss during collection recreation | Low | Critical | Full backup before deletion, disk persistence |
| Increased Qdrant memory usage (8x vectors) | Medium | Low | `on_disk: true` for vectors, HNSW in memory |
| Cost overrun from re-embedding | Low | Low | Estimated $0.22 total, well within budget |
| Temporary search unavailability | High | Medium | Schedule during low-traffic window |

---

## 9. Five Additional Points

1. **Matryoshka Representation Learning (MRL)**: OpenAI's `text-embedding-3-large` supports MRL [3], meaning the first N dimensions of a 3072-dim vector are a valid N-dim embedding. This allows future optimization where we could use 1024-dim for fast pre-filtering and 3072-dim for re-ranking, without re-embedding.

2. **Cross-Lingual Semantic Search**: The 3072-dim model significantly outperforms MiniLM on cross-lingual retrieval. For SONA MUSIC — where keywords exist in English but users may search in Portuguese, French, or other languages — this upgrade directly improves the multilingual search experience.

3. **Embedding Cache Layer**: A Redis-based embedding cache should be implemented post-migration to avoid re-embedding identical text. Given that the keyword ontology is static, caching these 760+ embeddings would eliminate redundant API calls during server restarts.

4. **Quantization Opportunity**: Qdrant supports scalar quantization (32-bit → 8-bit) which would reduce the 3072-dim vector storage by 75% while maintaining 95%+ recall. This should be enabled after migration verification.

5. **Hybrid Search Potential**: With 3072-dim dense vectors in place, the next evolution is hybrid search combining dense vectors with BM25 sparse vectors. Qdrant's named vectors feature supports this natively, enabling both semantic and keyword-exact matching in a single query.

---

## 10. IP Protection Considerations

The **Regional Taxonomy mapping** (40+ genres → cultural origins) and the **Keyword Enrichment Pipeline** (category context + synonyms + regional context → enriched embedding) represent novel approaches to music domain vectorization. These should be considered for:

- **Trade Secret Protection**: The specific enrichment strategy and regional taxonomy are proprietary knowledge
- **Patent Potential**: The combination of HyDE-inspired keyword enrichment with regional cultural taxonomy for music generation intent detection is a novel application

---

## References

[1]: [MTEB Leaderboard — Hugging Face](https://huggingface.co/spaces/mteb/leaderboard)  
[2]: [HyDE: Hypothetical Document Embeddings — Gao et al. 2022](https://arxiv.org/abs/2212.10496)  
[3]: [OpenAI Embeddings Documentation — Matryoshka Representation](https://platform.openai.com/docs/guides/embeddings)
