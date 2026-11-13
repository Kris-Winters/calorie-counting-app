export class MealItemId {
  readonly value: string;

  constructor(value: string) {
    if (value.trim() === '') {
      throw new Error('An item id cannot be empty.');
    }
    this.value = value;
    Object.freeze(this);
  }
}
