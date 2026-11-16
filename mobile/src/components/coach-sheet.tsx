import { useCallback, useState } from 'react';
import { Keyboard, Pressable, Text, View } from 'react-native';
import Animated, { FadeIn, ReduceMotion } from 'react-native-reanimated';

import { Aim } from '@/coaching/domain/coach-profile/Aim';
import type { CoachProfile } from '@/coaching/domain/coach-profile/CoachProfile';
import type { GoalProposal } from '@/coaching/domain/shared/GoalProposal';
import {
  ACTIVITY_LEVELS,
  AIMS,
  DIET_STYLES,
  formatBirthDate,
  formatPace,
  HEIGHT_LIMITS,
  labelOf,
  PROTEIN_LEVELS,
  SEXES,
} from '@/helpers/coach';
import { errorMessage } from '@/helpers/error-message';
import { formatCalories, formatWholeGrams, startOfDay } from '@/helpers/format';
import { useLoader } from '@/helpers/use-loader';
import { coachService } from '@/setup/coach-service';
import { goalService } from '@/setup/goal-service';
import { colors, motion, spacing, type } from '@/theme';

import { PillButton } from './buttons';
import { Card, ErrorText, SectionLabel } from './cards';
import { BurnCard, GoButton, MacroCapsules, QuietButton } from './coach-parts';
import { ChangedProposalCard } from './coach-proposal';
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
  STYLE_ORDER,
  StyleQuestion,
  usePreviews,
  useStartingPace,
} from './coach-questions';
import { ErrorState, LoadingState } from './screen-state';
import { Sheet, SheetHeader } from './sheet';

type AnswerKey = 'sex' | 'born' | 'height' | 'activity' | 'aim' | 'pace' | 'protein' | 'style';

function answersOf(profile: CoachProfile): Answers {
  return {
    sex: profile.sex,
    birthDate: profile.birthDate,
    height: profile.height,
    weight: null,
    activityLevel: profile.activityLevel,
    aim: profile.aim,
    pace: profile.pace,
    proteinLevel: profile.proteinLevel,
    dietStyle: profile.dietStyle,
  };
}

async function loadCoach() {
  const profile = await coachService.profile();
  if (profile === null) return null;
  const [expenditure, goal, preview] = await Promise.all([
    coachService.expenditure(),
    goalService.goalOfDay(new Date()),
    coachService.preview(
      profile.sex,
      profile.birthDate,
      profile.height,
      profile.activityLevel,
      profile.aim,
      profile.pace,
      profile.proteinLevel,
      profile.dietStyle,
      null,
    ),
  ]);
  return { profile, expenditure, goal, protein: preview.proposal.protein };
}

export function CoachSheet({ onChanged, onClosed }: { onChanged: () => void; onClosed: () => void }) {
  const coach = useLoader('coach sheet', loadCoach);
  const [editing, setEditing] = useState<AnswerKey | null>(null);
  const [proposal, setProposal] = useState<GoalProposal | null>(null);
  const [changed, setChanged] = useState<AnswerKey | null>(null);
  const [busy, setBusy] = useState<'accept' | 'turn' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [closing, setClosing] = useState(false);
  const data = coach.data;

  const run = async (kind: 'accept' | 'turn', action: () => Promise<void>) => {
    if (busy) return;
    setBusy(kind);
    setError(null);
    try {
      await action();
      onChanged();
      coach.reload();
    } catch (failure) {
      setError(errorMessage(failure));
    } finally {
      setBusy(null);
    }
  };

  const settle = () => {
    setProposal(null);
    setChanged(null);
  };

  return (
    <>
      <Sheet
        closing={closing}
        locked={busy !== null}
        onRequestClose={() => setClosing(true)}
        onClosed={onClosed}
        header={
          <SheetHeader
            title="Coach"
            right={<PillButton label="Done" onPress={() => setClosing(true)} disabled={busy !== null} />}
          />
        }>
        {data === undefined ? (
          coach.error ? (
            <ErrorState title="I couldn't open the coach." message={coach.error} onRetry={coach.reload} />
          ) : (
            <LoadingState label="Opening the coach…" />
          )
        ) : data === null ? null : (
          <Animated.View entering={FadeIn.duration(motion.fade).reduceMotion(ReduceMotion.System)}>
            {proposal !== null ? (
              <ChangedProposalCard
                proposal={proposal}
                goal={data.goal}
                busy={busy === 'accept'}
                onAccept={() =>
                  run('accept', async () => {
                    await coachService.acceptProposal(proposal);
                    settle();
                  })
                }
                onDecline={settle}
              />
            ) : (
              <BurnCard expenditure={data.expenditure} />
            )}
            <SectionLabel>Your answers</SectionLabel>
            <AnswerRows
              profile={data.profile}
              protein={data.protein}
              changed={changed}
              onOpen={(key) => {
                setError(null);
                setEditing(key);
              }}
            />
            {error ? <ErrorText message={error} /> : null}
            <View style={{ marginTop: 10 }}>
              {data.profile.isOn ? (
                <QuietButton
                  label="Turn off coach"
                  tone="danger"
                  busy={busy === 'turn'}
                  onPress={() => run('turn', () => coachService.turnOff())}
                />
              ) : (
                <QuietButton
                  label="Turn on coach"
                  tone="green"
                  busy={busy === 'turn'}
                  onPress={() => run('turn', () => coachService.turnOn())}
                />
              )}
            </View>
          </Animated.View>
        )}
      </Sheet>
      {editing !== null && data ? (
        <AnswerSheet
          which={editing}
          profile={data.profile}
          onSaved={(next) => {
            setProposal(next);
            setChanged(editing);
            onChanged();
            coach.reload();
          }}
          onClosed={() => setEditing(null)}
        />
      ) : null}
    </>
  );
}

function AnswerRows({
  profile,
  protein,
  changed,
  onOpen,
}: {
  profile: CoachProfile;
  protein: number;
  changed: AnswerKey | null;
  onOpen: (key: AnswerKey) => void;
}) {
  const rows: { key: AnswerKey; label: string; value: string; unit?: string }[] = [
    { key: 'sex', label: 'Sex', value: labelOf(SEXES, profile.sex) },
    { key: 'born', label: 'Born', value: formatBirthDate(profile.birthDate) },
    { key: 'height', label: 'Height', value: String(profile.height), unit: ' cm' },
    { key: 'activity', label: 'Activity', value: labelOf(ACTIVITY_LEVELS, profile.activityLevel) },
    { key: 'aim', label: 'Aim', value: labelOf(AIMS, profile.aim) },
    ...(profile.pace !== null ? [{ key: 'pace' as const, label: 'Pace', value: formatPace(profile.pace), unit: ' kg a week' }] : []),
    {
      key: 'protein',
      label: 'Protein',
      value: labelOf(PROTEIN_LEVELS, profile.proteinLevel),
      unit: ` · ${formatWholeGrams(protein)} g`,
    },
    { key: 'style', label: 'Style', value: labelOf(DIET_STYLES, profile.dietStyle) },
  ];
  return (
    <Card style={{ overflow: 'hidden' }}>
      {rows.map((row, index) => (
        <Pressable
          key={row.key}
          accessibilityRole="button"
          accessibilityLabel={`${row.label}, ${row.value}${row.unit ?? ''}`}
          accessibilityHint={`Changes your ${row.label.toLowerCase()}`}
          onPress={() => onOpen(row.key)}
          style={({ pressed }) => ({
            minHeight: 43,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 8,
            paddingHorizontal: 14,
            borderTopWidth: index === 0 ? 0 : 1,
            borderColor: colors.track,
            backgroundColor: pressed ? colors.soft : 'transparent',
          })}>
          <Text style={[type.coachAnswer, { flex: 1 }]}>{row.label}</Text>
          <Text numberOfLines={1} style={[type.coachAnswerValue, changed === row.key ? { color: colors.green } : null]}>
            {row.value}
            {row.unit ? <Text style={type.coachAnswerUnit}>{row.unit}</Text> : null}
          </Text>
          <Text style={[type.itemChevron, { marginLeft: -2 }]}>›</Text>
        </Pressable>
      ))}
    </Card>
  );
}

// One answer as a sheet of its own, with the coach's numbers while it is changed.
function AnswerSheet({
  which,
  profile,
  onSaved,
  onClosed,
}: {
  which: AnswerKey;
  profile: CoachProfile;
  onSaved: (proposal: GoalProposal) => void;
  onClosed: () => void;
}) {
  const today = startOfDay(new Date());
  const [answers, setAnswers] = useState<Answers>(() => answersOf(profile));
  const [heightText, setHeightText] = useState(String(profile.height));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [closing, setClosing] = useState(false);
  const answered = complete(answers);

  const showsPace = (which === 'pace' || which === 'aim') && answers.aim !== null && answers.aim !== Aim.MAINTAIN;
  const single = answered && which !== 'protein' && which !== 'style' ? [answered] : null;
  const preview = usePreviews(single, null);
  const proteinPreview = usePreviews(
    which === 'protein' && answered ? PROTEIN_ORDER.map((proteinLevel) => ({ ...answered, proteinLevel })) : null,
    null,
  );
  const stylePreview = usePreviews(
    which === 'style' && answered ? STYLE_ORDER.map((dietStyle) => ({ ...answered, dietStyle })) : null,
    null,
  );
  const setPace = useCallback((pace: number | null) => setAnswers((current) => ({ ...current, pace })), []);
  const editsPace = which === 'aim' || which === 'pace';
  useStartingPace(answers.aim, answers.pace, editsPace ? (preview.previews?.[0] ?? null) : null, setPace);

  const changed = (() => {
    if (answered === null) return false;
    if (which === 'sex') return answered.sex !== profile.sex;
    if (which === 'born') return answered.birthDate.getTime() !== profile.birthDate.getTime();
    if (which === 'height') return answered.height !== profile.height;
    if (which === 'activity') return answered.activityLevel !== profile.activityLevel;
    if (which === 'aim' || which === 'pace') {
      return answered.aim !== profile.aim || answered.pace !== profile.pace;
    }
    if (which === 'protein') return answered.proteinLevel !== profile.proteinLevel;
    return answered.dietStyle !== profile.dietStyle;
  })();
  const paceReady = !showsPace || preview.previews !== null;

  const close = () => {
    Keyboard.dismiss();
    setClosing(true);
  };

  const save = async () => {
    if (answered === null || !changed || busy) return;
    setBusy(true);
    setError(null);
    try {
      let proposal: GoalProposal;
      if (which === 'sex' || which === 'born' || which === 'height') {
        proposal = await coachService.changeBody(answered.sex, answered.birthDate, answered.height);
      } else if (which === 'activity') {
        proposal = await coachService.changeActivityLevel(answered.activityLevel);
      } else if (which === 'aim' || which === 'pace') {
        proposal = await coachService.changeAim(answered.aim, answered.pace);
      } else if (which === 'protein') {
        proposal = await coachService.changeProteinLevel(answered.proteinLevel);
      } else {
        proposal = await coachService.changeDietStyle(answered.dietStyle);
      }
      onSaved(proposal);
      close();
    } catch (failure) {
      setError(errorMessage(failure));
    } finally {
      setBusy(false);
    }
  };

  const pace =
    showsPace && answers.aim !== null && answers.aim !== Aim.MAINTAIN && answers.pace !== null ? (
      <PaceQuestion
        aim={answers.aim}
        pace={answers.pace}
        preview={preview.previews?.[0] ?? null}
        error={preview.error}
        onChange={setPace}
        heading={which === 'pace'}
      />
    ) : null;

  return (
    <Sheet
      closing={closing}
      locked={busy}
      onRequestClose={close}
      onClosed={onClosed}
      header={<SheetHeader left={<PillButton label="Cancel" onPress={close} disabled={busy} />} title="Coach" />}>
      <View style={{ flex: 1, paddingTop: 4 }}>
        {which === 'sex' ? (
          <SexQuestion value={answers.sex} onChange={(sex) => setAnswers({ ...answers, sex })} />
        ) : which === 'born' ? (
          <BirthDateQuestion
            value={answers.birthDate}
            today={today}
            onChange={(birthDate) => setAnswers({ ...answers, birthDate })}
          />
        ) : which === 'height' ? (
          <HeightQuestion
            text={heightText}
            onChangeText={(text) => {
              setHeightText(text);
              const height = text === '' ? null : Number(text);
              const fits = height !== null && height >= HEIGHT_LIMITS.least && height <= HEIGHT_LIMITS.most;
              setAnswers({ ...answers, height: fits ? height : null });
            }}
            onSubmit={save}
          />
        ) : which === 'activity' ? (
          <ActivityQuestion
            value={answers.activityLevel}
            onChange={(activityLevel) => setAnswers({ ...answers, activityLevel })}
          />
        ) : which === 'aim' ? (
          <>
            <AimQuestion
              value={answers.aim}
              onChange={(aim) => setAnswers({ ...answers, aim, pace: aim === profile.aim ? profile.pace : null })}
            />
            {pace ? (
              <View style={{ marginTop: spacing.md }}>
                <Text style={[type.coachLabel, { marginBottom: spacing.sm, marginLeft: 6 }]}>How fast?</Text>
                {pace}
              </View>
            ) : null}
          </>
        ) : which === 'pace' ? (
          pace
        ) : which === 'protein' ? (
          <ProteinQuestion
            value={answers.proteinLevel}
            weight={null}
            previews={proteinPreview.previews}
            error={proteinPreview.error}
            onChange={(proteinLevel) => setAnswers({ ...answers, proteinLevel })}
          />
        ) : (
          <StyleQuestion
            value={answers.dietStyle}
            previews={stylePreview.previews}
            error={stylePreview.error}
            onChange={(dietStyle) => setAnswers({ ...answers, dietStyle })}
          />
        )}
        {which === 'sex' || which === 'born' || which === 'height' || which === 'activity' ? (
          <PreviewCard proposal={preview.previews?.[0]?.proposal ?? null} changed={changed} error={preview.error} />
        ) : null}
        {error ? <ErrorText message={error} /> : null}
        <View style={{ flex: 1, minHeight: spacing.xl }} />
        <GoButton label="Save" onPress={save} disabled={!changed || !paceReady || answered === null} busy={busy} />
      </View>
    </Sheet>
  );
}

function PreviewCard({
  proposal,
  changed,
  error,
}: {
  proposal: GoalProposal | null;
  changed: boolean;
  error: string | null;
}) {
  if (error) return <ErrorText message={error} />;
  return (
    <Card style={{ marginTop: 12, paddingVertical: 13, paddingHorizontal: 15, opacity: proposal ? 1 : 0.5 }}>
      <Text style={type.coachLabel}>{changed ? 'Your goal would be' : 'Your goal from these answers'}</Text>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 5, marginTop: 5, marginBottom: 8 }}>
        <Text style={[type.coachBig, { fontSize: 24, lineHeight: 28 }]}>{proposal ? formatCalories(proposal.calories) : '–'}</Text>
        <Text style={type.coachUnit}>kcal a day</Text>
      </View>
      {proposal ? <MacroCapsules goal={proposal} /> : <View style={{ height: 18 }} />}
    </Card>
  );
}
