# Calorie-counting app

A personal calorie-counting app for iOS and Android. You type what you ate, the AI estimates the calories, macros and micronutrients, you check the estimate, and it is saved. The app also scans barcodes, reads a nutrition label from a photo, and keeps a daily goal, saved meals, a caffeine curve, body weight and a weekly coach. One person uses it and all data stays on the device. The app has no name yet.

The repo has two parts: `architecture/analysis.md` holds the design, and `mobile/` holds the app built from it. The app is developed and tried on Android; iOS is untried.

## How to read this file

Prefer simple systems. Do not add a layer, a service or a pattern because it looks impressive in a diagram; add it when a real need calls for it, and say what that need is.

Treat the rest of this file as good defaults. The developer's wishes in the conversation override anything here. The rules under [The three ways to hurt this project](#the-three-ways-to-hurt-this-project) are the exception: get the developer's sign-off before breaking one.

## A small glossary

- **you** means the agent reading this file.
- **the developer** means the person you are working for in this conversation.
- **the analysis** means `architecture/analysis.md`, the one document that holds every scheme.
- **scheme** means a diagram or table in the analysis: subdomains, bounded contexts, tactical design, class diagram, actors, ERD.
- **decided** means the developer said yes to it in a conversation. Your own proposal is not decided until then.

## The three ways to hurt this project

1. **Deciding the design alone.** Never pick a subdomain, bounded context, aggregate, entity, value object, table, relationship or name on your own, and never write a whole scheme in one go. You bring the options, the trade-offs and a recommendation; the developer picks.
2. **Building something the analysis does not show.** Every class, table and service follows the analysis. If a task needs something the analysis lacks or contradicts, say so and ask whether the analysis changes first. Never add it silently.
3. **Leaking the API key.** The Claude API key lives in `mobile/.env`, which git ignores. Expo builds every `EXPO_PUBLIC_` variable into the app in readable form, so a build made with the key contains the key. Never commit the key, and never publish or share such a build.

## Check the analysis before every change

1. Before you change anything under `mobile/`, read the analysis and check that the change fits it.
2. If the change needs a class, method, table, relationship or name that the analysis does not show, or goes against the analysis, stop. Say what is missing and ask.
3. Only after the developer says yes: change the analysis first, following [Changing the design](#changing-the-design), and then write the code.
4. When you hand work to other agents, put these steps in their brief. Check their finished work against the analysis yourself before you call it done.

These are not in the analysis, and do not need to be:

- Screens and their visual components. They call the services.
- What a screen works out from what a service returns: kcal left, averages, the heights of bars, and the macro shares of a ring (4 kcal per gram of protein and carbs, 9 per gram of fat).
- Screen preferences, such as the arrangement of the Dashboard, kept on the device with `expo-sqlite/kv-store`.
- The in-memory repositories that tests use.

## Changing the design

- Ask one choice at a time: the options, your recommendation and the reason, in a few lines. Then wait for the answer before raising the next choice.
- Write into the analysis only what was decided, nothing more.
- Match the format of the schemes already in the analysis: a Mermaid diagram followed by a short table or a few lines of text. Tactical design uses a `classDiagram` with the stereotypes `<<AggregateRoot>>`, `<<Entity>>`, `<<ValueObject>>` and `<<enumeration>>`, then a building-block table and numbered invariants, and a `stateDiagram-v2` where an aggregate has a lifecycle. The ERD is derived from the class diagrams.
- The analysis has no ubiquitous language table, context map or deployment scheme. Ask before adding one.
- Keep attributes to the important ones. Names are English, and each concept has one name, used the same way in every scheme.
- Explain a scheme well enough that the developer could redraw and defend it without you.
- Check that every Mermaid diagram parses (Mermaid v11).
- In the same turn, update `architecture/diagrams/`: render the PNG of every diagram that changed (`@mermaid-js/mermaid-cli`, white background, scale 3, `class.hideEmptyMembersBox` on), add one for a new diagram, delete the one of a removed diagram, and look at each image before handing it over.

## How it works

The app has two bounded contexts, Meal logging and Coaching. Each has three layers: the domain (aggregates, value objects and repository interfaces), the application (services) and the infrastructure (SQLite repositories, the AI estimator and the product lookup). `setup/` creates the repositories and services once, and the screens call the services.

Coaching reads Meal logging only through `MealLoggingDiary`, which calls its services. Nothing in Meal logging imports from `coaching/`.

The app has three places, Dashboard, Day and Settings, switched with a floating pill or a sideways swipe. Detail screens sit one step deeper, with a back arrow and no pill.

There is no backend, no login and no sync, and none should be added unless the developer asks: the app is built for one person. Data is in SQLite on the device (`expo-sqlite`). The only network calls go to the Claude API and to Open Food Facts.

## Where code lives

- `architecture/analysis.md` - the schemes. `architecture/diagrams/` - a PNG of each diagram, numbered in the same order.
- `APP-MAP.md` - where each thing on screen is drawn: the file and the component to open. Look there before searching `mobile/src/`. When you add, move or rename a screen or a component, update it in the same piece of work.
- `mobile/` - the app: Expo SDK 58, Expo Router, TypeScript.
- `mobile/src/app/` - the screens, and nothing else.
- `mobile/src/domain/` - one folder per aggregate, plus `shared/`.
- `mobile/src/application/` and `mobile/src/infrastructure/` - the services and adapters of Meal logging.
- `mobile/src/coaching/` - the Coaching context, with the same three layers inside.
- `mobile/src/setup/` - creates the repositories and services once.
- `mobile/src/helpers/` - formatting, what the screens work out, and the loader hook.
- `mobile/src/components/` and `mobile/src/theme/` - the visual parts and the look.
- `mobile/__tests__/` - the tests, in the same folders as the code. `test.md` holds the rules for writing them.

- `.claude/settings.json` and `mobile/.claude/settings.json` - the shared Claude Code settings. They deny reading `.env` files. The two files are kept the same, because settings load only from the folder a session starts in.

No file sits loose in `mobile/src/`. There is one `AGENTS.md`, this one; `CLAUDE.md` only imports it.

Not committed: `.env` files, signing keys, built apps (`*.apk`, `*.aab`), the generated `mobile/android/` and `mobile/ios/`, everything in a `.claude/` folder except `settings.json`, `AGENTS.local.md` (machine-specific notes) and `visuals/` (design pictures). When `visuals/` is missing on your machine, the screens in the code are the reference for the look.

## The AI

- The provider is the Claude API. The model is `claude-opus-5-5`, set in `AiNutritionEstimator` only.
- The API is called with `fetch`. Do not add `@anthropic-ai/sdk`: it crashed at start-up in React Native when it was tried.
- The key is `EXPO_PUBLIC_ANTHROPIC_API_KEY` in `mobile/.env`. Without it the app still works; only the AI is off.
- Read the current Claude API docs before you change the request. Do not answer from memory.
- A test never calls the real API.

## Product rules the code cannot tell you

- **Checked before saved.** An AI estimate is shown as a list of items to check and correct before it is saved.
- **Not known is not zero.** A micronutrient is filled in only when it is known. Empty means not known, and zero means the food has none of it.
- **Screens show the number, not the rule.** They never say how a number is calculated, and never say that data is missing.
- **The macros** always come in the order protein, carbs, fat. Protein is red, carbs yellow and fat blue.
- **Numbers.** Kcal, protein, carbs and fat are shown as whole numbers; only the fields where a number is typed keep their decimals. A body weight always has one decimal. Calories are written as "kcal".
- **The burger** is the app's character. Its tone is playful and it motivates. It never makes light of going over a goal and never judges a weight going up or down.
- **The look** is a plain oat background, warm white cards, a green accent, Rubik for titles and big numbers and Figtree for the rest. The values are in `mobile/src/theme/`. The bar is a polished product: generic layouts and default component styling are defects.
- **The coach** is plain calculation, no AI. It proposes a goal and the user says yes or no.
- **Not wanted:** correcting an estimate by chatting with the AI. Do not build it or propose it.
- **Not built yet:** the "Back-up" row in Settings does nothing. Building it needs the analysis first.
- **Not decided:** the app's name. Ask; do not assume one.

## Expo and commands

Expo ships breaking changes with every SDK release, so APIs you remember may be renamed, moved or removed. Before writing code that touches an Expo, EAS or React Native API:

1. Read the major version of the `expo` package in `mobile/package.json`.
2. Fetch the matching docs: `https://docs.expo.dev/versions/v<major>.0.0/`
3. For anything else, fetch `https://docs.expo.dev/llms.txt`, an index of all Expo docs, and follow its links to the page you need.

Commands, run from `mobile/`:

```bash
bunx expo install <package>  # add a library; resolves the version that fits the SDK
bunx expo start              # start the dev server
bunx expo lint               # lint
bunx tsc --noEmit            # typecheck
bunx expo-doctor             # diagnose dependency and config problems
bun run test                 # run the tests (Jest); never plain "bun test"
```

- The app uses Bun. Use `bun` and `bunx`, never `npm` or `npx`.
- Run lint, typecheck and the tests before calling a task done.
- The typecheck needs Expo's generated route types. After adding a screen or switching branches, start the dev server once before `bunx tsc --noEmit`.
- Use Expo Router for all navigation. Every file in `mobile/src/app/` is a screen.
- Never create or edit `mobile/android/` or `mobile/ios/` by hand. Configure native behaviour in `app.json` and config plugins.
- Prefer the recommended Expo modules over third-party libraries.

## Tests

Read `test.md` before you write or change a test, and put it in the brief of any agent that will. The rules that matter most:

- A test sets something up, does one thing and checks one thing, with the values written out. No logic in a test.
- A broken rule is checked by its message, `toThrow('the message')`, never by a bare `toThrow()`.
- A service gets a small in-memory repository that implements the interface from the domain. Do not mock the app's own classes with `jest.fn()`.
- If a test of a rule from the analysis fails, say so. Do not weaken the test to make it pass.
- When you change code that a test covers, change the test in the same piece of work.
- The SQLite repositories, the screens and the components have no tests. Ask before adding any, because that needs a new library.

## Working rules

- The developer runs installs and setup commands. Give the exact command to paste. Read-only checks are fine.
- Never commit, push or stage unless the developer asks for it in so many words. When work is ready, say so and list what changed.
- Do not create plan, notes or summary files in the project. The analysis is the only design document, `test.md` is the one other file of rules, and `APP-MAP.md` is the one index of the UI.
- This file is not a log. Do not add what was decided, built or tried, or when. When a line in it stops being true, rewrite or remove that line.
- Default to no code comments. Write one only where a line is hard to follow.
- If a rule here fights the task in front of you, say so and ask before breaking it.
