import type { ActivityLevel } from '@/coaching/domain/coach-profile/ActivityLevel';
import { Aim } from '@/coaching/domain/coach-profile/Aim';
import { CoachProfile } from '@/coaching/domain/coach-profile/CoachProfile';
import type { CoachProfileRepository } from '@/coaching/domain/coach-profile/CoachProfileRepository';
import type { DietStyle } from '@/coaching/domain/coach-profile/DietStyle';
import type { ProteinLevel } from '@/coaching/domain/coach-profile/ProteinLevel';
import type { Sex } from '@/coaching/domain/coach-profile/Sex';
import { withDatabase } from '@/infrastructure/database';

const ONLY_ROW = 1;

type CoachProfileRow = {
  sex: Sex;
  birth_date: string;
  height: number;
  activity_level: ActivityLevel;
  aim: Aim;
  pace: number | null;
  protein_level: ProteinLevel;
  diet_style: DietStyle;
  is_on: number;
  set_up_on: string;
};

export class LocalCoachProfileRepository implements CoachProfileRepository {
  async save(profile: CoachProfile): Promise<void> {
    await withDatabase((db) =>
      db.runAsync(
        `INSERT INTO COACH_PROFILE
           (id, sex, birth_date, height, activity_level, aim, pace, protein_level, diet_style, is_on, set_up_on)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT (id) DO UPDATE SET sex = excluded.sex, birth_date = excluded.birth_date,
         height = excluded.height, activity_level = excluded.activity_level, aim = excluded.aim,
         pace = excluded.pace, protein_level = excluded.protein_level, diet_style = excluded.diet_style,
         is_on = excluded.is_on, set_up_on = excluded.set_up_on`,
        [
          ONLY_ROW,
          profile.sex,
          toDayText(profile.birthDate),
          profile.height,
          profile.activityLevel,
          profile.aim,
          profile.pace,
          profile.proteinLevel,
          profile.dietStyle,
          profile.isOn ? 1 : 0,
          toDayText(profile.setUpOn),
        ],
      ),
    );
  }

  async find(): Promise<CoachProfile | null> {
    const row = await withDatabase((db) =>
      db.getFirstAsync<CoachProfileRow>(
        `SELECT sex, birth_date, height, activity_level, aim, pace, protein_level, diet_style, is_on, set_up_on
         FROM COACH_PROFILE WHERE id = ?`,
        [ONLY_ROW],
      ),
    );
    if (row === null) return null;
    return CoachProfile.restore(
      row.sex,
      fromDayText(row.birth_date),
      row.height,
      row.activity_level,
      row.aim,
      row.aim === Aim.MAINTAIN ? null : row.pace,
      row.protein_level,
      row.diet_style,
      row.is_on === 1,
      fromDayText(row.set_up_on),
    );
  }
}

function toDayText(day: Date): string {
  const month = String(day.getMonth() + 1).padStart(2, '0');
  const date = String(day.getDate()).padStart(2, '0');
  return `${day.getFullYear()}-${month}-${date}`;
}

function fromDayText(text: string): Date {
  const [year, month, date] = text.split('-').map(Number);
  return new Date(year, month - 1, date);
}
