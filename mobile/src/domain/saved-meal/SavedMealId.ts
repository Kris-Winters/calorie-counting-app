export class SavedMealId {
  readonly value: string;

  constructor(value: string) {
    if (value.trim() === '') {
      throw new Error('A saved meal id cannot be empty.');
    }
    this.value = value;
    Object.freeze(this);
  }
}
