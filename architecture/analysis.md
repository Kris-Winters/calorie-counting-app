# Calorie-counting app – Analysis

You type what you ate, an AI estimates the calories and macros, and the app keeps the meal and shows the totals per day. One app for iOS and Android, with all data on the device.

## 1. Subdomains

| Subdomain            | Type    | Rationale                                                                 |
|----------------------|---------|---------------------------------------------------------------------------|
| Meal logging         | Core    | The purpose of the app: the diary of what you ate and the totals per day. |
| Nutrition estimation | Generic | The AI that turns a typed description into calories and macros, used as it is. |

## 2. Bounded contexts

```mermaid
flowchart LR
    subgraph ML["Meal logging"]
        M["Meal, MealItem, Nutrition<br/>MealId, MealItemId"]
    end
    subgraph NE["Nutrition estimation"]
        N["External AI"]
    end
    M -- "typed description" --> N
    N -- "estimated items" --> M
```

One bounded context per subdomain. Meal logging is the app and the only part we build. Nutrition estimation is the AI, outside the app.

## 3. Tactical design: Meal logging

```mermaid
classDiagram
    class Meal {
        <<AggregateRoot>>
        eatenAt
        addItem(name, nutrition)
        changeItem(itemId, name, nutrition)
        removeItem(itemId)
        changeEatenAt(eatenAt)
        total()
    }
    class MealItem {
        <<Entity>>
        name
    }
    class Nutrition {
        <<ValueObject>>
        calories
        protein
        carbs
        fat
    }
    class MealId {
        <<ValueObject>>
    }
    class MealItemId {
        <<ValueObject>>
    }
    Meal --> MealId : identity
    Meal "1" *-- "1..*" MealItem : items
    Meal --> Nutrition : derived total
    MealItem --> MealItemId : identity
    MealItem --> Nutrition
```

| Building block | Elements                                                        |
|----------------|-----------------------------------------------------------------|
| Aggregate root | `Meal` (owns its items)                                         |
| Entity         | `MealItem`, with a `MealItemId` that is unique within its `Meal` |
| Value object   | `MealId`, `MealItemId`, `Nutrition` (calories, protein, carbs, fat) |
| Domain event   | None: no other context needs to know when a meal changes        |

Invariants on `Meal`:

1. A meal has at least one item. To remove everything, delete the meal.
2. An item's name is not empty.
3. Calories, protein, carbs and fat are never negative. Zero is allowed.
4. `eatenAt` is not in the future.
5. The total of a meal is the sum of its items. It is calculated, never stored.

A meal logged through the AI and a meal logged by hand are the same `Meal`; only the way the items are filled in differs. Items can be added, changed and removed both before the meal is saved and afterwards. The typed description is not kept: it becomes items, and each item has its own name. `eatenAt` is filled in as now and can be changed to an earlier moment. An item has no separate amount; the portion is part of its name.

The total for a day is the sum of the meals with an `eatenAt` on that day. It is a query, not an aggregate: no rule covers a whole day.

## 4. Class diagram

```mermaid
classDiagram
    namespace Domain {
        class Meal {
            <<AggregateRoot>>
            id: MealId
            eatenAt: DateTime
            items: List~MealItem~
            addItem(name: String, nutrition: Nutrition)
            changeItem(itemId: MealItemId, name: String, nutrition: Nutrition)
            removeItem(itemId: MealItemId)
            changeEatenAt(eatenAt: DateTime)
            total() Nutrition
        }
        class MealItem {
            <<Entity>>
            id: MealItemId
            name: String
            nutrition: Nutrition
        }
        class Nutrition {
            <<ValueObject>>
            calories: int
            protein: decimal
            carbs: decimal
            fat: decimal
        }
        class ItemDraft {
            <<ValueObject>>
            name: String
            nutrition: Nutrition
        }
        class MealId {
            <<ValueObject>>
        }
        class MealItemId {
            <<ValueObject>>
        }
        class MealRepository {
            <<interface>>
            save(meal: Meal)
            findById(id: MealId) Meal
            findByDay(day: Date) List~Meal~
            delete(id: MealId)
        }
        class NutritionEstimator {
            <<interface>>
            estimate(description: String) List~ItemDraft~
        }
    }
    namespace Application {
        class MealService {
            estimate(description) List~ItemDraft~
            logMeal(eatenAt, items) Meal
            addItem(mealId, name, nutrition)
            changeItem(mealId, itemId, name, nutrition)
            removeItem(mealId, itemId)
            changeEatenAt(mealId, eatenAt)
            deleteMeal(mealId)
            findMeal(mealId) Meal
            mealsOfDay(day) List~Meal~
            totalOfDay(day) Nutrition
        }
    }
    namespace Infrastructure {
        class LocalMealRepository
        class AiNutritionEstimator
    }
    Meal --> MealId : identity
    Meal "1" *-- "1..*" MealItem : items
    MealItem --> MealItemId : identity
    MealItem --> Nutrition
    ItemDraft --> Nutrition
    MealRepository ..> Meal : stores
    NutritionEstimator ..> ItemDraft : returns
    MealService --> MealRepository
    MealService --> NutritionEstimator
    MealService ..> Meal
    LocalMealRepository ..|> MealRepository
    AiNutritionEstimator ..|> NutritionEstimator
```

| Layer          | Classes                                                                                   | Role                                                                                   |
|----------------|-------------------------------------------------------------------------------------------|----------------------------------------------------------------------------------------|
| Domain         | `Meal`, `MealItem`, `Nutrition`, `ItemDraft`, `MealId`, `MealItemId`, `MealRepository`, `NutritionEstimator` | The model, its rules and the two interfaces it needs from outside.     |
| Application    | `MealService`                                                                             | Carries out one action at a time: loads a `Meal`, calls it, saves it.                  |
| Infrastructure | `LocalMealRepository`, `AiNutritionEstimator`                                             | The real work behind the interfaces: the database on the phone and the call to the AI. |

- An `ItemDraft` is an item that is not in a meal yet: a name and its `Nutrition`. `estimate` returns a list of them for the typed description; the manual form makes one. `logMeal` turns the checked drafts into a `Meal` with `MealItem`s.
- `AiNutritionEstimator` is the anti-corruption layer: it translates the AI's answer into `ItemDraft`s, so nothing else in the app knows the AI's format.
- `MealService` lists its parameters by name only; their types are the ones shown in the domain classes.
- `findMeal` returns one meal by its id, for the screen that opens a logged meal. It only reads: it calls `findById` on the repository and changes nothing.
- Calories are a whole number of kcal. Protein, carbs and fat are grams with decimals.
- Dependencies point inwards: the domain knows nothing of the database or the AI. The screens are not in this diagram; they call `MealService`.

## 5. Actors

| Actor  | Command                                         | Aggregate                                      | Event |
|--------|-------------------------------------------------|------------------------------------------------|-------|
| `User` | `estimate` (typed description)                  | - (only returns `ItemDraft`s, nothing is saved) | -     |
| `User` | `logMeal`                                       | `Meal`                                         | -     |
| `User` | `addItem`, `changeItem`, `removeItem`           | `Meal`                                         | -     |
| `User` | `changeEatenAt`                                 | `Meal`                                         | -     |
| `User` | `deleteMeal`                                    | `Meal`                                         | -     |
| `User` | View the daily log (`mealsOfDay`, `totalOfDay`) | - (only reads)                                 | -     |
| `User` | Open a logged meal (`findMeal`)                 | - (only reads)                                 | -     |

There is one actor, the `User`, and no roles: nobody else uses the app. The AI is not an actor: it never starts anything, it only answers when the app asks.

## 6. Database (ERD)

```mermaid
erDiagram
    MEAL ||--|{ MEAL_ITEM : contains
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
    }
```

| Class        | In the database                                                        |
|--------------|------------------------------------------------------------------------|
| `Meal`       | Table `MEAL`; `MealId` is the primary key `id`                         |
| `MealItem`   | Table `MEAL_ITEM`; `MealItemId` is the primary key `id`, `meal_id` points to its `Meal` |
| `Nutrition`  | No table: the columns `calories`, `protein`, `carbs` and `fat` of `MEAL_ITEM` |
| `ItemDraft`  | Not stored                                                             |

- One `MEAL` has one or more `MEAL_ITEM`s; a `MEAL_ITEM` belongs to exactly one `MEAL`. Deleting a meal deletes its items.
- A value object has no identity, so `Nutrition` lives in the row of the item it belongs to.
- The ids are UUIDs that the app makes itself.
- Nothing calculated is stored: no meal total, no day total. Drafts and the typed description are not stored either.
- The database is SQLite on the device (`expo-sqlite`). `LocalMealRepository` is the only class that talks to it.
