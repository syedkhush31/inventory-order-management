// Pool creation and transactions, with everything mocked: `config/postgres` and the config module are fakes,
// so no environment file is read and no connection is made.

jest.mock('../../src/config/postgres', () => ({ createPool: jest.fn() }));
jest.mock('../../src/config/env', () => ({
  assertDbConfig: jest.fn(),
  db: { host: 'db.example.test', port: 3307, name: 'fake_db', user: 'fake_user', password: 'fake-password-value', ssl: true },
}));

// A stand-in for the pool.
function makeFakePool() {
  return { end: jest.fn().mockResolvedValue(undefined), getConnection: jest.fn() };
}

let postgres;
let env;
let db;
let consoleError;

beforeEach(() => {
  jest.resetModules(); // db.js keeps the pool in a module variable, so each test needs a fresh copy
  postgres = require('../../src/config/postgres');
  env = require('../../src/config/env');
  postgres.createPool.mockImplementation(() => makeFakePool());
  db = require('../../src/config/db');
  consoleError = jest.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => {
  consoleError.mockRestore();
});

describe('lazy creation and reuse', () => {
  test('importing the module neither creates a pool nor validates configuration', () => {
    expect(postgres.createPool).not.toHaveBeenCalled();
    expect(env.assertDbConfig).not.toHaveBeenCalled();
  });

  test('the first getPool() validates the configuration and creates exactly one pool', () => {
    const pool = db.getPool();
    expect(env.assertDbConfig).toHaveBeenCalledTimes(1);
    expect(postgres.createPool).toHaveBeenCalledTimes(1);
    expect(pool).toBe(postgres.createPool.mock.results[0].value);
  });

  test('later calls reuse the same pool', () => {
    const first = db.getPool();
    const second = db.getPool();
    expect(second).toBe(first);
    expect(postgres.createPool).toHaveBeenCalledTimes(1);
  });

  test('a failed configuration check creates no pool and the next call tries again', () => {
    env.assertDbConfig.mockImplementationOnce(() => {
      throw new Error('Missing required environment variable(s): DB_HOST.');
    });
    expect(() => db.getPool()).toThrow(/Missing required environment variable/);
    expect(postgres.createPool).not.toHaveBeenCalled();
    expect(() => db.getPool()).not.toThrow();
    expect(postgres.createPool).toHaveBeenCalledTimes(1);
  });

  test('passes the configured connection settings to the pool', () => {
    db.getPool();
    expect(postgres.createPool).toHaveBeenCalledWith({
      host: 'db.example.test',
      port: 3307,
      database: 'fake_db',
      user: 'fake_user',
      password: 'fake-password-value',
      ssl: true,
      max: 10,
    });
  });
});

describe('shutdown and recreation', () => {
  test('closePool() ends the pool once, and a second call does nothing', async () => {
    const pool = db.getPool();
    await db.closePool();
    await db.closePool();
    expect(pool.end).toHaveBeenCalledTimes(1);
  });

  test('closePool() without a pool is a no-op', async () => {
    await expect(db.closePool()).resolves.toBeUndefined();
    expect(postgres.createPool).not.toHaveBeenCalled();
  });

  test('after shutdown getPool() builds a new pool', async () => {
    const first = db.getPool();
    await db.closePool();
    const second = db.getPool();

    expect(second).not.toBe(first);
    expect(postgres.createPool).toHaveBeenCalledTimes(2);
  });

  test('the old pool is not touched again after shutdown', async () => {
    const first = db.getPool();
    await db.closePool();
    db.getPool();
    expect(first.end).toHaveBeenCalledTimes(1);
  });
});

describe('withTransaction (unchanged behaviour, protected because this file was edited)', () => {
  function poolWithConnection() {
    const pool = db.getPool();
    const connection = {
      beginTransaction: jest.fn().mockResolvedValue(undefined),
      commit: jest.fn().mockResolvedValue(undefined),
      rollback: jest.fn().mockResolvedValue(undefined),
      release: jest.fn(),
    };
    pool.getConnection.mockResolvedValue(connection);
    return connection;
  }

  test('commits and releases on success, returning the callback result', async () => {
    const connection = poolWithConnection();
    const result = await db.withTransaction(async (conn) => {
      expect(conn).toBe(connection);
      return 42;
    });
    expect(result).toBe(42);
    expect(connection.beginTransaction).toHaveBeenCalledTimes(1);
    expect(connection.commit).toHaveBeenCalledTimes(1);
    expect(connection.rollback).not.toHaveBeenCalled();
    expect(connection.release).toHaveBeenCalledTimes(1);
  });

  test('rolls back, releases and rethrows the original error on failure', async () => {
    const connection = poolWithConnection();
    const failure = new Error('boom');
    await expect(
      db.withTransaction(async () => {
        throw failure;
      })
    ).rejects.toBe(failure);
    expect(connection.commit).not.toHaveBeenCalled();
    expect(connection.rollback).toHaveBeenCalledTimes(1);
    expect(connection.release).toHaveBeenCalledTimes(1);
  });
});
