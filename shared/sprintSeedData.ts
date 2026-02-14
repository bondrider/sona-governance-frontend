/**
 * Static sprint seed data — server-accessible copy of the canonical sprint data.
 * 
 * Used by:
 * - server/db.ts: fallback when sprintsDynamic table is empty
 * - server/routers.ts: seed endpoint to populate the database
 * 
 * This is a re-export of the client sprints.ts data, accessible from the server
 * via the @shared path alias.
 */

import type { Sprint } from './sprintTypes';

// Import directly from client sprints.ts using the @/* path alias
// The server can access this because tsconfig includes client/src/**/*
import { sprints as staticSprints } from '../client/src/lib/sprints';

export { staticSprints };
