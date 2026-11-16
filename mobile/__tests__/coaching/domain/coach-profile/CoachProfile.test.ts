import { ActivityLevel } from '@/coaching/domain/coach-profile/ActivityLevel';
import { Aim } from '@/coaching/domain/coach-profile/Aim';
import { CoachProfile } from '@/coaching/domain/coach-profile/CoachProfile';
import { DietStyle } from '@/coaching/domain/coach-profile/DietStyle';
import { ProteinLevel } from '@/coaching/domain/coach-profile/ProteinLevel';
import { Sex } from '@/coaching/domain/coach-profile/Sex';
import { GoalProposal } from '@/coaching/domain/shared/GoalProposal';

const today = new Date(2026, 10, 16);
const born = new Date(1988, 5, 4);

function profile(
  sex: Sex,
  aim: Aim,
  pace: number | null,
  proteinLevel: ProteinLevel = ProteinLevel.OPTIMAL,
  dietStyle: DietStyle = DietStyle.BALANCED,
): CoachProfile {
  return CoachProfile.setUp(sex, born, 180, ActivityLevel.LIGHTLY_ACTIVE, aim, pace, proteinLevel, dietStyle, today);
}

describe('CoachProfile', () => {
  it('estimates what a man burns with Mifflin-St Jeor times his activity', () => {
    const coach = profile(Sex.MALE, Aim.MAINTAIN, null);

    expect(coach.estimateExpenditure(78, today)).toBe(2365);
  });

  it('estimates what a woman burns with 161 less in the formula', () => {
    const coach = CoachProfile.setUp(
      Sex.FEMALE,
      new Date(1996, 0, 1),
      165,
      ActivityLevel.SEDENTARY,
      Aim.MAINTAIN,
      null,
      ProteinLevel.OPTIMAL,
      DietStyle.BALANCED,
      today,
    );

    expect(coach.estimateExpenditure(65, today)).toBe(1644);
  });

  it('counts the age in whole years on today', () => {
    const coach = CoachProfile.setUp(
      Sex.MALE,
      new Date(1988, 10, 20),
      180,
      ActivityLevel.LIGHTLY_ACTIVE,
      Aim.MAINTAIN,
      null,
      ProteinLevel.OPTIMAL,
      DietStyle.BALANCED,
      today,
    );

    expect(coach.estimateExpenditure(78, today)).toBe(2372);
  });

  it('proposes the worked example for losing 0.5 kg a week', () => {
    const coach = profile(Sex.MALE, Aim.LOSE, 0.5);

    expect(coach.propose(2515, 79.4)).toEqual(new GoalProposal(1965, 159, 185, 66));
  });

  it('proposes the expenditure when maintaining', () => {
    const coach = profile(Sex.MALE, Aim.MAINTAIN, null, ProteinLevel.LOWER);

    expect(coach.propose(2000, 80)).toEqual(new GoalProposal(2000, 96, 254, 67));
  });

  it('proposes more than the expenditure when gaining', () => {
    const coach = profile(Sex.MALE, Aim.GAIN, 0.25);

    expect(coach.propose(2000, 80).calories).toBe(2275);
  });

  it('never proposes under 60% of the expenditure for a man', () => {
    const coach = profile(Sex.MALE, Aim.LOSE, 1.0);

    expect(coach.propose(2515, 79.4).calories).toBe(1509);
  });

  it('never proposes under 70% of the expenditure for a woman', () => {
    const coach = profile(Sex.FEMALE, Aim.LOSE, 1.0);

    expect(coach.propose(2000, 70).calories).toBe(1400);
  });

  it('gives more protein per kg when losing', () => {
    const coach = profile(Sex.MALE, Aim.LOSE, 0.5, ProteinLevel.HIGHER);

    expect(coach.propose(2515, 80).protein).toBe(192);
  });

  it('gives fat 20% of the kcal on a low-fat style', () => {
    const coach = profile(Sex.MALE, Aim.MAINTAIN, null, ProteinLevel.OPTIMAL, DietStyle.LOW_FAT);

    expect(coach.propose(2000, 80)).toEqual(new GoalProposal(2000, 128, 272, 44));
  });

  it('gives 100 g of carbs and the rest to fat on a low-carb style', () => {
    const coach = profile(Sex.MALE, Aim.MAINTAIN, null, ProteinLevel.OPTIMAL, DietStyle.LOW_CARB);

    expect(coach.propose(2000, 80)).toEqual(new GoalProposal(2000, 128, 100, 121));
  });

  it('gives 30 g of carbs and the rest to fat on keto', () => {
    const coach = profile(Sex.MALE, Aim.MAINTAIN, null, ProteinLevel.OPTIMAL, DietStyle.KETO);

    expect(coach.propose(2000, 80)).toEqual(new GoalProposal(2000, 128, 30, 152));
  });

  it('lets protein give way so the rest is never under 20 g', () => {
    const coach = profile(Sex.FEMALE, Aim.LOSE, 0.5, ProteinLevel.HIGHER);

    expect(coach.propose(2134, 120)).toEqual(new GoalProposal(1584, 257, 20, 53));
  });

  it('allows 0.9 kg a week at most when a man losing burns 2 515 kcal', () => {
    const coach = profile(Sex.MALE, Aim.LOSE, 0.5);

    expect(coach.fastestPace(2515)).toBe(0.9);
  });

  it('allows 0.5 kg a week at most when gaining', () => {
    const coach = profile(Sex.MALE, Aim.GAIN, 0.25);

    expect(coach.fastestPace(2515)).toBe(0.5);
  });

  it('has no fastest pace when maintaining', () => {
    const coach = profile(Sex.MALE, Aim.MAINTAIN, null);

    expect(coach.fastestPace(2515)).toBeNull();
  });

  it('refuses a pace that would put the goal under the floor', () => {
    const coach = profile(Sex.MALE, Aim.LOSE, 0.5);

    expect(() => coach.changeAim(Aim.LOSE, 0.95, 2515)).toThrow(
      'This pace is too fast: it would leave you too little to eat.',
    );
  });

  it('changes the aim and the pace together', () => {
    const coach = profile(Sex.MALE, Aim.LOSE, 0.5);

    coach.changeAim(Aim.GAIN, 0.25, 2515);

    expect([coach.aim, coach.pace]).toEqual([Aim.GAIN, 0.25]);
  });

  it('has no pace when maintaining', () => {
    expect(() => profile(Sex.MALE, Aim.MAINTAIN, 0.5)).toThrow('When maintaining there is no pace.');
  });

  it('loses 0.1 to 1.0 kg a week', () => {
    expect(() => profile(Sex.MALE, Aim.LOSE, 1.05)).toThrow('When losing, the pace is 0.1 to 1.0 kg a week.');
  });

  it('gains 0.05 to 0.5 kg a week', () => {
    expect(() => profile(Sex.MALE, Aim.GAIN, 0.55)).toThrow('When gaining, the pace is 0.05 to 0.5 kg a week.');
  });

  it('keeps the pace in steps of 0.05 kg', () => {
    expect(() => profile(Sex.MALE, Aim.LOSE, 0.42)).toThrow('A pace goes in steps of 0.05 kg a week.');
  });

  it('needs a whole number of cm for the height', () => {
    expect(() =>
      CoachProfile.setUp(
        Sex.MALE,
        born,
        180.5,
        ActivityLevel.ACTIVE,
        Aim.MAINTAIN,
        null,
        ProteinLevel.OPTIMAL,
        DietStyle.BALANCED,
        today,
      ),
    ).toThrow('The height is a whole number of cm, above 0.');
  });

  it('needs a date of birth before today', () => {
    expect(() =>
      CoachProfile.setUp(
        Sex.MALE,
        today,
        180,
        ActivityLevel.ACTIVE,
        Aim.MAINTAIN,
        null,
        ProteinLevel.OPTIMAL,
        DietStyle.BALANCED,
        today,
      ),
    ).toThrow('The date of birth lies before today.');
  });

  it('is on and remembers the day of the set-up', () => {
    const coach = profile(Sex.MALE, Aim.MAINTAIN, null);

    expect([coach.isOn, coach.setUpOn]).toEqual([true, today]);
  });

  it('keeps its answers when it is turned off', () => {
    const coach = profile(Sex.MALE, Aim.LOSE, 0.5);

    coach.turnOff();

    expect([coach.isOn, coach.aim, coach.pace]).toEqual([false, Aim.LOSE, 0.5]);
  });
});
