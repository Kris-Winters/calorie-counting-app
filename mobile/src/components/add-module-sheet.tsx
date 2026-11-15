import { type ReactNode, useState } from 'react';
import { Text, useWindowDimensions, View } from 'react-native';

import { type Layout, type ModuleKey, moduleOf, moduleWidth } from '@/helpers/dashboard-layout';
import { colors, gradients, radius, shadows, sizes, spacing, type } from '@/theme';

import { BurgerSays } from './burger';
import { CloseButton, PressableScale } from './buttons';
import { Card } from './cards';
import { dashboardWidth, ModuleBody } from './dashboard-modules';
import { Icon } from './icon';
import { Sheet, SheetHeader } from './sheet';

const CARD_PADDING = 8;
const BOX_PADDING = 10;
const FADE = 40;

function Preview({ moduleKey, children }: { moduleKey: ModuleKey; children: ReactNode }) {
  const { width: windowWidth } = useWindowDimensions();
  const [height, setHeight] = useState(0);
  const full = dashboardWidth(windowWidth);
  const room = windowWidth - 2 * spacing.sheet - 2 * CARD_PADDING - 2 * BOX_PADDING;
  const scale = Math.min(1, room / full);
  const shown = Math.min(height * scale, sizes.modulePreview);
  const cut = height * scale > sizes.modulePreview;

  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{
        padding: BOX_PADDING,
        borderRadius: radius.insetStrip,
        borderCurve: 'continuous',
        backgroundColor: colors.insetStrip,
        pointerEvents: 'none',
      }}>
      <View style={{ height: shown, overflow: cut ? 'hidden' : 'visible' }}>
        <View
          onLayout={(event) => setHeight(event.nativeEvent.layout.height)}
          style={{ position: 'absolute', top: 0, left: 0, transformOrigin: 'top left', transform: [{ scale }] }}>
          <ModuleBody moduleKey={moduleKey} width={moduleWidth(moduleKey, full, sizes.dashboardGap)}>
            {children}
          </ModuleBody>
        </View>
        {cut ? (
          <View
            style={{
              position: 'absolute',
              left: -BOX_PADDING,
              right: -BOX_PADDING,
              bottom: 0,
              height: FADE,
              backgroundImage: gradients.previewFade,
            }}
          />
        ) : null}
      </View>
    </View>
  );
}

export function AddModuleSheet({
  modules,
  renderModule,
  onAdd,
  onClosed,
}: {
  modules: Layout;
  renderModule: (key: ModuleKey) => ReactNode;
  onAdd: (key: ModuleKey) => void;
  onClosed: () => void;
}) {
  const [closing, setClosing] = useState(false);
  const [offered] = useState(modules);

  const add = (key: ModuleKey) => {
    if (closing) return;
    onAdd(key);
    setClosing(true);
  };

  return (
    <Sheet
      closing={closing}
      onRequestClose={() => setClosing(true)}
      onClosed={onClosed}
      header={
        <SheetHeader
          left={
            <Text accessibilityRole="header" style={type.sheetTitle}>
              Add a module
            </Text>
          }
          right={<CloseButton onPress={() => setClosing(true)} />}
        />
      }>
      <View style={{ gap: sizes.dashboardGap, paddingTop: spacing.xs }}>
        {offered.map((key) => {
          const { name, about } = moduleOf(key);
          return (
            <PressableScale key={key} label={`Add ${name}. ${about}.`} onPress={() => add(key)} hitSlop={0}>
              <Card style={{ padding: CARD_PADDING, paddingBottom: 0 }}>
                <Preview moduleKey={key}>{renderModule(key)}</Preview>
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 12,
                    paddingVertical: 12,
                    paddingLeft: 8,
                    paddingRight: 6,
                  }}>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text numberOfLines={1} style={type.moduleName}>
                      {name}
                    </Text>
                    <Text numberOfLines={1} style={type.moduleAbout}>
                      {about}
                    </Text>
                  </View>
                  <View
                    style={{
                      width: sizes.pill,
                      height: sizes.pill,
                      borderRadius: sizes.pill / 2,
                      alignItems: 'center',
                      justifyContent: 'center',
                      backgroundColor: colors.green,
                      boxShadow: shadows.go,
                    }}>
                    <Icon name="plus" size={19} color={colors.onGreen} />
                  </View>
                </View>
              </Card>
            </PressableScale>
          );
        })}
      </View>
      <View style={{ marginTop: 'auto', paddingTop: spacing.lg }}>
        <BurgerSays size={sizes.burgerDaySays} small>
          {offered.length === 1 ? 'Want it back?' : 'Want one back?'}
        </BurgerSays>
      </View>
    </Sheet>
  );
}
