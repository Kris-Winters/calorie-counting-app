import type { ReactNode } from 'react';
import { Pressable, type StyleProp, Text, View, type ViewStyle } from 'react-native';

import type { DaySummary } from '@/domain/shared/DaySummary';
import type { Nutrition } from '@/domain/shared/Nutrition';
import { formatCalories, formatWholeGrams, gramsAgainstGoal } from '@/helpers/format';
import { colors, sizes, spacing, type } from '@/theme';

import { Burger } from './burger';
import { TextButton } from './buttons';
import { Card, MACROS, OverPill } from './cards';

type Macro = (typeof MACROS)[number];

function Bar({
  value,
  goal,
  color,
  height,
  style,
}: {
  value: number;
  goal: number;
  color: string;
  height: number;
  style?: StyleProp<ViewStyle>;
}) {
  const over = value > goal;
  const filled = over ? goal / value : value > 0 ? value / goal : 0;
  const end = height / 2;
  return (
    <View
      style={[
        { flexDirection: 'row', height, borderRadius: end, overflow: 'hidden', backgroundColor: colors.soft },
        style,
      ]}>
      {filled > 0 ? (
        <View
          style={{
            width: `${filled * 100}%`,
            backgroundColor: color,
            borderTopRightRadius: over ? 0 : end,
            borderBottomRightRadius: over ? 0 : end,
          }}
        />
      ) : null}
      {over ? (
        <View
          style={{
            flex: 1,
            marginLeft: filled > 0 ? 1.5 : 0,
            backgroundColor: colors.over,
            borderTopRightRadius: end,
            borderBottomRightRadius: end,
          }}
        />
      ) : null}
    </View>
  );
}

function MacroLeft({ macro, total, goal }: { macro: Macro; total: number; goal: number }) {
  const shown = gramsAgainstGoal(total, goal);
  const { over } = shown;
  const difference = formatWholeGrams(shown.difference);
  const amount = `${difference} g ${over ? 'over' : 'left'}`;
  return (
    <View
      accessible
      accessibilityLabel={`${macro.label}: ${difference} grams ${over ? 'over' : 'left'}`}
      style={{ flex: 1, minWidth: 0 }}>
      <View style={{ height: 18, flexDirection: 'row', alignItems: 'center', gap: 3 }}>
        <Text style={[type.metaLetter, { color: macro.color, marginRight: 1 }]}>{macro.letter}</Text>
        {over ? (
          <OverPill label={amount} />
        ) : (
          <Text numberOfLines={1} style={[type.macroLeft, { flexShrink: 1 }]}>
            {amount}
          </Text>
        )}
      </View>
      <Bar value={shown.eaten} goal={shown.goal} color={macro.color} height={4} style={{ marginTop: 5 }} />
    </View>
  );
}

function DayMacros({ total }: { total: Nutrition }) {
  return (
    <View
      accessible
      accessibilityLabel={MACROS.map((macro) => `${formatWholeGrams(total[macro.key])} grams ${macro.label.toLowerCase()}`).join(', ')}
      style={{
        flexDirection: 'row',
        gap: 18,
        marginTop: 12,
        paddingTop: 10,
        borderTopWidth: 1,
        borderTopColor: colors.soft,
      }}>
      {MACROS.map((macro) => (
        <Text key={macro.key} style={type.dayMacro}>
          <Text style={[type.dayMacroLetter, { color: macro.color }]}>{macro.letter}</Text> {formatWholeGrams(total[macro.key])}
          <Text style={type.dayMacroUnit}>g</Text>
        </Text>
      ))}
    </View>
  );
}

function GoalLink({ label, spoken, onPress }: { label: string; spoken: string; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={spoken}
      onPress={onPress}
      hitSlop={{ top: 12, bottom: 12, left: 6, right: 12 }}
      style={({ pressed }) => ({ opacity: pressed ? 0.5 : 1 })}>
      <Text style={type.goalLink}>{label}</Text>
    </Pressable>
  );
}

function Top({ children }: { children: ReactNode }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
      <View style={{ flex: 1 }}>{children}</View>
      <Burger size={sizes.burgerGoalCard} />
    </View>
  );
}

function Sub({ text, link }: { text: string; link?: ReactNode }) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', marginTop: 3 }}>
      <Text style={type.goalSub}>
        {text}
        {link ? ' · ' : ''}
      </Text>
      {link}
    </View>
  );
}

function Big({ number, color, children }: { number: string; color?: string; children: ReactNode }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'baseline' }}>
      <Text style={[type.goalBig, color ? { color } : null]}>{number}</Text>
      {children}
    </View>
  );
}

function WithGoal({
  total,
  goal,
  isToday,
  onOpenGoal,
}: {
  total: Nutrition;
  goal: Nutrition;
  isToday: boolean;
  onOpenGoal: () => void;
}) {
  const left = goal.calories - total.calories;
  const over = left < 0;
  const eaten = `${formatCalories(total.calories)} eaten of ${formatCalories(goal.calories)}`;
  return (
    <>
      <Top>
        <View accessible accessibilityLabel={`${formatCalories(Math.abs(left))} kcal ${over ? 'over' : 'left'}. ${eaten} kcal.`}>
          <Big number={formatCalories(Math.abs(left))} color={over ? undefined : colors.green}>
            {over ? (
              <View style={{ alignSelf: 'center', marginLeft: 9 }}>
                <OverPill label="kcal over" size="md" />
              </View>
            ) : (
              <Text style={[type.goalUnit, { marginLeft: 6 }]}>kcal left</Text>
            )}
          </Big>
        </View>
        <Sub text={eaten} link={isToday ? <GoalLink label="Goal ›" spoken="Change the daily goal" onPress={onOpenGoal} /> : undefined} />
      </Top>
      <Bar value={total.calories} goal={goal.calories} color={colors.green} height={6} style={{ marginTop: 8, marginBottom: 10 }} />
      <View style={{ flexDirection: 'row', gap: 12 }}>
        {MACROS.map((macro) => (
          <MacroLeft key={macro.key} macro={macro} total={total[macro.key]} goal={goal[macro.key]} />
        ))}
      </View>
    </>
  );
}

function WithoutGoal({ total, isToday, onOpenGoal }: { total: Nutrition; isToday: boolean; onOpenGoal: () => void }) {
  return (
    <>
      <Top>
        <Big number={formatCalories(total.calories)}>
          <Text style={[type.goalUnit, { marginLeft: 6 }]}>kcal eaten</Text>
        </Big>
        {isToday ? (
          <Sub text="No daily goal yet" link={<GoalLink label="Set one ›" spoken="Set a daily goal" onPress={onOpenGoal} />} />
        ) : (
          <Sub text="No goal on this day" />
        )}
      </Top>
      <DayMacros total={total} />
    </>
  );
}

export function GoalCard({
  summary,
  error,
  isToday,
  onRetry,
  onOpenGoal,
}: {
  summary: DaySummary | undefined;
  error: string | undefined;
  isToday: boolean;
  onRetry: () => void;
  onOpenGoal: () => void;
}) {
  let content: ReactNode;
  if (summary !== undefined) {
    content =
      summary.goal === null ? (
        <WithoutGoal total={summary.total} isToday={isToday} onOpenGoal={onOpenGoal} />
      ) : (
        <WithGoal total={summary.total} goal={summary.goal} isToday={isToday} onOpenGoal={onOpenGoal} />
      );
  } else if (error !== undefined) {
    content = (
      <Top>
        <Text style={type.label}>I couldn&apos;t add up this day.</Text>
        <Text selectable numberOfLines={2} style={[type.goalSub, { marginTop: 3 }]}>
          {error}
        </Text>
        <View style={{ marginLeft: -6, marginTop: spacing.xxs }}>
          <TextButton label="Try again" size="sm" onPress={onRetry} />
        </View>
      </Top>
    );
  } else {
    content = (
      <Top>
        <Big number="–">
          <Text style={[type.goalUnit, { marginLeft: 6 }]}>kcal</Text>
        </Big>
        <Sub text="Adding up the day…" />
      </Top>
    );
  }

  return (
    <Card style={{ marginTop: 12, paddingTop: 12, paddingBottom: 12, paddingLeft: 16, paddingRight: 14 }}>
      {content}
    </Card>
  );
}
