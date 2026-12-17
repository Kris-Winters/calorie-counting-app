<div align="center">

<img src="docs/images/banner.svg" width="100%" alt="A calorie ring between two weeks of protein, carbs and fat bars">

# Calorie Counting App

**An Android app that counts calories from what you type.**

Describe a meal or take a photo of it. The AI works out the calories and macros, and you check the result before it is saved.

[Kris Winters](https://github.com/Kris-Winters)

<p>
  <img src="https://img.shields.io/badge/Expo-SDK%2058-221F1A?logo=expo&amp;logoColor=white" alt="Expo SDK 58">
  <img src="https://img.shields.io/badge/React%20Native-0.88-3A83DA?logo=react&amp;logoColor=white" alt="React Native 0.88">
  <img src="https://img.shields.io/badge/TypeScript-6.0-3178C6?logo=typescript&amp;logoColor=white" alt="TypeScript 6.0">
  <img src="https://img.shields.io/badge/AI-Claude%20API-1B9455" alt="Claude API">
</p>

[Getting Started](#getting-started) · [How It Works](#how-it-works) · [Tests](#tests) · [Report a Bug](https://github.com/Kris-Winters/calorie-counting-app/issues/new)

</div>

## Project Status

**The app is almost done.** I use it every day on my own Android phone, and I change it whenever I feel a feature is lacking.

It has not been tried on iOS. The Back-up row in Settings does nothing yet.

## Why I Built It

I have always used calorie-tracking apps, but I wanted to build my own, with a couple of extra features the others did not have, like a graph of how much caffeine is still in my body.

## Preview

<table>
  <tr>
    <th width="33%">Day</th>
    <th width="33%">Meal</th>
    <th width="33%">Dashboard</th>
  </tr>
  <tr>
    <td align="center"><img src="docs/images/day.png" width="270" alt="The Day screen with the meals of one day and the calories left"></td>
    <td align="center"><img src="docs/images/meal.png" width="270" alt="A logged meal with its items, calories and macros"></td>
    <td align="center"><img src="docs/images/dashboard.png" width="270" alt="The Dashboard with the week, the calories trend and the caffeine curve"></td>
  </tr>
</table>

These pictures are the design the app was built from.

## Features

| Feature | What it does |
| --- | --- |
| **Log by typing** | Describe a meal in plain words. The AI splits it into items with calories, protein, carbs and fat. |
| **Log by photo** | Take a photo of a meal and add what the photo cannot show, like the butter it was cooked in. |
| **Check before saving** | Check and correct every estimate before it is saved. |
| **Barcode scan** | Look up a packaged product in Open Food Facts. |
| **Label photo** | When a product is unknown, the AI reads the nutrition table from a photo of the label. |
| **Saved meals** | Log a favourite meal again with one tap. |
| **Caffeine curve** | See how much caffeine is still in your body, hour by hour, against your bedtime. |
| **Body weight** | Log one weigh-in a day and follow a trend line that smooths out the daily noise. |
| **Coach** | Get a daily goal from a few questions. Each week the coach proposes a new goal from what you ate and how your weight moved. |

## How It Works

```mermaid
flowchart LR
    A[Typed description] --> D[Claude API]
    B[Meal photo] --> D
    C[Barcode] --> E{Product found?}
    E -->|No| F[Label photo]
    F --> D
    E -->|Yes| G[You check the items]
    D --> G
    G --> H[SQLite on the phone]
```

The app sends a typed description or a meal photo to the Claude API. Claude answers with a list of items as JSON, each with its calories, protein, carbs and fat. The app does not store the photo.

The app looks up a barcode on the phone first and then in Open Food Facts. When neither knows the product, Claude reads the nutrition table from a photo of the label.

You check and correct every result before the app saves it to SQLite on the phone. The coach is plain calculation and does not use the AI.

### Architecture

I designed the app before I built it. The whole design is one document, [`architecture/analysis.md`](architecture/analysis.md), made with Domain-Driven Design. It has the subdomains, the bounded contexts, a tactical design per context, class diagrams, actors and an ERD. The code follows that document.

There are two bounded contexts, **Meal logging** and **Coaching**.

![Bounded contexts](architecture/diagrams/1-bounded-contexts.png)

Each context has three layers.

| Layer | Holds | Example |
| --- | --- | --- |
| Domain | Aggregates, value objects and repository interfaces | `Meal`, `Nutrition`, `WeightTrend` |
| Application | The services the screens call | `MealService`, `CoachService` |
| Infrastructure | SQLite repositories, the AI estimator and the product lookup | `LocalMealRepository`, `AiNutritionEstimator` |

Coaching reads Meal logging through one class, `MealLoggingDiary`. Meal logging knows nothing about Coaching.

More diagrams: [tactical design](architecture/diagrams/2-tactical-design.png) · [class diagram](architecture/diagrams/5-class-diagram.png) · [database (ERD)](architecture/diagrams/7-erd.png)

### Project Structure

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

## Tech Stack

| Purpose | Technology |
| --- | --- |
| App | React Native with Expo and Expo Router, in TypeScript |
| Storage | SQLite on the phone with `expo-sqlite`. No backend, no login and no sync |
| Meal estimates | Claude API, called from the app |
| Product data | Open Food Facts |
| Tests | Jest |
| Tooling | Bun and ESLint |

## Getting Started

You'll need [Bun](https://bun.sh), an Android emulator or phone, and a Claude API key.

### Install

Run these commands in PowerShell.

```powershell
git clone https://github.com/Kris-Winters/calorie-counting-app.git
cd calorie-counting-app\mobile
bun install
Copy-Item .env.example .env
```

Open `.env` and set `EXPO_PUBLIC_ANTHROPIC_API_KEY` to your key. Without a key the app still works. Only the AI estimates are off.

Expo builds the key into the app in readable form. Install a build made with your key only on your own devices, and never share that build.

### Run

Start the dev server from the `mobile` folder.

```powershell
bunx expo start
```

I run the app as an Android build on my own phone. This command makes that build.

```powershell
bunx expo run:android
```

## Tests

There are more than 500 test cases in 45 files. They cover the domain and the services. A service gets a small in-memory repository instead of mocks. The SQLite repositories, the screens and the components have no tests.

Run the tests from the `mobile` folder.

```powershell
bun run test
```

Run the typecheck and the linter the same way. The typecheck needs Expo's generated route types, so start the dev server once before you run it.

```powershell
bunx tsc --noEmit
bunx expo lint
```

The rules for writing tests are in [`test.md`](test.md).

## AI Use

I built this app with Claude. I made the design decisions, and they are written down in [`architecture/analysis.md`](architecture/analysis.md). Claude wrote most of the code from that design. The rules it worked under are in [`AGENTS.md`](AGENTS.md).

The burger character was drawn with Higgsfield.

## Credits

- Product data comes from [Open Food Facts](https://world.openfoodfacts.org), under the Open Database License.
- The fonts are Rubik and Figtree, under the SIL Open Font License.

## License

This is a portfolio project. The code is here to read. Please ask before you reuse it. The files that came with the Expo starter keep their MIT license, in [`mobile/LICENSE`](mobile/LICENSE).
