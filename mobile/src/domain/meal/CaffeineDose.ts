export class CaffeineDose {
  private readonly _takenAt: Date;
  readonly amount: number;

  constructor(takenAt: Date, amount: number) {
    if (Number.isNaN(takenAt.getTime())) {
      throw new Error('The moment of a caffeine dose is not a valid date.');
    }
    if (!Number.isFinite(amount) || amount <= 0) {
      throw new Error('A caffeine dose needs more than 0 mg.');
    }
    this._takenAt = new Date(takenAt.getTime());
    this.amount = amount;
    Object.freeze(this);
  }

  get takenAt(): Date {
    return new Date(this._takenAt.getTime());
  }
}
