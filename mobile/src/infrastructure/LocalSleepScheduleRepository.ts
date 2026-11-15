import { SleepSchedule } from '@/domain/sleep-schedule/SleepSchedule';
import type { SleepScheduleRepository } from '@/domain/sleep-schedule/SleepScheduleRepository';

import { withDatabase } from './database';

const ONLY_ROW = 1;

type SleepScheduleRow = { bedtime: string | null };

export class LocalSleepScheduleRepository implements SleepScheduleRepository {
  async save(schedule: SleepSchedule): Promise<void> {
    const bedtime = schedule.bedtime;
    await withDatabase((db) =>
      db.runAsync(
        'INSERT INTO SLEEP_SCHEDULE (id, bedtime) VALUES (?, ?) ON CONFLICT (id) DO UPDATE SET bedtime = excluded.bedtime',
        [ONLY_ROW, bedtime === null ? null : toTimeText(bedtime)],
      ),
    );
  }

  async find(): Promise<SleepSchedule> {
    const row = await withDatabase((db) =>
      db.getFirstAsync<SleepScheduleRow>('SELECT bedtime FROM SLEEP_SCHEDULE WHERE id = ?', [ONLY_ROW]),
    );
    return SleepSchedule.restore(row === null || row.bedtime === null ? null : fromTimeText(row.bedtime));
  }
}

function toTimeText(minutes: number): string {
  const hours = String(Math.floor(minutes / 60)).padStart(2, '0');
  const rest = String(minutes % 60).padStart(2, '0');
  return `${hours}:${rest}`;
}

function fromTimeText(text: string): number | null {
  const match = /^(\d{2}):(\d{2})$/.exec(text);
  return match === null ? null : Number(match[1]) * 60 + Number(match[2]);
}
