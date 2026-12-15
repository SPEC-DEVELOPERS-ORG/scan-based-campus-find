// env.test.js - tests for the helper that reads comma-separated lists.
import config, { parseList } from '../config/env.js';

describe('parseList', () => {
  it('splits, trims and removes empty items', () => {
    expect(parseList('a, b ,,c')).toEqual(['a', 'b', 'c']);
  });

  it('returns an empty array for empty or missing values', () => {
    expect(parseList('')).toEqual([]);
    expect(parseList(undefined)).toEqual([]);
  });
});

describe('config (test mode)', () => {
  it('works without a .env file and parses lists into arrays', () => {
    expect(config.isTest).toBe(true);
    expect(Array.isArray(config.corsOrigins)).toBe(true);
    expect(config.corsOrigins.length).toBeGreaterThan(0);
    expect(config.allowedEmailDomains.length).toBeGreaterThan(0);
  });

  it('is frozen so no file can change it by accident', () => {
    expect(Object.isFrozen(config)).toBe(true);
  });
});
