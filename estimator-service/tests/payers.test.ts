import { describe, expect, it } from 'vitest';
import { isAllowedPayer } from '../src/config/payers.js';

describe('isAllowedPayer', () => {
  it('accepts BCBSFL PPO', () => {
    expect(isAllowedPayer('BCBSFL', 'PPO')).toBe(true);
  });

  it('accepts BCBSFL HMO', () => {
    expect(isAllowedPayer('BCBSFL', 'HMO')).toBe(true);
  });

  it('is case-insensitive on payerId', () => {
    expect(isAllowedPayer('bcbsfl', 'PPO')).toBe(true);
  });

  it('rejects non-allowlisted payers', () => {
    expect(isAllowedPayer('AETNA', 'PPO')).toBe(false);
    expect(isAllowedPayer('UHC', 'HMO')).toBe(false);
  });
});
