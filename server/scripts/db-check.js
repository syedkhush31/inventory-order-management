// Checks that the app can reach PostgreSQL and that the expected tables, columns, indexes and foreign keys exist.
// READ-ONLY: it only runs SELECT statements on information_schema and the pg_* catalogs.
// Prints only a short status. It never prints credentials or the connection settings.
// "--env=test" switches to the test configuration for this one process only, so nothing
// needs to be set in the terminal (a leftover NODE_ENV would affect later commands).
if (process.argv.includes('--env=test')) {
  process.env.NODE_ENV = 'test';
}

const env = require('../src/config/env');
const { getPool, closePool } = require('../src/config/db');
const { evaluateSchema } = require('./dbCheckModel');

// Reads the structure of the connected database, but only for the tables this check cares about.
async function readSchema(pool) {
  const [tables] = await pool.query(
    'SELECT table_name AS name FROM information_schema.tables WHERE table_schema = current_schema()'
  );
  const [columns] = await pool.query(
    'SELECT table_name AS tbl, column_name AS name FROM information_schema.columns WHERE table_schema = current_schema()'
  );
  const [indexes] = await pool.query(
    'SELECT tablename AS tbl, indexname AS name FROM pg_indexes WHERE schemaname = current_schema()'
  );
  const [keys] = await pool.query(
    `SELECT conrelid::regclass::text AS tbl, conname AS name, confrelid::regclass::text AS ref
       FROM pg_constraint
      WHERE contype = 'f' AND connamespace = current_schema()::regnamespace`
  );
  return {
    tables: new Set(tables.map((t) => t.name)),
    columns: new Set(columns.map((c) => `${c.tbl}.${c.name}`)),
    indexes: new Set(indexes.map((i) => `${i.tbl}.${i.name}`)),
    foreignKeys: new Map(keys.map((k) => [`${k.tbl}.${k.name}`, k.ref])),
  };
}

function report(result) {
  let healthy = true;

  if (result.missingBaseTables.length > 0) {
    console.log(`Missing tables: ${result.missingBaseTables.join(', ')} (has schema.sql been applied?)`);
    healthy = false;
  } else {
    console.log('All original tables are present.');
  }

  for (const migration of result.migrations) {
    console.log(`\nMigration ${migration.id}:`);
    for (const piece of migration.pieces) {
      for (const item of piece.items) {
        console.log(`  ${item.ok ? 'ok     ' : 'MISSING'}  ${item.label}`);
      }
    }
    if (migration.state === 'applied') {
      console.log(`  -> Migration ${migration.id} is fully applied.`);
    } else if (migration.state === 'not-applied') {
      console.log(`  -> Migration ${migration.id} is NOT applied. Create the database from server/database/schema.sql (see SETUP.md).`);
      healthy = false;
    } else {
      console.log(`  -> PARTIAL MIGRATION ${migration.id} — the structure does not match schema.sql.`);
      console.log('     Compare the missing items with server/database/schema.sql.');
      healthy = false;
    }
  }
  return healthy;
}

async function main() {
  env.assertDbConfig();
  const pool = getPool();
  const [[row]] = await pool.query('SELECT current_database() AS db');
  console.log(`Connected to database: ${row.db}`);

  const result = evaluateSchema(await readSchema(pool));
  if (!report(result)) {
    process.exitCode = 1;
  }
}

main()
  .catch((err) => {
    // err.code is a short category such as 28P01 (wrong password); the message may contain host/user.
    console.error(`Database check failed: ${err.code || String(err.message).split('\n')[0]}`);
    process.exitCode = 1;
  })
  .finally(() => closePool());
