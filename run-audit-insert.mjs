import mysql from 'mysql2/promise';
import fs from 'fs';

async function main() {
  const conn = await mysql.createConnection(process.env.DATABASE_URL);
  const sql = fs.readFileSync('audit-tasks-insert.sql', 'utf8');
  
  // Split by semicolons, filter out comments and empty
  const statements = sql.split(';')
    .map(s => s.trim())
    .filter(s => s.length > 0)
    .filter(s => {
      // Remove pure comment blocks
      const lines = s.split('\n').filter(l => !l.trim().startsWith('--') && l.trim().length > 0);
      return lines.length > 0;
    });
  
  let totalInserted = 0;
  for (const stmt of statements) {
    // Skip pure comment blocks
    const cleanLines = stmt.split('\n').filter(l => !l.trim().startsWith('--') && l.trim().length > 0);
    const cleanStmt = cleanLines.join('\n').trim();
    if (!cleanStmt) continue;
    
    try {
      const [result] = await conn.execute(cleanStmt);
      if (result.affectedRows !== undefined) {
        totalInserted += result.affectedRows;
        console.log(`OK: affected=${result.affectedRows}`);
      } else if (Array.isArray(result)) {
        console.log('QUERY RESULT:');
        console.log(JSON.stringify(result, null, 2));
      }
    } catch(e) {
      console.log(`ERROR: ${e.message.substring(0, 300)}`);
    }
  }
  
  console.log(`\nTotal rows inserted: ${totalInserted}`);
  
  // Verify final counts
  const [counts] = await conn.execute(
    "SELECT sprintId, COUNT(*) as total FROM tasks_dynamic GROUP BY sprintId ORDER BY sprintId"
  );
  console.log('\nFinal task counts per sprint:');
  console.log(JSON.stringify(counts, null, 2));
  
  const [totalTasks] = await conn.execute("SELECT COUNT(*) as total FROM tasks_dynamic");
  console.log(`\nTotal tasks in SSOT: ${totalTasks[0].total}`);
  
  await conn.end();
}

main().catch(console.error);
