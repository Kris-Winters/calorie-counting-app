import { addUpMicros, Micronutrients, multiplyMicros } from '@/domain/shared/Micronutrients';

describe('Micronutrients', () => {
  it('cannot have a negative amount', () => {
    expect(() => new Micronutrients({ iron: -0.2 })).toThrow('A micronutrient cannot be negative.');
  });

  it('cannot have an amount that is not a number', () => {
    expect(() => new Micronutrients({ zinc: Number.NaN })).toThrow(
      'A micronutrient must be a number or empty.',
    );
  });

  it('leaves an amount that is not given empty', () => {
    const micros = new Micronutrients({ fibre: 4.4 });

    expect(micros.zinc).toBeNull();
  });

  it('keeps an amount of 0 as 0, not as empty', () => {
    const micros = new Micronutrients({ caffeine: 0 });

    expect(micros.caffeine).toBe(0);
  });
});

describe('multiplyMicros', () => {
  it('multiplies each known amount by the portion', () => {
    const micros = new Micronutrients({ caffeine: 80, fibre: 11, salt: 0.1 });

    expect(multiplyMicros(micros, 0.5)).toEqual(new Micronutrients({ caffeine: 40, fibre: 5.5, salt: 0.05 }));
  });

  it('leaves an empty amount empty', () => {
    const micros = new Micronutrients({ vitaminD: null });

    expect(multiplyMicros(micros, 2).vitaminD).toBeNull();
  });

  it('keeps 0 at 0', () => {
    const micros = new Micronutrients({ vitaminC: 0 });

    expect(multiplyMicros(micros, 1.5).vitaminC).toBe(0);
  });
});

describe('addUpMicros', () => {
  it('adds up the known amounts', () => {
    const list = [new Micronutrients({ potassium: 195 }), new Micronutrients({ potassium: 330 })];

    expect(addUpMicros(list).potassium).toBe(525);
  });

  it('skips an empty amount in the sum', () => {
    const list = [new Micronutrients({ iron: 2 }), new Micronutrients({ iron: null })];

    expect(addUpMicros(list).iron).toBe(2);
  });

  it('is empty when no amount is known', () => {
    const list = [new Micronutrients(), new Micronutrients()];

    expect(addUpMicros(list).zinc).toBeNull();
  });

  it('counts a known 0, so the sum is 0 and not empty', () => {
    const list = [new Micronutrients({ caffeine: 0 }), new Micronutrients()];

    expect(addUpMicros(list).caffeine).toBe(0);
  });

  it('is empty for an empty list', () => {
    expect(addUpMicros([]).sugar).toBeNull();
  });
});
