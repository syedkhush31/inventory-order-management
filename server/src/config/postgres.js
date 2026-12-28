// Thin wrapper around node-postgres ("pg") with the query style used across this app:
//   const [rows]   = await pool.query('SELECT * FROM t WHERE id = ?', [id]);
//   const [result] = await pool.query('INSERT INTO t (a) VALUES (?)', [a]); // result.insertId
// Values are always sent separately from the SQL text, so they can never be run as SQL.
const { Pool, types } = require('pg');

// pg returns BIGINT / COUNT(*) as text and BOOLEAN as true/false; the app expects numbers and 1/0.
// shortcut: ids above 2^53 would lose precision, return text again if a table ever gets that large
const PARSERS = { 16: (value) => (value === 't' ? 1 : 0), 20: Number };
const typeParsers = { getTypeParser: (oid, format) => PARSERS[oid] || types.getTypeParser(oid, format) };

// PostgreSQL error codes -> the names the routes and services check for.
const ERROR_NAMES = { 23505: 'ER_DUP_ENTRY', '40P01': 'ER_LOCK_DEADLOCK', '55P03': 'ER_LOCK_WAIT_TIMEOUT' };

// Turns each ? into $1, $2, ... An array becomes a list for IN (?), an array of arrays the rows for VALUES ?.
function toPostgres(sql, params = []) {
  const values = [];
  const place = (value) => {
    if (!Array.isArray(value)) return `$${values.push(value)}`;
    return value.map((item) => (Array.isArray(item) ? `(${place(item)})` : place(item))).join(', ');
  };
  let index = 0;
  let text = sql.replace(/\?/g, () => place(params[index++]));
  // RETURNING gives us the generated id.
  if (/^\s*INSERT\b/i.test(text)) text += ' RETURNING *';
  return { text, values };
}

async function run(client, sql, params) {
  try {
    const result = await client.query({ ...toPostgres(sql, params), types: typeParsers });
    if (result.command === 'SELECT') return [result.rows];
    return [{ affectedRows: result.rowCount, insertId: result.rows[0]?.id }];
  } catch (err) {
    err.sqlMessage = err.message; // names the constraint that failed
    err.code = ERROR_NAMES[err.code] || err.code;
    throw err;
  }
}

function wrapClient(client) {
  const query = (sql, params) => run(client, sql, params);
  return {
    query,
    execute: query,
    // A request waits at most 50 seconds for a locked row instead of forever.
    beginTransaction: () => client.query("BEGIN; SET LOCAL lock_timeout = '50s'"),
    commit: () => client.query('COMMIT'),
    rollback: () => client.query('ROLLBACK'),
    release: () => client.release(),
  };
}

function createPool(options) {
  const pool = new Pool(options);
  // Without listeners, a dropped connection would crash the whole process.
  const logLostConnection = (err) => console.error(`Database connection lost: ${err.code || err.name}`);
  pool.on('error', logLostConnection);
  pool.on('connect', (client) => client.on('error', logLostConnection));

  const query = (sql, params) => run(pool, sql, params);
  return {
    query,
    execute: query,
    getConnection: async () => wrapClient(await pool.connect()),
    end: () => pool.end(),
  };
}

module.exports = { createPool, toPostgres };
