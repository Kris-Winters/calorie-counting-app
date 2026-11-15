import { CaffeineDose } from '@/domain/meal/CaffeineDose';

describe('CaffeineDose', () => {
  it('needs more than 0 mg', () => {
    const takenAt = new Date(2026, 10, 14, 8, 0);

    expect(() => new CaffeineDose(takenAt, 0)).toThrow('A caffeine dose needs more than 0 mg.');
  });

  it('needs a valid moment', () => {
    const takenAt = new Date(Number.NaN);

    expect(() => new CaffeineDose(takenAt, 95)).toThrow('The moment of a caffeine dose is not a valid date.');
  });

  it('keeps its moment when the date it was made from changes later', () => {
    const takenAt = new Date(2026, 10, 14, 8, 0);
    const dose = new CaffeineDose(takenAt, 95);

    takenAt.setHours(9);

    expect(dose.takenAt).toEqual(new Date(2026, 10, 14, 8, 0));
  });
});
