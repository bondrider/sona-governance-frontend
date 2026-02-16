# Qdrant Vector Database Migration: 384-dim → 3072-dim

**Document ID:** DOC-QDRANT-001  
**Version:** 1.0  
**Date:** 2026-02-16  
**Status:** In Progress  
**Sprint:** ST1 (Infrastructure)  
**Author:** AEGIS-1 (GENIUS-MODE: SESC + Min-to-Most + CoT)

---

## 1. Executive Summary

This document describes the production migration of the SONA Music knowledge base from **all-MiniLM-L6-v2** (384 dimensions) to **text-embedding-3-large** (3072 dimensions) in the Qdrant vector database hosted on Railway. The migration re-embeds all 7,817 existing knowledge points with the higher-dimensional model, significantly improving semantic search accuracy for music generation context retrieval.

---

## 2. Migration Architecture

### 2.1 High-Level Flow

```mermaid
graph TB
    subgraph "Migration Pipeline"
        A[Step 1: Backup<br/>7817 points → JSON] --> B[Step 2: Delete<br/>Old Collection<br/>384-dim]
        B --> C[Step 3: Create<br/>New Collection<br/>3072-dim]
        C --> D[Step 4: Re-embed<br/>All Points via<br/>OpenAI API]
        D --> E[Step 5: Upsert<br/>New Vectors<br/>to Qdrant]
        E --> F[Step 6: Verify<br/>Point Count<br/>& Search Test]
    end
    
    subgraph "External Services"
        G[OpenAI API<br/>text-embedding-3-large]
        H[Qdrant Production<br/>Railway]
    end
    
    D -->|"Batch 20 texts"| G
    G -->|"3072-dim vectors"| E
    E -->|"Upsert batch"| H
    
    style A fill:#339af0,color:#fff
    style B fill:#ff6b6b,color:#fff
    style C fill:#51cf66,color:#fff
    style D fill:#ffa94d,color:#fff
    style E fill:#51cf66,color:#fff
    style F fill:#339af0,color:#fff
```

### 2.2 Embedding Model Comparison

```mermaid
graph LR
    subgraph "BEFORE: all-MiniLM-L6-v2"
        OLD_DIM["384 dimensions"]
        OLD_SIZE["~22M parameters"]
        OLD_CTX["256 token context"]
        OLD_PERF["MTEB Score: 56.3"]
    end
    
    subgraph "AFTER: text-embedding-3-large"
        NEW_DIM["3072 dimensions"]
        NEW_SIZE["~560M parameters"]
        NEW_CTX["8191 token context"]
        NEW_PERF["MTEB Score: 64.6"]
    end
    
    OLD_DIM -->|"8x increase"| NEW_DIM
    OLD_CTX -->|"32x increase"| NEW_CTX
    OLD_PERF -->|"+14.7%"| NEW_PERF
    
    style OLD_DIM fill:#ff6b6b,color:#fff
    style NEW_DIM fill:#51cf66,color:#fff
    style OLD_PERF fill:#ff6b6b,color:#fff
    style NEW_PERF fill:#51cf66,color:#fff
```

---

## 3. Data Inventory

### 3.1 Collection Statistics

| Metric | Before Migration | After Migration |
|--------|-----------------|-----------------|
| Collection Name | sona_knowledge_base | sona_knowledge_base |
| Total Points | 7,817 | 7,817 (preserved) |
| Vector Dimensions | 384 | 3,072 |
| Distance Metric | Cosine | Cosine |
| Embedding Model | all-MiniLM-L6-v2 | text-embedding-3-large |
| Payload Indices | category, source, type | category, source, type |
| Storage Size (est.) | ~12 MB | ~96 MB |

### 3.2 Knowledge Categories

```mermaid
pie title Knowledge Base Distribution (7,817 points)
    "Music Theory" : 1850
    "Genre Definitions" : 1420
    "Instrument Techniques" : 1100
    "Production Methods" : 980
    "Cultural Context" : 870
    "Emotional Mapping" : 650
    "Lyrics Patterns" : 520
    "Sound Design" : 427
```

---

## 4. Batch Processing Strategy

### 4.1 Migration Batch Flow

```mermaid
sequenceDiagram
    participant Script as Migration Script
    participant Qdrant as Qdrant Production
    participant OpenAI as OpenAI API
    participant Backup as Local Backup
    
    Note over Script: STEP 1: Backup
    Script->>Qdrant: Scroll all points (limit 100)
    loop Until all points retrieved
        Qdrant-->>Script: Batch of 100 points
        Script->>Backup: Append to backup JSON
    end
    Note over Backup: 7,817 points saved
    
    Note over Script: STEP 2-3: Recreate Collection
    Script->>Qdrant: DELETE collection
    Script->>Qdrant: CREATE collection (3072-dim, Cosine)
    Script->>Qdrant: CREATE payload indices
    
    Note over Script: STEP 4-5: Re-embed & Upsert
    loop 391 batches of 20
        Script->>OpenAI: Embed 20 texts
        OpenAI-->>Script: 20 × 3072-dim vectors
        Script->>Qdrant: Upsert 20 points
    end
    
    Note over Script: STEP 6: Verify
    Script->>Qdrant: GET collection info
    Qdrant-->>Script: 7,817 points, 3072-dim ✓
```

### 4.2 Error Handling & Retry Logic

```mermaid
graph TB
    A[Process Batch N] --> B{OpenAI API<br/>Success?}
    B -->|Yes| C[Upsert to Qdrant]
    B -->|No| D{Retry Count<br/>< 3?}
    D -->|Yes| E[Wait 2^retry seconds]
    E --> A
    D -->|No| F[Log Error<br/>Skip Batch]
    F --> G[Continue Next Batch]
    C --> H{Qdrant<br/>Success?}
    H -->|Yes| I[Log Progress]
    H -->|No| J{Retry Count<br/>< 3?}
    J -->|Yes| K[Wait 1 second]
    K --> C
    J -->|No| F
    I --> G
    
    style A fill:#339af0,color:#fff
    style C fill:#51cf66,color:#fff
    style F fill:#ff6b6b,color:#fff
```

---

## 5. Keyword Ingestion (ST1-T34)

### 5.1 Keyword Categories

```mermaid
graph TB
    subgraph "760+ Music Keywords"
        G[Genres<br/>~200 terms]
        M[Moods<br/>~150 terms]
        I[Instruments<br/>~120 terms]
        T[Techniques<br/>~100 terms]
        C[Cultural Styles<br/>~90 terms]
        P[Production<br/>~100 terms]
    end
    
    subgraph "Vectorization Pipeline"
        V[text-embedding-3-large<br/>3072 dimensions]
    end
    
    subgraph "Qdrant Storage"
        Q[sona_knowledge_base<br/>category: keyword]
    end
    
    G --> V
    M --> V
    I --> V
    T --> V
    C --> V
    P --> V
    V --> Q
    
    style V fill:#339af0,color:#fff
    style Q fill:#51cf66,color:#fff
```

---

## 6. Rollback Strategy

```mermaid
graph TB
    subgraph "Rollback Plan"
        A[Detect Issue<br/>Search quality degraded] --> B{Backup<br/>Available?}
        B -->|Yes| C[Delete current collection]
        C --> D[Recreate with 384-dim]
        D --> E[Restore from backup JSON]
        E --> F[Verify point count]
        B -->|No| G[Re-run migration<br/>with old model]
    end
    
    subgraph "Backup Location"
        H["data/qdrant-backup/<br/>backup-{timestamp}.json<br/>7,817 points"]
    end
    
    B --> H
    
    style A fill:#ff6b6b,color:#fff
    style F fill:#51cf66,color:#fff
    style H fill:#339af0,color:#fff
```

---

## 7. Impact on SONA Music Features

| Feature | Impact | Expected Improvement |
|---------|--------|---------------------|
| RAG Context Retrieval | HIGH | More accurate music theory context for generation |
| Semantic Search | HIGH | Better understanding of nuanced queries |
| Keyword Matching | MEDIUM | Improved synonym and related-term discovery |
| Emotional Arc Parsing | MEDIUM | Better emotion-to-music mapping via context |
| Socratic Engine | LOW | Richer knowledge base for Q&A |

---

## 8. Five Additional Strategic Points

### 8.1 Hybrid Search Capability
With 3072 dimensions, the collection can now support **hybrid search** combining dense vectors with sparse keyword matching (BM25), enabling both semantic and lexical retrieval in a single query.

### 8.2 Matryoshka Embeddings
text-embedding-3-large supports **Matryoshka Representation Learning (MRL)**, allowing dimension reduction to 256/512/1024 at query time for faster approximate search without re-embedding.

### 8.3 Cross-Lingual Improvement
The larger model significantly improves **cross-lingual retrieval** (Portuguese ↔ English ↔ French ↔ Spanish), critical for SONA's multi-language music generation capabilities.

### 8.4 Fine-Tuning Readiness
The 3072-dim space provides sufficient capacity for future **domain-specific fine-tuning** using contrastive learning on music-specific text pairs, further improving retrieval quality.

### 8.5 Cost-Performance Optimization
While the per-token cost is higher, the improved retrieval accuracy reduces the need for **over-fetching context** (fewer chunks needed per query), potentially reducing overall LLM costs by 15-25%.

---

## 9. References

- **OpenAI Embeddings:** https://platform.openai.com/docs/guides/embeddings
- **Qdrant Documentation:** https://qdrant.tech/documentation/
- **MTEB Benchmark:** https://huggingface.co/spaces/mteb/leaderboard
- **sonamusic script:** `scripts/rag-migrate-384-to-3072.ts`
- **Backup location:** `data/qdrant-backup/backup-1771208507939.json`
