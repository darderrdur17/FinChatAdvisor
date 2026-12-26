// axios 1.x ships ESM that CRA's Jest transform does not process; the helpers
// under test do not need a real HTTP client.
jest.mock('axios', () => ({
  create: () => ({
    interceptors: { request: { use: jest.fn() } },
    get: jest.fn(),
    post: jest.fn(),
    patch: jest.fn(),
    delete: jest.fn(),
  }),
}));

import { getDisplayName, getErrorMessage, getUserId } from './api';

describe('api helpers', () => {
  it('getErrorMessage prefers server details and falls back cleanly', () => {
    expect(
      getErrorMessage({
        response: { data: { error: 'Invalid input', details: '"message" is required' } },
      }),
    ).toBe('"message" is required');
    expect(getErrorMessage({ response: { data: { error: 'Budget not found' } } })).toBe(
      'Budget not found',
    );
    expect(getErrorMessage({ response: { data: 'Plain text error' } })).toBe('Plain text error');
    expect(getErrorMessage({ code: 'ECONNABORTED' })).toMatch(/timed out/);
    expect(getErrorMessage(new Error('Network Error'))).toMatch(/Cannot reach the server/);
    expect(getErrorMessage(null, 'Fallback')).toBe('Fallback');
  });

  it('creates and reuses a stable anonymous user id and display name', () => {
    const first = getUserId();
    expect(first).toBeTruthy();
    expect(getUserId()).toBe(first);

    const name = getDisplayName();
    expect(name).toMatch(/^[A-Z][a-z]+ [A-Z][a-z]+$/);
    expect(getDisplayName()).toBe(name);
  });
});
