/**
 * Save generated S2 document content to DB
 * Uses drizzle ORM directly to bypass HTTP timeout
 */
import 'dotenv/config';
import { drizzle } from 'drizzle-orm/mysql2';
import mysql from 'mysql2/promise';
import { eq } from 'drizzle-orm';
import { documents } from './drizzle/schema.ts';
import fs from 'fs';

const DOCS = [
  { externalId: 'DOC-S2-T1-ADR', file: '/tmp/doc-content-DOC-S2-T1-ADR.md' },
  { externalId: 'DOC-S2-T2-DESIGN', file: '/tmp/doc-content-DOC-S2-T2-DESIGN.md' },
  { externalId: 'DOC-S2-T3-ADR', file: '/tmp/doc-content-DOC-S2-T3-ADR.md' },
];

async function main() {
  const connection = await mysql.createConnection(process.env.DATABASE_URL);
  const db = drizzle(connection);

  for (const { externalId, file } of DOCS) {
    const content = fs.readFileSync(file, 'utf-8');
    console.log(`Saving ${externalId} (${content.length} chars)...`);
    
    await db.update(documents)
      .set({ content })
      .where(eq(documents.externalId, externalId));
    
    console.log(`  ✓ Saved`);
  }

  await connection.end();
  console.log('\nAll S2 documents saved to DB.');
}

main().catch(console.error);
