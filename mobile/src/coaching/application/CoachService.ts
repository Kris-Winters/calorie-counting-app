import type { ActivityLevel } from '@/coaching/domain/coach-profile/ActivityLevel';
import type { Aim } from '@/coaching/domain/coach-profile/Aim';
import { CoachProfile } from '@/coaching/domain/coach-profile/CoachProfile';
import type { CoachProfileRepository } from '@/coaching/domain/coach-profile/CoachProfileRepository';
import type { DietStyle } from '@/coaching/domain/coach-profile/DietStyle';
import type { ProteinLevel } from '@/coaching/domain/coach-profile/ProteinLevel';
import type { Sex } from '@/coaching/domain/coach-profile/Sex';
import { CoachPreview } from '@/coaching/domain/shared/CoachPreview';
import type { DayIntake } from '@/coaching/domain/shared/DayIntake';
import type { Diary } from '@/coaching/domain/shared/Diary';
import { ExpenditureMeasurement } from '@/coaching/domain/shared/ExpenditureMeasurement';
import type { GoalProposal } from '@/coaching/domain/shared/GoalProposal';
import { WeekCheck } from '@/coaching/domain/week-check/WeekCheck';
import type { WeekCheckRepository } from '@/coaching/domain/week-check/WeekCheckRepository';
import { WeekCheckStatus } from '@/coaching/domain/week-check/WeekCheckStatus';

export class CoachService {
  private readonly profiles: CoachProfileRepository;
  private readonly weekChecks: WeekCheckRepository;
  private readonly diary: Diary;

  constructor(profiles: CoachProfileRepository, weekChecks: WeekCheckRepository, diary: Diary) {
    this.profiles = profiles;
    this.weekChecks = weekChecks;
    this.diary = diary;
  }

  // The weight is only used, and logged, when the diary has no weight yet.
  async setUp(
    sex: Sex,
    birthDate: Date,
    height: number,
    activityLevel: ActivityLevel,
    aim: Aim,
    pace: number | null,
    proteinLevel: ProteinLevel,
    dietStyle: DietStyle,
    weight: number | null,
  ): Promise<GoalProposal> {
    const today = new Date();
    if ((await this.profiles.find()) !== null) {
      throw new Error('The coach is set up already.');
    }
    const profile = CoachProfile.setUp(sex, birthDate, height, activityLevel, aim, pace, proteinLevel, dietStyle, today);
    const trend = await this.diary.trendOn(today);
    const bodyWeight = trend ?? CoachService.typedWeight(weight);
    const expenditure = await this.currentExpenditure(profile, bodyWeight, today);
    profile.changeAim(aim, pace, expenditure);
    if (trend === null) {
      await this.diary.logWeight(bodyWeight);
    }
    await this.profiles.save(profile);
    return profile.propose(expenditure, (await this.diary.trendOn(today)) ?? bodyWeight);
  }

  async changeBody(sex: Sex, birthDate: Date, height: number): Promise<GoalProposal> {
    return this.change((profile) => profile.changeBody(sex, birthDate, height));
  }

  async changeActivityLevel(activityLevel: ActivityLevel): Promise<GoalProposal> {
    return this.change((profile) => profile.changeActivityLevel(activityLevel));
  }

  async changeAim(aim: Aim, pace: number | null): Promise<GoalProposal> {
    return this.change((profile, expenditure) => profile.changeAim(aim, pace, expenditure));
  }

  async changeProteinLevel(proteinLevel: ProteinLevel): Promise<GoalProposal> {
    return this.change((profile) => profile.changeProteinLevel(proteinLevel));
  }

  async changeDietStyle(dietStyle: DietStyle): Promise<GoalProposal> {
    return this.change((profile) => profile.changeDietStyle(dietStyle));
  }

  async acceptProposal(proposal: GoalProposal): Promise<void> {
    await this.diary.setGoal(proposal);
  }

  async turnOn(): Promise<void> {
    const profile = await this.requireProfile();
    profile.turnOn();
    await this.profiles.save(profile);
  }

  async turnOff(): Promise<void> {
    const profile = await this.requireProfile();
    profile.turnOff();
    await this.profiles.save(profile);
  }

  // The week check of the last finished week, made the first time the app opens in a new week.
  async startWeekCheck(): Promise<WeekCheck | null> {
    const profile = await this.profiles.find();
    if (profile === null || !profile.isOn) return null;
    const week = addDays(mondayOf(new Date()), -7);
    if (week.getTime() < mondayOf(profile.setUpOn).getTime()) return null;
    let check = await this.weekChecks.findByWeek(week);
    if (check === null) {
      const days = await this.diary.daysBetween(week, addDays(week, 6));
      check = WeekCheck.start(
        week,
        days.filter((day) => day.underHalfOfGoal()).map((day) => day.day),
      );
      await this.weekChecks.save(check);
    }
    const open = check.status === WeekCheckStatus.SETTLING_DAYS || check.status === WeekCheckStatus.PROPOSED;
    return open ? check : null;
  }

  async settleDays(week: Date, halfLoggedDays: readonly Date[]): Promise<WeekCheck> {
    const check = await this.requireWeekCheck(week);
    const profile = await this.requireProfile();
    const today = new Date();
    const monday = check.week;
    const first = addDays(monday, -14);
    const last = addDays(monday, 6);
    const [days, weighIns, trendBefore, earlierChecks, lastMeasured, weight] = await Promise.all([
      this.diary.daysBetween(first, last),
      this.diary.weighInsBetween(first, last),
      this.diary.trendOn(addDays(first, -1)),
      this.weekChecks.findByWeeks(first, addDays(monday, -7)),
      this.weekChecks.findLastMeasuredBefore(monday),
      this.requireWeight(today),
    ]);

    const halfLogged = new Set(halfLoggedDays.map((day) => dayOf(day).getTime()));
    for (const earlier of [first, addDays(monday, -7)]) {
      const earlierCheck = earlierChecks.find((candidate) => candidate.week.getTime() === earlier.getTime());
      const halfOfThatWeek = earlierCheck
        ? earlierCheck.halfLoggedDays
        : inWeek(days, earlier).filter((day) => day.underHalfOfGoal()).map((day) => day.day);
      for (const day of halfOfThatWeek) halfLogged.add(dayOf(day).getTime());
    }
    const counted = days.filter((day) => !halfLogged.has(day.day.getTime()));
    const measurement = new ExpenditureMeasurement(counted, weighIns, trendBefore);

    let expenditure: number | null;
    let proposedFrom: number;
    if (lastMeasured?.expenditure != null) {
      expenditure = measurement.adjust(lastMeasured.expenditure);
      proposedFrom = expenditure;
    } else {
      const formula = profile.estimateExpenditure(weight, today);
      expenditure = measurement.measured() === null ? null : measurement.adjust(formula);
      proposedFrom = expenditure ?? formula;
    }

    check.settleDays(halfLoggedDays, expenditure, profile.propose(proposedFrom, weight));
    await this.weekChecks.save(check);
    return check;
  }

  async acceptWeekCheck(week: Date): Promise<void> {
    const check = await this.requireWeekCheck(week);
    check.accept();
    await this.weekChecks.save(check);
    const proposal = check.proposal;
    if (proposal !== null) await this.diary.setGoal(proposal);
  }

  async declineWeekCheck(week: Date): Promise<void> {
    const check = await this.requireWeekCheck(week);
    check.decline();
    await this.weekChecks.save(check);
  }

  async profile(): Promise<CoachProfile | null> {
    return this.profiles.find();
  }

  async expenditure(): Promise<number> {
    const profile = await this.requireProfile();
    const today = new Date();
    return this.currentExpenditure(profile, await this.requireWeight(today), today);
  }

  // What the coach would say for these answers. Nothing is saved.
  async preview(
    sex: Sex,
    birthDate: Date,
    height: number,
    activityLevel: ActivityLevel,
    aim: Aim,
    pace: number | null,
    proteinLevel: ProteinLevel,
    dietStyle: DietStyle,
    weight: number | null,
  ): Promise<CoachPreview> {
    const today = new Date();
    const profile = CoachProfile.setUp(sex, birthDate, height, activityLevel, aim, pace, proteinLevel, dietStyle, today);
    const bodyWeight = (await this.diary.trendOn(today)) ?? CoachService.typedWeight(weight);
    const expenditure = await this.currentExpenditure(profile, bodyWeight, today);
    return new CoachPreview(expenditure, profile.propose(expenditure, bodyWeight), profile.fastestPace(expenditure));
  }

  private async change(
    action: (profile: CoachProfile, expenditure: number) => void,
  ): Promise<GoalProposal> {
    const profile = await this.requireProfile();
    const today = new Date();
    const weight = await this.requireWeight(today);
    action(profile, await this.currentExpenditure(profile, weight, today));
    await this.profiles.save(profile);
    return profile.propose(await this.currentExpenditure(profile, weight, today), weight);
  }

  // The expenditure of the last week check that has one, or the formula when there is none.
  private async currentExpenditure(profile: CoachProfile, weight: number, today: Date): Promise<number> {
    const measured = await this.weekChecks.findLastMeasuredBefore(mondayOf(today));
    return measured?.expenditure ?? profile.estimateExpenditure(weight, today);
  }

  private async requireProfile(): Promise<CoachProfile> {
    const profile = await this.profiles.find();
    if (profile === null) {
      throw new Error('The coach is not set up yet.');
    }
    return profile;
  }

  private async requireWeekCheck(week: Date): Promise<WeekCheck> {
    const check = await this.weekChecks.findByWeek(dayOf(week));
    if (check === null) {
      throw new Error('This week has no week check.');
    }
    return check;
  }

  private async requireWeight(today: Date): Promise<number> {
    const trend = await this.diary.trendOn(today);
    if (trend === null) {
      throw new Error('The coach needs a body weight first.');
    }
    return trend;
  }

  private static typedWeight(weight: number | null): number {
    if (weight === null) {
      throw new Error('The coach needs a body weight first.');
    }
    return weight;
  }
}

function dayOf(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function addDays(day: Date, days: number): Date {
  return new Date(day.getFullYear(), day.getMonth(), day.getDate() + days);
}

function mondayOf(day: Date): Date {
  return addDays(day, -((day.getDay() + 6) % 7));
}

function inWeek(days: readonly DayIntake[], monday: Date): readonly DayIntake[] {
  const sunday = addDays(monday, 6).getTime();
  return days.filter((day) => day.day.getTime() >= monday.getTime() && day.day.getTime() <= sunday);
}
