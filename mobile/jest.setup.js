/* global jest */

// expo-crypto makes ids with code that only exists on a phone. In tests, Node makes them instead.
jest.mock('expo-crypto', () => ({
  randomUUID: () => require('node:crypto').randomUUID(),
}));
