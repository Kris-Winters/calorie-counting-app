import { CaffeineDose } from './CaffeineDose';
import type { Meal } from './Meal';

const HALF_LIFE_IN_MS = 5 * 60 * 60 * 1000;

export class CaffeineCurve {
  readonly doses: readonly CaffeineDose[];

  constructor(doses: readonly CaffeineDose[]) {
    this.doses = Object.freeze([...doses].sort((a, b) => a.takenAt.getTime() - b.takenAt.getTime()));
    Object.freeze(this);
  }

  static fromMeals(meals: readonly Meal[]): CaffeineCurve {
    const doses: CaffeineDose[] = [];
    for (const meal of meals) {
      const caffeine = meal.total().micros.caffeine;
      if (caffeine !== null && caffeine > 0) {
        doses.push(new CaffeineDose(meal.eatenAt, caffeine));
      }
    }
    return new CaffeineCurve(doses);
  }

  levelAt(moment: Date): number {
    const at = moment.getTime();
    if (Number.isNaN(at)) {
      throw new Error('The moment to read the caffeine at is not a valid date.');
    }
    let level = 0;
    for (const dose of this.doses) {
      const since = at - dose.takenAt.getTime();
      if (since >= 0) {
        level += dose.amount * Math.pow(0.5, since / HALF_LIFE_IN_MS);
      }
    }
    return level;
  }
}
