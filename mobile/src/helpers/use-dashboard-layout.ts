import Storage from 'expo-sqlite/kv-store';
import { useState } from 'react';

import { defaultLayout, type Layout, readLayout, writeLayout } from '@/helpers/dashboard-layout';

const STORAGE_KEY = 'dashboard-layout';

function keptLayout(): Layout {
  try {
    return readLayout(Storage.getItemSync(STORAGE_KEY));
  } catch {
    return defaultLayout();
  }
}

export type DashboardLayout = {
  layout: Layout;
  notKept: boolean;
  show: (layout: Layout) => void;
  keep: (layout: Layout) => void;
};

// `show` changes what is on screen, for a module that is still being dragged. `keep` also stores it.
export function useDashboardLayout(): DashboardLayout {
  const [layout, setLayout] = useState(keptLayout);
  const [notKept, setNotKept] = useState(false);

  const keep = (next: Layout) => {
    setLayout(next);
    Storage.setItem(STORAGE_KEY, writeLayout(next)).then(
      () => setNotKept(false),
      () => setNotKept(true),
    );
  };

  return { layout, notKept, show: setLayout, keep };
}
