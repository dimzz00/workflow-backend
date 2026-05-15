import { describe, it, expect } from 'vitest';
import { isTransientError, calculateBackoff } from '../../engine/types';

describe('isTransientError', () => {
  it('returns true for timeout errors', () => {
    expect(isTransientError(new Error('Request timed out'))).toBe(true);
    expect(isTransientError(new Error('timed out after 30000ms'))).toBe(true);
    expect(isTransientError(new Error('Timeout exceeded'))).toBe(true);
    expect(isTransientError(new Error('Gateway timeout'))).toBe(true);
  });

  it('returns true for connection errors', () => {
    expect(isTransientError(new Error('Connection refused'))).toBe(true);
    expect(isTransientError(new Error('ECONNREFUSED'))).toBe(true);
    expect(isTransientError(new Error('ECONNRESET'))).toBe(true);
    expect(isTransientError(new Error('socket hang up'))).toBe(true);
    expect(isTransientError(new Error('network error'))).toBe(true);
  });

  it('returns true for rate limit errors', () => {
    expect(isTransientError(new Error('rate limit exceeded'))).toBe(true);
    expect(isTransientError(new Error('Too many requests'))).toBe(true);
  });

  it('returns true for 5xx errors', () => {
    expect(isTransientError(new Error('500 Internal Server Error'))).toBe(true);
    expect(isTransientError(new Error('502 Bad Gateway'))).toBe(true);
    expect(isTransientError(new Error('503 Service Unavailable'))).toBe(true);
    expect(isTransientError(new Error('504 Gateway Timeout'))).toBe(true);
  });

  it('returns false for non-transient errors', () => {
    expect(isTransientError(new Error('Invalid input'))).toBe(false);
    expect(isTransientError(new Error('Not found'))).toBe(false);
    expect(isTransientError(new Error('Unauthorized'))).toBe(false);
    expect(isTransientError(new Error('Validation failed'))).toBe(false);
    expect(isTransientError(new Error('Step type not supported'))).toBe(false);
  });

  it('handles string errors', () => {
    expect(isTransientError('timeout')).toBe(true);
    expect(isTransientError('not found')).toBe(false);
  });

  it('handles non-Error throws', () => {
    expect(isTransientError('ECONNREFUSED')).toBe(true);
    expect(isTransientError(404)).toBe(false);
  });
});

describe('calculateBackoff', () => {
  it('returns base delay for first attempt', () => {
    const result = calculateBackoff(1, 1000);
    expect(result).toBeGreaterThanOrEqual(1000);
    expect(result).toBeLessThan(2000);
  });

  it('doubles delay for second attempt', () => {
    const result = calculateBackoff(2, 1000);
    expect(result).toBeGreaterThanOrEqual(2000);
    expect(result).toBeLessThan(3000);
  });

  it('quadruples delay for third attempt', () => {
    const result = calculateBackoff(3, 1000);
    expect(result).toBeGreaterThanOrEqual(4000);
    expect(result).toBeLessThan(5000);
  });

  it('caps at maxDelay', () => {
    const result = calculateBackoff(10, 1000, 5000);
    expect(result).toBeGreaterThanOrEqual(5000);
    expect(result).toBeLessThan(6000);
  });

  it('returns integer', () => {
    const result = calculateBackoff(1, 100);
    expect(Number.isInteger(result)).toBe(true);
  });

  it('uses default maxDelay of 60s', () => {
    const result = calculateBackoff(10, 10000);
    expect(result).toBeGreaterThanOrEqual(60000);
    expect(result).toBeLessThan(70000);
  });
});
