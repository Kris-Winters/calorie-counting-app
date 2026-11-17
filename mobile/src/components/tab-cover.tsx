import { useIsFocused } from 'expo-router';
import { createContext, type ReactNode, use, useEffect, useState } from 'react';

type Covers = ReadonlyMap<symbol, { hidesPill: boolean }>;

type TabCover = {
  set: (id: symbol, hidesPill: boolean) => void;
  remove: (id: symbol) => void;
};

const TabCoverContext = createContext<TabCover | null>(null);

export function TabCoverProvider({ children }: { children: (covered: { swipe: boolean; pill: boolean }) => ReactNode }) {
  const [covers, setCovers] = useState<Covers>(new Map());
  const [cover] = useState<TabCover>(() => ({
    set: (id, hidesPill) => setCovers((current) => new Map(current).set(id, { hidesPill })),
    remove: (id) =>
      setCovers((current) => {
        const next = new Map(current);
        next.delete(id);
        return next;
      }),
  }));
  const covered = {
    swipe: covers.size > 0,
    pill: [...covers.values()].some((entry) => entry.hidesPill),
  };
  return <TabCoverContext value={cover}>{children(covered)}</TabCoverContext>;
}

// While a sheet, a pop-up or the Dashboard's edit state is open, a swipe must not page to another tab.
export function useCoverTabs(covered: boolean, { hidesPill = true }: { hidesPill?: boolean } = {}) {
  const cover = use(TabCoverContext);
  const focused = useIsFocused();
  const [id] = useState(() => Symbol('tab cover'));
  const active = covered && focused;

  useEffect(() => {
    if (cover === null || !active) return;
    cover.set(id, hidesPill);
    return () => cover.remove(id);
  }, [cover, id, active, hidesPill]);
}
