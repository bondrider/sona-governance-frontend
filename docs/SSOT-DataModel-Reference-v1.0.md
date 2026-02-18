# SONA MUSIC — SSOT Data Model Reference v1.0

**Document ID:** SSOT-DM-001  
**Version:** 1.0  
**Date:** 2026-02-16  
**Author:** Manus AI (AEGIS-1)  
**Classification:** Internal — Anti-Drift Reference  
**Sprint Reference:** S2 (Data Model Integrity)

---

## 1. Executive Summary

This document serves as the **Single Source of Truth (SSOT)** for the complete SONA MUSIC data model. It catalogues all **123 database tables** (118 in `schema.ts` + 5 in `governanceSchema.ts`), **760 unique keyword ontology entries** across **25 semantic categories**, **52 musical genres** with regional taxonomy, and **6,691 lines of seed data** accumulated over the last 10 days of intensive development.

The purpose of this reference is threefold: (1) prevent architectural drift by providing a canonical map of every table and its domain, (2) eliminate code duplication by documenting shared data structures that multiple subsystems reference, and (3) serve as the validation baseline for the Quantum Tracker advisory system (AEGIS-1).

---

## 2. Architecture Overview — Domain Map

The SONA MUSIC data model is organized into **12 functional domains**. Each domain encapsulates a coherent set of tables that serve a specific business capability.

```mermaid
graph TB
    subgraph SONA["SONA MUSIC — 123 Tables"]
        direction TB
        
        subgraph D1["🔐 Identity & Auth (7)"]
            users["users"]
            user2["user (email)"]
            authLogs["authLogs"]
            securityAlerts["securityAlerts"]
            emailReg["emailRegistration"]
            emailEvent["emailEvent"]
            referral["referralInvite"]
        end
        
        subgraph D2["🎵 Music Generation (8)"]
            generations["generations"]
            genVersions["generation_versions"]
            creationCtx["creationContext"]
            lyricsCache["lyricsAnalysisCache"]
            audioAnalysis["audioAnalysis"]
            detInstr["detectedInstruments"]
            detChords["detectedChords"]
            sheetMusic["sheetMusicTracks"]
        end
        
        subgraph D3["🧠 PRISMA HiC (18)"]
            prismaPrompts["prisma_prompts"]
            prismaTestResults["prisma_test_results"]
            prismaDialogSessions["prisma_dialog_sessions"]
            prismaDialogMessages["prisma_dialog_messages"]
            prismaGamification["prisma_user_gamification"]
            prismaPromptLibrary["prisma_prompt_library"]
            prismaRatings["prisma_prompt_ratings"]
            prismaSecurityLessons["prisma_security_lessons"]
            prismaUserSecurity["prisma_user_security_progress"]
            prismaChatSessions["prisma_chat_sessions"]
            prismaChatMessages["prisma_chat_messages"]
            prismaChatContexts["prisma_chat_contexts"]
            prismaConversations["prisma_conversations"]
            prismaAvatars["prisma_avatars"]
            prismaAvatarSessions["prisma_avatar_sessions"]
            prismaAvatarMessages["prisma_avatar_messages"]
            prismaAvatarImages["prisma_avatar_images"]
            prismaIntentLogs["prisma_intent_logs"]
        end
        
        subgraph D4["🎼 DKI Ontology (4)"]
            keywordOntology["keyword_ontology (760 entries)"]
            musicalGenres["musical_genres (52 entries)"]
            genreCompat["genre_compatibility"]
            styleInstrCombos["styleInstrumentCombinations"]
        end
        
        subgraph D5["🎤 VORA System (3)"]
            voras["voras"]
            voraCompat["voraCompatibility"]
            personalityPresets["personality_presets"]
        end
        
        subgraph D6["🏪 Marketplace (7)"]
            listings["listings"]
            purchases["purchases"]
            reviews["reviews"]
            escrow["escrow"]
            creatorProfiles["creatorProfiles"]
            marketAnalytics["marketplaceAnalytics"]
            coverArt["cover_art_history"]
        end
        
        subgraph D7["🤖 Agent Collective (4)"]
            agentIdentities["agent_identities"]
            agentTasks["agent_tasks"]
            agentMessages["agent_messages"]
            agentLogs["agent_logs"]
        end
        
        subgraph D8["📊 Analytics & AI (8)"]
            platformAnalytics["platformAnalytics"]
            quantumReports["quantumAIReports"]
            quantumTimeSeries["quantumAITimeSeries"]
            quantumComparisons["quantumAIComparisons"]
            userBehavior["userBehavior"]
            userPrefsAgg["userPreferencesAggregated"]
            insightsHistory["insightsHistory"]
            cfiMetrics["creative_fulfillment_metrics"]
        end
        
        subgraph D9["⚙️ Admin & System (8)"]
            systemHealth["systemHealth"]
            adminNotes["adminNotes"]
            systemSettings["systemSettings"]
            featureFlags["featureFlags"]
            adminActivityLog["adminActivityLog"]
            announcements["announcements"]
            autoTranslations["autoTranslations"]
            translationSuggestions["translationSuggestions"]
        end
        
        subgraph D10["🔬 Evolution Engine (8)"]
            prismaEvolutionEngines["prisma_evolution_engines"]
            prismaEngineTestRuns["prisma_engine_test_runs"]
            prismaEngineMetrics["prisma_engine_metrics"]
            prismaQualityReports["prisma_quality_reports"]
            prismaEngineHistory["prisma_engine_evolution_history"]
            prismaAlertConfigs["prisma_alert_configs"]
            prismaAlertHistory["prisma_alert_history"]
            engineDurationPresets["engine_duration_presets"]
        end
        
        subgraph D11["🤝 Collaboration (6)"]
            collabSessions["collaborative_sessions"]
            collabParticipants["collaborative_participants"]
            projectVersions["project_versions"]
            versionActions["version_actions"]
            sessionInviteLinks["session_invite_links"]
            sessionMessages["session_messages"]
        end
        
        subgraph D12["📋 Data Partners & Rights (6)"]
            dataPartners["data_partners"]
            creatorSubmissions["creator_submissions"]
            batchUploads["institutional_batch_uploads"]
            batchItems["batch_upload_items"]
            rightsLedger["rights_ledger"]
            trainingDatasets["training_dataset_versions"]
        end
    end
    
    style D1 fill:#1a1a2e,stroke:#00d4d4
    style D2 fill:#1a1a2e,stroke:#00d4d4
    style D3 fill:#1a1a2e,stroke:#00d4d4
    style D4 fill:#1a1a2e,stroke:#e6b800
    style D5 fill:#1a1a2e,stroke:#00d4d4
    style D6 fill:#1a1a2e,stroke:#00d4d4
    style D7 fill:#1a1a2e,stroke:#00d4d4
    style D8 fill:#1a1a2e,stroke:#00d4d4
    style D9 fill:#1a1a2e,stroke:#00d4d4
    style D10 fill:#1a1a2e,stroke:#00d4d4
    style D11 fill:#1a1a2e,stroke:#00d4d4
    style D12 fill:#1a1a2e,stroke:#00d4d4
```

---

## 3. Complete Table Registry

The following table provides the canonical registry of all 123 tables, organized by domain. This registry must be consulted before creating any new table to prevent duplication.

| # | Domain | Table Name | Purpose | Seed Data |
|---|--------|-----------|---------|-----------|
| 1 | Identity & Auth | `users` | Core user accounts with roles, bans, subscriptions | — |
| 2 | Identity & Auth | `user` | Email-based user registration (marketing) | — |
| 3 | Identity & Auth | `authLogs` | Login/logout audit trail | — |
| 4 | Identity & Auth | `securityAlerts` | Brute force, suspicious IP detection | — |
| 5 | Identity & Auth | `emailRegistration` | Email signup tracking | — |
| 6 | Identity & Auth | `emailEvent` | Email delivery events | — |
| 7 | Identity & Auth | `referralInvite` | Referral program tracking | — |
| 8 | Music Generation | `generations` | Core music generation records | — |
| 9 | Music Generation | `generation_versions` | Version history of generations | — |
| 10 | Music Generation | `creationContext` | Full creation flow state (VORA + style + lyrics) | — |
| 11 | Music Generation | `lyricsAnalysisCache` | Cached LLM lyrics analysis | — |
| 12 | Music Generation | `audioAnalysis` | Audio feature extraction results | — |
| 13 | Music Generation | `detectedInstruments` | Instruments detected in audio | — |
| 14 | Music Generation | `detectedChords` | Chord progressions detected | — |
| 15 | Music Generation | `sheetMusicTracks` | Sheet music representations | — |
| 16 | PRISMA HiC | `prisma_prompts` | Prompt templates with bias control | — |
| 17 | PRISMA HiC | `prisma_test_results` | Prompt testing and bias analysis | — |
| 18 | PRISMA HiC | `prisma_dialog_sessions` | Socratic dialog sessions | — |
| 19 | PRISMA HiC | `prisma_dialog_messages` | Dialog message history | — |
| 20 | PRISMA HiC | `prisma_user_gamification` | XP, badges, gamification data | — |
| 21 | PRISMA HiC | `prisma_prompt_library` | Shareable prompt templates | — |
| 22 | PRISMA HiC | `prisma_prompt_ratings` | Community prompt ratings | — |
| 23 | PRISMA HiC | `prisma_security_lessons` | Security education content | — |
| 24 | PRISMA HiC | `prisma_user_security_progress` | User security learning progress | — |
| 25 | PRISMA HiC | `prisma_chat_sessions` | PrismaChat conversation sessions | — |
| 26 | PRISMA HiC | `prisma_chat_messages` | PrismaChat message history | — |
| 27 | PRISMA HiC | `prisma_chat_contexts` | PrismaChat context state | — |
| 28 | PRISMA HiC | `prisma_conversations` | Conversation metadata | — |
| 29 | PRISMA HiC | `prisma_avatars` | AI avatar definitions | — |
| 30 | PRISMA HiC | `prisma_avatar_sessions` | Avatar interaction sessions | — |
| 31 | PRISMA HiC | `prisma_avatar_messages` | Avatar message history | — |
| 32 | PRISMA HiC | `prisma_avatar_images` | Avatar generated images | — |
| 33 | PRISMA HiC | `prisma_intent_logs` | Intent classification logs | — |
| 34 | DKI Ontology | `keyword_ontology` | 760 semantic keywords with V-A-D scores | 851 seed rows |
| 35 | DKI Ontology | `musical_genres` | 52 genres with regional taxonomy | 52 genres |
| 36 | DKI Ontology | `genre_compatibility` | Genre fusion compatibility scores | — |
| 37 | DKI Ontology | `styleInstrumentCombinations` | User favorite style+instrument combos | — |
| 38 | VORA System | `voras` | AI vocal interpreter definitions | Seeded |
| 39 | VORA System | `voraCompatibility` | VORA duet/ensemble compatibility | — |
| 40 | VORA System | `personality_presets` | Personality configuration presets | — |
| 41 | Marketplace | `listings` | Music listings for sale | — |
| 42 | Marketplace | `purchases` | Purchase transactions | — |
| 43 | Marketplace | `reviews` | User reviews on purchases | — |
| 44 | Marketplace | `escrow` | Payment escrow management | — |
| 45 | Marketplace | `creatorProfiles` | Creator/artist profiles | — |
| 46 | Marketplace | `marketplaceAnalytics` | Marketplace performance metrics | — |
| 47 | Marketplace | `cover_art_history` | Cover art generation history | — |
| 48 | Agent Collective | `agent_identities` | 21 Quantum Collective agent registry | 21 agents |
| 49 | Agent Collective | `agent_tasks` | Inter-agent task assignments | — |
| 50 | Agent Collective | `agent_messages` | Agent-to-agent mailbox | — |
| 51 | Agent Collective | `agent_logs` | Agent execution logs | — |
| 52 | Analytics & AI | `platformAnalytics` | Platform-wide analytics | — |
| 53 | Analytics & AI | `quantumAIReports` | Strategic intelligence reports (8 LLM prompts) | — |
| 54 | Analytics & AI | `quantumAITimeSeries` | Time series metrics from reports | — |
| 55 | Analytics & AI | `quantumAIComparisons` | Pre-calculated report deltas | — |
| 56 | Analytics & AI | `userBehavior` | User behavior tracking | — |
| 57 | Analytics & AI | `userPreferencesAggregated` | Aggregated user preferences | — |
| 58 | Analytics & AI | `insightsHistory` | Historical insights data | — |
| 59 | Analytics & AI | `creative_fulfillment_metrics` | CFI metric tracking | — |
| 60 | Admin & System | `systemHealth` | Service health monitoring | — |
| 61 | Admin & System | `adminNotes` | Internal admin notes | — |
| 62 | Admin & System | `systemSettings` | Runtime configuration KV store | — |
| 63 | Admin & System | `featureFlags` | Feature toggle management | — |
| 64 | Admin & System | `adminActivityLog` | Admin action audit trail | — |
| 65 | Admin & System | `announcements` | Platform announcements | — |
| 66 | Admin & System | `autoTranslations` | Automated translation cache | — |
| 67 | Admin & System | `translationSuggestions` | Community translation suggestions | — |
| 68 | Evolution Engine | `prisma_evolution_engines` | Engine definitions and configs | — |
| 69 | Evolution Engine | `prisma_engine_test_runs` | Engine test execution records | — |
| 70 | Evolution Engine | `prisma_engine_metrics` | Engine performance metrics | — |
| 71 | Evolution Engine | `prisma_quality_reports` | Quality assessment reports | — |
| 72 | Evolution Engine | `prisma_engine_evolution_history` | Engine version evolution log | — |
| 73 | Evolution Engine | `prisma_alert_configs` | Alert threshold configurations | — |
| 74 | Evolution Engine | `prisma_alert_history` | Alert trigger history | — |
| 75 | Evolution Engine | `engine_duration_presets` | Duration preset definitions | — |
| 76 | Collaboration | `collaborative_sessions` | Real-time collaboration sessions | — |
| 77 | Collaboration | `collaborative_participants` | Session participant tracking | — |
| 78 | Collaboration | `project_versions` | Project version snapshots | — |
| 79 | Collaboration | `version_actions` | Version change actions | — |
| 80 | Collaboration | `session_invite_links` | Collaboration invite links | — |
| 81 | Collaboration | `session_messages` | In-session messaging | — |
| 82 | Data Partners | `data_partners` | External data partner registry | — |
| 83 | Data Partners | `creator_submissions` | Creator content submissions | — |
| 84 | Data Partners | `institutional_batch_uploads` | Batch upload jobs | — |
| 85 | Data Partners | `batch_upload_items` | Individual items in batch uploads | — |
| 86 | Data Partners | `rights_ledger` | Rights and licensing ledger | — |
| 87 | Data Partners | `training_dataset_versions` | Training dataset versioning | — |
| 88 | Data Partners | `partner_api_keys` | Partner API key management | — |
| 89 | Governance | `governanceStreams` | Governance workflow streams | Seeded |
| 90 | Governance | `governanceGates` | Quality gates in governance | — |
| 91 | Governance | `governanceTasks` | Governance task tracking | — |
| 92 | Governance | `governanceEvidence` | Evidence artifacts for gates | — |
| 93 | Governance | `governanceMetrics` | Governance performance metrics | — |
| 94 | Easy Create | `easy_create_sessions` | Easy Create wizard sessions | — |
| 95 | Easy Create | `easy_create_interactions` | User interactions in Easy Create | — |
| 96 | Easy Create | `easy_create_option_templates` | Option template definitions | — |
| 97 | Templates | `template_categories` | Music template categories | — |
| 98 | Templates | `music_templates` | Pre-built music templates | — |
| 99 | Templates | `template_projects` | User projects from templates | — |
| 100 | Binaural | `binaural_beat_configs` | Binaural beat configurations | — |
| 101 | Binaural | `user_engine_preferences` | User engine preferences | — |
| 102 | Binaural | `user_session_history` | User session tracking | — |
| 103 | Favorites | `favoriteFusions` | Saved genre fusions | — |
| 104 | Favorites | `favoriteInstruments` | Saved instrument preferences | — |
| 105 | Favorites | `user_fusion_favorites` | Fusion exploration favorites | — |
| 106 | Favorites | `user_favorite_presets` | Saved personality presets | — |
| 107 | Fusion | `fusionHistory` | Genre fusion history | — |
| 108 | Fusion | `fusion_exploration_history` | Fusion exploration sessions | — |
| 109 | Rhythm | `rhythm_architect_conversations` | Rhythm Architect chat sessions | — |
| 110 | Marketing | `shareEvent` | Social share tracking | — |
| 111 | Marketing | `reportSchedule` | Scheduled report definitions | — |
| 112 | Marketing | `dripCampaignSchedule` | Drip campaign scheduling | — |
| 113 | Marketing | `dripCampaignLog` | Drip campaign execution log | — |
| 114 | Marketing | `dripCustomMessage` | Custom drip messages | — |
| 115 | Marketing | `campaignHistory` | Campaign performance history | — |
| 116 | Marketing | `testimonial` | User testimonials | — |
| 117 | CFI | `cfi_responses` | CFI survey responses | — |
| 118 | CFI | `cfi_aggregated_stats` | CFI aggregated statistics | — |
| 119 | Prompt Versioning | `prompt_versions` | Prompt version tracking | — |
| 120 | Prompt Versioning | `prompt_experiments` | A/B prompt experiments | — |
| 121 | Admin | `translationVotes` | Community translation votes | — |
| 122 | Admin | `reports` | User-generated reports | — |
| 123 | Admin | `jobs` | Background job queue | — |

---

## 4. Keyword Ontology — The Semantic Core

The `keyword_ontology` table is the semantic backbone of the entire SONA MUSIC creation experience. It powers the DKI (Dynamic Keyword Intelligence) system, PrismaChat inline pills, and the AdvancedStylePicker.

### 4.1 Category Distribution

```mermaid
pie title Keyword Ontology — 760 Unique Entries by Category
    "Mood" : 145
    "Theme" : 131
    "Genre" : 88
    "Instrument" : 85
    "Cultural Origin" : 42
    "VORA Texture" : 41
    "Production Style" : 34
    "Vocal Style" : 29
    "Occasion" : 26
    "Musical Key" : 24
    "Lyric Style" : 24
    "Era" : 24
    "VORA Archetype" : 20
    "Color Synesthesia" : 20
    "Structure" : 18
    "Tempo" : 16
    "Dynamics" : 15
    "Energy" : 11
    "Recipient" : 10
    "Era Setting" : 10
    "Song Structure" : 8
    "Narrative POV" : 8
    "Language" : 8
    "Humor Type" : 8
    "Content Intensity" : 6
```

### 4.2 Keyword Schema — Scientific Dimensions

Each keyword entry in the ontology carries multiple psychological and musical dimensions, grounded in peer-reviewed research:

```mermaid
classDiagram
    class KeywordOntology {
        +int id
        +string keywordId
        +string category
        +string labelPt
        +string labelEn
        +string labelEs
        +string labelFr
        +string icon
        +string parameterKey
        +string parameterValue
        +float valence
        +float arousal
        +string pnlModality
        +int bpmMin
        +int bpmMax
        +string musicalKey
        +string plutchikPrimary
        +string plutchikSecondary
        +float dominance
        +float sdtCompetence
        +float sdtRelatedness
        +float sdtAutonomy
        +int isReflective
        +string appraisalGoal
        +int usageCount
        +int clickCount
        +int conversionCount
        +int sortOrder
        +int isActive
    }
    
    class RussellCircumplex {
        valence: -1.0 to +1.0
        arousal: -1.0 to +1.0
    }
    
    class PlutchikWheel {
        primary: joy|trust|fear|surprise|sadness|disgust|anger|anticipation
        secondary: compound emotions
    }
    
    class PADModel {
        pleasure: valence
        arousal: arousal
        dominance: -1.0 to +1.0
    }
    
    class SDTTheory {
        competence: 0.0 to 1.0
        relatedness: 0.0 to 1.0
        autonomy: 0.0 to 1.0
    }
    
    class PNLModality {
        V: Visual
        A: Auditory
        K: Kinesthetic
        O: Olfactory
        G: Gustatory
        Ad: Auditory Digital
    }
    
    KeywordOntology --> RussellCircumplex : valence + arousal
    KeywordOntology --> PlutchikWheel : plutchikPrimary + plutchikSecondary
    KeywordOntology --> PADModel : dominance extends V-A
    KeywordOntology --> SDTTheory : competence + relatedness + autonomy
    KeywordOntology --> PNLModality : pnlModality classification
```

### 4.3 Theoretical Foundations

| Dimension | Theory | Authors | Year | Range | Purpose in SONA |
|-----------|--------|---------|------|-------|-----------------|
| Valence | Russell's Circumplex | Russell, J.A. | 1980 | -1.0 to +1.0 | Emotional polarity of keywords |
| Arousal | Russell's Circumplex | Russell, J.A. | 1980 | -1.0 to +1.0 | Energy/activation level |
| Dominance | PAD Model | Mehrabian, A. | 1996 | -1.0 to +1.0 | Control/power dimension |
| Plutchik | Wheel of Emotions | Plutchik, R. | 1980 | 8 primary + compounds | Emotional taxonomy |
| SDT | Self-Determination Theory | Ryan & Deci | 2000 | 0.0 to 1.0 | Motivational needs mapping |
| PNL | Neuro-Linguistic Programming | Bandler & Grinder | 1975 | V/A/K/O/G/Ad | Sensory modality preference |
| MI | Motivational Interviewing | Miller & Rollnick | 2012 | Boolean | Reflective response suitability |
| Appraisal | Appraisal Theory | Scherer, K.R. | 2001 | approach/avoidance/neutral | Goal relevance classification |

---

## 5. Musical Genres — Regional Taxonomy

The `musical_genres` table contains 52 genres organized by geographic region, each with rich metadata for AI-driven music generation.

### 5.1 Regional Distribution

```mermaid
graph LR
    subgraph Regions["Musical Genres — 52 Genres by Region"]
        NA["🇺🇸 North America"]
        LA["🌎 Latin America"]
        EU["🇪🇺 Europe"]
        AF["🌍 Africa"]
        AS["🌏 Asia"]
        ME["🕌 Middle East"]
        CA["🇨🇻 Caribbean"]
    end
    
    NA --> |"Jazz, Blues, R&B, Hip-Hop, Country, Gospel, Rock, Electronic, Pop"| NA_count["9 genres"]
    LA --> |"Samba, Bossa Nova, MPB, Forró, Reggaeton, Cumbia, Tango, Salsa, Bachata, Merengue"| LA_count["10+ genres"]
    EU --> |"Classical, Fado, Flamenco, Celtic, French Chanson"| EU_count["5+ genres"]
    AF --> |"Afrobeats, Highlife, Morna, Coladeira, Funaná, Kizomba"| AF_count["6+ genres"]
    AS --> |"K-Pop, J-Pop, Bollywood, Gamelan"| AS_count["4+ genres"]
    ME --> |"Arabic, Rai, Gnawa"| ME_count["3+ genres"]
    CA --> |"Reggae, Dancehall, Soca, Calypso"| CA_count["4+ genres"]
```

### 5.2 Genre Schema

Each genre entry contains:

| Field | Type | Description |
|-------|------|-------------|
| `name` | varchar(200) | Display name |
| `slug` | varchar(200) | URL-safe identifier |
| `region` | enum | north_america, latin_america, europe, africa, asia, middle_east, caribbean |
| `subRegion` | varchar(100) | Country/sub-region |
| `country` | varchar(100) | Country of origin |
| `bpmMin` / `bpmMax` | int | BPM range |
| `timeSignature` | varchar(20) | e.g., "4/4", "6/8" |
| `dominantScales` | JSON | Array of musical scales |
| `dominantInstruments` | JSON | Array of characteristic instruments |
| `moodTags` | JSON | Array of mood descriptors |
| `culturalContext` | text | Historical and cultural description |
| `historicalPeriod` | varchar(100) | Time period of origin |
| `historicalFusions` | JSON | Known fusion genres |
| `referenceArtists` | JSON | Notable artists |
| `popularityScore` | int | 0-100 popularity ranking |

---

## 6. Seed Data Inventory

All seed data files and their contents, for audit and anti-drift tracking:

| File | Lines | Content | Categories |
|------|-------|---------|------------|
| `drizzle/seeds/seed_keyword_ontology.sql` | 116 | Original DKI v1.0 keywords | mood (24), genre (15), theme (15), energy (3) |
| `drizzle/seeds/seed_keyword_ontology_v2.sql` | 822 | DKI v2.0 massive expansion | mood (57), genre (40), theme (60), instrument (30), vocal_style (29), tempo (16), cultural_origin (42), production_style (34), era (24), occasion (26), vora_archetype (20) |
| `drizzle/seeds/seed_keyword_ontology_v2_ext.sql` | 110 | DKI v2.0 extension | mood (62), genre (33), theme (56), instrument (27+28), vora_texture (41), musical_key (24), dynamics (15), structure (18), lyric_style (24), color_synesthesia (20) |
| `server/seedGenres.ts` | 1,135 | Musical genres with regional taxonomy | 52 genres across 7 regions |
| `scripts/seed-voras.mjs` | 140 | VORA vocal interpreter definitions | Multiple VORAs with compatibility |
| `scripts/seedAgentIdentities.ts` | 193 | 21 Quantum Collective agent definitions | 6 intelligence cells |
| `scripts/seed-prisma.mjs` | 402 | PRISMA HiC prompt templates | Clinical, Educational, Creative, Technical |
| `scripts/seed-instrument-quick-actions.mjs` | 953 | Instrument quick action definitions | Multiple instrument families |
| `scripts/seed-governance-data.ts` | 260 | Governance streams and gates | 5 governance streams |
| `scripts/production_seed.ts` | 113 | Production environment seed | Core system settings |

**Total seed data: 6,691 lines across 19 files**

---

## 7. Cross-Domain Relationships

```mermaid
erDiagram
    users ||--o{ generations : creates
    users ||--o{ creationContext : initiates
    users ||--o{ listings : publishes
    users ||--o{ purchases : buys
    users ||--o{ prisma_chat_sessions : converses
    users ||--o{ easy_create_sessions : uses
    users ||--o{ userBehavior : tracked
    users ||--o{ collaborative_sessions : participates
    
    creationContext ||--o| voras : selects
    creationContext }o--|| keyword_ontology : references
    
    generations ||--o{ generation_versions : versioned
    generations ||--o{ audioAnalysis : analyzed
    generations ||--o{ detectedInstruments : detected
    generations ||--o{ detectedChords : detected
    generations ||--o| listings : listed
    
    keyword_ontology }o--o{ musical_genres : maps_to
    musical_genres ||--o{ genre_compatibility : compatible
    
    prisma_chat_sessions ||--o{ prisma_chat_messages : contains
    prisma_chat_sessions ||--o| prisma_chat_contexts : has_context
    
    agent_identities ||--o{ agent_tasks : assigned
    agent_identities ||--o{ agent_messages : sends
    agent_identities ||--o{ agent_logs : logs
    
    quantumAIReports ||--o{ quantumAITimeSeries : metrics
    quantumAIReports ||--o{ quantumAIComparisons : compared
    
    governanceStreams ||--o{ governanceGates : has
    governanceGates ||--o{ governanceTasks : contains
    governanceTasks ||--o{ governanceEvidence : evidenced
```

---

## 8. Anti-Drift Rules

To prevent architectural drift, the following rules **MUST** be followed:

### 8.1 Table Creation Rules

1. **Before creating any new table**, consult this document's Section 3 (Complete Table Registry) to verify no existing table serves the same purpose.
2. **Naming convention**: Use `snake_case` for table names. Domain-specific prefixes are mandatory: `prisma_` for PRISMA HiC, `governance` for Governance, `easy_create_` for Easy Create.
3. **No duplicate user tables**: The `users` table is the canonical user identity. The `user` table exists only for email marketing. Never create additional user tables.
4. **JSON fields**: Use `text` type with JSON serialization for arrays/objects. Document the expected JSON structure in schema comments.

### 8.2 Keyword Ontology Rules

1. **Never hardcode keyword lists in frontend code**. Always fetch from `keyword_ontology` via the `browseAllKeywords` tRPC endpoint.
2. **New categories** must be added to the seed files first, then seeded to the database. The category name must be lowercase with underscores.
3. **Valence/Arousal scores** must follow Russell's Circumplex Model scale (-1.0 to +1.0). Cite the source paper when adding new scores.
4. **Multilingual labels** are mandatory: `labelPt` and `labelEn` are required; `labelEs` and `labelFr` are recommended.

### 8.3 Genre Rules

1. **New genres** must include all required fields: region, BPM range, dominant scales, dominant instruments, cultural context, and reference artists.
2. **Regional classification** must use one of the 7 canonical regions: `north_america`, `latin_america`, `europe`, `africa`, `asia`, `middle_east`, `caribbean`.
3. **Genre compatibility** entries should be bidirectional (A→B and B→A) with matching scores.

---

## 9. Known Duplication Risks

The following areas have been identified as high-risk for code/data duplication:

```mermaid
graph TD
    subgraph Risks["⚠️ Duplication Risk Areas"]
        R1["prisma_prompts vs prisma_prompt_library"]
        R2["prisma_dialog_sessions vs prisma_chat_sessions"]
        R3["users vs user (email marketing)"]
        R4["fusionHistory vs fusion_exploration_history"]
        R5["favoriteFusions vs user_fusion_favorites"]
        R6["keyword_ontology genre category vs musical_genres table"]
    end
    
    R1 --> |"RESOLUTION: prisma_prompts = system prompts, prisma_prompt_library = user-shared prompts"| S1["✅ Different scope"]
    R2 --> |"RESOLUTION: dialog_sessions = Socratic learning, chat_sessions = PrismaChat creation"| S2["✅ Different purpose"]
    R3 --> |"RESOLUTION: users = app auth, user = email marketing funnel"| S3["✅ Different lifecycle"]
    R4 --> |"RESOLUTION: fusionHistory = quick fusions, fusion_exploration = deep exploration"| S4["✅ Different depth"]
    R5 --> |"RESOLUTION: favoriteFusions = legacy, user_fusion_favorites = v2"| S5["⚠️ Migrate to v2"]
    R6 --> |"RESOLUTION: keyword_ontology.genre = DKI pills, musical_genres = full taxonomy"| S6["✅ Different granularity"]
```

---

## 10. Five Additional Strategic Points

### 10.1 Schema Versioning Strategy

The current schema has grown to 123 tables across 4,800+ lines. A formal schema versioning strategy using Drizzle migration snapshots should be implemented to track which tables were added in which sprint, enabling rollback at the domain level rather than individual migration level.

### 10.2 Data Archival Policy

Tables like `authLogs`, `agentLogs`, `prisma_intent_logs`, and `userBehavior` will grow unboundedly. A time-based archival policy (e.g., move records older than 90 days to cold storage) should be defined before production scaling.

### 10.3 Index Optimization Audit

The schema defines 50+ explicit indexes. A query plan analysis should be conducted against actual production queries to identify missing indexes (especially on `keyword_ontology.category + isActive` compound queries) and remove unused ones that slow write operations.

### 10.4 Cross-Table Integrity Constraints

Several JSON-serialized fields (e.g., `compatibleGenres` in `voras`, `styles` in `styleInstrumentCombinations`) reference `keyword_ontology` entries by string value without foreign key constraints. A validation layer should be added to the seed scripts to verify referential integrity at seed time.

### 10.5 Intellectual Property Protection

The keyword ontology with its Valence-Arousal-Dominance scoring, Plutchik mapping, SDT dimensions, and PNL modality classification represents a novel multi-dimensional semantic framework for music creation. This combination of psychological models applied to music keyword selection has patent potential as a "Method and System for Psychologically-Informed Music Generation Parameter Selection."

---

## References

[1] Russell, J.A. (1980). "A circumplex model of affect." *Journal of Personality and Social Psychology*, 39(6), 1161-1178.  
[2] Plutchik, R. (1980). *Emotion: A Psychoevolutionary Synthesis*. Harper & Row.  
[3] Mehrabian, A. (1996). "Pleasure-arousal-dominance: A general framework for describing and measuring individual differences in temperament." *Current Psychology*, 14, 261-292.  
[4] Ryan, R.M. & Deci, E.L. (2000). "Self-determination theory and the facilitation of intrinsic motivation." *American Psychologist*, 55(1), 68-78.  
[5] Bandler, R. & Grinder, J. (1975). *The Structure of Magic I*. Science and Behavior Books.  
[6] Miller, W.R. & Rollnick, S. (2012). *Motivational Interviewing: Helping People Change* (3rd ed.). Guilford Press.  
[7] Scherer, K.R. (2001). "Appraisal considered as a process of multilevel sequential checking." In K.R. Scherer, A. Schorr, & T. Johnstone (Eds.), *Appraisal Processes in Emotion*. Oxford University Press.  
[8] Warriner, A.B., Kuperman, V., & Brysbaert, M. (2013). "Norms of valence, arousal, and dominance for 13,915 English lemmas." *Behavior Research Methods*, 45, 1191-1207.
