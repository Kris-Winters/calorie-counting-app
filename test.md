# Writing tests

Read this before you write or change a test. `AGENTS.md` sends you here. The rules come from how well-known TypeScript projects write their tests and from the Jest docs; the sources are at the end.

A test here is small and plain: it sets something up, does one thing and checks one thing, with the values written out. If a test needs a paragraph to explain, it is the wrong test.

## The basics

- Tests live in `mobile/__tests__/`, in the same folders as the code under `mobile/src/`: the test of `src/domain/meal/Meal.ts` is `__tests__/domain/meal/Meal.test.ts`.
- A test file is named after its unit and ends in `.test.ts`.
- Run them from `mobile/` with `bun run test`. Never plain `bun test`: that starts Bun's own runner, which has no Expo settings.
- The runner is Jest 30 with the `jest-expo` preset. Imports use the same `@/` alias as the app.
- A file under `__tests__/` that holds no test makes Jest fail, so do not put helper files there.

## What a test looks like

A rule of the domain. The title is the invariant from the analysis, in words:

```ts
describe('Meal', () => {
  it('needs at least one item', () => {
    const eatenAt = new Date(2026, 10, 14, 12, 30);

    expect(() => Meal.log(eatenAt, [])).toThrow('A meal needs at least one item.');
  });
});
```

A value that is worked out:

```ts
describe('macroSplit', () => {
  it('gives the share of the kcal that comes from each macro', () => {
    const split = macroSplit({ protein: 107, carbs: 170, fat: 62 });

    expect(split).toEqual({ protein: 26, carbs: 41, fat: 33 });
  });
});
```

A service, with a repository that keeps its meals in memory:

```ts
it('adds up the meals of a day', async () => {
  const service = new MealService(new InMemoryMealRepository(), unusedEstimator, noGoals);
  await service.logMeal(new Date(2026, 10, 14, 8, 0), [
    new ItemDraft('Chicken wrap large', new Nutrition(530, 34, 55, 19)),
  ]);
  await service.logMeal(new Date(2026, 10, 14, 13, 0), [
    new ItemDraft('Banana', new Nutrition(105, 1, 27, 0)),
  ]);

  const total = await service.totalOfDay(new Date(2026, 10, 14));

  expect(total).toEqual(new Nutrition(635, 35, 82, 19));
});
```

The full versions are in `mobile/__tests__/`. Copy their shape.

## Rules

1. **One test checks one behaviour, and its title is a plain sentence.** `describe` names the unit and `it` finishes the sentence: "Meal needs at least one item". Use one level of `describe`, not more.
2. **Write the inputs and the expected values out.** No loops, no `if`, no expected value that the test calculates. A test with logic can be wrong in the same way as the code it checks.
3. **Keep it short and in three parts:** set up, do one thing, check. A blank line goes between the parts. Most tests are 3 to 15 lines.
4. **Check a broken rule by its message.** Write `expect(() => ...).toThrow('the message')`, with the call wrapped in a function. Never a bare `.toThrow()`: it passes on any error, also on a crash that has nothing to do with the rule.
5. **Await a promise that should fail:** `await expect(promise).rejects.toThrow('the message')`. Without `await` the test ends before the check runs and passes for nothing.
6. **Check what comes out, not what was called.** Look at the value that is returned or at what ended up stored. Do not check that a method of the code's own classes was called.
7. **Give a service an in-memory repository, not mocks.** Write a small class that implements the repository interface from `src/domain/` and keeps its objects in a `Map`. Use real domain objects with it. Do not replace a repository with `jest.fn()`.
8. **Stub only what leaves the app.** That is `fetch`, in the test of `AiNutritionEstimator`. Use `jest.spyOn(globalThis, 'fetch').mockResolvedValue(...)`, because a spy without an answer calls the real `fetch`. Put `jest.restoreAllMocks()` in `afterEach`. A test never calls the real Claude API.
9. **Test through what the rest of the app can call.** Do not test a private method, and do not export or make public something only so that a test can reach it.
10. **No snapshot tests.** Write the expected value out instead.
11. **A failing test is information.** If a test of a rule from the analysis fails, the code may be wrong. Tell the developer. Do not weaken the test, skip it or change the rule to make it pass.

## Things that go wrong here

- **Ids.** `expo-crypto` only works on a phone, so `mobile/jest.setup.js` lets Node make the ids in tests. Before that file existed, `SavedMeal.create` crashed with "Cannot read properties of undefined". A bare `.toThrow()` would have passed on that crash, which is the reason for rule 4.
- **Dates.** Write a date as `new Date(2026, 10, 14)`; the month counts from 0, so 10 is November. Use `new Date()` only when the code under test reads the clock itself, as `GoalService` does.
- **Decimals.** Adding decimals gives float noise (`0.1 + 0.2` is not `0.3`). Use whole numbers in a sum, or `toBeCloseTo`.
- **Old names.** Jest 30 removed `toThrowError` and `toBeCalledWith`. Write `toThrow` and `toHaveBeenCalledWith`.
- **Types.** `describe`, `it` and `expect` are known through `"types": ["jest"]` in `mobile/tsconfig.json`. Do not import them.

## What has no test, and why

- The three SQLite repositories and `database.ts`. Jest cannot run the phone's database, and a faked database would only test the fake. They are tried on the emulator.
- Screens, components and `use-loader.ts`. They need another library and much more setup.
- The repository and estimator interfaces and the files in `src/setup/`. They hold no logic.

Ask the developer before you add a test for one of these, because it needs a new library or a new way of testing.

## Test-only classes

The in-memory repositories are not in the analysis. They exist only for tests, are written inside the test file that uses them, and never go under `mobile/src/`. A small class that two test files both need is written in both.

## Before you call a test done

1. Run `bun run test` and read the output.
2. Make sure the test can fail: change the expected value for a moment and see it turn red, then put it back.
3. Run typecheck and lint, as for any change.

## Sources

- Test files of date-fns (`pkgs/core/src/addDays/test.ts`) and t3-env (`packages/core/test/smoke-zod4.test.ts`): the shape and the naming.
- Jest docs: https://jestjs.io/docs/expect, https://jestjs.io/docs/asynchronous, https://jestjs.io/docs/jest-object, https://jestjs.io/docs/upgrading-to-jest30
- Expo docs: https://docs.expo.dev/develop/unit-testing/
- Google Testing Blog: "Don't Put Logic in Tests" (2014), "Test Behavior, Not Implementation" (2013), "Don't Overuse Mocks" (2013), "Know Your Test Doubles" (2013), "Prefer Testing Public APIs Over Implementation-Detail Classes" (2015), all on https://testing.googleblog.com
- Martin Fowler, "Mocks Aren't Stubs": https://martinfowler.com/articles/mocksArentStubs.html
