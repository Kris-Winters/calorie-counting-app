import type { CoachProfile } from './CoachProfile';

export interface CoachProfileRepository {
  save(profile: CoachProfile): Promise<void>;
  find(): Promise<CoachProfile | null>;
}
