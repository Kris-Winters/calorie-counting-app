export const MODULES = [
  { key: 'week', name: 'This week', about: 'Seven days, and the goal of the one you pick', size: 'full' },
  { key: 'trend', name: 'Calories trend', about: 'Your average day, last 30 days', size: 'half' },
  { key: 'within', name: 'Days within goal', about: 'The days of this week that stayed within', size: 'half' },
  { key: 'micros', name: 'Micros', about: 'Caffeine, fibre, sugar and salt today', size: 'full' },
  { key: 'caffeine', name: 'Caffeine', about: 'How much is still in you, and at bedtime', size: 'full' },
  { key: 'weight', name: 'Body weight', about: 'Your weight today, and its line', size: 'half' },
] as const;

export type DashboardModule = (typeof MODULES)[number];
export type ModuleKey = DashboardModule['key'];
export type Layout = readonly ModuleKey[];

const KEYS: Layout = MODULES.map((module) => module.key);

export function moduleOf(key: ModuleKey): DashboardModule {
  return MODULES.find((module) => module.key === key)!;
}

function isHalf(key: ModuleKey): boolean {
  return moduleOf(key).size === 'half';
}

function insert(layout: Layout, at: number, key: ModuleKey): Layout {
  return [...layout.slice(0, at), key, ...layout.slice(at)];
}

function isModuleKey(value: unknown): value is ModuleKey {
  return KEYS.some((key) => key === value);
}

export function defaultLayout(): Layout {
  return KEYS;
}

export function offModules(layout: Layout): Layout {
  return KEYS.filter((key) => !layout.includes(key));
}

// A module that is in neither list did not exist when the layout was kept, so it starts on.
export function readLayout(stored: string | null): Layout {
  if (stored === null) return KEYS;
  let kept: unknown;
  try {
    kept = JSON.parse(stored);
  } catch {
    return KEYS;
  }
  if (typeof kept !== 'object' || kept === null) return KEYS;
  const { on, off } = kept as { on?: unknown; off?: unknown };
  if (!Array.isArray(on) || !Array.isArray(off)) return KEYS;
  const shown = on.filter(isModuleKey).filter((key, index, all) => all.indexOf(key) === index);
  const added = KEYS.filter((key) => !shown.includes(key) && !off.includes(key));
  return [...shown, ...added];
}

export function writeLayout(layout: Layout): string {
  return JSON.stringify({ on: layout, off: offModules(layout) });
}

export function addModule(layout: Layout, key: ModuleKey): Layout {
  return layout.includes(key) ? layout : [...layout, key];
}

export function removeModule(layout: Layout, key: ModuleKey): Layout {
  return layout.filter((other) => other !== key);
}

// Two half modules that follow each other share a row. Every other module has a row of its own.
function rowsOf(layout: Layout): ModuleKey[][] {
  const rows: ModuleKey[][] = [];
  for (const key of layout) {
    const last = rows[rows.length - 1];
    if (last !== undefined && last.length === 1 && isHalf(last[0]) && isHalf(key)) last.push(key);
    else rows.push([key]);
  }
  return rows;
}

// Where a dragged module lands when it is held over another one. A half module takes the place of
// a half module. Anything else goes above or below the whole row, so two halves are never split.
export function dropLayout(layout: Layout, dragged: ModuleKey, over: ModuleKey, above: boolean): Layout {
  if (dragged === over || !layout.includes(dragged) || !layout.includes(over)) return layout;
  const rest = layout.filter((key) => key !== dragged);
  if (isHalf(dragged) && isHalf(over)) return insert(rest, layout.indexOf(over), dragged);
  const row = rowsOf(rest).find((keys) => keys.includes(over))!;
  const at = above ? rest.indexOf(row[0]) : rest.indexOf(row[row.length - 1]) + 1;
  return insert(rest, at, dragged);
}

export type PlacedModule = { key: ModuleKey; x: number; y: number; width: number; height: number };

export function moduleWidth(key: ModuleKey, width: number, gap: number): number {
  return isHalf(key) ? Math.floor((width - gap) / 2) : width;
}

// Where each module sits on a Dashboard of the given width. A row is as high as its highest module.
export function placeModules(
  layout: Layout,
  heights: Partial<Record<ModuleKey, number>>,
  width: number,
  gap: number,
): PlacedModule[] {
  const placed: PlacedModule[] = [];
  let y = 0;
  for (const row of rowsOf(layout)) {
    const height = Math.max(...row.map((key) => heights[key] ?? 0));
    let x = 0;
    for (const key of row) {
      const moduleSpan = moduleWidth(key, width, gap);
      placed.push({ key, x, y, width: moduleSpan, height });
      x += moduleSpan + gap;
    }
    y += height + gap;
  }
  return placed;
}

// The module a dragged one is held over. Within the row under the finger the nearest module counts,
// so the gap between two halves, or the empty half beside a lone half, still hits one. The place
// the dragged module left counts too: while the finger is nearest to it, nothing is hit.
export function moduleUnder(placed: readonly PlacedModule[], dragged: ModuleKey, x: number, y: number): PlacedModule | undefined {
  let nearest: PlacedModule | undefined;
  let distance = Infinity;
  for (const module of placed) {
    if (y < module.y || y > module.y + module.height) continue;
    const away = Math.max(0, module.x - x, x - (module.x + module.width));
    if (away < distance) {
      nearest = module;
      distance = away;
    }
  }
  return nearest?.key === dragged ? undefined : nearest;
}

// One step moves a module past its neighbour the way a drag would, so a full module passes a row of
// two halves in one step.
export function stepModule(layout: Layout, key: ModuleKey, step: -1 | 1): Layout {
  const neighbour = layout[layout.indexOf(key) + step];
  if (!layout.includes(key) || neighbour === undefined) return layout;
  return dropLayout(layout, key, neighbour, step === -1);
}
