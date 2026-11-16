import { DayIntake } from '@/coaching/domain/shared/DayIntake';
import { ExpenditureMeasurement } from '@/coaching/domain/shared/ExpenditureMeasurement';
import { WeightPoint } from '@/coaching/domain/shared/WeightPoint';

const fourteenDays = [
  new DayIntake(new Date(2026, 10, 2), 2300, null),
  new DayIntake(new Date(2026, 10, 3), 2500, null),
  new DayIntake(new Date(2026, 10, 4), 2400, null),
  new DayIntake(new Date(2026, 10, 5), 2400, null),
  new DayIntake(new Date(2026, 10, 6), 2400, null),
  new DayIntake(new Date(2026, 10, 9), 2400, null),
  new DayIntake(new Date(2026, 10, 10), 2400, null),
  new DayIntake(new Date(2026, 10, 11), 2400, null),
  new DayIntake(new Date(2026, 10, 12), 2400, null),
  new DayIntake(new Date(2026, 10, 13), 2400, null),
  new DayIntake(new Date(2026, 10, 16), 2400, null),
  new DayIntake(new Date(2026, 10, 17), 2400, null),
  new DayIntake(new Date(2026, 10, 18), 2400, null),
  new DayIntake(new Date(2026, 10, 19), 2400, null),
];

const sixWeighIns = [
  new WeightPoint(new Date(2026, 10, 2), 79.9),
  new WeightPoint(new Date(2026, 10, 6), 79.8),
  new WeightPoint(new Date(2026, 10, 10), 79.7),
  new WeightPoint(new Date(2026, 10, 14), 79.6),
  new WeightPoint(new Date(2026, 10, 18), 79.5),
  new WeightPoint(new Date(2026, 10, 22), 79.4),
];

describe('ExpenditureMeasurement', () => {
  it('measures what you ate plus what the trend lost, a day', () => {
    const measurement = new ExpenditureMeasurement(fourteenDays, sixWeighIns, 80.0);

    expect(measurement.measured()).toBe(2620);
  });

  it('starts the trend change at the first weigh-in when there was no trend before', () => {
    const measurement = new ExpenditureMeasurement(fourteenDays, sixWeighIns, null);

    expect(measurement.measured()).toBe(2583);
  });

  it('measures nothing with fewer than 14 counted days', () => {
    const measurement = new ExpenditureMeasurement(fourteenDays.slice(1), sixWeighIns, 80.0);

    expect(measurement.measured()).toBeNull();
  });

  it('measures nothing with fewer than 6 weigh-ins', () => {
    const measurement = new ExpenditureMeasurement(fourteenDays, sixWeighIns.slice(1), 80.0);

    expect(measurement.measured()).toBeNull();
  });

  it('moves the expenditure at most 150 kcal towards what it measured', () => {
    const measurement = new ExpenditureMeasurement(fourteenDays, sixWeighIns, 80.0);

    expect(measurement.adjust(2365)).toBe(2515);
  });

  it('moves the expenditure all the way when it is close', () => {
    const measurement = new ExpenditureMeasurement(fourteenDays, sixWeighIns, 80.0);

    expect(measurement.adjust(2515)).toBe(2620);
  });

  it('keeps the expenditure when nothing could be measured', () => {
    const measurement = new ExpenditureMeasurement(fourteenDays.slice(1), sixWeighIns, 80.0);

    expect(measurement.adjust(2365)).toBe(2365);
  });
});
