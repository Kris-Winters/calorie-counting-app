import { MICRONUTRIENT_KEYS } from '@/domain/shared/Micronutrients';
import type { Nutrition } from '@/domain/shared/Nutrition';

export class GoalPeriod {
  private readonly _startsOn: Date;
  private _target: Nutrition | null;

  private constructor(startsOn: Date, target: Nutrition | null) {
    GoalPeriod.requireValidDate(startsOn);
    this._startsOn = GoalPeriod.dayOf(startsOn);
    this._target = target;
  }

  static start(today: Date, target: Nutrition | null): GoalPeriod {
    GoalPeriod.requireValidTarget(target);
    return new GoalPeriod(today, target);
  }

  static restore(startsOn: Date, target: Nutrition | null): GoalPeriod {
    const valid = target !== null && GoalPeriod.problemWith(target) === null;
    return new GoalPeriod(startsOn, valid ? target : null);
  }

  get startsOn(): Date {
    return new Date(this._startsOn.getTime());
  }

  get target(): Nutrition | null {
    return this._target;
  }

  changeTarget(target: Nutrition, today: Date): void {
    this.requireStartsOn(today);
    GoalPeriod.requireValidTarget(target);
    this._target = target;
  }

  removeTarget(today: Date): void {
    this.requireStartsOn(today);
    this._target = null;
  }

  private requireStartsOn(today: Date): void {
    GoalPeriod.requireValidDate(today);
    if (GoalPeriod.dayOf(today).getTime() !== this._startsOn.getTime()) {
      throw new Error('Only the goal that starts today can be changed.');
    }
  }

  private static dayOf(date: Date): Date {
    return new Date(date.getFullYear(), date.getMonth(), date.getDate());
  }

  private static requireValidDate(date: Date): void {
    if (Number.isNaN(date.getTime())) {
      throw new Error('The day a goal starts is not a valid date.');
    }
  }

  private static requireValidTarget(target: Nutrition | null): void {
    const problem = target === null ? null : GoalPeriod.problemWith(target);
    if (problem !== null) {
      throw new Error(problem);
    }
  }

  private static problemWith(target: Nutrition): string | null {
    if (target.calories <= 0) return 'A goal needs more than 0 kcal.';
    if (target.protein <= 0) return 'A goal needs more than 0 g of protein.';
    if (target.carbs <= 0) return 'A goal needs more than 0 g of carbs.';
    if (target.fat <= 0) return 'A goal needs more than 0 g of fat.';
    if (MICRONUTRIENT_KEYS.some((key) => target.micros[key] !== null)) {
      return 'A goal has no micronutrients.';
    }
    return null;
  }
}
