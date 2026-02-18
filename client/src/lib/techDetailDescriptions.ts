/**
 * Tech Detail Descriptions — Rich explanations for every tech stack item
 * 
 * Each item includes:
 * - nonTechExplanation: Plain language explanation for non-technical stakeholders
 * - techExplanation: Technical details for engineers
 * - purpose: What the technology does in the product ecosystem
 * - costInfo: Cost implications (free, paid, usage-based)
 * - limitations: Known limitations or constraints
 * - ifStopped: What happens if this technology is removed or stops working
 * - alternatives: Known alternatives that could replace it
 * - setupInstructions: Optional deployment/installation instructions
 */

export interface TechDetailDescription {
  id: string;
  nonTechExplanation: string;
  techExplanation: string;
  purpose: string;
  costInfo: string;
  limitations: string[];
  ifStopped: string;
  alternatives: string[];
  setupInstructions?: string;
}

export const techDetailDescriptions: Record<string, TechDetailDescription> = {
  'node': {
    id: 'node',
    nonTechExplanation: 'Node.js is the engine that runs all the behind-the-scenes code of the system. Think of it as the electricity that powers the entire building — without it, nothing works. It takes the instructions written by developers and executes them on the server.',
    techExplanation: 'Node.js v22.x provides the V8 JavaScript runtime for all backend services. It handles HTTP request processing, WebSocket connections, tRPC procedure execution, database queries via Drizzle ORM, and agent orchestration. The event-loop architecture enables high concurrency for I/O-bound operations without threading complexity.',
    purpose: 'Server runtime for all backend services — API endpoints, WebSocket server, agent orchestration, and background jobs.',
    costInfo: 'Free and open-source. No licensing costs. Server hosting costs apply (Railway, Modal, etc.).',
    limitations: [
      'Single-threaded event loop — CPU-intensive tasks block other operations',
      'Not ideal for heavy computation (ML inference) — use GPU serverless for that',
      'Memory limited to ~4GB by default (configurable)',
      'Breaking changes between major versions require migration effort',
    ],
    ifStopped: 'Complete system shutdown. No API endpoints, no WebSocket, no agent orchestration, no data processing. The entire backend becomes unavailable. Frontend would show connection errors.',
    alternatives: ['Deno (compatible runtime)', 'Bun (faster alternative)', 'Python/FastAPI (different ecosystem)', 'Go (for performance-critical services)'],
  },

  'react': {
    id: 'react',
    nonTechExplanation: 'React is the framework that builds everything you see on screen — buttons, menus, cards, charts. It is like the architect that designs and constructs the visual interface. When you click a button or see data update in real-time, React is making that happen.',
    techExplanation: 'React 19.x provides the component-based UI framework with concurrent rendering, Suspense for data fetching, and automatic batching. Used with TypeScript for type safety, Tailwind CSS 4 for styling, and shadcn/ui for component primitives. The virtual DOM diffing algorithm ensures efficient re-renders.',
    purpose: 'Frontend UI framework for all client applications — Sprint Tracker, governed product frontends.',
    costInfo: 'Free and open-source (MIT license). No costs.',
    limitations: [
      'Large bundle size if not code-split properly',
      'Learning curve for hooks and concurrent features',
      'SEO requires SSR/SSG setup (not currently needed for dashboard)',
      'React 19 is relatively new — some libraries may lag behind',
    ],
    ifStopped: 'No user interface. Users cannot interact with the system at all. All visual components, navigation, forms, and data displays would be gone.',
    alternatives: ['Vue.js 3', 'Svelte 5', 'Solid.js', 'Angular'],
  },

  'typescript': {
    id: 'typescript',
    nonTechExplanation: 'TypeScript is like a spell-checker for code. It catches mistakes before the code runs, preventing bugs that would otherwise only appear when users encounter them. It makes the codebase safer and easier for developers to work with.',
    techExplanation: 'TypeScript 5.9 provides static type checking across the entire monorepo. Key features used: strict mode, discriminated unions for state machines, generic types for tRPC procedures, template literal types for route definitions, and satisfies operator for type-safe configuration objects.',
    purpose: 'Type-safe language across all repositories — ensures code correctness at compile time.',
    costInfo: 'Free and open-source (Apache 2.0). No costs.',
    limitations: [
      'Adds compilation step (slightly slower dev feedback loop)',
      'Complex type gymnastics can become hard to maintain',
      'Some npm packages lack type definitions',
      'Runtime types not enforced — need Zod for runtime validation',
    ],
    ifStopped: 'Code would still run (it compiles to JavaScript), but developers lose type safety. Bug rate would increase significantly. Refactoring becomes dangerous without type checking.',
    alternatives: ['Plain JavaScript (less safe)', 'Flow (Facebook, declining)', 'ReScript (different syntax)'],
  },

  'express': {
    id: 'express',
    nonTechExplanation: 'Express.js is the receptionist of the server — it receives all incoming requests from users and routes them to the right department. When your browser asks for data, Express decides which part of the system should handle that request.',
    techExplanation: 'Express.js 4.x serves as the HTTP middleware layer. In the Sprint Tracker, it hosts the tRPC endpoint at /api/trpc, serves the Vite-built SPA, handles OAuth callbacks at /api/oauth/callback, and manages session cookies. In sonamusic, it handles REST API endpoints for the music creation pipeline.',
    purpose: 'HTTP server framework for API endpoints and static file serving.',
    costInfo: 'Free and open-source (MIT). No costs.',
    limitations: [
      'No built-in WebSocket support (need ws library separately)',
      'Middleware ordering matters — bugs from incorrect order are common',
      'Express 4 is in maintenance mode — Express 5 is in beta',
      'No built-in request validation (need Zod/Joi)',
    ],
    ifStopped: 'No HTTP server. API endpoints become unreachable. Users cannot load the application or make any data requests.',
    alternatives: ['Fastify (faster)', 'Hono (lightweight)', 'Koa (same author)', 'Express 5 (upcoming)'],
  },

  'trpc': {
    id: 'trpc',
    nonTechExplanation: 'tRPC is the communication protocol between the frontend and backend. Instead of the traditional approach where both sides need to agree on a "contract" manually, tRPC automatically ensures they speak the same language. If the backend changes, the frontend immediately knows.',
    techExplanation: 'tRPC 11.x provides end-to-end typesafe RPC between React client and Express server. Uses superjson for serialisation (Date, BigInt preserved), httpBatchLink for request batching, and Zod for input validation. Procedures are defined in server/routers.ts and consumed via trpc.*.useQuery/useMutation hooks.',
    purpose: 'End-to-end typesafe API layer for the Sprint Tracker — eliminates API contract drift.',
    costInfo: 'Free and open-source (MIT). No costs.',
    limitations: [
      'Tightly couples frontend and backend (not ideal for public APIs)',
      'Only works with TypeScript clients',
      'Batch requests can cause all-or-nothing failures',
      'Not suitable for third-party API consumers (use REST/GraphQL for that)',
    ],
    ifStopped: 'All data communication between the Sprint Tracker UI and server would break. No sprint data, no comments, no task updates, no AI insights.',
    alternatives: ['REST + OpenAPI', 'GraphQL + Apollo', 'gRPC-Web', 'Hono RPC'],
  },

  'vite': {
    id: 'vite',
    nonTechExplanation: 'Vite is the tool that packages all the code into a format the browser can understand. During development, it provides instant feedback when code changes. For production, it optimises everything for speed.',
    techExplanation: 'Vite 7.x provides the dev server with HMR (Hot Module Replacement) and the production bundler using Rollup. Configured with React plugin, TypeScript support, path aliases (@/), and proxy for API requests. In dev mode, it runs alongside Express via createViteDevServer middleware.',
    purpose: 'Build tool and dev server for frontend applications — fast development and optimised production builds.',
    costInfo: 'Free and open-source (MIT). No costs.',
    limitations: [
      'HMR can conflict with custom WebSocket servers (fixed in V0.2.3)',
      'Large dependency trees slow down initial dev server start',
      'Some CommonJS packages need explicit optimisation config',
      'Build output requires a static file server or CDN',
    ],
    ifStopped: 'Cannot build or develop the frontend. No development server, no production builds. Would need an alternative bundler (webpack, esbuild).',
    alternatives: ['webpack 5', 'Turbopack', 'Parcel', 'esbuild (direct)'],
  },

  'tailwind': {
    id: 'tailwind',
    nonTechExplanation: 'Tailwind CSS is the design system that makes everything look consistent and professional. Instead of writing custom visual styles for every element, developers use pre-built building blocks like "make this text blue" or "add padding around this box".',
    techExplanation: 'Tailwind CSS 4.x provides utility-first CSS with JIT compilation. Uses @theme directive with OKLCH colour format for the dark theme. Custom utilities include glass-panel, font-display, and animation classes. Integrated with shadcn/ui component variants for consistent design tokens.',
    purpose: 'Utility-first CSS framework for styling — ensures visual consistency across all components.',
    costInfo: 'Free and open-source (MIT). No costs.',
    limitations: [
      'HTML can become verbose with many utility classes',
      'Tailwind 4 uses OKLCH colours (not all tools support this)',
      'Custom designs require @layer and @apply knowledge',
      'Purging unused styles requires proper configuration',
    ],
    ifStopped: 'All styling would break. The application would appear as unstyled HTML — no colours, no spacing, no layout. Functional but unusable.',
    alternatives: ['CSS Modules', 'Styled Components', 'UnoCSS', 'Panda CSS'],
  },

  'nexus-agent': {
    id: 'nexus-agent',
    nonTechExplanation: 'Nexus.ai is the universal translator for AI models. Instead of each part of the system talking directly to GPT, Claude, or Gemini, everything goes through Nexus. This means we can switch AI providers without changing the rest of the code — like having a universal power adapter.',
    techExplanation: 'Nexus.ai Agent provides model-agnostic LLM routing with: (1) unified API interface across GPT-4, Claude 3, Gemini Pro, and local models, (2) automatic fallback chains (if GPT fails, try Claude), (3) rate limiting and cost tracking per model, (4) prompt caching for repeated queries, (5) streaming support for real-time responses.',
    purpose: 'Central LLM gateway — routes all AI calls through a single, controllable interface.',
    costInfo: 'The gateway itself is free (custom code). LLM API costs vary: GPT-4 ~$30/1M tokens, Claude 3 ~$15/1M tokens, Gemini Pro ~$7/1M tokens. Estimated monthly cost for MVP: $50-200.',
    limitations: [
      'Single point of failure for all AI operations',
      'Adds latency (~50-100ms) to every LLM call',
      'Some code still bypasses Nexus (5 direct calls found)',
      'Model-specific features may be lost in abstraction',
    ],
    ifStopped: 'All AI-powered features stop working: no intent extraction, no emotional analysis, no Socratic dialogue, no music generation prompts, no AEGIS-1 insights. The system becomes a static data viewer.',
    alternatives: ['LiteLLM (open-source proxy)', 'OpenRouter', 'Direct API calls (vendor lock-in)', 'LangChain router'],
  },

  'vora-engine': {
    id: 'vora-engine',
    nonTechExplanation: 'VORA is the emotional intelligence of the system. It analyses music across 8 emotional dimensions — like how energetic, tense, or familiar a piece feels. This helps the system understand and create music that matches the emotional intent of the user.',
    techExplanation: 'VORA (Voice-Oriented Responsive Architecture) implements 8-dimensional emotional analysis: Valence (positive/negative), Arousal (energy level), Dominance (power), Tension (stress), Novelty (surprise), Complexity (musical intricacy), Familiarity (recognition), Engagement (attention capture). Dimensions 1-4 use ML models; 5-8 use heuristic weights pending calibration.',
    purpose: '8-dimensional emotional analysis engine — core to understanding and creating emotionally resonant music.',
    costInfo: 'Custom code (no licensing). Compute costs for ML inference: ~$0.01 per analysis on GPU. Monthly estimate: $10-50 for MVP.',
    limitations: [
      'Dimensions 5-8 not fully calibrated (heuristic weights)',
      'Requires GPU for real-time analysis (CPU fallback is 10x slower)',
      'Training data is limited — accuracy improves with more user feedback',
      'No support for multi-modal analysis (audio + lyrics + video) yet',
    ],
    ifStopped: 'Music creation loses emotional intelligence. The system cannot analyse or match emotional qualities. Users would get random music instead of emotionally targeted compositions.',
    alternatives: ['Spotify Audio Features API (limited dimensions)', 'Essentia (open-source audio analysis)', 'Custom ML pipeline'],
  },

  'intent-engine': {
    id: 'intent-engine',
    nonTechExplanation: 'The Intent Engine is the part that understands what users want to do. When someone says "create a relaxing song", it figures out the intent (create music), the mood (relaxing), and the parameters needed. The problem is that this has been built 3 times by different teams.',
    techExplanation: 'CRITICAL: 3 parallel implementations exist (DRIFT-3). IntentEngine.ts (canonical), IntentParser.ts (duplicate), NLPIntentExtractor.ts (duplicate). Each has divergent intent taxonomies and output schemas. Sprint S1 consolidates these into a single canonical engine routed through Nexus.ai.',
    purpose: 'Unified intent extraction from natural language — translates user requests into structured actions.',
    costInfo: 'Custom code. LLM costs for intent extraction: ~$0.001 per query via Nexus. Tripled costs due to 3 parallel engines.',
    limitations: [
      'CRITICAL: 3 parallel implementations create inconsistency',
      'Different confidence thresholds across implementations',
      'No unified intent taxonomy',
      'Backward compatibility needed during consolidation',
    ],
    ifStopped: 'Users cannot communicate with the system in natural language. All interactions would require structured forms/menus instead of conversational input.',
    alternatives: ['Rasa NLU', 'Dialogflow', 'Custom fine-tuned model', 'LLM function calling (structured output)'],
  },

  'socratic-engine': {
    id: 'socratic-engine',
    nonTechExplanation: 'The Socratic Engine guides users through the creative process by asking thoughtful questions — like a music teacher who helps you discover what you want to create. "What mood are you going for?" "Should it build up or stay calm?" It has 4 versions, one in Portuguese.',
    techExplanation: '4 implementations exist (DRIFT-5): SocraticEngine.ts (v1), SocraticDialogManager.ts (v2), SocraticFlowController.ts (v3, target canonical), SocraticEngine_PT.ts (legacy Portuguese). Each has divergent state machines and question taxonomies. Sprint S4 consolidates into v3 with i18n.',
    purpose: 'Dialogue management via Socratic questioning — guides users through creative intent discovery.',
    costInfo: 'Custom code. LLM costs for dialogue: ~$0.005 per conversation turn. 4 implementations multiply maintenance costs.',
    limitations: [
      '4 parallel implementations (DRIFT-5)',
      'Legacy Portuguese version without deprecation path',
      'Different state machines across versions',
      'No i18n framework — languages are hardcoded',
    ],
    ifStopped: 'Users lose guided creative assistance. They would need to specify all parameters manually instead of being guided through the process conversationally.',
    alternatives: ['LangChain conversation chains', 'Custom state machine', 'LLM with structured prompts'],
  },

  'agent-orchestrator': {
    id: 'agent-orchestrator',
    nonTechExplanation: 'The Agent Orchestrator is the conductor of the system\'s 38 AI agents. It decides which agents work on which tasks, manages their communication, and ensures they do not step on each other\'s toes. Like a project manager coordinating a large team.',
    techExplanation: 'Central coordination layer managing 38 autonomous agents. Handles: agent lifecycle (start/stop/restart), task assignment via priority queue, inter-agent messaging via EventBus, health monitoring, and failure recovery delegation to Swarm Healing Manager. Missing: circuit breakers, bulkhead isolation, backpressure.',
    purpose: 'Central coordination layer for all 38 autonomous agents — task assignment, lifecycle management, and inter-agent communication.',
    costInfo: 'Custom code. Compute costs scale with number of active agents. Estimated: $20-100/month for orchestration overhead.',
    limitations: [
      'No circuit breaker patterns (cascading failures possible)',
      'No bulkhead isolation between agent groups',
      'No priority queue for critical vs non-critical tasks',
      'Health check aggregation is basic',
    ],
    ifStopped: 'All 38 agents become uncoordinated. No task assignment, no inter-agent communication, no failure recovery. The system degrades to individual agents running independently without collaboration.',
    alternatives: ['Temporal.io (workflow orchestration)', 'Apache Airflow', 'Custom event-driven architecture', 'Kubernetes-based orchestration'],
  },

  'maestro-squad': {
    id: 'maestro-squad',
    nonTechExplanation: 'Maestro Squad Coordinator organises groups of AI agents into "squads" for specific music creation tasks. Like a band leader who puts together the right musicians for each song — drums here, vocals there, mixing at the end.',
    techExplanation: 'Squad-level coordination for music creation workflows. Manages agent groups: Composition Squad (melody, harmony, rhythm), Production Squad (mixing, mastering, effects), Analysis Squad (VORA, intent, feedback). Implements fan-out/fan-in patterns for parallel agent execution within a squad.',
    purpose: 'Squad-level agent coordination for music creation workflows — groups agents by function.',
    costInfo: 'Custom code. No additional costs beyond agent compute.',
    limitations: [
      'Fixed squad definitions — cannot dynamically recompose',
      'No cross-squad priority management',
      'Limited to music creation workflows',
    ],
    ifStopped: 'Music creation pipeline loses coordination. Agents would need individual task assignment instead of squad-based workflows. Slower and less efficient.',
    alternatives: ['Direct orchestrator assignment', 'Event-driven choreography', 'Custom workflow engine'],
  },

  'swarm-healing': {
    id: 'swarm-healing',
    nonTechExplanation: 'Swarm Healing is the self-repair system. When an AI agent crashes or produces bad results, Swarm Healing automatically tries to fix the problem — restart the agent, roll back to a previous state, or assign the task to a different agent.',
    techExplanation: 'Self-healing mechanism for agent failures. Implements: automatic restart on crash, state rollback on corruption, task reassignment on timeout, and health score tracking per agent. Missing: persistent failure log, configurable recovery strategies, PRISMA HiC escalation, cascade detection.',
    purpose: 'Self-healing mechanism for agent failures and recovery — keeps the system running despite individual agent problems.',
    costInfo: 'Custom code. Minimal compute overhead for health monitoring.',
    limitations: [
      'No persistent failure log for post-mortem analysis',
      'Recovery strategies are hardcoded (not configurable)',
      'No escalation to human operators when self-healing fails',
      'No cascade failure detection',
    ],
    ifStopped: 'Agent failures become permanent. No automatic recovery, no restart, no task reassignment. Manual intervention required for every failure.',
    alternatives: ['Kubernetes self-healing', 'Temporal.io retry policies', 'Custom circuit breaker library'],
  },

  'shared-ontology': {
    id: 'shared-ontology',
    nonTechExplanation: 'The Shared Ontology is the system\'s dictionary — it defines what every term means so all 38 AI agents understand each other. The problem is 22 terms are named differently in different parts of the code, causing confusion.',
    techExplanation: 'Collective vocabulary and concept mapping for inter-agent communication. Provides canonical names for Intelligence Cells, emotional dimensions, intent types, and music concepts. DRIFT-1: 22 inconsistent names need canonical mapping. Sprint S12 addresses standardisation.',
    purpose: 'Collective vocabulary and concept mapping for inter-agent communication — ensures all agents speak the same language.',
    costInfo: 'Custom code. No costs.',
    limitations: [
      '22 inconsistent Intelligence Cell names (DRIFT-1)',
      'No automated enforcement of canonical names',
      'Manual updates required when new concepts are added',
      'No versioning for ontology changes',
    ],
    ifStopped: 'Agents lose shared vocabulary. Inter-agent communication becomes ambiguous. Different agents may interpret the same concept differently.',
    alternatives: ['OWL/RDF ontology', 'Protocol Buffers (shared schemas)', 'JSON Schema registry'],
  },

  'dynamic-registry': {
    id: 'dynamic-registry',
    nonTechExplanation: 'The Dynamic Registry is like a phone book for AI agents. When a new agent comes online, it registers itself here so other agents can find it and know what it can do. This allows the system to grow without manual configuration.',
    techExplanation: 'Runtime agent registration and capability discovery. Agents register on startup with: agentId, capabilities[], healthEndpoint, version. Other agents query the registry to find capable peers for task delegation. Supports hot-reload (agents can update capabilities without restart).',
    purpose: 'Runtime agent registration and capability discovery — allows dynamic agent composition.',
    costInfo: 'Custom code. Minimal compute overhead.',
    limitations: [
      'In-memory registry (lost on restart, needs persistence)',
      'No capability versioning',
      'No access control (any agent can register)',
      'Discovery latency when registry is large',
    ],
    ifStopped: 'Agents cannot discover each other dynamically. All agent connections would need to be hardcoded. New agents cannot join the system without code changes.',
    alternatives: ['Consul (service discovery)', 'etcd', 'ZooKeeper', 'DNS-based discovery'],
  },

  'event-bus': {
    id: 'event-bus',
    nonTechExplanation: 'The EventBus is the messaging system that allows all AI agents to communicate. Instead of agents calling each other directly, they post messages on the bus and interested agents pick them up — like a company-wide announcement board.',
    techExplanation: 'Event-driven communication backbone using pub/sub pattern. Supports: typed events with TypeScript interfaces, wildcard subscriptions, event replay for debugging, and SocraticEventBridge for dialogue-specific events. In-process implementation (no external broker in MVP).',
    purpose: 'Event-driven communication backbone for agent messaging — decouples agents from direct dependencies.',
    costInfo: 'Custom code. No costs for in-process implementation. External broker (Redis, Kafka) would add $20-50/month.',
    limitations: [
      'In-process only — no cross-service messaging',
      'No message persistence (events lost on restart)',
      'No dead letter queue for failed handlers',
      'No backpressure mechanism',
    ],
    ifStopped: 'Agents cannot communicate asynchronously. All communication would need to be synchronous (direct calls), creating tight coupling and reducing system resilience.',
    alternatives: ['Redis Pub/Sub', 'Apache Kafka', 'RabbitMQ', 'NATS'],
  },

  'aegis-1': {
    id: 'aegis-1',
    nonTechExplanation: 'AEGIS-1 is the strategic AI advisor for the project. It analyses the entire codebase, identifies risks, suggests improvements, and generates actionable prompts. Think of it as a senior consultant who reviews the project and provides expert recommendations.',
    techExplanation: 'Strategic AI advisor implemented as a tRPC procedure that invokes the LLM with rich context (sprint data, tech stack, drift analysis). Generates insights grounded in 8 scientific disciplines: neuroscience, CAS theory, cybernetics, game theory, information theory, systems thinking, cognitive science, and organisational psychology.',
    purpose: 'Strategic AI advisor for the Quantum Collective — powers insights, gap analysis, evolution tracking, and prompt generation in the Sprint Tracker.',
    costInfo: 'LLM API costs: ~$0.05-0.20 per analysis run (depends on context size). Monthly estimate: $5-20 for regular use.',
    limitations: [
      'Quality depends on LLM model capabilities',
      'Context window limits the amount of data analysable at once',
      'Insights are advisory — human validation required',
      'Latency: 10-30 seconds per analysis',
    ],
    ifStopped: 'Sprint Tracker loses AI-powered insights. No automated risk analysis, no evolution tracking, no gap identification. Manual analysis would be required.',
    alternatives: ['Manual analysis', 'Custom fine-tuned model', 'Multiple specialised LLM agents'],
  },

  'tidb': {
    id: 'tidb',
    nonTechExplanation: 'TiDB is the database — the organised filing cabinet where all system data is stored: sprints, tasks, comments, user accounts, notifications. It is MySQL-compatible, meaning it works with standard database tools.',
    techExplanation: 'TiDB Serverless provides MySQL-compatible distributed SQL database. Used via Drizzle ORM with typed schema. Stores: users, sprints (static), task_comments, daily_progress, ai_insights, notifications. Connection via mysql2 driver with TLS. Auto-scales based on usage.',
    purpose: 'Primary relational database for persistent data — all structured data in the Sprint Tracker.',
    costInfo: 'TiDB Serverless free tier: 5GB storage, 50M Request Units/month. Paid tier: ~$0.29/million RUs. Current usage well within free tier.',
    limitations: [
      'Serverless cold start latency (~200ms first query)',
      'Free tier has storage and RU limits',
      'Some MySQL features not supported (stored procedures)',
      'Network latency to cloud database',
    ],
    ifStopped: 'All persistent data is lost or inaccessible. No user accounts, no comments, no progress history, no notifications. The application becomes read-only (static sprint data from code).',
    alternatives: ['PlanetScale', 'Neon (PostgreSQL)', 'Supabase', 'SQLite (local)'],
  },

  's3': {
    id: 's3',
    nonTechExplanation: 'AWS S3 is the file storage — like a cloud-based hard drive where the system stores files, images, audio recordings, and other media. Files are accessible via URLs and can be shared securely.',
    techExplanation: 'AWS S3 provides object storage via the @aws-sdk/client-s3 package. Used for: file uploads from users, generated audio files, image assets, and backup data. Integrated via storagePut/storageGet helpers in server/storage.ts. Public bucket with non-enumerable paths for security.',
    purpose: 'Object storage for files, images, and media assets — all binary data in the product ecosystem.',
    costInfo: 'AWS S3 pricing: ~$0.023/GB/month storage, ~$0.09/GB transfer. Manus provides built-in S3 with no additional cost for hosted projects.',
    limitations: [
      'No built-in search (need database metadata for querying)',
      'Large file uploads may timeout',
      'Public bucket requires careful path management',
      'No automatic virus scanning',
    ],
    ifStopped: 'All stored files become inaccessible. No file uploads, no media playback, no image display. Generated audio would have nowhere to be stored.',
    alternatives: ['Cloudflare R2 (cheaper egress)', 'Google Cloud Storage', 'MinIO (self-hosted)', 'Backblaze B2'],
  },

  'shadcn': {
    id: 'shadcn',
    nonTechExplanation: 'shadcn/ui provides pre-built interface components — buttons, dialogs, dropdown menus, cards, tabs, and more. Instead of building every visual element from scratch, developers use these tested, accessible components and customise their appearance.',
    techExplanation: 'shadcn/ui provides unstyled, accessible component primitives built on Radix UI. Components are copied into the project (not installed as dependency), allowing full customisation. Used for: Button, Card, Dialog, Tabs, Badge, Tooltip, Popover, ScrollArea, Input, Separator, and more.',
    purpose: 'Component library built on Radix UI primitives — provides accessible, customisable UI building blocks.',
    costInfo: 'Free and open-source (MIT). No costs.',
    limitations: [
      'Components are copied, not installed — manual updates needed',
      'Radix UI adds bundle size (~50KB)',
      'Some components require specific CSS setup',
      'Not all components available (growing library)',
    ],
    ifStopped: 'UI components would need to be rebuilt from scratch or replaced with another library. Significant development effort.',
    alternatives: ['Headless UI', 'Ark UI', 'React Aria', 'Mantine', 'Chakra UI'],
  },

  'recharts': {
    id: 'recharts',
    nonTechExplanation: 'Recharts creates the charts and graphs you see in the Sprint Tracker — progress bars, velocity charts, completion trends. It turns numbers into visual stories.',
    techExplanation: 'Recharts provides declarative React charting components. Used for: sprint velocity charts, progress area charts, completion bar charts, and KPI visualisations. Built on D3.js internally but exposes a React-friendly API.',
    purpose: 'Charting library for data visualisation — velocity, progress, and completion metrics.',
    costInfo: 'Free and open-source (MIT). No costs.',
    limitations: [
      'Limited chart types compared to D3.js directly',
      'Performance degrades with large datasets (>10K points)',
      'Customisation requires understanding internal structure',
      'No built-in real-time streaming charts',
    ],
    ifStopped: 'All charts and graphs disappear. Data would need to be presented as tables or text only.',
    alternatives: ['Chart.js', 'Nivo', 'Victory', 'D3.js (direct)', 'Tremor'],
  },

  'framer-motion': {
    id: 'framer-motion',
    nonTechExplanation: 'Framer Motion adds smooth animations to the interface — elements that slide in, fade out, or expand when you interact with them. It makes the application feel alive and responsive rather than static.',
    techExplanation: 'Framer Motion provides declarative animation API for React. Used for: page transitions, card hover effects, progress bar animations, notification slide-in, and loading state transitions. Supports layout animations, gesture recognition, and spring physics.',
    purpose: 'Animation library for React components — smooth transitions and micro-interactions.',
    costInfo: 'Free and open-source (MIT). No costs.',
    limitations: [
      'Adds ~30KB to bundle size',
      'Complex animations can cause performance issues on mobile',
      'SSR compatibility requires careful setup',
      'Learning curve for advanced animation patterns',
    ],
    ifStopped: 'All animations stop. Interface becomes static — no transitions, no hover effects, no loading animations. Functional but less polished.',
    alternatives: ['React Spring', 'GSAP', 'CSS animations (native)', 'Motion One'],
  },

  'wouter': {
    id: 'wouter',
    nonTechExplanation: 'Wouter handles navigation — when you click "Insights" or "Tech Stack", Wouter loads the right page without refreshing the entire browser. It is a lightweight alternative to React Router.',
    techExplanation: 'Wouter provides client-side routing with ~1.3KB bundle size. Supports: path parameters (/sprint/:id), nested routes, programmatic navigation via useLocation, and Link components. No context providers needed — uses browser history API directly.',
    purpose: 'Lightweight routing for React applications — page navigation without full page reloads.',
    costInfo: 'Free and open-source (ISC). No costs.',
    limitations: [
      'No built-in route guards (need manual auth checks)',
      'No nested layout routes (need manual implementation)',
      'Smaller ecosystem than React Router',
      'No built-in scroll restoration',
    ],
    ifStopped: 'No page navigation. Users would be stuck on a single page. Would need React Router or similar replacement.',
    alternatives: ['React Router v7', 'TanStack Router', '@reach/router'],
  },

  'drizzle': {
    id: 'drizzle',
    nonTechExplanation: 'Drizzle ORM is the translator between the application code and the database. Instead of writing raw database queries, developers describe what they want in TypeScript and Drizzle converts it to the right database language.',
    techExplanation: 'Drizzle ORM provides TypeScript-first database toolkit. Schema defined in drizzle/schema.ts with typed tables. Supports: type-safe queries, migrations via drizzle-kit, relation definitions, and raw SQL escape hatch. Connected to TiDB via mysql2 driver.',
    purpose: 'TypeScript ORM for database schema and migrations — type-safe database access.',
    costInfo: 'Free and open-source (Apache 2.0). No costs.',
    limitations: [
      'Newer ORM — smaller community than Prisma',
      'Some advanced SQL features require raw queries',
      'Migration tooling less mature than established ORMs',
      'Learning curve for relational query builder',
    ],
    ifStopped: 'Cannot interact with the database in a type-safe way. Would need raw SQL queries or another ORM. Schema migrations would need manual management.',
    alternatives: ['Prisma', 'Kysely', 'TypeORM', 'Knex.js'],
  },

  'vitest': {
    id: 'vitest',
    nonTechExplanation: 'Vitest is the testing tool — it automatically checks that the code works correctly. When developers make changes, Vitest runs hundreds of checks to ensure nothing is broken. Like a quality inspector on a production line.',
    techExplanation: 'Vitest provides Vite-native testing with: ESM support, TypeScript without transpilation, watch mode with HMR, and Jest-compatible API. Tests in server/*.test.ts cover: auth flows, tRPC procedures, WebSocket notifications, and data integrity. Run via pnpm test.',
    purpose: 'Testing framework for unit and integration tests — automated quality assurance.',
    costInfo: 'Free and open-source (MIT). No costs.',
    limitations: [
      'No built-in E2E testing (need Playwright/Cypress for that)',
      'Browser environment simulation is limited',
      'Some Node.js APIs need mocking',
      'Test isolation requires careful setup',
    ],
    ifStopped: 'No automated testing. Bugs would only be found manually. Code quality and reliability would decrease over time.',
    alternatives: ['Jest', 'Playwright (E2E)', 'Cypress', 'Node.js test runner'],
  },

  'pnpm': {
    id: 'pnpm',
    nonTechExplanation: 'pnpm is the package manager — it downloads and manages all the third-party libraries the project depends on. It is faster and uses less disk space than alternatives because it shares packages between projects.',
    techExplanation: 'pnpm provides fast, disk-efficient package management using content-addressable storage. Hard-links packages from a global store, reducing disk usage by 50-70%. Strict dependency resolution prevents phantom dependencies. Used for: dependency installation, script running, and workspace management.',
    purpose: 'Fast, disk space efficient package manager — manages all project dependencies.',
    costInfo: 'Free and open-source (MIT). No costs.',
    limitations: [
      'Some packages assume npm flat node_modules (compatibility issues)',
      'Stricter than npm — may require explicit peer dependency installation',
      'Less widely adopted than npm (some CI/CD tools default to npm)',
    ],
    ifStopped: 'Cannot install or manage dependencies. Would need to switch to npm or yarn. Existing lockfile would need conversion.',
    alternatives: ['npm', 'yarn', 'Bun (package manager)'],
  },

  'openapi-schema': {
    id: 'openapi-schema',
    nonTechExplanation: 'The OpenAPI Schema Registry will be a formal contract for all APIs — documenting exactly what data goes in and comes out. Like a detailed menu at a restaurant, so everyone knows exactly what to expect.',
    techExplanation: 'Planned for Sprint S8. Will provide: API contract validation using OpenAPI 3.1 specs, automatic documentation generation, client SDK generation, and contract testing. Addresses Insight-2: API contract drift risk between sonamusic services.',
    purpose: 'API contract validation and documentation — prevents API drift between services.',
    costInfo: 'Free tooling (Swagger, Redoc). No costs.',
    limitations: ['Not yet implemented', 'Requires discipline to keep schemas updated', 'May add overhead to API development workflow'],
    ifStopped: 'API contracts remain informal. Risk of breaking changes between services. No auto-generated documentation.',
    alternatives: ['GraphQL schema', 'gRPC protobuf', 'tRPC (already used for Sprint Tracker)'],
  },

  'opentelemetry': {
    id: 'opentelemetry',
    nonTechExplanation: 'OpenTelemetry will provide X-ray vision into the system — tracking every request as it flows through different services, measuring how long things take, and alerting when something goes wrong.',
    techExplanation: 'Planned for Sprint S10. Will provide: distributed tracing across services, metrics collection (latency, error rate, throughput), log correlation, and alerting. Addresses Insight-3: current observability deficit. Integration targets: Jaeger/Grafana for visualisation.',
    purpose: 'Distributed tracing and observability — understanding system behaviour in production.',
    costInfo: 'OpenTelemetry SDK is free. Backend costs: Grafana Cloud free tier available, or self-hosted ~$50-100/month.',
    limitations: ['Not yet implemented', 'Adds instrumentation overhead (~2-5% latency)', 'Requires backend for data storage and visualisation'],
    ifStopped: 'No observability. Cannot trace requests across services, cannot identify bottlenecks, cannot detect failures proactively.',
    alternatives: ['Datadog', 'New Relic', 'Sentry (error tracking only)', 'Custom logging'],
  },

  'episodic-memory': {
    id: 'episodic-memory',
    nonTechExplanation: 'The Episodic Memory Store will give AI agents long-term memory. Currently, agents forget everything between sessions. With episodic memory, they will remember your preferences, past creative decisions, and conversation history.',
    techExplanation: 'Planned for Sprint S6. Vector-based episodic memory with temporal decay. Architecture: memory entries with embeddings, cosine similarity for recall, decay weights for relevance. Integration: Socratic Engine (preferences), VORA (emotional patterns), CreationFlowAgent (creative decisions).',
    purpose: 'Long-term agent memory with temporal context — enables personalised, context-aware interactions.',
    costInfo: 'Vector database costs: Pinecone free tier or pgvector (free with PostgreSQL). Embedding generation: ~$0.001 per memory entry.',
    limitations: ['Not yet implemented', 'Privacy concerns with storing user interaction history', 'Vector search accuracy depends on embedding quality', 'Storage grows with usage'],
    ifStopped: 'Agents have no long-term memory. Every session starts fresh. No personalisation, no learning from past interactions.',
    alternatives: ['Pinecone', 'Weaviate', 'ChromaDB', 'pgvector'],
  },

  'shared-component-lib': {
    id: 'shared-component-lib',
    nonTechExplanation: 'The Shared Component Library will be a collection of reusable UI building blocks shared across all projects. Instead of building the same button or card in every project, developers use the shared library.',
    techExplanation: 'Planned for Sprint S13. Will consolidate 3 duplicated components across repos into a shared npm package. Includes: design tokens, base components, and project-specific widgets. Addresses R4: component duplication across sonamusic and sona-sprint-tracker.',
    purpose: 'Unified UI component library across all repos — reduces duplication and ensures visual consistency.',
    costInfo: 'Free (internal package). npm private registry: free with GitHub Packages.',
    limitations: ['Not yet implemented', 'Versioning complexity across consumers', 'Breaking changes affect all projects', 'Build pipeline needed for package publishing'],
    ifStopped: 'Each project maintains its own components independently. Duplication continues, visual inconsistency possible.',
    alternatives: ['Copy-paste components (current)', 'Monorepo with shared packages', 'Storybook-driven development'],
  },
};

/**
 * Get detail description for a tech stack item by its ID.
 */
export function getTechDetail(techItemId: string): TechDetailDescription | undefined {
  return techDetailDescriptions[techItemId];
}

/**
 * Find similar technologies in the stack based on category and purpose keywords.
 */
export function findSimilarTech(
  query: string,
  existingStack: Array<{ id: string; name: string; category: string; description: string; status: string }>
): Array<{ id: string; name: string; similarity: string; description: string }> {
  const queryLower = query.toLowerCase();
  const queryWords = queryLower.split(/\s+/).filter(w => w.length > 2);
  
  return existingStack
    .map(item => {
      const itemText = `${item.name} ${item.description} ${item.category}`.toLowerCase();
      const matchingWords = queryWords.filter(w => itemText.includes(w));
      const score = matchingWords.length / Math.max(queryWords.length, 1);
      
      let similarity = 'low';
      if (score > 0.5) similarity = 'high';
      else if (score > 0.2) similarity = 'medium';
      
      return { ...item, similarity, score };
    })
    .filter(item => item.score > 0.1)
    .sort((a, b) => b.score - a.score)
    .slice(0, 5)
    .map(({ score, status, category, ...rest }) => rest);
}
