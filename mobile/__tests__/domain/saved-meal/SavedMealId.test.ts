import { SavedMealId } from '@/domain/saved-meal/SavedMealId';

describe('SavedMealId', () => {
  it('cannot be empty', () => {
    expect(() => new SavedMealId('   ')).toThrow('A saved meal id cannot be empty.');
  });
});
