// Safety net for every UNIT test file: a unit test must never open a real database connection.
// Without it, a test that forgets to mock config/db would connect with the settings of server/.env.test, which names
// inventory_test. Here the PostgreSQL driver is replaced by a fake whose Pool refuses, so such a test fails at once
// with a clear message instead of reaching a database. A test file that mocks config/postgres itself (db.test.js)
// keeps its own mock, and the integration tests (tests/integration) are left alone because they need the real driver.
const testPath = expect.getState().testPath || '';

if (!/[\\/]tests[\\/]integration[\\/]/.test(testPath)) {
  jest.mock('pg', () => ({
    types: jest.requireActual('pg').types,
    Pool: function Pool() {
      throw new Error('Unit tests must not open a database connection. Mock src/config/db in this test.');
    },
  }));
}
