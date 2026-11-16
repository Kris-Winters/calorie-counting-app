import {
  addModule,
  defaultLayout,
  dropLayout,
  moduleUnder,
  moduleWidth,
  offModules,
  placeModules,
  readLayout,
  removeModule,
  stepModule,
  writeLayout,
} from '@/helpers/dashboard-layout';

describe('defaultLayout', () => {
  it('shows every module, the week first', () => {
    const layout = defaultLayout();

    expect(layout).toEqual(['week', 'trend', 'within', 'micros', 'caffeine', 'weight']);
  });
});

describe('readLayout', () => {
  it('gives the default when nothing was kept', () => {
    const layout = readLayout(null);

    expect(layout).toEqual(['week', 'trend', 'within', 'micros', 'caffeine', 'weight']);
  });

  it('gives the modules that were on, in the order they were kept', () => {
    const layout = readLayout('{"on":["micros","week"],"off":["trend","within","caffeine","weight"]}');

    expect(layout).toEqual(['micros', 'week']);
  });

  it('keeps an empty Dashboard empty', () => {
    const layout = readLayout('{"on":[],"off":["week","trend","within","micros","caffeine","weight"]}');

    expect(layout).toEqual([]);
  });

  it('puts a module that did not exist yet at the end', () => {
    const layout = readLayout('{"on":["trend","week"],"off":["within","micros","weight"]}');

    expect(layout).toEqual(['trend', 'week', 'caffeine']);
  });

  it('puts body weight at the end of a Dashboard kept before it existed', () => {
    const layout = readLayout('{"on":["week","micros"],"off":["trend","within","caffeine"]}');

    expect(layout).toEqual(['week', 'micros', 'weight']);
  });

  it('leaves out a module the app no longer has', () => {
    const layout = readLayout('{"on":["week","streak","micros"],"off":["trend","within","caffeine","weight"]}');

    expect(layout).toEqual(['week', 'micros']);
  });

  it('shows a module once when it was kept twice', () => {
    const layout = readLayout('{"on":["week","micros","week"],"off":["trend","within","caffeine","weight"]}');

    expect(layout).toEqual(['week', 'micros']);
  });

  it('gives the default when what was kept cannot be read', () => {
    const layout = readLayout('{"on":["week"');

    expect(layout).toEqual(['week', 'trend', 'within', 'micros', 'caffeine', 'weight']);
  });

  it('gives the default when what was kept is not a layout', () => {
    const layout = readLayout('["week","micros"]');

    expect(layout).toEqual(['week', 'trend', 'within', 'micros', 'caffeine', 'weight']);
  });
});

describe('writeLayout', () => {
  it('keeps what is on in its order, and what is off', () => {
    const kept = writeLayout(['micros', 'week']);

    expect(kept).toBe('{"on":["micros","week"],"off":["trend","within","caffeine","weight"]}');
  });
});

describe('offModules', () => {
  it('gives the modules that are not on the Dashboard', () => {
    const off = offModules(['caffeine', 'week', 'trend']);

    expect(off).toEqual(['within', 'micros', 'weight']);
  });
});

describe('addModule', () => {
  it('puts the module at the bottom', () => {
    const layout = addModule(['week', 'trend'], 'micros');

    expect(layout).toEqual(['week', 'trend', 'micros']);
  });

  it('does not add a module that is already on', () => {
    const layout = addModule(['week', 'micros'], 'week');

    expect(layout).toEqual(['week', 'micros']);
  });
});

describe('removeModule', () => {
  it('takes the module off and leaves the others in their order', () => {
    const layout = removeModule(['week', 'trend', 'within', 'micros'], 'trend');

    expect(layout).toEqual(['week', 'within', 'micros']);
  });
});

describe('dropLayout', () => {
  it('puts a full module below the row it is held over the lower half of', () => {
    const layout = dropLayout(['week', 'micros', 'caffeine'], 'week', 'micros', false);

    expect(layout).toEqual(['micros', 'week', 'caffeine']);
  });

  it('puts a full module above the row it is held over the upper half of', () => {
    const layout = dropLayout(['week', 'micros', 'caffeine'], 'caffeine', 'week', true);

    expect(layout).toEqual(['caffeine', 'week', 'micros']);
  });

  it('puts a full module below both halves of a row, never between them', () => {
    const layout = dropLayout(['week', 'trend', 'within', 'micros'], 'week', 'trend', false);

    expect(layout).toEqual(['trend', 'within', 'week', 'micros']);
  });

  it('puts a full module above both halves of a row, never between them', () => {
    const layout = dropLayout(['trend', 'within', 'micros'], 'micros', 'within', true);

    expect(layout).toEqual(['micros', 'trend', 'within']);
  });

  it('lets a half module take the place of the half beside it', () => {
    const layout = dropLayout(['week', 'trend', 'within'], 'trend', 'within', true);

    expect(layout).toEqual(['week', 'within', 'trend']);
  });

  it('lets a half module take the place of a half in another row', () => {
    const layout = dropLayout(['trend', 'week', 'within'], 'within', 'trend', false);

    expect(layout).toEqual(['within', 'trend', 'week']);
  });

  it('puts a half module below a full module, away from its row', () => {
    const layout = dropLayout(['trend', 'within', 'micros'], 'trend', 'micros', false);

    expect(layout).toEqual(['within', 'micros', 'trend']);
  });

  it('changes nothing when the module stays where it is', () => {
    const layout = dropLayout(['week', 'micros'], 'week', 'micros', true);

    expect(layout).toEqual(['week', 'micros']);
  });

  it('changes nothing when the module is held over itself', () => {
    const layout = dropLayout(['week', 'micros'], 'week', 'week', false);

    expect(layout).toEqual(['week', 'micros']);
  });
});

describe('moduleWidth', () => {
  it('gives a full module the whole width', () => {
    const width = moduleWidth('week', 375, 10);

    expect(width).toBe(375);
  });

  it('gives body weight half of the width, like the other half modules', () => {
    const width = moduleWidth('weight', 375, 10);

    expect(width).toBe(182);
  });

  it('gives a half module half of what is left beside the gap, in whole points', () => {
    const width = moduleWidth('trend', 375, 10);

    expect(width).toBe(182);
  });
});

describe('placeModules', () => {
  it('puts two halves side by side and every full module on a row of its own', () => {
    const placed = placeModules(['week', 'trend', 'within', 'micros'], { week: 300, trend: 116, within: 116, micros: 70 }, 370, 10);

    expect(placed).toEqual([
      { key: 'week', x: 0, y: 0, width: 370, height: 300 },
      { key: 'trend', x: 0, y: 310, width: 180, height: 116 },
      { key: 'within', x: 190, y: 310, width: 180, height: 116 },
      { key: 'micros', x: 0, y: 436, width: 370, height: 70 },
    ]);
  });

  it('leaves a half that has no half beside it on the left of its row', () => {
    const placed = placeModules(['trend', 'micros', 'within'], { trend: 116, within: 116, micros: 70 }, 370, 10);

    expect(placed).toEqual([
      { key: 'trend', x: 0, y: 0, width: 180, height: 116 },
      { key: 'micros', x: 0, y: 126, width: 370, height: 70 },
      { key: 'within', x: 0, y: 206, width: 180, height: 116 },
    ]);
  });
});

describe('moduleUnder', () => {
  const placed = [
    { key: 'trend', x: 0, y: 0, width: 180, height: 116 },
    { key: 'within', x: 190, y: 0, width: 180, height: 116 },
    { key: 'week', x: 0, y: 126, width: 370, height: 300 },
    { key: 'micros', x: 0, y: 436, width: 370, height: 70 },
  ] as const;

  it('gives the module under the finger', () => {
    const under = moduleUnder(placed, 'week', 250, 60);

    expect(under?.key).toBe('within');
  });

  it('gives the nearest half when the finger is in the gap between two halves', () => {
    const under = moduleUnder(placed, 'week', 184, 60);

    expect(under?.key).toBe('trend');
  });

  it('never gives the module that is dragged', () => {
    const under = moduleUnder(placed, 'week', 100, 200);

    expect(under).toBeUndefined();
  });

  it('gives the half beside a dragged half when the finger is over it', () => {
    const under = moduleUnder(placed, 'trend', 250, 60);

    expect(under?.key).toBe('within');
  });

  it('gives nothing when the finger is over the place a dragged half just took', () => {
    const swapped = [
      { key: 'within', x: 0, y: 0, width: 180, height: 116 },
      { key: 'trend', x: 190, y: 0, width: 180, height: 116 },
    ] as const;

    const under = moduleUnder(swapped, 'trend', 250, 60);

    expect(under).toBeUndefined();
  });

  it('gives nothing when the finger is in the gap between two rows', () => {
    const under = moduleUnder(placed, 'week', 100, 431);

    expect(under).toBeUndefined();
  });

  it('gives the lone half when the finger is on the empty half beside it', () => {
    const under = moduleUnder([{ key: 'trend', x: 0, y: 0, width: 180, height: 116 }], 'week', 300, 60);

    expect(under?.key).toBe('trend');
  });
});

describe('stepModule', () => {
  it('moves a module one place up', () => {
    const layout = stepModule(['week', 'trend', 'micros'], 'micros', -1);

    expect(layout).toEqual(['week', 'micros', 'trend']);
  });

  it('moves a module one place down', () => {
    const layout = stepModule(['week', 'trend', 'micros'], 'week', 1);

    expect(layout).toEqual(['trend', 'week', 'micros']);
  });

  it('leaves the first module where it is when it is moved up', () => {
    const layout = stepModule(['week', 'trend', 'micros'], 'week', -1);

    expect(layout).toEqual(['week', 'trend', 'micros']);
  });

  it('leaves the last module where it is when it is moved down', () => {
    const layout = stepModule(['week', 'trend', 'micros'], 'micros', 1);

    expect(layout).toEqual(['week', 'trend', 'micros']);
  });

  it('moves a full module up past both halves of a row in one step', () => {
    const layout = stepModule(['week', 'trend', 'within', 'micros'], 'micros', -1);

    expect(layout).toEqual(['week', 'micros', 'trend', 'within']);
  });

  it('moves a full module down past both halves of a row in one step', () => {
    const layout = stepModule(['week', 'trend', 'within', 'micros'], 'week', 1);

    expect(layout).toEqual(['trend', 'within', 'week', 'micros']);
  });

  it('swaps a half module with the half beside it', () => {
    const layout = stepModule(['week', 'trend', 'within', 'micros'], 'within', -1);

    expect(layout).toEqual(['week', 'within', 'trend', 'micros']);
  });
});
