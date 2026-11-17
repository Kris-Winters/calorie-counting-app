import { TopTabs } from 'expo-router/js-top-tabs';

import { TabPill } from '@/components/nav-bar';
import { TabCoverProvider } from '@/components/tab-cover';
import { colors } from '@/theme';

export default function TabsLayout() {
  return (
    <TabCoverProvider>
      {(covered) => (
        <TopTabs
          tabBarPosition="bottom"
          tabBar={(props) => <TabPill {...props} hidden={covered.pill} />}
          screenOptions={{ swipeEnabled: !covered.swipe, sceneStyle: { backgroundColor: colors.page } }}>
          <TopTabs.Screen name="index" options={{ title: 'Dashboard' }} />
          <TopTabs.Screen name="day" options={{ title: 'Day' }} />
          <TopTabs.Screen name="settings" options={{ title: 'Settings' }} />
        </TopTabs>
      )}
    </TabCoverProvider>
  );
}
