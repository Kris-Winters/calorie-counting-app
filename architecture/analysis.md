# Calorie-counting app – Analysis

You type what you ate, an AI estimates the calories and macros, and the micronutrients where it knows them, and the app keeps the meal and shows the totals per day. A daily goal gives those totals something to aim at, a saved meal can be logged again without the AI, a week overview shows seven days at once, and a calories trend shows the last weeks and months. One app for iOS and Android, with all data on the device.

## 1. Subdomains

| Subdomain            | Type    | Rationale                                                                 |
|----------------------|---------|---------------------------------------------------------------------------|
| Meal logging         | Core    | The purpose of the app: the diary of what you ate, the totals per day, the daily goal they are held against and the meals saved to log again. |
| Nutrition estimation | Generic | The AI that turns a typed description into calories, macros and the micronutrients it knows, used as it is. |

## 2. Bounded contexts

```mermaid
%%{init: {"flowchart": {"wrappingWidth": 400}}}%%
flowchart LR
    subgraph ML["Meal logging"]
        M["Meal, MealItem, Nutrition, Micronutrients<br/>GoalPeriod, SavedMeal, ItemDraft<br/>MealId, MealItemId, SavedMealId"]
    end
    subgraph NE["Nutrition estimation"]
        N["External AI"]
    end
    M -- "typed description" --> N
    N -- "estimated items" --> M
```

One bounded context per subdomain. Meal logging is the app and the only part we build. Nutrition estimation is the AI, outside the app.

The daily goal and the saved meals live in Meal logging too. They speak the same language of calories and macros, so a context of their own would only add an integration between two contexts.

## 3. Tactical design: Meal logging

```mermaid
classDiagram
    class Meal {
        <<AggregateRoot>>
        eatenAt
        addItem(name, nutrition, portion)
        changeItem(itemId, name, nutrition, portion)
        removeItem(itemId)
        changeEatenAt(eatenAt)
        total()
    }
    class MealItem {
        <<Entity>>
        name
        portion
        total()
    }
    class GoalPeriod {
        <<AggregateRoot>>
        startsOn
        changeTarget(target, today)
        removeTarget(today)
    }
    class SavedMeal {
        <<AggregateRoot>>
        name
        rename(name)
        changeItems(items)
    }
    class ItemDraft {
        <<ValueObject>>
        name
        portion
        total()
    }
    class Nutrition {
        <<ValueObject>>
        calories
        protein
        carbs
        fat
        micros
    }
    class MealId {
        <<ValueObject>>
    }
    class MealItemId {
        <<ValueObject>>
    }
    class SavedMealId {
        <<ValueObject>>
    }
    class Micronutrients {
        <<ValueObject>>
        caffeine
        fibre
        sugar
        salt
        vitaminC
        vitaminD
        vitaminB12
        calcium
        iron
        magnesium
        potassium
        zinc
    }
    Meal --> MealId : identity
    Meal "1" *-- "1..*" MealItem : items
    Meal --> Nutrition : derived total
    MealItem --> MealItemId : identity
    MealItem --> Nutrition
    GoalPeriod --> "0..1" Nutrition : target
    SavedMeal --> SavedMealId : identity
    SavedMeal "1" *-- "1..*" ItemDraft : items
    ItemDraft --> Nutrition
    Nutrition --> Micronutrients
```

| Building block | Elements                                                        |
|----------------|-----------------------------------------------------------------|
| Aggregate root | `Meal` (owns its items), `GoalPeriod`, `SavedMeal` (owns its items) |
| Entity         | `MealItem`, with a `MealItemId` that is unique within its `Meal` |
| Value object   | `MealId`, `MealItemId`, `SavedMealId`, `Nutrition` (calories, protein, carbs, fat and its `Micronutrients`), `Micronutrients` (twelve amounts that can each be empty), `ItemDraft` (a name, its `Nutrition` and a portion) |
| Domain event   | None: no other context needs to know when a meal, a goal or a saved meal changes |

There are three aggregates because there are three things that change on their own. No rule needs a meal, a goal and a saved meal to be right in the same transaction, so each one is loaded and saved alone. They do not refer to each other.

### Meal

Invariants on `Meal`:

1. A meal has at least one item. To remove everything, delete the meal.
2. An item's name is not empty.
3. Calories, protein, carbs and fat are never negative. Zero is allowed.
4. An item's portion is above 0.
5. The total of a meal is the sum of its items, each counted as its numbers times its portion. It is calculated, never stored.
6. A micronutrient is either empty or a number that is never negative. Empty means not known; zero means the food has none of it.

A meal logged through the AI and a meal logged by hand are the same `Meal`; only the way the items are filled in differs. Items can be added, changed and removed both before the meal is saved and afterwards. The typed description is not kept: it becomes items, and each item has its own name. `eatenAt` is filled in as now, or as the current time on the day shown when that is not today, and can be changed to another moment, earlier or later. A later moment is allowed so that a meal that is still coming can be logged ahead; it counts in the total of its day from the moment it is logged.

The name and the numbers of an item describe a whole portion, as the AI guessed it or as it was typed. The `portion` of the item says how much of that was eaten: 1 is all of it, 0.5 is half, 1.5 is one and a half. A new item has portion 1. Changing the portion never rewrites the name or the numbers, so going back to 1 gives the first guess again, exactly. Zero is not a portion: an item that was not eaten is removed. There is no upper limit.

What an item counts for is its numbers times its portion: its `total()`. Calories stay whole kcal, so they are rounded per item: half of 515 kcal counts as 258. That way the items on screen add up to the total of the meal. Protein, carbs and fat keep their decimals.

Next to the four numbers an item can carry micronutrients: caffeine, fibre, sugar, salt, vitamin C, vitamin D, vitamin B12, calcium, iron, magnesium, potassium and zinc. They sit in `Micronutrients`, a value object inside `Nutrition`, so every action and every total that carries a `Nutrition` carries them along. Each one is filled in only when it is known: one medium apple has known amounts, a stew at a friend's house does not. Empty is not zero. Zero says the food has none of it; empty says we do not know. A known micronutrient counts as its amount times the portion, like the other numbers, and an empty one stays empty. In the total of a meal or a day, each micronutrient is the sum of the amounts that are known, and it is empty when no item knows it. So such a total only counts what is known and can be lower than what was really eaten.

### GoalPeriod

A `GoalPeriod` says what the daily goal is from its start day onwards: a target, or no goal. It lasts until the next period starts. The goal of a day is the target of the last period that starts on or before that day. A day before the first period has no goal, so the goal is optional.

Invariants on `GoalPeriod`:

1. Its start day is its identity: only one period can start on a day.
2. Only the period that starts today can be changed. Earlier periods never change.
3. A target has more than 0 kcal, and more than 0 g of protein, of carbs and of fat.
4. "Kcal left" is the goal minus the total of the day. It is calculated, never stored.
5. A target has no micronutrients: all twelve are empty.

- The target is a `Nutrition`: one number each for calories, protein, carbs and fat, and no micronutrients.
- Setting or changing the goal makes the period that starts today, or changes its target when that period exists already. So a goal counts from today, and of two changes on one day only the last one is kept.
- Removing the goal gives the period that starts today no target. A period without a target means: no goal from this day.
- Earlier days keep the goal they had, because their period is never touched.
- A period has no end date. With a start and an end date, changing the goal would end one period and start another, which writes two aggregates in one transaction. Now every action writes one period.
- Each period is an aggregate of its own, not a line in one big goal aggregate. That list would grow forever, and one period needs no other period to check its rules.
- Nothing stops a day from going over its goal. The goal is only shown next to the total.

### SavedMeal

A `SavedMeal` is a favourite: a name and one or more items. It is made from a meal that was logged, or from scratch.

Invariants on `SavedMeal`:

1. The name is not empty.
2. It has at least one item.
3. It holds no reference to a `Meal`. One made from a logged meal is a copy.

- The items are `ItemDraft`s, the same value object the AI estimate returns: a name, its `Nutrition` and a portion. We never follow one saved item through time, so it needs no identity. Editing the items replaces the list (`changeItems`).
- An item of a saved meal follows the same rules as an item of a meal: its name is not empty, its numbers are never negative, a micronutrient is empty or never negative, and its portion is above 0.
- Saving a meal copies the name, the nutrition with its micronutrients and the portion of each of its items, so half a plate stays half a plate. After that the two do not know each other: changing or deleting one never touches the other.
- A saved meal made from scratch gets its name and its items typed in. No meal is logged for it, and it follows the same invariants.
- Logging a saved meal is not a new action. Its items become a normal `Meal` at once, without a check: you chose them yourself, so there is nothing to verify.

### Queries

The total for a day is the sum of the meals with an `eatenAt` on that day. It is a query, not an aggregate: no rule covers a whole day.

The week overview is a query too: the total and the goal of each of the seven days, Monday to Sunday, of the week that holds the chosen day.

The days overview is the same for any stretch of days: the total and the goal of each day from a first day up to and including a last day. The calories trend reads it for the last weeks or months. The week overview is the days overview of one week.

## 4. Class diagram

```mermaid
classDiagram
    namespace Domain {
        class Meal {
            <<AggregateRoot>>
            id: MealId
            eatenAt: DateTime
            items: List~MealItem~
            addItem(name: String, nutrition: Nutrition, portion: decimal)
            changeItem(itemId: MealItemId, name: String, nutrition: Nutrition, portion: decimal)
            removeItem(itemId: MealItemId)
            changeEatenAt(eatenAt: DateTime)
            total() Nutrition
        }
        class MealItem {
            <<Entity>>
            id: MealItemId
            name: String
            nutrition: Nutrition
            portion: decimal
            total() Nutrition
        }
        class GoalPeriod {
            <<AggregateRoot>>
            startsOn: Date
            target: Nutrition [0..1]
            changeTarget(target: Nutrition, today: Date)
            removeTarget(today: Date)
        }
        class SavedMeal {
            <<AggregateRoot>>
            id: SavedMealId
            name: String
            items: List~ItemDraft~
            rename(name: String)
            changeItems(items: List~ItemDraft~)
        }
        class Nutrition {
            <<ValueObject>>
            calories: int
            protein: decimal
            carbs: decimal
            fat: decimal
            micros: Micronutrients
        }
        class ItemDraft {
            <<ValueObject>>
            name: String
            nutrition: Nutrition
            portion: decimal
            total() Nutrition
        }
        class DaySummary {
            <<ValueObject>>
            day: Date
            total: Nutrition
            goal: Nutrition [0..1]
        }
        class MealId {
            <<ValueObject>>
        }
        class MealItemId {
            <<ValueObject>>
        }
        class SavedMealId {
            <<ValueObject>>
        }
        class MealRepository {
            <<interface>>
            save(meal: Meal)
            findById(id: MealId) Meal
            findByDay(day: Date) List~Meal~
            findByDays(from: Date, to: Date) List~Meal~
            delete(id: MealId)
        }
        class GoalPeriodRepository {
            <<interface>>
            save(period: GoalPeriod)
            findByDay(day: Date) GoalPeriod
            findAll() List~GoalPeriod~
        }
        class SavedMealRepository {
            <<interface>>
            save(savedMeal: SavedMeal)
            findById(id: SavedMealId) SavedMeal
            findAll() List~SavedMeal~
            delete(id: SavedMealId)
        }
        class NutritionEstimator {
            <<interface>>
            estimate(description: String) List~ItemDraft~
        }
        class Micronutrients {
            <<ValueObject>>
            caffeine: decimal [0..1]
            fibre: decimal [0..1]
            sugar: decimal [0..1]
            salt: decimal [0..1]
            vitaminC: decimal [0..1]
            vitaminD: decimal [0..1]
            vitaminB12: decimal [0..1]
            calcium: decimal [0..1]
            iron: decimal [0..1]
            magnesium: decimal [0..1]
            potassium: decimal [0..1]
            zinc: decimal [0..1]
        }
    }
    namespace Application {
        class MealService {
            estimate(description) List~ItemDraft~
            logMeal(eatenAt, items) Meal
            addItem(mealId, name, nutrition, portion)
            changeItem(mealId, itemId, name, nutrition, portion)
            removeItem(mealId, itemId)
            changeEatenAt(mealId, eatenAt)
            deleteMeal(mealId)
            findMeal(mealId) Meal
            mealsOfDay(day) List~Meal~
            totalOfDay(day) Nutrition
            weekOverview(day) List~DaySummary~
            daysOverview(from, to) List~DaySummary~
        }
        class GoalService {
            setGoal(target)
            removeGoal()
            goalOfDay(day) Nutrition
        }
        class SavedMealService {
            saveMeal(mealId, name) SavedMeal
            createSavedMeal(name, items) SavedMeal
            rename(savedMealId, name)
            changeItems(savedMealId, items)
            deleteSavedMeal(savedMealId)
            findSavedMeal(savedMealId) SavedMeal
            savedMeals() List~SavedMeal~
        }
    }
    namespace Infrastructure {
        class LocalMealRepository
        class LocalGoalPeriodRepository
        class LocalSavedMealRepository
        class AiNutritionEstimator
    }
    Meal --> MealId : identity
    Meal "1" *-- "1..*" MealItem : items
    MealItem --> MealItemId : identity
    MealItem --> Nutrition
    GoalPeriod --> "0..1" Nutrition : target
    SavedMeal --> SavedMealId : identity
    SavedMeal "1" *-- "1..*" ItemDraft : items
    ItemDraft --> Nutrition
    DaySummary --> Nutrition
    Nutrition --> Micronutrients
    MealRepository ..> Meal : stores
    GoalPeriodRepository ..> GoalPeriod : stores
    SavedMealRepository ..> SavedMeal : stores
    NutritionEstimator ..> ItemDraft : returns
    MealService --> MealRepository
    MealService --> NutritionEstimator
    MealService --> GoalPeriodRepository
    MealService ..> Meal
    MealService ..> DaySummary
    GoalService --> GoalPeriodRepository
    GoalService ..> GoalPeriod
    SavedMealService --> SavedMealRepository
    SavedMealService --> MealRepository
    SavedMealService ..> SavedMeal
    LocalMealRepository ..|> MealRepository
    LocalGoalPeriodRepository ..|> GoalPeriodRepository
    LocalSavedMealRepository ..|> SavedMealRepository
    AiNutritionEstimator ..|> NutritionEstimator
```

| Layer          | Classes                                                                                   | Role                                                                                   |
|----------------|-------------------------------------------------------------------------------------------|----------------------------------------------------------------------------------------|
| Domain         | `Meal`, `MealItem`, `GoalPeriod`, `SavedMeal`, `Nutrition`, `Micronutrients`, `ItemDraft`, `DaySummary`, `MealId`, `MealItemId`, `SavedMealId`, `MealRepository`, `GoalPeriodRepository`, `SavedMealRepository`, `NutritionEstimator` | The model, its rules and the interfaces it needs from outside. |
| Application    | `MealService`, `GoalService`, `SavedMealService`                                          | One service per aggregate. Each carries out one action at a time: loads an aggregate, calls it, saves it. |
| Infrastructure | `LocalMealRepository`, `LocalGoalPeriodRepository`, `LocalSavedMealRepository`, `AiNutritionEstimator` | The real work behind the interfaces: the database on the phone and the call to the AI. |

- An `ItemDraft` is an item that is not in a meal yet: a name, its `Nutrition` and a portion. `estimate` returns a list of them for the typed description, each with portion 1; the manual form makes one; a `SavedMeal` holds them. `logMeal` turns the checked drafts into a `Meal` with `MealItem`s.
- `AiNutritionEstimator` is the anti-corruption layer: it translates the AI's answer into `ItemDraft`s, so nothing else in the app knows the AI's format.
- `estimate` fills in a micronutrient only when the description makes it known, such as a plain food in a clear amount. Otherwise it leaves it empty. An item typed by hand has all twelve empty until one is typed.
- The services list their parameters by name only; their types are the ones shown in the domain classes.
- `findMeal` returns one meal by its id, for the screen that opens a logged meal. It only reads: it calls `findById` on the repository and changes nothing. `findSavedMeal` does the same for a saved meal.
- Calories are a whole number of kcal. Protein, carbs and fat are grams with decimals. A portion is a decimal too: 0.5, 1, 1.5. Micronutrients are decimals as well: fibre, sugar and salt in grams, vitamin D and vitamin B12 in micrograms, the other seven in milligrams.
- `total()` on a `MealItem` and on an `ItemDraft` is what the item counts for: its `Nutrition` times its portion, with the calories rounded to a whole kcal. A known micronutrient is multiplied too; an empty one stays empty. `Meal.total()` is the sum of the `total()` of its items. In a sum, each micronutrient adds up the known amounts. A screen that shows drafts before they are saved, or the items of a saved meal, adds up the same `total()`.
- The portion travels with the name and the numbers: `addItem` and `changeItem` take all three, so one Save in the item sheet is one action. There is no separate action for the portion.
- There is one repository per aggregate root, and none for an entity or a value object.
- `[0..1]` means the value can be missing: a `GoalPeriod` without a target, a day without a goal, a micronutrient that is not known.
- `micros` on `Nutrition` is always there; only the twelve amounts inside it can be empty. A `Nutrition` of which no micronutrient is known has a `Micronutrients` with twelve empty amounts.
- `GoalPeriodRepository.findByDay` returns the period a day falls in: the last one that starts on or before it, or nothing when there is none.
- `setGoal` asks for the period of today. If that period starts today, it calls `changeTarget`; otherwise it makes a new period that starts today. `removeGoal` works the same way with `removeTarget`. Either way one period is saved. `goalOfDay` returns the target of the period the day falls in, or nothing.
- `saveMeal` reads a `Meal` through `MealRepository` and writes a new `SavedMeal`. Reading a second aggregate is allowed; only one is written.
- `createSavedMeal` writes a new `SavedMeal` from a name and a list of `ItemDraft`s. It reads no `Meal`.
- Logging a saved meal has no method of its own: the screen calls `logMeal` with its items and the time.
- `savedMeals` returns the saved meals sorted by name.
- A `DaySummary` is one day of an overview: the day, its total and its goal when it has one. It is calculated, never stored. `weekOverview` returns seven of them, Monday to Sunday, for the week that holds the given day. That is why `MealService` also reads the `GoalPeriodRepository`.
- `daysOverview` returns one `DaySummary` for each day from the first up to and including the last. It reads the meals of those days in one go (`findByDays`) and every goal period (`findAll`), and works out each day's total and goal from them.
- `findByDays` returns the meals with an `eatenAt` from the first day up to and including the last. `findAll` returns every goal period, sorted by start day.
- Dependencies point inwards: the domain knows nothing of the database or the AI. The screens are not in this diagram; they call the services.

## 5. Actors

| Actor  | Command                                         | Aggregate                                      | Event |
|--------|-------------------------------------------------|------------------------------------------------|-------|
| `User` | `estimate` (typed description)                  | - (only returns `ItemDraft`s, nothing is saved) | -     |
| `User` | `logMeal`                                       | `Meal`                                         | -     |
| `User` | `addItem`, `changeItem`, `removeItem`           | `Meal`                                         | -     |
| `User` | `changeEatenAt`                                 | `Meal`                                         | -     |
| `User` | `deleteMeal`                                    | `Meal`                                         | -     |
| `User` | `setGoal`, `removeGoal`                         | `GoalPeriod`                                   | -     |
| `User` | `saveMeal` (from a logged meal)                 | `SavedMeal`                                    | -     |
| `User` | `createSavedMeal` (from scratch)                | `SavedMeal`                                    | -     |
| `User` | `rename`, `changeItems`                         | `SavedMeal`                                    | -     |
| `User` | `deleteSavedMeal`                               | `SavedMeal`                                    | -     |
| `User` | Log a saved meal (`savedMeals`, then `logMeal`) | `Meal`                                         | -     |
| `User` | View the daily log (`mealsOfDay`, `totalOfDay`, `goalOfDay`) | - (only reads)                    | -     |
| `User` | View the week (`weekOverview`)                  | - (only reads)                                 | -     |
| `User` | View the calories trend (`daysOverview`)        | - (only reads)                                 | -     |
| `User` | Open a logged meal (`findMeal`)                 | - (only reads)                                 | -     |

There is one actor, the `User`, and no roles: nobody else uses the app. The AI is not an actor: it never starts anything, it only answers when the app asks.

## 6. Database (ERD)

```mermaid
erDiagram
    MEAL ||--|{ MEAL_ITEM : contains
    SAVED_MEAL ||--|{ SAVED_MEAL_ITEM : contains
    MEAL {
        uuid id PK
        datetime eaten_at
    }
    MEAL_ITEM {
        uuid id PK
        uuid meal_id FK
        string name
        int calories
        decimal protein
        decimal carbs
        decimal fat
        decimal caffeine "empty when not known"
        decimal fibre "empty when not known"
        decimal sugar "empty when not known"
        decimal salt "empty when not known"
        decimal vitamin_c "empty when not known"
        decimal vitamin_d "empty when not known"
        decimal vitamin_b12 "empty when not known"
        decimal calcium "empty when not known"
        decimal iron "empty when not known"
        decimal magnesium "empty when not known"
        decimal potassium "empty when not known"
        decimal zinc "empty when not known"
        decimal portion
    }
    GOAL_PERIOD {
        date starts_on PK
        int calories "empty when there is no goal"
        decimal protein "empty when there is no goal"
        decimal carbs "empty when there is no goal"
        decimal fat "empty when there is no goal"
    }
    SAVED_MEAL {
        uuid id PK
        string name
    }
    SAVED_MEAL_ITEM {
        uuid saved_meal_id PK, FK
        int position PK
        string name
        int calories
        decimal protein
        decimal carbs
        decimal fat
        decimal caffeine "empty when not known"
        decimal fibre "empty when not known"
        decimal sugar "empty when not known"
        decimal salt "empty when not known"
        decimal vitamin_c "empty when not known"
        decimal vitamin_d "empty when not known"
        decimal vitamin_b12 "empty when not known"
        decimal calcium "empty when not known"
        decimal iron "empty when not known"
        decimal magnesium "empty when not known"
        decimal potassium "empty when not known"
        decimal zinc "empty when not known"
        decimal portion
    }
```

| Class        | In the database                                                        |
|--------------|------------------------------------------------------------------------|
| `Meal`       | Table `MEAL`; `MealId` is the primary key `id`                         |
| `MealItem`   | Table `MEAL_ITEM`; `MealItemId` is the primary key `id`, `meal_id` points to its `Meal` |
| `GoalPeriod` | Table `GOAL_PERIOD`; the start day is the primary key `starts_on`      |
| `SavedMeal`  | Table `SAVED_MEAL`; `SavedMealId` is the primary key `id`              |
| `Nutrition`  | No table: the columns `calories`, `protein`, `carbs` and `fat` of `MEAL_ITEM`, `GOAL_PERIOD` and `SAVED_MEAL_ITEM` |
| `Micronutrients` | No table: the twelve columns from `caffeine` to `zinc` of `MEAL_ITEM` and `SAVED_MEAL_ITEM`. `GOAL_PERIOD` has none, because a target has no micronutrients |
| `ItemDraft`  | In a `SavedMeal`: a row of `SAVED_MEAL_ITEM`. The drafts of an estimate are not stored |
| `DaySummary` | Not stored                                                             |

- One `MEAL` has one or more `MEAL_ITEM`s; a `MEAL_ITEM` belongs to exactly one `MEAL`. Deleting a meal deletes its items.
- One `SAVED_MEAL` has one or more `SAVED_MEAL_ITEM`s. Deleting a saved meal deletes its items.
- An `ItemDraft` is a value object, so a `SAVED_MEAL_ITEM` has no id of its own. Its key is the saved meal it belongs to plus its `position` in the list.
- `GOAL_PERIOD` stands alone, and no line runs from `SAVED_MEAL` to `MEAL`: the three aggregates do not refer to each other.
- A `GOAL_PERIOD` without a goal has its four number columns empty.
- A value object has no identity, so `Nutrition` lives in the row of the thing it belongs to.
- The ids are UUIDs that the app makes itself.
- Both item tables have a `portion` column, next to the numbers for the whole portion. An item that was stored before the portion existed has portion 1.
- Both item tables have twelve micronutrient columns. A column is empty when the amount is not known, which is different from 0. An item that was stored before the micronutrients existed has all twelve empty.
- Nothing calculated is stored: no item total, no meal total, no day total, no "kcal left", no week or days overview. The typed description is not stored either.
- The database is SQLite on the device (`expo-sqlite`). The three repositories in the infrastructure layer are the only classes that talk to it.
