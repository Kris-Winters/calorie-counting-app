import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';

import type { ActivityLevel } from '@/coaching/domain/coach-profile/ActivityLevel';
import { Aim } from '@/coaching/domain/coach-profile/Aim';
import { DietStyle } from '@/coaching/domain/coach-profile/DietStyle';
import { ProteinLevel } from '@/coaching/domain/coach-profile/ProteinLevel';
import type { Sex } from '@/coaching/domain/coach-profile/Sex';
import type { CoachPreview } from '@/coaching/domain/shared/CoachPreview';
import { formatWeight } from '@/helpers/body-weight';
import {
  ACTIVITY_LEVELS,
  ageOn,
  AIMS,
  DIET_STYLES,
  PACE_LIMITS,
  PROTEIN_LEVELS,
  SEXES,
} from '@/helpers/coach';
import { errorMessage } from '@/helpers/error-message';
import { formatWholeGrams } from '@/helpers/format';
import { coachService } from '@/setup/coach-service';
import { colors, type } from '@/theme';

import { ErrorText } from './cards';
import {
  BigNumberField,
  ChoiceList,
  FastestSays,
  MacroCapsules,
  PaceCard,
  Question,
  WheelCard,
  WheelColumn,
} from './coach-parts';

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const OLDEST = 100;
const YOUNGEST = 10;

// Everything the coach asks. A field is empty while it is not answered yet.
export type Answers = {
  sex: Sex | null;
  birthDate: Date;
  height: number | null;
  weight: number | null;
  activityLevel: ActivityLevel | null;
  aim: Aim | null;
  pace: number | null;
  proteinLevel: ProteinLevel;
  dietStyle: DietStyle;
};

type Complete = {
  sex: Sex;
  birthDate: Date;
  height: number;
  activityLevel: ActivityLevel;
  aim: Aim;
  pace: number | null;
  proteinLevel: ProteinLevel;
  dietStyle: DietStyle;
};

export function complete(answers: Answers): Complete | null {
  const { sex, height, activityLevel, aim, pace } = answers;
  if (sex === null || height === null || activityLevel === null || aim === null) return null;
  if (aim !== Aim.MAINTAIN && pace === null) return null;
  return { ...answers, sex, height, activityLevel, aim, pace: aim === Aim.MAINTAIN ? null : pace };
}

// The coach's numbers for some sets of answers, asked again whenever an answer changes. Nothing is saved.
export function usePreviews(sets: readonly Complete[] | null, weight: number | null) {
  const key = sets === null ? null : JSON.stringify({ sets, weight });
  const [result, setResult] = useState<{ key: string; previews?: CoachPreview[]; error?: string } | null>(null);

  useEffect(() => {
    if (key === null || sets === null) return;
    let live = true;
    Promise.all(
      sets.map((set) =>
        coachService.preview(
          set.sex,
          set.birthDate,
          set.height,
          set.activityLevel,
          set.aim,
          set.pace,
          set.proteinLevel,
          set.dietStyle,
          weight,
        ),
      ),
    ).then(
      (previews) => {
        if (live) setResult({ key, previews });
      },
      (failure: unknown) => {
        if (live) setResult({ key, error: errorMessage(failure) });
      },
    );
    return () => {
      live = false;
    };
    // The key holds every value the previews depend on.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const current = result !== null && result.key === key;
  return { previews: current ? (result.previews ?? null) : null, error: current ? (result.error ?? null) : null };
}

export function SexQuestion({ value, onChange }: { value: Sex | null; onChange: (sex: Sex) => void }) {
  return (
    <>
      <Question title="Are you male or female?" sub="It changes how much you burn." />
      <ChoiceList choices={SEXES} value={value} onChange={onChange} />
    </>
  );
}

function daysIn(year: number, month: number): number {
  return new Date(year, month + 1, 0).getDate();
}

export function BirthDateQuestion({
  value,
  today,
  onChange,
}: {
  value: Date;
  today: Date;
  onChange: (day: Date) => void;
}) {
  const lastYear = today.getFullYear() - YOUNGEST;
  const years = Array.from({ length: OLDEST - YOUNGEST + 1 }, (_, index) => String(lastYear - OLDEST + YOUNGEST + index));
  const year = value.getFullYear();
  const month = value.getMonth();
  const days = Array.from({ length: daysIn(year, month) }, (_, index) => String(index + 1));
  const pick = (nextYear: number, nextMonth: number, nextDay: number) => {
    onChange(new Date(nextYear, nextMonth, Math.min(nextDay, daysIn(nextYear, nextMonth))));
  };
  const age = ageOn(value, today);
  return (
    <>
      <Question title="When were you born?" sub="What you burn goes down a little with age." />
      <WheelCard>
        <WheelColumn
          label="Day"
          items={days}
          index={value.getDate() - 1}
          onChange={(index) => pick(year, month, index + 1)}
        />
        <WheelColumn
          label="Month"
          items={MONTH_NAMES}
          index={month}
          onChange={(index) => pick(year, index, value.getDate())}
        />
        <WheelColumn
          label="Year"
          flex={1.2}
          items={years}
          index={Math.max(0, years.indexOf(String(year)))}
          onChange={(index) => pick(Number(years[index]), month, value.getDate())}
        />
      </WheelCard>
      <Text style={[type.footnote, { textAlign: 'center', marginTop: 12 }]}>{age} years old</Text>
    </>
  );
}

export function startingBirthDate(today: Date): Date {
  return new Date(today.getFullYear() - 30, 0, 1);
}

export function HeightQuestion({
  text,
  onChangeText,
  onSubmit,
}: {
  text: string;
  onChangeText: (text: string) => void;
  onSubmit: () => void;
}) {
  return (
    <>
      <Question title="How tall are you?" sub="In centimetres." />
      <BigNumberField
        label="Height in cm"
        text={text}
        onChangeText={(typed) => onChangeText(typed.replace(/\D/g, '').slice(0, 3))}
        unit="cm"
        placeholder="0"
        onSubmit={onSubmit}
      />
    </>
  );
}

export function WeightQuestion({
  text,
  onChangeText,
  onSubmit,
}: {
  text: string;
  onChangeText: (text: string) => void;
  onSubmit: () => void;
}) {
  return (
    <>
      <Question title="How much do you weigh?" sub="In kilograms." />
      <BigNumberField
        label="Weight in kg"
        text={text}
        onChangeText={onChangeText}
        unit="kg"
        placeholder="0.0"
        decimal
        onSubmit={onSubmit}
      />
    </>
  );
}

export function ActivityQuestion({
  value,
  onChange,
}: {
  value: ActivityLevel | null;
  onChange: (level: ActivityLevel) => void;
}) {
  return (
    <>
      <Question title="How active are you?" sub="Outside the gym too: work, walking, sport." />
      <ChoiceList choices={ACTIVITY_LEVELS} value={value} onChange={onChange} />
    </>
  );
}

export function AimQuestion({ value, onChange }: { value: Aim | null; onChange: (aim: Aim) => void }) {
  return (
    <>
      <Question title="What are you aiming for?" sub="You can change this any time." />
      <ChoiceList choices={AIMS} value={value} onChange={onChange} />
    </>
  );
}

// The slider stops at the fastest pace the coach allows; the preview says where that is.
export function PaceQuestion({
  aim,
  pace,
  preview,
  error,
  onChange,
  heading = true,
}: {
  aim: Aim.LOSE | Aim.GAIN;
  pace: number;
  preview: CoachPreview | null;
  error: string | null;
  onChange: (pace: number) => void;
  heading?: boolean;
}) {
  const limits = PACE_LIMITS[aim];
  const stop = preview?.fastestPace ?? limits.most;
  return (
    <>
      {heading ? (
        <Question
          title={aim === Aim.LOSE ? 'How fast do you want to lose?' : 'How fast do you want to gain?'}
          sub="Slower is easier to keep up."
        />
      ) : null}
      <PaceCard
        losing={aim === Aim.LOSE}
        pace={pace}
        least={limits.least}
        most={limits.most}
        stop={Math.max(limits.least, Math.min(limits.most, stop))}
        expenditure={preview?.expenditure ?? null}
        calories={preview?.proposal.calories ?? null}
        onChange={onChange}
      />
      {preview !== null && aim === Aim.LOSE && stop < limits.most && Math.abs(pace - stop) < 1e-9 ? <FastestSays /> : null}
      {error ? <ErrorText message={error} /> : null}
    </>
  );
}

export function useStartingPace(
  aim: Aim | null,
  pace: number | null,
  preview: CoachPreview | null,
  onChange: (pace: number | null) => void,
) {
  useEffect(() => {
    if (aim === null || aim === Aim.MAINTAIN) {
      if (pace !== null) onChange(null);
      return;
    }
    const limits = PACE_LIMITS[aim];
    if (pace === null) {
      onChange(limits.start);
      return;
    }
    if (preview?.fastestPace != null && pace > preview.fastestPace + 1e-9) {
      onChange(Math.max(limits.least, preview.fastestPace));
    }
  }, [aim, pace, preview, onChange]);
}

export function ProteinQuestion({
  value,
  weight,
  previews,
  error,
  onChange,
  heading = true,
}: {
  value: ProteinLevel;
  weight: number | null;
  previews: readonly CoachPreview[] | null;
  error: string | null;
  onChange: (level: ProteinLevel) => void;
  heading?: boolean;
}) {
  const grams = (index: number) => {
    const preview = previews?.[index];
    return preview ? `${formatWholeGrams(preview.proposal.protein)} g` : '…';
  };
  return (
    <>
      {heading ? (
        <Question
          title="How much protein?"
          sub={weight !== null ? `Worked out from your weight, ${formatWeight(weight)} kg.` : 'Worked out from your weight.'}
        />
      ) : null}
      <ChoiceList
        choices={PROTEIN_LEVELS.map((level, index) => ({
          ...level,
          about: grams(index),
          spoken: previews ? `${grams(index).replace(' g', '')} grams a day` : undefined,
        }))}
        value={value}
        onChange={onChange}
      />
      {error ? <ErrorText message={error} /> : null}
    </>
  );
}

export const PROTEIN_ORDER = [ProteinLevel.LOWER, ProteinLevel.OPTIMAL, ProteinLevel.HIGHER] as const;
export const STYLE_ORDER = [DietStyle.BALANCED, DietStyle.LOW_FAT, DietStyle.LOW_CARB, DietStyle.KETO] as const;

export function StyleQuestion({
  value,
  previews,
  error,
  onChange,
  heading = true,
}: {
  value: DietStyle;
  previews: readonly CoachPreview[] | null;
  error: string | null;
  onChange: (style: DietStyle) => void;
  heading?: boolean;
}) {
  return (
    <>
      {heading ? <Question title="Which style?" sub="Protein first, then the rest your way." /> : null}
      <ChoiceList
        choices={DIET_STYLES.map((style, index) => {
          const preview = previews?.[index];
          return {
            ...style,
            spoken: preview
              ? `protein ${preview.proposal.protein} grams, carbs ${preview.proposal.carbs} grams, fat ${preview.proposal.fat} grams`
              : undefined,
            extra: preview ? (
              <MacroCapsules goal={preview.proposal} />
            ) : (
              <View style={{ height: 18, width: 150, borderRadius: 9, backgroundColor: colors.soft }} />
            ),
          };
        })}
        value={value}
        onChange={onChange}
      />
      {error ? <ErrorText message={error} /> : null}
    </>
  );
}
