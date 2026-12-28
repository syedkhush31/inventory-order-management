// db-check's comparison logic and the audit_log / app_settings part of schema.sql. Pure functions and text files: no database is touched.
const fs = require('fs');
const path = require('path');
const { BASE_TABLES, MIGRATIONS, evaluateSchema } = require('../../scripts/dbCheckModel');

const databaseDir = path.join(__dirname, '..', '..', 'database');
const schemaSql = fs.readFileSync(path.join(databaseDir, 'schema.sql'), 'utf8');

// A schema that has everything every migration expects. Tests remove pieces from it.
function fullSchema() {
  const schema = {
    tables: new Set(BASE_TABLES),
    columns: new Set(),
    indexes: new Set(),
    foreignKeys: new Map(),
  };
  for (const migration of MIGRATIONS) {
    for (const piece of migration.pieces) {
      if (piece.ownsTable) schema.tables.add(piece.table);
      piece.columns.forEach((c) => schema.columns.add(`${piece.table}.${c}`));
      piece.indexes.forEach((i) => schema.indexes.add(`${piece.table}.${i}`));
      piece.foreignKeys.forEach((k) => schema.foreignKeys.set(`${piece.table}.${k.name}`, k.references));
    }
  }
  return schema;
}

const stateOf = (schema, id) => evaluateSchema(schema).migrations.find((m) => m.id === id);
const pieceOf = (migration, name) => migration.pieces.find((p) => p.name === name);

function dropTable(schema, table) {
  schema.tables.delete(table);
  for (const set of [schema.columns, schema.indexes]) {
    for (const key of [...set]) if (key.startsWith(`${table}.`)) set.delete(key);
  }
  for (const key of [...schema.foreignKeys.keys()]) if (key.startsWith(`${table}.`)) schema.foreignKeys.delete(key);
}

function dropAdminColumns(schema) {
  schema.columns.delete('admins.display_name');
  schema.columns.delete('admins.token_version');
}

describe('db-check: migration state', () => {
  test('a database with everything is fully applied and lists no missing base tables', () => {
    const result = evaluateSchema(fullSchema());
    expect(result.missingBaseTables).toEqual([]);
    expect(result.migrations.map((m) => [m.id, m.state])).toEqual([
      ['002', 'applied'],
      ['003', 'applied'],
    ]);
  });

  test('a database from before migration 003 is "not-applied", every 003 item missing', () => {
    const schema = fullSchema();
    dropTable(schema, 'audit_log');
    dropTable(schema, 'app_settings');
    dropAdminColumns(schema);
    const m003 = stateOf(schema, '003');
    expect(m003.state).toBe('not-applied');
    expect(m003.pieces.every((p) => p.state === 'missing')).toBe(true);
    expect(stateOf(schema, '002').state).toBe('applied');
  });

  test('audit_log created but app_settings and the admins columns missing is PARTIAL', () => {
    const schema = fullSchema();
    dropTable(schema, 'app_settings');
    dropAdminColumns(schema);
    const m003 = stateOf(schema, '003');
    expect(m003.state).toBe('partial');
    expect(pieceOf(m003, 'audit_log').state).toBe('present');
    expect(pieceOf(m003, 'app_settings').state).toBe('missing');
    expect(pieceOf(m003, 'admins columns').state).toBe('missing');
  });

  test('both tables created but the admins columns missing is PARTIAL', () => {
    const schema = fullSchema();
    dropAdminColumns(schema);
    const m003 = stateOf(schema, '003');
    expect(m003.state).toBe('partial');
    expect(pieceOf(m003, 'admins columns').state).toBe('missing');
    expect(pieceOf(m003, 'audit_log').state).toBe('present');
  });

  test('only one admins column present makes that piece incomplete and the migration PARTIAL', () => {
    const schema = fullSchema();
    schema.columns.delete('admins.token_version');
    dropTable(schema, 'audit_log');
    dropTable(schema, 'app_settings');
    const m003 = stateOf(schema, '003');
    expect(pieceOf(m003, 'admins columns').state).toBe('incomplete');
    expect(m003.state).toBe('partial');
  });

  test('a table that exists but lacks an index, a column or its foreign key is incomplete', () => {
    for (const remove of [
      (s) => s.indexes.delete('audit_log.idx_audit_log_occurred'),
      (s) => s.columns.delete('audit_log.details'),
      (s) => s.foreignKeys.delete('audit_log.fk_audit_log_admin'),
    ]) {
      const schema = fullSchema();
      remove(schema);
      const m003 = stateOf(schema, '003');
      expect(pieceOf(m003, 'audit_log').state).toBe('incomplete');
      expect(m003.state).toBe('partial');
    }
  });

  test('a foreign key that points at the wrong table does not count', () => {
    const schema = fullSchema();
    schema.foreignKeys.set('audit_log.fk_audit_log_admin', 'products');
    expect(pieceOf(stateOf(schema, '003'), 'audit_log').state).toBe('incomplete');
  });

  test('migration 002 missing its columns is "not-applied" and does not affect 003', () => {
    const schema = fullSchema();
    schema.columns.delete('stock_adjustments.order_id');
    schema.columns.delete('stock_adjustments.movement_type');
    schema.indexes.delete('stock_adjustments.uq_stock_adjustments_order_product_type');
    schema.foreignKeys.delete('stock_adjustments.fk_stock_adjustments_order');
    expect(stateOf(schema, '002').state).toBe('not-applied');
    expect(stateOf(schema, '003').state).toBe('applied');
  });

  test('missing original tables are listed by name', () => {
    const schema = fullSchema();
    schema.tables.delete('orders');
    expect(evaluateSchema(schema).missingBaseTables).toEqual(['orders']);
  });

  test('every item is reported separately, each with a label', () => {
    const m003 = stateOf(fullSchema(), '003');
    const labels = m003.pieces.flatMap((p) => p.items.map((i) => i.label));
    expect(labels).toContain('table audit_log');
    expect(labels).toContain('column audit_log.admin_id');
    expect(labels).toContain('index audit_log.idx_audit_log_occurred');
    expect(labels).toContain('foreign key app_settings.fk_app_settings_admin -> admins');
    expect(labels).toContain('column admins.token_version');
    expect(new Set(labels).size).toBe(labels.length);
  });
});

describe('schema.sql', () => {
  const tableDefinition = (name) => new RegExp(`CREATE TABLE ${name} \\([\\s\\S]*?\\n\\);`).exec(schemaSql)[0];

  test('creates every table, column, index and foreign key that db-check looks for', () => {
    for (const table of BASE_TABLES) expect(tableDefinition(table)).toBeTruthy();
    for (const piece of MIGRATIONS.flatMap((m) => m.pieces)) {
      const definition = tableDefinition(piece.table);
      for (const column of piece.columns) expect(definition).toMatch(new RegExp(`\\n\\s+${column}\\s`));
      for (const index of piece.indexes) expect(schemaSql).toMatch(new RegExp(`(INDEX|CONSTRAINT) ${index} `));
      for (const key of piece.foreignKeys) {
        expect(definition).toMatch(new RegExp(`${key.name} FOREIGN KEY \\(\\w+\\) REFERENCES ${key.references} `));
      }
    }
  });

  test('has no DROP, TRUNCATE or DELETE statement', () => {
    const code = schemaSql.replace(/--.*/g, '').replace(/ON DELETE RESTRICT/g, '');
    expect(code).not.toMatch(/\b(DROP|TRUNCATE|DELETE)\b/i);
  });

  test('audit_log keeps its admin foreign key as RESTRICT and has no column meant for secrets or contact details', () => {
    const definition = tableDefinition('audit_log');
    expect(definition.replace(/\s+/g, ' ')).toContain(
      'fk_audit_log_admin FOREIGN KEY (admin_id) REFERENCES admins (id) ON DELETE RESTRICT ON UPDATE RESTRICT'
    );
    const columnNames = [...definition.matchAll(/\n  ([a-z_]+)\s/g)].map((m) => m[1]);
    expect(columnNames).toEqual(['id', 'occurred_at', 'admin_id', 'event_type', 'entity_type', 'entity_id', 'details']);
    expect(columnNames.join(' ')).not.toMatch(/password|hash|token|secret|phone|email|address/i);
  });
});
