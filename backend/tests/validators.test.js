const test = require('node:test');
const assert = require('node:assert/strict');

const {
  normalizeBudgetMonth,
  isValidDateString,
  parsePositiveInt,
} = require('../utils/validators');
const authenticateToken = require('../middleware/authMiddleware');

test('normalizeBudgetMonth normalizes YYYY-MM and YYYY-MM-DD to YYYY-MM-01', () => {
  assert.equal(normalizeBudgetMonth('2026-12'), '2026-12-01');
  assert.equal(normalizeBudgetMonth('2026-01-15'), '2026-01-01');
  assert.equal(normalizeBudgetMonth('2026-13'), null);
  assert.equal(normalizeBudgetMonth('invalid'), null);
  assert.equal(normalizeBudgetMonth(''), null);
});

test('isValidDateString validates real calendar dates', () => {
  assert.equal(isValidDateString('2026-12-02'), true);
  assert.equal(isValidDateString('2024-02-29'), true); // leap year
  assert.equal(isValidDateString('2025-02-29'), false); // non-leap year
  assert.equal(isValidDateString('2026-04-31'), false); // April has 30 days
  assert.equal(isValidDateString('02-12-2026'), false);
});

test('parsePositiveInt parses only positive integers', () => {
  assert.equal(parsePositiveInt('5'), 5);
  assert.equal(parsePositiveInt(42), 42);
  assert.equal(parsePositiveInt('0'), null);
  assert.equal(parsePositiveInt('-3'), null);
  assert.equal(parsePositiveInt('3.14'), null);
  assert.equal(parsePositiveInt('abc'), null);
});

test('authenticateToken rejects missing Authorization header with 401', () => {
  const req = { headers: {} };
  let statusCode = null;
  let body = null;
  const res = {
    status(code) {
      statusCode = code;
      return this;
    },
    json(payload) {
      body = payload;
      return this;
    },
  };
  let nextCalled = false;

  authenticateToken(req, res, () => {
    nextCalled = true;
  });

  assert.equal(nextCalled, false);
  assert.equal(statusCode, 401);
  assert.equal(body.success, false);
});
