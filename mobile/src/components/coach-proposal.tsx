import { Text, View } from 'react-native';

import type { GoalProposal } from '@/coaching/domain/shared/GoalProposal';
import type { Nutrition } from '@/domain/shared/Nutrition';
import { sameGoal } from '@/helpers/coach';
import { formatCalories } from '@/helpers/format';
import { colors, radius, shadows, sizes, spacing, type } from '@/theme';

import { SheetIntro } from './burger';
import { PressableScale } from './buttons';
import { Card, ErrorText } from './cards';
import { BurnCard, GoalStaysCard, GoalStaysIntro, GoButton, MacroCapsules, NewGoalCard, QuietButton } from './coach-parts';

// The first proposal, after the last question. A no changes nothing; the coach stays set up.
export function FirstProposal({
  proposal,
  expenditure,
  goal,
  busy,
  error,
  onAccept,
  onDecline,
}: {
  proposal: GoalProposal;
  expenditure: number;
  goal: Nutrition | null;
  busy: boolean;
  error: string | null;
  onAccept: () => void;
  onDecline: () => void;
}) {
  if (goal !== null && sameGoal(proposal, goal)) {
    return (
      <View style={{ flex: 1 }}>
        <GoalStaysIntro text="It matches the goal you have. Keep it going!" />
        <GoalStaysCard expenditure={expenditure} goal={goal} />
        <View style={{ flex: 1, minHeight: spacing.xl }} />
        <GoButton label="Got it" onPress={onDecline} />
      </View>
    );
  }
  return (
    <View style={{ flex: 1 }}>
      <SheetIntro title="Here's your goal" text="From your answers. Say yes and it counts from today." />
      <BurnCard expenditure={expenditure} />
      <View style={{ height: 10 }} />
      <NewGoalCard proposal={proposal} now={goal} />
      {error ? <ErrorText message={error} /> : null}
      <View style={{ flex: 1, minHeight: spacing.xl }} />
      <GoButton label="Use this goal" onPress={onAccept} busy={busy} />
      <View style={{ height: 6 }} />
      <QuietButton
        label={goal ? `No, keep ${formatCalories(goal.calories)} kcal` : 'Not now'}
        onPress={onDecline}
        disabled={busy}
      />
    </View>
  );
}

function SmallButton({
  label,
  onPress,
  go,
  busy,
  disabled,
}: {
  label: string;
  onPress: () => void;
  go?: boolean;
  busy?: boolean;
  disabled?: boolean;
}) {
  return (
    <View style={{ flex: 1 }}>
      <PressableScale
        label={label}
        onPress={onPress}
        busy={busy}
        disabled={disabled}
        style={{
          height: sizes.pill,
          borderRadius: radius.full,
          alignItems: 'center',
          justifyContent: 'center',
          paddingHorizontal: 12,
          backgroundColor: go ? colors.green : colors.surface,
          boxShadow: go ? shadows.go : shadows.card,
        }}>
        <Text numberOfLines={1} style={[type.label, { fontFamily: type.link.fontFamily, color: go ? colors.onGreen : colors.ink }]}>
          {label}
        </Text>
      </PressableScale>
    </View>
  );
}

const PROPOSAL_RING = 'inset 0 0 0 2px #A9D7BB';

// A proposal after a changed answer, on top of the coach sheet.
export function ChangedProposalCard({
  proposal,
  goal,
  busy,
  onAccept,
  onDecline,
}: {
  proposal: GoalProposal;
  goal: Nutrition | null;
  busy: boolean;
  onAccept: () => void;
  onDecline: () => void;
}) {
  const stays = goal !== null && sameGoal(proposal, goal);
  return (
    <Card style={{ paddingVertical: 14, paddingHorizontal: 15, boxShadow: `${PROPOSAL_RING}, ${shadows.card}` }}>
      <Text style={type.coachLabel}>{stays ? 'Your goal stays' : 'New goal from your answers'}</Text>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 5, marginTop: 6 }}>
        <Text style={[type.coachHuge, { fontSize: 30, lineHeight: 34 }]}>{formatCalories(proposal.calories)}</Text>
        <Text style={[type.coachUnit, { flex: 1 }]}>kcal a day</Text>
        {!stays && goal ? <Text style={type.footnote}>now {formatCalories(goal.calories)}</Text> : null}
      </View>
      <View style={{ marginTop: 8 }}>
        <MacroCapsules goal={proposal} />
      </View>
      <View style={{ flexDirection: 'row', gap: 8, marginTop: 13 }}>
        {stays ? (
          <SmallButton label="Got it" go onPress={onDecline} />
        ) : (
          <>
            <SmallButton label="Use it" go onPress={onAccept} busy={busy} />
            <SmallButton
              label={goal ? `No, keep ${formatCalories(goal.calories)}` : 'Not now'}
              onPress={onDecline}
              disabled={busy}
            />
          </>
        )}
      </View>
    </Card>
  );
}
