# Calorie-counting app

A personal calorie counter for your phone: you type what you ate, the AI works out the calories and macros, and you check it before it is saved.

<p align="center">
  <img src="docs/screenshots/overview.png" width="820" alt="The Day screen, a logged meal and the Dashboard" />
</p>
<p align="center"><sub>The Day screen, a logged meal and the Dashboard, as designed.</sub></p>

## Why I built it

I have always used calorie-tracking apps, but I wanted to build my own, with a couple of extra features the others did not have, like a graph of how much caffeine is still in my body.

## What it does

- **Log by typing.** Describe a meal in plain words; the AI splits it into items with calories, protein, carbs and fat. You check and correct the estimate before it is saved.
- **Log by photo.** Take a photo of a meal and add what the photo cannot show, like the butter it was cooked in; the AI counts it the same way.
- **Scan a barcode.** Packaged products are looked up in Open Food Facts.
- **Photograph a label.** When a product is unknown, the AI reads the nutrition table from a photo.
- **Saved meals.** Favourites that are logged again with one tap.
- **Caffeine curve.** How much caffeine is still in your body, hour by hour, against your bedtime.
- **Body weight.** One weigh-in a day with a trend line that smooths out the daily noise.
- **Coach.** Works out a daily goal from a few questions and proposes a new one each week, from what you ate and how your weight moved.


## How it is designed

The app was designed before it was built. The whole design is one document, [`architecture/analysis.md`](architecture/analysis.md), made with Domain-Driven Design: subdomains, bounded contexts, a tactical design per context, class diagrams, actors and an ERD. The code follows that document, not the other way round.

There are two bounded contexts, **Meal logging** and **Coaching**:

![Bounded contexts](architecture/diagrams/1-bounded-contexts.png)

Each context has three layers:

| Layer | Holds | Example |
|---|---|---|
| Domain | Aggregates, value objects, repository interfaces | `Meal`, `Nutrition`, `WeightTrend` |
| Application | Services the screens call | `MealService`, `CoachService` |
| Infrastructure | SQLite repositories and the outside world | `LocalMealRepository`, `AiNutritionEstimator` |

Coaching reads Meal logging through one class, `MealLoggingDiary`, and Meal logging knows nothing about Coaching.

More diagrams: [tactical design](architecture/diagrams/2-tactical-design.png) · [class diagram](architecture/diagrams/5-class-diagram.png) · [database (ERD)](architecture/diagrams/7-erd.png)


## Tech stack

| | |
|---|---|
| App | React Native with Expo and Expo Router, TypeScript |
| Data | SQLite on the device (`expo-sqlite`). No backend, no login, no sync |
| AI | Claude API (Anthropic), called directly from the app |
| Product data | Open Food Facts |
| Tests | Jest, more than 500 test cases in 45 files |
| Tooling | Bun, ESLint |

## Project structure

```
architecture/
  analysis.md        the design: every scheme in one document
  diagrams/          a PNG of each diagram
mobile/              the app
  src/
    app/             the screens (Expo Router)
    domain/          one folder per aggregate
    application/     the services of Meal logging
    infrastructure/  SQLite repositories, the AI estimator, the product lookup
    coaching/        the Coaching context, with the same three layers
    setup/           creates the repositories and services once
    helpers/         formatting and what the screens work out
    components/      the visual parts
    theme/           colours, fonts and spacing
  __tests__/         the tests, in the same folders as the code
AGENTS.md            instructions for AI coding agents
test.md              the rules for writing tests
```

## Getting started

You need [Bun](https://bun.sh) and either an Android emulator or a phone.

```bash
git clone https://github.com/Kris-Winters/calorie-counting-app.git
cd calorie-counting-app/mobile
bun install
```

Create `mobile/.env` with your own Claude API key:

```
EXPO_PUBLIC_ANTHROPIC_API_KEY=your-key-here
```

Then start the app:

```bash
bunx expo start
```

Without a key the app still works; only the AI estimations are off.


I run it as an Android build on my own phone, made with `bunx expo run:android`. It has not been tried on iOS.

## Tests

```bash
cd mobile
bun run test       # the tests
bunx tsc --noEmit  # typecheck
bunx expo lint     # lint
```

The domain and the services are tested; a service gets a small in-memory repository instead of mocks. The rules are in [`test.md`](test.md).


## Status

The app is almost done. I use it every day, and I change it whenever I feel a feature is lacking.

## Credits

- Product data from [Open Food Facts](https://world.openfoodfacts.org), under the Open Database License.
- Fonts: Rubik and Figtree (SIL Open Font License).
- The burger character was drawn with Higgsfield.

## License

This is a portfolio project. The code is here to read; please ask before reusing it. The files that came with the Expo starter keep their MIT license, in [`mobile/LICENSE`](mobile/LICENSE).

