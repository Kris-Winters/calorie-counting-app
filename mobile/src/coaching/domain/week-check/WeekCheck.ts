import type { GoalProposal } from '@/coaching/domain/shared/GoalProposal';

import { WeekCheckStatus } from './WeekCheckStatus';

export class WeekCheck {
  private readonly _week: Date;
  private _halfLoggedDays: readonly Date[];
  private _expenditure: number | null;
  private _proposal: GoalProposal | null;
  private _status: WeekCheckStatus;

  private constructor(
    week: Date,
    halfLoggedDays: readonly Date[],
    expenditure: number | null,
    proposal: GoalProposal | null,
    status: WeekCheckStatus,
  ) {
    this._week = dayOf(week);
    this._halfLoggedDays = distinctDays(halfLoggedDays);
    this._expenditure = expenditure;
    this._proposal = proposal;
    this._status = status;
  }

  // A week check starts with the days that were under half of their goal ticked as half logged.
  static start(week: Date, halfLoggedDays: readonly Date[]): WeekCheck {
    if (Number.isNaN(week.getTime())) {
      throw new Error('The week of a week check is not a valid date.');
    }
    if (week.getDay() !== 1) {
      throw new Error('A week check starts on a Monday.');
    }
    WeekCheck.requireInWeek(dayOf(week), halfLoggedDays);
    return new WeekCheck(week, halfLoggedDays, null, null, WeekCheckStatus.SETTLING_DAYS);
  }

  static restore(
    week: Date,
    halfLoggedDays: readonly Date[],
    expenditure: number | null,
    proposal: GoalProposal | null,
    status: WeekCheckStatus,
  ): WeekCheck {
    return new WeekCheck(week, halfLoggedDays, expenditure, proposal, status);
  }

  get week(): Date {
    return new Date(this._week.getTime());
  }

  get halfLoggedDays(): readonly Date[] {
    return this._halfLoggedDays.map((day) => new Date(day.getTime()));
  }

  get expenditure(): number | null {
    return this._expenditure;
  }

  get proposal(): GoalProposal | null {
    return this._proposal;
  }

  get status(): WeekCheckStatus {
    return this._status;
  }

  settleDays(halfLoggedDays: readonly Date[], expenditure: number | null, proposal: GoalProposal): void {
    this.requireOpen();
    WeekCheck.requireInWeek(this._week, halfLoggedDays);
    if (expenditure !== null && !(Number.isInteger(expenditure) && expenditure > 0)) {
      throw new Error('An expenditure is a whole number of kcal, above 0.');
    }
    this._halfLoggedDays = distinctDays(halfLoggedDays);
    this._expenditure = expenditure;
    this._proposal = proposal;
    this._status = WeekCheckStatus.PROPOSED;
  }

  accept(): void {
    this.requireProposed();
    this._status = WeekCheckStatus.ACCEPTED;
  }

  decline(): void {
    this.requireProposed();
    this._status = WeekCheckStatus.DECLINED;
  }

  private requireOpen(): void {
    if (this._status === WeekCheckStatus.ACCEPTED || this._status === WeekCheckStatus.DECLINED) {
      throw new Error('This week check is answered already.');
    }
  }

  private requireProposed(): void {
    this.requireOpen();
    if (this._status !== WeekCheckStatus.PROPOSED) {
      throw new Error('Settle the days before you answer.');
    }
  }

  private static requireInWeek(week: Date, days: readonly Date[]): void {
    const first = week.getTime();
    const last = new Date(week.getFullYear(), week.getMonth(), week.getDate() + 6).getTime();
    for (const day of days) {
      const time = dayOf(day).getTime();
      if (Number.isNaN(time) || time < first || time > last) {
        throw new Error('A half-logged day lies in the week of its week check.');
      }
    }
  }
}

function dayOf(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function distinctDays(days: readonly Date[]): readonly Date[] {
  const times = [...new Set(days.map((day) => dayOf(day).getTime()))].sort((a, b) => a - b);
  return Object.freeze(times.map((time) => new Date(time)));
}
