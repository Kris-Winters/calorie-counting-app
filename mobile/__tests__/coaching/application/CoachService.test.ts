import { CoachService } from '@/coaching/application/CoachService';
import { ActivityLevel } from '@/coaching/domain/coach-profile/ActivityLevel';
import { Aim } from '@/coaching/domain/coach-profile/Aim';
import { CoachProfile } from '@/coaching/domain/coach-profile/CoachProfile';
import type { CoachProfileRepository } from '@/coaching/domain/coach-profile/CoachProfileRepository';
import { DietStyle } from '@/coaching/domain/coach-profile/DietStyle';
import { ProteinLevel } from '@/coaching/domain/coach-profile/ProteinLevel';
import { Sex } from '@/coaching/domain/coach-profile/Sex';
import { CoachPreview } from '@/coaching/domain/shared/CoachPreview';
import { DayIntake } from '@/coaching/domain/shared/DayIntake';
import type { Diary } from '@/coaching/domain/shared/Diary';
import { GoalProposal } from '@/coaching/domain/shared/GoalProposal';
import { WeightPoint } from '@/coaching/domain/shared/WeightPoint';
import { WeekCheck } from '@/coaching/domain/week-check/WeekCheck';
import type { WeekCheckRepository } from '@/coaching/domain/week-check/WeekCheckRepository';
import { WeekCheckStatus } from '@/coaching/domain/week-check/WeekCheckStatus';

class InMemoryCoachProfileRepository implements CoachProfileRepository {
  private profile: CoachProfile | null = null;

  async save(profile: CoachProfile): Promise<void> {
    this.profile = profile;
  }

  async find(): Promise<CoachProfile | null> {
    return this.profile;
  }
}

class InMemoryWeekCheckRepository implements WeekCheckRepository {
  private readonly checks = new Map<number, WeekCheck>();

  async save(check: WeekCheck): Promise<void> {
    this.checks.set(check.week.getTime(), check);
  }

  async findByWeek(week: Date): Promise<WeekCheck | null> {
    return this.checks.get(week.getTime()) ?? null;
  }

  async findByWeeks(from: Date, to: Date): Promise<readonly WeekCheck[]> {
    return this.sorted().filter((check) => check.week >= from && check.week <= to);
  }

  async findLastMeasuredBefore(week: Date): Promise<WeekCheck | null> {
    const earlier = this.sorted().filter((check) => check.week < week && check.expenditure !== null);
    return earlier[earlier.length - 1] ?? null;
  }

  private sorted(): WeekCheck[] {
    return [...this.checks.values()].sort((a, b) => a.week.getTime() - b.week.getTime());
  }
}

class WrittenDiary implements Diary {
  days: DayIntake[] = [];
  weighIns: WeightPoint[] = [];
  trends: { day: Date; trend: number }[] = [];
  goal: GoalProposal | null = null;
  loggedWeights: number[] = [];

  async daysBetween(from: Date, to: Date): Promise<readonly DayIntake[]> {
    return this.days.filter((day) => day.day >= from && day.day <= to);
  }

  async weighInsBetween(from: Date, to: Date): Promise<readonly WeightPoint[]> {
    return this.weighIns.filter((point) => point.day >= from && point.day <= to);
  }

  async trendOn(day: Date): Promise<number | null> {
    const known = this.trends.filter((point) => point.day <= day);
    return known[known.length - 1]?.trend ?? null;
  }

  async logWeight(weight: number): Promise<void> {
    this.loggedWeights.push(weight);
    const now = new Date();
    this.trends.push({ day: new Date(now.getFullYear(), now.getMonth(), now.getDate()), trend: weight });
  }

  async setGoal(proposal: GoalProposal): Promise<void> {
    this.goal = proposal;
  }
}

const born = new Date(1988, 5, 4);

function losingProfile(setUpOn: Date): CoachProfile {
  return CoachProfile.restore(
    Sex.MALE,
    born,
    180,
    ActivityLevel.LIGHTLY_ACTIVE,
    Aim.LOSE,
    0.5,
    ProteinLevel.OPTIMAL,
    DietStyle.BALANCED,
    true,
    setUpOn,
  );
}

function setUp(service: CoachService, pace: number, weight: number | null): Promise<GoalProposal> {
  return service.setUp(
    Sex.MALE,
    born,
    180,
    ActivityLevel.LIGHTLY_ACTIVE,
    Aim.LOSE,
    pace,
    ProteinLevel.OPTIMAL,
    DietStyle.BALANCED,
    weight,
  );
}

// Three weeks of diary up to Sunday 22 Nov: 14 days of 2 400 kcal, and a trend from 80.0 down to 79.4.
function threeWeeksOfDiary(diary: WrittenDiary): void {
  diary.days = [
    new DayIntake(new Date(2026, 10, 2), 2400, 1815),
    new DayIntake(new Date(2026, 10, 3), 2400, 1815),
    new DayIntake(new Date(2026, 10, 4), 2400, 1815),
    new DayIntake(new Date(2026, 10, 5), 2400, 1815),
    new DayIntake(new Date(2026, 10, 6), 2400, 1815),
    new DayIntake(new Date(2026, 10, 9), 2400, 1815),
    new DayIntake(new Date(2026, 10, 10), 2400, 1815),
    new DayIntake(new Date(2026, 10, 11), 2400, 1815),
    new DayIntake(new Date(2026, 10, 12), 2400, 1815),
    new DayIntake(new Date(2026, 10, 13), 2400, 1815),
    new DayIntake(new Date(2026, 10, 16), 2400, 1815),
    new DayIntake(new Date(2026, 10, 17), 2400, 1815),
    new DayIntake(new Date(2026, 10, 18), 2400, 1815),
    new DayIntake(new Date(2026, 10, 19), 640, 1815),
    new DayIntake(new Date(2026, 10, 20), 2400, 1815),
  ];
  diary.weighIns = [
    new WeightPoint(new Date(2026, 10, 2), 79.9),
    new WeightPoint(new Date(2026, 10, 6), 79.8),
    new WeightPoint(new Date(2026, 10, 10), 79.7),
    new WeightPoint(new Date(2026, 10, 14), 79.6),
    new WeightPoint(new Date(2026, 10, 18), 79.5),
    new WeightPoint(new Date(2026, 10, 22), 79.4),
  ];
  diary.trends = [
    { day: new Date(2026, 9, 31), trend: 80.0 },
    { day: new Date(2026, 10, 22), trend: 79.4 },
  ];
}

afterEach(() => {
  jest.useRealTimers();
});

describe('CoachService', () => {
  it('returns the first proposal after the set-up', async () => {
    jest.useFakeTimers({ now: new Date(2026, 10, 16, 19, 45) });
    const service = new CoachService(new InMemoryCoachProfileRepository(), new InMemoryWeekCheckRepository(), new WrittenDiary());

    const proposal = await setUp(service, 0.5, 78);

    expect(proposal).toEqual(new GoalProposal(1815, 156, 162, 61));
  });

  it('logs the typed weight when the diary has none', async () => {
    jest.useFakeTimers({ now: new Date(2026, 10, 16, 19, 45) });
    const diary = new WrittenDiary();
    const service = new CoachService(new InMemoryCoachProfileRepository(), new InMemoryWeekCheckRepository(), diary);

    await setUp(service, 0.5, 78);

    expect(diary.loggedWeights).toEqual([78]);
  });

  it('leaves the weight alone when the diary has one', async () => {
    jest.useFakeTimers({ now: new Date(2026, 10, 16, 19, 45) });
    const diary = new WrittenDiary();
    diary.trends = [{ day: new Date(2026, 10, 10), trend: 78 }];
    const service = new CoachService(new InMemoryCoachProfileRepository(), new InMemoryWeekCheckRepository(), diary);

    await setUp(service, 0.5, null);

    expect(diary.loggedWeights).toEqual([]);
  });

  it('does not set the goal at the set-up', async () => {
    jest.useFakeTimers({ now: new Date(2026, 10, 16, 19, 45) });
    const diary = new WrittenDiary();
    const service = new CoachService(new InMemoryCoachProfileRepository(), new InMemoryWeekCheckRepository(), diary);

    await setUp(service, 0.5, 78);

    expect(diary.goal).toBeNull();
  });

  it('refuses a pace that would put the goal under the floor at the set-up', async () => {
    jest.useFakeTimers({ now: new Date(2026, 10, 16, 19, 45) });
    const service = new CoachService(new InMemoryCoachProfileRepository(), new InMemoryWeekCheckRepository(), new WrittenDiary());

    await expect(setUp(service, 0.9, 78)).rejects.toThrow('This pace is too fast: it would leave you too little to eat.');
  });

  it('is set up only once', async () => {
    jest.useFakeTimers({ now: new Date(2026, 10, 16, 19, 45) });
    const service = new CoachService(new InMemoryCoachProfileRepository(), new InMemoryWeekCheckRepository(), new WrittenDiary());
    await setUp(service, 0.5, 78);

    await expect(setUp(service, 0.5, 78)).rejects.toThrow('The coach is set up already.');
  });

  it('hands an accepted proposal to the diary as the goal', async () => {
    const diary = new WrittenDiary();
    const service = new CoachService(new InMemoryCoachProfileRepository(), new InMemoryWeekCheckRepository(), diary);

    await service.acceptProposal(new GoalProposal(1815, 156, 162, 61));

    expect(diary.goal).toEqual(new GoalProposal(1815, 156, 162, 61));
  });

  it('proposes a new goal when the pace changes', async () => {
    jest.useFakeTimers({ now: new Date(2026, 10, 16, 19, 45) });
    const service = new CoachService(new InMemoryCoachProfileRepository(), new InMemoryWeekCheckRepository(), new WrittenDiary());
    await setUp(service, 0.5, 78);

    const proposal = await service.changeAim(Aim.LOSE, 0.7);

    expect(proposal).toEqual(new GoalProposal(1595, 156, 123, 53));
  });

  it('previews the answers before the set-up without saving them', async () => {
    jest.useFakeTimers({ now: new Date(2026, 10, 16, 19, 45) });
    const profiles = new InMemoryCoachProfileRepository();
    const service = new CoachService(profiles, new InMemoryWeekCheckRepository(), new WrittenDiary());

    const preview = await service.preview(
      Sex.MALE,
      born,
      180,
      ActivityLevel.LIGHTLY_ACTIVE,
      Aim.LOSE,
      0.85,
      ProteinLevel.OPTIMAL,
      DietStyle.BALANCED,
      78,
    );

    expect([preview, await profiles.find()]).toEqual([
      new CoachPreview(2365, new GoalProposal(1430, 156, 94, 48), 0.85),
      null,
    ]);
  });

  it('previews the floor for a pace that another answer made too fast', async () => {
    jest.useFakeTimers({ now: new Date(2026, 10, 16, 19, 45) });
    const service = new CoachService(new InMemoryCoachProfileRepository(), new InMemoryWeekCheckRepository(), new WrittenDiary());

    const preview = await service.preview(
      Sex.MALE,
      born,
      180,
      ActivityLevel.SEDENTARY,
      Aim.LOSE,
      0.85,
      ProteinLevel.OPTIMAL,
      DietStyle.BALANCED,
      78,
    );

    expect(preview).toEqual(new CoachPreview(2064, new GoalProposal(1239, 156, 61, 41), 0.75));
  });

  it('starts the week check of last week with the days under half of their goal ticked', async () => {
    jest.useFakeTimers({ now: new Date(2026, 10, 23, 7, 40) });
    const profiles = new InMemoryCoachProfileRepository();
    await profiles.save(losingProfile(new Date(2026, 10, 16)));
    const diary = new WrittenDiary();
    threeWeeksOfDiary(diary);
    const service = new CoachService(profiles, new InMemoryWeekCheckRepository(), diary);

    const check = await service.startWeekCheck();

    expect([check?.week, check?.halfLoggedDays]).toEqual([new Date(2026, 10, 16), [new Date(2026, 10, 19)]]);
  });

  it('starts no week check of a week before the set-up', async () => {
    jest.useFakeTimers({ now: new Date(2026, 10, 23, 7, 40) });
    const profiles = new InMemoryCoachProfileRepository();
    await profiles.save(losingProfile(new Date(2026, 10, 23)));
    const service = new CoachService(profiles, new InMemoryWeekCheckRepository(), new WrittenDiary());

    expect(await service.startWeekCheck()).toBeNull();
  });

  it('starts no week check while the coach is off', async () => {
    jest.useFakeTimers({ now: new Date(2026, 10, 23, 7, 40) });
    const profiles = new InMemoryCoachProfileRepository();
    const coach = losingProfile(new Date(2026, 10, 16));
    coach.turnOff();
    await profiles.save(coach);
    const service = new CoachService(profiles, new InMemoryWeekCheckRepository(), new WrittenDiary());

    expect(await service.startWeekCheck()).toBeNull();
  });

  it('gives no week check once it is answered', async () => {
    jest.useFakeTimers({ now: new Date(2026, 10, 23, 7, 40) });
    const profiles = new InMemoryCoachProfileRepository();
    await profiles.save(losingProfile(new Date(2026, 10, 16)));
    const diary = new WrittenDiary();
    diary.trends = [{ day: new Date(2026, 10, 16), trend: 78 }];
    const service = new CoachService(profiles, new InMemoryWeekCheckRepository(), diary);
    await service.startWeekCheck();
    await service.settleDays(new Date(2026, 10, 16), []);
    await service.declineWeekCheck(new Date(2026, 10, 16));

    expect(await service.startWeekCheck()).toBeNull();
  });

  it('proposes from the formula while nothing could be measured', async () => {
    jest.useFakeTimers({ now: new Date(2026, 10, 23, 7, 40) });
    const profiles = new InMemoryCoachProfileRepository();
    await profiles.save(losingProfile(new Date(2026, 10, 16)));
    const diary = new WrittenDiary();
    diary.trends = [{ day: new Date(2026, 10, 16), trend: 78 }];
    const service = new CoachService(profiles, new InMemoryWeekCheckRepository(), diary);
    await service.startWeekCheck();

    const check = await service.settleDays(new Date(2026, 10, 16), []);

    expect([check.expenditure, check.proposal]).toEqual([null, new GoalProposal(1815, 156, 162, 61)]);
  });

  it('moves the expenditure of the last week check 150 kcal towards what it measured', async () => {
    jest.useFakeTimers({ now: new Date(2026, 10, 23, 7, 40) });
    const profiles = new InMemoryCoachProfileRepository();
    await profiles.save(losingProfile(new Date(2026, 10, 2)));
    const weekChecks = new InMemoryWeekCheckRepository();
    await weekChecks.save(
      WeekCheck.restore(new Date(2026, 10, 9), [], 2365, new GoalProposal(1815, 156, 162, 61), WeekCheckStatus.ACCEPTED),
    );
    const diary = new WrittenDiary();
    threeWeeksOfDiary(diary);
    const service = new CoachService(profiles, weekChecks, diary);
    await service.startWeekCheck();

    const check = await service.settleDays(new Date(2026, 10, 16), [new Date(2026, 10, 19)]);

    expect([check.expenditure, check.proposal]).toEqual([2515, new GoalProposal(1965, 159, 185, 66)]);
  });

  it('counts a half-logged day when it is unticked', async () => {
    jest.useFakeTimers({ now: new Date(2026, 10, 23, 7, 40) });
    const profiles = new InMemoryCoachProfileRepository();
    await profiles.save(losingProfile(new Date(2026, 10, 2)));
    const weekChecks = new InMemoryWeekCheckRepository();
    await weekChecks.save(
      WeekCheck.restore(new Date(2026, 10, 9), [], 2620, new GoalProposal(1815, 156, 162, 61), WeekCheckStatus.ACCEPTED),
    );
    const diary = new WrittenDiary();
    threeWeeksOfDiary(diary);
    const service = new CoachService(profiles, weekChecks, diary);
    await service.startWeekCheck();

    const check = await service.settleDays(new Date(2026, 10, 16), []);

    expect(check.expenditure).toBe(2503);
  });

  it('hands the proposal of an accepted week check to the diary', async () => {
    jest.useFakeTimers({ now: new Date(2026, 10, 23, 7, 40) });
    const profiles = new InMemoryCoachProfileRepository();
    await profiles.save(losingProfile(new Date(2026, 10, 16)));
    const diary = new WrittenDiary();
    diary.trends = [{ day: new Date(2026, 10, 16), trend: 78 }];
    const service = new CoachService(profiles, new InMemoryWeekCheckRepository(), diary);
    await service.startWeekCheck();
    await service.settleDays(new Date(2026, 10, 16), []);

    await service.acceptWeekCheck(new Date(2026, 10, 16));

    expect(diary.goal).toEqual(new GoalProposal(1815, 156, 162, 61));
  });

  it('keeps the goal when a week check is declined', async () => {
    jest.useFakeTimers({ now: new Date(2026, 10, 23, 7, 40) });
    const profiles = new InMemoryCoachProfileRepository();
    await profiles.save(losingProfile(new Date(2026, 10, 16)));
    const diary = new WrittenDiary();
    diary.trends = [{ day: new Date(2026, 10, 16), trend: 78 }];
    const service = new CoachService(profiles, new InMemoryWeekCheckRepository(), diary);
    await service.startWeekCheck();
    await service.settleDays(new Date(2026, 10, 16), []);

    await service.declineWeekCheck(new Date(2026, 10, 16));

    expect(diary.goal).toBeNull();
  });

  it('gives the formula as the expenditure before anything was measured', async () => {
    jest.useFakeTimers({ now: new Date(2026, 10, 16, 19, 45) });
    const service = new CoachService(new InMemoryCoachProfileRepository(), new InMemoryWeekCheckRepository(), new WrittenDiary());
    await setUp(service, 0.5, 78);

    expect(await service.expenditure()).toBe(2365);
  });

  it('gives the expenditure of the last week check that has one', async () => {
    jest.useFakeTimers({ now: new Date(2026, 10, 23, 7, 40) });
    const profiles = new InMemoryCoachProfileRepository();
    await profiles.save(losingProfile(new Date(2026, 10, 2)));
    const weekChecks = new InMemoryWeekCheckRepository();
    await weekChecks.save(
      WeekCheck.restore(new Date(2026, 10, 16), [], 2285, new GoalProposal(1735, 155, 148, 58), WeekCheckStatus.DECLINED),
    );
    const diary = new WrittenDiary();
    diary.trends = [{ day: new Date(2026, 10, 16), trend: 77.6 }];
    const service = new CoachService(profiles, weekChecks, diary);

    expect(await service.expenditure()).toBe(2285);
  });

  it('stops the week checks when it is turned off', async () => {
    jest.useFakeTimers({ now: new Date(2026, 10, 23, 7, 40) });
    const profiles = new InMemoryCoachProfileRepository();
    await profiles.save(losingProfile(new Date(2026, 10, 16)));
    const service = new CoachService(profiles, new InMemoryWeekCheckRepository(), new WrittenDiary());

    await service.turnOff();

    expect(await service.startWeekCheck()).toBeNull();
  });
});
