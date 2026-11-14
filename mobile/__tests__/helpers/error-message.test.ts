import { errorMessage } from '@/helpers/error-message';

describe('errorMessage', () => {
  it('gives the message of an error', () => {
    const error = new Error('A meal needs at least one item.');

    expect(errorMessage(error)).toBe('A meal needs at least one item.');
  });
});
