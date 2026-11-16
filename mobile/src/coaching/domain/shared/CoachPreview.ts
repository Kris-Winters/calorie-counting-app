import type { GoalProposal } from './GoalProposal';

export class CoachPreview {
  readonly expenditure: number;
  readonly proposal: GoalProposal;
  readonly fastestPace: number | null;

  constructor(expenditure: number, proposal: GoalProposal, fastestPace: number | null) {
    this.expenditure = expenditure;
    this.proposal = proposal;
    this.fastestPace = fastestPace;
    Object.freeze(this);
  }
}
