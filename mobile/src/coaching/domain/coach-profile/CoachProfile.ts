import { GoalProposal } from '@/coaching/domain/shared/GoalProposal';

import { ActivityLevel } from './ActivityLevel';
import { Aim } from './Aim';
import { DietStyle } from './DietStyle';
import { ProteinLevel } from './ProteinLevel';
import { Sex } from './Sex';

const KCAL_PER_KG = 7700;
const DAYS_IN_A_WEEK = 7;
const LEAST_GRAMS_OF_THE_REST = 20;
const KCAL_PER_GRAM = { protein: 4, carbs: 4, fat: 9 } as const;

const ACTIVITY_FACTOR: Record<ActivityLevel, number> = {
  [ActivityLevel.SEDENTARY]: 1.2,
  [ActivityLevel.LIGHTLY_ACTIVE]: 1.375,
  [ActivityLevel.ACTIVE]: 1.55,
  [ActivityLevel.VERY_ACTIVE]: 1.725,
};

const FLOOR: Record<Sex, number> = { [Sex.MALE]: 0.6, [Sex.FEMALE]: 0.7 };

const PROTEIN_PER_KG: Record<ProteinLevel, { losing: number; otherwise: number }> = {
  [ProteinLevel.LOWER]: { losing: 1.6, otherwise: 1.2 },
  [ProteinLevel.OPTIMAL]: { losing: 2.0, otherwise: 1.6 },
  [ProteinLevel.HIGHER]: { losing: 2.4, otherwise: 2.2 },
};

// A pace is kept in steps of 0.05 kg, so it is counted here in twentieths of a kg.
const PACE_STEPS = 20;
const PACE_RANGE: Record<Aim.LOSE | Aim.GAIN, { least: number; most: number }> = {
  [Aim.LOSE]: { least: 2, most: 20 },
  [Aim.GAIN]: { least: 1, most: 10 },
};

export class CoachProfile {
  private _sex: Sex;
  private _birthDate: Date;
  private _height: number;
  private _activityLevel: ActivityLevel;
  private _aim: Aim;
  private _pace: number | null;
  private _proteinLevel: ProteinLevel;
  private _dietStyle: DietStyle;
  private _isOn: boolean;
  private readonly _setUpOn: Date;

  private constructor(
    sex: Sex,
    birthDate: Date,
    height: number,
    activityLevel: ActivityLevel,
    aim: Aim,
    pace: number | null,
    proteinLevel: ProteinLevel,
    dietStyle: DietStyle,
    isOn: boolean,
    setUpOn: Date,
  ) {
    this._sex = sex;
    this._birthDate = dayOf(birthDate);
    this._height = height;
    this._activityLevel = activityLevel;
    this._aim = aim;
    this._pace = pace;
    this._proteinLevel = proteinLevel;
    this._dietStyle = dietStyle;
    this._isOn = isOn;
    this._setUpOn = dayOf(setUpOn);
  }

  // The floor of invariant 4 needs the expenditure of that moment; the service checks it with changeAim.
  static setUp(
    sex: Sex,
    birthDate: Date,
    height: number,
    activityLevel: ActivityLevel,
    aim: Aim,
    pace: number | null,
    proteinLevel: ProteinLevel,
    dietStyle: DietStyle,
    today: Date,
  ): CoachProfile {
    requireValidDate(today, 'The day of the set-up is not a valid date.');
    CoachProfile.requireValidBody(birthDate, height, today);
    const kept = CoachProfile.keptPace(aim, pace);
    return new CoachProfile(sex, birthDate, height, activityLevel, aim, kept, proteinLevel, dietStyle, true, today);
  }

  static restore(
    sex: Sex,
    birthDate: Date,
    height: number,
    activityLevel: ActivityLevel,
    aim: Aim,
    pace: number | null,
    proteinLevel: ProteinLevel,
    dietStyle: DietStyle,
    isOn: boolean,
    setUpOn: Date,
  ): CoachProfile {
    return new CoachProfile(sex, birthDate, height, activityLevel, aim, pace, proteinLevel, dietStyle, isOn, setUpOn);
  }

  get sex(): Sex {
    return this._sex;
  }

  get birthDate(): Date {
    return new Date(this._birthDate.getTime());
  }

  get height(): number {
    return this._height;
  }

  get activityLevel(): ActivityLevel {
    return this._activityLevel;
  }

  get aim(): Aim {
    return this._aim;
  }

  get pace(): number | null {
    return this._pace;
  }

  get proteinLevel(): ProteinLevel {
    return this._proteinLevel;
  }

  get dietStyle(): DietStyle {
    return this._dietStyle;
  }

  get isOn(): boolean {
    return this._isOn;
  }

  get setUpOn(): Date {
    return new Date(this._setUpOn.getTime());
  }

  changeBody(sex: Sex, birthDate: Date, height: number): void {
    CoachProfile.requireValidBody(birthDate, height, new Date());
    this._sex = sex;
    this._birthDate = dayOf(birthDate);
    this._height = height;
  }

  changeActivityLevel(activityLevel: ActivityLevel): void {
    this._activityLevel = activityLevel;
  }

  changeAim(aim: Aim, pace: number | null, expenditure: number): void {
    const kept = CoachProfile.keptPace(aim, pace);
    if (aim === Aim.LOSE && kept !== null) {
      const fastest = this.fastestPaceFor(aim, expenditure);
      if (fastest === null || kept > fastest) {
        throw new Error('This pace is too fast: it would leave you too little to eat.');
      }
    }
    this._aim = aim;
    this._pace = kept;
  }

  changeProteinLevel(proteinLevel: ProteinLevel): void {
    this._proteinLevel = proteinLevel;
  }

  changeDietStyle(dietStyle: DietStyle): void {
    this._dietStyle = dietStyle;
  }

  turnOn(): void {
    this._isOn = true;
  }

  turnOff(): void {
    this._isOn = false;
  }

  // Mifflin-St Jeor times the factor of the activity level, with the weight trend of today.
  estimateExpenditure(weight: number, today: Date): number {
    requireValidDate(today, 'The day to estimate on is not a valid date.');
    if (!(weight > 0)) {
      throw new Error('A weight is above 0 kg.');
    }
    const age = wholeYears(this._birthDate, today);
    const base = 10 * weight + 6.25 * this._height - 5 * age + (this._sex === Sex.MALE ? 5 : -161);
    return Math.round(base * ACTIVITY_FACTOR[this._activityLevel]);
  }

  propose(expenditure: number, weight: number): GoalProposal {
    const calories = this.caloriesFor(this._aim, this._pace, expenditure);
    const losing = this._aim === Aim.LOSE;
    const perKg = PROTEIN_PER_KG[this._proteinLevel];
    let protein = (losing ? perKg.losing : perKg.otherwise) * weight;
    let carbs: number;
    let fat: number;

    const style = this._dietStyle;
    if (style === DietStyle.BALANCED || style === DietStyle.LOW_FAT) {
      fat = ((style === DietStyle.BALANCED ? 0.3 : 0.2) * calories) / KCAL_PER_GRAM.fat;
      carbs = (calories - protein * KCAL_PER_GRAM.protein - fat * KCAL_PER_GRAM.fat) / KCAL_PER_GRAM.carbs;
      if (carbs < LEAST_GRAMS_OF_THE_REST) {
        carbs = LEAST_GRAMS_OF_THE_REST;
        protein = (calories - fat * KCAL_PER_GRAM.fat - carbs * KCAL_PER_GRAM.carbs) / KCAL_PER_GRAM.protein;
      }
    } else {
      carbs = style === DietStyle.LOW_CARB ? 100 : 30;
      fat = (calories - protein * KCAL_PER_GRAM.protein - carbs * KCAL_PER_GRAM.carbs) / KCAL_PER_GRAM.fat;
      if (fat < LEAST_GRAMS_OF_THE_REST) {
        fat = LEAST_GRAMS_OF_THE_REST;
        protein = (calories - carbs * KCAL_PER_GRAM.carbs - fat * KCAL_PER_GRAM.fat) / KCAL_PER_GRAM.protein;
      }
    }
    return new GoalProposal(calories, Math.round(protein), Math.round(carbs), Math.round(fat));
  }

  fastestPace(expenditure: number): number | null {
    return this.fastestPaceFor(this._aim, expenditure);
  }

  private fastestPaceFor(aim: Aim, expenditure: number): number | null {
    if (aim === Aim.MAINTAIN) return null;
    const range = PACE_RANGE[aim];
    if (aim === Aim.GAIN) return range.most / PACE_STEPS;
    // A step of 0.05 kg a week is 0.05 × 7 700 / 7 = 55 kcal a day.
    const kcalPerStep = KCAL_PER_KG / PACE_STEPS / DAYS_IN_A_WEEK;
    const room = expenditure - this.floor(expenditure);
    const steps = Math.min(range.most, Math.floor(room / kcalPerStep + 1e-9));
    return steps < range.least ? null : steps / PACE_STEPS;
  }

  private caloriesFor(aim: Aim, pace: number | null, expenditure: number): number {
    if (aim === Aim.MAINTAIN || pace === null) return Math.round(expenditure);
    const change = (pace * KCAL_PER_KG) / DAYS_IN_A_WEEK;
    if (aim === Aim.GAIN) return Math.round(expenditure + change);
    return Math.max(Math.round(expenditure - change), Math.ceil(this.floor(expenditure)));
  }

  private floor(expenditure: number): number {
    return FLOOR[this._sex] * expenditure;
  }

  private static keptPace(aim: Aim, pace: number | null): number | null {
    if (aim === Aim.MAINTAIN) {
      if (pace !== null) throw new Error('When maintaining there is no pace.');
      return null;
    }
    const range = PACE_RANGE[aim];
    const outOfRange =
      aim === Aim.LOSE ? 'When losing, the pace is 0.1 to 1.0 kg a week.' : 'When gaining, the pace is 0.05 to 0.5 kg a week.';
    if (pace === null || !Number.isFinite(pace)) throw new Error(outOfRange);
    const steps = pace * PACE_STEPS;
    if (Math.abs(steps - Math.round(steps)) > 1e-6) {
      throw new Error('A pace goes in steps of 0.05 kg a week.');
    }
    const whole = Math.round(steps);
    if (whole < range.least || whole > range.most) throw new Error(outOfRange);
    return whole / PACE_STEPS;
  }

  private static requireValidBody(birthDate: Date, height: number, today: Date): void {
    requireValidDate(birthDate, 'The date of birth is not a valid date.');
    if (dayOf(birthDate).getTime() >= dayOf(today).getTime()) {
      throw new Error('The date of birth lies before today.');
    }
    if (!Number.isInteger(height) || height <= 0) {
      throw new Error('The height is a whole number of cm, above 0.');
    }
  }
}

function dayOf(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function requireValidDate(date: Date, message: string): void {
  if (Number.isNaN(date.getTime())) {
    throw new Error(message);
  }
}

function wholeYears(birthDate: Date, today: Date): number {
  const years = today.getFullYear() - birthDate.getFullYear();
  const hadBirthday =
    today.getMonth() > birthDate.getMonth() ||
    (today.getMonth() === birthDate.getMonth() && today.getDate() >= birthDate.getDate());
  return hadBirthday ? years : years - 1;
}
