import { GoalProposal } from '@/coaching/domain/shared/GoalProposal';

describe('GoalProposal', () => {
  it('is in whole numbers', () => {
    expect(() => new GoalProposal(1815, 156.4, 162, 61)).toThrow('A proposed goal is in whole numbers.');
  });

  it('is never negative', () => {
    expect(() => new GoalProposal(1815, 156, -1, 61)).toThrow('A proposed goal is never negative.');
  });
});
