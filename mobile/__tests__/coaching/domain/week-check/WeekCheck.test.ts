import { GoalProposal } from '@/coaching/domain/shared/GoalProposal';
import { WeekCheck } from '@/coaching/domain/week-check/WeekCheck';
import { WeekCheckStatus } from '@/coaching/domain/week-check/WeekCheckStatus';

const monday = new Date(2026, 10, 16);
const proposal = new GoalProposal(1815, 156, 162, 61);

describe('WeekCheck', () => {
  it('starts on a Monday', () => {
    expect(() => WeekCheck.start(new Date(2026, 10, 17), [])).toThrow('A week check starts on a Monday.');
  });

  it('starts while the days are being settled', () => {
    const check = WeekCheck.start(monday, [new Date(2026, 10, 19)]);

    expect([check.status, check.halfLoggedDays]).toEqual([WeekCheckStatus.SETTLING_DAYS, [new Date(2026, 10, 19)]]);
  });

  it('only has half-logged days in its own week', () => {
    expect(() => WeekCheck.start(monday, [new Date(2026, 10, 23)])).toThrow(
      'A half-logged day lies in the week of its week check.',
    );
  });

  it('has a proposal once the days are settled', () => {
    const check = WeekCheck.start(monday, []);

    check.settleDays([new Date(2026, 10, 19)], 2285, proposal);

    expect([check.status, check.expenditure, check.proposal]).toEqual([WeekCheckStatus.PROPOSED, 2285, proposal]);
  });

  it('replaces the days, the expenditure and the proposal when settled again', () => {
    const check = WeekCheck.start(monday, []);
    check.settleDays([new Date(2026, 10, 19)], 2285, proposal);
    const second = new GoalProposal(1735, 155, 148, 58);

    check.settleDays([], 2300, second);

    expect([check.halfLoggedDays, check.expenditure, check.proposal]).toEqual([[], 2300, second]);
  });

  it('has an expenditure above 0 or none', () => {
    const check = WeekCheck.start(monday, []);

    expect(() => check.settleDays([], 0, proposal)).toThrow('An expenditure is a whole number of kcal, above 0.');
  });

  it('cannot be answered before the days are settled', () => {
    const check = WeekCheck.start(monday, []);

    expect(() => check.accept()).toThrow('Settle the days before you answer.');
  });

  it('is accepted with a yes', () => {
    const check = WeekCheck.start(monday, []);
    check.settleDays([], 2285, proposal);

    check.accept();

    expect(check.status).toBe(WeekCheckStatus.ACCEPTED);
  });

  it('is declined with a no', () => {
    const check = WeekCheck.start(monday, []);
    check.settleDays([], 2285, proposal);

    check.decline();

    expect(check.status).toBe(WeekCheckStatus.DECLINED);
  });

  it('is answered only once', () => {
    const check = WeekCheck.start(monday, []);
    check.settleDays([], 2285, proposal);
    check.accept();

    expect(() => check.decline()).toThrow('This week check is answered already.');
  });

  it('never changes its days after an answer', () => {
    const check = WeekCheck.start(monday, []);
    check.settleDays([], 2285, proposal);
    check.decline();

    expect(() => check.settleDays([], 2285, proposal)).toThrow('This week check is answered already.');
  });
});
