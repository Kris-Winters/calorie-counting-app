import { useCallback, useState } from 'react';
import { Keyboard, View } from 'react-native';
import Animated, { FadeIn, ReduceMotion } from 'react-native-reanimated';

import { Aim } from '@/coaching/domain/coach-profile/Aim';
import { DietStyle } from '@/coaching/domain/coach-profile/DietStyle';
import { ProteinLevel } from '@/coaching/domain/coach-profile/ProteinLevel';
import type { GoalProposal } from '@/coaching/domain/shared/GoalProposal';
import type { Nutrition } from '@/domain/shared/Nutrition';
import { cleanWeightInput, parseWeightInput } from '@/helpers/body-weight';
import { HEIGHT_LIMITS, parseWholeInput } from '@/helpers/coach';
import { errorMessage } from '@/helpers/error-message';
import { startOfDay } from '@/helpers/format';
import { useLoader } from '@/helpers/use-loader';
import { coachService } from '@/setup/coach-service';
import { goalService } from '@/setup/goal-service';
import { weightService } from '@/setup/weight-service';
import { motion, spacing } from '@/theme';

import { PillButton } from './buttons';
import { ErrorText } from './cards';
import { GoButton, Progress, RoundBack, StepCount } from './coach-parts';
import { FirstProposal } from './coach-proposal';
import {
  ActivityQuestion,
  AimQuestion,
  type Answers,
  BirthDateQuestion,
  complete,
  HeightQuestion,
  PaceQuestion,
  PROTEIN_ORDER,
  ProteinQuestion,
  SexQuestion,
  startingBirthDate,
  STYLE_ORDER,
  StyleQuestion,
  usePreviews,
  useStartingPace,
  WeightQuestion,
} from './coach-questions';
import { LoadingState } from './screen-state';
import { Sheet, SheetHeader } from './sheet';

type Step = 'sex' | 'born' | 'height' | 'weight' | 'activity' | 'aim' | 'pace' | 'protein' | 'style';

type Result = { proposal: GoalProposal; expenditure: number; goal: Nutrition | null };

// The questions, one a step. Nothing is saved before the last step; closing halfway keeps nothing.
export function CoachSetupSheet({ onChanged, onClosed }: { onChanged: () => void; onClosed: () => void }) {
  const today = startOfDay(new Date());
  const weights = useLoader('coach setup weights', () => weightService.weightTrend());
  const needsWeight = weights.data === undefined ? null : weights.data.entries.length === 0;
  const [answers, setAnswers] = useState<Answers>(() => ({
    sex: null,
    birthDate: startingBirthDate(today),
    height: null,
    weight: null,
    activityLevel: null,
    aim: null,
    pace: null,
    proteinLevel: ProteinLevel.OPTIMAL,
    dietStyle: DietStyle.BALANCED,
  }));
  const [heightText, setHeightText] = useState('');
  const [weightText, setWeightText] = useState('');
  const [at, setAt] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [closing, setClosing] = useState(false);

  const steps: Step[] = [
    'sex',
    'born',
    'height',
    ...(needsWeight ? (['weight'] as const) : []),
    'activity',
    'aim',
    ...(answers.aim !== null && answers.aim !== Aim.MAINTAIN ? (['pace'] as const) : []),
    'protein',
    'style',
  ];
  const step = steps[Math.min(at, steps.length - 1)];
  const answered = complete(answers);
  const typedWeight = needsWeight ? answers.weight : null;

  const paceSets = step === 'pace' && answered ? [answered] : null;
  const proteinSets =
    step === 'protein' && answered ? PROTEIN_ORDER.map((proteinLevel) => ({ ...answered, proteinLevel })) : null;
  const styleSets = step === 'style' && answered ? STYLE_ORDER.map((dietStyle) => ({ ...answered, dietStyle })) : null;
  const pacePreview = usePreviews(paceSets, typedWeight);
  const proteinPreview = usePreviews(proteinSets, typedWeight);
  const stylePreview = usePreviews(styleSets, typedWeight);

  const setPace = useCallback((pace: number | null) => setAnswers((current) => ({ ...current, pace })), []);
  useStartingPace(answers.aim, answers.pace, pacePreview.previews?.[0] ?? null, setPace);

  const weightKnown = weights.data?.entries.length ? weights.data.trendOn(today) : answers.weight;

  const ready = (() => {
    if (step === 'sex') return answers.sex !== null;
    if (step === 'height') return answers.height !== null;
    if (step === 'weight') return answers.weight !== null;
    if (step === 'activity') return answers.activityLevel !== null;
    if (step === 'aim') return answers.aim !== null;
    if (step === 'pace') return answers.pace !== null && pacePreview.previews !== null;
    return true;
  })();

  const close = () => {
    Keyboard.dismiss();
    setClosing(true);
  };

  const finish = async () => {
    if (answered === null || busy) return;
    setBusy(true);
    setError(null);
    try {
      const proposal = await coachService.setUp(
        answered.sex,
        answered.birthDate,
        answered.height,
        answered.activityLevel,
        answered.aim,
        answered.pace,
        answered.proteinLevel,
        answered.dietStyle,
        typedWeight,
      );
      onChanged();
      const [expenditure, goal] = await Promise.all([coachService.expenditure(), goalService.goalOfDay(new Date())]);
      setResult({ proposal, expenditure, goal });
    } catch (failure) {
      setError(errorMessage(failure));
    } finally {
      setBusy(false);
    }
  };

  const next = () => {
    if (!ready || busy) return;
    if (at >= steps.length - 1) {
      void finish();
      return;
    }
    Keyboard.dismiss();
    setError(null);
    setAt(at + 1);
  };

  const back = () => {
    Keyboard.dismiss();
    setError(null);
    setAt(Math.max(0, at - 1));
  };

  const accept = async () => {
    if (result === null || busy) return;
    setBusy(true);
    setError(null);
    try {
      await coachService.acceptProposal(result.proposal);
      onChanged();
      close();
    } catch (failure) {
      setError(errorMessage(failure));
    } finally {
      setBusy(false);
    }
  };

  if (result !== null) {
    return (
      <Sheet
        closing={closing}
        locked={busy}
        onRequestClose={close}
        onClosed={onClosed}
        header={<SheetHeader title="Coach" />}>
        <FirstProposal
          proposal={result.proposal}
          expenditure={result.expenditure}
          goal={result.goal}
          busy={busy}
          error={error}
          onAccept={accept}
          onDecline={close}
        />
      </Sheet>
    );
  }

  const keyboardStep = step === 'height' || step === 'weight';
  return (
    <Sheet
      closing={closing}
      locked={busy}
      onRequestClose={close}
      onClosed={onClosed}
      header={
        <SheetHeader
          left={at === 0 ? <PillButton label="Cancel" onPress={close} disabled={busy} /> : <RoundBack onPress={back} disabled={busy} />}
          title="Coach"
          right={needsWeight === null ? undefined : <StepCount step={at + 1} of={steps.length} />}
        />
      }>
      {needsWeight === null ? (
        <LoadingState label="Getting the questions ready…" />
      ) : (
        <View style={{ flex: 1 }}>
          <Progress step={at + 1} of={steps.length} />
          <Animated.View key={step} entering={FadeIn.duration(motion.fade).reduceMotion(ReduceMotion.System)}>
            {step === 'sex' ? (
              <SexQuestion value={answers.sex} onChange={(sex) => setAnswers({ ...answers, sex })} />
            ) : step === 'born' ? (
              <BirthDateQuestion
                value={answers.birthDate}
                today={today}
                onChange={(birthDate) => setAnswers({ ...answers, birthDate })}
              />
            ) : step === 'height' ? (
              <HeightQuestion
                text={heightText}
                onChangeText={(text) => {
                  setHeightText(text);
                  const height = parseWholeInput(text);
                  const fits = height !== null && height >= HEIGHT_LIMITS.least && height <= HEIGHT_LIMITS.most;
                  setAnswers({ ...answers, height: fits ? height : null });
                }}
                onSubmit={next}
              />
            ) : step === 'weight' ? (
              <WeightQuestion
                text={weightText}
                onChangeText={(text) => {
                  const cleaned = cleanWeightInput(text);
                  setWeightText(cleaned);
                  setAnswers({ ...answers, weight: parseWeightInput(cleaned) });
                }}
                onSubmit={next}
              />
            ) : step === 'activity' ? (
              <ActivityQuestion
                value={answers.activityLevel}
                onChange={(activityLevel) => setAnswers({ ...answers, activityLevel })}
              />
            ) : step === 'aim' ? (
              <AimQuestion value={answers.aim} onChange={(aim) => setAnswers({ ...answers, aim, pace: null })} />
            ) : step === 'pace' && answers.aim !== null && answers.aim !== Aim.MAINTAIN && answers.pace !== null ? (
              <PaceQuestion
                aim={answers.aim}
                pace={answers.pace}
                preview={pacePreview.previews?.[0] ?? null}
                error={pacePreview.error}
                onChange={setPace}
              />
            ) : step === 'protein' ? (
              <ProteinQuestion
                value={answers.proteinLevel}
                weight={weightKnown ?? null}
                previews={proteinPreview.previews}
                error={proteinPreview.error}
                onChange={(proteinLevel) => setAnswers({ ...answers, proteinLevel })}
              />
            ) : step === 'style' ? (
              <StyleQuestion
                value={answers.dietStyle}
                previews={stylePreview.previews}
                error={stylePreview.error}
                onChange={(dietStyle) => setAnswers({ ...answers, dietStyle })}
              />
            ) : null}
          </Animated.View>
          {error ? <ErrorText message={error} /> : null}
          <View style={{ flex: 1, minHeight: keyboardStep ? spacing.lg : spacing.xl }} />
          <GoButton
            label={step === 'style' ? 'See my goal' : 'Next'}
            onPress={next}
            disabled={!ready}
            busy={busy}
          />
        </View>
      )}
    </Sheet>
  );
}
