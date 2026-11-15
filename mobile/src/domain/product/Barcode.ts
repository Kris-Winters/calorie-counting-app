export class Barcode {
  readonly value: string;

  constructor(value: string) {
    const trimmed = value.trim();
    if (!/^\d{8,14}$/.test(trimmed)) {
      throw new Error('A barcode is 8 to 14 digits.');
    }
    this.value = trimmed;
    Object.freeze(this);
  }
}
