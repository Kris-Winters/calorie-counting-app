const MINUTES_IN_A_DAY = 24 * 60;

// A bedtime is a time of day, kept as the whole minutes after midnight: 23:00 is 1380.
export class SleepSchedule {
  private _bedtime: number | null;

  private constructor(bedtime: number | null) {
    this._bedtime = bedtime;
  }

  static withoutBedtime(): SleepSchedule {
    return new SleepSchedule(null);
  }

  static restore(bedtime: number | null): SleepSchedule {
    return new SleepSchedule(bedtime !== null && SleepSchedule.isTimeOfDay(bedtime) ? bedtime : null);
  }

  get bedtime(): number | null {
    return this._bedtime;
  }

  changeBedtime(bedtime: number): void {
    if (!SleepSchedule.isTimeOfDay(bedtime)) {
      throw new Error('A bedtime is a time of day, from 00:00 to 23:59.');
    }
    this._bedtime = bedtime;
  }

  removeBedtime(): void {
    this._bedtime = null;
  }

  private static isTimeOfDay(minutes: number): boolean {
    return Number.isInteger(minutes) && minutes >= 0 && minutes < MINUTES_IN_A_DAY;
  }
}
